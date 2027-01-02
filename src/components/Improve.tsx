"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button, Field } from "@/components/ui";
import { fixKey, toImprove, type Fix } from "@/lib/advice";
import { skillsToTap, STRENGTHS } from "@/lib/answers";
import { cityName } from "@/lib/cities";
import { openChecks } from "@/lib/claim-check";
import { hasText } from "@/lib/edit-resume";
import { useI18n, useT } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { adviceHint, adviceLabel, advicePanel } from "./Advice";
import type { Panel } from "./useNav";
import { useCv } from "./useWorkspace";

/** More than this and nobody reads the list. */
const FEW = 3;

const SHORT = ["name", "phone", "email", "location", "role", "company", "period"] as const;
type Short = (typeof SHORT)[number];

/** What is short enough to type in the list itself. Everything else has a form of its own. */
const fieldsOf = (fix: Fix): Short[] => {
  switch (fix.kind) {
    case "name": return ["name"];
    case "phone": return ["phone"];
    case "address":
    case "email": return ["email"];
    case "town": return ["location"];
    case "job": return fix.lacks;
    default: return [];
  }
};
const panelOf = (fix: Fix): Panel => {
  switch (fix.kind) {
    case "name":
    case "phone":
    case "address":
    case "town": return { section: "basics" };
    case "job":
    case "tasks": return { section: "experience", index: fix.index };
    case "skills":
    case "summary": return { section: fix.kind };
    default: return advicePanel(fix);
  }
};

/** What would make the finished CV better, a few things at a time, each to settle on the spot. */
export function Improve() {
  const t = useT().improve;
  const cv = useCv();
  const title = useId();
  const heading = useRef<HTMLHeadingElement | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const all = useMemo(() => toImprove(cv.doc), [cv.doc]);
  const isOff = (fix: Fix) => cv.isPutOff(fixKey(fix));
  const left = all.filter((fix) => !isOff(fix));
  const off = all.length - left.length;
  const items = left.slice(0, FEW);
  const more = left.length - items.length;

  /** The line they settled is gone, and keyboards and screen readers need somewhere to be. */
  const settled = () => {
    setOpen(null);
    heading.current?.focus({ preventScroll: true });
  };
  /** Not while something is put aside: a CV without a phone number is not ready to send. */
  const nothing = !all.length && !openChecks(cv.doc).length;
  if (!items.length && !nothing && !off) return null;

  return (
    <section aria-labelledby={title}>
      <h2 ref={heading} id={title} tabIndex={-1} className={cn("mb-2 px-4 text-[15px] font-semibold outline-none", !items.length && "sr-only")}>
        {items.length ? t.title(items.length) : nothing ? t.done : t.again(off)}
      </h2>
      {items.length > 0 ? (
        <div className="divide-y divide-line overflow-hidden rounded-[14px] bg-surface">
          {items.map((fix) => {
            const key = fixKey(fix);
            return (
              <Item
                key={key}
                fix={fix}
                open={open === key}
                onToggle={() => setOpen(open === key ? null : key)}
                onSettled={settled}
                onPutOff={() => {
                  cv.putOff(key);
                  settled();
                }}
              />
            );
          })}
        </div>
      ) : (
        nothing && (
          <p className="flex items-center gap-3 rounded-[14px] bg-surface px-4 py-3.5 text-[17px] leading-snug">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-[#15803d] text-white">
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
            {t.done}
          </p>
        )
      )}
      {more > 0 && <p className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{t.more(more)}</p>}
      {off > 0 && (
        <button
          type="button"
          onClick={() => cv.bringBack(all.map(fixKey))}
          className="min-h-11 px-4 text-start text-[15px] font-medium text-tint underline underline-offset-2"
        >
          {t.again(off)}
        </button>
      )}
    </section>
  );
}

const CHIP = "min-h-11 rounded-full px-4 text-[16px] font-medium transition-colors";

function Item({
  fix,
  open,
  onToggle,
  onSettled,
  onPutOff,
}: {
  fix: Fix;
  open: boolean;
  onToggle: () => void;
  onSettled: () => void;
  onPutOff: () => void;
}) {
  const { t, lang } = useI18n();
  const cv = useCv();
  const id = useId();
  const form = useRef<HTMLFormElement | null>(null);
  const [typed, setTyped] = useState<Partial<Record<Short, string>>>({});
  const fields = fieldsOf(fix);
  const [tapped, setTapped] = useState<string[]>([]);
  const skills = fix.kind === "skills" ? skillsToTap(cv.doc) : [];
  const { label, hint } = textsOf(fix, t);
  useEffect(() => {
    if (open) form.current?.querySelector("input")?.focus();
  }, [open]);

  const given = fields.filter((name) => hasText(typed[name] ?? ""));
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (tapped.length) {
      const { language } = cv.doc;
      const items = skills.flatMap((s) => (tapped.includes(s.id) ? [s.text[language]] : []));
      cv.patch({ skills: [{ group: STRENGTHS[language], items }] });
      onSettled();
      return;
    }
    if (!given.length) return;
    const change = Object.fromEntries(
      given.map((name) => [name, name === "location" ? cityName(typed[name]!) : typed[name]!.trim()])
    );
    if (fix.kind === "job") cv.patchItem("experience", fix.index, change);
    else cv.patchBasics(change);
    onSettled();
  };
  /** As the same field looks in the form for it. */
  const looks = (name: Short) => {
    switch (name) {
      case "phone": return { type: "tel", autoComplete: "tel", dir: "ltr" as const };
      case "email": return { type: "email", autoComplete: "email", dir: "ltr" as const };
      case "name": return { autoComplete: "name" };
      case "company": return { placeholder: t.improve.companyExample };
      case "period": return { placeholder: t.improve.periodExample };
      default: return {};
    }
  };

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className="flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-start text-[17px] leading-snug -outline-offset-3 transition-colors hover:bg-[#f7f7fa]"
      >
        <span className="min-w-0 flex-1">{label}</span>
        <ChevronDown
          className={cn("h-5 w-5 shrink-0 text-[#a0a0a6] transition-transform motion-reduce:transition-none", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      <form ref={form} id={id} hidden={!open} onSubmit={save} className="px-4 pb-2">
        {hint && <p className="text-[15px] leading-snug text-ink-2">{hint}</p>}
        {fields.length > 0 && (
          <div className="mt-3 divide-y divide-line rounded-[14px] border border-line">
            {fields.map((name) => (
              <Field
                key={name}
                label={t.fields[name]}
                value={typed[name] ?? ""}
                onChange={(value) => setTyped((prev) => ({ ...prev, [name]: value }))}
                {...looks(name)}
              />
            ))}
          </div>
        )}
        {skills.length > 0 && (
          <div role="group" aria-label={label} className="mt-3 flex flex-wrap gap-2 pb-1">
            {skills.map(({ id: skill, text }) => {
              const on = tapped.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTapped(on ? tapped.filter((x) => x !== skill) : [...tapped, skill])}
                  className={cn(CHIP, on ? "bg-tint text-white" : "bg-fill active:bg-line")}
                >
                  {text[lang]}
                </button>
              );
            })}
            <button type="button" onClick={() => cv.openPanel(panelOf(fix))} className={cn(CHIP, "text-tint")}>
              {t.improve.other}
            </button>
          </div>
        )}
        <div className="-mx-3 mt-1 flex flex-wrap gap-1">
          {fields.length > 0 || skills.length > 0 ? (
            <Button type="submit" variant="plain" disabled={!given.length && !tapped.length} className="min-h-11 px-3 text-[16px] font-semibold">
              {t.improve.save}
            </Button>
          ) : (
            <Button variant="plain" className="min-h-11 px-3 text-[16px] font-semibold" onClick={() => cv.openPanel(panelOf(fix))}>
              {t.improve.open}
            </Button>
          )}
          <Button variant="plain" className="min-h-11 px-3 text-[16px]" onClick={onPutOff}>
            {t.improve.later}
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Keeps "Serveur" in one piece inside an Arabic sentence, without turning the sentence around. */
const apart = (name: string) => `\u2068${name}\u2069`;

function textsOf(fix: Fix, t: ReturnType<typeof useT>): { label: string; hint: string } {
  const { hints, ...texts } = t.improve;
  switch (fix.kind) {
    case "name": return { label: t.done.missingName, hint: "" };
    case "phone": return { label: texts.phone, hint: hints.phone };
    case "address": return { label: texts.address, hint: hints.address };
    case "town": return { label: texts.town, hint: hints.town };
    case "job": return { label: fix.name ? texts.job(apart(fix.name)) : texts.someJob, hint: fix.lacks.includes("period") ? hints.job : "" };
    case "tasks": return { label: texts.tasks(apart(fix.name)), hint: hints.tasks };
    case "skills": return { label: texts.skills, hint: hints.skills };
    case "summary": return { label: texts.summary, hint: hints.summary };
    default: return { label: adviceLabel(t.advice, fix), hint: adviceHint(t.advice, fix) };
  }
}
