import { namesNoDiploma, saysWhyLeft } from "./clean-cv";
import { hasText } from "./edit-resume";
import { spanOf, yearOf, type Span } from "./periods";
import type { ResumeDocument } from "./schema";
import { plain } from "./utils";

/**
 * What an employer would stumble over, and only the person can explain or change. It is shown in the
 * app and never on the CV. `index` is the job or school it is about.
 */
export type Advice =
  | { kind: "overlap"; index: number; jobs: [string, string]; year: number }
  | { kind: "gap"; from: number; to: number }
  | { kind: "email" }
  | { kind: "vague"; index: number; line: string }
  | { kind: "whyLeft"; index: number; line: string }
  | { kind: "diploma"; index: number; school: string };

type JobPart = "role" | "company" | "location" | "period";
/** What the finished CV still lacks. `id` is the job's own, which stays when the list changes. */
export type Missing =
  | { kind: "name" | "phone" | "address" | "town" | "skills" | "summary" }
  | { kind: "job"; index: number; id: string; name: string; lacks: JobPart[] }
  | { kind: "tasks"; index: number; id: string; name: string };
export type Fix = Missing | Advice;

/** A break this long is one an employer asks about. */
const LONG = 12;

/** Nicknames that many addresses have. Short ones count only as a word of their own. */
const NICKNAME =
  /gamer|gaming|sexy|princess|killer|ninja|crazy|hacker|playboy|bad(boy|girl)|cool(boy|girl|kid)|swag|habib[ia]|bogoss|(^|[^a-z])(cool|boy|girl|king|queen|love|lover|baby|boss|star|beau|belle|420|666|69)([^a-z]|$)|^x{2,}|x{2,}$/i;
export const isNickname = (email: string) => NICKNAME.test(email.split("@")[0]);

const SMALL = /^(a|an|the|of|on|in|for|with|and|or|to|at|my|our|their|some|other|le|la|les|l|du|de|des|d|un|une|et|ou|en|au|aux|dans|sur|pour|avec|mon|ma|mes|في|من|على|مع|و)$/;
/** Words that fit every job, so a line made of them says nothing. */
const EMPTY =
  /^(work(s|ed|ing)?|do|does|did|done|make|made|help(s|ed|ing)?|handled?|attend(ed)?|participated?|took|part|was|were|website|site|project|meetings?|company|travail|travaill[ée]r?|participation|aide|site|projets?|r[ée]unions?|entreprise|العمل|عمل|المساعدة|الموقع|المشروع)$/;
const FILLER = /^(stuff|things?|tasks?|duties|various|everything|etc|trucs?|choses?|t[âa]ches?|divers(es)?|أشياء|مهام|أمور)$/;

/** "Work on the website": true, and no help to anybody who has to choose. */
export function isVague(line: string): boolean {
  if (/\d/.test(line)) return false;
  const words = plain(line).split(" ").filter((w) => w && !SMALL.test(w));
  const telling = words.filter((w) => !EMPTY.test(w) && !FILLER.test(w));
  return words.length > 0 && telling.length <= (words.some((w) => FILLER.test(w)) ? 2 : 0);
}

/** Both jobs at the same time, even if a year without a month is read the kindest way. */
const overlaps = (a: Span, b: Span) => {
  const [first, second] = a.start[0] <= b.start[0] ? [a, b] : [b, a];
  const latestStart = second.start[1];
  const isExact = second.start[0] === latestStart;
  return isExact ? latestStart < first.end[0] : latestStart <= first.end[0];
};

export function adviceFor(doc: ResumeDocument, today = new Date()): Advice[] {
  const jobs = doc.experience
    .map((job, index) => ({ job, index, span: spanOf(job.period, today) }))
    .filter(({ job }) => [job.role, job.company, ...job.bullets].some(hasText));
  const advice: Advice[] = [];

  for (const { job, index } of jobs) {
    const line = job.bullets.find(saysWhyLeft);
    if (line) advice.push({ kind: "whyLeft", index, line });
  }

  const dated = jobs.flatMap(({ job, index, span }) => (span ? [{ name: job.role || job.company, index, span }] : []));
  for (const [i, a] of dated.entries()) {
    const b = dated.slice(i + 1).find((x) => overlaps(a.span, x.span));
    if (!b) continue;
    advice.push({ kind: "overlap", index: a.index, jobs: [a.name, b.name], year: yearOf(Math.max(a.span.start[1], b.span.start[1])) });
    break;
  }

  // A job without a clear date may be what fills the gap.
  if (dated.length > 1 && dated.length === jobs.length) {
    const studies = doc.education.flatMap((e) => spanOf(e.period, today) ?? []);
    const busy = [...dated.map((d) => d.span), ...studies].sort((a, b) => a.start[0] - b.start[0]);
    const firstJob = Math.min(...dated.map((d) => d.span.start[0]));
    let until: number | null = null;
    for (const { start, end } of busy) {
      if (until !== null && until >= firstJob && start[0] - until - 1 >= LONG) {
        advice.push({ kind: "gap", from: yearOf(until), to: yearOf(start[0]) });
        break;
      }
      until = Math.max(until ?? 0, end[1]);
    }
  }

  if (isNickname(doc.basics.email)) advice.push({ kind: "email" });

  doc.education.forEach((school, index) => {
    if (hasText(school.school) && namesNoDiploma(school)) advice.push({ kind: "diploma", index, school: school.school });
  });

  for (const { job, index } of jobs) {
    const line = job.bullets.find((b) => hasText(b) && !saysWhyLeft(b) && isVague(b));
    if (line) advice.push({ kind: "vague", index, line });
  }
  return advice;
}

/** What an employer needs, but the CV does not say. */
function missingFrom(doc: ResumeDocument): Missing[] {
  const { name, phone, email, location } = doc.basics;
  const missing: Missing[] = [];
  if (!hasText(name)) missing.push({ kind: "name" });
  if (!hasText(phone)) missing.push({ kind: "phone" });
  if (!hasText(email)) missing.push({ kind: "address" });
  if (!hasText(location)) missing.push({ kind: "town" });
  doc.experience.forEach((job, index) => {
    const tasks = job.bullets.some(hasText);
    if (!tasks && ![job.role, job.company].some(hasText)) return;
    const { id } = job;
    const nowhere = !hasText(job.company) && !hasText(job.location);
    const lacks = (["role", "company", "location", "period"] as const).filter(
      // A name or a town is enough to say where it was.
      (part) => !hasText(job[part]) && (nowhere || (part !== "company" && part !== "location"))
    );
    if (lacks.length) missing.push({ kind: "job", index, id, name: job.role.trim(), lacks });
    if (!tasks) missing.push({ kind: "tasks", index, id, name: (hasText(job.role) ? job.role : job.company).trim() });
  });
  if (!doc.skills.some((group) => group.items.some(hasText))) missing.push({ kind: "skills" });
  if (!hasText(doc.summary)) missing.push({ kind: "summary" });
  return missing;
}

/** Without the first ones nobody calls back. The last ones only make a good CV better. */
const ORDER: Fix["kind"][] = [
  "name", "phone", "whyLeft", "job", "tasks", "address", "overlap", "email", "skills", "town", "summary", "vague", "diploma", "gap",
];
/** Everything worth improving, the most important first. */
export const toImprove = (doc: ResumeDocument, today = new Date()): Fix[] =>
  [...missingFrom(doc), ...adviceFor(doc, today)].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));

/** What a point is about, whatever else changes on the CV, to remember that somebody put it off. */
export function fixKey(fix: Fix): string {
  switch (fix.kind) {
    case "job":
    case "tasks": return `${fix.kind}:${fix.id}`;
    case "vague":
    case "whyLeft": return `${fix.kind}:${fix.line}`;
    case "diploma": return `${fix.kind}:${fix.school}`;
    case "overlap": return `${fix.kind}:${fix.year}`;
    case "gap": return `${fix.kind}:${fix.from}`;
    default: return fix.kind;
  }
}
