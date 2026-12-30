"use client";

import React, { useState } from "react";
import { Button, Dialog, Group, Problem, Row } from "@/components/ui";
import { hasText } from "@/lib/edit-resume";
import { useI18n } from "@/lib/i18n/context";
import type { ResumeDocument } from "@/lib/schema";
import { screen } from "./useNav";
import { useCv } from "./useWorkspace";

export function MyCvs() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const [deleting, setDeleting] = useState<string | null>(null);
  const others = cv.cvs.filter((c) => c.id !== cv.cvId);

  const when = (value: string) => {
    const date = new Date(value);
    // Older versions stored the date as text in the format of that device.
    const text = /^\d{4}-\d\d-\d\dT/.test(value)
      ? date.toLocaleDateString(lang === "ar" ? "ar-MA" : lang, { day: "numeric", month: "long" })
      : value;
    return t.cvs.edited(text);
  };
  const name = (doc: ResumeDocument) => (
    <bdi className="font-semibold">{hasText(doc.basics.name) ? doc.basics.name : t.start.unnamed}</bdi>
  );
  const hint = (doc: ResumeDocument, note: string) => (
    <>
      {hasText(doc.basics.headline) && <bdi className="block truncate">{doc.basics.headline}</bdi>}
      {note}
    </>
  );

  const item = (id: string, doc: ResumeDocument, note: string, open: () => void) =>
    deleting === id ? (
      <div key={id} role="alertdialog" aria-label={t.cvs.confirmDelete} className="px-4 py-3">
        <p className="text-[16px] leading-snug">{t.cvs.confirmDelete}</p>
        <div className="mt-3 flex gap-2">
          <Button
            variant="gray"
            autoFocus
            className="min-h-11 flex-1 text-[16px]"
            onClick={() => setDeleting(null)}
          >
            {t.common.keep}
          </Button>
          <Button
            className="min-h-11 flex-1 bg-danger text-[16px] hover:bg-[#a51c14]"
            onClick={() => {
              cv.removeCv(id);
              setDeleting(null);
            }}
          >
            {t.common.delete}
          </Button>
        </div>
      </div>
    ) : (
      <div key={id} className="flex items-center">
        <div className="min-w-0 flex-1">
          <Row label={name(doc)} hint={hint(doc, note)} chevron={false} onClick={open} />
        </div>
        <Button
          variant="danger"
          className="me-1 min-h-11 px-3 text-[16px]"
          onClick={() => setDeleting(id)}
        >
          {t.common.delete}
        </Button>
      </div>
    );

  return (
    <Dialog title={t.cvs.title} onClose={() => cv.setCvsOpen(false)}>
      <div className="space-y-5">
        <Problem>{cv.problem}</Problem>
        {cv.isBlank && others.length === 0 && (
          <p className="px-4 py-6 text-center text-[17px] text-ink-2">{t.cvs.empty}</p>
        )}
        {!cv.isBlank && (
          <Group title={t.cvs.current}>
            {item(cv.cvId, cv.doc, t.header.saved, () => {
              cv.setCvsOpen(false);
              cv.go(screen(cv.guided ? "done" : "details"));
            })}
            <Row label={t.cvs.copy} tone="tint" chevron={false} onClick={cv.copyForAnotherJob} />
          </Group>
        )}
        {others.length > 0 && (
          <Group title={t.cvs.others}>
            {others.map((c) => item(c.id, c.doc, when(c.updatedAt), () => cv.openCv(c)))}
          </Group>
        )}
        <Group>
          <Row
            label={t.start.newTitle}
            tone="tint"
            chevron={false}
            onClick={() => {
              cv.setCvsOpen(false);
              cv.go(screen("start"));
            }}
          />
        </Group>
        <p className="px-4 text-[14px] leading-snug text-ink-2">{t.cvs.onlyHere}</p>
      </div>
    </Dialog>
  );
}
