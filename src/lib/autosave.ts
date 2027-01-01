import { z } from "zod";
import {
  ChangeLevelSchema,
  HiddenPartSchema,
  JobOfferSchema,
  LanguageSchema,
  ResumeDocumentSchema,
  SAMPLE_RESUMES,
  TemplateIdSchema,
  type ResumeDocument,
} from "./schema";
import { AnswersSchema, NO_ANSWERS } from "./answers";
import { blankResume } from "./edit-resume";
import { ACCENT_PATTERN } from "./templates";

export const AUTOSAVE_KEY = "zeta_cv_autosave_v1";

export function newCvId(): string {
  return `cv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const STEPS = ["start", "details", "job", "design", "done"] as const;
export type Step = (typeof STEPS)[number];

/** What the AI made of a CV. Older versions of the app saved only the first four. */
export const ImprovementSchema = z.object({
  before: ResumeDocumentSchema,
  /** As the AI left it, to tell the user's later edits apart. */
  after: ResumeDocumentSchema,
  missing: z.array(z.string()),
  level: ChangeLevelSchema,
  /** Left out for this job, and not put back by the user. */
  hidden: z.array(HiddenPartSchema).catch([]),
  /** What the job post asks for, for the score. */
  offer: JobOfferSchema.nullable().catch(null),
  /** The job post it was made for. */
  post: z.string().catch(""),
});
export type Improvement = z.infer<typeof ImprovementSchema>;

/** Only the résumé has to be valid. Any other damaged field falls back to its default. */
const AutosaveSchema = z.object({
  doc: ResumeDocumentSchema,
  /** Which of "My CVs" this is, so leaving it updates that CV instead of adding a copy. */
  cvId: z.string().min(1).catch(newCvId),
  step: z.enum(STEPS).catch("start"),
  template: TemplateIdSchema.catch("classic"),
  accent: z.string().regex(ACCENT_PATTERN).nullable().catch(null),
  pageMode: z.enum(["single", "multi"]).catch("single"),
  sourceText: z.string().catch(""),
  jobDescription: z.string().catch(""),
  /** Language the improved CV is written in, once the user has chosen one. */
  jobLanguage: LanguageSchema.nullable().catch(null),
  /** Null until the user picks an option. Until then the app uses the one it recommends. */
  chosenLevel: ChangeLevelSchema.nullable().catch(null),
  overrides: z
    .object({ fontScale: z.number(), density: z.number(), marginMm: z.number() })
    .catch({ fontScale: 1, density: 0.5, marginMm: 12 }),
  useManualLayout: z.boolean().catch(false),
  photoSource: z
    .object({
      raw: z.string(),
      crop: z.object({ zoom: z.number(), offsetX: z.number(), offsetY: z.number() }),
    })
    .nullable()
    .catch(null),
  improvement: ImprovementSchema.nullable().catch(null),
  /** What somebody has told Karim so far, for a CV that is not made yet. */
  answers: AnswersSchema.catch(NO_ANSWERS),
  /** What somebody did not want to improve now, by CV. */
  putOff: z.array(z.string()).catch([]),
});

export type AutosaveState = z.infer<typeof AutosaveSchema>;
export type AutosaveResult = "saved" | "saved-without-photo" | "failed";

type AutosaveStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function withoutPhoto(doc: ResumeDocument): ResumeDocument {
  return { ...doc, basics: { ...doc.basics, photoDataUrl: undefined } };
}

/** True while the résumé is still the example person, in any language. */
export function isUntouchedSample(doc: ResumeDocument): boolean {
  return JSON.stringify(withoutPhoto(doc)) === JSON.stringify(SAMPLE_RESUMES[doc.language]);
}

/** The live résumé holds the photo, so an improvement is kept without it. */
export const lightImprovement = (improvement: Improvement | null): Improvement | null =>
  improvement && {
    ...improvement,
    before: withoutPhoto(improvement.before),
    after: withoutPhoto(improvement.after),
  };

/** The live résumé already holds the photo, so the earlier versions don't need their own copy. */
export function serializeAutosave(state: AutosaveState): string {
  return JSON.stringify({ ...state, improvement: lightImprovement(state.improvement) });
}

export function parseAutosave(raw: string | null): AutosaveState | null {
  if (!raw) return null;
  try {
    const parsed = AutosaveSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const { doc } = parsed.data;
    // The app used to open on an example person. That was never the user's own CV.
    return isUntouchedSample(doc)
      ? { ...parsed.data, doc: blankResume(doc.language, doc.basics.photoDataUrl) }
      : parsed.data;
  } catch {
    return null;
  }
}

export function loadAutosave(store: AutosaveStore): AutosaveState | null {
  try {
    return parseAutosave(store.getItem(AUTOSAVE_KEY));
  } catch {
    return null;
  }
}

/** Browsers cap this storage, so when it is full, give up the least important data first. */
export function writeAutosave(store: AutosaveStore, state: AutosaveState): AutosaveResult {
  const noOriginal = { ...state, photoSource: null };
  const noEarlier = { ...noOriginal, improvement: null };
  const hasPhoto = Boolean(state.doc.basics.photoDataUrl);
  const attempts: [AutosaveState, AutosaveResult][] = [
    [state, "saved"],
    [noOriginal, "saved"],
    [noEarlier, "saved"],
    [
      { ...noEarlier, doc: withoutPhoto(state.doc) },
      hasPhoto ? "saved-without-photo" : "saved",
    ],
  ];
  for (const [attempt, result] of attempts) {
    try {
      store.setItem(AUTOSAVE_KEY, serializeAutosave(attempt));
      return result;
    } catch {
      // Storage is full or blocked: try a smaller version.
    }
  }
  return "failed";
}

export function clearAutosave(store: AutosaveStore): void {
  try {
    store.removeItem(AUTOSAVE_KEY);
  } catch {
    // Storage is blocked, so there is nothing to clear.
  }
}
