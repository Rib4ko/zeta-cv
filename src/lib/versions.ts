import { withoutBlanks } from "./edit-resume";
import { putBack } from "./offer-edits";
import type { HiddenPart, ResumeDocument } from "./schema";

/** The CV before the AI changed it, and as the AI left it. */
interface Change {
  before: ResumeDocument;
  after: ResumeDocument;
  /** Left out of `after`, and not put back by the user. */
  hidden?: HiddenPart[];
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Each part the user has not touched since `after`, as it was in `before`. */
function untouched<T extends object>(before: T, after: T, now: T): T {
  const parts = (Object.keys(now) as (keyof T)[]).map((key) => [
    key,
    same(after[key], now[key]) ? before[key] : now[key],
  ]);
  return Object.fromEntries(parts);
}

/**
 * The CV to start another version from: the user's own text, not what the AI made of it, together
 * with everything the user changed since. Otherwise each version would drift further from the truth.
 */
export function ownText({ before, after, hidden = [] }: Change, now: ResumeDocument): ResumeDocument {
  const photo = now.basics.photoDataUrl;
  const bare = (doc: ResumeDocument): ResumeDocument => ({
    ...doc,
    basics: { ...doc.basics, photoDataUrl: undefined },
    aiChanges: [],
  });
  const withPhoto = (doc: ResumeDocument): ResumeDocument => ({
    ...doc,
    basics: { ...doc.basics, photoDataUrl: photo },
  });
  if (same(bare(after), bare(now))) return withPhoto(bare(before));
  // Edits in one language can't be mixed with a text in another.
  if (before.language !== now.language) return withPhoto(hidden.reduce((doc, part) => putBack(doc, part), bare(now)));

  const [mine, theirs, current] = [bare(withoutBlanks(before)), bare(after), bare(now)];
  const entries = <T extends { id: string }>(from: T[], to: T[], list: T[]): T[] =>
    list.map((entry) => {
      const [a, b] = [from, to].map((all) => all.find((e) => e.id === entry.id));
      return a && b ? untouched(a, b, entry) : entry;
    });
  // Where the user changed something, the hidden parts are missing from what they see.
  const mentioned = (id: string) => current.experience.some((e) => e.id === id);
  const restore = (doc: ResumeDocument) =>
    hidden
      .filter((part) => {
        if (part.section === "projects") return true;
        if (part.section === "skills") return !same(theirs.skills, current.skills);
        const [then, now] = [theirs, current].map((d) =>
          part.section === "experience"
            ? d.experience.find((e) => e.id === part.id)?.bullets
            : d.education.find((e) => e.id === part.id)?.details
        );
        return (part.section !== "experience" || mentioned(part.id)) && !same(then, now);
      })
      .reduce((next, part) => putBack(next, part, "own"), doc);
  return withPhoto(restore({
    ...untouched(mine, theirs, current),
    basics: untouched(mine.basics, theirs.basics, current.basics),
    experience: entries(mine.experience, theirs.experience, current.experience),
    projects: entries(mine.projects, theirs.projects, current.projects),
    education: entries(mine.education, theirs.education, current.education),
  }));
}
