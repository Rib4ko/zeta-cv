import type { ResumeLanguage, SkillGroup } from "./schema";
import { mentions, plain } from "./utils";

/** How the makers write it. Only names that can't mean anything else. */
const NAMES = [
  "JavaScript", "TypeScript", "Node.js", "Next.js", "Vue.js", "React", "Angular", "HTML", "CSS", "PHP", "SQL", "MySQL",
  "PostgreSQL", "MongoDB", "GitHub", "GitLab", "Docker", "AWS", "Python", "WordPress", "Photoshop", "Illustrator",
  "InDesign", "AutoCAD", "SolidWorks", "PowerPoint", "Excel", "LinkedIn", "YouTube", "Instagram", "Facebook", "TikTok",
];

/** "Java script", "Javascript" and "JavaScript" are one skill, and so are "React" and "ReactJS". */
export const skillKey = (skill: string) => {
  const joined = plain(skill).replace(/ /g, "");
  return joined.length > 3 ? joined.replace(/js$/, "") : joined;
};

const BY_KEY = new Map(NAMES.map((name) => [skillKey(name), name]));

/** Corrects the spelling of a well-known name, and leaves everything else alone. */
export const spelled = (skill: string) => BY_KEY.get(skillKey(skill)) ?? skill;

/** What somebody is like, and not what they can use or make. */
const QUALITY =
  /^((good |strong |excellent |bonnes? |bon )?(leadership|communication( skills)?|team ?work|team player|team spirit|time management|problem[- ]solving|critical thinking|creativity|motivat(ed|ion)|punctual(ity)?|adaptability|flexibility|organi[sz]ed|hard[- ]?work(ing|er)?|reliab(le|ility)|autonom(y|ous)|travail (en|d['’])\s?[ée]quipe|esprit d['’]\s?[ée]quipe|sens (de|du|des) .+|gestion du (temps|stress)|r[ée]solution de probl[èe]mes|cr[ée]ativit[ée]|motiv[ée]e?|ponctualit[ée]|ponctuel(le)?|adaptabilit[ée]|flexibilit[ée]|autonom(e|ie)|rigueur|rigoureu(x|se)|s[ée]rieu(x|se)|dynami(que|sme)|organisation))$|^(القيادة|التواصل|العمل الجماعي|العمل ضمن فريق|روح الفريق|إدارة الوقت|حل المشكلات|الإبداع|الانضباط|المرونة|الالتزام|تحمل المسؤولية|الجدية)$/iu;

export const isQuality = (skill: string) => QUALITY.test(skill.trim());

const QUALITIES: Record<ResumeLanguage, string> = {
  en: "Personal skills",
  fr: "Qualités personnelles",
  ar: "مهارات شخصية",
};

/** By its title or by all it holds. What the list above does not know may still stand in it. */
export const isAboutQualities = ({ group, items }: SkillGroup) =>
  /qualit|personal|personnel|soft skill|interpersonal|savoir[- ][êe]tre|atouts|شخصية|صفات/i.test(group) || (items.length > 0 && items.every(isQuality));

/** Gives personal qualities a group of their own, after the tools and tasks they stood among. */
export function apart(groups: SkillGroup[], language: ResumeLanguage): SkillGroup[] {
  const isMixed = (g: SkillGroup) => !isAboutQualities(g) && g.items.some(isQuality);
  const moved = groups.filter(isMixed).flatMap((g) => g.items.filter(isQuality));
  if (!moved.length) return groups;
  const rest = groups.map((g) => (isMixed(g) ? { ...g, items: g.items.filter((s) => !isQuality(s)) } : g));
  const at = rest.findIndex(isAboutQualities);
  if (at === -1) return [...rest, { group: QUALITIES[language], items: moved }];
  return rest.map((g, i) => (i === at ? { ...g, items: [...g.items, ...moved] } : g));
}

/** Leaves each skill on the CV once. The first of two stays. */
export function once(groups: SkillGroup[]): SkillGroup[] {
  const seen = new Set<string>();
  const isNew = (skill: string) => !seen.has(skillKey(skill)) && Boolean(seen.add(skillKey(skill)));
  return groups.map((g) => ({ ...g, items: g.items.filter(isNew) })).filter((g) => g.items.length);
}

const COMPUTER_WORK = /^(javascript|typescript|node|next|vue|react|angular|html|css|php|mysql|postgresql|mongodb|git|github|gitlab|docker|aws|python|java|c\+\+|c#|linux)$/;
const ASSUMED = /^(e-?mails?|gmail|outlook|typing|keyboarding|internet|web browsing|google|dactylographie|saisie( au clavier)?|navigation( internet| web)?|البريد الإلكتروني|الإنترنت|الكتابة على الحاسوب)$/iu;

/**
 * "Email" and "Typing" next to React: everybody who programs can do that, and it makes the rest look
 * weak. For an office job the same words are worth something.
 */
export function assumed(groups: SkillGroup[], post: string): string[] {
  const all = groups.flatMap((g) => g.items);
  if (all.filter((s) => COMPUTER_WORK.test(skillKey(s))).length < 2) return [];
  return all.filter((s) => ASSUMED.test(s.trim()) && !mentions(post, s));
}
