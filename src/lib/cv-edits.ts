import { STRENGTHS } from "./answers";
import { freshId, hasText, pathKey, removeNode, withoutBlanks } from "./edit-resume";
import { addJob, addSkill, lastYear } from "./offer-edits";
import type { EducationItem, ExperienceItem, ResumeDocument } from "./schema";
import { plain } from "./utils";

/** Long enough to tell about a job, and too short for a whole CV. */
export const MAX_MESSAGE = 500;

/** One part of the CV that can be changed or taken away by itself. */
export type Spot =
  | { section: "headline" }
  | { section: "summary" }
  | { section: "city" }
  | { section: "experience"; index: number; bullet?: number }
  | { section: "education" | "projects"; index: number }
  | { section: "skills"; index: number; item: number }
  | { section: "languages" | "certifications"; index: number };

export const JOB_FIELDS = ["role", "company", "location", "period"] as const;
export const STUDY_FIELDS = ["degree", "school", "location", "period", "details"] as const;
export const PROJECT_FIELDS = ["name", "meta", "description"] as const;
export type SpotField = (typeof JOB_FIELDS)[number] | (typeof STUDY_FIELDS)[number] | (typeof PROJECT_FIELDS)[number];
export type ContactField = "name" | "phone" | "email" | "link";

/** One thing somebody asked Karim to do, checked and ready to be done. */
export type CvEdit =
  | { do: "job"; job: Omit<ExperienceItem, "id"> }
  /** `job` is the id of an experience. Null when they have several and did not say which. */
  | { do: "line"; job: string | null; text: string }
  | { do: "study"; study: Omit<EducationItem, "id"> }
  | { do: "skill" | "language" | "certificate"; text: string }
  | { do: "set"; spot: Spot; field?: SpotField; text: string }
  | { do: "remove"; spot: Spot }
  | { do: "contact"; field: ContactField; text: string };

/** What was done, for Karim to say. In the language of the CV, so the app keeps it apart from its own words. */
export interface Done {
  how: "added" | "changed" | "removed";
  text: string;
  was?: string;
}

/** For the AI: what was done for an earlier message. */
export const didSo = (done: Done[]) =>
  done.map(({ how, text, was }) => `${how}: ${was ? `${was} -> ` : ""}${text}`).join("; ") || "nothing";

/** The CV without anything that says whose it is. */
export const withoutPerson = (doc: ResumeDocument): ResumeDocument => ({
  ...doc,
  basics: { ...doc.basics, name: "", phone: "", email: "", links: [], photoDataUrl: undefined },
  aiChanges: [],
});

/** Short names for the parts of the CV, such as J1 for the first job and J1.2 for its second line. */
export function spotsOf(doc: ResumeDocument): { id: string; spot: Spot }[] {
  let skill = 0;
  return [
    { id: "HEADLINE", spot: { section: "headline" } },
    { id: "SUMMARY", spot: { section: "summary" } },
    { id: "CITY", spot: { section: "city" } },
    ...doc.experience.flatMap((e, index): { id: string; spot: Spot }[] => [
      { id: `J${index + 1}`, spot: { section: "experience", index } },
      ...e.bullets.map((_, bullet) => ({ id: `J${index + 1}.${bullet + 1}`, spot: { section: "experience" as const, index, bullet } })),
    ]),
    ...doc.education.map((_, index) => ({ id: `S${index + 1}`, spot: { section: "education" as const, index } })),
    ...doc.projects.map((_, index) => ({ id: `P${index + 1}`, spot: { section: "projects" as const, index } })),
    ...doc.skills.flatMap((g, index) =>
      g.items.map((_, item) => ({ id: `K${(skill += 1)}`, spot: { section: "skills" as const, index, item } }))
    ),
    ...doc.languages.map((_, index) => ({ id: `L${index + 1}`, spot: { section: "languages" as const, index } })),
    ...doc.certifications.map((_, index) => ({ id: `C${index + 1}`, spot: { section: "certifications" as const, index } })),
  ];
}

const together = (...parts: string[]) => parts.filter(hasText).join(" · ");

/** A part of the CV in one line. */
export function textAt(doc: ResumeDocument, spot: Spot, field?: SpotField): string {
  switch (spot.section) {
    case "headline": return doc.basics.headline;
    case "summary": return doc.summary;
    case "city": return doc.basics.location;
    case "experience": {
      const job = doc.experience[spot.index];
      if (spot.bullet !== undefined) return job?.bullets[spot.bullet] ?? "";
      if (!job) return "";
      return field ? String(job[field as (typeof JOB_FIELDS)[number]] ?? "") : together(job.role, job.company, job.location, job.period);
    }
    case "education": {
      const study = doc.education[spot.index];
      if (!study) return "";
      return field ? String(study[field as (typeof STUDY_FIELDS)[number]] ?? "") : together(study.degree, study.school, study.location, study.period);
    }
    case "projects": {
      const project = doc.projects[spot.index];
      if (!project) return "";
      return field ? String(project[field as (typeof PROJECT_FIELDS)[number]] ?? "") : project.name || project.description;
    }
    case "skills": return doc.skills[spot.index]?.items[spot.item] ?? "";
    default: return doc[spot.section][spot.index] ?? "";
  }
}

/** The CV as the AI reads it: every part under its short name. No name, phone number, e-mail, link or photo. */
export function cvWithNames(doc: ResumeDocument): string {
  const has = (spot: Spot) => hasText(textAt(doc, spot));
  const row = ({ id, spot }: { id: string; spot: Spot }): string[] => {
    const isLine = spot.section === "experience" && spot.bullet !== undefined;
    if (spot.section === "experience" && !isLine) {
      const { role, company, location, period, bullets } = doc.experience[spot.index];
      if (!has(spot) && !bullets.some(hasText)) return [];
      return [`${id} JOB role: ${role || "-"} | company: ${company || "-"} | location: ${location || "-"} | period: ${period || "-"}`];
    }
    if (!has(spot) && !["headline", "summary", "city"].includes(spot.section)) return [];
    if (spot.section === "education") {
      const { degree, school, location, period, details } = doc.education[spot.index];
      return [`${id} STUDIES degree: ${degree || "-"} | school: ${school || "-"} | location: ${location || "-"} | period: ${period || "-"} | details: ${details || "-"}`];
    }
    if (spot.section === "projects") {
      const { name, meta, description } = doc.projects[spot.index];
      return [`${id} PROJECT name: ${name || "-"} | meta: ${meta || "-"} | description: ${description || "-"}`];
    }
    const label = { experience: "", skills: " SKILL", languages: " LANGUAGE", certifications: " CERTIFICATE", headline: "", summary: "", city: "" }[spot.section];
    return [`${isLine ? "  " : ""}${id}${label}: ${textAt(doc, spot) || "none"}`];
  };
  return spotsOf(doc).flatMap(row).join("\n");
}

/** Later things first, so taking one away never moves the next. */
const fromTheEnd = (a: Spot, b: Spot) => {
  const at = (s: Spot) => ("index" in s ? s.index * 1000 : 0) + ("bullet" in s && s.bullet !== undefined ? s.bullet : "item" in s ? s.item : 999);
  return at(b) - at(a);
};

function removeSpot(doc: ResumeDocument, spot: Spot): ResumeDocument {
  switch (spot.section) {
    case "headline": return { ...doc, basics: { ...doc.basics, headline: "" } };
    case "city": return { ...doc, basics: { ...doc.basics, location: "" } };
    case "skills": {
      const skills = doc.skills.map((g, i) => (i === spot.index ? { ...g, items: g.items.filter((_, k) => k !== spot.item) } : g));
      return { ...doc, skills: skills.filter((g) => g.items.length) };
    }
    default: return removeNode(doc, spot);
  }
}

function setSpot(doc: ResumeDocument, spot: Spot, field: SpotField | undefined, text: string): ResumeDocument {
  const at = <T,>(list: T[], index: number, change: (item: T) => T) => list.map((item, i) => (i === index ? change(item) : item));
  switch (spot.section) {
    case "headline": return { ...doc, basics: { ...doc.basics, headline: text } };
    case "city": return { ...doc, basics: { ...doc.basics, location: text } };
    case "summary": return { ...doc, summary: text };
    case "experience":
      return {
        ...doc,
        experience: at(doc.experience, spot.index, (e) =>
          spot.bullet === undefined ? { ...e, [field ?? "role"]: text } : { ...e, bullets: at(e.bullets, spot.bullet, () => text) }
        ),
      };
    case "education": return { ...doc, education: at(doc.education, spot.index, (e) => ({ ...e, [field ?? "degree"]: text })) };
    case "projects": return { ...doc, projects: at(doc.projects, spot.index, (p) => ({ ...p, [field ?? "name"]: text })) };
    case "skills":
      return { ...doc, skills: at(doc.skills, spot.index, (g) => ({ ...g, items: at(g.items, spot.item, () => text) })) };
    default: return { ...doc, [spot.section]: at(doc[spot.section], spot.index, () => text) };
  }
}

/** The jobs somebody can choose from when they did not say which one they mean. */
export const jobsToChoose = (doc: ResumeDocument) =>
  doc.experience.filter((e) => hasText(e.role) || hasText(e.company)).map((e) => ({ id: e.id, text: e.role || e.company, where: e.role ? e.company : "" }));

const isThere = (list: string[], text: string) => list.some((x) => plain(x) === plain(text));

/**
 * Makes the changes, and nothing else. `marks` are the parts of the new CV to show in yellow, as in
 * `data-node`, or "name", "headline" and "contact" for the parts of its top.
 */
export function applyEdits(doc: ResumeDocument, edits: CvEdit[]): { doc: ResumeDocument; done: Done[]; marks: string[]; jobs: string[] } {
  const done: Done[] = [];
  const jobs: string[] = [];
  /** Read at the end, when everything is in its place. */
  const marks: ((final: ResumeDocument) => string)[] = [];
  const jobAt = (id: string, bullet?: string) => (final: ResumeDocument) => {
    const index = final.experience.findIndex((e) => e.id === id);
    const line = bullet === undefined ? -1 : final.experience[index]?.bullets.indexOf(bullet) ?? -1;
    return index === -1 ? "" : pathKey({ section: "experience", index, bullet: line === -1 ? undefined : line });
  };
  const indexIn = (section: "education" | "projects", id: string) => (final: ResumeDocument) => {
    const index = final[section].findIndex((e) => e.id === id);
    return index === -1 ? "" : pathKey({ section, index });
  };
  const listed = (section: "languages" | "certifications", text: string) => (final: ResumeDocument) => {
    const index = final[section].indexOf(text);
    return index === -1 ? "" : pathKey({ section, index });
  };
  const skillAt = (text: string) => (final: ResumeDocument) => {
    const index = final.skills.findIndex((g) => g.items.includes(text));
    return index === -1 ? "" : pathKey({ section: "skills", index });
  };
  const markOf = (now: ResumeDocument, spot: Spot, text: string): ((final: ResumeDocument) => string) => {
    switch (spot.section) {
      case "experience": return jobAt(now.experience[spot.index].id, spot.bullet === undefined ? undefined : text);
      case "education":
      case "projects": return indexIn(spot.section, now[spot.section][spot.index].id);
      case "skills": return skillAt(text);
      case "languages":
      case "certifications": return listed(spot.section, text);
      default: return () => (spot.section === "city" ? "contact" : spot.section);
    }
  };

  let next = doc;
  // Everything points at the CV as it was. So first what keeps its place, then what goes, then what is new.
  for (const edit of edits) {
    if (edit.do !== "set") continue;
    const was = textAt(next, edit.spot, edit.field);
    if (was === edit.text) continue;
    next = setSpot(next, edit.spot, edit.field, edit.text);
    marks.push(markOf(next, edit.spot, edit.text));
    done.push(!hasText(edit.text) ? { how: "removed", text: was } : hasText(was) ? { how: "changed", text: edit.text, was } : { how: "added", text: edit.text });
  }
  const going = edits.flatMap((edit) => (edit.do === "remove" ? [edit.spot] : []));
  const wholeJobs = going.flatMap((s) => (s.section === "experience" && s.bullet === undefined ? [s.index] : []));
  const needed = going.filter((s) => !(s.section === "experience" && s.bullet !== undefined && wholeJobs.includes(s.index)));
  for (const spot of needed) done.push({ how: "removed", text: textAt(next, spot) });
  for (const spot of [...needed].sort(fromTheEnd)) next = removeSpot(next, spot);

  for (const edit of edits) {
    switch (edit.do) {
      case "job": {
        const added = addJob(next, { ...edit.job, bullets: edit.job.bullets.filter(hasText) });
        next = added.doc;
        jobs.push(added.id);
        marks.push(jobAt(added.id));
        done.push({ how: "added", text: together(edit.job.role, edit.job.company, edit.job.location, edit.job.period) });
        edit.job.bullets.filter(hasText).forEach((text) => done.push({ how: "added", text }));
        break;
      }
      case "line": {
        const job = next.experience.find((e) => e.id === edit.job);
        if (!job || isThere(job.bullets, edit.text)) break;
        next = { ...next, experience: next.experience.map((e) => (e === job ? { ...e, bullets: [...e.bullets.filter(hasText), edit.text] } : e)) };
        marks.push(jobAt(job.id, edit.text));
        done.push({ how: "added", text: edit.text });
        break;
      }
      case "study": {
        const id = freshId("edu", next.education);
        const year = lastYear(edit.study.period);
        const studies = withoutBlanks(next).education;
        // Without a year it is often something they forgot, and goes last.
        const after = year ? studies.findIndex((e) => lastYear(e.period) <= year) : -1;
        const at = after === -1 ? studies.length : after;
        next = { ...next, education: [...studies.slice(0, at), { ...edit.study, id }, ...studies.slice(at)] };
        marks.push(indexIn("education", id));
        done.push({ how: "added", text: together(edit.study.degree, edit.study.school, edit.study.location, edit.study.period) });
        break;
      }
      case "skill": {
        if (isThere(next.skills.flatMap((g) => g.items), edit.text)) break;
        const skills = withoutBlanks(next).skills;
        next = addSkill({ ...next, skills: skills.length ? skills : [{ group: STRENGTHS[next.language], items: [] }] }, edit.text);
        marks.push(skillAt(edit.text));
        done.push({ how: "added", text: edit.text });
        break;
      }
      case "language":
      case "certificate": {
        const section = edit.do === "language" ? "languages" : "certifications";
        if (isThere(next[section], edit.text)) break;
        next = { ...next, [section]: [...next[section].filter(hasText), edit.text] };
        marks.push(listed(section, edit.text));
        done.push({ how: "added", text: edit.text });
        break;
      }
      case "contact": {
        const { basics } = next;
        if (edit.field === "link") {
          if (basics.links.includes(edit.text)) break;
          next = { ...next, basics: { ...basics, links: [...basics.links.filter(hasText), edit.text] } };
          done.push({ how: "added", text: edit.text });
        } else {
          const was = basics[edit.field];
          if (was === edit.text) break;
          next = { ...next, basics: { ...basics, [edit.field]: edit.text } };
          done.push(hasText(was) ? { how: "changed", text: edit.text, was } : { how: "added", text: edit.text });
        }
        marks.push(() => (edit.field === "name" ? "name" : "contact"));
        break;
      }
    }
  }
  return { doc: next, done, marks: [...new Set(marks.map((find) => find(next)).filter(Boolean))], jobs };
}
