import { describe, expect, it } from "vitest";
import { levelsFor, levelToUse, recommendedLevel } from "@/lib/change-level";
import {
  confirmMissingWords,
  foreignWords,
  openChecks,
  overstatedTasks,
  problemsWith,
  styleProblems,
  type ClaimContext,
} from "@/lib/claim-check";
import { blankResume, schoolLine } from "@/lib/edit-resume";
import { improveCv, type ImproveArgs } from "@/lib/llm/improve";
import type { Asker, LlmRequest } from "@/lib/llm/types";
import { resumeToText } from "@/lib/resume-text";
import { SAMPLE_RESUMES, type ResumeDocument } from "@/lib/schema";
import { deleteCv, loadCvs, saveCv, type SavedCv } from "@/lib/storage";
import { ownText } from "@/lib/versions";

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

describe("the options", () => {
  it("offers and recommends adapting only when there is a job post", () => {
    expect(levelsFor("  ")).toEqual([0, 2]);
    expect(levelsFor("Comptable")).toEqual([0, 2, 5]);
    expect(recommendedLevel("")).toBe(2);
    expect(recommendedLevel("Comptable")).toBe(5);
  });

  it("follows the user's choice while it is on offer", () => {
    expect(levelToUse(0, "Comptable")).toBe(0);
    expect(levelToUse(null, "Comptable")).toBe(5);
    expect(levelToUse(5, "")).toBe(2);
  });
});

describe("problemsWith", () => {
  const context: ClaimContext = {
    source: "Je fais la saisie dans Sage\nMes langues : français",
    gaps: ["rapprochements"],
    named: ["SAP"],
    skills: ["Sage", "Saisie comptable"],
  };
  const found = (written: string, original: string) => problemsWith(written, original, context).join(" ");

  it.each([
    ["Saisie des factures dans Sage", "je fais la saisie des factures dans Sage"],
    ["Gestion de 12 dossiers", "je gère 12 dossiers"],
    ["خفض بنسبة ٤٢٪", "Down 42%"],
    ["Rapprochement bancaire ponctuel", "des fois je fais le rapprochement bancaire"],
    ["Help customers with their router", "help customers with their router"],
    ["Gestion de la page Instagram de la boutique", "je gère la page Instagram de la boutique"],
    ["Manage the shop's Instagram page", "I do the Instagram page of the shop"],
  ])("accepts %s", (written, original) => {
    expect(found(written, original)).toBe("");
  });

  it.each([
    ["Gestion de 25 dossiers", "je gère des dossiers", "adds a number"],
    ["Gestion de dossiers", "je gère 12 dossiers", "keep this figure"],
    ["Saisie des factures", "je fais la saisie dans Sage", 'keep "Sage"'],
    ["Saisie dans SAP", "je fais la saisie", "SAP"],
    ["Rapprochement bancaire", "des fois je fais le rapprochement bancaire", "only sometimes"],
    ["Déclaration de TVA", "j'aide le comptable pour la TVA", "only helping"],
    ["Rapprochements mensuels", "je fais le rapprochement", "monthly"],
    ["الجرد الشهري", "أقوم بالجرد", "monthly"],
    ["Maîtrise de la saisie", "je fais la saisie", "rates the candidate"],
    ["Responsable de la saisie", "je fais la saisie", "in charge"],
    ["Vendeuse spécialisée dans le conseil", "je conseille les clientes", "rates the candidate"],
    ["Operate a 14-room riad", "le riad a 14 chambres", "running the business"],
    ["Gestion de la boutique", "je travaille dans la boutique", "running the business"],
    ["Assistance ponctuelle au comptable", "j'aide le comptable", "only sometimes"],
  ])("objects to %s", (written, original, problem) => {
    expect(found(written, original)).toContain(problem);
  });

  it("notices a task that only the job post speaks of", () => {
    const foreign = foreignWords("Document solutions, close tickets", "I write tickets");
    const check = (written: string) => problemsWith(written, "I write tickets", { ...context, foreign });
    expect(check("Document solutions and write tickets").join()).toContain("document");
    expect(check("Write and close tickets")).toEqual([]);
  });

  it("notices a line in the first person or with an infinitive", () => {
    expect(styleProblems("Je réponds aux clients", "je réponds")).toHaveLength(1);
    expect(styleProblems("Répondre aux clients", "je réponds")).toHaveLength(1);
    expect(styleProblems("Réponse aux clients", "je réponds")).toHaveLength(0);
  });
});

describe("overstatedTasks", () => {
  const bullets = [
    "je fais la saisie des factures dans Sage",
    "j'aide le comptable pour la déclaration de TVA",
    "des fois je fais le rapprochement bancaire",
  ];
  const blank = blankResume("fr");
  const doc: ResumeDocument = {
    ...blank,
    experience: [{ id: "exp-1", role: "Aide comptable", company: "Bennani Conseil", location: "", period: "", bullets }],
  };

  it("finds small tasks that the summary makes big", () => {
    const summary = "Aide comptable chez Bennani Conseil, saisie des factures, déclaration de TVA et rapprochements bancaires.";
    expect(overstatedTasks(summary, doc)).toEqual(bullets.slice(1));
  });

  it("accepts main tasks, and small ones that stay small", () => {
    expect(overstatedTasks("Aide comptable, saisie des factures dans Sage.", doc)).toEqual([]);
    expect(overstatedTasks("Saisie des factures et assistance à la déclaration de TVA.", doc)).toEqual([]);
  });
});

describe("improveCv", () => {
  const doc: ResumeDocument = {
    ...blankResume("fr"),
    basics: { ...blankResume("fr").basics, name: "Salma Test", headline: "Aide comptable", phone: "0600000000", links: [] },
    experience: [
      {
        id: "exp-1", role: "Aide comptable", company: "Cabinet Test", location: "Salé", period: "2024 - présent",
        bullets: ["je fais la saisie dans Sage", "des fois je fais le rapprochement bancaire"],
      },
    ],
    skills: [{ group: "", items: ["Sage", "Excel"] }],
  };
  const job = "Comptable : saisie comptable, rapprochements bancaires mensuels, maîtrise de SAP.";
  const written = (lines: { from: string[]; text: string }[], skills = ["Sage", "Excel"]) => ({
    headline: "Comptable", summary: "", lines, skills: [{ group: "Outils", items: skills }],
  });
  const match = { matches: [{ line: "L1", job: "saisie comptable" }], gaps: ["SAP"] };

  /** Answers by the name of the question, and keeps what was asked. */
  function fakeAi(answers: Record<string, unknown>) {
    const asked: LlmRequest[] = [];
    const asker: Asker = async (request) => {
      asked.push(request);
      const answer = answers[request.schema.name];
      return answer ? { model: "fake", text: JSON.stringify(answer) } : { model: "fake", error: "no answer" };
    };
    return { asked, askers: [asker] };
  }
  async function run(answers: Record<string, unknown>, args: Partial<ImproveArgs> = {}) {
    const ai = fakeAi(answers);
    const result = await improveCv({ doc, jobDescription: job, language: "fr", level: 5, ...args }, ai.askers);
    return { ...ai, result, document: "document" in result ? result.document : null! };
  }

  it("changes the lines and leaves the facts around them alone", async () => {
    const { document, result } = await run({
      match,
      rewrite: written([
        { from: ["L1"], text: "Saisie comptable dans Sage." },
        { from: ["L2"], text: "Rapprochement bancaire ponctuel" },
      ]),
    });
    expect(document.experience[0]).toEqual({
      ...doc.experience[0],
      period: "2024 – Présent",
      bullets: ["Saisie comptable dans Sage", "Rapprochement bancaire ponctuel"],
    });
    expect(document.basics).toEqual({ ...doc.basics, headline: "Comptable" });
    expect(openChecks(document)).toEqual([]);
    expect(result).toMatchObject({ missing: ["SAP"] });
  });

  it("keeps the user's own line when the AI invents something and does not take it back", async () => {
    const { document } = await run({
      match,
      rewrite: written([
        { from: ["L1"], text: "Saisie comptable dans Sage et SAP" },
        { from: ["L2"], text: "Rapprochement bancaire ponctuel" },
      ]),
    });
    expect(document.experience[0].bullets[0]).toBe("Je fais la saisie dans Sage");
    expect(JSON.stringify(document.experience)).not.toContain("SAP");
  });

  it("uses a correction only when it is better", async () => {
    const rewrite = written([
      { from: ["L1"], text: "Saisie comptable dans Sage" },
      { from: ["L2"], text: "Rapprochements bancaires mensuels" },
    ]);
    const good = await run({ match, rewrite, repair: { lines: [{ id: "L2", text: "Rapprochements bancaires ponctuels" }] } });
    expect(good.document.experience[0].bullets).toContain("Rapprochements bancaires ponctuels");
    expect(openChecks(good.document)).toEqual([]);
    const bad = await run({
      match,
      rewrite,
      repair: { lines: [{ id: "L2", text: "Maîtrise de 40 rapprochements mensuels" }] },
      suspects: { items: [{ id: "L2", new: [], text: "" }] },
    });
    expect(openChecks(bad.document).map((c) => c.revised)).toEqual(["Rapprochements bancaires mensuels"]);
  });

  it("puts back a line the AI forgot, and a skill", async () => {
    const { document } = await run({
      match,
      rewrite: written([{ from: ["L1"], text: "Saisie comptable dans Sage" }], ["Sage"]),
    });
    expect(document.experience[0].bullets).toHaveLength(2);
    expect(document.skills.flatMap((s) => s.items)).toEqual(["Sage", "Excel"]);
  });

  it("adds a skill only when the CV shows it", async () => {
    const { document } = await run({
      match,
      rewrite: written(
        [{ from: ["L1"], text: "Saisie comptable dans Sage" }],
        ["Sage", "Excel", "Saisie comptable", "SAP", "Fiscalité", "Gérer la saisie"]
      ),
    });
    expect(document.skills[0].items).toEqual(["Sage", "Excel", "Saisie comptable"]);
  });

  it("takes no proof from the phone number, and lists a newer version as missing", async () => {
    const own = { ...doc, basics: { ...doc.basics, phone: "06 00 11 22 33" }, skills: [{ group: "", items: ["Windows 10"] }] };
    const { asked, document, result } = await run(
      {
        match: { matches: [{ line: "L1", job: "Windows 11" }], gaps: [] },
        rewrite: written([{ from: ["L1"], text: "Saisie dans Sage" }], ["Windows 10", "Windows 11"]),
      },
      { doc: own, jobDescription: "Technicien Windows 11" }
    );
    expect(document.skills.flatMap((s) => s.items)).toEqual(["Windows 10"]);
    expect(result).toMatchObject({ missing: ["Windows 11"] });
    expect(asked.find((r) => r.schema.name === "rewrite")!.user).not.toContain('calls "Windows 11"');
  });

  it.each([0, 2] as const)("never shows the job post to the writer at level %i, and keeps the title", async (level) => {
    const { asked, document } = await run(
      { match, rewrite: { ...written([{ from: ["L1"], text: "Saisie dans Sage" }]), headline: "Comptable senior" } },
      { level }
    );
    const question = asked.find((r) => r.schema.name === "rewrite")!;
    expect(question.system + question.user).not.toContain("SAP");
    expect(document.basics.headline).toBe("Aide comptable");
  });

  it("never sends the name or the phone number to the writer", async () => {
    const { asked } = await run({ match, rewrite: written([]) });
    expect(JSON.stringify(asked)).not.toMatch(/Salma|0600000000/);
  });

  it("says so when the AI does not answer", async () => {
    expect((await run({})).result).toEqual({ error: "failed" });
    expect((await run({ rewrite: written([]) })).result).toEqual({ error: "failed" });
  });
});

describe("what only the job post says", () => {
  const blank = blankResume("fr");
  const doc: ResumeDocument = {
    ...blank,
    basics: { ...blank.basics, headline: "Vendeur" },
    experience: [
      { id: "e1", role: "Vendeur", company: "Boutique de téléphonie", location: "", period: "", bullets: ["Vente d'articles", "Tenue de la caisse"] },
    ],
  };
  const post = "Vendeur en téléphonie : vendre des téléphones et accessoires, tenir le stock, encaisser.";
  const goal = "Titulaire du bac, à la recherche d'un poste de vendeur en téléphonie.";
  const match = { matches: [], gaps: [], title: "Vendeur en téléphonie", sector: "sales", jobs: [{ id: "J1", sector: "sales" }] };
  const rewrite = (line: string, summary = "", skills: string[] = []) => ({
    headline: "Vendeur en téléphonie", summary, skills: [{ group: "", items: skills }],
    lines: [{ from: ["L1"], text: line }, { from: ["L2"], text: "Tenue de la caisse" }],
  });
  async function adapt(answers: Record<string, unknown>, args: Partial<ImproveArgs> = {}) {
    const asked: string[] = [];
    const asker: Asker = async ({ schema }) => {
      asked.push(schema.name);
      const answer = answers[schema.name];
      return answer ? { model: "fake", text: JSON.stringify(answer) } : { model: "fake", error: "no answer" };
    };
    const result = await improveCv({ doc, jobDescription: post, language: "fr", level: 5, ...args }, [asker]);
    if ("error" in result) throw new Error(result.error);
    return { asked, line: result.document.experience[0].bullets[0], document: result.document };
  }
  const verdict = (id: string, added: string[], text = "") => ({ id, new: added, text });

  it("takes out a thing the person never said, and keeps the better word", async () => {
    const { line } = await adapt({
      match,
      rewrite: rewrite("Vente de téléphones et accessoires"),
      suspects: { items: [verdict("L1", ["accessoires"], "Vente de téléphones")] },
    });
    expect(line).toBe("Vente de téléphones");
  });

  it("keeps a new word that only names the same thing", async () => {
    const { line } = await adapt({
      match,
      rewrite: rewrite("Vente d'articles et encaissement"),
      suspects: { items: [verdict("L1", [])] },
    });
    expect(line).toBe("Vente d'articles et encaissement");
  });

  it.each([
    ["does not answer", undefined],
    ["forgets the line", { items: [] }],
    ["gives no correction", { items: [verdict("L1", ["accessoires"])] }],
    ["leaves the word in", { items: [verdict("L1", ["accessoires"], "Vente d'accessoires de téléphones")] }],
    ["brings in another one", { items: [verdict("L1", ["accessoires"], "Vente de téléphones et stock")] }],
    ["cuts too much", { items: [verdict("L1", ["accessoires"], "Vente")] }],
  ])("uses the person's own words when the AI %s", async (_, suspects) => {
    const { line } = await adapt({ match, rewrite: rewrite("Vente de téléphones et accessoires"), suspects });
    expect(line).toBe("Vente d'articles");
  });

  it("asks nothing more when every word is on the CV", async () => {
    const { asked } = await adapt({ match, rewrite: rewrite("Vente d'articles en boutique de téléphonie", goal) });
    expect(asked).not.toContain("suspects");
  });

  it("asks nothing more when the CV is not adapted to the job", async () => {
    const { asked } = await adapt({ match, rewrite: rewrite("Vente d'accessoires") }, { level: 2 });
    expect(asked).not.toContain("suspects");
  });

  it("notices it when the job post is in another language", async () => {
    const { line } = await adapt(
      { match, rewrite: rewrite("Vente de téléphones et accessoires"), suspects: { items: [verdict("L1", ["accessoires"], "Vente de téléphones")] } },
      { jobDescription: "مطلوب بائع هواتف: بيع الهواتف والإكسسوارات، العمل على الصندوق." }
    );
    expect(line).toBe("Vente de téléphones");
  });

  it("corrects the summary and leaves the job they look for alone", async () => {
    const summary = `Vendeur en boutique, vente de téléphones et accessoires. ${goal}`;
    const { document } = await adapt({
      match,
      rewrite: rewrite("Vente d'articles", summary),
      suspects: { items: [verdict("summary", ["accessoires"], "Vendeur en boutique, vente de téléphones. Titulaire du bac, à la recherche d'un poste de vendeur.")] },
    });
    expect(document.summary).toBe(`Vendeur en boutique, vente de téléphones. ${goal}`);
  });

  it("never takes a correction with a hole in it, and keeps the sentence that was fine", async () => {
    const { document } = await adapt({
      match,
      rewrite: rewrite("Vente d'articles", `Vendeur en boutique, vente d'articles et d'accessoires. ${goal}`),
      suspects: { items: [verdict("summary", ["accessoires"], `Vendeur en boutique, vente d'articles et. ${goal}`)] },
    });
    expect(document.summary).toBe(goal);
  });

  it("corrects one sentence and leaves the other as it was written", async () => {
    const { document } = await adapt({
      match,
      rewrite: rewrite("Vente d'articles", `Vendeur en boutique, vente de téléphones et accessoires. ${goal}`),
      suspects: { items: [verdict("summary", ["accessoires"], "Vendeur en boutique, vente de téléphones. Titulaire d'un en, à la recherche d'un poste.")] },
    });
    expect(document.summary).toBe(`Vendeur en boutique, vente de téléphones. ${goal}`);
  });

  it("drops only the sentence that says too much when there is no correction", async () => {
    const { document } = await adapt({ match, rewrite: rewrite("Vente d'articles", `Vendeur en boutique, vente d'accessoires. ${goal}`) });
    expect(document.summary).toBe(goal);
  });

  it("keeps a line that is fine when the same word is too much for a skill", async () => {
    const { line, document } = await adapt({
      match,
      rewrite: rewrite("Vente d'articles et encaissement", "", ["Vente", "Encaissement"]),
      suspects: { items: [verdict("L1", []), verdict("S0.1", ["encaissement"])] },
    });
    expect(line).toBe("Vente d'articles et encaissement");
    expect(document.skills.flatMap((s) => s.items)).toEqual(["Vente"]);
  });

  it("drops a skill nobody claimed, also when the AI was only asked about the line", async () => {
    const { document } = await adapt({
      match,
      rewrite: rewrite("Vente d'articles et accessoires", "", ["Vente", "Vente d'accessoires"]),
      suspects: { items: [verdict("L1", ["accessoires"], "Vente d'articles"), verdict("S0.1", [])] },
    });
    expect(document.skills.flatMap((s) => s.items)).toEqual(["Vente"]);
  });
});

describe("ownText", () => {
  const before: ResumeDocument = { ...structuredClone(SAMPLE_RESUMES.fr), aiChanges: [] };
  const after = structuredClone(before);
  after.summary = "Réécrit";
  after.experience.forEach((e) => (e.bullets = e.bullets.map((b) => `Mieux : ${b}`)));

  it("is the text from before the AI, with the photo", () => {
    const now = { ...after, basics: { ...after.basics, photoDataUrl: "data:photo" } };
    expect(ownText({ before, after }, now)).toEqual({ ...before, basics: now.basics });
  });

  it("keeps what the user changed since", () => {
    const now = structuredClone(after);
    now.experience[0].bullets[0] = "Écrit par moi";
    now.experience = [{ ...now.experience[0], id: "exp-new", company: "Nouveau" }, ...now.experience.slice(0, 2)];
    now.experience[1] = { ...after.experience[0], company: "Corrigé" };
    now.skills = [{ group: "", items: ["SAP"] }];
    const own = ownText({ before, after }, now);
    expect(own.summary).toBe(before.summary);
    expect(own.skills).toEqual(now.skills);
    expect(own.experience).toEqual([
      now.experience[0],
      { ...before.experience[0], company: "Corrigé" },
      before.experience[1],
    ]);
  });

  it("does not mix two languages", () => {
    const now = { ...structuredClone(SAMPLE_RESUMES.ar), summary: "تعديل", aiChanges: [] };
    expect(ownText({ before, after: SAMPLE_RESUMES.ar }, now)).toEqual(now);
  });
});

describe("schoolLine", () => {
  it("names the city once", () => {
    expect(schoolLine({ school: "EST Salé", location: "Salé" })).toBe("EST Salé");
    expect(schoolLine({ school: "ENCG", location: "Settat" })).toBe("ENCG — Settat");
    expect(schoolLine({ school: "ENCG", location: "" })).toBe("ENCG");
  });
});

describe("confirmMissingWords", () => {
  it("keeps only words that are in the job post and not on the CV", () => {
    const job = "Nous cherchons un profil avec Docker, Kubernetes et gestion d’équipe.";
    const words = ["Kubernetes", "kubernetes", "Docker", "gestion d’équipe", "Terraform"];
    expect(confirmMissingWords(words, resumeToText(SAMPLE_RESUMES.fr), job)).toEqual(["Kubernetes", "gestion d’équipe"]);
  });
});

describe("My CVs", () => {
  const cv = (id: string, summary = ""): SavedCv => ({
    id, updatedAt: "2026-12-22T10:00:00Z", template: "classic", pageMode: "single", sourceText: "",
    jobDescription: "", doc: { ...SAMPLE_RESUMES.en, summary },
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
