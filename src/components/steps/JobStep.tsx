"use client";

import React, { useState } from "react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { Screen } from "@/components/Screen";
import { Button, ChoiceList, Group, PasteBox, Problem, Row, Segmented } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { CHANGE_LEVELS } from "@/lib/change-level";
import { openChecks } from "@/lib/claim-check";
import { hasText } from "@/lib/edit-resume";
import { LANGUAGE_NAMES, UI_LANGUAGES } from "@/lib/i18n";
import { useT } from "@/lib/i18n/context";
import { Working } from "./StartStep";

export function JobStep() {
  const cv = useCv();
  const [editing, setEditing] = useState(false);
  if (cv.improvement && !editing && cv.busy !== "improve") {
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
            <p className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{t.job.noPost}</p>
          </div>
          <ChoiceList
            title={t.job.howMuch}
            value={cv.level}
            options={CHANGE_LEVELS.map((value) => ({
              value,
              label: t.job.levels[value].title,
              hint: t.job.levels[value].hint,
            }))}
            onChange={cv.setLevel}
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

function Result({ onAgain }: { onAgain: () => void }) {
  const t = useT();
  const cv = useCv();
  const { improvement, doc } = cv;
  if (!improvement) return null;
  // Added lines that still need a check are listed above already, so they are not repeated.
  const open = openChecks(doc);
  const changes = doc.aiChanges.filter(
    (c) =>
      hasText(c.revised) &&
      c.original !== c.revised &&
      (hasText(c.original) || !open.some((o) => o.revised === c.revised))
  );

  return (
    <Screen
      title={t.job.resultTitle}
      intro={changes.length || open.length ? t.job.resultIntro : t.job.noChanges}
      actions={
        <Button className="flex-1" onClick={() => cv.go(screen("design"))}>
          {t.common.continue}
        </Button>
      }
    >
      {improvement.lost && (
        <p className="rounded-[14px] bg-warn-soft px-4 py-3 text-[16px] leading-snug text-warn">
          {t.job.lost}
        </p>
      )}
      <ChecksToMake />
      {changes.length > 0 && (
        <Group>
          {changes.map((c, i) => (
            <div key={i} className="space-y-2.5 px-4 py-4">
              {hasText(c.reason) && (
                <p dir="auto" className="text-[16px] font-semibold leading-snug">
                  {c.reason}
                </p>
              )}
              {hasText(c.original) && <Version label={t.job.before} text={c.original} muted />}
              <Version
                label={hasText(c.original) ? t.job.after : t.details.added}
                text={c.revised}
              />
            </div>
          ))}
        </Group>
      )}
      {improvement.missing.length > 0 && (
        <Group title={t.job.missingTitle} note={t.job.missingHelp}>
          {improvement.missing.map((word) => (
            <p key={word} className="px-4 py-3 text-[17px]">
              <bdi>{word}</bdi>
            </p>
          ))}
        </Group>
      )}
      <Group>
        <Row label={t.job.again} tone="tint" chevron={false} onClick={onAgain} />
        <Row label={t.job.undoAll} tone="danger" chevron={false} onClick={cv.undoImprovement} />
      </Group>
    </Screen>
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
