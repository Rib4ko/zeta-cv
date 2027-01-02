"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { Screen } from "@/components/Screen";
import { Button, Problem } from "@/components/ui";
import { isChange, type ChatTurn } from "@/components/useKarimChat";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { tradeOf } from "@/lib/answers";
import { jobsToChoose, MAX_MESSAGE, type Done } from "@/lib/cv-edits";
import { hasText } from "@/lib/edit-resume";
import { UI_LANGUAGES } from "@/lib/i18n";
import { useT } from "@/lib/i18n/context";
import { tasksOf } from "@/lib/trade-tasks";
import { cn, plain } from "@/lib/utils";
import { otherLanguage, type WholeKind } from "@/lib/whole-cv";
import { TickList } from "./AskSteps";
import { PrivacyLink } from "./StartStep";

const CHIP = "min-h-11 rounded-full bg-surface px-3.5 text-[15px] font-medium text-tint ring-1 ring-inset ring-line active:bg-fill disabled:opacity-55";

/** Looks like the field it opens, right under the finished CV. */
export function TellKarim() {
  const t = useT();
  const cv = useCv();
  return (
    <button
      type="button"
      onClick={() => cv.go(screen("done", { section: "chat" }))}
      className="flex min-h-[56px] w-full items-center gap-3 rounded-full bg-surface ps-5 pe-2 text-start text-[17px] leading-snug text-ink-2 ring-1 ring-inset ring-[#c9c9d0]"
    >
      <span className="min-w-0 flex-1 py-2">{t.guided.chat.label}</span>
      <SendMark />
    </button>
  );
}

const SendMark = ({ faint = false }: { faint?: boolean }) => (
  <span aria-hidden="true" className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-tint text-white", faint && "opacity-45")}>
    <ArrowUp className="h-5 w-5" strokeWidth={2.6} />
  </span>
);

/**
 * They write what to change, and it changes on the CV at once. The newest answer comes first, right
 * under the field, because a phone's keyboard covers the lower half of the screen.
 */
export function KarimChat() {
  const t = useT();
  const cv = useCv();
  const id = useId();
  const field = useRef<HTMLTextAreaElement | null>(null);
  const [text, setText] = useState("");
  const texts = t.guided.chat;
  const { turns } = cv.chat;
  const working = cv.busy === "improve";
  const reading = cv.busy === "edit" || working;
  const other = otherLanguage(cv.doc.language);

  useEffect(() => {
    window.scrollTo(0, 0);
    field.current?.focus({ preventScroll: true });
  }, []);

  const send = async () => {
    if (!hasText(text) || cv.busy !== null) return;
    if (!(await cv.chat.tell(text))) return;
    setText("");
    // On a phone the keyboard would hide what Karim says.
    if (!cv.isDesktop) field.current?.blur();
    window.scrollTo(0, 0);
  };
  /** These say all there is to say, so a tap is enough. */
  const change = async (kind: WholeKind, said: string) => {
    if (await cv.chat.whole(kind, kind === "translate" ? other : undefined, said)) window.scrollTo(0, 0);
  };
  const start = (words: string) => {
    const isStarter = texts.starters.some((x) => x === text.trim());
    setText(!hasText(text) || isStarter ? `${words} ` : `${text.trim()}, ${words.charAt(0).toLowerCase()}${words.slice(1)} `);
    field.current?.focus({ preventScroll: true });
  };
  // Typing goes on after the words that were put there.
  useEffect(() => {
    const el = field.current;
    if (el && texts.starters.some((x) => text === `${x} `)) el.setSelectionRange(text.length, text.length);
  }, [text, texts]);

  return (
    <Screen parent={screen("done")} parentLabel={t.guided.ready.back}>
      <div className="space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label htmlFor={id} className="mb-2 block px-1 text-[19px] font-bold leading-snug lg:text-[24px]">
            {texts.label}
          </label>
          <div className="flex items-end gap-2 rounded-[22px] bg-surface p-1.5 ps-4 ring-1 ring-inset ring-[#c9c9d0] focus-within:ring-2 focus-within:ring-tint">
            <textarea
              ref={field}
              id={id}
              rows={2}
              dir={hasText(text) ? "auto" : undefined}
              maxLength={MAX_MESSAGE}
              value={text}
              readOnly={reading}
              placeholder={texts.hint}
              enterKeyHint="send"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                void send();
              }}
              className="max-h-40 min-w-0 flex-1 resize-none bg-transparent py-2 text-[17px] leading-snug outline-none [field-sizing:content] placeholder:text-ink-2"
            />
            <button type="submit" aria-label={texts.send} disabled={!hasText(text) || cv.busy !== null} className="rounded-full p-0.5">
              <SendMark faint={!hasText(text) || reading} />
            </button>
          </div>
          {reading ? (
            <p className="mt-3 flex min-h-11 items-center gap-2.5 px-1 text-[16px]">
              <Loader2 className="h-5 w-5 shrink-0 animate-spin text-tint" aria-hidden="true" />
              <span role="status" className="flex-1">{working ? texts.working : texts.reading}</span>
              <button type="button" onClick={cv.cancel} className="min-h-11 px-2 font-medium text-tint">
                {t.common.cancel}
              </button>
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap gap-2">
                {texts.starters.map((words) => (
                  <button key={words} type="button" disabled={cv.busy !== null} onClick={() => start(words)} className={CHIP}>
                    {words}…
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["rewrite", texts.rewrite],
                    ["shorter", texts.shorter],
                    ["translate", texts.into[other]],
                  ] as const
                ).map(([kind, said]) => (
                  <button key={kind} type="button" disabled={cv.busy !== null} onClick={() => void change(kind, said)} className={CHIP}>
                    {said}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
        <Problem>{cv.problem}</Problem>
        <ol className="space-y-5">
          {[...turns].reverse().map((turn, i) => (
            <li key={turn.id} className="space-y-2.5">
              {turn.said && (
                <p dir="auto" className="ms-auto w-fit max-w-[85%] whitespace-pre-line break-words rounded-[18px] bg-tint px-4 py-2.5 text-[16px] leading-snug text-white">
                  {turn.said}
                </p>
              )}
              <Answer turn={turn} isNewest={i === 0} />
            </li>
          ))}
        </ol>
        <p className="px-1 text-[14px] leading-snug text-ink-2">
          {texts.privacy} <PrivacyLink />
        </p>
      </div>
    </Screen>
  );
}

/** More than this pushes the way back out of sight. */
const FEW = 3;

function Answer({ turn, isNewest }: { turn: ChatTurn; isNewest: boolean }) {
  const t = useT();
  const cv = useCv();
  const photo = useRef<HTMLInputElement | null>(null);
  const texts = t.guided.chat;
  const [showAll, setShowAll] = useState(false);
  const canUndo = cv.chat.undoId === turn.id;
  const shown = showAll || turn.done.length <= FEW + 1 ? turn.done : turn.done.slice(0, FEW);
  const asksLanguage = isNewest && !turn.undone && turn.reply === "translate" && !isChange(turn);
  const asksWhich = isNewest && !turn.undone && turn.waiting.length > 0;

  const say = (): string => {
    if (turn.undone) return texts.undone;
    switch (turn.reply) {
      case "changed": return texts.done;
      case "rewrite":
      case "shorter": return texts.lines(turn.done.length);
      case "translate": return isChange(turn) ? texts.nowIn[turn.after.language] : texts.language;
      default: return turn.waiting.length ? texts.which : texts[turn.reply];
    }
  };

  return (
    <div className="space-y-3 rounded-[18px] bg-surface px-4 py-3.5 text-[17px] leading-snug">
      <p role={isNewest ? "status" : undefined} className={cn(isChange(turn) && !turn.undone && "font-semibold")}>
        {say()}
      </p>
      {!turn.undone && turn.done.length > 0 && (
        <ul className="space-y-2">
          {shown.map((done, i) => (
            <Line key={i} done={done} />
          ))}
        </ul>
      )}
      {!turn.undone && shown.length < turn.done.length && (
        <button type="button" onClick={() => setShowAll(true)} className="-my-1.5 block min-h-11 pe-4 text-start text-[16px] text-tint">
          {t.job.showAll(turn.done.length)}
        </button>
      )}
      {asksLanguage && (
        <div role="group" aria-label={texts.language} className="flex flex-wrap gap-2">
          {UI_LANGUAGES.filter((language) => language !== cv.doc.language).map((language) => (
            <button
              key={language}
              type="button"
              disabled={cv.busy !== null}
              onClick={() => void cv.chat.whole("translate", language, texts.into[language])}
              className={CHIP}
            >
              {texts.into[language]}
            </button>
          ))}
        </div>
      )}
      {!turn.undone && turn.refused && turn.done.length > 0 && <p className="text-[15px] text-ink-2">{texts.partly}</p>}
      {asksWhich && (
        <div role="group" aria-label={texts.which} className="space-y-2">
          {turn.done.length > 0 && <p>{texts.which}</p>}
          {turn.waiting.map((line) => (
            <p key={line} className="text-[16px] text-ink-2">
              <bdi>{line}</bdi>
            </p>
          ))}
          <div className="flex flex-wrap gap-2">
            {jobsToChoose(cv.doc).map((job) => (
              <button key={job.id} type="button" disabled={cv.busy !== null} onClick={() => cv.chat.choose(turn.id, job.id)} className={cn(CHIP, "text-start")}>
                <bdi>{job.text}</bdi>
                {job.where && <span className="font-normal text-ink-2"> · <bdi>{job.where}</bdi></span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {turn.reply === "look" && (
        <Button variant="gray" className="w-full" onClick={() => cv.go(screen("design"))}>
          {t.guided.ready.design}
        </Button>
      )}
      {turn.reply === "contact" && (
        <Button variant="gray" className="w-full" onClick={() => cv.openPanel({ section: "basics" })}>
          {texts.contactButton}
        </Button>
      )}
      {turn.reply === "photo" && (
        <>
          <Button variant="gray" className="w-full" onClick={() => photo.current?.click()}>
            {t.photo.choose}
          </Button>
          <input
            ref={photo}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void cv.choosePhoto(file);
            }}
          />
        </>
      )}
      {canUndo && (
        <button type="button" disabled={cv.busy !== null} onClick={cv.chat.takeBack} className="-my-1.5 block min-h-11 pe-4 text-[16px] font-semibold text-tint">
          {t.common.undo}
        </button>
      )}
      {isNewest && !turn.undone && turn.jobs.length > 0 && <Tasks key={turn.jobs[0]} id={turn.jobs[0]} />}
    </div>
  );
}

/** What changed, in the words of the CV, which may be in another language than the app. */
function Line({ done: { how, text, was } }: { done: Done }) {
  const texts = useT().guided.chat;
  return (
    <li className="text-[16px]">
      <span className="text-[14px] text-ink-2">{texts[how]}</span>
      {was && (
        <span className="line-clamp-3 text-ink-2 line-through">
          <bdi>{was}</bdi>
        </span>
      )}
      <span className={cn("block", how === "removed" && "line-through")}>
        <bdi>{text}</bdi>
      </span>
    </li>
  );
}

/** What people usually do in the job they just added, to tick. Nothing is ticked before they do it. */
function Tasks({ id }: { id: string }) {
  const t = useT();
  const cv = useCv();
  const [did, setDid] = useState<string[]>([]);
  const { language } = cv.doc;
  const job = cv.doc.experience.find((e) => e.id === id);
  const trade = job && tradeOf(job.role, language);
  if (!job || !trade) return null;
  const has = job.bullets.map(plain);
  const lines = tasksOf(trade).filter((line) => !has.includes(plain(line.text[language])));
  const label = t.guided.chat.tasks;
  return (
    <div className="space-y-2.5 border-t border-line pt-3">
      <p className="font-semibold">{label}</p>
      <div className="-mx-4">
        <TickList label={label} lines={lines} did={did} onChange={setDid} />
      </div>
      <Button
        className="w-full"
        disabled={!did.length || cv.busy !== null}
        onClick={() => cv.chat.addTasks(id, lines.filter((line) => did.includes(line.id)).map((line) => line.text[language]))}
      >
        {t.guided.chat.add}
      </Button>
    </div>
  );
}
