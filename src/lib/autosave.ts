import { z } from "zod";
import {
  LanguageSchema,
  ResumeDocumentSchema,
  SAMPLE_RESUMES,
  TemplateIdSchema,
  type ResumeDocument,
} from "./schema";
import { ACCENT_PATTERN } from "./templates";

export const AUTOSAVE_KEY = "zeta_cv_autosave_v1";

const ProviderSchema = z.enum(["gemini", "groq"]);

const CandidateSchema = z.object({
  provider: ProviderSchema,
  model: z.string(),
  ok: z.boolean(),
  document: ResumeDocumentSchema.optional(),
  latencyMs: z.number(),
  error: z.string().optional(),
  rateLimited: z.boolean().optional(),
  ats: z
    .object({
      score: z.number(),
      matched: z.array(z.string()),
      missing: z.array(z.string()),
    })
    .optional(),
  flaggedClaims: z.number().optional(),
});

/** Only the résumé has to be valid. Any other damaged field falls back to its default. */
const AutosaveSchema = z.object({
  doc: ResumeDocumentSchema,
  template: TemplateIdSchema.catch("classic"),
  accent: z.string().regex(ACCENT_PATTERN).nullable().catch(null),
  languageOverride: z.union([z.literal("auto"), LanguageSchema]).catch("auto"),
  pageMode: z.enum(["single", "multi"]).catch("single"),
  sourceText: z.string().catch(""),
  jobDescription: z.string().catch(""),
  embellishmentLevel: z.number().min(0).max(10).catch(2),
  aiMode: z.enum(["compare", "auto"]).catch("compare"),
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
  candidates: z.array(CandidateSchema).catch([]),
  activeProvider: ProviderSchema.nullable().catch(null),
  votedProvider: ProviderSchema.nullable().catch(null),
});

export type AutosaveState = z.infer<typeof AutosaveSchema>;
export type AutosaveResult = "saved" | "saved-without-photo" | "failed";

type AutosaveStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function withoutPhoto(doc: ResumeDocument): ResumeDocument {
  return { ...doc, basics: { ...doc.basics, photoDataUrl: undefined } };
}

/** True while the résumé is still the example person, in any language. */
export function isUntouchedSample(doc: ResumeDocument): boolean {
  return JSON.stringify(withoutPhoto(doc)) === JSON.stringify(SAMPLE_RESUMES[doc.language]);
}

/** The live résumé already holds the photo, so the AI versions don't need their own copies. */
export function serializeAutosave(state: AutosaveState): string {
  return JSON.stringify({
    ...state,
    candidates: state.candidates.map((c) =>
      c.document ? { ...c, document: withoutPhoto(c.document) } : c
    ),
  });
}

export function parseAutosave(raw: string | null): AutosaveState | null {
  if (!raw) return null;
  try {
    const parsed = AutosaveSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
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
  const noCandidates = { ...noOriginal, candidates: [], activeProvider: null, votedProvider: null };
  const hasPhoto = Boolean(state.doc.basics.photoDataUrl);
  const attempts: [AutosaveState, AutosaveResult][] = [
    [state, "saved"],
    [noOriginal, "saved"],
    [noCandidates, "saved"],
    [
      { ...noCandidates, doc: withoutPhoto(state.doc) },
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
