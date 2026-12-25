"use client";

import type React from "react";
import dynamic from "next/dynamic";
import { usePlay } from "./PlayContext";

/** The normal app never shows a game, so it does not load one either. */
const load = <K extends "GameBoard" | "GameEnd" | "GameStrip" | "GameWait">(name: K) =>
  dynamic(() => import("./Boards").then((m) => m[name] as React.ComponentType<React.ComponentProps<(typeof m)[K]>>), { ssr: false });

const Board = load("GameBoard");
const End = load("GameEnd");
const Strip = load("GameStrip");

export { Board as GameBoard };
export const GameWait = load("GameWait");
export const GameEnd = () => (usePlay().game ? <End /> : null);
export const GameStrip = () => (usePlay().game ? <Strip /> : null);
