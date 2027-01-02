"use client";

import React, { useEffect, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import { useT } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { screen, type Nav } from "./useNav";
import { useCv } from "./useWorkspace";

let firstScreen = true;

/** Starts a screen at its top and lets screen readers announce it, except on the first load. */
export function useScreenStart(): React.RefObject<HTMLHeadingElement | null> {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    if (firstScreen) {
      firstScreen = false;
      return;
    }
    if (!headingRef.current) return;
    window.scrollTo(0, 0);
    headingRef.current.focus({ preventScroll: true });
  }, []);
  return headingRef;
}

export const TITLE =
  "text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-balance rtl:leading-[1.35] rtl:tracking-normal lg:text-[34px]";

/** One screen of the app: a title, its content, and the main button in the same place every time. */
export function Screen({
  title,
  intro,
  parent,
  parentLabel,
  top,
  aside,
  actions,
  children,
}: {
  /** Left out where the title already stands above the CV. */
  title?: string;
  intro?: React.ReactNode;
  /** Where the back link goes, on screens opened from another one. */
  parent?: Nav;
  parentLabel?: string;
  /** Above the title, such as how far the questions are. */
  top?: React.ReactNode;
  /** Across from the back link. */
  aside?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useT();
  const cv = useCv();
  const headingRef = useScreenStart();
  // With Karim there is no row of steps, so every screen leads back to the CV.
  const { step } = cv.nav;
  /** The CV fills the phone and this comes after it, so the buttons can't wait until it is in sight. */
  const underCv = cv.previewMode === "page";
  if (!parent && cv.guided && step !== "start" && step !== "done") {
    parent = screen(cv.isBlank ? "start" : "done");
    parentLabel = cv.isBlank ? undefined : t.guided.ready.back;
  }

  return (
    <div className="flex min-h-full flex-1 flex-col overflow-x-clip">
      <div
        className={cn(
          "zeta-enter flex-1 px-4 pb-8 pt-5 lg:px-6 lg:pt-8",
          cv.backwards && "zeta-enter-back",
          underCv && "pb-32"
        )}
      >
        {parent && (
          <div className={cn("flex items-center justify-between gap-3", aside ? "mb-2.5" : "mb-1")}>
            <button
              type="button"
              onClick={() => cv.back(parent)}
              disabled={cv.busy !== null}
              className="-ms-2 flex min-h-11 items-center gap-0.5 rounded-[10px] pe-3 text-[17px] text-tint hover:bg-tint-soft disabled:opacity-55"
            >
              <ChevronLeft className="h-6 w-6 rtl:rotate-180" aria-hidden="true" />
              {parentLabel ?? t.common.back}
            </button>
            {aside}
          </div>
        )}
        {top}
        {title && (
          <h1 ref={headingRef} tabIndex={-1} className={TITLE}>
            {title}
          </h1>
        )}
        {intro && <p className="mt-2 text-[17px] leading-snug text-ink-2 text-pretty">{intro}</p>}
        <div className={cn("space-y-7", (title || intro) && "mt-6")}>{children}</div>
      </div>
      {actions && (
        <div
          className={cn(
            "bottom-0 z-20 flex gap-3 border-t border-line bg-canvas/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:px-6",
            underCv ? "fixed inset-x-0 mx-auto w-full max-w-[600px]" : "sticky"
          )}
        >
          {actions}
        </div>
      )}
    </div>
  );
}
