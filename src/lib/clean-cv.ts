import { hasText } from "./edit-resume";
import { spelled } from "./skill-names";
import type { EducationItem, HiddenPart, ResumeDocument, ResumeLanguage } from "./schema";

/**
 * Mistakes that can be corrected without understanding the sentence. The plural "API's" matters most:
 * "APIs" would look like something the person never wrote.
 */
export const fixTypos = (text: string) =>
  text
    .replace(/\b(a)lot\b/gi, "$1 lot")
    .replace(/\b([A-Z]{2,5})['’]s\b(?=\s*($|[.,;:)/&])|\s+(in|with|for|and|or|to|on|using|from|by|at|that|which)\b)/g, "$1s");

/** "Do frontend and backend stuff": the word adds nothing, and a professional would not write it. */
export const withoutFiller = (text: string) =>
  text
    .replace(/,?\s+and (other )?(stuff|things)( like that)?(?=\s*([.,;]|$))/gi, "")
    .replace(/,?\s+et (des |d['’]autres |les )?(trucs|choses)( comme [çc]a)?(?=\s*([.,;]|$))/gi, "")
    .replace(/\bstuff\b/gi, "work");

/** Why somebody left a job. Only as the subject of the line: an HR officer may handle resignations. */
const WHY_LEFT = new RegExp(
  [
    String.raw`^(i\s+)?(left|quit|resigned|(was|got)\s+(fired|laid off|let go|dismissed))\b`,
    String.raw`^(i\s+)?leave\b.*\b(because|due to)\b`,
    String.raw`\breasons? (for|of) leaving\b`,
    String.raw`^(j['’]ai\s+|je\s+)?(quitt[ée]|d[ée]missionn[ée])(?!\p{L})`,
    String.raw`^(j['’]ai [ée]t[ée]\s+)?(licenci[ée]e?|renvoy[ée]e?|vir[ée]e?)\s+(pour|suite|car|parce|[àa] cause|en raison|par)(?!\p{L})`,
    String.raw`^(d[ée]part|d[ée]mission|fin de contrat)\s+(suite|pour|car|[àa] cause|en raison|volontaire)`,
    String.raw`\b(raisons?|motifs?|causes?) (du|de|de mon) (d[ée]part|d[ée]mission|licenciement)`,
    String.raw`^(غادرت|تركت (العمل|الشركة|الوظيفة)|استقلت|تم فصلي|تم طردي)`,
    String.raw`سبب (المغادرة|ترك العمل|الاستقالة)`,
  ].join("|"),
  "iu"
);
export const saysWhyLeft = (line: string) => WHY_LEFT.test(line.trim());

/** A project's state, when it is all that a sentence or bracket says. */
const NOT_READY =
  /^(it['’]?s? (is )?|which is |still |currently |temporarily |site |projet |actuellement |encore )*(not (yet |quite )?(finished|done|complete|completed|working)|unfinished|incomplete|down|offline|broken|abandoned|(pas|non) (encore )?(termin[ée]e?|finie?|achev[ée]e?)|inachev[ée]e?|hors[- ]ligne|en panne|abandonn[ée]e?|غير مكتمل|لم يكتمل( بعد)?|متوقف( حاليا)?)( (yet|at the moment|right now|for now|pour le moment|pour l['’]instant))*$/iu;

/** Splits "React app for tasks (not finished)" into what the project is and what is wrong with it. */
export function withoutState(description: string): { text: string; state: string } {
  const parts = description.split(/([.!;,()،]|\s[-–—]\s)/);
  const isState = (part: string) => NOT_READY.test(part.trim());
  const state = parts.filter((p, i) => i % 2 === 0 && isState(p)).map((p) => p.trim());
  if (!state.length) return { text: description, state: "" };
  const text = parts
    .map((p, i) => (i % 2 === 0 && isState(p) ? "" : p))
    .join("")
    .replace(/\(\s*\)/g, "")
    .replace(/(\s*[-–—;,،]\s*)+(?=[.!]|$)/g, "")
    .replace(/([.!])(\s*[.!;,])+/g, "$1")
    .replace(/^[\s.,;–—-]+/, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    // One phrase has no full stop on a CV. Two sentences keep theirs.
    .replace(/^([^.!?]+)\.$/, "$1");
  return { text, state: state.join(". ") };
}

/** Says that somebody got a diploma, and not which one. */
const NO_NAME = /^(graduated?|graduation|completed|finished|passed|dipl[ôo]m[ée]e?|obtenue?|r[ée]ussie?|termin[ée]e?)?\s*(in|en)?\s*((?:19|20)\d{2})?$/iu;
export const namesNoDiploma = ({ degree }: Pick<EducationItem, "degree">) => NO_NAME.test(degree.trim());

/** "Graduated 2017" at a high school is a high school diploma. For any other school only the person knows. */
function namedSchool(school: EducationItem, language: ResumeLanguage): EducationItem {
  const said = school.degree.trim();
  if (!said || !namesNoDiploma(school)) return school;
  const isHighSchool = language === "en" && /^(graduat|completed|finished|passed)/i.test(said) && /\bhigh school\b/i.test(school.school);
  return {
    ...school,
    degree: isHighSchool ? "High school diploma" : "",
    period: hasText(school.period) ? school.period : (said.match(/\d{4}/)?.[0] ?? ""),
  };
}

/** Corrects what needs no AI, before it reads the CV and before anything is compared with it. */
export function corrected(doc: ResumeDocument): ResumeDocument {
  return {
    ...doc,
    summary: fixTypos(doc.summary),
    experience: doc.experience.map((e) => ({ ...e, bullets: e.bullets.map(fixTypos) })),
    projects: doc.projects.map((p) => ({ ...p, description: fixTypos(p.description) })),
    education: doc.education.map((e) => namedSchool({ ...e, details: fixTypos(e.details) }, doc.language)),
    // A job post that asks for "Node.js" would seem to miss it in somebody who wrote "Node".
    skills: doc.skills.map((g) => ({ ...g, items: g.items.map(spelled) })),
  };
}

/** Takes out what works against the person on any CV. They see what went, and can put it back. */
export function withoutHarm(doc: ResumeDocument): { doc: ResumeDocument; hidden: HiddenPart[] } {
  const hidden: HiddenPart[] = [];
  const experience = doc.experience.map((job) => ({
    ...job,
    bullets: job.bullets.filter((line) => {
      if (!saysWhyLeft(line)) return true;
      hidden.push({ section: "experience", id: job.id, text: line, original: [line] });
      return false;
    }).map(withoutFiller),
  }));
  const projects = doc.projects.map((project) => {
    const { text, state } = withoutState(project.description);
    if (!state) return project;
    hidden.push({ section: "projects", id: project.id, text: state, original: [state] });
    return { ...project, description: text };
  });
  return { doc: { ...doc, experience, projects }, hidden };
}

/**
 * Google's models write "باعة", several sellers, where they mean "بائعة". Only where one person is meant.
 */
export const oneSeller = (summary: string) =>
  summary.replace(/^باعة(?!\p{L})/u, "بائعة").replace(/(?<=(?:منصب|وظيفة|عمل) )ك?باعة(?!\p{L})/gu, "بائعة");
