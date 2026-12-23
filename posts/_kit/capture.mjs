// Fresh app screens and one real "before / after" for the Instagram posts.
// Run from the repo root with the app running on port 3000: npx vite-node posts/_kit/capture.mjs [ai]
// "ai" also presses "Améliorer mon CV" once (uses the free daily AI limit). Everything runs in a throwaway browser profile.
import fs from "node:fs";
import { chromium } from "playwright";
import { renderStandaloneResumeHtml } from "../../src/lib/render-standalone-html";

const out = "posts/_kit";
const b64 = (f) => fs.readFileSync(f).toString("base64");
const photo = `data:image/png;base64,${b64("reels/_shared/cv/photo-mehdi.png")}`;
const doc = {
  language: "fr", direction: "ltr",
  basics: { name: "Mehdi Alaoui", headline: "Recherche emploi", location: "Casablanca", phone: "+212 6 00 00 00 00", email: "mehdi@example.com", links: [], photoDataUrl: photo },
  summary: "Personne motivée et dynamique, je cherche un poste dans votre entreprise.",
  experience: [
    { id: "e0", role: "Employé polyvalent", company: "Comptoir du Port", location: "Casablanca", period: "2022 – 2026", bullets: ["Je parle avec les clients et je leur montre les produits", "je fais la caisse le soir", "Ranger le stock et recevoir les livraisons"] },
    { id: "e1", role: "Vendeur", company: "Boutique Nour", location: "Casablanca", period: "2020 – 2022", bullets: ["travail avec les clients", "mettre les produits dans les rayons"] },
  ],
  projects: [],
  education: [{ id: "d0", degree: "Licence en gestion", school: "Université Hassan II", location: "Casablanca", period: "2017 – 2020", details: "" }],
  skills: [{ group: "Divers", items: ["Word", "Excel", "Motivé", "Dynamique"] }],
  languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (intermédiaire)"],
  certifications: [], targetKeywordsMatched: [], aiChanges: [],
};
const offer = "Conseiller de vente (H/F)\nMaison Atlas · Casablanca\n\nVous accueillez et conseillez les clients, tenez la caisse et suivez le stock du magasin. Expérience en vente souhaitée. Maîtrise d’Excel. Français courant.";
const state = (o) => JSON.stringify({ doc, cvId: "cv-post", step: "start", template: "classic", accent: null, pageMode: "single", sourceText: "", jobDescription: "", jobLanguage: null, chosenLevel: null, overrides: { fontScale: 1, density: 0.5, marginMm: 12 }, useManualLayout: false, photoSource: null, improvement: null, ...o });

const browser = await chromium.launch({ channel: "chrome" });
const url = "http://localhost:3000";
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "fr-FR" });
await context.addCookies([{ name: "zeta_cv_lang", value: "fr", url }]);
const app = await context.newPage();
const open = async (o) => {
  await app.goto(url, { waitUntil: "domcontentloaded" });
  await app.evaluate((s) => localStorage.setItem("zeta_cv_autosave_v1", s), state(o));
  await app.goto(url, { waitUntil: "networkidle" });
  await app.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await app.waitForTimeout(900);
};
const shot = (n) => app.screenshot({ path: `${out}/app/${n}.png` });

let saved = fs.existsSync(`${out}/result.json`) ? JSON.parse(fs.readFileSync(`${out}/result.json`, "utf8")) : null;
await open({ step: "start" }); await shot("1-start");
await open({ step: "details" }); await shot("2-details");
await open({ step: "job", jobDescription: offer }); await shot("3-job");
if (process.argv.includes("ai")) {
  await app.getByRole("button", { name: "Améliorer mon CV" }).click();
  await app.getByText("Votre CV est amélioré").waitFor({ timeout: 100000 });
  await app.waitForTimeout(1200);
  saved = JSON.parse(await app.evaluate(() => localStorage.getItem("zeta_cv_autosave_v1")));
  delete saved.doc.basics.photoDataUrl;
  fs.writeFileSync(`${out}/result.json`, JSON.stringify(saved, null, 1));
}
if (saved) {
  const after = { ...saved.doc, basics: { ...saved.doc.basics, photoDataUrl: photo } };
  const o = { doc: after, improvement: saved.improvement, jobDescription: offer };
  await open({ ...o, step: "job" }); await shot("4-result");
  await app.setViewportSize({ width: 390, height: 2000 }); await shot("4-result-tall"); await app.setViewportSize({ width: 390, height: 844 });
  await open({ ...o, step: "design", template: "agadir" }); await shot("5-design");
  await open({ ...o, step: "done", template: "agadir" }); await shot("6-done");
  const fonts = [["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700]].map(([n, w]) => `@font-face{font-family:'Inter';font-weight:${w};src:url('data:font/ttf;base64,${b64(`public/fonts/Inter-${n}.ttf`)}')}`).join("");
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  const vars = { fs: 11.5, lh: 1.55, eg: 10, sg: 16, mv: 14, mh: 14, lg: 3.5 };
  for (const [name, d, template] of [["avant", doc, "classic"], ["apres", after, "agadir"]]) {
    await page.setContent(renderStandaloneResumeHtml({ doc: d, template, accent: null, vars, fontFaceCss: fonts }));
    await page.evaluate(() => { document.querySelector(".zeta-sheet").style.height = "297mm"; return document.fonts.ready; });
    await page.locator(".zeta-sheet").screenshot({ path: `${out}/cv/${name}.png` });
  }
}
await browser.close();
console.log("done");
