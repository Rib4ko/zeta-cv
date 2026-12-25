"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import type { TailorResponse } from "@/app/api/tailor/route";
import { NEW_PLAY, PLAY_KEY, readPlay, type Game, type Mark, type PlayState } from "@/lib/play/game";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** This browser's storage. A game that is being tried keeps its CVs apart from the real ones. */
export const browserStore = (prefix = ""): Store => ({
  getItem: (key) => window.localStorage.getItem(prefix + key),
  setItem: (key, value) => window.localStorage.setItem(prefix + key, value),
  removeItem: (key) => window.localStorage.removeItem(prefix + key),
});
export const trialStore = (game: Game) => browserStore(`essai.${game}.`);

interface Play {
  /** Null in the normal app. */
  game: Game | null;
  store: Store;
  state: PlayState;
  answerNo: (cvId: string, ask: string, on: boolean) => void;
  mark: (cvId: string, mark: Mark) => void;
  startTrip: (cvId: string) => void;
  setSound: (on: boolean) => void;
  /** An answer that is known already, so the AI is not asked. */
  answerFor: (task: string, body: object, signal: AbortSignal) => Promise<TailorResponse | null>;
}

const nothing = () => {};
const NORMAL: Play = {
  game: null,
  store: browserStore(),
  state: NEW_PLAY,
  answerNo: nothing,
  mark: nothing,
  startTrip: nothing,
  setSound: nothing,
  answerFor: async () => null,
};
const PlayContext = createContext<Play>(NORMAL);
export const usePlay = () => useContext(PlayContext);

/** Long enough to see what the wait looks like. */
const EXAMPLE_WAIT_MS = 5000;

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    });
  });

/** Only in the browser: it reads the saved game at once. */
export function PlayProvider({ game, children }: { game: Game; children: React.ReactNode }) {
  const store = useMemo(() => trialStore(game), [game]);
  const [state, setState] = useState<PlayState>(() => readPlay(store.getItem(PLAY_KEY)));

  const value = useMemo<Play>(() => {
    const change = (edit: (state: PlayState) => PlayState) =>
      setState((prev) => {
        const next = edit(prev);
        if (next === prev) return prev;
        try {
          store.setItem(PLAY_KEY, JSON.stringify(next));
        } catch {
          // Storage is full: the game goes on until the page is closed.
        }
        return next;
      });
    return {
      game,
      store,
      state,
      answerNo: (cvId, ask, on) =>
        change((s) => {
          const others = (s.no[cvId] ?? []).filter((x) => x !== ask);
          return { ...s, no: { ...s.no, [cvId]: on ? [...others, ask] : others } };
        }),
      mark: (cvId, mark) =>
        change((s) =>
          s.marks[cvId]?.includes(mark) ? s : { ...s, marks: { ...s.marks, [cvId]: [...(s.marks[cvId] ?? []), mark] } }
        ),
      startTrip: (cvId) => change((s) => (s.trips.includes(cvId) ? s : { ...s, trips: [...s.trips, cvId] })),
      setSound: (sound) => change((s) => ({ ...s, sound })),
      answerFor: async (task, body, signal) => {
        const { exampleAnswer } = await import("@/lib/play/example");
        const answer = exampleAnswer(task, body);
        if (answer) await wait(EXAMPLE_WAIT_MS, signal);
        return answer;
      },
    };
  }, [game, store, state]);

  return <PlayContext.Provider value={value}>{children}</PlayContext.Provider>;
}
