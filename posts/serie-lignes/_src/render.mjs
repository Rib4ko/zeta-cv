// Draws the ten posts as 1080 x 1350 images. Run from the repo root: node posts/serie-lignes/_src/render.mjs [1 3 …]
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
const only = process.argv.slice(2).map(Number);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
page.on("pageerror", (e) => console.log("ERROR", e.message));
page.on("requestfailed", (r) => console.log("MISSING", r.url()));
await page.goto(pathToFileURL(path.resolve("posts/serie-lignes/_src/serie.html")).href);
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
for (const [i, s] of (await page.locator(".slide").all()).entries()) {
  if (only.length && !only.includes(i + 1)) continue;
  await s.screenshot({ path: `posts/serie-lignes/${String(i + 1).padStart(2, "0")}-${await s.getAttribute("data-name")}.png` });
}
// Own text that is cut off, too small for a phone, or outside what the profile grid shows (x 34 to 1046).
const bad = await page.evaluate(() => [...document.querySelectorAll(".slide")].flatMap((s, i) => {
  const b = s.getBoundingClientRect(), out = [];
  for (const e of s.querySelectorAll("h1, h1 *, .act, text")) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(), t = e.textContent.trim().slice(0, 40);
    if (q.left - b.left < 40 || q.right - b.left > 1040 || q.top - b.top < 30 || q.bottom - b.top > 1325) out.push(`${i + 1} near edge: ${t} (${Math.round(q.left - b.left)}-${Math.round(q.right - b.left)})`);
    if (parseFloat(getComputedStyle(e).fontSize) < 32) out.push(`${i + 1} small: ${t}`);
  }
  return out;
}));
console.log(bad.length ? bad.join("\n") : "text ok");
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 1500))]);
process.exit();
