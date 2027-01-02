"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { FileUp } from "lucide-react";
import { KarimWait } from "@/components/karim/Karim";
import { MadeBy } from "@/components/MadeBy";
import { Screen } from "@/components/Screen";
import { Button, Group, PasteBox, Problem, Row } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { hasText } from "@/lib/edit-resume";
import { FIRST_GUIDE } from "@/lib/guides/first";
import { useI18n, useT } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { AskScreen, GuidedHome, JobBefore } from "./AskSteps";

export function StartStep() {
  const cv = useCv();
  const { panel } = cv.nav;
  if (panel?.section === "import") return <ImportScreen />;
  if (!cv.guided) return <Welcome />;
  if (panel?.section !== "ask") return <GuidedHome />;
  return panel.job === undefined ? <AskScreen key={panel.index ?? 0} index={panel.index ?? 0} /> : <JobBefore index={panel.job} />;
}

function Welcome() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const { name, headline } = cv.doc.basics;
  return (
    <Screen title={t.start.title} intro={t.start.intro}>
      {!cv.isBlank && (
        <Group title={t.start.continueTitle}>
          <Row
            label={
              <span dir="auto" className="font-semibold">
                {hasText(name) ? name : t.start.unnamed}
              </span>
            }
            hint={hasText(headline) ? <span dir="auto">{headline}</span> : undefined}
            onClick={() => cv.go(screen("details"))}
          />
        </Group>
      )}
      <Group
        title={cv.isBlank ? undefined : t.start.newTitle}
        note={cv.isBlank ? undefined : t.start.newNote}
      >
        <Row
          label={<span className="font-semibold">{t.start.haveCv}</span>}
          hint={t.start.haveCvHint}
          onClick={() => cv.go(screen("start", { section: "import" }))}
        />
        <Row
          label={<span className="font-semibold">{t.start.fromZero}</span>}
          hint={t.start.fromZeroHint}
          onClick={cv.startBlank}
        />
      </Group>
      <Problem>{cv.problem}</Problem>
      <div className="space-y-2 px-4 text-[14px] leading-snug text-ink-2">
        <p>
          {t.privacy.beta} <PrivacyLink />
        </p>
        {lang !== "en" && (
          <p>
            <a href={FIRST_GUIDE[lang]} className="inline-block py-2 text-tint underline underline-offset-2">
              {t.site.guides}
            </a>
          </p>
        )}
        <MadeBy label={t.site.madeBy} />
      </div>
    </Screen>
  );
}

export function PrivacyLink() {
  const t = useT();
  const { guided } = useCv();
  return (
    <Link href={guided ? "/privacy?from=nouveau" : "/privacy"} className="inline-block py-2 text-tint underline underline-offset-2">
      {t.privacy.link}
    </Link>
  );
}

function ImportScreen() {
  const t = useT();
  const cv = useCv();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const busy = cv.busy !== null;
  const text = cv.sourceText;

  return (
    <Screen
      title={t.import.title}
      parent={screen("start")}
      parentLabel={cv.guided ? undefined : t.steps.start}
      actions={
        busy ? (
          <Button variant="gray" className="flex-1" onClick={cv.cancel} disabled={cv.busy === "opening"}>
            {t.common.cancel}
          </Button>
        ) : (
          <Button className="flex-1" disabled={!hasText(text)} onClick={() => cv.importCv(text)}>
            {t.import.read}
          </Button>
        )
      }
    >
      {busy ? (
        <Working>{cv.busy === "opening" ? t.import.opening : t.import.reading}</Working>
      ) : (
        <>
          {cv.problem && (
            <div className="space-y-3">
              <Problem>{cv.problem}</Problem>
              {hasText(text) && (
                <Button variant="gray" className="w-full" onClick={cv.startBlank}>
                  {t.import.manual}
                </Button>
              )}
            </div>
          )}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) cv.importFile(file);
            }}
          >
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={cn(
                "flex w-full flex-col items-center gap-1 rounded-[14px] bg-surface px-4 py-7 text-center transition-colors hover:bg-[#f7f7fa]",
                dragging && "bg-tint-soft shadow-[inset_0_0_0_2px_var(--color-tint)]"
              )}
            >
              <FileUp className="mb-1 h-8 w-8 text-tint" strokeWidth={1.6} aria-hidden="true" />
              <span className="text-[17px] font-semibold text-tint">{t.import.choose}</span>
              <span className="text-[15px] text-ink-2">{t.import.formats}</span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) cv.importFile(file);
              }}
            />
          </div>
          <PasteBox
            label={t.import.paste}
            placeholder={t.import.pastePlaceholder}
            value={text}
            onChange={cv.setSourceText}
          />
        </>
      )}
      <p className="px-4 text-[14px] leading-snug text-ink-2">
        {t.import.privacy} <PrivacyLink />
      </p>
    </Screen>
  );
}

/** Shown while the AI works, in place of the form it would replace. */
export function Working({ children }: { children: React.ReactNode }) {
  const { busy } = useCv();
  if (busy === "improve") return <KarimWait />;
  return (
    <div role="status" className="flex flex-col items-center gap-5 rounded-[14px] bg-surface px-6 py-14">
      <span
        aria-hidden="true"
        className="h-9 w-9 animate-spin rounded-full border-[3px] border-fill border-t-tint"
      />
      <p className="max-w-[30ch] text-center text-[17px] leading-snug">{children}</p>
    </div>
  );
}
