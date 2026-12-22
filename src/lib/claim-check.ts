import { hasText } from "./edit-resume";
import type { ResumeDocument } from "./schema";

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/**
 * Only the digits of each number, so "2.4M" and "2,4 M" or "42%" and "٤٢٪" count as the same one
 * after a translation. Plain years are left out.
 */
function numbersIn(text: string): string[] {
  const latin = text.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
  return (latin.match(/\d+(?:[.,\u202f\u00a0 ]\d{3}\b)*(?:[.,]\d+)?/g) ?? [])
    .map((n) => n.replace(/\D/g, ""))
    .filter((n) => !/^(19|20)\d{2}$/.test(n));
}

/**
 * Marks what the user should check before sending the CV: any number that is not in their own text,
 * and anything the AI says it stretched. Numbers the AI did not mention changing are listed too.
 */
export function runClaimCheck(doc: ResumeDocument, sourceText: string): ResumeDocument {
  const known = new Set(numbersIn(sourceText));
  const hasNewNumber = (text: string) => numbersIn(text).some((n) => !known.has(n));

  const aiChanges = doc.aiChanges.map((change) => ({
    ...change,
    ungroundedClaim:
      hasNewNumber(change.revised) ||
      change.changeType === "embellished" ||
      change.changeType === "added",
  }));

  const listed = new Set(aiChanges.map((c) => c.revised));
  const texts: [string, string][] = [
    ["summary", doc.summary],
    ...doc.experience.flatMap((e) => e.bullets.map((b): [string, string] => ["experience", b])),
    ...doc.projects.map((p): [string, string] => ["projects", p.description]),
    ...doc.education.map((e): [string, string] => ["education", e.details]),
  ];
  const unlisted = texts
    .filter(([, text]) => !listed.has(text) && hasNewNumber(text))
    .map(([section, text]) => toCheck(section, text));

  return { ...doc, aiChanges: [...aiChanges, ...unlisted] };
}

/** An entry in the list of changes for a line the AI did not tell us about. */
const toCheck = (section: string, revised: string): ResumeDocument["aiChanges"][number] => ({
  section,
  target: "",
  original: "",
  revised,
  changeType: "added",
  reason: "",
  ungroundedClaim: true,
});

/**
 * Marks text the AI wrote where the user had left a part empty, such as the duties of a job that
 * had none. It has nothing to base that on, and it does not always mention it.
 */
export function flagFilledBlanks(before: ResumeDocument, next: ResumeDocument): ResumeDocument {
  /** The same entry in the earlier CV: by place, or by name when the lists differ in length. */
  const find = <T,>(was: T[], now: T[], i: number, name: (item: T) => string) =>
    was.length === now.length
      ? was[i]
      : was.find((x) => name(x).trim().toLowerCase() === name(now[i]).trim().toLowerCase());

  const filled: [string, string][] = [
    ...next.experience.flatMap((job, i): [string, string][] => {
      const old = find(before.experience, next.experience, i, (e) => e.company);
      return old?.bullets.some(hasText) ? [] : job.bullets.map((b) => ["experience", b]);
    }),
    ...next.projects.flatMap((p, i): [string, string][] => {
      const old = find(before.projects, next.projects, i, (x) => x.name);
      return hasText(old?.description ?? "") ? [] : [["projects", p.description]];
    }),
    ...next.education.flatMap((e, i): [string, string][] => {
      const old = find(before.education, next.education, i, (x) => x.school);
      return hasText(old?.details ?? "") ? [] : [["education", e.details]];
    }),
  ];
  const added = new Map(filled.filter(([, text]) => hasText(text)).map(([s, text]) => [text, s]));
  const aiChanges = next.aiChanges.map((c) =>
    added.delete(c.revised) ? { ...c, ungroundedClaim: true } : c
  );
  return { ...next, aiChanges: [...aiChanges, ...[...added].map(([text, s]) => toCheck(s, text))] };
}

/** Everything a reader sees on the CV, in one string. */
function visibleText(doc: ResumeDocument): string {
  return [
    doc.basics.headline,
    doc.summary,
    ...doc.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...doc.projects.flatMap((p) => [p.name, p.meta, p.description]),
    ...doc.education.flatMap((e) => [e.degree, e.school, e.details]),
    ...doc.skills.flatMap((s) => [s.group, ...s.items]),
    ...doc.certifications,
    ...doc.languages,
  ].join("\n");
}

/** What the user should still check: flagged, and still on the CV as the AI wrote it. */
export function openChecks(doc: ResumeDocument): ResumeDocument["aiChanges"] {
  const text = visibleText(doc);
  return doc.aiChanges.filter((c) => c.ungroundedClaim && c.revised && text.includes(c.revised));
}

/**
 * Keeps only the words that really are in the job post and really are missing from the CV. The AI
 * proposes them, because picking out what matters takes an understanding of all three languages.
 */
export function confirmMissingWords(
  proposed: string[],
  doc: ResumeDocument,
  jobDescription: string
): string[] {
  const job = jobDescription.toLowerCase();
  const cv = visibleText(doc).toLowerCase();
  const unique = [...new Map(proposed.map((w) => [w.trim().toLowerCase(), w.trim()])).entries()];
  return unique
    .filter(([low]) => low.length > 1 && low.length <= 40 && job.includes(low) && !cv.includes(low))
    .map(([, word]) => word)
    .slice(0, 8);
}
