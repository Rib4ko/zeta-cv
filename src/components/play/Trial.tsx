"use client";

import React, { useEffect, useState } from "react";
import { CvApp } from "@/components/CvApp";
import { Button } from "@/components/ui";
import { AUTOSAVE_KEY, loadAutosave, newCvId, serializeAutosave, writeAutosave, type AutosaveState } from "@/lib/autosave";
import { isBlankResume } from "@/lib/edit-resume";
import { EXAMPLE_CV, EXAMPLE_POST } from "@/lib/play/example";
import { GAMES, PLAY_KEY, type Game } from "@/lib/play/game";
import { browserStore, PlayProvider, trialStore } from "./PlayContext";
import { usePlayText } from "./usePlayText";
import "./play.css";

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

/** Starts a game from the beginning. The real CV is only read, and the game plays with a copy. */
function begin(game: Game, saved: AutosaveState) {
  const store = trialStore(game);
  store.removeItem(PLAY_KEY);
  store.removeItem(AUTOSAVE_KEY);
  writeAutosave(store, JSON.parse(serializeAutosave(saved)));
  window.location.assign(`/essai/${game}`);
}

/** The page to choose a game from. */
export function TrialMenu() {
  const t = usePlayText().trial;
  const [mine, setMine] = useState<AutosaveState | null>(null);
  useEffect(() => {
    const saved = loadAutosave(browserStore());
    if (saved && !isBlankResume(saved.doc)) {
      // From before the AI, because an adapted CV leaves little to play for.
      setMine({ ...saved, doc: saved.improvement?.before ?? saved.doc, step: "job", improvement: null });
    }
  }, []);
  return (
    <main className="mx-auto max-w-[600px] px-4 pb-16 pt-8 lg:max-w-[1060px]">
      <h1 className="text-[30px] font-bold leading-[1.15] tracking-[-0.02em] rtl:leading-[1.35] rtl:tracking-normal lg:text-[34px]">{t.title}</h1>
      <p className="mt-2 text-[17px] leading-snug text-ink-2">{t.intro}</p>
      <ul className="mt-6 grid gap-5 lg:grid-cols-3">
        {GAMES.map((game, i) => (
          <li key={game} className="flex flex-col overflow-hidden rounded-[18px] bg-surface">
            <Cover game={game} />
            <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
              <h2 className="text-[21px] font-bold">
                {i + 1}. {t.games[game].name}
              </h2>
              <p className="mb-4 mt-1 flex-1 text-[16px] leading-snug text-ink-2">{t.games[game].text}</p>
              <Button onClick={() => begin(game, exampleSave())}>{t.example}</Button>
              {mine && (
                <Button variant="gray" className="mt-2.5" onClick={() => begin(game, mine)}>
                  {t.mine}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 px-4 text-[14px] leading-snug text-ink-2">{t.note}</p>
    </main>
  );
}

function Cover({ game }: { game: Game }) {
  const frame = "relative aspect-[16/9] overflow-hidden";
  if (game === "taxi") {
    return (
      <div dir="ltr" aria-hidden="true" className={`${frame} bg-[url(/play/city-casa.svg)] bg-cover bg-center`}>
        <span className="absolute bottom-[4%] left-[8%] w-[58%]" style={{ aspectRatio: "990 / 500" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/play/taxi-casa.svg" alt="" className="absolute inset-0" />
          {[95, 700].map((x) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={x} src="/play/wheel-casa.svg" alt="" className="absolute top-[62.4%] w-[16.16%]" style={{ left: `${x / 9.9}%` }} />
          ))}
        </span>
      </div>
    );
  }
  if (game === "tifo") {
    return (
      <div aria-hidden="true" className={`${frame} grid place-items-center bg-[#1f4fd1]`}>
        <span className="text-[72px] font-bold leading-none tracking-tight text-[#f7f3ea]">TIFO</span>
        {/* The gaps between the sheets. */}
        <span className="absolute inset-0 bg-[linear-gradient(#3f3d42_1.5px,transparent_1.5px),linear-gradient(90deg,#3f3d42_1px,transparent_1px)] bg-[size:7px_10px] opacity-70" />
      </div>
    );
  }
  return <div aria-hidden="true" className={`${frame} play-pixels bg-[url(/play/gate-closed.png)] bg-cover bg-bottom`} />;
}

/** The whole app with one game in it. Its CVs are kept apart from the real ones. */
export function TrialApp({ game }: { game: Game }) {
  const t = usePlayText().trial;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Opened by its address: there has to be something to play with.
    const store = trialStore(game);
    if (!loadAutosave(store)) writeAutosave(store, exampleSave());
    setReady(true);
  }, [game]);
  return (
    <>
      <div className="zeta-no-print flex min-h-11 items-center gap-1 bg-ink px-2 text-[14px] text-white">
        <a href="/essai" className="flex min-h-11 items-center px-2 font-semibold underline underline-offset-2">
          {t.all}
        </a>
        <span className="min-w-0 flex-1 truncate text-center">{t.games[game].name}</span>
        <button type="button" onClick={() => begin(game, exampleSave())} className="min-h-11 px-2 underline underline-offset-2">
          {t.restart}
        </button>
      </div>
      {ready && (
        <PlayProvider game={game}>
          <CvApp />
        </PlayProvider>
      )}
    </>
  );
}
