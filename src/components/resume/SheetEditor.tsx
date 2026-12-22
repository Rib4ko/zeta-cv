"use client";

import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { ResumeDocument } from "@/lib/schema";
import {
  isListKey,
  moveNode,
  pathKey,
  type ListKey,
  type ResumePath,
} from "@/lib/edit-resume";
import { useT } from "@/lib/i18n/context";
import type { TemplateLayout } from "@/lib/templates";

/** The clicked item, plus which level the buttons act on: 1 section, 2 entry, 3 bullet. */
export interface SheetSelection {
  path: ResumePath;
  depth: number;
}

export function pathDepth(path: ResumePath): number {
  if (path.bullet !== undefined) return 3;
  return path.index !== undefined ? 2 : 1;
}

export function pathAtDepth(path: ResumePath, depth: number): ResumePath {
  const next: ResumePath = { section: path.section };
  if (depth > 1) next.index = path.index;
  if (depth > 2) next.bullet = path.bullet;
  return next;
}

interface Placement {
  top: number;
  left: number;
  ring: { top: number; left: number; width: number; height: number };
}

export const EDIT_BAR_ID = "zeta-edit-bar";

/**
 * Floats over the clicked part of the CV. It sits outside the zoomed sheet, so the buttons stay
 * finger-sized on phones and never affect the one-page fit.
 */
export function EditBar({
  doc,
  layout,
  selection,
  frameRef,
  onDepth,
  onMove,
  onAddEntry,
  onAddBullet,
  onRemove,
}: {
  doc: ResumeDocument;
  layout: TemplateLayout;
  selection: SheetSelection;
  frameRef: React.RefObject<HTMLDivElement | null>;
  onDepth: (depth: number) => void;
  onMove: (step: -1 | 1) => void;
  onAddEntry: (key: ListKey, index?: number) => void;
  onAddBullet: (index: number, at?: number) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const barRef = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<Placement | null>(null);

  const { path, depth } = selection;
  const target = pathAtDepth(path, depth);
  // Sit above the whole job, or above a short list, so the text being edited is never covered.
  const tall = ["experience", "projects", "education"].includes(path.section);
  const anchorKey = pathKey(pathAtDepth(path, tall ? 2 : 1));
  const targetKey = pathKey(target);

  const measure = useCallback(() => {
    const frame = frameRef.current;
    const bar = barRef.current;
    const anchor = frame?.querySelector(`[data-node="${anchorKey}"]`);
    const node = frame?.querySelector(`[data-node="${targetKey}"]`);
    if (!frame || !bar || !anchor || !node) {
      setPlace(null);
      return;
    }
    const base = frame.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    const n = node.getBoundingClientRect();
    const next: Placement = {
      top: Math.round(a.top - base.top - bar.offsetHeight - 8),
      left: Math.round(Math.max(0, Math.min(a.left - base.left, base.width - bar.offsetWidth))),
      ring: {
        top: Math.round(n.top - base.top - 3),
        left: Math.round(n.left - base.left - 4),
        width: Math.round(n.width + 8),
        height: Math.round(n.height + 6),
      },
    };
    setPlace((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [anchorKey, targetKey, frameRef]);

  // The sheet reflows with every edit, zoom or layout change, so follow it after each render…
  useLayoutEffect(() => {
    measure();
  });
  // …and while typing, which does not render anything until the field loses focus.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    frame?.addEventListener("input", measure);
    return () => frame?.removeEventListener("input", measure);
  }, [frameRef, measure]);

  // The page header stays on top while scrolling, so make sure it does not hide the buttons.
  const isPlaced = place !== null;
  useLayoutEffect(() => {
    if (isPlaced) barRef.current?.scrollIntoView({ block: "nearest" });
  }, [isPlaced, anchorKey]);

  const { section } = path;
  const list = isListKey(section) ? section : null;
  const levels = [t.sheet.section, ...(list && path.index !== undefined ? [t.sheet.entry[list]] : [])];
  if (path.bullet !== undefined) levels.push(t.sheet.bullet);
  const noun = levels[depth - 1] ?? "";

  const iconButton =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink hover:bg-canvas aria-disabled:cursor-default aria-disabled:opacity-30 lg:h-8 lg:w-8";
  const textButton =
    "inline-flex h-10 items-center gap-1 rounded-lg px-2 text-[14px] font-medium text-tint hover:bg-tint-soft lg:h-8";

  const move = (step: -1 | 1, label: string, Icon: typeof ArrowUp) => {
    const possible = moveNode(doc, target, step, layout) !== null;
    return (
      <button
        type="button"
        // Not `disabled`: that would drop keyboard focus when an item reaches the end.
        aria-disabled={!possible}
        aria-label={label}
        title={label}
        onClick={() => possible && onMove(step)}
        className={iconButton}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className="zeta-no-print" data-sheet-tools style={{ visibility: place ? "visible" : "hidden" }}>
      {place && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-md border-2 border-tint/60"
          style={place.ring}
        />
      )}
      <div
        ref={barRef}
        id={EDIT_BAR_ID}
        role="toolbar"
        aria-label={t.sheet.toolbar(noun)}
        className="absolute z-20 flex w-max scroll-my-4 max-w-full flex-wrap items-center gap-0.5 rounded-xl border border-line bg-white p-1 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
        style={{ top: place?.top ?? 0, left: place?.left ?? 0 }}
      >
        <div className="me-1 flex rounded-lg bg-fill p-0.5 text-[14px] font-medium">
          {levels.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={depth === i + 1}
              onClick={() => onDepth(i + 1)}
              className={`h-9 rounded-md px-2 lg:h-7 ${
                depth === i + 1 ? "bg-white text-ink shadow-sm" : "text-ink-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {move(-1, t.sheet.moveUp(noun), ArrowUp)}
        {move(1, t.sheet.moveDown(noun), ArrowDown)}
        {list && depth < 3 && (
          <button
            type="button"
            onClick={() => onAddEntry(list, depth === 2 ? path.index! + 1 : undefined)}
            className={textButton}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.sheet.entry[list]}
          </button>
        )}
        {section === "experience" && path.index !== undefined && depth > 1 && (
          <button
            type="button"
            onClick={() => onAddBullet(path.index!, depth === 3 ? path.bullet! + 1 : undefined)}
            className={textButton}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.sheet.bullet}
          </button>
        )}
        {section !== "contact" && (
          <button
            type="button"
            aria-label={t.sheet.remove(noun)}
            title={t.sheet.remove(noun)}
            onClick={onRemove}
            className={`${iconButton} hover:!bg-red-50 hover:text-red-600`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
