"use client";

import React from "react";
import { openChecks } from "@/lib/claim-check";
import { hasText } from "@/lib/edit-resume";
import { useT } from "@/lib/i18n/context";
import type { AiChange, ResumeDocument } from "@/lib/schema";

/** What the AI changed. Added lines that still need a check are listed on their own, so they are not repeated. */
export function changesIn(doc: ResumeDocument): AiChange[] {
  const open = openChecks(doc);
  return doc.aiChanges.filter(
    (c) =>
      hasText(c.revised) &&
      c.original !== c.revised &&
      (hasText(c.original) || !open.some((o) => o.revised === c.revised))
  );
}

export function Change({ change: { section, target, original, revised } }: { change: AiChange }) {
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
