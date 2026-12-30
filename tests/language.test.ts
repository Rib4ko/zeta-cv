import { describe, it, expect } from "vitest";
import { detectLanguage, isForeign, renderBidiHtml, segmentBidiText } from "@/lib/language";

describe("detectLanguage", () => {
  it("detects English job descriptions", () => {
    expect(
      detectLanguage("We are hiring a Senior Full-Stack Engineer experienced in React, Next.js, and PostgreSQL.")
    ).toBe("en");
  });

  it("detects French job descriptions with accents and stopwords", () => {
    expect(
      detectLanguage(
        "Nous recherchons un ingénieur logiciel full-stack pour rejoindre notre équipe à Paris. Maîtrise de TypeScript et des tests automatisés souhaitée. CDI télétravail."
      )
    ).toBe("fr");
  });

  it("detects Arabic job descriptions even with English tech terms", () => {
    expect(
      detectLanguage(
        "نبحث عن مهندس برمجيات متكامل بخبرة في React و Next.js و PostgreSQL للعمل في الدار البيضاء."
      )
    ).toBe("ar");
  });
});

describe("segmentBidiText & renderBidiHtml", () => {
  it("isolates percentages, phone numbers, emails, and hyphenated tech terms inside RTL Arabic", () => {
    const sample = "خفض زمن الاستجابة بنسبة 99.98% باستخدام B-tree و PostgreSQL.";
    const segs = segmentBidiText(sample, true);
    const ltrTokens = segs.filter((s) => s.ltr).map((s) => s.text);
    expect(ltrTokens).toContain("99.98%");
    expect(ltrTokens).toContain("B-tree");
    expect(ltrTokens).toContain("PostgreSQL");

    const html = renderBidiHtml(sample, true);
    expect(html).toContain('<span dir="ltr" class="bidi-iso">99.98%</span>');
    expect(html).toContain('<span dir="ltr" class="bidi-iso">B-tree</span>');

    const phrase = "العمل في AtlasPay Technologies باستخدام Next.js App Router لأكثر من 1,400 مستخدم.";
    const pSegs = segmentBidiText(phrase, true).filter((s) => s.ltr).map((s) => s.text);
    expect(pSegs).toContain("AtlasPay Technologies");
    expect(pSegs).toContain("Next.js App Router");
    expect(pSegs).toContain("1,400");
  });

  it("leaves LTR text unsegmented", () => {
    const sample = "Cut latency by 42% using Redis.";
    expect(segmentBidiText(sample, false)).toEqual([{ text: sample, ltr: false }]);
  });
});

describe("isForeign", () => {
  it.each([
    ["Vendeur, Casablanca. Vente, caisse, stock.", "fr"],
    ["Commercial, hôtel. Prospection de clients, service client. Excel.", "fr"],
    ["Vendeur (H/F), CRM, reporting, customer care", "fr"],
    ["Waiter, beach club. Taking orders.", "en"],
    ["مطلوب بائعة، العمل على الصندوق", "ar"],
  ] as const)("accepts %s", (text, language) => expect(isForeign(text, language)).toBe(false));

  it.each([
    ["Waiter for a beach club: welcoming and seating guests", "fr"],
    ["مطلوب بائع هواتف في الدار البيضاء", "fr"],
    ["Vendeur en téléphonie, accueil des clients", "en"],
    ["Vendeur en téléphonie, accueil des clients", "ar"],
  ] as const)("notices %s", (text, language) => expect(isForeign(text, language)).toBe(true));
});
