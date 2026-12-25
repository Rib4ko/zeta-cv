"use client";

import React, { useEffect, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import { useT } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { GameStrip } from "./play/GameBoard";
import type { Nav } from "./useNav";
import { useCv } from "./useWorkspace";

let firstScreen = true;

/** One screen of the app: a title, its content, and the main button in the same place every time. */
export function Screen({
  title,
  intro,
  parent,
  parentLabel,
  actions,
  children,
}: {
  title: string;
  intro?: React.ReactNode;
  /** Where the back link goes, on screens opened from another one. */
  parent?: Nav;
  parentLabel?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useT();
  const cv = useCv();
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  // Start each screen at its top and let screen readers announce it, except on the first load.
  useEffect(() => {
    if (firstScreen) {
      firstScreen = false;
      return;
    }
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex min-h-full flex-1 flex-col overflow-x-clip">
      <div
        className={cn(
          "zeta-enter flex-1 px-4 pb-8 pt-5 lg:px-6 lg:pt-8",
          cv.backwards && "zeta-enter-back"
        )}
      >
        {parent && (
          <button
            type="button"
            onClick={() => cv.back(parent)}
            disabled={cv.busy !== null}
            className="-ms-2 mb-1 flex min-h-11 items-center gap-0.5 rounded-[10px] pe-3 text-[17px] text-tint hover:bg-tint-soft disabled:opacity-55"
          >
            <ChevronLeft className="h-6 w-6 rtl:rotate-180" aria-hidden="true" />
            {parentLabel ?? t.common.back}
          </button>
        )}
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-balance rtl:leading-[1.35] rtl:tracking-normal lg:text-[34px]"
        >
          {title}
        </h1>
        {intro && <p className="mt-2 text-[17px] leading-snug text-ink-2 text-pretty">{intro}</p>}
        <div className="mt-6 space-y-7">
          {!parent && <GameStrip />}
          {children}
        </div>
      </div>
      {actions && (
        <div className="sticky bottom-0 z-20 flex gap-3 border-t border-line bg-canvas/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:px-6">
          {actions}
        </div>
      )}
    </div>
  );
}
