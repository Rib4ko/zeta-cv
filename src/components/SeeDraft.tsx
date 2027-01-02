"use client";

import React from "react";
import { useCv } from "@/components/useWorkspace";
import type { CvPart } from "@/lib/answers";
import { hasText } from "@/lib/edit-resume";
import { useT } from "@/lib/i18n/context";
import type { ResumeDocument } from "@/lib/schema";

const INK = "#1c1c1e";
const TINT = "#0066cc";
const EMPTY = "#dcdce1";
/** More lines than this don't fit on the little page. */
const MOST = 4;

/** A little CV that gets a line for every answer. The part being asked about is marked in yellow. */
function MiniCv({ doc, now }: { doc: ResumeDocument; now: CvPart }) {
  const { basics } = doc;
  const first: CvPart = now === "skills" || (!doc.experience.length && doc.skills.length) ? "skills" : "experience";
  const lines =
    first === "skills"
      ? doc.skills.flatMap((s) => s.items).filter(hasText).length
      : doc.experience.reduce((n, job) => n + (hasText(job.role) ? 1 : 0) + job.bullets.filter(hasText).length, 0);
  const studied = doc.education.some((e) => hasText(e.degree) || hasText(e.details));
  const spoken = doc.languages.filter(hasText).length;
  const line = (x: number, y: number, w: number, on: boolean, h = 2, ink = INK) => (
    <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={h / 2} fill={on ? ink : EMPTY} className="transition-[fill] duration-300 motion-reduce:transition-none" />
  );
  const MARK: Record<CvPart, [y: number, h: number]> = {
    contact: [4, 7],
    headline: [11.5, 5.5],
    experience: [21, 24],
    skills: [21, 24],
    education: [47, 14],
    languages: [63, 12],
  };
  const [markY, markH] = MARK[now];
  return (
    <svg viewBox="0 0 56 80" className="h-[54px] w-auto rounded-[4px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.14),0_2px_6px_rgb(0_0_0/0.12)] rtl:-scale-x-100" aria-hidden="true">
      <rect x="3" y={markY} width="50" height={markH} rx="2" fill="#ffd84d" opacity="0.6" />
      {line(6, 5.5, 28, hasText(basics.name), 4)}
      {line(6, 13, 20, hasText(basics.headline), 2.4, TINT)}
      {line(6, 23, 14, lines > 0, 2.4, TINT)}
      {Array.from({ length: MOST }, (_, i) => line(6, 28.5 + i * 4, [44, 38, 42, 30][i], lines > i))}
      {line(6, 49, 14, studied, 2.4, TINT)}
      {line(6, 55, 36, studied)}
      {line(6, 65, 14, spoken > 0, 2.4, TINT)}
      {[0, 1, 2].map((i) => line(6 + i * 14, 70.5, 11, spoken > i))}
    </svg>
  );
}

/** On phones, the way to the CV while Karim is still asking. */
export function SeeDraft({ now }: { now: CvPart }) {
  const t = useT();
  const cv = useCv();
  if (cv.isDesktop || !cv.draft) return null;
  return (
    <button
      type="button"
      onClick={() => cv.go({ ...cv.nav, preview: true })}
      className="-me-1 flex min-h-11 items-center gap-2.5 rounded-[10px] px-1 text-[15px] font-medium text-tint"
    >
      {t.guided.ready.see}
      <MiniCv doc={cv.draft} now={now} />
    </button>
  );
}
