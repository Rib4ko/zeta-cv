import { z } from "zod";
import { cityName } from "./cities";
import { blankResume, hasText } from "./edit-resume";
import { lastYear } from "./offer-edits";
import { LanguageSchema, type ResumeDocument, type ResumeLanguage } from "./schema";
import { abilitiesFor, tasksOf, WORK, type TickLine } from "./trade-tasks";
import { mentions, plain } from "./utils";

/** The questions, in order. Each is one screen. */
export const QUESTIONS = ["job", "worked", "story", "studies", "languages", "contact"] as const;
export type Question = (typeof QUESTIONS)[number];

type Titles = Record<ResumeLanguage, [string] | [string, string]>;

/** The jobs people can tap, as they stand on a CV: for a man and for a woman, or one for both. */
export const TRADES = {
  sales: { fr: ["Vendeur", "Vendeuse"], en: ["Sales assistant"], ar: ["بائع", "بائعة"] },
  till: { fr: ["Caissier", "Caissière"], en: ["Cashier"], ar: ["أمين صندوق", "أمينة صندوق"] },
  reception: { fr: ["Réceptionniste"], en: ["Receptionist"], ar: ["موظف استقبال", "موظفة استقبال"] },
  waiter: { fr: ["Serveur", "Serveuse"], en: ["Waiter", "Waitress"], ar: ["نادل", "نادلة"] },
  calls: { fr: ["Téléconseiller", "Téléconseillère"], en: ["Call centre agent"], ar: ["مستشار هاتفي", "مستشارة هاتفية"] },
  office: { fr: ["Assistant administratif", "Assistante administrative"], en: ["Administrative assistant"], ar: ["مساعد إداري", "مساعدة إدارية"] },
  delivery: { fr: ["Livreur", "Livreuse"], en: ["Delivery driver"], ar: ["عامل توصيل", "عاملة توصيل"] },
  driver: { fr: ["Chauffeur", "Chauffeuse"], en: ["Driver"], ar: ["سائق", "سائقة"] },
  cook: { fr: ["Cuisinier", "Cuisinière"], en: ["Cook"], ar: ["طباخ", "طباخة"] },
  stock: { fr: ["Magasinier", "Magasinière"], en: ["Warehouse worker"], ar: ["عامل مستودع", "عاملة مستودع"] },
  security: { fr: ["Agent de sécurité", "Agente de sécurité"], en: ["Security guard"], ar: ["حارس أمن", "حارسة أمن"] },
  cleaning: { fr: ["Agent d’entretien", "Agente d’entretien"], en: ["Cleaner"], ar: ["عامل نظافة", "عاملة نظافة"] },
} satisfies Record<string, Titles>;
export type Trade = keyof typeof TRADES;
export const TRADE_IDS = Object.keys(TRADES) as Trade[];

export const LEVELS = ["none", "almost", "bac", "technician", "bac2", "licence", "bac5"] as const;
export type Level = (typeof LEVELS)[number];

const DEGREE: Record<Exclude<Level, "none">, Record<ResumeLanguage, string>> = {
  almost: { fr: "Niveau baccalauréat", en: "Baccalaureate level", ar: "مستوى البكالوريا" },
  bac: { fr: "Baccalauréat", en: "Baccalaureate", ar: "البكالوريا" },
  technician: { fr: "Diplôme de technicien", en: "Technician’s diploma", ar: "دبلوم تقني" },
  bac2: { fr: "Diplôme bac+2", en: "Two-year diploma (Bac+2)", ar: "دبلوم باك+2" },
  licence: { fr: "Licence", en: "Bachelor’s degree", ar: "الإجازة" },
  bac5: { fr: "Diplôme bac+5", en: "Five-year degree (Bac+5)", ar: "دبلوم باك+5" },
};
const IN: Record<ResumeLanguage, string> = { fr: "en", en: "in", ar: "في" };
const ONGOING: Record<ResumeLanguage, string> = { fr: "En cours", en: "In progress", ar: "قيد الدراسة" };

export const TONGUES = ["arabic", "amazigh", "french", "english", "spanish", "german"] as const;
export type Tongue = (typeof TONGUES)[number];
const TONGUE: Record<Tongue, Record<ResumeLanguage, string>> = {
  arabic: { fr: "Arabe", en: "Arabic", ar: "العربية" },
  amazigh: { fr: "Amazighe", en: "Amazigh", ar: "الأمازيغية" },
  french: { fr: "Français", en: "French", ar: "الفرنسية" },
  english: { fr: "Anglais", en: "English", ar: "الإنجليزية" },
  spanish: { fr: "Espagnol", en: "Spanish", ar: "الإسبانية" },
  german: { fr: "Allemand", en: "German", ar: "الألمانية" },
};
const FLUENCY: Record<ResumeLanguage, [string, string, string]> = {
  fr: ["notions", "bon niveau", "courant"],
  en: ["basic", "good", "fluent"],
  ar: ["مبادئ", "جيد", "بطلاقة"],
};

const TradeSchema = z.enum([...(TRADE_IDS as [Trade, ...Trade[]]), "other"]);

/** A job they had before the one they answered about first. For a job not on our list they only write. */
const EarlierSchema = z.object({
  trade: TradeSchema.nullable().catch(null),
  did: z.array(z.string()).catch([]),
  story: z.string().catch(""),
});
export type Earlier = z.infer<typeof EarlierSchema>;
export const NO_JOB: Earlier = { trade: null, did: [], story: "" };
/** More jobs than this rarely fit on one page. */
export const MAX_EARLIER = 3;

/** What somebody has answered so far. Kept in the browser with the CV. */
export const AnswersSchema = z.object({
  trade: TradeSchema.nullable().catch(null),
  /** Which of the two titles they picked, and with it how the CV speaks of them. */
  form: z.union([z.literal(0), z.literal(1)]).nullable().catch(null),
  /** Their own words for a job that is not on the list. */
  otherJob: z.string().catch(""),
  worked: z.enum(["yes", "some", "no"]).nullable().catch(null),
  /** The job they had, once they said it is not the one they want. */
  didTrade: TradeSchema.nullable().catch(null),
  /** The lines they ticked, by id. Those of a list they left stay here, in case they come back to it. */
  did: z.array(z.string()).catch([]),
  story: z.string().catch(""),
  earlier: z.array(EarlierSchema).catch([]),
  level: z.enum(LEVELS).nullable().catch(null),
  studies: z.string().catch(""),
  languages: z
    .array(z.object({ id: z.enum(TONGUES), level: z.union([z.literal(0), z.literal(1), z.literal(2)]).nullable() }))
    .catch([]),
  name: z.string().catch(""),
  phone: z.string().catch(""),
  city: z.string().catch(""),
  email: z.string().catch(""),
  /** Null until they choose one: the usual language for employers. */
  language: LanguageSchema.nullable().catch(null),
  /** The CV made from these answers. Asking for it again just opens it, unless an answer changed. */
  madeInto: z.string().catch(""),
  changed: z.boolean().catch(false),
});
export type Answers = z.infer<typeof AnswersSchema>;

export const NO_ANSWERS: Answers = {
  trade: null, form: null, otherJob: "", worked: null, didTrade: null, did: [], story: "", earlier: [], level: null, studies: "",
  languages: [], name: "", phone: "", city: "", email: "", language: null, madeInto: "", changed: false,
};

/** Most employers in Morocco ask for a CV in French, so people who read Arabic get one too. */
export const cvLanguage = (a: Answers, ui: ResumeLanguage): ResumeLanguage => a.language ?? (ui === "en" ? "en" : "fr");

/** The two titles to choose from, or nothing to choose when there is one for everybody. */
export function formsOf(trade: Answers["trade"], ui: ResumeLanguage): string[] {
  if (!trade || trade === "other") return [];
  const titles: string[] = TRADES[trade][ui];
  return titles.length > 1 ? titles : [];
}

const titleOf = (trade: Trade, form: Answers["form"], language: ResumeLanguage): string => {
  const titles: string[] = TRADES[trade][language];
  return titles[form ?? 0] ?? titles[0];
};
/** The job they want as it stands on the CV. Empty when they typed one, which the AI has to read. */
export const titleFor = ({ trade, form }: Answers, language: ResumeLanguage): string =>
  trade && trade !== "other" ? titleOf(trade, form, language) : "";

/** The job the list to tick is about. None for a job that is not on our list. */
export function tickTrade({ trade, didTrade, worked }: Answers): Trade | null {
  const at = worked === "no" ? trade : trade === "other" ? trade : didTrade ?? trade;
  return at === "other" ? null : at;
}
/** What they can tick: what they did in that job, or what they can do when they never had one. */
export function linesToTick(a: Answers): TickLine[] {
  const trade = tickTrade(a);
  if (!trade) return [];
  return a.worked === "no" ? abilitiesFor(trade) : tasksOf(trade);
}
/** What they ticked, in the order of the list. */
export const tickedLines = (a: Answers, language: ResumeLanguage): string[] =>
  linesToTick(a).flatMap(({ id, text }) => (a.did.includes(id) ? [text[language]] : []));

/** The job the ticked tasks belong to, as it stands on the CV. Empty without any. */
export function tickedJob(a: Answers, language: ResumeLanguage): string {
  const trade = tickTrade(a);
  if (!trade || a.worked === "no" || !tickedLines(a, language).length) return "";
  // An intern or somebody who lends a hand did the work, but nobody gave them the title.
  return a.worked === "yes" ? titleOf(trade, a.form, language) : WORK[trade][language];
}

export interface JobBefore {
  /** Its place in `earlier`. */
  index: number;
  trade: Trade | "other";
  /** As it stands on the CV. Empty for a job that is not on our list, which the AI has to read. */
  title: string;
  lines: string[];
  /** Where and for how long, or everything about a job that is not on our list. */
  story: string;
}
/** The jobs they added, as soon as there is something to say about them. */
export function jobsBefore(a: Answers, language: ResumeLanguage): JobBefore[] {
  if (a.worked === "no") return [];
  return a.earlier
    .flatMap(({ trade, did, story: typed }, index): JobBefore[] => {
      const story = typed.trim();
      if (!trade) return [];
      const known = trade !== "other";
      const lines = known ? tasksOf(trade).flatMap(({ id, text }) => (did.includes(id) ? [text[language]] : [])) : [];
      if (!lines.length && story.length < MIN_STORY) return [];
      const title = !known ? "" : a.worked === "yes" ? titleOf(trade, a.form, language) : WORK[trade][language];
      return [{ index, trade, title, lines, story }];
    })
    .slice(0, MAX_EARLIER);
}

/** The two titles to choose from: for the job they want, or else for one they had. */
export function formsFor(a: Answers, language: ResumeLanguage): string[] {
  const wanted = formsOf(a.trade, language);
  if (wanted.length || a.worked !== "yes") return wanted;
  const had = [tickedJob(a, language) ? tickTrade(a) : null, ...jobsBefore(a, language).map((job) => job.trade)];
  return had.map((trade) => formsOf(trade, language)).find((titles) => titles.length) ?? [];
}

/** Whether a question has what the next one needs. The rest may stay empty. */
export function isAnswered(question: Question, a: Answers, ui: ResumeLanguage): boolean {
  if (question === "job") {
    if (a.trade === "other") return hasText(a.otherJob);
    return a.trade !== null && (!formsOf(a.trade, ui).length || a.form !== null);
  }
  if (question === "worked") return a.worked !== null;
  if (question === "story") {
    if (a.worked === "no") return true;
    if (!tickedLines(a, ui).length && a.story.trim().length < MIN_STORY) return false;
    return !formsFor(a, ui).length || a.form !== null;
  }
  // English has one title where French and Arabic have two, so it may only be asked here.
  if (question === "contact") return hasText(a.name) && (!formsFor(a, cvLanguage(a, ui)).length || a.form !== null);
  return true;
}
export const MIN_STORY = 12;
export const MAX_STORY = 3000;

/** Where to go on after a break: the first question that still needs an answer. */
export function nextQuestion(a: Answers, ui: ResumeLanguage): number {
  const open = QUESTIONS.findIndex((q) => !isAnswered(q, a, ui));
  return open === -1 ? QUESTIONS.length - 1 : open;
}
/** They began, and there is no CV from it yet. */
export const isUnderway = (a: Answers) => a.trade !== null && !a.madeInto;

/** Without something in their own words there is nothing for the AI to read. */
export const needsAi = (a: Answers) =>
  a.trade === "other" || hasText(a.story) || hasText(a.studies) || jobsBefore(a, "fr").some((job) => hasText(job.story));

export interface ToldJob {
  role: string;
  company: string;
  location: string;
  period: string;
  lines: string[];
  /** They speak of the same work as the one they ticked tasks for. */
  ticked?: boolean;
}
/** What the AI made of somebody's own words. */
export interface Told {
  /** Only for a job that is not on the list. */
  headline: string;
  summary: string;
  jobs: ToldJob[];
  /** What they wrote about each of `jobsBefore`, in the same order. Null where they wrote nothing. */
  earlier?: (ToldJob | null)[];
  skills: string[];
  studies: { subject: string; school: string; location: string; period: string; ongoing: boolean };
}

const GOAL: Record<ResumeLanguage, (title: string) => string> = {
  fr: (title) => `À la recherche d’un poste ${/^[aeiouyéèêâîô]/i.test(title) ? "d’" : "de "}${title}.`,
  en: (title) => `Looking for a position as ${/^[aeiou]/i.test(title) ? "an" : "a"} ${title}.`,
  ar: (title) => `أبحث عن منصب ${title}.`,
};
const lower = (text: string) => (/^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);

export const STRENGTHS: Record<ResumeLanguage, string> = { fr: "Savoir-faire", en: "Skills", ar: "مهارات عملية" };

/** The trade a job title belongs to, when it is one of ours. */
export const tradeOf = (role: string, language: ResumeLanguage): Trade | null =>
  TRADE_IDS.find((id) => (TRADES[id][language] as string[]).some((title) => mentions(role, title))) ?? null;

/**
 * Their jobs. What they ticked joins a job they told about only when it is the same work. Otherwise it
 * stands as a job of its own, so no task ends up with an employer where they never did it.
 */
function jobsFrom(a: Answers, language: ResumeLanguage, told: Told | null): Told["jobs"] {
  const own = told ? "" : a.story.trim();
  const jobs = told ? told.jobs : own ? [{ role: "", company: "", location: "", period: "", lines: [own] }] : [];
  const role = tickedJob(a, language);
  if (!role) return jobs;
  const lines = tickedLines(a, language);
  const trade = tickTrade(a);
  const possible = jobs.filter((j) => hasText(j.role) && [trade, null].includes(tradeOf(j.role, language)));
  const sameName = possible.filter((j) => tradeOf(j.role, language) === trade);
  const same = possible.find((j) => j.ticked) ?? (sameName.length === 1 ? sameName[0] : undefined);
  if (!same) return [{ role, company: "", location: "", period: "", lines }, ...jobs];
  const more = same.lines.filter((line) => !lines.some((x) => plain(x) === plain(line)));
  return jobs.map((j) => (j === same ? { ...j, lines: [...lines, ...more] } : j));
}

/** The jobs they added. Each has its own words, so nothing said about one job gets into another. */
const earlierFrom = (a: Answers, language: ResumeLanguage, told: Told | null): ToldJob[] =>
  jobsBefore(a, language).map(({ title, lines, story }, i) => {
    const job = told?.earlier?.[i];
    const said = told ? job?.lines ?? [] : story ? [story] : [];
    const more = said.filter((line) => !lines.some((x) => plain(x) === plain(line)));
    return {
      role: title || job?.role || "",
      company: job?.company ?? "",
      location: job?.location ?? "",
      period: job?.period ?? "",
      lines: [...lines, ...more],
    };
  });

/** Added in any order, they stand the newest first. Without a year on each one, they stay as they came. */
function newestFirst(jobs: ToldJob[], added: ToldJob[]): ToldJob[] {
  const all = [...jobs, ...added];
  if (!added.length || !all.every((job) => lastYear(job.period))) return all;
  return all.sort((x, y) => lastYear(y.period) - lastYear(x.period));
}

/**
 * Puts the CV together. What people tapped or typed in a field goes in as it is, and never passes
 * through the AI. Without the AI's part, their own words stand on the CV.
 */
export function cvFromAnswers(a: Answers, language: ResumeLanguage, told: Told | null): ResumeDocument {
  const headline = titleFor(a, language) || told?.headline || a.otherJob.trim();
  const { level } = a;
  const { subject = "", school = "", location = "", period = "", ongoing = false } = told?.studies ?? {};
  const degree = level && level !== "none" ? DEGREE[level][language] : "";
  const ticked = [...tickedLines(a, language), ...jobsBefore(a, language).flatMap((job) => job.lines)];
  // What they ticked for a job stands there already.
  const lines = [...(told?.jobs ?? []), ...(told?.earlier ?? [])].flatMap((job) => job?.lines ?? []);
  const more = (told?.skills ?? []).filter(
    (s) => !ticked.some((x) => mentions(x, s) || mentions(s, x)) && !lines.some((x) => plain(x) === plain(s))
  );
  const skills = a.worked === "no" ? [...ticked, ...more] : more;
  return {
    ...blankResume(language),
    basics: { name: a.name.trim(), headline, location: cityName(a.city), phone: a.phone.trim(), email: a.email.trim(), links: [] },
    summary: told?.summary || (hasText(headline) ? GOAL[language](lower(headline)) : ""),
    experience: newestFirst(jobsFrom(a, language, told), earlierFrom(a, language, told)).map(({ role, company, location, period, lines }, i) => ({
      id: `exp-${i + 1}`, role, company, location, period, bullets: lines,
    })),
    education:
      degree || (!told && hasText(a.studies))
        ? [
            {
              id: "edu-1",
              degree: hasText(subject) ? `${degree} ${IN[language]} ${subject}` : degree,
              school,
              location,
              period,
              details: ongoing ? ONGOING[language] : told ? "" : a.studies.trim(),
            },
          ]
        : [],
    skills: skills.length ? [{ group: STRENGTHS[language], items: skills }] : [],
    languages: a.languages.map(({ id, level }) =>
      level === null ? TONGUE[id][language] : `${TONGUE[id][language]} (${FLUENCY[language][level]})`
    ),
  };
}
/** The part of the CV that a question fills in. */
export type CvPart = "headline" | "experience" | "skills" | "education" | "languages" | "contact";
export function partOf(question: Question, { worked }: Answers): CvPart {
  switch (question) {
    case "job": return "headline";
    case "worked":
    case "story": return worked === "no" ? "skills" : "experience";
    case "studies": return "education";
    default: return question;
  }
}

/**
 * The CV as far as the answers go, to look at while answering. It shows their own words as they typed
 * them: the AI reads those only once, at the end. What is still to come stands there as a blank field.
 */
export function draftCv(a: Answers, language: ResumeLanguage): ResumeDocument {
  const blank = blankResume(language);
  const made = cvFromAnswers({ ...a, story: "", earlier: [] }, language, null);
  const own = a.story.trim();
  const never = a.worked === "no";
  let { experience, skills } = made;
  if (own && never) skills = [{ group: STRENGTHS[language], items: [...(skills[0]?.items ?? []), own] }];
  // Under ticked tasks the question is only where, and for how long.
  else if (own && experience.length) experience = [{ ...experience[0], location: own }];
  else if (own) experience = [{ id: "exp-1", role: "", company: "", location: "", period: "", bullets: [own] }];
  // Theirs to tell in one go when the job is not on our list. Otherwise it is where, and for how long.
  const added = jobsBefore(a, language).map(({ title, lines, story }) => ({
    id: "", role: title, company: "", location: title ? story : "", period: "", bullets: title ? lines : [story],
  }));
  experience = [...experience, ...added].map((job, i) => ({ ...job, id: `exp-${i + 1}` }));
  const orBlank = <T,>(list: T[], empty: T[]) => (list.length ? list : empty);
  return {
    ...made,
    experience: never ? [] : orBlank(experience, blank.experience),
    education: orBlank(made.education, blank.education),
    skills: orBlank(skills, never ? blank.skills : []),
    languages: orBlank(made.languages, blank.languages),
  };
}

/** What somebody in this job often knows how to use, to tap instead of to write. */
export function skillsToTap({ basics, experience, language }: ResumeDocument): TickLine[] {
  const trade = [basics.headline, ...experience.map((job) => job.role)].reduce<Trade | null>(
    (found, role) => found ?? tradeOf(role, language),
    null
  );
  return abilitiesFor(trade);
}

/** The level in words, for the AI. */
export const degreeOf = (level: Answers["level"], language: ResumeLanguage) =>
  level && level !== "none" ? DEGREE[level][language] : "";
