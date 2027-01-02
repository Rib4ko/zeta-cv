"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { ResumeSheet } from "@/components/resume/ResumeSheet";
import { EditBar } from "@/components/resume/SheetEditor";
import { needsAi, partOf, QUESTIONS } from "@/lib/answers";
import { useI18n } from "@/lib/i18n/context";
import type { ResumeLanguage } from "@/lib/schema";
import { TEMPLATE_LAYOUTS } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { panelFor } from "./useNav";
import { useCv, type PreviewMode } from "./useWorkspace";

const A4_W = (210 * 96) / 25.4;
const A4_H = (297 * 96) / 25.4;

/** The parts of the top of the CV have no `data-node` of their own. */
const TOP_PARTS: Record<string, string> = { name: ".zeta-name", headline: ".zeta-headline", contact: ".zeta-contacts" };

const PANE: Record<PreviewMode, string> = {
  side: "sticky top-(--header) h-[calc(100dvh-var(--header))] overflow-auto bg-[#e6e6eb] px-8 py-6",
  inline: "relative flex h-[32dvh] items-center justify-center overflow-hidden bg-[#e6e6eb] py-3",
  strip: "relative h-[26dvh] overflow-hidden bg-[#e6e6eb] px-4",
  page: "relative mx-auto w-full max-w-[600px] px-4",
  full: "fixed inset-0 z-50 flex flex-col bg-[#e6e6eb]",
  hidden: "invisible fixed start-[-300vw] top-0 w-screen",
};

export function PreviewPane() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const { shownDoc, previewMode: mode, template, accent, vars, pageMode, paneRef, sheetRef } = cv;
  const frameRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [scale, setScale] = useState(0.7);
  const [height, setHeight] = useState(A4_H);
  const [large, setLarge] = useState(false);

  useEffect(() => {
    const pane = paneRef.current;
    const sheet = sheetRef.current;
    if (!pane || !sheet) return;
    const update = () => {
      const style = getComputedStyle(pane);
      const room = pane.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      if (mode === "inline") {
        const tall = pane.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        setScale(Math.min(room / A4_W, tall / A4_H));
      } else {
        setScale(large && mode === "full" ? 1 : Math.min(1, Math.max(0.3, room / A4_W)));
      }
      setHeight(sheet.offsetHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(pane);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [mode, large, paneRef, sheetRef]);

  const { back, nav, guided } = cv;
  /** Karim is still asking, so there is nothing to correct here yet. */
  const isDraft = cv.draft !== null;
  const asking = isDraft && cv.busy === null ? QUESTIONS[nav.panel?.index ?? 0] : undefined;
  /** Darija on a French CV looks wrong to somebody who doesn't know that it gets rewritten. */
  const draftNote = (language: ResumeLanguage) => {
    if (needsAi(cv.answers)) return t.guided.rewritten[language];
    return language === lang ? t.guided.filling : t.guided.contact.writtenIn[language];
  };
  const close = () => back({ ...nav, preview: false });
  const closeCurrent = useRef(close);
  useEffect(() => {
    closeCurrent.current = close;
  });
  useEffect(() => {
    if (mode !== "full") return;
    const opener = document.activeElement as HTMLElement | null;
    // It was as wide as the phone already, so a tap on it means "I can't read this".
    if (guided && !isDraft) setLarge(true);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCurrent.current();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      setLarge(false);
      opener?.focus?.({ preventScroll: true });
    };
  }, [mode, guided, isDraft]);

  // What Karim just changed, in yellow and in sight. As an attribute, because the sheet stays as it is.
  const marks = nav.panel?.section === "chat" ? cv.chat.marks.join(" ") : "";
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || !marks) return;
    const parts = marks.split(" ").flatMap((mark) => sheet.querySelector(TOP_PARTS[mark] ?? `[data-node="${mark}"]`) ?? []);
    parts.forEach((part) => part.setAttribute("data-changed", ""));
    const pane = mode === "strip" ? wrapperRef.current : mode === "side" ? paneRef.current : null;
    if (pane && parts[0]) {
      const [at, room] = [parts[0].getBoundingClientRect(), pane.getBoundingClientRect()];
      if (at.top < room.top || at.bottom > room.bottom || mode === "strip") {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        pane.scrollTo({ top: pane.scrollTop + at.top - room.top - (room.height - at.height) / 2, behavior: still ? "auto" : "smooth" });
      }
    }
    return () => parts.forEach((part) => part.removeAttribute("data-changed"));
  }, [marks, mode, shownDoc, template, vars, scale, sheetRef, paneRef]);

  // Karim's changes point at places on the CV, so it has to stand still while he reads.
  const editable = mode === "side" && !isDraft && cv.busy !== "edit" && cv.busy !== "improve";
  const isFinal = !cv.isBlank && (nav.step === "design" || nav.step === "done");
  const shownHeight = mode === "inline" ? A4_H : height;

  // The handlers change on every render. Reading the latest ones from here lets the sheet itself
  // stay as it is while someone types in a form.
  const latest = useRef({ cv, mode });
  useLayoutEffect(() => {
    latest.current = { cv, mode };
  });
  const selected = editable ? (cv.selection?.path ?? null) : null;
  const resume = useMemo(
    () => (
      <ResumeSheet
        doc={shownDoc}
        template={template}
        accent={accent}
        vars={vars}
        pageMode={pageMode}
        readOnly={!editable}
        texts={t.preview}
        sheetRef={sheetRef}
        onChange={(next) => latest.current.cv.setDoc(next)}
        onEditPhoto={() => latest.current.cv.adjustPhoto()}
        selected={selected}
        onSelect={(path) => {
          const now = latest.current;
          if (now.cv.draft) return;
          if (now.mode === "side") now.cv.selectPath(path);
          else if (path && now.mode === "full") now.cv.openPanel(panelFor(path));
        }}
        onSplitBullet={(...args) => latest.current.cv.sheet.splitBullet(...args)}
        onRemoveBlankBullet={(...args) => latest.current.cv.sheet.removeBlankBullet(...args)}
      />
    ),
    [shownDoc, template, accent, vars, pageMode, editable, t, sheetRef, selected]
  );

  const page = (
    <div
      ref={frameRef}
      style={{ width: A4_W * scale, height: shownHeight * scale }}
      className="zeta-print-frame relative mx-auto flex shrink-0 justify-center"
    >
      <div
        className="zeta-print-frame shrink-0"
        style={{ transform: `scale(${scale})`, transformOrigin: "top center" }}
      >
        {resume}
      </div>
      {editable && cv.selection && cv.selection.path.section !== "header" && (
        <EditBar
          doc={shownDoc}
          layout={TEMPLATE_LAYOUTS[template]}
          selection={cv.selection}
          frameRef={frameRef}
          onDepth={(depth) => cv.selection && cv.setSelection({ ...cv.selection, depth })}
          onMove={cv.sheet.move}
          onAddEntry={cv.sheet.addEntry}
          onAddBullet={cv.sheet.addBullet}
          onRemove={cv.sheet.remove}
        />
      )}
    </div>
  );

  return (
    <div
      {...(mode === "full"
        ? { role: "dialog", "aria-modal": true }
        : { role: "region", "aria-hidden": mode === "hidden" || undefined })}
      aria-label={t.preview.label}
      className={cn("zeta-print-pane", PANE[mode], isFinal && "zeta-final")}
      ref={mode === "full" ? undefined : paneRef}
    >
      {mode === "full" && (
        <div className="zeta-no-print flex min-h-14 items-center justify-between gap-3 bg-canvas px-4 pt-[env(safe-area-inset-top)]">
          <button
            type="button"
            onClick={() => setLarge((v) => !v)}
            className="min-h-11 rounded-[10px] px-2 text-[16px] text-tint"
          >
            {large ? t.preview.fit : t.preview.larger}
          </button>
          <button
            ref={closeRef}
            type="button"
            aria-label={t.common.close}
            onClick={close}
            className="grid h-11 w-11 place-items-center rounded-full bg-fill"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
      {(mode === "side" || mode === "full") && (
        <p
          className={cn(
            "zeta-no-print text-center text-[14px] text-ink-2",
            mode === "side" ? "mb-4" : "bg-canvas pb-2.5"
          )}
        >
          {cv.draft ? draftNote(cv.draft.language) : editable ? t.preview.clickToEdit : t.preview.tapToEdit}
        </p>
      )}
      {/* One wrapper in every mode, so changing mode never rebuilds the sheet. */}
      <div
        key="scroll"
        ref={(el) => {
          wrapperRef.current = el;
          if (mode === "full") paneRef.current = el;
        }}
        data-asking={asking && partOf(asking, cv.answers)}
        className={
          mode === "full" ? "min-h-0 flex-1 overflow-auto p-3" : mode === "strip" ? "zeta-print-frame h-full overflow-hidden py-3" : "zeta-print-frame"
        }
      >
        {page}
      </div>
      {(mode === "inline" || mode === "strip" || mode === "page") && (
        <button
          type="button"
          onClick={() => cv.go({ ...nav, preview: true })}
          aria-label={t.preview.open}
          className="zeta-no-print absolute inset-0 -outline-offset-4"
        />
      )}
    </div>
  );
}
