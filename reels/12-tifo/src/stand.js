// The stand: grid, sheets, waves, camera, concrete, rails, flags, drummer and capo.
const CW = 16, CH = 28, X0 = -20, Y0 = 132, COLS = 70, ROWS = 57, AR = 26, AC = 33; // AR, AC = Amine's place
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, prog = (t, a, d) => clamp((t - a) / d);
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, eout = k => 1 - Math.pow(1 - k, 3), ein = k => k * k * k, back = k => { const c = 1.5; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const PAPER = "#F7F3EA", COB = "#1F4FD1", SUN = "#FFC21A", BLK = "#16161A";
const COLS4 = [PAPER, COB, SUN, BLK], WHITE = 0, COBALT = 1, YEL = 2, BLACK = 3, PAGE = 4, TINT = 5;
const aisle = c => (c > 1 && c < 4) || (c > 62 && c < 65), door = (r, c) => c > 44 && c < 53 && r > 44 && r < 51;
const cells = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (r === 22 || aisle(c) || door(r, c)) continue;
  const h = k => hash(r + 3, c + 11, k); cells.push({ r, c, x: X0 + (c + .5) * CW + (h(1) - .5) * 1.1, y: Y0 + r * CH + (h(2) - .5) * 2.2, tilt: (h(3) - .5) * .075, who: h(4) * 48 | 0, j: h(5), late: h(6) > .982 ? .25 + h(7) * .5 : 0, ph: h(8), sh: h(9), tint: h(10), up: h(11) > .994 }); }
const cellAt = {}; cells.forEach(k => cellAt[k.r + "," + k.c] = k);
const near = (dr, dc) => cellAt[(AR + dr) + "," + (AC + dc)];
// the cast around Amine, chosen so that no two neighbours look alike
[[0, -1, 3], [0, 1, 1], [0, -2, 9], [0, 2, 7], [-1, -1, 4], [-1, 0, 6], [-1, 1, 10], [1, -1, 2], [1, 0, 29], [1, 1, 15], [1, -2, 11], [1, 2, 12], [-1, -2, 5], [-1, 2, 0], [2, -1, 8], [2, 0, 20], [2, 1, 26], [-2, 0, 16], [-2, 1, 17], [-2, -1, 14]].forEach(([a, b, w]) => { const k = near(a, b); if (k) { k.who = w; k.up = false; k.late = 0; k.tilt *= 1.2; } });
near(1, 1).up = true; const AM = near(0, 0); AM.who = 48; AM.late = 0; AM.up = false; AM.tilt = 0; AM.x = X0 + (AC + .5) * CW;
// what each place shows in each picture
const lay = (lines, on, off, extra) => { const m = new Uint8Array(ROWS * COLS).fill(off); lines.forEach(([k, r0]) => { const g = LET[k], w = g[0].length, c0 = 5 + ((57 - w) >> 1); g.forEach((s, j) => [...s].forEach((ch, i) => { if (ch === "#") m[(r0 + j) * COLS + c0 + i] = extra ? extra(k, i, w) : on; })); }); return m; };
const PIC = [lay([["NEFS", 2], ["L CV", 24]], WHITE, COBALT), lay([["LKOL", 2], ["CHI?", 24]], WHITE, BLACK, (k, i, w) => k === "CHI?" && i > w - 15 ? YEL : WHITE),
  new Uint8Array(ROWS * COLS).fill(PAGE), new Uint8Array(ROWS * COLS), lay([["KOL", 2], ["OFFRE", 24]], BLACK, YEL), lay([["CV", 2], ["DYALHA", 24]], YEL, COBALT)];
cells.forEach(k => PIC[3][k.r * COLS + k.c] = TINT + (k.tint * 49 | 0));
const EV = [[1, 1.28, k => k.x / 1080 * .5 + k.r * .003], [2, 3.1, k => k.r / ROWS * .42 + Math.abs(k.x - 540) / 2600], [3, 11.66, k => Math.hypot(k.x - AM.x, k.y - AM.y) / 900 * 1.05], [4, 13.12, k => k.tint * .3], [5, 14.85, k => (1080 - k.x) / 1080 * .42 + (ROWS - k.r) * .003]];
const FL = .24, evT = (k, e) => e[1] + e[2](k) + k.j * .1 + k.late * (e[0] === 4 ? .3 : 1);
function stateOf(k, t) { const i = k.r * COLS + k.c; let a = PIC[0][i], b = a, q = 1; for (const e of EV) { const s = evT(k, e); if (t < s) break; a = b; b = PIC[e[0]][i]; q = clamp((t - s) / FL); } return [a, b, q]; }

// ---- sprites, made once ----
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const mips = (im, ws) => { let s = im, o = []; for (const w of ws) { const h = w * im.height / im.width; while (s.width > w * 2.2) { const n = mk(s.width / 2, s.height / 2), x = n.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, n.width, n.height); s = n; } const n = mk(w, h), x = n.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, n.width, n.height); o.push(n); s = n; } return o; };
const pick = (m, w) => { let r = m[0]; for (const c of m) if (c.width >= w * .96) r = c; return r; };
let bodyS = {}, pageM, tifoM, tints = [];
function prepare(IM) {
  for (const U of [32, 110]) bodyS[U] = PEOPLE.map((p, i) => { const c = mk(1.3 * U, 1.7 * U), x = c.getContext("2d"); x.scale(U, U); x.translate(.65, -.95); person(x, p, { look: ((i * 7) % 5 - 2) * .16 }); return c; });
  pageM = mips(IM["im-same"], [1100, 500, 260, 120, 60, 30, 15]); tifoM = mips(IM["im-tifo"], [1300, 720, 360, 160, 80, 40, 28]);
  const col = [COB, SUN, "#D8432B", "#8CC4EE", "#F58220", PAPER, "#F3B2BE"], src = ["pg-imane", "pg-ligne", "pg-guichet", "pg-barber-casablanca", "pg-taxi-rabat", "pg-musee", "pg-copier-vente"].map(i => mips(IM[i], [30])[0]);
  for (const cc of col) for (const s of src) { const n = mk(30, 42), x = n.getContext("2d"); x.drawImage(s, 0, 0, 30, 42); x.globalCompositeOperation = "multiply"; x.fillStyle = cc; x.fillRect(0, 0, 30, 42); tints.push(n); }
}
const SHV = COLS4.map(h => [0, .05, .1].map(k => mixc(h, k * .75)));

// ---- one sheet, at the origin: top edge y 0, u = size of a unit ----
function sheet(c, u, kind, sh, up) {
  const w = .95 * u, h = HK * u, x = -w / 2, px = u > 1 ? TS : TS * CW; // screen px per local px
  if (kind < 4) { c.fillStyle = SHV[kind][sh * 3 | 0]; c.fillRect(x, 0, w, h); }
  else if (kind === PAGE) { const m = pick(pageM, w * px); if (up) { c.save(); c.translate(0, h); c.scale(-1, -1); c.drawImage(m, x, 0, w, h); c.restore(); } else c.drawImage(m, x, 0, w, h); if (sh > .5) { c.fillStyle = "rgba(60,50,40,.07)"; c.fillRect(x, 0, w, h); } }
  else c.drawImage(tints[kind - TINT], x, 0, w, h);
  if (px * u > 60) { // seen from close: a soft bend, a fold, the edge
    c.fillStyle = "rgba(70,60,50,.10)"; c.beginPath(); c.moveTo(x + w, 0); c.lineTo(x + w * (.7 + sh * .2), 0); c.quadraticCurveTo(x + w * .82, h * .5, x + w * (.62 + sh * .3), h); c.lineTo(x + w, h); c.fill();
    if (sh > .35) { c.strokeStyle = "rgba(90,80,70,.22)"; c.lineWidth = u * .006; c.beginPath(); c.moveTo(x, h * .5); c.lineTo(x + w, h * (.495 + sh * .01)); c.stroke(); } }
}
let HK = 1.325; // sheet height: a touch taller from far away, so the letters stay solid
let TS = 1; // screen px per world px, for choosing sprites
const WHISTLE = [3.95, 4.42, 4.86, 5.3];
function cellDraw(c, k, t, U) {
  const [a, b, q] = stateOf(k, t), flip = q < 1 ? Math.sin(q * Math.PI) : 0; let y = k.y - flip * 4.5;
  const jt = evT(k, EV[2]), ja = clamp((t - jt) / .3) * clamp((13.7 - t) / .5); if (ja > 0) y -= Math.abs(Math.sin(Math.PI * ((t - 11.6) / .42 + k.ph * .16))) * 6.5 * ja;
  const live = Math.sin(t * (2.1 + k.ph * 1.6) + k.ph * 40), near1 = k.r === AR && Math.abs(k.c - AC) === 1;
  c.save(); c.translate(k.x, y);
  const big = U >= 110 || (U > 60 && k.r > 0 && false), full = U > 105, p = PEOPLE[k.who], drop = near1 ? eio(prog(t, 9.25, .5)) * .0 : 0;
  if (full) { const dc = AC - k.c, dr = AR - k.r, tn = eio(prog(t, 9.2 + k.ph * .3, .35)) * clamp((14 - t) * 2), look = lerp(((k.who * 7) % 5 - 2) * .16 + live * .05, clamp(Math.sign(dc) * 1.1, -1.1, 1.1), Math.abs(dr) < 2 && Math.abs(dc) < 4 ? tn : 0);
    const wh = k.who % 3 === 1 && WHISTLE.some(w => t > w && t < w + .42) ? .5 : (near1 && tn > .6 ? .35 : 0), bl = Math.abs(((t * .37 + k.ph * 3) % 1) - .5) < .02;
    c.save(); c.scale(CW, CW); person(c, p, { look, mouth: wh, blink: bl, brow: near1 ? tn * .9 : 0, tilt: live * .02 }); c.restore(); }
  else { const S = U > 40 ? 110 : 32; c.drawImage(bodyS[S][k.who], -.65 * CW, .95 * CW, 1.3 * CW, 1.7 * CW); }
  const sy = q < 1 ? Math.max(.05, Math.abs(Math.cos(q * Math.PI))) : 1, h = HK * CW;
  c.rotate(k.tilt + live * .008 + flip * (k.ph - .5) * .5);
  if (!full || true) { c.fillStyle = "rgba(20,14,12,.30)"; c.fillRect(-.36 * CW, h - .2, .72 * CW, .055 * CW); }
  c.translate(0, h * (1 - sy) * .5); c.scale(1, sy); sheet(c, CW, q < .5 ? a : b, k.sh, k.up && b >= PAGE);
  c.scale(1, 1 / sy); if (full) { c.scale(CW, CW); hand(c, p, -1, -.4, 1.29 * sy, 0); hand(c, p, 1, .4, 1.29 * sy, 0); }
  c.restore();
}
// ---- camera ----
const lens = (A, B, k) => { const s = Math.exp(lerp(Math.log(A.s), Math.log(B.s), k)), u = (1 / s - 1 / A.s) / (1 / B.s - 1 / A.s || 1); return { s, x: lerp(A.x, B.x, u), y: lerp(A.y, B.y, u) }; };
const C0 = { x: 540, y: 960, s: 1 }, C1 = { x: 517, y: 876, s: 17.6 }, HY = AM.y + 1.42 * CW, C2 = { x: AM.x, y: HY - 1.0, s: 25 }, C3 = { x: AM.x, y: HY - 16.6, s: 25 };
const push = k => 1 - Math.pow(1 - k, 2.3) * (1 + .0 * k);
function camera(t) {
  if (t < 3.55) return C0; if (t < 5.65) { const k = prog(t, 3.55, 1.75); return lens(C0, C1, clamp(k * k * (3 - 2 * k) * .35 + push(k) * .65)); }
  if (t < 8.7) return lens(C1, C2, eio(prog(t, 5.6, .55))); if (t < 10.55) { const k = eio(prog(t, 8.72, .42)); return { x: C2.x, y: lerp(C2.y, C3.y, k), s: 25 }; }
  const k = prog(t, 10.55, .95); return lens(C3, C0, eio(k)); }
// ---- concrete, rails, stairs ----
function scenery(c, t, U) {
  c.fillStyle = "#F0D3A0"; c.fillRect(-60, -60, 1200, 260); c.fillStyle = "#8E8A84"; c.fillRect(-60, 96, 1200, 60); c.fillStyle = "#A8A39B"; c.fillRect(-60, 92, 1200, 7); // back wall of the top row
  for (let i = 0; i < 9; i++) { c.fillStyle = "#7B7771"; c.fillRect(30 + i * 128 + (i % 2) * 9, 99, 3, 40); }
  c.fillStyle = "#3E3A37"; c.fillRect(-60, 138, 1200, 1700);
  for (const x of [12, 988]) { c.fillStyle = "#8E8A84"; c.fillRect(x - 1, 132, 34, 1610); for (let r = 0; r < ROWS * 2; r++) { const y = 132 + r * 14; c.fillStyle = "#A39E96"; c.fillRect(x - 1, y, 34, 7); c.fillStyle = "#5D5953"; c.fillRect(x - 1, y + 12, 34, 2); } c.fillStyle = "#E0B53A"; for (let r = 0; r < ROWS; r += 1) c.fillRect(x - 1, 132 + r * 28, 34, 1.6); }
}
function railing(c, y, x1, x2) { c.strokeStyle = "#4A4743"; c.lineWidth = 3; c.beginPath(); for (let x = x1; x <= x2; x += 54) { c.moveTo(x, y); c.lineTo(x, y + 20); } c.stroke(); c.strokeStyle = "#DAD5CB"; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.stroke(); c.strokeStyle = "#6A665F"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y + 2); c.lineTo(x2, y + 2); c.moveTo(x1, y + 10); c.lineTo(x2, y + 10); c.stroke(); }
function walkway(c) { const y = Y0 + 22 * CH + 1; c.fillStyle = "#9A958D"; c.fillRect(-60, y, 1200, 27); c.fillStyle = "#B5B0A6"; c.fillRect(-60, y, 1200, 4); c.fillStyle = "#6F6B64"; c.fillRect(-60, y + 22, 1200, 5); for (let i = 0; i < 12; i++) { c.fillStyle = "rgba(70,64,58,.35)"; c.fillRect(20 + i * 97 + hash(i, 4) * 40, y + 4, 2 + hash(i, 5) * 3, 10 + hash(i, 6) * 9); } railing(c, y - 1, -20, 1100); }
function doorway(c) { const x = X0 + 45 * CW, y = Y0 + 45 * CH, w = 8 * CW, h = 6 * CH; c.fillStyle = "#A39E96"; c.fillRect(x - 5, y - 4, w + 10, h + 6); c.fillStyle = "#C2BDB3"; c.fillRect(x - 5, y - 4, w + 10, 5); c.fillStyle = "#211E1C"; c.fillRect(x + 7, y + 10, w - 14, h - 8); c.fillStyle = "#34302C"; c.beginPath(); c.moveTo(x + 7, y + 10); c.lineTo(x + 34, y + 10); c.lineTo(x + 34, y + h - 26); c.lineTo(x + 7, y + h + 2); c.fill();
  for (let i = 0; i < 3; i++) { c.fillStyle = ["#6F6B64", "#8E8A84", "#A39E96"][i]; c.fillRect(x + 7, y + h - 20 + i * 7, w - 14, 7); }
  c.save(); c.translate(x + 74, y + 70); c.scale(27, 27); c.translate(0, -1.1); person(c, PEOPLE[16], { noArms: 1, look: -.5 }); c.fillStyle = "#F4E04A"; c.fillRect(-.42, 1.95, .84, 1.4); c.fillStyle = "#D9D4C8"; c.fillRect(-.42, 2.3, .84, .14); c.restore(); railing(c, y - 6, x - 6, x + w + 6); }
function flag(c, x, y, len, fw, fh, col, col2, t, lean, sp) { // pole from the hand up, cloth in vertical strips
  const a = lean + Math.sin(t * sp) * .16; c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = "#3a332c"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
  const n = 26, o = i => Math.sin(i * .36 - t * 7 * sp / 2) * (i / n) * fh * .13 + (i / n) * fh * .12; for (let i = 0; i < n; i++) { const x1 = i / n * fw, w = fw / n + .8, d = Math.cos(i * .36 - t * 7 * sp / 2); for (const [cc, f0, f1] of [[col, 0, .5], [col2, .5, 1]]) { c.fillStyle = mixc(cc, d > .25 ? .16 : d < -.55 ? 0 : .06); c.beginPath(); c.moveTo(x1, -len + o(i) + fh * f0); c.lineTo(x1 + w, -len + o(i + 1) + fh * f0); c.lineTo(x1 + w, -len + o(i + 1) + fh * f1); c.lineTo(x1, -len + o(i) + fh * f1); c.fill(); } } c.restore(); }
function shadowBand(c) { c.fillStyle = "rgba(24,20,48,.17)"; c.beginPath(); c.moveTo(-60, 96); c.lineTo(1140, 96); c.lineTo(1140, 236); c.lineTo(-60, 660); c.fill(); }
function front(c, t) { // parapet, capo with megaphone, drummer: seen from behind, facing the crowd
  c.fillStyle = "#8E8A84"; c.fillRect(-60, 1738, 1200, 260); c.fillStyle = "#B8B2A7"; c.fillRect(-60, 1728, 1200, 14); c.fillStyle = "#5D5953"; c.fillRect(-60, 1742, 1200, 6);
  for (let i = 0; i < 9; i++) { const x = 40 + i * 131 + hash(i, 1) * 50; c.fillStyle = "rgba(66,60,54,.25)"; c.beginPath(); c.moveTo(x, 1748); c.lineTo(x + 16 + hash(i, 2) * 20, 1748); c.lineTo(x + 9, 1800 + hash(i, 3) * 110); c.fill(); }
  c.strokeStyle = "#6F6B64"; c.lineWidth = 3; for (const x of [330, 700]) { c.beginPath(); c.moveTo(x, 1748); c.lineTo(x, 1930); c.stroke(); }
  c.strokeStyle = "rgba(60,55,50,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(520, 1748); c.lineTo(530, 1790); c.lineTo(518, 1822); c.lineTo(534, 1870); c.stroke(); railing(c, 1700, -40, 1100);
  backMan(c, 236, 1560, 168, t, 0); backMan(c, 700, 1590, 176, t, 1); }
function backMan(c, x, y, u, t, drum) { // y = head centre
  const beat = (t - .08) / .42, on = t < 3.3 || t > 11.5, hit = on ? Math.pow(Math.abs(Math.cos(Math.PI * beat)), 3) : 0, hit2 = on ? Math.pow(Math.abs(Math.sin(Math.PI * beat)), 3) : 0, wv = on ? Math.sin(t * 7.5) * .5 + .5 : 0;
  c.save(); c.translate(x, y); c.scale(u, u); c.lineCap = "round"; c.lineJoin = "round"; c.translate(0, -hit * .02);
  c.fillStyle = "rgba(50,44,40,.55)"; c.beginPath(); c.moveTo(.3, 1.1); c.lineTo(1.1, 1.1); c.lineTo(1.0, 2.4); c.lineTo(.2, 2.4); c.fill();
  const top = drum ? "#C2452D" : "#24262C", sk = drum ? "#8E5836" : "#B97D52", lim = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); c.stroke(); };
  c.fillStyle = "#2F3A55"; c.beginPath(); c.moveTo(-.4, 1.35); c.lineTo(.4, 1.35); c.lineTo(.44, 2.8); c.lineTo(.04, 2.8); c.lineTo(0, 1.8); c.lineTo(-.04, 2.8); c.lineTo(-.44, 2.8); c.fill();
  if (drum) { // bass drum on his belly, its rim and skin showing at the right
    c.fillStyle = "#E9E2D3"; c.beginPath(); c.ellipse(.62, .95, .3, .62, 0, 0, TAU); c.fill(); c.strokeStyle = SUN; c.lineWidth = .08; c.stroke(); c.strokeStyle = "#7a5a12"; c.lineWidth = .02; c.beginPath(); c.ellipse(.62, .95, .25, .56, 0, 0, TAU); c.stroke(); c.fillStyle = COB; c.fillRect(-.7, .36, 1.3, 1.16); c.strokeStyle = "#E9E2D3"; c.lineWidth = .025; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(-.68 + i * .22, .38); c.lineTo(-.57 + i * .22, 1.5); c.lineTo(-.46 + i * .22, .38); } c.stroke();
    lim([[.38, .5], [.86 + hit * -.02, .62], [1.18 - hit * .2, .42 + hit * .3]], .2, mixc(top, .28)); lim([[1.12 - hit * .2, .45 + hit * .27], [1.2 - hit * .22, .4 + hit * .33]], .15, sk); lim([[1.2 - hit * .22, .4 + hit * .33], [1.28 - hit * .4, -.05 + hit * .75]], .035, "#D9B27A"); c.fillStyle = "#F7F3EA"; c.beginPath(); c.arc(1.28 - hit * .4, -.08 + hit * .77, .1, 0, TAU); c.fill(); }
  else { lim([[-.34, .5], [-.66, .3], [-.62 - wv * .16, -.38 - wv * .22]], .2, top); lim([[-.62 - wv * .155, -.36 - wv * .21], [-.625 - wv * .17, -.5 - wv * .23]], .15, sk); c.fillStyle = sk; c.beginPath(); c.arc(-.63 - wv * .175, -.56 - wv * .235, .095, 0, TAU); c.fill(); }
  c.fillStyle = top; c.beginPath(); c.moveTo(-.13, .28); c.quadraticCurveTo(-.4, .34, -.47, .5); c.quadraticCurveTo(-.5, .9, -.43, 1.45); c.lineTo(.43, 1.45); c.quadraticCurveTo(.5, .9, .47, .5); c.quadraticCurveTo(.4, .34, .13, .28); c.fill();
  c.fillStyle = mixc(top, .28); c.beginPath(); c.moveTo(.14, .3); c.quadraticCurveTo(.42, .34, .47, .5); c.quadraticCurveTo(.5, .9, .43, 1.45); c.lineTo(.16, 1.45); c.quadraticCurveTo(.24, .8, .14, .3); c.fill(); c.strokeStyle = mixc(top, .45); c.lineWidth = .02; c.beginPath(); c.moveTo(-.4, .62); c.quadraticCurveTo(0, .72, .4, .62); c.stroke();
  if (drum) { lim([[-.3, .36], [.34, 1.4]], .06, "#E9E2D3"); lim([[-.38, .52], [-.74, .78], [-.72 + hit2 * .06, .5 + hit2 * .3]], .2, top); lim([[-.72 + hit2 * .06, .5 + hit2 * .3], [-.92 + hit2 * .3, .02 + hit2 * .5]], .035, "#D9B27A"); }
  c.fillStyle = mixc(sk, .15); c.fillRect(-.1, .12, .2, .24); c.fillStyle = sk; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * .235, .0, .035, .06, 0, 0, TAU); c.fill(); }
  c.fillStyle = sk; c.beginPath(); c.ellipse(0, 0, .225, .285, 0, 0, TAU); c.fill(); c.fillStyle = drum ? "#17120F" : BLK; c.beginPath(); c.moveTo(-.232, .05); c.bezierCurveTo(-.27, -.42, .27, -.42, .232, .05); c.quadraticCurveTo(.22, .17, .13, .215); c.quadraticCurveTo(0, .25, -.13, .215); c.quadraticCurveTo(-.22, .17, -.232, .05); c.fill();
  if (!drum) { c.fillStyle = SUN; c.beginPath(); c.moveTo(-.24, -.02); c.bezierCurveTo(-.27, -.42, .27, -.42, .24, -.02); c.quadraticCurveTo(0, .06, -.24, -.02); c.fill(); c.fillStyle = "#B98708"; c.beginPath(); c.arc(0, .0, .075, Math.PI, 0); c.fill(); c.strokeStyle = "#B98708"; c.lineWidth = .012; c.beginPath(); c.moveTo(0, -.33); c.lineTo(0, -.09); c.moveTo(-.03, -.33); c.quadraticCurveTo(-.17, -.2, -.17, -.01); c.moveTo(.03, -.33); c.quadraticCurveTo(.17, -.2, .17, -.01); c.stroke(); c.strokeStyle = PAPER; c.lineWidth = .1; c.beginPath(); c.moveTo(-.2, .33); c.quadraticCurveTo(0, .42, .2, .33); c.stroke();
    lim([[.38, .52], [.68, .44], [.5, .08]], .2, mixc(top, .2)); c.fillStyle = "#E9E2D3"; c.beginPath(); c.moveTo(.3, .02); c.lineTo(.82, -.32); c.lineTo(.98, .02); c.lineTo(.36, .13); c.fill(); c.fillStyle = "#B7472F"; c.beginPath(); c.ellipse(.9, -.15, .08, .19, -.42, 0, TAU); c.fill(); c.fillStyle = mixc(sk, .1); c.beginPath(); c.arc(.5, .06, .1, 0, TAU); c.fill(); }
  c.restore(); }
