import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function cleanPlainText(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "") // zero-width junk
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^\s*[-*•▪◦‣–—]+\s*/gm, "") // strip stray bullet prefixes
    .replace(/^\s*(?:---|===|___)+\s*$/gm, "") // strip stray divider lines
    .replace(/\n{2,}/g, " ")
    .trim();
}

/** Lower case without accents or punctuation, so small spelling differences don't matter. */
export const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/[^\p{L}\p{N}+#]+/gu, " ")
    .trim();

/** True when the words of `term` appear in `text` in that order, as whole words. */
export const mentions = (text: string, term: string) =>
  plain(term) !== "" && ` ${plain(text)} `.includes(` ${plain(term)} `);

export function slugifyFilename(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "zeta-cv-resume";
}
