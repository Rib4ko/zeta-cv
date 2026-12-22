import { describe, expect, it } from "vitest";
import {
  addBullet,
  addEntry,
  blankResume,
  isBlankResume,
  LIST_KEYS,
  moveNode,
  orderSections,
  parsePath,
  pathKey,
  removeNode,
  splitBullet,
  withoutBlanks,
} from "@/lib/edit-resume";
import { varsAtScale } from "@/lib/autofit";
import { renderStandaloneResumeHtml } from "@/lib/render-standalone-html";
import { ResumeDocumentSchema, SAMPLE_RESUMES, type ResumeDocument } from "@/lib/schema";
import { TEMPLATE_LAYOUTS } from "@/lib/templates";

const en = SAMPLE_RESUMES.en;
const classic = TEMPLATE_LAYOUTS.classic;
const casablanca = TEMPLATE_LAYOUTS.casablanca;
const html = (doc: ResumeDocument, template: "classic" | "casablanca" = "classic") =>
  renderStandaloneResumeHtml({ doc, template, vars: varsAtScale(0.5, template), fontFaceCss: "" });
const headings = (doc: ResumeDocument, template?: "classic" | "casablanca") =>
  [...html(doc, template).matchAll(/<h2 class="zeta-h2">.*?<span>(.*?)<\/span><\/h2>/g)].map((m) => m[1]);

describe("paths", () => {
  it("round-trips", () => {
    for (const key of ["header", "summary", "experience.0", "experience.2.1"]) {
      expect(pathKey(parsePath(key))).toBe(key);
    }
  });
});

describe("adding", () => {
  it.each(LIST_KEYS)("adds a valid %s entry that never reaches the PDF while blank", (key) => {
    const { doc, path } = addEntry(en, key);
    expect(doc[key]).toHaveLength(en[key].length + 1);
    expect(ResumeDocumentSchema.safeParse(doc).success).toBe(true);
    expect(path.section).toBe(key);
    expect(html(doc)).toBe(html(en));
    expect(html(doc, "casablanca")).toBe(html(en, "casablanca"));
  });

  it("puts new jobs first, and after the current one when asked", () => {
    expect(addEntry(en, "experience").path.index).toBe(0);
    expect(addEntry(en, "experience", 2).path.index).toBe(2);
    expect(addEntry(en, "projects").path.index).toBe(1);
  });

  it("reuses a blank entry or bullet instead of adding another", () => {
    const once = addEntry(en, "education");
    expect(addEntry(once.doc, "education")).toEqual(once);
    const bullet = addBullet(en, 0, 1);
    expect(bullet.path.bullet).toBe(1);
    expect(addBullet(bullet.doc, 0)).toEqual(bullet);
  });

  it("gives new jobs an unused id", () => {
    const { doc } = addEntry(removeNode(en, { section: "experience", index: 0 }), "experience");
    expect(new Set(doc.experience.map((e) => e.id)).size).toBe(3);
  });

  it("splits a bullet at the cursor", () => {
    const { doc, path } = splitBullet(en, 2, 0, "Shipped ", " storefronts");
    expect(doc.experience[2].bullets.slice(0, 2)).toEqual(["Shipped", "storefronts"]);
    expect(doc.experience[2].bullets).toHaveLength(3);
    expect(path.bullet).toBe(1);
  });
});

describe("deleting", () => {
  it("removes one bullet, one entry or a whole section", () => {
    const bullet = removeNode(en, { section: "experience", index: 0, bullet: 1 });
    expect(bullet.experience[0].bullets).toEqual(en.experience[0].bullets.filter((_, i) => i !== 1));
    expect(removeNode(en, { section: "experience", index: 1 }).experience.map((e) => e.id)).toEqual([
      "exp-1",
      "exp-3",
    ]);
    expect(headings(removeNode(en, { section: "projects" }))).not.toContain("Selected Projects");
    expect(headings(removeNode(en, { section: "summary" }))).not.toContain("Summary");
  });

  it("never deletes the name and contact details", () => {
    expect(removeNode(en, { section: "header" })).toBe(en);
    expect(removeNode(en, { section: "contact" })).toBe(en);
  });
});

describe("moving", () => {
  it("moves entries and bullets, and stops at each end", () => {
    const moved = moveNode(en, { section: "experience", index: 0 }, 1, classic)!;
    expect(moved.doc.experience.map((e) => e.id)).toEqual(["exp-2", "exp-1", "exp-3"]);
    expect(moved.path.index).toBe(1);
    expect(moveNode(en, { section: "experience", index: 0 }, -1, classic)).toBeNull();
    expect(moveNode(en, { section: "languages", index: 2 }, 1, classic)).toBeNull();
    const bullet = moveNode(en, { section: "experience", index: 0, bullet: 1 }, -1, classic)!;
    expect(bullet.doc.experience[0].bullets[0]).toBe(en.experience[0].bullets[1]);
  });

  it("moves a section past hidden ones, in the PDF too", () => {
    // Certifications is empty, so Languages must jump over it in one step.
    const { doc } = moveNode(en, { section: "languages" }, -1, classic)!;
    expect(headings(doc).slice(-2)).toEqual(["Languages", "Technical Skills"]);
    expect(moveNode(en, { section: "summary" }, -1, classic)).toBeNull();
    expect(moveNode(en, { section: "languages" }, 1, classic)).toBeNull();
  });

  it("keeps one order across layouts and never moves a section to the other column", () => {
    const first = moveNode(en, { section: "education" }, -1, classic)!.doc;
    expect(headings(first, "casablanca").slice(0, 4)).toEqual([
      "Summary",
      "Experience",
      "Education",
      "Selected Projects",
    ]);
    const second = moveNode(first, { section: "languages" }, -1, casablanca)!.doc;
    expect(headings(second, "casablanca").slice(4)).toEqual(["Contact", "Languages", "Technical Skills"]);
    expect(headings(second).slice(0, 4)).toEqual(headings(first).slice(0, 4));
    expect([...second.sectionOrder!].sort()).toEqual([...new Set(second.sectionOrder)].sort());
    expect(second.sectionOrder).toHaveLength(8);
  });

  it("falls back to the layout order", () => {
    expect(orderSections(classic.main, undefined)).toEqual(classic.main);
    const damaged = ResumeDocumentSchema.parse({ ...en, sectionOrder: ["nonsense"] });
    expect(damaged.sectionOrder).toBeUndefined();
  });
});

describe("starting from blank", () => {
  it.each(["en", "fr", "ar"] as const)("is a valid, empty CV in %s", (lang) => {
    const doc = blankResume(lang, "data:image/png;base64,x");
    expect(ResumeDocumentSchema.parse(doc)).toEqual(doc);
    expect(doc.direction).toBe(lang === "ar" ? "rtl" : "ltr");
    expect(doc.basics.photoDataUrl).toBe("data:image/png;base64,x");
    expect(isBlankResume(doc)).toBe(true);
    expect(headings(doc)).toEqual([]);
  });

  it("stops being blank with the first word, and lets the summary go", () => {
    const doc = blankResume("en");
    expect(isBlankResume({ ...doc, basics: { ...doc.basics, name: "Salma" } })).toBe(false);
    expect(isBlankResume({ ...doc, languages: ["Darija"] })).toBe(false);
    expect(isBlankResume(en)).toBe(false);
    expect(removeNode(doc, { section: "summary" }).openBlanks).toEqual(["header"]);
  });
});

describe("blank fields in the PDF", () => {
  it("drops blank bullets and stray separators", () => {
    const doc: ResumeDocument = {
      ...en,
      experience: [{ ...en.experience[0], company: "", bullets: ["", "Real"] }],
      skills: [{ group: "", items: ["Excel"] }, { group: "Tools", items: [] }],
    };
    expect(withoutBlanks(doc).experience[0].bullets).toEqual(["Real"]);
    const out = html(doc);
    const job = out.slice(out.indexOf('<div class="zeta-entry-title"'), out.indexOf('<div class="zeta-period"'));
    expect(job).not.toContain("zeta-dot");
    expect(out).not.toContain(':</span> <span class="zeta-skill-items" dir="ltr">');
    expect(out).toContain('<span class="zeta-skill-grp">Tools</span>');
  });
});
