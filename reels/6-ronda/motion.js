const tl = gsap.timeline({ paused: true });
let RAW = false; const at0 = (t) => (RAW ? t : M(t));
{ const to = tl.to.bind(tl), set = tl.set.bind(tl), ft = tl.fromTo.bind(tl);
  tl.to = (q, v, t) => to(q, v, at0(t)); tl.set = (q, v, t) => set(q, v, at0(t)); tl.fromTo = (q, a, b, t) => ft(q, a, b, at0(t)); }
const S = (q, v, t = 0) => tl.set(q, v, t);
const T = (q, v, t, d, e = "power2.out") => tl.to(q, { ...v, duration: d, ease: e }, t);
// camera: world point (cx,cy) goes to the middle of the frame at scale s
const cv = (cx, cy, s) => ({ x: 540 - cx * s, y: 960 - cy * s, scale: s });
const cut = (t, cx, cy, s) => S("#cam", cv(cx, cy, s), t);
const pan = (t, d, cx, cy, s, e = "power3.inOut") => T("#cam", cv(cx, cy, s), t, d, e);
const OFF = -4000; // parked far off the table
// shadows fall to the lower right; h is how high the thing is held
const shC = (id, h, t, d) => d ? T(id + " .sh", { x: 8 + h * 26, y: 10 + h * 34 }, t, d, "none") : S(id + " .sh", { x: 8 + h * 26, y: 10 + h * 34 }, t);
const shH = (id, h, t, d) => { const k = id.startsWith("#him") ? -1 : 1, v = { x: k * (14 + h * 40), y: k * (16 + h * 52) }; d ? T(id + " .hsh", v, t, d, "none") : S(id + " .hsh", v, t); };
const stamp = (id, t) => tl.fromTo(id, { scale: 1.3, rotation: -4 }, { scale: 1, rotation: -3, duration: .1, ease: "power3.in" }, t);

// ---- the table as it stands at frame 0
gsap.set(".card,.hand,.prop", { x: 0, y: 0 });
cut(0, 540, 960, 1);
S("#o7", { x: 262, y: 770, rotation: -5 }); S("#o5", { x: 700, y: 752, rotation: 4 }); S("#o3", { x: 246, y: 1296, rotation: 3 });
S("#same", { x: 700, y: 1330, rotation: -4, scale: 1 }); S("#same .bk", { opacity: 0 });
S("#c7,#c5,#c3,#phone,#youp,#himp,#himc,#pile", { x: OFF, y: 0 });
S("#saucer", { x: 1130, y: 985 }); S("#g1", { x: 1010, y: 400, rotation: 20 }); S("#g2", { x: 96, y: 1772, rotation: -70 });
S("#you", { x: 730, y: 1405, rotation: -9, scale: 1 }); S("#himf", { x: 372, y: 96, rotation: 184 });
["#o7", "#o5", "#o3", "#same", "#c7", "#c5", "#c3"].forEach((c) => shC(c, 0, 0)); ["#you", "#youp", "#himf", "#himp", "#himc"].forEach((h) => shH(h, 0, 0));
S("#t1", { rotation: -2, transformOrigin: "0 100%" }); S("#press", { opacity: 0 });
for (let i = 0; i < 40; i++) S("#sd" + i, { x: OFF, y: 0 });

// ---- 1. the slap has just landed: everything on the table jumps
S(".up,.rip", { opacity: 0 }); S("#scroll", { y: 0 }); S("#rowp", { opacity: 0 });
[["#o7", 262, 770, -5, -7.5, .03], ["#o5", 700, 752, 4, 8.5, .05], ["#o3", 246, 1296, 3, -2, .02]].forEach(([o, x, y, r0, r1, t]) => {
  T(o, { y: y - 24, rotation: r1, scale: 1.06 }, t, .13, "power2.out"); shC(o, 1.3, t, .13); T(o, { y, rotation: r0, scale: 1 }, t + .13, .12, "power2.in"); shC(o, 0, t + .13, .12);
  T(o, { y: y - 10, rotation: r0 - 1 }, t + .25, .06); T(o, { y, rotation: r0 }, t + .31, .06, "power2.in"); });
T("#you", { y: 1392, scale: 1.02 }, .02, .08); T("#you", { y: 1405, scale: 1 }, .1, .08);
T("#saucer", { x: 1122, rotation: 9 }, .03, .3);
const ripple = (g, t) => { T(g + "b", { rotation: 7, scale: 1.05 }, t, .08); T(g + "b", { rotation: -4, scale: 1 }, t + .08, .1); T(g + "b", { rotation: 0 }, t + .18, .12);
  [0, 1].forEach((k) => { S(g + "r" + k, { opacity: 1 }, t + k * .22); tl.fromTo(g + "r" + k, { scale: .12 }, { scale: 1, duration: .5, ease: "power1.out" }, t + k * .22); S(g + "r" + k, { opacity: 0 }, t + k * .22 + .5); }); };
ripple("#g1", .03); ripple("#g2", .06);
// your fingers lift and drum, little finger to first
const drum = (t) => { S("#you>img:nth-child(2)", { opacity: 0 }, t); ["p", "r", "m", "i"].forEach((u, i) => { S("#up-" + u, { opacity: 1 }, t + i * .08); S("#up-" + u, { opacity: 0 }, t + (i + 1) * .08); }); S("#you>img:nth-child(2)", { opacity: 1 }, t + .32); };
[.6, .98, 1.5, 1.88].forEach(drum);
// the other player takes his hand back, points at the 5, at the 7, and cannot decide
T("#himf", { y: -220 }, .5, .22, "power2.in"); S("#himf", { x: OFF }, .75);
S("#himp", { x: 1240, y: 560, rotation: 252 }, .5); S("#himp .hsh", { x: -44, y: 26 }, .5);
T("#himp", { x: 640, y: 690, rotation: 250 }, .62, .34, "power3.out"); T("#himp", { x: 662, y: 684 }, 1.02, .1); T("#himp", { x: 640, y: 692 }, 1.12, .1);
T("#himp", { x: 330, y: 716, rotation: 254 }, 1.3, .3, "power2.inOut"); T("#himp", { x: 352, y: 706 }, 1.66, .1); T("#himp", { x: 330, y: 716 }, 1.76, .1); T("#himp", { x: 470, y: 690, rotation: 247 }, 1.94, .2, "power2.inOut");
T("#himp", { x: 1260, y: 540, rotation: 256 }, 2.2, .3, "power2.in"); S("#himp", { x: OFF }, 2.6); shH("#himp", 0, 2.6);
T("#you,#same", { y: "+=60" }, 2.34, .32, "power2.in");

// ---- 2. three tries
// a flick, on the 7
S("#t1", { opacity: 0 }, 2.66); cut(2.66, 330, 960, 1.5); S("#o3", { x: 246, y: 1690 }, 2.66); S("#o5", { x: 1010 }, 2.66); S("#himf", { x: OFF }, 2.66);
S("#same", { x: 330, y: 1790, rotation: 7 }, 2.66); shC("#same", .8, 2.66); S("#you", { x: 390, y: 1950, rotation: -4 }, 2.66);
T("#same", { x: 306, y: 1300, rotation: 2 }, 2.68, .25, "power3.in"); T("#you", { x: 372, y: 1420, rotation: -8 }, 2.68, .25, "power3.in"); shC("#same", 0, 2.68, .25);
T("#you", { x: 640, y: 2100 }, 3.08, .3, "power2.in");
S("#himc", { x: 560, y: 300, rotation: 196 }, 2.9); T("#himc", { x: 440, y: 888, rotation: 190 }, 2.95, .3, "power2.out");
S("#himc", { x: OFF }, 3.37); S("#himp", { x: 440, y: 1000, rotation: 190 }, 3.37);
T("#same", { x: 560, y: 2060, rotation: 74 }, 3.37, .34, "power1.out"); 
T("#himp", { x: 560, y: 180, rotation: 200 }, 3.7, .3, "power2.in"); stamp("#w1-t", 3.42);
// a slow slide, on the 5
cut(4.1, 690, 960, 1.5); S("#o3", { x: 246, y: 1296 }, 5.6); S("#o5", { x: 700 }, 4.1); S("#o7,#o3", { x: OFF }, 4.1); S("#o7", { x: 262 }, 5.6); S("#himp", { x: OFF }, 4.1);
S("#same", { x: 720, y: 1790, rotation: -7 }, 4.1); shC("#same", .8, 4.1); S("#you", { x: 790, y: 1950, rotation: -12 }, 4.1);
T("#same", { x: 712, y: 1296, rotation: -2 }, 4.12, .24, "power3.in"); T("#you", { x: 780, y: 1420, rotation: -12 }, 4.12, .24, "power3.in"); shC("#same", 0, 4.12, .24);
T("#you", { x: 1000, y: 2100 }, 4.5, .3, "power2.in");
S("#himp", { x: 560, y: 100, rotation: 172 }, 4.3); T("#himp", { x: 690, y: 975, rotation: 176 }, 4.32, .24, "power2.out");
T("#himp", { x: 706, y: 1490, rotation: 178 }, 4.6, .32, "sine.inOut"); T("#same", { x: 728, y: 1812, rotation: -5 }, 4.6, .32, "sine.inOut"); stamp("#w2-t", 4.95);
T("#himp", { x: 640, y: 160 }, 4.94, .24, "power2.in");
// turned over and shoved off the edge, on the 3
cut(5.6, 226, 1486, 1.5); S("#himp", { x: OFF }, 5.6);
S("#same", { x: 290, y: 2310, rotation: 8 }, 5.6); shC("#same", .8, 5.6); S("#you", { x: 390, y: 2480, rotation: -4 }, 5.6); S("#g2", { x: 760, y: 1900 }, 5.6);
T("#same", { x: 262, y: 1826, rotation: 3 }, 5.62, .2, "power3.in"); T("#you", { x: 340, y: 1950, rotation: -8 }, 5.62, .2, "power3.in"); shC("#same", 0, 5.62, .2);
T("#you", { x: 640, y: 2650 }, 5.9, .28, "power2.in");
S("#himf", { x: 640, y: 700, rotation: 200 }, 5.8); T("#himf", { x: 470, y: 1640, rotation: 204 }, 5.82, .24, "power2.out");
T("#same", { scaleX: 0, y: 1800 }, 6.08, .09, "none"); S("#same .bk", { opacity: 1 }, 6.17); T("#same", { scaleX: 1, y: 1826 }, 6.17, .09, "none"); T("#himf", { x: 330, y: 1690 }, 6.08, .18, "sine.inOut");
T("#himf", { x: 20, y: 1700, rotation: 212 }, 6.4, .26, "power2.in"); T("#same", { x: -90, rotation: -14 }, 6.4, .26, "power2.in");
T("#same", { x: -330, y: 1900, rotation: -62, scale: .62 }, 6.66, .28, "none"); T("#himf", { x: 640, y: 640, rotation: 200 }, 6.72, .34, "power2.in"); stamp("#w3-t", 6.62);

// ---- 3. the phone goes down like a card
cut(7.45, 540, 960, 1); S("#same,#himf", { x: OFF }, 7.45); S("#g1", { x: 1070 }, 7.45); S("#g1", { x: 1010 }, 12.3); S("#himc", { x: OFF }, 13.3); S("#himf", { x: 660, y: 150, rotation: 176 }, 19.02); T("#himf", { y: 118, rotation: 172 }, 19.1, .1);  S("#g2", { x: 60, y: 1830 }, 7.45);
S("#o7", { x: 150, y: 716, rotation: -9 }, 7.45); S("#o5", { x: 900, y: 700, rotation: 8 }, 7.45); S("#o3", { x: 130, y: 1290, rotation: 5 }, 7.45);
S("#phone", { x: 560, y: 1500, rotation: 5, scale: 1.1 }, 7.45); S("#phone .psd", { x: 50, y: 60 }, 7.45); S("#you", { x: 830, y: 2000, rotation: -14 }, 7.45);
T("#phone", { x: 530, y: 1130, rotation: 0, scale: 1 }, 7.45, .16, "power2.in"); T("#phone .psd", { x: 14, y: 18 }, 7.45, .16, "none"); T("#you", { x: 850, y: 1560, rotation: -14 }, 7.45, .16, "power2.in");
["#o7", "#o5", "#o3"].forEach((o, i) => { T(o, { rotation: "+=2" }, 7.62, .06); T(o, { rotation: "-=2" }, 7.68, .1); });
stamp("#t3-t", 7.72); T("#you", { x: 1100, y: 2150 }, 7.95, .32, "power2.in");
pan(8.95, .34, 530, 1180, 1.58);
// the page scrolls until the row stands on the bar
T("#scroll", { y: -154 }, 9.9, .42, "power2.inOut"); pan(9.9, .42, 530, 1556, 1.58);
S("#youp", { x: 1000, y: 2300, rotation: -22 }, 10.0); shH("#youp", .8, 10.0); T("#youp", { x: 640, y: 1600, rotation: -26 }, 10.16, .34);
T("#youp", { x: 622, y: 1566 }, 10.6, .06, "power2.in"); shH("#youp", 0, 10.6, .06); S("#rowp", { opacity: .13 }, 10.66); S("#rowp", { opacity: 0 }, 10.82); T("#youp", { x: 650, y: 1610 }, 10.78, .1); 
RAW = true; // film seconds, for the beats that fill the added hold
T("#youp", { x: 700, y: 1812, rotation: -20 }, 11.6, .22, "power2.inOut"); T("#youp", { x: 684, y: 1778 }, 11.94, .06, "power2.in"); S("#press", { opacity: .45 }, 12.0); S("#press", { opacity: 0 }, 12.16); T("#youp", { x: 705, y: 1812 }, 12.14, .12);
RAW = false;
cut(10.94, 540, 960, 1); S("#youp", { x: OFF }, 10.94); S("#o7,#o5,#o3", { x: OFF }, 10.94);
// three CVs come out from under it, and each one kicks it up the table
cut(10.94, 540, 960, 1); S("#youp", { x: OFF }, 10.94); S("#o7,#o5,#o3", { x: OFF }, 10.94);
[["#c7", 296, 1516, -8, 10.98], ["#c5", 550, 1484, -1, 11.23], ["#c3", 800, 1508, 6, 11.48]].forEach(([c, x, y, r, t], i) => {
  S(c, { x: 530, y: [1130, 900, 760][i], rotation: 0, scale: .92 }, t); S("#g2", { y: 2300 }, 10.94); T(c, { x, y, rotation: r }, t, .2, "power3.out"); shC(c, .2, t); shC(c, 0, t + .1, .1);
  T("#phone", { y: [800, 540, 340][i], rotation: [-2, 2, -1][i] }, t, .16, "power3.out"); });
// the phone lies under the cards from here on
["#c7", "#c5", "#c3"].forEach((c) => T(c, { y: "-=26" }, 11.86, .14)); 

// ---- 4. play them
const home = (t) => { S("#o7", { x: 262, y: 770, rotation: -5 }, t); S("#o5", { x: 700, y: 752, rotation: 4 }, t); S("#o3", { x: 246, y: 1296, rotation: 3 }, t); };
home(12.3); S("#o5", { x: 1010 }, 12.3); cut(12.3, 330, 960, 1.5); S("#phone,#c5,#c3", { x: OFF }, 12.3); S("#g2", { x: 760, y: 1900 }, 12.3);
S("#c7", { x: 330, y: 1790, rotation: 7, scale: 1 }, 12.3); shC("#c7", .9, 12.3); S("#you", { x: 390, y: 1950, rotation: -4 }, 12.3);
T("#c7", { x: 300, y: 1290, rotation: 1 }, 12.32, .29, "power3.in"); T("#you", { x: 372, y: 1450, rotation: -8 }, 12.32, .29, "power3.in"); shC("#c7", 0, 12.32, .29);
// his finger comes, sees the 7, and goes back
S("#himc", { x: 580, y: 100, rotation: 196 }, 12.6); T("#himc", { x: 470, y: 640, rotation: 191 }, 12.62, .26); T("#himc", { x: 580, y: 60, rotation: 200 }, 13.02, .24, "power2.in"); 
const closeup = (id, t, n, who, land, end, slideD, flat) => {
  for (let i = 0; i < n; i++) { const d = t + .06 + (i % 3) * .035; tl.fromTo("#" + id + "-i" + i, { y: 0, rotation: 0 }, { y: -46, rotation: i % 2 ? 7 : -7, duration: .1, ease: "power2.out" }, d); T("#" + id + "-i" + i, { y: 0, rotation: 0 }, d + .1, .1, "power2.in"); }
  const j = t + .3; S("#" + id + "-fly", { opacity: 0 }, 0); S("#" + id + "-fly", { x: who.x, y: who.y, scale: who.s, rotation: 0, opacity: 1 }, j); S("#" + id + "-i" + who.i, { opacity: 0 }, j);
  T("#" + id + "-fly", { x: land.x }, j, .3, "none"); T("#" + id + "-fly", { y: who.y - 90 }, j, .1, "power2.out"); T("#" + id + "-fly", { y: land.y }, j + .1, .2, "power2.in"); T("#" + id + "-fly", { rotation: flat, scale: land.s }, j, .3, "none");
  const k = j + .34; tl.fromTo("#" + id + "-ul", { scaleX: 0 }, { scaleX: 1, duration: slideD, ease: "none" }, k); T("#" + id + "-fly", { x: end }, k, slideD, "none");
  T("#" + id + "-fly", { rotation: flat + 8 }, k + slideD, .06); T("#" + id + "-fly", { rotation: flat }, k + slideD + .06, .1);
};
closeup("x7", 13.3, 7, { i: 6, x: 790, y: 268, s: 1.19 }, { x: 186, y: 945, s: .66 }, 1062, .36, 90);
// square the pair and take it
const sweep = (o, c, ox, oy, t, d) => { T(c, { x: ox + 20, y: oy + 64, rotation: 0, scale: .82 }, t, .13, "power3.out"); T(o, { rotation: 0 }, t, .13, "power3.out"); T("#you", { x: ox + 70, y: oy + 180, rotation: -8 }, t, .13); 
  T([o, c], { x: "+=900", y: "+=1100", rotation: 24 }, t + .2, d, "power2.in"); T("#you", { x: "+=900", y: "+=1100", rotation: 6 }, t + .2, d, "power2.in"); };
S("#you", { x: 420, y: 1500 }, 15.5); sweep("#o7", "#c7", 262, 770, 15.56, .3);
// the 5
cut(16.02, 690, 960, 1.5); S("#o7,#c7", { x: OFF }, 16.02); S("#o5", { x: 700 }, 16.02); S("#o3", { x: OFF }, 16.02); S("#o3", { x: 246 }, 18.32); S("#c5", { x: 730, y: 1790, rotation: -7, scale: 1 }, 16.02); shC("#c5", .9, 16.02); S("#you", { x: 800, y: 1950, rotation: -10 }, 16.02);
T("#c5", { x: 712, y: 1286, rotation: -1 }, 16.02, .19, "power3.in"); T("#you", { x: 790, y: 1450, rotation: -11 }, 16.02, .19, "power3.in"); shC("#c5", 0, 16.02, .19);
closeup("x5", 16.4, 5, { i: 4, x: 759, y: 176, s: 1.5 }, { x: 215, y: 948, s: .52 }, 1052, .24, 0);
S("#you", { x: 800, y: 1500 }, 17.85); sweep("#o5", "#c5", 700, 752, 17.87, .24);
// the 3
cut(18.32, 226, 1486, 1.5); S("#o5,#c5", { x: OFF }, 18.32); S("#c3", { x: 290, y: 2310, rotation: 8, scale: 1 }, 18.32); shC("#c3", .9, 18.32); S("#you", { x: 380, y: 2480, rotation: -4 }, 18.32);
T("#c3", { x: 270, y: 1816, rotation: 2 }, 18.33, .18, "power3.in"); T("#you", { x: 350, y: 1980, rotation: -8 }, 18.33, .18, "power3.in"); shC("#c3", 0, 18.33, .18);
sweep("#o3", "#c3", 246, 1296, 18.62, .19);
// ---- MISSA
cut(19.02, 540, 960, 1); S("#o3,#c3", { x: OFF }, 19.02); S("#g2", { x: 100, y: 1480 }, 19.02); S("#g1", { x: 880, y: 390 }, 19.02); S("#saucer", { x: 220, y: 330 }, 19.02); S("#pile", { x: 830, y: 1660, rotation: -8 }, 19.02);
S("#you", { x: 580, y: 1580, rotation: -6 }, 19.02); shH("#you", 1, 19.02); T("#you", { y: 1470 }, 19.02, .06, "power2.in"); shH("#you", 0, 19.02, .06);
for (let i = 0; i < 6; i++) tl.fromTo("#ml" + i, { scale: 1.5, y: -60, rotation: [-7, 6, -5, 7, -6, 9][i] }, { scale: 1, y: [0, -10, 4, -8, 6, -4][i], rotation: [-3, 2, -2, 2, -2, 5][i], duration: .09, ease: "power3.in" }, 19.02 + i * .035);
for (let i = 0; i < 6; i++) { S("#ml" + i, { opacity: 0 }, 0); S("#ml" + i, { opacity: 1 }, 19.03 + i * .035); }
[["#g1", -1, 0], ["#g2", 1, .03]].forEach(([g, k, o]) => { const t = 19.1 + o; 
  T(g + "b", { y: -46, x: 10 * k, scale: 1.14, rotation: 9 * k }, t, .15, "power2.out"); T(g + "b", { y: 0, x: 0, scale: 1, rotation: -4 * k }, t + .15, .13, "power2.in"); T(g + "b", { y: -14, scale: 1.04, rotation: 3 * k }, t + .28, .09); T(g + "b", { y: 0, scale: 1, rotation: 0 }, t + .37, .08, "power2.in");
  T(g + "s", { x: 30, y: 40, scale: .94 }, t, .15, "power2.out"); T(g + "s", { x: 0, y: 0, scale: 1 }, t + .15, .13, "power2.in"); });
T("#saucer", { rotation: 14, x: 214 }, 19.1, .3); T("#pile", { rotation: -5, y: 1652 }, 19.1, .12);
let sd = 41; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 40; i++) { const a = -.5 + R() * 2.5, d = 180 + R() * 620, x = 220 + Math.cos(a) * d, y = 330 + Math.sin(a) * d * 1.25, t = 19.1 + R() * .05, z = .34 + R() * .22;
  S("#sd" + i, { x: 220 + Math.cos(a) * 90, y: 330 + Math.sin(a) * 90, rotation: R() * 360, scale: 1 }, 19.08); T("#sd" + i, { x, y, rotation: "+=" + (R() * 700 - 350) }, t, z, "power2.out"); T("#sd" + i, { scale: 1.5 }, t, z * .4); T("#sd" + i, { scale: 1 }, t + z * .4, z * .5, "power2.in"); }
T("#you", { y: 2100, rotation: 4 }, 19.7, .4, "power2.in");
S("#you", { x: 1000, y: 2200, rotation: -10 }, 20.3); T("#you", { x: 850, y: 1600 }, 20.45, .25); T("#you,#pile", { y: "+=700" }, 20.72, .2, "power2.in");

// ---- 5. the pile is turned over: the back fills the frame
tl.fromTo("#back", { x: 200, y: 900, scaleX: .05, scaleY: .5, rotation: 14 }, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, duration: .3, ease: "power2.in" }, 20.9);
tl.fromTo("#back", { x: 0, y: 0 }, { y: 8, duration: .05, yoyo: true, repeat: 1, immediateRender: false }, 21.2);
[[-90, -40, -30], [120, -60, 24], [-140, 10, -18], [130, 30, 28], [-60, 90, -22]].forEach(([x, y, r], i) => tl.fromTo("#b" + i, { x: x * 1.6, y: y * 2.4, rotation: r, transformOrigin: "50% 50%" }, { x: 0, y: 0, rotation: 0, duration: .1, ease: "power2.in" }, 21.32 + i * .1));
for (let i = 0; i < 5; i++) { S("#b" + i, { opacity: 0 }, 0); S("#b" + i, { opacity: 1 }, 21.33 + i * .1); }
tl.fromTo("#lrest", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .22, ease: "none" }, 21.86);
S("#tag,#btn,#lien", { opacity: 0 }, 0); S("#tag", { opacity: 1 }, 22.12);
tl.fromTo("#btn", { y: -14, scale: 1.08 }, { y: 0, scale: 1, duration: .1, ease: "power3.in" }, 22.32); S("#btn", { opacity: 1 }, 22.32); S("#lien", { opacity: 1 }, 22.55);
S({}, {}, 25);
window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;
