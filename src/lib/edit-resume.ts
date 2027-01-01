import { getDirection } from "./language";
import type {
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ResumeDocument,
  ResumeLanguage,
  SectionKey,
  SkillGroup,
} from "./schema";
import type { TemplateLayout } from "./templates";
import { mentions } from "./utils";

/** Sections made of separate entries that can be added, deleted and moved. */
export const LIST_KEYS = [
  "experience",
  "projects",
  "education",
  "skills",
  "languages",
  "certifications",
] as const;
export type ListKey = (typeof LIST_KEYS)[number];

/** Points at a section, one entry in it, or one bullet of that entry. */
export interface ResumePath {
  section: SectionKey | "header";
  index?: number;
  bullet?: number;
}

export function pathKey({ section, index, bullet }: ResumePath): string {
  return [section, index, bullet].filter((part) => part !== undefined).join(".");
}

export function parsePath(key: string): ResumePath {
  const [section, index, bullet] = key.split(".");
  const path: ResumePath = { section: section as ResumePath["section"] };
  if (index !== undefined) path.index = Number(index);
  if (bullet !== undefined) path.bullet = Number(bullet);
  return path;
}

export function isListKey(key: string): key is ListKey {
  return (LIST_KEYS as readonly string[]).includes(key);
}

export const hasText = (value: string) => value.trim().length > 0;

const ENTRY_HAS_CONTENT = {
  experience: (e: ExperienceItem) =>
    [e.role, e.company, e.location, e.period, ...e.bullets].some(hasText),
  projects: (p: ProjectItem) => [p.name, p.meta, p.description].some(hasText),
  education: (e: EducationItem) =>
    [e.degree, e.school, e.location, e.period, e.details].some(hasText),
  skills: (s: SkillGroup) => [s.group, ...s.items].some(hasText),
};

/** What gets printed: anything still blank is left out, so a half-filled entry never shows gaps. */
export function withoutBlanks(doc: ResumeDocument): ResumeDocument {
  return {
    ...doc,
    basics: { ...doc.basics, links: doc.basics.links.filter(hasText) },
    experience: doc.experience
      .filter(ENTRY_HAS_CONTENT.experience)
      .map((e) => ({ ...e, bullets: e.bullets.filter(hasText) })),
    projects: doc.projects.filter(ENTRY_HAS_CONTENT.projects),
    education: doc.education.filter(ENTRY_HAS_CONTENT.education),
    skills: doc.skills
      .filter(ENTRY_HAS_CONTENT.skills)
      .map((s) => ({ ...s, items: s.items.filter(hasText) })),
    languages: doc.languages.filter(hasText),
    certifications: doc.certifications.filter(hasText),
  };
}

/** "EST Salé" already says where it is, so Salé is not repeated after it. */
export const schoolLine = ({ school, location }: { school: string; location: string }) =>
  [school, mentions(school, location) ? "" : location].filter(hasText).join(" — ");

export function entryHasContent(doc: ResumeDocument, key: ListKey, index: number): boolean {
  const entry = doc[key][index];
  if (entry === undefined) return false;
  if (typeof entry === "string") return hasText(entry);
  return (ENTRY_HAS_CONTENT[key as keyof typeof ENTRY_HAS_CONTENT] as (e: unknown) => boolean)(entry);
}

export function sectionHasContent(doc: ResumeDocument, key: SectionKey): boolean {
  if (key === "summary") return hasText(doc.summary);
  if (key === "contact") {
    const { location, phone, email, links } = doc.basics;
    return [location, phone, email, ...links].some(hasText);
  }
  return doc[key].some((_, i) => entryHasContent(doc, key, i));
}

/** True when there is nothing to export yet. */
export function isBlankResume(doc: ResumeDocument): boolean {
  const { name, headline } = doc.basics;
  const sections: SectionKey[] = ["contact", "summary", ...LIST_KEYS];
  return ![name, headline].some(hasText) && !sections.some((key) => sectionHasContent(doc, key));
}

/** Sorts one column of a layout by the user's own section order, when they have set one. */
export function orderSections(
  column: readonly SectionKey[],
  order: readonly SectionKey[] | undefined
): SectionKey[] {
  if (!order) return [...column];
  return [...column].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

function insertAt<T>(list: readonly T[], index: number, item: T): T[] {
  return [...list.slice(0, index), item, ...list.slice(index)];
}

function removeAt<T>(list: readonly T[], index: number): T[] {
  return list.filter((_, i) => i !== index);
}

function swap<T>(list: readonly T[], a: number, b: number): T[] {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

function withList(doc: ResumeDocument, key: ListKey, list: unknown[]): ResumeDocument {
  return { ...doc, [key]: list };
}

function withBullets(doc: ResumeDocument, index: number, bullets: string[]): ResumeDocument {
  return {
    ...doc,
    experience: doc.experience.map((e, i) => (i === index ? { ...e, bullets } : e)),
  };
}

export function freshId(prefix: string, existing: { id: string }[]): string {
  const taken = new Set(existing.map((e) => e.id));
  let n = existing.length + 1;
  while (taken.has(`${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
}

function blankEntry(doc: ResumeDocument, key: ListKey) {
  switch (key) {
    case "experience":
      return {
        id: freshId("exp", doc.experience),
        role: "",
        company: "",
        location: "",
        period: "",
        bullets: [""],
      };
    case "projects":
      return { id: freshId("proj", doc.projects), name: "", meta: "", description: "" };
    case "education":
      return {
        id: freshId("edu", doc.education),
        degree: "",
        school: "",
        location: "",
        period: "",
        details: "",
      };
    case "skills":
      return { group: "", items: [] };
    default:
      return "";
  }
}

/** An empty CV with one blank entry in each section that nearly everyone needs. */
export function blankResume(language: ResumeLanguage, photoDataUrl?: string): ResumeDocument {
  const empty: ResumeDocument = {
    language,
    direction: getDirection(language),
    basics: { name: "", headline: "", location: "", phone: "", email: "", links: [""], photoDataUrl },
    summary: "",
    experience: [],
    projects: [],
    education: [],
    skills: [],
    languages: [],
    certifications: [],
    targetKeywordsMatched: [],
    aiChanges: [],
    openBlanks: ["header", "summary"],
  };
  return (["experience", "education", "skills", "languages"] as const).reduce(
    (doc, key) => addEntry(doc, key).doc,
    empty
  );
}

/**
 * Adds a blank entry, or goes back to one that is still blank instead of piling up more.
 * Without an index, jobs and studies go first because a CV lists the newest at the top.
 */
export function addEntry(
  doc: ResumeDocument,
  key: ListKey,
  index?: number
): { doc: ResumeDocument; path: ResumePath } {
  const list: unknown[] = doc[key];
  const blank = list.findIndex((_, i) => !entryHasContent(doc, key, i));
  if (blank !== -1) return { doc, path: { section: key, index: blank } };
  const at = index ?? (key === "experience" || key === "education" ? 0 : list.length);
  return {
    doc: withList(doc, key, insertAt(list, at, blankEntry(doc, key))),
    path: { section: key, index: at },
  };
}

export function addBullet(
  doc: ResumeDocument,
  index: number,
  at?: number
): { doc: ResumeDocument; path: ResumePath } {
  const { bullets } = doc.experience[index];
  const blank = bullets.findIndex((b) => !hasText(b));
  if (blank !== -1) return { doc, path: { section: "experience", index, bullet: blank } };
  const bullet = at ?? bullets.length;
  return {
    doc: withBullets(doc, index, insertAt(bullets, bullet, "")),
    path: { section: "experience", index, bullet },
  };
}

/** Pressing Enter inside a bullet: the text after the cursor becomes the next bullet. */
export function splitBullet(
  doc: ResumeDocument,
  index: number,
  bullet: number,
  before: string,
  after: string
): { doc: ResumeDocument; path: ResumePath } {
  const bullets = doc.experience[index].bullets.map((b, i) => (i === bullet ? before.trim() : b));
  return {
    doc: withBullets(doc, index, insertAt(bullets, bullet + 1, after.trim())),
    path: { section: "experience", index, bullet: bullet + 1 },
  };
}

export function removeNode(doc: ResumeDocument, path: ResumePath): ResumeDocument {
  const { section, index, bullet } = path;
  if (section === "summary") {
    return { ...doc, summary: "", openBlanks: doc.openBlanks?.filter((part) => part !== "summary") };
  }
  if (!isListKey(section)) return doc;
  if (index === undefined) return withList(doc, section, []);
  if (bullet === undefined) return withList(doc, section, removeAt<unknown>(doc[section], index));
  return withBullets(doc, index, removeAt(doc.experience[index].bullets, bullet));
}

/** Swaps a section with its nearest visible neighbour in the same column. */
function moveSection(
  doc: ResumeDocument,
  key: SectionKey,
  step: -1 | 1,
  layout: Pick<TemplateLayout, "main" | "aside">
): ResumeDocument | null {
  const column = [layout.main, layout.aside].find((c) => c.includes(key));
  if (!column) return null;
  const ordered = orderSections(column, doc.sectionOrder);
  const from = ordered.indexOf(key);
  let to = from + step;
  while (ordered[to] && !sectionHasContent(doc, ordered[to])) to += step;
  if (!ordered[to]) return null;
  const moved = swap(ordered, from, to);

  // Keep one order for every layout: only this column's slots change, the rest stay put.
  const known = [...new Set([...(doc.sectionOrder ?? []), ...layout.main, ...layout.aside])];
  const full: SectionKey[] = known.includes("contact") ? known : ["contact", ...known];
  let slot = 0;
  return { ...doc, sectionOrder: full.map((k) => (column.includes(k) ? moved[slot++] : k)) };
}

/** Returns null when the item is already at that end. */
export function moveNode(
  doc: ResumeDocument,
  path: ResumePath,
  step: -1 | 1,
  layout: Pick<TemplateLayout, "main" | "aside">
): { doc: ResumeDocument; path: ResumePath } | null {
  const { section, index, bullet } = path;
  if (section === "header") return null;
  if (index === undefined) {
    const next = moveSection(doc, section, step, layout);
    return next && { doc: next, path };
  }
  if (!isListKey(section)) return null;
  if (bullet !== undefined) {
    const bullets = doc.experience[index]?.bullets ?? [];
    const to = bullet + step;
    if (to < 0 || to >= bullets.length) return null;
    return {
      doc: withBullets(doc, index, swap(bullets, bullet, to)),
      path: { ...path, bullet: to },
    };
  }
  const list: unknown[] = doc[section];
  const to = index + step;
  if (to < 0 || to >= list.length) return null;
  return { doc: withList(doc, section, swap(list, index, to)), path: { ...path, index: to } };
}

/**
 * A link as the CV shows it: "https://www.linkedin.com/in/salma/?utm_source=share" is long, and only
 * "linkedin.com/in/salma" says something. What the user typed is kept as it is.
 */
export function shownLink(link: string): string {
  const typed = link.trim();
  const short = typed.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  // The phone app of LinkedIn adds where the link was shared from.
  const clean = /^([a-z]+\.)?linkedin\.com\//i.test(short) ? short.replace(/[?#].*$/, "") : short;
  return clean.replace(/\/$/, "") || typed;
}

/** Where the link goes in the PDF, or null when it is not a web address. */
export function linkHref(link: string): string | null {
  const typed = link.trim();
  if (/^https?:\/\/\S+$/i.test(typed)) return typed;
  return /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(typed) ? `https://${typed}` : null;
}
