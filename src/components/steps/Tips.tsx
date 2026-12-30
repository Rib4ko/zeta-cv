"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Group, Row } from "@/components/ui";
import { screen, type Panel } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { askState, gain, gainInJob, GAP_POINTS, gapsIn, type Gap } from "@/lib/ats-score";
import { useT } from "@/lib/i18n/context";
import { addAsk } from "@/lib/offer-edits";
import type { JobOffer } from "@/lib/schema";

const PANEL: Record<Gap, Panel> = {
  contact: { section: "basics" },
  dates: { section: "experience" },
  summary: { section: "summary" },
};

/** More than this and nobody reads the list. */
const FEW = 6;

/** What would raise the score, the most important first. */
export function Tips({ offer }: { offer: JobOffer }) {
  const t = useT();
  const cv = useCv();
  const { doc } = cv;
  const [showAll, setShowAll] = useState(false);
  const { score } = t.job;
  const newJob = (index?: number) => cv.go(screen("job", { section: "new-job", index }));

  const asks = offer.asks
    .map((ask, index) => ({ ask, index, state: askState(doc, ask) }))
    .filter(({ state }) => state !== "shown")
    // Adding one keeps it in its place, so the list does not jump under the finger.
    .sort((a, b) => Number(b.ask.must) - Number(a.ask.must));
  const gaps = gapsIn(doc);
  const shown = showAll || asks.length <= FEW + 1 ? asks : asks.slice(0, FEW);

  return (
    <Group title={score.raise} note={asks.length ? score.onlyTrue : gaps.length ? undefined : score.complete}>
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
