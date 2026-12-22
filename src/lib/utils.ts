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

export function slugifyFilename(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "zeta-cv-resume";
}
