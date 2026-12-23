// Mehdi's rewritten CV in all seven layouts, one large copy, and three versions for three offers.
// Run from the repo root: npx vite-node posts/_kit/cv-simple.mjs
import fs from "node:fs";
import { chromium } from "playwright";
import { renderStandaloneResumeHtml } from "../../src/lib/render-standalone-html";
const b64 = (f) => fs.readFileSync(f).toString("base64"), out = "posts/_kit/cv";
const { doc } = JSON.parse(fs.readFileSync("posts/_kit/result.json", "utf8"));
const photoDataUrl = `data:image/png;base64,${b64("reels/_shared/cv/photo-mehdi.png")}`;
const fonts = [["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700]].map(([n, w]) => `@font-face{font-family:'Inter';font-weight:${w};src:url('data:font/ttf;base64,${b64(`public/fonts/Inter-${n}.ttf`)}')}`).join("");
const XL = { fs: 16.4, lh: 1.42, eg: 11, sg: 16, mv: 11, mh: 11, lg: 4 }, MID = { fs: 14.6, lh: 1.42, eg: 10, sg: 14, mv: 11, mh: 11, lg: 3 };
const as = (headline, summary) => ({ ...doc, basics: { ...doc.basics, headline }, summary });
const jobs = [
  ...["classic", "modern", "compact", "rabat", "settat", "casablanca", "agadir"].map((t) => [`m-${t}`, { ...doc, basics: { ...doc.basics, photoDataUrl } }, t, MID, 2]),
  ["m-large", doc, "modern", XL, 4],
  // Written by hand for the picture, with nothing the CV does not already say.
  ["v-vente", doc, "classic", XL, 2],
  ["v-caisse", as("Caissier", "Vendeur avec une expérience en tenue de caisse et en accueil client."), "classic", XL, 2],
  ["v-stock", as("Magasinier", "Employé polyvalent avec une expérience en suivi du stock, réception des livraisons et mise en rayon."), "classic", XL, 2],
];
const browser = await chromium.launch({ channel: "chrome" }), boxes = {};
await Promise.all(jobs.map(async ([name, d, template, vars, deviceScaleFactor]) => {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor });
  await page.setContent(renderStandaloneResumeHtml({ doc: d, template, accent: null, vars, fontFaceCss: fonts }));
  await page.evaluate(() => { document.querySelector(".zeta-sheet").style.height = "297mm"; return document.fonts.ready; });
  await page.locator(".zeta-sheet").screenshot({ path: `${out}/${name}.png` });
  boxes[name] = await page.evaluate(() => {
    const lines = [], walk = document.createTreeWalker(document.querySelector(".zeta-sheet"), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(walk.currentNode); const q = r.getBoundingClientRect(), t = walk.currentNode.textContent.trim(); if (t && q.width) lines.push([t, Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]); }
    return lines;
  });
}));
fs.writeFileSync(`${out}/boxes-simple.js`, "// Written by cv-simple.mjs\nconst BX = " + JSON.stringify(boxes) + ";\n");
console.log(boxes["m-large"].map((b) => b.join("|")).join("\n"));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 1500))]);
process.exit();
