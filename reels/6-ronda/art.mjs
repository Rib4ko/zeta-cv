// the deck, the table and what stands on it
import { shoot, svg, blob, defs, K, RED, YEL, BLU, GRN, CARD, f, rng } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const only = process.argv[2] ? process.argv[2].split(",") : null;
const go = (n, fn) => { if (!only || only.includes(n)) fn(); };

// ---------- numbers and letters, cut like wood type: each is a set of polygons on a 0..100 x 0..200 box
export const G = {
  7: ["M2 0H98V46L62 200H20L58 44H22V66H2Z"],
  5: ["M8 0H92V40H40V72Q50 66 62 66Q98 70 98 116V146Q98 200 50 200Q2 200 2 150V134H36V148Q36 166 50 166Q64 166 64 146V120Q64 102 50 102Q40 102 37 112H8Z"],
  3: ["M2 0H96V36L62 72Q98 78 98 124V146Q98 200 50 200Q2 200 2 150V136H36V148Q36 166 50 166Q64 166 64 146V124Q64 102 44 102H28V74L56 38H22V56H2Z"],
};
const num = (n, x, y, s, col, id = "") => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${G[n][0]}" fill="${col}" stroke="${col}" stroke-width="5" stroke-linejoin="round" transform="translate(5 5)"/><path d="${G[n][0]}" fill="${K}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/></g>`;

// ---------- icons, 200 x 200 around 0,0. c = colour layer, l = black layer
const icon = {
  key: () => ({ // an old hotel key, upright
    c: `<circle cx="0" cy="-62" r="54" fill="${YEL}"/><path d="M-13 -14H13V126H-13Z" fill="${YEL}"/><path d="M13 62H52V88H36V96H52V122H13Z" fill="${YEL}"/><path d="M-26 -14H26V8H-26Z" fill="${RED}"/><path d="M0 -116A54 54 0 0 1 0 -8A62 62 0 0 0 0 -116Z" fill="${RED}"/>`,
    l: `<g fill="none" stroke="${K}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><circle cx="0" cy="-62" r="54"/><circle cx="0" cy="-62" r="24" fill="${CARD}"/><path d="M-26 -14H26V8H-26Z"/><path d="M-13 8V118Q-13 128 -3 128H13V122H52V96H36V88H52V62H13V8"/><path d="M-2 22V104" stroke-width="5"/><path d="M-39 -60a39 39 0 0 1 16 -31" stroke-width="5"/><path d="M26 -30l10 8M33 -40l11 7M37 -52l11 5" stroke-width="4.5"/></g>` }),
  box: () => ({
    c: `<path d="M-92 -34L-58 -88H98L70 -34Z" fill="#E08E3A"/><path d="M-92 -34H70V88H-92Z" fill="${YEL}"/><path d="M70 -34L98 -88V30L70 88Z" fill="${RED}"/><path d="M-30 -34L-2 -88H34L8 -34V6L-4 -4L-16 8L-30 -3Z" fill="${GRN}"/>`,
    l: `<g fill="none" stroke="${K}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="M-92 -34L-58 -88H98L70 -34ZM-92 -34H70V88H-92ZM98 -88V30L70 88"/><path d="M-30 -34L-2 -88M8 -34L34 -88M-30 -34V-3L-16 8L-4 -4L8 6V-34" stroke-width="6"/><path d="M-72 66h38M-72 50h24" stroke-width="6"/><path d="M36 74V44M26 54L36 42L46 54" stroke-width="6"/><path d="M78 -32l12 -22M78 -10l12 -22M78 12l12 -22M78 34l12 -22" stroke-width="4.5"/></g>` }),
  tel: () => ({
    c: `<path d="M-62 -60H62V-20H-62Z" fill="${K}"/><path d="M-74 -22Q-60 -34 -46 -34H46Q60 -34 74 -22L104 76Q106 92 90 92H-90Q-106 92 -104 76Z" fill="${RED}"/><path d="M-118 -46Q-112 -96 0 -96Q112 -96 118 -46Q120 -26 98 -24L72 -26Q58 -30 56 -52Q0 -66 -56 -52Q-58 -30 -72 -26L-98 -24Q-120 -26 -118 -46Z" fill="${RED}"/><circle cx="0" cy="26" r="46" fill="${YEL}"/><circle cx="0" cy="26" r="17" fill="${BLU}"/><path d="M62 -28L74 -22L104 76Q106 92 90 92H70Z" fill="${BLU}"/>`,
    l: `<g fill="none" stroke="${K}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="M-74 -22L-104 76Q-106 92 -90 92H90Q106 92 104 76L74 -22"/><path d="M-118 -46Q-112 -96 0 -96Q112 -96 118 -46Q120 -26 98 -24L72 -26Q58 -30 56 -52Q0 -66 -56 -52Q-58 -30 -72 -26L-98 -24Q-120 -26 -118 -46Z"/><circle cx="0" cy="26" r="46"/><circle cx="0" cy="26" r="17" stroke-width="7"/><path d="M-92 -58Q-70 -78 -20 -80" stroke-width="5"/><path d="M-86 74l10 -34M-74 76l8 -26" stroke-width="5"/></g>${Array.from({ length: 9 }, (_, i) => { const a = -1.2 + i * .62; return `<circle cx="${f(Math.cos(a) * 32)}" cy="${f(26 + Math.sin(a) * 32)}" r="6.2" fill="${K}"/>`; }).join("")}` }),
};
const put = (n, x, y, s, r = 0) => { const i = icon[n](); return [`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${i.c}</g>`, `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${i.l}</g>`]; };

// ---------- a card: cream stock, thin double frame with the suit's gaps, corners for the numbers
export const CW = 834, CH = 1276;
const stock = `<rect width="${CW}" height="${CH}" rx="40" fill="${CARD}"/><rect x="2" y="2" width="${CW - 4}" height="${CH - 4}" rx="38" fill="none" stroke="#cdbf9d" stroke-width="4"/>`;
const wear = (s) => { const r = rng(s); let o = ""; for (let i = 0; i < 26; i++) o += `<circle cx="${f(r() * CW)}" cy="${f(r() * CH)}" r="${f(1 + r() * 2.4)}" fill="#b79f6d" opacity=".5"/>`; return o + `<path d="M${CW - 70} 4L${CW - 4} 74" stroke="#cdbf9d" stroke-width="4" opacity=".8"/>`; };
// frame lines run between y 140 and CH-140 at the sides, with n gaps on top and bottom, open at the number corners
const frame = (gaps) => { const l = 26, r = CW - 26, t = 26, b = CH - 26, seg = []; const xs = [150, r - 34], w = xs[1] - xs[0]; const cut = Array.from({ length: gaps }, (_, i) => xs[0] + w * (i + 1) / (gaps + 1));
  const hor = (y, flip) => { let x = xs[0], o = ""; for (const c of [...cut, null]) { const e = c === null ? xs[1] : c - 13; const a = flip ? CW - x : x, z = flip ? CW - e : e; o += `M${f(a)} ${y}H${f(z)}`; x = c === null ? 0 : c + 13; } return o; };
  return `<g fill="none" stroke="${K}" stroke-linecap="butt"><path stroke-width="6" d="${hor(t)}${hor(b, 1)}M${r} ${t + 34}V${b - 176}M${l} ${b - 34}V${t + 176}M${r - 34} ${t}Q${r} ${t} ${r} ${t + 34}M${l + 34} ${b}Q${l} ${b} ${l} ${b - 34}"/></g>`; };
function offer(n, name, ic, col, gaps, spots, fs) {
  const c = [], l = []; for (const s of spots) { const [a, b] = put(ic, ...s); c.push(a); l.push(b); }
  const title = `<text x="166" y="134" font-family="Inter" font-weight="700" font-size="${fs}" fill="${K}" letter-spacing="-1">${name}</text>`;
  const corner = `${num(n, 44, 42, .74, col)}<g transform="rotate(180 ${CW / 2} ${CH / 2})">${num(n, 44, 42, .74, col)}</g>`;
  const wrap = (ico) => svg(CW, CH, `<defs>${defs(1, 4 + n)}</defs>${stock}${wear(n)}${ico ? `<g transform="translate(5 4)" filter="url(#worn)">${c.join("")}</g>` : ""}<g filter="url(#rough)">${ico ? l.join("") : ""}${frame(gaps)}${corner}${title}</g>`);
  shoot("offer-" + n, CW, CH, wrap(true), { scale: 1.5 }); shoot("offer-" + n + "-bare", CW, CH, wrap(false), { scale: 1.5 });
}
export const SPOTS = {
  7: [[212, 340, 1.12], [622, 340, 1.12], [417, 500, 1.12], [212, 680, 1.12], [622, 680, 1.12], [212, 1015, 1.12], [622, 1015, 1.12]],
  5: [[222, 330, 1.42], [600, 330, 1.42], [411, 640, 1.42], [222, 950, 1.42], [600, 950, 1.42]],
  3: [[417, 338, 1.5], [417, 660, 1.5], [417, 982, 1.5]],
};
go("offers", () => {
  offer(7, "Réceptionniste", "key", YEL, 1, SPOTS[7], 80);
  offer(5, "Magasinier", "box", GRN, 2, SPOTS[5], 88);
  offer(3, "Conseiller client", "tel", BLU, 3, SPOTS[3], 74);
  for (const n of ["key", "box", "tel"]) { const [a, b] = put(n, 150, 150, 1); shoot("icon-" + n, 300, 300, svg(300, 300, `<defs>${defs(1, 4)}</defs><g transform="translate(4 3)">${a}</g><g filter="url(#rough)">${b}</g>`), { scale: 2 }); }
});

// ---------- your cards: the real CV printed on the same stock. Page 794 wide at x20,y150, blank foot cropped
function cv(file, n, col, ic, gaps) {
  const corner = n ? `${num(n, 44, 34, .5, col)}<g transform="rotate(180 ${CW / 2} ${CH / 2})">${num(n, 44, 34, .5, col)}</g>` : "";
  const [a, b] = n ? put(ic, CW - 92, 80, .5) : ["", ""]; const [a2, b2] = ["", ""];
  const lines = `<g fill="none" stroke="${K}" stroke-width="5"><path d="M20 150H814V1126H20Z"/>${n ? "" : `<path d="M130 84H704M130 1192H704" stroke-dasharray="${gaps ? "" : "200 14"}" />`}</g>`;
  const blank = n ? `<g fill="none" stroke="${K}" stroke-width="5"><path d="M130 84H656M130 1192H704"/></g>` : `<g fill="none" stroke="#9b8c70" stroke-width="5" stroke-dasharray="13 11"><rect x="40" y="30" width="62" height="102" rx="8"/><rect x="732" y="1144" width="62" height="102" rx="8"/></g>`;
  shoot("cv-" + (n || 0), CW, CH, `<div style="position:relative;width:${CW}px;height:${CH}px"><div style="position:absolute;inset:0">${svg(CW, CH, stock + wear(n + 20))}</div><div style="position:absolute;left:20px;top:150px;width:794px;height:976px;overflow:hidden;background:#fffdf6"><img src="../cv/${file}.png" style="width:794px;mix-blend-mode:multiply"></div><div style="position:absolute;inset:0">${svg(CW, CH, `<defs>${defs(1, 3 + n)}</defs><g transform="translate(3 2)">${a}${a2}</g><g filter="url(#rough)">${lines}${blank}${corner}${b}${b2}</g>`)}</div></div>`, { scale: 2.6 });
}
go("cv", () => { cv("ronda-same", 0); cv("ronda-reception", 7, YEL, "key", 1); cv("ronda-stock", 5, GRN, "box", 2); cv("ronda-client", 3, BLU, "tel", 3); });

// ---------- table: world x -500..1300, y -200..2200
go("table", () => {
  const W = 1800, H = 2400, r = rng(77); let fl = "", sc = "", floor = "";
  for (let i = 0; i < 2600; i++) { const x = 470 + r() * 1330, y = r() * H, a = r() * 6.28, l = 3 + r() * 9; fl += `<path d="M${f(x)} ${f(y)}l${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}" stroke="${r() > .5 ? "#a33d26" : "#c25a40"}" stroke-width="${f(2 + r() * 3)}"/>`; }
  for (let i = 0; i < 46; i++) { const x = 500 + r() * 1200, y = r() * H, a = r() * 6.28, l = 20 + r() * 130; sc += `<path d="M${f(x)} ${f(y)}q${f(Math.cos(a) * l * .5 + 8)} ${f(Math.sin(a) * l * .5)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}" stroke="${r() > .4 ? "#d98a6c" : "#8a321f"}" stroke-width="${f(1.4 + r() * 1.6)}" opacity=".75"/>`; }
  for (let i = 0; i < 900; i++) { const x = r() * 440, y = r() * H, s = 4 + r() * 13; floor += `<path d="M${f(x)} ${f(y)}l${f(s)} ${f(r() * 8 - 4)}l${f(r() * 6 - 8)} ${f(s * .8)}Z" fill="${["#8d8472", "#4a4238", "#a59a83", "#6a3b2c"][Math.floor(r() * 4)]}"/>`; }
  const ring = (x, y, R, o, da, ro) => `<g transform="translate(${x} ${y}) rotate(${ro})" fill="none" stroke="#7d2c1a" opacity="${o}"><circle r="${R}" stroke-width="9" stroke-dasharray="${da}"/><circle r="${R - 13}" stroke-width="3" stroke-dasharray="${da}" stroke-dashoffset="60"/></g>`;
  const body = `<defs>${defs(1.6, 12)}<filter id="patch"><feTurbulence type="fractalNoise" baseFrequency="0.0035 0.005" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 .86 0 0 0 0 .47 0 0 0 0 .33 0 0 0 5 -2.7"/></filter><filter id="spl"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .93 0 0 0 0 .62 0 0 0 0 .48 0 0 0 9 -6.1"/></filter></defs>
  <rect width="${W}" height="${H}" fill="#5d5345"/>${floor}<rect x="330" width="150" height="${H}" fill="#1d1614" opacity=".45"/>
  <rect x="470" width="${W}" height="${H}" fill="#B5452F"/><g fill="none" stroke-linecap="round">${fl}</g><svg x="498" width="1302" height="${H}"><rect width="1302" height="${H}" filter="url(#patch)" opacity=".2"/><rect width="1302" height="${H}" filter="url(#spl)" opacity=".3"/></svg><g fill="none" stroke-linecap="round">${sc}</g>
  <g filter="url(#rough)">${ring(1240, 1010, 92, .55, "330 60 120 40", 20)}${ring(1290, 960, 92, .3, "200 190", 200)}${ring(620, 1500, 88, .4, "270 120 90 30", 80)}
  <path d="M1395 1330q26 -6 46 8q-8 22 -30 16q-20 -4 -16 -24Z" fill="#3a1a10"/><path d="M1388 1326q34 -12 60 10" stroke="#e0a07e" stroke-width="4" fill="none"/>
  <path d="M452 0H498V${H}H452Z" fill="#c9c8c0"/><path d="M462 0V${H}" stroke="#f3f1e6" stroke-width="7"/><path d="M490 0V${H}" stroke="#85847d" stroke-width="10"/><path d="M452 0V${H}M498 0V${H}" stroke="${K}" stroke-width="7" fill="none"/>
  <path d="M498 905l26 14l-8 26l20 30l-14 34l-24 10Z" fill="#caa273" stroke="${K}" stroke-width="5"/><path d="M498 1700l18 12l6 40l-24 16Z" fill="#caa273" stroke="${K}" stroke-width="5"/><path d="M498 380l14 20l-4 34l-10 8Z" fill="#caa273" stroke="${K}" stroke-width="5"/>
  ${[250, 760, 1260, 1830, 2250].map((y) => `<circle cx="475" cy="${y}" r="9" fill="#9b9a92" stroke="${K}" stroke-width="4"/><path d="M469 ${y + 3}l12 -6" stroke="${K}" stroke-width="3"/>`).join("")}<path d="M455 1090q14 22 2 60M494 1420l-14 30M456 1980l16 26" stroke="${K}" stroke-width="4" fill="none"/></g>`;
  shoot("table", W, H, svg(W, H, body), { scale: 1.45, jpg: true });
});

// ---------- mint tea seen from above, saucer of seeds, single seeds
const seed = (x, y, a, s = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${s})"><path d="M0 -26Q15 -4 9 17Q0 27 -9 17Q-15 -4 0 -26Z" fill="${CARD}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M0 -19Q3 0 0 20M-6 -8Q-8 6 -4 17M6 -8Q8 6 4 17" stroke="${K}" stroke-width="4" fill="none"/></g>`;
go("props", () => {
  const leaf = (x, y, a, s, c = GRN) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 50C-40 30 -40 -20 0 -56C40 -20 40 30 0 50Z" fill="${c}" stroke="${K}" stroke-width="8" stroke-linejoin="round"/><path d="M0 46V-40M0 26L-20 8M0 26L20 8M0 2L-20 -16M0 2L20 -16" stroke="${K}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  const flutes = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.283; return `M${f(Math.cos(a) * 128)} ${f(Math.sin(a) * 128)}L${f(Math.cos(a) * 146)} ${f(Math.sin(a) * 146)}`; }).join("");
  shoot("glass", 360, 360, svg(360, 360, `<defs>${defs(.8, 9)}</defs><g filter="url(#rough)"><circle r="150" fill="#d9e4d2" stroke="${K}" stroke-width="13"/><path d="${flutes}" stroke="${K}" stroke-width="5"/><circle r="124" fill="${YEL}" stroke="${K}" stroke-width="9"/><circle r="108" fill="#C98A1E" stroke="${K}" stroke-width="6"/><clipPath id="t"><circle r="106"/></clipPath><g clip-path="url(#t)"><path d="M-120 60Q0 130 120 20V140H-120Z" fill="#A66A14"/>${leaf(-34, 34, -52, .95, "#25734a")}${leaf(40, 24, 38, 1)}${leaf(2, -38, 8, .82)}</g>${[[-70, -44, 12], [-52, -62, 8], [-82, -22, 7], [62, -58, 9], [76, -42, 6], [-14, 84, 9], [4, 90, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3dc9c" stroke="${K}" stroke-width="4"/>`).join("")}<path d="M-138 -20A140 140 0 0 1 -60 -126" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/></g>`, "-180 -180 360 360"), { scale: 1.6 });
  const r = rng(5); let sd = ""; for (let i = 0; i < 74; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 118; sd += seed(Math.cos(a) * d, Math.sin(a) * d, r() * 360, 1.05); }
  shoot("saucer", 480, 480, svg(480, 480, `<defs>${defs(1.2, 9)}</defs><g filter="url(#rough)"><circle r="206" fill="${CARD}" stroke="${K}" stroke-width="13"/><circle r="184" fill="none" stroke="${BLU}" stroke-width="14"/><circle r="166" fill="none" stroke="${BLU}" stroke-width="4"/><circle r="142" fill="#e7dbbd" stroke="${K}" stroke-width="7"/>${sd}</g>`, "-240 -240 480 480"), { scale: 1.5 });
  shoot("seed", 60, 80, svg(60, 80, `<g transform="translate(30 40)">${seed(0, 0, 0, 1.1)}</g>`), { scale: 2.5 });
});

// ---------- MISSA! cut from the same wood type, yellow with a red side and an inline
const LT = {
  M: [132, "M0 0H42L66 80L90 0H132V200H95V88L75 154H57L37 88V200H0Z", "M18 16V184M114 16V184"],
  I: [64, "M0 0H64V28H51V172H64V200H0V172H13V28H0Z", "M32 14V186"],
  S: [100, "M98 64H64V52Q64 34 50 34Q36 34 36 50V58Q36 70 52 78L74 90Q98 104 98 132V148Q98 200 50 200Q2 200 2 148V134H36V148Q36 166 50 166Q64 166 64 148V138Q64 122 48 114L26 102Q2 88 2 60V50Q2 0 50 0Q98 0 98 50Z", "M81 52Q80 17 50 17Q19 17 19 52Q18 82 42 94L62 105Q81 116 81 142Q81 183 50 183Q19 183 19 146"],
  A: [114, "M34 0H80L114 200H77L72 162H42L37 200H0ZM46 130H68L57 58Z", "M44 14L16 186M70 14L98 186"],
  X: [46, "M0 0H46L37 136H9ZM4 156H42V200H4Z", "M23 14V120"],
};
go("missa", () => { const sx = 1.36, sy = 3.05; for (const [k, [w, d, inl]] of Object.entries(LT)) { const W = Math.ceil(w * sx + 90), H = Math.ceil(200 * sy + 100), t = `translate(36 34) scale(${sx} ${sy})`, v = 'vector-effect="non-scaling-stroke"'; let side = ""; for (let i = 16; i >= 1; i--) side += `<path d="${d}" transform="translate(${1.2 * i} ${1.35 * i}) ${t}" fill="${K}" stroke="${K}" stroke-width="22" stroke-linejoin="round" ${v}/>`; let red = ""; for (let i = 14; i >= 1; i--) red += `<path d="${d}" transform="translate(${1.2 * i} ${1.35 * i}) ${t}" fill="${RED}" fill-rule="evenodd"/>`;
  shoot("m-" + k, W, H, svg(W, H, `<defs>${defs(1, 7)}</defs><g filter="url(#rough)">${side}${red}<path d="${d}" transform="${t}" fill="${K}" stroke="${K}" stroke-width="9" stroke-linejoin="round" ${v} fill-rule="evenodd"/><path d="${d}" transform="${t}" fill="#E8A01F" fill-rule="evenodd"/></g><g transform="translate(-3 -2)"><path filter="url(#worn)" d="${d}" transform="${t}" fill="${YEL}" fill-rule="evenodd"/></g><g filter="url(#rough)"><path d="${inl}" transform="${t}" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round" ${v}/></g>`), { scale: 1.5 }); console.log(k, W, H); } });

// ---------- the back of the deck: tiny CV lines, head to foot, and a label
go("back", () => {
  const mot = (x, y, up) => `<g transform="translate(${x} ${y}) rotate(${up ? 0 : 180})"><circle cx="-24" cy="-27" r="9"/><path d="M-8 -32H33M-8 -21H18M-33 -6H33M-33 7H20M-33 20H33M-33 33H6" fill="none" stroke="${CARD}" stroke-width="6"/></g>`;
  const pat = (W, H, sx, sy) => { let m = "", l = ""; for (let r = 0; r * sy < H + sy; r++) for (let c = -1; c * sx < W + sx; c++) m += mot(c * sx + (r % 2 ? sx / 2 : 0) + sx / 2, r * sy + sy / 2, (r + c) % 2 === 0); return m; };
  const plain = (W, H, lab, name, sc, bleed) => shoot(name, W, H, svg(W, H, `<defs>${defs(1, 6)}</defs><rect width="${W}" height="${H}" rx="${bleed ? 60 : 40}" fill="${CARD}"/><clipPath id="i"><rect x="${bleed}" y="${bleed}" width="${W - 2 * bleed}" height="${H - 2 * bleed}" rx="26"/></clipPath><g filter="url(#worn)"><g clip-path="url(#i)"><rect width="${W}" height="${H}" fill="${BLU}"/><g fill="${CARD}">${pat(W, H, 108, 98)}</g></g></g><g filter="url(#rough)"><rect x="${bleed}" y="${bleed}" width="${W - 2 * bleed}" height="${H - 2 * bleed}" rx="26" fill="none" stroke="${K}" stroke-width="8"/>${lab}</g>`), { scale: sc });
  plain(834, 1276, "", "back-small", 1, 34);
  // full-frame back: 1200 x 2040, the label is 880 x 1130 at the middle of the safe zone
  const lx = 160, ly = 270, lw = 880, lh = 1140;
  const lab = `<rect x="${lx + 10}" y="${ly + 12}" width="${lw}" height="${lh}" rx="46" fill="${K}"/><rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="46" fill="${CARD}" stroke="${K}" stroke-width="12"/><path d="M${lx + 80} ${ly + 32}H${lx + 270}M${lx + 296} ${ly + 32}H${lx + lw - 296}M${lx + lw - 270} ${ly + 32}H${lx + lw - 80}M${lx + 80} ${ly + lh - 32}H${lx + 270}M${lx + 296} ${ly + lh - 32}H${lx + lw - 296}M${lx + lw - 270} ${ly + lh - 32}H${lx + lw - 80}M${lx + 32} ${ly + 80}V${ly + lh - 80}M${lx + lw - 32} ${ly + 80}V${ly + lh - 80}" stroke="${RED}" stroke-width="9" fill="none"/>${[[lx + 48, ly + 48], [lx + lw - 48, ly + 48], [lx + 48, ly + lh - 48], [lx + lw - 48, ly + lh - 48]].map(([x, y]) => `<path d="M${x} ${y - 24}L${x + 24} ${y}L${x} ${y + 24}L${x - 24} ${y}Z" fill="${YEL}" stroke="${K}" stroke-width="6"/>`).join("")}`;
  plain(1200, 2040, lab, "back-full", 1.3, 0);
});
