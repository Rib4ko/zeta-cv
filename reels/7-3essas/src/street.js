/* ---------- the street ---------- */
const C = { wall: "#F4EFE6", asphalt: "#6E7480", sky: "#9CC9DE", yel: "#FFD21F", brick: "#C4552D", paint: "#F7F6F1", ink: "#262B3A", walk: "#D9D2C5" };
const KY = -4.2, FY = -10.2, CX = 11, RR = 5; // kerb line, facade line, building corner, corner radius
const PW = 7.94, PH = 11.23, LT = .56;
const R1 = rng(7), specks = [], cracks = [], patches = [];
for (let i = 0; i < 950; i++) specks.push([-34 + R1() * 80, KY + .2 + R1() * 62, .04 + R1() * .1, R1()]);
for (let i = 0; i < 9; i++) { let x = -10 + R1() * 36, y = 14 + R1() * 26; const c = [[x, y]]; let a = R1() * 6; for (let j = 0; j < 7; j++) { a += (R1() - .5) * 1.5; x += Math.cos(a) * 1.1; y += Math.sin(a) * 1.1; c.push([x, y]); } cracks.push(c); }

function ground(t) {
  g.fillStyle = C.asphalt; g.fillRect(0, 0, W, H);
  poly([[-26, 27, 0], [-13, 26.2, 0], [-12.4, 33, 0], [-25, 34, 0]], "#666C78"); poly([[9.4, 21, 0], [16.6, 20.4, 0], [17, 27.6, 0], [9.8, 28, 0]], "#666C78");
  poly([[12.5, -30, 0], [15.5, -30, 0], [15.8, -3, 0], [12.4, -2, 0]], "#676D79");
  for (const [x, y, r, v] of specks) { const p = P([x, y, 0]); if (p[0] < -9 || p[0] > W + 9 || p[1] < -9 || p[1] > H + 9) continue; g.fillStyle = v > .55 ? "#7B818D" : "#626874"; const s = r * cam.k; g.fillRect(p[0], p[1], s * 1.5, s); }
  for (const c of cracks) line3(c.map(p => [p[0], p[1], 0]), "#5A606C", .07);
  // oil under the other cars, manhole
  poly(circ3([14.2, 17.4, 0], 1.5, [0, 0, 1], 30), "#565C68"); poly(circ3([14.2, 17.4, 0], 1.25, [0, 0, 1], 30), "#646A76"); for (let i = -2; i < 3; i++) line3([[13.4, 17.4 + i * .42, 0], [15, 17.4 + i * .42, 0]], "#565C68", .1, "butt");
  // centre line of the road, worn
  for (let i = -5; i < 9; i++) { const x = i * 9 - 2; poly(quadXY(x, 37, x + 5, 37.7), "#C9CCD0"); }
  // the spot
  spot();
}
const wear = []; for (let i = 0; i < 44; i++) wear.push([R1(), R1(), R1()]);
function spot() {
  const c = C.paint, a = LT;
  poly(quadXY(-a, -a, PW + a, 0), c); poly(quadXY(-a - 1.1, PH, PW + a + 1.1, PH + a), c); poly(quadXY(-a, -a, 0, PH + a), c); poly(quadXY(PW, -a, PW + a, PH + a), c);
  for (const [u, v, w] of wear) { const s = .05 + w * .16, L = 2 * (PW + PH), d = u * L; let x, y; if (d < PW) { x = d; y = -a * v; } else if (d < 2 * PW) { x = d - PW; y = PH + a * v; } else if (d < 2 * PW + PH) { x = -a * v; y = d - 2 * PW; } else { x = PW + a * v; y = d - 2 * PW - PH; } poly([[x, y, 0], [x + s * .9, y + s * .15, 0], [x + s * 1.2, y + s * .6, 0], [x + s * .3, y + s * .75, 0]], C.asphalt); }
  if (tex.page) onPlane([0, -3.35, 0], [PW, 0, 0], [0, 2.4, 0], () => g.drawImage(tex.page, 0, 0, 1, 1));
}
function kerb(x0, x1, y, dir) { // painted kerb, brick / white, vertical face towards the road
  for (let x = Math.floor(x0 / 3) * 3; x < x1; x += 3) { const a = Math.max(x, x0), b = Math.min(x + 3, x1), c = (Math.round(x / 3) & 1) ? C.brick : "#F1ECE2"; poly(quadXZ(a, 0, b, .8, y), c); poly(quadXY(a, y - .75, b, y, .8), shade(c, .1)); line3([[b, y, 0], [b, y, .8], [b, y - .75, .8]], "rgba(60,50,50,.35)", .05); }
}
function sidewalk() {
  // pavement with the rounded street corner
  const far = -70, top = []; top.push([far, KY, .8]); const cx = CX + 2.6 - 4, cy = KY - 4; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 - i / 12 * Math.PI / 2; top.push([cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, .8]); } top.push([CX + 2.6, -80, .8], [far, -80, .8]);
  const low = top.map(p => [p[0], p[1], 0]);
  poly(top, C.walk);
  for (let x = -60; x < CX + 2; x += 2.4) line3([[x, KY - .8, .8], [x, FY, .8]], "#C8C0B1", .05); line3([[far, KY - 3.2, .8], [cx + 3, KY - 3.2, .8]], "#C8C0B1", .05);
  kerb(-60, cx, KY);
  for (let i = 1; i < 13; i++) { const a = top[i], b = top[i + 1], c = (i >> 1) & 1 ? C.brick : "#F1ECE2"; poly([low[i], low[i + 1], b, a], shade(c, -.06 * i / 3)); }
  for (let y = cy; y > -60; y -= 3) { const c = (Math.round(y / 3) & 1) ? C.brick : "#F1ECE2"; poly(quadYZ(y - 3, 0, y, .8, CX + 2.6), shade(c, -.28)); }
}
/* the wall path: along +y face, round the corner, along +x face. u = distance */
function wallPt(u, off = 0) { // u<0: on the front (x = CX-RR+u); 0..arc: corner; after: side street
  const arc = RR * Math.PI / 2, ox = CX - RR, oy = FY - RR, r = RR + off;
  if (u <= 0) return [ox + u, FY + off, [0, 1, 0]]; if (u >= arc) return [CX + off, oy - (u - arc), [1, 0, 0]];
  const a = Math.PI / 2 - u / RR; return [ox + Math.cos(a) * r, oy + Math.sin(a) * r, [Math.cos(a), Math.sin(a), 0]];
}
function wallQuad(u0, u1, z0, z1, c, off = 0, raw) { const n = (u1 <= 0 || u0 >= RR * 1.571) ? 1 : Math.max(1, Math.ceil((u1 - u0) / .55)); for (let i = 0; i < n; i++) { const a = wallPt(lerp(u0, u1, i / n), off), b = wallPt(lerp(u0, u1, (i + 1) / n), off), m = wallPt(lerp(u0, u1, (i + .5) / n), off)[2]; if (facing(m) > 0) poly([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], raw ? c : tone(c, m)); } }
function wallTop(u0, u1, z, off0, off1, c) { const n = Math.max(1, Math.ceil((u1 - u0) / .7)), A = [], B = []; for (let i = 0; i <= n; i++) { const a = wallPt(lerp(u0, u1, i / n), off0), b = wallPt(lerp(u0, u1, i / n), off1); A.push([a[0], a[1], z]); B.push([b[0], b[1], z]); } if (facing([0, 0, 1]) > 0) poly(A.concat(B.reverse()), c); }
const ARC = RR * Math.PI / 2;
function win(u0, u1, z0, z1, open) {
  wallQuad(u0 - .25, u1 + .25, z0 - .25, z1 + .25, "#E2DACB", .02); wallQuad(u0, u1, z0, z1, "#4E6377", .03);
  const m = (u0 + u1) / 2; wallQuad(m - .1, m + .1, z0, z1, "#F4EFE6", .04);
  const w = (u1 - u0) / 2; wallQuad(u0 - (open ? w * .9 : 0), u0 + (open ? 0 : w * .94), z0, z1, C.sky, .06); if (open !== 2) wallQuad(u1 - (open ? 0 : w * .94), u1 + (open ? w * .9 : 0), z0, z1, C.sky, .06);
  const n = Math.round((z1 - z0) / .45); for (let i = 1; i < n; i++) { const z = z0 + i * (z1 - z0) / n; wallQuad(u0 - (open ? w * .9 : 0) + .12, u0 + (open ? -.12 : w * .82), z, z + .08, "#7FAFC7", .07); if (open !== 2) wallQuad(u1 + (open ? .12 : -w * .82), u1 + (open ? w * .9 - .12 : -.12), z, z + .08, "#7FAFC7", .07); }
}
function building() {
  wallQuad(-75, ARC + 60, .8, 48, C.wall);
  // plinth and streamline grooves
  wallQuad(-75, ARC + 60, .8, 2, "#CDBFA9", .04);
  for (const z of [12.6, 13.2, 13.8]) wallQuad(-75, ARC + 60, z, z + .16, "#D8CFBE", .03);
  for (const z of [24.6, 25.2]) wallQuad(-75, ARC + 60, z, z + .16, "#D8CFBE", .03);
  // water stain under a balcony, patched plaster
  wallQuad(-15.4, -14.9, 14, 18, "#E3DBCB", .02); wallQuad(-14.6, -14.3, 14, 16.5, "#E3DBCB", .02);
  // mechanic's roller shutter, half up
  wallQuad(-33, -21, .8, 11, "#2C3140", .03); wallQuad(-33, -21, 5.6, 11, "#7E9AA8", .06); for (let i = 0; i < 11; i++) wallQuad(-33, -21, 5.7 + i * .48, 5.82 + i * .48, "#6A8694", .08);
  wallQuad(-33.5, -20.5, 11, 12, "#5B7686", .3); wallQuad(-31.5, -27, .8, 4.2, "#3D4356", .05);
  // small wooden door + electricity box
  wallQuad(-17.5, -13.5, .8, 9.6, "#8A5B3C", .04); wallQuad(-17.1, -15.7, 5.2, 9.1, "#A06D49", .06); wallQuad(-15.3, -13.9, 5.2, 9.1, "#A06D49", .06); wallQuad(-17.1, -15.7, 1.4, 4.7, "#A06D49", .06); wallQuad(-15.3, -13.9, 1.4, 4.7, "#A06D49", .06);
  wallQuad(-19.8, -18.6, 5, 7, "#B9BDC2", .3);
  // pharmacy: glass front round the corner
  wallQuad(-4.6, ARC + 9, 2, 9.4, "#54788A", .04); for (let u = -4.6; u <= ARC + 9; u += 2.6) wallQuad(u, u + .22, 2, 9.4, "#F2F5F4", .08);
  wallQuad(-4.6, ARC + 9, 6.9, 7.1, "#F2F5F4", .08); wallQuad(-3.6, -2.4, 2.2, 4.6, "#DDE9EA", .06); wallQuad(-1, .4, 2.2, 5.2, "#C5DBE0", .06); wallQuad(1.6, 3, 2.2, 4, "#EFD9CF", .06);
  wallQuad(-5, ARC + 9.4, 9.6, 11.8, "#2F8C57", .35); wallTop(-5, ARC + 9.4, 11.8, 0, .35, "#46A56E");
  // upper windows
  win(-32, -28.5, 16, 22, 1); win(-23.5, -20, 16, 22, 1); win(-10.5, -7, 16, 22, 2); win(ARC + 8, ARC + 11, 16, 22, 1); win(ARC + 16, ARC + 19, 16, 22, 0);
  win(-32, -28.5, 28, 34, 0); win(-23.5, -20, 28, 34, 1); win(-10.5, -7, 28, 34, 1);
  // rounded balcony
  for (const z of [14.4, 26.6]) {
    wallQuad(-1.2, ARC + 3, z + .8, z + 8, "#4E6377", .04); for (let u = -1.2; u < ARC + 3; u += 2) wallQuad(u, u + .3, z + .8, z + 8, "#F4EFE6", .08);
    wallTop(-4, ARC + 4.5, z + .6, 0, 2.6, "#E4DCCD"); wallQuad(-4, ARC + 4.5, z - .4, z + 2.4, C.wall, 2.6); for (const k of [.3, .9, 1.5]) wallQuad(-4, ARC + 4.5, z + k, z + k + .2, "#D3C8B4", 2.63); wallTop(-4, ARC + 4.5, z + 2.4, 2.3, 2.6, "#FFFDF8");
    if (facing([-1, 0, 0]) > 0) 0;
  }
  // washing on the balcony rail
  const cl = [["#C4552D", -3.4, 1.5], ["#9CC9DE", -1.6, 1.1], ["#F7F6F1", -.1, 1.7]]; for (const [c, u, w] of cl) wallQuad(u, u + w, 14.6, 17, c, 2.72);
  // pharmacy cross
  const X = CX - RR - 6.4, y = FY; if (facing([0, 1, 0]) > 0) { box(X - .15, y, 13.4, X + .15, y + 1.2, 13.7, "#8C949C"); }
  const cr = (d, c) => { const o = wallPt(-6.4, d); const q = (a, b, e, f) => poly(quadXZ(o[0] + a, b, o[0] + e, f, o[1]), c); q(-.75, 11.6, .75, 16); q(-2.2, 13, 2.2, 14.6); };
  cr(1.0, "#1F6B41"); cr(1.25, "#2FA463");
}
function palm(x, y) {
  if (!shp) { poly(quadXY(x - 1.8, y - 1.8, x + 1.8, y + 1.8, .82), "#7A5238"); line3([...quadXY(x - 1.8, y - 1.8, x + 1.8, y + 1.8, .85), [x - 1.8, y - 1.8, .85]], "#F1ECE2", .22); }
  const top = [x + 1.1, y - .5, 27]; const tr = []; for (let i = 0; i <= 9; i++) tr.push([lerp(x, top[0], Math.pow(i / 9, 1.6)), lerp(y, top[1], i / 9), .8 + i * 2.9]);
  if (!shp) { for (let i = 0; i < 9; i++) blob([[tr[i], .78 - i * .025], [tr[i + 1], .6 - i * .02]], i & 1 ? "#A98A6A" : "#9C7E5F", { dark: -.25 }); }
  const fr = [[0, 9.5, 2.4], [40, 9, 3.6], [85, 9.6, 1.6], [130, 9, 3], [175, 9.8, 2.2], [215, 9, 3.4], [262, 9.6, 2], [310, 9.2, 3.2]].map(([a, l, u]) => [a * Math.PI / 180, l, u]);
  fr.sort((a, b) => (Math.cos(a[0]) + Math.sin(a[0])) - (Math.cos(b[0]) + Math.sin(b[0]))).forEach(([a, l, u], k) => {
    const sp = (p) => [top[0] + Math.cos(a) * l * p, top[1] + Math.sin(a) * l * p, top[2] + u * 4 * p * (1 - p) - 5.5 * p * p]; const A = [], B = [], nx = -Math.sin(a), ny = Math.cos(a);
    for (let i = 0; i <= 11; i++) { const p = i / 11, w = 1.9 * Math.sin(Math.PI * Math.min(1, p * .9 + .1)) * (i & 1 ? .55 : 1.1), c = sp(p); A.push([c[0] + nx * w, c[1] + ny * w, c[2] - w * .5]); B.push([c[0] - nx * w, c[1] - ny * w, c[2] - w * .5]); }
    const mid = Array.from({ length: 12 }, (_, i) => sp(i / 11)); poly(mid.concat(A.slice().reverse()), k & 1 ? "#4F8A57" : "#477F50"); poly(mid.concat(B.slice().reverse()), k & 1 ? "#3C6F47" : "#376842");
  });
}
/* palm shadow thrown on the road by a tree behind us: only the shadow is in frame */
function palmShadow(cx, cy, z) { g.save(); path2(quadXY(z ? 17.5 : -60, 3, z ? 90 : 17.5, 90, z).map(P)); g.clip(); g.beginPath(); for (let k = 0; k < 9; k++) { const a = k * .7 + .25, l = 9 + (k * 37 % 5) * .7, A = [], B = [], nx = -Math.sin(a), ny = Math.cos(a); for (let i = 0; i <= 34; i++) { const p = i / 34, e = !(i & 1), w = 2.1 * Math.sin(Math.PI * Math.min(1, p * .82 + .16)) * (e ? 1 : .22), q0 = p + (e ? .11 : 0), x = cx + Math.cos(a) * l * q0, y = cy + Math.sin(a) * l * q0; A.push(P([x + nx * w, y + ny * w, z])); B.push(P([x - nx * w, y - ny * w, z])); } const q = hull([A[0]]).concat(A, B.reverse()); let ar = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; ar += p[0] * r[1] - r[0] * p[1]; }); if (ar < 0) q.reverse(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); } g.fillStyle = "rgba(36,44,66,.26)"; g.fill("nonzero"); g.restore(); }

function car(x0, y0, c, o = {}) { // small city car, nose towards +y
  const w = 9.4, x1 = x0 + w, y = v => y0 + v;
  const pr = [[0, 1.3], [0, 4.6], [.8, 5.2], [2.2, 8.3], [3.4, 8.9], [10.5, 9], [12, 8.6], [16, 5.6], [21.6, 4.9], [23, 4.1], [23.3, 1.3]].map(p => [y(p[0]), p[1]]);
  if (shp) { extr(pr, x0, x1, c); return; }
  for (const yy of [4.6, 18.6]) wheel([x0 + .8, y(yy), 1.75], 1.75, 1.3);
  extr(pr, x0, x1, c);
  const s = x1 + .02, glass = "#40566A";
  poly([[s, y(3), 5.4], [s, y(3.9), 8.1], [s, y(7), 8.3], [s, y(7), 5.3]], shade(glass, -.1)); poly([[s, y(7.5), 5.3], [s, y(7.5), 8.3], [s, y(11), 8.2], [s, y(14.6), 5.4]], shade(glass, -.1));
  line3([[s, y(7.2), 8.4], [s, y(7.2), 2.2]], shade(c, -.45), .07); line3([[s, y(14.4), 5.2], [s, y(13.6), 2.2], [s, y(7.2), 2.2]], shade(c, -.45), .07); box(s, y(8), 4.5, s + .12, y(9.2), 4.75, "#D9DEE2");
  poly([[x0 + .9, y(12.25), 8.42], [x1 - .9, y(12.25), 8.42], [x1 - .5, y(15.75), 5.8], [x0 + .5, y(15.75), 5.8]], glass); poly([[x0 + 1.8, y(12.6), 8.2], [x0 + 3.6, y(12.6), 8.2], [x0 + 2.8, y(15.3), 6.15], [x0 + 1, y(15.3), 6.15]], shade(glass, .18));
  poly(quadXZ(x0 + .7, 3.1, x0 + 2.4, 4.2, y(23.2)), "#F3F1E6"); poly(quadXZ(x1 - 2.4, 3.1, x1 - .7, 4.2, y(23.2)), "#F3F1E6"); poly(quadXZ(x0 + 3, 2, x1 - 3, 3, y(23.35)), "#F7F6F1"); line3([[x0 + .1, y(23.4), 1.9], [x1 - .1, y(23.4), 1.9]], "#3A4050", .35);
  for (const yy of [4.6, 18.6]) { poly(circ3([s, y(yy), 1.8], 2.15, [1, 0, 0]).filter(p => p[2] > 1.2), shade(c, -.55)); wheel([x1 - .5, y(yy), 1.75], 1.75, 1.1); }
  if (o.cat) cat([x0 + 6.6, y(18.8), 5.35], o.cat);
}
function cat(p, t) { const a = v => add(p, v), c = "#E8E2D6", d = "#8A7460"; const tail = Math.sin(t * 2.2) * .5;
  line3([a([-1.6, -.6, .3]), a([-2.3, .3, .3]), a([-2.2, 1.3, .3 + Math.max(0, tail)])], d, .36);
  blob([[a([-1.1, 0, .55]), .62], [a([.4, .1, .5]), .55]], c); blob([[a([-.6, -.1, .95]), .34], [a([-.1, -.05, .95]), .28]], d); const h = a([1.05, .35, .95]); blob([[h, .52]], c); for (const s of [-1, 1]) blob([[add(h, [s * .24, -s * .24, .42]), .16], [add(h, [s * .32, -s * .32, .72]), .05]], d);
  for (const s of [-1, 1]) line3([add(h, [.36 + s * .14, .36 - s * .14, .08]), add(h, [.36 + s * .3, .36 - s * .3, .1])], "#3A3330", .07); blob([[add(h, [.45, .45, -.1]), .08]], C.brick, { flat: 1 }); blob([[a([1.1, .8, .22]), .2], [a([.7, .5, .3]), .22]], c); }

function meter(state) { // pay station with a phone for a screen
  const x0 = -4.1, x1 = 1.1, y0 = -8.6, y1 = -6.1, z0 = .8;
  if (shp) { box(x0, y0, z0, x1, y1, 13, C.ink); return; }
  box(x0 - .3, y0 - .2, z0, x1 + .3, y1 + .3, z0 + .5, "#8D949E"); box(x0, y0, z0 + .5, x1, y1, 13.4, "#2D4A6B"); box(x0 - .35, y0 - .25, 13.4, x1 + .35, y1 + .35, 13.9, "#E9ECEF");
  const y = y1 + .02; poly(quadXZ(x0 + .35, 1.8, x1 - .35, 3.1, y), "#24405F"); poly(quadXZ(x0 + 1.6, 2.1, x1 - 1.6, 2.4, y + .01), "#101A2A");
  // phone
  const cx = (x0 + x1) / 2, pw = 4.05, ph = pw * 2532 / 1170, pz = 3.75; onPlane([cx - pw / 2 - .2, y + .02, pz + ph + .2], [1, 0, 0], [0, 0, -1], () => { g.beginPath(); g.roundRect(0, 0, pw + .4, ph + .4, .62); g.fillStyle = "#14171F"; g.fill(); g.beginPath(); g.roundRect(.2, .2, pw, ph, .45); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(state ? IM.on : IM.off, .2, .2, pw, ph); });
  // round P sign on a mast
  cyl([cx, -7.4, 13.9], [cx, -7.4, 15.2], .2, "#8D949E");
}
const METER = { x: -1.5, y: -6.08, pw: 4.05, z: 3.75, ph: 4.05 * 2532 / 1170 };
const meterAt = (px, py) => [METER.x - METER.pw / 2 + px / 1170 * METER.pw, METER.y, METER.z + METER.ph * (1 - py / 2532)];

function island(t) { // his corner: chair, bucket, sponge
  const x0 = 17.5; if (shp) return; for (let y = 3; y < 70; y += 3) { const c = (y / 3) & 1 ? C.brick : "#F1ECE2"; if (facing([-1, 0, 0]) > 0) poly(quadYZ(y, 0, y + 3, .8, x0), c); poly(quadXY(x0, y, x0 + .75, y + 3, .8), shade(c, .1)); }
  poly(quadXY(x0 + .75, 3, 70, 70, .8), C.walk); poly(quadXZ(x0, 0, 70, .8, 3), "#B8AF9F"); for (let y = 6; y < 70; y += 3.2) line3([[x0 + .8, y, .81], [60, y, .81]], "#C8C0B1", .05); for (let x = x0 + 4; x < 60; x += 3.2) line3([[x, 3, .81], [x, 70, .81]], "#C8C0B1", .05);
}
function chair(x, y) { const c = "#F2F0EA", z = .8, q = (a, b, e, f) => line3([[x + a[0], y + a[1], z + a[2]], [x + b[0], y + b[1], z + b[2]]], e, f);
  if (shp) { box(x, y, z + 2.6, x + 3, y + 3, z + 3, c); box(x, y, z + 3, x + .4, y + 3, z + 6, c); return; }
  q([.2, .2, 0], [.2, .2, 2.8], shade(c, -.3), .3); q([.2, 2.8, 0], [.2, 2.8, 2.8], shade(c, -.2), .3); q([2.9, .2, 0], [2.7, .2, 2.8], shade(c, -.2), .3); 
  box(x, y, z + 2.7, x + 3, y + 3, z + 3, c); q([2.95, 2.95, 0], [2.7, 2.8, 2.8], shade(c, -.05), .32);
  poly([[x + .1, y + .1, z + 3], [x + .1, y + 2.9, z + 3], [x - .4, y + 2.7, z + 6.3], [x - .4, y + .3, z + 6.3]], shade(c, -.1)); for (let i = 0; i < 4; i++) line3([[x + .05, y + .6 + i * .6, z + 3.5], [x - .3, y + .7 + i * .53, z + 5.7]], shade(c, -.4), .2);
  blob([[[x + .8, y + .8, z + 3.3], .42], [[x + 2.4, y + .8, z + 3.3], .42], [[x + 2.4, y + 2.4, z + 3.3], .42], [[x + .8, y + 2.4, z + 3.3], .42]], C.brick); blob([[[x + 1.3, y + 1.3, z + 3.55], .2], [[x + 1.9, y + 1.9, z + 3.55], .2]], shade(C.brick, .25), { flat: 1 }); }
function bucket(x, y, z = 0) { if (shp) { cyl([x, y, z], [x, y, z + 2], 1, C.sky); return; } cyl([x, y, z], [x, y, z + 2.1], .85, "#5D9DBB", "#3E7591", 1.12); poly(circ3([x, y, z + 1.95], .98, [0, 0, 1]), "#CFE4EC"); blob([[[x + .5, y - .1, z + 2.1], .35], [[x - .1, y + .3, z + 2.15], .3]], "#E9E3D5"); const h = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; h.push([x + Math.cos(a) * 1.1, y - Math.cos(a) * .2 + .3, z + 2 + Math.sin(a) * 1.1]); } line3(h, "#E9ECEF", .1);
  blob([[[x + 2, y + .7, z + .3], .32], [[x + 2.9, y + .5, z + .3], .32]], "#D98B62"); }

/* triporteur. Y = rear edge of the bed, nose towards +y */
function trikeBack(Y, t, roll) {
  const c = C.brick; if (shp) { box(-.5, Y, 2.6, 8.5, Y + 12.6, 4.6, c); box(2.6, Y + 13, 1.2, 5.4, Y + 19, 5, c); wheelSet(Y, roll); person([4, Y + 15.4, 0], Math.PI / 2, DRV, 1, DRVS); return; }
  wheel([.2, Y + 4.4, 1.8], 1.8, 1, [1, 0, 0], roll); box(.9, Y + .6, 2, 7.1, Y + 13, 2.7, "#3B4152"); cyl([.4, Y + 4.4, 1.8], [7.8, Y + 4.4, 1.8], .3, "#2A2F3B");
  box(-.5, Y, 2.7, 8.5, Y + 12.6, 3.4, c, { top: "#A9784F" }); for (let x = .7; x < 8.4; x += 1.25) line3([[x, Y + .05, 3.41], [x, Y + 12.4, 3.41]], "#8E6240", .06);
  box(-.5, Y, 3.4, -.2, Y + 12.6, 4.7, c);
}
function wheelSet(Y, roll) { wheel([7.9, Y + 4.4, 1.8], 1.8, 1, [1, 0, 0], roll); wheel([4, Y + 21.4, 1.8], 1.8, .9, [1, 0, 0], roll); }
const DRV = mixPose(POSE0, { hz: 4.9, lean: .5, fr: [1.5, 2.1, 1.2], fl: [-1.5, 2.1, 1.2], hr: [1.9, 3.2, 6.7], hl: [-1.9, 3.2, 6.7], dr: [0, 1, 0], dl: [0, 1, 0], er: [1, -.3, -.6], el: [-1, -.3, -.6], hy: .5 }, 1);
const DRVS = { shirt: "#6B7F5E", pants: "#3C3A45", helmet: "#E9ECEF", skin: "#B87A52", long: 1, mous: null, hair: "#2A211E", brow: "#2A211E", shoe: "#5A4130" };
function trikeFront(Y, t, roll) {
  const c = C.brick; wheel([7.9, Y + 4.4, 1.8], 1.8, 1, [1, 0, 0], roll);
  box(8.2, Y, 3.4, 8.5, Y + 12.6, 4.7, c); const s = 8.52; // painted side board: white band and lozenges, as they do
  poly(quadYZ(Y + .3, 3.0, Y + 12.3, 3.25, s), "#F4EFE6"); for (let i = 0; i < 8; i++) { const y = Y + 1 + i * 1.5; poly([[s, y - .5, 4.05], [s, y, 3.62], [s, y + .5, 4.05], [s, y, 4.5]], i & 1 ? "#F4EFE6" : C.sky); }
  poly([[s + .3, Y + 2.2, 3.1], [s + .3, Y + 6.6, 3.1], [s + .3, Y + 6.9, 2.4], [s, Y + 6.9, 2.6], [s, Y + 2, 2.6]], shade(c, -.4));
  box(-.5, Y + 12.35, 3.4, 8.5, Y + 12.6, 6.4, c); 
  wheel([4, Y + 21.4, 1.8], 1.8, .9, [1, 0, 0], roll); box(3.1, Y + 12.6, 1.6, 4.9, Y + 17.4, 3, "#474E60"); cyl([4, Y + 15.8, 2.2], [5.6, Y + 15.8, 2.2], .8, "#8B929C", "#B9BFC6");
  extr([[Y + 13.2, 3], [Y + 13.2, 4.6], [Y + 16.6, 4.6], [Y + 17.1, 5.3], [Y + 19, 5.1], [Y + 19.2, 4], [Y + 17, 3]], 3.1, 4.9, c); box(3, Y + 13.1, 4.6, 5, Y + 16.4, 5, "#2B2F3A");
  line3([[4.6, Y + 21.4, 1.8], [4.6, Y + 19.4, 6.4]], "#B9BFC6", .28); line3([[3.4, Y + 21.4, 1.8], [3.4, Y + 19.4, 6.4]], "#9AA1AB", .28); blob([[[4, Y + 20.6, 3.9], .45], [[4, Y + 22.4, 3.7], .4]], c);
  person([4, Y + 15.2, 0], Math.PI / 2, DRV, 1, DRVS);
  line3([[1.9, Y + 18.4, 6.9], [3.2, Y + 19.2, 6.5], [4.8, Y + 19.2, 6.5], [6.1, Y + 18.4, 6.9]], "#2B2F3A", .24); cyl([4, Y + 19.5, 5.9], [4, Y + 20.2, 5.8], .62, "#B9BFC6", "#F6F3E4"); 
  line3([[6, Y + 18.6, 6.9], [6.4, Y + 18.9, 8.2]], "#8B929C", .1); poly(circ3([6.4, Y + 18.9, 8.6], .5, [0, 1, 0]), "#9CC9DE");
}
/* the boy's scooter; origin under its middle, heading a (0 = +x) */
function scooter(p, a, t, lean) {
  const f = [Math.cos(a), Math.sin(a), 0], r = [-f[1], f[0], 0], at = (x, y, z) => [p[0] + r[0] * x + f[0] * y + r[0] * z * lean, p[1] + r[1] * x + f[1] * y + r[1] * z * lean, z], c = "#EDE7DA";
  const L = []; const put = (q, fn) => L.push([depth(q), fn]);
  put(at(0, -3.4, 1), () => wheel(at(0, -3.4, 1.3), 1.3, .7, r, t * 9)); put(at(0, 4.2, 1), () => wheel(at(0, 4.2, 1.3), 1.3, .7, r, t * 9));
  put(at(0, -2.4, 2), () => { blob([[at(0, -4.2, 2.9), .6], [at(0, -1, 3.4), .8], [at(0, -.8, 1.7), .7], [at(0, -3.4, 2.2), .8]], c); blob([[at(0, -4.2, 4), .35], [at(0, -.7, 4), .42]], "#2B2F3A"); });
  put(at(0, 1, 1), () => blob([[at(.45, -.8, 1.3), .35], [at(-.45, -.8, 1.3), .35], [at(.45, 2.4, 1.3), .35], [at(-.45, 2.4, 1.3), .35]], "#474E60"));
  put(at(0, 3.4, 4), () => { blob([[at(.7, 2.9, 1.9), .3], [at(-.7, 2.9, 1.9), .3], [at(.45, 2.4, 5.2), .4], [at(-.45, 2.4, 5.2), .4]], c); blob([[at(0, 4.2, 2.5), .4], [at(0, 3.5, 2.7), .45]], shade(c, -.12)); line3([at(1.6, 1.9, 6), at(0, 2.3, 5.9), at(-1.6, 1.9, 6)], "#2B2F3A", .24); blob([[at(0, 2.75, 5.6), .38]], "#F7F6F1"); });
  put(at(0, -.6, 5.4), () => person(at(0, -1.5, 0), a, BOY, .84, BOYS));
  L.sort((x, y) => x[0] - y[0]).forEach(q => q[1]());
}
const BOY = mixPose(POSE0, { hz: 5.5, lean: .35, fr: [.7, 2.6, 1.7], fl: [-.7, 2.6, 1.7], hr: [1.7, 3.7, 7.2], hl: [-1.7, 3.7, 7.2], dr: [0, 1, 0], dl: [0, 1, 0], er: [1, -.2, -.5], el: [-1, -.2, -.5], hy: -.75, hp: -.2, mouth: 1 }, 1);
const BOYS = { shirt: "#C4552D", pants: "#4E6A86", mop: "#2A211E", hair: "#2A211E", brow: "#2A211E", skin: "#CF956A", shoe: "#F7F6F1" };
function crate(x, y) { const z = .8; if (shp) { box(x, y, z, x + 3.4, y + 2.6, z + 2.3, C.ink); cyl([x + .9, y + 1.2, z + 2.3], [x + .9, y + 1.2, z + 4.4], .5, C.ink); return; } // upturned crate, tea flask, glass, folded paper
  box(x, y, z, x + 3.4, y + 2.6, z + 2.3, "#4E8FAE"); for (let i = 0; i < 3; i++) { poly(quadXZ(x + .3, z + .3 + i * .65, x + 3.1, z + .6 + i * .65, y + 2.61), "#2F5F78"); poly(quadYZ(y + .3, z + .3 + i * .65, y + 2.3, z + .6 + i * .65, x + 3.41), "#274F65"); }
  poly([[x + 1.7, y + .3, z + 2.33], [x + 3.2, y + .6, z + 2.33], [x + 2.9, y + 2.2, z + 2.33], [x + 1.4, y + 1.9, z + 2.33]], "#F2EEE3"); for (let i = 0; i < 4; i++) line3([[x + 1.9, y + .7 + i * .32, z + 2.35], [x + 2.8, y + .88 + i * .32, z + 2.35]], "#A9A79F", .08);
  cyl([x + .9, y + 1, z + 2.3], [x + .9, y + 1, z + 4], .52, "#A8452A", C.brick); cyl([x + .9, y + 1, z + 4], [x + .9, y + 1, z + 4.7], .42, "#D8DCE0", "#EEF1F3"); cyl([x + 2.3, y + 1.2, z + 2.35], [x + 2.3, y + 1.2, z + 3.2], .27, "#9A5A2B", "#B87236", .33); }
function crateB() { const x = 27, y = 20.5; if (shp) { box(x, y, .8, x + 4, y + 9, 3.4, C.ink); return; } // bench, cut by the frame
  for (const yy of [y + .6, y + 7.6]) box(x + .4, yy, .8, x + 3.6, yy + .8, 3, "#5B6272"); for (let i = 0; i < 4; i++) box(x + i, y, 3, x + i + .8, y + 9, 3.4, "#A9784F"); }
function tin(x, y) { if (shp) { cyl([x, y, 0], [x, y, 2], 1.2, C.ink); return; } blob([[[x + 1.5, y + .9, 0], .5], [[x + 2.1, y + 1.2, 0], .35]], C.paint, { flat: 1 }); cyl([x, y, 0], [x, y, 2], 1.2, "#8B929C", "#D9DDE1"); poly(circ3([x, y, 1.9], 1.02, [0, 0, 1]), C.paint); line3([[x + 1.0, y + .6, 2], [x + 1.0, y + .6, .9]], C.paint, .3); }
