import { LanguageSchema, ResumeDocumentSchema, type ResumeDocument, type ResumeLanguage } from "../schema";
import { getDirection } from "../language";
import { cleanPlainText } from "../utils";

/**
 * Strips stray markdown bullets, horizontal dividers, and weird spacing before validating with Zod.
 * Without a target language, the CV is in the one the AI says it is.
 */
export function normalizeLlmResume(json: unknown, targetLanguage?: ResumeLanguage): ResumeDocument {
  const parsed = json as Partial<ResumeDocument>;
  const language = targetLanguage ?? LanguageSchema.parse(parsed.language);

  const cleaned: ResumeDocument = {
    language,
    direction: getDirection(language),
    basics: {
      name: cleanPlainText(parsed.basics?.name ?? ""),
      headline: cleanPlainText(parsed.basics?.headline ?? ""),
      location: cleanPlainText(parsed.basics?.location ?? ""),
      phone: cleanPlainText(parsed.basics?.phone ?? ""),
      email: cleanPlainText(parsed.basics?.email ?? ""),
      links: (parsed.basics?.links ?? []).map(cleanPlainText).filter(Boolean),
    },
    summary: cleanPlainText(parsed.summary ?? ""),
    experience: (parsed.experience ?? []).map((exp, i) => ({
      id: `exp-${i + 1}`,
      role: cleanPlainText(exp.role ?? ""),
      company: cleanPlainText(exp.company ?? ""),
      location: cleanPlainText(exp.location ?? ""),
      period: cleanPlainText(exp.period ?? ""),
      bullets: (exp.bullets ?? []).map(cleanPlainText).filter(Boolean),
    })),
    projects: (parsed.projects ?? []).map((proj, i) => ({
      id: `proj-${i + 1}`,
      name: cleanPlainText(proj.name ?? ""),
      meta: cleanPlainText(proj.meta ?? ""),
      description: cleanPlainText(proj.description ?? ""),
    })),
    education: (parsed.education ?? []).map((edu, i) => ({
      id: `edu-${i + 1}`,
      degree: cleanPlainText(edu.degree ?? ""),
      school: cleanPlainText(edu.school ?? ""),
      location: cleanPlainText(edu.location ?? ""),
      period: cleanPlainText(edu.period ?? ""),
      details: cleanPlainText(edu.details ?? ""),
    })),
    skills: (parsed.skills ?? [])
      .map((s) => ({
        group: cleanPlainText(s.group ?? ""),
        items: (s.items ?? []).map(cleanPlainText).filter(Boolean),
      }))
      .filter((s) => s.items.length > 0),
    languages: (parsed.languages ?? []).map(cleanPlainText).filter(Boolean),
    certifications: (parsed.certifications ?? []).map(cleanPlainText).filter(Boolean),
    targetKeywordsMatched: [],
    aiChanges: [],
  };

  return ResumeDocumentSchema.parse(cleaned);
}
