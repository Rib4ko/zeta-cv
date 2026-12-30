"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { KarimWait, KarimWelcome } from "@/components/karim/Karim";
import { Screen } from "@/components/Screen";
import { Button, Field, Group, GrowingText, Problem, Row, Segmented } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import {
  cvLanguage,
  formsOf,
  isAnswered,
  isUnderway,
  LEVELS,
  MAX_STORY,
  nextQuestion,
  QUESTIONS,
  TONGUES,
  TRADE_IDS,
  type Answers,
  type Question,
} from "@/lib/answers";
import { CITIES, cityName } from "@/lib/cities";
import { hasText } from "@/lib/edit-resume";
import { LANGUAGE_NAMES, UI_LANGUAGES } from "@/lib/i18n";
import { useI18n, useT } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { PrivacyLink } from "./StartStep";

const question = (index: number) => screen("start", { section: "ask", index });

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
  const [tried, setTried] = useState(false);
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
      setTried(true);
      return;
    }
    if (isLast) cv.makeFromAnswers();
    else cv.go(question(at + 1));
  };
  const texts = t.guided[name];
  const isEmpty =
    (name === "story" && !hasText(a.story)) || (name === "studies" && a.level === null) || (name === "languages" && !a.languages.length);
  const Body = BODY[name];

  return (
    <Screen
      key={name}
      top={<Progress at={at} />}
      parent={at ? question(at - 1) : screen("start")}
      title={name === "story" && a.worked === "no" ? t.guided.story.titleNo : texts.title}
      intro={name === "story" ? (a.worked === "no" ? t.guided.story.hintNo : t.guided.story.hint) : undefined}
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
        <Body />
        {tried && !ready && "missing" in texts && (
          <InSight>
            <Problem>{texts.missing}</Problem>
          </InSight>
        )}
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
    <div ref={ref} className="scroll-mb-28 space-y-3">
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
      <Chips
        label={t.guided.job.title}
        value={trade}
        options={[
          ...TRADE_IDS.map((value) => ({ value: value as Answers["trade"] & string, label: t.guided.job.trades[value] })),
          { value: "other" as const, label: t.guided.job.other },
        ]}
        onChange={(value) => cv.answer({ trade: value })}
      />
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
    </div>
  );
}

function Story() {
  const t = useT();
  const cv = useCv();
  const { story, worked } = cv.answers;
  const texts = t.guided.story;
  return (
    <>
      <div className="rounded-[14px] bg-surface p-4 focus-within:shadow-[inset_0_0_0_2px_var(--color-tint)]">
        <GrowingText
          aria-label={worked === "no" ? texts.titleNo : texts.title}
          dir="auto"
          minRows={5}
          maxLength={MAX_STORY}
          value={story}
          placeholder={worked === "no" ? texts.exampleNo : texts.example}
          onChange={(e) => cv.answer({ story: e.target.value })}
        />
      </div>
      {worked !== "no" && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[16px] font-medium">
          {texts.tell.map((ask) => (
            <li key={ask}>{ask}</li>
          ))}
        </ul>
      )}
      <p className="px-1 text-[14px] leading-snug text-ink-2">{texts.privacy}</p>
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
            <button
              type="button"
              aria-pressed={!!own}
              onClick={() =>
                cv.answer({
                  languages: own
                    ? spoken.filter((l) => l !== own)
                    : // In the order of this list, whatever they tap first.
                      TONGUES.flatMap((x) => (x === id ? [{ id, level: null }] : spoken.filter((l) => l.id === x))),
                })
              }
              className="flex min-h-[52px] w-full items-center gap-3 px-4 text-start text-[17px] -outline-offset-3 hover:bg-[#f7f7fa]"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-[7px]",
                  own ? "bg-tint text-white" : "shadow-[inset_0_0_0_2px_#b9b9c0]"
                )}
              >
                {own && <Check className="h-4 w-4" strokeWidth={3} />}
              </span>
              {texts.tongues[id]}
            </button>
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
  const titles = formsOf(a.trade, lang).length ? [] : formsOf(a.trade, language);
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
