"use client";

import dynamic from "next/dynamic";

/** Loaded only when he is on screen. */
export const KarimWait = dynamic(() => import("./Karim").then((m) => m.KarimWait), { ssr: false });
export const KarimScore = dynamic(() => import("./Karim").then((m) => m.KarimScore), { ssr: false });
