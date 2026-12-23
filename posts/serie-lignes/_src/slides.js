// Ten posts, one identity: everything is drawn with the bar of the Zeta CV logo (a CV line with round ends).
const C = { y: "#FFC727", v: "#BFA6F5", p: "#6B3FA0", k: "#1C1822", r: "#EE3A1F", w: "#fff" };
const bar = (x, y, w, h, f, rot = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}" ${rot ? `transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"` : ""} ${more}/>`;
const svg = (s, z = 1) => `<svg class="art" width="1080" height="1350" viewBox="0 0 1080 1350" style="z-index:${z}">${s}</svg>`;
const T = (x, y, s, size, f, more = "") => `<text x="${x}" y="${y}" font-family="Rubik" font-weight="700" font-size="${size}" fill="${f}" letter-spacing="${-size * .02}" ${more}>${s}</text>`;
const slide = (name, bg, title, body, act) => {
  const s = document.createElement("section"); s.className = `slide ${bg}`; s.dataset.name = name;
  s.innerHTML = `${title ? `<h1>${title}</h1>` : ""}${body}<svg class="logo" style="z-index:9" viewBox="0 -1.34 516.26 102.89"><path fill="${bg === "k" ? C.w : C.k}" d="${LOGO_PATH}"/></svg><div class="act" style="z-index:9">${act}</div>`;
  document.body.append(s);
  // Each headline line starts at the same place to the eye, whatever its first letter.
  const h = s.querySelector("h1"); if (!h) return;
  h.innerHTML = h.innerHTML.split("<br>").map((l) => `<span class="l">${l}</span>`).join("");
  document.fonts.load("700 112px Rubik").then(() => { const c = document.createElement("canvas").getContext("2d"); c.font = "700 112px Rubik"; h.querySelectorAll(".l").forEach((l) => { l.style.marginLeft = `${64 + c.measureText(l.textContent).actualBoundingBoxLeft}px`; }); });
};
const THREAD = { a: 679, b: 1131 };
// A piece of a real CV or screen: file, crop in its own CSS pixels, place and scale on the post.
const crop = (file, own, x, y, w, h, cx, cy, k, css = "") => `<div style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:#fff url(${file}) ${-cx * k}px ${-cy * k}px / ${own * k}px auto no-repeat;${css}"></div>`;
const face = (who, x, y, s, r = s / 2, fix = (a) => a) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 400 400"><clipPath id="c${who}${x | 0}"><rect width="400" height="400" rx="${r / s * 400}"/></clipPath><g clip-path="url(#c${who}${x | 0})">${fix(FACES[who]).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></svg>`;

/* 1. Word */
{
  const px = 176, py = 446, pw = 728, P = [
    // still hanging on the page
    [205, 505, 300, 30, C.p, 0], [205, 560, 210, 18, C.k, 3], [212, 610, 330, 18, C.k, 9], [250, 690, 380, 18, C.k, -13], [640, 742, 220, 18, C.k, 38], [330, 792, 200, 26, C.p, 24],
    // in the air
    [90, 838, 250, 18, C.k, -52], [560, 850, 330, 18, C.k, 17], [820, 880, 210, 18, C.k, -64], [240, 912, 340, 18, C.k, 33], [470, 948, 260, 26, C.p, -38],
    // on the heap
    [170, 968, 240, 18, C.k, -41], [640, 948, 250, 18, C.k, 29], [30, 1040, 260, 20, C.k, -8], [760, 1044, 300, 20, C.p, 9], [420, 1088, 300, 20, C.k, -12], [180, 1108, 260, 20, C.k, 19], [700, 1130, 300, 20, C.k, 7], [500, 1140, 260, 20, C.k, -6],
    [20, 1010, 300, 20, C.k, 24], [690, 1000, 330, 20, C.k, -21], [330, 1032, 380, 20, C.k, 11], [120, 1072, 330, 20, C.k, -17], [560, 1062, 400, 20, C.k, 14], [850, 1080, 240, 28, C.p, -33], [-40, 1098, 300, 20, C.k, 6],
    [250, 1120, 420, 20, C.k, 5], [620, 1122, 340, 20, C.k, -9], [40, 1150, 380, 28, C.p, -5], [430, 1160, 420, 20, C.k, -3], [800, 1158, 330, 20, C.k, 4], [-30, 1184, 420, 20, C.k, 1], [400, 1190, 330, 28, C.p, 2], [740, 1188, 380, 20, C.k, -1]];
  slide("word", "y", `J’ai bougé<br>la photo<br>de <span style="color:${C.r}">1 mm.</span>`, svg(`
    <rect x="${px}" y="${py}" width="${pw}" height="752" fill="#fff"/>
    <rect x="676" y="500" width="196" height="196" rx="24" fill="none" stroke="${C.k}" stroke-width="4" stroke-dasharray="4 13" stroke-linecap="round"/>
    ${face("khalid", 690, 508, 196, 24)}
    <path d="M905 604h62m-20-20l22 20l-22 20" fill="none" stroke="${C.r}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    ${P.map((b) => bar(...b)).join("")}`), "Ici, rien ne bouge.");
}

/* 2. The red thread between the offer and the CV */
{
  const app = "../../../reels/_shared/app/hicham-job.png", k = 952 / 358, top = 326, cv = 868;
  slide("offre", "v", `Colle l’offre.<br>Ton CV répond.`,
    crop(app, 390, 64, top, 952, 502, 16, 304, k, "border-radius:44px;") +
    crop("../_kit/lang-fr.png", 794, 64, cv, 952, 338, 36, 331, 2.45, "border-radius:44px;") + svg(`
    <path d="M238 ${THREAD.a}H930C1064 ${THREAD.a} 1064 ${THREAD.b} 930 ${THREAD.b}H142" fill="none" stroke="${C.r}" stroke-width="10" stroke-linecap="round"/>
    <g transform="translate(142 ${THREAD.b}) rotate(-9)"><path d="M10 0C-6 -15 -34 -13 -118 0C-34 13 -6 15 10 0Z" fill="${C.k}"/><path d="M-26 0h22" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`, 3), "Lien en bio");
}

/* 3. Send me your CV now */
{
  const reply = (y, n, t, w) => `${bar(1016 - w, y, w, 116, C.v)}<circle cx="${1016 - w + 58}" cy="${y + 58}" r="42" fill="${C.k}"/>${T(1016 - w + 58, y + 76, n, 52, C.v, 'text-anchor="middle"')}${T(1016 - w + 122, y + 76, t, 54, C.k)}`;
  slide("sift", "k", "", svg(`
    ${face("zineb", 64, 60, 124)}${T(214, 112, "Khti", 50, C.w)}${T(214, 162, "22:47", 36, C.v)}
    <path d="M64 218h852a80 80 0 0 1 80 80v376a80 80 0 0 1-80 80H144a80 80 0 0 1-80-80Z" fill="#fff"/>
    ${T(112, 378, "Sift liya", 168, C.k)}${T(112, 536, "CV dyalk", 168, C.k)}${T(112, 694, "daba.", 168, C.r)}
    ${reply(796, 1, "Hahowa.", 388)}${reply(930, 2, "5 min, kan9elleb 3lih…", 782)}${reply(1064, 3, "Ghedda, nchallah.", 646)}`), "1, 2 wla 3 ?");
}

/* 4. The cyber café is closed */
{
  let r = ""; for (let i = 0; i < 14; i++) r += bar(92, 486 + i * 50, 896, 36, i % 2 ? "#4B2C74" : C.p);
  slide("cyber", "y", `L’cyber msdoud ?<br>Machi mochkil.`, svg(`
    <path d="M64 1206V366a30 30 0 0 1 30-30h892a30 30 0 0 1 30 30v840Z" fill="${C.k}"/>
    ${bar(92, 362, 896, 100, C.w)}${T(150, 434, "CYBER", 72, C.k, 'style="letter-spacing:.22em"')}<circle cx="930" cy="412" r="30" fill="${C.r}"/>
    ${r}
    <g transform="rotate(-5 300 750)"><rect x="140" y="622" width="326" height="216" rx="10" fill="#fff"/><rect x="258" y="600" width="90" height="42" rx="4" fill="${C.y}" opacity=".95"/>${T(172, 714, "Raje3", 68, C.k)}${T(172, 792, "f 5 min.", 68, C.k)}</g>
    <g transform="translate(0 -22)"><path d="M250 1056v-34a44 44 0 0 1 88 0v34" fill="none" stroke="${C.w}" stroke-width="20"/><rect x="222" y="1050" width="144" height="112" rx="26" fill="${C.y}"/><circle cx="294" cy="1096" r="15" fill="${C.k}"/><rect x="287" y="1098" width="14" height="36" rx="7" fill="${C.k}"/></g>`) +
    `<div style="left:0;top:0;width:1080px;height:1206px;overflow:hidden;z-index:3"><div style="position:absolute;left:512px;top:500px;width:478px;height:1000px;border-radius:78px;background:${C.k};padding:20px;transform:rotate(4deg);box-shadow:0 0 0 10px ${C.y}"><div style="width:438px;height:948px;border-radius:58px;background:#fff url(../../../reels/_shared/app/new-start.png) top/100% auto no-repeat"></div></div></div>`, "Kolchi f tilifoune.");
}

/* 5. Five mistakes */
{
  const L = (y, t, size = 47, w = 600) => `<text x="128" y="${y}" font-family="Inter" font-weight="${w}" font-size="${size}" fill="${C.k}" letter-spacing="-.8">${t}</text>`;
  slide("fautes", "v", `5 fautes.<br>Chhal l9iti ?`, svg(`
    <rect x="64" y="342" width="952" height="738" rx="44" fill="#fff"/>
    ${L(442, "Omar Tazi", 70, 700)}${L(500, "Vendeur", 44)}${bar(128, 534, 824, 8, C.v)}
    ${L(616, "Je suis ponctuelle, serieux et motivé.", 45, 500)}
    ${L(708, "J’ai travailler deux ans dans une", 45, 500)}${L(766, "boutique de sport.", 45, 500)}
    ${L(858, "Je gère la caise, le stock et l’accueil", 45, 500)}${L(916, "des clients.", 45, 500)}
    ${L(1008, "Disponible immédiatemment.", 45, 500)}
    ${[0, 1, 2, 3, 4].map((i) => `${bar(64 + i * 194, 1110, 176, 70, C.r)}${T(64 + i * 194 + 88, 1163, "?", 52, C.w, 'text-anchor="middle"')}`).join("")}`), "Kteb chhal f commentaire");
}

/* 6. One switch */
{
  const w = 440, h = w * 1123 / 794, full = w * 1246 / 794, y = 330;
  slide("bouton", "k", `Ça dépasse ?<br>Un bouton.`,
    `<div style="left:64px;top:${y}px;width:${w}px;height:${full}px;background:#fff url(../_kit/page-long.png) top/100% auto no-repeat"></div>
     <div style="left:64px;top:${y + h}px;width:${w}px;height:${full - h}px;background:${C.r};mix-blend-mode:multiply;opacity:.55"></div>
     <div style="left:576px;top:${y}px;width:${w}px;height:${h}px;background:#fff url(../_kit/page-fit.png) top/100% auto no-repeat"></div>` +
    svg(`${bar(30, y + h - 8, 508, 16, C.r)}${bar(64, 1046, 952, 156, C.y)}<circle cx="938" cy="1124" r="62" fill="${C.w}"/>${T(124, 1148, "Tenir sur une page", 72, C.k)}`, 3), "Lien en bio");
}

/* 7. The CV that lies */
{
  const noNose = (s) => s.replace(/<path d="M200 202[^>]*\/>/, "").replace(/<g fill="#241712"><ellipse[^]*?<\/g>/, `<g fill="#fff"><ellipse cx="166" cy="186" rx="19" ry="21"/><ellipse cx="236" cy="186" rx="19" ry="21"/></g><g fill="#241712"><circle cx="175" cy="193" r="10"/><circle cx="244" cy="193" r="10"/></g>`).replace(/<path d="M170 244[^>]*\/>/, `<path d="M172 256q16-13 32 0t30-2" stroke="#8A3D36" stroke-width="7" fill="none" stroke-linecap="round"/>`);
  slide("nez", "y", `CV li kaykdeb,<br>nifo kaytwal.`, svg(`
    <rect x="64" y="342" width="860" height="1100" rx="44" fill="#fff"/><path d="M64 386a44 44 0 0 1 44-44h772a44 44 0 0 1 44 44v340H64Z" fill="${C.p}"/>
    <circle cx="330" cy="684" r="246" fill="#fff"/>${face("karim", 98, 452, 464, 232, noNose)}
    ${bar(330, 652, 900, 124, C.r)}${T(424, 742, "« Directeur »", 84, C.w)}
    ${bar(620, 440, 240, 34, C.w)}${bar(620, 500, 170, 20, C.v)}
    ${T(124, 1036, "Stage, 2 semaines", 60, C.p)}${bar(128, 1080, 730, 20, C.k)}${bar(128, 1124, 640, 20, C.k)}${bar(128, 1168, 700, 20, C.k)}
    <rect x="0" y="1214" width="1080" height="136" fill="${C.y}"/>`), "On part de ton vrai parcours.");
}

/* 8. Seven layouts */
{
  const N = ["classic", "modern", "compact", "rabat", "settat", "casablanca", "agadir"], w = 306, h = w * 1123 / 794;
  const at = [[64, 322], [279, 322], [494, 322], [710, 322], [64, 772], [387, 772], [710, 772]];
  slide("sept", "v", `Chmen ra9m<br>3jbek ?`, N.map((n, i) => `<div style="left:${at[i][0]}px;top:${at[i][1]}px;width:${w}px;height:${h}px;background:#fff url(../_kit/layout-${n}.png) top/100% auto;box-shadow:-12px 0 0 ${C.v};z-index:${i + 1}"></div>`).join("") +
    svg(at.map(([x, y], i) => `<circle cx="${x + 56}" cy="${y + h - 56}" r="44" fill="${C.k}"/>${T(x + 56, y + h - 37, i + 1, 54, C.y, 'text-anchor="middle"')}`).join(""), 8), "Kteb ra9m f commentaire");
}

/* 9. Three languages */
{
  const strip = (l, y, side) => { const h = 268, k = h / 202, r = `${h / 2}px`; return `<div style="${side}:64px;top:${y}px;width:1016px;height:${h}px;border-radius:${side === "left" ? `${r} 0 0 ${r}` : `0 ${r} ${r} 0`};background:url(../_kit/lang-${l}.png) ${side === "left" ? "0" : `${1016 - 794 * k}px`} 0 / ${794 * k}px auto no-repeat"></div>`; };
  slide("langues", "k", `Un parcours,<br>trois langues.`, strip("fr", 336, "left") + strip("ar", 628, "right") + strip("en", 920, "left"), "Lien en bio");
}

/* 10. The Z is a checklist */
{
  const u = 8.55, x0 = (1080 - 88 * u) / 2, y0 = 326, h = 14 * u, items = [[0, 88, "Le poste de l’offre, en titre"], [47, 37, "Bon numéro"], [25.5, 37, "Vrai e-mail"], [4, 37, "Une page"], [0, 88, "PDF, pas Word"]];
  slide("cinq", "y", `5 lignes à vérifier<br>avant d’envoyer.`, svg(items.map(([x, w, t], i) => { const X = x0 + x * u, Y = y0 + i * 21.5 * u;
    return bar(X, Y, w * u, h, C.k) + T(X + (w > 50 ? 50 : w * u / 2), Y + h / 2 + 16, t, 46, C.w, w > 50 ? "" : 'text-anchor="middle"'); }).join("") +
    `<path d="M${x0 + 88 * u - 74} ${y0 + 54}l32 34l86-108" fill="none" stroke="${C.r}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>`), "Enregistre-le.");
}
