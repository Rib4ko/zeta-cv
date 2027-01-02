import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieFor, COUNT_COOKIE, CVS_A_DAY, dayInMorocco, finishedToday, mayAsk, mayTell, MESSAGE_COOKIE, MESSAGES_A_DAY, MESSAGES_FOR_ALL, REQUESTS_A_DAY, type DayStore } from "@/lib/daily-limit";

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

  it("lets Karim rest after many messages from everybody, until the next day", async () => {
    const { store } = memory();
    for (let i = 0; i < MESSAGES_FOR_ALL; i++) expect(await mayTell(store, NOON)).toBe(true);
    expect(await mayTell(store, NOON)).toBe(false);
    expect(await mayAsk(store, "1.2.3.4", "s", NOON)).toBe(true);
    expect(await mayTell(store, TOMORROW)).toBe(true);
  });

  it("lets people go on when the counter is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken: DayStore = { get: async () => Promise.reject(new Error("down")), set: async () => {} };
    expect(await mayAsk(broken, "1.2.3.4", "s", NOON)).toBe(true);
  });
});

const { improveCv, readEdit, store } = vi.hoisted(() => ({ improveCv: vi.fn(), readEdit: vi.fn(), store: { current: new Map<string, unknown>() } }));
vi.mock("@/lib/llm/improve", () => ({ improveCv }));
vi.mock("@/lib/llm/edit", () => ({ readEdit }));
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

describe("telling Karim what to change", async () => {
  const { POST } = await import("@/app/api/tailor/route");
  const { SAMPLE_RESUMES } = await import("@/lib/schema");
  const tell = (count = 0, message = "zid Word", finished = 0) =>
    POST(
      new NextRequest("http://localhost/api/tailor", {
        method: "POST",
        headers: {
          "x-real-ip": "1.2.3.4",
          cookie: `${MESSAGE_COOKIE}=${cookieFor(count, new Date())}; ${COUNT_COOKIE}=${cookieFor(finished, new Date())}`,
        },
        body: JSON.stringify({ task: "edit", message, doc: SAMPLE_RESUMES.fr }),
      })
    );
  const changes = { kind: "change", refused: false, edits: [{ do: "skill", text: "Un nouvel outil" }] };
  const cookie = (res: Response) => res.headers.get("set-cookie");

  beforeEach(() => {
    store.current.clear();
    readEdit.mockReset().mockResolvedValue(changes);
  });

  it("counts a message that changed something, and not as a CV", async () => {
    const res = await tell(3);
    expect(await res.json()).toEqual({ edit: changes });
    expect(cookie(res)).toContain(`${MESSAGE_COOKIE}=${cookieFor(4, new Date())}`);
    expect(cookie(res)).not.toContain(COUNT_COOKIE);
  });

  it("does not count one that failed or changed nothing", async () => {
    for (const nothing of [{ error: "failed" }, { ...changes, edits: [] }, { kind: "other", refused: false, edits: [] }]) {
      readEdit.mockResolvedValue(nothing);
      expect(cookie(await tell())).toBeNull();
    }
  });

  it("stops after the last one, but still makes CVs", async () => {
    const res = await tell(MESSAGES_A_DAY);
    expect([res.status, await res.json()]).toEqual([429, { error: "limit" }]);
    expect(readEdit).not.toHaveBeenCalled();
    expect((await tell(0, "zid Word", CVS_A_DAY)).status).toBe(200);
  });

  it("does not take a whole text", async () => expect((await tell(0, "a".repeat(501))).status).toBe(400));
});
