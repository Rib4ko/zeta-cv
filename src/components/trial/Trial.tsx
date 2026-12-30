"use client";

import React, { useEffect, useState } from "react";
import { CvApp } from "@/components/CvApp";
import { AUTOSAVE_KEY, loadAutosave, newCvId, serializeAutosave, writeAutosave, type AutosaveState } from "@/lib/autosave";
import { isBlankResume } from "@/lib/edit-resume";
import { useI18n } from "@/lib/i18n/context";
import { EXAMPLE_CV, EXAMPLE_POST, exampleAnswer } from "@/lib/trial/example";
import { browserStore, TrialContext, type Trial } from "./TrialContext";

const store = browserStore("essai.karim.");

const TEXT = {
  en: { example: "Start again", mine: "Use my CV" },
  fr: { example: "Recommencer", mine: "Avec mon CV" },
  ar: { example: "ابدأ من جديد", mine: "بسيرتي الذاتية" },
};

const exampleSave = (): AutosaveState => ({
  cvId: newCvId(),
  step: "job",
  doc: EXAMPLE_CV,
  template: "classic",
  accent: null,
  pageMode: "single",
  overrides: { fontScale: 1, density: 0.5, marginMm: 12 },
  useManualLayout: false,
  sourceText: "",
  jobDescription: EXAMPLE_POST,
  jobLanguage: null,
  chosenLevel: null,
  improvement: null,
  photoSource: null,
});

/** Long enough to watch Karim type. */
const EXAMPLE_WAIT_MS = 9000;

const trial: Trial = {
  on: true,
  store,
  answerFor: async (task, body, signal) => {
    const answer = exampleAnswer(task, body);
    if (answer) {
      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(resolve, EXAMPLE_WAIT_MS);
        signal.addEventListener("abort", () => {
          window.clearTimeout(timer);
          reject(signal.reason);
        });
      });
    }
    return answer;
  },
};

function begin(saved: AutosaveState) {
  store.removeItem(AUTOSAVE_KEY);
  writeAutosave(store, JSON.parse(serializeAutosave(saved)));
  window.location.reload();
}

/** The whole app with Karim in it. The real CV is only read, and the test works on a copy. */
export function TrialApp() {
  const t = TEXT[useI18n().lang];
  const [ready, setReady] = useState(false);
  const [mine, setMine] = useState<AutosaveState | null>(null);
  useEffect(() => {
    if (!loadAutosave(store)) writeAutosave(store, exampleSave());
    const saved = loadAutosave(browserStore());
    if (saved && !isBlankResume(saved.doc)) {
      // From before the AI, because an adapted CV leaves little to add.
      setMine({ ...saved, doc: saved.improvement?.before ?? saved.doc, step: "job", improvement: null });
    }
    setReady(true);
  }, []);
  const button = "min-h-11 px-2 underline underline-offset-2";
  return (
    <>
      <div className="zeta-no-print flex min-h-11 items-center justify-between gap-1 bg-ink px-2 text-[14px] text-white">
        <button type="button" className={button} onClick={() => begin(exampleSave())}>
          {t.example}
        </button>
        {mine && (
          <button type="button" className={button} onClick={() => begin(mine)}>
            {t.mine}
          </button>
        )}
      </div>
      {ready && (
        <TrialContext.Provider value={trial}>
          <CvApp />
        </TrialContext.Provider>
      )}
    </>
  );
}
