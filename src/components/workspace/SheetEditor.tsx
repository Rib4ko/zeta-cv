"use client";

import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { ResumeDocument } from "@/lib/schema";
import {
  hasText,
  isListKey,
  LIST_KEYS,
  moveNode,
  pathKey,
  type ListKey,
  type ResumePath,
} from "@/lib/edit-resume";
import type { TemplateLayout } from "@/lib/templates";

const NOUNS: Record<ListKey, string> = {
  experience: "Experience",
  projects: "Project",
  education: "Education",
  skills: "Skill group",
  languages: "Language",
  certifications: "Certificate",
};

/** One-off fields of the CV that can be brought back after being cleared. */
export type SingleField = "headline" | "summary" | "city" | "phone" | "email" | "link";

const PILL =
  "inline-flex items-center gap-1 rounded-full border border-[#E5E5EA] bg-white px-3 py-2 text-[12px] font-medium text-[#3A3A3C] transition-colors hover:bg-[#EAF3FF] hover:text-[#0066D6] lg:px-2.5 lg:py-1";

export function AddRow({
  doc,
  onAddEntry,
  onAddField,
}: {
  doc: ResumeDocument;
  onAddEntry: (key: ListKey) => void;
  onAddField: (field: SingleField) => void;
}) {
  const { headline, location, phone, email } = doc.basics;
  const missing: [SingleField, string][] = (
    [
      ["summary", "Summary", doc.summary],
      ["headline", "Headline", headline],
      ["city", "City", location],
      ["phone", "Phone", phone],
      ["email", "Email", email],
    ] as [SingleField, string, string][]
  )
    .filter(([, , value]) => !hasText(value))
    .map(([field, label]) => [field, label]);

  return (
    <div
      data-sheet-tools
      role="group"
      aria-label="Add to CV"
      className="zeta-no-print mb-4 flex w-full max-w-[820px] flex-wrap items-center gap-1.5"
    >
      <span className="me-1 text-[12px] text-[#6E6E73]">Add</span>
      {LIST_KEYS.map((key) => (
        <button key={key} type="button" onClick={() => onAddEntry(key)} className={PILL}>
          <Plus className="h-3 w-3" aria-hidden="true" />
          {NOUNS[key]}
        </button>
      ))}
      {[...missing, ["link", "Link"] as [SingleField, string]].map(([field, label]) => (
        <button key={field} type="button" onClick={() => onAddField(field)} className={PILL}>
          <Plus className="h-3 w-3" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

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
  const noun = depth === 1 ? "section" : depth === 3 ? "bullet" : list ? NOUNS[list].toLowerCase() : "";
  const levels = ["Section", ...(list && path.index !== undefined ? [NOUNS[list]] : [])];
  if (path.bullet !== undefined) levels.push("Bullet");

  const iconButton =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#3A3A3C] hover:bg-[#F2F2F7] aria-disabled:cursor-default aria-disabled:opacity-30 lg:h-7 lg:w-7";
  const textButton =
    "inline-flex h-10 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-[#0066D6] hover:bg-[#EAF3FF] lg:h-7";

  const move = (step: -1 | 1, label: string, Icon: typeof ArrowUp) => {
    const possible = moveNode(doc, target, step, layout) !== null;
    return (
      <button
        type="button"
        // Not `disabled`: that would drop keyboard focus when an item reaches the end.
        aria-disabled={!possible}
        aria-label={`Move ${noun} ${label}`}
        title={`Move ${noun} ${label}`}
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
          className="pointer-events-none absolute z-10 rounded-md border-2 border-[#007AFF]/60"
          style={place.ring}
        />
      )}
      <div
        ref={barRef}
        id={EDIT_BAR_ID}
        role="toolbar"
        aria-label={`Edit ${noun}`}
        className="absolute z-20 flex w-max scroll-mb-4 scroll-mt-28 lg:scroll-mt-16 max-w-full flex-wrap items-center gap-0.5 rounded-xl border border-[#E5E5EA] bg-white p-1 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
        style={{ top: place?.top ?? 0, left: place?.left ?? 0 }}
      >
        <div className="me-1 flex rounded-lg bg-[#EFEFF4] p-0.5 text-[12px] font-medium">
          {levels.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={depth === i + 1}
              onClick={() => onDepth(i + 1)}
              className={`h-9 rounded-md px-2 lg:h-6 ${
                depth === i + 1 ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#5C5C61]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {move(-1, "up", ArrowUp)}
        {move(1, "down", ArrowDown)}
        {list && depth < 3 && (
          <button
            type="button"
            onClick={() => onAddEntry(list, depth === 2 ? path.index! + 1 : undefined)}
            className={textButton}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {NOUNS[list]}
          </button>
        )}
        {section === "experience" && path.index !== undefined && depth > 1 && (
          <button
            type="button"
            onClick={() => onAddBullet(path.index!, depth === 3 ? path.bullet! + 1 : undefined)}
            className={textButton}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Bullet
          </button>
        )}
        {section !== "contact" && (
          <button
            type="button"
            aria-label={`Delete ${noun}`}
            title={`Delete ${noun}`}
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
