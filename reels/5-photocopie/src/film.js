const B = 60 / 128, b = (n) => n * B, SH = __SHEETS__;
const tl = gsap.timeline({ paused: true });
const show = (s, t) => tl.set(s, { opacity: 1 }, t), hide = (s, t) => tl.set(s, { opacity: 0 }, t);

// ---- start state
gsap.set(".l2,.l3,.l4,.l5,.l7,.jam,.ok,.offer,.slap,.big,.f,.gripw,.phone,.ptr,.cr,.jamflat,.nw,#close,#beam", { opacity: 0 });
gsap.set(".num:not(.d0)", { opacity: 0 });
gsap.set("#reveal", { clipPath: "inset(0px 1080px 0px 0px)" });
gsap.set(".lidup", { scaleY: 0 });
gsap.set(".mk", { scaleX: 0, transformOrigin: "0% 50%" });
gsap.set(".lamp", { x: 250 });

// ---- 1. the same CV, forty times
SH.forEach((s, i) => {
  const e = ".s" + i;
  if (i === 0) { gsap.set(e, { y: -14, rotation: -.6 }); tl.to(e, { x: s.x, y: s.y, rotation: s.r, duration: .16, ease: "power2.in" }, b(.5)); return; }
  const d = i < 5 ? .26 : i < 9 ? .15 : .085, f = i < 5 ? .13 : i < 9 ? .1 : .07;
  gsap.set(e, { y: -1060 });
  tl.fromTo(e, { y: -1060, x: 0, rotation: 0 }, { y: -10, duration: d, ease: "none" }, s.t)
    .to(e, { x: s.x, y: s.y, rotation: s.r, duration: f, ease: "power2.in" }, s.t + d);
  tl.set(".d" + (i - 1), { opacity: 0 }, s.t).set(".d" + i, { opacity: 1 }, s.t);
});
const sweep = (t, d) => tl.fromTo(".lamp", { x: -230 }, { x: 1030, duration: d, ease: "none", immediateRender: false }, t);
tl.to(".lamp", { x: 1030, duration: b(.7), ease: "none" }, 0);
[[1, .9], [2, .9], [3, .48], [3.5, .48], [4, .32], [4.33, .32], [4.67, .32], [5, .3], [5.4, .3], [5.8, .3], [6.2, .3], [6.6, .3]].forEach(([t, d]) => sweep(b(t), b(d)));
hide(".l1", b(5)); show(".l2", b(5));

// dust jumps with every copy: it is on the glass, not in the air
[1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 14, 15, 17, 19, 21, 23].forEach((t, i) => tl.set(".dust", { x: [30, -40, 12, -22, 44][i % 5], y: [-50, 60, 20, -70, 35][i % 5] }, b(t)));

// ---- 2. three offers, one grey CV
const tape = (e, t, r) => { show(e, t); tl.fromTo(e, { y: -90, rotation: r * 4, scale: 1.12 }, { y: 0, rotation: r, scale: 1, duration: .13, ease: "power3.in", immediateRender: false }, t); };
const slap = (e, t, r) => { show(e, t); tl.fromTo(e, { y: 620, rotation: r + 9, scale: 1.25 }, { y: 0, rotation: r, scale: 1, duration: .1, ease: "power2.in", immediateRender: false }, t);
  tl.to(".toner .cam", { y: 9, duration: .033, ease: "none" }, t + .1).to(".toner .cam", { y: 0, duration: .1, ease: "none" }, t + .133); };
[[7, 8, -1.2, 2.2], [11, 12, 1.1, -2.6], [14, 15, -.7, 1.6]].forEach(([o, c, r1, r2], i) => {
  tape(".of" + i, b(o), r1); slap(".sl" + i, b(c), r2);
  tl.set(".l" + (i ? i + 2 : 2), { opacity: 0 }, b(c) + .1); show(".l" + (i + 3), b(c) + .1);
  const out = b([11, 14, 17][i]);
  // the next one knocks the last one off
  tl.to(".sl" + i, { y: 1300, rotation: r2 * 5, duration: .16, ease: "power2.in" }, out).to(".of" + i, { y: 1500, rotation: r1 * 14, duration: .18, ease: "power2.in" }, out + .02);
  hide(".sl" + i + ",.of" + i, out + .21);
});

// ---- 3. paper jam
tl.to(".toner .cam", { scale: 1.3, x: 125, y: -150, duration: .12, ease: "none" }, b(17));
show(".jamflat", b(17)); tl.fromTo(".jamflat", { y: -1060 }, { y: -700, duration: .2, ease: "none", immediateRender: false }, b(17));
[-690, -706, -664, -684, -650].forEach((y, i) => tl.set(".jamflat", { y, rotation: i % 2 ? .8 : -.8 }, b(17) + .22 + i * .05));
hide(".jamflat", b(18)); show(".cr", b(18));
tl.set(".l5", { opacity: 0 }, b(18));
[.42, .58, .5, .74, .68, .8].forEach((s, i) => tl.set(".cr", { scaleY: s, scaleX: .9 + i * .02, rotation: i % 2 ? 1.6 : -1.4 }, b(18) + i * .05));
[[0, 260], [.1, 330], [.2, 240], [.33, 470], [.4, 380], [.55, 520], [.62, 480], [.8, 500], [.92, 430], [1.15, 505], [1.3, 490]].forEach(([d, x]) => tl.set(".lamp", { x }, b(17) + d));
[.08, .28, .5, .74, 1.0, 1.22].forEach((d) => tl.set(".lamp", { opacity: 0 }, b(17) + d).set(".lamp", { opacity: 1 }, b(17) + d + .07));
tl.set(".lamp", { opacity: 0 }, b(17) + 1.35);
hide(".d" + (SH.length - 1), b(18)); show(".jam", b(18));
[18.35, 18.7].forEach((t) => { tl.set(".jam", { opacity: 0 }, b(t)); tl.set(".jam", { opacity: 1 }, b(t) + .07); });
show(".gripw", b(18.6)); tl.fromTo(".gripw", { x: 560, y: 160, rotation: 9 }, { x: -140, y: 0, rotation: 0, duration: .24, ease: "power3.out", immediateRender: false }, b(18.6));
[[19.3, 26], [19.42, 6], [19.54, 40], [19.66, 14]].forEach(([t, y]) => tl.set(".cr", { y, scaleY: .8 + y * .003 }, b(t)).set(".gripw", { y }, b(t)));
tl.to(".cr", { x: 60, y: 210, rotation: 9, scaleY: 1, duration: .15, ease: "power4.out" }, b(19.8)).to(".gripw", { x: -80, y: 200, rotation: 7, duration: .15, ease: "power4.out" }, b(19.8));
tl.to(".cr", { x: 0, y: 1000, rotation: -34, duration: .3, ease: "power2.in" }, b(20.35)).to(".gripw", { x: 640, y: 260, duration: .25, ease: "power2.in" }, b(20.4));
hide(".cr,.gripw", b(21));

// ---- 4. the phone, then the light
tl.to(".toner .cam", { scale: 1, x: 0, y: 0, duration: .1, ease: "none" }, b(20.8));
tl.to(".liddown", { scaleY: 0, duration: .08, ease: "power2.in" }, b(20.9)).to(".lidup", { scaleY: 1, duration: .1, ease: "power2.out" }, b(20.9) + .08);
hide(".jam", b(21)); show(".ok", b(21));
show(".phone", b(21.2)); tl.fromTo(".phone", { y: 1450, rotation: 7 }, { y: 0, rotation: 0, duration: .26, ease: "power3.out", immediateRender: false }, b(21.2));
// laid flat on the glass
tl.to(".phone", { y: -618, scaleX: .56, scaleY: .108, duration: .2, ease: "power2.in" }, b(23.75));
show(".ptr", b(23.9)); tl.fromTo(".ptr", { x: 260, y: 900, rotation: -14 }, { x: 0, y: 14, rotation: -14, duration: b(.55), ease: "power2.out", immediateRender: false }, b(23.9))
  .to(".ptr", { y: -6, duration: .05, ease: "none" }, b(24.5) - .05).to(".go i", { scale: .88, duration: .04, ease: "none" }, b(24.5) - .02)
  .to(".go i", { scale: 1, duration: .06 }, b(24.5) + .12).to(".ptr", { x: 330, y: 1000, duration: .2, ease: "power2.in" }, b(24.5) + .12);
hide(".ptr", b(25.3));
show("#beam", b(25));
tl.fromTo("#beam", { x: -96 }, { x: 1080, duration: b(1.75), ease: "none", immediateRender: false }, b(25));
tl.fromTo("#reveal", { clipPath: "inset(0px 1120px 0px -40px)" }, { clipPath: "inset(0px -56px 0px -40px)", duration: b(1.75), ease: "none", immediateRender: false }, b(25));
hide("#beam,#w-t", b(26.8));

// ---- 5. three CVs, slowly
const NEW = [27, 31, 34], OUT = [31, 34, 37];
hide(".l6", b(28)); tl.to(".lidup", { scaleY: 0, duration: .08, ease: "power2.in" }, b(28)).to(".liddown", { scaleY: 1, duration: .08, ease: "none" }, b(28) + .08);
hide(".phone", b(28)); show(".l7", b(28) + .1);
NEW.forEach((n, i) => {
  const t = b(n);
  hide(i ? ".d" + (i - 1) : ".ok", t); show(".d" + i, t);
  show(".n" + i, t); tl.fromTo(".n" + i, { y: -1060 }, { y: -20, duration: b(1), ease: "none", immediateRender: false }, t);
  if (i) { show(".co" + i, t); tl.fromTo(".co" + i, { y: -60, rotation: 4, scale: 1.1 }, { y: 0, rotation: [0, .8, -.6][i], scale: 1, duration: .13, ease: "power3.in", immediateRender: false }, t); }
  else { show(".co0", b(28)); tl.fromTo(".co0", { y: -60, rotation: -4, scale: 1.1 }, { y: 0, rotation: -.8, scale: 1, duration: .13, ease: "power3.in", immediateRender: false }, b(28) + .06); }
  hide(".n" + i, t + b(1)); show(".g" + i, t + b(1));
  // out of the slot and up onto its offer: same sheet, nearer
  tl.fromTo(".g" + i, { x: -21, y: 257, scale: .621 }, { x: -20, y: -32, scale: .93, duration: .17, ease: "power2.in", immediateRender: false }, t + b(1));
  [0, 1, 2].forEach((j) => { const m = t + b(1.5) + j * b(.25);
    tl.to([`.g${i} .m${j}`, `.co${i} .kw:nth-of-type(${j + 1}) .mk`], { scaleX: 1, duration: .11, ease: "none" }, m); });
  const o = b(OUT[i]);
  tl.to(".g" + i, { y: 1300, rotation: i % 2 ? -7 : 7, duration: .16, ease: "power2.in" }, o).to(".co" + i, { y: 1550, rotation: 10, duration: .18, ease: "power2.in" }, o);
  hide(".g" + i + ",.co" + i, o + .2);
});
[[0, 37, -15], [1, 37.33, 0], [2, 37.67, 15]].forEach(([i, t, r]) => { show(".f" + i, b(t)); tl.fromTo(".f" + i, { y: 1100, rotation: r * 2 }, { y: 0, rotation: r, duration: .15, ease: "power3.out", immediateRender: false }, b(t)); });

// ---- 6. the panel
tl.to(".fan", { y: 1500, duration: b(.42), ease: "power2.in" }, b(39));
tl.to(".colour .cam", { scale: 2.4, x: 260, y: 420, duration: b(.5), ease: "power3.in" }, b(39));
show("#close", b(39.5)); hide("#w-c", b(39.5) + .14); tl.fromTo(".cl", { scale: .8 }, { scale: 1, duration: .13, ease: "power2.out", immediateRender: false }, b(39.5));
// the light goes down the screen once and leaves the logo behind it, line by line: 31.65 px a quarter beat
gsap.set(".lb,.let", { opacity: 0 }); gsap.set(".zz", { clipPath: "inset(0% 0% 100% 0%)" });
tl.fromTo(".scan", { y: -35 }, { y: 163.6, duration: b(1.57), ease: "none" }, b(39.43)).to(".scan", { y: 460, duration: b(.7), ease: "none" }, b(41));
[0, 1, 2, 3, 4].forEach((i) => show(".lb" + i, b(40 + i * .25) + .03));
show(".let", b(41) + .03); tl.fromTo(".let", { clipPath: "inset(-2% 100% -2% 0%)" }, { clipPath: "inset(-2% -1% -2% 0%)", duration: b(.5), ease: "none" }, b(41) + .03);
tl.to(".zz", { clipPath: "inset(0% 0% -10% 0%)", duration: b(.47), ease: "none" }, b(41.18));
tl.fromTo(".strike .p1", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .13, ease: "none" }, b(41.75)).fromTo(".strike .p2", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .13, ease: "none" }, b(42.1));
tl.fromTo(".new", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: .25, ease: "none" }, b(42.4));
tl.fromTo(".cptr", { x: 420, y: 900, rotation: -20 }, { x: 0, y: 24, rotation: -20, duration: .28, ease: "power2.out" }, b(42.25))
  .to(".cptr", { y: 0, duration: .06, ease: "none" }, b(43) - .06).to(".cbtn", { scale: .94, duration: .05, ease: "none" }, b(43) - .03)
  .to(".cbtn", { scale: 1, duration: .08 }, b(43) + .12).to(".cptr", { y: 60, duration: .1, ease: "power2.out" }, b(43) + .12);
tl.set({}, {}, __END__);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
