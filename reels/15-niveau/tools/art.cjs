// node tools/art.cjs sheet|frames t1,t2.. out.png  : fast previews of the canvas, no browser
const fs=require('fs'),path=require('path'),sharp=require('../../../node_modules/sharp');const d=path.join(__dirname,'../src');
const have=f=>fs.existsSync(path.join(d,f));
const src=['core.js','actors.js','world.js','game.js'].filter(have).map(f=>fs.readFileSync(path.join(d,f),'utf8')).join('\n');
const [,,mode,arg,out,scale]=process.argv;
function png(b,z,bg){const o=Buffer.alloc(b.w*b.h*3);return {o,b};}
const api=new Function(src+`;return {Buf,blit,puppet,LEGS,RUN,WALK,FRIEND,FAR,MID,NEAR,GATE,rect,text,textC,flyPhone,cat,sign,gate,lift,HAND,art,heart,RGB,run,SKYT,NT,render:typeof render==='undefined'?null:render};`)();
function toPng(b,z){const o=Buffer.alloc(b.w*b.h*3);for(let i=0;i<b.d.length;i++){const c=api.RGB[b.d[i]]||[255,0,255];o[i*3]=c[0];o[i*3+1]=c[1];o[i*3+2]=c[2];}return sharp(o,{raw:{width:b.w,height:b.h,channels:3}}).resize(b.w*z,b.h*z,{kernel:'nearest'}).png();}
(async()=>{
 if(mode==='sheet'){ const A=api,b=A.Buf(300,190);b.d.fill(12-0);A.rect(b,0,0,300,190,'m');const L=A.LEGS;
  const f=['ok','joy','wow','up','ouch','sad','flat','det'];f.forEach((k,i)=>A.puppet(b,22+i*36,60,{face:k,fa:[-3,6,0,11],ba:[2,5,5,10],fh:i==0?'cv0':null}));
  A.puppet(b,310-300+14,120,{face:'joy',front:1,fa:[8,-2,12,-12],ba:[-8,-2,-12,-12]});
  for(let i=0;i<6;i++){const r=[A.RUN[i],A.RUN[(i+3)%6]];A.puppet(b,60+i*36,120,{legs:r,lean:2,hy:-13-(i%3==1?1:0),face:'det',fa:[[-6,3,-9,6],[-3,5,-2,9],[2,5,6,8],[4,4,9,3],[2,5,6,8],[-3,5,-2,9]][i],ba:[4,4,8,3]});}
  A.puppet(b,22,182,{legs:L.jump,hy:-15,face:'joy',fa:[6,-6,9,-16],ba:[5,-5,8,-14],fh:'cv1'});A.puppet(b,62,182,{legs:L.squat,hy:-9,face:'ouch',fa:[-6,3,-9,6],ba:[6,3,9,6],sq:1});
  A.puppet(b,104,182,{legs:L.sit,hy:-13,face:'ok',fa:[3,5,9,2],ba:[4,5,10,2],fh:'tel'});A.puppet(b,150,182,{who:A.FRIEND,face:'cool',fa:[-3,6,0,11],ba:[8,-1,12,-9]});A.flyPhone(b,195,150,.1);A.cat(b,220,182,.1);A.art(b,A.HAND,245,160);
  await toPng(b,5).toFile(out);return;}
 if(mode==='world'){ const A=api,b=A.Buf(900,320);const cx=+arg;A.blit(b,A.NEAR,-cx-60,-A.NT); A.gate(b,cx,0,{});A.sign(b,cx,0,{roll:1,n:99});await toPng(b,2).toFile(out);return;}
 const ts=arg.split(',').map(Number),z=+scale||2,m=A=>A;const cols=Math.min(ts.length,z>=4?2:6),rows=Math.ceil(ts.length/cols);const comps=[];
 for(let i=0;i<ts.length;i++){const b=api.Buf(180,320),o=api.Buf(180,320);api.render(ts[i],b,o);api.blit(b,o,0,0);comps.push({input:await toPng(b,z).toBuffer(),left:(i%cols)*(180*z+6),top:Math.floor(i/cols)*(320*z+6)});}
 await sharp({create:{width:cols*(180*z+6),height:rows*(320*z+6),channels:3,background:'#0f0'}}).composite(comps).png().toFile(out);
})();
