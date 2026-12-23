// Banner, and the frame: everything is drawn from t.
const B = { x: 34, y: 128, w: 962, h: 1262 }, BARS = [[0, 0, 88, 14], [47, 21.5, 37, 14], [25.5, 43, 37, 14], [4, 64.5, 37, 14], [0, 86, 88, 14]], rest = new Path2D(LOGO.slice(LOGO.indexOf("M133.44")));
let bc, bx;
function bannerArt(t) { // flat artwork, before the cloth moves
  if (!bc) { bc = mk(B.w, B.h); bx = bc.getContext("2d"); } const c = bx, w = B.w; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = PAPER; c.fillRect(0, 0, w, B.h);
  c.strokeStyle = "#D9D2C3"; c.lineWidth = 3; for (const y of [318, 640, 962]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.setLineDash([9, 7]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, y + 7); c.lineTo(w, y + 7); c.stroke(); c.setLineDash([]); c.lineWidth = 3; } // seams between the widths of cloth
  c.strokeStyle = "#C9C1B0"; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, B.h - 12);
  const k = 1.62, lx = (w - 516.26 * k) / 2 - 3, ly = 282; c.save(); c.translate(lx, ly); c.scale(k, k); c.fillStyle = COB;
  BARS.forEach(([x, y, bw, h], i) => { const q = eout(prog(t, 17.22 + i * .07, .2)); if (q > 0) { c.beginPath(); c.roundRect(x, y, Math.max(h, bw * q), h, 7); c.fill(); if (q < 1) { c.fillStyle = "#163A9C"; c.beginPath(); c.roundRect(x + Math.max(0, bw * q - 8), y - 1.5, 10, h + 3, 4); c.fill(); c.fillStyle = COB; } } });
  const r = prog(t, 17.62, .34); if (r > 0) { c.beginPath(); c.moveTo(92, -6); c.lineTo(92 + 440 * r, -6); c.lineTo(92 + 440 * r - 14, 50); c.lineTo(92 + 440 * r + 6, 108); c.lineTo(92, 108); c.clip(); c.fill(rest); } c.restore();
  // brush box
  const q = eio(prog(t, 18.0, .3)), bw = 800, bh = 206, x0 = (w - bw) / 2, y0 = 610; if (q > 0) { c.save(); c.beginPath(); c.rect(0, 0, x0 - 20 + (bw + 40) * q, B.h); c.clip(); c.fillStyle = SUN; c.beginPath(); c.moveTo(x0 + 6, y0 + 8); c.lineTo(x0 + bw * .4, y0 + 1); c.lineTo(x0 + bw - 3, y0 + 7); c.lineTo(x0 + bw + 7, y0 + bh * .3); c.lineTo(x0 + bw - 4, y0 + bh * .55); c.lineTo(x0 + bw + 3, y0 + bh - 6); c.lineTo(x0 + bw * .55, y0 + bh + 3); c.lineTo(x0 - 2, y0 + bh - 4); c.lineTo(x0 + 5, y0 + bh * .6); c.lineTo(x0 - 8, y0 + bh * .34); c.fill();
    c.strokeStyle = "rgba(200,140,0,.35)"; c.lineWidth = 3; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(x0 + 20 + hash(i, 1) * 160, y0 + 20 + i * 27); c.lineTo(x0 + 320 + hash(i, 2) * 330, y0 + 16 + i * 27); c.stroke(); } c.restore(); }
  c.textAlign = "center"; c.textBaseline = "alphabetic"; const wipe = (a, d, x, bw, f) => { const q = prog(t, a, d); if (q <= 0) return; c.save(); c.beginPath(); c.rect(x, 0, bw * q, B.h); c.clip(); f(); c.restore(); };
  wipe(18.22, .24, x0, bw, () => { c.fillStyle = BLK; c.font = "700 108px IB"; c.fillText("Créer mon CV", w / 2, y0 + 141); });
  wipe(18.5, .22, x0, bw, () => { c.fillStyle = COB; c.font = "700 96px IB"; c.fillText("Lien en bio", w / 2, y0 + 366); });
}
function banner(c, t) {
  if (t < 16.4) return; bannerArt(t); const f = prog(t, 16.4, .72), len = B.h * (f < 1 ? Math.pow(f, 1.9) : 1), land = 17.12, dmp = t > land ? Math.exp(-(t - land) * 2.6) : 1, hold = .0;
  const n = 6, wob = y => Math.sin(y * .011 - t * 13) * 13 * dmp * (y / B.h) + Math.sin(y * .02 + t * 3.1) * .5, dy = t > land ? Math.sin((t - land) * 17) * 16 * dmp : 0;
  c.fillStyle = "rgba(20,16,26,.42)"; c.fillRect(B.x + 22, B.y + 10, B.w, Math.max(0, len + dy + 16)); // its shadow on the crowd
  // cloth in strips; between the strips' heights it stretches a little as the wave goes down
  for (let y = 0; y < len; y += n) { const h = Math.min(n, len - y), s = y / B.h; c.drawImage(bc, 0, y, B.w, h, B.x + wob(y), B.y + y + dy * s, B.w, h + 1.2);
    const sh = Math.cos(y * .011 - t * 13) * dmp; if (Math.abs(sh) > .06) { c.fillStyle = sh > 0 ? `rgba(70,62,80,${.24 * sh})` : `rgba(255,255,255,${-.2 * sh})`; c.fillRect(B.x + wob(y), B.y + y + dy * s, B.w, h + 1.2); } }
  // hanging folds: long narrow planes, fixed, with hard edges
  c.save(); c.beginPath(); c.rect(B.x - 10, B.y, B.w + 24, len + dy); c.clip(); for (let i = 0; i < 11; i++) { const x = B.x + 26 + i * 91 + hash(i, 21) * 34, w = 14 + hash(i, 22) * 20, top = hash(i, 23) * 60, l = 170 + hash(i, 24) * 230, br = Math.sin(t * 2.2 + i) * 3; c.fillStyle = "rgba(96,86,110,.10)"; for (const [y0, L] of [[0 + top, l], [B.h - 40, -(120 + hash(i, 25) * 130)]]) { c.beginPath(); c.moveTo(x, B.y + y0); c.lineTo(x + w, B.y + y0); c.lineTo(x + w * .4 + br, B.y + y0 + L); c.fill(); } } c.restore();
  if (f < 1) { const y = B.y + len, r = 46 - f * 22; c.fillStyle = "#CFC8B8"; c.beginPath(); c.roundRect(B.x - 12, y - r, B.w + 24, r * 2, r * .7); c.fill(); c.fillStyle = "#F7F3EA"; c.fillRect(B.x - 8, y - r * .8, B.w + 16, r * .7); c.fillStyle = "#8F887A"; c.fillRect(B.x - 6, y + r * .55, B.w + 12, r * .3); }
  // hands on the edges
  const shake = i => Math.sin(t * 9 + i * 1.7) * 2.4, fist = (x, y, a, i) => { const p = PEOPLE[(i * 5) % 48]; c.save(); c.translate(x + (a === 0 ? 0 : shake(i)), y + shake(i + 3)); c.rotate(a); c.lineCap = "round"; c.strokeStyle = mixc(p.top, .15); c.lineWidth = 19; c.beginPath(); c.moveTo(3, 66); c.lineTo(0, 32); c.stroke(); c.strokeStyle = mixc(p.skin, .12); c.lineWidth = 13; c.beginPath(); c.moveTo(0, 32); c.lineTo(0, 10); c.stroke(); c.fillStyle = p.skin; c.beginPath(); c.roundRect(-12, -15, 24, 25, 8); c.fill(); c.strokeStyle = mixc(p.skin, .4); c.lineWidth = 2; c.beginPath(); for (const q of [-5, 1, 7]) { c.moveTo(q, -13); c.lineTo(q, -2); } c.stroke(); c.restore(); };
  for (let i = 0; i < 9; i++) { const y = 210 + i * 134 + hash(i, 31) * 40, q = prog(t, 16.45 + Math.pow((y - B.y) / B.h, .5) * .72, .12); if (q > 0) { fist(B.x + 4 - (1 - q) * 50, y, 1.25 + hash(i, 32) * .3, i); fist(B.x + B.w - 4 + (1 - q) * 50, y + 40, -1.25 - hash(i, 33) * .3, i + 20); } }
  const q = back(prog(t, 17.08, .22)); if (t > 17.08) for (let i = 0; i < 17; i++) fist(B.x + 30 + i * 56.5 + hash(i, 41) * 18, B.y + B.h + dy + 2 + (1 - q) * 70, (hash(i, 42) - .5) * .5, i + 7);
  c.strokeStyle = "#DAD5CB"; c.lineWidth = 7; c.beginPath(); c.moveTo(-10, B.y); c.lineTo(1090, B.y); c.stroke(); c.strokeStyle = "#6A665F"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-10, B.y + 4); c.lineTo(1090, B.y + 4); c.stroke(); for (let i = 0; i < 12; i++) { c.fillStyle = "#6A665F"; c.fillRect(B.x + 14 + i * 84, B.y - 6, 9, 18); }
}
function frame(t) {
  const c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "medium";
  if (t >= 6.9 && t < 8.7) return phone(c, t, IM);
  const m = camera(t), U = m.s * CW; TS = m.s; HK = lerp(1.45, 1.325, clamp((U - 24) / 70)); c.setTransform(m.s, 0, 0, m.s, 540 - m.x * m.s, 960 - m.y * m.s);
  const x0 = m.x - 540 / m.s - CW, x1 = m.x + 540 / m.s + CW, y0 = m.y - 960 / m.s - CH * 1.6, y1 = m.y + 960 / m.s + CH;
  scenery(c, t, U);
  // the ones at the very top, behind the rail, with a flag
  if (m.s < 3) { for (let i = 0; i < 34; i++) { if (hash(i, 77) > .62) continue; const x = 10 + i * 32 + hash(i, 78) * 14, s = 20; c.drawImage(bodyS[32][i % 48], x - .65 * s, 62 + .95 * s - 20 - (hash(i, 79) * 6), 1.3 * s, 1.7 * s); } railing(c, 112, -40, 1120); flag(c, 236, 118, 106, 210, 80, PAPER, COB, t + 1.3, -.1, 2.2); }
  let row = -1; const solo = t >= 5.7 && t < 13.9;
  for (const k of cells) { if (k.y < y0 || k.y > y1 || k.x < x0 || k.x > x1) continue;
    if (k.r !== row) { if (row < 22 && k.r > 22) walkway(c); if (solo && row === AR) amine(c, t, U); row = k.r; }
    if (!(k === AM && solo)) cellDraw(c, k, t, U); }
  doorway(c); shadowBand(c); if (m.s < 4) { flag(c, 905, 1770, 330, 250, 170, SUN, BLK, t + .6, -.55, 1.7); front(c, t); }
  banner(c, t);
}
const IM = {}, cv = document.getElementById("stage"), ctx = cv.getContext("2d");
const tl = gsap.timeline({ paused: true }), clock = { t: 0 }; let ready = false; const draw = () => { if (ready) frame(tl.time()); };
tl.fromTo(clock, { t: 0 }, { t: DUR, duration: DUR, ease: "none" }, 0); tl.eventCallback("onUpdate", draw);
window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;
const imgs = [...document.querySelectorAll("#src img")];
Promise.all([document.fonts.load("700 40px IB", "Créer"), ...imgs.map(i => i.decode().catch(() => new Promise(r => { if (i.complete) r(); else i.onload = r; })))]).then(() => { imgs.forEach(i => IM[i.id] = i); prepare(IM); prepAmine(); ready = true; draw(); window.__ready = true; });
