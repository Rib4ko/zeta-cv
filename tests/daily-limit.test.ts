import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieFor, COUNT_COOKIE, CVS_A_DAY, dayInMorocco, finishedToday, mayAsk, REQUESTS_A_DAY, type DayStore } from "@/lib/daily-limit";

const NOON = new Date("2026-12-31T12:00:00Z");
const TOMORROW = new Date("2027-01-01T12:00:00Z");

function memory() {
  const kept = new Map<string, number>();
  const store: DayStore = { get: async (k) => kept.get(k) ?? null, set: async (k, v) => void kept.set(k, v) };
  return { kept, store };
}

describe("counting the day's CVs", () => {
  it("starts again every day, and with a cookie it can't read", () => {
    expect(finishedToday(cookieFor(7, NOON), NOON)).toBe(7);
    expect(finishedToday(cookieFor(7, NOON), TOMORROW)).toBe(0);
    for (const cookie of [undefined, "", "7", "2026-12-31.-3", "2026-12-31.x", "2026-12-31.99999"]) expect(finishedToday(cookie, NOON)).toBe(0);
  });

  it("uses the day in Morocco", () => expect(dayInMorocco(new Date("2026-12-31T23:30:00Z"))).toMatch(/^202[67]-\d{2}-\d{2}$/));

  it("stops one connection, and nobody else", async () => {
    const { store, kept } = memory();
    for (let i = 0; i < REQUESTS_A_DAY; i++) expect(await mayAsk(store, "1.2.3.4", "s", NOON)).toBe(true);
    expect(await mayAsk(store, "1.2.3.4", "s", NOON)).toBe(false);
    expect(await mayAsk(store, "5.6.7.8", "s", NOON)).toBe(true);
    expect(await mayAsk(store, "1.2.3.4", "s", TOMORROW)).toBe(true);
    expect([...kept.keys()].join()).not.toContain("1.2.3.4");
  });

  it("lets people go on when the counter is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken: DayStore = { get: async () => Promise.reject(new Error("down")), set: async () => {} };
    expect(await mayAsk(broken, "1.2.3.4", "s", NOON)).toBe(true);
  });
});

const { improveCv, store } = vi.hoisted(() => ({ improveCv: vi.fn(), store: { current: new Map<string, unknown>() } }));
vi.mock("@/lib/llm/improve", () => ({ improveCv }));
vi.mock("@vercel/functions", () => ({
  getCache: () => ({ get: async (k: string) => store.current.get(k) ?? null, set: async (k: string, v: unknown) => void store.current.set(k, v) }),
}));

describe("asking for a CV", async () => {
  const { POST } = await import("@/app/api/tailor/route");
  const { SAMPLE_RESUMES } = await import("@/lib/schema");
  const ask = (count?: number, address = "1.2.3.4") =>
    POST(
      new NextRequest("http://localhost/api/tailor", {
        method: "POST",
        headers: { "x-real-ip": address, ...(count === undefined ? {} : { cookie: `${COUNT_COOKIE}=${cookieFor(count, new Date())}` }) },
        body: JSON.stringify({ task: "improve", doc: SAMPLE_RESUMES.fr, language: "fr", level: 2 }),
      })
    );
  const counted = (res: Response) => finishedToday(res.headers.get("set-cookie")?.match(new RegExp(`${COUNT_COOKIE}=([^;]+)`))?.[1], new Date());

  beforeEach(() => {
    store.current.clear();
    improveCv.mockReset().mockResolvedValue({ document: SAMPLE_RESUMES.fr, hidden: [], missing: [] });
  });

  it("counts each finished CV", async () => {
    expect(counted(await ask())).toBe(1);
    const last = await ask(CVS_A_DAY - 1);
    expect([last.status, counted(last)]).toEqual([200, CVS_A_DAY]);
  });

  it("asks the AI nothing after the last one", async () => {
    const res = await ask(CVS_A_DAY);
    expect([res.status, await res.json()]).toEqual([429, { error: "limit" }]);
    expect(improveCv).not.toHaveBeenCalled();
  });

  it("does not count a CV that failed", async () => {
    improveCv.mockResolvedValue({ error: "failed" });
    const res = await ask(3);
    expect([res.status, res.headers.get("set-cookie")]).toEqual([502, null]);
  });

  it("stops a script that sends no cookie", async () => {
    for (let i = 0; i < REQUESTS_A_DAY; i++) await ask();
    const res = await ask();
    expect([res.status, await res.json()]).toEqual([429, { error: "usedUp" }]);
    expect(improveCv).toHaveBeenCalledTimes(REQUESTS_A_DAY);
    expect((await ask(undefined, "5.6.7.8")).status).toBe(200);
  });
});
