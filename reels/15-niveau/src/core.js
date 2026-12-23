// ---- palette (24 colours) -------------------------------------------------
var PAL = {K:'#1e1330',P:'#3a2560',V:'#5c4196',L:'#8a69c8',W:'#fff6e6',G:'#d8c3cf',g:'#9a82a8',s:'#f2bc90',S:'#dba079',t:'#a8664f',
B:'#5e3440',b:'#91543f',C:'#f47a5e',R:'#b9344d',p:'#ffb27c',y:'#ffe3a6',Y:'#f5b83d',N:'#423c8c',n:'#6469bd',m:'#979de0',D:'#265049',d:'#4c8f5c',M:'#c46a8c',u:'#7f4a86'};
var KEYS = Object.keys(PAL), I = {'.':0,' ':0}, RGB = [[0,0,0]];
KEYS.forEach(function(k,i){ I[k]=i+1; var h=PAL[k]; RGB.push([parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]); });
function remap(o){ var a=new Uint8Array(25); for(var i=0;i<25;i++)a[i]=i; for(var k in o)a[I[k]]=I[o[k]]; return a; }
var DIM = remap({W:'m',G:'n',g:'N',s:'n',S:'N',t:'P',B:'K',b:'P',C:'V',R:'P',p:'V',y:'n',Y:'n',N:'P',n:'N',m:'N',D:'K',d:'P',M:'P',u:'P',V:'P',L:'N',P:'K'});
// ---- buffers ----------------------------------------------------------------
function Buf(w,h){ return {w:w,h:h,d:new Uint8Array(w*h)}; }
function clr(b){ b.d.fill(0); }
function px(b,x,y,c){ x|=0;y|=0; if(x>=0&&y>=0&&x<b.w&&y<b.h) b.d[y*b.w+x]=I[c]; }
function get(b,x,y){ return x>=0&&y>=0&&x<b.w&&y<b.h ? b.d[y*b.w+x] : 0; }
function rect(b,x,y,w,h,c){ for(var j=0;j<h;j++)for(var i=0;i<w;i++)px(b,x+i,y+j,c); }
function disc(b,cx,cy,r,c){ for(var y=-Math.ceil(r);y<=r;y++)for(var x=-Math.ceil(r);x<=r;x++) if(x*x+y*y<=r*r+r*.35) px(b,cx+x,cy+y,c); }
function line(b,x0,y0,x1,y1,c,w){ w=w||1; var n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1),o=Math.floor(w/2); for(var i=0;i<=n;i++) rect(b,Math.round(x0+(x1-x0)*i/n)-o,Math.round(y0+(y1-y0)*i/n)-o,w,w,c); }
// rounded limb stamp; clip=true paints only over existing pixels
function limb(b,x0,y0,x1,y1,w,c,clip){ var n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1),o=Math.floor(w/2);
  for(var i=0;i<=n;i++){ var X=Math.round(x0+(x1-x0)*i/n)-o,Y=Math.round(y0+(y1-y0)*i/n)-o;
    for(var j=0;j<w;j++)for(var k=0;k<w;k++){ if(w>3&&(j===0||j===w-1)&&(k===0||k===w-1))continue; if(clip&&!get(b,X+k,Y+j))continue; px(b,X+k,Y+j,c);} } }
function art(b,rows,x,y,flip){ for(var j=0;j<rows.length;j++){ var r=rows[j]; for(var i=0;i<r.length;i++) if(r[i]!=='.'&&r[i]!==' ') px(b,x+(flip?r.length-1-i:i),y+j,r[i]); } }
function blit(dst,src,x,y,o){ o=o||{}; x=Math.round(x);y=Math.round(y); var m=o.map,f=o.flip;
  var sx0=o.sx||0,sy0=o.sy||0,sw=o.sw||src.w-sx0,sh=o.sh||src.h-sy0;
  for(var j=0;j<sh;j++){ var Y=y+j; if(Y<0||Y>=dst.h)continue; if(sy0+j>=src.h||sy0+j<0)continue;
    for(var i=0;i<sw;i++){ var X=x+i; if(X<0||X>=dst.w)continue; var q=f?sx0+sw-1-i:sx0+i; if(q<0||q>=src.w)continue; var c=src.d[(sy0+j)*src.w+q]; if(c) dst.d[Y*dst.w+X]=m?m[c]:c; } } }
function outline(b,c){ var s=b.d.slice(),w=b.w,h=b.h,k=I[c]; for(var y=0;y<h;y++)for(var x=0;x<w;x++){ var i=y*w+x; if(s[i])continue;
  if((x>0&&s[i-1])||(x<w-1&&s[i+1])||(y>0&&s[i-w])||(y<h-1&&s[i+w])) b.d[i]=k; } }
var BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function dith(x,y,v){ return v*16>BAY[(y&3)*4+(x&3)]+.5; }
function rng(s){ return function(){ s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff; }; }
// ---- time helpers -----------------------------------------------------------
function cl(v){ return v<0?0:v>1?1:v; }
function sg(t,a,b){ return cl((t-a)/(b-a)); }
function mix(a,b,p){ return a+(b-a)*p; }
function eo(p){ return 1-Math.pow(1-p,3); }
function ei(p){ return p*p; }
function eio(p){ return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2; }
function bo(p){ var c=1.7; return 1+(c+1)*Math.pow(p-1,3)+c*Math.pow(p-1,2); }
// ---- font: 5x7, rows 0-6, descenders 7-8, accents above -------------------
var F={
A:'.###./#...#/#...#/#####/#...#/#...#/#...#',B:'####./#...#/#...#/####./#...#/#...#/####.',C:'.###./#...#/#..../#..../#..../#...#/.###.',
D:'####./#...#/#...#/#...#/#...#/#...#/####.',E:'####/#.../#.../###./#.../#.../####',G:'.###./#...#/#..../#.###/#...#/#...#/.###.',
I:'###/.#./.#./.#./.#./.#./###',L:'#.../#.../#.../#.../#.../#.../####',M:'#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',N:'#...#/##..#/##..#/#.#.#/#..##/#..##/#...#',
O:'.###./#...#/#...#/#...#/#...#/#...#/.###.',P:'####./#...#/#...#/####./#..../#..../#....',R:'####./#...#/#...#/####./#.#../#..#./#...#',
T:'#####/..#../..#../..#../..#../..#../..#..',U:'#...#/#...#/#...#/#...#/#...#/#...#/.###.',V:'#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
a:'...../...../.###./....#/.####/#...#/.####',b:'#..../#..../####./#...#/#...#/#...#/####.',c:'..../..../.###/#.../#.../#.../.###',
d:'....#/....#/.####/#...#/#...#/#...#/.####',e:'...../...../.###./#...#/#####/#..../.###.',i:'#/./#/#/#/#/#',k:'#.../#.../#..#/#.#./##../#.#./#..#',
l:'#/#/#/#/#/#/#',n:'...../...../####./#...#/#...#/#...#/#...#',o:'...../...../.###./#...#/#...#/#...#/.###.',p:'...../...../####./#...#/#...#/#...#/####./#..../#....',
r:'..../..../#.##/##../#.../#.../#...',s:'..../..../.###/#.../.##./...#/###.',t:'.#../.#../####/.#../.#../.#../..##',u:'...../...../#...#/#...#/#...#/#...#/.####',
v:'...../...../#...#/#...#/#...#/.#.#./..#..',x:'...../...../#...#/.#.#./..#../.#.#./#...#',
'1':'.#./##./.#./.#./.#./.#./###','2':'.###./#...#/....#/..##./.#.../#..../#####','3':'####./....#/....#/.###./....#/....#/####.','5':'#####/#..../####./....#/....#/#...#/.###.','7':'#####/....#/...#./..#../..#../..#../..#..',
'(':'.#/#./#./#./#./#./.#',')':'#./.#/.#/.#/.#/.#/#.','?':'.###./#...#/....#/...#./..#../...../..#..',':':'./#/./././#/.','.':'./././././././#'.slice(2),',':'../../../../../.#/.#/#.','’':'.#/.#/#./../../../..',' ':'../../../../../../..','\u00a0':'../../../../../../..'};
var ACC={'É':['E','ac',-3],'À':['A','gr',-3],'é':['e','ac',-1],'à':['a','gr',-1]};
var GL={};
function glyph(ch){ if(GL[ch])return GL[ch]; var a=ACC[ch],base=a?a[0]:ch,s=F[base]; if(!s)throw new Error('no glyph '+ch);
  var rows=s.split('/'),w=rows[0].length,g=Buf(w,13); rows.forEach(function(r,j){for(var i=0;i<w;i++)if(r[i]==='#')g.d[(j+3)*w+i]=1;});
  if(a){ var y=a[2]+3, m=Math.floor(w/2); if(a[1]==='ac'){ px(g,m+1,y,'K');px(g,m,y+1,'K'); if(w>4)px(g,m+1+(w>4?0:0),y,'K'); } else { px(g,m-1,y,'K');px(g,m,y+1,'K'); } }
  return GL[ch]=g; }
function s2x(g){ var o=Buf(g.w*2,g.h*2); for(var y=0;y<g.h;y++)for(var x=0;x<g.w;x++){ var P=get(g,x,y),A=get(g,x,y-1),R=get(g,x+1,y),L=get(g,x-1,y),D=get(g,x,y+1);
  var a=P,b=P,c=P,d=P; if(L===A&&L!==D&&A!==R)a=A; if(A===R&&A!==L&&R!==D)b=R; if(D===L&&D!==R&&L!==A)c=L; if(R===D&&R!==A&&D!==L)d=D;
  if(P){a=b=c=d=P;} var i=y*2*o.w+x*2; o.d[i]=a;o.d[i+1]=b;o.d[i+o.w]=c;o.d[i+o.w+1]=d; } return o; }
function fat(g,n){ var o=Buf(g.w+n,g.h); for(var y=0;y<g.h;y++)for(var x=0;x<g.w;x++)if(g.d[y*g.w+x])for(var k=0;k<=n;k++)o.d[y*o.w+x+k]=1; return o; }
var G2={},G4={};
function big(ch,z){ if(z===1)return glyph(ch); if(z===2)return G2[ch]||(G2[ch]=fat(s2x(glyph(ch)),1)); return G4[ch]||(G4[ch]=fat(s2x(s2x(glyph(ch))),2)); }
function tw(s,z,g){ if(g!==undefined){var q=0;for(var j=0;j<s.length;j++)q+=big(s[j],z).w+g;return q-g;} var w=0; for(var i=0;i<s.length;i++)w+=big(s[i],z).w+(z===4?3:z===2?2:1); return w-(z===4?3:z===2?2:1); }
// text: y = top of capitals. o: {c, hi, out, sh}
function text(b,s,x,y,z,o){ o=o||{}; x=Math.round(x);y=Math.round(y); var W=tw(s,z)+8,H=13*z+8,T=Buf(W,H),cx=4; var c=I[o.c||'K'],n=o.n===undefined?s.length:o.n;
  for(var i=0;i<s.length;i++){ var g=big(s[i],z); if(i<n)for(var j=0;j<g.d.length;j++)if(g.d[j])T.d[(Math.floor(j/g.w)+4)*W+cx+j%g.w]=c; cx+=g.w+(o.g!==undefined?o.g:z===4?3:z===2?2:1); }
  if(o.lo){ var q=3*z+4+Math.round(3.6*z); for(var yy=q;yy<H;yy++)for(var xx=0;xx<W;xx++)if(T.d[yy*W+xx])T.d[yy*W+xx]=I[o.lo]; }
  if(o.out)outline(T,o.out);
  if(o.sh){ var S=T.d.slice(); for(var k=o.sh;k>0;k--)for(yy=H-1;yy>=k;yy--)for(xx=0;xx<W;xx++) if(!T.d[yy*W+xx]&&S[(yy-k)*W+xx])T.d[yy*W+xx]=I['K']; }
  blit(b,T,x-4,y-4-3*z); }
function textC(b,s,cx,y,z,o){ text(b,s,cx-Math.floor(tw(s,z,o&&o.g)/2),y,z,o); }
