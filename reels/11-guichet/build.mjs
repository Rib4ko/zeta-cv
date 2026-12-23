// node build.mjs  -> index.html
import fs from 'fs';
const meta = JSON.parse(fs.readFileSync('art/meta.json', 'utf8'));
const DUR = 21.9, G = k => +(k / 3).toFixed(4);           // the tango's pulse: one step = 10 frames
let z = 10, h = { A: '', B: '', TA: '', TB: '' }, js = '', audio = '', an = 0;
const img = (id, f, w, hh, st = '') => `<img id="${id}" src="assets/img/${f}.webp" width="${w}" height="${hh}" alt="" style="${st}"/>`;
const snd = (f, t, d, v, o = {}) => { audio += `  <audio id="a${an}" src="assets/sfx/${f}" data-start="${t.toFixed(3)}" data-duration="${d}" data-media-start="${o.ms || 0}" data-volume="${v}"${o.r ? ` data-playback-rate="${o.r}"` : ''}${o.fo ? ` data-fade-out="${o.fo}"` : ''} data-track-index="${20 + an % 6}"></audio>\n`; an++; };
/* a print: centre, angle */
const print = (id, m, x, y, r, into) => { const q = meta['m-' + m]; return `<div class="pr" id="${id}" data-layout-ignore style="left:${x - q.w / 2 - 12}px;top:${y - q.h / 2 - 12}px;z-index:${into ? 5 : z++};transform:rotate(${r}deg)">${img(id + 'i', m, q.w + 24, q.h + 24)}</div>`; };
/* a tool with its flat shadow; hits = [t,x,y,r] centre of the print. Falls in 4 frames, stops dead, leaves in 5. */
let tn = 0, rates = [1, .9, 1.12, .95, 1.06, .87, 1.15];
function tool(sc, name, hits, o = {}) {
  const q = meta[name], id = name + (tn++), out = q.h + 1500, F = 1 / 30;
  h['T' + sc] += `<div class="tl" id="${id}s"><img src="assets/img/s${name}.webp" alt="" style="left:${-q.pw / 2 - 20}px;top:${-q.ph / 2 - 20}px"/></div><div class="tl" id="${id}"><div id="${id}u"><img src="assets/img/${name}.webp" alt="" style="left:${-q.fx - q.pw / 2}px;top:${-q.fy - q.ph / 2}px"/>${o.html || ''}</div></div>`;
  js += `gsap.set(["#${id}","#${id}s"],{x:${hits[0][1]},y:${hits[0][2]},rotation:${hits[0][3]},opacity:0});`;
  hits.forEach(([t, x, y, r], i) => {
    const first = !i, last = i == hits.length - 1, d = first ? 4 * F : 2 * F;
    if (first) js += `tl.set(["#${id}","#${id}s"],{opacity:1},${(o.hover ? o.hover[0] : t - d - .001).toFixed(4)});`;
    if (o.hover && first) js += `tl.fromTo("#${id}u",{y:${-out}},{y:${o.hover[2]},duration:.22,ease:"power3.out"},${o.hover[0]});tl.fromTo("#${id}s img",{x:640,y:420,opacity:.14},{x:250,y:190,opacity:.22,duration:.22,ease:"power3.out"},${o.hover[0]});`;
    else if (!first) js += `tl.to(["#${id}","#${id}s"],{x:${x},y:${y},rotation:${r},duration:${(t - hits[i - 1][0] - 3.5 * F).toFixed(3)},ease:"power1.inOut"},${(hits[i - 1][0] + 2 * F).toFixed(4)});`;
    if (first && !o.hover) js += `tl.fromTo("#${id}u",{y:${-out}},{y:0,duration:${d.toFixed(4)},ease:"power1.in"},${(t - d).toFixed(4)});tl.fromTo("#${id}s img",{x:640,y:420,opacity:.14},{x:22,y:26,opacity:.36,duration:${d.toFixed(4)},ease:"power1.in"},${(t - d).toFixed(4)});`;
    else js += `tl.to("#${id}u",{y:0,duration:${d.toFixed(4)},ease:"power1.in"},${(t - d).toFixed(4)});tl.to("#${id}s img",{x:22,y:26,opacity:.36,duration:${d.toFixed(4)},ease:"power1.in"},${(t - d).toFixed(4)});`;
    if (last) js += `tl.to("#${id}u",{y:${-out},duration:${(6 * F).toFixed(4)},ease:"power2.in"},${(t + 2 * F).toFixed(4)});tl.to("#${id}s img",{x:640,y:420,duration:${(6 * F).toFixed(4)},ease:"power2.in"},${(t + 2 * F).toFixed(4)});tl.to("#${id}s img",{opacity:0,duration:.1333,ease:"none"},${(t + 2 * F).toFixed(4)});tl.set(["#${id}","#${id}s"],{opacity:0},${(t + 8.5 * F).toFixed(4)});`;
    else { const gap = t + 2 * F, up = Math.min(o.up || 300, 900); js += `tl.to("#${id}u",{y:${-up},duration:${((hits[i + 1][0] - t) / 2 - 2 * F).toFixed(4)},ease:"power2.out"},${(t + 2 * F - .0).toFixed(4)});tl.to("#${id}s img",{x:${up * .5},y:${up * .34},opacity:.2,duration:${((hits[i + 1][0] - t) / 2 - 2 * F).toFixed(4)},ease:"power2.out"},${gap.toFixed(4)});`; }
    const v = o.v || .62; snd(i % 2 ? 'stamp-2.wav' : 'stamp.wav', t + F, .24, v, { r: +(rates[(tn + i) % 7] * (o.pitch || 1)).toFixed(2) });
    js += `jolt("#pile${sc}",${t.toFixed(4)},${o.j || 8});`;
  });
}
const show = (id, t) => js += `gsap.set("#${id}i",{opacity:0});tl.set("#${id}i",{opacity:1},${(t - .001).toFixed(4)});`;
/* a paper pushed in by the hand from the applicant's side */
function slip(id, f, w, hh, x, y, r, t, leave, hx, inner = '') {
  const L = x - w / 2, B = y + hh / 2, zz = z; z += 4;
  h.A += `<div class="cv" id="${id}" style="z-index:${zz}"><div class="hnd" id="${id}h" style="left:${hx}px;top:${B - 330}px">${img(id + 'hu', 'hand-under', 620, 1300)}</div><div class="sl" style="left:${L}px;top:${y - hh / 2}px;width:${w}px;height:${hh}px;transform:rotate(${r}deg)">${img(id + 'p', f, w, hh, 'filter:drop-shadow(12px 14px 0 rgba(58,31,42,.34))')}${inner}</div><div class="hnd" id="${id}k" style="left:${hx}px;top:${B - 330}px">${img(id + 'hk', 'hand-thumb', 620, 520)}</div></div>`;
  js += `tl.fromTo("#${id}",{y:1750,rotation:3},{y:0,rotation:0,duration:.3,ease:"power3.out"},${t.toFixed(3)});tl.fromTo(["#${id}h","#${id}k"],{y:0},{y:1350,duration:.2,ease:"power2.in"},${leave.toFixed(3)});`;
  snd('page-turn.mp3', t - .02, .34, .34, { ms: .4, r: rates[tn % 7], fo: .08 });
}

/* ===== A. the counter ===== */
h.A += `<div class="cv" style="z-index:1">${img('form', 'form', 1130, 1830, 'left:16px;top:146px')}</div>`;
h.A += `<div class="cv" style="z-index:2"><div style="position:absolute;left:62px;top:196px;transform:rotate(-3deg)">${img('photo', 'photo', 250, 300, 'filter:drop-shadow(8px 9px 0 rgba(58,31,42,.3))')}</div></div>`;
h.A += print('n1', 'naqsek', 506, 770, -8);
h.A += `<div class="cv" style="z-index:${z++}"><div style="position:absolute;left:560px;top:158px;transform:rotate(5deg)">${img('ticket', 'ticket', 420, 280)}<div style="position:absolute;left:336px;top:-52px">${img('clip', 'clip', 90, 210)}</div></div></div>`;
// frame 0: the big stamp has just left the paper, tipping away to the right
{ const q = meta['t-big']; h.TA += `<div class="tl" id="t0s"><img src="assets/img/st-big.webp" alt="" style="left:-470px;top:-310px"/></div><div class="tl" id="t0"><img src="assets/img/t-big.webp" alt="" style="left:${-q.fx - q.pw / 2}px;top:${-q.fy - q.ph / 2}px"/></div>`;
  js += `gsap.set("#t0",{x:600,y:2030,rotation:68});gsap.set("#t0s",{x:690,y:2100,rotation:68,opacity:.26});tl.fromTo("#t0",{x:600,y:2030,rotation:68},{x:1300,y:2900,rotation:96,duration:.42,ease:"power2.in"},0);tl.fromTo("#t0s",{x:690,y:2100,rotation:68,opacity:.26},{x:1900,y:3100,rotation:90,opacity:.1,duration:.42,ease:"power2.in"},0);jolt("#pileA",0,8);`;
  snd('stamp.wav', 0, .28, .7, { r: .85 }); snd('ticket-chime.wav', .5, 1.2, .3, { fo: .3 }); }

slip('s1', 'p-copies', 960, 660, 520, 1085, 2, 2.42, 2.78, 330);
for (const [c, x, y, r, k] of [['a', 500, 895, -3, 9], ['b', 540, 1085, 3, 10], ['c', 508, 1272, -2, 11]]) { h.A += print('e' + c, 'ex' + c, x, y, r); show('e' + c, G(k)); }
tool('A', 't-line', [[G(9), 500, 895, -3], [G(10), 540, 1085, 3], [G(11), 508, 1272, -2]], { up: 330 });
slip('s2', 'p-legal', 940, 720, 530, 590, -3, 4.12, 4.45, 380);
h.A += print('l1', 'legal', 500, 575, -9); show('l1', G(14)); tool('A', 't-round', [[G(14), 500, 575, -9]], { j: 9, pitch: .92 });
slip('s3', 'p-timbre', 960, 660, 535, 1075, 3, 5.14, 5.45, 160);
h.A += print('ti', 'timbre', 415, 1085, -8); show('ti', G(17)); tool('A', 't-oval', [[G(17), 415, 1085, -8]]);
// the same paper is sent from window 4 to window 7 and back to window 4
{ const inn = (id, m, x, y, r) => print(id, m, x, y, r, 1);
  slip('s4', 'p-guichet', 1000, 700, 520, 640, -2, 6.02, 7.62, 270, inn('g1', 'g4a', 250, 345, -5) + inn('g2', 'g7', 742, 350, 4) + inn('g3', 'g4b', 268, 362, 6));
  js += `tl.fromTo("#s4",{x:0},{x:-28,duration:.01},6.30);tl.to("#s4",{x:34,rotation:1.4,duration:.2,ease:"power2.inOut"},6.50);tl.to("#s4",{x:-20,rotation:-1,duration:.18,ease:"power2.inOut"},7.1);`;
  // world centres: slip centre + rotated offset + shove
  const W = (px, py, dx, rr) => { const a = -2 * Math.PI / 180, X = px - 500, Y = py - 350; let wx = 520 + X * Math.cos(a) - Y * Math.sin(a), wy = 640 + X * Math.sin(a) + Y * Math.cos(a); const b = rr * Math.PI / 180, ox = wx - 540, oy = wy - 960; return [540 + ox * Math.cos(b) - oy * Math.sin(b) + dx, 960 + ox * Math.sin(b) + oy * Math.cos(b)].map(v => +v.toFixed(1)); };
  const a = W(250, 345, -28, 0), b = W(742, 350, 34, 1.4), c = W(268, 362, -20, -1);
  show('g1', G(19)); show('g2', G(21)); show('g3', G(22));
  tool('A', 't-guichet', [[G(19), ...a, -7]], { v: .6 }); tool('A', 't-guichet', [[G(21), ...b, 3.4]], { v: .6 }); tool('A', 't-guichet', [[G(22), ...c, 3]], { v: .66, j: 11 }); }
slip('s5', 'p-demain', 1000, 760, 525, 990, -2, 7.7, 8.02, 300);
h.A += print('rv', 'revenez', 516, 975, -4) + print('dm', 'demain', 516, 975, -4); show('rv', G(26)); show('dm', G(26));
{ const q = meta['t-dater'], top = -90 + 250 + 32 - 250; let w = '';
  for (let i = 0; i < 6; i++) { w += `<div class="wh" style="left:${-370 + 28 + i * 114 + 0}px;top:${top}px"><img id="w${i}" src="assets/img/wheel${i}.webp" width="114" height="1162" alt=""/></div>`; js += `tl.fromTo("#w${i}",{y:0},{y:-664,duration:${(.3 + i * .055).toFixed(3)},ease:"steps(4)"},7.95);`; }
  tool('A', 't-dater', [[G(26), 516, 975, -4]], { hover: [7.74, 0, -470], html: w, j: 12, v: .75, pitch: .85 });
  for (let i = 0; i < 5; i++) snd('key-press.mp3', 7.99 + i * .1, .09, .4, { r: 1.1 + .06 * i }); }

/* ===== shutter ===== */
js += `tl.fromTo("#shut",{y:-2010},{y:-90,duration:.1667,ease:"power1.in"},9.5);tl.to("#shut",{y:-112,duration:.0667,ease:"power2.out"},9.6667);tl.to("#shut",{y:-90,duration:.0667,ease:"power2.in"},9.7334);tl.to("#shut",{y:-2060,duration:.3,ease:"power2.in"},10.9);`;
snd('heavy-clack.mp3', 9.61, .9, .8, { r: .85, fo: .2 }); snd('heavy-clack.mp3', 10.86, .5, .45, { r: 1.2, fo: .15 });

/* ===== B. clean paper ===== */
z = 10;
h.B += `<div class="cv" style="z-index:1">${img('pink', 'clean-pink', 1120, 1490, 'left:-20px;top:110px;filter:drop-shadow(0 14px 0 rgba(20,30,28,.45))')}</div>`;
h.B += `<div class="cv" style="z-index:0">${img('pad', 'pad', 560, 330, 'left:600px;top:1650px')}${img('cpen', 'chainpen', 720, 330, 'left:-60px;top:1600px')}</div>`;
let q2 = `<img id="green" src="assets/img/clean-green.webp" width="1120" height="1490" alt="" style="left:-20px;top:110px;filter:drop-shadow(0 14px 0 rgba(20,30,28,.45))"/>`;
q2 += `<div id="card" data-layout-allow-overflow>${['empty', 'name', 'cleared', 'filled'].map(s => `<img id="c-${s}" src="assets/img/app-${s}.png" width="1418" height="558" alt=""/>`).join('')}</div>`;
js += `tl.fromTo("#c-name",{clipPath:"inset(0% 100% 50% 0%)"},{clipPath:"inset(0% 73.6% 50% 0%)",duration:.01},0);tl.set("#c-name",{clipPath:"inset(0% 100% 50% 0%)"},.011);`;
const type = (id, t, d, n, x0, x1, top, bot) => { js += `gsap.set("#${id}",{clipPath:"inset(${top}% ${100 - x0}% ${bot}% 0%)"});`; for (let i = 1; i <= n; i++) js += `tl.set("#${id}",{clipPath:"inset(${top}% ${(100 - (x0 + (x1 - x0) * i / n)).toFixed(2)}% ${bot}% 0%)"},${(t + d * i / n).toFixed(3)});`; };
js = js.replace(/tl\.fromTo\("#c-name".*?\.011\);/, '');
type('c-name', 12.1, .5, 12, 4.4, 34.5, 0, 50); js += `gsap.set("#c-cleared",{opacity:0});tl.set("#c-cleared",{opacity:1},12.8);`; type('c-filled', 12.76, .46, 11, 4.4, 28.6, 50.6, 0);
const pB = (...a) => q2 += print(...a);
pB('bg', 'bghiti', 512, 345, -1); show('bg', G(34)); tool('B', 't-calm', [[G(34), 512, 345, -1]], { v: .55, j: 5 });
pB('sm', 'smiytek', 262, 610, -1); pB('kh', 'khdemtek', 706, 608, -1); show('sm', 12); show('kh', G(38));
tool('B', 't-small', [[12, 262, 610, -1], [G(38), 706, 608, -1]], { v: .5, j: 5, up: 520, pitch: 1.1 });
snd('typing.mp3', 12.1, .5, .4, { fo: .06 }); snd('typing.mp3', 12.78, .44, .4, { ms: .6, fo: .06 });
pB('sf', 'safi', 782, 1062, -8); show('sf', G(41)); tool('B', 't-safi', [[G(41), 782, 1062, -8]], { v: .62, j: 7 });
// the CV leaves the slot, header last; the hand takes it, with the used sheet
q2 += `<div id="cvw" style="z-index:40"><img id="cv" src="assets/img/cv.webp" width="1040" height="1471" alt="" style="box-shadow:14px 16px 0 rgba(58,31,42,.3)"/></div>`;
js += `tl.fromTo("#cvw",{y:-1660},{y:0,duration:.4333,ease:"none"},14.2333);tl.to("#cvw",{y:-9,duration:.05},14.6666);tl.to("#cvw",{y:0,duration:.05},14.7166);`;
snd('page-turn.mp3', 14.2, .5, .6, { ms: .25, r: .9, fo: .1 });
h.B += `<div class="cv" id="used" style="z-index:5"><div class="hnd" id="uh" style="left:240px;top:1330px;z-index:39">${img('uhu', 'hand-under', 620, 1300)}</div>${q2}<div class="hnd" id="uk" style="left:240px;top:1330px;z-index:41">${img('uhk', 'hand-thumb', 620, 520)}</div></div>`;
js += `tl.fromTo(["#uh","#uk"],{y:900},{y:0,duration:.2,ease:"power3.out"},15.45);tl.fromTo("#used",{y:0,rotation:0},{y:2150,rotation:2,duration:.26,ease:"power2.in"},15.7);`;
snd('page-turn.mp3', 15.66, .4, .7, { ms: .35, r: 1.05, fo: .1 });
// three quick hits, each struck out in red
const bl = [['b1', 'bla1', 430, 400, -8, 48, [278, 690, 142]], ['b2', 'bla2', 530, 770, 4, 50, [236, 838, 122]], ['b3', 'bla3', 505, 1140, -5, 52, [186, 868, 116]]];
for (const [id, m, x, y, r, k, [x0, x1, yy]] of bl) { const t = G(k), q = meta['m-' + m];
  h.B += print(id, m, x, y, r); show(id, t);
  const n = 1.5; h.B += `<svg class="pr" data-layout-ignore style="left:${x - q.w / 2}px;top:${y - q.h / 2}px;z-index:${z++};transform:rotate(${r}deg);overflow:visible" width="${q.w}" height="${q.h}"><path id="${id}k" pathLength="100" d="M${x0} ${yy + 16}C${x0 + (x1 - x0) * .3} ${yy - 14} ${x0 + (x1 - x0) * .6} ${yy + 16} ${x1} ${yy - 14}" fill="none" stroke="#d3201f" stroke-width="21" stroke-linecap="round"/></svg>`;
  const a = r * Math.PI / 180, P = (px, py) => { const X = px - q.w / 2, Y = py - q.h / 2; return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)].map(v => +v.toFixed(1)); };
  const p0 = P(x0, yy + 16), p1 = P(x1, yy - 14), ts = t + 7 / 30;
  js += `gsap.set("#${id}k",{strokeDasharray:"0 200",opacity:0});tl.set("#${id}k",{opacity:1},${ts.toFixed(4)});tl.fromTo("#${id}k",{strokeDasharray:"0 200"},{strokeDasharray:"100 200",duration:.1667,ease:"none",immediateRender:false},${ts.toFixed(4)});`;
  js += `tl.fromTo("#pen",{x:${p0[0] + 420},y:${p0[1] - 260}},{x:${p0[0]},y:${p0[1]},duration:.1,ease:"power2.in",immediateRender:false},${(ts - .1).toFixed(4)});tl.to("#pen",{x:${p1[0]},y:${p1[1]},duration:.1667,ease:"none"},${ts.toFixed(4)});tl.to("#pen",{x:1240,y:${p1[1] - 420},duration:.13,ease:"power2.in"},${(ts + .1667).toFixed(4)});`;
  snd('pen-line.wav', ts, .2, 1.6, { ms: .3 + (k - 48) * .1, r: 1.2, fo: .04 }); }
h.TB += `<div class="tl" id="pen"><img src="assets/img/pen.webp" alt="" style="left:-14px;top:-706px"/></div>`; js += `gsap.set("#pen",{x:1240,y:200});`;
tool('B', 't-bla', [[16, 430, 400, -8]], { v: .6 }); tool('B', 't-bla', [[G(50), 530, 770, 4]], { v: .6 }); tool('B', 't-bla', [[G(52), 505, 1140, -5]], { v: .6 });
// last sheet, five bars, one big stamp
h.B += `<div class="cv" id="last" style="z-index:${z++}">${img('endp', 'clean-end', 1120, 1490, 'left:-20px;top:110px;filter:drop-shadow(0 14px 0 rgba(20,30,28,.45))')}</div>`;
js += `tl.fromTo("#last",{y:-2050},{y:0,duration:.2333,ease:"power1.out"},18.0667);`; snd('page-turn.mp3', 18.02, .4, .6, { ms: .3, r: .95, fo: .1 });
const EX = 512, EY = 840, S = 850 / 516.26, bars = [[7, 0, 88], [54, 21.5, 30], [32.5, 43, 30], [11, 64.5, 30], [7, 86, 88]], bh = [];
bars.forEach(([bx, by, bw], i) => { const t = 18.5 + i / 6; h.B += print('z' + i, 'bar' + i, EX, EY, 0); show('z' + i, t); bh.push([+t.toFixed(4), +(EX - 460 + 35 + (i % 4 ? bx + 8 : 37 + 7) * S + 0).toFixed(1), +(EY - 410 + 42 + (by + 7) * S).toFixed(1), 0]); });
tool('B', 't-bar', bh, { up: 90, v: .42, j: 3, pitch: 1.12 });
h.B += print('wd', 'word', EX, EY, 0) + print('ct', 'cta', EX, EY, 0); show('wd', G(58)); show('ct', G(58));
tool('B', 't-end', [[G(58), EX, EY, 0]], { v: .85, j: 12, pitch: .85 });

const html = `<!doctype html>
<html lang="fr"><head><meta charset="UTF-8"/><meta name="viewport" content="width=1080, height=1920"/><title>Guichet</title>
<!-- generated by build.mjs; art by art/make-art.mjs + art/ink.py -->
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden;background:#38594f}
#root{position:relative;width:1080px;height:1920px;overflow:hidden}
.scene,.cv,.pile{position:absolute;left:0;top:0;width:1080px;height:1920px}.scene{overflow:hidden}
.cv>img,.tl img,.hnd>img,#card img,#sill{position:absolute;display:block}
.pr{position:absolute;mix-blend-mode:multiply}.sl{position:absolute}.sl>img{position:absolute;left:0;top:0}.hnd{position:absolute;width:0;height:0}
.tl{position:absolute;left:0;top:0;width:0;height:0}.tl img{max-width:none}
.wh{position:absolute;width:114px;height:166px;overflow:hidden}.wh img{left:0;top:0}
#card{position:absolute;left:70px;top:760px;width:1418px;height:558px;border-radius:63px;overflow:hidden;box-shadow:0 0 0 5px #4b5a52}#card img{left:0;top:0}
#cvw{position:absolute;left:20px;top:146px;width:1040px;height:1471px}
#shut{position:absolute;left:0;top:0}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
  <div id="sA" class="scene clip" style="z-index:1" data-start="0" data-duration="9.8" data-track-index="0"><img src="assets/img/counter.webp" alt="" style="position:absolute;left:0;top:0"/><div class="pile" id="pileA">
${h.A}
</div><img src="assets/img/sill.webp" id="sill" alt="" style="left:0;top:0"/><div class="cv" data-layout-ignore>${h.TA}</div></div>
  <div id="sB" class="scene clip" style="z-index:2" data-start="9.8" data-duration="${(DUR - 9.8).toFixed(1)}" data-track-index="1"><img src="assets/img/counter.webp" alt="" style="position:absolute;left:0;top:0"/><div class="pile" id="pileB">
${h.B}
</div><img src="assets/img/sill.webp" alt="" style="position:absolute;left:0;top:0"/><div class="cv" data-layout-ignore>${h.TB}</div></div>
  <div id="sS" class="scene clip" style="z-index:3" data-start="9.4" data-duration="1.9" data-track-index="2"><img id="shut" src="assets/img/shutter.webp" width="1080" height="2010" alt=""/></div>
  <audio id="bgm1" src="assets/bgm/tango.wav" data-start="0" data-duration="9.66" data-media-start="0.313" data-volume="0.58" data-fade-out="0.03" data-track-index="10"></audio>
  <audio id="bgm2" src="assets/bgm/tango.wav" data-start="11" data-duration="${(DUR - 11).toFixed(1)}" data-media-start="9.977" data-volume="0.58" data-fade-out="0.6" data-track-index="10"></audio>
${audio}</div>
<script>
const tl=gsap.timeline({paused:true});
// the paper jumps and settles in three frames
function jolt(s,t,a){tl.set(s,{x:a*.5,y:a},t);tl.set(s,{x:-a*.3,y:-a*.35},t+.0333);tl.set(s,{x:0,y:0},t+.0667);}
${js.replace(/;tl\./g, ';\ntl.').replace(/;jolt/g, ';\njolt')}
tl.set({},{},${DUR});
window.__timelines=window.__timelines||{};window.__timelines["main"]=tl;
</script></body></html>`;
fs.writeFileSync('index.html', html); console.log('ok', html.length);
