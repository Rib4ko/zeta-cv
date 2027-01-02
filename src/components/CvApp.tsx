"use client";

import React from "react";
import { X } from "lucide-react";
import { useT } from "@/lib/i18n/context";
import { resolveTheme } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { Header } from "./Header";
import { Hero } from "./Hero";
import { MyCvs } from "./MyCvs";
import { PhotoCropDialog } from "./PhotoCropDialog";
import { PreviewPane } from "./PreviewPane";
import { DesignStep } from "./steps/DesignStep";
import { DetailsStep } from "./steps/DetailsStep";
import { DoneStep } from "./steps/DoneStep";
import { JobStep } from "./steps/JobStep";
import { ReadyStep, ReadyTitle } from "./steps/ReadyStep";
import { StartStep } from "./steps/StartStep";
import { useWorkspace, useCv, WorkspaceContext } from "./useWorkspace";

const STEP_SCREENS = {
  start: StartStep,
  details: DetailsStep,
  job: JobStep,
  design: DesignStep,
  done: DoneStep,
};

/** `guided`: Karim asks short questions and the AI makes the CV from the answers. */
export function CvApp({ guided = false }: { guided?: boolean }) {
  const cv = useWorkspace(guided);
  const mode = cv.previewMode;
  const { nav, cropTarget } = cv;
  const StepScreen = guided && nav.step === "done" ? ReadyStep : STEP_SCREENS[nav.step];
  const covered = mode === "full" || undefined;
  /** Hides the home page from returning visitors until their last visit has been read. */
  const waiting = !cv.hydrated || undefined;

  return (
    <WorkspaceContext.Provider value={cv}>
      {/* Without the row of steps the header of phones is one line high. */}
      <div className={cn("contents", guided && "[--header:57px] lg:[--header:60px]")}>
      <div inert={covered}>
        <Header />
      </div>
      {nav.step === "start" && !nav.panel && !guided && (
        <div inert={covered} data-waiting={waiting}>
          <Hero startId="start" />
        </div>
      )}
      <main
        id="start"
        data-waiting={waiting}
        className={cn(
          "flex min-h-[calc(100dvh-var(--header))] flex-col",
          mode === "side" && "lg:grid lg:grid-cols-[minmax(400px,460px)_1fr]"
        )}
      >
        <div
          inert={covered}
          className={cn(
            "zeta-no-print order-2 flex flex-1 flex-col lg:order-1",
            mode !== "side" && "mx-auto w-full max-w-[600px]"
          )}
        >
          <StepScreen key={`${nav.step}.${nav.panel?.section}.${nav.panel?.index}.${nav.panel?.job}`} />
        </div>
        {/* On phones the header scrolls away, so the small CV stays at the very top. */}
        <div className={cn("order-1 min-w-0 lg:order-2", (mode === "inline" || mode === "strip") && "sticky top-0 z-10")}>
          {mode === "page" && <ReadyTitle />}
          <PreviewPane />
        </div>
      </main>
      </div>
      <Toast />
      {cv.cvsOpen && <MyCvs />}
      {cropTarget && (
        <PhotoCropDialog
          rawDataUrl={cropTarget.raw}
          initialCrop={cropTarget.crop}
          round={resolveTheme(cv.template).photoRadius === "50%"}
          onSave={cv.savePhoto}
          onCancel={cv.closeCrop}
        />
      )}
    </WorkspaceContext.Provider>
  );
}

/** Short news at the bottom of the screen, with a way back after something was deleted. */
function Toast() {
  const t = useT();
  const { undo, setUndo, notice, setNotice, setDoc } = useCv();
  const text = notice ?? undo?.label;
  return (
    <div
      role="status"
      data-sheet-tools
      className="zeta-no-print pointer-events-none fixed inset-x-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-60 flex justify-center"
    >
      {text && (
        <div
          key={text}
          className="zeta-toast pointer-events-auto flex max-w-[520px] items-center gap-1 rounded-[14px] bg-ink py-1.5 ps-4 pe-1.5 text-[16px] leading-snug text-white shadow-[0_8px_28px_rgb(0_0_0/0.28)]"
        >
          <span className="py-1.5">{text}</span>
          {!notice && undo && (
            <button
              type="button"
              onClick={() => {
                setDoc(undo.before);
                setUndo(null);
              }}
              className="min-h-11 rounded-[10px] px-3 font-semibold text-[#7ab8ff] hover:bg-white/10"
            >
              {t.common.undo}
            </button>
          )}
          <button
            type="button"
            aria-label={t.common.close}
            onClick={() => (notice ? setNotice(null) : setUndo(null))}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-[#c7c7cc] hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
