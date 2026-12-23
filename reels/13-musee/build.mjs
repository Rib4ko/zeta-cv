// Writes index.html. node build.mjs
import fs from "node:fs"; import * as P from "./art/people.mjs";
const D = 25.8, A1 = 10.9, N1 = 13.2, G1 = 14.6, B1 = 19.5; // scene ends
const logo = fs.readFileSync("../_shared/logo/zeta-cv-logo.svg", "utf8").match(/ d="([^"]+)"/)[1];
const cut = logo.indexOf("M133.44"); const bars = logo.slice(0, cut).split("z").filter(Boolean).map((b) => b + "z"); const rest = logo.slice(cut);
const mid = [[44, 7], [65.5, 28.5], [44, 50], [22.5, 71.5], [44, 93]];
const img = (id, src, x, y, w, h, extra = "") => `<img ${id ? `id="${id}" ` : ""}src="assets/${src}" alt="" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}">`;
// things in front of the wall: x as seen when the camera stands at s; k = how much faster than the wall they pass
const dep = (s, k, x, y, inner, id = "") => `<div class="dep" ${id ? `id="${id}" ` : ""}data-s="${s}" data-k="${k}" data-x="${x}" data-y="${y}">${inner}</div>`;
const ropes = (from, to, s) => { let o = ""; for (let i = from; i <= to; i++) { const x = -330 + i * 760; o += img("", "rope.png", x + 78, 1462, 772, 229) + img("", "post.png", x, 1412, 176, 528); } return dep(s, 1.35, 0, 0, o); };
const label = (id, x, y, w, h, lines, extra = "") => `<div class="label" ${id ? `id="${id}"` : ""} style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}">${lines.map(([t, s, b]) => `<div style="font-size:${s}px;font-weight:${b ? 700 : 400}">${t}</div>`).join("")}</div>`;
const guardSvg = (id, s) => `<svg width="${420 * s}" height="${880 * s}" viewBox="0 0 420 880" style="overflow:visible">${P.guard(id)}</svg>`;
const crowd = [["2", -60, 1050, 1], ["3", 690, 1010, 1.05], ["4", 420, 1090, .95], ["5", 170, 1000, 1.1], ["6", 880, 1080, 1.1], ["2", 560, 1170, 1.15], ["4", 40, 1200, 1.2], ["3", 300, 1230, 1.15], ["5", 800, 1240, 1.2]];
const cphone = (x, y, r) => `<svg style="left:${x - 60}px;top:${y + 60}px;overflow:visible" width="200" height="500" viewBox="0 0 200 500"><path d="M${r < 0 ? "150 70C176 180 160 320 130 460L40 460C96 320 108 200 104 84Z" : "46 70C20 180 36 320 66 460L156 460C100 320 88 200 92 84Z"}" fill="#241a26"/><rect x="${r < 0 ? 96 : 38}" y="42" width="64" height="58" rx="22" fill="#6b4632"/></svg><div class="cphone" style="left:${x}px;top:${y}px;transform:rotate(${r}deg)"><i></i></div>`;
const S = 2.4; // app pixels per css px on the phone
const audio = [
  ["m1", "harpsichord.wav", 0, A1, .4, 0], ["m2", "harpsichord.wav", B1, D - B1, .4, 0, 1, .6],
  ["f1", "footsteps.mp3", .15, 1.5, .45, .3], ["cam1", "click.mp3", 1.73, .36, .5, 0], ["f2", "footsteps.mp3", 3.25, 1.45, .55, 3.05],
  ["f3", "footsteps.mp3", 7.5, 1.2, .5, 4.75, 1.06], ["h1", "pen-click.mp3", 8.93, .5, .4, .2, 1.3], ["h2", "pen-click.mp3", 9.53, .5, .35, .2, 1.42], ["h3", "pen-click.mp3", 10.13, .5, .4, .2, 1.3],
  ["sw", "click.mp3", A1 - .06, .36, .45, 0, .8], ["f4", "footsteps.mp3", 11.0, .8, .35, 5.4, .92], ["pt1", "page-turn.mp3", 12.2, .7, .5, .25], ["bell", "bell-electric.wav", 12.8, 1.1, .5, 0],
  ["tap", "click-soft.mp3", 15.29, .36, .5, 0], ["pt2", "page-turn.mp3", 15.75, 1.0, .55, 0], ["pt3", "page-turn.mp3", 16.75, .88, .6, 0, 1.12], ["cp", "card-place.wav", 17.68, .12, .5, 0],
  ["cam2", "click.mp3", 20.93, .36, .45, 0, 1.05], ["f5", "footsteps.mp3", 21.75, 1.3, .5, 3.05, .96],
  ...[0, 1, 2, 3, 4].map((i) => [`lv${i}`, "card-place.wav", 22.95 + i * .13, .12, .32, 0, [1, 1.12, .92, 1.2, .84][i]]),
].map(([id, f, t, d, v, ms, r, fo], i) => `<audio id="a-${id}" src="assets/${f}" data-start="${+t.toFixed(3)}" data-duration="${+d.toFixed(3)}" data-volume="${v}" data-media-start="${ms}" ${r ? `data-playback-rate="${r}" ` : ""}${fo ? `data-fade-out="${fo}" ` : ""}data-track-index="${20 + i}"></audio>`).join("\n");
const eye = (id) => `<svg id="${id}" width="236" height="236" viewBox="0 0 236 236"><circle cx="122" cy="126" r="108" fill="#2a090d" opacity=".5"/><circle cx="116" cy="116" r="108" fill="#8A6322"/><path d="M116 8a108 108 0 0 1 108 108" stroke="#E6C06A" stroke-width="7" fill="none"/><circle cx="116" cy="116" r="92" fill="#F6F0E2"/><path d="M48 148A74 74 0 0 1 60 68" stroke="#C79A3E" stroke-width="15" fill="none"/><path d="M63 65A74 74 0 0 1 152 51" stroke="#2F6B4F" stroke-width="15" fill="none"/><path d="M156 53A74 74 0 0 1 184 148" stroke="#3b6f9c" stroke-width="15" fill="none"/>${Array.from({ length: 15 }, (_, i) => { const a = (-205 + i * 16.4) * Math.PI / 180; return `<path d="M${116 + Math.cos(a) * 64} ${116 + Math.sin(a) * 64}L${116 + Math.cos(a) * (i % 2 ? 56 : 48)} ${116 + Math.sin(a) * (i % 2 ? 56 : 48)}" stroke="#2a2019" stroke-width="4"/>`; }).join("")}<path d="M116 146c-15 21-17 28-9 36c6 5 13 5 18 0c8-8 6-15-9-36Z" fill="#3b6f9c"/><g id="needle"><path d="M112 134L114 46L118 46L120 134Z" fill="#B3261E"/></g><circle cx="116" cy="116" r="10" fill="#2a2019"/></svg>`;
const alarm = (id) => `<svg id="${id}" width="150" height="150" viewBox="0 0 150 150"><path d="M16 118h118v26H16Z" fill="#cfc4aa"/><path d="M16 134h118v10H16Z" fill="#8c8068"/><path d="M34 118V70C34 14 116 14 116 70V118Z" fill="#8e1a1a"/><path class="on" d="M34 118V70C34 14 116 14 116 70V118Z" fill="#FF4A2E"/><path d="M50 108V72q2-20 14-26" stroke="#fff" opacity=".6" stroke-width="8" fill="none" stroke-linecap="round"/></svg>`;
const finger = `<svg width="760" height="900" viewBox="0 0 760 900" style="overflow:visible"><path d="M330 560L560 330L980 760L760 1100Z" fill="#4A4A52"/><path d="M560 330L980 760L900 900L520 372Z" fill="#3A3A42"/><path d="M296 520L516 296L566 344L344 574Z" fill="#fff"/><path d="M300 516C230 440 210 392 236 350L262 316C230 262 120 150 74 96C36 48 84 2 130 40C190 92 300 188 352 222C420 206 480 240 520 298Z" fill="#DDA27B"/><path d="M262 316C300 352 330 372 366 380M236 350C262 392 300 420 334 424M352 222C376 244 392 262 398 290" stroke="#B97E5A" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M74 96C230 280 262 316 262 316C270 306 280 300 290 296C230 230 140 150 96 96Z" fill="#C58B66" opacity=".7"/><path d="M78 62C88 40 108 38 124 52L140 68C132 88 116 100 98 98C84 88 76 74 78 62Z" fill="#F3CDB2"/></svg>`;
const holdCV = `<div id="k-hold"><svg style="left:0;top:0;overflow:visible" width="400" height="1000" viewBox="0 0 400 1000"><path d="M78 392C10 440 -34 540 -26 660L40 664L110 520Z" fill="#4A4A52" stroke="#2d2d34" stroke-width="4"/><path d="M322 392C390 440 434 540 426 660L360 664L290 520Z" fill="#3A3A42" stroke="#26262c" stroke-width="4"/><path d="M-26 640L36 646L38 668L-24 664ZM426 640L364 646L362 668L424 664Z" fill="#fff"/></svg><img src="assets/old-cv.jpg" alt="" style="left:28px;top:404px;width:344px;height:441px"><svg style="left:-60px;top:640px;overflow:visible" width="520" height="200" viewBox="0 0 520 200">${P.hand(44, 26, 1)}${P.hand(476, 22, -1)}</svg></div>`;

const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Zeta CV reel 13: Musée du CV</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
@font-face{font-family:"Geo";src:url("assets/georgia.ttf")}
@font-face{font-family:"Geo";font-weight:700;src:url("assets/georgiab.ttf")}
@font-face{font-family:"Comix";font-weight:700;src:url("assets/comicbd.ttf")}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#3a0f15}
#root,.scene,.zoom,.track{position:absolute;left:0;top:0;width:1080px;height:1920px}
#root,.scene{overflow:hidden}
.scene img,.scene svg.p,.dep,.abs,.label,.scene div>svg{position:absolute}
.dep{left:0;top:0}
.zoom{transform-origin:512px 800px}
.floor{transform-origin:0 0}
.label{background:#F6F0E2;color:#2a1a14;font-family:"Geo",serif;line-height:1.24;display:flex;flex-direction:column;justify-content:center;padding:0 34px;white-space:nowrap;border-bottom:4px solid #cbbf a5;border-right:3px solid #d8cdb5}
.cphone{position:absolute;width:86px;height:150px;border-radius:14px;background:#0c0709}.cphone i{position:absolute;left:9px;top:10px;width:68px;height:130px;border-radius:6px;background:linear-gradient(#7c2430 0 34%,#c79a3e 34% 52%,#7c2430 52% 100%)}
#phone{position:absolute;left:22px;top:320px;width:980px;height:1900px;border-radius:120px;background:#0d0d10;box-shadow:0 0 0 4px #55575c,26px 40px 0 0 rgba(4,12,9,.55)}
#screen{position:absolute;left:22px;top:22px;width:936px;height:1860px;border-radius:98px;overflow:hidden;background:#F2F2F7}
#screen img{width:936px;height:2026px;left:0;top:0}
.slotclip{position:absolute;left:0;top:-400px;width:1080px;height:1698px;overflow:hidden}
.red{position:absolute;inset:0;background:#ff2a12;mix-blend-mode:soft-light}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920">

<div id="s-day" class="scene clip" data-start="0" data-duration="${A1}" data-track-index="1">
 <div class="zoom" id="dz"><div class="track" id="dtrack">
  ${img("", "wall-day.jpg", 0, 0, 4160, 1570)}
  ${img("", "old-cv.jpg", 192, 295, 640, 820)}<div class="abs" style="left:192px;top:295px;width:640px;height:22px;background:rgba(30,12,6,.32)"></div><div class="abs" style="left:192px;top:295px;width:10px;height:820px;background:rgba(30,12,6,.22)"></div>${img("", "frame-big.png", 87, 190, 850, 1030)}${img("", "lamp.png", 332, 84, 360, 124)}
  ${label("l1", 152, 1240, 720, 154, [["CV, vers 2009.", 62, 1], ["Papier, encre et Comic Sans.", 46]])}
  <div class="abs" style="left:1915px;top:726px;width:194px;height:50px;background:#FBF6DC;color:#1a2fd0;font:700 18px 'Comix';text-decoration:underline;text-align:center;line-height:46px;white-space:nowrap">simo_lboss_2006@…</div>${img("", "frame-tiny.png", 1889, 700, 246, 101)}${img("", "lamp.png", 1952, 668, 120, 41)}
  ${label("l2", 1892, 822, 240, 64, [["Adresse e-mail.", 21.5, 1], ["Époque lycée.", 21.5]], "padding:0 14px;border-width:0 1px 1.3px 0")}
  ${img("", "radiator.png", 2580, 1228, 540, 350)}
  <div class="abs" style="left:3064px;top:214px">${eye("hygro")}</div><div class="abs" style="left:3816px;top:226px">${alarm("alarm")}</div>
 </div><div class="abs floor" id="dfloor" style="top:1560px;left:0">${img("", "floor.jpg", -860, 0, 2800, 360)}</div></div>
 ${dep(0, 1.1, 1090, 905, `<div class="abs" style="left:40px;top:770px;width:330px;height:46px;border-radius:50%;background:rgba(18,8,5,.55)"></div>${guardSvg("gd", .92)}`)}
 ${dep(3000, 1.12, 182, 1000, img("", "pedestal.png", 0, 0, 700, 820) + `<div class="abs" style="left:78px;top:96px">${label("l3", 0, 0, 504, 150, [["Depuis 2009.", 66, 1]], "align-items:center;padding:0")}</div>`)}
 ${dep(3000, 1.12, 182, 1000, `<svg width="620" height="600" viewBox="0 -570 620 600" style="top:-570px;overflow:visible">
   <path d="M60 -8C40 -70 90 -86 130 -80H490C530 -86 580 -70 560 -8Z" fill="#1F4A3F"/><path d="M84 -54C200 -76 420 -76 536 -54" stroke="#3D7565" stroke-width="8" fill="none"/><path d="M60 -8H560" stroke="#C79A3E" stroke-width="9"/><circle cx="62" cy="-10" r="13" fill="#C79A3E"/><circle cx="558" cy="-10" r="13" fill="#8A6322"/></svg>
   <div class="abs" id="permis" style="left:46px;top:-262px;width:528px;height:186px"><div class="abs" style="left:10px;top:10px;width:528px;height:186px;background:rgba(20,8,6,.45)"></div><div class="abs" style="left:0;top:0;width:528px;height:186px;background:#F3EBCB;clip-path:polygon(0 3%,9% 0,24% 4%,41% 0,60% 3%,78% 0,100% 4%,99% 40%,100% 97%,82% 100%,61% 96%,40% 100%,22% 97%,0 100%,1% 52%)"><div class="abs" style="left:18px;top:42px;width:492px;height:104px;background:#7CF0DF;border:5px double #e010b0;color:#E84F00;font:700 47px/90px 'Comix';text-align:center;text-decoration:underline;white-space:nowrap">Permis B (en cours)</div></div></div>
   <svg width="640" height="600" viewBox="0 -570 640 600" style="top:-570px;overflow:visible"><path d="M10 -430H610V0H10Z" fill="#dfeee8" opacity=".10"/><path d="M610 -430L640 -448V-14L610 0Z" fill="#dfeee8" opacity=".16"/><path d="M10 -430L42 -448H640L610 -430Z" fill="#fff" opacity=".30"/><path d="M70 -430H200L10 -60V-300ZM250 -430H290L74 -10H34Z" fill="#fff" opacity=".13"/><path d="M10 0V-430H610V0M610 -430L640 -448V-14" stroke="#fff" stroke-width="5" fill="none" opacity=".65"/><path d="M0 -14H620V4H0Z" fill="#C79A3E"/><path d="M0 -14H620V-9H0Z" fill="#F3D88C"/></svg>`)}
 ${ropes(0, 7, 0)}
 <div id="crowd" class="track">${crowd.slice(0, 5).map(([v, x, y, s], i) => `<div class="abs" id="cw${i}" style="left:${x}px;top:${y}px">${img("", `crowd-${v}.png`, 0, 0, 440 * s, 1078 * s)}</div>`).join("")}
  <div class="abs" id="cp1" style="left:0;top:0">${cphone(118, 905, -8)}</div><div class="abs" id="cp2" style="left:0;top:0">${cphone(846, 885, 7)}</div>
  ${crowd.slice(5).map(([v, x, y, s], i) => `<div class="abs" id="cw${i + 5}" style="left:${x}px;top:${y}px">${img("", `crowd-${v}.png`, 0, 0, 440 * s, 1078 * s)}</div>`).join("")}</div>
 ${dep(0, 1.9, 0, 0, `<div class="abs" id="nl" style="left:-300px;top:1430px">${img("", "near-left.png", 0, 0, 720, 1886)}</div>
  <div class="abs" id="shoot" style="left:0;top:0"><svg width="1080" height="1920" viewBox="0 0 1080 1920"><path d="M790 1960C700 1900 640 1800 600 1690L664 1660C720 1750 800 1810 880 1840Z" fill="#22332c"/></svg>
   <div class="abs" style="left:500px;top:1424px;width:196px;height:366px;border-radius:26px;background:#0b0a0c;transform:rotate(-5deg)"><div class="abs" style="left:11px;top:13px;width:174px;height:340px;border-radius:14px;overflow:hidden;background:#631a25">${img("", "frame-big.png", 8, 58, 158, 191)}${img("", "old-cv.jpg", 27, 77, 119, 153)}<div class="abs" style="left:67px;top:282px;width:40px;height:40px;border-radius:50%;background:#fff;border:5px solid #b9b2ad"></div></div></div>
   <svg width="1080" height="1920" viewBox="0 0 1080 1920"><g fill="#8a5a41"><rect x="664" y="1640" width="52" height="24" rx="12" transform="rotate(-8 664 1640)"/><rect x="662" y="1670" width="56" height="24" rx="12" transform="rotate(-8 662 1670)"/><rect x="664" y="1700" width="54" height="24" rx="12" transform="rotate(-8 664 1700)"/></g></svg></div>
  <div class="abs" id="nb" style="left:545px;top:1395px">${img("", "near-body.png", 0, 0, 720, 1886)}<div class="abs" id="nh" style="left:0;top:0;transform-origin:360px 400px">${img("", "near-head.png", 0, 0, 720, 1886)}</div></div>`)}
 <div class="abs" id="flash" style="inset:0;background:#fff;opacity:0"></div>
 <div class="abs" id="pa" style="left:0;top:760px">${img("", "pass-a.png", 0, 0, 1150, 3056)}</div><div class="abs" id="pb" style="left:0;top:700px">${img("", "pass-b.png", 0, 0, 1150, 3056)}</div>
</div>

<div id="s-night" class="scene clip" data-start="${A1}" data-duration="${N1 - A1}" data-track-index="2">
 ${img("", "wall-night.jpg", 0, 0, 1080, 1570)}<div class="abs" style="left:0;top:1560px;width:1080px;height:360px;overflow:hidden">${img("", "floor.jpg", -860, 0, 2800, 360)}<div class="abs" style="inset:0;background:rgba(12,9,30,.62)"></div></div>
 <div class="abs" style="left:144px;top:234px;width:512px;height:656px;background:#3a141b"><div class="abs" style="inset:0;overflow:hidden">${img("", "wall-morning.jpg", -154, -236, 2128, 1256)}<div class="abs" style="inset:0;background:rgba(28,8,30,.42)"></div></div><div class="abs" style="left:0;top:0;width:512px;height:20px;background:rgba(20,5,8,.6)"></div></div>
 ${img("n-cv", "old-cv.jpg", 144, 234, 512, 656)}${img("", "frame-big.png", 60, 150, 680, 824)}${img("", "lamp.png", 256, 62, 288, 99)}
 <div class="abs" style="left:846px;top:226px">${alarm("alarm2")}</div>
 <div class="abs" style="left:712px;top:985px">${guardSvg("gn", .84)}</div>
 <div class="abs" style="left:0;top:0;width:1080px;height:1920px;background:radial-gradient(ellipse 620px 900px at 400px 560px,rgba(10,8,34,0) 40%,rgba(10,8,34,.52) 100%)"></div>
 <div id="k" class="abs" style="left:112px;top:660px"><div id="kb" class="abs" style="left:0;top:0">
   <svg id="k-back" width="580" height="1450" viewBox="0 0 400 1000" style="overflow:visible;left:0;top:0">${P.khalidBack}</svg>
   <div id="k-front" class="abs" style="left:0;top:0"><svg width="580" height="1450" viewBox="0 0 400 1000" style="overflow:visible;left:0;top:0">${P.khalidFront("kf")}</svg>
   <div class="abs" style="left:0;top:0;transform:scale(1.45);transform-origin:0 0">${holdCV.replaceAll("<img", '<img class="q"')}</div></div></div></div>
 ${img("", "rope.png", -92, 1716, 772, 229)}${img("", "rope.png", 668, 1716, 772, 229)}${img("", "post.png", 588, 1666, 176, 528)}
 <div id="red1" class="red"></div>
</div>

<div id="s-guard" class="scene clip" data-start="${N1}" data-duration="${+(G1 - N1).toFixed(2)}" data-track-index="3">
 <div class="abs" style="left:-1500px;top:-900px;width:3240px;height:4710px">${img("", "wall-night.jpg", 0, 0, 3240, 4710)}</div>
 <div class="abs" style="left:-215px;top:250px"><svg width="1512" height="3168" viewBox="0 0 420 880" style="overflow:visible">${P.guard("gc")}</svg></div>
 <div class="abs" style="inset:0;background:linear-gradient(100deg,rgba(255,196,120,.10),rgba(8,8,36,.05) 45%,rgba(8,8,36,.55))"></div>
 <div id="red2" class="red"></div>
</div>

<div id="s-phone" class="scene clip" data-start="${G1}" data-duration="${+(B1 - G1).toFixed(2)}" data-track-index="4">
 ${img("", "bench.jpg", 0, 0, 1080, 1920)}
 <div id="phone"><div id="screen">${img("scr1", "new-start-choice.png", 0, 0, 936, 2026)}<div id="press" class="abs" style="left:38px;top:564px;width:860px;height:214px;background:rgba(0,0,0,.10)"></div>${img("scr2", "new-import.png", 0, 0, 936, 2026)}</div></div>
 <div id="slot" class="abs" style="left:112px;top:1290px;width:800px;height:16px;border-radius:8px;background:#1c1c1e"></div>
 <div class="slotclip"><div id="oldp" class="abs" style="left:182px;top:0;width:660px;height:846px">${img("", "old-cv.jpg", 0, 0, 660, 846)}</div>
  <div id="newp" class="abs" style="left:112px;top:0;width:800px;height:1132px">${img("", "musee.png", 0, 0, 800, 1132)}</div></div>
 <div id="newf" class="abs" style="left:44px;top:330px;width:936px;height:1324px;box-shadow:0 14px 0 0 rgba(6,16,12,.28)">${img("", "musee.png", 0, 0, 936, 1324)}</div>
 <div id="fing" class="abs" style="left:0;top:0">${finger}</div>
 ${label("l5", 92, 180, 840, 122, [["Un CV, ça se met à jour.", 63, 1]], "align-items:center;padding:0;box-shadow:8px 10px 0 0 rgba(6,16,12,.5)")}
</div>

<div id="s-morn" class="scene clip" data-start="${B1}" data-duration="${+(D - B1).toFixed(2)}" data-track-index="5">
 <div class="track" id="mtrack">
  ${img("", "wall-morning.jpg", 0, 0, 2660, 1570)}${img("", "frame-big.png", 87, 190, 850, 1030)}${img("", "lamp.png", 332, 84, 360, 124)}
  <svg style="left:500px;top:318px;overflow:visible" width="30" height="50" viewBox="0 0 30 50"><path d="M15 8L24 42" stroke="#4a1a20" stroke-width="6"/><circle cx="13" cy="10" r="7" fill="#e8dcc0"/><circle cx="15" cy="12" r="5" fill="#8c8068"/></svg>
  ${label("l6", 152, 1236, 720, 162, [["Sorti chercher", 62, 1], ["du travail.", 62, 1]], "line-height:1.16")}
  ${img("", "radiator.png", 1500, 1262, 486, 315)}
  <svg style="left:1560px;top:60px;overflow:visible" width="906" height="220" viewBox="0 0 906 220"><path d="M90 10L60 176M816 10L846 176" stroke="#8A6322" stroke-width="7"/><rect x="0" y="168" width="906" height="26" rx="12" fill="#8A6322"/><rect x="0" y="170" width="906" height="9" rx="4" fill="#F3D88C"/><circle cx="0" cy="181" r="22" fill="#C79A3E"/><circle cx="906" cy="181" r="22" fill="#8A6322"/></svg>
  ${img("", "banner.png", 1580, 236, 866, 650)}
  <svg id="logo" style="left:1652px;top:300px;overflow:visible" width="722" height="144" viewBox="0 -1.34 516.26 102.89" role="img" aria-label="Zeta CV"><g fill="#7A1F2B">${bars.map((b, i) => `<path id="bar${i}" d="${b}"/>`).join("")}<path id="word" d="${rest}"/></g></svg>
  <div class="abs" style="left:1580px;top:520px;width:866px;text-align:center;font:700 98px/118px 'Geo';color:#2a1a14">Un CV adapté<br>à chaque offre</div>
  <div class="abs" id="brass" style="left:1722px;top:930px;width:582px;height:146px;background:linear-gradient(172deg,#F0D68E 0,#D1A64C 34%,#C2933A 58%,#E2BE6B 78%,#9A6F28 100%);border:5px solid #7d5519;border-top-color:#FBEBBB;border-left-color:#F0D68E;font:700 72px/132px 'Geo';text-align:center;color:#3a210a;text-shadow:0 2px 0 #f6e2a8">Créer mon CV<i class="sc" style="left:12px;top:12px"></i><i class="sc" style="right:12px;top:12px"></i><i class="sc" style="left:12px;bottom:12px"></i><i class="sc" style="right:12px;bottom:12px"></i></div>
  ${label("l7", 1812, 1118, 402, 104, [["Lien en bio", 62, 1]], "align-items:center;padding:0")}
  <svg style="left:2476px;top:0;overflow:visible" width="184" height="1570" viewBox="0 0 184 1570"><path d="M40 330H200V1562H40Z" fill="#FFE9BE"/><path d="M40 330H200V470H40ZM40 330V1562H70V330Z" fill="#E9BE7C"/><path d="M10 296H200V336H46V1562H10Z" fill="#4a1a1c"/><path d="M10 296H200V306H20V1562H10Z" fill="#8a3a3a"/><rect x="26" y="196" width="190" height="86" rx="6" fill="#1F6B45"/><path d="M58 262l14-22 14 8 14 16M72 240l12-22 18 10 12-4M84 218l-16 2-8 12" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="96" cy="208" r="9" fill="#fff"/></svg>
 </div>
 <div class="abs floor" id="mfloor" style="top:1560px;left:0">${img("", "floor.jpg", -860, 0, 2800, 360)}</div><div class="abs floor" id="msun" style="top:1560px;left:0"><svg style="left:0;top:0;overflow:visible" width="10" height="10"><path d="M1130 60L1290 60L1420 300L1210 300ZM1320 60L1480 60L1690 300L1470 300ZM2560 10H2700L4100 360H3500Z" fill="#FFD79A" opacity=".30"/></svg></div>
 ${dep(0, 1.1, 1090, 905, `<div class="abs" style="left:40px;top:770px;width:330px;height:46px;border-radius:50%;background:rgba(18,8,5,.55)"></div>${guardSvg("gm", .92)}`)}
 ${ropes(0, 4, 0)}
 ${dep(0, 1.9, 0, 0, `<div class="abs" id="ml" style="left:-230px;top:1420px">${img("", "near-left.png", 0, 0, 720, 1886)}</div><div class="abs" id="mb" style="left:545px;top:1405px">${img("", "near-body.png", 0, 0, 720, 1886)}<div class="abs" id="mh" style="left:0;top:0;transform-origin:360px 400px">${img("", "near-head.png", 0, 0, 720, 1886)}</div></div>`)}
</div>
${audio}
</div>
<style>.sc{position:absolute;width:20px;height:20px;border-radius:50%;background:linear-gradient(135deg,#FFF0BD 0 40%,#6a4614 46% 54%,#C79A3E 60%)}img.q{position:absolute}</style>
<script>
const $=(s)=>document.querySelector(s),$$=(s)=>[...document.querySelectorAll(s)];
const cam={x:0,z:1},mc={x:0};
const deps=(root)=>$$(root+" .dep").map((e)=>({e,s:+e.dataset.s,k:+e.dataset.k,x:+e.dataset.x,y:+e.dataset.y}));
const dD=deps("#s-day"),dM=deps("#s-morn");
const put=(l,c,z)=>l.forEach((o)=>{const f=1+(z-1)*o.k,x=512+(o.x-512-(c-o.s)*o.k)*f,y=800+(o.y-800)*f;o.e.style.transform="translate("+x.toFixed(2)+"px,"+y.toFixed(2)+"px) scale("+f.toFixed(4)+")";});
const PER=16*44*Math.SQRT2;
const floor=(e,c)=>{c-=Math.round(c/PER)*PER;e.style.transform="matrix(1,0,"+(-c/580).toFixed(5)+",1,"+(-c).toFixed(2)+",0)";};
function draw(){
  $("#dz").style.transform="scale("+cam.z.toFixed(4)+")";
  $("#dtrack").style.transform="translate("+(-cam.x).toFixed(2)+"px,0px)";
  floor($("#dfloor"),cam.x);put(dD,cam.x,cam.z);
  const f=1+(cam.z-1)*.72;$("#crowd").style.transform="translate("+(512*(1-f)-(cam.x-1500)*1.55*f).toFixed(2)+"px,"+(800*(1-f)).toFixed(2)+"px) scale("+f.toFixed(4)+")";
  $("#mtrack").style.transform="translate("+(-mc.x).toFixed(2)+"px,0px)";floor($("#mfloor"),mc.x);$("#msun").style.transform="matrix(1,0,"+(-mc.x/580).toFixed(5)+",1,"+(-mc.x).toFixed(2)+",0)";put(dM,mc.x,1);
}
$("#crowd").style.transformOrigin="0 0";$$(".dep").forEach((e)=>e.style.transformOrigin="0 0");
const tl=gsap.timeline({paused:true,onUpdate:draw});
const set=(t,s,v)=>tl.set(s,v,t);
// day: the walk
tl.fromTo(cam,{x:0},{x:1500,duration:1.35,ease:"power2.inOut"},3.2).to(cam,{x:3000,duration:1.15,ease:"power2.inOut"},7.45)
  .fromTo(cam,{z:1},{z:3,duration:.6,ease:"power3.inOut"},4.95).to(cam,{z:1,duration:.75,ease:"power2.inOut"},7.3);
tl.fromTo("#nh",{rotation:0},{rotation:-13,duration:.45,ease:"back.out(1.6)"},.45).to("#nh",{rotation:-4,duration:.3,ease:"power2.out"},1.35).to("#nh",{rotation:11,duration:.5,ease:"back.out(1.5)"},2.3);
tl.fromTo("#shoot",{x:60,y:560},{x:0,y:0,duration:.42,ease:"back.out(1.3)"},1.05).to("#shoot",{x:50,y:560,duration:.3,ease:"power2.in"},2.5);
tl.fromTo("#flash",{opacity:0},{opacity:.4,duration:.03,ease:"none"},1.77).to("#flash",{opacity:0,duration:.2,ease:"power2.out"},1.83);
tl.fromTo("#nl",{x:0,rotation:0},{x:26,rotation:1.5,duration:1.1,ease:"sine.inOut"},.7);
tl.fromTo("#pa",{x:1300},{x:-1500,duration:1.0,ease:"none"},3.1).fromTo("#pb",{x:-1500},{x:1300,duration:.95,ease:"none"},7.55);
[0,1,2,3,4,5,6,7,8].forEach((i)=>{const t=4.2+(i*.37)%1.1;tl.fromTo("#cw"+i,{x:0,y:0},{x:(i%2?-1:1)*(8+i%3*5),y:-10-(i%4)*7,duration:.28,ease:"back.out(2)"},t).to("#cw"+i,{y:0,duration:.35,ease:"sine.inOut"},t+.5);});
tl.fromTo("#cp1",{y:160},{y:0,duration:.35,ease:"back.out(1.6)"},4.05).fromTo("#cp2",{y:170},{y:0,duration:.35,ease:"back.out(1.6)"},4.3);
const sleep=(p,t0,t1)=>{for(let t=t0,i=0;t<t1-.05;t+=.95,i++){const d=Math.min(.95,t1-t);tl.fromTo("#"+p+"-nod",{rotation:i%2?9:4,svgOrigin:"186 262"},{rotation:i%2?4:9,svgOrigin:"186 262",duration:d,ease:"sine.inOut"},t).fromTo("#"+p+"-chest",{scaleY:i%2?1.025:1,svgOrigin:"206 560"},{scaleY:i%2?1:1.025,svgOrigin:"206 560",duration:d,ease:"sine.inOut"},t);}};
sleep("gd",0,5);sleep("gn",${A1},${N1});sleep("gm",${B1},24);
const blink=(sel,t0,t1,p)=>{for(let t=t0,i=0;t<t1-.01;t+=p,i++)tl.set(sel,{opacity:i%2?0:1},+t.toFixed(3));};
tl.set("#alarm .on",{opacity:0},0);blink("#alarm .on",.4,${A1},.4);
tl.fromTo("#needle",{rotation:-8,svgOrigin:"116 116"},{rotation:-8,svgOrigin:"116 116",duration:.01},0);
[[8.95,4],[9.55,-3],[10.15,9]].forEach(([t,r])=>tl.to("#needle",{rotation:r,svgOrigin:"116 116",duration:.1,ease:"back.out(3)"},t));
// night: the theft
tl.set("#k-back",{opacity:0},0).set("#k-front",{opacity:1},0).set("#k-hold",{opacity:0},0).set("#red1",{opacity:0},0).set("#red2",{opacity:0},0).set("#alarm2 .on",{opacity:0},0);
tl.fromTo("#k",{x:-820},{x:0,duration:.6,ease:"none"},${A1}+.05);
[0,1,2,3].forEach((i)=>tl.fromTo("#kb",{y:0,rotation:i%2?1.6:-1.6},{y:-24,rotation:0,duration:.075,ease:"sine.out"},${A1}+.05+i*.15).to("#kb",{y:0,rotation:i%2?-1.6:1.6,duration:.075,ease:"sine.in"},${A1}+.125+i*.15));
tl.set("#kb",{rotation:0,y:0},${A1}+.66);
tl.fromTo("#kf-head",{x:0,rotation:0,svgOrigin:"200 290"},{x:-16,rotation:-5,svgOrigin:"200 290",duration:.12,ease:"power2.out"},11.58).to("#kf-head",{x:16,rotation:5,svgOrigin:"200 290",duration:.14,ease:"power2.inOut"},11.86).to("#kf-head",{x:0,rotation:0,svgOrigin:"200 290",duration:.06},12.12);
tl.fromTo("#kf-eyes",{x:0,y:0},{x:-7,y:0,duration:.07},11.52).to("#kf-eyes",{x:7,duration:.09},11.82).to("#kf-eyes",{x:0,duration:.05},12.1);
set(12.17,"#k-front",{opacity:0});set(12.17,"#k-back",{opacity:1});
tl.fromTo("#kb",{y:14},{y:0,duration:.12,ease:"back.out(2)",immediateRender:false},12.17);
tl.fromTo("#n-cv",{x:0,y:0,rotation:0},{y:-34,rotation:-2,duration:.14,ease:"power2.out"},12.36).to("#n-cv",{y:70,rotation:3,duration:.16,ease:"power2.in"},12.52);
tl.fromTo("#k-back",{y:0},{y:-22,duration:.14,ease:"power2.out",immediateRender:false},12.36).to("#k-back",{y:20,duration:.16,ease:"power2.in"},12.52);
set(12.68,"#n-cv",{opacity:0});set(12.68,"#k-back",{opacity:0});set(12.68,"#k-front",{opacity:1});set(12.68,"#k-hold",{opacity:1});
tl.fromTo("#kb",{y:-20,rotation:-1.5},{y:0,rotation:0,duration:.14,ease:"back.out(2.4)",immediateRender:false},12.68);
tl.to("#kf-wl,#kf-wr",{attr:{ry:17},duration:.05},12.82).to("#kf-brows",{y:-13,duration:.06},12.82).to("#kf-eyes",{x:8,y:0,duration:.05},12.86);
[["#alarm2 .on",1],["#red1",.75]].forEach(([s,o])=>{for(let i=0;i<2;i++){tl.set(s,{opacity:o},12.8+i*.27);tl.set(s,{opacity:0},12.94+i*.27);}});
[0,1,2].forEach((i)=>{tl.set("#red2",{opacity:.7},${N1}+.09+i*.27);tl.set("#red2",{opacity:0},${N1}+.22+i*.27);});
// the guard opens one eye
tl.fromTo("#gc-nod",{rotation:8,svgOrigin:"186 262"},{rotation:8,svgOrigin:"186 262",duration:.01},${N1});
tl.fromTo("#gc-lid",{scaleY:1,svgOrigin:"152 143"},{scaleY:.16,svgOrigin:"152 143",duration:.1,ease:"power2.out"},13.42).to("#gc-lid",{scaleY:1,duration:.2,svgOrigin:"152 143",ease:"power2.inOut"},14.2);
tl.fromTo("#gc-brow",{y:0},{y:-9,duration:.12,ease:"back.out(2)"},13.42).to("#gc-brow",{y:0,duration:.2},14.2);
tl.fromTo("#gc-pupil",{x:3},{x:-8,duration:.1,ease:"power3.out"},13.68);
// the phone
tl.fromTo("#fing",{x:900,y:1700},{x:552,y:968,duration:.4,ease:"power2.out"},14.85).to("#fing",{x:540,y:950,duration:.06},15.28).to("#fing",{x:900,y:1900,duration:.3,ease:"power2.in"},15.44);
tl.set("#press",{opacity:0},0).set("#press",{opacity:1},15.34).set("#press",{opacity:0},15.48).set("#scr2",{opacity:0},0).set("#scr2",{opacity:1},15.46);
tl.fromTo("#slot",{scaleX:0},{scaleX:1,duration:.12,ease:"power3.out"},16.1).to("#slot",{scaleX:0,duration:.1,ease:"power2.in"},17.5);
tl.fromTo("#oldp",{y:-900,rotation:-7},{y:690,rotation:0,duration:.42,ease:"power2.out"},15.86).to("#oldp",{y:852,duration:.1,ease:"none"},16.28).to("#oldp",{y:1720,duration:.42,ease:"power1.in"},16.38);
tl.fromTo("#newp",{y:1720},{y:566,duration:.5,ease:"power2.out"},16.98);
tl.set("#newf",{opacity:0},0).set("#newf",{opacity:1},17.5).set("#newp",{opacity:1},0).set("#newp",{opacity:0},17.5);
tl.fromTo("#newf",{y:-164,scale:.855,rotation:0,transformOrigin:"50% 0%"},{y:-190,scale:.93,rotation:-2.2,duration:.08,ease:"power1.out",immediateRender:false},17.5).to("#newf",{y:0,scale:1,rotation:0,duration:.12,ease:"power2.in"},17.58);
// morning
tl.fromTo("#mh",{rotation:0},{rotation:-15,duration:.4,ease:"back.out(1.6)"},20.0).to("#mh",{rotation:12,duration:.45,ease:"back.out(1.5)"},21.05);
tl.fromTo("#ml",{x:0,rotation:0},{x:34,rotation:2,duration:.8,ease:"sine.inOut"},20.4);
tl.fromTo(mc,{x:0},{x:1500,duration:1.2,ease:"power2.inOut"},21.75);
const mid=${JSON.stringify(mid)},ang=[-7,9,-12,8,-6];
mid.forEach((m,i)=>{const o=m[0]+" "+m[1];tl.fromTo("#bar"+i,{rotation:ang[i],svgOrigin:o},{rotation:0,svgOrigin:o,duration:.13,ease:"back.out(2.2)"},22.92+i*.13);});
tl.fromTo("#word",{clipPath:"inset(-5% 100% -5% 0%)"},{clipPath:"inset(-5% 0% -5% 0%)",duration:.3,ease:"power1.inOut"},23.5);
tl.to({},{duration:.01},${D - .01});
window.__timelines=window.__timelines||{};window.__timelines["main"]=tl;draw();
</script></body></html>`;
fs.writeFileSync("index.html", html.replace("#cbbf a5", "#cbbfa5"));
