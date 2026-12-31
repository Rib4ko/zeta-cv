import { cookies, headers } from "next/headers";
import { PATH_HEADER } from "../path-header";
import { languageOfPath } from "../site";
import { pickUiLanguage, UI_LANGUAGE_COOKIE, type UiLanguage } from "./index";

/** Read on the server, so the page never shows one language first and then another. */
export async function getUiLanguage(): Promise<UiLanguage> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return (
    languageOfPath(head.get(PATH_HEADER)) ??
    pickUiLanguage(jar.get(UI_LANGUAGE_COOKIE)?.value, head.get("accept-language"))
  );
}
