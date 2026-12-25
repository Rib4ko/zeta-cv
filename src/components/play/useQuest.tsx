"use client";

import React, { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useCv } from "@/components/useWorkspace";
import { atsScore, gain } from "@/lib/ats-score";
import { addAsk } from "@/lib/offer-edits";
import { canDrop, dropAsk, missionsDone, stopsFor } from "@/lib/play/game";
import type { JobAsk, JobOffer } from "@/lib/schema";
import type { Improvement } from "@/lib/autosave";
import { usePlay } from "./PlayContext";
import { usePlayText } from "./usePlayText";
import { playSound, type Sound } from "./sound";

export type Played = Improvement & { offer: JobOffer };

/** Where the game stands. All of it follows from the CV and from what the user said no to. */
export function useQuest({ before, after, offer }: Played) {
  const cv = useCv();
  const play = usePlay();
  const { doc, cvId } = cv;
  const no = play.state.no[cvId] ?? [];
  const marks = play.state.marks[cvId] ?? [];
  const stops = stopsFor(after, doc, offer, no);
  const { startTrip } = play;
  useEffect(() => startTrip(cvId), [startTrip, cvId]);

  return {
    doc,
    offer,
    stops,
    marks,
    score: atsScore(doc, offer),
    // The words of the job post can't be found in a CV that was still in another language.
    first: atsScore(before.language === doc.language ? before : after, offer),
    missions: missionsDone({ after, doc, offer, no, marks }),
    trip: Math.max(0, play.state.trips.indexOf(cvId)),
    worth: (ask: JobAsk) => gain(doc, addAsk(doc, ask), offer),
    canTakeBack: (ask: JobAsk) => canDrop(doc, ask),
    say: (ask: JobAsk, answer: "yes" | "no" | "open") => {
      play.answerNo(cvId, ask.cv, answer === "no");
      cv.setDoc((d) => (answer === "yes" ? addAsk(d, ask) : canDrop(d, ask) ? dropAsk(d, ask) : d));
    },
    mark: (mark: Parameters<typeof play.mark>[1]) => play.mark(cvId, mark),
  };
}

export function useSound() {
  const { state } = usePlay();
  return (sound: Sound) => {
    if (state.sound) playSound(sound);
    navigator.vibrate?.(sound === "win" ? [20, 40, 20] : 12);
  };
}

export function SoundButton({ className = "" }: { className?: string }) {
  const { state, setSound } = usePlay();
  const { sound } = usePlayText();
  const Icon = state.sound ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      aria-label={state.sound ? sound.on : sound.off}
      onClick={() => {
        setSound(!state.sound);
        if (!state.sound) playSound("yes");
      }}
      className={`grid h-11 w-11 place-items-center rounded-full ${className}`}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up to the new number, like a taxi meter. Screen readers get only the result. */
export function Counting({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value || still()) {
      from.current = value;
      setShown(value);
      return;
    }
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const p = Math.min(1, (now - began) / 700);
      from.current = Math.round(start + (value - start) * p);
      setShown(from.current);
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}
