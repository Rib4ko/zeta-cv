import { withoutBlanks } from "./edit-resume";
import type { ResumeDocument } from "./schema";

/** The CV before the AI changed it, and as the AI left it. */
interface Change {
  before: ResumeDocument;
  after: ResumeDocument;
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
export function ownText({ before, after }: Change, now: ResumeDocument): ResumeDocument {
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
  if (before.language !== now.language) return withPhoto(bare(now));

  const [mine, theirs, current] = [bare(withoutBlanks(before)), bare(after), bare(now)];
  const entries = <T extends { id: string }>(from: T[], to: T[], list: T[]): T[] =>
    list.map((entry) => {
      const [a, b] = [from, to].map((all) => all.find((e) => e.id === entry.id));
      return a && b ? untouched(a, b, entry) : entry;
    });
  return withPhoto({
    ...untouched(mine, theirs, current),
    basics: untouched(mine.basics, theirs.basics, current.basics),
    experience: entries(mine.experience, theirs.experience, current.experience),
    projects: entries(mine.projects, theirs.projects, current.projects),
    education: entries(mine.education, theirs.education, current.education),
  });
}
