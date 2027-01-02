import { z } from "zod";
import type { Told, ToldJob } from "../answers";
import { problemsWith, styleProblems, type ClaimContext } from "../claim-check";
import { oneSeller } from "../clean-cv";
import { hasText } from "../edit-resume";
import { inLanguage } from "../language";
import type { ResumeLanguage } from "../schema";
import { cleanPlainText, mentions, plain } from "../utils";
import { asLine, CUSTOMERS, isDarija, isIn, known, lowerFirst, periodFrom, placeFrom, properName, QUALITY, saysNoMore, spoken } from "./own-words";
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

/** They still go there. A year in the past does not say so. */
const STUDYING = /ann[ée]e|encore|en cours|actuel|[ée]tudi|\bstill\b|currently|student|year|mazal|ba9i|(ka|n)n?9ra|مازال|باقي|كنقرا|أدرس|طالب|السنة/iu;
/**
 * Turns what somebody tells about themselves into the parts of a CV, in one request. The AI has to
 * quote the words behind every line. What has no quote was not said, and does not get on the CV.
 */
export async function readStory(args: StoryArgs, askers?: Asker[]): Promise<Told | { error: AiError }> {
  const { story, studies, language, typed, ticked, tickedJob, earlier } = args;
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
  const honest = (text: string, from: string) =>
    !QUALITY.test(text) &&
    (value.jobs.length > 0 || earlier.length > 0 || !CUSTOMERS.test(text) || CUSTOMERS.test(from)) &&
    saysNoMore(text, from, context, language);

  /** Only what stands in `from`, the words about this job. What they say elsewhere is in `others`. */
  const jobFrom = (j: z.infer<typeof Job>, from: string, others: string[]): ToldJob => ({
    role: asLine(j.role),
    company: isDarija(j.company) ? "" : placeFrom(j.company, from, others.join("\n")),
    location: placeFrom(j.location, from, others.join("\n")),
    period: periodFrom(j.period, from, language),
    lines: j.lines.filter((l) => hasText(l.text) && isIn(from)(l.said) && honest(l.text, from)).map((l) => asLine(l.text)).slice(0, 5),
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
    .map((s) => asLine(s.text))
    .filter((s, i, all) => s.length <= 45 && plain(s) !== plain(value.studies.subject) && all.findIndex((x) => plain(x) === plain(s)) === i)
    .slice(0, 6);

  const headline = typed ? asLine(value.headline) : "";
  const title = headline || args.wanted;
  /** The summary may also speak of what they ticked. */
  const facts = [source, tickedJob, ...ticked, ...earlier.flatMap((e) => [e.job, ...e.ticked])].filter(hasText).join("\n");
  const summary = oneSeller(cleanPlainText(value.summary))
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
      subject: fromStudies && !isLevel && !/[\d٠-٩]/.test(s.subject) ? lowerFirst(cleanPlainText(s.subject)) : "",
      school: fromStudies && known(s.school, studies) ? properName(cleanPlainText(s.school)) : "",
      location: fromStudies && !mentions(s.school, s.location) ? placeFrom(s.location, studies, work) : "",
      period: /(19|20)\d\d/.test(s.period) && known(s.period, studies) ? cleanPlainText(s.period) : "",
      ongoing: hasText(plain(s.ongoing)) && plain(studies).includes(plain(s.ongoing)) && STUDYING.test(s.ongoing),
    },
  };
}
