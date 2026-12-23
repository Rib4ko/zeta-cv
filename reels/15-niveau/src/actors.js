// ---- heads (facing right, 3/4) and front -----------------------------------
var H34=[
'......KK...KKK......',
'...KKKKKKKKKKKKK....',
'..KKKKBBKKKKKKKKKK..',
'.KKKBBBKKKBBBKKKKKK.',
'.KKBBKKKKBBKKKKBKKKK',
'KKKBKKKKBKKKKKKKBKKK',
'KKKKKKKKKKKKKKKKKKKK',
'KKKKKKSKKKKKSsKKKKK.',
'.KKKKSssSKKssssKKss.',
'.KKKKSssssssssssssS.',
'.KKKSSssssssssssss..',
'.KSsKSssssssssssss..',
'.SsSSsssssssssssss..',
'.tSsSssssssssssssss.',
'..tSSssssssssssssss.',
'....SSsssssssssssS..',
'....SSssssssssssS...',
'.....SSSsssssssS....',
'......tSSSSSSSS.....',
'.......tttttt.......'];
var HFR=[
'.....KK....KKK......',
'...KKKKKKKKKKKKKK...',
'..KKKBBBKKKKKBBKKK..',
'.KKKBBKKKKKBBKKKKKK.',
'.KKBKKKKKKBKKKKBKKK.',
'KKKKKKKKKKKKKKKKKKKK',
'KKKKKKKKKKKKKKKKKKKK',
'KKKKKSSKKKKKSSKKKKKK',
'KKKSssssSKKSsssSKKKK',
'.KKSsssssssssssssKK.',
'.KSSsssssssssssssSK.',
'SsSsssssssssssssssSS',
'tSSsssssssssssssssSt',
'.tSsssssssssssssssS.',
'..Ssssssssssssssss..',
'..SSssssssssssssSS..',
'...SSssssssssssSS...',
'....SSssssssssSS....',
'.....tSSSSSSSSt.....',
'.......tttttt.......'];
// the well-connected friend: slicked quiff, sunglasses
var HFD=[
'..........KKKK......',
'......KKKKKKKKKK....',
'...KKKKBBBBBKKKKKK..',
'..KKKBBKKKKKBBKKKKK.',
'.KKKBKKKBBBKKKKKKKK.',
'.KKBKKKBKKKKKKKKKK..',
'.KKKKKKKKKKKKKKKK...',
'.KKKKKSSssssssssss..',
'.KKKKSssssssssssss..',
'.KKKSSssssssssssss..',
'.KKKKKKKKKKKKKKKKKK.',
'.KSsKSKKmnKKKsKKmKK.',
'.SsSSsKmnKKKssKmnKK.',
'.tSsSssKKKKssssKKKs.',
'..tSSssssssssssssss.',
'....SSsssssssssssS..',
'....SSssssssssssS...',
'.....KSSsssssssS....',
'......tKSSSSSSK.....',
'.......tKKKKK.......'];
function face(b,ox,oy,k,fr){ var a=fr?4:8,c=fr?13:14,m=fr?9:12; // eye columns, mouth centre
  function p(x,y,q){px(b,ox+x,oy+y,q);} function eye(x,w){ rect(b,ox+x,oy+10,2,4,'K'); p(x,10,'W'); }
  function brow(x,d){ p(x,8+(d>0?1:0),'K');p(x+1,8,'K');p(x+2,8+(d<0?1:0),'K'); }
  if(k==='ok'||k==='det'){ eye(a+1);eye(c+1); if(k==='det'){p(a,8,'K');p(a+1,8,'K');p(a+2,9,'K');p(a+3,9,'K');p(c,9,'K');p(c+1,9,'K');p(c+2,8,'K');p(c+3,8,'K');}else{brow(a+1,0);brow(c+1,0);} p(m-1,15,'t');p(m,16,'R');p(m+1,16,'R');p(m+2,16,'R');p(m+3,15,'t'); }
  else if(k==='joy'){ [a,c].forEach(function(x){p(x,12,'K');p(x+1,11,'K');p(x+2,11,'K');p(x+3,12,'K');p(x,13,'K');p(x+3,13,'K');}); rect(b,ox+m-2,oy+14,6,1,'W');rect(b,ox+m-2,oy+15,6,1,'R');rect(b,ox+m-1,oy+16,4,1,'R');p(m-3,14,'K');p(m+4,14,'K'); }
  else if(k==='wow'){ [a,c].forEach(function(x){rect(b,ox+x,oy+9,4,5,'W');rect(b,ox+x+1,oy+10,2,3,'K');p(x,7,'K');p(x+1,7,'K');p(x+2,7,'K');p(x+3,7,'K');}); rect(b,ox+m,oy+15,2,3,'R');p(m-1,16,'R');p(m+2,16,'R'); }
  else if(k==='up'){ [a,c].forEach(function(x){rect(b,ox+x,oy+10,4,4,'W');rect(b,ox+x+1,oy+10,2,2,'K');rect(b,ox+x,oy+8,4,1,'K');}); rect(b,ox+m,oy+16,3,1,'R'); }
  else if(k==='ouch'){ [[a,0],[c,1]].forEach(function(q){var x=q[0],f=q[1];for(var i=0;i<3;i++){p(x+(f?3-i:i),10+i,'K');p(x+(f?3-i:i),14-i,'K');}}); rect(b,ox+m-1,oy+16,4,1,'R');p(m-1,17,'R'); }
  else if(k==='sad'){ [a,c].forEach(function(x,i){rect(b,ox+x+1,oy+12,2,2,'K');rect(b,ox+x,oy+11,4,1,'t'); if(i){p(x+1,8,'K');p(x,8,'K');p(x+2,9,'K');p(x+3,9,'K');}else{p(x+3,8,'K');p(x+2,8,'K');p(x+1,9,'K');p(x,9,'K');}}); p(m-1,17,'t');p(m,16,'t');p(m+1,16,'t');p(m+2,16,'t');p(m+3,17,'t'); }
  else if(k==='flat'){ eye(a+1);eye(c+1); rect(b,ox+a,oy+9,4,1,'K');rect(b,ox+c,oy+9,4,1,'K'); rect(b,ox+m,oy+16,4,1,'t'); }
  else if(k==='cool'){ rect(b,ox+m,oy+15,4,1,'W');p(m+4,14,'t');p(m-1,15,'t'); }
  if(k!=='cool'&&k!=='wow'){ if(!fr){p(18,13,'S');p(17,14,'t');} else {p(9,13,'S');p(10,13,'t');} if(!fr){p(a-1,14,'p');p(a,14,'p');}else{p(3,14,'p');p(4,14,'p');p(15,14,'p');p(16,14,'p');} } }
// ---- papers -------------------------------------------------------------------
function cv(col){ var b=Buf(11,14); rect(b,0,0,11,14,'W'); rect(b,0,0,4,14,col?'V':'G'); rect(b,1,1,2,3,col?'s':'g'); px(b,1,1,'K');px(b,2,1,'K'); 
  rect(b,5,2,5,1,col?'V':'g'); [5,7,9,11].forEach(function(y,i){rect(b,5,y,[5,4,5,3][i],1,col&&i%2===0?'C':'G');}); [6,8].forEach(function(y){rect(b,1,y,2,1,col?'L':'g');}); return b; }
var CV0=cv(0),CV1=cv(1);
function cvO(col){ var b=Buf(13,16); blit(b,col?CV1:CV0,1,1); outline(b,'K'); return b; }
var CVO0=cvO(0),CVO1=cvO(1);
function turn(s){ var o=Buf(s.h,s.w); for(var y=0;y<s.h;y++)for(var x=0;x<s.w;x++)o.d[x*o.w+(s.h-1-y)]=s.d[y*s.w+x]; return o; }
var CVT=turn(CVO0);
// ---- puppet. Everything is relative to the feet point (0,0); drawn facing right ----
var ADAM={sh:'V',shH:'L',shL:'P',leg:'n',legH:'m',legL:'N',shoe:'W',shoeL:'C',neck:'W',head:H34,front:HFR,pack:1};
var FRIEND={sh:'W',shH:'W',shL:'G',leg:'b',legH:'S',legL:'B',shoe:'K',shoeL:'B',neck:'s',head:HFD,front:HFD,pack:0,chain:1};
var LEGS={ // hip offset implied; [kneeX,kneeY,footX,footY] rel. to feet line
 stand:[[2,-7,2,0],[-3,-7,-4,0]], wide:[[4,-6,6,0],[-4,-6,-7,0]], tip:[[2,-8,2,-1],[-3,-8,-3,-1]],
 squat:[[7,-6,5,0],[-6,-6,-5,0]], jump:[[8,-11,6,-4],[-4,-7,-9,-3]], hang:[[5,-7,4,0],[-4,-6,-6,1]], fall:[[6,-9,8,-2],[-5,-9,-7,-3]], sit:[[7,-13,8,0],[5,-13,5,0]] };
var RUN=[[4,-7,8,0],[4,-7,3,0],[1,-7,-3,0],[-3,-7,-8,-3],[0,-8,-7,-7],[5,-9,1,-6]];
var WALK=[[3,-7,6,0],[2,-7,2,0],[0,-7,-3,0],[-2,-7,-6,-1],[0,-7,-4,-4],[4,-8,2,-3]];
function puppet(dst,x,y,o){ var P=o.who||ADAM,b=Buf(76,84),X=36,Y=72,hy=o.hy===undefined?-13:o.hy,ln=o.lean||0,fr=o.front;
  var L=o.legs||LEGS.stand,sy=hy-13+(o.sq||0),hd=o.head||[0,0];
  function leg(q,hx,a,hi,lo){ limb(b,X+hx,Y+hy,X+q[0],Y+q[1],5,a); limb(b,X+q[0],Y+q[1],X+q[2],Y+q[3]-4,5,a); limb(b,X+hx-1,Y+hy,X+q[0]-1,Y+q[1],1,hi); limb(b,X+q[0]-2,Y+q[1],X+q[2]-2,Y+q[3]-4,1,hi);
    var fx=X+q[2]-3,fy=Y+q[3]-4; rect(b,fx,fy,7,4,P.shoe); rect(b,fx+7,fy+1,2,3,P.shoe); rect(b,fx,fy+3,9,1,P.shoeL); rect(b,fx,fy,2,2,P.shoeL); }
  function arm(a,sx,far){ var ax=X+sx+ln,ay=Y+sy+3,c=far?P.shL:P.sh; if(!far){limb(b,ax,ay,ax+a[0],ay+a[1],6,P.shL,1);limb(b,ax+a[0],ay+a[1],ax+a[2],ay+a[3],6,P.shL,1);}
    limb(b,ax,ay,ax+a[0],ay+a[1],4,c); limb(b,ax+a[0],ay+a[1],ax+a[2],ay+a[3],4,c); if(!far){limb(b,ax-1,ay-1,ax+a[0]-1,ay+a[1]-1,1,P.shH);}
    var hx=ax+a[2],hyy=ay+a[3]; if(P.chain){limb(b,ax+a[0],ay+a[1],hx,hyy,3,far?'S':'s');} rect(b,hx-2,hyy-2,4,4,far?'S':'s'); rect(b,hx-2,hyy+1,4,1,far?'t':'S'); return [hx,hyy]; }
  function held(h,k){ if(!k)return; if(k==='cv0'||k==='cv1'){ blit(b,k==='cv1'?CVO1:CVO0,h[0]-(o.hdx===undefined?4:o.hdx),h[1]-(o.hdy===undefined?14:o.hdy)); } if(k==='tel'){ rect(b,h[0]-1,h[1]-7,6,9,'K'); rect(b,h[0],h[1]-6,4,6,'m'); rect(b,h[0],h[1]-6,2,2,'W'); } }
  if(P.pack&&!fr){ var bx=X-13+ln,by=Y+sy+1; rect(b,bx,by+1,8,11,'C'); rect(b,bx+1,by,7,13,'C'); rect(b,bx+1,by+1,1,9,'p'); rect(b,bx+1,by+11,7,2,'R'); rect(b,bx+1,by+6,5,1,'R'); rect(b,bx+2,by+7,4,3,'p'); px(b,bx+4,by+6,'Y'); }
  if(P.pack&&fr){ rect(b,X-9,Y+sy+1,18,11,'R'); }
  var bh=null; if(o.ba){ bh=arm(o.ba,fr?-6:4,!fr); if(o.bh)held(bh,o.bh); }
  leg(L[1],-3,P.legL,P.legL); leg(L[0],2,P.leg,P.legH);
  // torso
  var tx=X-6,ty=Y+sy,th=hy-sy+2; for(var j=0;j<th;j++){ var k=Math.round(ln*(1-j/th)),w=j===0?10:12; rect(b,tx+k+(j===0?1:0),ty+j,w,1,P.sh); rect(b,tx+k+1,ty+j,2,1,P.shH); rect(b,tx+k+9,ty+j,3,1,P.shL); }
  rect(b,tx,ty+th-1,12,1,P.shL);
  if(P.chain){ rect(b,tx+4+ln,ty+1,5,1,'s');px(b,tx+5+ln,ty+2,'Y');px(b,tx+6+ln,ty+3,'Y');px(b,tx+7+ln,ty+3,'Y');px(b,tx+8+ln,ty+2,'Y'); rect(b,tx,ty+th-1,12,1,'K');px(b,tx+7,ty+th-1,'Y'); }
  else { var nx=fr?tx+3:tx+5; rect(b,nx+ln,ty,6,1,'W');rect(b,nx+1+ln,ty+1,4,1,'W');rect(b,nx+2+ln,ty+2,2,2,'W');
    if(P.pack){ if(fr){rect(b,tx+1,ty+1,2,8,'C');rect(b,tx+9,ty+1,2,8,'C');} else rect(b,tx+2+ln,ty+1,2,9,'R'); } }
  // head
  var hx=X-10+ln+hd[0],hy2=ty-19+hd[1]; art(b,fr?P.front:P.head,hx,hy2); face(b,hx,hy2,o.face||'ok',fr);
  var fh=o.fa?arm(o.fa,fr?6:-4,false):null; if(o.fh&&fh)held(fh,o.fh);
  if(o.stuck){ blit(b,CVO0,hx+6,hy2+3); }
  outline(b,'K');
  blit(dst,b,x-(o.flip?76-1-X:X),y-Y,{flip:o.flip,map:o.map}); }
function run(t,f,set){ var i=Math.floor(t*f)%6; i=(i+6)%6; return [set[i],set[(i+3)%6],i%3===1?1:0,i]; }
// ---- things ---------------------------------------------------------------------
var HEART=['.KK...KK.','KCCK.KRRK','KWCCKCCRK','KCCCCCCRK','KCCCCCRRK','.KCCCRRK.','..KCRRK..','...KRK...','....K....'];
function heart(b,x,y,k){ if(k===0){ art(b,HEART,x,y); } else { art(b,HEART.map(function(r){return r.replace(/[CRW]/g,'P');}),x,y); } }
function halfHearts(b,x,y,p){ var l=HEART.map(function(r,j){return r.slice(0,4+(j%2))}),r=HEART.map(function(q,j){return '.........'.slice(0,4+(j%2))+q.slice(4+(j%2));}); var d=Math.round(p*9),f=Math.round(p*p*46-10*p); art(b,l,x-d,y+f);art(b,r,x+d,y+f); }
var TEL=['.KKKKKKKKKKKKKK.','KPPPPPPPPPPPPPPK','KPPPPPLLLLPPPPPK','KPmmmmmmmmmmmmPK','KPmmmmmmmmmmmmPK','KPmmWWmmmmmmmmPK','KPmWWWWmmmmmmmPK','KPmWWWWmmmmmmmPK','KPmmWWWmmmmmmmPK','KPmmmWWWmmmmmmPK','KPmmmmWWWmWWmmPK','KPmmmmmWWWWWWmPK','KPmmmmmmWWWWWmPK','KPmmmmmmmWWWmmPK','KPmmmmmmmmmmmmPK','KPNNNNNNNNNNNNPK','KPNNddNNNNRRNNPK','KPNdddWNNRRRWNPK','KPNdddWNNRRRWNPK','KPNNddNNNNRRNNPK','KPNNNNNNNNNNNNPK','KPPPPPPPPPPPPPPK','KPPPPPPLLPPPPPPK','.KKKKKKKKKKKKKK.'];
var WINGU=['..KK......','.KWWK.....','.KWWWKK...','KWWWWWWK..','KGWWWWWWK.','.KGGWWWWWK','..KKGGWWWK','....KKKGGK'];
var WINGD=['....KKKGGK','..KKGGWWWK','.KGGWWWWWK','KGWWWWWWK.','KWWWWWWK..','.KWWWKK...','.KWWK.....','..KK......'];
function flyPhone(b,x,y,t){ var up=Math.floor(t*14)%2,s=Math.floor(t*30)%2?1:-1; art(b,up?WINGU:WINGD,x-17,y+(up?-1:5)); art(b,up?WINGU:WINGD,x+7,y+(up?-1:5),1); art(b,TEL,x-8+s,y-2);
  if(Math.floor(t*8)%2){ [[-20,-2,-17,1],[-22,3,-19,3],[20,-2,17,1],[22,3,19,3]].forEach(function(q){line(b,x+q[0],y-3+q[1],x+q[2],y-3+q[3],'W');}); } }
var HAND=['.....KKK..........','....KWWWK.........','....KWWWK.........','....KWWWK.........','....KWWWK.........','....KWWWKKK.......','....KWWWWWWKKK....','....KWWWGWWWWWKK..','.KKKKWWWGWWGWWWWK.','KWWWKWWWWWWGWWGWWK','KWWWWWWWWWWWWWGWWK','.KWWWWWWWWWWWWWWGK','..KWWWWWWWWWWWWWGK','..KWWWWWWWWWWWWGGK','...KWWWWWWWWWWGGK.','...KGWWWWWWWWGGGK.','....KKKKKKKKKKKK..','....KVVVVVVVVVPK..','....KVVVVVVVVVPK..','....KKKKKKKKKKKK..'];
var CAT=['..........K...K.','.........KYK.KYK','.........KYYYYYK','.........KYKYKYK','.K.......KYYCYWK','KYK......KYWWWWK','KYK....KKKYYWWK.','KbK..KKYbYYYWWK.','KYK.KYbYYbYYWWK.','.KYKYYbYYbYYWK..','.KYYbYYYYYYYWK..','..KKbYYYYbYKWK..','...KYYYYYYYKWWK.','...KKKKKKKKKKKK.'];
function cat(b,x,y,t,flip){ var tw=Math.floor(t*3)%5===0; art(b,CAT.map(function(r,j){return tw&&j>3&&j<6?r.replace(/^(.K|KYK|KbK)/,function(q){return q.length===3?'...':'..';}):r;}),x,y-14,flip); }
