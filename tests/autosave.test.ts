import { NO_ANSWERS } from "@/lib/answers";
import { describe, it, expect } from "vitest";
import {
  AUTOSAVE_KEY,
  clearAutosave,
  isUntouchedSample,
  loadAutosave,
  parseAutosave,
  serializeAutosave,
  writeAutosave,
  type AutosaveState,
} from "@/lib/autosave";
import { isBlankResume } from "@/lib/edit-resume";
import { SAMPLE_RESUMES } from "@/lib/schema";

const PHOTO = `data:image/jpeg;base64,${"a".repeat(2000)}`;
const RAW = `data:image/jpeg;base64,${"b".repeat(20000)}`;

function makeState(): AutosaveState {
  const doc = structuredClone(SAMPLE_RESUMES.fr);
  doc.basics.name = "Salma Idrissi";
  doc.basics.photoDataUrl = PHOTO;
  return {
    doc,
    template: "agadir",
    accent: "#9D2449",
    cvId: "cv-1",
    step: "design",
    pageMode: "multi",
    sourceText: "Mon parcours",
    jobDescription: "Offre",
    jobLanguage: "fr",
    chosenLevel: 5,
    overrides: { fontScale: 1.1, density: 0.2, marginMm: 14 },
    useManualLayout: true,
    photoSource: { raw: RAW, crop: { zoom: 1.6, offsetX: 0.1, offsetY: -0.4 } },
    improvement: { before: structuredClone(doc), after: structuredClone(doc), missing: ["SAP"], level: 5, hidden: [], offer: null, post: "Offre" },
    answers: { ...NO_ANSWERS, trade: "sales", form: 1, story: "khdemt 3amayn f 7anout", languages: [{ id: "arabic", level: null }] },
    putOff: ["cv-1|phone"],
  };
}

/** Behaves like localStorage with room for `limit` characters. */
function makeStore(limit = Infinity) {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > limit) throw new Error("QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  };
}

describe("autosave", () => {
  it("brings everything back, keeping the photo only once", () => {
    const store = makeStore();
    const state = makeState();
    expect(writeAutosave(store, state)).toBe("saved");
    const back = loadAutosave(store)!;
    expect(back.improvement?.before.basics.photoDataUrl).toBeUndefined();
    expect(back.improvement?.after.basics.photoDataUrl).toBeUndefined();
    back.improvement!.before.basics.photoDataUrl = PHOTO;
    back.improvement!.after.basics.photoDataUrl = PHOTO;
    expect(back).toEqual(state);
    clearAutosave(store);
    expect(loadAutosave(store)).toBeNull();
  });

  it("drops the original photo, then the earlier version, then the photo when space runs out", () => {
    const state = makeState();
    const full = serializeAutosave(state).length;

    const a = makeStore(full - 1);
    expect(writeAutosave(a, state)).toBe("saved");
    expect(loadAutosave(a)).toMatchObject({ photoSource: null, improvement: { level: 5 } });

    const b = makeStore(full - RAW.length - 200);
    expect(writeAutosave(b, state)).toBe("saved");
    expect(loadAutosave(b)).toMatchObject({ improvement: null });
    expect(loadAutosave(b)?.doc.basics.photoDataUrl).toBe(PHOTO);

    const textOnly = serializeAutosave({
      ...state,
      doc: { ...state.doc, basics: { ...state.doc.basics, photoDataUrl: undefined } },
      photoSource: null,
      improvement: null,
    }).length;
    const c = makeStore(textOnly + 100);
    expect(writeAutosave(c, state)).toBe("saved-without-photo");
    expect(loadAutosave(c)?.doc.basics.name).toBe("Salma Idrissi");
  });

  it("keeps the previous save when nothing fits", () => {
    const store = makeStore(10);
    store.setItem(AUTOSAVE_KEY, "old");
    expect(writeAutosave(store, makeState())).toBe("failed");
    expect(store.getItem(AUTOSAVE_KEY)).toBe("old");
  });

  it("ignores unreadable saves and repairs damaged settings", () => {
    expect(parseAutosave(null)).toBeNull();
    expect(parseAutosave("{oops")).toBeNull();
    expect(parseAutosave(JSON.stringify({ doc: { language: "fr" } }))).toBeNull();
    const damaged = {
      ...makeState(),
      template: "gone",
      accent: "red;}body{display:none",
      improvement: "x",
    };
    expect(parseAutosave(JSON.stringify(damaged))).toMatchObject({
      template: "classic",
      accent: null,
      improvement: null,
      sourceText: "Mon parcours",
    });
  });
});

describe("saves from before the guided steps", () => {
  const old = {
    doc: { ...structuredClone(SAMPLE_RESUMES.fr), summary: "Mon profil" },
    template: "rabat",
    languageOverride: "auto",
    embellishmentLevel: 9,
    aiMode: "compare",
    candidates: [{ provider: "gemini" }],
    activeProvider: "gemini",
  };

  it("still open, and let the app recommend an option", () => {
    expect(parseAutosave(JSON.stringify(old))).toMatchObject({
      doc: { summary: "Mon profil" },
      template: "rabat",
      step: "start",
      chosenLevel: null,
      improvement: null,
    });
  });

  it("start empty when they only held the example person", () => {
    const saved = parseAutosave(JSON.stringify({ ...old, doc: SAMPLE_RESUMES.ar }))!;
    expect(isBlankResume(saved.doc)).toBe(true);
    expect(saved.doc.language).toBe("ar");
  });
});

describe("isUntouchedSample", () => {
  it.each(["en", "fr", "ar"] as const)("recognises the %s example, with or without a photo", (l) => {
    const doc = structuredClone(SAMPLE_RESUMES[l]);
    expect(isUntouchedSample(doc)).toBe(true);
    doc.basics.photoDataUrl = PHOTO;
    expect(isUntouchedSample(doc)).toBe(true);
    doc.basics.name = "Salma";
    expect(isUntouchedSample(doc)).toBe(false);
  });
});
