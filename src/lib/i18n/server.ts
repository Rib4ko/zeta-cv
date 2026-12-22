import { cookies, headers } from "next/headers";
import { pickUiLanguage, UI_LANGUAGE_COOKIE, type UiLanguage } from "./index";

/** Read on the server, so the page never shows one language first and then another. */
export async function getUiLanguage(): Promise<UiLanguage> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return pickUiLanguage(jar.get(UI_LANGUAGE_COOKIE)?.value, head.get("accept-language"));
}
