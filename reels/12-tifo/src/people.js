// People, drawn in "units": 1 unit = the width of one place in the stand. y 0 = top of that person's sheet, head at 1.42.
const TAU = Math.PI * 2, INK = "#1B1714";
const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const mixc = (h, k, to = "#000000") => { const n = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), a = n(h), b = n(to); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const SKIN = ["#C98F63", "#A96C45", "#DDAA80", "#8E5836", "#E5B891", "#BC8055", "#6F452C"], HAIR = ["#16110E", "#241812", "#33211A", "#0F0D0C", "#4A2F1F"];
const TOPS = ["#2B3A5C", "#3B3D42", "#7A3B2E", "#C9BDA6", "#4D6A8A", "#1E2024", "#8A8F96", "#B58A3C", "#5B4A6B", "#6B7355", "#D9D4C8", "#A8483A"];
const KIND = ["short", "cap", "fade", "hijab", "curly", "short", "beanie", "long", "bald", "fade", "hood", "curly", "cap", "hijab", "short", "bun"];
const PEOPLE = Array.from({ length: 48 }, (_, i) => { const r = k => hash(i, k, 7), kind = KIND[i % KIND.length], w = ["hijab", "long", "bun"].includes(kind);
  return { skin: SKIN[(i * 3 + (r(1) * 3 | 0)) % 7], hair: r(2) > .93 ? "#8E8880" : HAIR[r(3) * 5 | 0], top: TOPS[(i * 5 + (r(4) * 4 | 0)) % 12], acc: ["#D9A441", "#33507F", "#B7472F", "#E8E1D2", "#24262B", "#6F8FB0"][r(5) * 6 | 0],
    kind, w, beard: w ? 0 : [0, 0, 1, 2, 3, 0, 2][r(6) * 7 | 0], scarf: r(7) > .72, wide: .94 + r(8) * .14, glasses: r(9) > .86, dress: i % 3, mood: r(10) }; });
const AMINE = { skin: "#A96C45", hair: "#16110E", top: "#B3251D", acc: "#FFFFFF", kind: "short", beard: 2, wide: 1, dress: 3, mood: .9, amine: 1 };
PEOPLE.push(AMINE); // place 48 is his

function arm(c, p, s, hx, hy, ex, ey) { // sleeve, cuff, wrist; hand is drawn after the sheet
  const dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1, wx = hx - dx / L * .10, wy = hy - dy / L * .10, cx = hx - dx / L * .17, cy = hy - dy / L * .17;
  c.lineCap = "butt"; c.lineJoin = "round";
  c.strokeStyle = s > 0 ? mixc(p.skin, .22) : p.skin; c.lineWidth = .105; c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.stroke();
  c.strokeStyle = mixc(p.top, s > 0 ? .34 : .14); c.lineWidth = .2; c.beginPath(); c.moveTo(s * .33, 2.02); c.quadraticCurveTo(ex + s * .02, ey + .05, cx, cy); c.stroke();
  if (s < 0) { c.strokeStyle = p.top; c.lineWidth = .1; c.beginPath(); c.moveTo(s * .36, 2.0); c.quadraticCurveTo(ex - .03, ey + .03, cx - .035, cy); c.stroke(); }
  c.strokeStyle = mixc(p.top, .45); c.lineWidth = .17; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - dx / L * .045, cy - dy / L * .045); c.stroke();
}
function hand(c, p, s, x, y, rot = 0, k = 1) { // seen from the front: heel of the hand under the corner, thumb over the paper
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * k, k); const sk = s > 0 ? mixc(p.skin, .14) : p.skin, d = mixc(p.skin, .4);
  c.fillStyle = sk; c.beginPath(); c.moveTo(.05, .115); c.bezierCurveTo(.075, .07, .082, .02, .066, -.012); c.bezierCurveTo(.05, -.038, .0, -.036, -.022, -.012); c.bezierCurveTo(-.05, .02, -.052, .07, -.045, .115); c.closePath(); c.fill();
  c.strokeStyle = d; c.lineWidth = .008; c.lineCap = "round"; c.beginPath(); c.moveTo(.03, .07); c.quadraticCurveTo(.045, .04, .036, .012); c.stroke();
  c.strokeStyle = d; c.lineWidth = .064; c.beginPath(); c.moveTo(.0, .036); c.quadraticCurveTo(-.045, .026, -.082, -.012); c.stroke(); // thumb with its edge
  c.strokeStyle = sk; c.lineWidth = .053; c.beginPath(); c.moveTo(.006, .036); c.quadraticCurveTo(-.043, .024, -.082, -.013); c.stroke();
  c.fillStyle = mixc(p.skin, .45, "#ffffff"); c.beginPath(); c.ellipse(-.09, -.02, .017, .011, .75, 0, TAU); c.fill();
  c.restore();
}
function head(c, p, o) {
  const lk = o.look || 0, dn = o.down || 0, sk = p.skin, sh = mixc(sk, .2), dk = mixc(sk, .42), W = .225 * p.wide, x0 = lk * .055, tilt = (o.tilt || 0);
  c.save(); c.translate(0, 1.42); c.rotate(tilt); c.lineCap = "round"; c.lineJoin = "round";
  const face = () => { c.beginPath(); c.moveTo(-W, -.1); c.bezierCurveTo(-W, -.38, W, -.38, W, -.1); c.bezierCurveTo(W, .06, W * .96, .15, W * .72, .235); c.bezierCurveTo(W * .42, .315, -W * .42, .315, -W * .72, .235); c.bezierCurveTo(-W * .96, .15, -W, .06, -W, -.1); c.closePath(); };
  if (p.kind === "long") { c.fillStyle = p.hair; c.beginPath(); c.moveTo(-W - .05, -.12); c.bezierCurveTo(-W - .06, -.46, W + .06, -.46, W + .05, -.12); c.lineTo(W + .07, .42); c.quadraticCurveTo(0, .5, -W - .07, .42); c.closePath(); c.fill(); }
  if (p.kind === "bun") { c.fillStyle = p.hair; c.beginPath(); c.arc(.03, -.38, .1, 0, TAU); c.fill(); }
  if (p.kind !== "hijab" && p.kind !== "long" && p.kind !== "hood") for (const s of [-1, 1]) { c.fillStyle = s > 0 ? sh : sk; c.beginPath(); c.ellipse(s * (W + .004) - lk * .03, .0 + dn * -.02, .034, .058, 0, 0, TAU); c.fill(); c.strokeStyle = dk; c.lineWidth = .009; c.beginPath(); c.arc(s * (W + .008) - lk * .03, 0, .02, s > 0 ? -1.4 : 1.8, s > 0 ? 1.2 : 4.4); c.stroke(); }
  if (p.kind === "hood") { c.fillStyle = mixc(p.top, .2); c.beginPath(); c.moveTo(-W - .08, .36); c.bezierCurveTo(-W - .13, -.5, W + .13, -.5, W + .08, .36); c.closePath(); c.fill(); }
  face(); c.fillStyle = sk; c.fill(); c.save(); face(); c.clip();
  c.fillStyle = sh; c.beginPath(); c.moveTo(.09 + x0, -.5); c.quadraticCurveTo(.15 + x0, -.1, .1 + x0, .06); c.quadraticCurveTo(.12 + x0, .2, .02 + x0, .4); c.lineTo(.5, .4); c.lineTo(.5, -.5); c.closePath(); c.fill(); // the side away from the sun
  c.translate(x0, dn * .055);
  // beard
  if (p.beard) { const st = p.beard === 1; c.fillStyle = st ? mixc(sk, .33) : p.hair; c.beginPath(); c.moveTo(-W - .1, -.02); c.lineTo(-W * .93, -.0); c.bezierCurveTo(-W * .86, .1, -W * .6, .115, -.085, .085); c.quadraticCurveTo(0, .062, .085, .085); c.bezierCurveTo(W * .6, .115, W * .86, .1, W * .93, 0); c.lineTo(W + .1, -.02); c.lineTo(W + .1, .4); c.lineTo(-W - .1, .4); c.closePath(); if (p.beard !== 3) c.fill(); else { c.beginPath(); c.ellipse(0, .1, .075, .02, 0, 0, TAU); c.fill(); } }
  // mouth
  const my = .148; c.fillStyle = p.beard === 2 ? mixc(sk, .1, "#C0533F") : mixc(sk, .35, "#7A2B22"); const op = o.mouth || 0;
  if (op > .05) { c.fillStyle = "#4A1512"; c.beginPath(); c.ellipse(0, my + .012, .05 + op * .012, .012 + op * .04, 0, 0, TAU); c.fill(); c.fillStyle = "#F3EBDD"; c.beginPath(); c.ellipse(0, my - .008, .036, .009, 0, 0, TAU); c.fill(); }
  else if (p.mood > .55) { c.beginPath(); c.moveTo(-.062, my - .012); c.quadraticCurveTo(0, my + .006, .062, my - .012); c.quadraticCurveTo(0, my + .042, -.062, my - .012); c.fill(); }
  else { c.strokeStyle = c.fillStyle; c.lineWidth = .018; c.beginPath(); c.moveTo(-.05, my + .008); c.quadraticCurveTo(0, my + (p.mood < .3 ? -.012 : .004), .05, my + .008); c.stroke(); }
  // nose
  c.strokeStyle = dk; c.lineWidth = .013; c.beginPath(); c.moveTo(.012 + lk * .02, -.03); c.quadraticCurveTo(.034 + lk * .03, .04, .03 + lk * .02, .058); c.quadraticCurveTo(.012, .07, -.018 + lk * .012, .062); c.stroke();
  // eyes and brows
  for (const s of [-1, 1]) { const ex = s * .088 + lk * .012, ey = -.028; const bl = o.blink ? 1 : dn;
    if (bl > .45) { c.strokeStyle = INK; c.lineWidth = .015; c.beginPath(); c.moveTo(ex - .034, ey + .012); c.quadraticCurveTo(ex, ey + .034, ex + .034, ey + .012); c.stroke(); }
    else { c.fillStyle = "#F4ECDF"; c.beginPath(); c.ellipse(ex, ey, .036, .024, 0, 0, TAU); c.fill(); c.fillStyle = "#1A100B"; c.beginPath(); c.arc(ex + lk * .015, ey + .002 + (o.eyeDown || 0) * .008 - (o.up || 0) * .009, .021, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = .012; c.beginPath(); c.moveTo(ex - .04, ey - .008); c.quadraticCurveTo(ex, ey - .034, ex + .04, ey - .008); c.stroke(); }
    c.strokeStyle = p.kind === "bald" ? "#2a1c14" : p.hair; c.lineWidth = p.w ? .017 : .026; c.beginPath(); c.moveTo(ex - .05, ey - .054 - (s < 0 ? -.006 : .008) - (o.brow || 0) * .02); c.quadraticCurveTo(ex, ey - .084 - (o.brow || 0) * .03, ex + .05, ey - .054 - (s > 0 ? -.006 : .008) - (o.brow || 0) * .02); c.stroke();
    if (p.glasses) { c.strokeStyle = "#1c1c1e"; c.lineWidth = .013; c.strokeRect(ex - .05, ey - .036, .1, .074); } }
  c.restore();
  // hair and hats
  const cap = (h, y, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-W - .012, y); c.bezierCurveTo(-W - .02, h, W + .02, h, W + .012, y); };
  if (p.kind === "short" || p.kind === "bun" || p.kind === "long") { cap(-.44, -.06, p.hair); c.lineTo(W * .93, -.07); c.quadraticCurveTo(W * .9 + x0, -.15, W * .62 + x0, -.165); c.quadraticCurveTo(x0, -.2, -W * .62 + x0, -.165); c.quadraticCurveTo(-W * .92 + x0, -.15, -W * .93, -.07); c.closePath(); c.fill(); }
  if (p.kind === "fade") { cap(-.4, -.08, mixc(p.hair, .35, p.skin)); c.lineTo(W * .92, -.09); c.quadraticCurveTo(x0, -.21, -W * .92, -.09); c.closePath(); c.fill(); c.fillStyle = p.hair; c.beginPath(); c.moveTo(-W * .8, -.17); c.bezierCurveTo(-W * .9, -.46, W * .9, -.46, W * .8, -.17); c.quadraticCurveTo(x0, -.21, -W * .8, -.17); c.fill(); }
  if (p.kind === "curly") { c.fillStyle = p.hair; for (let i = 0; i < 11; i++) { const a = Math.PI * (1.02 + i * .096); c.beginPath(); c.arc(Math.cos(a) * W * 1.02, -.12 + Math.sin(a) * .2, .066, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(0, -.24, W * .95, .1, 0, 0, TAU); c.fill(); }
  if (p.kind === "cap") { cap(-.44, -.13, p.acc); c.quadraticCurveTo(0, -.19, -W - .012, -.13); c.fill(); c.fillStyle = mixc(p.acc, .3); c.beginPath(); c.moveTo(-W * .95 + x0, -.145); c.quadraticCurveTo(x0, -.235, W * .95 + x0, -.145); c.quadraticCurveTo(W * .8 + x0 * 2, -.085, x0 * 2, -.092); c.quadraticCurveTo(-W * .8 + x0 * 2, -.085, -W * .95 + x0, -.145); c.fill(); }
  if (p.kind === "beanie") { cap(-.47, -.12, p.acc); c.quadraticCurveTo(0, -.17, -W - .012, -.12); c.fill(); c.strokeStyle = mixc(p.acc, .24); c.lineWidth = .07; c.beginPath(); c.moveTo(-W * .98, -.145); c.quadraticCurveTo(0, -.2, W * .98, -.145); c.stroke(); }
  if (p.kind === "hijab") { c.fillStyle = p.acc; c.beginPath(); c.moveTo(-W - .05, .0); c.bezierCurveTo(-W - .08, -.48, W + .08, -.48, W + .05, 0); c.bezierCurveTo(W + .05, .2, W + .06, .33, W + .14, .5); c.lineTo(-W - .14, .5); c.bezierCurveTo(-W - .06, .33, -W - .05, .2, -W - .05, 0);
    c.moveTo(x0 - W * .82, -.05); c.bezierCurveTo(x0 - W * .82, .16, x0 - W * .5, .27, x0, .275); c.bezierCurveTo(x0 + W * .5, .27, x0 + W * .82, .16, x0 + W * .82, -.05); c.bezierCurveTo(x0 + W * .8, -.27, x0 - W * .8, -.27, x0 - W * .82, -.05); c.fill("evenodd");
    c.strokeStyle = mixc(p.acc, .28); c.lineWidth = .014; c.beginPath(); c.moveTo(-W, .12); c.quadraticCurveTo(-.02, .36, W + .04, .24); c.moveTo(-W - .02, .24); c.quadraticCurveTo(0, .44, W + .07, .38); c.stroke(); }
  c.restore();
}
function person(c, p, o = {}) { // body, neck, head, sleeves. o.hl / o.hr: where the hands are
  const top = p.top, d = mixc(top, .24), dd = mixc(top, .42), hl = o.hl || [-.4, 1.27], hr = o.hr || [.4, 1.27];
  c.lineJoin = "round"; c.lineCap = "round";
  c.fillStyle = mixc(top, .1); c.beginPath(); c.moveTo(-.1, 1.74); c.quadraticCurveTo(-.34, 1.8, -.42, 1.9); c.quadraticCurveTo(-.47, 2.0, -.45, 3.5); c.lineTo(.45, 3.5); c.quadraticCurveTo(.47, 2.0, .42, 1.9); c.quadraticCurveTo(.34, 1.8, .1, 1.74); c.closePath(); c.fill();
  c.fillStyle = d; c.beginPath(); c.moveTo(.16, 1.76); c.quadraticCurveTo(.36, 1.82, .42, 1.9); c.quadraticCurveTo(.47, 2, .45, 3.5); c.lineTo(.12, 3.5); c.quadraticCurveTo(.2, 2.4, .16, 1.76); c.fill();
  c.fillStyle = mixc(p.skin, .3); c.fillRect(-.09, 1.58, .18, .22);
  if (p.dress === 3) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-.115, 1.735); c.lineTo(0, 1.97); c.lineTo(.115, 1.735); c.lineTo(.085, 1.71); c.quadraticCurveTo(0, 1.8, -.085, 1.71); c.closePath(); c.fill(); c.fillStyle = mixc(p.skin, .3); c.beginPath(); c.ellipse(0, 1.72, .088, .055, 0, 0, TAU); c.fill(); c.strokeStyle = dd; c.lineWidth = .012; c.beginPath(); c.moveTo(-.3, 1.86); c.quadraticCurveTo(-.27, 2.1, -.31, 2.5); c.moveTo(.3, 1.86); c.quadraticCurveTo(.27, 2.1, .31, 2.5); c.stroke(); }
  else if (p.dress === 0) { c.strokeStyle = dd; c.lineWidth = .02; c.beginPath(); c.moveTo(0, 1.8); c.lineTo(0, 3.4); c.stroke(); c.fillStyle = d; c.beginPath(); c.moveTo(-.13, 1.72); c.lineTo(-.15, 1.86); c.lineTo(0, 1.9); c.lineTo(.15, 1.86); c.lineTo(.13, 1.72); c.quadraticCurveTo(0, 1.82, -.13, 1.72); c.fill(); }
  else if (p.dress === 1) { c.strokeStyle = d; c.lineWidth = .06; c.beginPath(); c.moveTo(-.14, 1.75); c.quadraticCurveTo(0, 1.95, .14, 1.75); c.stroke(); c.strokeStyle = "#E9E2D3"; c.lineWidth = .014; c.beginPath(); c.moveTo(-.05, 1.86); c.lineTo(-.06, 2.12); c.moveTo(.05, 1.86); c.lineTo(.055, 2.08); c.stroke(); }
  else { c.strokeStyle = mixc(top, .5, "#ffffff"); c.lineWidth = .03; c.beginPath(); c.moveTo(-.12, 1.75); c.quadraticCurveTo(0, 1.88, .12, 1.75); c.stroke(); }
  if (p.scarf && p.kind !== "hijab" && !p.amine) { c.strokeStyle = mixc(p.acc, .1); c.lineWidth = .1; c.beginPath(); c.moveTo(-.15, 1.74); c.quadraticCurveTo(0, 1.88, .15, 1.74); c.stroke(); c.beginPath(); c.lineCap = "butt"; c.moveTo(.08, 1.8); c.lineTo(.11, 2.3); c.stroke(); c.strokeStyle = "#E9E2D3"; c.lineWidth = .03; c.beginPath(); c.moveTo(.055, 2.12); c.lineTo(.16, 2.11); c.stroke(); }
  if (!o.noHead) head(c, p, o);
  if (!o.noArms) { const e = o.elbow || [.47, 1.82]; arm(c, p, -1, hl[0], hl[1], -e[0], e[1]); arm(c, p, 1, hr[0], hr[1], e[0], e[1]); }
}
