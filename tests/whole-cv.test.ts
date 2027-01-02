import { describe, expect, it } from "vitest";
import { undoable, wholeTurn, type ChatTurn, type WholeCv } from "@/components/useKarimChat";
import type { Improvement } from "@/lib/autosave";
import { blankResume } from "@/lib/edit-resume";
import { readEdit } from "@/lib/llm/edit";
import { improveCv, shortenCv } from "@/lib/llm/improve";
import type { Asker, LlmRequest } from "@/lib/llm/types";
import type { AiChange, ResumeDocument } from "@/lib/schema";
import { keepChecks, marksOf, planWhole, whatChanged, withPerson } from "@/lib/whole-cv";

const blank = blankResume("fr");
const CV: ResumeDocument = {
  ...blank,
  basics: {
    name: "Salma Testeuse", headline: "Vendeuse", location: "Fès", phone: "0600000000",
    email: "salma@example.com", links: ["linkedin.com/in/salma-test"], photoDataUrl: "data:image/png;base64,AAAA",
  },
  summary: "Vendeuse dans une boutique de vêtements à Fès, avec une pratique de l'accueil des clients et de l'encaissement.",
  experience: [
    {
      id: "exp-1", role: "Vendeuse", company: "Zara", location: "Fès", period: "2 ans",
      bullets: [
        "Accueil des clients à leur arrivée dans la boutique",
        "Conseil aux clients sur le choix des vêtements",
        "Encaissement de 40 clients par jour dans Sage",
      ],
    },
    { id: "exp-2", role: "Serveuse", company: "Café Atlas", location: "", period: "1 an", bullets: ["Prise de commandes"] },
  ],
  skills: [{ group: "Savoir-faire", items: ["Sage"] }],
  languages: ["Arabe", "Français"],
  education: [],
  projects: [],
};
const changed = (original: string, revised: string, more: Partial<AiChange> = {}): AiChange => ({
  section: "experience", target: "", original, revised, changeType: "rewritten", reason: "", ...more,
});
const version = (before: ResumeDocument, after: ResumeDocument, more: Partial<Improvement> = {}): Improvement => ({
  before, after, missing: [], level: 2, hidden: [], offer: null, post: "", ...more,
});
const withLines = (doc: ResumeDocument, bullets: string[]): ResumeDocument => ({
  ...doc,
  experience: doc.experience.map((e, i) => (i === 0 ? { ...e, bullets } : e)),
});

describe("making a CV shorter", () => {
  async function shorten(lines: { from: string[]; text: string }[], summary = "", doc = CV) {
    const asked: LlmRequest[] = [];
    const asker: Asker = async (request) => {
      asked.push(request);
      return { model: "fake", text: JSON.stringify({ summary, lines }) };
    };
    const result = await shortenCv({ doc }, [asker]);
    if ("error" in result) throw new Error(result.error);
    return { asked, document: result.document, lines: result.document.experience[0].bullets };
  }

  it("joins two lines of one job, in the place of the first", async () => {
    const { document, lines, asked } = await shorten([{ from: ["L1", "L2"], text: "Accueil et conseil des clients sur le choix des vêtements" }]);
    expect(lines).toEqual(["Accueil et conseil des clients sur le choix des vêtements", CV.experience[0].bullets[2]]);
    expect(document.aiChanges).toHaveLength(1);
    expect(asked).toHaveLength(1);
    expect({ ...document, experience: [], aiChanges: [] }).toEqual({ ...CV, experience: [], aiChanges: [] });
  });

  it.each([
    ["brings in something new", ["L1"], "Accueil et fidélisation"],
    ["loses a task", ["L1", "L2"], "Accueil dans la boutique"],
    ["loses a figure", ["L3"], "Encaissement de clients dans Sage"],
    ["loses the name of a tool", ["L3"], "Encaissement de 40 clients"],
    ["makes it sound bigger", ["L3"], "Gestion de 40 clients dans Sage"],
    ["is not shorter", ["L4"], "Prise de commandes des clients"],
    ["joins two jobs", ["L2", "L4"], "Conseil aux clients et prise de commandes"],
    ["names a line that is not there", ["L9"], "Accueil"],
    ["is in another language", ["L1"], "استقبال الزبائن"],
  ])("keeps the line when the answer %s", async (_, from, text) => {
    const { document } = await shorten([{ from, text }]);
    expect(document.experience).toEqual(CV.experience);
    expect(document.aiChanges).toEqual([]);
  });

  it("accepts a short word of the same family", async () => {
    const own = withLines(CV, ["Accueil des clients à leur arrivée dans la boutique", "Conseil aux clients pour les aider à bien choisir leurs vêtements"]);
    const text = "Accueil et conseil des clients pour le choix des vêtements";
    expect((await shorten([{ from: ["L1", "L2"], text }], "", own)).lines).toEqual([text]);
  });

  it("keeps both tasks of one line, also in Arabic", async () => {
    const two = withLines(CV, ["Accueil des clients dans la boutique et tenue de la caisse"]);
    expect((await shorten([{ from: ["L1"], text: "Accueil des clients" }], "", two)).lines).toEqual(two.experience[0].bullets);
    expect((await shorten([{ from: ["L1"], text: "Accueil des clients, tenue de la caisse" }], "", two)).lines).toEqual(["Accueil des clients, tenue de la caisse"]);
    const ar: ResumeDocument = {
      ...blankResume("ar"),
      experience: [{ id: "e1", role: "بائع", company: "", location: "", period: "", bullets: ["استقبال الزبائن عند دخولهم إلى المحل", "إرشاد الزبائن في اختيار المنتجات"] }],
    };
    expect((await shorten([{ from: ["L1", "L2"], text: "استقبال الزبائن وإرشادهم" }], "", ar)).lines).toEqual(["استقبال الزبائن وإرشادهم"]);
  });

  it("shortens the summary only with words that are on the CV", async () => {
    const good = "Vendeuse à Fès, avec une pratique de l'accueil des clients et de l'encaissement.";
    expect((await shorten([], good)).document.summary).toBe(good);
    expect((await shorten([], "Vendeuse dynamique à Fès.")).document.summary).toBe(CV.summary);
  });

  it("never sends the name, the phone number or the address", async () => {
    const { asked } = await shorten([]);
    expect(JSON.stringify(asked)).not.toMatch(/Testeuse|0600000000|salma@example|linkedin/);
  });
});

describe("putting a CV in Arabic", () => {
  it("translates lengths of time by itself, and asks for a translation and not a correction", async () => {
    const asked: LlmRequest[] = [];
    const asker: Asker = async (request) => {
      asked.push(request);
      const answer =
        request.schema.name === "labels"
          ? { labels: [{ id: "headline", text: "بائعة" }, { id: "job0.role", text: "باعة" }, { id: "job0.period", text: "عامان" }] }
          : { headline: "بائعة", summary: "باعة في متجر ملابس. تبحث عن منصب باعة.", skills: [], lines: [{ from: ["L1"], text: "استقبال الزبائن" }] };
      return { model: "fake", text: JSON.stringify(answer) };
    };
    const result = await improveCv({ doc: CV, jobDescription: "", language: "ar", level: 0 }, [asker]);
    if ("error" in result) throw new Error(result.error);
    expect(result.document.experience.map((e) => e.period)).toEqual(["سنتان", "سنة"]);
    expect(result.document.experience[0].role).toBe("بائعة");
    expect(result.document.summary).toBe("بائعة في متجر ملابس. تبحث عن منصب بائعة.");
    const system = asked.find((r) => r.schema.name === "rewrite")!.system;
    expect(system).toContain("TRANSLATE.");
    expect(system).not.toContain("CORRECT ONLY");
  });
});

describe("what Karim asks for the whole CV", () => {
  const body = (plan: ReturnType<typeof planWhole>) => ("body" in plan ? (plan.body as Record<string, unknown>) : null);

  it("sends nothing that says whose CV it is", () => {
    for (const kind of ["rewrite", "shorter", "translate"] as const) {
      const sent = JSON.stringify(body(planWhole(kind, "ar", CV, null)));
      for (const secret of ["Testeuse", "0600000000", "salma@example.com", "linkedin", "base64"]) expect(sent, kind).not.toContain(secret);
    }
  });

  it("writes again from the person's own text, and not from the last version", () => {
    const after = withLines(CV, ["Accueil et conseil de la clientèle"]);
    const plan = planWhole("rewrite", undefined, after, version(CV, after));
    expect(body(plan)).toMatchObject({ level: 2, language: "fr", jobDescription: "", doc: { experience: CV.experience } });
    expect("base" in plan && plan.base.basics.phone).toBe("0600000000");
  });

  it("shortens and translates the CV that they see", () => {
    const after = withLines(CV, ["Accueil et conseil de la clientèle"]);
    const last = version(CV, after);
    expect(body(planWhole("shorter", undefined, after, last))).toMatchObject({ shorter: true, language: "fr", doc: { experience: after.experience } });
    expect(body(planWhole("translate", "ar", after, last))).toMatchObject({ level: 0, language: "ar", doc: { experience: after.experience } });
  });

  it("goes back to the first language without AI, unless they changed something since", () => {
    const arabic: ResumeDocument = { ...CV, language: "ar", direction: "rtl", summary: "بائعة في محل للملابس" };
    const last = version(CV, arabic, { level: 0 });
    expect(planWhole("translate", "fr", arabic, last)).toEqual({ ready: CV });
    const edited = { ...arabic, summary: "بائعة" };
    expect(body(planWhole("translate", "fr", edited, last))).toMatchObject({ language: "fr", doc: { summary: "بائعة" } });
  });

  it("keeps a CV adapted to its job post", () => {
    const after = withLines(CV, ["Accueil de la clientèle"]);
    const last = version(CV, after, { level: 5, post: "Vendeuse à Fès" });
    for (const kind of ["rewrite", "translate"] as const) {
      expect(body(planWhole(kind, "ar", after, last)), kind).toMatchObject({ level: 5, jobDescription: "Vendeuse à Fès", doc: { experience: CV.experience } });
    }
  });

  it("puts the name, the contact details and the photo back", () => {
    const answer = { ...CV, basics: { ...CV.basics, name: "", phone: "", email: "", links: [], photoDataUrl: undefined, headline: "Vendeuse conseil" } };
    expect(withPerson(answer, CV).basics).toEqual({ ...CV.basics, headline: "Vendeuse conseil" });
  });
});

describe("what changed on the whole CV", () => {
  const [welcome, advice, till] = CV.experience[0].bullets;
  const next: ResumeDocument = {
    ...withLines(CV, ["Accueil et conseil des clients", till]),
    skills: [{ group: "Savoir-faire", items: ["Sage", "Vente"] }],
  };
  const changes = [
    changed(`${welcome} / ${advice}`, "Accueil et conseil des clients"),
    changed("je fais la caisse", till),
    changed("", "Vente", { section: "skills", changeType: "added" }),
  ];
  const done = whatChanged(CV, next, changes);

  it("tells before and after, and leaves out what they saw already", () => {
    expect(done).toEqual([
      { how: "changed", text: "Accueil et conseil des clients", was: `${welcome} / ${advice}` },
      { how: "added", text: "Vente" },
    ]);
    expect(marksOf(next, done)).toEqual(["experience.0.0", "skills.0"]);
  });

  it("says what was left out, when they could see it", () => {
    const part = { section: "experience" as const, id: "exp-2", text: "Prise de commandes", original: ["Prise de commandes"] };
    const without = { ...next, experience: next.experience.map((e, i) => (i === 1 ? { ...e, bullets: [] } : e)) };
    expect(whatChanged(CV, without, [], [part])).toEqual([{ how: "removed", text: "Prise de commandes" }]);
    expect(whatChanged(without, without, [], [part])).toEqual([]);
  });

  it("keeps what is still to be checked", () => {
    const open = changed("", till, { ungroundedClaim: true });
    const kept = keepChecks([changed(`${welcome} / ${till}`, "Accueil et encaissement"), changed(advice, "Conseil")], [open]);
    expect(kept.map((c) => Boolean(c.ungroundedClaim))).toEqual([true, true, false]);
  });

  const turn = (kind: Parameters<typeof wholeTurn>[0], made: WholeCv, improvement: Improvement | null = null): ChatTurn => ({
    ...wholeTurn(kind, { said: "Réécris tout", heard: "", before: CV, improvement, made }),
    id: 1,
    cvId: "a",
  });

  it("is taken back at once, together with its version", () => {
    const old = version({ ...CV, summary: "Mes mots." }, CV);
    const made = { ...next, aiChanges: changes };
    const t = turn("rewrite", { doc: made, improvement: version(CV, made) }, old);
    expect([t.reply, t.done.length, t.did]).toEqual(["rewrite", 2, "wrote the whole CV again"]);
    expect(undoable([t], made)?.before).toBe(CV);
    expect(t.improvement?.before).toBe(old);
  });

  it("changes nothing when there is nothing to change", () => {
    const same = { ...CV, aiChanges: [changed("je fais la caisse", till)] };
    for (const [kind, reply] of [["rewrite", "good"], ["shorter", "short"]] as const) {
      const t = turn(kind, { doc: same, improvement: null });
      expect([t.reply, t.after === CV, t.improvement]).toEqual([reply, true, undefined]);
      expect(undoable([t], CV)).toBeNull();
    }
  });

  it("says only the language after a translation", () => {
    const arabic: ResumeDocument = { ...CV, language: "ar", direction: "rtl", aiChanges: [changed(welcome, "استقبال الزبائن")] };
    expect(turn("translate", { doc: arabic, improvement: version(CV, arabic) })).toMatchObject({ reply: "translate", done: [], marks: [], after: arabic });
  });
});

describe("a message about the whole CV", () => {
  const read = (answer: object) => readEdit({ message: "حولو للعربية", before: [], doc: CV }, [async () => ({ model: "fake", text: JSON.stringify(answer) })]);

  it("says which language they want, if they named one that Karim writes", async () => {
    expect(await read({ kind: "translate", to: "ar", changes: [] })).toEqual({ kind: "translate", to: "ar", edits: [], refused: false });
    expect(await read({ kind: "translate", to: "", changes: [] })).toEqual({ kind: "translate", edits: [], refused: false });
    expect(await read({ kind: "rewrite", to: "fr", changes: [] })).toEqual({ kind: "rewrite", edits: [], refused: false });
  });
});
