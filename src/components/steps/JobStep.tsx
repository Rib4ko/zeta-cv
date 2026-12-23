"use client";

import React, { useState } from "react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { Screen } from "@/components/Screen";
import { Button, ChoiceList, Group, PasteBox, Problem, Row, Segmented } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { levelsFor, recommendedLevel } from "@/lib/change-level";
import { openChecks } from "@/lib/claim-check";
import { hasText } from "@/lib/edit-resume";
import { LANGUAGE_NAMES, UI_LANGUAGES } from "@/lib/i18n";
import { useT } from "@/lib/i18n/context";
import { resumeToText } from "@/lib/resume-text";
import type { AiChange } from "@/lib/schema";
import { mentions } from "@/lib/utils";
import { Working } from "./StartStep";

export function JobStep() {
  const cv = useCv();
  const [editing, setEditing] = useState(false);
  if (cv.improvement && !editing) {
    return <Result key="result" onAgain={() => setEditing(true)} />;
  }
  return <Ask key="ask" onDone={() => setEditing(false)} />;
}

function Ask({ onDone }: { onDone: () => void }) {
  const t = useT();
  const cv = useCv();
  const [choosing, setChoosing] = useState(false);
  const busy = cv.busy === "improve";

  if (cv.isBlank) {
    return (
      <Screen
        title={t.job.emptyTitle}
        intro={t.job.emptyText}
        actions={
          <Button className="flex-1" onClick={() => cv.go(screen("details"))}>
            {t.job.goToDetails}
          </Button>
        }
      >
        {null}
      </Screen>
    );
  }

  return (
    <Screen
      title={t.job.title}
      intro={t.job.intro}
      actions={
        busy ? (
          <Button variant="gray" className="flex-1" onClick={cv.cancel}>
            {t.common.cancel}
          </Button>
        ) : (
          <>
            <Button variant="gray" onClick={() => cv.go(screen("design"))}>
              {t.job.skip}
            </Button>
            <Button
              className="flex-1"
              onClick={async () => {
                await cv.improve();
                onDone();
              }}
            >
              {t.job.improve}
            </Button>
          </>
        )
      }
    >
      {busy ? (
        <Working>{t.job.improving}</Working>
      ) : (
        <>
          <Problem>{cv.problem}</Problem>
          <div>
            <PasteBox
              label={t.job.post}
              placeholder={t.job.postPlaceholder}
              value={cv.jobDescription}
              onChange={cv.setJobDescription}
            />
            {!hasText(cv.jobDescription) && (
              <p className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{t.job.noPost}</p>
            )}
          </div>
          <ChoiceList
            title={t.job.howMuch}
            value={cv.level}
            options={levelsFor(cv.jobDescription).map((value) => ({
              value,
              label: t.job.levels[value].title,
              hint: t.job.levels[value].hint,
              badge: value === recommendedLevel(cv.jobDescription) ? t.job.recommended : undefined,
            }))}
            onChange={cv.setLevel}
            note={t.job.tryOthers}
          />
          {choosing ? (
            <section>
              <h2 className="mb-2 px-4 text-[15px] font-semibold">
                {t.job.writtenIn[cv.targetLanguage]}
              </h2>
              <Segmented
                label={t.job.language}
                value={cv.targetLanguage}
                options={UI_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
                onChange={cv.setJobLanguage}
              />
            </section>
          ) : (
            <Group>
              <Row
                label={t.job.writtenIn[cv.targetLanguage]}
                value={<span className="text-tint">{t.common.change}</span>}
                chevron={false}
                onClick={() => setChoosing(true)}
              />
            </Group>
          )}
        </>
      )}
      <p className="px-4 text-[14px] leading-snug text-ink-2">{t.job.privacy}</p>
    </Screen>
  );
}

/** More than this and the list hides what comes after it. */
const FEW = 3;

function Result({ onAgain }: { onAgain: () => void }) {
  const t = useT();
  const cv = useCv();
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

  return (
    <Screen
      title={t.job.resultTitle}
      intro={changes.length || open.length ? t.job.resultIntro : t.job.noChanges}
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
          <ChecksToMake />
          {changes.length > 0 && (
            <Group>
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
          {improvement.missing.length > 0 && (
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
                    onClick={() => cv.addSkill(word)}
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
