// Real CVs and real app screens for films 08 and 10. App running on 3001. From the repo root: npx vite-node films/shared/make-assets.mjs [cv|app]
import fs from "node:fs";
import { chromium } from "playwright";
import { renderStandaloneResumeHtml } from "../../src/lib/render-standalone-html";
const what = process.argv.find((a) => a === "cv" || a === "app");
const out = "films/shared", b64 = (f) => fs.readFileSync(f).toString("base64");
const fonts = [["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700]].map(([n, w]) => `@font-face{font-family:'Inter';font-weight:${w};src:url('data:font/ttf;base64,${b64(`public/fonts/Inter-${n}.ttf`)}')}`).join("");
const [anas, rideau] = new Function(fs.readFileSync(`${out}/anas.js`, "utf8") + ";return [anas, rideau]")();
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await page.setContent(`<style>body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">${rideau()}${anas()}</svg>`);
await page.locator("svg").screenshot({ path: `${out}/anas-photo.png` });
const doc = (photo) => ({
  language: "fr", direction: "ltr",
  basics: { name: "Anas Bennis", headline: "Magasinier", location: "Casablanca", phone: "+212 6 00 00 00 00", email: "anas@example.com", links: [], ...(photo ? { photoDataUrl: `data:image/png;base64,${b64(`${out}/anas-photo.png`)}` } : {}) },
  summary: "Quatre ans en dépôt : réception, inventaire et préparation des commandes.",
  experience: [
    { id: "e1", role: "Employé de dépôt", company: "Comptoir du Port", location: "Casablanca", period: "2022 – 2026", bullets: ["Réception et contrôle des livraisons", "Inventaire chaque mois sur Excel", "Préparation d’environ 50 commandes par jour"] },
    { id: "e2", role: "Vendeur", company: "Boutique Nour", location: "Mohammedia", period: "2020 – 2022", bullets: ["Accueil des clients et tenue de la caisse"] }],
  projects: [], education: [{ id: "d1", degree: "Technicien spécialisé en logistique", school: "OFPPT", location: "Casablanca", period: "2018 – 2020", details: "" }],
  skills: [{ group: "Métier", items: ["Inventaire", "Réception", "Commandes"] }, { group: "Outils", items: ["Excel", "Chariot élévateur"] }],
  languages: ["Arabe (langue maternelle)", "Français (courant)"], certifications: [], targetKeywordsMatched: [], aiChanges: [],
});
if (what !== "app") for (const [name, photo] of [["anas-avec", true], ["anas-sans", false]]) {
  await page.setContent(renderStandaloneResumeHtml({ doc: doc(photo), template: "rabat", vars: { fs: 12.5, lh: 1.6, eg: 11, sg: 18, mv: 14, mh: 14, lg: 4 }, fontFaceCss: fonts }));
  await page.evaluate(() => { document.querySelector(".zeta-sheet").style.height = "297mm"; return document.fonts.ready; });
  await page.locator(".zeta-sheet").screenshot({ path: `${out}/${name}.png` });
  if (photo) console.log(await page.evaluate(() => { const r = document.querySelector(".zeta-sheet img").getBoundingClientRect(); return [r.x, r.y, r.width, r.height, getComputedStyle(document.querySelector(".zeta-sheet img")).borderRadius]; }));
}
if (what !== "cv") {
  const offer = "Magasinier (H/F)\nMedina Services · Casablanca\n\nVous contrôlez les livraisons, tenez l’inventaire sur Excel et préparez les commandes. Travail en équipe. Français courant.";
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "fr-FR" });
  await ctx.addCookies([{ name: "zeta_cv_lang", value: "fr", url: "http://localhost:3001" }]);
  const app = await ctx.newPage(), url = "http://localhost:3001/";
  const go = async (over) => {
    const save = { doc: doc(true), cvId: "cv-film", step: "start", template: "classic", accent: null, pageMode: "single", sourceText: "", jobDescription: "", jobLanguage: null, embellishmentLevel: 5, overrides: { fontScale: 1, density: 0.5, marginMm: 12 }, useManualLayout: false, photoSource: null, improvement: null, ...over };
    await app.goto(url, { waitUntil: "domcontentloaded" });
    await app.evaluate((s) => localStorage.setItem("zeta_cv_autosave_v1", s), JSON.stringify(save));
    await app.goto(url, { waitUntil: "networkidle" });
    await app.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await app.waitForTimeout(900);
  };
  const shot = (n) => app.screenshot({ path: `${out}/app-${n}.png` });
  for (const [n, over] of [["start", {}], ["infos", { step: "details" }], ["offre0", { step: "job" }], ["offre1", { step: "job", jobDescription: offer }]]) { await go(over); await shot(n); }
  // one real run of the AI, then the same tab carries on. The server may want the CV as "doc" instead of text: send both.
  let ai;
  await app.route("**/api/tailor", async (r) => {
    const res = await r.fetch({ postData: JSON.stringify({ ...r.request().postDataJSON(), doc: doc(false) }) }), json = await res.json();
    ai = json;
    await r.fulfill({ response: res, json: { missing: [], ...json } });
  });
  app.on("pageerror", (e) => console.log("page error:", e.message)); app.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 300)));
  await app.getByRole("button", { name: "Améliorer mon CV" }).click();
  await app.waitForTimeout(1500); await shot("attente");
  const t0 = Date.now(); await app.waitForFunction(() => !document.body.innerText.includes("Amélioration de votre CV"), null, { timeout: 180000 });
  console.log("AI seconds", (Date.now() - t0) / 1000 + 1.5, ai.missing);
  const improved = { ...ai.document, basics: { ...ai.document.basics, photoDataUrl: doc(true).basics.photoDataUrl } };
  const save = { doc: improved, jobDescription: offer, improvement: { before: doc(true), missing: ai.missing, lost: [] } };
  await go({ ...save, step: "job" }); await shot("resultat"); await app.screenshot({ path: "films/.media/resultat-full.png", fullPage: true });
  for (const t of ["classic", "casablanca", "agadir", "settat"]) { await go({ ...save, step: "design", template: t }); await shot(`modele-${t}`); }
  await go({ ...save, step: "done", template: "agadir" }); await shot("pdf");
}
await browser.close();
