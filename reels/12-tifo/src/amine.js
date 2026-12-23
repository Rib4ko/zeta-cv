// Amine in his row, and the shot over his shoulder.
function amine(c, t, U) {
  const rise = .5 * back(prog(t, 5.8, .4)) * (1 - eio(prog(t, 11.0, .4))), low = eio(prog(t, 5.75, .42)), lift = t < 8.7 ? 0 : back(prog(t, 8.8, .42)), done = t >= 8.7, ph = eout(prog(t, 6.4, .32));
  const jt = 11.62, ja = clamp((t - jt) / .3) * clamp((13.7 - t) / .5), jy = Math.abs(Math.sin(Math.PI * (t - 11.6) / .42)) * .4 * ja;
  c.save(); c.translate(AM.x, AM.y - (rise + jy) * CW); c.scale(CW, CW);
  if (U < 60) { c.drawImage(bodyA, -.65, .95, 1.3, 1.7); }
  if (!done) { // page comes down to his chest, he reads it, the phone comes up
    const cy = lerp(.66, 2.12, low), sy = Math.cos(low * Math.PI * .82), H = 1.325 * Math.abs(sy) * lerp(1, .8, low), y0 = cy - H / 2, rot = lerp(0, -.05, low) - ph * .1, hx = lerp(.4, .43, low), hy = lerp(1.27, 2.32, low);
    const o = { down: low * prog(t, 5.95, .3), brow: ph * .5, look: ph * .35, elbow: [lerp(.47, .56, low), lerp(1.82, 2.55, low)], hl: [-hx, hy - .1], hr: [lerp(hx, .27, ph), lerp(hy - .1, 2.12, ph) + (ph > 0 && ph < 1 ? Math.sin(ph * Math.PI) * .35 : 0)] };
    person(c, AMINE, o);
    c.save(); c.translate(-ph * .12, cy + ph * .1); c.rotate(rot); if (sy > 0) { c.save(); c.translate(0, -H / 2); c.scale(1, H / HK); sheet(c, 1, PAGE, AM.sh); c.restore(); } else { c.fillStyle = "#EFEAE0"; c.beginPath(); c.moveTo(-.44, -H / 2); c.quadraticCurveTo(0, -H / 2 + .03, .44, -H / 2); c.lineTo(.475, H / 2); c.lineTo(-.475, H / 2); c.fill(); c.fillStyle = "rgba(80,70,60,.12)"; c.beginPath(); c.moveTo(.2, -H / 2 + .02); c.lineTo(.44, -H / 2); c.lineTo(.475, H / 2); c.lineTo(.1, H / 2); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = "rgba(60,55,60,.09)"; c.fillRect(-.36, -H / 2 + .1 + i * .14, .5 + hash(i, 9) * .2, .02); } } c.restore();
    hand(c, AMINE, -1, o.hl[0], o.hl[1], .1); if (ph <= 0) hand(c, AMINE, 1, o.hr[0], o.hr[1], -.1);
    else { const [px, py] = o.hr; c.save(); c.translate(px - .02, py - .12); c.rotate(-.12); c.fillStyle = "#1c1c20"; c.beginPath(); c.roundRect(-.13, -.27, .26, .5, .035); c.fill(); c.fillStyle = "#34343a"; c.beginPath(); c.roundRect(-.11, -.25, .1, .12, .025); c.fill(); c.fillStyle = "#0c0c0e"; for (const [a, b] of [[-.08, -.215], [-.04, -.165]]) { c.beginPath(); c.arc(a, b, .018, 0, TAU); c.fill(); }
      c.lineCap = "round"; for (let i = 0; i < 4; i++) { c.strokeStyle = mixc(AMINE.skin, .38); c.lineWidth = .068; c.beginPath(); c.moveTo(.16, -.03 + i * .062); c.lineTo(-.07 + i * .012, -.055 + i * .062); c.stroke(); c.strokeStyle = mixc(AMINE.skin, .05); c.lineWidth = .056; c.beginPath(); c.moveTo(.16, -.03 + i * .062); c.lineTo(-.07 + i * .012, -.055 + i * .062); c.stroke(); } c.restore(); }
  } else {
    const k = lerp(lerp(3.3, 1.75, clamp((U - 16) / 90)), 1, eio(prog(t, 13.2, .4))), W = k * .95 * (1.05), HH = W * 1.4143, bot = lerp(3.0, 1.31, lift), sw = Math.sin(t * 5.2) * .006 * clamp((t - 9.3) * 2), hx = W / 2 - .07;
    const o = { up: 1, mouth: prog(t, 9.15, .2) * .9 * (t < 10.7 ? 1 : 1), brow: .9, hl: [-hx, bot - .03], hr: [hx, bot - .03], elbow: [lerp(.6, .47, clamp((1.75 - k) / .75)), lerp(2.6, 1.9, lift)] };
    if (U >= 60) person(c, AMINE, o);
    c.save(); c.translate(0, bot); c.rotate(sw + (1 - lift) * -.12); c.fillStyle = "rgba(20,12,10,.28)"; if (lift > .5) c.fillRect(-.3, -.01, .6, .07);
    const [a, b, q] = stateOf(AM, t); if (t > 13.2 && (q > .5 || b !== PIC[4][AR * COLS + AC])) { c.translate(0, -HK); sheet(c, 1, b, .2); }
    else { if (U < 60) { c.fillStyle = "rgba(20,16,26,.5)"; c.fillRect(-W / 2 - .14, -HH - .12, W + .42, HH + .4); } c.drawImage(pick(tifoM, W * CW * TS), -W / 2, -HH, W, HH); if (U > 60) { c.fillStyle = "rgba(70,50,40,.08)"; c.beginPath(); c.moveTo(W / 2, -HH); c.lineTo(W * .34, -HH); c.quadraticCurveTo(W * .44, -HH * .5, W * .3, 0); c.lineTo(W / 2, 0); c.fill(); } }
    if (U >= 60) { hand(c, AMINE, -1, -hx - .01, -.03, 0, 1.25); hand(c, AMINE, 1, hx + .01, -.03, 0, 1.25); } c.restore(); }
  c.restore();
}
let bodyA; const prepAmine = () => { bodyA = mk(130, 170); const x = bodyA.getContext("2d"); x.scale(100, 100); x.translate(.65, -.95); person(x, AMINE, {}); };

// over the shoulder: phone k = 2.45 px per css px
const PK = 2.45, PX = 44, P0 = 1340 - 806 * PK, sx = x => PX + x * PK, sy = y => P0 + y * PK, SCR = 262;
function phone(c, t, IM) {
  const s = SCR * eio(prog(t, 7.45, .42)), j1 = IM["im-job"], j2 = IM["im-job2"];
  // the row in front, from behind
  c.fillStyle = "#4A4641"; c.fillRect(0, 0, 1080, 1920); c.fillStyle = "#8E8A84"; c.fillRect(0, 1450, 1080, 40); c.fillStyle = "#B5B0A6"; c.fillRect(0, 1444, 1080, 10);
  for (let i = 0; i < 5; i++) { const p = PEOPLE[[21, 5, 33, 12, 40][i]], x = 60 + i * 262, y = 1650 + (i % 2) * 26 + Math.sin(t * 2 + i) * 4; c.fillStyle = mixc(PAPER, .06 + (i % 2) * .05); c.save(); c.translate(x, y - 130); c.rotate((i - 2) * .012); c.fillRect(-118, -330, 236, 330); c.restore();
    c.fillStyle = p.top; c.beginPath(); c.moveTo(x - 118, 1960); c.quadraticCurveTo(x - 124, y + 100, x - 34, y + 84); c.lineTo(x + 34, y + 84); c.quadraticCurveTo(x + 124, y + 100, x + 118, 1960); c.fill(); c.fillStyle = mixc(p.top, .25); c.beginPath(); c.moveTo(x + 34, y + 84); c.quadraticCurveTo(x + 124, y + 100, x + 118, 1960); c.lineTo(x + 40, 1960); c.fill();
    c.fillStyle = mixc(p.skin, .1); c.fillRect(x - 24, y + 40, 48, 56); c.fillStyle = p.skin; c.beginPath(); c.ellipse(x - 60, y + 6, 10, 17, 0, 0, TAU); c.ellipse(x + 60, y + 6, 10, 17, 0, 0, TAU); c.fill(); c.fillStyle = i % 2 ? p.acc : p.hair; c.beginPath(); c.moveTo(x - 60, y + 24); c.bezierCurveTo(x - 72, y - 96, x + 72, y - 96, x + 60, y + 24); c.quadraticCurveTo(x + 50, y + 62, x, y + 64); c.quadraticCurveTo(x - 50, y + 62, x - 60, y + 24); c.fill(); }
  c.fillStyle = "rgba(24,20,30,.35)"; c.fillRect(0, 0, 1080, 1920);
  // phone
  c.fillStyle = "#101013"; c.beginPath(); c.roundRect(PX - 20, P0 - 40, 390 * PK + 40, 844 * PK + 62, 74); c.fill(); c.strokeStyle = "#5a5a62"; c.lineWidth = 5; c.stroke();
  c.save(); c.beginPath(); c.roundRect(PX, P0, 390 * PK, 844 * PK, 56); c.clip(); c.imageSmoothingQuality = "high";
  // page scrolls behind the bar: the first capture down to css 600, the second one below it
  c.save(); c.beginPath(); c.rect(PX, 0, 390 * PK, sy(765)); c.clip(); c.drawImage(j1, 0, 0, 1170, 1800, PX, sy(0 - s), 390 * PK, 600 * PK + .5); c.drawImage(j2, 0, 273 * 3, 1170, 492 * 3, PX, sy(600 - s), 390 * PK, 492 * PK); 
  const press1 = prog(t, 8.0, .06) * (1 - prog(t, 8.2, .12)); if (press1 > 0) { c.fillStyle = `rgba(30,60,120,${.12 * press1})`; c.fillRect(sx(16), sy(416 + 327 - s), 358 * PK, 108 * PK); } c.restore();
  c.drawImage(j2, 0, 765 * 3, 1170, 79 * 3, PX, sy(765), 390 * PK, 79 * PK);
  const press2 = prog(t, 8.48, .05); if (press2 > 0) { c.fillStyle = `rgba(0,14,50,${.32 * press2})`; c.beginPath(); c.roundRect(sx(123), sy(781), 251 * PK, 51 * PK, 14 * PK); c.fill(); }
  c.restore();
  // fingers round the left edge
  const sk = AMINE.skin; for (let i = 0; i < 4; i++) { const y = 1010 + i * 118, l = [46, 58, 54, 36][i]; c.fillStyle = mixc(sk, .3); c.beginPath(); c.roundRect(-60, y + 6, 60 + l, 104, 50); c.fill(); c.fillStyle = sk; c.beginPath(); c.roundRect(-60, y, 58 + l, 100, 48); c.fill(); c.fillStyle = mixc(sk, .5, "#ffffff"); c.beginPath(); c.roundRect(l - 36, y + 26, 30, 48, 16); c.fill(); }
  // his shoulder and jaw
  c.fillStyle = AMINE.top; c.beginPath(); c.moveTo(-20, 1700); c.bezierCurveTo(120, 1690, 300, 1716, 470, 1800); c.quadraticCurveTo(590, 1862, 640, 1940); c.lineTo(-20, 1940); c.fill();
  c.fillStyle = "#8F1D17"; c.beginPath(); c.moveTo(330, 1732); c.quadraticCurveTo(560, 1820, 640, 1940); c.lineTo(420, 1940); c.quadraticCurveTo(400, 1820, 330, 1732); c.fill(); c.strokeStyle = "#7E1712"; c.lineWidth = 5; c.beginPath(); c.moveTo(330, 1732); c.quadraticCurveTo(400, 1820, 420, 1940); c.stroke();
  // thumb
  const P = [[7.0, 960, 1470], [7.4, 960, 1400], [7.86, 940, 960], [8.0, 872, 640], [8.2, 872, 640], [8.42, 862, 1300], [8.48, 856, 1348], [9, 856, 1348]]; let a = P[0], b = P[0]; if (t >= 7) for (let i = 0; i < P.length - 1; i++) if (t >= P[i][0]) { a = P[i]; b = P[i + 1]; } const u = eio(prog(t, a[0], b[0] - a[0] || 1)); thumb(c, lerp(a[1], b[1], u), lerp(a[2], b[2], u), sk);
}
function thumb(c, tx, ty, sk) { const bx = 1190, by = Math.max(ty + 560, 1700), a = Math.atan2(ty - by, tx - bx), L = Math.hypot(tx - bx, ty - by); 
  c.fillStyle = mixc(sk, .1); c.beginPath(); c.moveTo(1100, by - 300); c.bezierCurveTo(960, by - 80, 900, 1800, 860, 1940); c.lineTo(1100, 1940); c.fill();
  c.save(); c.translate(tx, ty); c.rotate(a); // +x points to the tip
  const sh = g => { c.beginPath(); c.moveTo(-L, -140 + g); c.bezierCurveTo(-L * .62, -118 + g, -330, -100 + g, -230, -96 + g); c.bezierCurveTo(-140, -98 + g, -60, -92 + g, 10, -72 + g); c.bezierCurveTo(74, -48 + g, 74, 48 + g, 10, 72 + g); c.bezierCurveTo(-60, 92 + g, -140, 94 + g, -230, 92 + g); c.bezierCurveTo(-330, 98 + g, -L * .62, 122 + g, -L, 150 + g); c.closePath(); };
  c.save(); c.translate(-14, 20); sh(0); c.fillStyle = "rgba(20,20,40,.22)"; c.fill(); c.restore(); sh(0); c.fillStyle = sk; c.fill(); c.save(); sh(0); c.clip(); c.fillStyle = mixc(sk, .18); c.beginPath(); c.moveTo(-L, 60); c.bezierCurveTo(-300, 50, -120, 52, 90, 20); c.lineTo(90, 200); c.lineTo(-L, 200); c.fill(); c.restore();
  c.fillStyle = mixc(sk, .55, "#ffffff"); c.beginPath(); c.moveTo(-78, -44); c.bezierCurveTo(-30, -56, 30, -48, 44, -16); c.quadraticCurveTo(50, 0, 44, 16); c.bezierCurveTo(30, 46, -30, 54, -78, 42); c.quadraticCurveTo(-94, 0, -78, -44); c.fill(); c.fillStyle = "#F3E3D2"; c.beginPath(); c.moveTo(34, -30); c.quadraticCurveTo(58, 0, 34, 30); c.quadraticCurveTo(44, 0, 34, -30); c.fill();
  c.strokeStyle = mixc(sk, .3); c.lineWidth = 5; c.lineCap = "round"; for (const x of [-226, -246, -262]) { c.beginPath(); c.moveTo(x, -44); c.quadraticCurveTo(x - 12, 0, x, 40); c.stroke(); } c.restore(); }
