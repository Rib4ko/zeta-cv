// node shot.mjs out.png t1,t2,...  [cols] [width] : quick look at single frames without the CLI
import { chromium } from "../../node_modules/playwright/index.mjs"; import http from "http"; import fs from "fs"; import path from "path"; import sharp from "sharp";
const [, , out, ts, cols = "5", wd = "390"] = process.argv, root = process.cwd();
const T = { ".html": "text/html", ".png": "image/png", ".js": "text/javascript" };
const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + "/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe" });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", e => console.log("ERR", e.message, (e.stack || "").split("\n")[1])); p.on("console", m => m.type() === "error" && console.log("LOG", m.text()));
await p.goto(`http://localhost:${s.address().port}/index.html`); await p.waitForFunction(() => window.__ready, null, { timeout: 20000 });
const list = ts.split(",").map(Number), w = +wd, h = Math.round(w * 16 / 9), c = Math.min(+cols, list.length), parts = []; let ms = 0;
for (let i = 0; i < list.length; i++) { ms += await p.evaluate(t => { const a = performance.now(); window.__timelines.main.seek(t, false); document.getElementById("stage").getContext("2d").getImageData(0, 0, 1, 1); return performance.now() - a; }, list[i]);
  parts.push({ input: await sharp(await p.screenshot()).resize(w, h).toBuffer(), left: (i % c) * (w + 6), top: (i / c | 0) * (h + 6) }); }
await sharp({ create: { width: c * (w + 6), height: Math.ceil(list.length / c) * (h + 6), channels: 3, background: "#f0f" } }).composite(parts).png().toFile(out);
console.log("ms/frame", (ms / list.length).toFixed(0)); await b.close(); s.close();
