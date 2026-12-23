// ---- far layer: sky, sun, hill with the kasbah, bay (parallax .15) ---------------------
var HZ=146, SKYT=100; // horizon row (screen, cy=0), extra rows above
var FAR=(function(){ var w=420,h=SKYT+240,b=Buf(w,h),r=rng(7);
  var bands=[['P',-100],['u',26],['M',74],['C',104],['p',126],['y',141]];
  for(var y=0;y<h;y++){ var sy=y-SKYT,k=0; while(k<bands.length-1&&sy>=bands[k+1][1])k++; var nx=bands[k+1],v=nx?(sy-(nx[1]-9))/9:0; for(var x=0;x<w;x++) px(b,x,y,nx&&v>0&&dith(x,y,v*.9)?nx[0]:bands[k][0]); }
  function cloud(x,y,l,c,c2){ for(var i=0;i<5;i++){ var a=x+Math.floor(r()*l*.4),n=Math.floor(l*(.35+r()*.6)); rect(b,a,SKYT+y+i*2-4,n,2,c); rect(b,a+3,SKYT+y+i*2-3,n-8,1,c2);} rect(b,x,SKYT+y+4,l,1,c); }
  cloud(42,40,46,'M','C');cloud(4,62,34,'M','C');cloud(140,84,70,'C','p');cloud(16,98,58,'p','y');cloud(282,52,60,'M','C');cloud(300,92,60,'C','p');cloud(180,20,40,'u','M');cloud(100,8,36,'u','M');cloud(330,30,60,'u','M');
  [[20,-60],[50,-40],[90,-75],[130,-30],[160,-62],[200,-20],[240,-50],[300,-70],[70,-14],[150,2],[12,6],[220,-80],[350,-30],[110,-52],[180,-88]].forEach(function(s,i){px(b,s[0],SKYT+s[1],'y'); if(i%4===0){px(b,s[0]-1,SKYT+s[1],'M');px(b,s[0]+1,SKYT+s[1],'M');px(b,s[0],SKYT+s[1]-1,'M');px(b,s[0],SKYT+s[1]+1,'M');}});
  // sun, setting left over the sea
  disc(b,27,SKYT+HZ-7,17,'y'); disc(b,27,SKYT+HZ-7,14,'W'); [[HZ-10,1],[HZ-6,2],[HZ-2,2]].forEach(function(q){rect(b,8,SKYT+q[0],40,q[1],'p');});
  // sea
  for(y=SKYT+HZ;y<h;y++){ var d=y-SKYT-HZ; for(x=0;x<w;x++){ var q=d<5?(dith(x,y,d/5)?'n':'m'):d<20?'n':d<30?(dith(x,y,(d-20)/10)?'N':'n'):'N'; px(b,x,y,q);} }
  for(var i=0;i<230;i++){ var yy=SKYT+HZ+1+Math.floor(r()*60),L=2+Math.floor(r()*(3+(yy-SKYT-HZ)/5)); rect(b,Math.floor(r()*w),yy,L,1,yy-SKYT-HZ<18?'m':'n'); }
  for(i=0;i<34;i++){ yy=SKYT+HZ+i; var ww=20-i*.3+((i*7)%5)*2; if(i%4!==3) rect(b,Math.round(27-ww/2+((i*5)%7)-3),yy,Math.round(ww*(i%2?.6:1)),1,i<8?'y':i%3?'p':'y'); }
  // boats
  [[70,HZ+7],[96,HZ+4]].forEach(function(q){ rect(b,q[0],SKYT+q[1],9,2,'P'); rect(b,q[0]+1,SKYT+q[1]+2,7,1,'P'); rect(b,q[0]+4,SKYT+q[1]-6,1,6,'P'); px(b,q[0]+5,SKYT+q[1]-5,'C');px(b,q[0]+6,SKYT+q[1]-4,'C');px(b,q[0]+5,SKYT+q[1]-4,'C'); });
  // hill (Agadir Oufella), right
  for(x=104;x<w;x++){ var u=(x-104)/110, H=x<214?52*Math.pow(Math.sin(cl(u)*Math.PI/2),1.5):52-Math.min(18,(x-214)*.16)+Math.round(Math.sin(x*.11)*1.5); H=Math.round(H+Math.sin(x*.37)*.8);
    for(y=0;y<H;y++){ var Yb=SKYT+HZ-1-y; var q=H-1-y,rd=Math.sin((x+q*.75)*.21+Math.sin(q*.16)*.9+Math.sin(x*.031)*3),n=((x*31+y*17)%7)/7; px(b,x,Yb,y>H-2?'C':rd>.62+n*.22&&q<H*.7?'M':rd<-.55-n*.3&&q>3?'P':'u'); } }
  // winding road up the hill + kasbah wall
  var tp=SKYT+HZ-53; rect(b,186,tp-7,62,9,'u'); rect(b,186,tp-7,62,1,'C'); for(x=186;x<248;x+=4) rect(b,x,tp-9,2,2,'u'); [186,206,228,244].forEach(function(q){rect(b,q,tp-11,6,13,'u');rect(b,q,tp-11,1,13,'C');rect(b,q,tp-12,2,1,'u');rect(b,q+4,tp-12,2,1,'u');}); rect(b,216,tp-3,4,5,'P');
  for(i=0;i<5;i++){ var ry=SKYT+HZ-8-i*9; line(b,i%2?200-i*6:150+i*8,ry,i%2?158+i*7:208-i*2,ry-9,'C'); }
  return b; })();
// ---- middle layer: white town, palms (parallax .4) ---------------------------------------
function palm(b,x,y,h,s,dk){ var i,c1=dk?'D':'d',c2=dk?'K':'D',lean=dk?4:3; for(i=0;i<h;i++){ var X=x+Math.round(Math.sin(i/h*1.4)*lean); rect(b,X,y-i,dk?4:2,1,i%4===0?(dk?'P':'B'):(dk?'B':'b')); px(b,X,y-i,dk?'b':'S'); if(dk&&i%4===0)px(b,X+3,y-i,'K'); }
  var tx=x+Math.round(Math.sin(1.4)*lean)+1,ty=y-h; [-.35,3.49,.1,3.04,.5,2.64,.92,2.22,1.35,1.79].forEach(function(an,k){ var L=s*(k>7?.72:k>5?.95:1.08),pr=null; for(var q=0;q<=L;q++){ var p=q/L,dx=Math.cos(an)*q,fx=tx+Math.round(dx),fy=ty-Math.round(Math.sin(an)*q-p*p*s*.62); var lf=dk?Math.round(7*Math.sin(Math.PI*Math.min(1,.12+p*.95))):Math.round(3.6*Math.sin(Math.PI*Math.min(1,.15+p*.9))); if(q>1)for(var j=1;j<=lf;j++){ if((q+j)%3===0&&j>1)continue; px(b,fx-(dx<0?-1:1)*Math.floor(j/2),fy+j,j>lf*.6?c2:c1); } px(b,fx,fy,dx<0||k>5?'d':c1); if(dk)px(b,fx,fy+1,'D'); } });
  rect(b,tx-2,ty,4,3,dk?'B':'b'); px(b,tx-2,ty+3,'Y');px(b,tx+1,ty+3,'Y');px(b,tx,ty+4,'Y'); }
var MID=(function(){ var w=700,b=Buf(w,120),r=rng(21),base=110; // row 110 = screen 206
  function house(x,w0,h,k){ rect(b,x,base-h,w0,h+10,'W'); rect(b,x+w0-Math.floor(w0*.34),base-h,Math.floor(w0*.34),h+10,'G'); rect(b,x-1,base-h,w0+2,2,'W'); rect(b,x,base-h+2,w0,1,'g'); rect(b,x+w0-1,base-h+2,1,h+8,'g');
    for(var yy=base-h+6;yy<base+2;yy+=9)for(var xx=x+3;xx<x+w0-4;xx+=7){ var sh=xx>x+w0*.62,lit=r()<.24; rect(b,xx,yy,4,5,lit?'Y':sh?'N':'n'); px(b,xx,yy,lit?'W':'m'); rect(b,xx-1,yy+5,6,1,sh?'g':'G'); if(k&&!sh)rect(b,xx,yy+3,4,2,k); }
    if(r()<.6){ rect(b,x+4,base-h-5,5,5,'G');rect(b,x+4,base-h-5,1,5,'W');rect(b,x+4,base-h-6,5,1,'g'); } else { line(b,x+w0-7,base-h-6,x+w0-7,base-h,'P'); disc(b,x+w0-5,base-h-6,2,'g'); } }
  var x=58; [[26,34,'C'],[22,46,0],[30,28,'n'],[0,0,0],[24,40,0],[28,52,'C'],[20,32,0],[0,0,0],[34,36,0],[24,48,'n'],[26,30,'C'],[0,0,0],[30,44,0],[22,56,0],[28,34,'C'],[0,0,0],[26,46,0],[30,30,'n'],[24,52,0],[0,0,0],[28,36,'C'],[22,44,0]].forEach(function(q){ if(q[0]){house(x,q[0],q[1],q[2]);x+=q[0]+2;}else{palm(b,x+7,base+4,38,13);x+=16;} });
  for(x=50;x<w;x++){ var hh=5+Math.round(2*Math.sin(x*.4)+2*Math.sin(x*.17)); rect(b,x,base+3-hh,1,hh+10,'D'); if(x%3)px(b,x,base+3-hh,'d'); if((x*7)%11===0)px(b,x,base+5-hh,'d'); }
  palm(b,20,base+6,46,15); palm(b,34,base+6,34,13); palm(b,44,base+8,40,12); return b; })();
// ---- near world (parallax 1). World row 0 = NT rows above the screen --------------------------
var GY=232,NT=60;
function R(b,x,y,w,h,c){ rect(b,x,y+NT,w,h,c); }
function bougain(b,x,y,w,h,seed){ var r=rng(seed),i,q; function at(k){ var a=r()*6.283,d=Math.sqrt(r())*k; return [Math.round(x+w/2+Math.cos(a)*d*w/2),Math.round(y+h/2+Math.sin(a)*d*h/2)+NT]; }
  for(i=0;i<w*h/26;i++){ q=at(.95); disc(b,q[0],q[1],3,'D'); }
  for(i=0;i<w*h/60;i++){ q=at(.9); rect(b,q[0],q[1],2,1,'d'); px(b,q[0]+1,q[1]-1,'d'); }
  for(i=0;i<w*h/95;i++){ q=at(.85); disc(b,q[0],q[1]+1,2.6,'R'); disc(b,q[0],q[1],2.4,'M'); px(b,q[0]-1,q[1]-1,'p');px(b,q[0],q[1]-2,'p');px(b,q[0]+1,q[1],'C'); } }
function lamp(b,x){ R(b,x,GY-104,3,104,'P');R(b,x,GY-104,1,104,'n');R(b,x-2,GY-8,7,8,'P');R(b,x-1,GY-12,5,4,'N');R(b,x-1,GY-60,5,2,'N');R(b,x-9,GY-105,21,2,'P'); [x-11,x+8].forEach(function(q){R(b,q,GY-103,7,1,'P');R(b,q+1,GY-102,5,6,'y');R(b,q+1,GY-102,2,5,'W');R(b,q+1,GY-96,5,1,'Y');R(b,q+2,GY-95,3,1,'P');}); }
function wall(b,x0,x1,top){ R(b,x0,top,x1-x0,GY-top,'W'); for(var x=x0;x<x1;x+=1){ if((x*13)%37===0)R(b,x,top+12+((x*7)%30),2+x%3,1,'G'); } R(b,x0,GY-12,x1-x0,12,'n');R(b,x0,GY-13,x1-x0,1,'N');R(b,x0,GY-4,x1-x0,4,'N'); for(x=x0;x<x1;x+=6){ R(b,x,top-4,5,4,'C');R(b,x,top-4,2,3,'p');R(b,x+4,top-4,1,4,'R');R(b,x+5,top-3,1,3,'B'); } R(b,x0,top,x1-x0,2,'g');R(b,x0,top+2,x1-x0,1,'G'); }
function ground(b,w){ var r=rng(3),x,y,i; R(b,0,GY,w,28,'p'); R(b,0,GY,w,1,'y'); R(b,0,GY+1,w,2,'S'); [GY+8,GY+16].forEach(function(q){R(b,0,q,w,1,'S');});
  for(i=0;i<3;i++)for(x=(i%2)*11;x<w;x+=22){ R(b,x-i,GY+[3,9,17][i],1,[5,7,8][i],'S'); if((x*3+i)%5===0)R(b,x+2,GY+[4,10,18][i],[17,18,18][i],[3,5,6][i],'S'); }
  R(b,0,GY+25,w,5,'W');R(b,0,GY+25,w,1,'y');R(b,0,GY+29,w,2,'G');R(b,0,GY+31,w,1,'K'); for(x=0;x<w;x+=30){ R(b,x,GY+25,1,6,'g'); }
  // retaining wall of ocean stone, then sand
  R(b,0,GY+32,w,60,'P'); for(y=0;y<4;y++)for(x=-10;x<w;){ var W=11+Math.floor(r()*13); var Y0=GY+33+y*9; R(b,x,Y0,W-1,8,'u');R(b,x+1,Y0,W-3,1,'M');R(b,x,Y0+1,1,6,'M');R(b,x+W-2,Y0+2,1,6,'V');R(b,x+1,Y0+7,W-3,1,'V'); if(r()<.35)R(b,x+4,Y0+3,3,1,'V'); if(r()<.16){R(b,x+2,Y0+6,5,2,'D');px(b,x+3,Y0+5+NT,'d');px(b,x+6,Y0+5+NT,'d');} x+=W; }
  for(x=0;x<w;x++){ var s=GY+68+Math.round(2*Math.sin(x*.05)+Math.sin(x*.21)); R(b,x,s,1,40,'S'); R(b,x,s,1,1,'y');R(b,x,s+1,1,1,'p'); if((x*x)%17===0)R(b,x,s+5+x%9,2,1,'t'); if((x*7)%23===0)R(b,x,s+3+x%12,2,1,'p'); }
  for(x=14;x<w;x+=97){ bougain(b,x,GY+27,34,18,x+5); bougain(b,x+9,GY+38,18,20,x+9); } }
var NEAR=(function(){ var w=1420,b=Buf(w,NT+320),x,OX=60; // world x = buffer x - 60
  function X(v){return v+OX;}
  // A. the gate street: world -60..360
  wall(b,0,X(420),184); 
  for(x=X(172);x<X(420);x+=1){ if(x%9===0){R(b,x,170,1,10,'P');R(b,x,169,1,1,'g');} } R(b,X(150),173,X(420)-X(150),1,'P');
  bougain(b,X(-44),172,60,26,5); bougain(b,X(-20),192,26,22,8); bougain(b,X(172),174,46,22,77); bougain(b,X(200),188,18,24,12); bougain(b,X(330),174,50,24,31);
  // B. the sea promenade: world 560..900 -> balustrade, lamps
  for(x=X(470);x<X(930);x++){ var k=(x%12); R(b,x,GY-26,1,3,'W');R(b,x,GY-23,1,1,'g'); if(k<5){R(b,x,GY-22,1,18,k===0||k===4?'G':'W');} if(k===4)R(b,x,GY-22,1,18,'g'); if(k<5&&(x%12===1||k===3))R(b,x,GY-14,1,1,'G'); R(b,x,GY-5,1,5,'W');R(b,x,GY-2,1,2,'G'); }
  for(x=X(470);x<X(930);x+=84){ R(b,x,GY-30,10,30,'W');R(b,x+7,GY-28,3,28,'G');R(b,x-1,GY-31,12,2,'W');R(b,x-1,GY-29,12,1,'g');R(b,x+9,GY-28,1,28,'g'); }
  lamp(b,X(585)); lamp(b,X(752)); lamp(b,X(880));
  // bench at 612..664
  (function(x){ [[0,-27],[0,-22],[0,-17]].forEach(function(q){R(b,x,GY+q[1],54,4,'b');R(b,x,GY+q[1],54,1,'S');R(b,x,GY+q[1]+3,54,1,'B');}); R(b,x-1,GY-12,56,4,'b');R(b,x-1,GY-12,56,1,'S');R(b,x-1,GY-9,56,2,'B'); [4,47].forEach(function(q){R(b,x+q,GY-28,3,18,'P');R(b,x+q,GY-8,4,8,'P');R(b,x+q-2,GY-1,8,1,'K');}); })(X(612));
  // snail-soup cart at 690..748
  (function(x){ // awning
    R(b,x+3,GY-72,2,46,'B');R(b,x+55,GY-72,2,46,'B'); for(var i=0;i<62;i++){ var c=Math.floor(i/8)%2; R(b,x-1+i,GY-84+Math.round(Math.abs(i-31)*.08),1,13,c?'W':'C'); R(b,x-1+i,GY-84+Math.round(Math.abs(i-31)*.08),1,1,c?'W':'p'); var sc=[0,1,2,2,2,2,1,0][i%8]; R(b,x-1+i,GY-71,1,sc,c?'W':'C'); R(b,x-1+i,GY-71+sc,1,1,c?'g':'R'); }
    R(b,x,GY-34,60,20,'R');R(b,x,GY-34,60,1,'p');R(b,x,GY-33,58,15,'C');R(b,x,GY-37,60,3,'W');R(b,x,GY-35,60,1,'g'); R(b,x+2,GY-30,54,1,'Y');R(b,x+2,GY-20,54,1,'Y');
    // snail painted on the side
    disc(b,x+31,GY-25+NT,5,'Y');disc(b,x+31,GY-25+NT,3,'b');disc(b,x+32,GY-25+NT,1.4,'Y'); R(b,x+22,GY-21,14,2,'W');R(b,x+20,GY-25,3,5,'W');px(b,x+19,GY-27+NT,'W');px(b,x+22,GY-27+NT,'W');px(b,x+19,GY-26+NT,'W');px(b,x+22,GY-26+NT,'W');
    // pot and bowls
    R(b,x+10,GY-50,24,13,'n');R(b,x+10,GY-50,6,13,'m');R(b,x+28,GY-50,6,13,'N');R(b,x+8,GY-51,28,2,'m');R(b,x+12,GY-52,20,1,'b');R(b,x+6,GY-46,3,3,'N');R(b,x+35,GY-46,3,3,'N'); 
    for(i=0;i<4;i++){R(b,x+41,GY-40-i*3,12,2,'W');R(b,x+42,GY-39-i*3,10,1,'g');} 
    [12,46].forEach(function(q){disc(b,x+q,GY-8+NT,8,'K');disc(b,x+q,GY-8+NT,6,'b');disc(b,x+q,GY-8+NT,4,'B');line(b,x+q-6,GY-8+NT,x+q+6,GY-8+NT,'Y');line(b,x+q,GY-14+NT,x+q,GY-2+NT,'Y');disc(b,x+q,GY-8+NT,1.4,'W');}); R(b,x+58,GY-30,9,2,'B'); })(X(692));
  palm(b,X(655),GY-22+NT,118,24,1);
  // C. behind the gate: garden + building with the door: world 1000..1300
  (function(){ var y,i; R(b,X(1118),60,242,GY-60,'W'); R(b,X(1118),60,1,172,'K'); R(b,X(1112),54,260,7,'C');R(b,X(1112),54,260,2,'p');R(b,X(1112),60,260,1,'K');R(b,X(1112),53,260,1,'K');R(b,X(1118),61,242,3,'g');R(b,X(1118),64,242,1,'G');
    for(i=0;i<5;i++){ var wx=X(1126+i*46); } 
    [[1124,124],[1124,166]].forEach(function(q){ R(b,X(q[0])-1,q[1]-1,14,32,'K');R(b,X(q[0]),q[1],12,30,'n');R(b,X(q[0]),q[1],6,30,'m');R(b,X(q[0]),q[1]+14,12,1,'W');R(b,X(q[0])+6,q[1],1,30,'W');R(b,X(q[0])-2,q[1]+31,16,2,'G'); });
    [[1254,124],[1254,166]].forEach(function(q){ R(b,X(q[0])-1,q[1]-1,14,32,'K');R(b,X(q[0]),q[1],12,30,'n');R(b,X(q[0]),q[1],6,30,'m');R(b,X(q[0]),q[1]+14,12,1,'W');R(b,X(q[0])+6,q[1],1,30,'W');R(b,X(q[0])-2,q[1]+31,16,2,'G'); });
    // door surround
    var dx=X(1172); R(b,dx-9,148,62,84,'G');R(b,dx-9,148,62,1,'g');R(b,dx-9,148,1,84,'g');R(b,dx+52,148,1,84,'g');R(b,dx-3,154,50,78,'K');
    R(b,dx-1,156,46,76,'V');R(b,dx-1,156,46,1,'L'); [[1,160],[24,160]].forEach(function(q){ R(b,dx+q[0],q[1],19,72,'V');R(b,dx+q[0],q[1],1,72,'L');R(b,dx+q[0]+18,q[1],1,72,'P'); R(b,dx+q[0]+4,q[1]+4,11,30,'P');R(b,dx+q[0]+5,q[1]+5,9,28,'Y');R(b,dx+q[0]+5,q[1]+5,3,28,'y'); R(b,dx+q[0]+4,q[1]+42,11,22,'P');R(b,dx+q[0]+5,q[1]+43,10,21,'V');}); R(b,dx+21,156,2,76,'K');R(b,dx+17,196,2,10,'Y');R(b,dx+25,196,2,10,'Y');
    R(b,dx-16,GY-4,76,4,'W');R(b,dx-16,GY-1,76,1,'g');R(b,dx-13,GY-8,70,4,'W');R(b,dx-13,GY-5,70,1,'g');
    [dx-26,dx+64].forEach(function(q){ R(b,q-5,GY-13,13,13,'b');R(b,q-5,GY-13,3,13,'S');R(b,q+5,GY-13,3,13,'B');R(b,q-6,GY-15,15,3,'S'); for(var a=0;a<9;a++){ var an=-2.7+a*.28; line(b,q+1,GY-15+NT,Math.round(q+1+Math.cos(an)*13),Math.round(GY-15+NT+Math.sin(an)*(18+a%3*3)),a%2?'d':'D',2);} });
    // back of the gate wall on the left + garden hedge
    for(x=X(934);x<X(1118);x++){ var h=22+Math.round(3*Math.sin(x*.3)+2*Math.sin(x*.13)); R(b,x,GY-h,1,h,'D'); R(b,x,GY-h,1,2,'d'); if((x*7)%5===0)R(b,x,GY-h+5+(x%11),2,1,'d'); if((x*11)%29===0)R(b,x,GY-h+4+(x%9),2,2,'M'); }
    palm(b,X(1052),GY-4+NT,122,24,1); palm(b,X(1002),GY-4+NT,84,20,1); })();
  ground(b,w); return b; })();
// ---- the gate (own sprite; origin = centre, ground) -----------------------------------------
var SGN={x:12,y:50,w:148,h:52};
var GATE=(function(){ var b=Buf(160,200),c=80,g=196; function r(x,y,w,h,q){rect(b,c+x,g+y,w,h,q);}
  // leaves
  r(-34,-96,68,3,'P');r(-34,-54,68,3,'P');r(-34,-10,68,4,'P');r(-34,-96,68,1,'n');r(-34,-54,68,1,'n');r(-34,-10,68,1,'n');
  for(var x=-32;x<34;x+=6){ if(x>-4&&x<4)continue; r(x,-104,3,102,'P');r(x,-104,1,102,'n'); r(x-1,-107,5,3,'Y');r(x,-110,3,3,'Y');r(x+1,-112,1,2,'y');r(x+3,-107,1,3,'b'); }
  r(-4,-108,8,106,'P');r(-4,-108,1,106,'n');r(-1,-108,1,106,'K');
  [-15,13].forEach(function(q){ disc(b,c+q+1,g-62,8,'P');disc(b,c+q+1,g-62,6,'Y');disc(b,c+q+1,g-62,4,'P');disc(b,c+q+1,g-62,2,'Y'); });
  // padlock
  r(-6,-48,12,11,'K');r(-5,-47,10,9,'Y');r(-5,-47,3,9,'y');r(3,-47,2,9,'b');r(-1,-44,2,4,'K');r(-4,-54,2,7,'g');r(2,-54,2,7,'g');r(-3,-55,6,2,'g');
  // pillars
  [-52,34].forEach(function(q){ r(q,-126,18,126,'W');r(q,-126,4,126,'W');r(q+11,-126,4,126,'G');r(q+15,-126,3,126,'g');r(q-1,-126,1,126,'K');r(q+18,-126,1,126,'K'); r(q,-12,18,12,'n');r(q,-12,5,12,'m');r(q+12,-12,6,12,'N');r(q,-13,18,1,'K');
    r(q-3,-130,24,5,'C');r(q-3,-130,24,1,'p');r(q-3,-126,24,1,'R');r(q-4,-130,1,5,'K');r(q+21,-130,1,5,'K');r(q-3,-125,24,1,'K'); r(q+4,-92,9,14,'g');r(q+5,-91,8,13,'G'); });
  // intercom and letterbox
  r(38,-70,10,16,'K');r(39,-69,8,14,'g');r(40,-68,6,4,'K');r(41,-62,1,1,'K');r(43,-62,1,1,'K');r(42,-59,2,2,'C'); r(-48,-66,11,9,'K');r(-47,-65,9,7,'N');r(-46,-63,7,1,'W');
  return b; })();
// sign: blue-enamel board on two posts, bulbs around
var SIGN=(function(){ var b=Buf(SGN.w+2,SGN.h+26),w=SGN.w,h=SGN.h;
  rect(b,1,0,w-1,h,'K');rect(b,0,1,w+1,h-2,'K'); rect(b,2,1,w-3,h-2,'Y');rect(b,1,2,w-1,h-4,'Y');rect(b,2,1,w-3,1,'y');rect(b,2,h-3,w-3,2,'b'); rect(b,4,4,w-7,h-8,'K');rect(b,5,5,w-9,h-10,'P'); rect(b,5,5,w-9,1,'K');
  for(var x=11;x<w-6;x+=8){ [2,h-4].forEach(function(y){rect(b,x,y,2,2,'W');}); }
  return b; })();
function gate(b,cx,cy,o){ var gx=86-cx+(o.shake||0); blit(b,GATE,gx-80,GY-196-cy); }
function sign(b,cx,cy,o){ var x=SGN.x-cx,y=SGN.y-cy,p=o.roll||0,H=Math.round(p*16); [26,SGN.w-30].forEach(function(q){rect(b,x+q,y+SGN.h,5,3,'P');rect(b,x+q,y+SGN.h,1,3,'n');});
  if(H>0){ var py=y+SGN.h-1; rect(b,x+4,py,140,H+1,'K');rect(b,x+5,py,138,H,'W'); rect(b,x+5,py,138,2,'g'); if(p<1){rect(b,x+3,py+H-2,142,5,'K');rect(b,x+4,py+H-1,140,3,'G');rect(b,x+4,py+H-1,140,1,'W');}
    if(o.n) text(b,'(avec 5 ans d’expérience)',x+74-Math.floor(tw('(avec 5 ans d’expérience)',1)/2),py+5,1,{c:'K',n:o.n}); }
  blit(b,SIGN,x,y); var bl=o.blink||0; for(var i=0,q=11;q<SGN.w-6;q+=8,i++){ if((i+bl)%2){ rect(b,x+q,y+2,2,2,'C');rect(b,x+q,y+SGN.h-4,2,2,'C'); } }
  textC(b,'DÉBUTANT',x+74,y+11,2,{c:'W',lo:'y',sh:1}); textC(b,'ACCEPTÉ',x+74,y+32,2,{c:'W',lo:'y',sh:1}); }
// ---- the lift at world x=288 (centre) --------------------------------------------------------
function lift(b,cx,cy,cage,arrow){ var x=288-cx,g=GY-cy; for(var y=-110;y<g;y++){ if(y<0)continue; [-25,21].forEach(function(q){ rect(b,x+q,y,5,1,'n');px(b,x+q,y,'m');px(b,x+q+4,y,'N'); if((y+cy)%12===0)rect(b,x+q,y,5,1,'N'); }); var z=((y+cy)%24+24)%24; px(b,x-20+Math.floor(z*41/24),y,'N');px(b,x+20-Math.floor(z*41/24),y,'N'); if((y+cy)%24===0)rect(b,x-20,y,41,1,'N'); }
  [-26,26].forEach(function(q){ for(var y=0;y<g;y++)px(b,x+q,y,'K'); });
  var cyy=g-cage; for(y=0;y<cyy-64;y++){px(b,x-2,y,'K');px(b,x+2,y,'K');} rect(b,x-21,cyy-66,43,66,'K');rect(b,x-20,cyy-65,41,6,'Y');rect(b,x-20,cyy-65,41,1,'y');rect(b,x-20,cyy-60,41,1,'b'); rect(b,x-20,cyy-58,41,54,'N');rect(b,x-20,cyy-58,41,1,'P');rect(b,x-15,cyy-55,31,48,'n');rect(b,x-15,cyy-55,31,1,'P');rect(b,x-12,cyy-52,8,40,'m');line(b,x+2,cyy-14,x+10,cyy-44,'m',2); rect(b,x-20,cyy-4,41,4,'Y');rect(b,x-20,cyy-1,41,1,'b');
  for(var i=0;i<7;i++){ rect(b,x-3+(i>3?0:0)+Math.max(0,3-i)-0,cyy-64+i,0,1,'K'); } var up=arrow?'R':'K'; rect(b,x,cyy-64,1,1,up);rect(b,x-1,cyy-63,3,1,up);rect(b,x-2,cyy-62,5,1,up); }
// ---- Z platforms: exact logo proportions, u px a unit -----------------------------------------------
var ZB=[[0,0,88],[47,21.5,37],[25.5,43,37],[4,64.5,37],[0,86,88]];
function plat(b,x,y,w,h){ var r=Math.floor(h/2),s=Buf(w+4,h+4); for(var j=0;j<h;j++){ var d=Math.abs(j-(h-1)/2),k=Math.round((h-1)/2-Math.sqrt(Math.max(0,(h/2)*(h/2)-d*d))); k=Math.max(0,k); for(var i=k;i<w-k;i++)px(s,i+2,j+2,j<2?'y':j>=h-3?'b':'Y'); } outline(s,'K'); blit(b,s,x-2,y-2); }
