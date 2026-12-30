// Five pixel men in suits, each with a Moroccan hat. Everything is drawn by code, one pixel at a time.
const INK = '#1d1420';
const buf = (w, h) => ({ w, h, d: new Array(w * h).fill(null) });
const px = (b, x, y, c) => { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < b.w && y < b.h) b.d[y * b.w + x] = c; };
const at = (b, x, y) => (x < 0 || y < 0 || x >= b.w || y >= b.h ? null : b.d[y * b.w + x]);
const rect = (b, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(b, x + i, y + j, c); };
const row = (b, y, x0, x1, c) => rect(b, x0, y, x1 - x0 + 1, 1, c);
const limb = (b, x0, y0, x1, y1, r, c) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n) - (r >> 1), y = Math.round(y0 + ((y1 - y0) * i) / n) - (r >> 1);
    for (let j = 0; j < r; j++) for (let k = 0; k < r; k++) if (r < 4 || !((j === 0 || j === r - 1) && (k === 0 || k === r - 1))) px(b, x + k, y + j, c);
  }
};
const outline = (b, c = INK) => {
  const add = [];
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (!at(b, x, y) && (at(b, x - 1, y) || at(b, x + 1, y) || at(b, x, y - 1) || at(b, x, y + 1))) add.push([x, y]);
  add.forEach(([x, y]) => px(b, x, y, c));
};
const blit = (to, b, x, y) => { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) px(to, x + i, y + j, b.d[j * b.w + i]); };
/** A part gets its own outline, so arms and lapels stay readable on top of the body. */
const part = (to, draw) => { const b = buf(to.w, to.h); draw(b); outline(b); blit(to, b, 0, 0); };

const SKIN = {
  warm: ['#f0bd91', '#d9976a', '#b06f49', '#fbd6b2'],
  tan: ['#d99b6c', '#bd7a4d', '#935733', '#edb88c'],
  deep: ['#b9774b', '#985a34', '#6f3d21', '#d29468'],
};

const MEN = [
  { id: 'karim', name: 'Karim', hat: 'tarbouche', skin: SKIN.warm, hair: ['#2a1c1a', '#4a332c'], suit: ['#2b3f78', '#1e2c58', '#3f5aa3'], tie: ['#d02f3a', '#97202c'], shirt: '#ffffff', shoe: '#5a2f22', beard: null, brow: 2 },
  { id: 'ahmed', name: 'Si Ahmed', hat: 'taqiya', skin: SKIN.tan, hair: ['#d9d6d2', '#ffffff', '#b5b1ad'], suit: ['#5b5f6b', '#42454f', '#787d8b'], tie: ['#8c2742', '#651a2e'], shirt: '#ffffff', shoe: '#26222a', beard: 'short', glasses: true, vest: ['#454954', '#353842'], brow: 2, wide: 0 },
  { id: 'brahim', name: 'Brahim', hat: 'rezza', skin: SKIN.deep, hair: ['#231815', '#4a352e', '#1a1210'], suit: ['#2f6b52', '#214c3b', '#43896b'], tie: ['#e6a532', '#b47a1c'], shirt: '#fbf3e2', shoe: '#6b3a1f', beard: 'short', brow: 3, wide: 1 },
  { id: 'hamza', name: 'Hamza', hat: 'sahara', skin: SKIN.tan, hair: ['#2a1a15', '#4d3329'], suit: ['#d9c19a', '#b3976b', '#efdcbb'], tie: ['#2f5fd0', '#1f3f96'], shirt: '#ffffff', shoe: '#8a4d2a', beard: 'stubble', brow: 2, wide: -1 },
  { id: 'driss', name: 'Driss', hat: 'fassi', skin: SKIN.tan, hair: ['#1d1518', '#3b2d30'], suit: ['#34303b', '#221f28', '#4d4858'], tie: ['#c22a38', '#8d1c29'], bow: true, shirt: '#ffffff', shoe: '#17141b', beard: 'moustache', satin: true, brow: 3, wide: 3 },
];

// ---- hats. (x, y) is the left end of the line where the hat meets the head; the head is 19 wide there. ----
const HATS = {
  tarbouche(b, x, y, sway) {
    const [c, d, l] = ['#c4262e', '#8f1822', '#e2504f'];
    for (let j = 0; j < 12; j++) { const i = Math.floor((11 - j) / 4); row(b, y - 11 + j, x + 1 + i, x + 18 - i, c); row(b, y - 11 + j, x + 1 + i, x + 4 + i, d); row(b, y - 11 + j, x + 14 - i, x + 15 - i, l); }
    row(b, y - 12, x + 5, x + 14, l); row(b, y - 11, x + 3, x + 16, c); row(b, y, x + 1, x + 18, d);
    // The tassel falls from the top over the side, and swings while he types.
    row(b, y - 13, x + 9, x + 10, INK); limb(b, x + 9, y - 12, x + 5, y - 10, 1, INK); limb(b, x + 5, y - 10, x + 4 + sway, y - 6, 1, INK);
    row(b, y - 6, x + 3 + sway, x + 5 + sway, '#e8b13c'); rect(b, x + 3 + sway, y - 5, 3, 6, INK); px(b, x + 4 + sway, y - 4, '#7a6680'); px(b, x + 4 + sway, y - 2, '#7a6680');
  },
  taqiya(b, x, y) {
    const [c, d, l] = ['#f4eee0', '#cfc4ab', '#ffffff'];
    const span = [[6, 13], [4, 15], [3, 16], [2, 17], [1, 18], [1, 18], [0, 18], [0, 18]];
    span.forEach(([p, q], j) => { row(b, y - 7 + j, x + p, x + q, c); row(b, y - 7 + j, x + p, x + p + 2, d); });
    // Crochet holes, then the knitted edge.
    for (let j = 1; j < 5; j++) for (let i = 0; i < 6; i++) { const xx = x + 3 + i * 3 + (j % 2); if (xx < x + span[j][1]) px(b, xx, y - 7 + j, d); }
    for (let i = 0; i < 19; i++) { px(b, x + i, y - 1, i % 2 ? l : d); px(b, x + i, y, i % 2 ? c : d); }
  },
  rezza(b, x, y) {
    // A white cap with a long twisted cloth around it.
    const [c, d, l, k] = ['#f2a72e', '#cc7a18', '#ffd06a', '#96530f'];
    [[6, 13], [4, 15], [3, 16], [2, 17]].forEach(([p, q], j) => { row(b, y - 10 + j, x + p, x + q, '#f8f3e8'); row(b, y - 10 + j, x + p, x + p + 2, '#d3cab7'); });
    [[1, 18], [-1, 20], [-2, 21], [-2, 21], [-2, 21], [-2, 21], [-1, 20]].forEach(([p, q], j) => { row(b, y - 6 + j, x + p, x + q, c); row(b, y - 6 + j, x + p, x + p + 2, d); });
    // The twist.
    for (let i = 0; i < 5; i++) { const a = x + i * 5 - 1; for (let j = 0; j < 7; j++) { const q = a + Math.round(j * 0.7); if (at(b, q, y - j)) px(b, q, y - j, k); if (j > 0 && j < 6 && at(b, q + 2, y - j)) px(b, q + 2, y - j, l); } }
    row(b, y, x, x + 19, d);
  },
  sahara(b, x, y) {
    const [c, d, l, k] = ['#2f5fd0', '#1f3f96', '#5d8cf0', '#152a68'];
    const span = [[6, 13], [3, 16], [1, 18], [0, 19], [-1, 20], [-2, 20], [-2, 20], [-2, 20], [-2, 20], [-1, 19]];
    span.forEach(([p, q], j) => { row(b, y - 9 + j, x + p, x + q, c); row(b, y - 9 + j, x + p, x + p + 2, d); });
    const fold = (x0, y0, x1, y1, col) => limb(b, x + x0, y + y0, x + x1, y + y1, 1, col);
    fold(-1, -1, 12, -7, k); fold(1, -1, 14, -6, l); fold(4, 0, 19, -4, k); fold(7, 0, 19, -3, l); fold(3, -6, 11, -9, l); fold(14, -8, 18, -5, d);
    // One end goes down past the ear and over the shoulder.
    for (let j = 0; j < 17; j++) { const a = x - 2 + (j > 11 ? j - 11 : 0); row(b, y + j, a, a + 4, c); px(b, a, y + j, d); px(b, a + 3, y + j, j % 5 ? c : k); px(b, a + 2, y + j, l); }
  },
  fassi(b, x, y) {
    const [c, d, w, g, u] = ['#b3202c', '#7c121d', '#fff3d6', '#1f8a63', '#e8b13c'];
    const span = [[4, 14], [2, 16], [1, 17], [1, 18], [0, 18], [0, 18], [0, 18], [0, 18], [0, 18]];
    span.forEach(([p, q], j) => { row(b, y - 8 + j, x + p, x + q, c); row(b, y - 8 + j, x + p, x + p + 1, d); });
    row(b, y - 6, x + 1, x + 17, u); row(b, y, x, x + 18, u);
    // Embroidered stars between two gold lines.
    for (let i = 0; i < 4; i++) { const m = x + 2 + i * 5; px(b, m, y - 4, w); row(b, y - 3, m - 1, m + 1, w); px(b, m, y - 2, w); px(b, m, y - 3, g); if (i < 3) { px(b, m + 2, y - 4, g); px(b, m + 3, y - 4, g); px(b, m + 2, y - 2, g); px(b, m + 3, y - 2, g); } }
  },
};

/** Head seen from three quarters, looking right. (x, y) is its top left, y is the line of the hat. */
function head(to, m, x, y, o) {
  const [s, sh, dk, hi] = m.skin, [hr, hl] = m.hair;
  const span = [[2, 18], [1, 19], [1, 19], [1, 19], [1, 19], [1, 19], [1, 19], [1, 20], [1, 21], [1, 21], [2, 20], [2, 19], [3, 19], [4, 18], [5, 17], [7, 15]];
  part(to, (b) => {
    span.forEach(([p, q], j) => { row(b, y + j, x + p, x + q, s); row(b, y + j, x + p, x + p + 2, sh); if (j > 11) row(b, y + j, x + p, x + p + 4, sh); });
    row(b, y + 15, x + 7, x + 15, sh); row(b, y + 14, x + 6, x + 9, sh);
    // Hair behind the ear, and the ear.
    const back = m.beard === 'full' ? 9 : 7;
    for (let j = 0; j < back; j++) row(b, y + j, x + (j < 5 ? 0 : 1), x + (j < 4 ? 6 : 4), hr);
    px(b, x + 2, y + 2, hl); px(b, x + 3, y + 1, hl);
    rect(b, x + 3, y + 5, 4, 5, s); px(b, x + 3, y + 5, hr); px(b, x + 6, y + 9, sh); rect(b, x + 4, y + 6, 2, 3, sh); px(b, x + 5, y + 7, dk);
    // Forehead shadow from the hat, cheek, nose.
    row(b, y + 1, x + 7, x + 19, sh); row(b, y, x + 7, x + 18, dk);
    px(b, x + 20, y + 9, sh); px(b, x + 19, y + 10, sh); px(b, x + 20, y + 7, hi); px(b, x + 20, y + 8, hi);
    rect(b, x + 9, y + 9, 2, 1, m.beard === 'full' ? sh : '#ee9a80');
    const mouth = (c) => { row(b, y + 12, x + 13, x + 16, c); px(b, x + 17, y + 11, c); };
    if (m.beard === 'full') {
      for (let j = 8; j < 16; j++) { const [p, q] = span[j]; row(b, y + j, x + Math.max(p, j < 10 ? 5 : p), x + (j < 10 ? 7 : j < 11 ? 9 : q), hr); }
      row(b, y + 10, x + 11, x + 18, hr); row(b, y + 16, x + 7, x + 16, hr); row(b, y + 17, x + 9, x + 14, hr);
      row(b, y + 12, x + 13, x + 16, '#e07a6a'); px(b, x + 8, y + 13, hl); px(b, x + 11, y + 14, hl); px(b, x + 14, y + 15, hl); px(b, x + 7, y + 11, hl);
    } else if (m.beard === 'short') {
      for (let j = 9; j < 16; j++) { const [p, q] = span[j]; row(b, y + j, x + Math.max(p, 4), x + (j < 11 ? 6 : j < 13 ? 9 : q), hr); }
      row(b, y + 10, x + 12, x + 18, hr); row(b, y + 11, x + 10, x + 11, hr); row(b, y + 11, x + 19, x + 19, hr); row(b, y + 13, x + 9, x + 18, hr); row(b, y + 12, x + 13, x + 16, '#c96a5c');
      px(b, x + 13, y + 10, hl); px(b, x + 16, y + 10, hl); row(b, y + 15, x + 7, x + 15, m.hair[2]); px(b, x + 10, y + 14, hl); px(b, x + 14, y + 14, hl);
    } else if (m.beard === 'moustache') {
      row(b, y + 10, x + 11, x + 18, hr); row(b, y + 11, x + 9, x + 19, hr); px(b, x + 8, y + 10, hr); px(b, x + 20, y + 10, hr); px(b, x + 12, y + 10, hl); px(b, x + 16, y + 10, hl);
      row(b, y + 13, x + 13, x + 16, '#a5483e');
    } else {
      if (m.beard === 'stubble') for (let j = 10; j < 16; j++) for (let i = span[j][0] + 2; i <= span[j][1]; i++) if ((i + j) % 2 && !(j < 13 && i > 10)) px(b, x + i, y + j, dk);
      mouth('#8e3b35'); px(b, x + 12, y + 11, sh); if (o.happy) { rect(b, x + 13, y + 11, 4, 1, '#ffffff'); row(b, y + 12, x + 13, x + 16, '#8e3b35'); }
    }
    // Eyes: down at the keys while typing.
    const dn = o.typing ? 1 : 0;
    [10, 16].forEach((i, n) => {
      if (o.blink) row(b, y + 7, x + i, x + i + 2, INK);
      else { rect(b, x + i, y + 4 + dn, 2, 4 - dn, INK); px(b, x + i, y + 4 + dn, '#ffffff'); }
      const by = y + 2 + (o.typing ? 1 : 0); row(b, by, x + i - 1 + n, x + i + 1 + n, m.glasses ? '#f3f0ec' : hr); if (m.brow > 2) row(b, by + 1, x + i - 1 + n * 2, x + i + n * 2, hr);
    });
    if (m.glasses) {
      const g = '#3a2b26';
      [8, 15].forEach((i) => { row(b, y + 3, x + i, x + i + 4, g); row(b, y + 9, x + i, x + i + 4, g); rect(b, x + i - 1, y + 4, 1, 5, g); rect(b, x + i + 5, y + 4, 1, 5, g); px(b, x + i + 3, y + 4, '#ffffff'); px(b, x + i + 4, y + 5, '#ffffff'); });
      row(b, y + 5, x + 4, x + 6, g);
    }
  });
  part(to, (b) => HATS[m.hat](b, x, y, o.sway || 0));
}

/** Jacket, shirt and tie. (cx, y) is the middle of the neck line. */
function torso(to, m, cx, y, h) {
  const [c, d, l] = m.suit, w = 10 + (m.wide || 0), v = cx + 2;
  part(to, (b) => {
    for (let j = 0; j < h; j++) { const e = j === 0 ? w - 3 : j === 1 ? w - 1 : j > h - 5 && m.wide > 1 ? w + 1 : w; row(b, y + j, cx - e, cx + e, c); row(b, y + j, cx - e, cx - e + 3, d); if (j > 1) px(b, cx + e - 1, y + j, l); }
    // Shirt in a V, then the tie.
    const deep = 11;
    for (let j = 0; j < deep; j++) { const e = Math.round(5 - (j * 5) / deep); row(b, y + j, v - e, v + e, m.vest && j > 5 ? m.vest[0] : m.shirt); }
    if (m.vest) { for (let j = 6; j < 14; j++) row(b, y + j, v - 2, v + 2, m.vest[0]); px(b, v, y + 8, '#c9ccd6'); px(b, v, y + 11, '#c9ccd6'); }
    const [t, td] = m.tie;
    if (m.bow) { rect(b, v - 4, y + 1, 3, 4, t); rect(b, v + 2, y + 1, 3, 4, t); rect(b, v - 1, y + 2, 3, 2, td); px(b, v - 4, y + 1, m.shirt); px(b, v + 4, y + 1, m.shirt); px(b, v, y + 7, '#8b8792'); px(b, v, y + 9, '#8b8792'); }
    else { row(b, y + 1, v - 1, v + 1, t); row(b, y + 2, v, v, td); for (let j = 3; j < (m.vest ? 6 : 10); j++) row(b, y + j, v - 1, v + (j < 9 ? 1 : 0), t); for (let j = 4; j < (m.vest ? 6 : 9); j += 2) px(b, v - 1 + (j % 4 ? 1 : 0), y + j, td); }
    px(b, v - 2, y, '#dfe3ec'); px(b, v + 2, y, '#dfe3ec');
    // Lapels.
    const lap = m.satin ? '#6b6577' : l;
    for (let j = 0; j < deep + 1; j++) { const e = Math.round(5 - (j * 5) / deep), a = j < 3 ? 1 + j : j < 5 ? 3 : j < 9 ? 2 : 1; row(b, y + j, v - e - a, v - e - 1, lap); row(b, y + j, v + e + 1, v + e + Math.min(a, 2), lap); px(b, v - e - a - 1, y + j, d); px(b, v + e + Math.min(a, 2) + 1, y + j, d); }
    // Front edge, buttons, pockets and a pocket square.
    for (let j = deep + 1; j < h; j++) px(b, v + (j > h - 4 ? j - h + 4 : 0), y + j, d);
    px(b, v - 2, y + deep + 2, '#f0d9a0'); px(b, v - 2, y + deep + 5, '#f0d9a0');
    row(b, y + h - 6, cx - w + 4, cx - w + 7, d); row(b, y + h - 6, cx + w - 4, cx + w - 2, d);
    rect(b, cx + w - 3, y + 6, 2, 1, '#ffffff'); px(b, cx + w - 2, y + 5, m.tie[0]); row(b, y + 7, cx + w - 4, cx + w - 1, d);
  });
}

const hand = (b, m, x, y) => { rect(b, x - 2, y - 1, 4, 4, m.skin[0]); row(b, y + 2, x - 2, x + 1, m.skin[1]); px(b, x - 2, y - 1, m.skin[1]); };
function arm(to, m, pts, far) {
  const [c, d, l] = m.suit;
  part(to, (b) => {
    const [[x0, y0], [x1, y1], [x2, y2]] = pts;
    limb(b, x0, y0, x1, y1, 6, far ? d : c); limb(b, x1, y1, x2, y2, 5, far ? d : c);
    if (!far) { limb(b, x0 - 2, y0, x1 - 2, y1, 1, d); limb(b, x0 + 1, y0 - 1, x1 + 1, y1 - 1, 1, l); limb(b, x1, y1 + 2, x2, y2 + 2, 1, d); }
    const n = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / n, uy = (y2 - y1) / n;
    limb(b, x2 + ux * 2, y2 + uy * 2, x2 + ux * 2, y2 + uy * 2, 4, m.shirt); hand(b, m, x2 + ux * 5, y2 + uy * 5);
  });
}

/** Standing. (x, y) is the ground between his feet. */
function stand(to, m, x, y, t, o = {}) {
  const up = Math.floor(t * 1.6) % 2, w = m.wide || 0, [c, d, l] = m.suit;
  const hip = y - 17, neck = hip - 21 + up;
  part(to, (b) => { [[-7 - Math.max(0, w - 1), 1], [2, 0]].forEach(([i, back]) => { rect(b, x + i, hip, 7, 14, back ? d : c); rect(b, x + i + 5, hip, 1, 14, back ? c : l); rect(b, x + i, hip, 1, 14, d); rect(b, x + i - 1, y - 4, 10, 4, m.shoe); row(b, y - 4, x + i, x + i + 5, INK); px(b, x + i + 7, y - 3, '#ffffff'); row(b, y - 1, x + i - 1, x + i + 8, INK); }); });
  arm(to, m, [[x + 10 + w, neck + 5], [x + 12 + w, neck + 11], [x + 12 + w, neck + 15]], true);
  torso(to, m, x, neck, 22);
  arm(to, m, [[x - 10 - w, neck + 5], [x - 12 - w, neck + 11], [x - 12 - w, neck + 15]], false);
  head(to, m, x - 9, neck - 15, { blink: o.blink, sway: 0, happy: o.happy });
}

const WOOD = ['#a8623a', '#7d4427', '#c98350'];
function machine(b, x, y, beat, done) {
  // The page first: it comes up out of the roller, one line at a time.
  const lines = Math.min(9, done), high = 7 + lines * 2.5, top = Math.round(y - 15 - high), left = x + 8;
  part(b, (p) => {
    rect(p, left, top, 21, y - 14 - top, '#ffffff'); rect(p, left, top, 1, y - 14 - top, '#d9dce6');
    if (lines > 0) rect(p, left + 3, top + 3, 9, 2, INK);
    if (lines > 1) rect(p, left + 15, top + 3, 4, 4, '#8fb4d9');
    for (let i = 1; i < lines; i++) { const yy = top + 5 + Math.round(i * 2.5); if (yy < y - 15) rect(p, left + 3, yy, (i === lines - 1 ? 4 + (beat % 3) * 4 : [14, 11, 15, 9][i % 4]) - (i < 2 ? 3 : 0), 1, i % 4 === 3 ? '#0066cc' : '#8b90a0'); }
  });
  part(b, (p) => { const s = done % 2; rect(p, x + 4 + s, y - 16, 29, 4, '#2c2733'); row(p, y - 16, x + 5 + s, x + 31 + s, '#5d5669'); rect(p, x + 2 + s, y - 15, 2, 2, '#e8b13c'); rect(p, x + 33 + s, y - 15, 2, 2, '#e8b13c'); });
  part(b, (p) => {
    const [c, d, l] = ['#c5432f', '#8d2a20', '#e46b50'];
    for (let j = 0; j < 12; j++) { const i = Math.max(0, 6 - j); row(p, y - 12 + j, x + i - (j > 6 ? (j - 6) * 1 : 0), x + 33, c); }
    row(p, y - 12, x + 7, x + 32, l); rect(p, x + 31, y - 11, 3, 11, d); row(p, y - 1, x - 5, x + 33, d);
    // Keys, one of them pressed.
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const hit = (i * 3 + j) % 7 === beat % 7; rect(p, x + 3 - j * 2 + i * 3, y - 9 + j * 3 + (hit ? 1 : 0), 2, 1 + (hit ? 0 : 1), j === 1 && i === 3 ? '#e8b13c' : '#fff3d6'); }
    rect(p, x + 25, y - 9, 5, 3, '#fff3d6'); row(p, y - 8, x + 26, x + 28, '#8d2a20');
  });
}

/** At the desk, typing the CV. The scene is 116 wide and 92 high. */
function typing(to, m, t) {
  const beat = Math.floor(t * 9), b1 = beat % 2, desk = 72, cx = 32, w = m.wide || 0;
  const cycle = Math.floor(t * 1.5) % 13, neck = 44 + (Math.floor(t * 4.5) % 2);
  arm(to, m, [[cx + 10 + w, neck + 5], [cx + 15, neck + 14], [cx + 27, desk - 11 + (b1 ? 0 : 2)]], true);
  torso(to, m, cx, neck, 30);
  head(to, m, cx - 8, neck - 15, { typing: cycle < 10, blink: Math.floor(t * 5) % 16 === 0, sway: [0, -1, 0, 1][Math.floor(t * 6) % 4], happy: cycle >= 10 });
  machine(to, 66, desk, beat, Math.min(cycle, 9));
  arm(to, m, [[cx - 8 - w, neck + 6], [cx - 3, neck + 18], [cx + 22, desk - 6 + (b1 ? 2 : 0)]], false);
  part(to, (b) => { rect(b, 3, desk, 110, 5, WOOD[0]); row(b, desk, 3, 112, WOOD[2]); row(b, desk + 4, 3, 112, WOOD[1]); });
  part(to, (b) => { rect(b, 7, desk + 6, 102, 14, WOOD[1]); for (let i = 0; i < 9; i++) { const c = 13 + i * 11; [[0, 3], [1, 2], [2, 1], [3, 0], [2, 1], [1, 2], [0, 3]].forEach(([e], j) => row(b, desk + 9 + j, c - e, c + e, WOOD[0])); px(b, c, desk + 12, '#e8b13c'); } });
}
const paint = (c, b, x, y, s) => { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const q = b.d[j * b.w + i]; if (q) { c.fillStyle = q; c.fillRect(x + i * s, y + j * s, s, s); } } };
if (typeof module !== 'undefined') module.exports = { MEN, buf, stand, typing };
