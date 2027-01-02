import type { ResumeLanguage, TextDirection } from "./schema";

export const SECTION_LABELS: Record<
  ResumeLanguage,
  {
    name: string;
    contact: string;
    summary: string;
    experience: string;
    projects: string;
    education: string;
    skills: string;
    languages: string;
    certifications: string;
  }
> = {
  en: {
    name: "English",
    contact: "Contact",
    summary: "Summary",
    experience: "Experience",
    projects: "Projects",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    certifications: "Certifications",
  },
  fr: {
    name: "Français",
    contact: "Contact",
    summary: "Profil",
    experience: "Expériences professionnelles",
    projects: "Projets",
    education: "Formation",
    skills: "Compétences",
    languages: "Langues",
    certifications: "Certifications",
  },
  ar: {
    name: "العربية",
    contact: "معلومات الاتصال",
    summary: "نبذة مهنية",
    experience: "الخبرات المهنية",
    projects: "المشاريع",
    education: "التعليم",
    skills: "المهارات",
    languages: "اللغات",
    certifications: "الشهادات",
  },
};

/** Hints shown in blank fields on the CV. They follow the CV's language and are never exported. */
export const FIELD_HINTS = {
  en: {
    name: "Your name",
    headline: "Job title you want",
    city: "City",
    phone: "Phone",
    email: "Email",
    link: "Link",
    summary: "A few lines about you",
    role: "Job title",
    company: "Company",
    place: "Place",
    period: "Dates",
    bullet: "What you did",
    project: "Project name",
    meta: "Tools or context",
    description: "Short description",
    degree: "Diploma",
    school: "School — City",
    details: "Honours, thesis, courses",
    group: "Skill type",
    skill: "Skill",
    skills: "Skill, skill, skill",
    language: "Language (level)",
    certification: "Certificate",
  },
  fr: {
    name: "Votre nom",
    headline: "Poste recherché",
    city: "Ville",
    phone: "Téléphone",
    email: "E-mail",
    link: "Lien",
    summary: "Quelques lignes sur vous",
    role: "Intitulé du poste",
    company: "Entreprise",
    place: "Lieu",
    period: "Dates",
    bullet: "Ce que vous avez fait",
    project: "Nom du projet",
    meta: "Outils ou contexte",
    description: "Courte description",
    degree: "Diplôme",
    school: "École — Ville",
    details: "Mention, mémoire, modules",
    group: "Type de compétence",
    skill: "Compétence",
    skills: "Compétence, compétence",
    language: "Langue (niveau)",
    certification: "Certification",
  },
  ar: {
    name: "اسمك الكامل",
    headline: "الوظيفة المطلوبة",
    city: "المدينة",
    phone: "الهاتف",
    email: "البريد الإلكتروني",
    link: "رابط",
    summary: "بضعة أسطر عنك",
    role: "المسمى الوظيفي",
    company: "الشركة",
    place: "المكان",
    period: "التواريخ",
    bullet: "ماذا أنجزت",
    project: "اسم المشروع",
    meta: "الأدوات أو السياق",
    description: "وصف قصير",
    degree: "الشهادة",
    school: "المدرسة — المدينة",
    details: "الميزة، البحث، المواد",
    group: "نوع المهارة",
    skill: "مهارة",
    skills: "مهارة، مهارة",
    language: "اللغة (المستوى)",
    certification: "شهادة",
  },
} satisfies Record<ResumeLanguage, Record<string, string>>;

export function getDirection(lang: ResumeLanguage): TextDirection {
  return lang === "ar" ? "rtl" : "ltr";
}

const FRENCH_STOPWORDS = new Set([
  "nous",
  "vous",
  "pour",
  "avec",
  "dans",
  "sur",
  "une",
  "des",
  "les",
  "est",
  "sont",
  "être",
  "avoir",
  "poste",
  "entreprise",
  "expérience",
  "compétences",
  "missions",
  "profil",
  "équipe",
  "développement",
  "développeur",
  "ingénieur",
  "maîtrise",
  "souhaité",
  "recherché",
  "candidat",
  "cdi",
  "cdd",
  "stage",
  "bac",
  "télétravail",
]);

/**
 * Detects whether a job description is predominantly Arabic (`ar`), French (`fr`), or English (`en`).
 */
export function detectLanguage(text: string): ResumeLanguage {
  const cleaned = text.trim();
  if (!cleaned) return "en";

  const letters = cleaned.match(/\p{L}/gu) ?? [];
  const arabicLetters = cleaned.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? [];

  if (letters.length > 0 && arabicLetters.length / letters.length >= 0.2) {
    return "ar";
  }

  const lower = cleaned.toLowerCase();
  const words = lower.match(/[a-zàâçéèêëîïôûùüÿñæœ]+/g) ?? [];
  let frScore = 0;

  for (const w of words) {
    if (FRENCH_STOPWORDS.has(w)) frScore += 1;
  }

  // Boost for French diacritics ratio
  const frDiacritics = (lower.match(/[éèêëàâçîïôûùœ]/g) ?? []).length;
  if (frDiacritics >= 3) frScore += 2;
  if (frDiacritics >= 8) frScore += 3;

  // Threshold scales gently for very short JDs
  const threshold = words.length < 15 ? 2 : 4;
  return frScore >= threshold ? "fr" : "en";
}

export interface BidiSegment {
  text: string;
  ltr: boolean;
}

/**
 * Splits Arabic text into segments so contiguous LTR phrases (e.g., "AtlasPay Technologies",
 * "Next.js App Router", "SOC 2 Type II", "OAuth 2.0 / OIDC"), numbers/percentages (99.98%,
 * 1,400, 680ms), emails, URLs, and phone numbers stay properly left-to-right and never flip
 * punctuation or word order inside RTL paragraphs.
 */
const LTR_CORE =
  /(?:https?:\/\/\S+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\+\d[\d\s\-()]{5,}\d|\$?\d[\d.,]*(?:\/\w+)?%|[A-Za-z][A-Za-z0-9.+/_#-]*|\d+(?:,\d{3})*(?:\.\d+)?(?:ms|s|k|M|B|GB|MB|%|\+)?)/;
const LTR_TOKEN_RE = new RegExp(
  `${LTR_CORE.source}(?:[ \\t]+(?:[&/+\\-][ \\t]+)?${LTR_CORE.source})*`,
  "g"
);

export function segmentBidiText(text: string, isRtl: boolean): BidiSegment[] {
  if (!isRtl) return [{ text, ltr: false }];
  const segments: BidiSegment[] = [];
  let last = 0;
  LTR_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = LTR_TOKEN_RE.exec(text)) !== null) {
    // Never swallow trailing sentence punctuation (so Arabic periods stay at the RTL end of the sentence)
    const token = match[0].replace(/[.,;:]+$/, "");
    if (!token) continue;
    if (match.index > last) {
      segments.push({ text: text.slice(last, match.index), ltr: false });
    }
    segments.push({ text: token, ltr: true });
    last = match.index + token.length;
  }
  if (last < text.length) {
    segments.push({ text: text.slice(last), ltr: false });
  }
  return segments;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderBidiHtml(text: string, isRtl: boolean): string {
  return segmentBidiText(text, isRtl)
    .map((seg) =>
      seg.ltr
        ? `<span dir="ltr" class="bidi-iso">${escapeHtml(seg.text)}</span>`
        : escapeHtml(seg.text)
    )
    .join("");
}

/**
 * A list of tools ("Excel, Word") reads left to right, on an Arabic CV too. As soon as something in
 * it is in Arabic, the list runs the way the CV does.
 */
export const isRtlList = (text: string, isRtl: boolean) => isRtl && /[\u0600-\u06FF]/.test(text);

/** False when a text for a French or English CV is in Arabic, or the other way round. */
export function inLanguage(text: string, language: ResumeLanguage): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const arabic = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  return !letters || (language === "ar" ? arabic > letters * 0.2 : arabic < letters * 0.3);
}

const SMALL_WORDS = {
  en: /(?<!\p{L})(the|and|for|with|you|your|our|we|will|are|is|of|to|in|or|must)(?!\p{L})/giu,
  fr: /(?<!\p{L})(de|des|du|la|les?|et|une?|en|pour|avec|vous|votre|nous|notre|sur|aux?|dans|ou|est)(?!\p{L})|[dl]['’]|[éèêàçôù]/giu,
};

/**
 * True when a text is clearly not in this language. `detectLanguage` has to choose, and calls a French
 * job post of two lines English.
 */
export function isForeign(text: string, language: ResumeLanguage): boolean {
  if (!inLanguage(text, language)) return true;
  if (language === "ar") return false;
  const count = (of: "en" | "fr") => text.match(SMALL_WORDS[of])?.length ?? 0;
  return count(language === "fr" ? "en" : "fr") > count(language);
}
