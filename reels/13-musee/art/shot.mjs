// Renders the small HTML/SVG pieces of the film to PNG with Chrome: node art/shot.mjs [name...]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
const dir = path.dirname(fileURLToPath(import.meta.url));
const pieces = (await import(pathToFileURL(path.join(dir, "pieces.mjs")))).default;
const want = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
for (const [name, p] of Object.entries(pieces)) {
  if (want.length && !want.includes(name)) continue;
  const page = await b.newPage({ viewport: { width: p.w, height: p.h }, deviceScaleFactor: p.s ?? 1 });
  const f = path.join(dir, `_${name}.html`);
  fs.writeFileSync(f, `<!doctype html><meta charset="utf8"><style>*{margin:0;box-sizing:border-box}body{background:transparent;overflow:hidden}svg{display:block}</style>${p.html}`);
  await page.goto(pathToFileURL(f).href); await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(dir, `_${name}.png`), omitBackground: true });
  fs.unlinkSync(f); await page.close(); console.log(name);
}
await b.close();
