import { getDirection } from "../language";
import { LanguageSchema, type ResumeLanguage } from "../schema";
import { ar } from "./ar";
import { en } from "./en";
import { fr } from "./fr";

/** English is the reference: a text missing from another language fails the type check. */
export type Messages = typeof en;
export type UiLanguage = ResumeLanguage;

export const MESSAGES: Record<UiLanguage, Messages> = { en, fr, ar };

/** Each language in its own words, so people recognise theirs. */
export const LANGUAGE_NAMES: Record<UiLanguage, string> = {
  fr: "Français",
  ar: "العربية",
  en: "English",
};
export const UI_LANGUAGES: UiLanguage[] = ["fr", "ar", "en"];

export const UI_LANGUAGE_COOKIE = "zeta_cv_lang";

/** The user's own choice first, then the browser's preferred languages. */
export function pickUiLanguage(chosen?: string, acceptLanguage?: string | null): UiLanguage {
  const own = LanguageSchema.safeParse(chosen);
  if (own.success) return own.data;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = LanguageSchema.safeParse(part.trim().slice(0, 2).toLowerCase());
    if (code.success) return code.data;
  }
  return "fr";
}

export { getDirection };
