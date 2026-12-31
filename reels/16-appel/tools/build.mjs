// Writes index.html. Run from the reel folder: node tools/build.mjs
import fs from "node:fs";
const box = JSON.parse(fs.readFileSync("tools/boxes.json", "utf8"));
const paths = fs.readFileSync("../_shared/logo/zeta-cv-logo.svg", "utf8").match(/ d="([^"]+)"/)[1];
const subs = paths.match(/M[^M]*/g); const bars = subs.slice(0, 5), rest = subs.slice(5).join("");
const DUR = 41, S = 900 / 390;
const css = (y) => (y * S).toFixed(1);
const jobs = ["Réceptionniste","Conseiller clientèle","Agent de caisse","Assistant administratif","Téléconseiller","Agent d’accueil","Assistant commercial","Agent de réservation","Hôte de caisse","Secrétaire","Chargé de clientèle","Agent de comptoir"];
// When each new CV leaves the typewriter: slow, then faster and faster.
const pops = [21.9, 23.1, 24.0, 24.6, 25.05, 25.35, 25.6, 25.8, 25.95]; for (let t = 26.08; t < 26.98; t += 0.066) pops.push(+t.toFixed(3));
let n = 0; const audio = []; const snd = (f, at, dur, vol, rate) => audio.push(`  <audio id="a${++n}" src="assets/audio/${f}" data-start="${at.toFixed(3)}" data-duration="${dur}" data-volume="${vol}" data-track-index="${20 + (n % 9)}"${rate ? ` data-playback-rate="${rate}"` : ""}></audio>`);
const stamps = [0.35, 0.65, 0.95, 1.2, 1.45, 1.7, 1.9, 2.1, 2.3, 2.5, 2.7, 2.9];
audio.push(`  <audio id="m0" src="assets/audio/oud.wav" data-start="0" data-duration="9" data-volume="0.42" data-track-index="10"></audio>`, `  <audio id="m1" src="assets/audio/beat-1.wav" data-start="9" data-duration="21.6" data-volume="0.6" data-track-index="10"></audio>`, `  <audio id="m2" src="assets/audio/beat-2.wav" data-start="34.2" data-duration="6.8" data-volume="0.6" data-track-index="10"></audio>`);
stamps.forEach((t, i) => snd(i % 2 ? "stamp-2.wav" : "stamp.wav", t, 0.24, 0.42, [1, 0.94, 1.06][i % 3]));
snd("msg-pop.mp3", 4.2, 0.57, 0.5); snd("click-soft.mp3", 10.2, 0.36, 0.5); snd("click-soft.mp3", 11.65, 0.36, 0.5);
[12.05, 13.5, 14.95].forEach((t) => snd("typing.mp3", t, 1.45, 0.4)); snd("stamp.wav", 16.8, 0.28, 0.85, 0.9);
snd("typing.mp3", 19.75, 0.75, 0.35); snd("click-soft.mp3", 21.0, 0.36, 0.5);
[21.7, 23.2, 24.7].forEach((t, i) => snd("typing.mp3", t, i === 2 ? 1.1 : 1.45, 0.35, [1, 1, 1.2][i]));
pops.forEach((t, i) => (i < 9 || i % 2) && snd("card-place.wav", t + 0.24, 0.12, i < 9 ? 0.5 : 0.35, [1, 1.1, 0.93][i % 3]));
snd("phone-vibrate.wav", 31, 1.05, 0.8); snd("phone-vibrate.wav", 32.2, 0.95, 0.8); snd("click-soft.mp3", 33.25, 0.36, 0.5); snd("msg-pop.mp3", 34.2, 0.57, 0.6);
bars.forEach((_, i) => snd("key-press.mp3", 36.7 + i * 0.1, 0.1, 0.4, [1, 1.08, 0.94][i % 3]));

const cap = (id, a, b, html, extra = "") => `  <div id="${id}" class="clip cap" data-start="${a}" data-duration="${(b - a).toFixed(2)}" data-track-index="8" ${extra}><p id="${id}p">${html}</p></div>`;
const chat = (id, a, b, day, cls, reply) => `  <div id="${id}" class="clip chat ${cls}" data-start="${a}" data-duration="${(b - a).toFixed(2)}" data-track-index="6"><div class="who"><span class="ava">M</span><b>Mama</b></div><p class="day">${day}</p><div id="${id}m" class="bub mom">Ewa a weldi,<br>jawbouk ?</div><div id="${id}d" class="bub me dots"><i></i><i></i><i></i></div>${reply}</div>`;
const html = `<!doctype html>
<html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" /><title>Zeta CV · L’appel</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script><script src="assets/karim.js"></script>
<style>
@font-face{font-family:DB;src:url(assets/fonts/DUBAI-BOLD.TTF);font-display:block}
@font-face{font-family:IS;src:url(assets/fonts/Inter-SemiBold.ttf);font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body,#root{width:1080px;height:1920px;overflow:hidden;background:#16203f}#root{position:relative;font-family:DB;color:#1d1420}
.clip{position:absolute}.full{left:0;top:0;width:1080px;height:1920px}
#stage{z-index:1}#sun{background:#f9c795;z-index:0}
.pix{image-rendering:pixelated;display:block}
.cap{left:64px;top:180px;width:900px;z-index:9;line-height:1.08}.cap p{font-size:104px;transform-origin:0 50%}
.night{color:#fff6e6}#c1 p{font-size:122px}#c2{top:330px}#c2 p{font-size:182px;color:#ff6b62;line-height:1}
#sheet1{z-index:2;left:0;top:0;width:1080px;height:1920px;background:#16203f;overflow:hidden}
#paper1{position:absolute;left:60px;top:560px;width:960px;height:1358px;transform-origin:20% 12%}#paper1 img{width:960px;display:block;filter:saturate(.35)}
#mark{position:absolute;left:56px;top:111px;width:198px;height:32px;background:#ffd43b;mix-blend-mode:multiply;transform-origin:0 50%}
#win{z-index:3;left:90px;top:350px;width:900px;height:1080px;border:8px solid #1d1420;border-radius:44px;overflow:hidden;background:#f2f2f7}
#win>div{position:absolute;left:-8px;top:-8px;width:900px}
.scr{position:absolute;left:0;width:900px;display:block}
.bar{position:absolute;left:0;top:909px;width:900px;height:171px;overflow:hidden}.bar img{position:absolute;left:0;top:-${css(770)}px;width:900px}
.press{position:absolute;background:#1c1c1e;opacity:0;border-radius:32px}
.k{position:absolute;left:${css(16)}px;width:${css(358)}px;height:${css(242.2)}px}
#k1w,#k1s{overflow:hidden}#cvw{background:#dcdce1;height:1080px}#cvw img.p{position:absolute;left:50px;top:36px;width:800px}#wipe{position:absolute;left:0;top:0;width:900px;height:1080px;overflow:hidden}#edge{position:absolute;left:0;top:0;width:900px;height:10px;background:#d02f3a}
.world{left:0;width:1080px;border-top:8px solid #1d1420;background:#7d4427;z-index:2}.world canvas{width:1080px;height:731px}
#w2{top:1130px;height:790px}#w3{top:1080px;height:840px}
#pile{z-index:4}#town{position:absolute;left:0;top:1430px;width:1080px;height:492px}
#tag{left:64px;top:176px;width:900px;z-index:9}#tag .no{font-size:64px;color:#97202c;line-height:1.1}#tag .ti{font-size:92px;line-height:1.1;white-space:nowrap}
#many{z-index:9;left:64px;top:560px;width:900px;background:#fff6e6;border:8px solid #1d1420;border-radius:36px;padding:44px 48px 48px;line-height:1.12}#many p{font-size:80px;white-space:nowrap}#many p+p{color:#c02531}
.chat{left:64px;top:300px;width:900px;height:1000px;z-index:6}.who{display:flex;align-items:center;gap:28px;font-size:72px}.ava{width:120px;height:120px;border-radius:60px;background:#d02f3a;color:#fff;display:grid;place-items:center;font-size:70px}
.day{font:44px IS;margin:34px 0 30px}.bub{position:absolute;border:8px solid #1d1420;color:#1d1420;font-size:104px;line-height:1.12;padding:30px 44px 38px;border-radius:52px}
.mom{left:0;top:270px;background:#fff6e6;border-bottom-left-radius:8px;transform-origin:0 100%}.me{right:0;top:610px;background:#bfe6b0;border-bottom-right-radius:8px;transform-origin:100% 100%}
.dots{display:flex;gap:22px;padding:52px 50px}.dots i{width:30px;height:30px;border-radius:15px;background:#1d1420}
.ntc .who,.ntc .day{color:#fff6e6}
#call{z-index:7;left:110px;top:430px;width:860px;height:920px}#phone{position:absolute;inset:0;background:#1d1420;border:8px solid #fff6e6;border-radius:72px;color:#fff6e6;text-align:center;padding-top:70px}
#phone .a{font:46px IS;color:#e8cfae}#phone .h{font-size:112px;line-height:1.15;margin-top:14px}#phone .c{font:50px IS;margin-top:4px;color:#e8cfae}
.rb{position:absolute;top:590px;width:200px;height:200px;border-radius:100px;display:grid;place-items:center}.rb svg{width:104px}#no{left:130px;background:#c4231a}#yes{right:130px;background:#15803d}
#logo{z-index:9;left:64px;top:210px;width:860px;height:172px}#logo svg{width:860px;overflow:visible;display:block}
#next{top:440px}#next p{font-size:112px}
#bio{z-index:9;left:64px;top:738px;width:520px;height:130px}#bio div{background:#c02531;color:#fff;border-radius:65px;height:130px;font-size:76px;line-height:122px;text-align:center}
.pre{position:absolute;left:0;top:0;width:2px;height:2px;opacity:.01;z-index:0}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
  <img class="pre" id="iA" src="assets/cv/avant.png" alt=""><img class="pre" id="iS" src="assets/cv/sheet.jpg" alt=""><img class="pre" id="iM" src="assets/cv/sheet-135.png" alt=""><img class="pre" id="iT" src="assets/cv/sheet-67.png" alt="">${jobs.map((_, i) => `<img class="pre" id="i${i}" src="assets/cv/m${String(i).padStart(3, "0")}.png" alt="">`).join("")}
  <div id="sun" class="clip full" data-start="9" data-duration="${DUR - 9}" data-track-index="0"><canvas id="town" class="pix" width="136" height="62"></canvas></div>
  <canvas id="stage" class="clip full" data-start="0" data-duration="34.2" data-track-index="1" width="1080" height="1920" data-layout-ignore></canvas>
${cap("c1", 0, 3.9, "47 CV envoyés.").replace("clip cap", "clip cap night")}
${cap("c2", 0, 3.9, "0 réponse.")}
${chat("t1", 3.9, 6.6, "Dimanche, 21:14", "ntc", "")}
  <div id="sheet1" class="clip" data-start="6.6" data-duration="2.4" data-track-index="2"><div id="paper1" data-layout-allow-overflow><img src="assets/cv/avant.png" alt=""><div id="mark"></div></div></div>
${cap("c3", 6.6, 9, "Le même CV,<br>pour tout le monde.").replace("clip cap", "clip cap night")}
${cap("c4", 9, 12, "Colle l’offre.")}
${cap("c5", 12, 15.35, "L’IA adapte ton CV.")}
${cap("c6", 15.35, 19.2, "Fait pour l’offre.")}
${cap("c7", 19.2, 21.6, "Prêt à envoyer.")}
  <div id="win" class="clip" data-start="9" data-duration="12.6" data-track-index="3" data-layout-allow-overflow>
    <div id="sOffer" data-layout-allow-overflow><img class="scr" style="top:-${css(112)}px" src="assets/app/job-empty.png" alt=""><img id="full" class="scr" style="top:-${css(112)}px" src="assets/app/job-full.png" alt=""><div class="bar"><img src="assets/app/job-full.png" alt=""><div id="p1" class="press" style="left:${css(box.improve[0])}px;top:${css(box.improve[1] - 770)}px;width:${css(box.improve[2])}px;height:${css(box.improve[3])}px"></div></div></div>
    <div id="sWait" data-layout-allow-overflow><img class="scr" style="top:-${css(248)}px" src="assets/app/wait.png" alt=""><div id="k1w" class="k" style="top:${css(box.waitCanvas[1] - 248)}px;border-radius:42px 42px 0 0"><canvas id="k1" class="pix" width="136" height="92" style="width:100%;height:100%"></canvas></div></div>
    <div id="sScore" data-layout-allow-overflow><img class="scr" style="top:-${css(248)}px" src="assets/app/score-0.png" alt=""><img id="scored" class="scr" style="top:-${css(248)}px" src="assets/app/score-1.png" alt=""><div id="k1s" class="k" style="top:${css(box.scoreCanvas[1] - 248)}px;border-radius:42px 42px 0 0"><canvas id="k1b" class="pix" width="136" height="92" style="width:100%;height:100%"></canvas></div></div>
    <div id="cvw" data-layout-allow-overflow><img class="p" src="assets/cv/avant.png" alt=""><div id="wipe"><img class="p" src="assets/cv/apres.png" alt=""></div><div id="edge"></div><div class="bar"><img src="assets/app/done.png" alt=""><div id="p2" class="press" style="left:${css(box.download[0])}px;top:${css(box.download[1] - 770)}px;width:${css(box.download[2])}px;height:${css(box.download[3])}px"></div></div></div>
  </div>
  <div id="w2" class="clip world" data-start="21.6" data-duration="5.4" data-track-index="2"><canvas id="k2" class="pix" width="136" height="92"></canvas></div>
  <canvas id="pile" class="clip full" data-start="21.6" data-duration="5.4" data-track-index="4" width="1080" height="1920" data-layout-ignore></canvas>
  <div id="tag" class="clip" data-start="21.6" data-duration="5.4" data-track-index="8"><p class="no" id="no1"></p><p class="ti" id="ti1"></p></div>
  <div id="many" class="clip" data-start="27.9" data-duration="2.7" data-track-index="8" style="opacity:1"><p>Des centaines d’offres.</p><p>Un CV pour chacune.</p></div>
${cap("c8", 31.4, 33.6, "Un seul appel suffit.").replace("clip cap", "clip cap night")}
  <div id="call" class="clip" data-start="31.4" data-duration="2.2" data-track-index="7"><div id="phone"><p class="a">Appel entrant</p><p class="h">Hôtel<br>Corniche</p><p class="c">Casablanca</p><div class="rb" id="no"><svg viewBox="0 0 24 24"><path fill="#fff" transform="rotate(135 12 12)" d="M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4C12 21 3 12 5 3z"/></svg></div><div class="rb" id="yes"><svg viewBox="0 0 24 24"><path fill="#fff" d="M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4C12 21 3 12 5 3z"/></svg></div></div></div>
${chat("t2", 33.6, 36.6, "Mardi, 11:32", "", `<div id="t2r" class="bub me">Jawbouni<br>a mmi !</div>`)}
  <div id="logo" class="clip" data-start="36.6" data-duration="${(DUR - 36.6).toFixed(2)}" data-track-index="9"><svg viewBox="0 -1.34 516.26 102.89" role="img" aria-label="Zeta CV" fill="#1d1420">${bars.map((d, i) => `<path id="b${i}" d="${d}"/>`).join("")}<path id="word" d="${rest}"/></svg></div>
${cap("next", 36.6, DUR, "Le prochain CV,<br>c’est le tien.")}
  <div id="bio" class="clip" data-start="37.6" data-duration="${(DUR - 37.6).toFixed(2)}" data-track-index="9"><div>Lien en bio</div></div>
  <div id="w3" class="clip world" data-start="36.6" data-duration="${(DUR - 36.6).toFixed(2)}" data-track-index="2"><canvas id="k3" class="pix" width="136" height="92"></canvas></div>
${audio.join("\n")}
</div>
<script>
(function(){
var $=function(i){return document.getElementById(i)},DUR=${DUR},JOBS=${JSON.stringify(jobs)},POPS=${JSON.stringify(pops)},STAMPS=${JSON.stringify(stamps)};
var st=$('stage').getContext('2d'),pi=$('pile').getContext('2d'),small=null,grey=null,mini=null;
function rnd(i){var x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)}
function clamp(x){return x<0?0:x>1?1:x}function out(x){x=clamp(x);return 1-Math.pow(1-x,3)}function io(x){x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
function cv(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');g.imageSmoothingQuality='high';return [c,g]}
function ready(){ if(small)return true; var A=$('iA'); if([].some.call(document.querySelectorAll('img.pre'),function(i){return !i.complete||!i.naturalWidth}))return false;
  var a=cv(300,424);a[1].drawImage(A,0,0,300,424);a[1].globalCompositeOperation='multiply';a[1].fillStyle='#b9bfd2';a[1].fillRect(0,0,300,424);grey=a[0];
  // Smaller sheets, so tiny pages stay clean.
  small=$('iM');mini=$('iT');return true}
// The stamp is pixel type, like Karim's.
var F={S:['1111','1000','1111','0001','1111'],A:['0110','1001','1111','1001','1001'],N:['1001','1101','1011','1001','1001'],R:['1110','1001','1110','1010','1001'],E:['1111','1000','1110','1000','1111'],P:['1110','1001','1110','1000','1000'],O:['0110','1001','1001','1001','0110']};
function word(g,w,x,y,s){for(var i=0;i<w.length;i++)F[w[i]].forEach(function(r,j){for(var k=0;k<4;k++)if(r[k]==='1')g.fillRect(x+(i*5+k)*s,y+j*s,s+.5,s+.5)})}
function stampOn(g,x,y,r,k){g.save();g.translate(x,y);g.rotate(r);g.scale(k,k);g.fillStyle='#d1202f';var s=6;g.fillRect(-124,-56,248,6);g.fillRect(-124,50,248,6);g.fillRect(-130,-50,6,100);g.fillRect(124,-50,6,100);word(g,'SANS',-57,-37,s);word(g,'REPONSE',-102,8,s);g.fillRect(-60,-1,6,6);g.fillRect(-66,3,6,4);g.restore()}
function wall(t){var g=st;g.fillStyle='#16203f';g.fillRect(0,0,1080,1920);var w=300,h=424,n=0,drift=t*9;
  for(var r=0;r<4;r++)for(var c=0;c<4;c++){var i=r*4+c,x=-70+c*322+(r%2?-60:0)+(rnd(i)-.5)*14,y=600+r*440-drift+(rnd(i+40)-.5)*16,a=(rnd(i+9)-.5)*.05;
    g.save();g.translate(x+w/2,y+h/2);g.rotate(a);g.drawImage(grey,-w/2,-h/2,w,h);g.restore();}
  var order=[5,2,8,1,10,6,3,9,4,7,0,11];
  for(var q=0;q<12;q++){var i2=order[q],r2=i2>>2,c2=i2%4,at=q<1?-1:STAMPS[q-1],d=t-at;if(d<0)continue;var k=d<.1?1.9-.9*(d/.1):1;
    stampOn(g,-70+c2*322+(r2%2?-60:0)+150,600+r2*440-drift+250,-.2+(rnd(i2+3)-.5)*.2,k)}
  if(t>3.9){g.fillStyle='rgba(22,32,63,'+(.86*clamp((t-3.9)/.15))+')';g.fillRect(0,0,1080,1920)}}
function tile(g,i,x,y,w){var h=w*1.415,j=((i%108)+108)%108,c=j%12,r=(j/12)|0;
  if(w>140)g.drawImage($('iS'),c*270,r*382,270,382,x,y,w,h);else if(w>72)g.drawImage(small,c*135,r*191,135,191,x,y,w,h);else g.drawImage(mini,c*67,r*95,67,95,x,y,w,h)}
function mosaic(t){var g=st,p=io((t-27)/1.7),back=0;g.fillStyle='#d98f5f';g.fillRect(0,0,1080,1920);
  var w=Math.exp(Math.log(560)+(Math.log(54)-Math.log(560))*p),gap=w*.1,px=w+gap,py=w*1.415+gap,cy=790+(960-790)*p,shake=0;
  if(t>31&&t<31.5)shake=Math.sin(t*95)*7;
  var nx=Math.ceil(560/px)+1,ny=Math.ceil(1150/py)+1;
  for(var r=-ny;r<=ny;r++)for(var c=-nx;c<=nx;c++){if(!r&&!c)continue;var x=540+c*px-w/2,y=cy+r*py-w*1.415/2;if(x>1080||y>1920||x+w<0||y+w*1.5<0)continue;tile(g,Math.floor(rnd((r+40)*97+c)*108),x,y,w)}
  var dk=clamp((t-30.6)/.12);if(dk){g.fillStyle='rgba(22,32,63,'+.86*dk+')';g.fillRect(0,0,1080,1920)}
  var W=w*(1+dk*2.6);if(t<31.4)g.save(),g.translate(540+shake,cy),g.rotate(shake*.006),(W>270?g.drawImage($('i0'),-W/2,-W*.7075,W,W*1.415):tile(g,0,-W/2,-W*.7075,W)),g.restore()}
function pile(t){var g=pi;g.clearRect(0,0,1080,1920);
  POPS.forEach(function(a,i){var d=(t-a)/.26;if(d<0||(i<POPS.length-14&&t>POPS[i+12]+.4))return;var p=out(d),last=i===POPS.length-1,j=last?0:(i+1)%12,w=560*(.22+.78*p),x=699+(540-699+(last?0:(rnd(i)-.5)*120))*p,y=1470+(790-1470+(last?0:(rnd(i+7)-.5)*70))*p-Math.sin(p*Math.PI)*60,r=(1-p)*.5+(last?0:(rnd(i+3)-.5)*.16);
    g.save();g.translate(x,y);g.rotate(r);g.fillStyle='rgba(29,20,32,.28)';g.fillRect(-w/2+9,-w*.7075+11,w,w*1.415);g.drawImage($('i'+j),-w/2,-w*.7075,w,w*1.415);g.strokeStyle='#1d1420';g.lineWidth=5;g.strokeRect(-w/2,-w*.7075,w,w*1.415);g.restore()})}
function K(id,m){Karim.show($(id).getContext('2d'),Karim.drawMoment(m))}
// The roofs of the medina under the app, in the colours of Karim's street.
(function(){var g=$('town').getContext('2d');function b(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 [['#f3c096','#f9d3ae','#e8ae82',14,0],['#e09a6b','#efb286','#cc8357',26,1],['#c9774a','#dd9061','#a95e39',41,2]].forEach(function(L,k){var x=-4-k*3,i=0;while(x<136){var w=11+Math.floor(rnd(i+k*20)*10),y=L[3]+Math.floor(rnd(i+k*31+5)*8)-4;
  b(x,y,w,62-y,L[0]);b(x,y,w,1,L[1]);b(x+w-2,y+1,2,62-y,L[2]);if(k)for(var q=x+3;q<x+w-4;q+=5)b(q,y+4,2,k===2?4:3,k===2?'#1f4fb0':'#8c4f35');if(k===2&&i%3===1){b(x+4,y-5,1,5,'#5b3324');b(x+2,y-6,5,1,'#5b3324')}x+=w;i++}});
 b(110,1,10,40,'#c9774a');b(110,1,2,40,'#dd9061');b(117,1,3,40,'#a95e39');b(110,5,10,2,'#1f7f6d')})();
var HIT=16.8;
function rise(t){var s=t-(HIT-1.45);if(s<1.1)return{act:'type',t:t,p:0,lines:6+Math.floor(Math.max(0,s)/1.1*3.99),score:null};if((s-=1.1)<.35)return{act:'raise',t:t,p:s/.35,lines:9,score:null};if((s-=.35)<.3)return{act:'slam',t:t,p:s/.3,lines:9,score:83};if((s-=.3)<.25)return{act:'lift',t:t,p:s/.25,lines:9,score:83};s-=.25;return{act:'show',t:t,p:Math.min(1,s/3),lines:9,score:83}}
function draw(t){ if(!ready())return;
  if(t<6.6)wall(t);else if(t<27)st.clearRect(0,0,1080,1920);else if(t<33.6)mosaic(t);else st.clearRect(0,0,1080,1920);
  if(t>=12&&t<15.35)K('k1',{act:'type',t:t,p:0,lines:Math.min(6,Math.floor((t-12)*2)),score:null});
  if(t>=15.35&&t<19.2)K('k1b',rise(t));
  if(t>=21.6&&t<27){pile(t);var i=0;while(i<POPS.length&&POPS[i]<=t)i++;var prev=i?POPS[i-1]:21.6,nx=POPS[i]||27;K('k2',{act:'type',t:t*(1+clamp((t-23)/4)),p:0,lines:Math.min(9,Math.floor((t-prev)/(nx-prev)*10)),score:null});
    var no=i<9?i+1:Math.round(10*Math.pow(10,clamp((t-25.95)/1)));$('no1').textContent=i?'Offre n° '+no:'Une autre offre ?';$('ti1').textContent=i?JOBS[i>=POPS.length?0:i%12]:'Un autre CV.'}
  if(t>=36.6)K('k3',t<39.6?{act:'show',t:t,p:(t-36.6)/3,lines:9,score:null}:{act:'proud',t:t,p:0,lines:9,score:null});
}
var tl=gsap.timeline({paused:true}),clock={t:0};
function say(id,t){tl.fromTo('#'+id+'p',{x:-46,opacity:0},{x:0,opacity:1,duration:.22,ease:'power3.out'},t)}
tl.fromTo('#c2p',{scale:1.14},{scale:1,duration:.16,ease:'power4.out'},.95);
tl.fromTo('#t1m',{scale:.3,opacity:0},{scale:1,opacity:1,duration:.24,ease:'back.out(1.6)'},4.15);
tl.fromTo('#t1d',{scale:0,opacity:0},{scale:1,opacity:1,duration:.2,ease:'back.out(1.6)'},5.1).to('#t1d',{scale:0,opacity:0,duration:.14,ease:'power2.in'},6.15);
[['t1d',5.1,6],['t2d',33.65,34.15]].forEach(function(a){document.querySelectorAll('#'+a[0]+' i').forEach(function(el,i){tl.fromTo(el,{y:0},{y:-16,duration:.14,yoyo:true,repeat:a[0]==='t1d'?5:1,ease:'sine.inOut'},a[1]+i*.1)})});
tl.fromTo('#paper1',{scale:1,y:240},{y:0,duration:.35,ease:'power3.out'},6.6).to('#paper1',{scale:1.16,duration:1.9,ease:'sine.inOut'},7.05);
tl.fromTo('#mark',{scaleX:0},{scaleX:1,duration:.4,ease:'power1.inOut'},7.5);
say('c3',6.6);say('c4',9);say('c5',12);say('c6',15.4);say('c7',19.2);
tl.fromTo('#win',{y:1200},{y:0,duration:.42,ease:'back.out(1.1)'},9);
gsap.set(['#full','#sWait','#sScore','#scored','#cvw'],{opacity:0});
tl.set('#full',{opacity:1},10.25).fromTo('#p1',{opacity:0},{opacity:.28,duration:.08},11.65).to('#p1',{opacity:0,duration:.15},11.8);
tl.set('#sWait',{opacity:1},12).set('#sScore',{opacity:1},15.35).set('#scored',{opacity:1},HIT).set('#cvw',{opacity:1},19.2);
tl.fromTo('#win',{rotation:0},{rotation:-1.2,duration:.05,yoyo:true,repeat:1},HIT);
tl.fromTo('#wipe',{height:0},{height:1080,duration:.75,ease:'none'},19.75).fromTo('#edge',{y:-12},{y:1080,duration:.75,ease:'none'},19.75);
tl.fromTo('#p2',{opacity:0},{opacity:.28,duration:.08},21).to('#p2',{opacity:0,duration:.15},21.15);
tl.fromTo('#phone',{scale:.2,opacity:0},{scale:1,opacity:1,duration:.3,ease:'back.out(1.3)'},31.4);
for(var q=0;q<14;q++)tl.to('#phone',{x:q%2?-9:9,rotation:q%2?-.7:.7,duration:.05,ease:'none'},32.2+q*.06);tl.to('#phone',{x:0,rotation:0,duration:.05},33.06);
tl.fromTo('#yes',{scale:1},{scale:.86,duration:.09,yoyo:true,repeat:1},33.25);say('c8',31.5);
tl.fromTo('#t2d',{opacity:1},{opacity:1,duration:.01},33.6).set('#t2d',{opacity:0},34.2).fromTo('#t2r',{scale:.2,opacity:0},{scale:1,opacity:1,duration:.3,ease:'back.out(1.9)'},34.2);
for(var b=0;b<5;b++)tl.fromTo('#b'+b,{opacity:0,x:b%2?26:-26},{opacity:1,x:0,duration:.09,ease:'power2.out'},36.7+b*.1);
tl.fromTo('#word',{opacity:0},{opacity:1,duration:.12},37.2);say('next',36.6);tl.fromTo('#bio div',{scale:.6},{scale:1,duration:.25,ease:'back.out(1.8)'},37.6);
tl.fromTo(clock,{t:0},{t:DUR,duration:DUR,ease:'none'},0);
tl.eventCallback('onUpdate',function(){draw(tl.time())});
window.__timelines=window.__timelines||{};window.__timelines['main']=tl;
document.querySelectorAll('img.pre').forEach(function(i){i.addEventListener('load',function(){draw(tl.time())})});window.addEventListener('load',function(){draw(tl.time())});draw(0);
})();
</script></body></html>`;
fs.writeFileSync("index.html", html);
