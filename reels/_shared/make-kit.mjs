// Real CVs (from the app's own renderer) and real app screens for the five reels.
// Run from the repo root, with the app running: npx vite-node reels/_shared/make-kit.mjs [port] [app]
// "app" captures only the app screens.
import fs from "node:fs";
import { chromium } from "playwright";
import { renderStandaloneResumeHtml } from "../../src/lib/render-standalone-html";

const out = "reels/_shared";
const port = process.argv.find((a) => /^\d{4}$/.test(a)) ?? "3001";
const b64 = (f) => fs.readFileSync(f).toString("base64");
const fonts = [["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700]]
  .map(([n, w]) => `@font-face{font-family:'Inter';font-weight:${w};src:url('data:font/ttf;base64,${b64(`public/fonts/Inter-${n}.ttf`)}')}`)
  .join("");

const face = ({ bg, shirt, skin = "#e0a37c", neck = "#cb8f69", brow = "#2a1a15", back = "", front = "", beard = "" }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<rect width="400" height="400" fill="${bg}"/>${back}
<path d="M60 400 C68 322 130 296 200 296 C270 296 332 322 340 400Z" fill="${shirt}"/>
<path d="M168 250 h64 v54 c-10 26 -54 26 -64 0Z" fill="${neck}"/>
<path d="M164 298 L200 350 L236 298 C222 318 178 318 164 298Z" fill="#fff"/>
<ellipse cx="200" cy="188" rx="80" ry="94" fill="${skin}"/>${beard}${front}
<g fill="#2b1b17"><ellipse cx="168" cy="194" rx="8" ry="10"/><ellipse cx="232" cy="194" rx="8" ry="10"/></g>
<g stroke="${brow}" stroke-width="8" fill="none" stroke-linecap="round"><path d="M150 171 q17 -10 34 -2"/><path d="M216 169 q17 -8 34 2"/></g>
<path d="M200 205 q-7 24 7 27" stroke="#b97b57" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M172 248 q28 24 56 0 q-28 9 -56 0Z" fill="#a9524a"/></svg>`;

const shortHair = '<path d="M116 182 C104 92 150 62 204 62 C262 62 298 98 284 184 C278 150 268 134 254 124 C222 134 168 132 146 122 C130 136 122 152 116 182Z" fill="#1d1412"/>';
const curls = '<g fill="#231712"><circle cx="138" cy="118" r="30"/><circle cx="168" cy="96" r="32"/><circle cx="204" cy="88" r="34"/><circle cx="240" cy="98" r="32"/><circle cx="266" cy="122" r="28"/><circle cx="122" cy="150" r="18"/><circle cx="280" cy="152" r="17"/></g>';
const beard = '<path d="M121 196 C120 262 158 290 200 290 C242 290 280 262 279 196 C276 232 262 238 240 236 C222 228 178 228 160 236 C138 238 124 232 121 196Z" fill="#2a1a15" opacity=".88"/>';
const scarf = (c, d) => ({
  back: `<path d="M200 44 C116 44 86 118 92 214 C96 286 70 330 62 366 L338 366 C330 330 304 286 308 214 C314 118 284 44 200 44Z" fill="${d}"/>`,
  front: `<path fill-rule="evenodd" d="M200 52 C122 52 96 120 102 206 C106 282 140 322 200 330 C260 322 294 282 298 206 C304 120 278 52 200 52Z M200 112 C250 112 270 146 268 194 C266 242 238 276 200 278 C162 276 134 242 132 194 C130 146 150 112 200 112Z" fill="${c}"/>`,
});

const people = {
  omar: face({ bg: "#f3e3c7", shirt: "#22333b", front: shortHair }),
  yassine: face({ bg: "#d9ead9", shirt: "#344e41", front: curls }),
  ayoub: face({ bg: "#dfe7f5", shirt: "#3a3a3c", skin: "#d59a72", neck: "#bd835d", front: shortHair }),
  imane: face({ bg: "#efe3ee", shirt: "#4a3550", ...scarf("#8b5e83", "#74496c") }),
  mehdi: face({ bg: "#e6e6e6", shirt: "#26324a", front: shortHair, beard }),
};

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
const photo = {};
for (const [name, svg] of Object.entries(people)) {
  await page.setContent(`<style>body{margin:0}</style>${svg}`);
  await page.locator("svg").screenshot({ path: `${out}/cv/photo-${name}.png` });
  photo[name] = `data:image/png;base64,${b64(`${out}/cv/photo-${name}.png`)}`;
}

const cv = ({ who, name, headline, city, summary, jobs, study, skills, languages }) => ({
  language: "fr", direction: "ltr",
  basics: { name, headline, location: city, phone: "+212 6 00 00 00 00", email: `${who}@example.com`, links: [], photoDataUrl: photo[who] },
  summary,
  experience: jobs.map(([role, company, location, period, bullets], i) => ({ id: `e${i}`, role, company, location, period, bullets })),
  projects: [],
  education: study.map(([degree, school, location, period, details], i) => ({ id: `d${i}`, degree, school, location, period, details })),
  skills: skills.map(([group, items]) => ({ group, items })),
  languages: languages ?? ["Arabe (langue maternelle)", "Français (courant)", "Anglais (intermédiaire)"],
  certifications: [], targetKeywordsMatched: [], aiChanges: [],
});

// 1. Taxi: one person, one career, four offers.
const omar = (headline, summary, a, b, skills) => cv({
  who: "omar", name: "Omar Berrada", headline, city: "Casablanca", summary,
  jobs: [["Agent polyvalent", "Atlas Services", "Casablanca", "2023 – 2026", a], ["Employé d’accueil", "Résidence Al Manar", "Mohammedia", "2021 – 2023", b]],
  study: [["Licence en économie et gestion", "Université Hassan II", "Casablanca", "2018 – 2021", ""]], skills,
});
const taxi = {
  casa: ["casablanca", null, omar("Chargé de clientèle", "Cinq ans au contact des clients, par téléphone et à l’accueil.", ["Relation client par téléphone et e-mail", "Suivi des réclamations jusqu’à leur résolution", "Mise à jour des dossiers dans le CRM"], ["Accueil et orientation des visiteurs", "Réponse aux demandes des résidents"], [["Métier", ["Relation client", "Réclamations", "Écoute"]], ["Outils", ["CRM", "Excel", "Word"]]])],
  rabat: ["rabat", null, omar("Assistant administratif", "Cinq ans d’expérience en accueil, dossiers et suivi administratif.", ["Classement et mise à jour des dossiers", "Rédaction de courriers et de comptes rendus", "Préparation des réunions de l’équipe"], ["Gestion du courrier et des appels", "Tenue du registre des visiteurs"], [["Métier", ["Classement", "Rédaction", "Organisation"]], ["Outils", ["Word", "Excel", "Outlook"]]])],
  marrakech: ["agadir", "#A8401F", omar("Réceptionniste", "Cinq ans en accueil, à l’aise en français et en anglais.", ["Accueil des clients en français et en anglais", "Réponse aux appels et prise de rendez-vous", "Traitement des demandes et des réclamations"], ["Accueil des arrivées et remise des clés", "Information des résidents et des visiteurs"], [["Métier", ["Accueil", "Réservations", "Langues"]], ["Outils", ["Excel", "Outlook"]]])],
  tanger: ["modern", null, omar("Agent logistique", "Cinq ans sur le terrain : suivi des livraisons, stock et coordination.", ["Suivi des livraisons et des bons de réception", "Contrôle du stock sur Excel", "Coordination avec les transporteurs"], ["Réception et contrôle des colis", "Tenue du registre des entrées"], [["Métier", ["Stock", "Livraisons", "Coordination"]], ["Outils", ["Excel", "SAP"]]])],
};

const yassine = cv({
  who: "yassine", name: "Yassine Tazi", headline: "Technicien support informatique", city: "Casablanca",
  summary: "Technicien support avec deux ans d’expérience : assistance aux utilisateurs, réseau et maintenance.",
  jobs: [["Technicien informatique", "Medina Tech", "Casablanca", "2024 – 2026", ["Assistance aux utilisateurs par téléphone et sur site", "Gestion des tickets et suivi des incidents", "Installation et maintenance des postes Windows"]], ["Stagiaire informatique", "Clinique Al Amal", "Mohammedia", "2023", ["Configuration des imprimantes et du réseau local"]]],
  study: [["Technicien spécialisé en réseaux informatiques", "OFPPT", "Casablanca", "2021 – 2023", ""]],
  skills: [["Support", ["Tickets", "Assistance", "Maintenance"]], ["Technique", ["Windows", "Réseau", "Office 365"]]],
});

const ayoub = cv({
  who: "ayoub", name: "Ayoub Lahlou", headline: "Vendeur en magasin", city: "Salé",
  summary: "Jeune diplômé en commerce, habitué au contact client, à la caisse et à la gestion de stock.",
  jobs: [["Vendeur", "Épicerie familiale", "Salé", "Étés 2023 – 2026", ["Accueil et conseil des clients du quartier", "Tenue de la caisse", "Gestion du stock et réception des livraisons", "Suivi des comptes clients"]]],
  study: [["Technicien spécialisé en commerce", "OFPPT", "Salé", "2024 – 2026", ""], ["Baccalauréat", "Lycée Ibn Sina", "Salé", "2024", ""]],
  skills: [["Métier", ["Vente", "Caisse", "Stock", "Relation client"]], ["Outils", ["Excel", "Word"]]],
});

const imane = cv({
  who: "imane", name: "Imane Ouazzani", headline: "Assistante RH", city: "Casablanca",
  summary: "Assistante RH organisée, avec une première expérience en recrutement et gestion des dossiers du personnel.",
  jobs: [["Assistante RH (stage)", "Groupe Zellij", "Casablanca", "2025 – 2026", ["Tri des candidatures et planification des entretiens", "Mise à jour des dossiers du personnel", "Préparation des attestations et des contrats"]], ["Assistante administrative", "Cabinet comptable", "Casablanca", "2024 – 2025", ["Accueil, courrier et gestion des rendez-vous"]]],
  study: [["Licence en gestion des ressources humaines", "Université Hassan II", "Casablanca", "2021 – 2024", ""]],
  skills: [["Métier", ["Recrutement", "Dossiers du personnel", "Entretiens"]], ["Outils", ["Excel", "Word", "Outlook"]]],
});

// 5. Copier: one person, the same plain CV everywhere, then three adapted ones.
const mehdi = (headline, summary, bullets, skills) => cv({
  who: "mehdi", name: "Mehdi Alaoui", headline, city: "Casablanca", summary,
  jobs: [["Employé polyvalent", "Comptoir du Port", "Casablanca", "2022 – 2026", bullets], ["Vendeur", "Boutique Nour", "Casablanca", "2020 – 2022", ["Accueil des clients et tenue de la caisse"]]],
  study: [["Licence en gestion", "Université Hassan II", "Casablanca", "2017 – 2020", ""]], skills,
});
const copier = {
  same: ["classic", null, mehdi("Recherche emploi", "Personne motivée et dynamique, je cherche un poste dans votre entreprise.", ["Tâches diverses", "Travail avec les clients", "Aide au bureau et au dépôt"], [["Divers", ["Word", "Excel", "Motivé", "Dynamique"]]])],
  vente: ["agadir", null, mehdi("Conseiller de vente", "Six ans au contact des clients : conseil, vente et encaissement.", ["Conseil des clients et vente au comptoir", "Mise en rayon et suivi des promotions", "Encaissement et clôture de la caisse"], [["Métier", ["Vente", "Conseil client", "Encaissement"]], ["Outils", ["Caisse", "Excel"]]])],
  stock: ["casablanca", "#1C6E5A", mehdi("Gestionnaire de stock", "Quatre ans de gestion de dépôt : réception, inventaire et préparation des commandes.", ["Réception et contrôle des livraisons", "Inventaire et suivi du stock sur Excel", "Préparation des commandes clients"], [["Métier", ["Inventaire", "Réception", "Commandes"]], ["Outils", ["Excel", "SAP"]]])],
  admin: ["modern", "#9D2449", mehdi("Assistant commercial", "Assistant commercial organisé : devis, factures et suivi des clients.", ["Saisie des devis et des factures", "Suivi des clients par téléphone et e-mail", "Classement des dossiers commerciaux"], [["Métier", ["Devis", "Facturation", "Suivi client"]], ["Outils", ["Excel", "Word", "Outlook"]]])],
};

const vars = { fs: 11.5, lh: 1.55, eg: 10, sg: 16, mv: 14, mh: 14, lg: 3.5 };
const list = {
  ...Object.fromEntries(Object.entries(taxi).map(([k, v]) => [`taxi-${k}`, v])),
  "yassine": ["casablanca", null, yassine],
  "ayoub": ["settat", null, ayoub],
  "imane": ["agadir", "#6B3FA0", imane],
  ...Object.fromEntries(Object.entries(copier).map(([k, v]) => [`copier-${k}`, v])),
};
const boxes = {};
const appOnly = process.argv.includes("app");
for (const [name, [template, accent, doc]] of appOnly ? [] : Object.entries(list)) {
  await page.setContent(renderStandaloneResumeHtml({ doc, template, accent, vars, fontFaceCss: fonts }));
  await page.evaluate(() => { document.querySelector(".zeta-sheet").style.height = "297mm"; return document.fonts.ready; });
  await page.locator(".zeta-sheet").screenshot({ path: `${out}/cv/${name}.png` });
  // Every text line's position in CSS px on a 794 x 1123 page, for highlights and flying words.
  boxes[name] = await page.evaluate(() => {
    const lines = [];
    const walk = document.createTreeWalker(document.querySelector(".zeta-sheet"), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const text = walk.currentNode.textContent.trim();
      if (!text) continue;
      const range = document.createRange();
      range.selectNodeContents(walk.currentNode);
      const r = range.getBoundingClientRect();
      if (r.width) lines.push([text, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]);
    }
    return lines;
  });
}
if (!appOnly) fs.writeFileSync(`${out}/cv/boxes.json`, JSON.stringify(boxes, null, 1));

// The real app in French at phone size, in a throwaway browser profile.
const offers = {
  yassine: "Technicien support informatique (H/F)\nMedina Services · Casablanca\n\nVous assurez l’assistance aux utilisateurs, la gestion des tickets et la maintenance des postes Windows. Bonnes bases en réseau. Français courant.",
  imane: "Assistante RH (H/F)\nAtlas Services · Casablanca\n\nVous suivez le recrutement, planifiez les entretiens et tenez les dossiers du personnel. Maîtrise d’Excel. Français courant.",
};
const shots = [["yassine", yassine, "casablanca", null], ["imane", imane, "agadir", "#6B3FA0"], ["ayoub", ayoub, "settat", null]];
await Promise.all(shots.map(async ([who, doc, template, accent]) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "fr-FR" });
  await context.addCookies([{ name: "zeta_cv_lang", value: "fr", url: `http://localhost:${port}` }]);
  const app = await context.newPage();
  const states = [["start", ""], ["details", ""], ["job-empty", ""], ["job", offers[who] ?? ""], ["design", ""], ["done", ""]];
  for (const [label, offer] of states) {
    if (label === "job" && !offer) continue;
    const step = label.split("-")[0];
    const save = { doc, cvId: "cv-reel", step, template, accent, pageMode: "single", sourceText: "", jobDescription: offer, jobLanguage: null, embellishmentLevel: 5, overrides: { fontScale: 1, density: 0.5, marginMm: 12 }, useManualLayout: false, photoSource: null, improvement: null };
    await app.goto(`http://localhost:${port}/`, { waitUntil: "domcontentloaded" });
    await app.evaluate((s) => localStorage.setItem("zeta_cv_autosave_v1", s), JSON.stringify(save));
    await app.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
    await app.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await app.waitForTimeout(900);
    await app.screenshot({ path: `${out}/app/${who}-${label}.png` });
  }
  await context.close();
}));
await browser.close();
console.log("done");
