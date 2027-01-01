"use client";

import React, { useMemo } from "react";
import { Group, Row } from "@/components/ui";
import { adviceFor, type Advice as Item } from "@/lib/advice";
import { useT } from "@/lib/i18n/context";
import type { Messages } from "@/lib/i18n";
import type { Panel } from "./useNav";
import { useCv } from "./useWorkspace";

/** More than this and nobody reads the list. */
const FEW = 5;

export const advicePanel = (item: Item): Panel => {
  if (item.kind === "email") return { section: "basics" };
  if (item.kind === "gap") return { section: "experience" };
  return { section: item.kind === "diploma" ? "education" : "experience", index: item.index };
};

type Texts = Messages["advice"];
export function adviceLabel(t: Texts, item: Item): string {
  switch (item.kind) {
    case "overlap": return t.overlap(item.year);
    case "gap": return t.gap(item.from, item.to);
    case "email": return t.email;
    case "vague": return t.vague(item.line);
    case "whyLeft": return t.whyLeft(item.line);
    case "diploma": return t.diploma(item.school);
  }
}
export const adviceHint = (t: Texts, item: Item): string =>
  item.kind === "overlap" ? t.hints.overlap(...item.jobs) : t.hints[item.kind];

/** What an employer would stumble over and only the user can explain. It never goes on the CV. */
export function Advice() {
  const t = useT().advice;
  const cv = useCv();
  const items = useMemo(() => adviceFor(cv.doc).slice(0, FEW), [cv.doc]);
  if (!items.length) return null;

  return (
    <Group title={t.title} note={t.note}>
      {items.map((item) => (
        <Row key={JSON.stringify(item)} label={adviceLabel(t, item)} hint={adviceHint(t, item)} onClick={() => cv.openPanel(advicePanel(item))} />
      ))}
    </Group>
  );
}
