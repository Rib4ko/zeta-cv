import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { z } from "zod";
import { ResumeDocumentSchema, TemplateIdSchema } from "@/lib/schema";
import { ACCENT_PATTERN } from "@/lib/templates";
import { renderStandaloneResumeHtml } from "@/lib/render-standalone-html";
import { slugifyFilename } from "@/lib/utils";
import type { Browser, BrowserContext } from "playwright-core";

export const runtime = "nodejs";
export const maxDuration = 60;

const ExportRequestSchema = z.object({
  doc: ResumeDocumentSchema,
  template: TemplateIdSchema.default("classic"),
  accent: z.string().regex(ACCENT_PATTERN).nullish(),
  vars: z.object({
    fs: z.number().min(3).max(20),
    lh: z.number().min(0.8).max(3),
    eg: z.number().min(0).max(60),
    sg: z.number().min(0).max(60),
    mv: z.number().min(0).max(50),
    mh: z.number().min(0).max(50),
    lg: z.number().min(0).max(40),
  }),
});

/** A long CV with its photo is well under this. */
const MAX_BODY = 3_000_000;
const TIMEOUT_MS = 20_000;

let cachedFontFaceCss: string | null = null;
function getEmbeddedFontFaceCss(): string {
  if (cachedFontFaceCss) return cachedFontFaceCss;
  const fontsDir = path.join(process.cwd(), "public", "fonts");
  const defs = [
    ["Inter", "Inter-Regular.ttf", 400],
    ["Inter", "Inter-Medium.ttf", 500],
    ["Inter", "Inter-SemiBold.ttf", 600],
    ["Inter", "Inter-Bold.ttf", 700],
    ["Tajawal", "Tajawal-Regular.ttf", 400],
    ["Tajawal", "Tajawal-Bold.ttf", 700],
  ] as const;

  const rules: string[] = [];
  for (const [family, file, weight] of defs) {
    const full = path.join(fontsDir, file);
    if (!fs.existsSync(full)) continue;
    const b64 = fs.readFileSync(full).toString("base64");
    rules.push(
      `@font-face { font-family: '${family}'; src: url('data:font/ttf;base64,${b64}') format('truetype'); font-weight: ${weight}; font-style: normal; font-display: block; }`
    );
  }
  cachedFontFaceCss = rules.join("\n");
  return cachedFontFaceCss;
}

function findChromiumExecutable(): string | undefined {
  if (process.env.CHROMIUM_EXECUTABLE_PATH && fs.existsSync(process.env.CHROMIUM_EXECUTABLE_PATH)) {
    return process.env.CHROMIUM_EXECUTABLE_PATH;
  }

  // Search standard Windows / Linux system Chrome / Edge
  const systemPaths = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ];
  for (const p of systemPaths) {
    if (fs.existsSync(p)) return p;
  }

  // Search existing Playwright cache (avoids redundant browser downloads)
  const localCache =
    process.platform === "win32"
      ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "ms-playwright")
      : path.join(os.homedir(), ".cache", "ms-playwright");

  if (fs.existsSync(localCache)) {
    const dirs = fs.readdirSync(localCache).filter((d) => d.startsWith("chromium")).sort().reverse();
    for (const d of dirs) {
      const candidates = [
        path.join(localCache, d, "chrome-win", "chrome.exe"),
        path.join(localCache, d, "chrome-win64", "chrome.exe"),
        path.join(localCache, d, "chrome-headless-shell-win64", "chrome-headless-shell.exe"),
        path.join(localCache, d, "chrome-linux", "chrome"),
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }
  return undefined;
}

/** Vercel has no browser of its own, so there we bring a small one along. */
async function launchBrowser(): Promise<Browser> {
  const { chromium } = await import("playwright-core");
  if (process.env.VERCEL) {
    const { default: bundled } = await import("@sparticuz/chromium");
    return chromium.launch({
      executablePath: await bundled.executablePath(),
      headless: true,
      args: bundled.args,
    });
  }
  return chromium.launch({
    executablePath: findChromiumExecutable(),
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });
}

let browserPromise: Promise<Browser> | null = null;

async function getBrowser(): Promise<Browser> {
  if (browserPromise) {
    try {
      const b = await browserPromise;
      if (b.isConnected()) return b;
    } catch {
      browserPromise = null;
    }
  }

  browserPromise = launchBrowser();
  return browserPromise;
}

export async function POST(req: NextRequest) {
  const body = await req.text().catch(() => "");
  if (body.length > MAX_BODY) return NextResponse.json({ error: "too-large" }, { status: 413 });
  let json: unknown = null;
  try {
    json = JSON.parse(body);
  } catch {
    // Not JSON, so the check below refuses it.
  }
  const parsed = ExportRequestSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  let context: BrowserContext | null = null;
  try {
    const { doc, template, accent, vars } = parsed.data;
    const html = renderStandaloneResumeHtml({
      doc,
      template,
      accent,
      vars,
      fontFaceCss: getEmbeddedFontFaceCss(),
    });

    const browser = await getBrowser();
    // Everything the CV needs is inside the page, so it never has to reach the web.
    context = await browser.newContext({ offline: true });
    await context.route("**/*", (route) => route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(TIMEOUT_MS);
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
    });

    const rawBase = slugifyFilename(doc.basics.name);
    const asciiSafeBase = rawBase.replace(/[^\x20-\x7E]/g, "").replace(/^-+|-+$/g, "") || "zeta-cv-resume";
    const asciiFilename = `${asciiSafeBase}-${doc.language}.pdf`;
    const utf8Filename = `${rawBase}-${doc.language}.pdf`;
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(utf8Filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[pdf]", err);
    // The app then opens the browser's own print window.
    return NextResponse.json({ error: "failed" }, { status: 501 });
  } finally {
    await context?.close().catch(() => {});
  }
}
