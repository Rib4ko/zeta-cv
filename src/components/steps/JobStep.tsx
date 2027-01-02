"use client";

import React, { useState } from "react";
import { Screen } from "@/components/Screen";
import { Button, ChoiceList, Group, PasteBox, Problem, Row, Segmented } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { levelsFor, recommendedLevel } from "@/lib/change-level";
import { hasText } from "@/lib/edit-resume";
import { LANGUAGE_NAMES, UI_LANGUAGES } from "@/lib/i18n";
import { useT } from "@/lib/i18n/context";
import { AddExperience } from "./AddExperience";
import { ResultScreen } from "./ResultScreen";
import { Working } from "./StartStep";

export function JobStep() {
  const cv = useCv();
  const [editing, setEditing] = useState(false);
  if (cv.nav.panel?.section === "new-job") return <AddExperience ask={cv.nav.panel.index} />;
  // On the guided page Karim can write the whole CV again, which is no answer to a job post.
  const hasResult = cv.improvement !== null && (!cv.guided || hasText(cv.improvement.post));
  if (hasResult && !editing) {
    return <ResultScreen key="result" onAgain={() => setEditing(true)} />;
  }
  return <Ask key="ask" onDone={() => setEditing(false)} />;
}

function Ask({ onDone }: { onDone: () => void }) {
  const t = useT();
  const cv = useCv();
  const [choosing, setChoosing] = useState(false);
  const [empty, setEmpty] = useState(false);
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
      title={cv.guided ? t.guided.adapt.title : t.job.title}
      intro={cv.guided ? t.guided.adapt.intro : t.job.intro}
      actions={
        busy ? (
          <Button variant="gray" className="flex-1" onClick={cv.cancel}>
            {t.common.cancel}
          </Button>
        ) : (
          <>
            {!cv.guided && (
              <Button variant="gray" onClick={() => cv.go(screen("design"))}>
                {t.job.skip}
              </Button>
            )}
            <Button
              className="flex-1"
              onClick={async () => {
                if (cv.guided && !hasText(cv.jobDescription)) {
                  setEmpty(true);
                  return;
                }
                await cv.improve();
                onDone();
              }}
            >
              {cv.guided ? t.guided.adapt.button : t.job.improve}
            </Button>
          </>
        )
      }
    >
      {busy ? (
        <Working>{t.job.improving}</Working>
      ) : (
        <>
          <Problem>{cv.problem ?? (empty && !hasText(cv.jobDescription) ? t.guided.adapt.missing : null)}</Problem>
          <div>
            <PasteBox
              label={t.job.post}
              placeholder={t.job.postPlaceholder}
              value={cv.jobDescription}
              onChange={cv.setJobDescription}
            />
            {!cv.guided && !hasText(cv.jobDescription) && (
              <p className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{t.job.noPost}</p>
            )}
          </div>
          {!cv.guided && <ChoiceList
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
          />}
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
