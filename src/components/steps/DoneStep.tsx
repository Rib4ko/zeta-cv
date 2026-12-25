"use client";

import React, { useState } from "react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { GameEnd } from "@/components/play/GameBoard";
import { Screen } from "@/components/Screen";
import { Button, Group, Problem, Row } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { CONTACT_URL } from "@/lib/contact";
import { hasText } from "@/lib/edit-resume";
import { useT } from "@/lib/i18n/context";
import { canSharePdf } from "@/lib/share";
import { TooLong } from "./DesignStep";

export function DoneStep() {
  const t = useT();
  const cv = useCv();
  const [canSend] = useState(canSharePdf);
  const { name, phone, email } = cv.doc.basics;

  if (cv.isBlank) {
    return (
      <Screen
        title={t.done.emptyTitle}
        intro={t.done.emptyText}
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

  const gaps = [
    !hasText(name) && t.done.missingName,
    !hasText(phone) && !hasText(email) && t.done.missingContact,
  ].filter((x): x is string => Boolean(x));
  const exporting = cv.busy === "export";

  return (
    <Screen
      title={t.done.title}
      intro={t.done.intro}
      actions={
        <>
          {canSend && (
            <Button variant="gray" disabled={exporting} onClick={cv.sharePdf}>
              {t.done.send}
            </Button>
          )}
          <Button className="flex-1" busy={exporting} onClick={cv.exportPdf}>
            {exporting ? t.done.preparing : t.done.download}
          </Button>
        </>
      }
    >
      <Problem>{cv.problem}</Problem>
      <GameEnd />
      <TooLong />
      {gaps.length > 0 && (
        <Group>
          {gaps.map((gap) => (
            <Row key={gap} label={gap} onClick={() => cv.openPanel({ section: "basics" })} />
          ))}
        </Group>
      )}
      <ChecksToMake />
      <Group title={t.done.next}>
        <Row label={t.done.another} hint={t.done.anotherHint} onClick={cv.copyForAnotherJob} />
        <Row label={t.done.newCv} onClick={() => cv.go(screen("start"))} />
      </Group>
      {CONTACT_URL && (
        <a
          href={CONTACT_URL}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center px-4 text-[16px] text-tint"
        >
          {t.done.feedback}
        </a>
      )}
    </Screen>
  );
}
