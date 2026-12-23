// Turns each _src/<n>-*.html into numbered 1080 x 1350 images in posts/<n>-*/.
// Run from the repo root: node posts/_src/render.mjs [1 3 …]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
const src = path.resolve("posts/_src"), only = process.argv.slice(2);
const files = fs.readdirSync(src).filter((f) => /^\d-.*\.html$/.test(f) && (!only.length || only.includes(f[0])));
const browser = await chromium.launch({ channel: "chrome" });
await Promise.all(files.map(async (f) => {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  page.on("pageerror", (e) => console.log(f, "ERROR", e.message));
  page.on("requestfailed", (r) => console.log(f, "MISSING", r.url()));
  await page.goto(pathToFileURL(path.join(src, f)).href);
  await page.waitForTimeout(700);
  const dir = path.join("posts", f.replace(".html", ""));
  fs.mkdirSync(dir, { recursive: true });
  const slides = await page.locator(".slide").all();
  for (const [i, s] of slides.entries()) await s.screenshot({ path: path.join(dir, `${i + 1}.png`) });
  // Text that is cut off, too small to read on a phone, or outside what the profile grid shows (x 34-1046).
  const bad = await page.evaluate(() => [...document.querySelectorAll(".slide")].flatMap((s, i) => {
    const b = s.getBoundingClientRect(), out = [];
    for (const e of s.querySelectorAll("*")) {
      if (e.closest("[data-prop]") || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(), t = e.textContent.trim().slice(0, 40);
      if (q.left - b.left < 40 || q.right - b.left > 1040 || q.top - b.top < 30 || q.bottom - b.top > 1325) out.push(`${i + 1} near edge: ${t}`);
      const m = e.getCTM ? Math.hypot(e.getCTM().a, e.getCTM().b) : 1, z = parseFloat(getComputedStyle(e).fontSize) * m;
      if (z < 28) out.push(`${i + 1} small ${z.toFixed(0)}px: ${t}`);
    }
    return out;
  }));
  console.log(f, slides.length, "images", bad.length ? "\n  " + bad.join("\n  ") : "text ok");
}));
// Chrome can take a minute to close by itself; leaving ends it at once.
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 1500))]);
process.exit();
