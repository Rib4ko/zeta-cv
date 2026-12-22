// Renders CV pages with the app's own renderer, so the video shows the real layouts.
// Run from the repo root: npx vite-node video/tools/make-assets.mjs
import fs from "node:fs";
import { chromium } from "playwright";
import { renderStandaloneResumeHtml } from "../../src/lib/render-standalone-html";

const out = "video/assets";
const fonts = [400, 500, 600, 700].map((w, i) => {
  const f = fs.readFileSync(`public/fonts/Inter-${["Regular", "Medium", "SemiBold", "Bold"][i]}.ttf`).toString("base64");
  return `@font-face{font-family:'Inter';font-weight:${w};src:url('data:font/ttf;base64,${f}')}`;
}).join("");

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });

await page.setContent(`<style>body{margin:0}</style>${fs.readFileSync(`${out}/salma.svg`, "utf8")}`);
await page.locator("svg").screenshot({ path: `${out}/salma.png` });
const photoDataUrl = "data:image/png;base64," + fs.readFileSync(`${out}/salma.png`).toString("base64");

const base = (headline, summary, bullets, skills) => ({
  language: "fr", direction: "ltr",
  basics: { name: "Salma Idrissi", headline, location: "Casablanca", phone: "+212 6 00 00 00 00", email: "salma@example.com", links: ["linkedin.com/in/salma-idrissi"], photoDataUrl },
  summary,
  experience: [
    { id: "e1", role: "Conseillère clientèle", company: "Riad Télécom", location: "Casablanca", period: "2023 – 2026", bullets },
    { id: "e2", role: "Vendeuse", company: "Boutique Nour", location: "Mohammedia", period: "2021 – 2023", bullets: ["Accueil d’environ 40 clients par jour", "Tenue de la caisse et préparation des commandes"] },
  ],
  projects: [],
  education: [{ id: "d1", degree: "Licence en gestion commerciale", school: "Université Hassan II", location: "Casablanca", period: "2018 – 2021", details: "Mention Bien" }],
  skills, languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (intermédiaire)"],
  certifications: [], targetKeywordsMatched: [], aiChanges: [],
});

const client = base("Chargée de clientèle",
  "Trois ans en relation client par téléphone et en boutique. Français courant, à l’aise avec un CRM et le travail en équipe.",
  ["Relation client par téléphone et e-mail, environ 60 demandes par jour", "Suivi des réclamations dans le CRM jusqu’à leur résolution", "Travail en équipe avec le service technique"],
  [{ group: "Métier", items: ["Relation client", "Suivi des réclamations", "Travail en équipe"] }, { group: "Outils", items: ["CRM", "Excel", "Word"] }]);
const commercial = base("Assistante commerciale",
  "Profil commercial organisé : préparation des commandes, suivi des clients et saisie dans le CRM.",
  ["Préparation des devis et suivi des commandes", "Mise à jour du fichier clients dans le CRM", "Relance des clients par téléphone et e-mail"],
  [{ group: "Métier", items: ["Devis", "Suivi des commandes", "Prospection"] }, { group: "Outils", items: ["Excel", "CRM", "Outlook"] }]);
const vente = base("Conseillère de vente",
  "Cinq ans au contact des clients : accueil, conseil et encaissement.",
  ["Conseil des clients sur les offres et les produits", "Vente d’abonnements et de services complémentaires", "Accueil et orientation en agence"],
  [{ group: "Métier", items: ["Vente", "Conseil", "Encaissement"] }, { group: "Outils", items: ["Caisse", "Excel", "CRM"] }]);

const vars = { fs: 11, lh: 1.5, eg: 9, sg: 14, mv: 13, mh: 14, lg: 3 };
const jobs = [["rabat", client, "rabat"], ["casablanca", client, "casablanca"], ["agadir", client, "agadir"], ["casablanca", commercial, "commercial"], ["rabat", vente, "vente"]];
const boxes = {};
for (const [template, doc, name] of jobs) {
  await page.setContent(renderStandaloneResumeHtml({ doc, template, vars, fontFaceCss: fonts }));
  await page.evaluate(() => { document.querySelector(".zeta-sheet").style.height = "297mm"; return document.fonts.ready; });
  await page.locator(".zeta-sheet").screenshot({ path: `${out}/cv-${name}.png` });
  // Where the offer's words sit on the page, for the highlights in scene 5.
  boxes[name] = await page.evaluate((words) => {
    const found = [];
    const walk = document.createTreeWalker(document.querySelector(".zeta-sheet"), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode, text = node.textContent.toLowerCase();
      for (const word of words) {
        const at = text.indexOf(word.toLowerCase());
        if (at < 0) continue;
        const range = document.createRange(); range.setStart(node, at); range.setEnd(node, at + word.length);
        const r = range.getClientRects()[0];
        found.push({ word, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) });
      }
    }
    return { found, height: document.querySelector(".zeta-sheet").scrollHeight };
  }, ["Relation client", "CRM", "Français courant", "Suivi des réclamations", "Travail en équipe"]);
}
console.log(JSON.stringify(boxes.agadir), JSON.stringify(Object.fromEntries(Object.entries(boxes).map(([k, v]) => [k, v.height]))));
await browser.close();
