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
