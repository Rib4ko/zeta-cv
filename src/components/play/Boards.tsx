"use client";

import React from "react";
import { useCv } from "@/components/useWorkspace";
import { LevelEnd, LevelGame, LevelStrip, LevelWait } from "./LevelGame";
import { usePlay } from "./PlayContext";
import { TaxiEnd, TaxiGame, TaxiWait } from "./TaxiGame";
import { TifoEnd, TifoGame, TifoWait } from "./TifoGame";
import type { Played } from "./useQuest";
import { usePlayText } from "./usePlayText";

/** The game that is being tried, on the result of an adapted CV. */
export function GameBoard({ played }: { played: Played }) {
  const { game } = usePlay();
  if (game === "taxi") return <TaxiGame played={played} />;
  if (game === "tifo") return <TifoGame played={played} />;
  return <LevelGame played={played} />;
}

function usePlayed(): Played | null {
  const { improvement } = useCv();
  return improvement?.offer ? { ...improvement, offer: improvement.offer } : null;
}

/** Shown on the PDF step. */
export function GameEnd() {
  const { game } = usePlay();
  const played = usePlayed();
  if (!game || !played) return null;
  if (game === "taxi") return <TaxiEnd />;
  if (game === "tifo") return <TifoEnd played={played} />;
  return <LevelEnd played={played} />;
}

/** Shown on the steps around the game. */
export function GameStrip() {
  const { game } = usePlay();
  const { nav } = useCv();
  const played = usePlayed();
  if (game !== "niveau" || !played || nav.step === "job" || nav.step === "start") return null;
  return <LevelStrip played={played} />;
}

/** While the AI works, which can take a minute. */
export function GameWait() {
  const { game } = usePlay();
  const t = usePlayText();
  if (!game) return null;
  return (
    <div role="status" className="overflow-hidden rounded-[18px] bg-surface">
      {game === "taxi" ? <TaxiWait /> : game === "tifo" ? <TifoWait /> : <LevelWait />}
      <p className="px-5 py-5 text-center text-[17px] leading-snug text-balance">{t[game].wait}</p>
    </div>
  );
}
