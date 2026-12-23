// The same two CVs with the app's text size turned up, for close-ups, plus where each line sits.
// Run from the repo root: npx vite-node posts/_kit/cv-large.mjs
import fs from "node:fs";
import { chromium } from "playwright";
import { renderStandaloneResumeHtml } from "../../src/lib/render-standalone-html";
const b64 = (f) => fs.readFileSync(f).toString("base64"), out = "posts/_kit/cv";
const saved = JSON.parse(fs.readFileSync("posts/_kit/result.json", "utf8"));
const photoDataUrl = `data:image/png;base64,${b64("reels/_shared/cv/photo-mehdi.png")}`;
const withPhoto = (d) => ({ ...d, basics: { ...d.basics, photoDataUrl } });
const fonts = [["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700]].map(([n, w]) => `@font-face{font-family:'Inter';font-weight:${w};src:url('data:font/ttf;base64,${b64(`public/fonts/Inter-${n}.ttf`)}')}`).join("");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
const vars = { fs: 16.4, lh: 1.42, eg: 11, sg: 16, mv: 11, mh: 11, lg: 4 }, boxes = {};
for (const [name, doc, template] of [["avant-xl", saved.improvement.before, "classic"], ["apres-xl", saved.doc, "agadir"]]) {
  await page.setContent(renderStandaloneResumeHtml({ doc: withPhoto(doc), template, accent: null, vars, fontFaceCss: fonts }));
  await page.evaluate(() => { document.querySelector(".zeta-sheet").style.height = "297mm"; return document.fonts.ready; });
  await page.locator(".zeta-sheet").screenshot({ path: `${out}/${name}.png` });
  boxes[name] = await page.evaluate(() => {
    const lines = [], walk = document.createTreeWalker(document.querySelector(".zeta-sheet"), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(walk.currentNode); const q = r.getBoundingClientRect(), t = walk.currentNode.textContent.trim(); if (t && q.width) lines.push([t, Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]); }
    return lines;
  });
}
fs.writeFileSync(`${out}/boxes.js`, "// Written by cv-large.mjs\nconst BOXES = " + JSON.stringify(boxes) + ";\n");
for (const k in boxes) console.log(k, boxes[k].map((b) => b.join("|")).join("\n   "));
await browser.close();
