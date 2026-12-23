// ---- the film ---------------------------------------------------------------------------------
var T={jump2:.92,unroll:.95,type:1.1,drop:2.72,wind:3.1,thr:3.34,hitGate:3.6,hitFace:3.88,slide:4.3,tel:4.2,runEnd:5.2,box:5.25,telGo:6.75,h2:6.85,boy:6.8,inLift:7.72,rise:8.55,h3:8.9,
 over:9.15,cont:10.1,c2:10.45,c1:10.8,press:11.08,bench:11.25,win:11.75,scroll:12.95,tapRow:13.55,tapBtn:14.0,cv:14.2,cvEnd:15.85,cut5:16.3,plat:16.42,leap:18.42,court:19.05,pan:20.3,here:21.0,whip:22.6,swap:23.12};
var DUR=26.9;
var JUMPS=[[17.05,17.27,44,214],[17.3,17.52,50,187],[17.55,17.77,86,160],[17.8,18.02,116,133],[18.05,18.27,86,106]]; // start,end,x,y of each platform top
function bg(b,cx,cy){ blit(b,FAR,0,0,{sx:Math.round(cx*.15)+4,sy:SKYT+Math.round(cy*.3),sw:180,sh:320}); blit(b,MID,0,96-Math.round(cy*.7),{sx:Math.round(cx*.4)+14,sw:180}); }
function near(b,cx,cy){ blit(b,NEAR,0,0,{sx:Math.round(cx)+60,sy:NT+Math.round(cy),sw:180,sh:320}); }
function box(b,x,y,w,h,tail,c){ rect(b,x+2,y,w-4,h,'K');rect(b,x,y+2,w,h-4,'K');rect(b,x+1,y+1,w-2,h-2,'K');rect(b,x+2,y+2,w-4,h-4,c||'W');rect(b,x+2,y+h-4,w-4,2,c?'b':'G'); if(tail!==undefined)for(var i=0;i<8;i++){ rect(b,tail-1,y+h-2+i,9-i,1,'K'); if(i<7)rect(b,tail,y+h-2+i,7-i,1,i<2&&0?'G':'W'); } }
function hud(b,o){ text(b,'NIVEAU 1',12,33,1,{c:'W',out:'K',sh:1}); for(var i=0;i<3;i++){ var x=66+i*12,h=o.h[i]; if(h>=1)heart(b,x,32,0); else { heart(b,x,32,1); if(h>0)halfHearts(b,x,32,1-h); } }
  if(!o.noCv)blit(b,o.col?CVO1:CVO0,121,28-(o.bump||0)); text(b,'x1',137,33,1,{c:'W',out:'K',sh:1}); }
function hl(t,t0){ return t<t0?1:t>=t0+.5?0:Math.max(.001,1-(t-t0)/.5); } // heart: 1 whole, 0 gone, between = breaking
function steam(b,x,y,t){ for(var i=0;i<4;i++){ var p=((t*.55+i*.25)%1),X=x+i%2*8+Math.round(Math.sin(p*7+i)*2),Y=y-Math.round(p*26); if(p<.8){rect(b,X,Y,p<.4?3:2,2,p<.5?'W':'G');px(b,X+1,Y-1,'W');} } }
var ARMU=[8,-1,12,-13]; // arm thrown up beside the head
function dust(b,x,y,p){ if(p<=0||p>=1)return; var d=Math.round(4+p*9); [-1,1].forEach(function(s){ rect(b,x+s*d-1,y-2-Math.round(p*3),p<.6?3:2,p<.6?3:2,'W'); rect(b,x+s*(d-4),y-2,2,2,'G'); }); }
function render(t,b,o){ clr(b);clr(o);
  if(t<T.over) street1(t,b); else if(t<T.bench) over(t,b); else if(t<T.cut5) bench(t,b,o); else if(t<T.court) street2(t,b); else if(t<T.whip) court(t,b); else end(t,b); }
// 1 + 2 --------------------------------------------------------------------------------------------
function street1(t,b){ var cx=Math.round(163*eio(sg(t,T.tel+.32,T.runEnd))),cy=0;
  bg(b,cx,cy); near(b,cx,cy); var sh=t>=T.hitGate&&t<T.hitGate+.16?(Math.floor(t*30)%2?1:-1):0; gate(b,cx,cy,{shake:sh});
  sign(b,cx,cy,{roll:bo(sg(t,T.unroll,T.unroll+.2)),n:t<T.type?0:Math.min(25,Math.floor((t-T.type)*31)+1),blink:Math.floor(t*4)});
  var cage=0,rise=ei(sg(t,T.rise,T.rise+.62))*250; if(cx>40)lift(b,cx,cy,Math.round(rise),t>T.rise-.25);
  // the friend: strolls past, into the lift, up he goes
  if(t>T.boy&&rise<240){ var p=sg(t,T.boy,T.inLift),fx=Math.round(mix(-16,125,p)),w=run(t,9,WALK),inn=p>=1,wv=Math.floor(t*7)%2; if(inn){ rect(b,107,232-Math.round(rise)-4,0,0,'K'); }
    puppet(b,fx,232-(inn?4:0)-Math.round(rise)-(inn?0:0),{who:FRIEND,flip:inn,face:'cool',legs:inn?LEGS.stand:w,hy:-13-(inn?0:w[2]),fa:inn?[-3,6,0,11]:[[-4,5,-6,10],[-3,6,-3,11],[0,6,3,10],[3,5,7,8],[0,6,3,10],[-3,6,-3,11]][w[3]],ba:inn?(wv?[8,-1,12,-10]:[8,0,15,-8]):[3,6,8,8]});
    var W=tw('bak sa7bi',2)+12,tx=Math.max(12,Math.min(160-W,fx-W/2)); if(p>.3&&rise<92) { var ty=136-Math.round(rise); box(b,Math.round(tx),ty,W,26,undefined,'Y'); for(var i=0;i<6;i++){rect(b,fx-1,ty+24+i,8-i,1,'K');if(i<5)rect(b,fx,ty+24+i,6-i,1,'Y');} text(b,'bak sa7bi',tx+6,ty+6,2,{c:'K'}); } }
  // Adam
  var x=58,y=232,q={face:'joy',legs:LEGS.stand,fa:[-7,-2,-10,-12],ba:ARMU,bh:'cv0',hdx:5,hdy:15}; 
  if(t<T.drop+.6){ var a=sg(t,.24,.72); 
    if(t<.24){ q.legs=LEGS.tip;q.hy=-14; }
    else if(t<.72){ y-=Math.round(26*4*a*(1-a)); q.legs=a<.5?LEGS.jump:LEGS.fall;q.hy=-15; }
    else if(t<T.jump2){ q.legs=LEGS.squat;q.hy=-9;q.sq=1;q.fa=[-6,3,-9,7]; }
    else if(t<T.drop){ y-=Math.round(34*eo(sg(t,T.jump2,T.jump2+.3))); q.legs=t<T.jump2+.3?LEGS.jump:LEGS.hang;q.hy=-15; if(t>1.35){ q.face=t<1.9?'up':'wow'; } if(t>2.3)y+=Math.floor(t*30)%2&&t>2.5?1:0; }
    else { var d=sg(t,T.drop,T.drop+.14); y-=Math.round(34*(1-ei(d))); q.face='wow'; q.legs=LEGS.fall; if(d>=1){ q.legs=LEGS.squat;q.hy=t<T.drop+.24?-7:-10;q.sq=2;q.face='flat';q.fa=[-6,3,-9,6];q.ba=[4,5,9,4];q.hdy=12; if(t>T.drop+.3){q.hy=-13;q.sq=0;q.legs=LEGS.stand;q.face='up';} } }
  } else if(t<T.wind){ q={face:'up',fa:[-3,6,0,11],ba:[4,5,9,4],bh:'cv0',hdy:12}; }
  else if(t<T.thr){ q={face:'det',lean:-3,legs:LEGS.wide,fa:[-7,-1,-9,-9],fh:'cv0',hdx:8,hdy:11,ba:[7,2,12,0]}; }
  else if(t<T.hitFace){ q={face:t<T.hitGate+.05?'det':'wow',lean:t<T.thr+.12?4:2,legs:LEGS.wide,fa:[7,0,13,-1],ba:[4,5,8,8]}; }
  else if(t<T.slide+.2){ var k=t<T.hitFace+.14; q={face:'ouch',lean:k?-5:-2,head:k?[-2,1]:[0,0],legs:LEGS.wide,fa:[-7,2,-12,-2],ba:[8,1,13,-3],stuck:t<T.slide}; if(!k&&t<T.slide)q.fa=[-5,4,-4,9]; }
  else if(t<T.tel+.32){ q={face:'up',fa:[-3,6,0,11],ba:[2,5,5,10]}; }
  else if(t<T.runEnd){ var r=run(t,14,RUN); x=cx+Math.round(mix(58,62,sg(t,T.tel+.3,T.runEnd))); q={face:'joy',lean:3,legs:r,hy:-13-r[2],fa:[[-6,3,-9,6],[-3,5,-2,9],[2,5,6,8],[4,4,9,3],[2,5,6,8],[-3,5,-2,9]][r[3]],ba:[8,-1,14,-5]}; }
  else if(t<T.telGo){ x=cx+62; var h=((t-T.runEnd)/.42)%1,hh=t<T.telGo-.12?Math.round(12*4*h*(1-h)):0; y-=hh; q={face:'joy',legs:hh>2?LEGS.jump:LEGS.squat,hy:hh>2?-14:-11,fa:[-7,-2,-9,-12],ba:[8,-1,13,-11]}; }
  else if(t<T.boy+.55){ x=cx+62; q={face:t<T.telGo+.25?'wow':'sad',fa:t<T.telGo+.25?[-7,-2,-9,-12]:[-3,6,-2,11],ba:t<T.telGo+.25?[8,-1,13,-11]:[2,6,4,11],sq:t<T.telGo+.25?0:1,head:t<T.telGo+.25?[0,0]:[1,1]}; }
  else { x=cx+50; x=cx+Math.round(mix(62,42,sg(t,T.boy+.3,T.boy+.6))); q={face:t<T.rise?'flat':t<T.h3?'up':'sad',fa:[-3,6,-2,11],ba:[2,6,4,11],sq:t>T.h3?2:0,head:t>T.h3?[1,1]:[0,0]}; }
  var pu=function(){ puppet(b,x-cx,y,q); };
  // the thrown CV
  function flyCv(X,Y,f){ var s=Buf(17,17),a=Math.floor(t*20)%4; if(a%2===0)blit(s,CVO0,2,0); else blit(s,CVT,0,2); blit(b,s,X-8,Y-8,{flip:a>1}); }
  if(t>=T.boy+.3&&t<T.boy+.62&&0)pu(); 
  if(t<T.boy||t>=T.boy) pu();
  if(t>T.drop+.12)dust(b,58-cx,232,sg(t,T.drop+.12,T.drop+.42)); if(t>.7)dust(b,58,232,sg(t,.7,.95));
  if(t>=T.thr&&t<T.hitGate){ var m=sg(t,T.thr,T.hitGate); flyCv(Math.round(mix(74,104,m)),Math.round(mix(200,168,m)-10*4*m*(1-m)*.4)); }
  if(t>=T.hitGate&&t<T.hitFace){ m=sg(t,T.hitGate,T.hitFace); flyCv(Math.round(mix(104,64,m)),Math.round(mix(168,198,m)-14*4*m*(1-m))); if(m<.45){ [[-9,-7],[9,-8],[-10,5],[10,4],[0,-12]].forEach(function(s,i){ rect(b,104+Math.round(s[0]*(1+m*2)),168+Math.round(s[1]*(1+m*2)),i%2?2:3,i%2?2:3,i%2?'W':'Y'); }); } }
  if(t>=T.slide&&t<T.slide+.5){ m=sg(t,T.slide,T.slide+.4); blit(b,CVO0,62-cx+Math.round(Math.sin(m*8)*5),Math.round(mix(190,216,m))); }
  // the call that never comes back
  if(t>=T.tel&&t<T.telGo+.5){ var g=ei(sg(t,T.telGo,T.telGo+.42)); var e=sg(t,T.tel,T.tel+.42); var X=Math.round(mix(-20,112,eo(e))+(t<T.box?0:0)+g*70),Y=Math.round(mix(150,t<T.runEnd?176:176,e)+Math.sin(t*7)*(t<T.box?5:2)-g*130); flyPhone(b,X,Y,t); }
  if(t>=T.box&&t<T.telGo){ var L1='On vous',L2='rappellera.',bw=tw(L2,2)+16,bx=Math.min(160-bw,40); box(b,bx,102,bw,48,108); text(b,L1,bx+8,109,2,{c:'K'}); text(b,L2,bx+8,127,2,{c:'K'}); }
  cat(b,146-cx,257,t,1); cat(b,310-cx,257,t+.7,1);
  hud(b,{h:[hl(t,T.h3),hl(t,T.h2),hl(t,T.hitFace+.03)],noCv:t<T.slide&&0}); }
// 3 ---------------------------------------------------------------------------------------------------
function over(t,b){ var s=Buf(180,320),cx=163; bg(s,cx,0);near(s,cx,0);lift(s,cx,0,300,1); hud(s,{h:[0,0,0]}); blit(b,s,0,0,{map:DIM});
  var by=t<T.cont?-40:232-Math.round((1-bo(sg(t,T.cont,T.cont+.22)))*-0+(1-eo(sg(t,T.cont,T.cont+.18)))*200), dn=t>=T.press?6:0;
  // Adam slumped on the kerb, then the leap
  var J=sg(t,T.press-.3,T.press),x=46,y=232,q; 
  if(t<T.c1-.02) q={face:t<T.cont?'sad':t<T.c2?'flat':'up',legs:[[8,-9,9,0],[6,-9,5,0]],hy:-5,sq:1,fa:t<T.cont?[5,4,9,1]:[4,5,8,3],ba:[4,5,10,2],head:t<T.cont?[2,3]:[0,0]};
  else if(J<=0) q={face:'det',legs:LEGS.squat,hy:-8,sq:2,fa:[-6,3,-9,6],ba:[4,5,9,5]};
  else { x=Math.round(mix(46,122,J)); y=Math.round(232-(J)*20-34*4*J*(1-J))+(t>=T.press?dn:0); q=J<1?{face:'det',legs:J<.6?LEGS.jump:LEGS.fall,hy:-15,fa:[-7,-2,-10,-12],ba:ARMU}:{face:'joy',legs:LEGS.squat,hy:-8,sq:2,fa:[-6,3,-10,5],ba:[6,3,10,4]}; }
  // the big arcade button
  if(t>=T.cont){ var B=122; rect(b,B-27,by-9,54,9,'K');rect(b,B-26,by-8,52,7,'n');rect(b,B-26,by-8,52,1,'m');rect(b,B-26,by-3,52,2,'N');
    for(var i=0;i<14-dn;i++){ var w=i<2?17+i*2:i<4?20+(i>2?1:0):22; rect(b,B-w-1,by-22+dn+i,w*2+2,1,'K'); if(i>0)rect(b,B-w,by-22+dn+i,w*2,1,i<3?'p':i<9-dn?'C':'R'); } rect(b,B-12,by-20+dn,10,1,'W'); }
  puppet(b,x,y,q);
  if(t>=T.press){ var f=Math.floor((t-T.press)*30); if(f<2){ [[-32,-8],[32,-8],[-28,-20],[28,-20]].forEach(function(s){rect(b,122+s[0]-2,by+s[1],4,3,'W');}); } }
  if(t<T.cont){ var a=t-T.over; [['GAME',62,0],['OVER',98,.1]].forEach(function(r){ var p=sg(a,r[2],r[2]+.12); if(a>=r[2])textC(b,r[0],88,Math.round(mix(-30,r[1],p)),4,{c:'C',lo:'R',out:'W',sh:3}); }); }
  else { textC(b,'CONTINUER ?',87,72,2,{c:'W',lo:'y',out:'K',sh:2}); if(t<T.press)textC(b,t<T.c2?'3':t<T.c1?'2':'1',87,102,4,{c:'Y',lo:'C',out:'W',sh:3}); } }
// 4 ---------------------------------------------------------------------------------------------------
function frame(o,x,y,w,h){ rect(o,x,y+2,w,h-4,'K');rect(o,x+2,y,w-4,h,'K');rect(o,x+1,y+1,w-2,h-2,'K'); rect(o,x+2,y+1,w-4,8,'V');rect(o,x+2,y+1,w-4,1,'L'); rect(o,x+4,y+4,3,3,'C');rect(o,x+9,y+4,3,3,'Y');rect(o,x+14,y+4,3,3,'d'); rect(o,x+w-34,y+4,29,1,'L');rect(o,x+w-34,y+6,29,1,'L');
  for(var j=10;j<h-2;j++)for(var i=2;i<w-2;i++)o.d[(y+j)*o.w+x+i]=0; }
var W1={x:12,y:46,w:148,h:138};
function bench(t,b,o){ var cx=596; bg(b,cx,0);near(b,cx,0); steam(b,112,176,t); cat(b,150,258,t,1);
  var got=t>=T.cv, q={face:t<11.6?'flat':got?'joy':'ok',legs:LEGS.sit,hy:-13,fa:[3,5,9,2],ba:[4,5,10,2],fh:'tel'};
  if(t<11.5){ var p=sg(t,T.bench,11.45); q={face:'flat',legs:LEGS.sit,hy:-13,fa:[-3,6,0,10],ba:[4,5,9,6]}; if(p<.5)q.sq=2; }
  if(got&&t<T.cvEnd+.05){ q.fa=[-7,-2,-10,-12]; q.ba=ARMU; q.bh=null;q.fh=null; if(Math.floor(t*4)%2){q.fa=[-7,-1,-12,-10];q.ba=[8,0,14,-10];} }
  puppet(b,38,232,q);
  // window frame on the top canvas; the real screen sits under it in the page
  if(t>=T.win&&t<T.cvEnd){ var k=t<T.cv?sg(t,T.win,T.win+.16):1,s=[.25,.5,.8,1][Math.min(3,Math.floor(k*4))]; var w=Math.round(W1.w*s),h=Math.round(W1.h*s); if(s===1){frame(o,W1.x,W1.y,w,h);} else { frame(b,W1.x+Math.round((W1.w-w)/2),W1.y+Math.round((W1.h-h)/2),w,h); var fx=W1.x+Math.round((W1.w-w)/2),fy=W1.y+Math.round((W1.h-h)/2); rect(b,fx+2,fy+10,w-4,h-12,'W'); } }
  if(t>=T.scroll+.3&&t<T.cv){ var hx,hy; var A=[58,102],Bt=[108,168]; var p1=eo(sg(t,T.scroll+.28,T.tapRow-.05)),p2=eio(sg(t,T.tapRow+.14,T.tapBtn-.05)); hx=mix(mix(150,A[0],p1),Bt[0],p2);hy=mix(mix(236,A[1],p1),Bt[1],p2); var dn=(t>=T.tapRow&&t<T.tapRow+.1)||(t>=T.tapBtn&&t<T.tapBtn+.12); art(o,HAND,Math.round(hx)-5,Math.round(hy)+(dn?0:3)); }
  if(got&&t<T.cvEnd+.1){ var bw=tw('CV ADAPTÉ',2,1)+12,yb=196; var up=t<T.cv+.1?4:0; box(o,160-bw,yb+up,bw,27,undefined,'Y'); text(o,'CV ADAPTÉ',160-bw+6,yb+7+up,2,{c:'K',g:1}); }
  if(t>=T.cvEnd){ var z=eio(sg(t,T.cvEnd,T.cvEnd+.24)); if(z<1)blit(b,CVO1,Math.round(mix(80,121,z)),Math.round(mix(110,28,z)-20*4*z*(1-z)*.3)); }
  var c=t>=T.cvEnd+.24; hud(b,{h:[1,1,1],col:c,bump:c&&t<T.cvEnd+.34?3:0}); }
// 5 ---------------------------------------------------------------------------------------------------
function zed(b,x0,y0,t,cx,cy){ for(var i=4;i>=0;i--){ var k=4-i,p=t===null?1:eo(sg(t,T.plat+k*.09,T.plat+k*.09+.2)); if(p<=0)continue; var z=ZB[i],w=Math.round(z[2]*1.25),x=x0+Math.round(z[0]*1.25),dx=(k%2?1:-1)*Math.round((1-p)*190); var dip=0; if(t!==null&&JUMPS[k]){ var u=t-JUMPS[k][1]; if(u>=0&&u<.1)dip=2; } plat(b,x+dx-cx,y0+i*27+dip-cy,w,18); } }
function street2(t,b){ var lp=sg(t,T.leap,T.court-.02),cy=Math.round(-66*eio(sg(t,18.05,18.75))+0),cx=0; bg(b,cx,cy);near(b,cx,cy);
  var x=24,y=232,q={face:'det',legs:LEGS.stand,fa:[-3,6,0,11],ba:[4,5,9,3],bh:'cv1',hdy:13},front=true;
  if(t>16.95&&t<JUMPS[0][0]){ q.legs=LEGS.squat;q.hy=-9;q.sq=1; }
  JUMPS.forEach(function(j,i){ if(t<j[0])return; var px0=i?JUMPS[i-1][2]:24,py0=i?JUMPS[i-1][3]:232,p=sg(t,j[0],j[1]); x=Math.round(mix(px0,j[2],p));y=Math.round(mix(py0,j[3],p)-(i===4?16:14)*4*p*(1-p)); var L=j[2]<px0; if(p<1)q={face:'joy',legs:p<.55?LEGS.jump:LEGS.fall,hy:-15,fa:[-7,-1,-10,-9],ba:ARMU,bh:'cv1',hdx:5,hdy:15,flip:L}; else q={face:'det',legs:LEGS.squat,hy:-9,sq:1,fa:[-6,3,-9,5],ba:[6,3,11,2],bh:'cv1',hdy:12,flip:L}; });
  if(t>JUMPS[4][1]+.05&&lp<=0)q={face:'det',legs:LEGS.squat,hy:-8,sq:2,fa:[-6,3,-9,6],ba:[6,3,11,2],bh:'cv1',hdy:12};
  if(lp>0){ y=Math.round(106-(lp<.45?78*eo(lp/.45):78-310*ei((lp-.45)/.55))); x=Math.round(mix(86,96,lp)); q={face:'joy',legs:lp<.4?LEGS.jump:lp<.55?LEGS.hang:LEGS.fall,hy:-15,fa:[-7,-2,-10,-12],ba:ARMU,bh:'cv1',hdx:5,hdy:15}; front=lp<.45; }
  if(!front)puppet(b,x-cx,y-cy,q);
  gate(b,cx,cy,{}); sign(b,cx,cy,{roll:0,n:0,blink:Math.floor(t*4)});
  if(t>=T.plat)zed(b,31,106,t,cx,cy);
  JUMPS.forEach(function(j,i){ var u=sg(t,j[1],j[1]+.34); if(u>0&&u<1){ var X=j[2]-cx+(i===2?-22:22),Y=j[3]-cy-22-Math.round(eo(u)*16),w=[5,3,1,3][Math.floor(t*16)%4]; rect(b,X-w-1,Y-6,w*2+2,13,'K');rect(b,X-w,Y-5,w*2,11,'Y');rect(b,X-w,Y-5,Math.max(1,w),11,'y');if(w>2)rect(b,X-1,Y-3,2,7,'b'); } });
  if(front)puppet(b,x-cx,y-cy,q); cat(b,146-cx,257-cy,t,1);
  hud(b,{h:[1,1,1],col:1}); }
var DOORX=1195;
function court(t,b){ var cx=Math.round(947+161*eio(sg(t,T.pan,T.pan+.5))); bg(b,cx-560,0);near(b,cx,0);
  // sign over the door
  var sx=DOORX-68-cx,sy=66; rect(b,sx,sy,136,48,'K');rect(b,sx+1,sy+1,134,46,'Y');rect(b,sx+1,sy+1,134,1,'y');rect(b,sx+1,sy+46,134,1,'b');rect(b,sx+3,sy+3,130,42,'K');rect(b,sx+4,sy+4,128,40,'P'); textC(b,'NIVEAU 2\u00a0:',sx+68,sy+8,2,{c:'Y'}); textC(b,'L’ENTRETIEN',sx+68,sy+26,2,{c:'W',g:1});
  var x=1000,y=232,q,d=sg(t,T.court,T.court+.24); 
  if(d<1){ y=Math.round(mix(40,232,ei(d)));q={face:'joy',legs:LEGS.fall,hy:-15,fa:[-7,-2,-10,-12],ba:ARMU,bh:'cv1',hdx:5,hdy:15}; }
  else if(t<T.court+.42)q={face:'det',legs:LEGS.squat,hy:-8,sq:2,fa:[-6,3,-9,6],ba:[6,3,11,2],bh:'cv1',hdy:12};
  else if(t<T.pan){ var h=((t-T.court-.42)/.3),hh=h<2?Math.round(10*4*(h%1)*(1-h%1)):0; y-=hh; q={face:'joy',legs:hh>2?LEGS.jump:LEGS.stand,hy:hh>2?-15:-13,fa:[-7,-2,-10,-12],ba:ARMU,bh:'cv1',hdx:5,hdy:15}; }
  else if(t<T.here-.12){ var r=run(t,13,RUN); x=Math.round(mix(1000,1146,eio(sg(t,T.pan,T.here-.12)))); q={face:'joy',lean:2,legs:r,hy:-13-r[2],fa:[[-6,3,-9,6],[-3,5,-2,9],[2,5,6,8],[4,4,9,3],[2,5,6,8],[-3,5,-2,9]][r[3]],ba:[5,4,11,1],bh:'cv1',hdy:12}; }
  else { x=1146; q={front:1,face:Math.floor(t*10)%27===3?'flat':t>T.here+1?'joy':'ok',legs:LEGS.stand,ba:[-4,5,-6,10],fa:t<T.here+.15?[4,5,8,3]:[7,1,2,0],bh:null}; if(t>=T.here+.15){ q.fa=[7,2,13,-2]; } }
  puppet(b,x-cx,y,q); if(d>=1)dust(b,1000-cx,232,sg(t,T.court+.24,T.court+.55));
  cat(b,1206-cx,257,t,1);
  if(t<T.pan){ var a=sg(t,T.court+.06,T.court+.18),a2=sg(t,T.court+.14,T.court+.26); if(a>0)textC(b,'NIVEAU 1',Math.round(mix(-70,84,a)),62,2,{c:'W',lo:'y',out:'K',sh:2}); if(a2>0)textC(b,'TERMINÉ',Math.round(mix(250,84,a2)),88,2,{c:'y',lo:'Y',out:'K',sh:2}); }
  if(t>=T.here+.12){ var w=tw('Là, c’est',2)+16; box(b,13,124,w,47,38); text(b,'Là, c’est',21,131,2,{c:'K'}); text(b,'à toi.',21,149,2,{c:'K'}); }
  hud(b,{h:[1,1,1],col:1}); }
// 6 ---------------------------------------------------------------------------------------------------
var ZX=32,ZY=52; // where the five platforms stop, screen logical px
function end(t,b){ var p=eo(sg(t,T.whip,T.whip+.42)),cx=Math.round(mix(1108,596,p)); bg(b,cx-(1-p)*560,0);near(b,cx,0); steam(b,112,176,t); cat(b,84,258,t);
  if(t<T.swap)zed(b,ZX,ZY,null,-Math.round(596-cx),0);
  var r=run(t,14,RUN); if(p<.98)puppet(b,38,232,{flip:1,face:'joy',lean:3,legs:r,hy:-13-r[2],fa:[-3,5,-2,9],ba:[6,3,11,1],bh:'cv1',hdy:12});
  else { var h=((t-T.whip-.42)/.34),hh=t<T.swap+.7&&h>0?Math.round(9*4*(h%1)*(1-h%1)):0; puppet(b,38,232-hh,{front:1,face:'joy',legs:hh>2?LEGS.jump:LEGS.stand,hy:hh>2?-15:-13,fa:hh>2||t<T.swap+.7?[7,-2,11,-12]:[4,6,5,11],ba:hh>2||t<T.swap+.7?[-7,-2,-11,-12]:[-4,5,-6,10]}); }
  var bt=T.swap+.62; if(t>=bt){ var f=t-bt,on=!((f>=.18&&f<.32)||(f>=.5&&f<.64)); if(on){ var w=tw('CRÉER MON CV',2,1)+14,x=87-Math.floor(w/2),y=80; box(b,x,y,w,32); rect(b,x+2,y+25,w-4,5,'g'); text(b,'CRÉER MON CV',x+7,y+9,2,{c:'K',g:1}); } }
  if(t>=T.swap+1.3)textC(b,'Lien en bio',86,125,2,{c:'W',out:'K',sh:2}); }
