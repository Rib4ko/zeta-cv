import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { z } from "zod";
import { ResumeDocumentSchema, TemplateIdSchema } from "@/lib/schema";
import { ACCENT_PATTERN } from "@/lib/templates";
import { renderStandaloneResumeHtml } from "@/lib/render-standalone-html";
import { slugifyFilename } from "@/lib/utils";
import type { Browser } from "playwright";

export const runtime = "nodejs";

const ExportRequestSchema = z.object({
  doc: ResumeDocumentSchema,
  template: TemplateIdSchema.default("classic"),
  accent: z.string().regex(ACCENT_PATTERN).nullish(),
  vars: z.object({
    fs: z.number(),
    lh: z.number(),
    eg: z.number(),
    sg: z.number(),
    mv: z.number(),
    mh: z.number(),
    lg: z.number(),
  }),
});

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
    ["Noto Sans Arabic", "NotoSansArabic-Regular.ttf", 400],
    ["Noto Sans Arabic", "NotoSansArabic-Bold.ttf", 700],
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

  const { chromium } = await import("playwright");
  const executablePath = findChromiumExecutable();
  browserPromise = chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });
  return browserPromise;
}

export async function POST(req: NextRequest) {
  let page = null;
  try {
    const body = await req.json();
    const parsed = ExportRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid export payload." },
        { status: 400 }
      );
    }

    const { doc, template, accent, vars } = parsed.data;
    const html = renderStandaloneResumeHtml({
      doc,
      template,
      accent,
      vars,
      fontFaceCss: getEmbeddedFontFaceCss(),
    });

    const browser = await getBrowser();
    page = await browser.newPage();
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
    const message = err instanceof Error ? err.message : "PDF export failed.";
    // Signal client to seamlessly fall back to @media print
    return NextResponse.json({ error: message, fallbackToPrint: true }, { status: 501 });
  } finally {
    if (page) {
      await page.close().catch(() => {});
    }
  }
}
