import { z } from "zod";
import { foreignWords, namedTerms, problemsWith, stems, styleProblems, type ClaimContext } from "../claim-check";
import { hasText } from "../edit-resume";
import { inLanguage } from "../language";
import { resumeToText } from "../resume-text";
import type { ResumeDocument, ResumeLanguage } from "../schema";
import { cleanPlainText, mentions } from "../utils";
import { experienceRequest } from "./prompts";
import { askLlm, type AiError } from "./provider";
import type { Asker } from "./types";

const ExperienceSchema = z.object({
  role: z.string(),
  company: z.string(),
  location: z.string(),
  period: z.string(),
  /** They did the kind of work the job post is about. */
  fits: z.boolean().catch(false),
  bullets: z.array(z.string()),
  suggestions: z.array(z.string()).catch([]),
  summary: z.string().catch(""),
});
/** An experience for the user to check. Suggestions are not theirs until they tick them. */
export type WordedExperience = z.infer<typeof ExperienceSchema>;

const line = (text: string) => {
  const clean = cleanPlainText(text).replace(/[.،,;]+$/, "").trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};
const digits = (text: string): string[] => (text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/\d+/g) ?? []);

/** Words an experience in one request. What the user did not say is thrown away, not corrected. */
export async function wordExperience(
  args: { text: string; doc: ResumeDocument; jobDescription: string; wanted: string[]; trade?: string; language: ResumeLanguage },
  askers?: Asker[]
): Promise<WordedExperience | { error: AiError }> {
  const { text, doc, language, wanted } = args;
  const post = args.jobDescription.trim();
  const cv = resumeToText({ ...doc, basics: { ...doc.basics, phone: "", email: "", links: [] } });
  const answer = await askLlm(
    experienceRequest({ text, cv, post, wanted, trade: args.trade, language }),
    (json) => {
      const value = ExperienceSchema.parse(json);
      if (!hasText(value.role) || ![value.role, ...value.bullets].every((x) => inLanguage(x, language))) {
        throw new Error("The answer has no job title, or is in the wrong language.");
      }
      return value;
    },
    askers
  );
  if (!answer.value) return { error: answer.error };
  const value = answer.value;

  const context = (source: string): ClaimContext => ({
    source,
    gaps: [],
    named: namedTerms(post),
    skills: [],
    // Two words that only the job post has are a task they never spoke of.
    foreign: inLanguage(text, language) ? foreignWords(post, source, ...wanted) : undefined,
  });
  /** A line covers only a part of what they typed, so leaving out a figure is fine here. */
  const honest = (written: string) =>
    problemsWith(written, text, context(text)).every((p) => /must keep|and that is lost/.test(p));
  /** Copied from another job on the CV, and not something they just told us. */
  const copied = (written: string) => {
    const words = stems(written);
    const typed = stems(text);
    return (
      !words.some((w) => typed.includes(w)) &&
      doc.experience.some((e) =>
        e.bullets.some((b) => words.filter((w) => stems(b).includes(w)).length >= words.length * 0.6)
      )
    );
  };
  /** It may use the job post's name for a task, but only in a line about something they told us. */
  const onlyWanted = (written: string) => {
    if (!inLanguage(text, language)) return false;
    const [words, typed, asked] = [written, text, wanted.join(" ")].map(stems);
    return words.some((w) => asked.includes(w)) && !words.some((w) => typed.includes(w));
  };
  const bullets = value.bullets
    .map(line)
    .filter((b) => hasText(b) && honest(b) && !copied(b) && !onlyWanted(b))
    .slice(0, 5);
  const said = (value: string) => {
    const known = digits(text);
    // The place of another job on the CV, or of the job post, is not where they did this.
    if (!mentions(text, value) && mentions(`${cv}\n${post}`, value)) return "";
    return digits(value).every((n) => known.includes(n)) ? cleanPlainText(value) : "";
  };
  const everything = `${cv}\n${text}`;
  return {
    role: line(value.role),
    company: line(said(value.company)),
    location: said(value.location),
    period: said(value.period),
    fits: hasText(post) && value.fits,
    // Better their own words than nothing, and they can still change them.
    bullets: bullets.length ? bullets : [line(text)],
    suggestions: value.suggestions
      .map(line)
      .filter((s) => hasText(s) && !digits(s).length && inLanguage(s, language) && !bullets.some((b) => mentions(b, s)))
      .slice(0, 5),
    summary:
      inLanguage(value.summary, language) &&
      !styleProblems(value.summary, everything).length &&
      !problemsWith(value.summary, everything, { ...context(everything), title: doc.basics.headline }, "summary").length
        ? cleanPlainText(value.summary)
        : "",
  };
}
