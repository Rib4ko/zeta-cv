"use client";

import React from "react";
import { Check, ChevronDown, Files, TriangleAlert } from "lucide-react";
import { STEPS, type Step } from "@/lib/autosave";
import { LANGUAGE_NAMES, UI_LANGUAGES, type UiLanguage } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { screen } from "./useNav";
import { useCv } from "./useWorkspace";

function StepBar() {
  const { t } = useI18n();
  const cv = useCv();
  const current = STEPS.indexOf(cv.nav.step);
  return (
    <nav aria-label={t.header.steps} className="lg:absolute lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2">
      <ol className="flex gap-1.5 px-4 lg:gap-2 lg:px-0">
        {STEPS.map((step: Step, i) => (
          <li key={step} className="min-w-0 flex-1 lg:w-24 lg:flex-none">
            <button
              type="button"
              aria-current={i === current ? "step" : undefined}
              disabled={cv.busy !== null}
              onClick={() => cv.go(screen(step))}
              className={cn(
                "flex min-h-11 w-full flex-col justify-center gap-1.5 rounded-[6px] text-center text-[14px] transition-colors",
                i === current ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"
              )}
            >
              <span className="truncate">{t.steps[step]}</span>
              <span
                aria-hidden="true"
                className={cn("h-[3px] rounded-full", i <= current ? "bg-tint" : "bg-[#cfcfd5]")}
              />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function SaveState() {
  const { t } = useI18n();
  const cv = useCv();
  if (!cv.saveState) return <span role="status" />;
  if (cv.saveState === "saved") {
    return (
      <span role="status" className="flex items-center gap-1 whitespace-nowrap text-[14px] text-ink-2">
        <Check className="h-4 w-4" aria-hidden="true" />
        <span className="max-sm:sr-only">{t.header.saved}</span>
      </span>
    );
  }
  return (
    <span role="status">
      <button
        type="button"
        onClick={() => cv.setNotice(t.header.notSavedHelp)}
        className="flex min-h-11 items-center gap-1 text-[14px] font-medium text-warn underline underline-offset-2"
      >
        <TriangleAlert className="h-4 w-4" aria-hidden="true" />
        {cv.saveState === "failed" ? t.header.notSaved : t.header.savedNoPhoto}
      </button>
    </span>
  );
}

export function Header() {
  const { t, lang, setLang } = useI18n();
  const cv = useCv();
  return (
    <header className="zeta-no-print sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-xl lg:h-(--header)">
      <div className="relative flex min-h-14 flex-wrap items-center gap-x-2 px-4 lg:h-full xl:gap-x-3 xl:px-6">
        <Logo className="h-4 w-auto shrink-0 xl:h-5" />
        <SaveState />
        {!cv.guided && (
          <div className="hidden lg:block">
            <StepBar />
          </div>
        )}
        <div className="ms-auto flex items-center gap-1">
          <button
            type="button"
            disabled={cv.busy !== null}
            onClick={() => {
              cv.setProblem(null);
              cv.setCvsOpen(true);
            }}
            className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[10px] px-2.5 text-[15px] text-tint hover:bg-tint-soft disabled:opacity-55"
          >
            <Files className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
            <span className="max-[359px]:sr-only">{t.header.myCvs}</span>
          </button>
          <span className="relative">
            <select
              aria-label={t.header.appLanguage}
              value={lang}
              onChange={(e) => setLang(e.target.value as UiLanguage)}
              className="min-h-11 cursor-pointer appearance-none rounded-[10px] bg-transparent pe-7 ps-2.5 text-[15px] text-tint hover:bg-tint-soft"
            >
              {UI_LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_NAMES[code]}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute end-2 top-1/2 h-4 w-4 -translate-y-1/2 text-tint"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
      {!cv.guided && (
        <div className="lg:hidden">
          <StepBar />
        </div>
      )}
    </header>
  );
}
