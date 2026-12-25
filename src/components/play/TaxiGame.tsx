"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, Flag, X } from "lucide-react";
import { Button, Group, Row } from "@/components/ui";
import { useCv } from "@/components/useWorkspace";
import { useT } from "@/lib/i18n/context";
import { CITIES, cityFor, type City } from "@/lib/play/game";
import { cn } from "@/lib/utils";
import { Tips } from "../steps/ScoreCard";
import { usePlay } from "./PlayContext";
import { usePlayText } from "./usePlayText";
import { Counting, SoundButton, useQuest, useSound, type Played } from "./useQuest";

const DRIVE_MS = 1100;
/** Further than this and letting go of the card answers the question. */
const SWIPE_PX = 90;

/** The street, the taxi and its meter. `along` is how much of the trip is done, from 0 to 1. */
function Street({
  city,
  along,
  driving,
  lines,
  destination,
  children,
}: {
  city: City;
  along: number;
  driving: boolean;
  /** Lines on the CV that rides on the roof. */
  lines: number;
  destination?: string;
  children?: React.ReactNode;
}) {
  return (
    // Taxis drive to the right in every language. Flatter on a computer, so the answers fit under it.
    <div dir="ltr" className={cn("relative aspect-[3/2] overflow-hidden lg:aspect-[2/1]", driving && "play-driving")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/play/city-${city}.svg`}
        alt=""
        className="absolute left-0 top-0 h-full w-[112%] max-w-none object-cover object-[50%_80%] transition-transform duration-1000 ease-in-out"
        style={{ transform: `translateX(${-along * 10}%)` }}
      />
      <div aria-hidden="true" className="play-road absolute bottom-[3.5%] left-0 flex w-[200%] justify-around">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="h-1.5 w-[4.5%] rounded-[1px] bg-[#FFF3DC]" />
        ))}
      </div>
      {destination && (
        <div className="play-card absolute bottom-[21%] right-[2%] flex h-[52%] w-[31%] flex-col items-center rounded-t-[6px] bg-[#FFF3DC] px-1.5 pt-1.5 shadow-[0_0_0_2px_#1B1718]">
          <span dir="auto" className="line-clamp-3 w-full rounded-[3px] bg-[#1B1718] px-1 py-1 text-center text-[11px] font-bold leading-[1.15] text-[#FFF3DC] sm:text-[14px]">
            {destination}
          </span>
          <span aria-hidden="true" className="mt-2 grid w-full flex-1 grid-cols-2 gap-1.5 px-1">
            <span className="h-4 rounded-t-full bg-[#F5C431]" />
            <span className="h-4 rounded-t-full bg-[#F5C431]" />
          </span>
          <span aria-hidden="true" className="h-[34%] w-[36%] rounded-t-full bg-[#1B1718]" />
        </div>
      )}
      <div
        aria-hidden="true"
        className="absolute bottom-[8%] w-[56%] transition-[left] lg:w-[46%] duration-1000 ease-in-out"
        style={{ left: `${3 + along * 9}%`, aspectRatio: "990 / 500" }}
      >
        <div className="play-body absolute inset-0">
          <CvOnRoof lines={lines} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/play/taxi-${city}.svg`} alt="" className="absolute inset-0 h-full w-full" />
        </div>
        {[95, 700].map((x) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={x}
            src={`/play/wheel-${city}.svg`}
            alt=""
            className="play-wheel absolute w-[16.16%]"
            style={{ left: `${(x / 990) * 100}%`, top: `${(312 / 500) * 100}%` }}
          />
        ))}
      </div>
      {children}
    </div>
  );
}

function CvOnRoof({ lines }: { lines: number }) {
  return (
    <div className="absolute bottom-[80%] left-[9.5%] flex aspect-[0.75] w-[23%] flex-col gap-[7%] rounded-[2px] bg-white p-[2.2%] shadow-[2px_2px_0_rgb(0_0_0/0.3)]">
      <span className="h-[9%] w-[55%] bg-[#1B1718]" />
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={i}
          className={cn("h-[6%] origin-left transition-colors duration-500", i < lines ? "bg-tint" : "bg-[#d9d9de]")}
          style={{ width: `${[92, 78, 88, 64, 90, 72][i]}%` }}
        />
      ))}
    </div>
  );
}

/** Each thing the job post asks for is a stop. A no is as good as a yes for getting there. */
export function TaxiGame({ played }: { played: Played }) {
  const t = usePlayText();
  const cv = useCv();
  const quest = useQuest(played);
  const sound = useSound();
  const { stops, score, first, offer, mark } = quest;
  const city = cityFor(quest.trip);
  const answered = stops.filter((s) => s.answer !== "open").length;
  /** The question on screen: the first open one, or an earlier one the user went back to. */
  const [again, setAgain] = useState<number | null>(null);
  const [drive, setDrive] = useState<{ id: number; points: number } | null>(null);
  const open = stops.findIndex((s) => s.answer === "open");
  const at = again ?? open;
  const stop = stops[at];
  const arrived = !stop;

  useEffect(() => {
    if (!drive) return;
    const timer = window.setTimeout(() => setDrive(null), DRIVE_MS);
    return () => window.clearTimeout(timer);
  }, [drive]);
  useEffect(() => {
    if (arrived) mark("arrived");
    // Marking twice changes nothing.
  }, [arrived]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (answer: "yes" | "no") => {
    if (!stop) return;
    const last = stops.every((s, i) => i === at || s.answer !== "open");
    setDrive({ id: Date.now(), points: answer === "yes" && stop.answer !== "yes" ? quest.worth(stop.ask) : 0 });
    quest.say(stop.ask, answer);
    sound(last ? "win" : answer);
    setAgain(null);
  };

  return (
    <>
      <section aria-label={t.trial.games.taxi.name} className="overflow-hidden rounded-[18px] bg-surface">
        <Street
          city={city}
          along={stops.length ? answered / stops.length : 1}
          driving={drive !== null}
          lines={stops.filter((s) => s.answer === "yes").length}
          destination={arrived ? offer.title : undefined}
        >
          <p className="absolute left-2.5 top-2.5 rounded-[8px] bg-[#16100f] px-2.5 py-1 text-[16px] font-bold leading-snug text-white">
            <bdi>{t.taxi.cities[city]}</bdi>
          </p>
          <div className="absolute right-2.5 top-2.5 flex items-start gap-1.5">
            <SoundButton className="bg-black/35 text-white" />
            <p role="status" className="relative rounded-[8px] bg-[#16100f] px-2.5 pb-1 pt-1 text-center shadow-[inset_0_0_0_2px_#3a3231]">
              <span className="block text-[11px] font-semibold leading-tight text-[#e9ddd0]">{t.score}</span>
              <span className="block min-w-[2.2ch] text-[30px] font-bold leading-none tabular-nums text-[#ff6a4d]">
                <Counting value={score} />
              </span>
              {drive && drive.points > 0 && (
                <span key={drive.id} aria-hidden="true" className="play-rise absolute -bottom-9 right-1 text-[22px] font-bold text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
                  +{drive.points}
                </span>
              )}
            </p>
          </div>
        </Street>
        {stops.length > 0 && (
          <ol aria-hidden="true" className="flex items-center gap-1 px-4 pt-3.5">
            {stops.map((s, i) => (
              <React.Fragment key={s.index}>
                <li
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors",
                    s.answer === "yes" ? "bg-tint text-white" : s.answer === "no" ? "bg-[#c7c7cc] text-white" : "bg-fill",
                    i === at && "bg-surface shadow-[inset_0_0_0_3px_var(--color-tint)] text-transparent"
                  )}
                >
                  {s.answer === "yes" && <Check className="h-3 w-3" strokeWidth={3.5} />}
                  {s.answer === "no" && <X className="h-3 w-3" strokeWidth={3.5} />}
                </li>
                <span className={cn("h-[3px] min-w-1 flex-1 rounded-full", s.answer === "open" ? "bg-fill" : "bg-[#b9d3ee]")} />
              </React.Fragment>
            ))}
            <Flag className={cn("h-5 w-5 shrink-0", arrived ? "fill-tint text-tint" : "text-[#8e8e93]")} />
          </ol>
        )}
        {stop ? (
          <Question
            key={stop.index}
            title={t.taxi.stop(at + 1, stops.length)}
            what={stop.ask.cv}
            ask={t.ask[stop.ask.kind]}
            points={stop.answer === "yes" ? 0 : quest.worth(stop.ask)}
            onAnswer={say}
          />
        ) : (
          <div className="play-card px-4 pb-4 pt-4">
            <h2 className="text-[22px] font-bold leading-tight">{t.taxi.arrived}</h2>
            <p className="mt-1 text-[17px] leading-snug text-ink-2">
              {score > first ? t.taxi.receipt(first, score) : t.taxi.none}
            </p>
          </div>
        )}
        {answered > 0 && again === null && stops.length > 0 && (
          <button
            type="button"
            onClick={() => setAgain(stop ? at - 1 : stops.length - 1)}
            className={cn("mb-2 ms-2 flex min-h-11 items-center gap-0.5 rounded-[10px] px-2 text-[15px] text-tint hover:bg-tint-soft", at === 0 && "hidden")}
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
            {t.taxi.back}
          </button>
        )}
      </section>
      <p className="!mt-2.5 px-4 text-[14px] leading-snug text-ink-2">{t.about}</p>
      {arrived && (
        <>
          <Tips offer={offer} title={t.taxi.more} rest />
          <Cities now={city} />
          <Group>
            <Row label={t.another} tone="tint" onClick={cv.copyForAnotherJob} />
          </Group>
        </>
      )}
    </>
  );
}

/** Two big buttons. The card can also be pushed to the side, towards the button it answers. */
function Question({
  title,
  what,
  ask,
  points,
  onAnswer,
}: {
  title: string;
  what: string;
  ask: string;
  points: number;
  onAnswer: (answer: "yes" | "no") => void;
}) {
  const t = usePlayText();
  const [x, setX] = useState(0);
  const start = useRef<number | null>(null);
  // A fast second tap must not answer a question nobody has read yet.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);
  const answer = (value: "yes" | "no") => {
    if (performance.now() - shownAt.current > 300) onAnswer(value);
  };
  const end = () => {
    const far = Math.abs(x) > SWIPE_PX;
    const toYes = x > 0 === (document.documentElement.dir !== "rtl");
    start.current = null;
    setX(0);
    if (far) answer(toYes ? "yes" : "no");
  };
  return (
    <div className="px-4 pb-4 pt-3.5">
      <div
        className="play-card touch-pan-y select-none"
        style={x ? { transform: `translateX(${x}px) rotate(${x / 40}deg)`, animation: "none" } : undefined}
        onPointerDown={(e) => {
          start.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => start.current !== null && setX(e.clientX - start.current)}
        onPointerUp={end}
        onPointerCancel={() => {
          start.current = null;
          setX(0);
        }}
      >
        <p className="text-[15px] text-ink-2">{title}</p>
        <p className="mt-1.5 min-h-[2.4em] text-[24px] font-bold leading-[1.2] text-balance">
          <bdi>{what}</bdi>
        </p>
        <p className="mt-1 text-[17px]">{ask}</p>
      </div>
      <div className="mt-4 flex gap-3">
        <Button variant="gray" className="min-h-[56px] flex-1 text-[19px]" onClick={() => answer("no")}>
          {t.no}
        </Button>
        <Button className="min-h-[56px] flex-[1.4] text-[19px]" onClick={() => answer("yes")}>
          {t.yes}
          {points > 0 && <bdi dir="ltr" className="rounded-full bg-white/20 px-2 py-0.5 text-[15px] tabular-nums">+{points}</bdi>}
        </Button>
      </div>
    </div>
  );
}

/** One city for each job post, which is a reason to try the next one. */
function Cities({ now }: { now: City }) {
  const t = usePlayText();
  const { state } = usePlay();
  const seen = state.trips.map((_, i) => cityFor(i)).slice(0, CITIES.length);
  return (
    <section>
      <h2 className="mb-2 px-4 text-[15px] font-semibold">{t.taxi.book}</h2>
      <ul className="grid grid-cols-4 gap-2">
        {CITIES.map((city) => {
          const been = seen.includes(city);
          return (
            <li key={city} className={cn("overflow-hidden rounded-[12px] bg-surface", city === now && "shadow-[0_0_0_3px_var(--color-tint)]")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/play/city-${city}.svg`} alt="" className={cn("aspect-square w-full object-cover object-[78%]", !been && "opacity-25 grayscale")} />
              <p className={cn("py-1.5 text-center text-[12.5px] tracking-tight", been ? "font-semibold" : "text-ink-2")}>{t.taxi.cities[city]}</p>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{t.taxi.bookHelp(seen.length)}</p>
    </section>
  );
}

export function TaxiWait() {
  const { cvId } = useCv();
  const { state } = usePlay();
  const known = state.trips.indexOf(cvId);
  return <Street city={cityFor(known === -1 ? state.trips.length : known)} along={0.5} driving lines={0} />;
}

/** The end of the road, on the PDF step. */
export function TaxiEnd() {
  const t = useT();
  const { cvId } = useCv();
  const { state } = usePlay();
  const city = cityFor(state.trips.indexOf(cvId));
  return (
    <>
      <div className="overflow-hidden rounded-[18px]" aria-label={t.done.title}>
        <Street city={city} along={1} driving={false} lines={6} />
      </div>
      <Cities now={city} />
    </>
  );
}
