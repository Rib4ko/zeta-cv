// Card puppets and scenery, as SVG strings. Every "cut" is a real hole (mask / evenodd): whatever is behind shows through.
export const INK='#1C0F0A', LEATHER='#7E3310', FAR='#A9521C';
let mid=0;
// a card piece: solid shapes minus cut shapes
export const card=(solid,cuts,fill=INK)=>{const id='m'+(++mid);
 return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="4000"><g fill="#fff" stroke="none">${solid}</g><g fill="#000" stroke="#000" stroke-width="0">${cuts}</g></mask><g mask="url(#${id})"><rect x="-2000" y="-2000" width="6000" height="4000" fill="${fill}"/></g>`};
const p=(d,x='')=>`<path d="${d}" ${x}/>`;
const c=(x,y,r,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" ${a}/>`;
const line=(d,w=5)=>`<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wline=(d,w=5)=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const pin=(x=0,y=0)=>c(x,y,9)+c(x,y,4.5,'fill="#fff"');
const dia=(x,y,a,b)=>p(`M${x} ${y-b}L${x+a} ${y}L${x} ${y+b}L${x-a} ${y}Z`);
const tri=(x,y,w,h)=>p(`M${x-w/2} ${y}L${x+w/2} ${y}L${x} ${y-h}Z`);
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const flower=(x,y,r,n=6)=>row(n,i=>{const a=i*360/n;return `<ellipse cx="${x}" cy="${y-r*.62}" rx="${r*.2}" ry="${r*.36}" transform="rotate(${a} ${x} ${y})"/>`})+c(x,y,r*.16);

// ---------- the girl (hip at 0,0; feet at y 258) ----------
export function girl(id,{key='plain',slipper=false,sad=false}={}){
 const head=card(
  // face: small nose, full lips, round chin
  p('M-24 14L-28 -34C-76 -44 -96 -90 -90 -132C-84 -186 -40 -208 10 -204C50 -201 70 -180 74 -152C77 -138 74 -128 77 -120C82 -110 98 -100 98 -91C98 -84 88 -82 82 -80C80 -75 91 -70 90 -63C89 -58 82 -57 80 -54C87 -50 86 -42 79 -38C76 -34 77 -27 72 -19C64 -4 44 2 24 0L24 14Z')
  // hair drawn back, a loose lock on the forehead
  +p('M72 -160C76 -196 44 -232 -8 -234C-74 -236 -118 -190 -114 -132C-112 -96 -98 -64 -66 -56C-44 -52 -22 -66 -10 -90L20 -150Z')+p('M44 -206C74 -200 90 -176 84 -146C80 -160 70 -172 52 -178Z'),
  p('M20 -112C32 -136 60 -136 74 -115C60 -99 34 -99 20 -112Z')+c(52,-117,10,'fill="#fff"')+c(49,-121,3)+line('M66 -128L78 -139M54 -133L62 -147M40 -132L42 -146',4.5)+line('M70 -152C62 -162 48 -164 36 -158',5)
  +(sad?line('M80 -52C70 -50 62 -44 58 -36',5):line('M82 -51C70 -44 56 -48 51 -62',5.5))+c(34,-78,8)
  +line('M-14 -112C-34 -124 -40 -88 -20 -82C-12 -80 -14 -94 -22 -94',5.5)+c(-19,-62,8)+dia(-19,-40,6,11)
  +line('M56 -190C14 -220 -56 -212 -90 -136',5)+line('M50 -174C6 -196 -44 -186 -78 -106',5)+line('M36 -158C2 -172 -34 -160 -58 -100',5)+flower(-66,-192,19)+pin());
 const plait=card(row(7,i=>`<ellipse cx="${i%2?7:-7}" cy="${14+i*31}" rx="${35-i*2.3}" ry="24" transform="rotate(${i%2?-24:24} ${i%2?7:-7} ${14+i*31})"/>`)
  +p('M0 222L-40 204L-40 250ZM0 222L40 204L40 250Z')+c(0,227,13)+p('M-13 232C-30 262 -22 292 -4 314C14 294 30 262 13 232Z'),
  row(6,i=>line(i%2?`M${-22+i*1.6} ${18+i*31}C-6 ${40+i*31} 12 ${38+i*31} ${24-i*2} ${28+i*31}`:`M${22-i*1.6} ${18+i*31}C6 ${40+i*31} -12 ${38+i*31} ${-24+i*2} ${28+i*31}`,5))+line('M-5 252L-6 288M6 252L6 284',4)+dia(-28,227,4,9)+dia(28,227,4,9)+pin());
 const torso=card(
  p('M-24 -206C-52 -198 -58 -170 -56 -130C-54 -96 -46 -74 -46 -48C-66 10 -98 80 -122 150L124 150C100 80 66 10 48 -48C50 -76 60 -100 58 -132C56 -174 46 -198 22 -206Z'),
  pin(0,-170)+line('M-22 -194C-8 -180 10 -180 22 -194',5)
  +row(4,i=>c(12+i,-142+i*22,4.6))+line('M28 -166C40 -140 36 -110 30 -84',4.5)+line('M-34 -140C-40 -118 -36 -96 -30 -82',4.5)
  +row(6,i=>dia(-36+i*15,-50,5.4,9))+line('M-47 -66L48 -66M-49 -34L50 -34',4.5)
  +line('M-30 -14C-40 20 -56 60 -70 92M34 -14C44 20 58 60 72 92M2 -14L2 26',4.5)+flower(0,54,31,8)+dia(-34,64,7,16)+dia(36,64,7,16)
  +line('M-98 102L100 102',4.5)+row(14,i=>`<path d="M${-103+i*15.6} 138v-12a5.4 7 0 0 1 10.8 0v12z"/>`));
 const bag=`<g transform="translate(-46,22) scale(.86)">`+card(p('M-46 -8Q-46 -18 -36 -18L36 -18Q46 -18 46 -8L42 60Q0 78 -42 60Z')+row(5,i=>wline(`M${-32+i*16} 60L${-34+i*17} 92`,6)),p('M-36 -6L36 -6L26 20Q0 34 -26 20Z')+flower(0,48,17)+c(0,10,7,'fill="#fff"'))+`</g>`;
 const strap=`<path d="M24 -200C10 -120 -18 -50 -40 10" fill="none" stroke="var(--lit)" stroke-width="5"/>`;
 const thigh=card(p('M-34 -16C-34 -36 34 -36 34 -16L26 112Q0 128 -26 112Z'),pin(0,100)+line('M-16 70L14 70',4));
 const shin=card(p('M-22 -12C-22 -28 22 -28 22 -12L15 78L20 92C38 96 62 104 78 92C84 88 90 94 86 102C78 118 40 118 -20 118C-30 118 -28 96 -20 88Z'),pin()+line('M-14 90C0 100 16 98 24 98',4.5)+row(3,i=>c(36+i*11,107,2.6)));
 const upper=(f)=>card(p('M-26 0C-28 -36 28 -36 26 0L32 148C30 176 -30 176 -32 148Z'),pin()+pin(0,150)+row(3,i=>dia(0,46+i*26,7,10)),f);
 const fore=(f)=>card(p('M-29 0C-29 -34 29 -34 29 0L22 104L-24 104Z')+p('M-15 100L-17 140C-20 172 18 176 20 150L18 128C28 126 32 112 22 108L15 100Z'),pin()+line('M-23 88L22 88',5)+row(3,i=>tri(-14+i*14,80,11,14)),f);
 const arm=(a,f)=>`<g transform="translate(0,-170)"><g id="${id}-${a}1"><g transform="scale(1,1.1)">${upper(f)}</g><g transform="translate(0,165)"><g id="${id}-${a}2"><g transform="scale(1,1.1)">${fore(f)}</g></g></g></g></g>`;
 const leg=(l,x)=>`<g transform="translate(${x},36)"><g id="${id}-${l}1">${thigh}<g transform="translate(0,100)"><g id="${id}-${l}2">${shin}</g></g></g></g>`;
 return `<g id="${id}">
  <path id="${id}-stick" d="M0 60L0 1500" stroke="${INK}" stroke-width="10"/>
  ${leg('lf',12)}${leg('ln',-12)}
  <g id="${id}-up">
   ${arm('af',LEATHER)}
   <g id="${id}-key">${bigKey(id+'k',key)}</g>
   ${torso}${bag}${strap}
   <g transform="translate(0,-196)"><g id="${id}-head"><g transform="translate(-66,-74)"><g id="${id}-plait"><g transform="scale(.92)">${plait}</g></g></g><g transform="scale(.88)">${head}</g>${slipper?`<g id="${id}-slip">${belgha()}</g>`:''}</g></g>
   ${arm('an')}
  </g></g>`;
}
// ---------- keys. origin mid-shank, bow at left, bit hanging down at right. length 800 ----------
const bow=()=>card(c(-300,0,104)+c(-300,-104,24)+c(-300,104,24)+c(-404,0,24)+p('M-205 -26L-170 -34L-170 34L-205 26Z')+p('M-160 -28h16v56h-16z'),
  flower(-300,0,78,8)+row(16,i=>{const a=i/16*6.283;return c(-300+Math.cos(a)*88,Math.sin(a)*88,4.5)})+c(-300,-106,9)+c(-300,106,9)+c(-406,0,9));
export function bigKey(id,kind='plain'){
 return `${bow()}<path id="${id}-shank" d="M-150 0Q40 0 236 0" fill="none" stroke="${INK}" stroke-width="36"/>
 ${kind==='plain'?card(p('M225 -18L392 -18C414 -18 414 18 392 18L385 18L385 168L352 168L352 120L332 120L332 168L290 168L290 96L268 96L268 140L240 140L240 18L225 18Z'),dia(312,62,13,17)+c(270,46,8)+c(357,46,8)+c(357,90,8)+line('M236 -4L382 -4',4)):`<g>${cvBit(kind)}</g>`}`}
// bits whose teeth are the lines of the three CVs. Written for a key standing upright: bow up, teeth to the right.
// rows: [length, thickness, gap after]
const ROWS={
 1:[[150,26,9],[118,13,9],[170,9,16],[182,12,20],[128,16,9],[168,11,8],[104,11,8],[92,11,16],[120,16,9],[116,11,20],[140,16,9],[158,11,20],[180,12,0]],
 2:[[168,74,18],[70,15,9],[160,11,17],[128,15,9],[112,11,8],[118,11,14],[110,15,9],[84,11,8],[106,11,8],[78,11,18],[122,15,9],[138,11,0]],
 3:[[170,26,9],[178,13,17],[196,11,9],[90,11,17],[188,16,9],[160,11,8],[190,11,8],[182,11,16],[172,16,9],[186,11,17],[126,16,9],[150,11,0]]};
export function cvTeeth(kind){let y=0;const o=ROWS[kind].map(([l,h,g])=>{const s=`<rect x="0" y="${y}" width="${l+22}" height="${h}" rx="${Math.min(5,h/2)}"/>`;y+=h+g;return s}).join('');return {o,h:y}}
export function uprightKey(id,kind){ // origin at the bottom end of the shank; 1000 tall
 const {o,h}=cvTeeth(kind), top=-h-26, spine=kind==3?74:34, x0=-spine/2;
 return `<g id="${id}">${`<g transform="translate(0,-1000) rotate(90) translate(404,0)">${bow()}</g>`}
  <rect x="-18" y="-785" width="36" height="${785+top*1.15+40}" fill="${INK}"/>
  <g transform="scale(1.15)">${card(`<rect x="${x0}" y="${top}" width="${spine}" height="${-top}" rx="12"/><rect x="${x0-16}" y="${top-40}" width="${spine+32}" height="18" rx="5"/><g transform="translate(${-x0-14},${top+8})">${o}</g>`,
   kind==2?c(56,top+46,25)+line(`M96 ${top+34}L156 ${top+34}`,9)+line(`M96 ${top+56}L128 ${top+56}`,6):
   kind==3?c(0,top+48,24)+row(4,i=>line(`M-22 ${top+104+i*22}L${[20,8,14,2][i]} ${top+104+i*22}`,6))+row(3,i=>line(`M-22 ${top+214+i*20}L${[18,12,16][i]} ${top+214+i*20}`,6)):
   ``)}</g>
  </g>`}
const cvBit=k=>'';
// ---------- belgha (a slipper), sole on y 0, ~200 wide ----------
export const belgha=(fill=INK)=>card(p('M-106 4C-118 -4 -118 -28 -102 -30C-84 -32 -66 -24 -46 -26C-34 -62 -4 -72 22 -62C56 -48 78 -26 104 -28C116 -29 122 -36 127 -46C136 -22 122 4 92 4Z'),line('M-40 -24C-28 -34 -24 -46 -22 -56',4)+line('M-98 -14C-60 -8 60 -8 100 -12',4)+flower(4,-36,21)+row(5,i=>c(38+i*11,-32+i*4,3.2))+line('M-90 -8L70 -8',4),fill);
// ---------- cat: sits, looks right, base on y 0 ----------
export const cat=(id)=>`<g id="${id}"><path id="${id}-tail" d="M-40 -14C-92 -6 -84 60 -104 96" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>`+
 card(p('M-52 2C-78 -44 -54 -104 -16 -116C-24 -132 -22 -148 -16 -156L-16 -194L8 -170L28 -170L50 -194L52 -152C60 -132 50 -116 34 -110C40 -76 48 -40 46 2Z')+wline('M56 -136L84 -142',3)+wline('M56 -130L84 -128',3),
 p('M-8 -146C-2 -158 12 -158 16 -144C8 -138 -2 -138 -8 -146Z')+c(8,-148,4.5,'fill="#fff"')+p('M26 -144C32 -156 44 -154 46 -142C40 -136 32 -138 26 -144Z')+c(39,-147,4.5,'fill="#fff"')+line('M18 -128L24 -124L30 -128',4)+line('M-34 -74C-20 -70 -10 -58 -8 -44',4)+line('M-42 -54C-28 -50 -20 -40 -18 -28',4)+line('M22 -6L22 -36',4)+row(4,i=>c(2+i*9,-106+(i%3?3:0),3)))+`</g>`;

// ---------- doors: ground at y 0, centred on x 0 ----------
// each returns {frame, leaf(s), open: opening path, w,h}
const arch1='M-206 0L-206 -430C-252 -480 -250 -640 -120 -700C-50 -732 50 -732 120 -700C250 -640 252 -480 206 -430L206 0Z';
const arch2='M-150 0L-150 -640C-150 -740 -70 -790 0 -850C70 -790 150 -740 150 -640L150 0Z';
const arch3='M-290 0L-290 -470L-262 -508L262 -508L290 -470L290 0Z';
export const OPEN={1:arch1,2:arch2,3:arch3};
const studs=(x0,x1,y0,y1,dx,dy)=>{let s='';let k=0;for(let y=y0;y<=y1;y+=dy,k++)for(let x=x0+(k%2?dx/2:0);x<=x1;x+=dx)s+=c(x,y,5.5);return s};
const lock=(x,y)=>dia(x,y-40,8,11)+c(x,y-8,13)+p(`M${x-7} ${y}L${x+7} ${y}L${x+12} ${y+34}L${x-12} ${y+34}Z`)+line(`M${x-34} ${y-66}L${x+34} ${y-66}L${x+34} ${y+58}L${x-34} ${y+58}Z`,5);
const khamsa=(x,y)=>line(`M${x-26} ${y}C${x-26} ${y-34} ${x+26} ${y-34} ${x+26} ${y}`,8)+[-18,-6,6,18].map((d,i)=>line(`M${x+d*.8} ${y+30}L${x+d} ${y+[70,80,80,70][i]}`,9)).join('')+p(`M${x-20} ${y+2}L${x+20} ${y+2}L${x+18} ${y+40}L${x-18} ${y+40}Z`);
export function door(n,id){
 let frame,leaf,hinge;
 if(n===1){
  frame=card(p('M-318 0L-318 -840L-290 -840L-290 -880L-250 -880L-250 -840L-196 -840L-196 -880L-156 -880L-156 -840L-102 -840L-102 -880L-62 -880L-62 -840L-20 -840L-20 -884L20 -884L20 -840L62 -840L62 -880L102 -880L102 -840L156 -840L156 -880L196 -880L196 -840L250 -840L250 -880L290 -880L290 -840L318 -840L318 0Z'),
   p(arch1)+row(17,i=>{const a=Math.PI*(1.13-i/16*1.26);return dia(Math.cos(a)*252,-545-Math.sin(a)*222,9,9)})+row(21,i=>tri(-290+i*29,-790,20,22))+line('M-300 -776L300 -776',5)+line('M-300 -824L300 -824',5)
   +flower(-262,-722,34)+flower(262,-722,34)+[-262,262].map(x=>row(4,i=>dia(x,-60-i*84,17,30)+c(x,-102-i*84,5))+line(`M${x-34} -20L${x-34} -380M${x+34} -20L${x+34} -380`,4)).join(''));
  leaf=card(p(arch1),studs(-176,176,-650,-520,44,36)+line('M-206 -476L206 -476',5)+line('M-190 -30L-190 -450L20 -450L20 -30Z',5)+studs(-160,-10,-420,-60,50,60)+khamsa(-84,-300)+lock(128,-300)+studs(50,190,-440,-400,40,60)+studs(50,190,-200,-40,40,40),LEATHER);
  hinge=-206;
 }else if(n===2){
  frame=card(p('M-236 0L-236 -910L-200 -960L-160 -910L-120 -960L-80 -910L-40 -960L0 -1004L40 -960L80 -910L120 -960L160 -910L200 -960L236 -910L236 0Z'),
   p(arch2)+[-194,194].map(x=>row(9,i=>(i%2?c(x,-60-i*78,12):dia(x,-60-i*78,14,30)))+line(`M${x-26} -20L${x-26} -760M${x+26} -20L${x+26} -760`,4)).join('')+row(5,i=>flower(-160+i*80,-880,[22,0,28,0,22][i]||1))+line('M-220 -40L-220 -900M220 -40L220 -900',3));
  leaf=card(p(arch2),
   `<rect x="-104" y="-650" width="208" height="150" rx="6"/>`+row(5,i=>dia(-88+i*44,-704,9,15))+c(0,-764,16)+line('M-124 -470L124 -470M-124 -680L124 -680',5)+line('M-116 -440L116 -440L116 -30L-116 -30Z',5)
   +flower(-52,-370,38)+flower(-52,-230,38)+flower(-52,-92,38)+lock(62,-236)+row(3,i=>dia(62,-410+i*34,8,12))+row(3,i=>dia(62,-140+i*36,8,12)),LEATHER)
   +`<g id="${id}-eyebox"><g id="${id}-eye">${card(p('M-98 -578C-50 -640 50 -640 98 -578C50 -522 -50 -522 -98 -578Z')+[-60,-30,0,30,60].map((x,i)=>wline(`M${x} ${-622+Math.abs(x)*.25}L${x*1.25} ${-644+Math.abs(x)*.2}`,6)).join(''),p('M-78 -578C-40 -620 40 -620 78 -578C40 -540 -40 -540 -78 -578Z')+`<g id="${id}-pupil">${c(0,-580,24,'fill="#fff"')}${c(-8,-588,6)}</g>`)}</g>
   <path id="${id}-shut" d="M-108 -654L108 -654L108 -496L-108 -496Z" fill="${INK}"/><path d="M-52 -650V-500M0 -650V-500M52 -650V-500M-104 -575H104" stroke="${INK}" stroke-width="7"/><path d="M-106 -652H106V-498H-106Z" fill="none" stroke="${INK}" stroke-width="12"/></g>`;
  hinge=-150;
 }else{
  // wide shop front: lintel, awning of scallops, roof tiles
  frame=card(p('M-372 0L-372 -640L372 -640L372 0Z')+p('M-400 -640L-384 -686L384 -686L400 -640Z')+row(17,i=>`<rect x="${-392+i*46.2}" y="-712" width="38" height="46" rx="16"/>`),
   p(arch3)+row(13,i=>p(`M${-348+i*54} -616h42v22a21 21 0 0 1 -42 0z`))+line('M-350 -546L350 -546',5)+row(12,i=>dia(-330+i*60,-528,8,9))+[-331,331].map(x=>row(4,i=>flower(x,-70-i*108,28)+c(x,-124-i*108,5))).join('')+row(16,i=>line(`M${-373+i*46.2+8} -700v18`,4)));
  const half=(s)=>card(p(s<0?'M-290 0L-290 -470L-262 -508L-3 -508L-3 0Z':'M290 0L290 -470L262 -508L3 -508L3 0Z'),
   [60,118,176,234].map(x=>line(`M${s*x} -20L${s*x} -486`,4)).join('')+[-110,-400].map(y=>`<rect x="${s<0?-280:22}" y="${y-13}" width="258" height="26" rx="4" fill="#fff"/>`+row(6,i=>c(s*(44+i*42),y,5.5))).join('')+(s>0?lock(72,-236):khamsa(-80,-300)),LEATHER);
  return {frame,leaf:`<g id="${id}-L">${half(-1)}</g><g id="${id}-R">${half(1)}</g>`,hinge:-290};
 }
 return {frame,leaf:`<g id="${id}-L">${leaf}</g>`,hinge};
}
// ---------- town ----------
const win=(x,y,w,h,g=1)=>{const k=w/2;return p(`M${x-k} ${y}V${y-h+k}A${k} ${k} 0 0 1 ${x+k} ${y-h+k}V${y}Z`)+(g?`<g fill="none" stroke="#fff" stroke-width="5"><path d="M${x} ${y}V${y-h}M${x-k/2} ${y}V${y-h}M${x+k/2} ${y}V${y-h}"/>${row(Math.floor(h/26),i=>`<path d="M${x-k} ${y-14-i*26}H${x+k}"/>`)}</g>`:'')};
const cren=(x,w,y,n)=>{let d=`M${x} 0V${y}`;const u=w/(2*n-1);for(let i=0;i<n;i++){d+=`V${y-26}h${u*.3}v-14h${u*.4}v14h${u*.3}V${y}`;if(i<n-1)d+=`h${u}`}return p(d+'V0Z')};
// the street the boy walks in: 3000 wide, ground at y 0
export const midStreet=()=>card(
  cren(-140,350,-760,5)+cren(200,170,-250,3)
  +p('M960 0V-600H1000V-640H1290V-600H1330V0Z')+cren(1330,520,-430,7)
  +p('M1850 0V-690H1880V-730H2170V-690H2200V0Z')+cren(2200,420,-300,6)+cren(2620,400,-740,5)
  +p('M340 0V-196H960V0Z')
  // laundry line and awning
  +wline('M1290 -560C1450 -500 1700 -510 1860 -590',5)+p('M1400 -526l74 10l-6 96l-76 -10zM1510 -510h60l8 70h-24v60h-28v-60h-24zM1640 -512l84 -10l6 60l-84 10z')
  +wline('M560 -196v-70',10)+p('M560 -330C520 -330 500 -290 512 -262H608C620 -290 600 -330 560 -330Z'),
  win(-20,-470,96,170)+win(110,-470,96,170)+p('M-30 0V-240A66 66 0 0 1 102 -240V0Z')+row(8,i=>dia(-116+i*42,-700,10,12))+line('M-130 -660H200',5)
  +row(9,i=>p(`M${372+i*66} -30v-60a20 20 0 0 1 40 0v60z`))+row(17,i=>tri(360+i*36,-136,24,28))+line('M345 -124H955',5)
  +win(1064,-380,86,160)+win(1226,-380,86,160)+p('M1076 0V-210A70 70 0 0 1 1216 -210V0Z')+row(7,i=>flower(1010+i*45,-570,20))+line('M965 -530H1325',5)
  +p('M1450 0V-220C1420 -270 1450 -350 1590 -360C1730 -350 1760 -270 1730 -220V0Z')+row(14,i=>dia(1352+i*37,-396,8,10))
  +win(1950,-440,92,170)+win(2098,-440,92,170)+p('M1960 0V-230A66 66 0 0 1 2092 -230V0Z')+line('M1855 -620H2195',5)+row(8,i=>dia(1876+i*43,-652,10,12))
  +row(4,i=>p(`M${2240+i*96} 0V-120A34 34 0 0 1 ${2308+i*96} -120V0Z`))+win(2740,-460,96,170)+win(2890,-460,96,170),LEATHER);
export const farTown=()=>`<path fill="${FAR}" fill-rule="evenodd" d="M-200 0V-520H-60V-600H120V-470H300V-560H420V-900H400V-926H424V-1010H436V-1050H464V-1010H476V-926H500V-900H480V-560H640V-430H760V-520H980V-610H1080V-480H1260V-580H1500V-450H1640V-820H1622V-846H1644V-910C1644 -940 1700 -940 1700 -910V-846H1722V-820H1704V-450H1900V-600H2100V-470H2500V0Z M432 -860h36v-50a18 18 0 0 0 -36 0zM40 -500h40v-40a20 20 0 0 0 -40 0zM860 -430h40v-40a20 20 0 0 0 -40 0zM1010 -520h34v-40a17 17 0 0 0 -34 0zM1340 -480h50v-40a25 25 0 0 0 -50 0zM1654 -770h36v-60a18 18 0 0 0 -36 0z"/>
 <g transform="translate(700,-440)" fill="none" stroke="${FAR}" stroke-width="17" stroke-linecap="round"><path d="M0 80C10 -40 -10 -150 6 -260"/><path stroke-width="13" d="M6 -260C-40 -330 -110 -310 -130 -240M6 -260C-20 -360 -90 -380 -140 -340M6 -260C20 -370 90 -380 140 -330M6 -260C60 -330 120 -300 136 -236M6 -260C0 -340 10 -390 30 -410"/></g>`;
// the strip the puppets walk on; y 0 is the ground, goes down 170
export const ground=(w=1300)=>card(`<path d="M-100 0H${w}V150${row(Math.ceil((w+100)/52),i=>`a26 24 0 0 1 -52 0`)}Z"/>`,
  line(`M-100 20H${w}`,5)+row(Math.ceil(w/46)+2,i=>p(`M${-84+i*46+(i*7%5)} 44l${20+(i*5%7)} -2l4 ${24+(i*3%5)}l-${26+(i*5%7)} 2z`))+line(`M-100 88H${w}`,4)+row(Math.ceil(w/34)+2,i=>tri(-90+i*34,132,22,28)));
// puppeteer's fist round a stick, seen as a soft shadow from below; stick at x 0, fist top at y 0
export const fist=()=>`<path fill="#3A170A" d="M-58 34C-66 2 -30 -16 0 -12C26 -20 62 -4 66 26C84 34 86 62 72 74C84 88 78 112 64 118C70 134 60 150 48 152C70 220 92 300 100 420H-104C-96 300 -92 230 -70 180C-96 150 -92 70 -58 34Z"/><path d="M-6 28C20 22 44 24 64 28M-8 74C20 68 46 70 70 74M-6 118C18 112 40 114 62 118" stroke="#8C4516" stroke-width="6" fill="none" stroke-linecap="round"/>`;
