/**
 * How far the AI may go when it improves a CV: keep the wording close, polish it, or adapt it to
 * the job. Older versions had a 0–10 scale whose top end let the AI invent results.
 */
export const CHANGE_LEVELS = [0, 2, 5] as const;
export type ChangeLevel = (typeof CHANGE_LEVELS)[number];

export function toChangeLevel(value: number): ChangeLevel {
  if (value <= 0) return 0;
  return value <= 3 ? 2 : 5;
}
