import { hasText, withoutBlanks } from "./edit-resume";
import type { ResumeDocument } from "./schema";

/** The CV as plain text, so the AI works from what the user has now and not from an old upload. */
export function resumeToText(input: ResumeDocument): string {
  const doc = withoutBlanks(input);
  const { basics } = doc;
  const line = (label: string, value: string) => (hasText(value) ? [`${label}: ${value}`] : []);
  const block = (title: string, lines: string[]) => (lines.length ? [`\n${title}`, ...lines] : []);

  return [
    ...line("Name", basics.name),
    ...line("Headline", basics.headline),
    ...line("Location", basics.location),
    ...line("Phone", basics.phone),
    ...line("Email", basics.email),
    ...basics.links.flatMap((link) => line("Link", link)),
    ...block("SUMMARY", hasText(doc.summary) ? [doc.summary] : []),
    ...block(
      "EXPERIENCE",
      doc.experience.flatMap((e) => [
        ...line("Role", e.role),
        ...line("Company", e.company),
        ...line("Place", e.location),
        ...line("Dates", e.period),
        ...e.bullets.map((b) => `* ${b}`),
        "",
      ])
    ),
    ...block(
      "PROJECTS",
      doc.projects.flatMap((p) => [
        ...line("Project", p.name),
        ...line("Context", p.meta),
        ...line("Description", p.description),
        "",
      ])
    ),
    ...block(
      "EDUCATION",
      doc.education.flatMap((e) => [
        ...line("Degree", e.degree),
        ...line("School", e.school),
        ...line("Place", e.location),
        ...line("Dates", e.period),
        ...line("Details", e.details),
        "",
      ])
    ),
    ...block(
      "SKILLS",
      doc.skills.map((s) => [s.group, s.items.join(", ")].filter(hasText).join(": "))
    ),
    ...block("LANGUAGES", doc.languages),
    ...block("CERTIFICATIONS", doc.certifications),
  ]
    .join("\n")
    .trim();
}

/**
 * Turns the AI's answer into the CV to show. Contact details are facts, so they are never taken
 * from the AI, and it knows nothing about the photo or the order the user gave the sections.
 */
export function mergeImproved(before: ResumeDocument, next: ResumeDocument): ResumeDocument {
  const translated = before.language !== next.language;
  const keep = (mine: string, theirs: string) => (translated && hasText(theirs) ? theirs : mine);
  return {
    ...next,
    basics: {
      ...before.basics,
      name: keep(before.basics.name, next.basics.name),
      location: keep(before.basics.location, next.basics.location),
      headline: hasText(next.basics.headline) ? next.basics.headline : before.basics.headline,
    },
    sectionOrder: before.sectionOrder,
    openBlanks: before.openBlanks,
  };
}

/** True when the AI's version has fewer entries than the CV it was given. */
export function lostEntries(before: ResumeDocument, next: ResumeDocument): boolean {
  const a = withoutBlanks(before);
  const b = withoutBlanks(next);
  return (["experience", "education", "projects", "languages", "certifications"] as const).some(
    (key) => b[key].length < a[key].length
  );
}
