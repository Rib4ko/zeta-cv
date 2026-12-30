/** Pixels of the picture. */
export const WIDTH = 136;
export const HEIGHT = 92;

export type Act = "type" | "raise" | "slam" | "lift" | "cheer" | "show" | "wait" | "proud";

export interface Moment {
  act: Act;
  /** Seconds, for what repeats. */
  t: number;
  /** How far this act is, from 0 to 1. */
  p: number;
  /** Lines on the paper, up to 9. */
  lines: number;
  /** The score stamped on the paper. */
  score: number | null;
}

/** From here on Karim is proud, and every new point gets the big show. */
export const HIGH = 75;
const MIDDLE = 50;

/** Red, orange or green. */
export type Band = "low" | "middle" | "high";
export const bandOf = (score: number): Band => (score >= HIGH ? "high" : score >= MIDDLE ? "middle" : "low");

/** What the CV has of what the job asks for. */
export interface Result {
  score: number;
  /** Things the job asks for that are somewhere on the CV. */
  has: number;
  total: number;
  /** Some of them are only named, and no job shows them. */
  onlyListed: boolean;
}

/** What Karim says about it: always the next thing to do. */
export function sayingOf(result: Result | null): "comparing" | "showIt" | Band {
  if (!result) return "comparing";
  const { score, has, total, onlyListed } = result;
  // "12 of 12" beside a low score puzzles people unless he says what is still missing.
  if (score < HIGH && total > 0 && has === total && onlyListed) return "showIt";
  return bandOf(score);
}
/** So many points at once are worth a show too. */
const MANY = 6;

/** What plays when the score goes up: he types it, stamps it and is happy about it. */
export interface Rise {
  from: number;
  to: number;
  /** When it began, in seconds. */
  at: number;
}

const TYPE = 1.1;
const RAISE = 0.35;
const SLAM = 0.3;
const LIFT = 0.25;
const CHEER = 1.2;
const SHOW = 3;
/** The moment the stamp hits the paper. */
export const HIT = TYPE + RAISE;

export const isShow = ({ from, to }: Rise) => to >= HIGH || to - from >= MANY;
export const riseLength = (rise: Rise) => HIT + SLAM + LIFT + (isShow(rise) ? SHOW : CHEER);

/** Points added while he is busy: before the stamp lands they count at once, after it he stamps again. */
export function nextRise(now: number, shown: number | null, score: number, playing: Rise | null): Rise {
  // The first score of a CV is not a gain yet, so only a high one gets the show.
  shown ??= score;
  if (playing && now - playing.at < HIT) return { ...playing, to: score };
  // The second time in a row he types only a moment.
  return { from: shown, to: score, at: playing && now - playing.at < riseLength(playing) ? now - TYPE * 0.6 : now };
}

/** What Karim does right now. */
export function momentOf(now: number, score: number, rise: Rise | null): Moment {
  const since = rise ? now - rise.at : Infinity;
  const act = (name: Act, p: number, more: Partial<Moment> = {}): Moment => ({ act: name, t: now, p, lines: 9, score, ...more });
  if (!rise || since >= riseLength(rise)) return act(score >= HIGH ? "proud" : "wait", 0);
  let t = since;
  if (t < TYPE) return act("type", t / TYPE, { score: null, lines: 6 + Math.floor((t / TYPE) * 3.99) });
  if ((t -= TYPE) < RAISE) return act("raise", t / RAISE, { score: null });
  if ((t -= RAISE) < SLAM) return act("slam", t / SLAM);
  if ((t -= SLAM) < LIFT) return act("lift", t / LIFT);
  t -= LIFT;
  return isShow(rise) ? act("show", t / SHOW) : act("cheer", t / CHEER);
}

/** Nobody knows how long the AI takes, so the paper fills more and more slowly and then stays nearly full. */
export const momentWaiting = (now: number, since: number): Moment => ({
  act: "type",
  t: now,
  p: 0,
  lines: Math.min(8, Math.floor(9 * (1 - Math.exp(-since / 9)))),
  score: null,
});
