import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GUIDES } from "@/lib/guides";
import { FIRST_GUIDE } from "@/lib/guides/first";
import { MESSAGES, UI_LANGUAGES } from "@/lib/i18n";
import { renderStandaloneResumeHtml } from "@/lib/render-standalone-html";
import { varsAtScale } from "@/lib/autofit";
import { ResumeDocumentSchema } from "@/lib/schema";
import { HOMES, languageOfPath, SITE_URL } from "@/lib/site";

describe("search pages", () => {
  it.each(GUIDES)("$path fits in the search results and has its example", (guide) => {
    expect(`${guide.title} | Zeta CV`.length).toBeLessThanOrEqual(60);
    expect(guide.description.length).toBeGreaterThan(70);
    expect(guide.description.length).toBeLessThanOrEqual(160);
    expect(ResumeDocumentSchema.safeParse(guide.example.doc).success).toBe(true);
    expect(guide.example.doc.language).toBe(guide.lang);
    expect(guide.example.doc.basics.email).toMatch(/@example\.com$/);
    for (const type of ["webp", "pdf"]) {
      expect(fs.existsSync(path.join(__dirname, "../public/exemples", `${guide.example.file}.${type}`)), type).toBe(true);
    }
  });

  it("gives every page its own address, title and example", () => {
    for (const of of [(g: (typeof GUIDES)[0]) => g.path, (g: (typeof GUIDES)[0]) => g.title, (g: (typeof GUIDES)[0]) => g.example.file]) {
      expect(new Set(GUIDES.map(of)).size).toBe(GUIDES.length);
    }
  });

  it("links the two languages both ways, and the app to pages that exist", () => {
    for (const { path: own, twin, lang } of GUIDES) {
      if (!twin) continue;
      const other = GUIDES.find((g) => g.path === twin)!;
      expect(other.twin).toBe(own);
      expect(other.lang).not.toBe(lang);
    }
    for (const [lang, first] of Object.entries(FIRST_GUIDE)) expect(languageOfPath(first)).toBe(lang);
  });

  it("knows which pages are always in one language", () => {
    expect(["/ar", "/en", "/exemple-cv-maroc", "/ar/namoudaj-cv"].map(languageOfPath)).toEqual(["ar", "en", "fr", "ar"]);
    expect(["/", "/privacy", "/nouveau", "/arnaque", "/ar/x", null].map(languageOfPath)).toEqual(Array(6).fill(null));
  });

  it("lists the pages for search engines, without the hidden one", () => {
    const urls = sitemap().map((page) => page.url);
    expect(urls).toEqual([...Object.values(HOMES), ...GUIDES.map((g) => g.path)].map((p) => SITE_URL + p));
    expect(urls.join()).not.toContain("nouveau");
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it("keeps the app's own title and description short enough", () => {
    for (const lang of UI_LANGUAGES) {
      expect(MESSAGES[lang].site.title.length).toBeLessThanOrEqual(60);
      expect(MESSAGES[lang].site.description.length).toBeLessThanOrEqual(160);
    }
  });
});

it("keeps a phone number in its order on an Arabic CV", () => {
  const { doc } = GUIDES.find((g) => g.lang === "ar")!.example;
  for (const template of ["classic", "agadir"] as const) {
    const html = renderStandaloneResumeHtml({ doc, template, vars: varsAtScale(1, template), fontFaceCss: "" });
    expect(html).toMatch(/dir="ltr">06 00 00 00 00</);
    expect(html).toMatch(/dir="ltr">salma\.idrissi@example\.com</);
  }
});
