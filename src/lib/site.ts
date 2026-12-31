import type { Metadata } from "next";
import { GUIDES } from "./guides";
import type { UiLanguage } from "./i18n";

export const SITE_URL = "https://zeta-cv.vercel.app";

/** The app at an address of its own in each language, so search engines find all three. */
export const HOMES: Record<UiLanguage, string> = { fr: "/", ar: "/ar", en: "/en" };

/** The language a page is always in. "/" and the other pages follow the visitor. */
export function languageOfPath(path: string | null): UiLanguage | null {
  if (!path || path === "/") return null;
  const home = (["ar", "en"] as const).find((lang) => path === HOMES[lang]);
  return home ?? GUIDES.find((guide) => guide.path === path)?.lang ?? null;
}

export const homeMetadata = (lang: UiLanguage): Metadata => ({
  alternates: { canonical: HOMES[lang], languages: { ...HOMES, "x-default": HOMES.fr } },
});
