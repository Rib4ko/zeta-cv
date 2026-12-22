import { AiChangeSchema, ResumeDocumentSchema, type ResumeDocument, type ResumeLanguage } from "../schema";
import { getDirection } from "../language";
import { cleanPlainText } from "../utils";

export interface LlmResume {
  document: ResumeDocument;
  /** Words from the job post that the AI did not find on the CV. */
  missingKeywords: string[];
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  // Strip optional markdown code fences or <think> blocks (e.g., Qwen thinking models)
  const noThink = trimmed.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = noThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : noThink;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model output did not contain a valid JSON object.");
  }
  return candidate.slice(start, end + 1);
}

/**
 * Strips stray markdown bullets, horizontal dividers, and weird spacing before validating with Zod.
 */
export function normalizeLlmResume(rawText: string, targetLanguage: ResumeLanguage): LlmResume {
  const parsed = JSON.parse(extractJsonObject(rawText)) as Partial<ResumeDocument> & {
    missingKeywords?: string[];
  };

  const cleaned: ResumeDocument = {
    language: targetLanguage,
    direction: getDirection(targetLanguage),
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
      id: exp.id || `exp-${i + 1}`,
      role: cleanPlainText(exp.role ?? ""),
      company: cleanPlainText(exp.company ?? ""),
      location: cleanPlainText(exp.location ?? ""),
      period: cleanPlainText(exp.period ?? ""),
      bullets: (exp.bullets ?? []).map(cleanPlainText).filter(Boolean),
    })),
    projects: (parsed.projects ?? []).map((proj, i) => ({
      id: proj.id || `proj-${i + 1}`,
      name: cleanPlainText(proj.name ?? ""),
      meta: cleanPlainText(proj.meta ?? ""),
      description: cleanPlainText(proj.description ?? ""),
    })),
    education: (parsed.education ?? []).map((edu, i) => ({
      id: edu.id || `edu-${i + 1}`,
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
    targetKeywordsMatched: (parsed.targetKeywordsMatched ?? []).map(cleanPlainText).filter(Boolean),
    aiChanges: (parsed.aiChanges ?? []).map((c) => ({
      section: cleanPlainText(c.section ?? "experience"),
      target: cleanPlainText(c.target ?? ""),
      original: cleanPlainText(c.original ?? ""),
      revised: cleanPlainText(c.revised ?? ""),
      changeType: AiChangeSchema.shape.changeType.catch("rewritten").parse(c.changeType),
      reason: cleanPlainText(c.reason ?? ""),
    })),
  };

  return {
    document: ResumeDocumentSchema.parse(cleaned),
    missingKeywords: (parsed.missingKeywords ?? []).map((w) => cleanPlainText(String(w))).filter(Boolean),
  };
}
