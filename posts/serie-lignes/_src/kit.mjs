// Real CVs, in the app's own purple, for the ten "lignes" posts. Run from the repo root: npx vite-node posts/serie-lignes/_src/kit.mjs
import fs from "node:fs";
import { chromium } from "playwright";
import { renderStandaloneResumeHtml } from "../../../src/lib/render-standalone-html";

const out = "posts/serie-lignes/_kit", PURPLE = "#6B3FA0";
const b64 = (f) => fs.readFileSync(f).toString("base64");
const font = (family, file, w) => `@font-face{font-family:'${family}';font-weight:${w};src:url('data:font/ttf;base64,${b64(`public/fonts/${file}.ttf`)}')}`;
const fonts = [["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700]].map(([n, w]) => font("Inter", `Inter-${n}`, w)).join("")
  + ["Tajawal", "NotoSansArabic"].flatMap((f) => [["Regular", 400], ["Bold", 700]].map(([n, w]) => font(f === "Tajawal" ? "Tajawal" : "Noto Sans Arabic", `${f}-${n}`, w))).join("");

const face = ({ bg, shirt, skin = "#DDA27B", neck = "#C58B66", brow = "#241712", back = "", front = "", collar = "#fff" }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<rect width="400" height="400" fill="${bg}"/>${back}
<path d="M56 400 C66 324 130 298 200 298 C270 298 334 324 344 400Z" fill="${shirt}"/>
<path d="M168 250h64v56c-10 26-54 26-64 0Z" fill="${neck}"/><path d="M160 300L200 356L240 300C224 322 176 322 160 300Z" fill="${collar}"/>
<path d="M122 170C122 108 156 88 200 88C244 88 278 108 278 170C280 236 246 284 200 284C154 284 120 236 122 170Z" fill="${skin}"/>
<g fill="#241712"><ellipse cx="168" cy="192" rx="8" ry="10"/><ellipse cx="232" cy="192" rx="8" ry="10"/></g>
<g stroke="${brow}" stroke-width="8" fill="none" stroke-linecap="round"><path d="M150 168q17-10 34-3"/><path d="M216 165q17-7 34 3"/></g>
<path d="M200 202q-7 24 7 27" stroke="#A96F4C" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M170 244q30 26 60 0q-30 8-60 0Z" fill="#9C4A42"/>${front}</svg>`;
const veil = (c, d) => ({ back: `<path d="M200 40C112 40 82 116 90 214C94 288 70 332 60 370H340C330 332 306 288 310 214C318 116 288 40 200 40Z" fill="${d}"/>`,
  front: `<path fill-rule="evenodd" d="M200 48C120 48 94 118 100 206C104 284 140 326 200 334C260 326 296 284 300 206C306 118 280 48 200 48ZM200 110C250 110 272 146 270 194C268 244 238 280 200 282C162 280 132 244 130 194C128 146 150 110 200 110Z" fill="${c}"/><path d="M118 118C150 78 250 78 282 118" stroke="${d}" stroke-width="5" fill="none"/>` });
const people = {
  hicham: face({ bg: "#F2D9B0", shirt: "#7A2E22", front: '<path d="M118 176C104 96 150 62 206 60C268 58 298 100 282 178C276 150 268 136 252 128C216 140 166 134 146 120C130 136 122 152 118 176Z" fill="#1B1310"/><path d="M166 236q34-16 68 0q-10 6-34 4q-24 2-34-4Z" fill="#241712"/>' }),
  karim: face({ bg: "#CFE3E0", shirt: "#F0EDE4", collar: "#C9C2B2", front: '<path d="M116 186C98 88 142 46 204 48C274 50 304 96 284 188C280 160 274 140 262 122C240 130 224 104 196 108C172 112 150 108 138 122C126 142 120 160 116 186Z" fill="#2A1B14"/>' }),
  sara: face({ bg: "#F6D3C4", shirt: "#23395B", back: '<path d="M200 46C108 46 92 122 96 206C98 274 84 316 92 352H308C316 316 302 274 304 206C308 122 292 46 200 46Z" fill="#33201A"/>', front: '<path d="M122 186C120 118 160 92 214 88C222 112 262 130 278 186C284 110 262 62 200 62C138 62 114 110 122 186Z" fill="#33201A"/>' }),
  zineb: face({ bg: "#DDE7C7", shirt: "#3E4A2E", ...veil("#C8742B", "#A65A1C") }),
  rim: face({ bg: "#CFE0EE", shirt: "#F4F6F7", collar: "#D6DEE3", back: '<circle cx="272" cy="80" r="42" fill="#1E1411"/>', front: '<path d="M120 182C110 104 146 66 202 64C262 64 292 104 280 182C274 138 246 114 200 114C156 114 128 138 120 182Z" fill="#1E1411"/><g fill="none" stroke="#22333B" stroke-width="7"><circle cx="168" cy="193" r="26"/><circle cx="232" cy="193" r="26"/><path d="M194 190h12"/></g>' }),
  samir: face({ bg: "#E7E1F2", shirt: "#2F6B4F", skin: "#C98A62", neck: "#B0734D", front: '<path d="M120 168C112 100 150 70 202 70C256 70 290 100 280 168C274 142 262 126 246 120C216 128 178 126 154 120C136 128 126 144 120 168Z" fill="#15100E"/>' }),
  amine: face({ bg: "#F4E08F", shirt: "#B3261E", skin: "#A86B46", neck: "#8F5836", front: '<path d="M122 158C122 104 158 84 202 84C246 84 278 104 278 158C268 128 244 114 200 114C156 114 132 128 122 158Z" fill="#120D0B"/><path d="M124 200C126 262 160 290 200 290C240 290 274 262 276 200C270 236 256 248 238 240C222 230 178 230 162 240C144 248 130 236 124 200Z" fill="#120D0B" opacity=".9"/><path d="M172 246q28 20 56 0q-28 8-56 0Z" fill="#9C4A42"/>' }),
  khalid: face({ bg: "#E3DCCB", shirt: "#4A4A52", brow: "#6D6763", front: '<path d="M118 190C112 140 122 118 138 112C132 142 132 164 126 192Z" fill="#8B8580"/><path d="M282 190C288 140 278 118 262 112C268 142 268 164 274 192Z" fill="#8B8580"/><path d="M160 238q40-20 80 0q-10 9-40 6q-30 3-40-6Z" fill="#7D7772"/><g fill="none" stroke="#3A2F2A" stroke-width="6"><rect x="140" y="174" width="52" height="38" rx="9"/><rect x="208" y="174" width="52" height="38" rx="9"/><path d="M192 188h16"/></g>' }),
  lina: face({ bg: "#D3E9DD", shirt: "#E2A33A", back: '<g fill="#3B2218"><circle cx="112" cy="150" r="46"/><circle cx="104" cy="214" r="44"/><circle cx="288" cy="150" r="46"/><circle cx="296" cy="214" r="44"/><circle cx="150" cy="88" r="48"/><circle cx="250" cy="88" r="48"/><circle cx="200" cy="72" r="48"/></g>', front: '<g fill="#3B2218"><circle cx="150" cy="112" r="24"/><circle cx="184" cy="100" r="25"/><circle cx="220" cy="100" r="25"/><circle cx="252" cy="114" r="23"/></g>' }),
  adam: face({ bg: "#CDD8F0", shirt: "#5A3E8E", front: '<path d="M112 178C90 84 150 44 214 54C276 48 306 100 286 180C282 150 274 134 262 126C250 134 240 118 226 130C212 114 196 134 180 118C166 134 150 122 138 134C124 146 118 160 112 178Z" fill="#241611"/>' }),
};


const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
const photo = {};
for (const [name, svg] of Object.entries(people)) {
  await page.setContent(`<style>body{margin:0}</style>${svg}`);
  photo[name] = `data:image/png;base64,${(await page.locator("svg").screenshot()).toString("base64")}`;
}
fs.writeFileSync(`${out}/faces.js`, "const FACES = " + JSON.stringify(people) + ";\n");

const cv = (who, name, headline, city, summary, jobs, study, skills, languages, noPhoto) => ({
  language: "fr", direction: "ltr",
  basics: { name, headline, location: city, phone: "+212 6 00 00 00 00", email: `${who}@example.com`, links: [], photoDataUrl: noPhoto ? "" : photo[who] },
  summary,
  experience: jobs.map(([role, company, location, period, bullets], i) => ({ id: `e${i}`, role, company, location, period, bullets })),
  projects: [],
  education: study.map(([degree, school, location, period], i) => ({ id: `d${i}`, degree, school, location, period, details: "" })),
  skills: skills.map(([group, items]) => ({ group, items })),
  languages: languages ?? ["Arabe (langue maternelle)", "Français (courant)", "Anglais (intermédiaire)"],
  certifications: [], targetKeywordsMatched: [], aiChanges: [],
});

const hicham = (headline, summary, a, b, skills) => cv("hicham", "Hicham Naciri", headline, "Fès", summary,
  [["Employé polyvalent", "Hôtel Oued Fès", "Fès", "2022 – 2026", a], ["Agent d’accueil", "Salle Al Andalous", "Fès", "2020 – 2022", b]],
  [["Technicien en gestion", "OFPPT", "Fès", "2018 – 2020"]], skills);
const karim = cv("karim", "Karim Sebti", "Commercial terrain", "Marrakech",
  "Commercial avec quatre ans de terrain : prospection, vente et suivi des clients.",
  [["Commercial", "Atlas Distribution", "Marrakech", "2023 – 2026", ["Visite de 15 commerces par jour", "Prise de commandes et suivi des livraisons", "Présentation des nouveaux produits"]],
   ["Vendeur", "Magasin Guéliz Sport", "Marrakech", "2022 – 2023", ["Conseil des clients et encaissement", "Mise en rayon"]]],
  [["Technicien spécialisé en commerce", "OFPPT", "Marrakech", "2020 – 2022"]],
  [["Vente", ["Prospection", "Négociation", "Suivi client"]], ["Outils", ["Excel", "Word"]]]);
const sara = cv("sara", "Sara Mernissi", "Assistante de direction", "Casablanca",
  "Assistante de direction avec six ans d’expérience : agendas, courrier, réunions et déplacements. À l’aise en arabe, en français et en anglais.",
  [["Assistante de direction", "Groupe Al Bahr", "Casablanca", "2023 – 2026", ["Gestion de l’agenda de deux directeurs", "Organisation des réunions et rédaction des comptes rendus", "Réservation des voyages et suivi des frais", "Classement des contrats et des factures", "Accueil des visiteurs et des fournisseurs"]],
   ["Assistante administrative", "Cabinet Ennakhil", "Casablanca", "2021 – 2023", ["Rédaction du courrier en arabe et en français", "Prise de rendez-vous et accueil téléphonique", "Suivi des dossiers des clients", "Commande des fournitures"]],
   ["Hôtesse d’accueil", "Clinique Anfa Nord", "Casablanca", "2020 – 2021", ["Accueil et orientation des visiteurs", "Saisie des dossiers", "Gestion du standard"]]],
  [["Licence professionnelle en assistanat", "Université Hassan II", "Casablanca", "2019 – 2020"], ["Technicien spécialisé en secrétariat", "OFPPT", "Casablanca", "2017 – 2019"]],
  [["Bureau", ["Agenda", "Comptes rendus", "Classement", "Accueil"]], ["Outils", ["Excel", "Word", "Outlook", "PowerPoint"]]]);
const base = { fs: 11.5, lh: 1.55, eg: 10, sg: 16, mv: 14, mh: 14, lg: 3.5 };
const measure = () => page.evaluate(() => {
  const lines = [], walk = document.createTreeWalker(document.querySelector(".zeta-sheet"), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode.textContent.trim(); if (!text) continue;
    const range = document.createRange(); range.selectNodeContents(walk.currentNode);
    const r = range.getBoundingClientRect();
    if (r.width) lines.push([text, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]);
  }
  return lines;
});
const show = async (doc, template, accent, vars, fixed) => {
  await page.setContent(renderStandaloneResumeHtml({ doc, template, accent, vars, fontFaceCss: fonts }));
  await page.evaluate((f) => { const s = document.querySelector(".zeta-sheet"); if (f) s.style.height = "297mm"; else { s.style.height = "auto"; s.style.minHeight = "0"; } return document.fonts.ready; }, fixed);
};

const reception = hicham("Réceptionniste", "Six ans en hôtellerie et en accueil, à l’aise en français et en anglais.", ["Accueil des clients et remise des clés", "Réponse aux appels et réservations", "Encaissement des séjours"], ["Accueil du public et renseignements"], [["Accueil", ["Réservations", "Téléphone", "Encaissement"]], ["Outils", ["Excel", "Word"]]]);
// The same person and the same facts in the app's three CV languages.
const en = { ...reception, language: "en", basics: { ...reception.basics, headline: "Receptionist", location: "Fez" }, summary: "Six years in hotels and front-desk work, comfortable in French and English.",
  experience: [{ ...reception.experience[0], role: "Hotel assistant", location: "Fez", bullets: ["Welcoming guests and handing over keys", "Answering calls and taking bookings", "Taking payment for stays"] }, { ...reception.experience[1], role: "Front-desk agent", location: "Fez", bullets: ["Welcoming visitors and giving directions"] }],
  education: [{ ...reception.education[0], degree: "Diploma in management", location: "Fez" }], skills: [{ group: "Front desk", items: ["Bookings", "Telephone", "Payments"] }, { group: "Tools", items: ["Excel", "Word"] }], languages: ["Arabic (native)", "French (fluent)", "English (intermediate)"] };
const ar = { ...reception, language: "ar", direction: "rtl", basics: { ...reception.basics, name: "هشام الناصري", headline: "موظف استقبال", location: "فاس" }, summary: "ست سنوات في الفندقة والاستقبال، مع إتقان الفرنسية والإنجليزية.",
  experience: [{ ...reception.experience[0], role: "مستخدم متعدد المهام", company: "فندق واد فاس", location: "فاس", bullets: ["استقبال الزبناء وتسليم المفاتيح", "الرد على المكالمات وتسجيل الحجوزات", "تحصيل أداءات الإقامة"] }, { ...reception.experience[1], role: "عون استقبال", company: "قاعة الأندلس", location: "فاس", bullets: ["استقبال الزوار وإرشادهم"] }],
  education: [{ ...reception.education[0], degree: "تقني في التسيير", school: "OFPPT", location: "فاس" }], skills: [{ group: "الاستقبال", items: ["الحجوزات", "الهاتف", "الأداء"] }, { group: "الأدوات", items: ["Excel", "Word"] }], languages: ["العربية (اللغة الأم)", "الفرنسية (جيد جدا)", "الإنجليزية (متوسط)"] };

const jobs = {
  ...Object.fromEntries(["classic", "modern", "compact", "rabat", "settat", "casablanca", "agadir"].map((t) => [`layout-${t}`, [karim, t, base, true]])),
  "lang-fr": [reception, "agadir", base, true], "lang-en": [en, "agadir", base, true], "lang-ar": [ar, "agadir", base, true],
  "page-long": [sara, "agadir", base, false],
  "page-fit": [sara, "agadir", { fs: 10.2, lh: 1.42, eg: 7.5, sg: 11.5, mv: 11, mh: 13, lg: 2.4 }, true],
};
const boxes = {};
for (const [name, [doc, t, vars, fixed]] of Object.entries(jobs)) {
  await show(doc, t, PURPLE, vars, fixed);
  await page.locator(".zeta-sheet").screenshot({ path: `${out}/${name}.png` });
  boxes[name] = await measure();
  console.log(name, Math.max(...boxes[name].map((b) => b[2] + b[4])));
}
fs.writeFileSync(`${out}/boxes.js`, "const BOXES = " + JSON.stringify(boxes) + ";\n");
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 1500))]);
process.exit();
