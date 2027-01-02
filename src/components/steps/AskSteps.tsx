"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronRight, Plus } from "lucide-react";
import { KarimWait, KarimWelcome } from "@/components/karim/Karim";
import { Screen } from "@/components/Screen";
import { SeeDraft } from "@/components/SeeDraft";
import { Button, Field, Group, GrowingText, Problem, Row, Segmented, TextField } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import {
  cvLanguage,
  formsFor,
  formsOf,
  isAnswered,
  isUnderway,
  jobsBefore,
  LEVELS,
  linesToTick,
  MAX_EARLIER,
  MAX_STORY,
  nextQuestion,
  NO_JOB,
  partOf,
  QUESTIONS,
  tickedLines,
  tickTrade,
  TONGUES,
  TRADE_IDS,
  type Answers,
  type Earlier,
  type Question,
} from "@/lib/answers";
import { CITIES, cityName } from "@/lib/cities";
import { hasText } from "@/lib/edit-resume";
import { LANGUAGE_NAMES, UI_LANGUAGES } from "@/lib/i18n";
import { useI18n, useT } from "@/lib/i18n/context";
import { tasksOf, type TickLine } from "@/lib/trade-tasks";
import { cn } from "@/lib/utils";
import { PrivacyLink } from "./StartStep";

const question = (index: number) => screen("start", { section: "ask", index });
const STORY = QUESTIONS.indexOf("story");
const jobBefore = (job: number) => screen("start", { section: "ask", index: STORY, job });

/** The home page: what this is, in one line, and the two ways in. */
export function GuidedHome() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const { name, headline } = cv.doc.basics;
  const underway = isUnderway(cv.answers);
  const begin = () => {
    cv.forgetAnswers();
    cv.go(question(0));
  };
  return (
    <Screen
      title={t.guided.home.title}
      intro={t.guided.home.intro}
      actions={
        <div className="flex flex-1 flex-col gap-2.5">
          {underway ? (
            <Button onClick={() => cv.go(question(nextQuestion(cv.answers, lang)))}>{t.guided.home.goOn}</Button>
          ) : (
            <Button onClick={begin}>{t.guided.home.create}</Button>
          )}
          <Button variant="gray" onClick={() => cv.go(screen("start", { section: "import" }))}>
            {t.start.haveCv}
          </Button>
        </div>
      }
    >
      {!cv.isBlank && (
        <Group title={t.guided.home.yours}>
          <Row
            label={
              <span dir="auto" className="font-semibold">
                {hasText(name) ? name : t.start.unnamed}
              </span>
            }
            hint={hasText(headline) ? <span dir="auto">{headline}</span> : undefined}
            onClick={() => cv.go(screen("done"))}
          />
        </Group>
      )}
      <KarimWelcome />
      {underway && (
        <Group>
          <Row label={t.guided.home.again} tone="tint" chevron={false} onClick={begin} />
        </Group>
      )}
      <p className="!mt-4 text-center text-[14px] leading-snug text-ink-2">
        {t.privacy.beta} <PrivacyLink />
      </p>
    </Screen>
  );
}

/** One of Karim's questions. */
export function AskScreen({ index }: { index: number }) {
  const { t, lang } = useI18n();
  const cv = useCv();
  const at = Math.min(Math.max(index, 0), QUESTIONS.length - 1);
  const name = QUESTIONS[at];
  const isLast = at === QUESTIONS.length - 1;
  const { answers: a } = cv;
  /** How often they wanted to go on too early. */
  const [tries, setTries] = useState(0);
  const ready = isAnswered(name, a, lang);

  // A link or an old tab can open a question before the ones it depends on.
  const first = nextQuestion(a, lang);
  const skipped = first < at;
  const { go } = cv;
  useEffect(() => {
    if (skipped) go(question(first));
  }, [skipped, first, go]);

  if (cv.busy === "story") {
    return (
      <Screen
        key="writing"
        title={t.guided.writing}
        actions={
          <Button variant="gray" className="flex-1" onClick={cv.cancel}>
            {t.common.cancel}
          </Button>
        }
      >
        <KarimWait text={t.guided.wait} />
      </Screen>
    );
  }

  const next = () => {
    if (!ready) {
      setTries(tries + 1);
      return;
    }
    if (isLast) cv.makeFromAnswers();
    else cv.go(question(at + 1));
  };
  const texts = t.guided[name];
  const story = t.guided.story;
  const never = a.worked === "no";
  const canTick = linesToTick(a).length > 0;
  const ticked = tickedLines(a, lang).length > 0;
  /** "Vendeur" or "Vendeuse" is all that is left to choose here. */
  const titles = a.form === null ? formsFor(a, name === "contact" ? cvLanguage(a, lang) : lang) : [];
  const onlyForm = titles.length > 0 && (name === "contact" ? hasText(a.name) : name === "job" || ticked);
  const missing = onlyForm
    ? t.guided.job.missingForm(titles.join(" / "))
    : name === "story" && canTick
      ? story.missingTicks
      : "missing" in texts
        ? texts.missing
        : null;
  const isEmpty =
    (name === "story" && !hasText(a.story) && !ticked) || (name === "studies" && a.level === null) || (name === "languages" && !a.languages.length);
  const Body = BODY[name];
  const warning = tries > 0 && !ready && missing && (
    // Again on every try: it may have moved out of sight.
    <InSight key={tries}>
      <Problem>{missing}</Problem>
    </InSight>
  );

  return (
    <Screen
      key={name}
      top={<Progress at={at} />}
      aside={<SeeDraft now={partOf(name, a)} />}
      parent={at ? question(at - 1) : screen("start")}
      title={name !== "story" ? texts.title : never ? story.titleNo : canTick ? story.titleTicks : story.title}
      intro={
        name !== "story"
          ? undefined
          : canTick
            ? never ? story.hintTicksNo : story.hintTicks
            : never ? story.hintNo : story.hint
      }
      actions={
        // A tap on the answer goes on by itself.
        name === "worked" ? undefined : (
          <Button className="flex-1" onClick={next}>
            {isLast ? t.guided.home.create : isEmpty && ready ? t.guided.skip : t.guided.next}
          </Button>
        )
      }
    >
      <div className="space-y-5">
        {/* First, because the screen starts at its top again after Karim. */}
        {cv.problem && (
          <div className="space-y-3">
            <Problem>{cv.problem}</Problem>
            {isLast && (
              <Button variant="gray" className="w-full" onClick={() => cv.makeFromAnswers(false)}>
                {t.guided.withoutAi}
              </Button>
            )}
          </div>
        )}
        {/* The two titles stand above a long list to tick. */}
        {name === "story" && onlyForm && warning}
        <Body />
        {!(name === "story" && onlyForm) && warning}
      </div>
    </Screen>
  );
}

/** What appears under the answers would be hidden by the button that brought it. */
function InSight({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    // In braces: newer browsers return a promise here, which React would take for a clean-up.
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div ref={ref} className="scroll-mb-28 scroll-mt-20 space-y-3">
      {children}
    </div>
  );
}

function Progress({ at }: { at: number }) {
  const t = useT();
  return (
    <div
      role="progressbar"
      aria-label={t.guided.progress(at + 1)}
      aria-valuemin={0}
      aria-valuemax={QUESTIONS.length}
      aria-valuenow={at + 1}
      className="mb-5 mt-1 h-[5px] overflow-hidden rounded-full bg-[#cfcfd5]"
    >
      <div className="h-full rounded-full bg-tint" style={{ width: `${((at + 1) / QUESTIONS.length) * 100}%` }} />
    </div>
  );
}

/** Answers to tap, one of them at a time. */
function Chips<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-h-11 rounded-full px-4 text-[16px] font-medium transition-colors",
            o.value === value ? "bg-tint text-white" : "bg-surface hover:bg-[#f7f7fa] active:bg-fill"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A line to tick, in a white block of them. */
function Tick({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-start text-[17px] leading-snug -outline-offset-3 hover:bg-[#f7f7fa]"
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-[7px]",
          on ? "bg-tint text-white" : "shadow-[inset_0_0_0_2px_#b9b9c0]"
        )}
      >
        {on && <Check className="h-4 w-4" strokeWidth={3} />}
      </span>
      {children}
    </button>
  );
}

/** What they did or can do, to tick. Nothing is ticked before they do it themselves. */
export function TickList({ label, lines, did, onChange }: { label: string; lines: TickLine[]; did: string[]; onChange: (did: string[]) => void }) {
  const { lang } = useI18n();
  return (
    <div role="group" aria-label={label} className="divide-y divide-line overflow-hidden rounded-[14px] bg-surface">
      {lines.map(({ id, text }) => {
        const on = did.includes(id);
        return (
          <Tick key={id} on={on} onClick={() => onChange(on ? did.filter((x) => x !== id) : [...did, id])}>
            {text[lang]}
          </Tick>
        );
      })}
    </div>
  );
}

type TradeChoice = Answers["trade"] & string;
function TradeChips({ label, value, onChange }: { label: string; value: TradeChoice | null; onChange: (trade: TradeChoice) => void }) {
  const t = useT();
  return (
    <Chips
      label={label}
      value={value}
      options={[
        ...TRADE_IDS.map((id) => ({ value: id as TradeChoice, label: t.guided.job.trades[id] })),
        { value: "other" as const, label: t.guided.job.other },
      ]}
      onChange={onChange}
    />
  );
}

/** "Votre travail : Vente", with a way to choose another one. */
function WorkedAs({ label, trade, onChange }: { label: string; trade: TradeChoice; onChange: (trade: TradeChoice) => void }) {
  const t = useT();
  const [choosing, setChoosing] = useState(false);
  return (
    <div className="space-y-3">
      <p className="px-1 text-[16px]">
        {label} <span className="font-semibold">{trade === "other" ? t.guided.job.other : t.guided.job.trades[trade]}</span>{" "}
        <button
          type="button"
          aria-expanded={choosing}
          onClick={() => setChoosing(!choosing)}
          className="min-h-11 px-1 font-medium text-tint underline underline-offset-2"
        >
          {t.common.change}
        </button>
      </p>
      {choosing && (
        <TradeChips
          label={label}
          value={trade}
          onChange={(next) => {
            onChange(next);
            setChoosing(false);
          }}
        />
      )}
    </div>
  );
}

/** "Vendeur" or "Vendeuse": how the CV speaks of them. */
function Forms({ titles }: { titles: string[] }) {
  const t = useT();
  const cv = useCv();
  return (
    <InSight>
      <h2 className="text-[15px] font-semibold">{t.guided.job.onCv}</h2>
      <Chips
        label={t.guided.job.onCv}
        value={cv.answers.form}
        options={titles.map((label, i) => ({ value: i, label }))}
        onChange={(form) => cv.answer({ form: form as 0 | 1 })}
      />
    </InSight>
  );
}

function Job() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const { trade, otherJob } = cv.answers;
  const titles = formsOf(trade, lang);
  return (
    <>
      <TradeChips label={t.guided.job.title} value={trade} onChange={(value) => cv.answer({ trade: value })} />
      {titles.length > 0 && <Forms key={trade} titles={titles} />}
      {trade === "other" && (
        <Group>
          <Field
            label={t.guided.job.which}
            value={otherJob}
            placeholder={t.guided.job.example}
            onChange={(value) => cv.answer({ otherJob: value.slice(0, 100) })}
          />
        </Group>
      )}
    </>
  );
}

function Worked() {
  const t = useT();
  const cv = useCv();
  return (
    <div className="space-y-3">
      {(["yes", "some", "no"] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={cv.answers.worked === value}
          onClick={() => {
            if (value !== cv.answers.worked) cv.answer({ worked: value });
            cv.go(question(QUESTIONS.indexOf("worked") + 1));
          }}
          className={cn(
            "flex min-h-[62px] w-full items-center gap-3 rounded-[14px] bg-surface px-4 py-3 text-start text-[17px] font-medium leading-snug hover:bg-[#f7f7fa] active:bg-fill",
            cv.answers.worked === value && "shadow-[inset_0_0_0_2px_var(--color-tint)]"
          )}
        >
          <span className="flex-1">{t.guided.worked[value]}</span>
          {cv.answers.worked === value ? (
            <Check className="h-5 w-5 shrink-0 text-tint" strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <ChevronRight className="h-5 w-5 shrink-0 text-[#a0a0a6] rtl:rotate-180" aria-hidden="true" />
          )}
        </button>
      ))}
      <p className="px-1 text-[15px] leading-snug text-ink-2">{t.guided.worked.counts}</p>
    </div>
  );
}

function Story() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const a = cv.answers;
  const texts = t.guided.story;
  const never = a.worked === "no";
  const lines = linesToTick(a);
  const had = tickTrade(a);
  const others = formsOf(had, lang);
  // Only when the job they want did not ask for it already.
  const titles = a.worked === "yes" && !formsOf(a.trade, lang).length ? (others.length ? others : formsFor(a, lang)) : [];
  return (
    <>
      {/* Somebody who wants to work at a reception may have worked in a shop. */}
      {!never && a.trade !== "other" && (
        <WorkedAs label={texts.was} trade={had ?? "other"} onChange={(didTrade) => cv.answer({ didTrade })} />
      )}
      {titles.length > 0 && <Forms key={had} titles={titles} />}
      {lines.length > 0 ? (
        <>
          <TickList label={never ? texts.titleNo : texts.titleTicks} lines={lines} did={a.did} onChange={(did) => cv.answer({ did })} />
          <Group>
            <TextField
              label={never ? texts.more : texts.where}
              optional
              dir={a.story ? "auto" : undefined}
              minRows={2}
              value={a.story}
              placeholder={never ? texts.moreExample : texts.whereExample}
              onChange={(story) => cv.answer({ story: story.slice(0, MAX_STORY) })}
            />
          </Group>
        </>
      ) : (
        <OwnWords value={a.story} onChange={(story) => cv.answer({ story })} />
      )}
      <p className="px-1 text-[14px] leading-snug text-ink-2">{texts.privacy}</p>
      {!never && <JobsBefore />}
    </>
  );
}

/** The job they just added, to show it when they are back at the question. */
let justAdded: number | null = null;

/** The jobs they had before that one, and the way to add one. Out of the way for people who had one job. */
function JobsBefore() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const a = cv.answers;
  const texts = t.guided.before;
  const jobs = jobsBefore(a, lang);
  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (justAdded === null) return;
    // The screen first goes to its top, so this waits for its turn.
    const frame = requestAnimationFrame(() => {
      justAdded = null;
      listRef.current?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!jobs.length && !tickedLines(a, lang).length && !hasText(a.story)) return null;
  /** One they left without saying anything is still there to go on with. */
  const unfinished = a.earlier.findIndex((_, i) => !jobs.some((job) => job.index === i));
  return (
    <div ref={listRef} className="scroll-mb-28 space-y-3">
      {jobs.length > 0 && (
        <Group title={texts.yours}>
          {jobs.map(({ index, trade, lines, story }) => (
            <div key={index} className="px-4 pb-1 pt-3">
              {trade !== "other" && <p className="text-[17px] font-semibold leading-snug">{t.guided.job.trades[trade]}</p>}
              {/* Apart, because one may run to the left and the other to the right. */}
              {[lines.join(" · "), story].filter(hasText).map((text) => (
                <p key={text} dir="auto" className="truncate text-[15px] leading-snug text-ink-2 rtl:text-right">
                  {text}
                </p>
              ))}
              <div className="-mx-3 flex gap-1">
                <Button variant="plain" className="min-h-11 px-3 text-[16px]" onClick={() => cv.go(jobBefore(index))}>
                  {t.common.change}
                </Button>
                <Button
                  variant="plain"
                  className="min-h-11 px-3 text-[16px]"
                  onClick={() => cv.answer({ earlier: a.earlier.filter((_, i) => i !== index) })}
                >
                  {t.common.delete}
                </Button>
              </div>
            </div>
          ))}
        </Group>
      )}
      {jobs.length < MAX_EARLIER && (
        <button
          type="button"
          onClick={() => cv.go(jobBefore(unfinished === -1 ? a.earlier.length : unfinished))}
          className="flex min-h-[52px] w-full items-center gap-2.5 rounded-[14px] bg-surface px-4 py-3 text-start text-[17px] font-medium leading-snug text-tint hover:bg-[#f7f7fa] active:bg-fill"
        >
          <Plus className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          {texts.add}
        </button>
      )}
    </div>
  );
}

/** One job from before: first which one, then the same as for the last one. */
export function JobBefore({ index }: { index: number }) {
  const { t, lang } = useI18n();
  const cv = useCv();
  const a = cv.answers;
  const texts = t.guided.before;
  const story = t.guided.story;
  const [tries, setTries] = useState(0);
  const isReady = jobsBefore(a, lang).some((job) => job.index === index);
  const [isNew] = useState(!isReady);
  const job = a.earlier[index] ?? NO_JOB;
  const change = (part: Partial<Earlier>) =>
    cv.answer({
      earlier: a.earlier[index] ? a.earlier.map((e, i) => (i === index ? { ...e, ...part } : e)) : [...a.earlier, { ...NO_JOB, ...part }],
    });

  // A link or an old tab can open this screen before the questions it depends on.
  const isLost = a.worked === "no" || index > a.earlier.length || index > MAX_EARLIER || nextQuestion(a, lang) < STORY;
  const { go } = cv;
  useEffect(() => {
    if (isLost) go(question(nextQuestion(a, lang)));
  }, [isLost, go, a, lang]);

  const top = { top: <Progress at={STORY} />, aside: <SeeDraft now="experience" />, parent: question(STORY) };
  const { trade } = job;
  if (!trade) {
    return (
      <Screen key="which" {...top} title={texts.which}>
        <TradeChips label={texts.which} value={null} onChange={(next) => change({ trade: next })} />
      </Screen>
    );
  }
  const lines = trade === "other" ? [] : tasksOf(trade);
  // Only when neither the job they want nor the one they had asked for it already.
  const titles = a.worked === "yes" && !formsOf(a.trade, lang).length ? formsOf(trade, lang) : [];
  const noForm = titles.length > 0 && a.form === null;
  const finish = () => {
    if (!isReady || noForm) {
      setTries(tries + 1);
      return;
    }
    justAdded = index;
    cv.back(question(STORY));
  };
  const warning = tries > 0 && (!isReady || noForm) && (
    <InSight key={tries}>
      <Problem>{isReady ? t.guided.job.missingForm(titles.join(" / ")) : lines.length ? story.missingTicks : story.missing}</Problem>
    </InSight>
  );
  return (
    <Screen
      key="did"
      {...top}
      title={lines.length ? story.titleTicks : story.title}
      intro={lines.length ? story.hintTicks : story.hint}
      actions={
        <Button className="flex-1" onClick={finish}>
          {isNew ? texts.done : t.common.done}
        </Button>
      }
    >
      <div className="space-y-5">
        <WorkedAs label={texts.was} trade={trade} onChange={(next) => change({ trade: next })} />
        {/* The two titles stand above a long list to tick. */}
        {isReady && warning}
        {titles.length > 0 && <Forms key={trade} titles={titles} />}
        {lines.length > 0 ? (
          <>
            <TickList label={story.titleTicks} lines={lines} did={job.did} onChange={(did) => change({ did })} />
            <Group>
              <TextField
                label={story.where}
                optional
                dir={job.story ? "auto" : undefined}
                minRows={2}
                value={job.story}
                placeholder={story.whereExample}
                onChange={(text) => change({ story: text.slice(0, MAX_STORY) })}
              />
            </Group>
          </>
        ) : (
          <OwnWords value={job.story} onChange={(text) => change({ story: text })} />
        )}
        {!isReady && warning}
        <p className="px-1 text-[14px] leading-snug text-ink-2">{story.privacy}</p>
      </div>
    </Screen>
  );
}

/** For a job that is not on our list: there is nothing to tick, so they tell it. */
function OwnWords({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT();
  const { worked } = useCv().answers;
  const texts = t.guided.story;
  return (
    <>
      <div className="rounded-[14px] bg-surface p-4 focus-within:shadow-[inset_0_0_0_2px_var(--color-tint)]">
        <GrowingText
          aria-label={worked === "no" ? texts.titleNo : texts.title}
          // Empty, it would put an Arabic example on the left.
          dir={value ? "auto" : undefined}
          minRows={5}
          maxLength={MAX_STORY}
          value={value}
          placeholder={worked === "no" ? texts.exampleNo : texts.example}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {worked !== "no" && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[16px] font-medium">
          {texts.tell.map((ask) => (
            <li key={ask}>{ask}</li>
          ))}
        </ul>
      )}
    </>
  );
}

function Studies() {
  const t = useT();
  const cv = useCv();
  const { level, studies } = cv.answers;
  return (
    <>
      <Chips
        label={t.guided.studies.title}
        value={level}
        options={LEVELS.map((value) => ({ value, label: t.guided.studies.levels[value] }))}
        onChange={(value) => cv.answer({ level: value })}
      />
      {level && level !== "none" && (
        <Group>
          <Field
            label={t.guided.studies.more}
            optional
            value={studies}
            placeholder={t.guided.studies.example}
            onChange={(value) => cv.answer({ studies: value.slice(0, 300) })}
          />
        </Group>
      )}
    </>
  );
}

function Languages() {
  const t = useT();
  const cv = useCv();
  const spoken = cv.answers.languages;
  const texts = t.guided.languages;
  return (
    <div className="divide-y divide-line overflow-hidden rounded-[14px] bg-surface">
      {TONGUES.map((id) => {
        const own = spoken.find((l) => l.id === id);
        return (
          <div key={id}>
            <Tick
              on={!!own}
              onClick={() =>
                cv.answer({
                  languages: own
                    ? spoken.filter((l) => l !== own)
                    : // In the order of this list, whatever they tap first.
                      TONGUES.flatMap((x) => (x === id ? [{ id, level: null }] : spoken.filter((l) => l.id === x))),
                })
              }
            >
              {texts.tongues[id]}
            </Tick>
            {own && (
              <div className="px-4 pb-3">
                <Segmented
                  label={texts.level(texts.tongues[id])}
                  value={own.level ?? -1}
                  options={texts.levels.map((label, value) => ({ value, label }))}
                  onChange={(level) =>
                    cv.answer({ languages: spoken.map((l) => (l === own ? { ...l, level: level as 0 | 1 | 2 } : l)) })
                  }
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Contact() {
  const { t, lang } = useI18n();
  const cv = useCv();
  const { answers: a, answer } = cv;
  const [choosing, setChoosing] = useState(false);
  const cities = useId();
  const language = cvLanguage(a, lang);
  // Asked with the job already, unless the app's language has one title for everybody.
  const titles = formsFor(a, lang).length ? [] : formsFor(a, language);
  return (
    <>
      <Group>
        <Field label={t.fields.name} autoComplete="name" value={a.name} onChange={(name) => answer({ name })} />
        <Field label={t.fields.phone} type="tel" autoComplete="tel" dir="ltr" value={a.phone} onChange={(phone) => answer({ phone })} />
        <Field
          label={t.guided.contact.city}
          autoComplete="address-level2"
          list={cities}
          value={a.city}
          onChange={(city) => answer({ city })}
          onBlur={() => a.city !== cityName(a.city) && answer({ city: cityName(a.city) })}
        />
        <Field
          label={t.fields.email}
          type="email"
          autoComplete="email"
          dir="ltr"
          optional
          value={a.email}
          onChange={(email) => answer({ email })}
        />
      </Group>
      <datalist id={cities}>
        {CITIES.map((city) => (
          <option key={city} value={city} />
        ))}
      </datalist>
      {titles.length > 0 && <Forms key={language} titles={titles} />}
      {choosing ? (
        <Segmented
          label={t.guided.contact.language}
          value={language}
          options={UI_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
          onChange={(value) => answer({ language: value })}
        />
      ) : (
        <p className="px-1 text-[15px] text-ink-2">
          {t.guided.contact.writtenIn[language]}{" "}
          <button type="button" onClick={() => setChoosing(true)} className="min-h-11 px-1 font-medium text-tint underline underline-offset-2">
            {t.common.change}
          </button>
        </p>
      )}
    </>
  );
}

const BODY: Record<Question, () => React.ReactNode> = {
  job: Job,
  worked: Worked,
  story: Story,
  studies: Studies,
  languages: Languages,
  contact: Contact,
};
