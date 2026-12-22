import type { ResumeDocument } from "./schema";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "will", "have", "are", "you", "our",
  "into", "across", "more", "about", "team", "work", "role", "experience", "years", "strong",
  "les", "des", "pour", "avec", "dans", "sur", "une", "par", "plus", "vous", "nous", "est", "sont",
  "qui", "que", "ans", "poste", "équipe", "projet", "entre", "être", "avoir", "faire",
  "في", "من", "على", "إلى", "عن", "مع", "هذا", "هذه", "التي", "الذي", "أو", "أن", "كان", "كما",
]);

function normalizeMetric(raw: string): string {
  return raw.toLowerCase().replace(/[\s,]/g, "");
}

/**
 * Extracts concrete quantitative tokens (percentages, currencies, multipliers, big numbers)
 * to verify truthfulness when Embellishment Level is strict (0–2).
 */
export function extractNumericClaims(text: string): string[] {
  const matches = text.match(/(?:\$|€|£)?\d+(?:[.,]\d+)?(?:\s*(?:%|k|m|b|x|\+|ms|hrs?|hours?|days?|weeks?|months?|years?|ans|مليون|ألف))?/gi) ?? [];
  return Array.from(
    new Set(
      matches
        .map((m) => normalizeMetric(m))
        .filter((m) => m.length > 0 && !/^(19|20)\d{2}$/.test(m)) // ignore plain years
    )
  );
}

/**
 * Flags any revised bullet/summary in `aiChanges` containing numbers or metrics that do not
 * appear anywhere in the user's raw background input.
 */
export function runClaimCheck(
  doc: ResumeDocument,
  sourceText: string,
  embellishmentLevel: number
): ResumeDocument {
  const sourceClaims = new Set(extractNumericClaims(sourceText));
  const checkStrict = embellishmentLevel <= 2;

  const aiChanges = doc.aiChanges.map((change) => {
    const revisedClaims = extractNumericClaims(change.revised);
    const hasNewNumber = revisedClaims.some((c) => !sourceClaims.has(c));
    const ungrounded =
      (checkStrict && (hasNewNumber || change.changeType === "embellished" || change.changeType === "added")) ||
      (change.changeType === "embellished" && hasNewNumber);

    return {
      ...change,
      ungroundedClaim: ungrounded,
    };
  });

  return {
    ...doc,
    aiChanges,
  };
}

/**
 * Extracts salient keywords from a target job description and computes coverage against a resume.
 */
export function computeAtsCoverage(
  doc: ResumeDocument,
  jobDescription: string
): { score: number; matched: string[]; missing: string[] } {
  if (!jobDescription.trim()) {
    return { score: 100, matched: doc.targetKeywordsMatched, missing: [] };
  }

  const jdTokens = new Set<string>();
  // Capture capitalized tech/proper nouns + hyphenated/slashed terms + Arabic words >= 4 chars
  const techMatches = jobDescription.match(/\b[A-Za-z][A-Za-z0-9.+/#-]{1,24}\b/g) ?? [];
  for (const raw of techMatches) {
    const clean = raw.replace(/[.,;:!?()[\]]+$/g, "");
    const low = clean.toLowerCase();
    if (low.length < 2 || STOPWORDS.has(low)) continue;
    // Favor acronyms, CamelCase, dot/slash/hash terms, or longer domain words
    if (
      /[A-Z0-9.+/#]/.test(clean) ||
      clean.length >= 6
    ) {
      jdTokens.add(clean);
    }
  }

  const resumeBlob = [
    doc.basics.headline,
    doc.summary,
    ...doc.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...doc.projects.flatMap((p) => [p.name, p.meta, p.description]),
    ...doc.skills.flatMap((s) => [s.group, ...s.items]),
    ...doc.certifications,
    ...doc.languages,
  ]
    .join(" ")
    .toLowerCase();

  // Deduplicate case-insensitively and cap at 28 strongest terms
  const uniqueMap = new Map<string, string>();
  for (const t of jdTokens) {
    const k = t.toLowerCase();
    if (!uniqueMap.has(k)) uniqueMap.set(k, t);
  }
  const candidates = Array.from(uniqueMap.values()).slice(0, 28);
  if (candidates.length === 0) {
    return { score: 100, matched: doc.targetKeywordsMatched, missing: [] };
  }

  const matched: string[] = [];
  const missing: string[] = [];
  for (const kw of candidates) {
    if (resumeBlob.includes(kw.toLowerCase())) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  return {
    score: Math.round((matched.length / candidates.length) * 100),
    matched,
    missing: missing.slice(0, 12),
  };
}
