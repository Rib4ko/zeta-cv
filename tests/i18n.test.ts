import { describe, expect, it } from "vitest";
import { MESSAGES, pickUiLanguage, type UiLanguage } from "@/lib/i18n";
import { ACCENT_PRESETS } from "@/lib/templates";

/** Every text by its path, calling the ones that take a value. */
function flatten(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") return [[path, String(value(3))]];
  return Object.entries(value as object).flatMap(([k, v]) => flatten(v, path ? `${path}.${k}` : k));
}

const texts = (lang: UiLanguage) => new Map(flatten(MESSAGES[lang]));

describe("app languages", () => {
  it.each(["fr", "ar"] as const)("has every text in %s", (lang) => {
    expect([...texts(lang).keys()].sort()).toEqual([...texts("en").keys()].sort());
    for (const [path, text] of texts(lang)) expect(text.trim(), path).not.toBe("");
  });

  it("writes Arabic texts in Arabic", () => {
    const latinOnly = ["examples.skills", "examples.link", "examples.studyPeriod"];
    for (const [path, text] of texts("ar")) {
      if (!latinOnly.includes(path)) expect(text, path).toMatch(/\p{Script=Arabic}/u);
    }
  });

  it("names every colour", () => {
    for (const { value } of ACCENT_PRESETS) expect(MESSAGES.fr.design.colours[value]).toBeTruthy();
  });

  it("follows the user's choice, then the browser, then French", () => {
    expect(pickUiLanguage("ar", "en-US")).toBe("ar");
    expect(pickUiLanguage(undefined, "es-ES,ar-MA;q=0.9,fr;q=0.8")).toBe("ar");
    expect(pickUiLanguage("xx", "de")).toBe("fr");
    expect(pickUiLanguage(undefined, null)).toBe("fr");
  });
});
