import { freshId, hasText } from "./edit-resume";
import type { ExperienceItem, HiddenPart, JobAsk, ResumeDocument } from "./schema";
import { mentions } from "./utils";

/** Adds a skill to the last group, or to the one with this title. */
export function addSkill(doc: ResumeDocument, skill: string, title?: string): ResumeDocument {
  if (doc.skills.some((g) => g.items.includes(skill))) return doc;
  const groups = doc.skills.length ? doc.skills : [{ group: "", items: [] }];
  const named = groups.findIndex((g) => g.group === title);
  const at = named === -1 ? groups.length - 1 : named;
  return {
    ...doc,
    skills: groups.map((g, i) => (i === at ? { ...g, items: [...g.items.filter(hasText), skill] } : g)),
  };
}

/** Something from the job post that the user says is true, in the part of the CV where it belongs. */
export function addAsk(doc: ResumeDocument, ask: JobAsk): ResumeDocument {
  if (ask.kind === "language") return { ...doc, languages: [...doc.languages.filter(hasText), ask.cv] };
  if (ask.kind === "licence") return { ...doc, certifications: [...doc.certifications.filter(hasText), ask.cv] };
  return addSkill(doc, ask.cv);
}

/** Shows a hidden part again: as the adapted CV would say it, or in the user's own words. */
export function putBack(doc: ResumeDocument, part: HiddenPart, words: "adapted" | "own" = "adapted"): ResumeDocument {
  const texts = words === "own" ? part.original.filter(hasText) : [part.text];
  if (part.section === "skills") {
    return texts.filter((x) => !doc.skills.some((g) => g.items.some((s) => mentions(s, x)))).reduce(
      (next, skill) => addSkill(next, skill, part.id),
      doc
    );
  }
  if (part.section === "projects") {
    const { project } = part;
    // Only a remark such as "Not finished" was left out, and the project is still there.
    if (!project) {
      const add = (description: string) =>
        [description, ...texts].map((x) => x.trim().replace(/\.$/, "")).filter(hasText).join(". ");
      return {
        ...doc,
        projects: doc.projects.map((p) =>
          p.id === part.id && !texts.every((x) => mentions(p.description, x)) ? { ...p, description: add(p.description) } : p
        ),
      };
    }
    if (doc.projects.some((p) => p.id === project.id)) return doc;
    return { ...doc, projects: [...doc.projects, words === "own" ? { ...project, description: texts[0] ?? "" } : project] };
  }
  if (part.section === "education") {
    return {
      ...doc,
      education: doc.education.map((e) => (e.id === part.id && !hasText(e.details) ? { ...e, details: texts[0] ?? "" } : e)),
    };
  }
  return {
    ...doc,
    experience: doc.experience.map((e) =>
      e.id === part.id ? { ...e, bullets: [...e.bullets.filter(hasText), ...texts.filter((x) => !e.bullets.includes(x))] } : e
    ),
  };
}

const NOW = /pr[ée]sent|aujourd|en cours|actuel|current|today|now|الآن|الحالي|اليوم|حاليا/i;

/** The last year of "2019 - 2021", or nothing for "two summers". */
export function lastYear(period: string): number {
  if (NOW.test(period)) return 9999;
  const latin = period.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  return Math.max(0, ...(latin.match(/(19|20)\d{2}/g) ?? []).map(Number));
}

/** Puts a job where its dates belong, the newest first. One without a year goes last. */
export function addJob(doc: ResumeDocument, job: Omit<ExperienceItem, "id">): { doc: ResumeDocument; id: string } {
  const id = freshId("exp", doc.experience);
  const jobs = doc.experience.filter((e) => [e.role, e.company, ...e.bullets].some(hasText));
  const year = lastYear(job.period);
  const after = jobs.findIndex((e) => lastYear(e.period) < year);
  const at = after === -1 ? jobs.length : after;
  return { doc: { ...doc, experience: [...jobs.slice(0, at), { ...job, id }, ...jobs.slice(at)] }, id };
}
