import { z } from "zod";
import type { ChangeLevel } from "../change-level";
import {
  confirmMissingWords,
  foreignWords,
  hasHole,
  isCutShort,
  FRENCH_INFINITIVE,
  honestPart,
  modestyOf,
  namedTerms,
  numbersIn,
  overstatedTasks,
  plainWords,
  problemsWith,
  stems,
  styleProblems,
  wordsFromPost,
  YEARS_OF_EXPERIENCE,
  type ClaimContext,
} from "../claim-check";
import { corrected, fixTypos, oneSeller, withoutFiller, withoutHarm } from "../clean-cv";
import { hasText, withoutBlanks } from "../edit-resume";
import { detectLanguage, getDirection, inLanguage, isForeign } from "../language";
import { formatPeriod, yearsOfWork } from "../periods";
import { resumeToText } from "../resume-text";
import {
  JobAskSchema,
  JobOfferSchema,
  type AiChange,
  type HiddenPart,
  type JobOffer,
  type ResumeDocument,
  type ResumeLanguage,
  type SkillGroup,
} from "../schema";
import { apart, assumed, isAboutQualities, once, skillKey, spelled } from "../skill-names";
import { cleanPlainText, mentions, plain } from "../utils";
import {
  LANGUAGE_NAME,
  labelsRequest,
  matchRequest,
  repairRequest,
  shortenRequest,
  suspectsRequest,
  writeRequest,
  type Label,
  type Repair,
  type Suspect,
} from "./prompts";
import { isHigher, lengthIn } from "./own-words";
import { askLlm, type AiError } from "./provider";
import type { Asker } from "./types";

export interface ImproveArgs {
  doc: ResumeDocument;
  jobDescription: string;
  language: ResumeLanguage;
  level: ChangeLevel;
  /** For counting years up to a job somebody still has. */
  today?: Date;
}

export interface Improved {
  document: ResumeDocument;
  /** Asked for by the job post and not on the CV. The user adds what is true. */
  missing: string[];
  /** Left out because it works against them, or the job is in another trade. They can put each one back. */
  hidden: HiddenPart[];
  /** What the job post asks for. Missing without a job post, or when the comparison failed. */
  offer?: JobOffer;
}

export type ImproveResult = Improved | { error: AiError };

const MatchSchema = z.object({
  matches: z.array(z.object({ line: z.string(), job: z.string() })),
  gaps: z.array(z.string()),
  // Only the score and the hiding need these, so a weaker model that forgets them still helps.
  title: z.string().catch("").transform((t) => t.replace(/\s*\(?\b[HFM]\s?\/\s?[HFM]\b\)?/gi, "")),
  sector: z.string().catch(""),
  jobs: z.array(z.object({ id: z.string(), sector: z.string() })).catch([]),
  asks: z.array(JobAskSchema).catch([]),
  uses: z.array(z.object({ line: z.string(), use: z.enum(["high", "some", "none"]) })).catch([]),
  skills: z.array(z.string()).catch([]),
});
type Match = z.infer<typeof MatchSchema>;
const RewriteSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  lines: z.array(z.object({ from: z.array(z.string()), text: z.string() })),
  skills: z.array(z.object({ group: z.string(), items: z.array(z.string()) })),
});
type Rewrite = z.infer<typeof RewriteSchema>;
const LabelsSchema = z.object({ labels: z.array(z.object({ id: z.string(), text: z.string() })) });
const SuspectsSchema = z.object({ items: z.array(z.object({ id: z.string(), new: z.array(z.string()), text: z.string() })) });
const RepairSchema = z.object({ lines: z.array(z.object({ id: z.string(), text: z.string() })) });

/**
 * Improves a CV without letting the AI near the facts: it only ever sees and returns lines with an
 * id, so jobs, titles, dates and contact details stay the user's own. What it writes is then
 * compared with the original line, and anything extra is corrected or thrown away.
 */
export async function improveCv(args: ImproveArgs, askers?: Asker[]): Promise<ImproveResult> {
  const raw = withoutBlanks(args.doc);
  const { level, language } = args;
  const own = corrected(raw);
  // Who only wants their mistakes corrected keeps every line.
  const { doc, hidden: harmful } = level === 0 ? { doc: own, hidden: [] } : withoutHarm(own);
  const post = args.jobDescription.trim();
  // Without the phone number and email, whose digits would "prove" things like "Windows 11".
  const source = resumeToText({ ...doc, basics: { ...doc.basics, phone: "", email: "", links: [] } });
  const lines = linesOf(doc);
  const cv = cvForAi(doc, lines, language);
  const noJob = !doc.experience.length;

  const translating =
    language === doc.language
      ? null
      : askLlm(labelsRequest(labelsOf(doc), language), (j) => LabelsSchema.parse(j), askers);
  const matching = post ? askLlm(matchRequest(cvForAi(doc, lines, language, true), post, language), (j) => MatchSchema.parse(j), askers) : null;
  // Only the option that adapts to the job needs the comparison before it can write. The others
  // never show the job post to the writer, so nothing from it can slip into the CV.
  const compared = level === 5 ? await matching : null;
  // Without the comparison there is nothing to hold the writer back.
  if (compared && !compared.value) return { error: compared.error };
  const match = compared?.value;
  const named = namedTerms(post);
  /** "Windows 11" is no match for a line about Windows, but something the CV lacks. */
  const goesFurther = (job: string) =>
    numbersIn(job).some((n) => !numbersIn(source).includes(n)) ||
    named.some((term) => mentions(job, term) && !mentions(source, term));
  const proposed = match?.matches ?? [];
  const likely = proposed.flatMap(({ line, job }) => {
    const text = lines.find((l) => l.id === line)?.text;
    const words = text && mentions(post, job) && !goesFurther(job) ? honestPart(job, text) : "";
    return hasText(words) ? [{ line, job: words }] : [];
  });
  /** Set when somebody leaves their present trade, and much of the CV would say nothing to the employer. */
  const newField = match && leavesTrade(match) ? match : undefined;
  // Across trades the AI sees matches everywhere, so half of the words have to be on the line itself.
  const matches = newField && !translating ? likely.filter(({ line, job }) => {
    const has = stems(lines.find((l) => l.id === line)?.text ?? "");
    const wanted = stems(job);
    return wanted.filter((w) => has.includes(w)).length * 2 >= wanted.length;
  }) : likely;
  const gapsIn = (proposed: string[] = []) => confirmMissingWords(proposed, source, post);
  // The writer can't be told to use a word and to avoid it.
  const tooFar = proposed.map((m) => m.job).filter(goesFurther);
  const gaps = gapsIn([...(match?.gaps ?? []), ...tooFar]).filter((g) => !matches.some((m) => mentions(m.job, g)));

  const uses = newField?.uses ?? [];
  /** The best line first. A line the AI forgot to judge stays on the CV. */
  const useOf = (id: string): Use => {
    const at = uses.findIndex((u) => u.line === id);
    const asked = matches.some((m) => m.line === id);
    const from = lines.find((l) => l.id === id);
    const inTrade = from?.section === "experience" && newField && fitting(newField).includes(`J${from.index + 1}`);
    // A project is an extra, so it has to earn its place. A job stays, and may show ordinary good work.
    if (from?.section === "projects" && !asked && uses[at]?.use !== "high") return { helps: false, rank: uses.length };
    const oldTools = doc.skills.flatMap((s) => s.items).filter((s) => !mentions(post, s));
    // When a line has to stay only to fill the CV, one about a tool of the old trade is the last choice.
    if (from && !asked && !inTrade && uses[at]?.use === "none" && oldTools.some((s) => mentions(from.text, s))) {
      return { helps: false, rank: at + uses.length };
    }
    return { helps: asked || inTrade || at === -1 || uses[at].use !== "none", rank: asked ? -1 : at === -1 ? uses.length : at };
  };
  const helpful = newField && uses.filter((u) => u.use === "high" || matches.some((m) => m.line === u.line)).map((u) => u.line);

  const written = await askLlm(
    writeRequest({ cv, level, language, noJob, translating: translating !== null, job: level === 5 && post ? { post, gaps, matches, helpful } : undefined }),
    (j) => RewriteSchema.parse(j),
    askers
  );
  if (!written.value) return { error: written.error };
  const labels = translating && (await translating);
  if (labels && !labels.value) return { error: labels.error };
  // Now and then the AI copies a job title instead of translating it.
  const copied = labels?.value?.labels.filter((l) => language !== "ar" && !inLanguage(l.text, language)) ?? [];
  if (labels?.value && copied.length) {
    const again = await askLlm(labelsRequest(copied, language), (j) => LabelsSchema.parse(j), askers);
    labels.value.labels = labels.value.labels.map((l) => again.value?.labels.find((x) => x.id === l.id) ?? l);
  }

  const found = (await matching)?.value;
  const missing = level === 5 ? gaps : gapsIn(found?.gaps);
  const context: ClaimContext = {
    source,
    gaps: newField ? [...missing, ...newDuties(newField, source)] : missing,
    named,
    title: match && tidy(match.title),
    noJob,
    // An employer in another trade does not need the names of its tools.
    skills: newField ? [] : doc.skills.flatMap((s) => s.items),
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
  await repair(doc, draft, matches, context, language, { newField: Boolean(newField), cv, level }, askers);
  let theirSkills = written.value.skills;
  if (level === 5 && post) {
    // Somebody who changes trade has a summary about the old one, so that is no way back.
    const ownSummary = newField || translating ? "" : doc.summary;
    theirSkills = await takeOutTheirs({ doc, draft, skills: theirSkills, post, source, cv, language, context, ownSummary }, askers);
  }
  // The AI does not know what is wrong with a project, and would say that an unfinished one was built.
  const unfinished = harmful.filter((h) => h.section === "projects" && !WAS_READY.test(h.text)).map((h) => h.id);
  for (const l of draft.lines) {
    const { section, index } = l.from[0];
    if (section !== "projects" || !unfinished.includes(doc.projects[index].id)) continue;
    if (!MADE.test(l.text) || MADE.test(original(l))) continue;
    if (translating) l.unsure = true;
    else l.ownWords = true;
  }
  if (match && hasText(match.title)) draft.summary = lookingFor(draft.summary, tidy(match.title), language);
  // An empty summary is better than one the employer cannot read, or one for the old trade.
  const readable = inLanguage(draft.summary, language);
  if (!readable || (newField && problemsWith(draft.summary, source, context, "summary").length)) draft.summary = "";
  const full = assemble(doc, raw, draft, theirSkills, labels?.value?.labels ?? [], args, context);
  // The AI counts badly, and says "6 years with React" when the dates only show six years of work.
  const years = match ? yearsInTrade(doc, match, args.today ?? new Date()) : 0;
  if (years > 1 && hasText(full.summary)) {
    const isSaid = YEARS_OF_EXPERIENCE.test(`${source}\n${full.summary}`);
    const [first, ...others] = withoutSchool(full.summary, language, post).split(/(?<=[.!?؟])\s+/);
    const summary = [first, ...(isSaid ? [] : [YEARS_SAID[language](years)]), ...others].join(" ");
    full.aiChanges = full.aiChanges.map((c) => (c.section === "summary" ? { ...c, revised: summary } : c));
    full.summary = summary;
  }
  const { document, hidden } = newField
    ? hideTheRest(full, draft, useOf, newField.skills, doc, post)
    : { document: full, hidden: [] };
  return {
    ...leaveOutToo(document, [...harmful, ...hidden], raw, level === 0 ? [] : assumed(document.skills, post)),
    missing: missing.slice(0, 8),
    offer: found ? offerFrom(found, missing, post, doc, language) : undefined,
  };
}

const ShortSchema = RewriteSchema.pick({ summary: true, lines: true });

/** "وترتيب" and "للزبائن" are a small word and another one. */
const apartInArabic = (text: string) => text.replace(/(?<!\p{L})لل(?=\p{L}{3})/gu, "ل ال").replace(/(?<!\p{L})و(?=\p{L}{3})/gu, "و ");
/** "Accueil des clients et tenue de la caisse" names two tasks. */
const tasksIn = (line: string) => apartInArabic(line).split(/[,;،]|\s(?:et|and|&|و)\s/u).map(stems).filter((words) => words.length);

/** Every task of the old lines is still named in the new one, and nothing else is. */
function saysTheSame(text: string, before: string[]): boolean {
  const has = stems(apartInArabic(text));
  const old = apartInArabic(before.join("\n"));
  const starts = plain(old).split(" ").map((w) => w.slice(0, 4));
  // "Choix" comes from "choisir".
  const isNew = (w: string) => w.length > 6 || !starts.includes(w.slice(0, 4));
  return (
    before.flatMap(tasksIn).every((words) => words.some((w) => has.includes(w))) &&
    !isHigher(text, old) &&
    !wordsFromPost(apartInArabic(text), null, old).some(isNew)
  );
}

/**
 * Makes a CV shorter in one request. A line gets shorter, or joins another one of the same job. What
 * says something new, or loses a task or a figure, is thrown away, and the line stays as it was.
 */
export async function shortenCv({ doc: full }: Pick<ImproveArgs, "doc">, askers?: Asker[]): Promise<ImproveResult> {
  const doc = withoutBlanks(full);
  const { language } = doc;
  const lines = linesOf(doc);
  const source = resumeToText({ ...doc, basics: { ...doc.basics, phone: "", email: "", links: [] } });
  const answer = await askLlm(shortenRequest(cvForAi(doc, lines, language), language), (j) => ShortSchema.parse(j), askers);
  if (!answer.value) return { error: answer.error };
  const context: ClaimContext = { source, gaps: [], named: [], skills: doc.skills.flatMap((s) => s.items), noJob: !doc.experience.length };
  const isShorter = (text: string, before: string) => hasText(text) && text.length < before.length && inLanguage(text, language);

  const changes: AiChange[] = [];
  const note = (section: string, original: string, revised: string) =>
    void changes.push({ section, target: "", original, revised, changeType: "rewritten", reason: "" });
  const used = new Set<string>();
  /** The new line stands where the first of its lines stood. */
  const at = new Map<string, string>();
  for (const { from, text } of answer.value.lines) {
    const own = lines.filter((l) => from.includes(l.id));
    const next = asLine(text);
    const before = own.map((l) => l.text).join(" / ");
    const sameEntry = own.length > 0 && own.every((l) => l.section === own[0].section && l.index === own[0].index && !used.has(l.id));
    if (!sameEntry || !isShorter(next, before) || !saysTheSame(next, own.map((l) => l.text))) continue;
    if (problemsWith(next, before, context).length || styleProblems(next, before).length) continue;
    own.forEach((l) => used.add(l.id));
    at.set(own[0].id, next);
    note(own[0].section, before, next);
  }
  const textsOf = (section: Line["section"], index: number) =>
    lines.filter((l) => l.section === section && l.index === index).flatMap((l) => at.get(l.id) ?? (used.has(l.id) ? [] : [l.text]));

  const shorter = sentences(answer.value.summary);
  const isFine =
    isShorter(shorter, doc.summary) &&
    !wordsFromPost(apartInArabic(shorter), null, apartInArabic(source)).length &&
    !problemsWith(shorter, source, context, "summary").length;
  if (isFine) note("summary", doc.summary, shorter);
  return {
    document: {
      ...doc,
      summary: isFine ? shorter : doc.summary,
      experience: doc.experience.map((e, i) => ({ ...e, bullets: textsOf("experience", i) })),
      projects: doc.projects.map((p, i) => ({ ...p, description: textsOf("projects", i).join(" ") })),
      education: doc.education.map((e, i) => ({ ...e, details: textsOf("education", i).join(" ") })),
      aiChanges: changes,
    },
    missing: [],
    hidden: [],
  };
}

/** Learning a trade is not yet working in it. */
const TRAINEE = /stagi|\bintern(ship)?\b|trainee|apprenti|متدرب/i;

function yearsInTrade(doc: ResumeDocument, match: Match, today: Date): number {
  if (match.sector === "other" || leavesTrade(match)) return 0;
  const ids = fitting(match);
  const jobs = doc.experience.filter((e, i) => ids.includes(`J${i + 1}`) && !TRAINEE.test(e.role));
  return yearsOfWork(jobs.map((e) => e.period), today);
}

const YEARS_SAID: Record<ResumeLanguage, (years: number) => string> = {
  en: (n) => `${n} years of experience in this field.`,
  fr: (n) => `${n} ans d'expérience dans ce domaine.`,
  ar: (n) => (n === 2 ? "سنتان" : `${n} ${n > 10 ? "سنة" : "سنوات"}`) + " من الخبرة في هذا المجال.",
};

const ASKS_FOR_SCHOOL = /high[- ]school|secondary|\bbac\b|baccalaur|بكالوريا|باكالوريا/i;
const SCHOOL: Record<ResumeLanguage, RegExp> = {
  en: /\bHolds? (?:a|an) (?:high|secondary)[- ]school (?:diploma|certificate|degree)(?:,| and)?(?: is)? (?=looking|seeking|searching)/i,
  fr: /\bTitulaire (?:du|d'un) (?:dipl[oô]me d[eu] )?(?:bac|baccalaur[ée]at)(?!\s*\+)(?:(?! et )[^,.])*(?:,| et)(?: est)? (?=à la recherche|en quête)/i,
  ar: /حاصلة? على (?:شهادة )?(?:ال)?(?:بكالوريا|باكالوريا)(?:(?! و)[^.،])*(?:،)? و(?=يبحث|تبحث)/u,
};

/** After some years in the trade, the school diploma says the least. It stays among the diplomas. */
function withoutSchool(summary: string, language: ResumeLanguage, post: string): string {
  const said = summary.match(SCHOOL[language]);
  if (!said || ASKS_FOR_SCHOOL.test(post)) return summary;
  return summary.slice(0, said.index) + capital(summary.slice(said.index! + said[0].length));
}

/** A site that is down was finished once. */
const WAS_READY = /down|offline|hors[- ]ligne|en panne|متوقف/i;
const MADE =
  /^(built|build|develop(ed)?|creat(ed?)|design(ed)?|made|make|launch(ed)?|complet(ed?)|deliver(ed)?|r[ée]alisation|cr[ée]ation|d[ée]veloppement|conception|mise (en ligne|en place)|إنشاء|تطوير|تصميم|إنجاز|بناء)(?!\p{L})/iu;

/** Joins everything that was left out into one list, and takes out the skills that go without saying. */
function leaveOutToo(
  document: ResumeDocument,
  hidden: HiddenPart[],
  raw: ResumeDocument,
  weak: string[]
): { document: ResumeDocument; hidden: HiddenPart[] } {
  const gone = hidden.filter((h) => h.project).map((h) => h.id);
  const parts = hidden
    // A remark about a project that is hidden as a whole comes back with it.
    .filter((h) => h.section !== "projects" || h.project || !gone.includes(h.id))
    .map((h) => (h.project ? { ...h, original: [raw.projects.find((p) => p.id === h.id)?.description ?? ""] } : h));
  const mine = raw.skills.flatMap((s) => s.items);
  const skills = document.skills
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        if (!weak.includes(item)) return true;
        parts.push({ section: "skills", id: g.group, text: item, original: [mine.find((s) => similar(s, item)) ?? item] });
        return false;
      }),
    }))
    .filter((g) => g.items.length);
  return { document: { ...document, skills }, hidden: parts };
}

/** Says little by itself: "gestion" is in every trade, "prospection" is not. */
const GENERAL =
  /^(gestion|suivi|organisation|traitement|mise|service|management|pr[ée]paration|r[ée]alisation|cr[ée]ation|travail|saisie|accueil|manag|organi[sz]|handl|prepar|work|follow|creat|support|إدارة|متابعة|تنظيم|إعداد|تحضير|العمل|خدمة)/i;

/** The main word of each duty in the job post that nothing on the CV speaks of. */
function newDuties({ asks }: Match, source: string): string[] {
  const has = stems(source);
  return asks
    .filter((a) => a.kind === "task")
    .map((a) => a.cv.trim().split(/\s+/)[0])
    .filter((word) => word.length > 5 && !GENERAL.test(word) && !stems(word).some((w) => has.includes(w)));
}

const GOAL: Record<ResumeLanguage, { said: RegExp; say: (title: string, said: string) => string }> = {
  fr: {
    said: /(à la recherche|(re)?cherch(e|ant)|souhait(e|ant)|en quête) .*$/i,
    say: (title) => `à la recherche d'un poste ${/^[aeiouyhéèêâîô]/i.test(title) ? "d'" : "de "}${title}`,
  },
  en: { said: /(looking|seeking|searching|applying) .*$/i, say: (title) => `looking for a position as ${title}` },
  // The verb stays, because it says whether this is a man or a woman.
  ar: { said: /(يبحث|تبحث|باحثة?|يتطلع|تتطلع|يسعى|تسعى)(?!\p{L}).*$/u, say: (title, said) => `${/^(ت|باحثة)/.test(said) ? "تبحث" : "يبحث"} عن منصب ${title}` },
};

/** The AI sometimes ends the summary with the job somebody has, and not the one they apply for. */
function lookingFor(summary: string, title: string, language: ResumeLanguage): string {
  const { said, say } = GOAL[language];
  const goal = summary.match(said);
  if (!goal || stems(title).some((w) => stems(goal[0]).includes(w))) return summary;
  // "Full Stack Engineer" is written with capitals throughout.
  const name = /^\p{Lu}[^\p{Lu}]*$/u.test(title) ? title.charAt(0).toLowerCase() + title.slice(1) : title;
  return `${summary.slice(0, goal.index)}${say(name, goal[0])}.`;
}

/** Jobs on the CV in the same trade as the job post. */
const fitting = ({ sector, jobs }: Pick<Match, "sector" | "jobs">) =>
  sector === "other" ? jobs.map((j) => j.id) : jobs.filter((j) => j.sector === sector).map((j) => j.id);

/** Without any job on the CV there is no old trade to leave behind. */
const fieldOf = (match: Pick<Match, "sector" | "jobs">): JobOffer["field"] =>
  !match.sector || !match.jobs.length ? "close" : fitting(match).length ? "same" : "different";

/**
 * The most recent job decides. An engineer who once sold phones still changes trade when applying for
 * a job in sales.
 */
const leavesTrade = (match: Pick<Match, "sector" | "jobs">) =>
  match.sector !== "" && match.jobs.length > 0 && !fitting(match).includes("J1");

/** The AI turns "animez une équipe" into "animation d'équipe", so the words count and not their form. */
const isIn = (post: string, job: string) => {
  const has = stems(post);
  return mentions(post, job) || (stems(job).length > 0 && stems(job).every((w) => has.includes(w)));
};

const NOT_A_TASK =
  /dipl[oô]m|\bbac\b|baccalaur|licence|licen[cs]e|master|degree|bachelor|certifi|permis|anglais|fran[cç]ais|arabe|espagnol|allemand|amazigh|english|french|arabic|spanish|german|دبلوم|شهادة|إجازة|رخصة|الإنجليزية|الفرنسية|العربية|الإسبانية|الأمازيغية/i;
/** More of them would pull the score down a lot from one try to the next. */
const MOST_FORGOTTEN = 2;

/** Keeps only what really is in the job post, once. */
function offerFrom(
  { title, asks: listed, ...match }: Match,
  missing: string[],
  post: string,
  doc: ResumeDocument,
  language: ResumeLanguage
): JobOffer {
  const seen: string[] = [];
  const sameLanguage = detectLanguage(post) === language;
  // The AI finds that tests are missing, and then forgets them among what the job post asks for.
  const says = (a: string, b: string) => stems(b).length > 0 && stems(b).every((w) => stems(a).includes(w));
  const forgotten = missing.filter(
    (gap) => sameLanguage && !NOT_A_TASK.test(gap) && !listed.some(({ job }) => mentions(gap, job) || mentions(job, gap) || says(job, gap) || says(gap, job))
  );
  const asks: Match["asks"] = [
    ...listed,
    ...forgotten.slice(0, MOST_FORGOTTEN).map((gap) => ({ job: gap, cv: gap, kind: "task" as const, must: false, met: false })),
  ];
  return {
    title: tidy(title),
    sector: match.sector,
    field: fieldOf(match),
    asks: asks
      .map((a) => {
        const job = a.job.trim();
        const cv = tidy(a.cv);
        // For a diploma, the AI likes to name the one on the CV instead of the one asked for.
        const own = sameLanguage && a.kind !== "task" && a.kind !== "tool";
        return { ...a, job, cv: capital(hasText(cv) && !own && inLanguage(cv, language) ? cv : job) };
      })
      .filter(({ job }) => {
        if (job.length < 2 || job.length > 60 || !isIn(post, job) || seen.some((x) => mentions(x, job))) return false;
        seen.push(job);
        return true;
      })
      .slice(0, 15),
    fits: doc.experience.filter((_, i) => fitting(match).includes(`J${i + 1}`)).map((e) => e.id),
  };
}

interface Use {
  helps: boolean;
  /** 0 is the most useful line. */
  rank: number;
}

const FEWEST_LINES = 3;

/**
 * Leaves out what an employer in another trade has no use for. Every job stays with its title,
 * dates and at least one line, and so do diplomas and languages.
 */
function hideTheRest(
  full: ResumeDocument,
  draft: Draft,
  useOf: (id: string) => Use,
  usefulSkills: string[],
  before: ResumeDocument,
  post: string
): { document: ResumeDocument; hidden: HiddenPart[] } {
  const hidden: HiddenPart[] = [];
  const linesAt = (section: Line["section"], index: number) =>
    draft.lines.filter((l) => l.from[0].section === section && l.from[0].index === index);
  const useful = (l: DraftLine) => l.from.some((f) => useOf(f.id).helps);
  const rank = (l: DraftLine) => Math.min(...l.from.map((f) => useOf(f.id).rank));
  const best = (list: DraftLine[]) => [...list].sort((a, b) => rank(a) - rank(b));
  const originals = (l: DraftLine) => l.from.map((f) => f.text);

  const atJobs = full.experience.map((_, i) => linesAt("experience", i));
  const keep = new Set(atJobs.flatMap((lines) => (lines.some(useful) ? lines.filter(useful) : best(lines).slice(0, 1))));
  // A CV with two lines of work looks empty, so the best of the rest stay too.
  for (const line of best(atJobs.flat())) if (keep.size < FEWEST_LINES) keep.add(line);

  const experience = full.experience.map((job, i) => {
    const lines = atJobs[i];
    const kept = best(lines.filter((l) => keep.has(l)));
    const drop = lines.filter((l) => !kept.includes(l));
    // One line of the draft can stand for several, when the user's own words were kept.
    const texts = (l: DraftLine) =>
      job.bullets.includes(l.text) ? [l.text] : originals(l).map(capital).filter((x) => job.bullets.includes(x));
    const gone = new Set(drop.flatMap(texts));
    for (const l of drop) {
      const [text, ...others] = texts(l);
      // When the user's own words were kept, each of them is a line again.
      if (!others.length) hidden.push({ section: "experience", id: job.id, text, original: originals(l) });
      else [text, ...others].forEach((x) => hidden.push({ section: "experience", id: job.id, text: x, original: [x] }));
    }
    const order = kept.flatMap(texts);
    return {
      ...job,
      bullets: job.bullets.filter((b) => !gone.has(b)).sort((a, b) => order.indexOf(a) - order.indexOf(b)),
    };
  });
  const projects = full.projects.filter((project, i) => {
    if (linesAt("projects", i).some(useful)) return true;
    hidden.push({ section: "projects", id: project.id, text: project.name || project.description, original: [before.projects.find((p) => p.id === project.id)?.description ?? ""], project });
    return false;
  });
  const education = full.education.map((school, i) => {
    if (!hasText(school.details) || linesAt("education", i).some(useful)) return school;
    hidden.push({ section: "education", id: school.id, text: school.details, original: [before.education[i].details] });
    return { ...school, details: "" };
  });

  const own = before.skills.flatMap((s) => s.items);
  // A skill the AI added came from a line that is still there, or it says nothing any more.
  const shown = [...experience.flatMap((e) => e.bullets), ...projects.map((p) => p.description)].join("\n");
  const goneText = hidden.flatMap((h) => [...h.original, h.text]).join("\n");
  const shownOriginal = draft.lines.filter((l) => !hidden.some((h) => originals(l).some((o) => h.original.includes(o)))).flatMap(originals).join("\n");
  const keeps = (item: string) => {
    const mine = own.find((s) => similar(s, item));
    if (mentions(post, item) || (mine && mentions(post, mine))) return true;
    // The AI is generous with tools. One that only hidden lines speak of goes with them.
    if (mine && mentions(goneText, mine) && !mentions(`${shown}\n${shownOriginal}`, mine)) return false;
    if (mine) return usefulSkills.some((s) => similar(s, mine));
    return usefulSkills.some((s) => similar(s, item)) || stems(item).every((w) => stems(shown).includes(w));
  };
  const all = full.skills.flatMap((g) => g.items);
  // Better a few skills of the old trade than none at all.
  const spared = all.some(keeps) ? [] : all.slice(0, 3);
  const skills = full.skills
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        if (keeps(item) || spared.includes(item)) return true;
        const mine = own.find((s) => similar(s, item));
        // One the AI added was never the user's, so there is nothing to put back.
        if (mine) hidden.push({ section: "skills", id: g.group, text: item, original: [mine] });
        return false;
      }),
    }))
    .filter((g) => g.items.length);

  return {
    document: {
      ...full,
      experience,
      projects,
      education,
      skills,
      aiChanges: full.aiChanges.filter((c) => !hidden.some((h) => h.text === c.revised)),
    },
    hidden,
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
function cvForAi(doc: ResumeDocument, lines: Line[], language: ResumeLanguage, numbered = false): string {
  const tense = (period: string) =>
    CURRENT.test(period) ? "current job" : language === "en" ? "ended, so write in the past tense" : "ended";
  const under = (section: Line["section"], index: number) =>
    lines
      .filter((l) => l.section === section && l.index === index)
      .map((l) => {
        // Said only above the job, the AI forgets it.
        const past = l.ended && language === "en" && !numbered ? ["(past tense)"] : [];
        return `${[l.id, ...modestyOf(l.text).map((word) => `(${word})`), ...past].join(" ")}: ${l.text}`;
      });
  const heading = (...parts: string[]) => `# ${parts.filter(hasText).join(" | ")}`;
  const block = (title: string, rows: string[]) => (rows.length ? [`\n${title}`, ...rows] : []);
  return [
    `HEADLINE${doc.experience.length ? "" : " (the job they want, not one they have)"}: ${doc.basics.headline || "none"}`,
    `SUMMARY: ${doc.summary || "none"}`,
    ...(doc.experience.length ? [] : ["\nJOBS: none"]),
    ...block("JOBS", doc.experience.flatMap((e, i) => [heading(numbered ? `J${i + 1}` : "", e.role, e.company, e.period, tense(e.period)), ...under("experience", i)])),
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
  /** Says something only the job post says, so the user's own words go on the CV. */
  ownWords?: boolean;
  /** The same in a translation, where the user has to check it. */
  unsure?: boolean;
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

/** What the AI wrote, as a line of a CV. */
const asLine = (text: string) => capital(fixTypos(tidy(text)));

function readDraft(doc: ResumeDocument, lines: Line[], answer: Rewrite, { level }: ImproveArgs): Draft {
  const used = new Set<string>();
  const drafted: DraftLine[] = [];
  for (const { from, text } of answer.lines) {
    const own = lines.filter((l) => from.includes(l.id) && !used.has(l.id));
    const sameEntry = own.filter((l) => l.section === own[0].section && l.index === own[0].index);
    if (!sameEntry.length || !hasText(text)) continue;
    sameEntry.forEach((l) => used.add(l.id));
    drafted.push({ id: sameEntry[0].id, from: sameEntry, text: asLine(text) });
  }
  // A line the AI forgot stays as the user wrote it.
  for (const l of lines) if (!used.has(l.id)) drafted.push({ id: l.id, from: [l], text: capital(l.text) });
  if (level !== 5) drafted.sort((a, b) => lines.indexOf(a.from[0]) - lines.indexOf(b.from[0]));

  return {
    headline: tidy(answer.headline) || doc.basics.headline,
    summary: level === 0 && !hasText(doc.summary) ? "" : sentences(answer.summary) || doc.summary,
    lines: drafted,
  };
}

/** "Installed", "Occasionally trained" and common irregular verbs. */
const PAST_TENSE =
  /^(\w+ly )?(\w+ed|built|led|made|wrote|sold|ran|taught|kept|held|gave|set|took|drove|met|sent|brought|bought|found|paid|put|cut|did|was|were|had|dealt|spoke|oversaw|understood|left|won|grew|began|chose|drew|went|got|lent|spent|swept|fed|fought|caught|shot|read|shut|split|laid|rode|flew|sang|sometimes \w+ed)\b/i;

/** The summary is the one text with full sentences. */
const sentences = (text: string) => {
  const clean = oneSeller(cleanPlainText(text));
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
  { newField, cv, level }: { newField: boolean; cv: string; level: ChangeLevel },
  askers?: Asker[]
) {
  const unused = (l: DraftLine, text: string) =>
    matches
      .filter((m) => l.from.some((f) => f.id === m.line))
      .filter((m) => !newField && !stems(m.job).some((w) => stems(text).includes(w)))
      .map((m) => `It does not use the job post's words for this task: "${m.job}".`);
  const wrongTense = (l: DraftLine, text: string) =>
    language === "en" && l.from[0].ended && !PAST_TENSE.test(text)
      ? ["This job ended, so start with a verb in the past tense."]
      : [];
  const wrongLanguage = (text: string) =>
    inLanguage(text, language) ? [] : [`It is in the wrong language. Write it in ${LANGUAGE_NAME[language]}.`];
  const items = [
    ...draft.lines.map((l) => ({
      id: l.id,
      original: original(l),
      written: l.text,
      check: (text: string) => [
        [...problemsWith(text, original(l), context), ...wrongLanguage(text)],
        [...styleProblems(text, original(l)), ...wrongTense(l, text), ...(level === 0 ? [] : plainWords(text))],
        unused(l, text),
      ],
      save: (text: string) => void (l.text = asLine(text)),
    })),
    {
      id: "summary",
      original: cv,
      written: draft.summary,
      check: (text: string) => [
        [
          ...problemsWith(text, context.source, context, "summary"),
          ...wrongLanguage(text),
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
  const answer = await askLlm(repairRequest(repairs, language, { newField, noJob: context.noJob }), (j) => RepairSchema.parse(j), askers);
  for (const { id, text } of answer.value?.lines ?? []) {
    const item = items.find((r) => r.id === id);
    if (item && hasText(text) && isBetter(item.check(tidy(text)), item.found)) item.save(text);
  }
}

/**
 * Takes out what only the job post speaks of, such as "accessoires" for somebody who sold "articles".
 * Costs a request only when there are such words. Without an answer the person's own words stand.
 */
async function takeOutTheirs(
  args: {
    doc: ResumeDocument;
    draft: Draft;
    skills: SkillGroup[];
    post: string;
    source: string;
    cv: string;
    language: ResumeLanguage;
    context: ClaimContext;
    /** For when nothing honest is left of the new one. */
    ownSummary: string;
  },
  askers?: Asker[]
): Promise<SkillGroup[]> {
  const { doc, draft, skills, source, cv, language, context, ownSummary } = args;
  const post = isForeign(args.post, language) ? null : args.post;
  const { said } = GOAL[language];
  /** What a text claims. The job somebody is looking for may be named with every word of the job post. */
  const claims = (text: string) => text.replace(said, "");
  const mine = doc.skills.flatMap((s) => s.items);
  const suspect = (id: string, original: string, written: string): Suspect[] => {
    const words = wordsFromPost(id === "summary" ? claims(written) : written, post, source);
    return words.length ? [{ id, original, written, words }] : [];
  };
  const suspects = [
    ...draft.lines.flatMap((l) => suspect(l.id, original(l), l.text)),
    ...suspect("summary", "the whole CV", draft.summary),
    ...skills.flatMap((g, i) =>
      g.items.flatMap((item, j) => (mine.some((s) => similar(s, item)) ? [] : suspect(`S${i}.${j}`, "the whole CV", item)))
    ),
  ];
  if (!suspects.length) return skills;

  const answer = await askLlm(suspectsRequest(suspects, cv, language), (j) => SuspectsSchema.parse(j), askers);
  const verdict = (id: string) => answer.value?.items.find((x) => x.id === id);
  const isLine = (id: string) => draft.lines.some((l) => l.id === id);
  // A line is judged by what it was made of. The summary and the skills say it again without that, so
  // what a line may not say, they may not say either.
  const notInLines = answer.value?.items.filter((x) => isLine(x.id)).flatMap((x) => x.new) ?? [];
  const added = ({ id, words }: Suspect) => {
    const found = verdict(id);
    if (!found) return words;
    const never = new Set((isLine(id) ? found.new : [...found.new, ...notInLines]).flatMap(stems));
    return words.filter((w) => stems(w).some((s) => never.has(s)));
  };
  const isBroken = (s: Suspect, text: string) => hasHole(text) || (language === "en" && isCutShort(s.written, text, s.words));
  /** The AI's own correction, if it holds. */
  const corrected = (s: Suspect): string | null => {
    const text = cleanPlainText(verdict(s.id)?.text ?? "");
    const left = wordsFromPost(s.id === "summary" ? claims(text) : text, post, source);
    const isClean = !left.some((w) => added(s).includes(w) || !s.words.includes(w));
    return hasText(text) && inLanguage(text, language) && isClean && !isBroken(s, text) ? text : null;
  };

  const translated = language !== doc.language;
  for (const s of suspects.filter((x) => added(x).length)) {
    const text = corrected(s);
    const line = draft.lines.find((l) => l.id === s.id);
    if (line) {
      const own = original(line);
      // "Rangement" says less than "Rangement du magasin", which was fine as it was.
      const isPoorer = !translated && stems(text ?? "").length < stems(own).length && !styleProblems(own, "").length;
      if (text !== null && !isPoorer && !problemsWith(text, own, context).length) line.text = asLine(text);
      // In a translation their own words are in another language, so the user has to look at it.
      else if (translated) line.unsure = true;
      else line.ownWords = true;
    } else if (s.id === "summary") {
      const goal = s.written.match(said)?.[0];
      const whole = text === null ? "" : sentences(goal ? text.replace(said, () => goal) : text);
      const isFine = hasText(whole) && !problemsWith(whole, source, context, "summary").length;
      // A sentence that was fine stays as it was, and one honest sentence is better than two of which
      // one is not.
      const isHonest = (x: string) => !wordsFromPost(claims(x), post, source).some((w) => added(s).includes(w));
      const split = (x: string) => x.split(/(?<=[.!?؟])\s+/);
      const [written, theirs] = [split(s.written), split(cleanPlainText(verdict(s.id)?.text ?? ""))];
      const pairs = written.length === theirs.length;
      const holds = (x: string) => hasText(x) && !isBroken(s, x) && isHonest(x) && inLanguage(x, language) && !problemsWith(x, source, context, "summary").length;
      const kept = written.flatMap((x, i) => (isHonest(x) ? [x] : pairs && holds(theirs[i]) ? [theirs[i]] : []));
      draft.summary = pairs && kept.length === written.length ? kept.join(" ") : isFine ? whole : kept.join(" ") || ownSummary;
    }
  }
  return skills.map((g, i) => ({
    ...g,
    items: g.items.filter((_, j) => !suspects.some((s) => s.id === `S${i}.${j}` && added(s).length)),
  }));
}

/** Compares problems by kind, the worst kind first: honesty, then style, then the job post's words. */
function isBetter(now: string[][], before: string[][]): boolean {
  const kind = now.findIndex((problems, i) => problems.length !== before[i].length);
  return kind !== -1 && now[kind].length < before[kind].length;
}

// ── Putting the CV back together ─────────────────────────────────────────────

function assemble(
  doc: ResumeDocument,
  /** As the user typed it, to say what changed. */
  raw: ResumeDocument,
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
  /** "2 ans" is "سنتان", without a figure to compare, so the AI is not asked for it. */
  const period = (id: string, mine: string) =>
    (translated && lengthIn(mine, language)) || formatPeriod(label(id, mine), language);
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
      ? oneSeller(label("headline", doc.basics.headline))
      : headlineFor(doc, draft.headline, level);
  note("basics", "", doc.basics.headline, headline, []);
  const summaryProblems = problemsWith(draft.summary, context.source, context, "summary");
  // A summary that still claims too much goes. The user's own is always true.
  const summary = summaryProblems.length && !translated ? doc.summary : draft.summary;
  note("summary", "", doc.summary, summary, translated ? summaryProblems : overstatedTasks(summary, doc));

  /** The final lines of one job, project or school. */
  // What changed is told in the words the person typed, before any correction.
  const typed = new Map(raw.experience.flatMap((e) => e.bullets).flatMap((b) => [[withoutFiller(fixTypos(b)), b], [fixTypos(b), b]] as const));
  const typedFor = (line: DraftLine) => line.from.map((l) => typed.get(l.text) ?? l.text).join(" / ");
  const linesFor = (section: Line["section"], index: number, target: string): string[] =>
    draft.lines
      .filter((l) => l.from[0].section === section && l.from[0].index === index)
      .flatMap((l) => {
        const problems = problemsWith(l.text, original(l), context);
        if (l.unsure) problems.push("Something in it may come from the job post.");
        const invented = l.ownWords || problems.some((p) => /mentions|adds a number/.test(p));
        // Better the user's own words than something they never said.
        const texts = invented && !translated ? l.from.map((f) => capital(f.text)) : [l.text];
        texts.forEach((text) => note(section, target, typedFor(l), text, texts[0] === l.text ? problems : []));
        return texts;
      });

  const experience = doc.experience.map((e, i) => ({
    ...e,
    role: oneSeller(label(`job${i}.role`, e.role)),
    company: label(`job${i}.company`, e.company),
    location: label(`job${i}.location`, e.location),
    period: period(`job${i}.period`, e.period),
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
    period: period(`school${i}.period`, e.period),
    details: linesFor("education", i, e.degree).join(" "),
  }));

  const mine = doc.skills.map((s, i) => ({
    group: label(`skills${i}`, s.group),
    items: s.items.map((x, j) => label(`skill${i}.${j}`, x)),
  }));
  const languages = doc.languages.map((x, i) => label(`language${i}`, x));
  const certifications = doc.certifications.map((x, i) => label(`certificate${i}`, x));
  const { skills, added } = mergeSkills(mine, theirSkills, { level, language }, context, {
    // After a translation, words of the old language prove nothing.
    proof: [translated ? "" : context.source, ...draft.lines.filter((l) => !l.ownWords && !l.unsure).map((l) => l.text)].join("\n"),
    elsewhere: [...languages, ...certifications].join("\n"),
  });
  note("skills", "", "", added.join(", "), []);
  if (!translated) {
    // A new dash is nothing to report.
    const noteFact = (section: string, target: string, before: string, after: string) =>
      plain(before) === plain(after) || note(section, target, before, after, []);
    education.forEach((e, i) => noteFact("education", e.school, raw.education[i].degree, e.degree));
    experience.forEach((e, i) => noteFact("experience", e.role || e.company, raw.experience[i].period, e.period));
  }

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
  if (x === y || (x && skillKey(a) === skillKey(b))) return true;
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
  { level, language }: Pick<ImproveArgs, "level" | "language">,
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
    const items = (g: SkillGroup) => g.items.map((s) => capital(spelled(all.find((x) => similar(x, s)) ?? s)));
    return { skills: once(mine.map((g) => ({ ...g, items: items(g) }))), added: [] };
  }

  const known = new Set(stems(proof));
  const added: string[] = [];
  const seen = new Set<string>();
  const accept = (item: string) => {
    if ([...seen].some((x) => skillKey(x) === skillKey(item))) return false;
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
    .map((g) => ({ group: g.group, items: g.items.filter(accept).map(spelled).map(capital) }))
    .filter((g) => g.items.length);

  const covered = (s: string) =>
    [...seen].some((x) => similar(x, s) || (stems(s).length > 0 && stems(s).every((w) => stems(x).includes(w))));
  const lost = own.filter((s) => !covered(s)).map(spelled).map(capital);
  // The AI puts the most relevant group first, and it left these out. A tool is no personal quality.
  if (lost.length && skills.length) (skills.findLast((g) => !isAboutQualities(g)) ?? skills[0]).items.push(...lost);
  return { skills: apart(once(skills.length ? skills : mine), language), added };
}
