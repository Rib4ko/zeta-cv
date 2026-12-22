"use client";

import type { ResumeDocument, ResumeLanguage, TemplateId } from "./schema";

export interface SavedDraft {
  id: string;
  title: string;
  updatedAt: string;
  template: TemplateId;
  /** Missing on drafts saved before colour choice existed. */
  accent?: string | null;
  pageMode: "single" | "multi";
  sourceText: string;
  jobDescription: string;
  embellishmentLevel: number;
  doc: ResumeDocument;
}

export interface ProviderVote {
  id: string;
  winner: "gemini" | "groq";
  language: ResumeLanguage;
  embellishmentLevel: number;
  geminiAts?: number;
  groqAts?: number;
  timestamp: string;
}

const DRAFTS_KEY = "zeta_cv_drafts_v1";
const VOTES_KEY = "zeta_cv_votes_v1";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadDrafts(): SavedDraft[] {
  if (typeof window === "undefined") return [];
  return safeParse<SavedDraft[]>(window.localStorage.getItem(DRAFTS_KEY), []);
}

export function saveDraft(draft: SavedDraft): SavedDraft[] {
  if (typeof window === "undefined") return [];
  const all = loadDrafts().filter((d) => d.id !== draft.id);
  const next = [draft, ...all].slice(0, 20);
  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
  } catch {
    // Strip photo data URLs if localStorage quota is tight
    const light = next.map((d) => ({
      ...d,
      doc: { ...d.doc, basics: { ...d.doc.basics, photoDataUrl: undefined } },
    }));
    try {
      window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(light));
    } catch {
      // Ignore quota failure cleanly
    }
  }
  return next;
}

export function deleteDraft(id: string): SavedDraft[] {
  if (typeof window === "undefined") return [];
  const next = loadDrafts().filter((d) => d.id !== id);
  window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
  return next;
}

export function loadVotes(): ProviderVote[] {
  if (typeof window === "undefined") return [];
  return safeParse<ProviderVote[]>(window.localStorage.getItem(VOTES_KEY), []);
}

export function recordVote(vote: Omit<ProviderVote, "id" | "timestamp">): ProviderVote[] {
  if (typeof window === "undefined") return [];
  const entry: ProviderVote = {
    ...vote,
    id: `vote-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  const next = [entry, ...loadVotes()].slice(0, 200);
  window.localStorage.setItem(VOTES_KEY, JSON.stringify(next));
  return next;
}

export function computeVoteStats(votes: ProviderVote[]): {
  total: number;
  gemini: number;
  groq: number;
} {
  let gemini = 0;
  let groq = 0;
  for (const v of votes) {
    if (v.winner === "gemini") gemini += 1;
    else groq += 1;
  }
  return { total: votes.length, gemini, groq };
}
