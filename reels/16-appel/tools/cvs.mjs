// Real CVs of Omar from the app's renderer: the plain one, the adapted one, and 108 different ones for other offers.
import fs from "node:fs"; import { createRequire } from "node:module"; import { chromium } from "playwright"; import sharp from "sharp";
import { renderStandaloneResumeHtml } from "../../../src/lib/render-standalone-html";
const require = createRequire(import.meta.url); const R = "reels/16-appel"; const { doc, photo } = require(process.cwd() + "/" + R + "/tools/ask.cjs");
const after = JSON.parse(fs.readFileSync(R + "/tools/answer.json", "utf8")).document;
const fonts = [["Regular",400],["Medium",500],["SemiBold",600],["Bold",700]].map(([n,w]) => `@font-face{font-family:'Inter';font-weight:${w};src:url('data:font/ttf;base64,${fs.readFileSync(`public/fonts/Inter-${n}.ttf`).toString("base64")}')}`).join("");
const W = (d) => ({ ...d, basics: { ...d.basics, photoDataUrl: photo } });
// headline | what he did, for that job | at the residence | skills
const jobs = `Réceptionniste|Accueil des clients et réponse au téléphone;Gestion des réservations sur Excel;Traitement des réclamations|Remise des clés aux arrivées;Accueil des visiteurs en anglais|Accueil,Réservations,Excel
Conseiller clientèle|Réponse aux clients par téléphone;Traitement des réclamations;Suivi des demandes sur Excel|Information des visiteurs;Accueil en français et en anglais|Relation client,Écoute,Excel
Agent de caisse|Encaissement des clients;Établissement des factures;Contrôle de la caisse sur Excel|Accueil des arrivées;Remise des clés|Encaissement,Factures,Excel
Assistant administratif|Gestion des rendez-vous sur Excel;Établissement des factures;Réponse au téléphone|Tenue du registre des arrivées;Accueil des visiteurs|Rendez-vous,Factures,Word
Téléconseiller|Réponse aux appels des clients;Prise de rendez-vous;Traitement des réclamations|Réponse aux visiteurs étrangers en anglais;Accueil|Téléphone,Écoute,Anglais
Agent d’accueil|Accueil et orientation des clients;Réponse au téléphone;Prise de rendez-vous|Accueil des arrivées;Remise des clés|Accueil,Orientation,Langues
Assistant commercial|Établissement des factures;Suivi des clients au téléphone;Gestion des rendez-vous|Présentation de la résidence aux visiteurs;Accueil|Clients,Factures,Excel
Agent de réservation|Gestion des réservations sur Excel;Réponse aux appels;Suivi des annulations|Accueil des arrivées;Échanges en anglais|Réservations,Excel,Anglais
Hôte de caisse|Accueil et encaissement;Traitement des réclamations;Factures des clients|Accueil des visiteurs;Remise des clés|Caisse,Accueil,Ponctualité
Secrétaire|Prise de rendez-vous;Réponse au téléphone;Rédaction des factures|Accueil des visiteurs;Tenue du registre|Word,Excel,Téléphone
Chargé de clientèle|Suivi des clients;Traitement des réclamations;Encaissement et factures|Visites en français et en anglais;Accueil|Relation client,Suivi,Excel
Agent de comptoir|Accueil au comptoir;Réservations et rendez-vous;Encaissement|Remise des clés;Accueil des visiteurs|Comptoir,Caisse,Langues`.split("\n").map((l) => l.split("|"));
const looks = [["agadir","#0B7285"],["casablanca","#1F3A5F"],["modern","#0A66C2"],["rabat","#A8401F"],["agadir","#6B3FA0"],["settat","#1C6E5A"],["casablanca","#9D2449"],["agadir","#1C6E5A"],["modern","#9D2449"]];
const vars = { fs: 11.5, lh: 1.55, eg: 10, sg: 16, mv: 14, mh: 14, lg: 3.5 };
const list = [["avant", "classic", null, W(doc)], ["apres", "agadir", "#A8401F", W(after)]];
let n = 0; for (let k = 0; k < 9; k++) for (let j = 0; j < 12; j++) { const [h, a, b, s] = jobs[j], [t, c] = looks[(k + j) % 9]; const A = a.split(";"), rot = A.map((_, i) => A[(i + k) % 3]);
  list.push([`m${String(n++).padStart(3, "0")}`, t, c, W({ ...after, basics: { ...after.basics, headline: h }, summary: `${h} avec cinq ans au contact des clients. ${["À l’aise en français et en anglais.", "Organisé et ponctuel.", "Disponible tout de suite."][k % 3]}`,
    experience: [{ ...after.experience[0], bullets: rot }, { ...after.experience[1], bullets: b.split(";") }], skills: [{ group: "Métier", items: s.split(",") }, { group: "Outils", items: ["Excel", "Word"] }] })]); }
const browser = await chromium.launch({ channel: "chrome" }); const thumbs = []; const boxes = {};
await Promise.all([0, 1, 2, 3].map(async (w) => { const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  for (let i = w; i < list.length; i += 4) { const [name, template, accent, d] = list[i];
    await page.setContent(renderStandaloneResumeHtml({ doc: d, template, accent, vars, fontFaceCss: fonts }));
    await page.evaluate(() => { document.querySelector(".zeta-sheet").style.height = "297mm"; return document.fonts.ready; });
    const png = await page.locator(".zeta-sheet").screenshot();
    if (i < 2 || i < 14) await sharp(png).resize(1080).png().toFile(`${R}/assets/cv/${name}.png`);
    if (i >= 2) thumbs[i - 2] = await sharp(png).resize(270, 382, { fit: "fill" }).toBuffer();
    if (i < 2) boxes[name] = await page.evaluate(() => { const o = [], t = document.createTreeWalker(document.querySelector(".zeta-sheet"), 4); while (t.nextNode()) { const s = t.currentNode.textContent.trim(); if (!s) continue; const r = document.createRange(); r.selectNodeContents(t.currentNode); const q = r.getBoundingClientRect(); o.push([s.slice(0, 60), ...[q.x, q.y, q.width, q.height].map(Math.round)]); } return o; }); } }));
await browser.close();
// One sheet of 12 x 9 pages.
await sharp({ create: { width: 270 * 12, height: 382 * 9, channels: 3, background: "#fff" } }).composite(thumbs.map((input, i) => ({ input, left: (i % 12) * 270, top: Math.floor(i / 12) * 382 }))).jpeg({ quality: 88 }).toFile(`${R}/assets/cv/sheet.jpg`);
fs.writeFileSync(`${R}/tools/cv-boxes.json`, JSON.stringify(boxes)); console.log(JSON.stringify(boxes.avant));
for (const [w, h] of [[135, 191], [67, 95]]) await sharp(`${R}/assets/cv/sheet.jpg`).resize(12 * w, 9 * h, { fit: "fill" }).png().toFile(`${R}/assets/cv/sheet-${w}.png`);
