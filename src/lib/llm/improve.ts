import { z } from "zod";
import type { ChangeLevel } from "../change-level";
import {
  confirmMissingWords,
  foreignWords,
  FRENCH_INFINITIVE,
  honestPart,
  modestyOf,
  namedTerms,
  numbersIn,
  overstatedTasks,
  problemsWith,
  stems,
  styleProblems,
  type ClaimContext,
} from "../claim-check";
import { hasText, withoutBlanks } from "../edit-resume";
import { getDirection } from "../language";
import { resumeToText } from "../resume-text";
import type { AiChange, ResumeDocument, ResumeLanguage, SkillGroup } from "../schema";
import { cleanPlainText, mentions, plain } from "../utils";
import { labelsRequest, matchRequest, repairRequest, writeRequest, type Label, type Repair } from "./prompts";
import { askLlm } from "./provider";
import type { Asker } from "./types";

export interface ImproveArgs {
  doc: ResumeDocument;
  jobDescription: string;
  language: ResumeLanguage;
  level: ChangeLevel;
}

export interface Improved {
  document: ResumeDocument;
  /** Asked for by the job post and not on the CV. The user adds what is true. */
  missing: string[];
}

export type ImproveResult = Improved | { error: "busy" | "failed" };

const MatchSchema = z.object({
  matches: z.array(z.object({ line: z.string(), job: z.string() })),
  gaps: z.array(z.string()),
});
const RewriteSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  lines: z.array(z.object({ from: z.array(z.string()), text: z.string() })),
  skills: z.array(z.object({ group: z.string(), items: z.array(z.string()) })),
});
type Rewrite = z.infer<typeof RewriteSchema>;
const LabelsSchema = z.object({ labels: z.array(z.object({ id: z.string(), text: z.string() })) });
const RepairSchema = z.object({ lines: z.array(z.object({ id: z.string(), text: z.string() })) });

/**
 * Improves a CV without letting the AI near the facts: it only ever sees and returns lines with an
 * id, so jobs, titles, dates and contact details stay the user's own. What it writes is then
 * compared with the original line, and anything extra is corrected or thrown away.
 */
export async function improveCv(args: ImproveArgs, askers?: Asker[]): Promise<ImproveResult> {
  const doc = withoutBlanks(args.doc);
  const { level, language } = args;
  const post = args.jobDescription.trim();
  // Without the phone number and email, whose digits would "prove" things like "Windows 11".
  const source = resumeToText({ ...doc, basics: { ...doc.basics, phone: "", email: "", links: [] } });
  const lines = linesOf(doc);
  const cv = cvForAi(doc, lines, language);

  const translating =
    language === doc.language
      ? null
      : askLlm(labelsRequest(labelsOf(doc), language), (j) => LabelsSchema.parse(j), askers);
  const matching = post ? askLlm(matchRequest(cv, post), (j) => MatchSchema.parse(j), askers) : null;
  // Only the option that adapts to the job needs the comparison before it can write. The others
  // never show the job post to the writer, so nothing from it can slip into the CV.
  const compared = level === 5 ? await matching : null;
  // Without the comparison there is nothing to hold the writer back.
  if (compared && !compared.value) return { error: compared.rateLimited ? "busy" : "failed" };
  const match = compared?.value;
  const named = namedTerms(post);
  /** "Windows 11" is no match for a line about Windows, but something the CV lacks. */
  const goesFurther = (job: string) =>
    numbersIn(job).some((n) => !numbersIn(source).includes(n)) ||
    named.some((term) => mentions(job, term) && !mentions(source, term));
  const proposed = match?.matches ?? [];
  const matches = proposed.flatMap(({ line, job }) => {
    const text = lines.find((l) => l.id === line)?.text;
    const words = text && mentions(post, job) && !goesFurther(job) ? honestPart(job, text) : "";
    return hasText(words) ? [{ line, job: words }] : [];
  });
  const gapsIn = (proposed: string[] = []) => confirmMissingWords(proposed, source, post);
  // The writer can't be told to use a word and to avoid it.
  const tooFar = proposed.map((m) => m.job).filter(goesFurther);
  const gaps = gapsIn([...(match?.gaps ?? []), ...tooFar]).filter((g) => !matches.some((m) => mentions(m.job, g)));

  const written = await askLlm(
    writeRequest({ cv, level, language, job: level === 5 && post ? { post, gaps, matches } : undefined }),
    (j) => RewriteSchema.parse(j),
    askers
  );
  if (!written.value) return { error: written.rateLimited ? "busy" : "failed" };
  const labels = translating && (await translating);
  if (labels && !labels.value) return { error: labels.rateLimited ? "busy" : "failed" };

  const missing = level === 5 ? gaps : gapsIn((await matching)?.value?.gaps);
  const context: ClaimContext = {
    source,
    gaps: missing,
    named,
    skills: doc.skills.flatMap((s) => s.items),
    // In another language than the CV, no word of the job post would be on it.
    foreign:
      level === 5 && !translating
        ? foreignWords(post, source, ...matches.map((m) => m.job))
        : undefined,
  };
  const draft = readDraft(doc, lines, written.value, args);
  // Within each job, what the job post asks for comes first. The rest keeps the AI's order.
  const asked = (l: DraftLine) => Number(l.from.some((f) => matches.some((m) => m.line === f.id)));
  draft.lines.sort((a, b) => asked(b) - asked(a));
  await repair(doc, draft, matches, context, language, askers);
  return {
    document: assemble(doc, draft, written.value.skills, labels?.value?.labels ?? [], args, context),
    missing: missing.slice(0, 8),
  };
}

// ── What the AI gets to see ──────────────────────────────────────────────────

interface Line {
  id: string;
  text: string;
  section: "experience" | "projects" | "education";
  index: number;
  /** Belongs to a job the person has left. */
  ended?: boolean;
}

function linesOf(doc: ResumeDocument): Line[] {
  const all: Omit<Line, "id">[] = [
    ...doc.experience.flatMap((e, index) =>
      e.bullets.map((text) => ({
        text,
        section: "experience" as const,
        index,
        ended: hasText(e.period) && !CURRENT.test(e.period),
      }))
    ),
    ...doc.projects.map((p, index) => ({ text: p.description, section: "projects" as const, index })),
    ...doc.education.map((e, index) => ({ text: e.details, section: "education" as const, index })),
  ];
  return all.filter((l) => hasText(l.text)).map((l, i) => ({ ...l, id: `L${i + 1}` }));
}

const CURRENT = /pr[ée]sent|actuel|aujourd|en cours|current|now|today|الآن|حاليا|اليوم|الحاضر/i;

/** No name, phone or email: the AI has no use for them. */
function cvForAi(doc: ResumeDocument, lines: Line[], language: ResumeLanguage): string {
  const tense = (period: string) =>
    CURRENT.test(period) ? "current job" : language === "en" ? "ended, so write in the past tense" : "ended";
  const under = (section: Line["section"], index: number) =>
    lines
      .filter((l) => l.section === section && l.index === index)
      .map((l) => `${[l.id, ...modestyOf(l.text).map((word) => `(${word})`)].join(" ")}: ${l.text}`);
  const heading = (...parts: string[]) => `# ${parts.filter(hasText).join(" | ")}`;
  const block = (title: string, rows: string[]) => (rows.length ? [`\n${title}`, ...rows] : []);
  return [
    `HEADLINE: ${doc.basics.headline || "none"}`,
    `SUMMARY: ${doc.summary || "none"}`,
    ...block("JOBS", doc.experience.flatMap((e, i) => [heading(e.role, e.company, e.period, tense(e.period)), ...under("experience", i)])),
    ...block("PROJECTS", doc.projects.flatMap((p, i) => [heading(p.name, p.meta), ...under("projects", i)])),
    ...block("EDUCATION", doc.education.flatMap((e, i) => [heading(e.degree, e.school, e.period), ...under("education", i)])),
    ...block("SKILLS", doc.skills.map((s) => [s.group, s.items.join(", ")].filter(hasText).join(": "))),
    ...block("LANGUAGES", doc.languages),
    ...block("CERTIFICATES", doc.certifications),
  ].join("\n");
}

/** The short texts around the lines. Only a translation may touch them. */
function labelsOf(doc: ResumeDocument): Label[] {
  const from = <T extends object>(prefix: string, items: T[], keys: (keyof T & string)[]) =>
    items.flatMap((item, i) => keys.map((key) => ({ id: `${prefix}${i}.${key}`, text: String(item[key] ?? "") })));
  return [
    { id: "name", text: doc.basics.name },
    { id: "headline", text: doc.basics.headline },
    { id: "location", text: doc.basics.location },
    ...from("job", doc.experience, ["role", "company", "location", "period"]),
    ...from("project", doc.projects, ["name", "meta"]),
    ...from("school", doc.education, ["degree", "school", "location", "period"]),
    ...doc.skills.flatMap((s, i) => [
      { id: `skills${i}`, text: s.group },
      ...s.items.map((text, j) => ({ id: `skill${i}.${j}`, text })),
    ]),
    ...doc.languages.map((text, i) => ({ id: `language${i}`, text })),
    ...doc.certifications.map((text, i) => ({ id: `certificate${i}`, text })),
  ].filter((l) => hasText(l.text));
}

// ── Reading what it wrote ────────────────────────────────────────────────────

interface DraftLine {
  id: string;
  from: Line[];
  text: string;
}

interface Draft {
  headline: string;
  summary: string;
  lines: DraftLine[];
}

/** Without the full stop, which CV lines don't have. */
const tidy = (text: string) => cleanPlainText(text).replace(/(?<=[^.])\.$/, "").trim();

/** "permis B" → "Permis B", but "iPhone" stays. */
const capital = (text: string) =>
  /^\p{Ll}+(?!\p{Lu})/u.test(text) && !/^\p{Ll}+\p{Lu}/u.test(text)
    ? text[0].toLocaleUpperCase() + text.slice(1)
    : text;

function readDraft(doc: ResumeDocument, lines: Line[], answer: Rewrite, { level }: ImproveArgs): Draft {
  const used = new Set<string>();
  const drafted: DraftLine[] = [];
  for (const { from, text } of answer.lines) {
    const own = lines.filter((l) => from.includes(l.id) && !used.has(l.id));
    const sameEntry = own.filter((l) => l.section === own[0].section && l.index === own[0].index);
    if (!sameEntry.length || !hasText(text)) continue;
    sameEntry.forEach((l) => used.add(l.id));
    drafted.push({ id: sameEntry[0].id, from: sameEntry, text: capital(tidy(text)) });
  }
  // A line the AI forgot stays as the user wrote it.
  for (const l of lines) if (!used.has(l.id)) drafted.push({ id: l.id, from: [l], text: l.text });
  if (level !== 5) drafted.sort((a, b) => lines.indexOf(a.from[0]) - lines.indexOf(b.from[0]));

  return {
    headline: tidy(answer.headline) || doc.basics.headline,
    summary: level === 0 && !hasText(doc.summary) ? "" : sentences(answer.summary) || doc.summary,
    lines: drafted,
  };
}

/** "Installed", "Occasionally trained" and common irregular verbs. */
const PAST_TENSE =
  /^(\w+ly )?(\w+ed|built|led|made|wrote|sold|ran|taught|kept|held|gave|set|took|drove|met|sent|brought|bought|found|paid|put|cut|did|was|were|had|dealt|spoke|oversaw|understood|sometimes \w+ed)\b/i;

/** The summary is the one text with full sentences. */
const sentences = (text: string) => {
  const clean = cleanPlainText(text);
  return /[.!?؟]\s/.test(clean) && /[\p{L}\p{N})]$/u.test(clean) ? `${clean}.` : clean;
};

const original = (line: DraftLine) => line.from.map((l) => l.text).join(" / ");

/**
 * Gives the AI one chance to correct what the checks found, and to use the job post's words where it
 * forgot them.
 */
async function repair(
  doc: ResumeDocument,
  draft: Draft,
  matches: { line: string; job: string }[],
  context: ClaimContext,
  language: ResumeLanguage,
  askers?: Asker[]
) {
  const unused = (l: DraftLine, text: string) =>
    matches
      .filter((m) => l.from.some((f) => f.id === m.line))
      .filter((m) => !stems(m.job).some((w) => stems(text).includes(w)))
      .map((m) => `It does not use the job post's words for this task: "${m.job}".`);
  const wrongTense = (l: DraftLine, text: string) =>
    language === "en" && l.from[0].ended && !PAST_TENSE.test(text)
      ? ["This job ended, so start with a verb in the past tense."]
      : [];
  const items = [
    ...draft.lines.map((l) => ({
      id: l.id,
      original: original(l),
      written: l.text,
      check: (text: string) => [
        problemsWith(text, original(l), context),
        [...styleProblems(text, original(l)), ...wrongTense(l, text)],
        unused(l, text),
      ],
      save: (text: string) => void (l.text = capital(tidy(text))),
    })),
    {
      id: "summary",
      original: context.source,
      written: draft.summary,
      check: (text: string) => [
        [
          ...problemsWith(text, context.source, context, "summary"),
          ...overstatedTasks(text, doc).map(
            (task) => `It presents this as a main task: "${task}". Leave it out, or name another task from the CV.`
          ),
        ],
      ],
      save: (text: string) => void (draft.summary = sentences(text)),
    },
  ]
    .map((item) => ({ ...item, found: item.check(item.written), problems: item.check(item.written).flat() }))
    .filter((item) => item.problems.length && hasText(item.written));
  if (!items.length) return;

  const repairs = items.map(({ id, original, written, problems }): Repair => ({ id, original, written, problems }));
  const answer = await askLlm(repairRequest(repairs, language), (j) => RepairSchema.parse(j), askers);
  for (const { id, text } of answer.value?.lines ?? []) {
    const item = items.find((r) => r.id === id);
    if (item && hasText(text) && isBetter(item.check(tidy(text)), item.found)) item.save(text);
  }
}

/** Compares problems by kind, the worst kind first: honesty, then style, then the job post's words. */
function isBetter(now: string[][], before: string[][]): boolean {
  const kind = now.findIndex((problems, i) => problems.length !== before[i].length);
  return kind !== -1 && now[kind].length < before[kind].length;
}

// ── Putting the CV back together ─────────────────────────────────────────────

function assemble(
  doc: ResumeDocument,
  draft: Draft,
  theirSkills: SkillGroup[],
  labels: Label[],
  { level, language }: ImproveArgs,
  context: ClaimContext
): ResumeDocument {
  const translated = language !== doc.language;
  const label = (id: string, mine: string) => {
    const theirs = cleanPlainText(labels.find((l) => l.id === id)?.text ?? "");
    const sameNumbers = theirs.replace(/\D/g, "") === mine.replace(/\D/g, "");
    return hasText(theirs) && (sameNumbers || /[٠-٩]/.test(theirs)) ? theirs : capital(mine);
  };
  const changes: AiChange[] = [];
  const note = (section: string, target: string, before: string, after: string, problems: string[]) => {
    if (before === after || !hasText(after)) return;
    changes.push({
      section,
      target,
      original: before,
      revised: after,
      changeType: hasText(before) ? "rewritten" : "added",
      reason: "",
      ungroundedClaim: problems.length > 0,
    });
  };

  const headline =
    translated && level !== 5 && hasText(doc.basics.headline)
      ? label("headline", doc.basics.headline)
      : headlineFor(doc, draft.headline, level);
  note("basics", "", doc.basics.headline, headline, []);
  const summaryProblems = problemsWith(draft.summary, context.source, context, "summary");
  // A summary that still claims too much goes. The user's own is always true.
  const summary = summaryProblems.length && !translated ? doc.summary : draft.summary;
  note("summary", "", doc.summary, summary, translated ? summaryProblems : overstatedTasks(summary, doc));

  /** The final lines of one job, project or school. */
  const linesFor = (section: Line["section"], index: number, target: string): string[] =>
    draft.lines
      .filter((l) => l.from[0].section === section && l.from[0].index === index)
      .flatMap((l) => {
        const problems = problemsWith(l.text, original(l), context);
        const invented = problems.some((p) => /mentions|adds a number/.test(p));
        // Better the user's own words than something they never said.
        const texts = invented && !translated ? l.from.map((f) => capital(f.text)) : [l.text];
        texts.forEach((text) => note(section, target, original(l), text, texts[0] === l.text ? problems : []));
        return texts;
      });

  const experience = doc.experience.map((e, i) => ({
    ...e,
    role: label(`job${i}.role`, e.role),
    company: label(`job${i}.company`, e.company),
    location: label(`job${i}.location`, e.location),
    period: label(`job${i}.period`, e.period),
    bullets: linesFor("experience", i, e.role || e.company),
  }));
  const projects = doc.projects.map((p, i) => ({
    ...p,
    name: label(`project${i}.name`, p.name),
    meta: label(`project${i}.meta`, p.meta),
    description: linesFor("projects", i, p.name).join(" "),
  }));
  const education = doc.education.map((e, i) => ({
    ...e,
    degree: label(`school${i}.degree`, e.degree),
    school: label(`school${i}.school`, e.school),
    location: label(`school${i}.location`, e.location),
    period: label(`school${i}.period`, e.period),
    details: linesFor("education", i, e.degree).join(" "),
  }));

  const mine = doc.skills.map((s, i) => ({
    group: label(`skills${i}`, s.group),
    items: s.items.map((x, j) => label(`skill${i}.${j}`, x)),
  }));
  const languages = doc.languages.map((x, i) => label(`language${i}`, x));
  const certifications = doc.certifications.map((x, i) => label(`certificate${i}`, x));
  const { skills, added } = mergeSkills(mine, theirSkills, level, context, {
    // After a translation, words of the old language prove nothing.
    proof: [translated ? "" : context.source, ...draft.lines.map((l) => l.text)].join("\n"),
    elsewhere: [...languages, ...certifications].join("\n"),
  });
  note("skills", "", "", added.join(", "), []);

  return {
    ...doc,
    language,
    direction: getDirection(language),
    basics: {
      ...doc.basics,
      name: label("name", doc.basics.name),
      location: label("location", doc.basics.location),
      headline,
    },
    summary,
    experience,
    projects,
    education,
    skills,
    languages,
    certifications,
    targetKeywordsMatched: [],
    aiChanges: changes,
  };
}

/** Outside "adapt to the job", the title the user chose may only be corrected. */
function headlineFor(doc: ResumeDocument, theirs: string, level: ChangeLevel): string {
  const mine = doc.basics.headline;
  if (!hasText(mine)) return level === 0 ? "" : theirs;
  return level === 5 || similar(mine, theirs) ? theirs : capital(mine);
}

/** The same words apart from spelling mistakes. */
function similar(a: string, b: string): boolean {
  const [x, y] = [plain(a), plain(b)];
  if (x === y) return true;
  if (numbersIn(x).join() !== numbersIn(y).join()) return false;
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const next = [i];
    for (let j = 1; j <= y.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[y.length] <= (x.length > 5 ? 2 : 1);
}

/**
 * Keeps every skill of the user and lets the AI sort and correct them. A new one is accepted only
 * when each of its words is already somewhere on the CV.
 */
function mergeSkills(
  mine: SkillGroup[],
  theirs: SkillGroup[],
  level: ChangeLevel,
  context: ClaimContext,
  { proof, elsewhere }: { proof: string; elsewhere: string }
): { skills: SkillGroup[]; added: string[] } {
  const own = mine.flatMap((g) => g.items);
  const proposed = theirs.map((g) => ({
    group: capital(tidy(g.group)),
    items: g.items.map(tidy).filter(hasText),
  }));
  if (level === 0) {
    const all = proposed.flatMap((g) => g.items);
    const items = (g: SkillGroup) => g.items.map((s) => capital(all.find((x) => similar(x, s)) ?? s));
    return { skills: mine.map((g) => ({ ...g, items: items(g) })), added: [] };
  }

  const known = new Set(stems(proof));
  const added: string[] = [];
  const seen = new Set<string>();
  const accept = (item: string) => {
    if (seen.has(plain(item))) return false;
    if (!own.some((s) => similar(s, item))) {
      const words = stems(item);
      const shown = words.length > 0 && words.every((w) => known.has(w)) && !mentions(elsewhere, item);
      const named = !/[,،]/.test(item) && !FRENCH_INFINITIVE.test(item) && !own.some((s) => mentions(s, item));
      if (!shown || !named || added.length >= (level === 2 ? 3 : 4)) return false;
      if (problemsWith(item, "", context, "skill").length) return false;
      added.push(capital(item));
    }
    seen.add(plain(item));
    return true;
  };
  const skills = proposed
    .map((g) => ({ group: g.group, items: g.items.filter(accept).map(capital) }))
    .filter((g) => g.items.length);

  const covered = (s: string) =>
    [...seen].some((x) => similar(x, s) || (stems(s).length > 0 && stems(s).every((w) => stems(x).includes(w))));
  const lost = own.filter((s) => !covered(s)).map(capital);
  if (lost.length && skills.length) skills[0].items.push(...lost);
  return { skills: skills.length ? skills : mine, added };
}
