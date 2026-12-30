"use client";

import { createContext, useContext } from "react";
import type { TailorResponse } from "@/app/api/tailor/route";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** This browser's storage. The test page keeps its CVs apart from the real ones. */
export const browserStore = (prefix = ""): Store => ({
  getItem: (key) => window.localStorage.getItem(prefix + key),
  setItem: (key, value) => window.localStorage.setItem(prefix + key, value),
  removeItem: (key) => window.localStorage.removeItem(prefix + key),
});

export interface Trial {
  /** False in the normal app. */
  on: boolean;
  store: Store;
  /** An answer that is known already, so the AI is not asked. */
  answerFor: (task: string, body: object, signal: AbortSignal) => Promise<TailorResponse | null>;
}

export const TrialContext = createContext<Trial>({ on: false, store: browserStore(), answerFor: async () => null });
export const useTrial = () => useContext(TrialContext);
