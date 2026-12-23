import { hasText } from "./edit-resume";
import type { ResumeLanguage } from "./schema";

/**
 * How far the AI may go when it improves a CV: keep the wording close, polish it, or adapt it to
 * the job. The numbers come from an older 0–10 scale, whose top end let the AI invent results.
 */
export const CHANGE_LEVELS = [0, 2, 5] as const;
export type ChangeLevel = (typeof CHANGE_LEVELS)[number];

/** Without a job post there is nothing to adapt to. */
export const levelsFor = (jobPost: string): ChangeLevel[] =>
  CHANGE_LEVELS.filter((level) => level !== 5 || hasText(jobPost));

/** Somebody who pastes a job post wants a CV for that job. */
export const recommendedLevel = (jobPost: string): ChangeLevel => (hasText(jobPost) ? 5 : 2);

/** What the user chose, as long as it is on offer. */
export const levelToUse = (chosen: ChangeLevel | null, jobPost: string): ChangeLevel =>
  chosen !== null && levelsFor(jobPost).includes(chosen) ? chosen : recommendedLevel(jobPost);

/**
 * One line as someone might type it, and what each option makes of it when the job post asks for
 * `job`. The AI gets it as its example.
 */
export const LEVEL_EXAMPLE: Record<ResumeLanguage, { typed: string; job: string } & Record<ChangeLevel, string>> = {
  en: {
    typed: "i take the orders and i do the cash register",
    job: "table service, cash handling",
    0: "Take the orders and do the cash register",
    2: "Take customer orders and process payments at the till",
    5: "Provide table service, take customer orders and handle cash at the till",
  },
  fr: {
    typed: "je prend les commandes et je fais la caisse",
    job: "service en salle, tenue de la caisse",
    0: "Prise des commandes et caisse",
    2: "Prise de commande et encaissement des clients",
    5: "Service en salle, prise de commande et tenue de la caisse",
  },
  ar: {
    typed: "آخذ الطلبات وأعمل في الصندوق",
    job: "خدمة الطاولات، تسيير الصندوق",
    0: "أخذ الطلبات والعمل في الصندوق",
    2: "تسجيل طلبات الزبائن واستخلاص الأداء في الصندوق",
    5: "خدمة الطاولات وتسجيل طلبات الزبائن وتسيير الصندوق",
  },
};
