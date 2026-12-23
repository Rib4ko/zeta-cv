// drawing helpers for the Ronda deck: tapered shapes, printed-ink filters, rasteriser
import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
export const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")).replace(/%20/g, " ");
const CH = `${process.env.USERPROFILE}/.cache/hyperframes/chrome/chrome-headless-shell/win64-152.0.7977.30/chrome-headless-shell-win64/chrome-headless-shell.exe`;
export const K = "#1d1614", RED = "#D4322C", YEL = "#F2B632", BLU = "#2B5BA8", GRN = "#2E8B57", CARD = "#FBF3DF";
export const f = (n) => (+n).toFixed(1);
export function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// closed smooth path through points (catmull-rom)
export function blob(p, k = 6) {
  const n = p.length; let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += `C${f(b[0] + (c[0] - a[0]) / k)} ${f(b[1] + (c[1] - a[1]) / k)} ${f(c[0] - (e[0] - b[0]) / k)} ${f(c[1] - (e[1] - b[1]) / k)} ${f(c[0])} ${f(c[1])}`; }
  return d + "Z";
}
// tapered finger: pts [[x,y,r],...] base to tip
export function taper(pts, tipk = 1) {
  const P = []; const n = pts.length;
  for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(n - 1, i + 2)];
    for (let j = 0; j < 8; j++) { const t = j / 8, q = [0, 1, 2].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t * t * t)); P.push(q); } }
  P.push(pts[n - 1]);
  const L = [], R = []; let ang = 0;
  for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = -Math.sin(ang), ny = Math.cos(ang), r = P[i][2]; L.push([P[i][0] + nx * r, P[i][1] + ny * r]); R.push([P[i][0] - nx * r, P[i][1] - ny * r]); }
  const e = P[P.length - 1], cap = [];
  for (let s = 1; s < 8; s++) { const t = Math.PI / 2 - (s / 8) * Math.PI; const u = Math.cos(t) * e[2] * tipk, v = Math.sin(t) * e[2]; cap.push([e[0] + Math.cos(ang) * u - Math.sin(ang) * v, e[1] + Math.sin(ang) * u + Math.cos(ang) * v]); }
  const all = [...L, ...cap, ...R.reverse()];
  return "M" + all.map((q) => f(q[0]) + " " + f(q[1])).join("L") + "Z";
}
// ink filters: "rough" bends the edge of a line, "worn" eats small holes in it
export const defs = (s = 1, seed = 3) => `<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${0.022 / s}" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${7 * s}" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="worn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${0.022 / s}" numOctaves="2" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${7 * s}" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="${0.35 / s}" numOctaves="3" seed="${seed + 8}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6.4" result="h"/><feComposite in="d" in2="h" operator="in"/></filter>`;
export function shoot(name, w, h, body, { scale = 1, jpg = false, css = "" } = {}) {
  const tmp = path.join(HERE, "assets/svg/_t.html"), out = path.join(HERE, "assets/art", name + ".png");
  writeFileSync(tmp, `<!doctype html><meta charset="utf8"><style>@font-face{font-family:Elephant;src:url(../fonts/Elephant.ttf)}@font-face{font-family:Inter;font-weight:700;src:url(../fonts/Inter-Bold.ttf)}*{margin:0;padding:0}html,body{width:${w}px;height:${h}px;overflow:hidden;background:transparent}svg{display:block}${css}</style>${body}`);
  execFileSync(CH, ["--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--default-background-color=00000000", `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`, `--screenshot=${out}`, "--virtual-time-budget=2000", "file:///" + tmp.replace(/\\/g, "/").replace(/ /g, "%20")], { stdio: "ignore" });
  if (jpg) { execFileSync("ffmpeg", ["-v", "error", "-y", "-i", out, "-q:v", "2", out.replace(".png", ".jpg")]); rmSync(out); }
}
export const svg = (w, h, inner, vb) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb || `0 0 ${w} ${h}`}">${inner}</svg>`;
