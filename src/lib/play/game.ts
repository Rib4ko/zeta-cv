import { askState, gapsIn } from "../ats-score";
import { openChecks } from "../claim-check";
import type { JobAsk, JobOffer, ResumeDocument } from "../schema";

/** Three ways to play the same thing: making a CV fit a job post, with only what is true. */
export const GAMES = ["taxi", "tifo", "niveau"] as const;
export type Game = (typeof GAMES)[number];
export const isGame = (value: string): value is Game => (GAMES as readonly string[]).includes(value);

/** In Morocco each city has its own petit taxi, so each job post gets its own city. */
export const CITIES = ["casa", "rabat", "marrakech", "tanger"] as const;
export type City = (typeof CITIES)[number];
export const cityFor = (trip: number): City => CITIES[Math.max(0, trip) % CITIES.length];

export type Answer = "yes" | "no" | "open";
export interface Stop {
  ask: JobAsk;
  /** Its place in the job post's list. */
  index: number;
  answer: Answer;
}

/** What the CV did not show when the AI was done, the most important first. A diploma takes more than a yes. */
export function stopsFor(after: ResumeDocument, doc: ResumeDocument, offer: JobOffer, no: string[]): Stop[] {
  return offer.asks
    .map((ask, index) => ({ ask, index }))
    .filter(({ ask }) => ask.kind !== "diploma" && askState(after, ask) === "missing")
    .sort((a, b) => Number(b.ask.must) - Number(a.ask.must))
    .map(({ ask, index }) => ({
      ask,
      index,
      answer: askState(doc, ask) !== "missing" ? "yes" : no.includes(ask.cv) ? "no" : "open",
    }));
}

const without = (list: string[], item: string) => list.filter((x) => x !== item);

/** Takes back a yes. Only the item itself goes, never a line that also speaks of it. */
export function dropAsk(doc: ResumeDocument, ask: JobAsk): ResumeDocument {
  return {
    ...doc,
    skills: doc.skills
      .map((g) => ({ ...g, items: without(g.items, ask.cv) }))
      .filter((g) => g.items.length > 0 || g.group !== ""),
    languages: without(doc.languages, ask.cv),
    certifications: without(doc.certifications, ask.cv),
  };
}

/** False when a job on the CV shows it, because that is no longer a simple yes. */
export const canDrop = (doc: ResumeDocument, ask: JobAsk): boolean =>
  askState(dropAsk(doc, ask), ask) === "missing";

export const MISSIONS = ["introduce", "skills", "proof", "read", "send"] as const;
export type Mission = (typeof MISSIONS)[number];

/** Things that happened and can't be seen on the CV. */
export type Mark = "no-proof" | "read" | "sent" | "arrived";

export function missionsDone(at: {
  after: ResumeDocument;
  doc: ResumeDocument;
  offer: JobOffer;
  no: string[];
  marks: Mark[];
}): Record<Mission, boolean> {
  const { after, doc, offer, no, marks } = at;
  const proved = offer.asks.some((a) => askState(doc, a) === "shown" && askState(after, a) !== "shown");
  return {
    introduce: gapsIn(doc).length === 0,
    skills: stopsFor(after, doc, offer, no).every((s) => s.answer !== "open"),
    proof: doc.experience.length > after.experience.length || proved || marks.includes("no-proof"),
    read: marks.includes("read") && openChecks(doc).length === 0,
    send: marks.includes("sent"),
  };
}

export type Question = { kind: "present" } | { kind: "change"; from: string; to: string } | { kind: "example"; what: string };

/** What an interviewer is likely to ask about this very CV: how they changed trade, and what they just added. */
export function interviewFor(before: ResumeDocument, after: ResumeDocument, doc: ResumeDocument, offer: JobOffer): Question[] {
  const from = before.experience[0]?.role || before.basics.headline;
  const isNew = (ask: JobAsk) => (ask.kind === "task" || ask.kind === "tool") && askState(doc, ask) !== "missing";
  const asks = offer.asks.filter(isNew);
  // The ones added last are the ones they have thought about least.
  const added = asks.filter((a) => askState(after, a) === "missing");
  const examples = [...added, ...asks.filter((a) => !added.includes(a))].slice(0, 3);
  return [
    { kind: "present" },
    ...(offer.field === "different" && from ? [{ kind: "change" as const, from, to: offer.title }] : []),
    ...examples.map((a) => ({ kind: "example" as const, what: a.cv })),
  ];
}

export interface PlayState {
  /** What the user said no to, by CV. */
  no: Record<string, string[]>;
  marks: Record<string, Mark[]>;
  /** The CVs that were played, in order. */
  trips: string[];
  sound: boolean;
}

export const NEW_PLAY: PlayState = { no: {}, marks: {}, trips: [], sound: false };
export const PLAY_KEY = "zeta_cv_play_v1";

export function readPlay(raw: string | null): PlayState {
  try {
    const saved = JSON.parse(raw ?? "null");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? { ...NEW_PLAY, ...saved } : NEW_PLAY;
  } catch {
    return NEW_PLAY;
  }
}
