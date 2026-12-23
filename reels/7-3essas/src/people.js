/* ---------- people: a jointed figure in world space. Local axes: r (his right), f (forward), z (up) ---------- */
function ik(a, b, l1, l2, hint) {
  let d = sub(b, a), L = len(d); const M = (l1 + l2) * .995; if (L > M) { b = add(a, mul(d, M / L)); d = sub(b, a); L = M; }
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = nrm(d);
  let q = sub(hint, mul(n, hint[0] * n[0] + hint[1] * n[1] + hint[2] * n[2])); q = nrm(q); return [add(add(a, mul(n, x)), mul(q, h)), b];
}
const POSE0 = { hz: 4.75, lean: 0, side: 0, twist: 0, hr: [1.7, .3, 5], hl: [-1.7, .3, 5], gr: "fist", gl: "fist", dr: [0, .2, -1], dl: [0, .2, -1], nr: [-1, 0, 0], nl: [1, 0, 0], fr: [.7, 0, 0], fl: [-.7, 0, 0], hy: 0, hp: 0, cap: "head", er: [.8, -.6, -.6], el: [-.8, -.6, -.6], mouth: 0, blink: 0, worry: 0, tu: [0, 0, 1] };
function mixPose(a, b, p) { const o = {}; for (const k in POSE0) { const A = a[k] ?? POSE0[k], B = b[k] ?? POSE0[k]; o[k] = typeof A === "number" ? lerp(A, B, p) : Array.isArray(A) ? lerp3(A, B, p) : (p < .5 ? A : B); } return o; }
function posesAt(t, K) { // [[t, pose, easeName?]...] each pose is reached AT its time, over dur
  let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++; if (i === K.length - 1) return mixPose(K[i][1], K[i][1], 0);
  const n = K[i + 1], d = n[2] || .3, p = seg(t, n[0] - d, n[0]); return mixPose(K[i][1], n[1], n[3] ? n[3](p) : io(p));
}
const SKIN = "#C98A5E";
function person(root, yaw, q, S = 1, st = {}) {
  const f = [Math.cos(yaw), Math.sin(yaw), 0], r = [-f[1], f[0], 0];
  const L = (a) => add(root, [(r[0] * a[0] + f[0] * a[1]) * S, (r[1] * a[0] + f[1] * a[1]) * S, a[2] * S]);
  const D = (a) => [r[0] * a[0] + f[0] * a[1], r[1] * a[0] + f[1] * a[1], a[2]];
  const skin = st.skin || SKIN, vest = st.vest, shirt = st.shirt || "#3E6F9C", pants = st.pants || "#34405C", shoe = st.shoe || "#EDE7DA";
  const parts = []; const put = (p, fn, b = 0) => parts.push([depth(p) + b, fn]);
  const hz = q.hz, sz = hz + 3.35, sh = [q.side, q.lean, sz], tw = q.twist;
  const sR = [sh[0] + 1.18 * Math.cos(tw), sh[1] + 1.18 * Math.sin(tw), sz], sL = [sh[0] - 1.18 * Math.cos(tw), sh[1] - 1.18 * Math.sin(tw), sz];
  // legs
  for (const [hx, ft] of [[.58, q.fr], [-.58, q.fl]]) {
    const hip = L([hx, 0, hz]), an = L([ft[0], ft[1] - .1, ft[2] + .75]);
    const [kn, foot] = ik(hip, an, 2.25 * S, 2.25 * S, D([hx * .4, 1, .1]));
    put(lerp3(hip, foot, .5), () => { blob([[hip, .78 * S], [kn, .56 * S]], pants); blob([[kn, .56 * S], [foot, .47 * S]], pants);
      blob([[add(foot, D([0, -.12 * S, -.42 * S])), .36 * S], [add(foot, D([0, .85 * S, -.47 * S])), .32 * S], [add(foot, [0, 0, 0]), .34 * S]], shoe); }, -.6);
  }
  // torso
  const ch = L([sh[0] * .8, sh[1] * .8 + .12, sz - .55]), pel = L([0, 0, hz + .1]), bel = L([sh[0] * .4, sh[1] * .4 + .32, hz + 1.25]);
  put(ch, () => {
    const col = vest || shirt; const tl = [[L([.55, 0, hz + .1]), .8 * S], [L([-.55, 0, hz + .1]), .8 * S], [bel, 1.12 * S], [L([sR[0] * .72 + sh[0] * .28, sR[1] * .72 + sh[1] * .28, sz - .32]), .78 * S], [L([sL[0] * .72 + sh[0] * .28, sL[1] * .72 + sh[1] * .28, sz - .32]), .78 * S]];
    blob(tl, col, { off: .55, dark: vest ? -.24 : -.2, inside: () => {
      if (!vest) return;
      const ring = (z0, z1, fill) => { const c = (z) => { const u = (z - hz) / 3.35; return [sh[0] * u, sh[1] * u + .16, z]; }, A = [], B = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const n = D([Math.cos(a), Math.sin(a), 0]); if (facing(n) < -.02) { if (A.length) A.push(null); continue; } const k = (z) => { const m = c(z); return P(L([m[0] + Math.cos(a) * 1.95, m[1] + Math.sin(a) * 1.4, z])); }; A.push([a, k(z0), k(z1)]); }
        let runs = [[]]; A.forEach(e => e ? runs[runs.length - 1].push(e) : runs[runs.length - 1].length && runs.push([])); runs = runs.filter(x => x.length > 1); if (runs.length === 2) runs = [runs[1].concat(runs[0])];
        runs.forEach(R => { path2(R.map(e => e[1]).concat(R.map(e => e[2]).reverse())); g.fillStyle = fill; g.fill(); }); };
      ring(hz + 1.0, hz + 1.5, "#E9ECEF"); ring(hz + 2.05, hz + 2.5, "#E9ECEF");
      if (facing(D([0, 1, .2])) > 0) { const u = (x, z) => { const k = (z - hz) / 3.35; return L([sh[0] * k + x, sh[1] * k + 1.45, z]); };
        poly([u(-.42, sz + .5), u(.42, sz + .5), u(.0, sz - 1.0)], shirt); line3([u(0, sz - 1), u(0, hz - .6)], shade(vest, -.35), .06);
        poly([u(.55, hz + 1.65), u(1.05, hz + 1.65), u(1.05, hz + 2.0), u(.55, hz + 2.0)], "#FFFFFF"); }
    } });
    if (st.bag && facing(D([-.4, 1, 0])) > -.3) { line3([L([1.0 + sh[0], sh[1] + .55, sz + .25]), L([.2, 1.25 + sh[1] * .5, hz + 1.6]), L([-1.15, .75, hz + .2])], "#4A3527", .15); }
  });
  if (st.bag) { const b = L([-1.45, .5, hz - .35]); put(b, () => blob([[add(b, D([0, -.45, .35])), .3], [add(b, D([0, .45, .35])), .3], [add(b, D([0, -.45, -.35])), .3], [add(b, D([0, .45, -.35])), .3]], "#5A4130"), .9); }
  // arms
  for (const [s, hnd, hint, grip, dir, nor, right] of [[sR, q.hr, q.er, q.gr, q.dr, q.nr, 1], [sL, q.hl, q.el, q.gl, q.dl, q.nl, 0]]) {
    const a = L(s), [el, w] = ik(a, L(hnd), 1.95 * S, 1.95 * S, D(hint));
    put(lerp3(el, w, .35), () => { blob([[a, .56 * S], [el, .46 * S]], shirt, { dark: -.24 }); blob([[lerp3(el, a, .05), .4 * S], [w, .31 * S]], st.long ? shirt : skin); blob([[el, .47 * S], [lerp3(el, w, .12), .46 * S]], shirt); }, .15);
    const d = nrm(D(dir)), n = nrm(D(nor)), sd = nrm(cross(d, n)), pc = add(w, mul(d, .42 * S)), hs = skin; const at = (x, y, z = 0) => add(pc, add(add(mul(sd, x * S), mul(d, y * S)), mul(n, z * S)));
    const th = right ? -1 : 1;
    put(pc, () => {
      const thumbSide = st.flipThumb ? -th : th;
      if (grip === "open") {
        for (const [x, l] of [[-.36, .72], [-.12, .92], [.13, .88], [.37, .66]]) blob([[at(x, .35), .17 * S], [at(x * 1.35, .35 + l), .145 * S]], hs, { dark: -.12 });
        blob([[at(-.26, -.1), .27 * S], [at(.26, -.1), .27 * S], [at(-.28, .36), .24 * S], [at(.28, .36), .24 * S]], hs, { dark: -.12 });
        blob([[at(.3 * thumbSide, .02), .2 * S], [at(.78 * thumbSide, .5), .15 * S]], hs, { dark: -.12 });
      } else if (grip === "point") {
        blob([[at(-.05, .1), .4 * S], [at(.05, .3), .36 * S]], hs); blob([[at(0, .4), .18 * S], [at(0, 1.35), .14 * S]], hs, { dark: -.12 });
      } else if (grip === "thumb") {
        blob([[at(-.12, .1), .42 * S], [at(.12, .22), .42 * S]], hs); const b = pc; blob([[add(b, mul(nrm(D(q.tu)), .25 * S)), .22 * S], [add(b, mul(nrm(D(q.tu)), 1.12 * S)), .2 * S]], hs, { dark: -.1 });
        for (const z of [-.12, .08, .27]) line3([at(-.28, .28 + z, .38), at(.2, .28 + z, .38)], shade(hs, -.3), .05);
      } else if (grip === "pinch") {
        for (const x of [-.2, 0, .2]) blob([[at(x, .2), .2 * S], [at(x * .2, .85), .14 * S]], hs, { dark: -.12 }); blob([[at(0, 0), .38 * S]], hs);
      } else { blob([[at(-.1, .1), .37 * S], [at(.1, .2), .36 * S]], hs); }
    }, .3);
    if (right ? q.cap === "handR" : q.cap === "handL") { put(pc, () => cap(at(0, .75), nrm(add(mul(d, .3), [0, 0, 1])), nrm(d), S, st), .2); }
  }
  // head
  const hy = q.hy, hp = q.hp + (vest ? .16 : 0), hf0 = [Math.sin(hy), Math.cos(hy), 0], hr = D([Math.cos(hy), -Math.sin(hy), 0]);
  const hf = nrm(D([hf0[0] * Math.cos(hp), hf0[1] * Math.cos(hp), Math.sin(hp)])), hu = nrm(D([-hf0[0] * Math.sin(hp), -hf0[1] * Math.sin(hp), Math.cos(hp)]));
  const hc = L([sh[0] * 1.15 + hf0[0] * .12, sh[1] * 1.15 + .16 + hf0[1] * .12, sz + 1.72]), R = 1.08 * S;
  const hp3 = (x, y, z, k = 1) => add(hc, add(add(mul(hr, x * R * k), mul(hf, y * R * k)), mul(hu, z * R * k)));
  put(hc, () => {
    if (shp) { blob([[hc, R * 1.08]], skin); return; }
    blob([[L([sh[0], sh[1], sz + .1]), .5 * S], [hc, .5 * S]], skin, { dark: -.3 });
    const hair = st.hair || "#8E8A86", behind = facing(hf) < 0;
    const back1 = () => blob([[hp3(0, -.22, .06), R * .97], [hp3(0, -.3, -.3), R * .78]], hair, { dark: -.16 });
    if (!behind) back1();
    const ears = [[1], [-1]].map(([s]) => hp3(s * 1.0, -.02, -.1)); ears.forEach(e => blob([[e, .24 * S]], skin));
    blob([[hp3(0, .06, .05), R], [hp3(0, .2, -.5), R * .74]], skin, { dark: -.17, off: .5 });
    const vis = (x, y, z) => facing(add(add(mul(hr, x), mul(hf, y)), mul(hu, z))) > .12;
    const on = (x, z) => { const y = Math.sqrt(Math.max(0, 1 - x * x - z * z * .8)); return [hp3(x, y + .07, z, 1.0), vis(x, y, z)]; };
    if (st.stubble) { }
    for (const s of [1, -1]) { const [e, v] = on(s * .4, .08); if (v) { if (q.blink > .5) line3([on(s * .52, .05)[0], on(s * .28, .05)[0]], "#3A2A22", .09); else { blob([[add(e, mul(hu, .03 * S)), .165 * S], [add(e, mul(hu, -.04 * S)), .165 * S]], "#FFFFFF", { flat: 1 }); const pu = add(e, mul(hf, .03)); blob([[add(pu, mul(hu, .02)), .125 * S]], "#2A211E", { flat: 1 }); line3([add(on(s * .57, .17)[0], mul(hf, .03)), add(on(s * .4, .27)[0], mul(hf, .05)), add(on(s * .24, .17)[0], mul(hf, .03))], shade(skin, -.2), .11 * S); } }
      const b0 = on(s * .2, .37 + q.worry * .14 + (q.mouth > .5 ? .07 : 0)), b1 = on(s * .62, .38 - q.worry * .06 + (q.mouth > .5 ? .06 : 0)); if (b0[1] && b1[1]) line3([b0[0], b1[0]], st.brow || "#6B6460", .16 * S); }
    const nz = hp3(0, 1.16, -.12); blob([[hp3(0, .98, .1), .14 * S], [nz, .23 * S]], shade(skin, -.06), { dark: -.14 });
    if (vis(0, 1, -.3)) {
      const mo = on(0, -.62)[0];
      if (q.mouth > .5) blob([[add(mo, mul(hr, .16 * S)), .17 * S], [add(mo, mul(hr, -.16 * S)), .17 * S], [add(mo, mul(hu, -.12 * S)), .15 * S]], "#6B2A20", { flat: 1 });
      else line3([on(-.24, -.6)[0], add(on(0, -.68)[0], mul(hu, .0)), on(.24, -.6)[0]], "#7B3B2B", .085 * S);
    }
    if (st.mous) for (const s of [1, -1]) { const a = on(s * .08, -.36), b = on(s * .5, -.47); if (a[1] || b[1]) blob([[a[0], .19 * S], [b[0], .11 * S]], st.mous, { dark: -.15 }); }
    if (behind) back1();
    if (st.helmet) { const pts = []; for (let i = 0; i < 24; i++) for (const z of [0, .35, .7, .95, 1.1]) { const a = i / 24 * 6.283, k = Math.sqrt(Math.max(0, 1.21 - z * z)); pts.push([Math.cos(a) * k * 1.06, Math.sin(a) * k * 1.06 - .06, z * 1.05 + .2]); } const h = hull(pts.map(p => P(hp3(...p)))); path2(h); g.fillStyle = shade(st.helmet, -.22); g.fill(); g.save(); g.clip(); path2(h.map(p => [p[0] - R * cam.k * .4, p[1] - 6])); g.fillStyle = st.helmet; g.fill(); g.restore(); }
    else if (st.mop) blob([[hp3(0, -.12, .42), R * .92], [hp3(.35, .35, .72), R * .42], [hp3(-.35, .35, .72), R * .42]], st.mop);
    else if (q.cap === "head") cap(hp3(0, -.06, .36), nrm(add(hu, mul(hf, -.42))), hf, S, st);
    else blob([[hp3(0, .02, .5), R * .62]], shade(skin, .1), { dark: -.05 });
  }, 1.1);
  parts.sort((a, b) => a[0] - b[0]).forEach(p => p[1]());
  return hp3(0, 1.1, -.5);
}
function cap(c, up, fw, S, st) { // six-panel cap: dome + visor
  if (shp) { blob([[c, 1.1 * S]], "#000000"); return; }
  const col = st.capc || "#2F6C97", sd = nrm(cross(up, fw)); fw = nrm(cross(sd, up)); const at = (x, y, z) => add(c, add(add(mul(sd, x * S), mul(fw, y * S)), mul(up, z * S)));
  const vis = [], n = 14; for (let i = 0; i <= n; i++) { const a = -1.15 + 2.3 * i / n; vis.push(at(Math.sin(a) * 1.08, Math.cos(a) * 1.02 + .72, -.12)); } for (let i = n; i >= 0; i--) { const a = -1.15 + 2.3 * i / n; vis.push(at(Math.sin(a) * 1.12, Math.cos(a) * 1.05, .06)); }
  const dome = []; for (let i = 0; i < 24; i++) for (const e of [0, .35, .7, 1.05, 1.5]) { const a = i / 24 * 6.283; dome.push(at(Math.cos(a) * 1.17 * Math.cos(e), Math.sin(a) * 1.17 * Math.cos(e), Math.sin(e) * .98)); }
  const visor = () => { path2(hull(vis.map(P))); g.fillStyle = shade(col, -.28); g.fill(); };
  const crown = () => { const h = hull(dome.map(P)); path2(h); g.fillStyle = shade(col, -.2); g.fill(); g.save(); g.clip(); path2(h.map(p => [p[0] - .5 * S * cam.k, p[1] - .1 * S * cam.k])); g.fillStyle = col; g.fill();
    if (facing(fw) > -.1) { const a = at(0, 1.1, .42); blob([[a, .3 * S]], "#F4EFE6", { flat: 1 }); } g.restore(); line3([at(0, 0, 1.0)], col, .2); };
  if (facing(fw) > 0) { crown(); visor(); } else { visor(); crown(); }
}
