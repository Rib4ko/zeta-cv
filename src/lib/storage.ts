"use client";

import type { ChangeLevel } from "./change-level";
import type { ResumeDocument, TemplateId } from "./schema";

/** A CV in "My CVs". The one being worked on lives in the autosave until the user leaves it. */
export interface SavedCv {
  id: string;
  /** Set by older versions only. The name now always comes from the CV itself. */
  title?: string;
  /** ISO time. Older versions stored a date as it was written on that device. */
  updatedAt: string;
  template: TemplateId;
  /** Missing on CVs saved before colour choice existed. */
  accent?: string | null;
  pageMode: "single" | "multi";
  sourceText: string;
  jobDescription: string;
  /** Missing on CVs saved before the app recommended an option. */
  chosenLevel?: ChangeLevel | null;
  doc: ResumeDocument;
}

type CvStore = Pick<Storage, "getItem" | "setItem">;

const CVS_KEY = "zeta_cv_drafts_v1";

export function loadCvs(store: CvStore): SavedCv[] {
  try {
    const list: unknown = JSON.parse(store.getItem(CVS_KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeCvs(store: CvStore, list: SavedCv[]): boolean {
  try {
    store.setItem(CVS_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** Adds or updates a CV. False when the browser has no room, and then nothing was changed. */
export function saveCv(store: CvStore, cv: SavedCv): boolean {
  return writeCvs(store, [cv, ...loadCvs(store).filter((d) => d.id !== cv.id)]);
}

export function deleteCv(store: CvStore, id: string): boolean {
  return writeCvs(
    store,
    loadCvs(store).filter((d) => d.id !== id)
  );
}
