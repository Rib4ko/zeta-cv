import { problemsWith, type ClaimContext } from "../claim-check";
import { cityName, namesTown } from "../cities";
import { hasText } from "../edit-resume";
import { inLanguage } from "../language";
import type { ResumeLanguage } from "../schema";
import { cleanPlainText, plain } from "../utils";

/* Reading what people write as they speak: Darija in Arabic or Latin letters, French, or a mix. */

/** Whether a quote really stands in what they wrote. */
export const isIn = (from: string) => (quote: string) => hasText(plain(quote)) && plain(from).includes(plain(quote));

/** "3amayn" and "7anout" hold letters, not numbers. "2ans" and "8h" do hold one. */
export const spoken = (text: string) =>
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
  [/^(3am[ae]?yn|عامين|عامان|سنتين|سنتان)$/iu, 2, "year"],
  [/^(ch?ha?r|شهر)$/iu, 1, "month"],
  [/^(ch?ha?ra?yn|شهرين|شهران)$/iu, 2, "month"],
];
/** How people say a number, from one to twelve. Only the start, because the end changes with what follows. */
const SAID_NUMBER = [
  /^(une?|one|a|wa7e?da?|wahe?da?|واحدة?)$/iu,
  /^(deux|two|jou?j|zou?j|جوج|زوج|اثنين|اثنان)$/iu,
  /^(trois|three|tla?t|telt|ثلاث|تلات|تلت)/iu,
  /^(quatre|four|a?r[ae]?b3|أربع|اربع|ربع)/iu,
  /^(cinq|five|kha?ms|5a?ms|خمس)/iu,
  /^(six|si?tt|se?tt|ستة?$)/iu,
  /^(sept|seven|s[ae]?b3|سبع)/iu,
  /^(huit|eight|tm[ae]?n|ثمان|تمن)/iu,
  /^(neuf|nine|t[ei]?s3|تسع)/iu,
  /^(dix|ten|3a?ch?ra?|عشرة?$)/iu,
  /^(onze|eleven|7dach|حداش)/iu,
  /^(douze|twelve|tnach|طناش)/iu,
];
const wordsOf = (text: string) => text.match(/[\p{L}\p{N}]+/gu) ?? [];
/** "trois ans" → "3 ans", so a length in words is checked like one in figures. */
const inFigures = (period: string) =>
  period.replace(/^(\p{L}+) (?=\p{L}+$)/u, (found, word: string) => {
    const n = SAID_NUMBER.findIndex((said) => said.test(word));
    return n === -1 ? found : `${n + 1} `;
  });
/** Whether they said this length of time, in one word, in words or in figures. */
function saidLength(length: string, clean: string, from: string, language: ResumeLanguage): boolean {
  const words = wordsOf(from);
  if (words.some((word) => ONE_WORD.some(([said, n, unit]) => said.test(word) && LENGTH[language][unit](n) === length))) return true;
  const n = Number(numbers(clean)[0] ?? 0);
  return LASTS.test(from) && n > 0 && words.some((word) => SAID_NUMBER[n - 1]?.test(word));
}
/** "3 snin" is no French. Null when it is not a plain length of time, and empty when its unit is unknown. */
export function lengthIn(period: string, language: ResumeLanguage): string | null {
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
  const [said, ...others] = wordsOf(from).filter((word) => /^3am/i.test(word) && lengthIn(word, language));
  return said && !others.length ? lengthIn(said, language) : null;
}
/** "rabat" → "Rabat", "ofppt" → "OFPPT". */
export const properName = (text: string) =>
  cityName(text)
    .replace(/\b(ofppt|ista|encg|fst|ensa|fsjes|cfa)\b/gi, (x) => x.toUpperCase());

/** Qualities nobody can read in what they told us. */
export const QUALITY =
  /\bjeune\b|motiv|dynami|rigour|s[ée]rieu|ponctu|autonom|souriant|passionn|polyvalen|organis[ée]e?\b|sens d[ue]|esprit d|enthousias|hard.?working|reliable|punctual|friendly|\byoung\b|team player|eager|شاب|جاد|مجتهد|متحمس|طموح|منظم/iu;

/** Darija that was left as it is, which no employer should read on a CV. */
export const isDarija = (name: string) => /(^|\s)(d[iy][ae]l|ديال|دال|حانوت)(?=\s|$)/iu.test(name) || /(^|\s|[a-z])[379][a-z]/.test(name);

/** Talking well with people is not serving customers. */
export const CUSTOMERS = /client|customer|زبائن|زبناء|زبون|كليان|kl[iy]+an|zbo?un|zbayn/i;

export const asLine = (text: string) => {
  const clean = cleanPlainText(text).replace(/[.،,;:]+$/, "").trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

/** Every number in it was said. */
export const known = (text: string, from: string) => numbers(text).every((n) => numbers(spoken(from)).includes(n));

/** When or for how long, as it stands on a CV. Empty when they did not say it. */
export function periodFrom(period: string, from: string, language: ResumeLanguage): string {
  const clean = inFigures(cleanPlainText(period).replace(FROM_TO, "$1 - $2"));
  const length = lengthIn(clean, language);
  if (length !== null) {
    const isSaid = (/\d/.test(spoken(clean)) && known(clean, from)) || saidLength(length, clean, from, language);
    return isSaid ? length : misread(length, from, language) ?? "";
  }
  // What is left of Darija, such as "f sif", has no place on a CV in another language.
  return known(clean, from) && !/\d\p{L}|\p{L}\d|\b(snin|chhar|f)\b/iu.test(clean) ? asLine(clean.replace(/^(\d{1,2} \p{L}+),? ((?:19|20)\d\d)$/u, "$2 ($1)")) : "";
}

/** A place they named for something else, such as their school, is not where this was. */
export const placeFrom = (text: string, from: string, other = ""): string =>
  !known(text, from) || (!namesTown(from, text) && namesTown(other, text)) ? "" : properName(cleanPlainText(text));

/** Nothing in `text` goes beyond `from`. */
export function saysNoMore(text: string, from: string, context: ClaimContext, language: ResumeLanguage): boolean {
  // "Every day" is hard to recognise in Darija, so how often is only checked in the language of the CV.
  const sameLanguage = inLanguage(from, language) && !/\p{L}\d\p{L}|\b[379]\p{L}/u.test(from);
  return problemsWith(text, spoken(from), context).every(
    (p) => /must keep|and that is lost|only sometimes/.test(p) || (!sameLanguage && /says "(daily|weekly|monthly|yearly|checking)"/.test(p))
  );
}

export const lowerFirst = (text: string) => (/^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);

/** "Encaissement" is not "Gestion des opérations d'encaissement". */
const HIGHER = /\bgestion|\bg[ée]r(?:er|é|ait|ais)|responsab|supervis|pilotage|coordin|encadre|\bdirection\b|\bmanag|\bled\b|in charge|oversee|\boversaw|إدارة|تسيير|مسؤول|إشراف|تدبير/iu;
const IN_CHARGE = /g[ée]r|gest|responsab|supervis|pilot|coordin|encadr|dirig|direct|manag|charge|\bled\b|\blead|overs|msoul|mas2oul|mes2oul|mss?[ei]?yy?er|kansayer|kanseyer|إدارة|أدير|كندير|كنسير|سير|مسؤول|مسئول|إشراف|أشرف|تدبير/iu;
export const isHigher = (text: string, from: string) => HIGHER.test(text) && !IN_CHARGE.test(from);
