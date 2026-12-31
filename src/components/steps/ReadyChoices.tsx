"use client";

import React from "react";
import { ArrowRight, BriefcaseBusiness, ChevronRight, FilePlus2, Palette, PencilLine } from "lucide-react";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { useT } from "@/lib/i18n/context";

/** What somebody can do with the finished CV: adapt it to a job first, and three smaller things. */
export function ReadyChoices() {
  const t = useT();
  const cv = useCv();
  const texts = t.guided.ready;
  const others = [
    { label: texts.edit, icon: PencilLine, step: "details" },
    { label: texts.design, icon: Palette, step: "design" },
    { label: texts.another, icon: FilePlus2, step: "start" },
  ] as const;
  return (
    <>
      {/* No picture and no second button in here: with those it looked like an advertisement. */}
      <button
        type="button"
        onClick={() => cv.go(screen("job"))}
        className="group flex w-full items-center gap-3.5 rounded-[18px] bg-tint p-4 text-start text-white shadow-[0_8px_20px_rgb(0_102_204/0.28)] transition-[background-color,transform] hover:bg-tint-press active:scale-[0.985] motion-reduce:transform-none"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-[13px] bg-white/18">
          <BriefcaseBusiness className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="inline-block rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-[13px] font-semibold leading-snug text-ink">
            {t.job.recommended}
          </span>
          <span className="mt-1.5 block text-[19px] font-bold leading-snug">{texts.adapt}</span>
          <span className="mt-0.5 block text-[15px] leading-snug text-white/90">{texts.adaptHint}</span>
        </span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-tint">
          <ArrowRight
            className="h-5 w-5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
            strokeWidth={2.4}
            aria-hidden="true"
          />
        </span>
      </button>
      <div className="divide-y divide-line overflow-hidden rounded-[18px] bg-surface">
        {others.map(({ label, icon: Icon, step }) => (
          <button
            key={step}
            type="button"
            onClick={() => cv.go(screen(step))}
            className="flex min-h-14 w-full items-center gap-3.5 px-4 py-2.5 text-start text-[17px] leading-snug transition-colors -outline-offset-3 hover:bg-[#f7f7fa] active:bg-fill"
          >
            <Icon className="h-6 w-6 shrink-0 text-tint" strokeWidth={1.8} aria-hidden="true" />
            <span className="min-w-0 flex-1">{label}</span>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#a0a0a6] rtl:rotate-180" aria-hidden="true" />
          </button>
        ))}
      </div>
    </>
  );
}
