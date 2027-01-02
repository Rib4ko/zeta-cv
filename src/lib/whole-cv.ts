import type { Improvement } from "./autosave";
import type { Done } from "./cv-edits";
import { withoutPerson } from "./cv-edits";
import { hasText, pathKey } from "./edit-resume";
import type { AiChange, HiddenPart, ResumeDocument, ResumeLanguage } from "./schema";
import { plain } from "./utils";
import { ownText } from "./versions";

/** What Karim can do with the whole CV at once. */
export const WHOLE_KINDS = ["rewrite", "shorter", "translate"] as const;
export type WholeKind = (typeof WHOLE_KINDS)[number];
export const isWhole = (kind: string): kind is WholeKind => (WHOLE_KINDS as readonly string[]).includes(kind);

/** The language somebody is most likely to want next. */
export const otherLanguage = (language: ResumeLanguage): ResumeLanguage => (language === "fr" ? "ar" : "fr");

export type WholePlan =
  /** They wrote it in that language themselves, so there is nothing to translate. */
  | { ready: ResumeDocument }
  | { base: ResumeDocument; post: string; level: Improvement["level"]; body: object };

/**
 * What to ask the AI for. Another wording starts from the person's own text, so that several tries never
 * drift away from the truth. A shorter CV and a translation start from the CV they see. A CV that was
 * adapted to a job post stays adapted to it.
 */
export function planWhole(kind: WholeKind, to: ResumeLanguage | undefined, now: ResumeDocument, last: Improvement | null): WholePlan {
  const language = (kind === "translate" && to) || now.language;
  const ask = (base: ResumeDocument, post: string, level: Improvement["level"], more: object = {}): WholePlan => ({
    base,
    post,
    level,
    body: { doc: withoutPerson(base), jobDescription: post, language, level, ...more },
  });
  if (kind === "shorter") return ask(now, "", 0, { shorter: true });
  const own = last ? ownText(last, now) : now;
  if (last && hasText(last.post)) return ask(own, last.post, 5);
  if (kind === "rewrite") return ask(own, "", 2);
  return own.language === language ? { ready: own } : ask(now, "", 0);
}

/** The AI never gets the name, the contact details or the photo, so they are put back. */
export const withPerson = (doc: ResumeDocument, { basics }: ResumeDocument): ResumeDocument => ({
  ...doc,
  basics: {
    ...doc.basics,
    name: basics.name,
    phone: basics.phone,
    email: basics.email,
    links: basics.links,
    photoDataUrl: basics.photoDataUrl,
  },
});

/** What was still to be checked by the person stays so, also when it is said in fewer words. */
export function keepChecks(changes: AiChange[], before: AiChange[]): AiChange[] {
  const open = before.filter((c) => c.ungroundedClaim && hasText(c.revised));
  const isOpen = (c: AiChange) => c.ungroundedClaim || open.some((o) => c.original.includes(o.revised));
  return [...before, ...changes.map((c) => (isOpen(c) ? { ...c, ungroundedClaim: true } : c))];
}

/** Every text of the CV that can change by itself. */
const textsOf = (doc: ResumeDocument): string[] => [
  doc.basics.headline,
  doc.summary,
  ...doc.experience.flatMap((e) => [e.period, ...e.bullets]),
  ...doc.projects.map((p) => p.description),
  ...doc.education.flatMap((e) => [e.degree, e.period, e.details]),
  ...doc.skills.flatMap((g) => g.items),
];

/**
 * What the person sees change, from the CV on their screen to the new one. `changes` tells it from their
 * own text, which can be older than what they see.
 */
export function whatChanged(now: ResumeDocument, next: ResumeDocument, changes: AiChange[], hidden: HiddenPart[] = []): Done[] {
  const seen = new Set(textsOf(now));
  const changed = changes.flatMap(({ section, original, revised }): Done[] => {
    if (section === "skills") {
      const added = revised.split(", ").filter((item) => hasText(item) && !seen.has(item));
      return added.length ? [{ how: "added", text: added.join(", ") }] : [];
    }
    if (!hasText(revised) || seen.has(revised)) return [];
    return [hasText(original) ? { how: "changed", text: revised, was: original } : { how: "added", text: revised }];
  });
  const before = [...seen].map(plain);
  const after = new Set(textsOf(next).map(plain));
  const gone = hidden
    .filter((part) => !after.has(plain(part.text)) && [part.text, ...part.original].some((x) => hasText(x) && before.includes(plain(x))))
    .map((part): Done => ({ how: "removed", text: part.text }));
  return [...changed, ...gone];
}

/** Where these texts stand on the CV, to show them in yellow. */
export function marksOf(doc: ResumeDocument, done: Done[]): string[] {
  const texts = new Set(done.filter((d) => d.how !== "removed").map((d) => d.text));
  const has = (...some: string[]) => some.some((x) => hasText(x) && texts.has(x));
  const added = [...texts].flatMap((x) => x.split(", "));
  return [
    ...(has(doc.basics.headline) ? ["headline"] : []),
    ...(has(doc.summary) ? ["summary"] : []),
    ...doc.experience.flatMap((e, index) => [
      ...(has(e.period) ? [pathKey({ section: "experience", index })] : []),
      ...e.bullets.flatMap((text, bullet) => (has(text) ? [pathKey({ section: "experience", index, bullet })] : [])),
    ]),
    ...doc.projects.flatMap((p, index) => (has(p.description) ? [pathKey({ section: "projects", index })] : [])),
    ...doc.education.flatMap((e, index) => (has(e.degree, e.period, e.details) ? [pathKey({ section: "education", index })] : [])),
    ...doc.skills.flatMap((g, index) => (g.items.some((x) => added.includes(x)) ? [pathKey({ section: "skills", index })] : [])),
  ];
}
