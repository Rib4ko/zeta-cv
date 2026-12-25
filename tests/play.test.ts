import { describe, expect, it } from "vitest";
import { askState, atsScore } from "@/lib/ats-score";
import { PLAY_MESSAGES } from "@/lib/i18n/play";
import { addAsk, addJob } from "@/lib/offer-edits";
import { EXAMPLE_CV, EXAMPLE_POST, exampleAnswer } from "@/lib/play/example";
import { canDrop, cityFor, dropAsk, interviewFor, missionsDone, NEW_PLAY, readPlay, stopsFor, type Mark } from "@/lib/play/game";
import type { JobOffer, ResumeDocument } from "@/lib/schema";

const body = { doc: EXAMPLE_CV, jobDescription: EXAMPLE_POST, level: 5 };
const answer = exampleAnswer("improve", body) as unknown as { document: ResumeDocument; offer: JobOffer };
const { document: after, offer } = answer;
const open = stopsFor(after, after, offer, []);

describe("the example", () => {
  it("has an answer only for its own CV, job and option", () => {
    expect(answer.document.basics.name).toBe(EXAMPLE_CV.basics.name);
    expect(exampleAnswer("improve", { ...body, level: 2 })).toBeNull();
    expect(exampleAnswer("improve", { ...body, jobDescription: "Autre" })).toBeNull();
    expect(exampleAnswer("improve", { ...body, doc: after })).toBeNull();
    expect(exampleAnswer("import", body)).toBeNull();
  });
});

describe("questions", () => {
  it("asks what the CV does not show, required things first, and leaves diplomas out", () => {
    expect(open.length).toBeGreaterThan(4);
    for (const { ask, answer } of open) {
      expect(ask.kind).not.toBe("diploma");
      expect(answer).toBe("open");
    }
    const must = open.map((s) => s.ask.must);
    expect(must).toEqual([...must].sort((a, b) => Number(b) - Number(a)));
  });

  it("keeps every question in its place once it is answered", () => {
    const yes = addAsk(after, open[1].ask);
    const now = stopsFor(after, yes, offer, [open[0].ask.cv]);
    expect(now.map((s) => s.index)).toEqual(open.map((s) => s.index));
    expect(now.slice(0, 3).map((s) => s.answer)).toEqual(["no", "yes", "open"]);
  });

  it("gives no points for a no", () => {
    const no = open.map((s) => s.ask.cv);
    expect(stopsFor(after, after, offer, no).every((s) => s.answer === "no")).toBe(true);
    expect(missionsDone({ after, doc: after, offer, no, marks: [] }).skills).toBe(true);
    expect(atsScore(after, offer)).toBeLessThan(50);
  });

  it("takes a yes back without a trace, for every kind", () => {
    for (const { ask } of open) {
      const yes = addAsk(after, ask);
      expect(askState(yes, ask)).not.toBe("missing");
      expect(canDrop(yes, ask)).toBe(true);
      expect(dropAsk(yes, ask)).toEqual(after);
    }
  });

  it("does not take back what a job shows", () => {
    const { ask } = open[0];
    const job = { role: "Vendeur", company: "", location: "", period: "2020", bullets: [ask.cv] };
    const { doc } = addJob(addAsk(after, ask), job);
    expect(canDrop(doc, ask)).toBe(false);
    expect(dropAsk(doc, ask).experience).toEqual(doc.experience);
  });
});

describe("missions", () => {
  const all = (doc: ResumeDocument, marks: Mark[] = [], no: string[] = []) => missionsDone({ after, doc, offer, no, marks });

  it("starts with what the CV has already", () => {
    expect(all(after)).toEqual({ introduce: true, skills: false, proof: false, read: false, send: false });
    expect(all({ ...after, summary: "" }).introduce).toBe(false);
  });

  it("counts an added experience, or having none, as the proof", () => {
    const { doc } = addJob(after, { role: "Vendeur", company: "", location: "", period: "2020", bullets: ["Vente"] });
    expect(all(doc).proof).toBe(true);
    expect(all(after, ["no-proof"]).proof).toBe(true);
  });

  it("can't be read while a line still needs a check", () => {
    const revised = after.experience[0].bullets[0];
    const doubt = { section: "experience" as const, original: "", revised, reason: "", changeType: "added" as const, ungroundedClaim: true };
    expect(all(after, ["read"]).read).toBe(true);
    expect(all({ ...after, aiChanges: [{ ...after.aiChanges[0], ...doubt }] }, ["read"]).read).toBe(false);
  });

  it("opens the gate without a single invented yes", () => {
    const no = open.map((s) => s.ask.cv);
    expect(Object.values(all(after, ["no-proof", "read", "sent"], no)).every(Boolean)).toBe(true);
  });
});

describe("interview", () => {
  it("asks about the change of trade and about what was just added", () => {
    const doc = addAsk(after, open[0].ask);
    const questions = interviewFor(EXAMPLE_CV, after, doc, offer);
    expect(questions[0]).toEqual({ kind: "present" });
    expect(questions[1]).toEqual({ kind: "change", from: "Ingénieur IA", to: "Commercial" });
    expect(questions[2]).toEqual({ kind: "example", what: open[0].ask.cv });
  });

  it("does not ask why somebody stays in their trade", () => {
    const kinds = interviewFor(EXAMPLE_CV, after, after, { ...offer, field: "same" }).map((q) => q.kind);
    expect(kinds).not.toContain("change");
  });
});

describe("saved games", () => {
  it("goes round the four cities", () => {
    expect([0, 1, 2, 3, 4, -1].map(cityFor)).toEqual(["casa", "rabat", "marrakech", "tanger", "casa", "casa"]);
  });
  it("starts anew when the save is damaged", () => {
    for (const raw of [null, "", "{", "[]", "3"]) expect(readPlay(raw)).toEqual(NEW_PLAY);
    expect(readPlay('{"sound":true}')).toEqual({ ...NEW_PLAY, sound: true });
  });
});

describe("texts", () => {
  const flat = (v: unknown, path = ""): [string, string][] =>
    typeof v === "string" ? [[path, v]] : typeof v === "function" ? [[path, String(v(3, 4))]] : Object.entries(v as object).flatMap(([k, x]) => flat(x, `${path}.${k}`));
  it("has every text, and Arabic in Arabic", () => {
    const keys = flat(PLAY_MESSAGES.en).map(([k]) => k);
    for (const lang of ["fr", "ar"] as const) expect(flat(PLAY_MESSAGES[lang]).map(([k]) => k)).toEqual(keys);
    for (const [path, text] of flat(PLAY_MESSAGES.ar)) expect(text, path).toMatch(/\p{Script=Arabic}/u);
  });
});
