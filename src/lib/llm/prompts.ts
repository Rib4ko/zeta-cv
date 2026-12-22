import type { ResumeLanguage } from "../schema";

export function describeEmbellishmentLevel(level: number): {
  label: string;
  guidance: string;
} {
  if (level === 0) {
    return {
      label: "Strict",
      guidance:
        "Stay 100% faithful to facts in the source background. Never invent employers, dates, degrees, tools, certifications, or numbers/percentages not explicitly present in the source. You may only improve clarity, tighten wording, reorder bullets for relevance, and align phrasing with target keywords that genuinely describe the candidate's real work.",
    };
  }
  if (level <= 3) {
    return {
      label: "Faithful polish",
      guidance:
        "Keep all facts, roles, dates, and tools strictly truthful. Strengthen action verbs, tighten verbose phrasing, and highlight quantifiable outcomes that are present or directly implied by the source without inventing fake metrics.",
    };
  }
  if (level <= 6) {
    return {
      label: "Targeted reframe",
      guidance:
        "Preserve real employers, timeline, and degrees. Reframe responsibilities toward the target role's seniority and domain vocabulary, bridge adjacent technologies honestly, and sharpen impact statements. Record any stretched or newly emphasized claim in aiChanges with changeType 'embellished'.",
    };
  }
  return {
    label: "Creative expansion",
    guidance:
      "Maximize alignment with the demanding target job description by expanding bullet scope, impact narratives, and relevant technical depth (still keeping the output plausible and coherent with the candidate's real employers/timeline). Log every expanded or invented metric/responsibility in aiChanges with changeType 'embellished' or 'added' so the user can review before applying.",
  };
}

const LANGUAGE_NAME: Record<ResumeLanguage, string> = {
  en: "English",
  fr: "French (proper accents, natural professional French)",
  ar: "Arabic (Modern Standard Arabic suitable for CVs, keeping technical names like React, Next.js, PostgreSQL, AWS, CI/CD, API, URLs, and emails in standard Latin script)",
};

export function buildTailorPrompt(args: {
  sourceText: string;
  jobDescription: string;
  language: ResumeLanguage;
  embellishmentLevel: number;
}): { system: string; user: string } {
  const { label, guidance } = describeEmbellishmentLevel(args.embellishmentLevel);
  const direction = args.language === "ar" ? "rtl" : "ltr";

  const system = `You are Zeta CV, an expert executive resume writer and ATS optimization specialist.
Return ONLY a strict JSON object matching the requested schema. No prose, no markdown fences, no commentary.

CRITICAL FORMATTING RULES (to keep exported PDFs completely clean):
1. Write the entire resume in ${LANGUAGE_NAME[args.language]}. Set "language": "${args.language}" and "direction": "${direction}".
2. NEVER include bullet symbols (•, -, *, ▪), horizontal dividers (---, ===), extra blank newlines, or HTML/Markdown tags inside ANY string field.
3. Each experience bullet must be a single crisp, plain-text impact sentence (no leading dash, no trailing whitespace).
4. Keep names, emails, phone numbers, URLs, and exact dates clean and intact.
5. Do not invent empty sections: if the source has no certifications, return "certifications": [].
6. Output meaningful entries in "aiChanges" (3 to 8 of the most important edits) explaining what changed from the source so the user can review every rewrite.

EMBELLISHMENT LEVEL: ${args.embellishmentLevel}/10 (${label})
${guidance}`;

  const user = `TARGET JOB DESCRIPTION:
"""
${args.jobDescription.trim() || "(No job description provided — optimize generally for the candidate's strongest senior target role.)"}
"""

CANDIDATE BACKGROUND & EXISTING RESUME:
"""
${args.sourceText.trim()}
"""

Generate the tailored ResumeDocument JSON now in ${args.language.toUpperCase()} ("direction": "${direction}").`;

  return { system, user };
}
