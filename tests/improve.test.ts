import { describe, expect, it } from "vitest";
import { toChangeLevel } from "@/lib/change-level";
import { confirmMissingWords, flagFilledBlanks, openChecks, runClaimCheck } from "@/lib/claim-check";
import { blankResume } from "@/lib/edit-resume";
import { lostEntries, mergeImproved, resumeToText } from "@/lib/resume-text";
import { SAMPLE_RESUMES, type ResumeDocument } from "@/lib/schema";
import { deleteCv, loadCvs, saveCv, type SavedCv } from "@/lib/storage";

/** Every piece of text on a CV, without ids and app-only fields. */
function allText(doc: ResumeDocument): string[] {
  const { basics } = doc;
  return [
    basics.name, basics.headline, basics.location, basics.phone, basics.email, ...basics.links,
    doc.summary,
    ...doc.experience.flatMap((e) => [e.role, e.company, e.location, e.period, ...e.bullets]),
    ...doc.projects.flatMap((p) => [p.name, p.meta, p.description]),
    ...doc.education.flatMap((e) => [e.degree, e.school, e.location, e.period, e.details]),
    ...doc.skills.flatMap((s) => [s.group, ...s.items]),
    ...doc.languages,
    ...doc.certifications,
  ];
}

describe("resumeToText", () => {
  it.each(["en", "fr", "ar"] as const)("keeps every field of the %s CV", (lang) => {
    const doc = { ...SAMPLE_RESUMES[lang], certifications: ["PMP 2021"] };
    const text = resumeToText(doc);
    for (const part of allText(doc)) expect(text).toContain(part);
  });

  it("is empty for a blank CV", () => {
    expect(resumeToText(blankResume("fr"))).toBe("");
  });
});

describe("mergeImproved", () => {
  const before: ResumeDocument = {
    ...SAMPLE_RESUMES.fr,
    basics: { ...SAMPLE_RESUMES.fr.basics, photoDataUrl: "data:photo" },
    sectionOrder: ["education", "experience"],
  };

  it("never takes contact details from the AI", () => {
    const next = structuredClone(SAMPLE_RESUMES.fr);
    next.basics = { ...next.basics, name: "Wrong", phone: "000", email: "x@y.z", links: [] };
    next.summary = "Better";
    const merged = mergeImproved(before, next);
    expect(merged.basics).toEqual(before.basics);
    expect(merged.summary).toBe("Better");
    expect(merged.sectionOrder).toEqual(before.sectionOrder);
  });

  it("uses the translated name when the language changes", () => {
    const merged = mergeImproved(before, SAMPLE_RESUMES.ar);
    expect(merged.basics.name).toBe(SAMPLE_RESUMES.ar.basics.name);
    expect(merged.basics.phone).toBe(before.basics.phone);
  });

  it("notices when a job went missing", () => {
    expect(lostEntries(before, before)).toBe(false);
    expect(lostEntries(before, { ...before, experience: before.experience.slice(1) })).toBe(true);
  });
});

describe("change levels", () => {
  it("maps the old scale to three choices", () => {
    expect([0, 1, 2, 3, 4, 5, 7, 10].map(toChangeLevel)).toEqual([0, 2, 2, 2, 5, 5, 5, 5]);
  });
});

describe("runClaimCheck", () => {
  const change = (revised: string, changeType: "rewritten" | "embellished" = "rewritten") => ({
    section: "experience", target: "", original: "", revised, changeType, reason: "",
  });
  const empty = blankResume("en");

  it("flags new numbers and stretched claims", () => {
    const doc = {
      ...empty,
      aiChanges: [change("Cut costs by 87%."), change("Cut latency by 42%."), change("Led it", "embellished")],
    };
    const checked = runClaimCheck(doc, "Reduced latency by 42%");
    expect(checked.aiChanges.map((c) => c.ungroundedClaim)).toEqual([true, false, true]);
  });

  it("treats the same number written another way as known", () => {
    const doc = { ...empty, aiChanges: [change("خفض بنسبة ٤٢٪"), change("2,4 M€ et 1 400 clients")] };
    const checked = runClaimCheck(doc, "By 42%, $2.4M and 1,400 clients");
    expect(checked.aiChanges.some((c) => c.ungroundedClaim)).toBe(false);
  });

  it("finds a new number the AI did not mention, until the text is changed", () => {
    const checked = runClaimCheck({ ...empty, summary: "Managed 25 people." }, "Managed people");
    expect(openChecks(checked)).toHaveLength(1);
    expect(openChecks({ ...checked, summary: "Managed people." })).toHaveLength(0);
  });
});

describe("flagFilledBlanks", () => {
  const before = structuredClone(SAMPLE_RESUMES.en);
  before.experience[1].bullets = [];

  it("flags duties written for a job that had none, and leaves the others alone", () => {
    const next = structuredClone(before);
    next.aiChanges = [];
    next.experience[0].bullets = ["Reworded"];
    next.experience[1].bullets = ["Handled cash"];
    const checks = openChecks(flagFilledBlanks(before, next));
    expect(checks.map((c) => c.revised)).toEqual(["Handled cash"]);
  });

  it("finds the job by its company when the AI dropped another one, and lists nothing twice", () => {
    const next = structuredClone(before);
    next.experience = [{ ...next.experience[1], bullets: ["Handled cash"] }];
    next.aiChanges = [
      { section: "experience", target: "", original: "", revised: "Handled cash", changeType: "rewritten", reason: "" },
    ];
    const { aiChanges } = flagFilledBlanks(before, next);
    expect(aiChanges).toHaveLength(1);
    expect(aiChanges[0].ungroundedClaim).toBe(true);
  });
});

describe("confirmMissingWords", () => {
  it("keeps only words that are in the job post and not on the CV", () => {
    const job = "Nous cherchons un profil avec Docker, Kubernetes et gestion d’équipe.";
    const words = ["Kubernetes", "kubernetes", "Docker", "gestion d’équipe", "Terraform"];
    expect(confirmMissingWords(words, SAMPLE_RESUMES.fr, job)).toEqual(["kubernetes", "gestion d’équipe"]);
  });
});

describe("My CVs", () => {
  const cv = (id: string, summary = ""): SavedCv => ({
    id, updatedAt: "2026-12-22T10:00:00Z", template: "classic", pageMode: "single", sourceText: "",
    jobDescription: "", embellishmentLevel: 2, doc: { ...SAMPLE_RESUMES.en, summary },
  });

  it("updates a CV in place, and reports a full browser without losing any", () => {
    let raw: string | null = null;
    let full = false;
    const store = {
      getItem: () => raw,
      setItem: (_: string, v: string) => {
        if (full) throw new Error("QuotaExceededError");
        raw = v;
      },
    };
    saveCv(store, cv("a"));
    saveCv(store, cv("b"));
    saveCv(store, cv("a", "new"));
    expect(loadCvs(store).map((c) => [c.id, c.doc.summary])).toEqual([["a", "new"], ["b", ""]]);
    full = true;
    expect(saveCv(store, cv("c"))).toBe(false);
    expect(loadCvs(store)).toHaveLength(2);
    full = false;
    deleteCv(store, "a");
    expect(loadCvs(store).map((c) => c.id)).toEqual(["b"]);
  });
});
