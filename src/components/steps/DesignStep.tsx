"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { LayoutThumb } from "@/components/LayoutThumb";
import { PhotoHolder } from "@/components/PhotoHolder";
import { Screen } from "@/components/Screen";
import { Button, Group, Row, SliderRow, SwitchRow } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { useT } from "@/lib/i18n/context";
import type { TemplateId } from "@/lib/schema";
import { ACCENT_PRESETS, resolveTheme, TEMPLATE_LAYOUTS } from "@/lib/templates";
import { cn } from "@/lib/utils";

const LAYOUTS = Object.keys(TEMPLATE_LAYOUTS) as TemplateId[];

export function DesignStep() {
  const t = useT();
  const cv = useCv();
  const [spacingOpen, setSpacingOpen] = useState(false);
  const { overrides, setOverrides } = cv;

  return (
    <Screen
      title={t.design.title}
      intro={t.design.intro}
      actions={
        <Button className="flex-1" onClick={() => (cv.guided ? cv.back(screen("done")) : cv.go(screen("done")))}>
          {cv.guided ? t.guided.ready.see : t.common.continue}
        </Button>
      }
    >
      <PhotoHolder />
      <div role="group" aria-label={t.design.layouts} className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
        {LAYOUTS.map((id) => {
          const active = id === cv.template;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => cv.setTemplate(id)}
              className="group self-start rounded-[12px] text-start"
            >
              <span
                className={cn(
                  "block rounded-[10px] bg-surface p-3 transition-shadow",
                  active
                    ? "shadow-[inset_0_0_0_3px_var(--color-tint)]"
                    : "group-hover:shadow-[inset_0_0_0_2px_#c3c3ca]"
                )}
              >
                <LayoutThumb id={id} color={resolveTheme(id, cv.accent).accent} />
              </span>
              <span className="mt-2 flex items-center gap-1 px-1 text-[16px] font-semibold">
                <bdi>{TEMPLATE_LAYOUTS[id].label}</bdi>
                {active && <Check className="h-4 w-4 text-tint" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className="block px-1 text-[14px] leading-snug text-ink-2">
                {t.design.hints[id]}
              </span>
            </button>
          );
        })}
      </div>

      <section aria-labelledby="colour-title">
        <h2 id="colour-title" className="mb-2 px-4 text-[15px] font-semibold">
          {t.design.colour}
        </h2>
        <div className="flex flex-wrap gap-1 rounded-[14px] bg-surface p-3">
          {[null, ...ACCENT_PRESETS.map((p) => p.value)].map((value) => {
            const active = cv.accent === value;
            const name = t.design.colours[value ?? "default"];
            return (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={active}
                onClick={() => cv.setAccent(value)}
                className="grid h-11 w-11 place-items-center rounded-full"
              >
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-full text-white",
                    active && "shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--color-tint)]"
                  )}
                  style={{ background: value ?? resolveTheme(cv.template, null).accent }}
                >
                  {active && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 px-4 text-[14px] text-ink-2">{t.design.colours[cv.accent ?? "default"]}</p>
      </section>

      <div className="space-y-3">
        <Group>
          <SwitchRow
            label={t.design.onePage}
            checked={cv.pageMode === "single"}
            onChange={(on) => cv.setPageMode(on ? "single" : "multi")}
          />
          <Row
            label={t.design.spacing}
            value={cv.useManualLayout ? t.design.spacingManual : t.design.spacingAuto}
            onClick={() => setSpacingOpen((v) => !v)}
            chevron={false}
          />
          {spacingOpen && (
            <SwitchRow
              label={t.design.adjustMyself}
              checked={cv.useManualLayout}
              onChange={cv.setUseManualLayout}
            />
          )}
          {spacingOpen && cv.useManualLayout && (
            <>
              <SliderRow
                label={t.design.textSize}
                display={`${Math.round(overrides.fontScale * 100)}%`}
                min={0.85}
                max={1.15}
                step={0.01}
                value={overrides.fontScale}
                onChange={(fontScale) => setOverrides((o) => ({ ...o, fontScale }))}
              />
              <SliderRow
                label={t.design.density}
                display={`${Math.round((1 - overrides.density) * 100)}%`}
                min={0}
                max={1}
                step={0.05}
                // Stored as density, shown as space: moving right gives more room.
                value={1 - overrides.density}
                onChange={(space) => setOverrides((o) => ({ ...o, density: 1 - space }))}
              />
              <SliderRow
                label={t.design.margins}
                display={`${overrides.marginMm} mm`}
                min={9}
                max={18}
                step={0.5}
                value={overrides.marginMm}
                onChange={(marginMm) => setOverrides((o) => ({ ...o, marginMm }))}
              />
            </>
          )}
        </Group>
        <TooLong />
      </div>
    </Screen>
  );
}

/** Appears only when the CV really does not fit. */
export function TooLong() {
  const t = useT();
  const cv = useCv();
  return (
    <div role="status">
      {cv.overflow && !cv.isBlank && (
        <p className="rounded-[14px] bg-warn-soft px-4 py-3 text-[16px] leading-snug text-warn">
          {t.design.tooLong}
        </p>
      )}
    </div>
  );
}
