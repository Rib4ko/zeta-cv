// small sign-painter toolkit: every line is a brush stroke with a changing width
export const C={tq:'#2BA6A0',tqd:'#1F837F',tql:'#6CC7BC',red:'#C8291E',redd:'#8E1A17',yel:'#F6C12D',yeld:'#D2941A',cream:'#FFF1D0',cremd:'#E3CC9C',navy:'#1E2A44',
 skin:'#E2A273',skinD:'#C37B4C',skinL:'#F4C79E',hair:'#2A1A17',hairL:'#6B4433',steel:'#C9D3D6',steelD:'#8497A0'};
let s=7;export const seed=n=>{s=n};export const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
const R=n=>Math.round(n*10)/10;
export function smooth(p,closed,step=8){const o=[],n=p.length,m=closed?n:n-1;for(let i=0;i<m;i++){const g=k=>closed?p[(k+n)%n]:p[Math.max(0,Math.min(n-1,k))];const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
 for(let j=0;j<step;j++){const t=j/step,u=t*t,v=u*t;o.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*u+(3*b[k]-a[k]-3*c[k]+d[k])*v)))}}if(!closed)o.push(p[n-1]);return o}
export const poly=(p,f,x='')=>`<path d="M${p.map(q=>R(q[0])+' '+R(q[1])).join('L')}Z" fill="${f}" ${x}/>`;
export const blob=(p,f,x='')=>poly(smooth(p,true),f,x);
// brush stroke: w = width, a/b = width at start / end (fraction)
export function br(p,w,f=C.navy,a=.35,b=.15){const q=p.length>2?smooth(p,false):Array.from({length:9},(_,i)=>[p[0][0]+(p[1][0]-p[0][0])*i/8,p[0][1]+(p[1][1]-p[0][1])*i/8]);const L=[],Q=[],n=q.length;const ph=rnd()*6;
 q.forEach((c,i)=>{const d=q[Math.min(n-1,i+1)],e=q[Math.max(0,i-1)];let x=d[0]-e[0],y=d[1]-e[1];const l=Math.hypot(x,y)||1;x/=l;y/=l;const t=i/(n-1);let k=t<.25?a+(1-a)*Math.sin(t/.25*1.57):t>.6?b+(1-b)*Math.cos((t-.6)/.4*1.57):1;k*=1+.1*Math.sin(t*9+ph);L.push([c[0]-y*w/2*k,c[1]+x*w/2*k]);Q.unshift([c[0]+y*w/2*k,c[1]-x*w/2*k])});return poly([...L,...Q],f)}
// closed outline with thick and thin
export function line(p,w,f=C.navy,sm=true){const q=sm?smooth(p,true):p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return Array.from({length:10},(_,j)=>[a[0]+(b[0]-a[0])*j/10,a[1]+(b[1]-a[1])*j/10])});const n=q.length,ph=rnd()*6;const A=[],B=[];for(let i=0;i<=n;i++){const c=q[i%n],d=q[(i+1)%n],e=q[(i-1+n)%n];let x=d[0]-e[0],y=d[1]-e[1];const l=Math.hypot(x,y)||1;x/=l;y/=l;const k=.72+.42*Math.sin(Math.atan2(y,x)-.8)+.12*Math.sin(i/n*25+ph);A.push([c[0]-y*w/2*k,c[1]+x*w/2*k]);B.unshift([c[0]+y*w/2*k,c[1]-x*w/2*k])}return poly([...A,...B],f)}
export const shape=(p,f,w=8)=>blob(p,f)+line(p,w);
export const hard=(p,f,w=8)=>poly(p,f)+line(p,w,C.navy,false);
export const ell=(x,y,a,b,n=26)=>Array.from({length:n},(_,i)=>[x+a*Math.cos(i/n*6.2832),y+b*Math.sin(i/n*6.2832)]);
export const g=(t,c)=>`<g transform="${t}">${c}</g>`;
let id=0;export const clip=(p,c)=>{id++;return `<clipPath id="c${id}">${blob(p,'#000')}</clipPath><g clip-path="url(#c${id})">${c}</g>`};
// painted lettering: extruded shade to the lower right, outline, face, highlight line
export function txt(t,x,y,size,{fill=C.cream,shade=C.red,depth=16,hi='#fff',out=C.navy,ow=10,rtl=true,font='Dub',anchor='middle',dir=1,hl=4}={}){id++;const T=(dx,dy,f,ex='')=>`<text x="${x+dx}" y="${y+dy}" font-family="${font}" font-weight="700" font-size="${size}" text-anchor="${anchor}" ${rtl?'direction="rtl"':''} fill="${f}" ${ex}>${t}</text>`;let o='';
 if(ow&&depth)for(let i=0;i<=depth;i+=2)o+=T(i*dir,i,out,`stroke="${out}" stroke-width="${ow}" stroke-linejoin="round"`);
 for(let i=depth;i>0;i-=1.5)o+=T(i*dir,i,shade);
 if(ow)o+=T(0,0,out,`stroke="${out}" stroke-width="${ow*.62}" stroke-linejoin="round"`);
 o+=`<clipPath id="t${id}">${T(0,0,'#000')}</clipPath>`+T(0,0,hi)+`<g clip-path="url(#t${id})">${T(hl,hl,fill)}</g>`;return o}

// ---- the head. Same face every time, only the hair changes.
export function face({brow=0,smile=1,old=0,blue=1,look=-1}={}){
 const F=[[-108,-60],[-113,20],[-104,92],[-66,149],[-6,166],[58,150],[104,94],[113,15],[107,-70],[60,-140],[0,-155],[-65,-140]];
 const sk=old?'#D08F62':C.skin,sd=old?'#A8663D':C.skinD,sl=old?'#E9B98D':C.skinL;let o='';
 o+=shape([[116,-22],[140,-20],[142,14],[128,46],[108,44]],sk,7)+br([[118,-4],[130,2],[122,26]],6,sd);
 o+=shape([[-110,-16],[-126,-14],[-128,14],[-118,40],[-104,38]],sk,7);
 o+=blob(F,sk);
 o+=clip(F,blob([[128,-120],[74,-60],[84,20],[70,86],[22,140],[-20,190],[120,190],[150,20]],sd)+
  (blue?blob([[-120,58],[-86,72],[-58,112],[-6,128],[50,112],[80,70],[130,40],[120,190],[-120,190]],old?'#A9826B':'#B9906F','opacity=".62"'):'')+
  blob(ell(-76,48,20,12),'#DB8058','opacity=".55"')+Array.from({length:46},(_,i)=>{const t=(i*29%46)/46*6.283*.5,r=.72+(i*17%23)/23*.26;const x=Math.cos(t)*104*r,y=44+Math.sin(t)*116*r;return y>84||Math.abs(x)>70?br([[x,y],[x+2,y+7]],3.4,old?'#80604A':'#7D5F4C',.8,.6):''}).join('')+
  br([[-92,-64],[-94,-10],[-88,34]],15,sl,.3,.2)+br([[-52,-104],[-6,-114],[30,-104]],16,sl,.2,.1));
 o+=line(F,9);
 const e=(x,r)=>{const E=[[x-27*r,-6],[x-10,-22],[x+12,-22],[x+27*r,-4],[x+8,8],[x-12,8]];return blob(E,'#FFF8E6')+clip(E,blob(ell(x+look*8,-7,12.5,14.5),'#3B2114')+blob(ell(x+look*8-3,-12,3.8,4.2),'#fff'))+br([[x-27*r,-7],[x-10,-22],[x+12,-22],[x+27*r,-5]],7,C.navy,.6,.6)+br([[x-20,11],[x,14],[x+20,9]],4,sd)};
 o+=e(-55,.95)+e(43,1.03);
 o+=br([[-93,-36-brow],[-64,-56-brow],[-20,-44]],17,old?'#4C4644':C.hair,.35,.7)+br([[14,-45],[56,-59-brow],[90,-36-brow]],17,old?'#4C4644':C.hair,.7,.3);
 o+=br([[-8,-26],[-20,12],[-31,40],[-20,54],[4,55]],8,'#7C3F22',.2,.5)+br([[14,38],[20,50],[10,58]],7,'#7C3F22')+br([[-14,-6],[-20,24]],9,sl,.2,.2);
 if(smile){o+=blob([[-50,90],[-28,85],[-13,88],[2,85],[30,89],[8,106],[-24,107]],'#A9563C')+br([[-62,82],[-34,92],[-10,95],[14,91],[46,76]],8,C.navy,.4,.4)+br([[-26,118],[-8,122],[12,117]],5,sd);}
 else o+=blob([[-42,92],[-12,86],[24,92],[4,108],[-26,108]],'#B23A2C')+br([[-46,95],[-10,95],[30,95]],7);
 if(old)o+=br([[-84,-86],[-30,-94],[30,-86]],6,sd)+br([[-70,-106],[-20,-112],[24,-108]],5,sd)+br([[-86,60],[-72,84],[-74,104]],6,sd)+br([[64,56],[58,84],[64,106]],6,'#8A4D2C');
 return o}
export const neck=(sh=C.cream,sd=C.cremd)=>shape([[-58,110],[-60,200],[0,250],[66,200],[62,110]],C.skinD,7)+shape([[-62,186],[-150,214],[-215,270],[-240,420],[240,420],[218,268],[150,210],[68,184],[34,250],[2,282],[-30,250]],sh,9)+blob([[110,215],[205,275],[228,400],[150,400],[140,290]],sd)+br([[-62,186],[-60,246],[-2,284],[60,250],[68,184]],9)+br([[-60,244],[-44,300],[-2,284],[40,304],[60,248]],7);
const H=C.hair,L=C.hairL,B='#4A6484';
export const hair={
 wavy:{f:()=>shape([[-118,-20],[-132,-90],[-120,-160],[-70,-204],[10,-212],[84,-194],[128,-140],[132,-70],[118,-10],[108,-60],[92,-92],[52,-86],[8,-112],[-40,-98],[-86,-92],[-104,-62]],H,8)+[[[-100,-130],[-60,-180],[0,-186],[50,-170]],[[-104,-104],[-66,-140],[-14,-150],[34,-128],[76,-120]],[[20,-190],[80,-168],[112,-116]]].map(p=>br(p,9,L,.1,.05)).join('')+br([[-92,-150],[-60,-178],[-20,-188]],7,B,.1,.05)},
 flat:{f:()=>hard([[-118,-14],[-124,-120],[-146,-352],[-60,-362],[60,-360],[148,-372],[128,-120],[118,-12],[104,-60],[94,-112],[-92,-112],[-106,-60]],H,9)+[-116,-84,-48,-12,26,62,98].map((x,i)=>br([[x*.9,-128],[x*1.05,-240],[x*1.14,-338+(i%3)*18]],9,i%3?L:B,.1,.3)).join('')+Array.from({length:11},(_,i)=>br([[-140+i*28,-348],[-142+i*28.5,-374-(i%2)*8]],9,H,.9,.2)).join('')},
 long:{b:()=>shape([[-130,-60],[-120,-170],[-40,-222],[50,-222],[128,-170],[146,-40],[158,120],[190,290],[150,352],[60,330],[-60,330],[-150,350],[-186,290],[-156,120],[-142,20]],H,9)+[[-150,300,-1],[-128,316,-1],[140,300,1],[166,290,1]].map(a=>br([[a[2]*132,20],[a[2]*138,160],[a[0],a[1]]],10,L,.1,.1)).join(''),
  f:()=>shape([[-6,-214],[-80,-198],[-128,-130],[-140,0],[-150,130],[-168,250],[-122,266],[-104,120],[-104,-20],[-70,-110],[-8,-162],[62,-112],[104,-20],[110,120],[126,262],[172,250],[154,130],[144,0],[130,-130],[78,-200]],H,8)+[-1,1].map(k=>br([[k*8,-196],[k*84,-150],[k*122,-20],[k*128,120],[k*142,236]],10,k<0?B:L,.1,.05)+br([[k*8,-180],[k*70,-134],[k*110,-30],[k*114,80]],7,L,.1,.05)).join('')},
 curls:{b:()=>{seed(5);let o='';for(const[r,n]of[[205,17],[150,13]])for(let i=0;i<n;i++){const a=i/n*6.283;const y=-96+Math.sin(a)*r*.98;if(y<110)o+=shape(ell(Math.cos(a)*r,y,54+rnd()*10,52+rnd()*10,14),H,8)}return o+blob(ell(0,-96,190,180),H)},
  f:()=>{seed(9);let o='';for(let i=0;i<8;i++){const x=-104+i*30;o+=shape(ell(x,-112-26*Math.sin(i/7*3.14),32,30,12),H,6)}
   for(let i=0;i<40;i++){const a=rnd()*6.283,r=100+rnd()*125,x=Math.cos(a)*r,y=-120+Math.sin(a)*r;if(y>-120&&Math.abs(x)<150||y>60)continue;const k=13+rnd()*9;o+=br([[x-k,y+4],[x-k*.5,y-k],[x+k*.7,y-k*.7],[x+k*.6,y+k*.5],[x-k*.2,y+k*.4]],7,i%4?L:B,.3,.1)}return o}},
 part:{f:()=>shape([[-8,-196],[-76,-190],[-134,-140],[-150,-60],[-176,-6],[-222,-22],[-196,34],[-136,36],[-110,-20],[-84,-84],[-6,-150],[72,-84],[104,-20],[134,36],[196,34],[224,-22],[178,-6],[150,-60],[132,-140],[70,-192]],H,8)+br([[-5,-200],[-7,-150]],9,C.skinL,.8,.6)+[-1,1].map(k=>[0,1,2].map(i=>br([[k*(14+i*4),-184+i*13],[k*(80-i*6),-150+i*22],[k*(126-i*8),-60+i*10],[k*(170-i*22),12+i*4]],7,i==1?B:L,.1,.05)).join('')).join('')},
 mohawk:{f:()=>{let o=clip([[-118,-10],[-126,-90],[-90,-160],[0,-190],[90,-160],[126,-90],[118,-10],[104,-70],[60,-112],[0,-122],[-60,-112],[-104,-70]],blob([[-118,-10],[-126,-90],[-90,-160],[0,-190],[90,-160],[126,-90],[118,-10],[104,-70],[60,-112],[0,-122],[-60,-112],[-104,-70]],'#8B7A78')+Array.from({length:60},(_,i)=>{const x=-120+(i*37)%240;return br([[x,-20-(i*53)%150],[x+3,-34-(i*53)%150]],4,'#5B4C50',.6,.4)}).join(''));
  o+=line([[-118,-10],[-126,-90],[-90,-160],[0,-190],[90,-160],[126,-90],[118,-10],[104,-70],[60,-112],[0,-122],[-60,-112],[-104,-70]],6);
  const sp=[[-52,-116]];for(let i=0;i<7;i++){sp.push([-84+i*28-14+i*1.5,-236-90*Math.sin((i+.6)/7*3.1)-(i%2)*10]);sp.push([-66+i*24,-214-52*Math.sin((i+1)/7*3.1)])}sp.push([56,-116],[0,-98]);
  return o+hard(sp,H,8)+[-36,-14,10,34].map((x,i)=>br([[x,-126],[x*1.3,-220],[x*1.7,-300+Math.abs(x)*.7]],8,i%2?C.red:L,.1,.1)).join('')}},
 slick:{f:()=>shape([[-116,-10],[-126,-80],[-150,-150],[-164,-226],[-110,-286],[0,-300],[96,-262],[142,-190],[148,-90],[124,0],[108,-60],[84,-110],[20,-122],[-50,-112],[-98,-86]],H,9)+[0,1,2,3].map(i=>br([[-92+i*26,-112-i*3],[-134+i*24,-186-i*8],[-84+i*22,-256+i*8],[10+i*16,-268+i*18],[104-i*2,-200+i*20],[126-i*4,-90+i*8]],i==1?15:9,i==1?'#9FB6C8':i==3?B:L,.05,.05)).join('')+br([[-140,-216],[-108,-262],[-50,-276]],15,'#EAF2F4',.2,.1)}};
export const head=(k,o)=>(hair[k].b?hair[k].b():'')+neck(o?.sh,o?.sd)+face(o)+hair[k].f();
