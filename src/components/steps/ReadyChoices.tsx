"use client";

import React from "react";
import { ArrowRight, BriefcaseBusiness, ChevronRight, FilePlus2, Palette, PencilLine, type LucideIcon } from "lucide-react";
import { KarimWaiting } from "@/components/karim/Karim";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { useT } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

export const LOOKS = [1, 2, 3, 4] as const;
export type Look = (typeof LOOKS)[number];

interface Choice {
  label: string;
  icon: LucideIcon;
  /** Only for the look where every icon has its own colour. */
  color: string;
  open: () => void;
}

/** What somebody can do with the finished CV: adapt it to a job first, and three smaller things. */
export function ReadyChoices({ look }: { look: Look }) {
  const t = useT();
  const cv = useCv();
  const texts = t.guided.ready;
  const adapt = () => cv.go(screen("job"));
  const others: Choice[] = [
    { label: texts.edit, icon: PencilLine, color: "bg-tint", open: () => cv.go(screen("details")) },
    { label: texts.design, icon: Palette, color: "bg-[#8a3ffc]", open: () => cv.go(screen("design")) },
    { label: texts.another, icon: FilePlus2, color: "bg-[#1f8a4c]", open: () => cv.go(screen("start")) },
  ];
  const Adapt = { 1: AdaptBlue, 2: AdaptKarim, 3: AdaptFramed, 4: AdaptRow }[look];
  return (
    <>
      <Adapt onClick={adapt} />
      {look === 3 ? <Tiles choices={others} /> : <Rows choices={others} look={look} />}
    </>
  );
}

function Badge({ className }: { className?: string }) {
  const t = useT();
  return (
    <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-[13px] font-semibold leading-snug", className)}>
      {t.job.recommended}
    </span>
  );
}

const YELLOW = "bg-[#ffd84d] text-ink";
const CARD = "group block w-full rounded-[18px] text-start transition-[background-color,box-shadow,transform] active:scale-[0.985] motion-reduce:transform-none";

function Arrow({ className }: { className?: string }) {
  return (
    <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", className)}>
      <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" strokeWidth={2.4} aria-hidden="true" />
    </span>
  );
}

/** 1: a blue card. */
function AdaptBlue({ onClick }: { onClick: () => void }) {
  const texts = useT().guided.ready;
  return (
    <button type="button" onClick={onClick} className={cn(CARD, "flex items-center gap-3.5 bg-tint p-4 text-white shadow-[0_8px_20px_rgb(0_102_204/0.28)] hover:bg-tint-press")}>
      <span className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-[13px] bg-white/18">
        <BriefcaseBusiness className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <Badge className={YELLOW} />
        <span className="mt-1.5 block text-[19px] font-bold leading-snug">{texts.adapt}</span>
        <span className="mt-0.5 block text-[15px] leading-snug text-white/90">{texts.adaptHint}</span>
      </span>
      <Arrow className="bg-white text-tint" />
    </button>
  );
}

/** 2: Karim, with a button that looks like one. */
function AdaptKarim({ onClick }: { onClick: () => void }) {
  const t = useT();
  const texts = t.guided.ready;
  return (
    <button type="button" onClick={onClick} className={cn(CARD, "flex overflow-hidden bg-surface shadow-[0_6px_18px_rgb(0_0_0/0.12)]")}>
      <span aria-hidden="true" className="relative w-[118px] shrink-0 overflow-hidden bg-[#f9c795]">
        <span className="absolute -left-[40px] bottom-0 block w-[290px]">
          <KarimWaiting />
        </span>
      </span>
      <span className="min-w-0 flex-1 p-4">
        <Badge className={YELLOW} />
        <span className="mt-1.5 block text-[18px] font-bold leading-snug">{texts.adapt}</span>
        <span className="mt-0.5 block text-[15px] leading-snug text-ink-2">{texts.adaptHint}</span>
        <span className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-[12px] bg-tint px-3 py-2 leading-snug text-[16px] font-semibold text-white group-hover:bg-tint-press">
          {t.guided.adapt.button}
          <ArrowRight className="h-5 w-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}

/** 3: a white card in a blue frame, with the word on the frame. */
function AdaptFramed({ onClick }: { onClick: () => void }) {
  const texts = useT().guided.ready;
  return (
    <button type="button" onClick={onClick} className={cn(CARD, "relative !mt-9 flex items-center gap-3.5 bg-surface px-4 pb-4 pt-5 shadow-[inset_0_0_0_2px_var(--color-tint)] hover:bg-tint-soft")}>
      <Badge className="absolute -top-3 start-4 bg-tint text-white" />
      <BriefcaseBusiness className="h-8 w-8 shrink-0 text-tint" strokeWidth={1.8} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-[18px] font-bold leading-snug text-tint">{texts.adapt}</span>
        <span className="mt-0.5 block text-[15px] leading-snug text-ink-2">{texts.adaptHint}</span>
      </span>
      <Arrow className="bg-tint text-white" />
    </button>
  );
}

/** 4: a row like the others, only bigger. */
function AdaptRow({ onClick }: { onClick: () => void }) {
  const texts = useT().guided.ready;
  return (
    <button type="button" onClick={onClick} className={cn(CARD, "flex items-center gap-3.5 bg-surface p-4 hover:bg-[#f7f7fa]")}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[13px] bg-[#e8590c] text-white">
        <BriefcaseBusiness className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[18px] font-bold leading-snug">
          {texts.adapt}
          <Badge className="bg-[#fff0e6] text-[#a33c00]" />
        </span>
        <span className="mt-0.5 block text-[15px] leading-snug text-ink-2">{texts.adaptHint}</span>
      </span>
      <ChevronRight className="h-6 w-6 shrink-0 text-ink-2 rtl:rotate-180" aria-hidden="true" />
    </button>
  );
}

function Rows({ choices, look }: { choices: Choice[]; look: Look }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-[18px] bg-surface">
      {choices.map(({ label, icon: Icon, color, open }) => (
        <button
          key={label}
          type="button"
          onClick={open}
          className="flex min-h-14 w-full items-center gap-3.5 px-4 py-2.5 text-start text-[17px] leading-snug transition-colors -outline-offset-3 hover:bg-[#f7f7fa] active:bg-fill"
        >
          {look === 1 ? (
            <Icon className="h-6 w-6 shrink-0 text-tint" strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center",
                look === 2 ? "rounded-full bg-tint-soft text-tint" : cn("rounded-[10px] text-white", color)
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0 flex-1">{label}</span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#a0a0a6] rtl:rotate-180" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

function Tiles({ choices }: { choices: Choice[] }) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {choices.map(({ label, icon: Icon, open }) => (
        <button
          key={label}
          type="button"
          onClick={open}
          className="flex min-h-[108px] flex-col items-center gap-2 rounded-[18px] bg-surface px-2 pb-3 pt-4 text-center text-[15px] font-medium leading-tight transition-colors hover:bg-[#f7f7fa] active:bg-fill"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tint-soft text-tint">
            <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
          </span>
          <span className="flex flex-1 items-center">{label}</span>
        </button>
      ))}
    </div>
  );
}
