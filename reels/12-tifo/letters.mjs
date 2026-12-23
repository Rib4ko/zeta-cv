// Condensed poster letters on the sheet grid. A sheet's place is 16 x 28 px, so every shape is measured in px and
// a sheet is "on" when more than half of it lies in the stroke. Skeletons follow Inter Bold (its own samples went blotchy this narrow).
import fs from "fs";
const CW = 16, CH = 28, ROWS = 19, H = ROWS * CH, S = 48, B = 56;
const seg = (x, y, x1, y1, x2, y2, hw) => { // slanted stem, hw = half width measured across x
  const t = (y - y1) / (y2 - y1); return t >= -.001 && t <= 1.001 && Math.abs(x - (x1 + (x2 - x1) * t)) <= hw; };
const rr = (x, y, x0, y0, x1, y1, rx, ry) => { if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const dx = Math.max(x0 + rx - x, x - x1 + rx, 0) / rx, dy = Math.max(y0 + ry - y, y - y1 + ry, 0) / ry; return dx * dx + dy * dy <= 1; };
const ring = (x, y, W, y0 = 0, y1 = H) => rr(x, y, 0, y0, W, y1, 46, 80) && !rr(x, y, S, y0 + B, W - S, y1 - B, 14, 24);
const G = {
  N: (x, y, W) => x < S || x > W - S || seg(x, y, S * .55, 0, W - S * .55, H, 30),
  E: (x, y, W) => x < S || y < B || y > H - B || (y > 9 * CH - 28 && y < 10 * CH && x < W - 16),
  F: (x, y, W) => x < S || y < B || (y > 8 * CH && y < 10 * CH && x < W - 16),
  L: (x, y, W) => x < S || y > H - B,
  I: () => true,
  H: (x, y, W) => x < S || x > W - S || (y > 8 * CH && y < 10 * CH),
  O: ring,
  C: (x, y, W) => ring(x, y, W) && !(x > W / 2 && y > 6 * CH && y < 13 * CH),
  S: (x, y, W) => { const m = H / 2, k = CH; // two open bowls joined by a slanted spine
    if (y < 7 * k) return ring(x, y, W, 0, 24 * k) && !(x > W / 2 && y > 5 * k);
    if (y > 12 * k) return ring(x, y, W, -5 * k, H) && !(x < W / 2 && y < 14 * k);
    return seg(x, y, S * .55, 6.6 * k, W - S * .55, 12.4 * k, 34); },
  V: (x, y, W) => seg(x, y, S / 2, 0, W / 2 - 2, H, 25) || seg(x, y, W - S / 2, 0, W / 2 + 2, H, 25),
  A: (x, y, W) => seg(x, y, W / 2, 0, S / 2, H, 25) || seg(x, y, W / 2, 0, W - S / 2, H, 25) || (y > 12 * CH && y < 14 * CH && x > S * .7 && x < W - S * .7),
  Y: (x, y, W) => y < 10 * CH ? seg(x, y, S / 2, 0, W / 2, 10.5 * CH, 26) || seg(x, y, W - S / 2, 0, W / 2, 10.5 * CH, 26) : Math.abs(x - W / 2) < 25,
  D: (x, y, W) => x < S || (rr(x, y, -80, 0, W, H, 60, 90) && !rr(x, y, -80, B, W - S, H - B, 20, 40)),
  K: (x, y, W) => x < S || seg(x, y, W - S / 2, 0, S * .8, 10.5 * CH, 27) || (y > 8 * CH && seg(x, y, S * .9, 7.5 * CH, W - S / 2, H, 27)),
  R: (x, y, W) => x < S || (y < 11 * CH && rr(x, y, -80, 0, W, 11 * CH, 60, 80) && !rr(x, y, -80, B, W - S, 9 * CH, 16, 24)) || (y >= 11 * CH && seg(x, y, W * .56, 11 * CH, W - S / 2, H, 25)),
  "?": (x, y, W) => y > H - B ? Math.abs(x - W / 2) <= 25 : y > 14.5 * CH ? false : y < 6 * CH ? ring(x, y, W, 0, 20 * CH) && !(x < W / 2 && y > 4 * CH)
    : y < 10 * CH ? seg(x, y, W - S / 2, 6 * CH, W / 2, 10.5 * CH, 25) : Math.abs(x - W / 2) <= 25,
};
const glyph = (ch, cols) => Array.from({ length: ROWS }, (_, j) => Array.from({ length: cols }, (_, i) => { let n = 0;
  for (let a = 0; a < 6; a++) for (let q = 0; q < 6; q++) if (G[ch]((i + (a + .5) / 6) * CW, (j + (q + .5) / 6) * CH, cols * CW)) n++; return n > 17 ? "#" : "."; }).join(""));
const line = (t, w, gap) => { const g = [...t].map((c, i) => c === " " ? Array(ROWS).fill(".".repeat(w[i])) : glyph(c, w[i])); return Array.from({ length: ROWS }, (_, j) => g.map(r => r[j]).join(".".repeat(gap))); };
const W = { NEFS: line("NEFS", [13, 12, 12, 13], 2), "L CV": line("L CV", [11, 5, 13, 15], 2), LKOL: line("LKOL", [11, 15, 14, 11], 2), "CHI?": line("CHI?", [14, 14, 4, 14], 3),
  KOL: line("KOL", [15, 14, 12], 2), OFFRE: line("OFFRE", [10, 9, 9, 10, 9], 2), CV: line("CV", [14, 16], 2), DYALHA: line("DYALHA", [8, 9, 9, 7, 8, 9], 1) };
fs.writeFileSync("src/letters.json", JSON.stringify(W));
if (process.argv[2]) for (const k in W) console.log(k, W[k][0].length + "\n" + W[k].join("\n").replaceAll(".", " "));
