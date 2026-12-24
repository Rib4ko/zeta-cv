import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST, type TailorResponse } from "@/app/api/tailor/route";
import { fileKind, isTrustworthy, linesOfPage } from "@/lib/parse-input";
import { SAMPLE_RESUMES } from "@/lib/schema";

describe("fileKind", () => {
  it.each([
    ["CV.PDF", "", "pdf"],
    ["cv.docx", "", "word"],
    ["cv.txt", "text/plain", "text"],
    ["IMG_1.jpg", "image/jpeg", "picture"],
    ["cv.doc", "application/msword", null],
    ["logo.svg", "image/svg+xml", null],
  ])("%s", (name, type, kind) => expect(fileKind({ name, type })).toBe(kind));
});

describe("text from a PDF", () => {
  const at = (str: string, x: number, y: number) => ({ str, transform: [1, 0, 0, 1, x, y] });

  it("reads lines from top to bottom and left to right", () => {
    const page = [at("Rabat", 80, 700), at("Caissière", 10, 701), at("Salma", 10, 750), at(" ", 0, 750)];
    expect(linesOfPage(page)).toBe("Salma\nCaissière Rabat");
  });

  it("is not used when it is Arabic or empty", () => {
    expect(isTrustworthy("Aide comptable à Salé. Langues : français courant, arabe (العربية)")).toBe(true);
    expect(isTrustworthy("ﻲ ﻠ ﻌ ﻨ ﺑ ﻒ ﺳ ﻮ ﻳ")).toBe(false);
    expect(isTrustworthy(" 2021 ")).toBe(false);
  });
});

describe("importing a CV", () => {
  const cv = { ...SAMPLE_RESUMES.ar, language: "ar" };
  const google = () => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(cv) }] } }] });
  const groq = () => Response.json({ choices: [{ message: { content: JSON.stringify(SAMPLE_RESUMES.fr) } }] });
  const full = () => new Response("quota", { status: 429 });
  const calls: { url: string; body: string }[] = [];

  /** Answers for Google and for Groq. */
  function answers(fromGoogle: () => Response, fromGroq: () => Response) {
    vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
      calls.push({ url, body: init.body });
      return url.includes("groq") ? fromGroq() : fromGoogle();
    });
  }
  async function send(body: object): Promise<{ status: number; data: TailorResponse }> {
    const init = { method: "POST", body: JSON.stringify({ task: "import", language: "fr", ...body }) };
    const res = await POST(new NextRequest("http://localhost/api/tailor", init));
    return { status: res.status, data: await res.json() };
  }
  const files = [{ mimeType: "application/pdf", data: "JVBERi0=" }];
  const sourceText = "Salma Amrani, aide comptable à Salé";

  beforeEach(() => {
    calls.length = 0;
    vi.stubEnv("GEMINI_API_KEY", "test");
    vi.stubEnv("GROQ_API_KEY", "test");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("gives the file to Google and keeps the CV's own language", async () => {
    answers(google, groq);
    const { data } = await send({ files });
    expect(data).toMatchObject({ document: { language: "ar", direction: "rtl" } });
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toContain('"inlineData":{"mimeType":"application/pdf","data":"JVBERi0="}');
  });

  it("falls back to the words in the file, without sending Groq the file", async () => {
    answers(full, groq);
    const { data } = await send({ files, sourceText });
    expect(data).toMatchObject({ document: { language: "fr" } });
    const last = calls.at(-1)!;
    expect(last.url).toContain("groq");
    expect(last.body).toContain(sourceText);
    expect(last.body).not.toContain("JVBERi0=");
  });

  it("says it is busy when a scan can't be read now", async () => {
    answers(full, groq);
    expect(await send({ files })).toEqual({ status: 429, data: { error: "busy" } });
    expect(calls.some((c) => c.url.includes("groq"))).toBe(false);
  });

  it("tells a used-up day from a busy minute", async () => {
    const day = () => new Response('{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}', { status: 429 });
    const groqDay = () => new Response("Limit reached on requests per day (RPD)", { status: 429 });
    answers(day, groqDay);
    expect((await send({ sourceText })).data).toEqual({ error: "usedUp" });
    answers(day, full);
    expect((await send({ sourceText })).data).toEqual({ error: "busy" });
    answers(full, groqDay);
    expect((await send({ sourceText })).data).toEqual({ error: "busy" });
  });

  it("refuses an empty request and other kinds of file", async () => {
    answers(google, groq);
    expect((await send({})).status).toBe(400);
    expect((await send({ files: [{ mimeType: "text/html", data: "AAAA" }] })).status).toBe(400);
    expect((await send({ files: [{ mimeType: "image/png", data: "http://x" }] })).status).toBe(400);
    expect((await send({ sourceText, padding: "x".repeat(300_000) })).status).toBe(400);
    expect(calls).toHaveLength(0);
  });
});
