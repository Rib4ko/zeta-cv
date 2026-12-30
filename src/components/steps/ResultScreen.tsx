"use client";

import React, { useState } from "react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { KarimScore } from "@/components/karim";
import { Screen } from "@/components/Screen";
import { useTrial } from "@/components/trial/TrialContext";
import { Button, Group, Problem, Row, Segmented } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { levelsFor } from "@/lib/change-level";
import { openChecks } from "@/lib/claim-check";
import { hasText } from "@/lib/edit-resume";
import { useT } from "@/lib/i18n/context";
import { resumeToText } from "@/lib/resume-text";
import type { AiChange, HiddenPart } from "@/lib/schema";
import { mentions } from "@/lib/utils";
import { ScoreCard, Tips } from "./ScoreCard";
import { Working } from "./StartStep";

/** More than this and the list hides what comes after it. */
const FEW = 3;

export function ResultScreen({ onAgain }: { onAgain: () => void }) {
  const t = useT();
  const cv = useCv();
  const { on: karim } = useTrial();
  const [showAll, setShowAll] = useState(false);
  const { improvement, doc } = cv;
  if (!improvement) return null;
  const busy = cv.busy === "improve";
  // Added lines that still need a check are listed above already, so they are not repeated.
  const open = openChecks(doc);
  const changes = doc.aiChanges.filter(
    (c) =>
      hasText(c.revised) &&
      c.original !== c.revised &&
      (hasText(c.original) || !open.some((o) => o.revised === c.revised))
  );
  const shown = showAll || changes.length <= FEW + 1 ? changes : changes.slice(0, FEW);
  const cvText = resumeToText(doc);
  const { offer, hidden } = improvement;

  return (
    <Screen
      title={t.job.resultTitle}
      intro={!changes.length && !open.length ? t.job.noChanges : offer && karim ? undefined : t.job.resultIntro}
      actions={
        busy ? (
          <Button variant="gray" className="flex-1" onClick={cv.cancel}>
            {t.common.cancel}
          </Button>
        ) : (
          <Button className="flex-1" onClick={() => cv.go(screen("design"))}>
            {t.common.continue}
          </Button>
        )
      }
    >
      <Segmented
        label={t.job.version}
        value={improvement.level}
        options={levelsFor(cv.jobDescription).map((value) => ({
          value,
          label: t.job.levels[value].short,
        }))}
        onChange={(value) => value !== improvement.level && cv.improve(value)}
        disabled={busy}
      />
      {busy ? (
        <Working>{t.job.improving}</Working>
      ) : (
        <>
          <Problem>{cv.problem}</Problem>
          {offer && karim ? (
            // One block, so Karim stays in sight while the user adds what he stamps.
            <div className="space-y-7">
              <KarimScore offer={offer} before={improvement.before} />
              <ChecksToMake />
              <Tips offer={offer} />
            </div>
          ) : (
            <>
              {offer && <ScoreCard offer={offer} before={improvement.before} />}
              <ChecksToMake />
              {offer && <Tips offer={offer} />}
            </>
          )}
          {hidden.length > 0 && <Hidden parts={hidden} />}
          {changes.length > 0 && (
            <Group title={t.job.changes}>
              {shown.map((c, i) => (
                <Change key={i} change={c} />
              ))}
              {shown.length < changes.length && (
                <Row
                  label={t.job.showAll(changes.length)}
                  tone="tint"
                  chevron={false}
                  onClick={() => setShowAll(true)}
                />
              )}
            </Group>
          )}
          {!offer && improvement.missing.length > 0 && (
            <Group title={t.job.missingTitle} note={t.job.missingHelp}>
              {improvement.missing.map((word) => {
                const added = mentions(cvText, word);
                return (
                  <Row
                    key={word}
                    label={<bdi>{word}</bdi>}
                    value={
                      added ? t.details.added : <span className="text-tint">{t.job.addMissing}</span>
                    }
                    chevron={false}
                    disabled={added}
                    onClick={() => cv.addFromPost({ cv: word, kind: "tool" })}
                  />
                );
              })}
            </Group>
          )}
          <Group>
            <Row label={t.job.again} tone="tint" chevron={false} onClick={onAgain} />
            <Row label={t.job.undoAll} tone="danger" chevron={false} onClick={cv.undoImprovement} />
          </Group>
        </>
      )}
    </Screen>
  );
}

/** What was left out for this job. Closed at first, so it does not get in the way of the result. */
function Hidden({ parts }: { parts: HiddenPart[] }) {
  const t = useT();
  const cv = useCv();
  const [open, setOpen] = useState(false);
  return (
    <Group title={t.job.hidden.title(parts.length)} note={t.job.hidden.help}>
      {open ? (
        parts.map((part) => (
          <Row
            key={`${part.section} ${part.id} ${part.text}`}
            label={<bdi>{part.text}</bdi>}
            value={<span className="text-tint">{t.job.hidden.putBack}</span>}
            chevron={false}
            onClick={() => cv.showAgain(part)}
          />
        ))
      ) : (
        <Row label={t.job.hidden.show} tone="tint" chevron={false} onClick={() => setOpen(true)} />
      )}
    </Group>
  );
}

function Change({ change: { section, target, original, revised } }: { change: AiChange }) {
  const t = useT();
  const names: Record<string, string> = {
    basics: t.fields.headline,
    summary: t.details.summary,
    skills: t.details.skills,
  };
  const where = target || names[section];
  return (
    <div className="space-y-2.5 px-4 py-4">
      {hasText(where) && (
        <p dir="auto" className="text-[16px] font-semibold leading-snug">
          {where}
        </p>
      )}
      {hasText(original) && <Version label={t.job.before} text={original} muted />}
      <Version label={hasText(original) ? t.job.after : t.details.added} text={revised} />
    </div>
  );
}

function Version({ label, text, muted }: { label: string; text: string; muted?: boolean }) {
  return (
    <div>
      <p className="text-[14px] text-ink-2">{label}</p>
      <p dir="auto" className={`text-[16px] leading-snug ${muted ? "text-ink-2" : ""}`}>
        {text}
      </p>
    </div>
  );
}
