"use client";

import React, { useState } from "react";
import { Download, Send } from "lucide-react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { PhotoHolder } from "@/components/PhotoHolder";
import { Screen, TITLE, useScreenStart } from "@/components/Screen";
import { Button, Problem, Segmented } from "@/components/ui";
import { useCv } from "@/components/useWorkspace";
import { CONTACT_URL } from "@/lib/contact";
import { useT } from "@/lib/i18n/context";
import { canSharePdf } from "@/lib/share";
import { TooLong } from "./DesignStep";
import { DoneStep, Gaps } from "./DoneStep";
import { LOOKS, ReadyChoices, type Look } from "./ReadyChoices";

/** For trying the looks: /nouveau?style=2. Without it everybody gets the one with Karim. */
const chosenLook = (): Look =>
  LOOKS.find((n) => String(n) === new URLSearchParams(window.location.search).get("style")) ?? 2;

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
  const [trying] = useState(() => new URLSearchParams(window.location.search).has("style"));
  const [look, setLook] = useState(chosenLook);
  if (cv.isBlank) return <DoneStep />;
  const exporting = cv.busy === "export";
  const texts = t.guided.ready;

  return (
    <Screen
      title={cv.previewMode === "side" ? t.done.title : undefined}
      intro={cv.previewMode === "side" ? texts.checkHere : undefined}
      actions={
        // On phones the CV fills the screen, so a message anywhere else would be out of sight.
        <div className="min-w-0 flex-1 [&>[role=alert]:not(:empty)]:mb-3">
          <Problem>{cv.problem}</Problem>
          <div className="flex gap-3">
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
          </div>
        </div>
      }
    >
      {trying && (
        <Segmented
          label="Style"
          value={look}
          options={LOOKS.map((n) => ({ value: n, label: `Style ${n}` }))}
          onChange={(n) => {
            setLook(n);
            window.history.replaceState(window.history.state, "", `?style=${n}`);
          }}
        />
      )}
      <PhotoHolder quiet />
      <TooLong />
      <Gaps />
      <ChecksToMake />
      <ReadyChoices look={look} />
      {CONTACT_URL && (
        <a href={CONTACT_URL} target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-4 text-[16px] text-tint">
          {t.done.feedback}
        </a>
      )}
    </Screen>
  );
}
