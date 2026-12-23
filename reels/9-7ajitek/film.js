// Puppets are posed from plain state objects; GSAP moves the numbers, draw() presses them on the cloth.
const $=id=>document.getElementById(id), D=Math.PI/180;
const puppet=o=>Object.assign({x:470,y:1142,s:1,r:0,tr:0,hd:0,kx:0,ky:-478,kr:0,kb:0,ks:1,pl:12,el:1,gn:-112,gf:124,hold:1,nx:60,ny:60,fx:-40,fy:60,n1:-6,n2:4,f1:8,f2:2},o);
const G=1400;
const b=puppet({s:1.08,x:490,y:1121,kx:6,ky:-424,kr:-5,gn:-152,gf:160,el:-1,pl:20});
const q=puppet({s:.8,x:196,y:G-206,kx:404,ky:-70,kr:0,gn:-205,gf:-160,tr:3});
const e=puppet({s:.9,x:330,y:-232,hold:0,ks:0,nx:120,ny:40,fx:-120,fy:40});
const A=330;
function limb(id,a,tx,ty,el){const dx=tx,dy=ty+170,d=Math.min(Math.hypot(dx,dy),A-.5),th=Math.atan2(-dx,dy)/D,ph=Math.acos(d/A)/D,k=(a==='an'?1:-1)*el;
 $(id+'-'+a+'1').setAttribute('transform',`rotate(${th+k*ph})`);$(id+'-'+a+'2').setAttribute('transform',`rotate(${-2*k*ph})`)}
function press(id,p){
 $(id).setAttribute('transform',`translate(${p.x},${p.y}) scale(${p.s}) rotate(${p.r})`);
 $(id+'-up').setAttribute('transform',`rotate(${p.tr})`);
 $(id+'-head').setAttribute('transform',`rotate(${p.hd})`);
 $(id+'-plait').setAttribute('transform',`rotate(${p.pl})`);
 $(id+'-key').setAttribute('transform',`translate(${p.kx},${p.ky}) rotate(${p.kr}) scale(${p.ks||.0001})`);
 $(id+'k-shank').setAttribute('d',`M-150 0Q40 ${-2*p.kb} 236 0`);
 for(const[a,g,hx,hy]of[['an',p.gn,p.nx,p.ny],['af',p.gf,p.fx,p.fy]]){
  const gx=p.kx+Math.cos(p.kr*D)*g,gy=p.ky+Math.sin(p.kr*D)*g;
  limb(id,a,hx+(gx-hx)*p.hold,hy+(gy-hy)*p.hold,p.el)}
 for(const[l,u,v]of[['ln',p.n1,p.n2],['lf',p.f1,p.f2]]){$(id+'-'+l+'1').setAttribute('transform',`rotate(${u})`);$(id+'-'+l+'2').setAttribute('transform',`rotate(${v})`)}
}
const w={far:0,mid:0,cat:0,catr:0,hands:0,track:0,d3:0,eyeOpen:0,pup:0,sx:0,sy:0,sr:0,ss:0, lift:0,scr:238,fing:1.2,
 k0:0,k0r:0,kx:[0,0,0]};
const kk=[1,2,3].map(()=>({x:512,y:1390,r:0,o:0})), k0={x:512,y:900,r:0,o:1};
const od=[1,2,3].map(()=>({kp:-150,kt:1,sw:0,pg:0})), ot={x:0}, fl=[{r:0},{r:0},{r:0}], pp=[1,2,3].map(()=>({o:0,t:0,x:0,y:0}));
const row={x:0,y:2300,s:1}, bw={cat:0,bel:0,key:0};
const T=(id,s)=>$(id).setAttribute('transform',s);
function draw(){
 press('b',b);press('q',q);press('e',e);
 T('far',`translate(${-60+w.far},0)`);T('mid',`translate(${w.mid},0)`);T('catwall',`translate(${w.cat},0)`);T('cat',`rotate(${w.catr})`);
 T('hands',`translate(${w.handx||0},${w.hands})`);
 {const c=Math.cos((b.r+b.tr+b.kr)*D),s=Math.sin((b.r+b.tr+b.kr)*D);T('kstick',`translate(${b.x+b.kx*b.s+335*c*b.s},${b.y+b.ky*b.s+335*s*b.s})`)}
 T('track',`translate(${w.track},0)`);
 $('d3-L').setAttribute('transform',`translate(${w.d3},0)`);$('d3-R').setAttribute('transform',`translate(${-w.d3},0)`);
 const sh=(id,k)=>$(id).setAttribute('d',`M-108 -654L108 -654L108 ${-496-158*k}L-108 ${-496-158*k}Z`);sh('d2-shut',w.eyeOpen);
 T('d2-pupil',`translate(${w.pup},0)`);
 $('slip').setAttribute('transform',`translate(${w.sx},${w.sy}) rotate(${w.sr})`);$('slip').style.opacity=w.ss===1?1:0;$('q-slip').style.opacity=w.ss===2?1:0;
 T('q-slip','translate(-18,-196) rotate(-12) scale(1.2)');
 // the sheet lifted by its right corner
 {const p=w.lift, yR=1920-1392*p, xb=1080-1080*Math.min(1,p*2.1), yL=p<.476?1920:1920-(1920-596)*((p-.476)/.524);
  const Lx=p<.476?xb:0, Ly=p<.476?1920:yL;
  const show=p>.002, sag=70*p, mx=(Lx+1080)/2,my=(Ly+yR)/2+sag;
  $('roomcut').style.clipPath=show?`polygon(${pts(Lx,Ly,mx,my,1080,yR).map(a=>a[0].toFixed(1)+'px '+a[1].toFixed(1)+'px').join(',')},1080px 1920px,${Lx.toFixed(1)}px 1920px)`:'polygon(0 0,0 0,0 0)';
  const P=pts(Lx,Ly,mx,my,1080,yR),wd=p<.03?0:62;
  const up=P.map(([x,y],i)=>[x,y-wd*(.76+.24*Math.sin(i*.62))]),dn=P.map(([x,y],i)=>[x,y+12]);
  const path=(a,b2)=>'M'+a.map(n=>n.join(' ')).join('L')+'L'+[...b2].reverse().map(n=>n.join(' ')).join('L')+'Z';
  $('flap').setAttribute('d',show?path(up,dn):'');$('flapsh').setAttribute('d',show?path(P.map(([x,y])=>[x,y-6]),dn):'');
  $('flapl').setAttribute('d',show&&wd?P.filter((_,i)=>i%6===3).map(([x,y],i)=>`M${x} ${y-8}q-14 -22 ${-4+i%3*6} ${-30-i%2*8}`).join(''):'')}
 $('shot').style.transform=`translateY(${-w.scr}px)`;
 T('finger',`translate(${884+w.fing*150},${1330+w.fing*640}) rotate(-14)`);
 T('k0',`translate(${k0.x},${k0.y}) rotate(${k0.r}) scale(1.12)`);$('k0').style.opacity=k0.o;
 kk.forEach((k,i)=>{T('k'+(i+1),`translate(${k.x},${k.y}) rotate(${k.r}) scale(.93)`);$('k'+(i+1)).style.opacity=k.o});
 T('otrack',`translate(${ot.x},0)`);
 [1,2,3].forEach((n,i)=>{const o=od[i],id='o'+n;T(id+'-kpos',`translate(${o.kp},0)`);$(id+'-kpos').style.opacity=o.kp>-149?1:0;T(id+'-kturn',`scale(1,${o.kt})`);
  const sw=(el,h,s)=>T(el,`translate(${h},0) skewY(${s*-9*o.sw}) scale(${1-.9*o.sw},1) translate(${-h},0)`);
  if(n===3){sw('o3-L',-290,1);sw('o3-R',290,-1)}else sw(id+'-L',n===1?-206:-150,1);
  $(id+'-page').style.opacity=o.sw>0?1:0;T(id+'-page',`translate(0,${(1-o.pg)*26}) `)});
 $('o2-shut').setAttribute('d','M-108 -654L108 -654L108 -496L-108 -496Z');
 const fy=[62,62,64];fl.forEach((f,i)=>{$('gel'+(i+1)).style.clipPath=`circle(${f.r}px at 512px ${fy[i]*19.2}px)`});
 pp.forEach((p,i)=>{const w0=[396*1.38,292*1.42,350*1.36][i],w1=[700,640,896][i],pw=w0+(w1-w0)*p.t,b0=G,b1=[1424,1424,1436][i];
  $('p'+(i+1)).style.opacity=p.o;T('p'+(i+1),`translate(${512-pw/2+p.x},${b0+(b1-b0)*p.t-pw*1.4144+p.y}) scale(${pw/1588})`)});
 T('row',`translate(${row.x},${row.y}) scale(${row.s})`);
 T('r-cat',`translate(104,0) rotate(${bw.cat})`);T('r-bel',`translate(636,-6) rotate(${bw.bel})`);T('r-key',`translate(884,0) rotate(${bw.key})`);
}
function pts(x1,y1,cx,cy,x2,y2){const o=[];for(let i=0;i<=60;i++){const t=i/60,u=1-t;o.push([+(u*u*x1+2*u*t*cx+t*t*x2).toFixed(1),+(u*u*y1+2*u*t*cy+t*t*y2+7*Math.sin(i*.42)*Math.sin(Math.PI*t)).toFixed(1)])}return o}

const tl=gsap.timeline({paused:true,onUpdate:draw});
const J='power3.out'; // a puppeteer's jerk: fast, then held
const to=(o,t,d,v,ease=J)=>tl.to(o,{...v,duration:d,ease},t);
// a card pressed on the cloth: comes from the lamp (big, soft) and lands sharp
const pressIn=(id,t,r=-3,d=.3)=>tl.fromTo('#'+id,{scale:1.32,y:-70,rotation:r,opacity:0,filter:'blur(16px)'},{scale:1,y:0,rotation:0,opacity:1,filter:'blur(0px)',duration:d,ease:'back.out(1.3)'},t);
const leave=(id,t,d=.2)=>tl.to('#'+id,{scale:1.2,opacity:0,filter:'blur(14px)',duration:d,ease:'power2.in'},t);

// 1. the hold
to(b,.35,.16,{tr:-3,kr:-9,hd:-5});to(b,.95,.16,{tr:2,kr:1,hd:4});to(b,1.55,.18,{tr:-2,kr:-8,hd:-6,n1:-14,n2:22});to(b,1.95,.16,{n1:-6,n2:4,tr:0,kr:-4});
to(w,.6,.14,{catr:-5});to(w,.9,.2,{catr:2});to(w,2.1,.14,{catr:-4});
to(w,1.05,.5,{hands:330},'power2.in');
leave('t1-w',2.8);
// 2. the walk
pressIn('t2-w',3.0,3);
for(let i=0;i<10;i++){const t=3.0+i*.28,a=i%2;
 to(b,t,.2,a?{n1:-32,n2:14,f1:30,f2:20,y:1131,tr:4,kr:-1,hd:3}:{n1:30,n2:22,f1:-32,f2:12,y:1131,tr:2,kr:-8,hd:-4});
 to(b,t+.2,.08,{y:1119},'none');
 to(w,t,.24,{mid:-(i+1)*152,far:-(i+1)*52,cat:-(i+1)*170},'power2.out')}
leave('t2-w',5.82,.18);
// 3. three doors
pressIn('t3-w',6.05,-3);
const walk=(t)=>{to(q,t,.12,{n1:30,n2:20,f1:-30,f2:12,tr:5});to(q,t+.13,.12,{n1:-30,n2:12,f1:30,f2:20,tr:2});to(q,t+.27,.1,{n1:-6,n2:4,f1:8,f2:2,tr:3})};
const knock=(t)=>{to(q,t-.12,.09,{kx:372},'power1.out');to(q,t-.03,.05,{kx:410},'none');to(q,t+.06,.08,{kx:376});to(q,t+.15,.05,{kx:410},'none')};
knock(6.42);
to(q,6.78,.1,{kr:-7});to(q,6.9,.1,{kr:5});
to(q,7.02,.22,{kb:128,tr:13,hd:9,x:214,kx:392},'power2.in');to(q,7.26,.1,{kb:104});to(q,7.38,.08,{kb:132,hd:-6});
to(w,7.6,.26,{track:-1000},'power2.inOut');to(q,7.6,.16,{kb:0,x:196,kx:380,kr:-2,hd:0});walk(7.58);
knock(7.98);
to(w,8.2,.1,{eyeOpen:1});to(w,8.38,.1,{pup:-26});to(q,8.36,.12,{hd:-10,tr:-3});to(w,8.56,.08,{pup:18});to(w,8.68,.05,{eyeOpen:0},'none');to(q,8.72,.12,{tr:-9,hd:-16,kx:352,kr:-5});
to(w,9.02,.28,{track:-2000},'power2.inOut');to(q,9.02,.12,{hd:0,kx:380,kr:0});walk(9.0);
knock(9.42);
to(w,9.76,.04,{d3:7},'none');to(w,9.8,.05,{d3:-3},'none');to(w,9.85,.08,{d3:0});
tl.set(w,{ss:1},9.8);
tl.fromTo(w,{sx:830},{sx:214,duration:.44,ease:'none',immediateRender:false},9.8);
tl.fromTo(w,{sy:760},{sy:632,duration:.18,ease:'power2.out',immediateRender:false},9.8);tl.to(w,{sy:806,duration:.26,ease:'power2.in'},9.98);
tl.fromTo(w,{sr:40},{sr:-374,duration:.44,ease:'none',immediateRender:false},9.8);
tl.set(w,{ss:2},10.24);
to(q,10.24,.1,{hd:22,tr:14,kr:12});to(q,10.36,.14,{hd:-14,tr:-10,kr:-8});
to(q,10.52,.2,{y:G-146,x:182,n1:-84,n2:84,f1:-72,f2:70,tr:0,hd:0},'power2.in');
to(q,10.5,.24,{kx:326,ky:-34,kr:1,gn:-215,gf:-165},'power2.inOut');
to(q,10.74,.12,{hd:14,tr:7});
const sw=(o,t,v,d=.24)=>to(o,t,d,{pl:v},'back.out(2.2)');
[[.42,30],[1.02,8],[1.62,27],[2.02,16]].forEach(a=>sw(b,...a));
for(let i=0;i<10;i++)sw(b,3.05+i*.28,i%2?34:10,.23);
[[6.36,20],[6.6,6],[7.1,34],[7.42,18],[7.66,38],[7.92,8],[8.42,16],[8.78,30],[9.08,38],[9.34,8],[10.28,-20],[10.42,40],[10.62,14],[10.86,24]].forEach(a=>sw(q,...a));
// taken off the cloth
tl.fromTo('#doors-in',{scale:1,opacity:1,filter:'blur(0px)'},{scale:1.14,opacity:0,filter:'blur(22px)',duration:.32,ease:'power1.in'},11.18);
leave('t3-w',11.04,.16);
// 4. the lamp was a phone
pressIn('t4-w',11.36,3);
tl.fromTo('#lamp0',{y:0},{y:330,duration:.5,ease:'power2.inOut'},11.3);
tl.fromTo('#lampphone',{opacity:0,y:-420,scale:1.7,rotation:-7,filter:'blur(90px)'},{opacity:1,y:0,scale:1.35,rotation:3,filter:'blur(26px)',duration:.6,ease:'power2.inOut'},11.3);
to(w,11.78,.48,{lift:1},'power2.inOut');to(w,12.26,.12,{lift:.978});to(w,12.38,.16,{lift:1},'sine.inOut');
to(w,13.46,.54,{scr:1000},'power2.inOut');
to(w,14.24,.3,{fing:0},'power3.out');
tl.fromTo('#press',{opacity:0},{opacity:.22,duration:.04,ease:'none'},14.62);tl.to('#press',{opacity:0,duration:.12},14.86);
to(w,14.62,.05,{fing:-.012},'none');to(w,14.88,.2,{fing:1.2},'power2.in');
leave('t4-w',15.1,.16);
to(w,15.1,.3,{lift:0},'power2.in');
tl.to('#lamp0',{y:0,duration:.2,ease:'none'},15.1);
// 5. one key becomes three
to(k0,15.5,.08,{r:5});to(k0,15.6,.08,{r:-6});to(k0,15.7,.08,{r:5});to(k0,15.8,.05,{r:0},'none');
tl.set(k0,{o:0},15.86);kk.forEach((k,i)=>{tl.set(k,{o:1},15.86);to(k,15.86,.2,{x:[150,435,720][i],r:[-5,0,5][i]},'back.out(1.6)');to(k,16.06+i*.03,.12,{r:0})});
// the doors open
const openAt=(i,t)=>{const o=od[i];to(o,t-.42,.12,{kp:0},'power3.in');to(o,t-.18,.15,{kt:-1},'none');to(o,t,.24,{sw:1},'power3.out');to(o,t+.05,.2,{pg:1});
 tl.to(fl[i],{r:1700,duration:.36,ease:'none'},t+.01);
 tl.set(pp[i],{o:1},t+.26);to(pp[i],t+.26,.18,{t:1},'back.out(1.25)')};
openAt(0,16.92);to(ot,18.18,.2,{x:-1200},'power2.inOut');
openAt(1,18.72);to(ot,19.98,.2,{x:-2400},'power2.inOut');
openAt(2,20.5);
to(pp[0],18.18,.2,{x:-1200},'power2.inOut');to(pp[1],19.98,.2,{x:-1200},'power2.inOut');
to(pp[2],22.14,.18,{y:1900},'power2.in');
tl.fromTo('#open-svg',{opacity:1},{opacity:0,duration:.12,ease:'none'},22.20);
tl.to(fl.slice(0,2),{r:0,duration:.01},22.06);tl.to(fl[2],{r:0,duration:.3,ease:'power2.in'},22.14);
// 6. the bow
to(row,22.28,.28,{y:1440},'back.out(1.2)');
tl.set(row,{s:1},0);
[[22.62,36,.26],[23.08,-2,.26],[23.36,12,.24],[24.84,24,.26],[26.4,6,.24],[26.68,16,.3]].forEach(a=>sw(e,...a));
to(e,22.58,.2,{tr:46,hd:16,nx:150,ny:70,fx:-60,fy:110});to(bw,22.62,.2,{cat:13});to(bw,22.66,.2,{bel:-13});to(bw,22.70,.2,{key:5});
to(e,23.02,.2,{tr:0,hd:0,nx:70,ny:70,fx:-70,fy:70});to(bw,23.04,.18,{cat:0,bel:0,key:0});
to(row,23.16,.3,{y:1480,s:.84,x:80},'power2.inOut');
const barY=[1500,1450,1400,1350,1300];
for(let i=0;i<5;i++){tl.fromTo('#bar'+i,{y:900,rotation:i%2?14:-12,transformOrigin:'50% 0%'},{y:0,rotation:0,duration:.24,ease:'back.out(1.15)'},23.08+i*.13);tl.fromTo('#bst'+i,{y:0,opacity:1},{y:1000,opacity:1,duration:.22,ease:'power2.in'},23.88);tl.set('#bst'+i,{opacity:0},24.11)}
tl.fromTo('#eta',{y:900,rotation:4,transformOrigin:'50% 0%'},{y:0,rotation:0,duration:.26,ease:'back.out(1.1)'},23.78);
tl.fromTo('#etast',{y:0,opacity:1},{y:1000,opacity:1,duration:.22,ease:'power2.in'},24.12);tl.set('#etast',{opacity:0},24.35);
pressIn('end-ar',24.18,2,.26);pressIn('btn',24.46,-4,.24);pressIn('bio',24.68,2,.22);
to(e,24.78,.2,{nx:222,ny:-318,hd:-10,tr:-4});to(bw,25.66,.14,{cat:-4});to(bw,25.91,.2,{cat:0});to(e,26.36,.16,{nx:250,ny:-286});to(e,26.61,.16,{nx:204,ny:-330});
tl.to({},{duration:.01},27.74);
draw();
window.__timelines=window.__timelines||{};window.__timelines["main"]=tl;
