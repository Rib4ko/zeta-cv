"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STEPS, type Step } from "@/lib/autosave";
import type { ListKey, ResumePath } from "@/lib/edit-resume";

/**
 * Outside Details: "import" and "ask" (one of Karim's questions) belong to Start, "new-job" (an
 * experience added for a job post) to Job, and "chat" (telling Karim what to change) to the finished CV.
 */
export type PanelSection = "import" | "ask" | "new-job" | "chat" | "basics" | "summary" | "links" | ListKey;

/** A screen opened inside a step, such as one job in Details. */
export interface Panel {
  section: PanelSection;
  index?: number;
  /** With one of Karim's questions: a job they had before, told on a screen of its own. */
  job?: number;
}

export interface Nav {
  step: Step;
  panel: Panel | null;
  /** The full-screen CV on phones. */
  preview: boolean;
}

export const screen = (step: Step, panel: Panel | null = null, preview = false): Nav => ({
  step,
  panel,
  preview,
});

/** The form that edits a part of the CV. */
export function panelFor(path: ResumePath): Panel {
  const { section, index } = path;
  if (section === "header" || section === "contact") return { section: "basics" };
  if (section === "summary") return { section };
  const hasEntryScreen = section !== "languages" && section !== "certifications";
  return hasEntryScreen && index !== undefined ? { section, index } : { section };
}

const same = (a: Nav | undefined, b: Nav) => JSON.stringify(a) === JSON.stringify(b);
const depth = ({ step, panel }: Nav, guided: boolean) => {
  // With Karim the finished CV comes right after the questions, and everything else opens from it.
  const place = guided && step === "done" ? 0.5 : STEPS.indexOf(step);
  if (panel?.section === "ask") return place * 10 + 1 + (panel.index ?? 0) / 10 + (panel.job === undefined ? 0 : 0.05);
  return place * 10 + (panel ? (panel.index === undefined ? 1 : 2) : 0);
};

/**
 * Where the user is. Every move is a browser history entry, so the phone's back button goes back
 * one screen instead of leaving the app.
 */
export function useNav(locked: boolean, guided: boolean, beforeMove: () => void) {
  const [nav, setNav] = useState<Nav>(screen("start"));
  const [backwards, setBackwards] = useState(false);
  const navRef = useRef(nav);
  const lockedRef = useRef(locked);
  const beforeRef = useRef(beforeMove);
  useEffect(() => {
    lockedRef.current = locked;
    beforeRef.current = beforeMove;
  });

  const show = useCallback((next: Nav) => {
    setBackwards(depth(next, guided) < depth(navRef.current, guided));
    navRef.current = next;
    setNav(next);
  }, [guided]);

  const push = useCallback(
    (next: Nav) => {
      const from = navRef.current;
      window.history.pushState({ ...window.history.state, zeta: next, zetaFrom: from }, "");
      show(next);
    },
    [show]
  );

  const go = useCallback(
    (next: Nav) => {
      beforeRef.current();
      if (!same(navRef.current, next)) push(next);
    },
    [push]
  );

  /** Leaves the current screen for the one above it. */
  const back = useCallback(
    (parent: Nav) => {
      beforeRef.current();
      if (same(window.history.state?.zetaFrom, parent)) {
        window.history.back();
        return;
      }
      window.history.replaceState({ ...window.history.state, zeta: parent, zetaFrom: undefined }, "");
      show(parent);
    },
    [show]
  );

  /** Puts the screen of the last visit in place, without a history entry. */
  const restore = useCallback(
    (next: Nav) => {
      window.history.replaceState({ ...window.history.state, zeta: next, zetaFrom: undefined }, "");
      show(next);
    },
    [show]
  );

  // Every screen starts at its top, but on the way back browsers scroll to where the page was before.
  useEffect(() => {
    if (!guided) return;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = "auto";
    };
  }, [guided]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const next: Nav | undefined = e.state?.zeta;
      if (!next) return;
      // The AI is still working on the CV that is on screen, so stay with it.
      if (lockedRef.current) {
        push(navRef.current);
        return;
      }
      beforeRef.current();
      show(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [push, show]);

  return { nav, backwards, go, back, restore };
}
