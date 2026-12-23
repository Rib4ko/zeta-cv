import { shoot, svg, blob, taper, defs, K, YEL, BLU, GRN, RED, CARD, f, rng } from "./lib.mjs";
const OW = 7; // half outline
const rot = (p, a, o = [0, 0]) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c, p[2]]; };
// a finger from a knuckle, straight or bent sideways
function finger(k, deg, len, r, bend = 0) { const a = (deg - 90) * Math.PI / 180, b = a + bend * Math.PI / 180;
  const p1 = [k[0] + Math.cos(a) * len * .46, k[1] + Math.sin(a) * len * .46], p2 = [p1[0] + Math.cos(b) * len * .27, p1[1] + Math.sin(b) * len * .27], p3 = [p2[0] + Math.cos(b * 1) * len * .2, p2[1] + Math.sin(b) * len * .2];
  return { pts: [[k[0] - Math.cos(a) * 40, k[1] - Math.sin(a) * 40, r], [k[0], k[1], r * 1.02], [k[0] + Math.cos(a) * len * .24, k[1] + Math.sin(a) * len * .24, r * .92], [...p1, r * 1.0], [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, r * .88], [...p2, r * .9], [...p3, r * .76]], a, b, p1, p2, p3, r }; }
const knuck = { i: [-78, -222], m: [-24, -240], r: [30, -230], p: [78, -200] };
function hand(name, { pose, skin, dark, nail, sleeve, light, hair, watch, flip, up }) {
  let id = 0; const parts = [], lines = [];
  const L = light; // offset of the lit part
  const part = (d, o = {}) => { const c = "c" + id++; return `<path d="${d}" fill="${K}" stroke="${K}" stroke-width="${OW * 2}" stroke-linejoin="round"/><clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})"><path d="${d}" fill="${dark}"/><path d="${d}" fill="${o.fill || skin}" transform="translate(${L[0]} ${L[1]})"/></g>`; };
  const nailAt = (F, s = 1) => { const [x, y] = F.p3, a = F.b * 180 / Math.PI + 90; const w = F.r * .98 * s, h = F.r * 1.2 * s; return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M${-w / 2} ${h * .42}C${-w / 2 - 1} ${-h * .5} ${-w * .3} ${-h * .62} 0 ${-h * .62}C${w * .3} ${-h * .62} ${w / 2 + 1} ${-h * .5} ${w / 2} ${h * .42}Q0 ${h * .62} ${-w / 2} ${h * .42}Z" fill="${nail}" stroke="${K}" stroke-width="4.5"/></g>`; };
  const joint = (F, p, k = 1) => { const a = F.b * 180 / Math.PI + 90, r = F.r; return `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a)})" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"><path d="M${-r * .5} -5Q0 ${-12 * k} ${r * .5} -4"/><path d="M${-r * .36} 6Q0 ${1} ${r * .4} 7"/></g>`; };
  // palm
  const palm = blob([[-60, 40], [-66, -20], [-86, -90], [-108, -160], [-112, -214], [-80, -250], [-24, -268], [32, -258], [84, -230], [112, -190], [108, -120], [84, -50], [64, 0], [62, 40]]);
  const stub = (k, deg, r, len = 34) => { const a = (deg - 90) * Math.PI / 180; const t = [k[0] + Math.cos(a) * len, k[1] + Math.sin(a) * len]; return { d: taper([[k[0] - Math.cos(a) * 40, k[1] - Math.sin(a) * 40, r], [k[0], k[1], r * 1.04], [...t, r * .96]], .62), t, a, r }; };
  let out = "", over = "", palmLines = "";
  const thumbOut = { pts: [[-14, -54, 34], [-50, -84, 44], [-92, -130, 44], [-136, -190, 35], [-160, -236, 35], [-172, -286, 27]], p3: [-172, -288], b: -103 * Math.PI / 180, r: 33 };
  const kn = (p, w = 20) => `<path d="M${p[0] - w} ${p[1] + 22}q${w} -14 ${w * 2} 2" />`;
  if (pose === "flat") {
    const q = (n, l, r) => up === n ? [l * .8, r * 1.1] : [l, r]; const F = [finger(knuck.p, 19, ...q("p", 158, 27), -3), finger(knuck.i, -9, ...q("i", 206, 33), 3), finger(knuck.r, 7, ...q("r", 216, 32), -2), finger(knuck.m, -1, ...q("m", 232, 34), 0)];
    out += part(taper(thumbOut.pts));
    out += part(palm);
    for (const x of F) out += part(taper(x.pts));
    over = F.map((x) => nailAt(x) + joint(x, x.p1) + joint(x, x.p2, .6)).join("") + nailAt(thumbOut) + joint(thumbOut, [-140, -200]);
    palmLines = kn(knuck.i) + kn(knuck.m) + kn(knuck.r) + kn(knuck.p, 16) + `<path d="M-68 -160Q-62 -120 -50 -92M-18 -176Q-16 -140 -14 -112M34 -168Q28 -130 22 -104"/><path d="M-98 -196Q-92 -150 -76 -118"/>`;
  } else {
    // pointing: index long (or curled for the flick), the other three folded under
    const st = [stub(knuck.p, 14, 32, 22), stub(knuck.r, 6, 36, 30), stub(knuck.m, 0, 37, 34)];
    const th = pose === "curl" ? { pts: [[-14, -54, 34], [-50, -84, 44], [-98, -140, 43], [-128, -214, 35], [-112, -272, 33], [-86, -312, 27]], p3: [-84, -314], b: -58 * Math.PI / 180, r: 32 } : { pts: [[-14, -54, 34], [-50, -84, 44], [-104, -136, 43], [-140, -206, 35], [-140, -256, 34], [-118, -296, 27]], p3: [-117, -298], b: -64 * Math.PI / 180, r: 32 };
    if (pose === "press") { // huge thumb, seen from above, for the phone
    }
    const I = pose === "curl" ? stub(knuck.i, -6, 38, 62) : finger(knuck.i, -3, 236, 35, 2);
    if (pose !== "curl") out += part(taper(th.pts));
    out += part(palm);
    for (const s of st) out += part(s.d);
    out += part(I.d || taper(I.pts));
    if (pose === "curl") { out += part(taper(th.pts)); }
    over = (pose === "curl" ? "" : nailAt(I) + joint(I, I.p1) + joint(I, I.p2, .6)) + nailAt(th);
    palmLines = kn(knuck.i) + kn(knuck.m, 24) + kn(knuck.r, 22) + kn(knuck.p, 17) + `<path d="M-68 -160Q-62 -120 -50 -92M-18 -176Q-16 -140 -14 -112M34 -168Q28 -130 22 -104"/><path d="M40 -290l10 14M52 -286l8 12M-14 -300l11 15M0 -300l11 14"/>`;
  }
  // repaint the palm over the roots of the fingers so they grow out of it
  const palmIn = blob([[-56, 60], [-60, -20], [-80, -90], [-101, -160], [-103, -206], [-74, -238], [-24, -252], [32, -243], [80, -214], [103, -184], [99, -120], [76, -50], [56, 0], [54, 60]]);
  const palmFill = `<clipPath id="pp"><path d="${palmIn}"/></clipPath><g clip-path="url(#pp)"><path d="${palmIn}" fill="${skin}"/><path d="M${L[0] < 0 ? "60 60L40 -40L70 -120L76 -190L130 -200L120 60" : "-60 60L-40 -40L-62 -110L-80 -190L-130 -200L-120 60"}Z" fill="${dark}"/></g>`;
  // sleeve
  const slv = sleeve === "stripe"
    ? (() => { const s = blob([[-92, 96], [0, 84], [92, 98], [128, 300], [150, 700], [160, 1190], [-160, 1190], [-146, 700], [-124, 300]], 7); let bands = ""; for (let i = 0; i < 16; i++) bands += `<path d="M-220 ${150 + i * 74}Q0 ${128 + i * 74} 220 ${154 + i * 74}" stroke="${i % 2 ? RED : GRN}" stroke-width="27" fill="none"/>`;
      return `<path d="${s}" fill="${K}" stroke="${K}" stroke-width="16"/><clipPath id="sl"><path d="${s}"/></clipPath><g clip-path="url(#sl)"><path d="${s}" fill="${CARD}"/>${bands}<path d="M${L[0] < 0 ? "70 60L100 1300L260 1300L200 60" : "-70 60L-100 1300L-260 1300L-200 60"}Z" fill="${K}" opacity=".22"/></g><path d="M-88 112Q0 98 90 114" fill="none" stroke="${K}" stroke-width="6"/><path d="M-60 330q30 26 20 90M70 520q-40 30 -34 100M-90 760q44 20 50 80" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/>`; })()
    : (() => { const s = blob([[-108, 120], [0, 110], [110, 122], [146, 330], [166, 700], [176, 1190], [-176, 1190], [-160, 700], [-140, 330]], 7), c = `M-104 60Q0 44 106 62L114 168Q0 150 -112 166Z`;
      return `<path d="${s}" fill="${K}" stroke="${K}" stroke-width="16"/><clipPath id="sl"><path d="${s}"/></clipPath><g clip-path="url(#sl)"><path d="${s}" fill="${BLU}"/><path d="M92 60L120 1300L260 1300L200 60Z" fill="#1d3f78"/></g><path d="M20 190Q26 600 10 1200M34 190Q42 600 26 1200" stroke="${YEL}" stroke-width="5" stroke-dasharray="15 10" fill="none"/><path d="${c}" fill="${BLU}" stroke="${K}" stroke-width="14" stroke-linejoin="round"/><path d="M58 54L106 62L114 168L66 158Z" fill="#1d3f78"/><path d="M-96 78Q0 62 98 80M-102 150Q0 134 106 152" stroke="${YEL}" stroke-width="5" stroke-dasharray="15 10" fill="none"/><circle cx="-66" cy="112" r="15" fill="${YEL}" stroke="${K}" stroke-width="6"/><circle cx="-68" cy="109" r="4" fill="${K}"/><path d="M-100 300q50 20 60 90M100 480q-50 30 -44 110M-120 740q54 20 60 90" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/>`; })();
  const wrist = part(`M-64 140L-62 -10L62 -10L64 140Z`);
  const w = !watch ? "" : `<g><path d="M-74 26Q0 10 76 28L78 82Q0 66 -76 80Z" fill="#6b3a22" stroke="${K}" stroke-width="11" stroke-linejoin="round"/><path d="M-60 40l0 30M-50 38l0 30M54 38l0 30M64 40l0 30" stroke="${K}" stroke-width="4"/><circle cx="0" cy="46" r="52" fill="${YEL}" stroke="${K}" stroke-width="11"/><circle cx="0" cy="46" r="37" fill="${CARD}" stroke="${K}" stroke-width="5"/><path d="M0 46L0 20M0 46L19 56" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M0 14v7M0 71v7M-32 46h7M25 46h7" stroke="${K}" stroke-width="5"/><rect x="51" y="39" width="12" height="14" rx="3" fill="${YEL}" stroke="${K}" stroke-width="5"/></g>`;
  let hairs = ""; if (hair) { const r = rng(9); for (let i = 0; i < 46; i++) { const x = -48 + r() * 96, y = -110 + r() * 116; hairs += `M${f(x)} ${f(y)}q${f(3 + r() * 5)} 8 ${f(r() * 10 - 2)} ${f(13 + r() * 9)}`; } hairs = `<path d="${hairs}" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>`; }
  const W = 560, H = 1660, vb = "-280 -500 560 1660";
  const art = `${wrist}${out}${palmFill}${hairs}<g fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round">${palmLines}</g>${over}${slv}${w}`;
  const g = `<defs>${defs(1.2, 5)}</defs><g filter="url(#rough)">${flip ? `<g transform="scale(-1 1)">${art}</g>` : art}</g>`;
  shoot(name, W, H, svg(W, H, g, vb), { scale: 1.6 });
}
const you = { skin: "#E2A06F", dark: "#BE7446", nail: "#F6CFB0", sleeve: "denim", light: [-11, -4] };
const him = { skin: "#CC8653", dark: "#9C5A33", nail: "#E9BE98", sleeve: "stripe", light: [12, 5], hair: true, watch: true };
hand("you-flat", { ...you, pose: "flat" });
hand("you-point", { ...you, pose: "point" });
hand("him-point", { ...him, pose: "point" });
hand("him-curl", { ...him, pose: "curl" });
hand("him-flat", { ...him, pose: "flat" });
for (const u of ["p", "r", "m", "i"]) hand("you-up-" + u, { ...you, pose: "flat", up: u });
