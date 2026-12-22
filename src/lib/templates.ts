import type { TemplateId } from "./schema";

/** Résumé sections a layout can place. `contact` only appears as a section in side panels. */
export type SectionKey =
  | "contact"
  | "summary"
  | "experience"
  | "projects"
  | "education"
  | "skills"
  | "certifications"
  | "languages";

export interface TemplateTheme {
  accent: string;
  rule: string;
  bulletColor: string;
  nameColor: string;
  headerBorderWidth: string;
  photoRadius: string;
  arabicFont: string;
}

export interface TemplateLayout {
  label: string;
  hint: string;
  /** Section order in the main column. */
  main: SectionKey[];
  /** Sections in the coloured side panel. Empty means a one-column layout. */
  aside: SectionKey[];
  photo: "start" | "end" | "aside";
  headingIcons: boolean;
  contactIcons: boolean;
  skillChips: boolean;
}

const STANDARD_ORDER: SectionKey[] = [
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
  "certifications",
  "languages",
];

const PLAIN = {
  main: STANDARD_ORDER,
  aside: [] as SectionKey[],
  photo: "end",
  headingIcons: false,
  contactIcons: false,
  skillChips: false,
} as const;

/**
 * Single source of truth for what goes where in each layout. Both the editable preview
 * (`ResumeSheet.tsx`) and the PDF renderer (`render-standalone-html.ts`) read from it.
 */
export const TEMPLATE_LAYOUTS: Record<TemplateId, TemplateLayout> = {
  classic: { ...PLAIN, label: "Classic", hint: "Plain and formal" },
  modern: { ...PLAIN, label: "Modern", hint: "Coloured headings" },
  compact: { ...PLAIN, label: "Compact", hint: "Fits more on a page" },
  rabat: { ...PLAIN, label: "Rabat", hint: "Titles in their own column" },
  settat: {
    ...PLAIN,
    label: "Settat",
    hint: "Students: education first",
    main: ["summary", "education", "experience", "projects", "skills", "certifications", "languages"],
    photo: "start",
    contactIcons: true,
  },
  casablanca: {
    label: "Casablanca",
    hint: "Colour side panel",
    main: ["summary", "experience", "projects", "education"],
    aside: ["contact", "skills", "languages", "certifications"],
    photo: "aside",
    headingIcons: true,
    contactIcons: true,
    skillChips: true,
  },
  agadir: {
    ...PLAIN,
    label: "Agadir",
    hint: "Colour header",
    photo: "start",
    headingIcons: true,
    contactIcons: true,
    skillChips: true,
  },
};

const THEMES: Record<TemplateId, TemplateTheme> = {
  classic: {
    accent: "#111827",
    rule: "#CBD5E1",
    bulletColor: "#111827",
    nameColor: "#0F172A",
    headerBorderWidth: "1.4pt",
    photoRadius: "4pt",
    arabicFont: "Noto Sans Arabic",
  },
  modern: {
    accent: "#0A66C2",
    rule: "#BFDBFE",
    bulletColor: "#0A66C2",
    nameColor: "#0F172A",
    headerBorderWidth: "1.6pt",
    photoRadius: "8pt",
    arabicFont: "Tajawal",
  },
  compact: {
    accent: "#1F2937",
    rule: "#D1D5DB",
    bulletColor: "#374151",
    nameColor: "#111827",
    headerBorderWidth: "1.1pt",
    photoRadius: "5pt",
    arabicFont: "Tajawal",
  },
  rabat: {
    accent: "#1F4E79",
    rule: "#D4D6DB",
    bulletColor: "#1F4E79",
    nameColor: "#15171C",
    headerBorderWidth: "0",
    photoRadius: "4pt",
    arabicFont: "Tajawal",
  },
  settat: {
    accent: "#1C6E5A",
    rule: "#D4D6DB",
    bulletColor: "#1C6E5A",
    nameColor: "#15171C",
    headerBorderWidth: "0",
    photoRadius: "9pt",
    arabicFont: "Tajawal",
  },
  casablanca: {
    accent: "#1F3A5F",
    rule: "#D4D6DB",
    bulletColor: "#1F3A5F",
    nameColor: "#15171C",
    headerBorderWidth: "0",
    photoRadius: "50%",
    arabicFont: "Tajawal",
  },
  agadir: {
    accent: "#0B7285",
    rule: "#D4D6DB",
    bulletColor: "#0B7285",
    nameColor: "#FFFFFF",
    headerBorderWidth: "0",
    photoRadius: "50%",
    arabicFont: "Tajawal",
  },
};

/** Every preset is dark enough for white text, because two layouts print white on the accent. */
export const ACCENT_PRESETS = [
  { value: "#1F3A5F", label: "Navy" },
  { value: "#0A66C2", label: "Blue" },
  { value: "#1C6E5A", label: "Green" },
  { value: "#A8401F", label: "Terracotta" },
  { value: "#9D2449", label: "Burgundy" },
  { value: "#6B3FA0", label: "Purple" },
  { value: "#2F3338", label: "Charcoal" },
] as const;

/** The accent is written into CSS, so only a plain six-digit hex colour is ever accepted. */
export const ACCENT_PATTERN = /^#[0-9a-f]{6}$/i;

/** Mixes a hex colour with white. `amount` is the share of the colour (0..1). */
export function tint(hex: string, amount: number): string {
  const channel = (i: number) => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(255 - (255 - value) * amount)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

export function resolveTheme(template: TemplateId, accent?: string | null): TemplateTheme {
  const base = THEMES[template];
  if (!accent || !ACCENT_PATTERN.test(accent)) return base;
  return { ...base, accent, bulletColor: accent, rule: tint(accent, 0.3) };
}

export type IconKey = SectionKey | "location" | "phone" | "email" | "link";

/** 24×24 stroke icons. Decorative only: every icon sits beside real text. */
export const ICON_PATHS: Record<IconKey, string> = {
  contact: "M4 5h16v14H4zM4 6l8 7 8-7",
  email: "M4 5h16v14H4zM4 6l8 7 8-7",
  phone: "M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4C12 21 3 12 5 3z",
  location: "M12 21c7-8 7-11 7-12a7 7 0 0 0-14 0c0 1 0 4 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  summary: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 4-7 8-7s7 2 8 7",
  experience: "M3 7h18v13H3zM9 7V4h6v3M3 13h18",
  projects: "M3 6h6l2 3h10v11H3z",
  education: "M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5",
  skills: "M12 3l2.600 5.600 6 .8-4.400 4.200 1.100 6L12 16.700l-5.300 2.900 1.100-6L3.400 9.400l6-.8z",
  certifications: "M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM9 13l-2 8 5-3 5 3-2-8",
  languages: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18",
};
