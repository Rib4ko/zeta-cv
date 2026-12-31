import type { ResumeLanguage } from "./schema";
import { plain } from "./utils";

/** A year, with its month when the CV gives one. Months count from 1. */
interface Point {
  year: number;
  month?: number;
  /** The month as typed, when it is in Arabic. Each country has its own names. */
  word?: string;
}

export interface Period {
  from: Point;
  to: Point | "now";
  /** "2022", and not "2021 - 2022". */
  single: boolean;
}

/** In every language of the app, with the names of Morocco and of the Middle East. */
const MONTHS = [
  "jan|january|janv|janvier|يناير|جانفي",
  "feb|february|fev|fevr|fevrier|فبراير|فيفري",
  "mar|march|mars|مارس",
  "apr|april|avr|avril|ابريل",
  "may|mai|ماي|مايو",
  "jun|june|juin|يونيو|يونيه",
  "jul|july|juil|juillet|يوليو|يوليوز",
  "aug|august|aout|غشت|اغسطس",
  "sep|sept|september|septembre|سبتمبر|شتنبر",
  "oct|october|octobre|اكتوبر",
  "nov|november|novembre|نوفمبر|نونبر",
  "dec|december|decembre|ديسمبر|دجنبر",
].map((names) => names.split("|"));

const SHORT: Record<ResumeLanguage, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  fr: ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."],
  ar: ["يناير", "فبراير", "مارس", "أبريل", "ماي", "يونيو", "يوليوز", "غشت", "شتنبر", "أكتوبر", "نونبر", "دجنبر"],
};
const PRESENT: Record<ResumeLanguage, string> = { en: "Present", fr: "Présent", ar: "الآن" };

const POINT = String.raw`(?:(\p{L}+)\.?\s+|(\d{1,2})\s?[/.-]\s?)?((?:19|20)\d{2})`;
const NOW = String.raw`(?:the\s)?(?:now|present|today|current|currently|ongoing)|(?:à\s)?(?:ce jour|présent|present)|aujourd['’]hui|maintenant|actuel(?:lement)?|en cours|الآن|الان|حاليا|حالياً|اليوم|الحاضر`;
const TO = String.raw`\s*(?:[-–—→]+|(?<=\s)(?:to|until|till|à|a|au|jusqu['’](?:à|au|en)|إلى|الى|حتى)(?=\s))\s*`;
const SINCE = String.raw`(?:(since|depuis|منذ)|from|de|du|من)\s+`;
const PERIOD = new RegExp(`^(?:${SINCE})?${POINT}(?:${TO}(?:${POINT}|(${NOW})))?$`, "iu");

function pointOf(name = "", number = "", year = ""): Point | null {
  if (name) {
    const month = MONTHS.findIndex((names) => names.includes(plain(name)));
    if (month === -1) return null;
    return { year: Number(year), month: month + 1, ...(/\p{Script=Arabic}/u.test(name) ? { word: name } : {}) };
  }
  if (!number) return { year: Number(year) };
  const month = Number(number);
  return month >= 1 && month <= 12 ? { year: Number(year), month } : null;
}

/** Nothing for "two summers" or anything else that is not plainly a date or two. */
export function readPeriod(text: string): Period | null {
  const found = text.trim().match(PERIOD);
  if (!found) return null;
  const [, since, name1, number1, year1, name2, number2, year2, now] = found;
  const from = pointOf(name1, number1, year1);
  if (!from) return null;
  if (now || (since && !year2)) return { from, to: "now", single: false };
  if (!year2) return { from, to: from, single: true };
  const to = pointOf(name2, number2, year2);
  return to && { from, to, single: false };
}

/**
 * Writes "03/2020 to Dec 2022" and "2017-2018" the same way: "Mar 2020 – Dec 2022", "2017 – 2018".
 * No date changes, and what is not plainly a date stays as typed.
 */
export function formatPeriod(text: string, language: ResumeLanguage): string {
  const period = readPeriod(text);
  if (!period) return text;
  const say = ({ year, month, word }: Point) =>
    [month && (language === "ar" && word ? word : SHORT[language][month - 1]), year].filter(Boolean).join(" ");
  const { from, to, single } = period;
  if (single) return say(from);
  return `${say(from)} – ${to === "now" ? PRESENT[language] : say(to)}`;
}

/** Months since the year 0, so they can be compared and counted. */
const monthAt = (year: number, month: number) => year * 12 + month - 1;
export const monthOf = (date: Date) => monthAt(date.getFullYear(), date.getMonth() + 1);
export const yearOf = (month: number) => Math.floor(month / 12);

export interface Span {
  /** The first and the last month in which it can have started. The same one when the month is known. */
  start: [number, number];
  end: [number, number];
}

export function spanOf(text: string, today: Date): Span | null {
  const period = readPeriod(text);
  if (!period) return null;
  const range = ({ year, month }: Point): [number, number] =>
    month ? [monthAt(year, month), monthAt(year, month)] : [monthAt(year, 1), monthAt(year, 12)];
  const now = monthOf(today);
  return { start: range(period.from), end: period.to === "now" ? [now, now] : range(period.to) };
}

/**
 * Whole years of work without a break of a year, counted back from the latest job. Never too many:
 * "2020" may be December, so it counts from there.
 */
export function yearsOfWork(periods: string[], today: Date): number {
  const spans = periods
    .map((p) => spanOf(p, today))
    .filter((s): s is Span => s !== null)
    .map(({ start, end }) => [start[1], end[0]] as const)
    .filter(([start, end]) => end >= start)
    .sort((a, b) => b[1] - a[1]);
  let months = 0;
  let reached = Infinity;
  for (const [start, end] of spans) {
    if (reached !== Infinity && reached - end > 12) break;
    const last = Math.min(end, reached - 1);
    if (last < start) continue;
    months += last - start + 1;
    reached = start;
  }
  return Math.floor(months / 12);
}
