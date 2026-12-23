# writes index.html
import random
r=random.Random(8)
CV=['classic','modern','rabat','settat','casablanca','compact','agadir']
# strips of paper: (time the tool cuts, x where it cuts, y range)
cuts=[(9.28,.75,900,(560,1080),13),(10.72,.5,205,(560,900),12),(11.7,.3,900,(600,900),5),(12.92,.25,890,(600,1000),7),(13.34,.2,215,(600,900),6)]
st=[];k=0
for t,d,x,(y0,y1),n in cuts:
    for i in range(n):
        T=t+d*i/n; side=1 if x>500 else -1
        X=x+r.uniform(-46,20)*side; Y=(y1-(y1-y0)*i/n if x>800 else r.uniform(y0,y1))
        # land on the shoulders of the cape, heaped nearer the collar ends
        lx=560+side*abs(r.gauss(250,95)); lx=max(130,min(970,lx)); ly=1306+abs(lx-560)*.16+r.uniform(-8,34)+ (k%4)*7
        st.append((k,round(T,2),round(X),round(Y),round(lx),round(ly),round(r.uniform(.55,.85),2),round(r.uniform(-200,200)),round(r.uniform(-34,34)),round(r.uniform(.75,1.15),2),k%6)); k+=1
strips=''.join(f'<img class="st" id="st{s[0]}" src="assets/strip{s[10]}.webp" alt="">' for s in st)
cvs=''.join(f'<img class="cv" id="cv-{n}" src="assets/barber-{n}.png" alt="">' for n in CV)
A=[] # sounds: file,start,dur,vol,rate
def a(f,t,d,v,rate=1): A.append((f,t,d,v,rate))
for t,rt in((.62,1),(1.42,.9),(2.2,1.08)): a('card-place.wav',t,.12,.6,rt)
a('tin-clack.wav',2.98,.5,.4,.8)
a('click-soft.mp3',8.46,.37,.9)
a('clip-a.wav',9.27,.95,.5); a('snip-a.wav',10.70,.25,.8); a('snip-b.wav',10.95,.25,.85,.92); a('snip-d.wav',11.17,.3,.6,1.06)
a('spray-a.wav',12.32,.5,.7)
a('clip-b.wav',12.90,.3,.45,1.08); a('snip-c.wav',13.36,.25,.8)
a('card-place.wav',14.03,.12,.9,.7)
a('cloth-a.wav',16.5,.7,.7)
a('card-slap-hard.wav',17.0,.16,.75,.85)
for i,rt in enumerate((1,.88,1.1,.95,.8)): a('card-place.wav',19.03+i*.11,.12,.6,rt)
aud=''.join(f'<audio id="s{i}" src="assets/sfx/{f}" data-start="{t}" data-duration="{d}" data-volume="{v}" data-playback-rate="{q}" data-track-index="{11+i%6}"></audio>\n' for i,(f,t,d,v,q) in enumerate(A))
DUR=22.4
html=f'''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>7ellaq</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:1080px;height:1920px;overflow:hidden;background:#2BA6A0}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;background:#2BA6A0}}
.clip{{position:absolute;inset:0;overflow:hidden}}
.clip img,.abs{{position:absolute;display:block}}
#shop{{z-index:1}}#phoneS{{z-index:3}}#posterS{{z-index:5}}#wallS{{z-index:6}}#clothS{{z-index:8}}
#cam{{position:absolute;inset:0;transform-origin:0 0}}#frame{{transform-origin:540px 900px}}
#room{{left:-110px;top:-90px}}
#rig{{position:absolute;inset:0;transform-origin:560px 1664px}}
#chair{{left:-45px;top:292px;width:1210px;transform-origin:605px 500px}}
#pg{{position:absolute;left:220px;top:380px;width:680px;height:962px;perspective:2200px}}
#page{{position:absolute;inset:0;background:#fff;box-shadow:0 0 0 3px #1E2A44}}
.cv{{left:0;top:0;width:680px;height:962px}}
#capeW{{position:absolute;inset:0;transform-origin:560px 1400px}}
#cape{{left:74px;top:1170px;width:972px}}
#arms{{left:20px;top:1240px;transform-origin:540px 300px}}
.st{{left:-100px;top:-35px;width:200px}}
#barberW{{position:absolute;left:-196px;top:520px;transform-origin:300px 1300px}}
.hand{{position:absolute;left:0;top:0}}
#frame,#poster{{left:0;top:0}}
#posterP{{position:absolute;inset:0;perspective:2600px}}
#poster{{width:1118px}}#posterR{{position:absolute;inset:0;transform-origin:18px 960px}}
#ask{{left:62px;top:122px}}
.l{{position:absolute;overflow:hidden}}
#ph{{position:absolute;left:0;top:0;width:1080px;height:1920px}}
#phone{{left:40px;top:-645px}}
#scr{{position:absolute;left:110px;top:-560px;width:860px;height:1861px;overflow:hidden;border-radius:34px}}
#scr img{{left:0;top:0;width:860px;height:1861px}}
#hl{{position:absolute;left:28px;top:966px;width:476px;height:46px;background:#F6C12D;mix-blend-mode:multiply;clip-path:polygon(0 18%,3% 4%,40% 8%,97% 0,100% 40%,98% 92%,55% 88%,2% 100%)}}
#big{{position:absolute;left:0;top:0;width:1080px;height:3500px}}
#bigwall{{left:0;top:0}}
#bar{{position:absolute;inset:0}}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920">

<section class="clip" id="shop" data-start="0" data-duration="16.8" data-track-index="1"><div id="cam" data-layout-allow-overflow>
 <img id="room" src="assets/room.webp" alt="">
 <div id="barberW"><img id="barber" src="assets/barber.webp" alt="" style="position:static"></div>
 <div id="rig">
  <img id="chair" src="assets/chair.webp" alt="">
  <div id="pg"><div id="page">{cvs}</div></div>
  <div id="capeW"><img id="cape" src="assets/cape.webp" alt="">{strips}</div>
  <img id="arms" src="assets/arms.webp" alt="">
 </div>
 <div class="hand" id="hClip"><img src="assets/h-clipper.webp" alt="" style="left:-180px;top:-380px"></div>
 <div class="hand" id="hSc"><img id="scA" src="assets/h-scis-a.webp" alt="" style="left:-200px;top:-480px"><img id="scB" src="assets/h-scis-b.webp" alt="" style="left:-200px;top:-480px"></div>
 <div class="hand" id="hComb"><img src="assets/h-comb.webp" alt="" style="left:-180px;top:-620px"></div>
 <div class="hand" id="hSpr"><img src="assets/h-spray.webp" alt="" style="left:-180px;top:-320px"><svg id="mist" class="abs" style="left:-560px;top:-440px" width="470" height="380"><g fill="#EAF6F5" stroke="#1E2A44" stroke-width="5"><path d="M452 184Q330 120 210 60Q196 100 176 96Q180 140 130 150Q160 186 120 214Q170 226 168 270Q200 262 216 310Q330 250 452 200Z"/></g><path d="M400 180L250 120M390 190L226 190M400 200L256 256" stroke="#8FC6CC" stroke-width="9" stroke-linecap="round"/></svg></div>
 <img id="frame" src="assets/frame.webp" alt="">
 <img id="ask" src="assets/t-ask.webp" alt="كيفاش بغيتيها؟">
</div>
  <div class="hand" id="mirW"><div id="mirI" class="abs" style="left:-240px;top:-260px"><img src="assets/h-mirror.webp" alt="" style="position:static"><div class="abs" style="left:60px;top:44px;width:360px;height:432px;border-radius:50%;overflow:hidden;background:#CFE7E3"><img src="assets/barber-classic.png" alt="" style="left:34px;top:92px;width:292px"><svg class="abs" width="360" height="432" style="left:0;top:0"><path d="M36 250Q30 120 128 40L160 44Q64 130 66 262Z" fill="#fff" opacity=".45"/></svg></div></div></div>
 <div class="l" id="same1" style="left:499px;top:166px;width:470px;height:194px"><img src="assets/t-same.webp" alt="نفس الكلام." style="left:-459px;top:0;width:915px"></div>
 <div class="l" id="same2" style="left:40px;top:166px;width:459px;height:194px"><img src="assets/t-same.webp" alt="شكل جديد." style="left:0;top:0;width:915px"></div>
</section>

<section class="clip" id="phoneS" data-start="5.9" data-duration="3.2" data-track-index="2"><div id="ph" data-layout-allow-overflow>
 <img id="phone" src="assets/phone.webp" alt="">
 <div id="scr"><img src="assets/karim-design-classic.png" alt="Choisissez un modèle"><div id="hl"></div></div>
 <img src="assets/fingers.webp" alt="" style="left:-176px;top:930px">
 </div><div class="hand" id="fin"><img src="assets/finger.webp" alt="" style="left:-90px;top:-30px"></div>
</section>

<section class="clip" id="posterS" data-start="0" data-duration="3.75" data-track-index="3"><div id="posterP"><div id="posterR" data-layout-allow-overflow><img id="poster" style="left:-19px;top:-6px" src="assets/poster.webp" alt="نفس الراس، سبع تحسينات"></div></div>
 <div class="hand" id="h1"><img src="assets/h-comb.webp" alt="" style="left:-180px;top:-620px"></div></section>

<section class="clip" id="wallS" data-start="16.8" data-duration="{DUR-16.8:.2f}" data-track-index="4"><div id="big" data-layout-allow-overflow>
 <img id="bigwall" src="assets/bigwall.webp" alt="">
 <img id="daub" src="assets/daub.webp" alt="" style="left:0;top:190px">
 <img id="saha" src="assets/t-saha.webp" alt="بالصحة!" style="left:0;top:190px">
 <div id="sign" class="abs" style="left:78px;top:2210px;width:920px;height:230px">
  <img id="zshade" src="assets/zshade.webp" alt="" style="left:0;top:0">
  {''.join(f'<img id="z{i}" src="assets/z{i}.webp" alt="" style="left:0;top:0">' for i in range(5))}
  <img id="zword" src="assets/zword.webp" alt="Zeta CV" style="left:0;top:0"></div>
 <img id="btn" src="assets/btn.webp" alt="Créer mon CV" style="left:118px;top:2500px">
 <img id="lien" src="assets/lien.webp" alt="Lien en bio" style="left:140px;top:2756px">
 </div>
 <div class="hand" id="hB"><img src="assets/h-brush.webp" alt="" style="left:-180px;top:-540px"></div></section>

<section class="clip" id="clothS" data-start="16.4" data-duration="1" data-track-index="5"><img id="cloth" src="assets/capefly.webp" alt="" style="left:-300px;top:-160px" data-layout-allow-overflow></section>

<audio id="music" src="assets/rai-synth.wav" data-start="0" data-duration="{DUR}" data-volume="0.95" data-fade-out="0.6" data-track-index="10"></audio>
{aud}
<script>
const tl=gsap.timeline({{paused:true}});const S=(q,v,t=0)=>tl.set(q,v,t);
// ---- 1 the poster
S('#h1',{{x:905,y:1905,rotation:-14,scale:.8}});
tl.to('#h1',{{y:1880,x:893,duration:.1,ease:'power2.in'}},.52).to('#h1',{{y:1905,x:905,duration:.14}},.62)
 .to('#h1',{{x:440,y:1905,rotation:-22,duration:.42,ease:'back.out(1.3)'}},.92).to('#h1',{{y:1878,x:430,duration:.08,ease:'power2.in'}},1.34).to('#h1',{{y:1905,x:440,duration:.14}},1.42)
 .to('#h1',{{x:985,y:1420,rotation:-12,duration:.44,ease:'back.out(1.2)'}},1.7).to('#h1',{{y:1394,duration:.08,ease:'power2.in'}},2.14).to('#h1',{{y:1420,duration:.14}},2.22)
 .to('#h1',{{x:1030,y:1240,rotation:-4,duration:.3,ease:'power2.inOut'}},2.62).to('#h1',{{x:300,rotation:-30,duration:.42,ease:'power2.in'}},2.98).to('#h1',{{x:-700,duration:.2,ease:'none'}},3.4);
tl.fromTo('#posterR',{{rotationY:0,rotation:0}},{{rotationY:-104,rotation:0,duration:.6,ease:'power2.in'}},2.98);
// ---- 2 the CV in the chair
S('#cam',{{scale:1.2,x:-108,y:-120}});S('#frame',{{scale:1}});S('#rig',{{scale:.84,x:140,y:20}});S('#barberW',{{x:-420,rotation:-10}});S('#ask',{{clipPath:'inset(-10% -10% -10% 110%)'}});
tl.to('#cam',{{scale:1.1,x:-55,y:-20,duration:.7,ease:'power2.out'}},3.1)
 .to('#barberW',{{x:-4,rotation:5,duration:.5,ease:'back.out(1.5)'}},3.5)
 .to('#ask',{{clipPath:'inset(-10% -10% -10% -10%)',duration:.45,ease:'power1.inOut'}},3.85)
 .to('#barberW',{{rotation:2,duration:.18}},4.6).to('#barberW',{{rotation:6,duration:.22}},4.8)
 .to('#page',{{rotation:-1.6,duration:.12}},4.95).to('#page',{{rotation:0,duration:.25,ease:'back.out(3)'}},5.07);
S('#barberW',{{x:-900}},6.5);S('#ask',{{opacity:0}},6.5);S('#rig',{{scale:1,x:0,y:0}},6.5);
// ---- 3 the phone, held up like a photo of a haircut
S('#ph',{{y:2100,rotation:7}});S('#fin',{{x:900,y:2100,rotation:0}});S('#hl',{{scaleX:0,transformOrigin:'0 50%'}});
tl.to('#ph',{{y:330,rotation:-1.5,duration:.42,ease:'back.out(1.1)'}},5.92).to('#ph',{{y:0,rotation:0,duration:.38,ease:'power3.inOut'}},6.45)
 .to('#hl',{{scaleX:1,duration:.35,ease:'power1.inOut'}},7.0)
 .to('#fin',{{x:470,y:900,rotation:-4,duration:.4,ease:'back.out(1.1)'}},7.35).to('#fin',{{x:760,y:850,rotation:0,duration:.32,ease:'power2.inOut'}},8.0)
 .to('#fin',{{x:744,y:822,duration:.09,ease:'power2.in'}},8.39).to('#fin',{{x:775,y:880,duration:.16}},8.52)
 .to('#fin',{{x:1000,y:2100,duration:.24,ease:'power2.in'}},8.72).to('#ph',{{y:2100,rotation:8,duration:.32,ease:'power2.in'}},8.74);
// ---- 4 the haircut
tl.to('#cam',{{scale:1.27,x:-180,y:-258,duration:.4,ease:'power2.inOut'}},8.7).to('#frame',{{scale:1.48,duration:.4,ease:'power2.inOut'}},8.7);
const N={CV};N.forEach((n,i)=>S('#cv-'+n,{{opacity:i?0:1}}));S('#page',{{rotationY:0,rotation:0}});S(['#chair','#capeW','#arms'],{{scaleX:1}});
function spin(t,d,i,last){{const h=d*.45,o=d-h;
 tl.to('#page',{{rotationY:90,duration:h,ease:'power2.in'}},t);S('#cv-'+N[i-1],{{opacity:0}},t+h);S('#cv-'+N[i],{{opacity:1}},t+h);S('#page',{{rotationY:-90}},t+h);
 tl.to('#page',{{rotationY:0,duration:o,ease:last?'back.out(1.5)':'power2.out'}},t+h+.001);
 [['#chair',.5],['#capeW',.7],['#arms',.3]].forEach(([q,k])=>tl.to(q,{{scaleX:k,duration:h,ease:'power2.in'}},t).to(q,{{scaleX:1,duration:o,ease:last?'back.out(1.5)':'power2.out'}},t+h))}}
spin(10.05,.6,1);spin(11.28,.5,2);spin(12.02,.36,3);spin(12.6,.34,4);spin(13.06,.32,5);spin(13.56,.5,6,1);
S('#hClip',{{x:1500,y:1330,scale:.82,rotation:-10}});S('#hSc',{{x:-500,y:900,scaleX:-.8,scaleY:.8,rotation:14}});S('#hComb',{{x:1500,y:1100,scale:.8,rotation:-10}});S('#hSpr',{{x:-560,y:760,scaleX:-.78,scaleY:.78,rotation:0}});S('#mist',{{opacity:0}});S('#scB',{{opacity:0}});
tl.to('#hClip',{{x:935,y:1270,duration:.2,ease:'power2.out'}},9.05).to('#hClip',{{y:800,rotation:-14,duration:.75,ease:'none'}},9.27).to('#hClip',{{x:1600,duration:.2,ease:'power2.in'}},10.03);
[.05,.1,.15,.2,.25,.3,.35,.4,.45,.5,.55,.6,.65,.7].forEach((d,i)=>tl.to('#page',{{x:i%2?2:-2,duration:.02}},9.27+d));tl.to('#page',{{x:0,duration:.03}},10);
tl.to('#hSc',{{x:212,y:930,duration:.22,ease:'power2.out'}},10.45).to('#hSc',{{y:820,duration:.5,ease:'none'}},10.7).to('#hSc',{{x:-600,duration:.18,ease:'power2.in'}},11.28);
[[10.52,1],[10.74,0],[10.86,1],[10.99,0],[11.08,1],[11.25,0],[13.24,1],[13.4,0]].forEach(([t,o])=>{{S('#scB',{{opacity:o}},t);S('#scA',{{opacity:o?0:1}},t)}});
tl.to('#hComb',{{x:900,y:1000,duration:.16,ease:'power2.out'}},11.66).to('#hComb',{{y:1240,duration:.22,ease:'power1.inOut'}},11.82).to('#hComb',{{x:1600,duration:.14,ease:'power2.in'}},12.04);
tl.to('#hSpr',{{x:200,duration:.14,ease:'power2.out'}},12.16);S('#mist',{{opacity:1}},12.33);S('#mist',{{opacity:0}},12.55);tl.to('#hSpr',{{x:-600,duration:.14,ease:'power2.in'}},12.58);
S('#hClip',{{x:1500,y:1100,rotation:-14}},12.6);tl.to('#hClip',{{x:950,duration:.13,ease:'power2.out'}},12.78).to('#hClip',{{y:880,duration:.18,ease:'none'}},12.91).to('#hClip',{{x:1600,duration:.13,ease:'power2.in'}},13.1);
S('#hSc',{{y:860}},13);tl.to('#hSc',{{x:212,duration:.13,ease:'power2.out'}},13.14).to('#hSc',{{x:-600,duration:.14,ease:'power2.in'}},13.52);
const ST={[list(s) for s in st]};
S('.st',{{opacity:0}});
ST.forEach(([k,t,x,y,lx,ly,d,r0,r1,sc])=>{{const q='#st'+k;S(q,{{x:x,y:y,rotation:r0,scale:sc}});S(q,{{opacity:1}},t);
 tl.to(q,{{y:ly,duration:d,ease:'power1.in'}},t).to(q,{{x:(x+lx)/2+(k%2?46:-46),rotation:(r0+r1)/2-40,duration:d/2,ease:'sine.inOut'}},t).to(q,{{x:lx,rotation:r1,duration:d/2,ease:'sine.inOut'}},t+d/2)}});
// ---- 5 the second mirror
S('#mirW',{{x:1500,y:1400,scale:.76,rotation:14}});S(['#same1','#same2'],{{clipPath:'inset(0% 0% 0% 100%)'}});
tl.to('#cam',{{scale:1.33,x:-259,y:-167,duration:.4,ease:'power3.inOut'}},14.12)
 .to('#mirW',{{x:866,y:1290,rotation:4,duration:.4,ease:'back.out(1.2)'}},14.42)
 .to('#same1',{{clipPath:'inset(0% 0% 0% 0%)',duration:.3,ease:'power1.inOut'}},14.3).to('#same2',{{clipPath:'inset(0% 0% 0% 0%)',duration:.3,ease:'power1.inOut'}},14.66)
 .to('#mirW',{{rotation:-3,duration:.3,ease:'sine.inOut'}},15.4).to('#mirW',{{x:1500,duration:.2,ease:'power2.in'}},16.2);
tl.to('#capeW',{{y:26,scaleX:.94,duration:.12,ease:'power2.out'}},16.34).to('#capeW',{{y:-500,scaleX:1.3,scaleY:1.2,duration:.24,ease:'power2.in'}},16.46);
S('#cloth',{{y:1700,scale:.75,rotation:-24}});
tl.to('#cloth',{{y:-40,scale:1.45,rotation:8,duration:.34,ease:'power2.out'}},16.46).to('#cloth',{{x:-1500,y:-2300,scale:1.1,rotation:-40,duration:.42,ease:'power2.in'}},16.84);
// ---- 6 bessa77a, then down the wall to the sign
S('#daub',{{clipPath:'inset(0% 0% 0% 100%)'}});S('#saha',{{clipPath:'inset(0% 0% 0% 100%)'}});S('#hB',{{x:1300,y:620,rotation:20,scale:1}});S('#big',{{y:0}});
tl.to('#hB',{{x:1010,y:790,rotation:-10,duration:.1,ease:'power2.in'}},16.9)
 .to('#hB',{{x:60,y:900,rotation:-26,duration:.24,ease:'power1.inOut'}},17.0).to('#daub',{{clipPath:'inset(0% 0% 0% 0%)',duration:.24,ease:'power1.inOut'}},17.0)
 .to('#hB',{{x:1000,y:860,rotation:-4,duration:.2,ease:'power2.inOut'}},17.25)
 .to('#hB',{{x:90,y:900,rotation:-20,duration:.42,ease:'none'}},17.45).to('#saha',{{clipPath:'inset(0% 0% 0% 0%)',duration:.42,ease:'none'}},17.45)
 .to('#hB',{{x:-300,y:2500,duration:.3,ease:'power2.in'}},17.88)
 .to('#big',{{y:-1580,duration:.7,ease:'power3.inOut'}},18.5);
const Z=[[-500,-700,-60],[600,-620,70],[-420,-560,-90],[520,-760,50],[-300,-640,80]];
Z.forEach(([x,y,r],i)=>{{S('#z'+i,{{x,y,rotation:r,opacity:0,transformOrigin:'90px 105px'}});S('#z'+i,{{opacity:1}},18.55+i*.11);tl.to('#z'+i,{{y:0,duration:.5,ease:'power2.in'}},18.55+i*.11).to('#z'+i,{{x:x*-.12,rotation:r*-.4,duration:.28,ease:'sine.inOut'}},18.55+i*.11).to('#z'+i,{{x:0,rotation:0,duration:.22,ease:'sine.out'}},18.83+i*.11)}});
S(['#zword','#zshade'],{{clipPath:'inset(0% 100% 0% 0%)'}});S('#btn',{{clipPath:'inset(0% 100% 0% 0%)'}});S('#lien',{{clipPath:'inset(0% 100% 0% 0%)'}});
S('#hB',{{x:1300,y:1300,rotation:-10,scale:.8}},18.3);
tl.to('#hB',{{x:200,y:1080,rotation:-24,duration:.2,ease:'power2.out'}},19.32).to('#hB',{{x:960,y:1080,rotation:-6,duration:.38,ease:'none'}},19.52)
 .to('#zword',{{clipPath:'inset(0% 0% 0% 0%)',duration:.38,ease:'none'}},19.52).to('#zshade',{{clipPath:'inset(0% 0% 0% 0%)',duration:.38,ease:'none'}},19.56)
 .to('#hB',{{x:1500,y:1500,duration:.2,ease:'power2.in'}},19.92)
 .to('#btn',{{clipPath:'inset(0% 0% 0% 0%)',duration:.22,ease:'power1.inOut'}},19.7).to('#lien',{{clipPath:'inset(0% 0% 0% 0%)',duration:.18,ease:'power1.inOut'}},19.9);
tl.to({{}},{{duration:.01}},{DUR-.01});
window.__timelines=window.__timelines||{{}};window.__timelines["main"]=tl;
</script></div></body></html>'''
open('index.html','w',encoding='utf8').write(html)
