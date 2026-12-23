// Quick look without the CLI: node art/look.mjs out.png 0,1.6,...   (one contact sheet, 540 px frames)
import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { chromium } from "playwright";
const dir = path.dirname(fileURLToPath(import.meta.url)); const [out, ts, w = "540"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +w / 1080 });
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(pathToFileURL(path.join(dir, "../index.html")).href); await p.evaluate(() => document.fonts.ready); const shots = [];
for (const t of ts.split(",").map(Number)) {
  await p.evaluate((t) => { document.querySelectorAll(".clip").forEach((c) => (c.style.visibility = t >= +c.dataset.start && t < +c.dataset.start + +c.dataset.duration ? "visible" : "hidden")); window.__timelines.main.seek(t, false); }, t);
  await p.waitForTimeout(120); shots.push((await p.screenshot({ type: "jpeg", quality: 88 })).toString("base64"));
}
const cols = Math.min(4, shots.length), rows = Math.ceil(shots.length / cols); const q = await b.newPage({ viewport: { width: cols * +w, height: rows * +w * 16 / 9 } });
await q.setContent(`<style>body{margin:0;display:flex;flex-wrap:wrap}img{width:${w}px}</style>${shots.map((s) => `<img src="data:image/jpeg;base64,${s}">`).join("")}`); await q.waitForTimeout(200);
await q.screenshot({ path: path.join(dir, out) }); await b.close();
