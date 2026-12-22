import { describe, it, expect } from "vitest";
import { renderStandaloneResumeHtml } from "@/lib/render-standalone-html";
import { SAMPLE_RESUMES, TemplateIdSchema, type ResumeLanguage } from "@/lib/schema";
import { SECTION_LABELS } from "@/lib/language";
import { varsAtScale } from "@/lib/autofit";
import { ACCENT_PATTERN, ACCENT_PRESETS, resolveTheme, TEMPLATE_LAYOUTS, tint } from "@/lib/templates";

const PHOTO = "data:image/png;base64,iVBORw0KGgo=";
const templates = TemplateIdSchema.options;
const languages: ResumeLanguage[] = ["en", "fr", "ar"];

function render(
  template: (typeof templates)[number],
  lang: ResumeLanguage,
  opts: { photo?: boolean; accent?: string | null } = {}
) {
  const sample = SAMPLE_RESUMES[lang];
  return renderStandaloneResumeHtml({
    doc: {
      ...sample,
      certifications: ["TOEIC 900"],
      basics: { ...sample.basics, photoDataUrl: opts.photo ? PHOTO : undefined },
    },
    template,
    accent: opts.accent,
    vars: varsAtScale(0.5, template),
    fontFaceCss: "",
  });
}

describe.each(templates)("%s layout", (template) => {
  it.each(languages)("shows every section once in %s", (lang) => {
    const html = render(template, lang);
    const headings = [...html.matchAll(/<h2 class="zeta-h2">.*?<span>(.*?)<\/span><\/h2>/g)].map((m) => m[1]);
    const { main, aside } = TEMPLATE_LAYOUTS[template];
    expect(headings).toEqual([...main, ...aside].map((key) => SECTION_LABELS[lang][key]));
    for (const key of ["summary", "experience", "projects", "education", "skills", "certifications", "languages"] as const) {
      expect(headings.filter((h) => h === SECTION_LABELS[lang][key])).toHaveLength(1);
    }
    expect(html.match(/youssef\.benali@example\.com/g)).toHaveLength(1);
  });

  it("shows the photo only when there is one", () => {
    expect(render(template, "fr", { photo: true }).match(/<img class="zeta-photo"/g)).toHaveLength(1);
    expect(render(template, "fr")).not.toContain("<img");
  });

  it("puts the name before every section so parsers read it first", () => {
    const html = render(template, "en", { photo: true });
    expect(html.indexOf('class="zeta-name"')).toBeLessThan(html.indexOf('<section class="zeta-section"'));
  });
});

describe("accent colour", () => {
  it("applies a valid colour and ignores anything else", () => {
    expect(render("agadir", "en", { accent: "#9D2449" })).toContain("#9D2449");
    const attack = "red;} body{display:none";
    expect(ACCENT_PATTERN.test(attack)).toBe(false);
    expect(render("agadir", "en", { accent: attack })).not.toContain("display:none");
  });

  it("keeps presets dark enough for white text (WCAG AA)", () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const colours = [...ACCENT_PRESETS.map((p) => p.value), ...templates.map((id) => resolveTheme(id).accent)];
    for (const colour of colours) {
      expect(1.05 / (luminance(colour) + 0.05), colour).toBeGreaterThan(4.5);
    }
  });

  it("mixes with white", () => {
    expect(tint("#000000", 0)).toBe("#ffffff");
    expect(tint("#1F3A5F", 1)).toBe("#1f3a5f");
  });
});
