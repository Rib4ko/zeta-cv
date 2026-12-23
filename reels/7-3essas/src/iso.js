/* ---------- one world, one projection: P(x,y,z) -> screen ---------- */
const W = 1080, H = 1920;
const cv = document.getElementById("stage"), g = cv.getContext("2d");
const cam = { x: 0, y: 0, z: 0, k: 60, az: 45, el: 35.264, cx: 540, cy: 900 };
let cA, sA, cE, sE;
function setCam(o) { Object.assign(cam, o); const a = cam.az * Math.PI / 180, e = cam.el * Math.PI / 180; cA = Math.cos(a); sA = Math.sin(a); cE = Math.cos(e); sE = Math.sin(e); }
function P(p) {
  const X = p[0] - cam.x, Y = p[1] - cam.y, Z = p[2] - cam.z;
  return [cam.cx + cam.k * (X * cA - Y * sA), cam.cy + cam.k * ((X * sA + Y * cA) * sE - Z * cE)];
}
const depth = p => (p[0] * sA + p[1] * cA) * cE + p[2] * sE;           // towards the camera
const facing = n => (n[0] * sA + n[1] * cA) * cE + n[2] * sE;           // >0 = seen
/* light: from the upper left, high noon */
const SUN = [0.42, 0.1];
const SH = (p, gz = 0) => [p[0] + (p[2] - gz) * SUN[0], p[1] + (p[2] - gz) * SUN[1], gz];

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, p) => a + (b - a) * p;
const lerp3 = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const io = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const out = p => 1 - Math.pow(1 - p, 3);
const back = p => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
const seg = (t, a, b) => clamp((t - a) / (b - a));
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function hex(c) { return [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); }
function shade(c, f) { const h = hex(c), to = f < 0 ? [38, 44, 66] : [255, 255, 255], a = Math.abs(f); return "#" + h.map((v, i) => Math.round(lerp(v, to[i], a)).toString(16).padStart(2, "0")).join(""); }
/* tone of a face by its normal */
const tone = (c, n) => { const l = -0.78 * n[0] + 0.12 * n[1] + 0.62 * n[2]; return shade(c, clamp(l > .35 ? (l - .35) * .35 : (l - .35) * .42, -.42, .3)); };

function path2(pts, close = true) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); }
function poly(pts3, fill, stroke, lw) { path2(pts3.map(P)); if (fill) { g.fillStyle = fill; g.fill(); g.strokeStyle = fill; g.lineWidth = .8; if (!stroke) g.stroke(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw * cam.k; g.lineJoin = "round"; g.stroke(); } }
function line3(pts3, col, w, cap = "round") { path2(pts3.map(P), false); g.strokeStyle = col; g.lineWidth = w * cam.k; g.lineCap = cap; g.lineJoin = "round"; g.stroke(); }
const quadXY = (x0, y0, x1, y1, z = 0) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
const quadXZ = (x0, z0, x1, z1, y) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
const quadYZ = (y0, z0, y1, z1, x) => [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]];

function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && c(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length > 1 && c(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  lo.pop(); up.pop(); return lo.concat(up);
}

/* shadows of a group go in one path, so they never stack */
let shp = null, shGz = 0;
const shBegin = (gz = 0) => { shp = new Path2D(); shGz = gz; };
function shAdd(pts3) { const h = hull(pts3.map(p => P(SH(p, shGz)))); if (h.length < 3) return; h.forEach((p, i) => i ? shp.lineTo(p[0], p[1]) : shp.moveTo(p[0], p[1])); shp.closePath(); }
function shEnd(col = "rgba(36,44,66,.30)") { g.fillStyle = col; g.fill(shp); shp = null; }

/* box: only faces turned to the camera are drawn */
function box(x0, y0, z0, x1, y1, z1, c, o = {}) {
  if (shp) { shAdd([...quadXY(x0, y0, x1, y1, z0), ...quadXY(x0, y0, x1, y1, z1)]); return; }
  const F = [[[1, 0, 0], quadYZ(y0, z0, y1, z1, x1)], [[-1, 0, 0], quadYZ(y0, z0, y1, z1, x0)], [[0, 1, 0], quadXZ(x0, z0, x1, z1, y1)], [[0, -1, 0], quadXZ(x0, z0, x1, z1, y0)], [[0, 0, 1], quadXY(x0, y0, x1, y1, z1)]];
  for (const [n, q] of F) if (facing(n) > 0.001) poly(q, (n[2] && o.top) || tone(c, n));
}
/* extrude a (y,z) side profile along x; profile counter-clockwise seen from +x */
function extr(pr, x0, x1, c, o = {}) {
  if (shp) { for (let i = 0; i < pr.length; i++) { const a = pr[i], b = pr[(i + 1) % pr.length]; shAdd([[x0, a[0], a[1]], [x1, a[0], a[1]], [x0, b[0], b[1]], [x1, b[0], b[1]], [x0, a[0], shGz], [x1, b[0], shGz]]); } return; }
  const fs = [];
  let area = 0; pr.forEach((a, i) => { const b = pr[(i + 1) % pr.length]; area += a[0] * b[1] - b[0] * a[1]; }); const sg = area > 0 ? 1 : -1;
  pr.forEach((a, i) => { const b = pr[(i + 1) % pr.length], n = nrm([0, sg * (b[1] - a[1]), -sg * (b[0] - a[0])]); if (facing(n) > 0.001) fs.push([depth([(x0 + x1) / 2, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), n, [[x0, a[0], a[1]], [x1, a[0], a[1]], [x1, b[0], b[1]], [x0, b[0], b[1]]], i]); });
  fs.sort((a, b) => a[0] - b[0]).forEach(f => poly(f[2], (o.faces && o.faces[f[3]]) || tone(c, f[1])));
  const side = facing([1, 0, 0]) > 0 ? x1 : x0; if (facing([1, 0, 0]) > .001) poly(pr.map(p => [side, p[0], p[1]]), o.side || tone(c, [1, 0, 0]));
}
/* wheel / disc with its axle along unit vector ax */
function circ3(c, r, ax, n = 40) { const u = Math.abs(ax[2]) > .9 ? [1, 0, 0] : nrm(cross(ax, [0, 0, 1])), v = cross(ax, u), o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push(add(c, add(mul(u, r * Math.cos(a)), mul(v, r * Math.sin(a))))); } return o; }
function cyl(a, b, r, c, capc, r2 = r) {
  const ax = nrm(sub(b, a)), A = circ3(a, r, ax), B = circ3(b, r2, ax);
  if (shp) { shAdd(A.concat(B)); return; }
  path2(hull(A.concat(B).map(P))); g.fillStyle = c; g.fill();
  const f = facing(ax); if (Math.abs(f) > .01) poly(f > 0 ? B : A, capc || shade(c, .12));
}
function wheel(c, r, w, ax = [1, 0, 0], spin = 0, hub = "#C9CED4") {
  const a = add(c, mul(ax, -w / 2)), b = add(c, mul(ax, w / 2)); cyl(a, b, r, "#23262F", "#2F333D"); if (shp) return;
  const f = facing(ax) > 0 ? b : a; poly(circ3(f, r * .6, ax), hub); poly(circ3(f, r * .2, ax), "#6F7782");
  const u = nrm(cross(ax, [0, 0, 1])), v = cross(ax, u);
  for (let i = 0; i < 3; i++) { const q = spin + i * Math.PI / 3, d = add(mul(u, Math.cos(q) * r * .55), mul(v, Math.sin(q) * r * .55)); line3([add(f, d), sub(f, d)], "#8B929C", .07); }
}
/* soft solids: hull of spheres. col may shade its own dark side */
function sph(p, r, n = 24) { const s = P(p), o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([s[0] + Math.cos(a) * r * cam.k, s[1] + Math.sin(a) * r * cam.k]); } return o; }
function blob(list, c, o = {}) {
  if (shp) { let pts = []; for (const [p, r] of list) { const q = SH(p, shGz); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; pts.push(P([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, shGz])); } } const h = hull(pts); h.forEach((p, i) => i ? shp.lineTo(p[0], p[1]) : shp.moveTo(p[0], p[1])); shp.closePath(); return; }
  let pts = []; for (const [p, r] of list) pts = pts.concat(sph(p, r)); const h = hull(pts); path2(h);
  if (o.flat) { g.fillStyle = c; g.fill(); return h; }
  const R = Math.max(...list.map(l => l[1])) * cam.k; g.fillStyle = shade(c, o.dark || -.2); g.fill();
  g.save(); g.clip(); path2(h.map(p => [p[0] - R * (o.off || .42), p[1] - R * .12])); g.fillStyle = c; g.fill(); if (o.inside) o.inside(); g.restore(); return h;
}
/* image piece on a plane: src rect -> origin + u (src right) + v (src down), as an affine map */
function img3(im, sx, sy, sw, sh, o, u, v, over = 0) {
  const a = P(o), b = P(add(o, u)), c = P(add(o, v));
  g.save(); g.transform((b[0] - a[0]) / sw, (b[1] - a[1]) / sw, (c[0] - a[0]) / sh, (c[1] - a[1]) / sh, a[0], a[1]);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(im, sx, sy, sw, Math.min(sh + over, im.naturalHeight ? im.naturalHeight - sy : sh), 0, 0, sw, Math.min(sh + over, im.naturalHeight ? im.naturalHeight - sy : sh)); g.restore();
}
/* draw flat vector art on a plane: 1 art unit = 1 world unit */
function onPlane(o, u, v, fn) { const a = P(o), b = P(add(o, u)), c = P(add(o, v)); g.save(); g.transform(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]); fn(g); g.restore(); }
