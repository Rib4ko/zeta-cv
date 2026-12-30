"use client";

import React, { useRef, useState } from "react";
import { Download, Send } from "lucide-react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { Screen, TITLE, useScreenStart } from "@/components/Screen";
import { Button, Group, Problem, Row } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { CONTACT_URL } from "@/lib/contact";
import { useT } from "@/lib/i18n/context";
import { canSharePdf } from "@/lib/share";
import { TooLong } from "./DesignStep";
import { DoneStep, Gaps } from "./DoneStep";

/** On phones the CV comes right under its title, so the title stands with the CV. */
export function ReadyTitle() {
  const t = useT();
  const ref = useScreenStart();
  return (
    <div className="mx-auto w-full max-w-[600px] px-4 pb-4 pt-5">
      <h1 ref={ref} tabIndex={-1} className={TITLE}>
        {t.done.title}
      </h1>
      <p className="mt-1.5 text-[16px] leading-snug text-ink-2">{t.guided.ready.check}</p>
    </div>
  );
}

/** The finished CV: take it, send it, and everything else for who wants more. */
export function ReadyStep() {
  const t = useT();
  const cv = useCv();
  const [canSend] = useState(canSharePdf);
  const photoRef = useRef<HTMLInputElement | null>(null);
  if (cv.isBlank) return <DoneStep />;
  const exporting = cv.busy === "export";
  const texts = t.guided.ready;

  return (
    <Screen
      title={cv.previewMode === "side" ? t.done.title : undefined}
      intro={cv.previewMode === "side" ? texts.checkHere : undefined}
      actions={
        <>
          <Button className="flex-1 px-3" busy={exporting} onClick={cv.exportPdf}>
            {!exporting && <Download className="h-5 w-5" aria-hidden="true" />}
            {exporting ? t.done.preparing : texts.download}
          </Button>
          {canSend && (
            <Button
              variant="gray"
              className="flex-1 px-3"
              disabled={exporting}
              aria-label={cv.isDesktop ? undefined : texts.whatsappLabel}
              onClick={cv.sharePdf}
            >
              <Send className="h-5 w-5" aria-hidden="true" />
              {cv.isDesktop ? t.done.send : "WhatsApp"}
            </Button>
          )}
        </>
      }
    >
      <Problem>{cv.problem}</Problem>
      <TooLong />
      <Gaps />
      <ChecksToMake />
      <Group>
        <Row
          label={<span className="font-semibold">{texts.adapt}</span>}
          hint={texts.adaptHint}
          onClick={() => cv.go(screen("job"))}
        />
      </Group>
      <Group>
        <Row label={texts.edit} onClick={() => cv.go(screen("details"))} />
        <Row
          label={cv.doc.basics.photoDataUrl ? texts.changePhoto : texts.photo}
          onClick={() => (cv.doc.basics.photoDataUrl ? cv.adjustPhoto() : photoRef.current?.click())}
        />
        <Row label={texts.design} onClick={() => cv.go(screen("design"))} />
        <Row label={texts.another} onClick={() => cv.go(screen("start"))} />
      </Group>
      <input
        ref={photoRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) cv.choosePhoto(file);
        }}
      />
      {CONTACT_URL && (
        <a href={CONTACT_URL} target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-4 text-[16px] text-tint">
          {t.done.feedback}
        </a>
      )}
    </Screen>
  );
}
