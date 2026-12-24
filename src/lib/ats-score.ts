import { stems } from "./claim-check";
import { hasText, withoutBlanks } from "./edit-resume";
import type { JobAsk, JobOffer, ResumeDocument } from "./schema";
import { mentions } from "./utils";

/**
 * How well a CV answers a job post, from 0 to 100. There is no official score: this is our estimate
 * of what software that searches CVs for the words of a job post would find.
 */
const POINTS = { asks: 70, title: 10, field: 10, contact: 4, dates: 3, summary: 3 };

/** A skill that nothing on the CV shows is worth half of one that a job or project shows. */
const ONLY_LISTED = 0.5;

/** True when one line has all the words of the term, in any order and form. */
function shows(lines: string[], term: string): boolean {
  const wanted = stems(term);
  // Short names such as SAP have no stem, and have to be there as they are.
  const names = (term.match(/[\p{L}\p{N}+#]+/gu) ?? []).filter((w) => w.length <= 3 && /\p{Lu}/u.test(w) && w === w.toUpperCase());
  return lines.some((line) => {
    if (mentions(line, term)) return true;
    const has = stems(line);
    return wanted.length > 0 && wanted.every((w) => has.includes(w)) && names.every((n) => mentions(line, n));
  });
}

/** Lines in which somebody shows what they did. */
const proofIn = (doc: ResumeDocument) => [
  ...doc.experience.flatMap((e) => [e.role, ...e.bullets]),
  ...doc.projects.flatMap((p) => [p.name, p.meta, p.description]),
  ...doc.education.flatMap((e) => [e.degree, e.details]),
];

/** Everything else on the CV that names a skill, a language or a certificate. */
const listedIn = (doc: ResumeDocument) => [
  doc.summary,
  ...doc.skills.flatMap((s) => [s.group, ...s.items]),
  ...doc.languages,
  ...doc.certifications,
];

export type AskState = "shown" | "listed" | "missing";

/** Whether a job shows it, the CV only lists it, or it is not there. */
export function askState(input: ResumeDocument, ask: JobAsk): AskState {
  const doc = withoutBlanks(input);
  const found = (lines: string[]) => shows(lines, ask.job) || shows(lines, ask.cv);
  const listed = found(listedIn(doc));
  // Nobody shows a driving licence in a job, so naming it is enough.
  if (ask.kind !== "tool" && ask.kind !== "task") {
    return ask.met || listed || found(proofIn(doc)) ? "shown" : "missing";
  }
  if (found(proofIn(doc))) return "shown";
  return listed ? "listed" : "missing";
}

export type Gap = "contact" | "dates" | "summary";

/** What every reader expects on a CV and this one lacks. */
export function gapsIn(input: ResumeDocument): Gap[] {
  const doc = withoutBlanks(input);
  return [
    ...(hasText(doc.basics.email) && hasText(doc.basics.phone) ? [] : ["contact" as const]),
    ...(doc.experience.length && doc.experience.every((e) => hasText(e.period)) ? [] : ["dates" as const]),
    ...(hasText(doc.summary) ? [] : ["summary" as const]),
  ];
}

export const GAP_POINTS: Record<Gap, number> = { contact: POINTS.contact, dates: POINTS.dates, summary: POINTS.summary };

/** Before rounding, so that small steps add up. */
function exactScore(doc: ResumeDocument, offer: JobOffer): number {
  const weight = (ask: JobAsk) => (ask.must ? 2 : 1);
  const total = offer.asks.reduce((sum, ask) => sum + weight(ask), 0);
  const worth: Record<AskState, number> = { shown: 1, listed: ONLY_LISTED, missing: 0 };
  const got = offer.asks.reduce((sum, ask) => sum + weight(ask) * worth[askState(doc, ask)], 0);
  const title = stems(offer.title);
  const headline = stems(doc.basics.headline);
  const sameTitle = title.length > 0 && title.filter((w) => headline.includes(w)).length >= title.length / 2;
  const lacks = gapsIn(doc);
  return (
    (total ? (POINTS.asks * got) / total : 0) +
    (sameTitle ? POINTS.title : 0) +
    (doc.experience.some((e) => offer.fits.includes(e.id)) ? POINTS.field : 0) +
    (["contact", "dates", "summary"] as const).reduce((sum, g) => sum + (lacks.includes(g) ? 0 : POINTS[g]), 0)
  );
}

export const atsScore = (doc: ResumeDocument, offer: JobOffer): number => Math.round(exactScore(doc, offer));

/** Points a change would add, at least 1 when it helps at all. */
export function gain(from: ResumeDocument, to: ResumeDocument, offer: JobOffer): number {
  const more = exactScore(to, offer) - exactScore(from, offer);
  return more <= 0.01 ? 0 : Math.max(1, atsScore(to, offer) - atsScore(from, offer));
}

/** Points for showing it in a job, when the CV only lists it. */
export function gainInJob(ask: JobAsk, offer: JobOffer): number {
  const total = offer.asks.reduce((sum, a) => sum + (a.must ? 2 : 1), 0);
  return Math.max(1, Math.round((POINTS.asks * (ask.must ? 2 : 1) * (1 - ONLY_LISTED)) / total));
}
