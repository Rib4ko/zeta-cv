"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { Screen } from "@/components/Screen";
import { Button, ChoiceList, Field, Group, Problem, Row, SwitchRow, TextField } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { hasText } from "@/lib/edit-resume";
import { useT } from "@/lib/i18n/context";
import type { WordedExperience } from "@/lib/llm/experience";
import { cn, mentions, plain } from "@/lib/utils";
import { Working } from "./StartStep";

const NEW = "new";
const MIN_TEXT = 8;

/** Adds something the CV does not mention: the user says it in a sentence and the AI words it. */
export function AddExperience({ ask: index }: { ask?: number }) {
  const t = useT();
  const cv = useCv();
  const ask = index === undefined ? undefined : cv.improvement?.offer?.asks[index];
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<WordedExperience | null>(null);
  const [tooShort, setTooShort] = useState(false);
  const busy = cv.busy === "experience";
  const parent = screen("job");

  if (draft) {
    return (
      <CheckExperience
        key="check"
        draft={draft}
        asked={ask?.cv}
        onAgain={() => setDraft(null)}
      />
    );
  }

  const write = async () => {
    setTooShort(text.trim().length < MIN_TEXT);
    if (text.trim().length < MIN_TEXT) return;
    setDraft(await cv.wordExperience(text));
  };

  return (
    <Screen
      key="describe"
      title={t.experience.title}
      intro={ask ? <bdi>{t.experience.showing(ask.cv)}</bdi> : t.experience.intro}
      parent={parent}
      actions={
        busy ? (
          <Button variant="gray" className="flex-1" onClick={cv.cancel}>
            {t.common.cancel}
          </Button>
        ) : (
          <Button className="flex-1" onClick={write}>
            {t.experience.write}
          </Button>
        )
      }
    >
      {busy ? (
        <Working>{t.experience.writing}</Working>
      ) : (
        <>
          <Problem>{tooShort ? t.experience.tooShort : cv.problem}</Problem>
          <Group note={t.experience.hint}>
            <TextField
              label={t.experience.what}
              placeholder={t.experience.placeholder}
              value={text}
              minRows={4}
              onChange={(value) => {
                setText(value);
                setTooShort(false);
              }}
            />
          </Group>
        </>
      )}
      <p className="px-4 text-[14px] leading-snug text-ink-2">{t.job.privacy}</p>
    </Screen>
  );
}

function CheckExperience({
  draft,
  asked,
  onAgain,
}: {
  draft: WordedExperience;
  /** What the user came to show. They already said it is true. */
  asked?: string;
  onAgain: () => void;
}) {
  const t = useT();
  const cv = useCv();
  const dir = cv.doc.direction;
  const [job, setJob] = useState({
    role: draft.role,
    company: draft.company,
    location: draft.location,
    period: draft.period,
    duties: draft.bullets.join("\n"),
  });
  const set = (key: keyof typeof job) => (value: string) => setJob((prev) => ({ ...prev, [key]: value }));
  const covered = asked && mentions(draft.bullets.join("\n"), asked);
  const suggestions = [
    ...(asked && !covered ? [asked] : []),
    ...draft.suggestions.filter((s) => s !== asked),
  ];
  const [ticked, setTicked] = useState<string[]>(asked && !covered ? [asked] : []);
  const jobs = cv.doc.experience.filter((e) => hasText(e.role) || hasText(e.company));
  // Something small about a job that is on the CV already belongs there.
  const [place, setPlace] = useState(() => jobs.find((e) => plain(e.role) === plain(draft.role))?.id ?? NEW);
  const [newSummary, setNewSummary] = useState(true);
  // Going back takes a moment, and a second tap must not add it twice.
  const [added, setAdded] = useState(false);

  const add = () => {
    if (added) return;
    setAdded(true);
    const { duties, ...facts } = job;
    const bullets = [...duties.split("\n").map((d) => d.trim()).filter(Boolean), ...suggestions.filter((s) => ticked.includes(s))];
    cv.addExperience(
      { ...facts, bullets },
      {
        to: place === NEW ? undefined : place,
        summary: newSummary ? draft.summary : undefined,
        sector: draft.sector,
      }
    );
    cv.back(screen("job"));
  };

  return (
    <Screen
      title={t.experience.checkTitle}
      intro={t.experience.checkIntro}
      parent={screen("job")}
      actions={
        <Button className="flex-1" onClick={add} disabled={added || (!hasText(job.role) && place === NEW)}>
          {t.experience.add}
        </Button>
      }
    >
      <Group>
        {place === NEW && (
          <>
            <Field dir={dir} label={t.fields.role} value={job.role} onChange={set("role")} />
            <Field dir={dir} label={t.fields.company} value={job.company} onChange={set("company")} optional />
            <Field dir={dir} label={t.fields.place} value={job.location} onChange={set("location")} optional />
            <Field
              dir={dir}
              label={t.fields.period}
              value={job.period}
              onChange={set("period")}
              placeholder={t.experience.periodHint}
            />
          </>
        )}
        <TextField dir={dir} label={t.fields.duties} value={job.duties} onChange={set("duties")} minRows={2} />
      </Group>
      {suggestions.length > 0 && (
        <Group title={t.experience.also} note={t.experience.alsoHelp}>
          {suggestions.map((s) => (
            <TickRow
              key={s}
              label={s}
              checked={ticked.includes(s)}
              onChange={(on) => setTicked((prev) => (on ? [...prev, s] : prev.filter((x) => x !== s)))}
            />
          ))}
        </Group>
      )}
      {jobs.length > 0 && (
        <ChoiceList
          title={t.experience.where}
          value={place}
          options={[
            { value: NEW, label: t.experience.newJob },
            ...jobs.map((e) => ({ value: e.id, label: [e.role, e.company].filter(hasText).join(", ") })),
          ]}
          onChange={setPlace}
        />
      )}
      {hasText(draft.summary) && (
        <Group note={newSummary ? <span dir="auto" className="block">{draft.summary}</span> : undefined}>
          <SwitchRow label={t.experience.summary} checked={newSummary} onChange={setNewSummary} />
        </Group>
      )}
      <Group>
        <Row label={t.experience.again} tone="tint" chevron={false} onClick={onAgain} />
      </Group>
    </Screen>
  );
}

function TickRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-[52px] cursor-pointer items-center gap-3 px-4 py-3 hover:bg-[#f7f7fa] has-focus-visible:shadow-[inset_0_0_0_3px_var(--color-tint)]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "grid h-6 w-6 shrink-0 place-items-center rounded-[7px] border-2",
          checked ? "border-tint bg-tint text-white" : "border-[#8e8e93]"
        )}
      >
        {checked && <Check className="h-4 w-4" strokeWidth={3} />}
      </span>
      <span dir="auto" className="min-w-0 flex-1 text-[17px] leading-snug">
        {label}
      </span>
    </label>
  );
}
