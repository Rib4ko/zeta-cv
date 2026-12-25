"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Lock } from "lucide-react";
import { ChecksToMake } from "@/components/ChecksToMake";
import { Button, Dialog, Group, Row } from "@/components/ui";
import { screen, type Panel } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { askState, gapsIn } from "@/lib/ats-score";
import { openChecks } from "@/lib/claim-check";
import { useT } from "@/lib/i18n/context";
import { interviewFor, MISSIONS, type Mission, type Question } from "@/lib/play/game";
import { cn } from "@/lib/utils";
import { Change, changesIn } from "../steps/Changes";
import { usePlayText } from "./usePlayText";
import { Counting, SoundButton, useQuest, useSound, type Played } from "./useQuest";

/** The scene is 240 x 190 pixels, drawn larger. Places on it are in those pixels. */
const SCENE = { width: 240, height: 190 };
const left = (x: number) => `${(x / SCENE.width) * 100}%`;
const top = (y: number) => `${(y / SCENE.height) * 100}%`;

/** Five platforms, long and short like the lines of the Z in the logo, from the lowest up. */
const BARS = [
  { x: 8, y: 146, long: true },
  { x: 12, y: 128, long: false },
  { x: 34, y: 110, long: false },
  { x: 56, y: 92, long: false },
  { x: 8, y: 74, long: true },
];
/** Where Adam stands after 0 to 5 missions, and last in front of the open gate. */
const SPOTS = [[112, 164], [72, 146], [34, 128], [56, 110], [78, 92], [190, 166]];

function Scene({ done, title, running = false, children }: { done: number; title?: string; running?: boolean; children?: React.ReactNode }) {
  const [jumping, setJumping] = useState(false);
  const last = useRef(done);
  useEffect(() => {
    if (last.current === done) return;
    last.current = done;
    setJumping(true);
    const timer = window.setTimeout(() => setJumping(false), 520);
    return () => window.clearTimeout(timer);
  }, [done]);
  const open = done === MISSIONS.length;
  const [x, y] = SPOTS[done];
  const pose = jumping ? "jump" : open ? "joy" : "stand";
  return (
    <div dir="ltr" className="relative overflow-hidden bg-[#423c8c]" style={{ aspectRatio: `${SCENE.width} / ${SCENE.height}` }}>
      {running ? (
        <>
          <div aria-hidden="true" className="play-pixels play-scroll absolute inset-0 bg-[url(/play/street.png)] bg-[length:auto_100%] bg-repeat-x" />
          <div
            aria-hidden="true"
            className="play-pixels play-run absolute aspect-[48/60] w-[20%] bg-[url(/play/hero-run.png)] bg-[length:600%_100%]"
            style={{ left: "40%", top: top(164 - 58) }}
          />
        </>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={open ? "/play/gate-open.png" : "/play/gate-closed.png"} alt="" className="play-pixels absolute inset-0 h-full w-full" />
          {BARS.map((bar, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${i}${i < done}`}
              src={`/play/bar-${bar.long ? "long" : "short"}${i < done ? "" : "-off"}.png`}
              alt=""
              className={cn("play-pixels absolute", i < done && "play-pop")}
              style={{ left: left(bar.x - 2), top: top(bar.y - 2), width: left(bar.long ? 88 : 40) }}
            />
          ))}
          {title && (
            <div className="absolute" style={{ left: left(133), top: top(3), width: left(106), height: top(34) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/play/sign.png" alt="" className="play-pixels absolute inset-0 h-full w-full" />
              <p dir="auto" className="absolute inset-x-[7%] inset-y-[14%] flex items-center justify-center overflow-hidden text-center text-[13px] font-bold leading-[1.1] text-[#ffe3a6] sm:text-[19px]">
                <span className="line-clamp-2">{title}</span>
              </p>
            </div>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/play/hero-${pose}.png`}
            alt=""
            className="play-pixels absolute w-[20%] transition-[left,top] duration-500 ease-in-out"
            style={{ left: left(x - 24), top: top(y - 58 - (jumping ? 8 : 0)) }}
          />
        </>
      )}
      {children}
    </div>
  );
}

const GAP_PANEL: Record<string, Panel> = {
  contact: { section: "basics" },
  dates: { section: "experience" },
  summary: { section: "summary" },
};

/** Five missions that take a CV all the way to the PDF, and an interview to practise after that. */
export function LevelGame({ played }: { played: Played }) {
  const t = usePlayText();
  const cv = useCv();
  const quest = useQuest(played);
  const sound = useSound();
  const [open, setOpen] = useState<"skills" | "read" | "interview" | null>(null);
  const { missions, offer, doc, score, stops } = quest;
  const done = MISSIONS.filter((m) => missions[m]).length;
  const next = MISSIONS.find((m) => !missions[m]);
  const before = useRef(done);
  useEffect(() => {
    if (done > before.current) sound(done === MISSIONS.length ? "win" : "jump");
    before.current = done;
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (mission: Mission) => {
    if (mission === "skills" || mission === "read") setOpen(mission);
    if (mission === "introduce") cv.openPanel(GAP_PANEL[gapsIn(doc)[0]] ?? GAP_PANEL.contact);
    if (mission === "send") cv.go(screen("design"));
    if (mission === "proof") {
      const listed = offer.asks.findIndex((a) => askState(doc, a) === "listed");
      cv.go(screen("job", { section: "new-job", index: listed === -1 ? undefined : listed }));
    }
  };

  return (
    <>
      <section aria-label={t.niveau.level(1)} className="overflow-hidden rounded-[18px] bg-surface">
        <Scene done={done} title={offer.title}>
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
            <p role="status" className="rounded-[6px] bg-[#1e1330] px-2.5 py-1 text-[#fff6e6] shadow-[inset_0_0_0_2px_#5c4196]">
              <span className="block text-[11px] font-semibold leading-tight text-[#ffe3a6]">{t.score}</span>
              <span className="block text-[24px] font-bold leading-none tabular-nums">
                <Counting value={score} />
              </span>
            </p>
            <SoundButton className="bg-[#1e1330] text-[#fff6e6]" />
          </div>
        </Scene>
        <div className="flex items-baseline justify-between gap-3 px-4 pb-3 pt-3.5">
          <h2 className="text-[20px] font-bold leading-tight">{next ? t.niveau.title : t.niveau.open}</h2>
          <p className="shrink-0 text-[15px] tabular-nums text-ink-2">{t.niveau.done(done)}</p>
        </div>
        <ol className="divide-y divide-line border-t border-line">
          {MISSIONS.map((mission, i) => {
            const isDone = missions[mission];
            const isNext = mission === next;
            const { title, hint } = t.niveau.missions[mission];
            return (
              <li key={mission} className={cn(isNext && "bg-tint-soft")}>
                <button
                  type="button"
                  onClick={() => start(mission)}
                  className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start -outline-offset-3"
                >
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-[16px] font-bold",
                      isDone ? "bg-[#f5b83d] text-[#1e1330]" : isNext ? "bg-tint text-white" : "bg-fill text-ink-2"
                    )}
                  >
                    {isDone ? <Check className="play-pop h-5 w-5" strokeWidth={3} aria-label={t.niveau.finish} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[17px] leading-snug", isNext && "font-semibold", isDone && "text-ink-2")}>{title}</span>
                    {!isDone && <span className="mt-0.5 block text-[15px] leading-snug text-ink-2">{hint}</span>}
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#8e8e93] rtl:rotate-180" aria-hidden="true" />
                </button>
                {isNext && mission === "proof" && (
                  <Button variant="plain" className="mb-2 ms-[52px] min-h-11 px-2 text-[16px]" onClick={() => quest.mark("no-proof")}>
                    {t.niveau.noProof}
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      <p className="!mt-2.5 px-4 text-[14px] leading-snug text-ink-2">{t.about}</p>
      <InterviewRow locked={next !== undefined} onOpen={() => setOpen("interview")} />
      {open === "skills" && (
        <Dialog title={t.niveau.missions.skills.title} onClose={() => setOpen(null)}>
          <div className="space-y-5">
            <Group note={t.about}>
              {stops.map(({ ask, index, answer }) => (
                <div key={index} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 text-[17px] leading-snug">
                    <bdi>{ask.cv}</bdi>
                  </span>
                  <span role="group" aria-label={ask.cv} className="flex shrink-0 gap-1.5">
                    {(["no", "yes"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={answer === value}
                        disabled={answer === "yes" && !quest.canTakeBack(ask)}
                        onClick={() => {
                          quest.say(ask, value);
                          sound(value);
                        }}
                        className={cn(
                          "min-h-11 min-w-[58px] rounded-[10px] px-3 text-[16px] font-semibold",
                          answer !== value ? "bg-fill text-ink" : value === "yes" ? "bg-tint text-white" : "bg-[#5f5f64] text-white"
                        )}
                      >
                        {value === "yes" ? t.yes : t.no}
                      </button>
                    ))}
                  </span>
                </div>
              ))}
            </Group>
            <Button className="w-full" disabled={!missions.skills} onClick={() => setOpen(null)}>
              {t.niveau.finish}
            </Button>
          </div>
        </Dialog>
      )}
      {open === "read" && (
        <Dialog title={t.niveau.missions.read.title} onClose={() => setOpen(null)}>
          <div className="space-y-5">
            <ChecksToMake />
            <Group>
              {changesIn(doc).map((c, i) => (
                <Change key={i} change={c} />
              ))}
            </Group>
            {openChecks(doc).length > 0 && <p className="px-4 text-[15px] text-warn">{t.niveau.readFirst}</p>}
            <Button
              className="w-full"
              disabled={openChecks(doc).length > 0}
              onClick={() => {
                quest.mark("read");
                setOpen(null);
              }}
            >
              {t.niveau.readDone}
            </Button>
          </div>
        </Dialog>
      )}
      {open === "interview" && <Interview played={played} onClose={() => setOpen(null)} />}
    </>
  );
}

function InterviewRow({ locked, onOpen }: { locked: boolean; onOpen: () => void }) {
  const t = usePlayText();
  return (
    <Group>
      <Row
        leading={
          <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-[16px] font-bold", locked ? "bg-fill text-ink-2" : "bg-[#5c4196] text-white")}>
            {locked ? <Lock className="h-4 w-4" aria-hidden="true" /> : 2}
          </span>
        }
        label={<span className="font-semibold">{t.niveau.interview}</span>}
        hint={locked ? t.niveau.locked : t.niveau.interviewHint}
        chevron={!locked}
        disabled={locked}
        onClick={onOpen}
      />
    </Group>
  );
}

/** Questions made from the CV itself, so nothing on it comes as a surprise in the interview. */
function Interview({ played, onClose }: { played: Played; onClose: () => void }) {
  const t = usePlayText();
  const common = useT().common;
  const { doc } = useCv();
  const sound = useSound();
  const [questions] = useState(() => interviewFor(played.before, played.after, doc, played.offer));
  const [at, setAt] = useState(0);
  const [ready, setReady] = useState(0);
  const [tip, setTip] = useState(false);
  const { niveau } = t;
  const say = (q: Question): [string, string] =>
    q.kind === "present"
      ? [niveau.present, niveau.presentTip]
      : q.kind === "change"
        ? [niveau.change(q.from, q.to), niveau.changeTip]
        : [niveau.example(q.what), niveau.exampleTip];
  const question = questions[at];
  const answer = (isReady: boolean) => {
    if (isReady) setReady(ready + 1);
    setTip(false);
    setAt(at + 1);
    sound(at + 1 === questions.length ? "win" : isReady ? "yes" : "no");
  };
  return (
    <Dialog title={niveau.interview} onClose={onClose}>
      {question ? (
        <div className="space-y-4">
          <div key={at} className="play-card rounded-[14px] bg-surface px-5 py-6">
            <p className="text-[15px] text-ink-2">{niveau.question(at + 1, questions.length)}</p>
            <p dir="auto" className="mt-2 text-[22px] font-bold leading-[1.25] text-balance">
              {say(question)[0]}
            </p>
            {tip ? (
              <p className="mt-4 rounded-[10px] bg-warn-soft px-3.5 py-3 text-[16px] leading-snug">{say(question)[1]}</p>
            ) : (
              <Button variant="plain" className="-ms-3 mt-2 min-h-11 px-3 text-[16px]" onClick={() => setTip(true)}>
                {niveau.tip}
              </Button>
            )}
          </div>
          <div className="flex gap-3">
            <Button variant="gray" className="flex-1" onClick={() => answer(false)}>
              {niveau.again}
            </Button>
            <Button className="flex-[1.4]" onClick={() => answer(true)}>
              {niveau.ready}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-[14px] bg-surface px-5 py-6">
            <p className="text-[22px] font-bold">{niveau.interviewEnd}</p>
            <p className="mt-1.5 text-[17px] leading-snug text-ink-2">{niveau.interviewScore(ready, questions.length)}</p>
          </div>
          <Button className="w-full" onClick={onClose}>
            {common.done}
          </Button>
        </div>
      )}
    </Dialog>
  );
}

/** Keeps the last mission in sight on the way from the result to the PDF. */
export function LevelStrip({ played }: { played: Played }) {
  const t = usePlayText();
  const cv = useCv();
  const { missions } = useQuest(played);
  const next = MISSIONS.find((m) => !missions[m]);
  if (!next) return null;
  const done = MISSIONS.filter((m) => missions[m]).length;
  return (
    <button
      type="button"
      onClick={() => cv.go(screen("job"))}
      className="flex min-h-12 w-full items-center gap-3 rounded-[12px] bg-[#1e1330] px-3 py-2 text-start text-[#fff6e6]"
    >
      <span aria-hidden="true" className="flex shrink-0 gap-1">
        {MISSIONS.map((m) => (
          <span key={m} className={cn("h-2.5 w-4 rounded-full", missions[m] ? "bg-[#f5b83d]" : "bg-[#5c4196]")} />
        ))}
      </span>
      <span className="sr-only">{t.niveau.done(done)}</span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{t.niveau.missions[next].title}</span>
      <ChevronRight className="h-5 w-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
    </button>
  );
}

export function LevelEnd({ played }: { played: Played }) {
  const t = usePlayText();
  const { missions } = useQuest(played);
  const sound = useSound();
  const [talking, setTalking] = useState(false);
  const all = MISSIONS.every((m) => missions[m]);
  const was = useRef(all);
  const scene = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (all && !was.current) {
      sound("win");
      // Nobody should miss the gate opening.
      scene.current?.scrollIntoView({ block: "center" });
    }
    was.current = all;
  }, [all]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!all) return null;
  return (
    <>
      <section ref={scene} className="overflow-hidden rounded-[18px] bg-surface">
        <Scene done={MISSIONS.length} title={played.offer.title} />
        <div className="px-4 pb-4 pt-3.5">
          <h2 className="text-[22px] font-bold leading-tight">{t.niveau.open}</h2>
          <p className="mt-1 text-[17px] leading-snug text-ink-2">{t.niveau.openText}</p>
        </div>
      </section>
      <InterviewRow locked={false} onOpen={() => setTalking(true)} />
      {talking && <Interview played={played} onClose={() => setTalking(false)} />}
    </>
  );
}

export const LevelWait = () => <Scene done={0} running />;
