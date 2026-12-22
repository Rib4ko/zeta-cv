"use client";

import React, { useMemo } from "react";
import { Button, Group } from "@/components/ui";
import { openChecks } from "@/lib/claim-check";
import { useT } from "@/lib/i18n/context";
import type { ResumeDocument } from "@/lib/schema";
import { panelFor, type Panel } from "./useNav";
import { useCv } from "./useWorkspace";

/** The form that holds this line of the CV. */
function findPanel(doc: ResumeDocument, text: string): Panel {
  if (doc.summary.includes(text)) return { section: "summary" };
  const has = (parts: string[]) => parts.some((p) => p.includes(text));
  const job = doc.experience.findIndex((e) => has([e.role, e.company, ...e.bullets]));
  if (job !== -1) return panelFor({ section: "experience", index: job });
  const project = doc.projects.findIndex((p) => has([p.name, p.meta, p.description]));
  if (project !== -1) return panelFor({ section: "projects", index: project });
  const school = doc.education.findIndex((e) => has([e.degree, e.school, e.details]));
  if (school !== -1) return panelFor({ section: "education", index: school });
  return doc.basics.headline.includes(text) ? { section: "basics" } : { section: "skills" };
}

/** Claims from the AI that the user has not confirmed yet. Nothing is shown once all are settled. */
export function ChecksToMake() {
  const t = useT();
  const cv = useCv();
  const checks = useMemo(() => openChecks(cv.doc), [cv.doc]);
  if (checks.length === 0) return null;
  return (
    <Group title={t.check.title} note={t.check.help}>
      {checks.map((c) => (
        <div key={c.revised} className="bg-warn-soft px-4 pb-2 pt-3.5">
          <p dir="auto" className="text-[16px] leading-snug">
            {c.revised}
          </p>
          <div className="-mx-3 mt-1 flex gap-1">
            <Button
              variant="plain"
              className="min-h-11 px-3 text-[16px]"
              onClick={() => cv.approveCheck(c.revised)}
            >
              {t.check.ok}
            </Button>
            <Button
              variant="plain"
              className="min-h-11 px-3 text-[16px]"
              onClick={() => cv.openPanel(findPanel(cv.doc, c.revised))}
            >
              {t.check.edit}
            </Button>
          </div>
        </div>
      ))}
    </Group>
  );
}
