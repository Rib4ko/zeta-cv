// writes index.html
import { readFileSync, writeFileSync } from "node:fs";
import { SPOTS } from "./spots.mjs";
import { M } from "./time.mjs";
const D = M(25);
const logo = readFileSync("../_shared/logo/zeta-cv-logo.svg", "utf8").match(/ d="([^"]+)"/)[1];
const subs = logo.split(/(?=M)/); const bars = subs.slice(0, 5), rest = subs.slice(5).join("");
const card = (id, src, w, back) => `<div class="card" id="${id}"><i class="sh" style="width:${w}px;height:${w * 1.53}px;left:${-w / 2}px;top:${-w * .765}px;border-radius:${w * .048}px"></i><img src="assets/art/${src}.png" style="width:${w}px;height:${w * 1.53}px;left:${-w / 2}px;top:${-w * .765}px" alt="">${back ? `<img class="bk" src="assets/art/back-small.png" style="width:${w}px;height:${w * 1.53}px;left:${-w / 2}px;top:${-w * .765}px" alt="">` : ""}</div>`;
const TIP = { "you-flat": [-28, -486], "you-point": [-84, -472], "him-flat": [-28, -486], "him-point": [-84, -472], "him-curl": [-84, -346] };
const hand = (id, src, s) => { const [ax, ay] = TIP[src], st = `left:${-(280 + ax) * s}px;top:${-(500 + ay) * s}px;width:${560 * s}px;height:${1660 * s}px`; return `<div class="hand" id="${id}"><img class="hsh" src="assets/art/${src}-sh.png" style="${st}" alt=""><img src="assets/art/${src}.png" style="${st}" alt=""></div>`; };
const say = (id, a, b, html, st) => `<div class="clip" id="${id}" data-start="${M(a).toFixed(2)}" data-duration="${(M(b) - M(a)).toFixed(2)}" data-track-index="20"><div class="say" id="${id}-t" style="${st}">${html}</div></div>`;
const u = 1180 / 834; // close-up offer
const close = (id, n, ic, cvl, cvt, ul) => `<div class="full close" id="${id}"><img class="ctable" src="assets/art/table.jpg" alt="">
 <img class="ccv" src="assets/art/cv-${n}.png" style="left:${cvl}px;top:${cvt}px" alt=""><i class="ul" id="${id}-ul" style="left:${ul[0]}px;top:938px;width:${ul[1]}px"></i>
 <div class="coffer" id="${id}-of"><i class="csh"></i><img src="assets/art/offer-${n}-bare.png" alt="">${SPOTS[n].map(([x, y, s], i) => `<img class="ic" id="${id}-i${i}" src="assets/art/icon-${ic}.png" style="left:${(x - 150 * s) * u}px;top:${(y - 150 * s) * u}px;width:${300 * s * u}px" alt="">`).join("")}</div>
 <div class="fly" id="${id}-fly"><img src="assets/art/icon-${ic}.png" alt=""></div><div class="cl-hand">${hand(id + "-h", "you-flat", 2.3)}</div></div>`;
const seeds = 40;
const audio = (id, src, at, dur, vol, tr, extra = "") => `<audio id="${id}" src="assets/${src}" data-start="${(at[0] === "F" ? +at.slice(1) : M(+at)).toFixed(3)}" data-duration="${dur}" data-volume="${vol}" data-track-index="${tr}" ${extra}></audio>`;
const slap = (id, at, v, r = 1) => audio(id, "sfx/card-slap-hard.wav", at, (.16 / r).toFixed(3), v, 11, `data-playback-rate="${r}"`);
const place = (id, at, v, r = 1, tr = 12) => audio(id, "sfx/card-place.wav", at, (.12 / r).toFixed(3), v, tr, `data-playback-rate="${r}"`);
const html = `<!doctype html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, height=1920">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
@font-face{font-family:"Elephant";src:url("assets/fonts/Elephant.ttf")}
@font-face{font-family:"Inter";font-weight:700;src:url("assets/fonts/Inter-Bold.ttf")}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#B5452F}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;background:#B5452F;font-family:"Elephant",serif;color:#1d1614}
.full{position:absolute;inset:0;overflow:hidden}
#cam{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0}
#cam>*,#cam .card>*,#cam .hand>*{position:absolute}
#table{left:-500px;top:-200px;width:1800px;height:2400px}
.card,.hand,.prop{position:absolute;left:0;top:0;width:0;height:0}
.prop>*{position:absolute}
.sh{display:block;background:#6f2417}
.psh{display:block;border-radius:50%;background:#6f2417}
.say{position:absolute;white-space:nowrap;color:#FBF3DF;-webkit-text-stroke:20px #1d1614;paint-order:stroke fill;text-shadow:7px 9px 0 #1d1614;line-height:1.12}
.y{color:#F2B632}
#phone .ph{left:-352px;top:-722px;width:704px;height:1444px;border-radius:78px;background:#1d1614;border:6px solid #1d1614;outline:5px solid #6d6a66;outline-offset:-14px}
#phone .psd{left:-352px;top:-722px;width:704px;height:1444px;border-radius:78px;background:#6f2417}
#phone .scr{left:-320px;top:-692px;width:640px;height:1385px;border-radius:50px;overflow:hidden}
#phone .scr img{display:block;width:640px;height:1385px}
#scroll{position:absolute;left:0;top:0;width:640px;height:1920px}#scroll .j2{position:absolute;left:0;top:536.6px}.j1{position:absolute;left:0;top:0;width:640px;height:1200px;overflow:hidden}
#rowp{position:absolute;left:26px;top:1216px;width:588px;height:181px;border-radius:0 0 22px 22px;background:#1d1614}
#bar{position:absolute;left:0;top:1262px;width:640px;height:123px;overflow:hidden}#bar img{margin-top:-1262px}
#press{position:absolute;left:202px;top:1283px;width:412px;height:82px;border-radius:24px;background:#00305e}
.close .ctable{position:absolute;left:-900px;top:-300px;width:2700px;height:3600px}
.ccv{position:absolute;width:2293px;height:3508px}
.ul{position:absolute;display:block;height:24px;background:#F2B632;mix-blend-mode:multiply;border-radius:5px 9px 4px 11px;transform-origin:0 50%}
.coffer{position:absolute;left:-90px;top:-1168px;width:1180px;height:1805px}
.coffer>*{position:absolute}
.coffer>img:not(.ic){width:1180px;height:1805px;left:0;top:0}
.csh{left:14px;top:18px;width:1180px;height:1805px;border-radius:57px;background:#1d1614;opacity:.5}
.fly{position:absolute;left:0;top:0;width:0;height:0}
.fly img{position:absolute;left:-200px;top:-200px;width:400px;height:400px}
.cl-hand{position:absolute;left:830px;top:1440px;transform:rotate(-12deg)}.cl-hand img{position:absolute}.cl-hand .hsh{margin:22px 0 0 20px}
.rip{display:block;left:-98px;top:-98px;width:196px;height:196px;border-radius:50%;border:7px solid #F6DF9E}
.ml{position:absolute;top:566px}
.seed{position:absolute;left:-26px;top:-35px;width:52px}
#back{position:absolute;left:540px;top:960px;width:0;height:0}
#back .bimg{position:absolute;left:-600px;top:-1020px;width:1200px;height:2040px}
#label{position:absolute;left:-540px;top:-960px;width:1080px;height:1920px}
#logo{position:absolute;left:180px;top:372px;width:720px;height:143.5px;overflow:visible}
#tag{position:absolute;left:0;width:1080px;top:600px;text-align:center;font-size:118px;line-height:1.12}
#btn{position:absolute;left:210px;top:930px;width:660px;height:158px;border-radius:26px;background:#D4322C;border:9px solid #1d1614;box-shadow:9px 11px 0 #1d1614;color:#FBF3DF;font-size:72px;line-height:134px;text-align:center}
#lien{position:absolute;left:0;width:1080px;top:1168px;text-align:center;font-family:"Inter";font-weight:700;font-size:58px}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920">
<div class="clip full" id="world" data-start="0" data-duration="${D}" data-track-index="1"><div id="cam" data-layout-allow-overflow>
 <img id="table" src="assets/art/table.jpg" alt="">
 <div class="say" id="t1" style="left:70px;top:158px;font-size:134px;line-height:1.02;word-spacing:.12em">Nefs lwerqa<br>lkolchi?</div>
 <div class="prop" id="saucer"><i class="psh" style="left:-196px;top:-188px;width:420px;height:420px"></i><img src="assets/art/saucer.png" style="left:-240px;top:-240px;width:480px" alt=""></div>
 ${card("o5", "offer-5", 400)}${card("o7", "offer-7", 400)}${card("o3", "offer-3", 400)}
 ${card("same", "cv-0", 500, true)}
 ${card("c7", "cv-7", 500)}${card("c5", "cv-5", 500)}${card("c3", "cv-3", 500)}
 <div class="prop" id="phone"><i class="psd"></i><i class="ph"></i><div class="scr"><div id="scroll"><img class="j2" src="assets/app/hicham-job-2.png" alt=""><div class="j1"><img src="assets/app/hicham-job.png" alt=""></div><i id="rowp"></i></div><div id="bar"><img src="assets/app/hicham-job.png" alt=""></div><i id="press"></i></div></div>
 <div class="prop" id="pile">${[0, 1, 2, 3, 4].map((i) => `<img src="assets/art/back-small.png" style="width:300px;left:${-150 - i * 3}px;top:${-230 - i * 6}px" alt="">`).join("")}</div>
 <div class="prop" id="g1"><i class="psh" id="g1s" style="left:-126px;top:-122px;width:290px;height:290px"></i><div class="prop" id="g1b"><img src="assets/art/glass.png" style="left:-170px;top:-170px;width:340px" alt=""><i class="rip" id="g1r0"></i><i class="rip" id="g1r1"></i></div></div>
 <div class="prop" id="g2"><i class="psh" id="g2s" style="left:-126px;top:-122px;width:290px;height:290px"></i><div class="prop" id="g2b"><img src="assets/art/glass.png" style="left:-170px;top:-170px;width:340px" alt=""><i class="rip" id="g2r0"></i><i class="rip" id="g2r1"></i></div></div>
 <div id="seeds">${Array.from({ length: seeds }, (_, i) => `<div class="prop" id="sd${i}"><img class="seed" src="assets/art/seed.png" alt=""></div>`).join("")}</div>
 ${hand("you", "you-flat", 1.35).replace("</div>", ["p", "r", "m", "i"].map((u) => `<img class="up" id="up-${u}" src="assets/art/you-up-${u}.png" style="left:${-252 * 1.35}px;top:${-14 * 1.35}px;width:756px;height:2241px" alt="">`).join("") + "</div>")}${hand("youp", "you-point", 1.5)}
 ${hand("himf", "him-flat", 1.25)}${hand("himp", "him-point", 1.25)}${hand("himc", "him-curl", 1.25)}
</div></div>
<div class="clip full" id="k7" data-start="${M(13.3).toFixed(2)}" data-duration="2.2" data-track-index="2" data-layout-allow-overflow>${close("x7", 7, "key", -55, -568, [186, 752])}</div>
<div class="clip full" id="k5" data-start="${M(16.4).toFixed(2)}" data-duration="1.45" data-track-index="2" data-layout-allow-overflow>${close("x5", 5, "box", -742, -403, [215, 720])}</div>
${say("w1", 3.42, 4.1, "Walo.", "left:110px;top:1130px;font-size:255px;color:#F2B632")}
${say("w2", 4.95, 5.6, "Walo.", "left:180px;top:1130px;font-size:255px;color:#F2B632")}
${say("w3", 6.6, 7.45, "Walo…", "left:160px;top:1140px;font-size:218px;color:#F2B632")}
${say("t3", 7.72, 8.95, "7ett l’offre.", "left:84px;top:190px;font-size:140px;word-spacing:.12em")}
<div class="clip full" id="missa" data-start="${M(19.02).toFixed(2)}" data-duration="1.95" data-track-index="3">${[["M", 62], ["I", 274], ["S", 382], ["S", 532], ["A", 670], ["X", 856]].map(([l, x], i) => `<img class="ml" id="ml${i}" src="assets/art/m-${l}.png" style="left:${x}px;height:${(710 * 1.056).toFixed(0)}px" alt="">`).join("")}</div>
<div class="clip full" id="end" data-start="${M(20.9).toFixed(2)}" data-duration="${(D - M(20.9)).toFixed(2)}" data-track-index="4" data-layout-allow-overflow><div id="back"><img class="bimg" src="assets/art/back-full.png" alt=""><div id="label">
 <svg id="logo" viewBox="0 -1.34 516.26 102.89" role="img" aria-label="Zeta CV"><g fill="#1d1614">${bars.map((b, i) => `<path id="b${i}" d="${b}"/>`).join("")}<path id="lrest" d="${rest}"/></g></svg>
 <div id="tag">Kol offre<br>w werqtha.</div><div id="btn">Créer mon CV</div><div id="lien">Lien en bio</div></div></div></div>
${audio("bgm", "bgm/gnawa-cafe.wav", 0, D, .55, 10, 'data-fade-out="0.6"')}
${slap("s0", .03, .7)}${slap("s1", 2.93, .55, 1.06)}${place("p1", 3.4, .6, 1.2)}${place("s2", 4.36, .55, .92)}${place("p2", 4.6, .5, .85)}${place("s3", 5.8, .55, 1.1)}${place("p3", 6.22, .6, .9)}${slap("p3b", 6.92, .4, .8)}
${place("ph", 7.62, .75, .7)}${audio("clk", "sfx/click-soft.mp3", "F12.01", .36, .5, 13)}${audio("clk0", "sfx/click-soft.mp3", "F11.32", .36, .4, 14, 'data-playback-rate="1.15"')}
${audio("deal", "sfx/card-shuffle.mp3", 10.95, .8, .5, 13, 'data-media-start="0.3" data-fade-out="0.15"')}${place("d1", 11.12, .6, 1)}${place("d2", 11.37, .6, 1.12)}${place("d3", 11.62, .65, .94)}
${slap("a7", 12.62, .7, 1)}${place("k7a", 13.98, .6, 1.3)}${place("sq7", 15.72, .55, 1)}
${slap("a5", 16.22, .7, 1.08)}${place("k5a", 16.82, .65, .75)}${place("sq5", 18.02, .55, 1.1)}
${slap("a3", 18.52, .75, .94)}${slap("mi", 19.08, .9, .8)}${audio("cl1", "sfx/fork-clink.mp3", 19.12, .9, .55, 13)}${audio("cl2", "sfx/fork-clink.mp3", 19.42, .8, .35, 14, 'data-playback-rate="1.15"')}
${slap("fl", 21.2, .6, .9)}${[0, 1, 2, 3, 4].map((i) => place("br" + i, (21.42 + i * .1).toFixed(2), .45, [1, 1.12, .95, 1.2, .88][i], i % 2 ? 12 : 13)).join("")}${place("bt", 22.42, .55, .8)}
</div>
<script>
${"const M = " + M.toString() + ";\n" + readFileSync("motion.js", "utf8")}
</script></body></html>`;
writeFileSync("index.html", html);
