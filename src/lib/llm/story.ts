import { z } from "zod";
import type { Told, ToldJob } from "../answers";
import { problemsWith, styleProblems, type ClaimContext } from "../claim-check";
import { cityName, namesTown } from "../cities";
import { hasText } from "../edit-resume";
import { inLanguage } from "../language";
import type { ResumeLanguage } from "../schema";
import { cleanPlainText, mentions, plain } from "../utils";
import { storyRequest } from "./prompts";
import { askLlm, type AiError } from "./provider";
import type { Asker } from "./types";

export interface StoryArgs {
  /** The job they want: a title of ours, or their own words. */
  wanted: string;
  /** True when `wanted` is in their own words. */
  typed: boolean;
  /** How the CV speaks of them, when they said so. */
  gender: "masculine" | "feminine" | "";
  worked: boolean;
  story: string;
  /** What they ticked in our list. It goes on the CV without the AI. */
  ticked: string[];
  /** The job they ticked it for. Empty when it is what they can do. */
  tickedJob: string;
  /** Jobs they had before, each with its own ticks and its own words. */
  earlier: { job: string; ticked: string[]; story: string }[];
  /** The level they tapped, and what they typed about it. */
  level: string;
  studies: string;
  language: ResumeLanguage;
}

const Said = z.object({ text: z.string(), said: z.string() });
const Job = z.object({
  said: z.string(), role: z.string(), company: z.string(), location: z.string(), period: z.string(),
  lines: z.array(Said).catch([]),
});
const StorySchema = z.object({
  headline: z.string().catch(""),
  summary: z.string().catch(""),
  jobs: z.array(Job.extend({ ticked: z.boolean().catch(false) })),
  earlier: z.array(Job.extend({ number: z.coerce.number() })).catch([]),
  skills: z.array(Said).catch([]),
  studies: z
    .object({ subject: z.string(), school: z.string(), location: z.string(), period: z.string(), ongoing: z.string() })
    .catch({ subject: "", school: "", location: "", period: "", ongoing: "" }),
});

/** "3amayn" and "7anout" hold letters, not numbers. "2ans" and "8h" do hold one. */
const spoken = (text: string) =>
  text.replace(/[\p{L}\p{N}'’]+/gu, (word) =>
    /\p{L}/u.test(word) && !/^\d+(ans?|mois|h|heures?|j|jours?|dh|km|kg|years?|months?|days?)$/iu.test(word) ? word.replace(/\d/g, "") : word
  );
const numbers = (text: string): string[] =>
  text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/\d+/g) ?? [];
/** They speak of a length of time in words, such as "3amayn", "chhar" or "un an". */
const LASTS = /\b(3am|3ame?yn|3wam|snin|sna|snaw?at|ch?har|chhour|chhrayn|simana|un an|deux ans|une année|mois|année|years?|months?)|عام|سنة|سنين|سنوات|شهر|شهور|أشهر|أسبوع/i;
const YEARS = /^(3?am|3?am[ae]?yn|3?wam|snin|sna|snaw?at|ans?|ann[ée]es?|years?|عام|عوام|أعوام|سنة|سنين|سنوات)$/iu;
const MONTHS = /^(ch?ha?r|ch?ha?ra?yn|chhour|mois|months?|شهر|شهور|أشهر)$/iu;
const LENGTH: Record<ResumeLanguage, { year: (n: number) => string; month: (n: number) => string }> = {
  fr: { year: (n) => `${n} an${n > 1 ? "s" : ""}`, month: (n) => `${n} mois` },
  en: { year: (n) => `${n} year${n > 1 ? "s" : ""}`, month: (n) => `${n} month${n > 1 ? "s" : ""}` },
  ar: {
    year: (n) => (n === 1 ? "سنة" : n === 2 ? "سنتان" : n < 11 ? `${n} سنوات` : `${n} سنة`),
    month: (n) => (n === 1 ? "شهر" : n === 2 ? "شهران" : n < 11 ? `${n} أشهر` : `${n} شهرا`),
  },
};
/** Lengths of time that are one word, where the 3 is a letter. */
const ONE_WORD: [RegExp, number, "year" | "month"][] = [
  [/^(3am|عام|سنة|sna)$/iu, 1, "year"],
  [/^(3am[ae]?yn|عامين|سنتين)$/iu, 2, "year"],
  [/^(ch?ha?r|شهر)$/iu, 1, "month"],
  [/^(ch?ha?ra?yn|شهرين)$/iu, 2, "month"],
];
/** "3 snin" is no French. Null when it is not a plain length of time. */
function lengthIn(period: string, language: ResumeLanguage): string | null {
  const word = ONE_WORD.find(([said]) => said.test(period));
  if (word) return LENGTH[language][word[2]](word[1]);
  const [, n, unit] = period.match(/^(\d{1,2}) ?(\p{L}+|\d\p{L}+)$/u) ?? [];
  if (!unit) return null;
  if (YEARS.test(unit)) return LENGTH[language].year(Number(n));
  return MONTHS.test(unit) ? LENGTH[language].month(Number(n)) : "";
}
/** "mn 2021 7ta 2022" → "2021 - 2022". */
const FROM_TO = /^(?:m[ea]?n|من|de|from)?\s*((?:19|20)\d\d)\s*(?:7a?tt?a|ha?tt?a|7ta l|ila|l|حتى|حتى ل|إلى|الى|à|a|au|to|jusqu['’][àa])\s*((?:19|20)\d\d)$/iu;
/** "3am" is one year and "3amayn" two, however much the 3 looks like a number. */
function misread(length: string, from: string, language: ResumeLanguage): string | null {
  if (length !== LENGTH[language].year(3) || /tlat|trois|three|تلات|ثلاث/i.test(from)) return null;
  const [said, ...others] = (from.match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => /^3am/i.test(word) && lengthIn(word, language));
  return said && !others.length ? lengthIn(said, language) : null;
}
/** They still go there. A year in the past does not say so. */
const STUDYING = /ann[ée]e|encore|en cours|actuel|[ée]tudi|\bstill\b|currently|student|year|mazal|ba9i|(ka|n)n?9ra|مازال|باقي|كنقرا|أدرس|طالب|السنة/iu;
/** "rabat" → "Rabat", "ofppt" → "OFPPT". */
const properName = (text: string) =>
  cityName(text)
    .replace(/\b(ofppt|ista|encg|fst|ensa|fsjes|cfa)\b/gi, (x) => x.toUpperCase());

/** Qualities nobody can read in what they told us. */
const QUALITY =
  /\bjeune\b|motiv|dynami|rigour|s[ée]rieu|ponctu|autonom|souriant|passionn|polyvalen|organis[ée]e?\b|sens d[ue]|esprit d|enthousias|hard.?working|reliable|punctual|friendly|\byoung\b|team player|eager|شاب|جاد|مجتهد|متحمس|طموح|منظم/iu;

/** Darija that was left as it is, which no employer should read on a CV. */
const isDarija = (name: string) => /(^|\s)(d[iy][ae]l|ديال|دال|حانوت)(?=\s|$)/iu.test(name) || /(^|\s|[a-z])[379][a-z]/.test(name);

/** Talking well with people is not serving customers. */
const CUSTOMERS = /client|customer|زبائن|زبناء|زبون|كليان|kl[iy]+an|zbo?un|zbayn/i;

const line = (text: string) => {
  const clean = cleanPlainText(text).replace(/[.،,;:]+$/, "").trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

/**
 * Turns what somebody tells about themselves into the parts of a CV, in one request. The AI has to
 * quote the words behind every line. What has no quote was not said, and does not get on the CV.
 */
export async function readStory(args: StoryArgs, askers?: Asker[]): Promise<Told | { error: AiError }> {
  const { story, studies, language, typed, ticked, tickedJob, earlier } = args;
  const isIn = (from: string) => (quote: string) => hasText(plain(quote)) && plain(from).includes(plain(quote));
  const answer = await askLlm(
    storyRequest(args),
    (json) => {
      const value = StorySchema.parse(json);
      const texts = [value.headline, value.summary, ...[...value.jobs, ...value.earlier].flatMap((j) => [j.role, ...j.lines.map((l) => l.text)])];
      if (!texts.filter(hasText).every((x) => inLanguage(x, language))) throw new Error("The answer is in the wrong language.");
      if (typed && !hasText(value.headline)) throw new Error("The answer has no job title.");
      if (args.worked && hasText(story) && !tickedJob && !value.jobs.length) throw new Error("The answer has no job.");
      earlier.forEach(({ job, story: own }, i) => {
        const entry = value.earlier.find((j) => j.number === i + 1);
        // Only the AI can say what a job is called that is not on our list.
        const isRead = entry && (job || (hasText(entry.role) && isIn(own)(entry.said)));
        if (hasText(own) && !isRead) throw new Error("The answer has no earlier job.");
      });
      return value;
    },
    askers
  );
  if (!answer.value) return { error: answer.error };
  const value = answer.value;

  const before = earlier.map((job) => job.story);
  const source = spoken([story, ...before, studies].join("\n"));
  const context: ClaimContext = { source, gaps: [], named: [], skills: [] };
  /** "Every day" is hard to recognise in Darija, so how often is only checked in the language of the CV. */
  const sameLanguage = (from: string) => inLanguage(from, language) && !/\p{L}\d\p{L}|\b[379]\p{L}/u.test(from);
  const honest = (text: string, from: string) =>
    !QUALITY.test(text) &&
    (value.jobs.length > 0 || earlier.length > 0 || !CUSTOMERS.test(text) || CUSTOMERS.test(from)) &&
    problemsWith(text, spoken(from), context).every(
      (p) => /must keep|and that is lost|only sometimes/.test(p) || (!sameLanguage(from) && /says "(daily|weekly|monthly|yearly|checking)"/.test(p))
    );
  const known = (text: string, from: string) => numbers(text).every((n) => numbers(spoken(from)).includes(n));
  const when = (period: string, from: string) => {
    const clean = cleanPlainText(period).replace(FROM_TO, "$1 - $2");
    const length = lengthIn(clean, language);
    if (length !== null) return known(clean, from) ? length : LASTS.test(from) ? misread(length, from, language) ?? length : "";
    // What is left of Darija, such as "f sif", has no place on a CV in another language.
    return known(clean, from) && !/\d\p{L}|\p{L}\d|\b(snin|chhar|f)\b/iu.test(clean) ? line(clean.replace(/^(\d{1,2} \p{L}+),? ((?:19|20)\d\d)$/u, "$2 ($1)")) : "";
  };
  /** A place they named for their school is not where they worked, and the other way round. */
  const place = (text: string, from: string, other: string) =>
    !namesTown(from, text) && namesTown(other, text) ? "" : properName(cleanPlainText(text));

  /** Only what stands in `from`, the words about this job. What they say elsewhere is in `others`. */
  const jobFrom = (j: z.infer<typeof Job>, from: string, others: string[]): ToldJob => ({
    role: line(j.role),
    company: known(j.company, from) && !isDarija(j.company) ? place(j.company, from, others.join("\n")) : "",
    location: known(j.location, from) ? place(j.location, from, others.join("\n")) : "",
    period: when(j.period, from),
    lines: j.lines.filter((l) => hasText(l.text) && isIn(from)(l.said) && honest(l.text, from)).map((l) => line(l.text)).slice(0, 5),
  });
  const sameWork = value.jobs.find((j) => j.ticked);
  const jobs = value.jobs
    .filter((j) => hasText(j.role) && isIn(story)(j.said))
    .slice(0, 5)
    .map((j) => ({ ...jobFrom(j, story, [studies, ...before]), ticked: tickedJob ? j === sameWork : undefined }));
  const earlierJobs = earlier.map(({ story: own }, i) => {
    const entry = hasText(own) && value.earlier.find((j) => j.number === i + 1);
    return entry ? jobFrom(entry, own, [studies, story, ...before.filter((_, k) => k !== i)]) : null;
  });

  const work = [story, ...before].join("\n");
  const skills = value.skills
    .filter((s) => hasText(s.text) && isIn(`${work}\n${studies}`)(s.said) && honest(s.text, work))
    .map((s) => line(s.text))
    .filter((s, i, all) => s.length <= 45 && plain(s) !== plain(value.studies.subject) && all.findIndex((x) => plain(x) === plain(s)) === i)
    .slice(0, 6);

  const headline = typed ? line(value.headline) : "";
  const title = headline || args.wanted;
  /** The summary may also speak of what they ticked. */
  const facts = [source, tickedJob, ...ticked, ...earlier.flatMap((e) => [e.job, ...e.ticked])].filter(hasText).join("\n");
  const summary = cleanPlainText(value.summary)
    .split(/(?<=[.!؟])\s+/)
    .filter((sentence) => {
      if (!hasText(sentence) || (QUALITY.test(sentence) && !QUALITY.test(facts))) return false;
      if (!known(sentence.replace(/bac ?\+ ?\d/gi, ""), `${work}\n${studies}\n${args.level}`)) return false;
      return ![...styleProblems(sentence, facts), ...problemsWith(sentence, facts, { ...context, source: `${facts}\n${args.level}`, title, noJob: !jobs.length && !tickedJob && !earlier.length }, "summary")].length;
    })
    .join(" ")
    // "un poste de Vendeur." → "un poste de vendeur."
    .replaceAll(` ${title}`, ` ${lowerFirst(title)}`)
    // Nobody holds a level.
    .replace(/Titulaire d[ue]( un)? niveau (du )?bac/g, "Niveau bac")
    .replace(/(?<=[\p{L}\d])$/u, ".");

  const s = value.studies;
  /** "Baccalauréat" is the level, which stands there already. */
  const isLevel = /\bbac|licence|bachelor|master|dipl[ôo]m|niveau|level|باك|إجازة|دبلوم|مستوى/iu.test(s.subject);
  const fromStudies = hasText(studies);
  return {
    headline,
    summary,
    jobs,
    ...(earlier.length ? { earlier: earlierJobs } : {}),
    skills,
    studies: {
      subject: fromStudies && !isLevel && !numbers(s.subject).length ? lowerFirst(cleanPlainText(s.subject)) : "",
      school: fromStudies && known(s.school, studies) ? properName(cleanPlainText(s.school)) : "",
      location: fromStudies && !mentions(s.school, s.location) ? place(s.location, studies, story) : "",
      period: /(19|20)\d\d/.test(s.period) && known(s.period, studies) ? cleanPlainText(s.period) : "",
      ongoing: hasText(plain(s.ongoing)) && plain(studies).includes(plain(s.ongoing)) && STUDYING.test(s.ongoing),
    },
  };
}

const lowerFirst = (text: string) => (/^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);
