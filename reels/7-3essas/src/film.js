/* ---------- the film: everything below is a function of t ---------- */
const DUR = 23.2, FONT = '"Archivo Black"';
/* CV strips: one per text row, long page matched to one-page version */
const rowsOf = (L) => { const o = []; for (const r of L) { if (o.length && Math.abs(r[2] - o[o.length - 1].y) < 6) { o[o.length - 1].b = Math.max(o[o.length - 1].b, r[2] + r[4]); o[o.length - 1].y = Math.min(o[o.length - 1].y, r[2]); } else o.push({ y: r[2], b: r[2] + r[4] }); } return o; };
const cuts = (L, head, end) => { const R = rowsOf(L), i0 = R.findIndex(r => r.y > head), c = [0, head]; for (let i = i0 + 1; i < R.length; i++) c.push((R[i - 1].b + R[i].y) / 2); c.push(end); return c.map(v => v / 100); };
const cL = cuts(ROWS["parking-long"], 203, 1302), cF = cuts(ROWS["parking-fit"], 184, 1123), NS = cL.length - 1;
if (cF.length !== cL.length) console.error("strip mismatch", cL.length, cF.length);

const SQ0 = 13.15, DROP = 14.86;
function truckY(t) { return t < 2.95 ? lerp(18.6, 13.6, seg(t, 0, 2.95)) : t < 3.95 ? 13.6 - .25 * Math.sin(seg(t, 2.95, 3.25) * Math.PI) : 13.6 + 34 * Math.pow(seg(t, 3.95, 5.3), 2); }
function cvDraw(t) {
  if (t > 8.7 && t < SQ0) t = 8.7;
  const b = []; let y = 0, top, zf;
  if (t < SQ0) {
    const s = seg(t, 2.95, 3.75), Y = truckY(t);
    top = t < 2.95 ? Y - 1.7 : lerp(11.9, 0, 1 - Math.pow(1 - s, 2.4)); const bump = t > 3.7 && t < 3.95 ? .12 * Math.sin(seg(t, 3.7, 3.95) * Math.PI) : 0; top += bump;
    const sag = seg(t, 2.95, 3.2), fall = 1 - Math.pow(seg(t, 3.98, 4.12), 2);
    zf = (v) => { const e = 13.6, u = clamp((e - v) / 6), k = (1 - u) * (1 - u) * (1 + 2 * u); return .06 + 3.5 * (v >= e ? 1 : lerp(1, k, sag)) * fall + (t < 2.95 ? .05 * Math.sin(t * 34 + v) : 0); };
    for (let i = 0; i <= NS; i++) b.push([top + cL[i], zf(top + cL[i])]);
  } else {
    top = 0; const lift = 1.1 * io(seg(t, 13.2, 13.9)) * (1 - Math.pow(seg(t, DROP - .16, DROP), 2)); let yy = 0; b.push([0, .06 + lift]);
    for (let i = 0; i < NS; i++) { const a = SQ0 + (1 - (i + 1) / NS) * .85, p = seg(t, a, a + .62), h = lerp(cL[i + 1] - cL[i], cF[i + 1] - cF[i], io(p)), w = Math.sin(p * Math.PI); yy += h * (1 - .42 * w); b.push([yy, .06 + lift + ((i & 1) ? 0 : .95 * w) * (i ? 1 : .4)]); }
  }
  if (t > 4.1) { const kick = k => t > k ? .38 * Math.exp(-(t - k) * 7) * Math.cos((t - k) * 26) : 0, amp = (.2 + kick(7.68) + kick(8.06)) * seg(t, 4.1, 4.3) * (1 - seg(t, SQ0, SQ0 + .4)); for (let i = 0; i <= NS; i++) { const u = clamp((b[i][0] - PH - LT) / 1.33); b[i][1] += amp * u * u; } }
  const pt = (x, i, dz = 0) => [x, b[i][0], b[i][1] + dz];
  // shadow, then paper edge, then strips
  shBegin(0); for (let i = 0; i < NS; i++) if (b[i][1] < 3.4 || b[i + 1][1] < 3.4 || t < 2.95 && b[i][0] < truckY(t)) shAdd([pt(0, i), pt(PW, i), pt(PW, i + 1), pt(0, i + 1)]); if (b[NS][1] < 1.6) { shAdd([[.12, 0, 0], [PW + .14, 0, 0], [PW + .14, b[NS][0] + .12, 0], [.12, b[NS][0] + .12, 0]]); } shEnd("rgba(36,44,66,.34)");
  for (let i = 0; i < NS; i++) { poly([pt(PW, i, -.13), pt(PW, i + 1, -.13), pt(PW, i + 1), pt(PW, i)], "#AEB6C2"); } poly([pt(0, NS, -.13), pt(PW, NS, -.13), pt(PW, NS), pt(0, NS)], "#C7CDD6");
  for (let i = 0; i < NS; i++) {
    const p = t < SQ0 ? 0 : seg(t, SQ0 + (1 - (i + 1) / NS) * .85, SQ0 + (1 - (i + 1) / NS) * .85 + .62), fit = p > .5, im = fit ? IM.fit : IM.long, c = fit ? cF : cL;
    const dy = b[i + 1][0] - b[i][0], dz = b[i + 1][1] - b[i][1]; if (facing([0, -dz, dy]) < 0) continue;
    img3(im, 0, c[i] * 200, 1588, (c[i + 1] - c[i]) * 200, pt(0, i), [PW, 0, 0], [0, dy, dz], i < NS - 1 ? 1.5 : 0);
    const sl = dz / Math.max(.01, dy); if (Math.abs(sl) > .3 || t > 2.95 && Math.abs(sl) > .06) poly([pt(0, i), pt(PW, i), pt(PW, i + 1), pt(0, i + 1)], sl > 0 ? `rgba(38,48,80,${clamp(sl * .3, 0, .3)})` : `rgba(255,255,255,${clamp(-sl * .2, 0, .2)})`);
  }
  // the part that does not fit
  if (t >= 4.55 && t < SQ0 + .3) { const on = t < 5.35 ? !(Math.floor((t - 4.55) / .16) & 1) : 1, a = (on ? 1 : .15) * (1 - seg(t, SQ0, SQ0 + .3));
    g.fillStyle = "#8A93A6"; g.globalAlpha = a * .5; g.globalCompositeOperation = "multiply"; path2(quadXY(0, PH + .04, PW, PH + LT, .07).map(P)); g.fill(); g.globalCompositeOperation = "source-over"; g.globalAlpha = a; g.fillStyle = C.brick; const lw = clamp((90 - cam.k) / 30) * .05; path2(quadXY(-LT - 1.1, PH - .08 - lw, PW + LT + 1.1, PH + .05 + lw, .08).map(P)); g.fill(); g.globalAlpha = 1; }
}

/* camera: glides and stops */
const ISO = 35.264, CK = [
  [0, 4, 23.9, 3.6, 59, 45, ISO, 400, 1070],
  [2.95, 4.6, 16.6, 2, 57, 45, ISO, 450, 1020, 2.95],
  [4.7, 5.2, 8.6, 2, 52, 45, ISO, 490, 950, 1.35],
  [5.85, 5.2, 8.6, 2, 52, 45, ISO, 490, 950, 1],
  [6.4, 4, 11.5, 0, 120, 45, ISO, 590, 1060, .55],
  [7.25, 4, 11.5, 0, 120, 45, ISO, 590, 1060, 1],
  [7.7, 3.2, 10.5, 1, 46, 45, ISO, 455, 940, .45],
  [8.6, 3.2, 10.5, 1, 46, 45, ISO, 455, 940, 1],
  [9.65, -1.5, -6.08, 3.75 + METER.ph * (1 - 1940 / 2532), 225, 0, 3, 512, 1120, 1.05],
  [12.05, -1.5, -6.08, 3.75 + METER.ph * (1 - 1940 / 2532), 225, 0, 3, 512, 1120, 1],
  [13.05, 3.9, 6, 1.2, 54, 45, ISO, 520, 1085, 1],
  [16.65, 3.9, 6, 1.2, 54, 45, ISO, 520, 1085, 1],
  [17.5, 3.97, 4.6, 0, 88, 0, 90, 512, 770, .85],
  [18.3, 3.97, 4.6, 0, 88, 0, 90, 512, 770, 1],
  [18.85, 3.97, 4.6, 0, 72, 0, 90, 575, 401, .55]];
function camAt(t) {
  let i = 0; while (i < CK.length - 1 && t >= CK[i + 1][0]) i++; const A = CK[i], B = CK[Math.min(i + 1, CK.length - 1)]; const p0 = i === CK.length - 1 ? 0 : seg(t, B[0] - B[9], B[0]); const p = i === 0 ? p0 * (1.6 - .6 * p0) : io(p0);
  const v = A.map((a, j) => j && j < 9 ? lerp(a, B[j], p) : 0); if (A[4] !== B[4]) v[4] = Math.exp(lerp(Math.log(A[4]), Math.log(B[4]), p));
  let shake = t > 2.95 && t < 3.3 ? Math.sin((t - 2.95) * 55) * 9 * (1 - seg(t, 2.95, 3.3)) : t > DROP && t < DROP + .3 ? Math.sin((t - DROP) * 60) * 10 * (1 - seg(t, DROP, DROP + .3)) : 0;
  setCam({ x: v[1], y: v[2], z: v[3], k: v[4], az: v[5], el: v[6], cx: v[7], cy: v[8] + shake });
}

/* the 3essas */
const S = { vest: C.yel, shirt: "#3E6F9C", mous: "#8E8A86", bag: 1, capc: "#2F6C97" };
const wA = { hr: [2.1, 2.7, 7.5], hl: [-2.1, 2.7, 7.5], gr: "open", gl: "open", dr: [.2, .7, .6], dl: [-.2, .7, .6], nr: [0, -.5, 1], nl: [0, -.5, 1], er: [1, -.2, -.6], el: [-1, -.2, -.6], lean: .3, mouth: 0, hy: -.5 };
const wB = { hr: [2.3, 1.35, 9.5], hl: [-2.75, 1.0, 9.2], gr: "open", gl: "open", dr: [.1, -.35, 1], dl: [-.1, -.35, 1], nr: [0, -1, -.3], nl: [0, -1, -.3], er: [1, .2, -.5], el: [-1, .2, -.5], lean: -.15, mouth: 1, hy: -.5 };
const stop = { hr: [2.3, 2.5, 9.0], hl: [-2.3, 2.5, 9.0], gr: "open", gl: "open", dr: [.12, .15, 1], dl: [-.12, .15, 1], nr: [0, 1, 0], nl: [0, 1, 0], er: [1, -.2, -.6], el: [-1, -.2, -.6], lean: -.3, mouth: 1, fr: [1.1, .7, 0], fl: [-1.1, -.5, 0], hz: 4.45, hy: -.5, hp: .05 };
const rest = { hr: [1.9, .4, 4.7], hl: [-1.9, .4, 4.7], gr: "fist", gl: "fist", hy: 0 };
const capUp = { ...rest, hl: [-1.0, 1.5, 9.9], dl: [.3, .3, 1], hy: -.25, hp: -.25 };
const scr = (d) => ({ ...rest, cap: "handL", hl: [-1.9, 1.5, 6.0], dl: [-.1, 1, .1], gl: "fist", hr: [1.35 + d, .35, 10.75 + d * .5], gr: "open", dr: [-1, 0, .15], nr: [-.3, 0, -1], er: [1, .1, .3], hy: -.65 + d * .3, hp: -.15, side: .15, worry: 1 });
const hips = { hr: [1.75, .55, 5.3], hl: [-1.75, .55, 5.3], dr: [-.6, .6, -.4], dl: [.6, .6, -.4], er: [1, -.7, 0], el: [-1, -.7, 0] };
const kick0 = { ...hips, fr: [.6, -1.7, .7], lean: .4, side: -.2, hy: .3, hp: -.12, worry: 1 }, kick1 = { ...hips, fr: [.5, 2.85, 1.0], lean: -.75, side: -.2, hz: 4.7, hy: .3, hp: -.12, mouth: 1, worry: 1 };
const pointL = { ...hips, hl: [-3.6, 1.1, 9.2], gl: "point", dl: [-1, .15, .12], nl: [0, 0, -1], el: [-.5, -.6, -.6], hy: -.35, hp: 0, mouth: 1 };
const point = { ...rest, hr: [.9, 3.4, 9.0], gr: "point", dr: [-.1, 1, .16], nr: [0, 0, -1], er: [1, 0, -.4], hy: .35, hp: .05 };
const wide = { hr: [3.0, 2.3, 7.2], hl: [-3.0, 2.3, 7.2], gr: "open", gl: "open", dr: [0, 1, .35], dl: [0, 1, .35], nr: [-1, 0, 0], nl: [1, 0, 0], er: [.8, -.4, -.7], el: [-.8, -.4, -.7], lean: .3, hp: -.25, hz: 4.6 };
const tight = { ...wide, hr: [.75, 2.5, 7.2], hl: [-.75, 2.5, 7.2], hz: 4.35, lean: .5, mouth: 1 };
const press = { ...wide, hr: [1.3, 2.3, 5.4], hl: [-1.3, 2.3, 5.4], nr: [0, 0, -1], nl: [0, 0, -1], dr: [0, 1, 0], dl: [0, 1, 0], hz: 4.1, lean: .6, hp: -.4 };
const pt1 = (hy, x) => ({ ...hips, hr: [x, 3.0, 7.0], gr: "point", dr: [x * .35, 1, -.35], nr: [0, 0, -1], er: [1, -.2, -.5], hy, hp: -.35, hz: 4.7 });
const kiss = { ...hips, hr: [.25, 1.95, 9.15], gr: "pinch", dr: [-.25, -.65, .6], nr: [0, 1, .4], er: [1, .1, -.5], blink: 1, hp: .05 };
const thumb = { ...hips, hr: [2.7, 1.9, 9.0], gr: "thumb", dr: [-.7, .5, 0], nr: [.4, .8, 0], er: [1, 0, -.6], hy: -.1, hp: .05, mouth: 1, blink: 0 };
const PK = [[0, mixPose(wA, wB, .72)], [.15, wB, .15, out], [.62, wA, .4], [1.05, wB, .28, back], [1.55, wA, .4], [1.98, wB, .28, back], [2.6, wA, .45], [2.98, stop, .2, back], [3.95, stop], [4.4, rest, .4], [4.7, capUp, .28], [4.95, scr(0), .25], [5.13, scr(-.45), .16], [5.31, scr(.1), .16], [5.49, scr(-.45), .16], [5.67, scr(.1), .16], [5.85, scr(-.45), .16], [6.05, scr(0), .2], [6.3, capUp, .2], [6.5, rest, .15], [7.3, rest], [7.5, kick0, .18], [7.57, kick0], [7.68, kick1, .11, out], [7.88, kick0, .2], [7.95, kick0], [8.06, kick1, .11, out], [8.25, hips, .19], [8.46, pointL, .24, back], [8.8, pointL], [9.1, rest, .25], [10, wide, .2], [13.3, wide], [14.3, tight, .95], [14.6, { ...tight, hr: [1.3, 2.3, 7.9], hl: [-1.3, 2.3, 7.9], nr: [0, 0, -1], nl: [0, 0, -1], dr: [0, 1, .1], dl: [0, 1, .1] }, .25], [DROP, press, .16], [15.15, press], [15.4, pt1(.55, 2.2), .22], [15.62, pt1(.55, 2.2)], [15.8, pt1(-.35, .3), .17], [15.98, pt1(-.35, .3)], [16.2, kiss, .2], [16.36, kiss], [16.52, thumb, .16, back], [17.6, thumb], [18.3, { ...thumb, hp: 1.05, lean: -.5, hr: [2.3, 1.7, 8.6], tu: [-.95, -.31, .2] }, .6]];
/* [t, x, y, yaw]; feet walk with the distance covered */
const RK = [[0, 11.4, 20.6, 1.62], [2.95, 11.2, 13.6, 1.62, 2.95], [3.95, 11.2, 13.6, 1.62], [4.75, 13.2, 5.6, 2.0, .8], [6.41, 13.2, 5.6, 2.0], [6.42, -1, -3, 1.9, .01], [6.55, -3, -1, 1.65, .13], [7.32, -2.5, 12.3, 1.5, .77], [7.45, -2.5, 12.3, .05, .16], [8.55, -2.5, 12.3, .05], [9.2, -6.6, 8, -1.4, .6], [10, -2.3, 6.6, .32, .01], [99, -2.3, 6.6, .32]];
function man(t, shadowOnly) {
  let i = 0; while (i < RK.length - 1 && t >= RK[i + 1][0]) i++; const A = RK[i], B = RK[Math.min(i + 1, RK.length - 1)], p0 = seg(t, B[0] - (B[4] || .3), B[0]), p = i === 0 ? p0 : io(p0);
  const x = lerp(A[1], B[1], p), y = lerp(A[2], B[2], p), yaw = lerp(A[3], B[3], p), dist = Math.hypot(B[1] - A[1], B[2] - A[2]), q = posesAt(t, PK);
  if (dist > .5 && p0 > 0 && p0 < 1 && t < 9.3) { const back = i === 0, n = Math.max(2, Math.round(dist / (back ? 1.7 : 3))), ph = p * n * Math.PI, sw = back ? .75 : 1.7, dir = back ? -1 : 1; q.fr = [.65, Math.cos(ph) * sw, Math.max(0, Math.sin(ph) * -dir) * .7]; q.fl = [-.65, -Math.cos(ph) * sw, Math.max(0, Math.sin(ph) * dir) * .7]; q.hz -= Math.abs(Math.cos(ph)) * .22; }
  return person([x, y, 0], yaw, q, 1, S);
}
function boyAt(t) { const p = seg(t, 4.5, 6.05); if (p <= 0 || p >= 1) return null; const K = [[16, -26], [16, -6], [15.6, 10], [11, 19.8], [4, 22], [-1, 26], [-3, 44], [-3, 60]]; const at = u => { const s = u * (K.length - 1), i = Math.min(K.length - 2, Math.floor(s)), f = s - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)]; const h = j => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f); return [h(0), h(1), 0]; }; const u = p * .9, a = at(u), b = at(u + .01), c = at(Math.min(.99, u + .06)); const h = Math.atan2(b[1] - a[1], b[0] - a[0]), h2 = Math.atan2(c[1] - a[1], c[0] - a[0]); return { p: a, a: h, lean: clamp((h2 - h) * -.9, -.35, .35) }; }

/* speech: a flat painted board with a tail that finds his mouth */
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function bubble(t, a, z, mouth, x, y, lines, size, col, prog) {
  if (t < a || t >= z) return; const inn = a <= 0 ? 1 : seg(t, a, a + .18), o = seg(t, z - .1, z), s = (inn < 1 ? back(inn) : 1) * (1 - o * o); if (s <= .02) return;
  g.font = `400 ${size}px ${FONT}, Inter`; g.textBaseline = "alphabetic"; g.textAlign = "left";
  const ws = lines.map(l => g.measureText(l).width), px = size * .42, py = size * .3, lh = size * 1.06, w = Math.max(...ws) + px * 2, h = lh * lines.length + py * 2 - size * .1;
  const m = P(mouth), bx = clamp(m[0], x + 90, x + w - 90), by = y + h; const dx = m[0] - bx, dy = m[1] - by, L = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - 165 / L), tip = [bx + dx * k, by + dy * k];
  g.save(); g.translate(tip[0], tip[1]); g.scale(s, s); g.translate(-tip[0], -tip[1]);
  const shape = (ox, oy, c) => { g.fillStyle = c; g.save(); g.translate(ox, oy); rr(x, y, w, h, size * .2); g.fill(); path2([[bx - 52, by - 4], [bx + 52, by - 4], tip]); g.fill(); g.restore(); };
  for (let i = 14; i > 0; i -= 2) shape(i, i * .8, shade(col, -.38)); shape(0, 0, col);
  lines.forEach((l, i) => { let X = x + px, Y = y + py + size * .84 + i * lh; if (prog) { prog.forEach(([wd, at]) => { const on = t >= at; g.fillStyle = on ? "#FFFFFF" : "#EDB9A5"; const j = at > 0 ? seg(t, at, at + .22) : 1, up = j > 0 && j < 1 ? Math.sin(j * Math.PI) * 20 : 0; g.fillText(wd, X, Y - up); X += g.measureText(wd).width; }); } else { g.fillStyle = "#FFFFFF"; g.fillText(l, X, Y); } });
  g.restore();
}

/* his finger on the glass, close up (screen space, the glass is flat to us) */
function b2(L, c, o = {}) { let pts = []; for (const [x, y, r] of L) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } const h = hull(pts); path2(h); g.fillStyle = shade(c, -.18); g.fill(); g.save(); g.clip(); path2(h.map(p => [p[0] - (o.o || 20), p[1] - 6])); g.fillStyle = c; g.fill(); g.restore(); }
function finger(t) {
  if (t < 10.3 || t > 11.75) return; const T = P(meterAt(1000, 1965)); const p = t < 10.95 ? out(seg(t, 10.3, 10.72)) : 1 - Math.pow(seg(t, 11.35, 11.75), 2), pr = t < 10.72 ? 0 : t < 10.92 ? io(seg(t, 10.78, 10.92)) : 1 - seg(t, 11.12, 11.3);
  const x = T[0] + lerp(520, 0, p) + (1 - pr) * 26, y = T[1] + lerp(900, 0, p) + (1 - pr) * 34; const q = (a, b, r) => [x + a, y + b, r], s = SKIN;
  g.save(); g.fillStyle = "rgba(36,44,66,.22)"; const o = 16 + 22 * (1 - pr); { let pts = []; for (const [a, b, r] of [[0, 0, 32], [110, 250, 60], [330, 420, 130], [470, 760, 150], [250, 470, 100]]) for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283; pts.push([x + a + o + Math.cos(an) * r, y + b + o * .5 + Math.sin(an) * r]); } path2(hull(pts)); g.fill(); }
  b2([q(300, 640, 118), q(520, 1080, 150)], S.shirt, { o: 50 }); b2([q(250, 470, 104), q(345, 690, 100)], s, { o: 40 });
  b2([q(300, 610, 122), q(338, 690, 126)], shade(S.shirt, -.08), { o: 44 });
  b2([q(170, 285, 74), q(300, 330, 92), q(330, 470, 100), q(210, 460, 82)], s, { o: 34 });
  b2([q(4, 6, 31), q(52, 118, 41)], s, { o: 14 }); b2([q(52, 118, 41), q(140, 290, 56)], s, { o: 18 });
  b2([q(158, 372, 46), q(238, 356, 48)], s, { o: 16 }); b2([q(176, 446, 43), q(256, 430, 46)], s, { o: 16 }); b2([q(202, 514, 38), q(272, 500, 42)], s, { o: 14 });
  b2([q(120, 300, 40), q(60, 376, 36)], s, { o: 12 }); b2([q(210, 270, 44), q(120, 304, 42)], s, { o: 14 });
  g.save(); g.translate(x - 5, y - 6); g.rotate(-.42); g.beginPath(); g.roundRect(-17, -22, 34, 38, 15); g.fillStyle = "#EBC3A3"; g.fill(); g.restore(); line2([[x + 34, y + 104], [x + 70, y + 92]], shade(s, -.25), 5); line2([[x + 40, y + 122], [x + 80, y + 108]], shade(s, -.25), 5);
  g.restore();
}
function line2(p, c, w) { path2(p, false); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(); }

/* road paint, made once: stencil bridges and wear are cut out of the paint */
const tex = {}, AX = 3.97 - 63 / 72 - 7, AW = 14, AY = 12.2, AHh = 8.3, PX = 100;
const BR = { C: 0, V: 0, p: .52, a: .5, g: .5, e: .5, d: .48, é: .5, "0": .5, A: .5, P: .5, G: 0, o: .5, O: .5, "1": 0 };
function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function stencil(c, txt, x, y, size, col, cutCol) { c.font = `400 ${size}px ${FONT}, Inter`; c.textBaseline = "alphabetic"; c.fillStyle = col; for (const ch of txt) { const w = c.measureText(ch).width; c.fillText(ch, x, y); const b = BR[ch]; if (b) { c.save(); if (!cutCol) c.globalCompositeOperation = "destination-out"; c.fillStyle = cutCol || "#000"; const k = Math.max(4, size * .055); c.fillRect(x + w * b - k / 2, y - size * .95, k, size * 1.25); c.restore(); } x += w; } return x; }
function worn(c, w, h, n, seed) { const r = rng(seed); c.save(); c.globalCompositeOperation = "destination-out"; for (let i = 0; i < n; i++) { const s = 1.5 + r() * r() * 7; c.globalAlpha = .55 + r() * .45; c.fillRect(r() * w, r() * h, s * (1 + r()), s * .7); } c.restore(); }
function makePaint() {
  { const c = mk(1191, 360), x = c.getContext("2d"); x.font = `400 300px ${FONT}, Inter`; const w = x.measureText("1 PAGE").width, sz = 300 * 1180 / w; const k = Math.min(1, 330 / (sz * .74)); x.save(); x.translate(5, 0); x.scale(1, 1); stencil(x, "1 PAGE", (1180 - w * sz * Math.min(1, k) / 300) / 2, 180 + sz * k * .36, sz * k, C.paint); x.restore(); worn(x, 1191, 360, 420, 3); tex.page = c; }
  const c = mk(AW * PX, AHh * PX), x = c.getContext("2d"), lw = 12.05 * PX, k = lw / 516.26, lx = (AW * PX - lw) / 2, ly = .05 * PX; x.fillStyle = C.paint;
  tex.k = k; tex.lx = lx; tex.ly = ly; const subs = LOGO.split(/(?=M)/); const bars = subs.slice(0, 5), rest = subs.slice(5).join("");
  tex.rows = [];
  x.save(); x.translate(lx, ly + 1.34 * k); x.scale(k, k); bars.forEach(b => x.fill(new Path2D(b))); x.fill(new Path2D(rest)); x.restore();
  const fit = (txt, W0, y, max) => { x.font = `400 100px ${FONT}, Inter`; const w = x.measureText(txt).width; const s = Math.min(max, W0 / w * 100); stencil(x, txt, (AW * PX - w * s / 100) / 2, y, s, C.paint); return s; };
  fit("CV f page wa7da.", 12.05 * PX, 3.93 * PX, 172);
  // arrow box, words left bare
  const by = 4.55 * PX, bh = 1.75 * PX, bx = lx, bw = lw; x.fillStyle = C.paint; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + bw - 1.4 * PX, by); x.lineTo(bx + bw, by + bh / 2); x.lineTo(bx + bw - 1.4 * PX, by + bh); x.lineTo(bx, by + bh); x.closePath(); x.fill();
  x.font = `400 100px ${FONT}, Inter`; const bt = "Créer mon CV", tw = x.measureText(bt).width, bs = Math.min(138, (bw - 2.2 * PX) / tw * 100); stencil(x, bt, bx + (bw - 1 * PX - tw * bs / 100) / 2, by + bh / 2 + bs * .35, bs, "#59606C", C.paint);
  fit("Lien en bio", 9 * PX, 7.45 * PX, 118); worn(x, c.width, c.height, 1500, 9); tex.end = c;
}
const ROW = [[0, 2.6], [2.65, 4.45], [4.45, 6.4], [6.45, 7.9]]; // art units
const BARS = [[7, 81, 7], [54, 77, 28.5], [32.5, 55.5, 50], [11, 34, 71.5], [7, 81, 93]], B0 = 18.75, BD = .13;
function paint(t) {
  if (t < B0) return; const A = PX, u = AW;
  const show = (x0, x1, y0, y1) => { if (x1 - x0 < .01) return; img3(tex.end, x0 * A, y0 * A, (x1 - x0) * A, (y1 - y0) * A, [AX + x0, AY + y0, .02], [x1 - x0, 0, 0], [0, y1 - y0, 0]); };
  const k = tex.k / A, lx = tex.lx / A, ly = tex.ly / A; let head = null, wd = .95;
  BARS.forEach(([a, b, y], i) => { const p = seg(t, B0 + i * BD, B0 + (i + 1) * BD); if (p <= 0) return; const l = lx + (a - 7.5) * k, r = lx + (b + 7.5) * k, yy = ly + (y + 1.34) * k, h = 7.6 * k; const L2R = !(i & 1); const m = lerp(L2R ? l : r, L2R ? r : l, p); L2R ? show(l, m, yy - h, yy + h) : show(m, r, yy - h, yy + h); if (p < 1 || i === 4) head = [m, yy]; });
  const wS = lx + 95 * k, t1 = 19.52, rows = [[t1, t1 + .3, 0, 1], [t1 + .38, t1 + .68, 1, -1], [t1 + .76, t1 + 1.04, 2, 1], [t1 + 1.1, t1 + 1.38, 3, -1]];
  for (const [a, b, r, d] of rows) { const p = seg(t, a, b); if (p <= 0) continue; const l = r ? .2 : wS, R = AW - .2, m = lerp(d > 0 ? l : R, d > 0 ? R : l, p); d > 0 ? show(l, m, ...ROW[r]) : show(m, R, ...ROW[r]); }
  // the roller itself
  const t0 = B0 + 5 * BD; let q = null;
  if (t < t0) q = [head[0], head[1], .55]; else if (t < t1) { const p = seg(t, t0, t1); q = [lerp(head[0], wS - .3, io(p)), lerp(head[1], 1.3, io(p)), lerp(.55, 1.3, io(p))]; }
  else { const mid = r => (ROW[r][0] + ROW[r][1]) / 2; for (let i = 0; i < 4; i++) { const [a, b, r, d] = rows[i], l = r ? .2 : wS, R = AW - .2; if (t >= a && t <= b) { const p = seg(t, a, b); q = [d > 0 ? lerp(l, R, p) : lerp(R, l, p), mid(r), 1.2]; } else if (i < 3 && t > b && t < rows[i + 1][0]) { const p = io(seg(t, b, rows[i + 1][0])); q = [d > 0 ? R : l, lerp(mid(r), mid(r + 1), p), 1.2]; } } if (t > rows[3][1]) { const p = io(seg(t, rows[3][1], rows[3][1] + .45)); q = [lerp(.2, 9.6, p * p), mid(3) + 5.2 * Math.sin(p * Math.PI / 2), 1.2]; } }
  if (q) { const X = AX + q[0], Y = AY + q[1], w = q[2]; const go = () => { cyl([X, Y - w, .55], [X, Y + w, .55], .52, C.paint, "#D9D2C5"); if (shp) return; for (let i = 0; i < 4; i++) line3([[X - .3 + i * .2, Y - w, 1.05], [X - .3 + i * .2, Y + w, 1.05]], i ? "#E3DFD5" : "#D2CBBD", .05); line3([[X, Y - w - .1, .6], [X, Y - w - .45, .9], [X + 1.0, Y - w - .45, 1], [X + 1.0, Y + .2, 1.2], [X + 1.5, Y + w + 1.4, 2]], "#474E60", .22); line3([[X + 1.4, Y + w + 1.1, 2], [X + 4.4, Y + w + 12, 5]], C.brick, .5); }; shBegin(0); go(); shAdd([[X + 1.4, Y + w + 1.1, 1.6], [X + 1.9, Y + w + 1.1, 1.6], [X + 4.7, Y + w + 12, 2], [X + 4.2, Y + w + 12, 2]]); shEnd(); go(); }
}

/* ---------- one frame ---------- */
function draw(t) {
  t = clamp(t, 0, DUR); camAt(t); g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  const roll = -truckY(t) / 1.8, Y = truckY(t), truck = t < 5.35, boy = boyAt(t), close = t > 9.45 && t < 12.2;
  ground(t);
  if (t < 17.6) { sidewalk(); shBegin(.8); meter(t >= 10.93); shEnd(); shBegin(.8); shAdd([[-22, -8, .8], [-20, -8, .8], [-20, -8, 14], [-21, -8, 14]]); shEnd(); building(); palm(-21, -7.4); meter(t >= 10.93); }
  paint(t);
  if (!close) {
    shBegin(0); car(-17.9, -2.2, C.sky); shEnd(); shBegin(0); car(-31, 1.2, "#F1ECE2"); shEnd(); car(-31, 1.2, "#F1ECE2"); car(-17.9, -2.2, C.sky, { cat: t }); 
    palmShadow(23, 33, 0); if (t > 9.6) { palmShadow(1.5, 31.6, 0); shBegin(0); tin(-.6, 22.6); shEnd(); tin(-.6, 22.6); }
    const mShadow = () => { const k = SUN[0]; if (t > 6.45) SUN[0] = .05; shBegin(0); man(t); shEnd(); SUN[0] = k; };
    if (truck) { shBegin(0); trikeBack(Y, t, roll); shEnd(); trikeBack(Y, t, roll); }
    const manFirst = t >= 10 && t < DROP; let mouth = null; if (manFirst) { mShadow(); mouth = man(t); }
    cvDraw(t); if (t >= DROP) { mShadow(); mouth = man(t); } if (truck) trikeFront(Y, t, roll);
     
    const mk2 = () => { mShadow(); mouth = man(t); }, bo = () => { shBegin(0); scooter(boy.p, boy.a, t, boy.lean); shEnd(); scooter(boy.p, boy.a, t, boy.lean); };
    if (t < 10) { if (boy) { const m = [11, 10, 0]; const near = 18.8; if (boy.p[0] + boy.p[1] < near) { bo(); mk2(); } else { mk2(); bo(); } } else mk2(); }
    island(t); if (t < 17.6 || 1) { palmShadow(23, 33, .81); shBegin(.8); bucket(19.8, 9.6, .8); chair(21, 14); crate(21.4, 25.5); crateB(); shEnd(); bucket(19.8, 9.6, .8); chair(21, 14); crate(21.4, 25.5); crateB(); }
    if (mouth) {
      bubble(t, 0, 2.86, mouth, 74, 196, ["Zid, zid, zid…"], 112, C.brick, [["Zid, ", 0], ["zid, ", 1.03], ["zid…", 1.96]]);
      bubble(t, 2.98, 4.55, mouth, 150, 196, ["7BESS!"], 176, C.brick);
      bubble(t, 4.7, 6.42, mouth, 74, 190, ["Khrejti 3la", "l page."], 116, C.brick);
      bubble(t, 15.0, 16.7, mouth, 74, 196, ["Daba, nichan."], 108, C.brick);
    }
  } else finger(t);
  if (!close) finger(t);
}
const IM = { long: document.getElementById("im-long"), fit: document.getElementById("im-fit"), off: document.getElementById("im-off"), on: document.getElementById("im-on") };
const film = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; if (ready) draw(v); } }; let ready = false;
const tl = gsap.timeline({ paused: true });
tl.fromTo(film, { t: 0 }, { t: DUR, duration: DUR, ease: "none" }, 0);
Promise.all([document.fonts.load(`400 100px ${FONT}`, "Zé"), ...Object.values(IM).map(i => i.decode().catch(() => { }))]).then(() => { makePaint(); ready = true; draw(film._t); window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl; });
