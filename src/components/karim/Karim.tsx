"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useCv } from "@/components/useWorkspace";
import { askState, atsScore } from "@/lib/ats-score";
import { useT } from "@/lib/i18n/context";
import { bandOf, HEIGHT, HIT, momentOf, momentWaiting, nextRise, sayingOf, WIDTH, type Moment, type Result, type Rise } from "@/lib/karim";
import type { JobOffer, ResumeDocument } from "@/lib/schema";

/** About twelve pictures a second, like an old video game, and fewer while he only waits. */
const FRAME_MS = 80;
const QUIET_MS = 200;
const seconds = () => performance.now() / 1000;
const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Draws what `moment` says. The drawing code is loaded only here, and without it the text still does its job. */
function Scene({ moment, still }: { moment: (now: number) => Moment; still: Moment }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(moment);
  useEffect(() => {
    latest.current = moment;
  });
  const stillKey = JSON.stringify(still);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    let frame = 0;
    let gone = false;
    let watcher: IntersectionObserver | undefined;
    import("./draw")
      .then(({ drawMoment, show }) => {
        if (gone) return;
        if (isStill()) {
          show(c, drawMoment(JSON.parse(stillKey)));
          return;
        }
        let next = 0;
        const step = (time: number) => {
          if (time >= next) {
            const now = latest.current(seconds());
            next = time + (now.act === "wait" || now.act === "proud" ? QUIET_MS : FRAME_MS);
            show(c, drawMoment(now));
          }
          frame = requestAnimationFrame(step);
        };
        show(c, drawMoment(latest.current(seconds())));
        // Nobody needs him to move, or their battery to pay for it, while he is off the screen.
        watcher = new IntersectionObserver((seen) => {
          cancelAnimationFrame(frame);
          if (seen.at(-1)?.isIntersecting) frame = requestAnimationFrame(step);
        });
        watcher.observe(canvas);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watcher?.disconnect();
    };
  }, [stillKey]);
  if (failed) return null;
  return (
    <canvas
      ref={ref}
      width={WIDTH}
      height={HEIGHT}
      aria-hidden="true"
      className="block w-full bg-[#f9c795] [image-rendering:pixelated]"
      style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
    />
  );
}

/** He types the CV while the AI works. */
export function KarimWait({ text }: { text?: string }) {
  const t = useT();
  const [since] = useState(seconds);
  return (
    <div role="status" className="overflow-hidden rounded-[18px] bg-surface">
      <Scene moment={(now) => momentWaiting(now, now - since)} still={momentWaiting(3.4, 12)} />
      <p className="px-5 py-5 text-center text-[17px] leading-snug text-balance">{text ?? t.job.improving}</p>
    </div>
  );
}

/** He sits at his table and waits for the next customer. */
export function KarimWaiting() {
  return <Scene moment={(now) => ({ ...momentWaiting(now, 0), act: "wait" })} still={{ ...momentWaiting(1, 0), act: "wait" }} />;
}

export function KarimWelcome() {
  return (
    <div className="mx-auto w-full max-w-[460px] overflow-hidden rounded-[18px]">
      <KarimWaiting />
    </div>
  );
}

/** What he stamped last on each CV, for when the user comes back from adding an experience. */
const stamped = new Map<string, Result>();

/** Dark enough to read on white. */
const TEXT = { low: "text-[#c4231a]", middle: "text-[#b45309]", high: "text-[#15803d]" };
const FILL = { low: "bg-[#c4231a]", middle: "bg-[#d96a00]", high: "bg-[#15803d]" };

function resultOf(doc: ResumeDocument, offer: JobOffer): Result {
  const states = offer.asks.map((ask) => askState(doc, ask));
  return {
    score: atsScore(doc, offer),
    has: states.filter((s) => s !== "missing").length,
    total: states.length,
    onlyListed: states.includes("listed"),
  };
}

/** The score, stamped by Karim. He types and stamps again each time it goes up. */
export function KarimScore({ offer, before }: { offer: JobOffer; before: ResumeDocument }) {
  const t = useT().job.score;
  const { doc, cvId } = useCv();
  const result = useMemo(() => resultOf(doc, offer), [doc, offer]);
  const { score } = result;
  // The words of the job post can't be found in a CV that was still in another language.
  const first = useMemo(() => (before.language === doc.language ? atsScore(before, offer) : null), [before, doc.language, offer]);

  /** What is written under the picture. It changes when the stamp lands, not before. */
  const [shown, setShown] = useState(() => stamped.get(cvId) ?? null);
  const rise = useRef<Rise | null>(null);
  const last = useRef(shown?.score ?? null);

  useEffect(() => {
    const from = last.current;
    last.current = score;
    stamped.set(cvId, result);
    const now = seconds();
    if ((from === null || score > from) && !isStill()) rise.current = nextRise(now, from, score, rise.current);
    // Something was taken off the CV: the number follows, without any fuss.
    else if (from !== null && score < from) rise.current = null;
    const wait = rise.current ? rise.current.at + HIT - now : 0;
    const timer = window.setTimeout(() => {
      setShown(result);
      if (wait > 0 && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(25);
    }, Math.max(0, wait) * 1000);
    return () => window.clearTimeout(timer);
  }, [result, score, cvId]);

  const band = shown && bandOf(shown.score);
  return (
    <>
      {/* He sits a little left of the middle in every language, so the tail does too. */}
      <div className="relative !mb-4 rounded-[14px] border-2 border-ink bg-surface px-4 py-3">
        <p aria-live="polite" className="min-h-[2.75em] text-[16px] leading-snug">
          {t.karim[sayingOf(shown)]}
        </p>
        <span aria-hidden="true" className="absolute -bottom-[9px] left-[88px] size-4 rotate-45 border-b-2 border-r-2 border-ink bg-surface" />
      </div>
      <section
        aria-label={t.title}
        className="!mb-1 overflow-hidden rounded-[18px] bg-surface shadow-[0_6px_18px_rgb(0_0_0/0.14)] [@media(min-height:720px)]:sticky [@media(min-height:720px)]:top-2 [@media(min-height:720px)]:z-10 lg:grid lg:grid-cols-[330px_1fr]"
      >
        <Scene moment={(now) => momentOf(now, last.current ?? score, rise.current)} still={momentOf(1, score, null)} />
        <div className="flex flex-col justify-center gap-2 px-4 py-3">
          <div aria-hidden="true" className="flex flex-wrap items-baseline gap-x-2">
            <h2 className="text-[17px] font-semibold">{t.label}</h2>
            <bdi dir="ltr" className={`font-bold tabular-nums transition-colors duration-300 ${band ? TEXT[band] : "text-ink-2"}`}>
              <span className="text-[30px] leading-none lg:text-[52px]">{shown?.score ?? "–"}</span>
              <span className="text-[17px] lg:text-[22px]">/100</span>
            </bdi>
            {first !== null && first !== score && <p className="ms-auto text-[15px] tabular-nums text-ink-2 lg:ms-0">{t.before(first)}</p>}
          </div>
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-fill">
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-500 motion-reduce:transition-none ${band ? FILL[band] : ""}`}
              style={{ width: `${shown?.score ?? 0}%` }}
            />
          </div>
          {result.total > 1 && <p className="text-[14px] leading-snug">{t.has((shown ?? result).has, result.total)}</p>}
          <p role="status" className="sr-only">
            {shown && `${t.title} ${shown.score} ${t.outOf}`}
          </p>
        </div>
      </section>
      <WhatIsAts />
    </>
  );
}

/** For who has never heard of it. Closed, because the score makes sense without it. */
function WhatIsAts() {
  const t = useT().job.score;
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="px-4 text-[14px] leading-snug text-ink-2">
      <div className="flex flex-wrap items-center gap-x-2">
        <p>{t.estimate}</p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="min-h-11 font-medium text-tint underline underline-offset-2"
        >
          {t.what}
        </button>
      </div>
      <div id={id} hidden={!open} className="space-y-2.5 pb-1 text-[15px] text-ink">
        {t.whatAnswer.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <ul className="space-y-1.5">
          {(["low", "middle", "high"] as const).map((band) => (
            <li key={band} className="flex items-center gap-2.5">
              <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${FILL[band]}`} />
              {t.bands[band]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
