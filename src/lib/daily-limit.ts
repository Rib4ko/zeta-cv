import { createHash } from "node:crypto";

/** CVs the AI finishes for one person in a day. Every version it writes is one. */
export const CVS_A_DAY = 25;
/**
 * Everything one internet connection may ask of the AI in a day, finished or not. Deleting the cookie
 * starts a new count, so without this a script could use up the day for everybody. Phones share a
 * connection, so it is a lot more than one person needs.
 */
export const REQUESTS_A_DAY = 100;

/** Messages to Karim that changed the CV, for one person in a day. */
export const MESSAGES_A_DAY = 10;
/**
 * Messages to Karim from everybody in a day. Google's free service answers about 500 requests, and
 * making a CV has to go on when many people are chatting. About, because this count may lose some.
 */
export const MESSAGES_FOR_ALL = 250;

export const COUNT_COOKIE = "zeta_cv_today";
export const MESSAGE_COOKIE = "zeta_cv_messages";
export const DAY_IN_SECONDS = 86_400;

/** Forgets what it holds after a while. May lose something earlier. */
export interface DayStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: number, options: { ttl: number }): Promise<unknown>;
}

export const dayInMorocco = (now: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** The cookie holds the day and a number, such as "2026-12-31.7". Another day starts at zero. */
export function finishedToday(cookie: string | undefined, now: Date): number {
  const [, day, count] = cookie?.match(/^(\d{4}-\d{2}-\d{2})\.(\d{1,4})$/) ?? [];
  return day === dayInMorocco(now) ? Number(count) : 0;
}

export const cookieFor = (finished: number, now: Date): string => `${dayInMorocco(now)}.${finished}`;

/** Counts one more, and says whether it is still within `most`. */
async function countUp(store: DayStore, key: string, most: number): Promise<boolean> {
  try {
    const before = Number(await store.get(key)) || 0;
    if (before >= most) return false;
    await store.set(key, before + 1, { ttl: DAY_IN_SECONDS });
  } catch (error) {
    // Better to help too often than to turn everybody away while the counter is down.
    console.error("[limit]", error);
  }
  return true;
}

/** Counts one more message to Karim, and says whether he still answers today. */
export const mayTell = (store: DayStore, now: Date): Promise<boolean> => countUp(store, `messages-${dayInMorocco(now)}`, MESSAGES_FOR_ALL);

/**
 * Counts one more request from this connection, and says whether it may go on. The address itself is
 * never kept, only a code made from it that is another one every day.
 */
export async function mayAsk(store: DayStore, address: string, secret: string, now: Date): Promise<boolean> {
  if (!address) return true;
  const key = `ai-${createHash("sha256").update(`${dayInMorocco(now)}|${address}|${secret}`).digest("hex").slice(0, 32)}`;
  return countUp(store, key, REQUESTS_A_DAY);
}
