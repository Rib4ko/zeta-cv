// node tools/build.mjs : writes index.html from src/*.js and the logo
import fs from 'fs';
const js=['core','actors','world','game'].map(f=>fs.readFileSync(`src/${f}.js`,'utf8')).join('\n');
const d=fs.readFileSync('../_shared/logo/zeta-cv-logo.svg','utf8').match(/ d="([^"]+)"/)[1];
const subs=d.match(/M[^M]+/g); const bars=subs.slice(0,5), rest=subs.slice(5);
const at=s=>parseFloat(s.slice(1)); // group sub-paths into letters e t a C V by their x
const L=[[],[],[],[],[]]; rest.forEach(s=>{const x=at(s);L[x<168?0:x<215?1:x<290?2:x<420?3:4].push(s);});
const au=[]; let n=0;
const A=(f,s,dur,vol,rate,ms,track,extra='')=>au.push(`<audio id="a${++n}" src="assets/audio/${f}.wav" data-start="${s.toFixed(3)}" data-duration="${dur}" data-volume="${vol}" data-track-index="${track}"${rate?` data-playback-rate="${rate}"`:''}${ms?` data-media-start="${ms}"`:''}${extra}></audio>`);
const F=1/30, D=26.9;
A('chiptune',0,9.12,.55,0,0,10);
A('chiptune',11.25,12.8,.55,0,0,10);
A('chiptune',24.05,2.85,.55,0,0,10,' data-fade-out="0.6"');
const s=(f,t,dur,v,r)=>A(f,t+F,dur,v,r,0,20+(n%8));
s('jump-8bit',.24,.22,.5); s('jump-8bit',.92,.2,.5,1.12);
for(let i=0;i<25;i+=2) if(i!==4&&i!==12) s('text-8bit',1.1+i/31,.028,.4,[1,1.12,.94][(i/2)%3]);
s('bump-8bit',2.86,.13,.55,.9);
s('jump-8bit',3.34,.17,.35,1.3); s('bump-8bit',3.6,.12,.5,1.1); s('bump-8bit',3.88,.14,.6,.8);
A('phone-vibrate',4.22,1.0,.5,0,0,30); A('phone-vibrate',5.3,1.4,.35,0,0,30);
s('jump-8bit',6.75,.27,.4,.8); s('bump-8bit',6.88,.16,.55,.78);
s('blip-8bit',8.3,.05,.5); s('coin-8bit',8.55,.41,.35,.9); s('bump-8bit',8.93,.17,.6,.72);
s('gameover-8bit',9.15,.95,.6);
s('bump-8bit',10.28,.12,.45,1);
s('blip-8bit',10.1,.05,.6); s('blip-8bit',10.45,.045,.6,1.12); s('blip-8bit',10.8,.04,.6,1.26);
s('coin-8bit',11.08,.17,.55,1.1);
s('blip-8bit',11.75,.05,.5,.9); s('blip-8bit',13.55,.05,.55,1); s('blip-8bit',14.0,.045,.6,1.2);
s('powerup-8bit',14.2,.66,.6);
s('coin-8bit',16.09,.17,.5,1);
[0,1,2,3,4].forEach(k=>s('blip-8bit',16.6+k*.09,.04,.35,.8+k*.08));
[17.05,17.3,17.55,17.8,18.05].forEach((t,k)=>s('coin-8bit',t+.22,.41/(.86+k*.12)-.01>.4?.4:+(.41/(.86+k*.12)-.01).toFixed(2),.45,+(.86+k*.12).toFixed(2)));
s('jump-8bit',18.42,.27,.55,.8); s('bump-8bit',19.29,.13,.5,1);
s('powerup-8bit',19.42,.5,.45,1.25);
for(let i=0;i<4;i++) s('text-8bit',21.12+i*.06,.03,.4,[1,1.12][i%2]);
[0,1,2,3,4].forEach(k=>s('blip-8bit',23.44+k*.06,.04,.4,+(.9+k*.1).toFixed(2)));
s('coin-8bit',23.74,.18,.45,1); s('coin-8bit',24.06,.18,.45,1); s('coin-8bit',24.38,.41,.45,1.12);
const S=864/1170, PH=Math.round(2020*S), CVH=Math.round(1400*864/1588);
const html=`<!doctype html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<title>Zeta CV · Niveau 1</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1080px; height: 1920px; overflow: hidden; background: #3a2560; }
  #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: #3a2560; }
  canvas { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; image-rendering: pixelated; }
  #game { z-index: 1; } #front { z-index: 5; pointer-events: none; }
  /* the pixel window frame is on #front; its hole is 84,336 864x744 */
  #appWin, #cvWin { position: absolute; left: 84px; top: 336px; width: 864px; height: 756px; overflow: hidden; z-index: 3; background: #f2f2f7; }
  #cvWin { background: #fff; }
  #page { position: absolute; left: 0; top: 0; width: 864px; height: ${PH}px; display: block; }
  #bar { position: absolute; left: 0; top: 589px; width: 864px; height: 167px; display: block; }
  #cvImg { position: absolute; left: 0; top: 0; width: 864px; height: ${CVH}px; display: block; }
  .press { position: absolute; background: #1c1c1e; opacity: 0; }
  #pRow { left: 35px; width: 793px; }
  #pBtn { left: 272px; top: ${589+Math.round(40*S)}px; width: 556px; height: 111px; border-radius: 30px; }
  #logoWrap { position: absolute; inset: 0; z-index: 4; }
  #logoSvg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920">
  <canvas id="game" width="180" height="320"></canvas>
  <div id="appWin" class="clip" data-start="11.9" data-duration="2.3" data-track-index="2">
    <div data-layout-ignore><img id="page" src="assets/app/page.png" alt="" /><div id="pRow" class="press"></div></div>
    <img id="bar" src="assets/app/bar.png" alt="" /><div id="pBtn" class="press"></div>
  </div>
  <div id="cvWin" class="clip" data-start="14.2" data-duration="1.65" data-track-index="2"><img id="cvImg" src="assets/cv/niveau.png" alt="" /></div>
  <div id="logoWrap" class="clip" data-start="23.12" data-duration="${(D-23.12).toFixed(2)}" data-track-index="3">
    <svg id="logoSvg" viewBox="0 0 1080 1920" role="img" aria-label="Zeta CV"><g id="logo" fill="#f5b83d">
      <path id="bars" d="${bars.join('')}"/>
      ${L.map((l,i)=>`<path id="l${i}" class="let" d="${l.join('')}"/>`).join('\n      ')}
    </g></svg>
  </div>
  <canvas id="front" width="180" height="320"></canvas>
  ${au.join('\n  ')}
</div>
<script>
window.__timelines = window.__timelines || {};
(function(){
${js}
  // ---- page glue: one canvas under the real screens, one over them ----
  var cg=document.getElementById('game').getContext('2d'), cf=document.getElementById('front').getContext('2d');
  var A=Buf(180,320), O=Buf(180,320), ia=cg.createImageData(180,320), io=cf.createImageData(180,320);
  function put(c,im,b){ var d=im.data; for(var i=0;i<b.d.length;i++){ var v=b.d[i],q=RGB[v],j=i*4; d[j]=q[0];d[j+1]=q[1];d[j+2]=q[2];d[j+3]=v?255:0; } c.putImageData(im,0,0); }
  function draw(t){ render(t,A,O); put(cg,ia,A); put(cf,io,O); }
  var tl=gsap.timeline({paused:true,onUpdate:function(){ draw(tl.time()); }});
  tl.fromTo({v:0},{v:0},{v:1,duration:${D},ease:'none'},0);
  // app screen: offer first, scroll, row, button
  var y0=${-0}, y1=${-Math.round((1945-780)*S)};
  gsap.set('#page',{y:y0});
  tl.fromTo('#page',{y:y0},{y:y1,duration:.4,ease:'power2.inOut'},T.scroll);
  gsap.set('#pRow',{top:${Math.round((2221-1945)*S)},height:${Math.round(335*S)}});
  tl.set('#pRow',{opacity:.12},T.tapRow+.03).set('#pRow',{opacity:0},T.tapRow+.16);
  tl.set('#pBtn',{opacity:.28},T.tapBtn+.03).set('#pBtn',{opacity:0},T.tapBtn+.17);
  // the five platforms become the Z of the logo
  var s0=7.5, s1=1.627, X=100, Y=212;
  tl.fromTo('#logo',{x:ZX*6,y:ZY*6,scale:s0,svgOrigin:'0 0'},{x:X,y:Y,scale:s1,duration:.3,ease:'power3.inOut'},T.swap);
  for(var i=0;i<5;i++){ gsap.set('#l'+i,{opacity:0}); tl.set('#l'+i,{opacity:1},T.swap+.3+i*.06); tl.fromTo('#l'+i,{y:34},{y:0,duration:.16,ease:'back.out(2.2)'},T.swap+.3+i*.06); }
  window.__timelines['main']=tl;
  draw(0);
})();
</script>
</body>
</html>
`;
fs.writeFileSync('index.html',html);
