"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Group, Row } from "@/components/ui";
import { screen, type Panel } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { askState, atsScore, gain, gainInJob, GAP_POINTS, gapsIn, type Gap } from "@/lib/ats-score";
import { useT } from "@/lib/i18n/context";
import { addAsk } from "@/lib/offer-edits";
import type { JobOffer, ResumeDocument } from "@/lib/schema";

/** The score, which moves as soon as the CV does. */
export function ScoreCard({ offer, before }: { offer: JobOffer; before: ResumeDocument }) {
  const t = useT();
  const { doc } = useCv();
  const score = useMemo(() => atsScore(doc, offer), [doc, offer]);
  // The words of the job post can't be found in a CV that was still in another language.
  const first = useMemo(
    () => (before.language === doc.language ? atsScore(before, offer) : null),
    [before, doc.language, offer]
  );
  return (
    <section aria-label={t.job.score.title} className="rounded-[14px] bg-surface px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold">{t.job.score.title}</h2>
        {first !== null && first !== score && (
          <p className="text-[15px] tabular-nums text-ink-2">{t.job.score.before(first)}</p>
        )}
      </div>
      <p role="status" className="mt-1 flex items-baseline gap-2">
        <span className="text-[44px] font-bold leading-none tabular-nums tracking-[-0.02em]">{score}</span>
        <span className="text-[16px] text-ink-2">{t.job.score.outOf}</span>
      </p>
      <div aria-hidden="true" className="mt-3 h-2.5 overflow-hidden rounded-full bg-fill">
        <div
          className="h-full rounded-full bg-tint transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${score}%` }}
        />
      </div>
      <p className="mt-3 text-[14px] leading-snug text-ink-2">{t.job.score.about}</p>
    </section>
  );
}

const PANEL: Record<Gap, Panel> = {
  contact: { section: "basics" },
  dates: { section: "experience" },
  summary: { section: "summary" },
};

/** More than this and nobody reads the list. */
const FEW = 6;

/** What would raise the score, the most important first. */
export function Tips({
  offer,
  title,
  rest = false,
  withoutExperience = false,
}: {
  offer: JobOffer;
  title?: string;
  /** Leaves out what a game has asked about already. */
  rest?: boolean;
  /** The game has its own button for it. */
  withoutExperience?: boolean;
}) {
  const t = useT();
  const cv = useCv();
  const { doc } = cv;
  const [showAll, setShowAll] = useState(false);
  const { score } = t.job;
  const newJob = (index?: number) => cv.go(screen("job", { section: "new-job", index }));

  const asks = offer.asks
    .map((ask, index) => ({ ask, index, state: askState(doc, ask) }))
    .filter(({ ask, state }) => state !== "shown" && !(rest && state === "missing" && ask.kind !== "diploma"))
    // Adding one keeps it in its place, so the list does not jump under the finger.
    .sort((a, b) => Number(b.ask.must) - Number(a.ask.must));
  const gaps = gapsIn(doc);
  const shown = showAll || asks.length <= FEW + 1 ? asks : asks.slice(0, FEW);

  if (withoutExperience && !asks.length && !gaps.length) return null;
  return (
    <Group title={title ?? score.raise} note={asks.length ? score.onlyTrue : gaps.length ? undefined : score.complete}>
      {!withoutExperience && (
        <Row
          leading={
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tint text-white">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </span>
          }
          label={<span className="font-semibold">{score.addExperience}</span>}
          hint={offer.field === "different" ? score.addExperienceNewField : score.addExperienceHint}
          onClick={() => newJob()}
        />
      )}
      {gaps.map((gap) => (
        <Row
          key={gap}
          label={score.gaps[gap]}
          value={<bdi dir="ltr" className="tabular-nums text-tint">+{GAP_POINTS[gap]}</bdi>}
          onClick={() => cv.openPanel(PANEL[gap])}
        />
      ))}
      {shown.map(({ ask, index, state }) => {
        if (state === "listed") {
          return (
            <Row
              key={index}
              label={<bdi>{ask.cv}</bdi>}
              hint={score.showInJob(gainInJob(ask, offer))}
              onClick={() => newJob(index)}
            />
          );
        }
        if (ask.kind === "diploma") {
          return (
            <Row
              key={index}
              label={<bdi>{ask.cv}</bdi>}
              hint={score.diploma}
              onClick={() => cv.openPanel({ section: "education" })}
            />
          );
        }
        return (
          <Row
            key={index}
            label={<bdi>{ask.cv}</bdi>}
            value={
              <span className="tabular-nums text-tint">{score.add(gain(doc, addAsk(doc, ask), offer))}</span>
            }
            chevron={false}
            onClick={() => cv.addFromPost(ask)}
          />
        );
      })}
      {shown.length < asks.length && (
        <Row
          label={score.more(asks.length - shown.length)}
          tone="tint"
          chevron={false}
          onClick={() => setShowAll(true)}
        />
      )}
    </Group>
  );
}
