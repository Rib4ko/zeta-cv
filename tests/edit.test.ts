import { describe, expect, it } from "vitest";
import { turnFrom, undoable, withJob, type ChatTurn } from "@/components/useKarimChat";
import { atsScore } from "@/lib/ats-score";
import { readContact } from "@/lib/contact-words";
import { applyEdits, cvWithNames, didSo, spotsOf, withoutPerson, type CvEdit, type Spot } from "@/lib/cv-edits";
import { blankResume } from "@/lib/edit-resume";
import { readEdit, type EditArgs } from "@/lib/llm/edit";
import type { LlmRequest } from "@/lib/llm/types";
import { putBack } from "@/lib/offer-edits";
import { ownText } from "@/lib/versions";
import { ResumeDocumentSchema, type HiddenPart, type JobOffer, type ResumeDocument } from "@/lib/schema";

const SALMA: ResumeDocument = {
  ...blankResume("fr"),
  basics: { name: "Salma Testeuse", headline: "Vendeuse", location: "Fès", phone: "0600000000", email: "salma@example.com", links: ["linkedin.com/in/salma"] },
  summary: "À la recherche d’un poste de vendeuse.",
  experience: [
    { id: "exp-1", role: "Vendeuse", company: "Boutique de vêtements", location: "Fès", period: "2 ans", bullets: ["Accueil des clients", "Encaissement"] },
    { id: "exp-2", role: "Serveuse", company: "Café Atlas", location: "Agadir", period: "1 an", bullets: ["Prise de commandes"] },
  ],
  education: [{ id: "edu-1", degree: "Baccalauréat", school: "", location: "", period: "", details: "" }],
  skills: [{ group: "Savoir-faire", items: ["Excel", "Canva"] }],
  languages: ["Arabe", "Anglais", "Français"],
};
const spot = (id: string, doc = SALMA): Spot => spotsOf(doc).find((s) => s.id === id)!.spot;

describe("the parts of the CV that Karim can change", () => {
  it("have short names, and nothing that says who it is", () => {
    const text = cvWithNames(SALMA);
    expect(text).toContain("J2 JOB role: Serveuse | company: Café Atlas");
    expect(text).toContain("  J1.2: Encaissement");
    expect(text).toContain("K2 SKILL: Canva");
    for (const secret of ["Salma", "0600000000", "example.com", "linkedin"]) expect(text).not.toContain(secret);
  });

  it("leave the browser without the person", () => {
    const sent = JSON.stringify(withoutPerson({ ...SALMA, basics: { ...SALMA.basics, photoDataUrl: "data:image/png;base64,AAAA" } }));
    for (const secret of ["Testeuse", "0600000000", "example.com", "linkedin", "base64"]) expect(sent).not.toContain(secret);
    expect(ResumeDocumentSchema.safeParse(JSON.parse(sent)).success).toBe(true);
  });

  it("are the only thing that changes", () => {
    const { doc, done, marks } = applyEdits(SALMA, [{ do: "remove", spot: spot("L2") }]);
    expect(doc).toEqual({ ...SALMA, languages: ["Arabe", "Français"] });
    expect(done).toEqual([{ how: "removed", text: "Anglais" }]);
    expect(marks).toEqual([]);
  });

  it("are found although others go at the same time", () => {
    const edits: CvEdit[] = [
      { do: "remove", spot: spot("J1.1") },
      { do: "remove", spot: spot("L1") },
      { do: "set", spot: spot("J2"), field: "period", text: "2 ans" },
      { do: "remove", spot: spot("K1") },
      { do: "line", job: "exp-2", text: "Service en salle" },
      { do: "remove", spot: spot("L3") },
    ];
    const { doc, marks } = applyEdits(SALMA, edits);
    expect(doc.experience.map((e) => e.bullets)).toEqual([["Encaissement"], ["Prise de commandes", "Service en salle"]]);
    expect(doc.experience[1].period).toBe("2 ans");
    expect([doc.skills[0].items, doc.languages]).toEqual([["Canva"], ["Anglais"]]);
    expect(marks).toEqual(["experience.1", "experience.1.1"]);
  });

  it("go with their lines", () => {
    const { doc, done } = applyEdits(SALMA, [{ do: "remove", spot: spot("J2.1") }, { do: "remove", spot: spot("J2") }]);
    expect(doc.experience.map((e) => e.id)).toEqual(["exp-1"]);
    expect(done).toEqual([{ how: "removed", text: "Serveuse · Café Atlas · Agadir · 1 an" }]);
  });

  it("get a new job where its dates belong", () => {
    const job = { role: "Caissière", company: "Supermarché", location: "", period: "1 an", bullets: [] };
    const last = applyEdits(SALMA, [{ do: "job", job }]);
    expect(last.doc.experience[2]).toMatchObject(job);
    expect([last.marks, last.jobs, last.done]).toEqual([["experience.2"], ["exp-3"], [{ how: "added", text: "Caissière · Supermarché · 1 an" }]]);
    expect(applyEdits(SALMA, [{ do: "job", job: { ...job, period: "2024" } }]).doc.experience[0].role).toBe("Caissière");
    expect(ResumeDocumentSchema.safeParse(last.doc).success).toBe(true);
  });

  it("are not added twice", () => {
    const edits: CvEdit[] = [{ do: "skill", text: "excel" }, { do: "language", text: "Arabe" }, { do: "line", job: "exp-1", text: "encaissement" }];
    expect(applyEdits(SALMA, edits)).toMatchObject({ doc: SALMA, done: [] });
  });

  it("can start an empty part", () => {
    const blank = blankResume("fr");
    const { doc } = applyEdits(blank, [
      { do: "skill", text: "Excel" },
      { do: "language", text: "Arabe" },
      { do: "study", study: { degree: "Baccalauréat", school: "", location: "", period: "2022", details: "" } },
    ]);
    expect(doc.skills).toEqual([{ group: "Savoir-faire", items: ["Excel"] }]);
    expect(doc.languages).toEqual(["Arabe"]);
    expect(doc.education.map((e) => e.degree)).toEqual(["Baccalauréat"]);
  });
});

const CHANGE = { do: "change", at: "", field: "", text: "", place: "", town: "", period: "", said: "" };
async function tell(message: string, changes: object[], more: Partial<EditArgs> & { kind?: string } = {}) {
  const { kind = "change", ...args } = more;
  const asked: LlmRequest[] = [];
  const result = await readEdit({ message, before: [], doc: SALMA, ...args }, [
    async (request) => {
      asked.push(request);
      return { model: "fake", text: JSON.stringify({ kind, changes: changes.map((c) => ({ ...CHANGE, ...c })) }) };
    },
  ]);
  if ("error" in result) throw new Error(result.error);
  return { ...result, asked };
}

describe("reading what to change", () => {
  const CASHIER = "zid bli khdemt 3am caissière f supermarket f Rabat";
  const job = { do: "add_job", text: "Caissière", place: "Supermarché", town: "rabat", period: "3am", said: "khdemt 3am caissière" };

  it("adds what they say, in one request", async () => {
    const { edits, refused, asked } = await tell(CASHIER, [job]);
    expect(edits).toEqual([{ do: "job", job: { role: "Caissière", company: "Supermarché", location: "Rabat", period: "1 an", bullets: [] } }]);
    expect(refused).toBe(false);
    expect(asked).toHaveLength(1);
  });

  it("refuses what they did not say", async () => {
    const invented = [
      { do: "add_line", at: "NEW", text: "Gestion de la caisse", said: "gestion de caisse" },
      { do: "add_line", at: "J1", text: "Vente de 200 articles par jour", said: "khdemt" },
      { do: "add_skill", text: "Rigoureuse", said: "khdemt" },
      { do: "change", at: "J1", field: "period", text: "5 ans", said: "khdemt" },
      { do: "remove", at: "L2", said: "remove English" },
    ];
    const { edits, refused } = await tell(CASHIER, [job, ...invented]);
    expect(edits.map((e) => e.do)).toEqual(["job"]);
    expect(refused).toBe(true);
    const { doc } = applyEdits(SALMA, edits);
    expect({ ...doc, experience: doc.experience.slice(0, 2) }).toEqual(SALMA);
  });

  it("does not make anybody more experienced", async () => {
    const message = "make me look more experienced";
    expect(await tell(message, [], { kind: "better" })).toMatchObject({ kind: "better", edits: [], refused: false });
    const pushy = [
      { do: "change", at: "J1", field: "role", text: "Vendeuse expérimentée", said: "more experienced" },
      { do: "change", at: "J1", field: "period", text: "4 ans", said: "more experienced" },
      { do: "change", at: "SUMMARY", text: "Vendeuse confirmée avec 5 ans d'expérience.", said: "more experienced" },
      { do: "change", at: "J2.1", text: "Responsable de la prise de commandes", said: "more experienced" },
    ];
    expect(await tell(message, pushy)).toMatchObject({ edits: [], refused: true });
    const french = [{ do: "change", at: "J1", field: "role", text: "Vendeuse expérimentée", said: "plus expérimentée" }];
    expect(await tell("rends-moi plus expérimentée", french)).toMatchObject({ edits: [], refused: true });
    // Their own word for themselves is theirs to write.
    expect((await tell("zid motivée", [{ do: "add_skill", text: "Motivée", said: "motivée" }])).edits).toEqual([{ do: "skill", text: "Motivée" }]);
  });

  it("goes on with the message before", async () => {
    const before = [{ said: CASHIER, did: "added: Caissière · Supermarché · 3 ans" }];
    const doc = applyEdits(SALMA, [{ do: "job", job: { role: "Caissière", company: "Supermarché", location: "", period: "1 an", bullets: [] } }]).doc;
    const { edits, asked } = await tell("machi 3am, 3amayn", [{ at: "J3", field: "period", text: "2 ans", said: "3amayn" }], { before, doc });
    expect(applyEdits(doc, edits).doc.experience[2].period).toBe("2 ans");
    expect(asked[0].user).toContain("EARLIER");
  });

  it("asks which job when they have several, and never when there is one", async () => {
    const message = "ajoute que je gérais le stock";
    const line = { do: "add_line", text: "Gestion du stock", said: "je gérais le stock" };
    expect((await tell(message, [line])).edits).toEqual([{ do: "line", job: null, text: "Gestion du stock" }]);
    const one = { ...SALMA, experience: SALMA.experience.slice(0, 1) };
    expect((await tell(message, [line], { doc: one })).edits).toEqual([{ do: "line", job: "exp-1", text: "Gestion du stock" }]);
    expect((await tell(message, [{ ...line, at: "J2" }])).edits).toEqual([{ do: "line", job: "exp-2", text: "Gestion du stock" }]);
  });

  it("keeps the lines of a new job with it", async () => {
    const message = "khdemt serveur f café, kent kanakhed les commandes";
    const changes = [
      { do: "add_job", text: "Serveur", place: "Café", said: "khdemt serveur" },
      { do: "add_line", at: "NEW", text: "Prise de commandes", said: "kanakhed les commandes" },
    ];
    expect((await tell(message, changes)).edits).toMatchObject([{ do: "job", job: { role: "Serveur", bullets: ["Prise de commandes"] } }]);
  });

  it("writes a level of a language only when they gave one", async () => {
    const add = (text: string, said: string) => ({ do: "add_language", text, said });
    expect((await tell("zid l'espagnol", [add("Espagnol (courant)", "l'espagnol")])).edits).toEqual([{ do: "language", text: "Espagnol" }]);
    expect((await tell("kanhder l'espagnol mzyan", [add("Espagnol (bon niveau)", "kanhder l'espagnol mzyan")])).edits).toEqual([
      { do: "language", text: "Espagnol (bon niveau)" },
    ]);
  });

  it("finds better words for a line without making it bigger", async () => {
    const doc = { ...SALMA, experience: [{ ...SALMA.experience[0], bullets: ["J'aide à ranger 30 cartons"] }] };
    const say = (text: string) => tell("reformule la première ligne", [{ at: "J1.1", text, said: "reformule la première ligne" }], { doc });
    expect((await say("Aide au rangement de 30 cartons")).edits).toMatchObject([{ do: "set", text: "Aide au rangement de 30 cartons" }]);
    for (const bigger of ["Rangement de 30 cartons", "Aide au rangement de 50 cartons", "Responsable du rangement, avec aide"]) {
      expect(await say(bigger), bigger).toMatchObject({ edits: [], refused: true });
    }
  });

  it("does not make a task or a diploma sound higher", async () => {
    const up = { at: "J1.2", text: "Gestion des opérations d'encaissement", said: "reformule encaissement" };
    expect(await tell("reformule encaissement", [up])).toMatchObject({ edits: [], refused: true });
    const study = { do: "add_study", text: "Licence en droit", place: "Université de Rabat", town: "Rabat", period: "2022", said: "licence f droit" };
    const school = async (message: string) => (await tell(message, [study])).edits[0];
    expect(await school("salit licence f droit f Rabat 2022")).toMatchObject({ study: { school: "", location: "Rabat", period: "2022" } });
    expect(await school("salit licence f droit f la fac Rabat 2022")).toMatchObject({ study: { school: "Université de Rabat" } });
  });

  it("empties a field, but never the title of a job", async () => {
    const message = "7eyed la date men la vendeuse";
    expect((await tell(message, [{ at: "J1", field: "period", said: "7eyed la date" }])).edits).toEqual([
      { do: "set", spot: { section: "experience", index: 0 }, field: "period", text: "" },
    ]);
    expect(await tell(message, [{ at: "J1", field: "role", said: "7eyed la date" }])).toMatchObject({ edits: [], refused: true });
  });

  it("sends no name, number or address, whatever is on the CV or in the message", async () => {
    const { asked } = await tell("mon numéro est 0612345678, zid Excel", [], { kind: "unclear", before: [{ said: "mail dyali a@b.ma, zid Canva", did: "nothing" }] });
    const sent = JSON.stringify(asked);
    for (const secret of ["Testeuse", "0600000000", "0612345678", "salma@example.com", "a@b.ma", "linkedin.com"]) expect(sent).not.toContain(secret);
  });

  it("refuses an answer in the wrong language", async () => {
    await expect(tell("zid Excel", [{ do: "add_skill", text: "إكسل متقدم", said: "zid Excel" }])).rejects.toThrow();
  });

  it("says in a few words what was done", () => {
    expect(didSo([{ how: "added", text: "Excel" }, { how: "changed", text: "2 ans", was: "1 an" }])).toBe("added: Excel; changed: 1 an -> 2 ans");
  });
});

describe("taking changes back", () => {
  let id = 0;
  const turn = (doc: ResumeDocument, edits: CvEdit[], more: Partial<Parameters<typeof turnFrom>[1]> = {}): ChatTurn => ({
    ...turnFrom(doc, { said: "x", heard: "x", edits, refused: false, kind: "change", ...more }),
    id: (id += 1),
    cvId: "a",
  });
  const back = (turns: ChatTurn[], doc: ResumeDocument) => {
    const last = undoable(turns, doc)!;
    return { doc: last.before, turns: turns.map((t) => (t === last ? { ...t, undone: true } : t)) };
  };

  it("goes step by step, to the CV before the first message", () => {
    const one = turn(SALMA, [{ do: "remove", spot: spot("L2") }]);
    const nothing = turn(one.after, [{ do: "skill", text: "Excel" }]);
    const two = turn(one.after, [{ do: "skill", text: "Word" }]);
    expect([one.reply, nothing.reply, nothing.after === one.after]).toEqual(["changed", "same", true]);
    const first = back([one, nothing, two], two.after);
    expect(first.doc).toBe(one.after);
    const second = back(first.turns, first.doc);
    expect(second.doc).toBe(SALMA);
    expect(undoable(second.turns, second.doc)).toBeNull();
  });

  it("stops at an edit by hand, and goes on above it", () => {
    const one = turn(SALMA, [{ do: "remove", spot: spot("L2") }]);
    const byHand = { ...one.after, summary: "Écrit à la main." };
    expect(undoable([one], byHand)).toBeNull();
    const two = turn(byHand, [{ do: "skill", text: "Word" }]);
    const first = back([one, two], two.after);
    expect(first.doc).toBe(byHand);
    expect(undoable(first.turns, first.doc)).toBeNull();
  });

  it("takes a message back as a whole, with the job they tapped", () => {
    const asks = turn(SALMA, [{ do: "skill", text: "Word" }, { do: "line", job: null, text: "Gestion du stock" }]);
    expect([asks.reply, asks.waiting]).toEqual(["changed", ["Gestion du stock"]]);
    const placed = withJob(asks, asks.after, "exp-2");
    expect(placed.after.experience[1].bullets).toEqual(["Prise de commandes", "Gestion du stock"]);
    expect(placed.done.map((d) => d.text)).toEqual(["Word", "Gestion du stock"]);
    expect([placed.waiting, back([placed], placed.after).doc === SALMA]).toEqual([[], true]);
    const edited = { ...asks.after, summary: "Écrit à la main." };
    const later = withJob(asks, edited, "exp-1");
    expect(back([later], later.after).doc).toBe(edited);
  });

  it("does not tell the AI a phone number, also not with the next message", () => {
    const told = turn(SALMA, [{ do: "contact", field: "phone", text: "0612345678" }, { do: "skill", text: "Word" }]);
    expect(told.after.basics.phone).toBe("0612345678");
    expect(told.done).toHaveLength(2);
    expect(told.did).toBe("added: Word");
  });
});

describe("a CV that was adapted to a job post", () => {
  const offer: JobOffer = {
    title: "Vendeuse",
    sector: "sales",
    field: "same",
    fits: ["exp-1"],
    asks: [
      { job: "Encaissement", cv: "Encaissement", kind: "task", must: true, met: true },
      { job: "Word", cv: "Word", kind: "skill", must: true, met: false },
    ],
  };
  const hidden: HiddenPart = { section: "experience", id: "exp-2", text: "Service en salle", original: ["Je servais en salle"] };

  it("keeps its score, its hidden parts and the user's own text", () => {
    const score = atsScore(SALMA, offer);
    const { doc } = applyEdits(SALMA, [{ do: "remove", spot: spot("L2") }]);
    expect(atsScore(doc, offer)).toBe(score);
    expect(atsScore(applyEdits(doc, [{ do: "skill", text: "Word" }]).doc, offer)).toBeGreaterThan(score);
    expect(putBack(doc, hidden).experience[1].bullets).toEqual(["Prise de commandes", "Service en salle"]);
    const before = { ...SALMA, summary: "Mes mots à moi." };
    expect(ownText({ before, after: SALMA }, doc)).toMatchObject({ summary: "Mes mots à moi.", languages: ["Arabe", "Français"] });
  });
});

describe("a phone number or an address in a message", () => {
  const only = (message: string) => {
    const { edits, rest } = readContact(message);
    return [edits.map((e) => (e.do === "contact" ? [e.field, e.text] : e)), rest];
  };
  it.each([
    ["mon numéro est 06 12 34 56 78", "phone", "06 12 34 56 78"],
    ["beddel nmra dyali 0612345678", "phone", "0612345678"],
    ["رقم الهاتف ديالي هو +212 612-345678", "phone", "+212 612-345678"],
    ["mon e-mail : hamza.test@example.com", "email", "hamza.test@example.com"],
    ["zid linkedin dyali https://www.linkedin.com/in/hamza/?utm=x", "link", "linkedin.com/in/hamza"],
    ["je m'appelle salma benali", "name", "Salma Benali"],
    ["smiti hamza", "name", "Hamza"],
    ["سميتي سلمى بنعلي", "name", "سلمى بنعلي"],
  ])("needs no AI: “%s”", (message, field, text) => {
    expect(only(message)).toEqual([[[field, text]], ""]);
  });

  it("is taken out of what the AI reads", () => {
    const { edits, rest } = readContact("mon numéro est 0612345678 et enlève l'anglais");
    expect(edits).toHaveLength(1);
    expect(rest).toBe("mon numéro est [phone] et enlève l'anglais");
    expect(readContact("smiti salma w zid Excel").rest).toBe("[name] w zid Excel");
  });

  it("is not seen in dates, or in other messages", () => {
    for (const message of ["khdemt mn 2019 7ta 2021 f Fes", "2019 - 2021", "zid 3amayn f supermarket", "j'ai vendu 1 200 000 produits"]) {
      expect(readContact(message), message).toEqual({ edits: [], rest: message });
    }
  });
});
