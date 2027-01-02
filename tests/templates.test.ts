import { describe, it, expect } from "vitest";
import { renderStandaloneResumeHtml } from "@/lib/render-standalone-html";
import { SAMPLE_RESUMES, TemplateIdSchema, type ResumeLanguage } from "@/lib/schema";
import { SECTION_LABELS } from "@/lib/language";
import { contactEm, varsAtScale } from "@/lib/autofit";
import { linkHref, shownLink } from "@/lib/edit-resume";
import { ACCENT_PATTERN, ACCENT_PRESETS, resolveTheme, TEMPLATE_LAYOUTS, tint } from "@/lib/templates";

const PHOTO = "data:image/png;base64,iVBORw0KGgo=";
const templates = TemplateIdSchema.options;
const languages: ResumeLanguage[] = ["en", "fr", "ar"];

function render(
  template: (typeof templates)[number],
  lang: ResumeLanguage,
  opts: { photo?: boolean; accent?: string | null } = {}
) {
  const sample = SAMPLE_RESUMES[lang];
  return renderStandaloneResumeHtml({
    doc: {
      ...sample,
      certifications: ["TOEIC 900"],
      basics: { ...sample.basics, photoDataUrl: opts.photo ? PHOTO : undefined },
    },
    template,
    accent: opts.accent,
    vars: varsAtScale(0.5, template),
    fontFaceCss: "",
  });
}

describe.each(templates)("%s layout", (template) => {
  it.each(languages)("shows every section once in %s", (lang) => {
    const html = render(template, lang);
    const headings = [...html.matchAll(/<h2 class="zeta-h2">.*?<span>(.*?)<\/span><\/h2>/g)].map((m) => m[1]);
    const { main, aside } = TEMPLATE_LAYOUTS[template];
    expect(headings).toEqual([...main, ...aside].map((key) => SECTION_LABELS[lang][key]));
    for (const key of ["summary", "experience", "projects", "education", "skills", "certifications", "languages"] as const) {
      expect(headings.filter((h) => h === SECTION_LABELS[lang][key])).toHaveLength(1);
    }
    expect(html.match(/youssef\.benali@example\.com/g)).toHaveLength(1);
  });

  it("shows the photo only when there is one", () => {
    expect(render(template, "fr", { photo: true }).match(/<img class="zeta-photo"/g)).toHaveLength(1);
    expect(render(template, "fr")).not.toContain("<img");
  });

  it("puts the name before every section so parsers read it first", () => {
    const html = render(template, "en", { photo: true });
    expect(html.indexOf('class="zeta-name"')).toBeLessThan(html.indexOf('<section class="zeta-section"'));
  });
});

describe("long contacts in the side panel", () => {
  const em = (email: string, links: string[] = []) => contactEm({ ...SAMPLE_RESUMES.fr.basics, email, links });

  it("leaves room for the real width of an e-mail", () => {
    // Widths measured in Inter Regular, plus 1.1 for the icon.
    for (const [email, real] of [
      ["khadija.benabderrahmane@example.com", 19.62],
      ["mohammed.elidrissi2001@gmail.com", 17.57],
      ["fatimazahra.benjelloun@outlook.com", 17.56],
    ] as const) {
      expect(em(email), email).toBeGreaterThanOrEqual(real + 1.1);
      expect(em(email), email).toBeLessThan((real + 1.1) * 1.05);
    }
  });

  it("counts a short link, but never shrinks everything for a very long one", () => {
    const email = "a@b.ma";
    expect(em(email, ["linkedin.com/in/youssef-benali"])).toBeGreaterThan(em(email));
    expect(em(email, ["https://www.linkedin.com/in/mohammed-amine-elidrissi-4b1234567/"])).toBe(em(email));
  });

  it("gives the width to the page", () => {
    const width = contactEm(SAMPLE_RESUMES.fr.basics);
    expect(render("casablanca", "fr")).toContain(`<div class="zeta-contacts" style="--contact-em:${width}">`);
  });
});

describe("skills on an Arabic CV", () => {
  const skillsHtml = (items: string[], lang: ResumeLanguage = "ar") =>
    renderStandaloneResumeHtml({
      doc: { ...SAMPLE_RESUMES[lang], skills: [{ group: "", items }] },
      template: "classic",
      vars: varsAtScale(0.5, "classic"),
      fontFaceCss: "",
    }).match(/<span class="zeta-skill-items".*?<\/div>/)?.[0];

  it("run from right to left as soon as one is in Arabic", () => {
    const html = skillsHtml(["رخصة السياقة A (دراجة نارية)", "Google Maps"]);
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('<span dir="ltr" class="bidi-iso">Google Maps</span>');
  });
  it("stay left to right when they are all names of tools", () => {
    expect(skillsHtml(["Excel", "Word"])).toContain('dir="ltr">Excel, Word</span>');
    expect(skillsHtml(["Excel", "Word"], "fr")).toContain('dir="ltr">Excel, Word</span>');
  });
});

describe("links", () => {
  it.each([
    ["https://www.linkedin.com/in/salma-test/", "linkedin.com/in/salma-test"],
    ["https://www.linkedin.com/in/salma-test?utm_source=share&utm_medium=ios_app", "linkedin.com/in/salma-test"],
    ["https://ma.linkedin.com/in/salma-test", "ma.linkedin.com/in/salma-test"],
    ["http://salma.example.com/?page=2", "salma.example.com/?page=2"],
    ["WWW.Salma.example.com", "Salma.example.com"],
    ["github.com/salma", "github.com/salma"],
    ["https://", "https://"],
    ["Behance : Salma", "Behance : Salma"],
  ])("shows %s as %s", (typed, shown) => expect(shownLink(typed)).toBe(shown));

  it("opens the address the user typed, and only web addresses", () => {
    expect(linkHref("https://www.linkedin.com/in/salma-test/")).toBe("https://www.linkedin.com/in/salma-test/");
    expect(linkHref("github.com/salma")).toBe("https://github.com/salma");
    for (const typed of ["javascript:alert(1)", "Behance : Salma", "https://a b", "data:text/html,x", ""]) {
      expect(linkHref(typed), typed).toBeNull();
    }
  });

  it.each(templates)("shows the short link in %s, which opens the full one", (template) => {
    const sample = SAMPLE_RESUMES.fr;
    const html = renderStandaloneResumeHtml({
      doc: { ...sample, basics: { ...sample.basics, links: ['https://www.example.com/a"b'] } },
      template,
      vars: varsAtScale(0.5, template),
      fontFaceCss: "",
    });
    expect(html).toContain('<a class="zeta-link" href="https://www.example.com/a&quot;b">example.com/a&quot;b</a>');
  });
});

describe("accent colour", () => {
  it("applies a valid colour and ignores anything else", () => {
    expect(render("agadir", "en", { accent: "#9D2449" })).toContain("#9D2449");
    const attack = "red;} body{display:none";
    expect(ACCENT_PATTERN.test(attack)).toBe(false);
    expect(render("agadir", "en", { accent: attack })).not.toContain("display:none");
  });

  it("keeps presets dark enough for white text (WCAG AA)", () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const colours = [...ACCENT_PRESETS.map((p) => p.value), ...templates.map((id) => resolveTheme(id).accent)];
    for (const colour of colours) {
      expect(1.05 / (luminance(colour) + 0.05), colour).toBeGreaterThan(4.5);
    }
  });

  it("mixes with white", () => {
    expect(tint("#000000", 0)).toBe("#ffffff");
    expect(tint("#1F3A5F", 1)).toBe("#1f3a5f");
  });
});
