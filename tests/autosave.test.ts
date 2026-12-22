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
    languageOverride: "fr",
    pageMode: "multi",
    sourceText: "Mon parcours",
    jobDescription: "Offre",
    embellishmentLevel: 4,
    aiMode: "auto",
    overrides: { fontScale: 1.1, density: 0.2, marginMm: 14 },
    useManualLayout: true,
    photoSource: { raw: RAW, crop: { zoom: 1.6, offsetX: 0.1, offsetY: -0.4 } },
    candidates: [
      { provider: "gemini", model: "m", ok: true, latencyMs: 5, document: structuredClone(doc) },
      { provider: "groq", model: "m", ok: false, latencyMs: 5, error: "busy" },
    ],
    activeProvider: "gemini",
    votedProvider: null,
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
    expect(back.candidates[0].document?.basics.photoDataUrl).toBeUndefined();
    back.candidates[0].document!.basics.photoDataUrl = PHOTO;
    expect(back).toEqual(state);
    clearAutosave(store);
    expect(loadAutosave(store)).toBeNull();
  });

  it("drops the original photo, then AI versions, then the photo when space runs out", () => {
    const state = makeState();
    const full = serializeAutosave(state).length;

    const a = makeStore(full - 1);
    expect(writeAutosave(a, state)).toBe("saved");
    expect(loadAutosave(a)).toMatchObject({ photoSource: null, activeProvider: "gemini" });

    const b = makeStore(full - RAW.length - 200);
    expect(writeAutosave(b, state)).toBe("saved");
    expect(loadAutosave(b)).toMatchObject({ candidates: [], activeProvider: null });
    expect(loadAutosave(b)?.doc.basics.photoDataUrl).toBe(PHOTO);

    const textOnly = serializeAutosave({
      ...state,
      doc: { ...state.doc, basics: { ...state.doc.basics, photoDataUrl: undefined } },
      photoSource: null,
      candidates: [],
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
      candidates: "x",
    };
    expect(parseAutosave(JSON.stringify(damaged))).toMatchObject({
      template: "classic",
      accent: null,
      candidates: [],
      sourceText: "Mon parcours",
    });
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
