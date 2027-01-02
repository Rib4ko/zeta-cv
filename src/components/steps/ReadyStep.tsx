"use client";

import React, { useState } from "react";
import { Download, Send } from "lucide-react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { Improve } from "@/components/Improve";
import { PhotoHolder } from "@/components/PhotoHolder";
import { Screen, TITLE, useScreenStart } from "@/components/Screen";
import { Button, Problem } from "@/components/ui";
import { useCv } from "@/components/useWorkspace";
import { CONTACT_URL } from "@/lib/contact";
import { useT } from "@/lib/i18n/context";
import { canSharePdf } from "@/lib/share";
import { TooLong } from "./DesignStep";
import { DoneStep } from "./DoneStep";
import { KarimChat, TellKarim } from "./KarimChat";
import { ReadyChoices } from "./ReadyChoices";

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
  if (cv.nav.panel?.section === "chat") return <KarimChat />;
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
      <TellKarim />
      <PhotoHolder quiet />
      <TooLong />
      <ChecksToMake />
      <Improve />
      <ReadyChoices />
      {CONTACT_URL && (
        <a href={CONTACT_URL} target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-4 text-[16px] text-tint">
          {t.done.feedback}
        </a>
      )}
    </Screen>
  );
}
