"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Drum, Share } from "lucide-react";
import { Button, Dialog, Group, Row } from "@/components/ui";
import { screen } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { atsScore } from "@/lib/ats-score";
import type { JobAsk } from "@/lib/schema";
import { shareFile } from "@/lib/share";
import { cn } from "@/lib/utils";
import { LOGO_BOX, LOGO_PATH } from "../Logo";
import { Tips } from "../steps/ScoreCard";
import { usePlayText } from "./usePlayText";
import { buildStand, drawStand, isUp, type Stand } from "./stand";
import { Counting, SoundButton, useQuest, useSound, type Played } from "./useQuest";

const RATIO = 0.52;
/** From here on the letters turn to gold. */
const GOLD_AT = 75;
const WAVE_MS = 1500;

const firstName = (name: string) => {
  const word = name.trim().split(/\s+/)[0] ?? "";
  return (word || "CV").toLocaleUpperCase().slice(0, 11);
};

/** The stand. When `share` changes, the change runs through it as a wave. */
function StandView({ word, share, gold = false, label, always = false }: { word: string; share: number; gold?: boolean; label: string; always?: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [width, setWidth] = useState(0);
  const [fonts, setFonts] = useState(false);
  const shown = useRef<Float32Array | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    let left = false;
    document.fonts.load("700 40px Inter").then(() => document.fonts.load("700 40px Tajawal", "س")).finally(() => !left && setFonts(true));
    return () => {
      left = true;
    };
  }, []);

  const stand = useMemo<Stand | null>(() => (fonts ? buildStand(word, RATIO) : null), [word, fonts]);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c || !stand || !width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = Math.round(width * RATIO) * dpr;
    const box = { x: 0, y: 0, width: canvas.width, height: canvas.height };
    const count = stand.cols * stand.rows;
    if (shown.current?.length !== count) shown.current = new Float32Array(count);
    const from = shown.current.slice();
    const now = new Float32Array(count);
    const goal = Float32Array.from({ length: count }, (_, i) => (isUp(stand, i, share) ? 1 : 0));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = 0;
    const draw = (time: number) => {
      const p = still ? 9 : (time - began) / WAVE_MS;
      const moving = always && !still ? (p * 0.75) % 1.4 : p * 1.4;
      for (let i = 0; i < count; i++) {
        const col = (i % stand.cols) / stand.cols;
        const done = Math.max(0, Math.min(1, (p * 1.4 - col) / 0.22));
        now[i] = from[i] + (goal[i] - from[i]) * done;
      }
      shown.current = now.slice();
      const hop = (k: number) => {
        const near = 1 - Math.abs(moving - 0.1 - k / stand.cols) / 0.14;
        return near > 0 && !still ? Math.sin((near * Math.PI) / 2) * 0.75 : 0;
      };
      drawStand(c, stand, box, { up: (i) => now[i], hop, gold });
      if (p < 1 || (always && !still)) frame = requestAnimationFrame(draw);
    };
    // Drawn at once too, because a page in the background gets no animation frames.
    draw(began);
    return () => cancelAnimationFrame(frame);
  }, [stand, width, share, gold, always]);

  return <canvas ref={ref} role="img" aria-label={label} className="block w-full bg-[#3f3d42]" style={{ aspectRatio: `1 / ${RATIO}` }} />;
}

/** Everything the job post asks for lies there at once, to pick from in any order. */
export function TifoGame({ played }: { played: Played }) {
  const t = usePlayText();
  const cv = useCv();
  const quest = useQuest(played);
  const sound = useSound();
  const [sharing, setSharing] = useState(false);
  const { stops, score, first, offer } = quest;
  const word = firstName(quest.doc.basics.name);

  const tap = (ask: JobAsk, on: boolean) => {
    quest.say(ask, on ? "yes" : "open");
    sound(on ? "drum" : "no");
  };

  return (
    <>
      <div className="space-y-5">
      {/* Stays in sight, so every tap shows people standing up. */}
      <section
        aria-label={t.tifo.title}
        className="sticky top-2 z-10 overflow-hidden rounded-[18px] bg-surface shadow-[0_6px_18px_rgb(0_0_0/0.14)]"
      >
        <div className="relative">
          <StandView word={word} share={score / 100} gold={score >= GOLD_AT} label={t.tifo.alt(word, score)} />
          <SoundButton className="absolute end-2 top-2 bg-black/50 text-white" />
        </div>
        <div className="flex items-center gap-4 px-4 py-2.5">
          <p role="status" className="flex shrink-0 items-center gap-2.5">
            <span className="text-[15px] text-ink-2">{t.score}</span>
            <span className="min-w-[2.1ch] text-[34px] font-bold leading-none tabular-nums">
              <Counting value={score} />
            </span>
          </p>
          <div aria-hidden="true" className="relative h-3 flex-1 rounded-full bg-fill">
            <div className="h-full rounded-full bg-[#1f4fd1] transition-[width] duration-700" style={{ width: `${score}%` }} />
            <span className="absolute -top-1 h-5 w-[3px] rounded-full bg-ink" style={{ insetInlineStart: `${first}%` }} />
          </div>
        </div>
      </section>
      <section>
        <h2 className="px-4 text-[20px] font-bold">{t.tifo.title}</h2>
        <p className="mb-3 mt-1 px-4 text-[16px] leading-snug text-ink-2">{t.tifo.help}</p>
        <div className="grid grid-cols-2 gap-2.5">
          {stops.map(({ ask, index, answer }) => {
            const on = answer === "yes";
            const fixed = on && !quest.canTakeBack(ask);
            return (
              <button
                key={`${index}${on}`}
                type="button"
                aria-pressed={on}
                disabled={fixed}
                onClick={() => tap(ask, !on)}
                className={cn(
                  "play-flip flex min-h-[92px] flex-col justify-between gap-2 rounded-[6px] p-3 text-start shadow-[0_1px_0_rgb(0_0_0/0.12)]",
                  on ? "bg-[#1f4fd1] text-white" : "bg-[#fffdf7] text-ink"
                )}
              >
                <span className="text-[16px] font-semibold leading-snug">
                  <bdi>{ask.cv}</bdi>
                </span>
                <span className="flex items-center justify-end text-[15px] font-semibold tabular-nums">
                  {on ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : <bdi dir="ltr" className="text-tint">+{quest.worth(ask)}</bdi>}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => cv.go(screen("job", { section: "new-job" }))}
            className="col-span-2 flex min-h-[72px] items-center gap-3 rounded-[6px] bg-[#ffc21a] p-3 text-start text-[#1b1714] hover:bg-[#f5b800]"
          >
            <Drum className="h-8 w-8 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>
              <span className="block text-[17px] font-bold leading-snug">{t.tifo.experience}</span>
              <span className="block text-[15px] leading-snug">{t.tifo.experienceHint}</span>
            </span>
          </button>
        </div>
        <p className="mt-2.5 px-4 text-[14px] leading-snug text-ink-2">{t.about}</p>
      </section>
      </div>
      <Tips offer={offer} title={t.tifo.more} rest withoutExperience />
      <Group>
        <Row
          leading={<Share className="h-5 w-5 text-tint" aria-hidden="true" />}
          label={t.tifo.share}
          tone="tint"
          chevron={false}
          onClick={() => setSharing(true)}
        />
        <Row label={t.another} tone="tint" onClick={cv.copyForAnotherJob} />
      </Group>
      {sharing && <ShareTifo word={word} job={offer.title} onClose={() => setSharing(false)} />}
    </>
  );
}

const PICTURE = { width: 1080, height: 1080 };

/** A picture to send to friends. It has a first name and a job title, and nothing else from the CV. */
async function makePicture(word: string, goal: string, rtl: boolean): Promise<File> {
  await document.fonts.load("700 40px Inter").catch(() => {});
  await document.fonts.load("700 40px Tajawal", "س").catch(() => {});
  const canvas = document.createElement("canvas");
  canvas.width = PICTURE.width;
  canvas.height = PICTURE.height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("No canvas.");
  c.fillStyle = "#1f4fd1";
  c.fillRect(0, 0, 1080, 1080);
  drawStand(c, buildStand(word, 760 / 1080), { x: 0, y: 0, width: 1080, height: 760 }, { up: () => 1, gold: true });
  c.fillStyle = "#ffffff";
  c.direction = rtl ? "rtl" : "ltr";
  c.textAlign = "center";
  let size = 64;
  do {
    size -= 2;
    c.font = `700 ${size}px Inter, Tajawal, Arial, sans-serif`;
  } while (c.measureText(goal).width > 960 && size > 28);
  c.fillText(goal, 540, 870);
  c.save();
  c.translate(540 - LOGO_BOX.width * 0.3, 950 - LOGO_BOX.top * 0.6);
  c.scale(0.6, 0.6);
  c.fill(new Path2D(LOGO_PATH));
  c.restore();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("No picture.");
  return new File([blob], "tifo-zeta-cv.png", { type: "image/png" });
}

function ShareTifo({ word, job, onClose }: { word: string; job: string; onClose: () => void }) {
  const t = usePlayText();
  const goal = `${t.tifo.goal} : ${job}`;
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    let url = "";
    let left = false;
    makePicture(word, goal, document.documentElement.dir === "rtl").then((file) => {
      if (left) return;
      url = URL.createObjectURL(file);
      setPicture({ file, url });
    }, onClose);
    return () => {
      left = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [word, goal]); // eslint-disable-line react-hooks/exhaustive-deps
  const canSend = picture && navigator.canShare?.({ files: [picture.file] });
  return (
    <Dialog title={t.tifo.share} onClose={onClose}>
      <div className="space-y-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture ? <img src={picture.url} alt={t.tifo.alt(word, 100)} className="mx-auto aspect-square w-full max-w-[420px] rounded-[12px]" /> : <div className="mx-auto aspect-square w-full max-w-[420px] rounded-[12px] bg-fill" />}
        <p className="text-[15px] leading-snug text-ink-2">{t.tifo.shareHelp}</p>
        <div className="flex gap-3">
          <a
            href={picture?.url}
            download={picture?.file.name}
            className={cn("inline-flex min-h-[50px] flex-1 items-center justify-center rounded-[14px] px-4 text-center text-[17px] font-semibold", canSend ? "bg-fill" : "bg-tint text-white")}
          >
            {t.tifo.save}
          </a>
          {canSend && (
            <Button className="flex-1" onClick={() => shareFile(picture.file)}>
              {t.tifo.send}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}

export function TifoWait() {
  const { doc } = useCv();
  const t = usePlayText();
  const [share, setShare] = useState(0.08);
  useEffect(() => {
    // The wait has no known length, so the stand fills more and more slowly and is never full.
    const timer = window.setInterval(() => setShare((s) => s + (0.9 - s) * 0.16), 1800);
    return () => window.clearInterval(timer);
  }, []);
  const word = firstName(doc.basics.name);
  return <StandView word={word} share={share} label={t.tifo.wait} />;
}

export function TifoEnd({ played }: { played: Played }) {
  const t = usePlayText();
  const { doc } = useCv();
  const [sharing, setSharing] = useState(false);
  const word = firstName(doc.basics.name);
  const score = atsScore(doc, played.offer);
  return (
    <>
      <div className="overflow-hidden rounded-[18px]">
        <StandView word={word} share={score / 100} gold={score >= GOLD_AT} label={t.tifo.alt(word, score)} />
      </div>
      <Group>
        <Row label={t.tifo.share} tone="tint" chevron={false} onClick={() => setSharing(true)} />
      </Group>
      {sharing && <ShareTifo word={word} job={played.offer.title} onClose={() => setSharing(false)} />}
    </>
  );
}
