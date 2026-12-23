// Draws papers, tools, hand, shutter and the stamp masks with Chrome. Then ink.py turns the masks into ink.
// node art/make-art.mjs [name-filter]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '../../../package.json')); const { chromium } = require('playwright');
const RAW = path.join(here, 'raw'), MASK = path.join(here, 'mask'), kit = path.join(here, '../../_shared');
const only = process.argv[2];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const R = (a, b) => a + (b - a) * rnd();
const b64 = p => 'data:image/png;base64,' + fs.readFileSync(path.join(kit, p)).toString('base64');
const f1 = n => n.toFixed(1);

/* ---------- guilloche ---------- */
function waves(w, h, { d = 9, A = 26, f = .011, ph = .16, col = '#d58f86', sw = 1, op = .55, y0 = -60, two = true } = {}) {
  let s = '';
  for (let k = 0; y0 + k * d < h + 60; k++) {
    for (const sgn of two ? [1, -1] : [1]) {
      let p = '';
      for (let x = -10; x <= w + 10; x += 9) {
        const y = y0 + k * d + sgn * A * Math.sin(x * f + k * ph) * (.55 + .45 * Math.sin(x * f * .31 + k * .05));
        p += (p ? 'L' : 'M') + f1(x) + ' ' + f1(y);
      }
      s += `<path d="${p}"/>`;
    }
  }
  return `<g fill="none" stroke="${col}" stroke-width="${sw}" opacity="${op}">${s}</g>`;
}
function rosette(cx, cy, r, { n = 9, rings = 16, a = .2, col = '#b9574f', sw = 1.2, op = .8, inner = .22 } = {}) {
  let s = '';
  for (const sg of [1, -1]) for (let k = 0; k < rings; k++) {
    let p = ''; const rr = r * (inner + (1 - inner) * (k + 1) / rings);
    for (let i = 0; i <= 420; i++) {
      const t = i / 420 * Math.PI * 2;
      const q = rr * (1 + a * Math.cos(n * t + sg * k * .3)) / (1 + a);
      p += (i ? 'L' : 'M') + f1(cx + q * Math.cos(t)) + ' ' + f1(cy + q * Math.sin(t));
    }
    s += `<path d="${p}Z"/>`;
  }
  return `<g fill="none" stroke="${col}" stroke-width="${sw}" opacity="${op}">${s}</g>`;
}
const iris = (id, a, b) => `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="${a}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>`;
/* edge with round perforation bites along the top, and torn little bridges */
function perfTop(w, h, step = 26, r = 7) {
  let p = `M0 ${h}V6`; for (let x = 6; x < w - 6; x += step) p += `L${x + step / 2 - r} ${f1(R(2, 8))}A${r} ${r} 0 0 0 ${x + step / 2 + r} ${f1(R(2, 8))}`;
  return p + `L${w} 5V${h}Z`;
}
const dots = (x1, x2, y, c = '#4b5a52') => `<path d="M${x1} ${y}H${x2}" stroke="${c}" stroke-width="3.4" stroke-dasharray="0 11" stroke-linecap="round"/>`;
const fibres = (w, h, n) => { let s = ''; const c = ['#c4473f', '#3d6fa3', '#4c8a5c']; for (let i = 0; i < n; i++) { const x = R(0, w), y = R(0, h); s += `<path d="M${f1(x)} ${f1(y)}q${f1(R(-12, 12))} ${f1(R(-10, 10))} ${f1(R(-18, 18))} ${f1(R(-16, 16))}" stroke="${c[i % 3]}" stroke-width="1.5" fill="none" opacity=".5"/>`; } return s; };
const barcode = (x, y, w, h, c = '#2e3a35') => { let s = '', i = x; while (i < x + w) { const b = [3, 3, 5, 8][Math.floor(rnd() * 4)]; s += `<rect x="${i}" y="${y}" width="${b}" height="${h}" fill="${c}"/>`; i += b + [3, 4, 7][Math.floor(rnd() * 3)]; } return s; };
const scribble = (x, y, s = 1, c = '#2347a5') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 60C30-40 58-52 52 12 47 70 22 92 30 48 40-4 90-10 82 40c-3 24-22 24-16 4 10-30 44-36 40-6-2 18-14 22-10 4 6-22 34-30 32-4 0 20 6 14 22-6 16-22 26-12 18 8-6 16 14 6 34-14 40-40 60-24 20 12-50 44-170 64-226 52" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;

/* a small invented fiscal stamp: rosette + olive sprig, no arms, no state */
function fiscal(x, y, w, h, c = '#2f7a57', c2 = '#c8574c', rot = 0) {
  let edge = '', r = 7, st = 22; const nx = Math.round(w / st), ny = Math.round(h / st);
  let bites = ''; for (let i = 0; i <= nx; i++) { bites += `<circle cx="${i * w / nx}" cy="0" r="${r}"/><circle cx="${i * w / nx}" cy="${h}" r="${r}"/>`; } for (let i = 1; i < ny; i++) { bites += `<circle cx="0" cy="${i * h / ny}" r="${r}"/><circle cx="${w}" cy="${i * h / ny}" r="${r}"/>`; }
  const id = 'fs' + Math.floor(rnd() * 1e6);
  let leaves = ''; for (let i = 0; i < 7; i++) { const yy = h * .70 - i * h * .072; for (const s of [1, -1]) leaves += `<path d="M${w / 2} ${yy}q${s * 26} ${-30} ${s * 58} ${-26}q${-s * 14} ${28} ${-s * 58} 26z" fill="${c2}"/>`; }
  return `<g transform="translate(${x} ${y}) rotate(${rot} ${w / 2} ${h / 2})"><mask id="${id}"><rect x="0" y="0" width="${w}" height="${h}" fill="#fff"/><g fill="#000">${bites}</g></mask>
  <g mask="url(#${id})"><rect width="${w}" height="${h}" fill="#f4efe0"/><rect x="18" y="18" width="${w - 36}" height="${h - 36}" fill="#d7e6d5"/>
  <svg x="18" y="18" width="${w - 36}" height="${h - 36}">${waves(w, h, { d: 8, A: 12, f: .04, col: c, op: .75, sw: 1.1 })}</svg>
  <rect x="18" y="18" width="${w - 36}" height="${h - 36}" fill="none" stroke="${c}" stroke-width="5"/>
  <circle cx="${w / 2}" cy="${h * .46}" r="${w * .335}" fill="#f4efe0"/>${rosette(w / 2, h * .46, w * .35, { n: 14, rings: 9, a: .1, col: c, inner: .78, op: 1 })}
  <path d="M${w / 2} ${h * .74}V${h * .2}" stroke="${c2}" stroke-width="5"/>${leaves}
  <rect x="34" y="${h * .82}" width="${w - 68}" height="${h * .09}" fill="${c}"/></g></g>`;
}

/* ---------- wooden stamp, seen from the applicant's side, a little above ---------- */
function tool({ w, h, round = false, wood = ['#d79a5b', '#b87639', '#8a5325', '#eebd86'], ink = '#c62828', T = 78, hw = 230, hh = 560, knob = null, dater = false }) {
  const pad = 60, W = w + pad * 2, top = Math.max(60, hh + T + 24 - h * .42), H = top + h + T * .2 + 40;
  const X = pad, Y = top, [m, d, dd, l] = wood, cx = W / 2, by = Y + h * .42 - T; // handle foot
  const k = knob || wood; let s = '';
  if (round) {
    const rx = w / 2, ry = h / 2, cy = Y + h / 2;
    s += `<ellipse cx="${cx}" cy="${cy + 8}" rx="${rx - 4}" ry="${ry - 2}" fill="${ink}"/><path d="M${X} ${cy - T}V${cy - 6}A${rx} ${ry} 0 0 0 ${X + w} ${cy - 6}V${cy - T}Z" fill="${d}"/><path d="M${X + w * .72} ${cy + ry * .86}A${rx} ${ry} 0 0 0 ${X + w} ${cy - 6}V${cy - T}H${X + w * .72}Z" fill="${dd}"/>
    <path d="M${X} ${cy - 34}A${rx} ${ry} 0 0 0 ${X + w} ${cy - 34}" stroke="${dd}" stroke-width="7" fill="none"/><path d="M${X} ${cy - 50}A${rx} ${ry} 0 0 0 ${X + w} ${cy - 50}" stroke="${dd}" stroke-width="4" fill="none"/>
    <ellipse cx="${cx}" cy="${cy - T}" rx="${rx}" ry="${ry}" fill="${m}"/><ellipse cx="${cx}" cy="${cy - T}" rx="${rx * .86}" ry="${ry * .86}" fill="none" stroke="${d}" stroke-width="5"/><path d="M${X + 14} ${cy - T - 6}A${rx - 14} ${ry - 12} 0 0 1 ${cx} ${cy - T - ry + 12}" stroke="${l}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  } else {
    s += `<rect x="${X + 6}" y="${Y + 20}" width="${w - 12}" height="${h - 8}" rx="8" fill="${ink}"/><rect x="${X + 3}" y="${Y + 20}" width="${w - 6}" height="${h - 26}" rx="6" fill="#4a2a1c"/>
    <path d="M${X} ${Y + h - T - 8}H${X + w}V${Y + h - 16}q0 8-8 8H${X + 8}q-8 0-8-8Z" fill="${d}"/><rect x="${X}" y="${Y - T}" width="${w}" height="${h}" rx="10" fill="${m}"/>
    <path d="M${X} ${Y + h - T}H${X + w}" stroke="${l}" stroke-width="7"/><path d="M${X + 9} ${Y + h - T - 10}V${Y - T + 14}q0-6 8-6H${X + w * .6}" stroke="${l}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    let g = ''; for (let i = 0; i < Math.round(h / 34) + 2; i++) { const y = Y - T + 26 + i * 34 + R(-8, 8); if (y < Y + h - T - 14) g += `<path d="M${X + R(20, 120)} ${y}q${w * .25} ${R(-9, 9)} ${w * .45} ${R(-3, 3)}t${w * R(.3, .42)} ${R(-6, 6)}"/>`; }
    s += `<g fill="none" stroke="${d}" stroke-width="3" opacity=".6">${g}</g>`;
    s += `<g stroke="${dd}" stroke-width="3" opacity=".7"><path d="M${X + 30} ${Y + h - T + 26}H${X + w * .5}M${X + w * .4} ${Y + h - T + 44}H${X + w - 40}"/></g><path d="M${X + w - 60} ${Y + h - T}V${Y + h - 10}H${X + w}V${Y + h - T}Z" fill="${dd}" opacity=".6"/>`;
  }
  // cast shadow of the handle on the block (flat)
  s += `<path d="M${cx - hw * .3} ${by}q${hw * .3} ${hw * .3} ${hw * .7} ${hw * .22}l${w * .24} ${T * .5}q${hw * .3}-${hw * .1} ${hw * .1}-${hw * .3}L${cx + hw * .3} ${by - hw * .16}Z" fill="${dd}" opacity=".5"/>`;
  // turned handle
  const hy = v => by - hh * v, prof = `M${cx - hw * .42} ${by}C${cx - hw * .42} ${hy(.06)} ${cx - hw * .3} ${hy(.08)} ${cx - hw * .27} ${hy(.12)}C${cx - hw * .16} ${hy(.2)} ${cx - hw * .15} ${hy(.33)} ${cx - hw * .22} ${hy(.42)}C${cx - hw * .3} ${hy(.5)} ${cx - hw * .5} ${hy(.6)} ${cx - hw * .5} ${hy(.76)}C${cx - hw * .5} ${hy(.92)} ${cx - hw * .28} ${hy(1)} ${cx} ${hy(1)}C${cx + hw * .28} ${hy(1)} ${cx + hw * .5} ${hy(.92)} ${cx + hw * .5} ${hy(.76)}C${cx + hw * .5} ${hy(.6)} ${cx + hw * .3} ${hy(.5)} ${cx + hw * .22} ${hy(.42)}C${cx + hw * .15} ${hy(.33)} ${cx + hw * .16} ${hy(.2)} ${cx + hw * .27} ${hy(.12)}C${cx + hw * .3} ${hy(.08)} ${cx + hw * .42} ${hy(.06)} ${cx + hw * .42} ${by}A${hw * .42} ${hw * .15} 0 0 1 ${cx - hw * .42} ${by}Z`;
  const cid = 'h' + Math.floor(rnd() * 1e6);
  s += `<clipPath id="${cid}"><path d="${prof}"/></clipPath><g clip-path="url(#${cid})"><rect x="${cx - hw}" y="${hy(1.05)}" width="${hw * 2}" height="${hh * 1.3}" fill="${k[0]}"/>
  <path d="M${cx + hw * .12} ${hy(1.05)}C${cx + hw * .34} ${hy(.8)} ${cx + hw * .3} ${hy(.6)} ${cx + hw * .06} ${hy(.42)}C${cx + hw * .02} ${hy(.3)} ${cx + hw * .04} ${hy(.2)} ${cx + hw * .12} ${hy(-.2)}H${cx + hw}V${hy(1.05)}Z" fill="${k[1]}"/>
  <path d="M${cx + hw * .34} ${hy(1.05)}C${cx + hw * .5} ${hy(.8)} ${cx + hw * .4} ${hy(.6)} ${cx + hw * .13} ${hy(.42)}C${cx + hw * .1} ${hy(.3)} ${cx + hw * .1} ${hy(.2)} ${cx + hw * .3} ${hy(-.2)}H${cx + hw}V${hy(1.05)}Z" fill="${k[2]}"/>
  <path d="M${cx - hw * .3} ${hy(.86)}C${cx - hw * .38} ${hy(.76)} ${cx - hw * .34} ${hy(.66)} ${cx - hw * .25} ${hy(.6)}" stroke="${k[3]}" stroke-width="${hw * .09}" stroke-linecap="round" fill="none"/><path d="M${cx - hw * .09} ${hy(.36)}V${hy(.2)}" stroke="${k[3]}" stroke-width="${hw * .05}" stroke-linecap="round"/>
  ${[.44, .47, .13].map(v => `<path d="M${cx - hw * .6} ${hy(v)}A${hw * .6} ${hw * .15} 0 0 0 ${cx + hw * .6} ${hy(v)}" stroke="${k[2]}" stroke-width="6" fill="none"/>`).join('')}</g>`;
  if (dater) {
    // steel frame with the wheel window; the wheels themselves are live HTML in index.html
    const fx = X + 10, fw = w - 20, fy = Y - T + h * .5;
    s += `<rect x="${fx}" y="${fy}" width="${fw}" height="${h * .5 - 4}" rx="16" fill="#8d979b"/><rect x="${fx}" y="${fy}" width="${fw}" height="${h * .5 - 26}" rx="16" fill="#c4ccce"/><rect x="${fx + 12}" y="${fy + 10}" width="${fw - 24}" height="8" fill="#e9eeee"/>
    <rect x="${fx + 70}" y="${fy + 32}" width="${fw - 140}" height="${h * .5 - 84}" rx="8" fill="#2d2f33"/>`;
    for (const sx of [fx + 36, fx + fw - 36]) s += `<circle cx="${sx}" cy="${fy + h * .22}" r="20" fill="#7d878b"/><path d="M${sx - 13} ${fy + h * .22 - 8}l26 16" stroke="#4b5357" stroke-width="6"/>`;
  }
  const foot = { x: pad, y: top }; // where the print's top-left sits in this picture
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(W)}" height="${Math.ceil(H)}">${s}</svg>`, w: Math.ceil(W), h: Math.ceil(H), foot };
}

/* ---------- jobs ---------- */
const jobs = {}, meta = {};
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
const add = (name, w, h, body, defs) => { jobs[name] = { w, h, html: svg(w, h, body, defs), dir: RAW }; };

// 1. the form
{
  const w = 1130, h = 1830, c = '#4b5a52';
  let cells = ''; for (let i = 0; i < 13; i++) cells += `<rect x="${80 + i * 72}" y="1360" width="72" height="92" fill="#fff" fill-opacity=".45" stroke="${c}" stroke-width="3"/>`;
  const nm = 'SAMIR BOUZID'; let hand = ''; [...nm].forEach((ch, i) => hand += `<text x="${116 + i * 72}" y="${1432 + R(-4, 4)}" text-anchor="middle" transform="rotate(${R(-5, 5)} ${116 + i * 72} 1420)" font-family="Ink Free" font-weight="700" font-size="76" fill="#2347a5" stroke="#2347a5" stroke-width="2">${ch}</text>`);
  let holes = ''; for (const y of [470, 1270]) holes += `<circle cx="40" cy="${y}" r="21" fill="#000"/>`;
  add('form', w, h, `<mask id="m"><path d="${perfTop(w, h)}" fill="#fff"/>${holes}</mask><g mask="url(#m)"><rect width="${w}" height="${h}" fill="url(#ir)"/>
  ${waves(w, h, { d: 15, A: 34, col: '#cf8a82', op: .5 })}${waves(w, h, { d: 22, A: 50, f: .006, ph: -.2, col: '#7fa88b', op: .55 })}
  ${rosette(w * .5, 640, 470, { n: 12, rings: 26, a: .16, col: '#c7776e', op: .42 })}${rosette(930, 1650, 190, { n: 9, rings: 18, a: .22, col: '#5e8f70', op: .8 })}
  ${fibres(w, h, 70)}
  <rect x="24" y="34" width="${w - 48}" height="${h - 66}" fill="none" stroke="${c}" stroke-width="4"/><rect x="36" y="46" width="${w - 72}" height="${h - 90}" fill="none" stroke="${c}" stroke-width="1.6"/>
  <rect x="338" y="86" width="286" height="40" fill="${c}"/>${barcode(340, 144, 280, 86)}
  <path d="M80 300" />${[318, 392].map(y => dots(344, 1040, y)).join('')}
  <text x="80" y="1338" font-family="Arial Narrow" font-weight="700" font-size="40" fill="${c}">Nom complet</text>${cells}${hand}
  <text x="80" y="1552" font-family="Arial Narrow" font-weight="700" font-size="40" fill="${c}">Poste recherché</text>${dots(370, 720, 1552)}<text x="386" y="1540" font-family="Ink Free" font-weight="700" font-size="74" fill="#2347a5" stroke="#2347a5" stroke-width="2" transform="rotate(-2 386 1540)">Électricien</text>
  ${[1640, 1712].map(y => dots(80, 700, y)).join('')}${scribble(150, 1640, 1.25)}
  <g transform="translate(70 1068)"><rect width="896" height="180" fill="#fbf3ec"/><rect x="0" y="0" width="896" height="180" fill="none" stroke="${c}" stroke-width="7"/><rect x="12" y="12" width="872" height="156" fill="none" stroke="${c}" stroke-width="2.4"/>
   <rect x="42" y="47" width="86" height="86" fill="#fff" stroke="${c}" stroke-width="6"/><path d="M50 84c14 12 22 26 28 40C92 78 118 40 156 14" fill="none" stroke="#2347a5" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
   <text x="170" y="120" font-family="Rockwell Condensed" font-weight="700" font-size="112" fill="#2f3b36" textLength="686" lengthAdjust="spacingAndGlyphs">Il manque un papier</text></g></g>`,
    iris('ir', '#F3DAD3', '#DCE8D8'));
}
// photo stapled on, ticket with its clip
add('photo', 250, 300, `<rect x="6" y="10" width="236" height="284" fill="#fffdf8"/><image href="${b64('cv/photo-samir.png')}" x="18" y="22" width="212" height="260" preserveAspectRatio="xMidYMid slice"/><path d="M92 26l64-9" stroke="#59646a" stroke-width="7" stroke-linecap="round"/><path d="M93 24l62-9" stroke="#c9d1d4" stroke-width="3" stroke-linecap="round"/>`);
{
  const w = 420, h = 260; let z = `M6 250V22`; for (let x = 6; x < w - 8; x += 17) z += `L${x + 8.5} ${f1(R(8, 14))}L${x + 17} ${f1(R(22, 28))}`; z += `V250Z`;
  add('ticket', w, h + 20, `<path d="M20 40H${w}V${h + 14}H20Z" fill="#5a3a34" opacity=".35"/><path d="${z}" fill="#fbf6e6"/><path d="M26 62H${w - 40}M26 218H${w - 40}" stroke="#26282a" stroke-width="4" stroke-dasharray="12 8"/>
  <text x="${w / 2 - 28}" y="178" text-anchor="middle" font-family="Rockwell Condensed" font-weight="700" font-size="124" fill="#1f2224">N° 214</text>`);
}
add('clip', 90, 210, `<g fill="none" stroke-linecap="round"><path d="M26 60V160a20 20 0 0 0 40 0V44a28 28 0 0 0-56 0V150" transform="translate(9 14)" stroke="#5a3a34" stroke-width="9" opacity=".35"/><path d="M26 60V160a20 20 0 0 0 40 0V44a28 28 0 0 0-56 0V150" transform="translate(4 6)" stroke="#6f7b80" stroke-width="10"/><path d="M26 60V160a20 20 0 0 0 40 0V44a28 28 0 0 0-56 0V150" transform="translate(2.5 4)" stroke="#dfe6e8" stroke-width="4"/></g>`);

// 2. offered papers. Each one a different kind of document.
function slip(name, w, h, a, b, wc, extra, o = {}) {
  add(name, w, h, `<mask id="m"><path d="${o.perf ? perfTop(w, h) : `M0 0H${w}V${h}H0Z`}" fill="#fff"/>${o.hole ? `<circle cx="${w / 2 - 80}" cy="44" r="19" fill="#000"/><circle cx="${w / 2 + 80}" cy="44" r="19" fill="#000"/>` : ''}${o.dog ? `<path d="M${w - 90} 0H${w}V90Z" fill="#000"/>` : ''}</mask>
  <g mask="url(#m)"><rect width="${w}" height="${h}" fill="url(#ir)"/>${waves(w, h, { d: 16, A: 30, col: wc, op: .5, f: o.f || .01, ph: o.ph || .2 })}${fibres(w, h, 26)}${extra}</g>${o.dog ? `<path d="M${w - 90} 0V90H${w}Z" fill="${o.dog}"/>` : ''}`, iris('ir', a, b));
}
const g = '#4b5a52';
slip('p-copies', 960, 660, '#DCE8D8', '#EEF1DD', '#7fa88b', `<rect x="26" y="26" width="908" height="608" fill="none" stroke="${g}" stroke-width="4"/>${[596].map(y => dots(60, 900, y)).join('')}`, { perf: true });
slip('p-legal', 940, 720, '#F6EBD0', '#F3DAD3', '#d0a05e', `<rect x="30" y="30" width="880" height="660" fill="none" stroke="#7a5a35" stroke-width="3"/>${[90, 640].map(y => dots(70, 870, y, '#7a5a35')).join('')}${scribble(640, 560, 1)}`, { hole: true, f: .014 });
{ const save = seed; slip('p-timbre', 960, 660, '#D9E3EC', '#F0E9E4', '#7d9cc0', `<rect x="24" y="24" width="912" height="612" fill="none" stroke="#46586b" stroke-width="4"/>${[596].map(y => dots(60, 620, y, '#46586b')).join('')}${barcode(690, 560, 210, 56, '#46586b')}${fiscal(560, 60, 340, 420, '#2f7a57', '#c8574c', 5)}`, { dog: '#b9c6d3' }); }
slip('p-guichet', 1000, 700, '#F3DAD3', '#F7EFE4', '#d58f86', `<rect x="26" y="26" width="948" height="648" fill="none" stroke="${g}" stroke-width="4"/><path d="M500 40V660" stroke="${g}" stroke-width="3" stroke-dasharray="16 10"/>`, { perf: true, ph: .35 });
slip('p-demain', 1000, 760, '#DCE8D8', '#F1EDDC', '#6f9f80', `<rect x="26" y="26" width="948" height="708" fill="none" stroke="${g}" stroke-width="5"/><rect x="38" y="38" width="924" height="684" fill="none" stroke="${g}" stroke-width="2"/>${rosette(500, 380, 330, { n: 10, rings: 20, a: .18, col: '#7fa88b', op: .55 })}`, { perf: true });

// 3. clean sheets for the calm half
function clean(name, a, b, wc, wc2, rosY) {
  const w = 1120, h = 1490; let e = `M0 0H${w}V${h - 6}`; for (let x = w; x > 0; x -= 26) e += `L${x - 6} ${f1(h - R(2, 8))}A7 7 0 0 1 ${x - 20} ${f1(h - R(2, 8))}`;
  add(name, w, h, `<mask id="m"><path d="${e}L0 ${h}Z" fill="#fff"/></mask><g mask="url(#m)"><rect width="${w}" height="${h}" fill="url(#ir)"/>${waves(w, h, { d: 16, A: 32, f: .008, col: wc, op: .5 })}${waves(w, h, { d: 24, A: 54, f: .005, ph: -.14, col: wc2, op: .42 })}
  ${rosette(w * .5, rosY, 430, { n: 14, rings: 22, a: .14, col: wc, op: .42 })}${rosette(70, h - 60, 200, { n: 9, rings: 16, a: .2, col: wc2, op: .7 })}${rosette(w - 70, h - 60, 200, { n: 9, rings: 16, a: .2, col: wc2, op: .7 })}
  <path d="M0 ${h - 34}H${w}" stroke="${g}" stroke-width="4"/><path d="M0 ${h - 24}H${w}" stroke="${g}" stroke-width="1.6"/>${fibres(w, h, 50)}</g>`, iris('ir', a, b));
}
clean('clean-green', '#DCE8D8', '#EEF3E6', '#7fa88b', '#cf8a82', 760); clean('clean-pink', '#F3DAD3', '#F8ECE4', '#cf8a82', '#7fa88b', 700); clean('clean-end', '#EEF3E6', '#DCE8D8', '#86ad92', '#d79a92', 650);

// 4. counter, window sill with the slot
{
  let sp = ''; for (let i = 0; i < 900; i++) sp += `<circle cx="${f1(R(0, 1080))}" cy="${f1(R(0, 1920))}" r="${f1(R(1, 3.4))}" fill="${i % 3 ? '#23413b' : '#6f9086'}"/>`;
  add('counter', 1080, 1920, `<rect width="1080" height="1920" fill="#38594f"/>${sp}<path d="M-20 1500L300 1930M760 1880l200-90" stroke="#23413b" stroke-width="3" opacity=".7"/>`);
  add('sill', 1080, 150, `<rect width="1080" height="112" fill="#c3cbcc"/><rect width="1080" height="34" fill="#93b0ad"/><path d="M0 34H1080" stroke="#eef4f3" stroke-width="7"/><path d="M160 0l-40 34M210 0l-40 34M840 0l-40 34" stroke="#c9dcd9" stroke-width="12"/><rect y="78" width="1080" height="34" fill="#9aa5a7"/><rect y="104" width="1080" height="20" fill="#1c2524"/><rect y="124" width="1080" height="20" fill="#20302c" opacity=".45"/>
  ${[70, 1010].map(x => `<circle cx="${x}" cy="58" r="15" fill="#87959a"/><path d="M${x - 10} 52l20 12" stroke="#4d585b" stroke-width="5"/>`).join('')}<path d="M250 62l120 0M600 50l210 0M700 66l60 0" stroke="#aab4b5" stroke-width="3"/>`);
}
{ // on the counter: the ink pad and the pen on its chain
  add('pad', 560, 330, `<path d="M40 60H540V330H40Z" fill="#1d3530" opacity=".6"/><rect x="14" y="14" width="510" height="330" rx="26" fill="#2b2c31"/><rect x="14" y="14" width="510" height="12" rx="6" fill="#6b6e76"/><rect x="46" y="48" width="446" height="300" rx="12" fill="#191a1d"/><rect x="58" y="60" width="422" height="300" rx="8" fill="#4b2d7c"/><g fill="#6b4aa6" opacity=".7">${Array.from({ length: 200 }, () => `<rect x="${f1(R(62, 474))}" y="${f1(R(64, 326))}" width="${f1(R(4, 18))}" height="3"/>`).join('')}</g><rect x="120" y="120" width="270" height="130" rx="8" fill="#3a2163" transform="rotate(-6 250 180)" opacity=".75"/>`);
  let ch = '', px = 560, py = 190; for (let i = 0; i < 46; i++) { const t = i / 45, x = 545 + t * 160, y = 150 + 80 * Math.sin(t * 5.2) + t * 60; ch += `<circle cx="${f1(x)}" cy="${f1(y + 9)}" r="8.5" fill="#1d3530" opacity=".55"/><circle cx="${f1(x)}" cy="${f1(y)}" r="7.5" fill="#aeb8ba"/><circle cx="${f1(x - 2)}" cy="${f1(y - 2.5)}" r="2.6" fill="#f3f6f6"/>`; }
  add('chainpen', 720, 330, `<g transform="translate(20 210) rotate(-6)"><path d="M10 26H520v30H40Z" fill="#1d3530" opacity=".6"/><path d="M0 14L46 0V32Z" fill="#c9a24a"/><path d="M46-2L130-10V42L46 32Z" fill="#26407c"/><rect x="130" y="-10" width="390" height="52" rx="8" fill="#2f55a8"/><rect x="130" y="22" width="390" height="20" rx="8" fill="#223e80"/><rect x="146" y="-3" width="350" height="7" rx="3" fill="#86a4e0"/><rect x="500" y="-14" width="32" height="60" rx="6" fill="#c3cbcc"/></g>${ch}`);
}
// 5. shutter
{
  let s = ''; const H = 2010, st = 91;
  for (let y = -st; y < H - 120; y += st) s += `<rect y="${y}" width="1080" height="${st}" fill="#ccd0c6"/><rect y="${y}" width="1080" height="13" fill="#ecefe6"/><rect y="${y + 58}" width="1080" height="22" fill="#b3b9ae"/><rect y="${y + 80}" width="1080" height="11" fill="#6e766f"/>`;
  let rust = ''; for (let i = 0; i < 60; i++) { const x = R(0, 1080), k = Math.floor(R(0, 20)) * st - 11, l = R(20, 110); rust += `<path d="M${f1(x)} ${k}v${f1(l)}" stroke="#8d6b4b" stroke-width="${f1(R(2, 7))}" opacity="${f1(R(.12, .4))}" stroke-linecap="round"/>`; }
  let lines = ''; for (let y = -st; y < H - 120; y += st) lines += `<rect y="${y + 80}" width="1080" height="11" fill="#5d1a18" opacity=".75"/><rect y="${y}" width="1080" height="13" fill="#fff" opacity=".22"/><rect y="${y + 58}" width="1080" height="22" fill="#300" opacity=".16"/>`;
  let chips = ''; for (let i = 0; i < 190; i++) { const x = R(60, 1000), y = R(560, 1100), q = R(2, 11); chips += `<path d="M${f1(x)} ${f1(y)}l${f1(q)} ${f1(-q * .6)}l${f1(q * .8)} ${f1(q)}l${f1(-q)} ${f1(q * .7)}z" fill="#000"/>`; }
  const T = `<text x="512" y="1060" text-anchor="middle" font-family="Rockwell Condensed" font-weight="700" font-size="520" textLength="872" lengthAdjust="spacingAndGlyphs">FERMÉ</text>`;
  add('shutter', 1080, H, `${s}${rust}<mask id="t"><g fill="#fff">${T}</g>${chips}</mask><g mask="url(#t)"><rect width="1080" height="${H}" fill="#c62828"/>${lines}</g>
  <rect y="${H - 130}" width="1080" height="98" fill="#8f988f"/><rect y="${H - 130}" width="1080" height="12" fill="#e4e8df"/><rect y="${H - 32}" width="1080" height="32" fill="#24282a"/><rect x="400" y="${H - 104}" width="280" height="46" rx="10" fill="#5c655f"/><rect x="412" y="${H - 96}" width="256" height="14" rx="7" fill="#aab2a8"/>
  <circle cx="860" cy="${H - 82}" r="24" fill="#5c655f"/><circle cx="860" cy="${H - 82}" r="15" fill="#d6b65c"/><rect x="857" y="${H - 92}" width="6" height="18" fill="#3d3520"/>`);
}
// 6. the hand: a mass that goes under the paper, a thumb that holds it from above
{
  const sk = '#c98d62', sh = '#a66b44', li = '#dda67c', cl = '#2f4c6e', cd = '#223a57', cc = '#46688f';
  add('hand-under', 620, 1300, `<path d="M150 420C120 300 126 170 176 96c40-56 210-70 276-10 58 54 66 190 44 330Z" fill="${sk}"/>
  <path d="M170 380C168 470 190 520 196 590H462c4-80 34-120 36-220Z" fill="${sk}"/><path d="M404 60c70 30 104 130 96 300-2 100-32 150-38 230h-72c10-100 58-190 44-330-6-90-22-150-30-200Z" fill="${sh}"/>
  <path d="M150 640c0-40 20-74 48-82 80-22 190-22 262 0 30 8 52 42 54 82l70 670H70Z" fill="${cl}"/><path d="M400 548c22 2 42 6 60 10 30 8 52 42 54 82l70 670H440Z" fill="${cd}"/>
  <path d="M146 664c4-54 20-96 52-106 80-22 190-22 262 0 32 10 50 52 56 106-90-26-280-26-370 0Z" fill="${cc}"/><path d="M400 548c22 2 42 6 60 10 32 10 50 52 56 106-34-10-76-16-116-18Z" fill="${cl}"/><path d="M160 640c100-24 250-24 342 0" stroke="#d6b27a" stroke-width="4" stroke-dasharray="12 8" fill="none"/>
  <circle cx="222" cy="604" r="15" fill="#d6b27a"/><path d="M150 800c50 60 60 150 40 260M480 760c-20 90-6 200 30 300" stroke="${cd}" stroke-width="9" fill="none" stroke-linecap="round"/>`);
  add('hand-thumb', 620, 520, `<path d="M168 420C136 340 128 250 150 182c16-56 44-104 66-150 16-34 74-36 88 4 14 44-2 98-18 150-10 40-4 80 34 118 40 42 20 116-30 130Z" fill="#5a3a34" opacity=".28" transform="translate(20 16)"/>
  <path d="M168 440C130 350 124 250 146 178c18-56 44-104 66-150 16-34 74-36 88 4 14 44-2 98-18 150-10 40-2 88 40 130 40 44 20 116-30 130Z" fill="${sk}"/>
  <path d="M296 24c18 44 2 104-14 158-10 40-2 88 40 130 40 44 20 116-30 130l-40-6c40-40 30-90-2-130-36-46-32-100-18-150 16-50 52-90 64-132Z" fill="${sh}"/>
  <path d="M220 40c10-24 54-26 66-2 8 24 0 54-10 78-18 14-50 8-64-8-2-22 0-46 8-68Z" fill="#f0c9a8"/><path d="M222 44c12-20 48-22 60-2" stroke="#fbe6d2" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M176 206c26-12 60-10 84 2M172 226c26-10 56-8 78 2" stroke="${sh}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
}
// 7. red pen for the three strokes (points down-left, tip at 14,706)
add('pen', 560, 740, `<g transform="translate(14 706) rotate(37)"><path d="M0 0L-13-44H13Z" fill="#c9a24a"/><path d="M-5-14L0 0 5-14Z" fill="#7a1512"/><path d="M-13-44L-30-150H30L13-44Z" fill="#e8e2d6"/><path d="M4-44L8-150H30L13-44Z" fill="#bdb5a6"/><rect x="-30" y="-640" width="60" height="492" fill="#f1ede4"/><rect x="8" y="-640" width="22" height="492" fill="#c9c1b2"/><rect x="-22" y="-630" width="8" height="470" fill="#fff"/><rect x="-32" y="-860" width="64" height="300" fill="#c62828"/><rect x="8" y="-860" width="24" height="300" fill="#8d1919"/><rect x="-12" y="-860" width="10" height="320" fill="#e9605a"/></g>`);

// 8. tools: footprint = the print they leave
const W1 = ['#d79a5b', '#b87639', '#8a5325', '#eebd86'], W2 = ['#a85f38', '#874526', '#5e2c17', '#cf8a5e'], BK = ['#37353a', '#28262b', '#17161a', '#77747c'], RD = ['#b3352c', '#8e231d', '#641511', '#dc776c'];
const tools = {
  't-big': { w: 940, h: 620, ink: '#c62828', hw: 330, hh: 760, T: 96 }, 't-line': { w: 860, h: 170, ink: '#5b3a8e', hw: 220, hh: 560, T: 78, knob: BK },
  't-round': { w: 640, h: 560, round: true, wood: W2, ink: '#5b3a8e', hw: 270, hh: 660, T: 84 }, 't-oval': { w: 740, h: 430, round: true, wood: W1, ink: '#c62828', hw: 250, hh: 620, T: 80, knob: RD },
  't-guichet': { w: 410, h: 470, ink: '#5b3a8e', hw: 230, hh: 600, T: 78, wood: W2, knob: BK }, 't-dater': { w: 900, h: 500, ink: '#5b3a8e', hw: 300, hh: 560, T: 90, dater: true, knob: BK },
  't-calm': { w: 900, h: 270, ink: '#5b3a8e', hw: 270, hh: 640, T: 84, wood: W1, knob: ['#6d4aa5', '#54368a', '#3a2363', '#a98bd4'] }, 't-small': { w: 460, h: 150, ink: '#5b3a8e', hw: 210, hh: 520, T: 72, knob: ['#6d4aa5', '#54368a', '#3a2363', '#a98bd4'] },
  't-bla': { w: 900, h: 250, ink: '#5b3a8e', hw: 260, hh: 600, T: 80, knob: BK, wood: W2 }, 't-safi': { w: 470, h: 340, round: true, wood: W1, ink: '#5b3a8e', hw: 220, hh: 560, T: 74, knob: ['#6d4aa5', '#54368a', '#3a2363', '#a98bd4'] },
  't-end': { w: 920, h: 820, ink: '#5b3a8e', hw: 360, hh: 820, T: 100, knob: ['#6d4aa5', '#54368a', '#3a2363', '#a98bd4'] }, 't-bar': { w: 190, h: 60, ink: '#5b3a8e', hw: 150, hh: 380, T: 54, knob: ['#6d4aa5', '#54368a', '#3a2363', '#a98bd4'] },
};
for (const [n, o] of Object.entries(tools)) { const t = tool(o); jobs[n] = { w: t.w, h: t.h, html: t.svg, dir: RAW }; meta[n] = { w: t.w, h: t.h, fx: t.foot.x, fy: t.foot.y, pw: o.w, ph: o.h };
  // flat shadow of the same tool, on the paper: block plus a leaning handle
  const sw = o.w + 420, sh = o.h + 260, x = 20, y = 20; const base = o.round ? `<ellipse cx="${x + o.w / 2}" cy="${y + o.h / 2}" rx="${o.w / 2}" ry="${o.h / 2}"/>` : `<rect x="${x}" y="${y}" width="${o.w}" height="${o.h}" rx="10"/>`;
  jobs['s' + n] = { w: sw, h: sh, dir: RAW, html: svg(sw, sh, `<g fill="#3a1f2a">${base}<path d="M${x + o.w * .5} ${y + o.h * .4}L${x + o.w + 40} ${y + o.h * .62}a${o.hw * .42} ${o.hw * .42} 0 1 1 -40 ${o.hw * .62}L${x + o.w * .45} ${y + o.h * .8}Z"/></g>`) };
}

/* ---------- stamp masks (black = rubber) ---------- */
const RC = 'font-family="Rockwell Condensed" font-weight="700"', RW = 'font-family="Rockwell" font-weight="700"', RX = 'font-family="Rockwell Extra Bold"', BH = 'font-family="Bahnschrift" font-weight="700" style="font-stretch:75%"', TC = `font-family="'Tw Cen MT Condensed Extra Bold','Tw Cen MT Condensed'" font-weight="800"`;
const M = (name, w, h, body) => { jobs[name] = { w, h, html: `<div style="background:#fff;width:${w}px;height:${h}px">${svg(w, h, body)}</div>`, dir: MASK, scale: 2 }; meta[name] = { w, h }; };
const RX2 = RW;
const T = (x, y, s, font, tx, len, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" ${font} font-size="${s}" ${len ? `textLength="${len}" lengthAdjust="spacingAndGlyphs"` : ''}>${tx}</text>`;
const box = (x, y, w, h, sw, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#000" stroke-width="${sw}"/>`;
const star = (x, y, r) => { let p = ''; for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, t = i * Math.PI / 5 - Math.PI / 2; p += (i ? 'L' : 'M') + f1(x + q * Math.cos(t)) + ' ' + f1(y + q * Math.sin(t)); } return `<path d="${p}Z"/>`; };
M('m-naqsek', 940, 620, box(22, 22, 896, 576, 20, 14) + box(46, 46, 848, 528, 6, 6) + T(470, 278, 286, RC, 'NAQSEK', 780) + T(470, 540, 286, RC, 'WERQA', 780));
for (const s of 'abc') M('m-ex' + s, 860, 170, box(10, 10, 840, 150, 9, 6) + T(430, 124, 134, TC, 'En 3 exemplaires', 790));
{
  let ticks = ''; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; if (Math.abs(Math.sin(a)) > .34) ticks += `<path d="M${f1(320 + 236 * Math.cos(a))} ${f1(280 + 206 * Math.sin(a))}L${f1(320 + 262 * Math.cos(a))} ${f1(280 + 228 * Math.sin(a))}" stroke="#000" stroke-width="7"/>`; }
  M('m-legal', 640, 560, `<ellipse cx="320" cy="280" rx="306" ry="266" fill="none" stroke="#000" stroke-width="13"/><ellipse cx="320" cy="280" rx="284" ry="246" fill="none" stroke="#000" stroke-width="4"/><ellipse cx="320" cy="280" rx="216" ry="188" fill="none" stroke="#000" stroke-width="5"/>${ticks}${star(320, 148, 34)}${star(230, 162, 20)}${star(410, 162, 20)}${star(320, 414, 34)}${star(230, 400, 20)}${star(410, 400, 20)}<rect x="0" y="198" width="640" height="164" fill="#fff"/><path d="M4 200H636M4 360H636" stroke="#000" stroke-width="9"/>` + T(320, 328, 158, RC, 'Légalisée', 580));
}
M('m-timbre', 740, 430, `<ellipse cx="370" cy="215" rx="356" ry="201" fill="none" stroke="#000" stroke-width="16"/><ellipse cx="370" cy="215" rx="330" ry="177" fill="none" stroke="#000" stroke-width="5"/>` + T(370, 196, 172, TC, 'Avec', 300) + T(370, 334, 172, TC, 'timbre', 420) + star(150, 215, 24) + star(590, 215, 24));
for (const [n, d] of [['m-g4a', 4], ['m-g7', 7], ['m-g4b', 4]]) M(n, 410, 470, box(11, 11, 388, 448, 12, 4) + T(205, 116, 118, RC, 'Guichet', 330) + `<rect x="11" y="138" width="388" height="7"/>` + T(205, 428, 370, RW, d, 250));
M('m-revenez', 900, 500, box(12, 12, 876, 476, 14, 40) + T(450, 222, 230, RC, 'Revenez', 720) + `<rect x="12" y="258" width="876" height="8"/><rect x="60" y="478" width="0" height="0"/>`);
{ let s = ''; [...'demain'].forEach((c, i) => { s += `<text x="${165 + i * 114}" y="${440 + [3, -4, 2, 5, -3, 1][i]}" text-anchor="middle" ${RC} font-size="230" textLength="${[104, 96, 112, 100, 62, 106][i]}" lengthAdjust="spacingAndGlyphs">${c}</text>`; }); M('m-demain', 900, 500, s); }
M('m-bghiti', 900, 270, `<rect x="10" y="10" width="880" height="12"/><rect x="10" y="30" width="880" height="4"/><rect x="10" y="248" width="880" height="12"/><rect x="10" y="236" width="880" height="4"/>` + T(450, 206, 220, RC, 'Bghiti CV?', 820));
M('m-smiytek', 390, 150, T(195, 104, 136, RC, 'Smiytek.', 370)); M('m-khdemtek', 500, 150, T(250, 104, 136, RC, 'O khdemtek.', 480));
M('m-safi', 460, 330, `<ellipse cx="230" cy="165" rx="218" ry="153" fill="none" stroke="#000" stroke-width="14"/><ellipse cx="230" cy="165" rx="196" ry="132" fill="none" stroke="#000" stroke-width="5"/>` + T(230, 226, 190, RC, 'Safi.', 300));
M('m-bla1', 720, 250, box(12, 12, 696, 226, 13, 6) + T(360, 192, 208, RC, 'Bla file.', 620));
M('m-bla2', 890, 230, box(10, 10, 870, 210, 10, 105) + T(445, 165, 168, RC, 'Bla légalisation.', 740));
M('m-bla3', 900, 220, `<rect x="10" y="8" width="880" height="12"/><rect x="10" y="200" width="880" height="12"/>` + T(450, 158, 160, RC, 'Bla “rje3 ghedda”.', 860));
{
  const d = fs.readFileSync(path.join(kit, 'logo/zeta-cv-logo.svg'), 'utf8').match(/ d="([^"]+)"/)[1], parts = d.split(/(?=M)/); const S = 850 / 516.26, tr = `translate(35 42) scale(${S})`;
  for (let i = 0; i < 5; i++) M('m-bar' + i, 920, 820, `<path transform="${tr}" d="${parts[i]}"/>`);
  M('m-word', 920, 820, `<path fill-rule="nonzero" transform="${tr}" d="${parts.slice(5).join('')}"/>`);
  M('m-cta', 920, 820, `<mask id="k"><rect width="920" height="820" fill="#fff"/><g fill="#000">${T(460, 502, 244, RC, 'Créer mon CV', 770)}</g><rect x="51" y="288" width="818" height="268" rx="6" fill="none" stroke="#000" stroke-width="6"/></mask><rect x="35" y="272" width="850" height="300" rx="12" mask="url(#k)"/>` + T(460, 752, 200, RC, 'Lien en bio', 640));
}
// date-stamp wheels: digits roll by, the word stops
[...'demain'].forEach((c, i) => { const seq = ['2140', '7306', '0428', '1914', '4027', '6132'][i] + c + '58'; let t = ''; [...seq].forEach((q, k) => t += `<rect y="${k * 166 + 3}" width="114" height="160" fill="${k % 2 ? '#e9dfc6' : '#f3ead4'}"/><text x="57" y="${k * 166 + 130}" text-anchor="middle" ${RC} font-size="164" fill="#26222c">${q}</text>`); add('wheel' + i, 114, 166 * 7, `<rect width="114" height="${166 * 7}" fill="#8b7f66"/>` + t); });
fs.writeFileSync(path.join(here, 'meta.json'), JSON.stringify(meta, null, 1));

const b = await chromium.launch({ channel: 'chrome' });
for (const [n, j] of Object.entries(jobs)) {
  if (only && !new RegExp(only).test(n)) continue;
  const p = await b.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.scale || 1 });
  await p.setContent(`<style>*{margin:0}svg{display:block}</style>${j.html}`); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(j.dir, n + '.png'), omitBackground: true }); await p.close();
}
await b.close(); console.log('drawn', Object.keys(jobs).length);
