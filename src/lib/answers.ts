import { z } from "zod";
import { cityName } from "./cities";
import { blankResume, hasText } from "./edit-resume";
import { LanguageSchema, type ResumeDocument, type ResumeLanguage } from "./schema";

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

/** What somebody has answered so far. Kept in the browser with the CV. */
export const AnswersSchema = z.object({
  trade: z.enum([...(TRADE_IDS as [Trade, ...Trade[]]), "other"]).nullable().catch(null),
  /** Which of the two titles they picked, and with it how the CV speaks of them. */
  form: z.union([z.literal(0), z.literal(1)]).nullable().catch(null),
  /** Their own words for a job that is not on the list. */
  otherJob: z.string().catch(""),
  worked: z.enum(["yes", "some", "no"]).nullable().catch(null),
  story: z.string().catch(""),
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
  trade: null, form: null, otherJob: "", worked: null, story: "", level: null, studies: "",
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

/** The job they want as it stands on the CV. Empty when they typed one, which the AI has to read. */
export function titleFor({ trade, form }: Answers, language: ResumeLanguage): string {
  if (!trade || trade === "other") return "";
  const titles: string[] = TRADES[trade][language];
  return titles[form ?? 0] ?? titles[0];
}

/** Whether a question has what the next one needs. The rest may stay empty. */
export function isAnswered(question: Question, a: Answers, ui: ResumeLanguage): boolean {
  if (question === "job") {
    if (a.trade === "other") return hasText(a.otherJob);
    return a.trade !== null && (!formsOf(a.trade, ui).length || a.form !== null);
  }
  if (question === "worked") return a.worked !== null;
  if (question === "story") return a.worked === "no" || a.story.trim().length >= MIN_STORY;
  // English has one title where French and Arabic have two, so it may only be asked here.
  if (question === "contact") return hasText(a.name) && (!formsOf(a.trade, cvLanguage(a, ui)).length || a.form !== null);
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
export const needsAi = (a: Answers) => a.trade === "other" || hasText(a.story) || hasText(a.studies);

/** What the AI made of somebody's own words. */
export interface Told {
  /** Only for a job that is not on the list. */
  headline: string;
  summary: string;
  jobs: { role: string; company: string; location: string; period: string; lines: string[] }[];
  skills: string[];
  studies: { subject: string; school: string; location: string; period: string; ongoing: boolean };
}

const GOAL: Record<ResumeLanguage, (title: string) => string> = {
  fr: (title) => `À la recherche d’un poste ${/^[aeiouyéèêâîô]/i.test(title) ? "d’" : "de "}${title}.`,
  en: (title) => `Looking for a position as ${/^[aeiou]/i.test(title) ? "an" : "a"} ${title}.`,
  ar: (title) => `أبحث عن منصب ${title}.`,
};
const lower = (text: string) => (/^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);

const STRENGTHS: Record<ResumeLanguage, string> = { fr: "Savoir-faire", en: "Skills", ar: "مهارات عملية" };

/**
 * Puts the CV together. What people tapped or typed in a field goes in as it is, and never passes
 * through the AI. Without the AI's part, their own words stand on the CV.
 */
export function cvFromAnswers(a: Answers, language: ResumeLanguage, told: Told | null): ResumeDocument {
  const headline = titleFor(a, language) || told?.headline || a.otherJob.trim();
  const { level } = a;
  const { subject = "", school = "", location = "", period = "", ongoing = false } = told?.studies ?? {};
  const degree = level && level !== "none" ? DEGREE[level][language] : "";
  const own = told ? "" : a.story.trim();
  return {
    ...blankResume(language),
    basics: { name: a.name.trim(), headline, location: cityName(a.city), phone: a.phone.trim(), email: a.email.trim(), links: [] },
    summary: told?.summary || (hasText(headline) ? GOAL[language](lower(headline)) : ""),
    experience: told
      ? told.jobs.map(({ lines, ...job }, i) => ({ id: `exp-${i + 1}`, ...job, bullets: lines }))
      : own
        ? [{ id: "exp-1", role: "", company: "", location: "", period: "", bullets: [own] }]
        : [],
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
    skills: told?.skills.length ? [{ group: STRENGTHS[language], items: told.skills }] : [],
    languages: a.languages.map(({ id, level }) =>
      level === null ? TONGUE[id][language] : `${TONGUE[id][language]} (${FLUENCY[language][level]})`
    ),
  };
}
/** The level in words, for the AI. */
export const degreeOf = (level: Answers["level"], language: ResumeLanguage) =>
  level && level !== "none" ? DEGREE[level][language] : "";
