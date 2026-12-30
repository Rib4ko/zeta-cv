"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useCv } from "@/components/useWorkspace";
import { atsScore } from "@/lib/ats-score";
import { useT } from "@/lib/i18n/context";
import { HIT, momentOf, momentWaiting, nextRise, type Rise } from "@/lib/karim";
import type { JobOffer, ResumeDocument } from "@/lib/schema";
import { drawMoment, HEIGHT, show, WIDTH, type Moment } from "./draw";

const FRAME_MS = 80;
const seconds = () => performance.now() / 1000;
const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Draws what `moment` says, about twelve times a second like an old video game. */
function Scene({ moment, still }: { moment: (now: number) => Moment; still: Moment }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const latest = useRef(moment);
  useEffect(() => {
    latest.current = moment;
  });
  const stillKey = JSON.stringify(still);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    if (isStill()) {
      show(c, drawMoment(JSON.parse(stillKey)));
      return;
    }
    show(c, drawMoment(latest.current(seconds())));
    let last = 0;
    let frame = requestAnimationFrame(function step(time) {
      if (time - last >= FRAME_MS) {
        last = time;
        show(c, drawMoment(latest.current(seconds())));
      }
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [stillKey]);
  return (
    <canvas
      ref={ref}
      width={WIDTH}
      height={HEIGHT}
      aria-hidden="true"
      className="block w-full bg-[#e6a680] [image-rendering:pixelated]"
      style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
    />
  );
}

/** He types the CV while the AI works. */
export function KarimWait() {
  const t = useT();
  const [since] = useState(seconds);
  return (
    <div role="status" className="overflow-hidden rounded-[18px] bg-surface">
      <Scene moment={(now) => momentWaiting(now, now - since)} still={momentWaiting(3.4, 12)} />
      <p className="px-5 py-5 text-center text-[17px] leading-snug text-balance">{t.job.improving}</p>
    </div>
  );
}

/** The score he stamped last on each CV, for when the user comes back from adding an experience. */
const stamped = new Map<string, number>();

/** The score, stamped by Karim. He types and stamps again each time it goes up. */
export function KarimScore({ offer, before }: { offer: JobOffer; before: ResumeDocument }) {
  const t = useT();
  const { doc, cvId } = useCv();
  const score = useMemo(() => atsScore(doc, offer), [doc, offer]);
  // The words of the job post can't be found in a CV that was still in another language.
  const first = useMemo(() => (before.language === doc.language ? atsScore(before, offer) : null), [before, doc.language, offer]);

  /** The number under the picture. It changes when the stamp lands, not before. */
  const [shown, setShown] = useState(() => stamped.get(cvId) ?? null);
  const rise = useRef<Rise | null>(null);
  const last = useRef(shown);

  useEffect(() => {
    const from = last.current;
    last.current = score;
    stamped.set(cvId, score);
    const now = seconds();
    if ((from === null || score > from) && !isStill()) rise.current = nextRise(now, from, score, rise.current);
    // Something was taken off the CV: the number follows, without any fuss.
    else if (from !== null && score < from) rise.current = null;
    const wait = rise.current ? rise.current.at + HIT - now : 0;
    const timer = window.setTimeout(() => {
      setShown(score);
      if (wait > 0) navigator.vibrate?.(25);
    }, Math.max(0, wait) * 1000);
    return () => window.clearTimeout(timer);
  }, [score, cvId]);

  return (
    <>
      <section
        aria-label={t.job.score.title}
        className="overflow-hidden rounded-[18px] bg-surface shadow-[0_6px_18px_rgb(0_0_0/0.14)] [@media(min-height:700px)]:sticky [@media(min-height:700px)]:top-2 [@media(min-height:700px)]:z-10 lg:grid lg:grid-cols-[330px_1fr]"
      >
        <Scene moment={(now) => momentOf(now, last.current ?? score, rise.current)} still={momentOf(1, score, null)} />
        <div className="flex items-baseline gap-2 px-4 py-2.5 lg:flex-col lg:items-start lg:justify-center lg:px-6">
          <h2 className="text-[16px] font-semibold">{t.job.score.title}</h2>
          <p aria-hidden="true" className="min-w-[2ch] text-[26px] font-bold leading-none tabular-nums lg:text-[60px]">
            {shown}
          </p>
          <p role="status" className="sr-only">
            {score} {t.job.score.outOf}
          </p>
          {first !== null && first !== score && <p className="ms-auto text-[15px] lg:ms-0 tabular-nums text-ink-2">{t.job.score.before(first)}</p>}
        </div>
      </section>
      <p className="!mt-2.5 px-4 text-[14px] leading-snug text-ink-2">{t.job.score.about}</p>
    </>
  );
}
