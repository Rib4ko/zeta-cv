"""Draws every painted piece of the hanout as SVG, renders it, then gives it gouache edges and pigment.
Run: python tools/paint.py [name ...]   -> assets/art/*.webp + tools/boxes.json   (world units; wide frame = 0..1080 x 0..1920)"""
import random, math, json, sys, pathlib, io
import numpy as np, cv2
from scipy.ndimage import gaussian_filter
ROOT=pathlib.Path(__file__).resolve().parent.parent
WALL,GREEN,RED,MINT,SHADOW,CARD='#E9D3A8','#1F5B4A','#D2452D','#8FBF8A','#3A2A22','#C99B63'
CREAM,MUST,VIOLET,GREEND,REDD,SKIN,SKIND,SHIRT,SHIRTD='#F6E9CD','#E0A530','#4F4C9E','#153F35','#A5321F','#D49A70','#B9805B','#3B3A3D','#2A282B'
R=random.Random(7)
S={}  # name -> (x,y,w,h,scale,svg)
def add(n,x,y,w,h,svg,k=2.3): S[n]=(x,y,w,h,k,svg)
def P(d,f,extra=''): return f'<path d="{d}" fill="{f}" {extra}/>'
def L(d,c,w,extra=''): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'
def Q(x,y,w,h,f,r=0,extra=''): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}" {extra}/>'
def E(x,y,a,b,f,extra=''): return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{f}" {extra}/>'
def G(s,x=0,y=0,r=0,k=1,extra=''): return f'<g transform="translate({x:.1f} {y:.1f}) rotate({r:.2f}) scale({k})" {extra}>{s}</g>'
def mix(a,b,t):
    a=[int(a[i:i+2],16) for i in (1,3,5)];b=[int(b[i:i+2],16) for i in (1,3,5)]
    return '#%02x%02x%02x'%tuple(round(p+(q-p)*t) for p,q in zip(a,b))
dk=lambda c,t=.28: mix(c,SHADOW,t)
lt=lambda c,t=.3: mix(c,'#FFF3D6',t)

# ---------- goods: drawn standing on (0,0), centred ----------
def badge(kind,w,c):
    if kind=='sun': return E(0,0,w,w,c)+''.join(L(f'M{math.cos(a)*w*1.25:.1f} {math.sin(a)*w*1.25:.1f}L{math.cos(a)*w*1.6:.1f} {math.sin(a)*w*1.6:.1f}',c,w*.22) for a in [i*math.pi/4 for i in range(8)])
    if kind=='leaf': return P(f'M0 {w}C{-w*1.3} {w*.2} {-w*.7} {-w} 0 {-w*1.4}C{w*.7} {-w} {w*1.3} {w*.2} 0 {w}Z',c)
    if kind=='fish': return P(f'M{-w*1.5} 0C{-w*.6} {-w} {w*.6} {-w*.9} {w} 0L{w*1.7} {-w*.7}L{w*1.6} {w*.7}L{w} 0C{w*.6} {w*.9} {-w*.6} {w} {-w*1.5} 0Z',c)
    if kind=='pot': return P(f'M{-w} {w}C{-w*1.3} 0 {-w*.7} {-w*.6} 0 {-w*.7}C{w*.7} {-w*.6} {w*1.3} 0 {w} {w}Z M{w*.8} {w*.3}L{w*1.9} {-w*.6}L{w*1.5} {w*.4}L{w} {w*.8}Z M{-w*.2} {-w*.6}h{w*.4}v{-w*.5}h{-w*.4}Z',c)+L(f'M{-w} {w*.6}C{-w*2} {w*.4} {-w*1.7} {-w*.6} {-w*.7} {-w*.2}',c,w*.28)
    if kind=='tom': return E(0,w*.1,w*1.15,w,c)+P(f'M{-w*.6} {-w*.8}L0 {-w*.5}L{w*.6} {-w*.9}L{w*.1} {-w*1.2}Z',GREEN)
    return ''
def tin(w,h,c,lab,kind):
    m='#B9B3A2'
    return Q(-w/2,-h,w,h,c,3)+Q(w*.2,-h+2,w*.3,h-2,dk(c,.3))+Q(-w/2+3,-h*.78,w-3,h*.52,lab)+Q(w*.2+2,-h*.78,w*.3-2,h*.52,dk(lab,.18))\
     +G(badge(kind,h*.13,c if c!=lab else RED),-w*.05,-h*.51)+E(0,-h,w/2,h*.07,lt(m,.35))+E(1,-h+1,w*.4,h*.045,m)+Q(-w/2,-6,w,6,m,2)+Q(-w*.42,-h*.7,w*.06,h*.36,lt(lab,.6))
def teabox(w,h,c,lab,kind='pot'):
    return P(f'M{w/2} {-h}l9 -8v{h}l-9 8Z',dk(c,.45))+P(f'M{-w/2} {-h}l9 -8h{w}l-9 8Z',lt(c,.35))+Q(-w/2,-h,w,h,c)+Q(-w/2,-h,w,h*.16,lab)+E(1,-h*.45,w*.33,h*.24,lab)+G(badge(kind,w*.13,c),0,-h*.44)+Q(-w*.34,-h*.13,w*.68,h*.05,lab)
def cone(h,k=1):
    w=h*.42
    return P(f'M{-w/2} 0L{-w*.13} {-h*.93}Q0 {-h*1.04} {w*.13} {-h*.93}L{w/2} 0Q0 {h*.05} {-w/2} 0Z',VIOLET)+P(f'M{w*.03} {-h*.97}L{w*.13} {-h*.93}L{w/2} 0L{w*.16} {h*.02}Z',dk(VIOLET,.4))\
      +L(f'M{-w*.2} {-h*.2}L{-w*.07} {-h*.85}',lt(VIOLET,.3),2.5)+P(f'M{-w*.31} {-h*.46}L{w*.3} {-h*.5}L{w*.37} {-h*.25}L{-w*.38} {-h*.21}Z',CREAM)+G(badge('sun',h*.045,RED),0,-h*.355)+L(f'M{-w*.17} {-h*.8}L{w*.19} {-h*.77}',CREAM,2)
def bottle(h,w=None):
    w=w or h*.34; o='#E3B23A'
    return P(f'M{-w/2} -4L{-w/2} {-h*.55}C{-w/2} {-h*.72} {-w*.17} {-h*.72} {-w*.17} {-h*.88}H{w*.17}C{w*.17} {-h*.72} {w/2} {-h*.72} {w/2} {-h*.55}V-4Q0 3 {-w/2} -4Z',o)\
      +P(f'M{w*.1} {-h*.86}H{w*.17}C{w*.17} {-h*.72} {w/2} {-h*.72} {w/2} {-h*.55}V-4L{w*.2} -1Z',dk(o,.25))+Q(-w*.2,-h,w*.4,h*.13,RED,2)+Q(-w/2+1,-h*.5,w-1,h*.3,CREAM)+G(badge('sun',h*.055,'#C98A1E'),0,-h*.35)+Q(-w*.4,-h*.47,w*.08,h*.4,lt(o,.7),2)
def jar(h,w,c,lid=RED):
    return Q(-w/2,-h*.86,w,h*.86,'#CFD3B8',7)+Q(-w/2+4,-h*.7,w-8,h*.7-4,c,5)+Q(w*.2,-h*.7,w*.3-4,h*.7-4,dk(c,.25),4)+Q(-w/2+2,-h,w-4,h*.17,lid,3)+Q(w*.15,-h,w*.35-2,h*.17,dk(lid),3)+Q(-w*.36,-h*.76,w*.08,h*.55,'#F4F1DC',2)
def sack(w,h,c,lab,kind='leaf'):
    return P(f'M{-w/2} 0C{-w*.56} {-h*.4} {-w*.5} {-h*.7} {-w*.44} {-h*.93}L{-w*.3} {-h}L0 {-h*.95}L{w*.33} {-h*1.01}L{w*.45} {-h*.92}C{w*.52} {-h*.6} {w*.56} {-h*.3} {w/2} 0Z',c)+P(f'M{w*.2} -2L{w*.25} {-h*.95}L{w*.45} {-h*.92}C{w*.52} {-h*.6} {w*.56} {-h*.3} {w/2} 0Z',dk(c,.2))+Q(-w*.33,-h*.7,w*.62,h*.42,lab)+G(badge(kind,w*.13,c),-w*.02,-h*.48)+L(f'M{-w*.36} {-h*.88}L{w*.36} {-h*.86}',dk(c,.35),2)
def eggtray(w,n,seed):
    r=random.Random(seed);o='';y=0;g='#A39A8C'
    for t in range(n):
        x0=r.uniform(-4,4)
        o+=P(f'M{x0-w/2} {y}L{x0-w/2+6} {y-16}H{x0+w/2-6}L{x0+w/2} {y}Z',dk(g,.15*(t%2)))
        k=int(w/21)
        for i in range(k):
            x=x0-w/2+12+i*(w-24)/(k-1); c=r.choice(['#E8C9A0','#DDB58A','#F1DDBF','#D9A878'])
            o+=E(x,y-21,9.5,12,c)+E(x-3,y-25,3,4,lt(c,.6))
        o+=P(f'M{x0-w/2+2} {y-8}'+''.join(f'q{(w-4)/k/2:.1f} -13 {(w-4)/k:.1f} 0' for _ in range(k))+f'L{x0+w/2} {y}H{x0-w/2}Z',g)+L(f'M{x0-w/2+4} {y-2}H{x0+w/2-4}',dk(g,.4),2)
        y-=24
    return o
def bread(w):
    c='#D9A35B'
    return P(f'M{-w/2} -6C{-w/2} {-w*.2} {-w*.3} {-w*.26} 0 {-w*.26}C{w*.3} {-w*.26} {w/2} {-w*.2} {w/2} -6C{w*.4} 4 {-w*.4} 4 {-w/2} -6Z',c)+P(f'M{-w/2} -6C{-w*.3} {-w*.06} {w*.3} {-w*.06} {w/2} -6C{w*.4} 4 {-w*.4} 4 {-w/2} -6Z','#F0D9A6')+P(f'M{w*.1} {-w*.255}C{w*.35} {-w*.24} {w/2} {-w*.2} {w/2} -8C{w*.42} {-w*.06} {w*.3} {-w*.07} {w*.2} {-w*.06}Z','#B87C3C')+''.join(E(x*w,-w*(.2-abs(x)*.12),2.4,1.6,'#8E5B2B') for x in (-.3,-.17,-.05,.08,.2,.31))
def mint(h,seed):
    r=random.Random(seed);o=''
    for i in range(7): o+=L(f'M{(i-3)*3} 0C{(i-3)*4} {-h*.3} {(i-3)*9} {-h*.5} {(i-3)*13+r.uniform(-5,5):.1f} {-h*.75:.1f}','#4E7F4F',4)
    lv=[]
    for i in range(44):
        a=r.uniform(-1,1); y=-h*r.uniform(.38,1.0); x=a*h*.36*(1-abs(y+h*.7)/h*.6)
        lv.append((y,x))
    for i,(y,x) in enumerate(sorted(lv)):
        c=r.choice([MINT,'#5E9A60','#3F7A4E','#77AE74','#2F6844'])
        o+=G(P('M0 0C-11 -5 -10 -17 0 -25C10 -17 11 -5 0 0Z',c)+L('M0 -3V-19',lt(c,.35),1.4),x,y+8,r.uniform(-75,75)+x*.5,h/125)
    return o+Q(-11,-h*.3,22,9,RED,3)
def shelfrow(x0,x1,y,makers,seed,gap=(1,5)):
    return f'<g transform="translate(0 -9)">{rank(x0+8,x1,y,makers,seed+50,(-6,2))}</g>'.replace('<g ','<g filter="url(#rear)" ',1)+rank(x0,x1,y,makers,seed,gap)
def rank(x0,x1,y,makers,seed,gap):
    r=random.Random(seed);x=x0;o='';i=0
    while True:
        w,s=makers(r,i); 
        if x+w>x1:
            t=0
            while x+w>x1 and t<12: w,s=makers(r,i+t);t+=1
            if x+w>x1+9: break
        o+=P(f'M{x+w*.15:.1f} {y}l{w*.95:.1f} -2l8 -34l-{w*.5:.1f} 0Z','#1d1512','opacity=".45"')
        o+=G(s,x+w/2,y-r.choice([0,0,0,1]),r.choice([0,0,-1.6,1.4,.7,-2.6]))
        x+=w+r.uniform(*gap);i+=1
    return o
TC=[(RED,CREAM,'tom'),(RED,MUST,'tom'),(GREEN,CREAM,'fish'),(MUST,RED,'fish'),('#3F6EA5',CREAM,'fish'),(MINT,CREAM,'leaf'),(CREAM,RED,'sun')]
def mk_tins(r,i):
    c=TC[(i//2+r.randint(0,1)*(i%3==0))%len(TC)];w=r.uniform(52,60);h=r.uniform(68,78)
    s=tin(w,h,*c)
    if r.random()<.6: s+=G(tin(w-3,h*.62,*TC[r.randint(0,6)]),r.uniform(-5,5),-h,r.uniform(-2,2))
    return w,s
def mk_tea(r,i):
    c=[(GREEN,MUST),(RED,CREAM),(GREEN,CREAM),(MUST,GREEN),(VIOLET,CREAM)][(i*2+r.randint(0,1))%5];w=r.uniform(56,70);h=r.uniform(82,104)
    s=teabox(w,h,*c)
    if h<90: s+=G(teabox(w-6,26,*[(MUST,RED),(GREEN,MUST)][i%2],kind=''),r.uniform(-6,4),-h)
    return w+7,s
def mk_cones(r,i): h=r.uniform(112,128); return h*.40,cone(h)
def mk_bot(r,i): h=r.uniform(112,124); return h*.36,bottle(h)
def mk_jar(r,i): h=r.uniform(76,98);w=r.uniform(56,66); return w,jar(h,w,['#B5482A','#D9A441','#6E7F3A','#8A5A34','#E6C98C','#A33327'][i%6],[RED,GREEN,MUST][i%3])
def mk_sack(r,i): h=r.uniform(92,118);w=r.uniform(70,86); return w,sack(w,h,[CREAM,'#D9C08C',MINT,'#C9D5C0'][i%4],[RED,GREEN,VIOLET][i%3],['leaf','sun','pot'][i%3])
def shelf(y,x0=78,x1=1002):
    return Q(x0,y,x1-x0,13,'#A8743F')+Q(x0,y+9,x1-x0,6,'#6E4526')+Q(x0,y+15,x1-x0,14,'#1f1613',0,'opacity=".5"')+L(f'M{x0+30} {y+4}H{x0+260}M{x0+420} {y+5}H{x0+790}','#C48D52',2)

# ---------- back plate ----------
b='<filter id="rear" color-interpolation-filters="sRGB"><feColorMatrix values=".42 0 0 0 .06  0 .4 0 0 .045  0 0 .4 0 .035  0 0 0 1 0"/></filter>'+Q(60,430,960,900,'#4A3428')+''.join(Q(60+i*96,430,3,900,'#3B2920') for i in range(11))
b+=shelfrow(84,330,625,mk_cones,3)+shelfrow(326,640,625,mk_bot,4)+shelfrow(640,1000,625,mk_tins,12)+shelf(625)
b+=shelfrow(84,186,785,mk_tea,21)+shelfrow(272,430,785,mk_tea,8)+shelfrow(430,640,785,mk_jar,5)+shelfrow(642,768,785,mk_tins,31)+shelfrow(832,1000,785,mk_tins,6)+shelf(785)
b+=shelfrow(84,390,935,mk_jar,14)+shelfrow(700,1000,935,mk_bot,9)+shelf(935)
b+=shelfrow(84,390,1085,mk_sack,2)+G(eggtray(150,4,3),770,1085)+shelfrow(850,1000,1085,mk_cones,17)+shelf(1085)
b+=shelfrow(700,1000,1235,mk_sack,19)+shelf(1235)
b+=Q(384,785,7,470,'#7A4E2C')+Q(690,785,7,470,'#7A4E2C')
# awning shadow, hard, scalloped
b+=P('M60 430H1020V505'+''.join('q-24 26 -48 0' for _ in range(20))+'Z','#1b120f','opacity=".5"')
add('back',60,430,960,900,b)

# ---------- facade with the opening cut out ----------
f=P('M-100 -140H1180V2060H-100Z M72 430V1572H1008V430Z',WALL,'fill-rule="evenodd"')
f+=P('M-100 -140H1180V60C900 90 700 40 420 70C200 92 40 60 -100 84Z',mix(WALL,'#ffffff',.25))+P('M1022 520C1060 540 1090 700 1180 690V980C1100 960 1040 900 1022 860Z',mix(WALL,'#C98B5A',.22))
f+=P('M-100 1330H50V1640H-100Z M1030 1330H1180V1640H1030Z','#C4663F')+L('M-100 1330H50M1030 1330H1180','#8E4226',5)
f+=P('M1036 1400q24 -8 34 10t-12 34t-30 -14Z',WALL)
f+=P('M1040 180c26 -8 60 6 66 34s-30 40 -52 30s-40 -56 -14 -64Z','#C99F77')+L('M1062 246l12 60l-14 40l18 58','#A98457',3)+L('M20 120l-14 44l12 30l-10 50','#A98457',3)
# upstairs window
f+=Q(330,-140,420,158,'#1d1512')+Q(318,-140,206,150,GREEN)+Q(556,-140,206,150,GREEN)+''.join(Q(330,-140+i*22,182,7,GREEND)+Q(568,-140+i*22,182,7,GREEND) for i in range(7))+Q(296,12,490,24,mix(WALL,'#ffffff',.4))+Q(296,34,490,16,'#B08E5E')
f+=L('M-100 96C150 152 420 128 600 142S900 90 1180 128',SHADOW,5)+L('M-100 104C150 168 420 140 600 150S900 108 1180 150','#5b4636',3)
# sign board
f+=Q(104,176,884,156,'#A98457')+Q(92,162,884,156,GREEND)+Q(98,166,870,144,GREEN)+L('M116 184H950V294H116Z',CREAM,4)+L('M126 194H940V284H126Z',MUST,2)
f+=E(108,176,5,5,'#c9c2ae')+E(958,176,5,5,'#c9c2ae')+E(958,300,5,5,'#c9c2ae')
# jambs
f+=Q(46,430,28,1142,GREEN)+Q(66,430,8,1142,GREEND)+Q(1006,430,28,1142,GREEN)+Q(1006,430,8,1142,'#2F7562')+Q(74,430,12,1142,'#1b120f',0,'opacity=".35"')
# step and pavement
f+=Q(-100,1572,1280,36,'#CDBB97')+Q(-100,1604,1280,26,'#8C7355')+Q(-100,1628,1280,440,'#B79B76')
for j,y in enumerate((1628,1690,1772,1880,2010)):
    f+=L(f'M-100 {y}H1180','#9A7E5C',4)
    for i in range(-1,8):
        x=540+(i*190-520+(j%2)*95)*(1+j*.16); f+=L(f'M{x:.0f} {y}L{540+(x-540)*1.1:.0f} {y+[62,82,108,130,60][j]}','#9A7E5C',4)
f+=E(560,1850,70,12,'#A4845F')
f+=P('M46 1630H1034L1080 1660H92Z','#7a6047','opacity=".5"')
add('facade',-100,-140,1280,2200,f,2.0)
# awning
a='';n=11;x0,x1,X0,X1=60,1020,16,1064;top,bot=322,430
for i in range(n):
    u,v=i/n,(i+1)/n;c=RED if i%2==0 else CREAM
    p=[x0+(x1-x0)*u,x0+(x1-x0)*v,X0+(X1-X0)*v,X0+(X1-X0)*u]; m=(p[2]+p[3])/2;r=(p[2]-p[3])/2
    a+=P(f'M{p[0]:.0f} {top}H{p[1]:.0f}L{p[2]:.0f} {bot}H{p[3]:.0f}Z',c)
    a+=P(f'M{p[3]:.0f} {bot}H{p[2]:.0f}V{bot+22}A{r:.0f} 24 0 0 1 {p[3]:.0f} {bot+22}Z',dk(c,.22))+L(f'M{p[3]+3:.0f} {bot+22}A{r-3:.0f} 22 0 0 0 {p[2]-3:.0f} {bot+22}',CREAM if i%2==0 else RED,3)
a+=P('M60 322H1020L1024 334H56Z','#5b2a1e','opacity=".6"')+Q(16,427,1048,4,'#7d2417',0,'opacity=".6"')
add('awning',10,316,1060,170,a)
# shutter roll box
r_=Q(72,436,936,58,'#8B9A93')+''.join(Q(72,438+i*11,936,4,'#5E6E68') for i in range(5))+Q(72,482,936,12,'#4a5a55')
add('roll',72,436,936,60,r_)
# shutter
s=Q(0,0,936,1140,GREEN)
for i in range(32):   # one slat = 36 px = the pitch of the five bars of the logo's Z
    y=i*36; s+=Q(0,y,936,8,'#2C705C')+Q(0,y+28,936,8,GREEND)
s+=P('M660 0H936V1140H760Z','#174a3d','opacity=".45"')+Q(0,1096,936,44,'#6F7F79')+Q(0,1096,936,10,'#A9B5AE')+Q(0,1128,936,12,'#465650')+Q(438,1104,60,20,SHADOW,8)
s+=P('M40 980l30 -8l20 40l-40 16Z M860 900l36 6l-6 60l-24 -20Z','#8a5a3a','opacity=".7"')
add('shutter',72,432,936,1140,G(s,72,432),1.7)
s2=''.join(Q(0,i*36+28,936,8,'#0b231d',0,'opacity=".42"') for i in range(30))
add('slats',72,432,936,1140,G(s2,72,432),1.7)

# ---------- hanging sachet strips ----------
h='';rr=random.Random(5)
def strip(x,y0,n,w,hh,c,lab):
    o=L(f'M{x} {y0-14}V{y0}',CREAM,3)
    for i in range(n):
        yy=y0+i*(hh+2);dx=math.sin(i*.8+x)*2.5
        o+=G(Q(-w/2,0,w,hh,c,2)+Q(w*.2,0,w*.3,hh,dk(c,.22),2)+E(-1,hh*.5,w*.3,hh*.26,lab)+E(0,hh*.5,w*.12,hh*.13,c)+L(f'M{-w/2} 2H{w/2}',dk(c,.4),2,'stroke-dasharray="4 4"'),x+dx,yy,rr.uniform(-2,2))
    return o
h+=strip(112,490,6,44,46,RED,MUST)+strip(164,490,4,42,44,MUST,CREAM)+strip(926,490,5,44,46,'#3F6EA5',CREAM)+strip(976,490,7,42,42,MINT,RED)
add('hang',80,470,930,340,h)

# ---------- counter ----------
c=Q(74,1268,932,62,'#24695A')+Q(74,1268,932,8,'#3C8672')+P('M74 1300L1006 1290V1318L74 1326Z','#1c5547')+Q(74,1322,932,14,GREEND)+Q(74,1336,932,240,MINT)
for i in range(13): c+=Q(74+i*72,1336,4,240,'#6B9C6C')+Q(78+i*72,1336,5,240,'#A9D0A1')
c+=Q(74,1336,932,20,'#4d6f51',0,'opacity=".6"')+Q(74,1540,932,36,'#6B9C6C')
c+=P('M690 1306h240l30 12h-240Z','#123a31')+G(bread(178),768,1300)+G(bread(170),776,1264,-2)+G(bread(150),764,1230,3)
c+=P('M898 1316L888 1246H984L974 1316Z',RED)+P('M950 1316L954 1246H984L974 1316Z',REDD)+Q(884,1238,104,13,lt(RED,.2),4)+G(mint(128,2),916,1252,-9)+G(mint(136,5),956,1254,8)
add('counter',74,1090,932,486,c)

# ---------- till ----------
t=P('M106 1212V1050C106 1010 128 988 160 984L300 984C334 988 356 1010 356 1050V1212Z',MUST)+P('M300 984C334 988 356 1010 356 1050V1212H318V1050C318 1010 314 990 300 984Z',dk(MUST,.32))
t+=Q(136,1000,176,38,SHADOW,5)+Q(142,1006,164,26,'#CFE0C4',3)+L('M250 1012v14M262 1012v14M274 1012v14M286 1012h8v7h-8v7h8',GREEND,3.4)
for j in range(3):
    for i in range(5): t+=E(152+i*36,1066+j*27,13,10,dk(MUST,.6))+E(151+i*36,1062+j*27,13,10,[CREAM,CREAM,CREAM,CREAM,RED][i])
t+=Q(100,1140,262,8,dk(MUST,.5))+Q(100,1146,262,70,'#3a2a22')+L('M116 1040C118 1016 132 1000 150 994',lt(MUST,.6),5)
add('till',96,978,272,242,t)
y=P('M106 1148H356L372 1232H90Z','#5a3a24')+P('M114 1150H348L358 1226H104Z','#2b1d17')
for i in range(1,4): y+=L(f'M{114+i*58.5} 1150L{104+i*63.5} 1226','#8a5a34',6)
for i,cc in enumerate((MINT,'#C77C5A','#7F9FC4')):
    x=112+i*61; y+=G(Q(0,0,46,58,dk(cc,.2))+Q(-3,-4,46,58,cc)+Q(4,3,32,44,lt(cc,.4))+E(20,24,10,13,cc),x+4,1158,[-3,2,-1][i])
for i in range(17): y+=E(302+R.uniform(0,40),1172+i*2.7,9,6.5,dk(MUST,.45))+E(301+R.uniform(0,40),1169+i*2.7,9,6.5,R.choice([MUST,'#D9D3C2','#EFC25A','#C9C2AE']))
add('tray',86,1144,290,92,y)
d=Q(92,1146,278,68,'#8A5530',4)+Q(92,1146,278,10,'#B37A47',3)+Q(310,1156,60,58,'#6E4022',3)+L('M104 1168H290M104 1190H240','#7a4826',3)+E(231,1182,17,17,SHADOW)+E(229,1179,15,15,MUST)+E(224,1174,5,5,CREAM)
add('drawer',88,1142,286,76,d)

# ---------- loose tin, tea box ----------
add('tin1',768,690,68,98,G(tin(58,82,RED,CREAM,'tom'),801,784))
add('tea1',184,672,96,120,G(teabox(74,100,GREEN,MUST),228,785))

# ---------- Ayoub (same proportions as his CV photo) ----------
K='translate(284 720.6) scale(.64)'
def ph(s): return f'<g transform="{K}">{s}</g>'
tor=Q(336,520,128,110,'#BE845E')+P('M120 800C130 680 210 610 336 597L464 597C590 610 670 680 680 800L690 930H110Z',SHIRT)+P('M560 640C630 680 672 730 680 800L690 930H590C600 820 600 730 560 640Z',SHIRTD)+P('M330 598C360 635 440 635 470 598L400 700Z','#F7F2E6')+P('M336 560C370 590 440 592 464 566V600C440 628 360 628 336 600Z','#A56F4B')+P('M330 598C360 632 440 632 470 598L464 590C440 622 360 622 336 592Z','#BE845E')+L('M205 760C200 820 200 860 208 925','#2A282B',6)
add('torso',350,1040,380,280,ph(tor))
def head(dx=0,dy=0,lid=0,brow=(0,0),mouth='smile',ey=20):
    o=E(400,376,160,188,SKIN)+P('M500 232C560 280 570 450 500 520C470 548 440 560 412 563C500 520 530 420 500 232Z','#C98C63')
    o+=P('M232 362C215 210 270 124 405 124C540 124 604 210 568 366C560 320 540 275 508 248C440 266 350 264 292 244C262 270 240 310 232 362Z','#1E1411')+L('M286 190C320 156 370 146 410 148','#3a2823',9)
    for i,ex in enumerate((336,464)):
        o+=E(ex,388,23,ey+7,'#FBF3E2')+E(ex+dx,388+dy,15,min(ey,19),'#2B1B17')+E(ex+dx-5,388+dy-7,4,5,'#FFF3D6')
        if lid: o+=P(f'M{ex-28} {388-ey-12}H{ex+28}V{388-ey-7+lid}Q{ex} {388-ey-2+lid} {ex-28} {388-ey-7+lid}Z',SKIN)+L(f'M{ex-24} {388-ey-6+lid}Q{ex} {388-ey+lid} {ex+24} {388-ey-6+lid}','#2B1B17',6)
        b=brow[i]; o+=L(f'M{ex-36} {342+b*(1 if i==0 else .6)}Q{ex} {320+b} {ex+36} {340+b*(.6 if i==0 else 1)}','#2B1B17',16)
    o+=L('M400 410C392 435 390 462 414 464','#B9805B',10)
    o+={'smile':P('M344 496Q400 512 456 496Q400 544 344 496Z','#A6504A'),'big':P('M334 488Q400 506 466 488C456 545 344 545 334 488Z','#8E3B37')+P('M346 495Q400 509 454 495L448 509Q400 521 352 509Z','#FFF6E6'),
        'flat':L('M362 512Q398 502 436 514','#A6504A',11),'o':E(404,510,17,13,'#8E3B37'),'talk':P('M356 494Q400 500 446 494Q436 530 400 532Q366 530 356 494Z','#8E3B37')+P('M366 498Q400 503 436 498L432 507Q400 511 370 507Z','#FFF6E6'),'side':L('M368 508Q404 516 440 500','#A6504A',11)}[mouth]
    return ph(o)
for n,a_ in dict(bored=dict(dx=9,dy=-3,lid=21,brow=(4,-2),mouth='flat'),stop=dict(ey=25,brow=(-20,-24),mouth='o'),right=dict(dx=8,dy=-8,brow=(-8,-10),mouth='side'),left=dict(dx=9,dy=2,brow=(-10,-8),mouth='talk'),
    down=dict(dx=0,dy=6,lid=30,brow=(6,6),mouth='side'),smile=dict(brow=(-6,-6),mouth='big'),blink=dict(lid=42,brow=(0,0),mouth='big')).items(): add('head_'+n,420,790,240,300,head(**a_))
def sleeve(d,w=66): return L(d,SHIRTD,w)+f'<g transform="translate(-6 -5)">{L(d,SHIRT,w-12)}</g>'
def fist(x,y,r,k=1): return G(P('M-40 -24C-30 -42 30 -44 42 -22C50 0 44 30 24 36C0 42 -34 38 -42 18C-46 4 -46 -10 -40 -24Z',SKIN)+P('M42 -22C50 0 44 30 24 36C10 40 0 40 -8 38C22 28 36 6 42 -22Z',SKIND)+L('M-18 -36C-22 -22 -22 -12 -20 -2M2 -40C-1 -26 -1 -14 1 -4M22 -36C20 -24 20 -14 22 -6',SKIND,4),x,y,r,k)
add('arm_chin',360,1040,230,270,sleeve('M402 1178C382 1230 396 1262 420 1276L488 1130')+fist(512,1086,-22,1.05))
flat=P('M44 -22C20 -30 -10 -30 -34 -22L-74 -14C-84 -10 -82 2 -72 3L-40 1L-80 8C-88 12 -84 22 -74 22L-30 16C-10 24 24 24 46 18Z',SKIN)+P('M46 18C24 24 -10 24 -30 16L-20 8C4 14 26 12 46 4Z',SKIND)+L('M-70 4L-36 1M-34 -12L-64 -7',SKIND,3)
add('arm_rest',540,1090,260,240,sleeve('M690 1150C742 1190 760 1240 744 1276L668 1290')+G(flat,628,1290))
point=P('M-24 40C-34 20 -34 -4 -22 -18L-16 -78C-14 -92 6 -92 8 -78L10 -22C32 -22 40 0 36 18L28 42Z',SKIN)+P('M10 -22C32 -22 40 0 36 18L28 42H4C18 26 22 6 10 -22Z',SKIND)+L('M10 -20L8 6M-20 4C-8 -2 4 0 10 8',SKIND,4)
add('arm_point',150,770,280,430,sleeve('M396 1150C330 1160 296 1110 272 1050L248 930')+G(point,238,888,-14,1.02))
hold=P('M-46 30C-52 0 -40 -26 -18 -34L36 -42C48 -42 50 -28 40 -25L46 -24C58 -22 57 -8 46 -7C56 -4 54 10 43 11C50 15 47 27 37 27L12 38L4 62H-40Z',SKIN)+P('M-46 30C-46 40 -42 52 -40 62H4L12 38C-6 44 -28 42 -46 30Z',SKIND)+L('M40 -25L2 -18M46 -7L4 -2M43 11L8 14',SKIND,4)
add('arm_reach',640,690,220,520,sleeve('M694 1160C760 1120 770 1000 780 860')+G(hold,790,790))
grip=P('M-44 -30C-30 -40 30 -40 44 -30V26C30 34 -30 34 -44 26Z',SKIN)+P('M20 -36C32 -36 40 -34 44 -30V26C36 30 28 32 18 32Z',SKIND)+L('M-22 -34V28M0 -36V30M22 -34V28',SKIND,4)
add('arm_upL',280,420,170,860,sleeve('M340 500L352 900L392 1240')+G(grip,340,462))
add('arm_upR',630,420,170,860,sleeve('M740 500L728 900L688 1240')+G(grip,740,462))
pen=sleeve('M720 1180C700 1230 690 1260 640 1262',60)+L('M548 1196L610 1262',RED,11)+L('M540 1187L548 1196',SHADOW,7)+L('M600 1250L622 1276',REDD,11)+G(P('M-52 -8C-44 -28 -8 -40 20 -32C44 -26 52 0 44 18C30 34 -8 34 -22 22L-50 6C-58 2 -58 -4 -52 -8Z',SKIN)+P('M44 18C30 34 -8 34 -22 22C6 26 32 10 36 -22C50 -8 50 8 44 18Z',SKIND)+L('M-46 -2L-18 -8M-30 14L-6 6',SKIND,4),606,1250,14)
add('arm_pen',520,1140,250,170,pen)
# customer's hands: wide mint djellaba sleeve
ch='#B97B52';chd='#99613E'
cus=P('M330 1500L470 1470L520 2100H250Z',MINT)+P('M420 1480L470 1470L520 2100H420Z','#6B9C6C')+P('M326 1500C370 1478 430 1466 474 1468L478 1488C430 1488 376 1500 332 1522Z',CREAM)
cus+=P('M362 1496L372 1400C360 1380 352 1350 366 1338C382 1334 390 1356 398 1370L402 1318C402 1296 422 1296 424 1318L428 1360L432 1306C434 1286 452 1288 453 1308L452 1364L460 1322C464 1306 480 1310 478 1328L468 1400L452 1480C420 1484 390 1488 362 1496Z',ch)+P('M468 1400L452 1480C436 1482 424 1482 412 1484C440 1440 444 1400 452 1364L460 1322C464 1306 480 1310 478 1328Z',chd)+L('M426 1364L424 1392M452 1366L448 1394',chd,4)
add('cust_hand',240,1290,290,810,cus)
def coin(x,y,c=MUST): return E(x+2,y+4,17,10,dk(c,.5))+E(x,y,17,10,c)+E(x-1,y-1,11,6,lt(c,.35))
add('coins',398,1262,120,60,coin(432,1296)+coin(470,1284,'#CFC8B4')+coin(480,1304)+coin(446,1280,'#EFC25A'))
add('change',520,1262,80,50,coin(545,1292,'#CFC8B4')+coin(566,1284))
hc=P('M880 660L1190 640V830L884 800Z',MINT)+P('M880 740L1190 750V830L884 800Z','#6B9C6C')+P('M870 652L898 650L902 806L874 806Z',CREAM)+P('M876 690C840 686 800 690 760 700C742 706 742 726 762 728L812 724L770 740C758 752 772 762 786 758C820 770 850 772 878 766Z',ch)+P('M786 758C820 770 850 772 878 766V734C850 746 820 750 786 758Z',chd)
add('hand_card',740,636,440,200,hc)
# customer from behind
k=P('M560 2060C540 1700 560 1440 640 1370C700 1330 860 1330 930 1370C1030 1430 1060 1700 1070 2060Z',VIOLET)+P('M880 1346C1000 1370 1050 1600 1070 2060H900C930 1700 930 1500 880 1346Z',dk(VIOLET,.35))
k+=P('M660 1400C640 1300 640 1130 700 1080C750 1040 850 1046 890 1100C930 1160 930 1310 912 1400C880 1440 700 1440 660 1400Z',MUST)+P('M860 1072C930 1130 930 1310 912 1400C890 1424 850 1430 820 1430C870 1330 890 1180 860 1072Z',dk(MUST,.25))
k+=P('M690 1392L790 1300L880 1398L820 1500L742 1498Z','#C98E22')+L('M690 1392L790 1300L880 1398',dk(MUST,.45),4)
for x_,y_ in ((700,1160),(760,1110),(830,1130),(730,1230),(800,1210),(862,1220),(690,1300),(760,1290),(850,1310),(780,1400),(800,1450)): k+=G(badge('leaf',8,RED),x_,y_,(x_*7)%90)
k+=L('M640 1500C660 1700 650 1850 640 2050','#3a3880',6)
add('customer',540,1040,540,1020,k,1.7)

# ---------- credit notebook ----------
nb=P('M386 1330L372 1128L528 1112L690 1128L676 1330Z',REDD)+P('M396 1322L384 1134C430 1118 490 1120 531 1138C574 1120 634 1118 680 1134L666 1322C630 1308 570 1310 531 1328C490 1310 432 1308 396 1322Z','#FBF2DA')+P('M531 1138C574 1120 634 1118 680 1134L666 1322C630 1308 570 1310 531 1328Z','#F0E2BF')+P('M531 1138C545 1130 556 1128 566 1127L562 1312C550 1316 540 1322 531 1328Z','#D9C79C')
rr=random.Random(4)
def scr(x,y,w):
    o=f'M{x} {y}';u=x
    while u>x-w: st=rr.uniform(5,11); o+=f'q{-st/2:.1f} {rr.choice([-9,7,-6,5])} {-st:.1f} 0'; u-=st
    return L(o,'#39406E',2.8)
for i in range(6):
    y_=1156+i*27; nb+=L(f'M398 {y_+8}H518',"#B9C7D6",1.4)+L(f'M548 {y_+8}H670',"#B9C7D6",1.4)
    nb+=scr(514,y_,rr.uniform(48,72))+L(f'M406 {y_}l{rr.uniform(18,34):.0f} {rr.uniform(-2,2):.0f}','#39406E',3)
    nb+=scr(664,y_,rr.uniform(46,70))
nb+=L('M440 1126V1316M590 1124V1312','#D88A7A',1.6)+L('M526 1112V1128M536 1112V1128',SHADOW,4)
add('notebook',366,1104,330,234,nb)
# ---------- stool, cat, butane ----------
g=P('M700 1716L900 1716L1010 1742H770Z','#7a6047','opacity=".55"')
g+=P('M716 1398H922L946 1706H914L896 1440H742L724 1706H692Z',RED)+P('M880 1398H922L946 1706H914Z',REDD)+P('M734 1500H904L906 1524H732Z',REDD)+Q(704,1384,230,30,lt(RED,.16),9)+Q(704,1400,230,14,REDD,7)+Q(790,1440,60,14,REDD,7)
add('stool',686,1376,330,372,g)
CA='#DD9440';CD='#B66E28'
def cathead(eye):
    o=P('M-46 -14L-44 -58L-16 -38H16L44 -58L46 -14C52 22 26 38 0 38C-26 38 -52 22 -46 -14Z',CA)+P('M-38 -46L-36 -26L-22 -36Z M38 -46L36 -26L22 -36Z','#E9B9A0')+P('M-20 12C-12 4 12 4 20 12C22 30 10 38 0 38C-10 38 -22 30 -20 12Z',CREAM)+L('M-10 -34V-20M0 -36V-18M10 -34V-20',CD,5)+P('M-6 8H6L0 15Z','#A6504A')+L('M0 15V20M0 20Q-7 26 -12 21M0 20Q7 26 12 21',SHADOW,2.6)+L('M-26 16L-52 12M-26 21L-50 26M26 16L52 12M26 21L50 26',CREAM,2)
    if eye=='shut': o+=L('M-31 -2Q-22 7 -13 -2M13 -2Q22 7 31 -2',SHADOW,4)
    if eye=='one': o+=L('M-31 -2Q-22 7 -13 -2',SHADOW,4)+E(22,-3,12,12,'#E8E27A')+E(22,-3,4,11,SHADOW)
    if eye=='open': o+=E(-22,-4,11,11,'#E8E27A')+E(22,-4,11,11,'#E8E27A')+E(-22,-4,4,9,SHADOW)+E(22,-4,4,9,SHADOW)
    return o
sl=P('M722 1386C700 1330 760 1280 838 1284C916 1286 946 1330 930 1386C880 1398 770 1398 722 1386Z',CA)+P('M860 1286C924 1292 946 1332 930 1386C900 1394 870 1394 850 1394C900 1370 902 1320 860 1286Z',CD)+L('M800 1290C806 1306 806 1318 800 1332M830 1287C838 1304 838 1320 832 1336M862 1292C870 1308 870 1322 866 1338',CD,8)+L('M926 1370C900 1402 830 1400 792 1388',CD,21)+L('M924 1366C898 1396 830 1394 800 1386',CA,14)
for n in ('shut','one'): add('cat_'+n,690,1262,260,144,sl+G(cathead(n),764,1346,8,.98))
si=P('M770 1392C748 1330 776 1240 820 1226C868 1238 898 1330 876 1392Z',CA)+P('M836 1232C880 1262 894 1340 876 1392H838C860 1350 858 1280 836 1232Z',CD)+P('M800 1280C806 1262 838 1262 842 1284C846 1320 838 1350 820 1352C804 1350 798 1310 800 1280Z',CREAM)+E(802,1390,20,11,CREAM)+E(842,1390,20,11,CREAM)
add('cat_body',740,1220,170,186,si)
for n in ('shut','open'): add('cathead_'+n,756,1120,130,126,G(cathead(n),821,1192,0,1.08))
add('cat_tail',860,1270,110,130,L('M874 1382C930 1392 948 1350 926 1306',CD,19)+L('M874 1380C926 1388 944 1350 926 1308',CA,13))
def butane(x,y,c,k): 
    return G(P('M-20 6H90L130 20H10Z','#7a6047','opacity=".55"')+Q(-52,-14,104,16,dk(c,.45),5)+P('M-66 -30V-150C-66 -190 -34 -204 0 -204C34 -204 66 -190 66 -150V-30C66 -8 -66 -8 -66 -30Z',c)+P('M24 -201C50 -194 66 -180 66 -150V-30C66 -20 44 -14 20 -13C36 -60 40 -150 24 -201Z',dk(c,.3))+Q(-66,-116,132,7,dk(c,.3))+L('M-50 -52V-150C-50 -166 -42 -178 -32 -184',lt(c,.45),7)+P('M-38 -196V-240H-26V-226H26V-240H38V-196H26V-210H-26V-196Z',dk(c,.4))+Q(-11,-232,22,34,'#C9A24A',3)+Q(-17,-242,34,12,'#8d7030',4)+P('M-66 -96q14 4 10 16t-10 12Z M22 -40q10 -8 16 2t-4 14t-14 -4Z','#8a5a3a','opacity=".6"'),x,y,0,k)
add('butane',90,1420,330,330,butane(180,1712,'#3F6EA5',1.05)+butane(318,1734,MUST,.86))

# ---------- cardboard ----------
def board(w,h,seed,torn=0,hole=0,CARD=CARD):
    r=random.Random(seed);j=5 if not torn else 9
    pts=[];step=34
    n=max(4,int(w/step))
    T=[(i*w/n,(r.uniform(0,j) if torn else r.uniform(0,3))) for i in range(n+1)]
    B=[(i*w/n,h-(r.uniform(0,j*2) if torn else r.uniform(0,3))) for i in range(n,-1,-1)]
    m=max(2,int(h/step)); RR=[(w-r.uniform(0,j),i*h/m) for i in range(1,m)]; LL=[(r.uniform(0,j),i*h/m) for i in range(m-1,0,-1)]
    pts=T+RR+B+LL; d='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z'
    if torn: d='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in T+RR)+'L'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in B[:n//2])+f'L{w*.53:.0f} {h-8}L{w*.50:.0f} {h+30}L{w*.455:.0f} {h-6}L'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in B[n//2+1:]+LL)+'Z'
    o=G(P(d,'#1b120f','opacity=".42"'),7,9)+G(P(d,'#8F6435'),1.5,4)+P(d,CARD)
    cid=f'c{seed}'
    o+=f'<clipPath id="{cid}"><path d="{d}"/></clipPath><g clip-path="url(#{cid})">'+P(f'M0 0H{w}V{h*.1:.0f}L0 {h*.17:.0f}Z',lt(CARD,.22),'opacity=".7"')+P(f'M{w*.86:.0f} 0L{w} 0V{h}H{w*.8:.0f}Z',dk(CARD,.12),'opacity=".55"')
    o+=''.join(Q(0,i*11+4,w,1.5,dk(CARD,.14),0,'opacity=".22"') for i in range(int(h/11)))
    if torn: o+=P(f'M{w} {h}L{w-120} {h}L{w-80} {h-16}L{w-52} {h-14}L{w-34} {h-40}L{w} {h-60}Z','#E3C08C')+P(f'M0 0H90L64 14L40 12L22 34L0 44Z','#E3C08C')
    o+='</g>'
    if hole: o+=E(w/2,14,6,6,'#4b3322')
    return o
for n,w,h,sd,o in (('card1',870,300,11,1),('card2',400,216,12,0),('tagA',306,140,13,0),('tagB',326,140,14,0),('tagC',430,166,15,0),('tagD',320,140,16,0),('title',800,270,17,0),('strip',410,42,18,0),('backA',306,140,23,2),('backB',326,140,24,2),('backC',430,166,25,2),('backD',320,140,26,2)):
    add(n,0,0,w+16,h+(44 if o==1 else 18),board(w,h,sd,o==1,0,'#EBD8AC' if o==2 or n=='strip' else CARD),1.7 if n in('title','strip','card1') else 2.4)
add('clip',0,0,40,64,Q(9,4,11,52,'#7A4E2C',3)+Q(16,2,13,54,'#D9A866',3)+Q(12,24,20,6,'#8b8f8c',2)+L('M22 8V20M22 34V50','#B07D43',2),2.6)

# ---------- counter from above ----------
ov=Q(-160,-160,1400,2700,'#24695A')
for i in range(6): ov+=Q(-160+i*236,-160,5,2700,'#174a3e')+Q(-155+i*236,-160,4,2700,'#3C8672')
ov+=L('M200 420L460 520M620 1320L900 1260M700 180L900 240','#184d41',4)+L('M150 1500L330 1620','#184d41',3)
sh=lambda s:G(s,16,20,0,1,'opacity=".5"')
def rb(x,y,r): return E(x+18,y+22,r,r*.98,'#0f2f28','opacity=".6"')+E(x,y,r,r*.98,'#D9A35B')+E(x-8,y-8,r*.84,r*.82,'#E3B570')+''.join(E(x+math.cos(q*2.4)*r*.075*q**.9,y+math.sin(q*2.4)*r*.075*q**.9,5,4,'#9A6530') for q in range(3,13))
ov+=rb(20,60,190)+rb(-40,330,170)
def eg(x,y): return Q(x+16,y+20,430,430,'#0f2f28',10,'opacity=".6"')+Q(x,y,430,430,'#A39A8C',14)+''.join(E(x+44+i*68,y+44+j*68,31,31,'#7d7468')+(E(x+44+i*68,y+42+j*68,25,28,['#E8C9A0','#DDB58A','#F1DDBF','#D9A878'][(i*3+j*5)%4])+E(x+36+i*68,y+32+j*68,8,9,'#FBEFD8') if (i,j) not in((1,0),(0,2)) else '') for i in range(6) for j in range(6))
ov+=eg(-190,1480)
ov+=G(mint(420,9),1130,560,-118)+G(mint(380,4),1150,330,-100)
for x_,y_,c_ in ((980,1560,MUST),(1030,1630,'#CFC8B4'),(935,1650,MUST),(1000,1740,'#EFC25A')): ov+=E(x_+6,y_+8,36,36,'#0f2f28','opacity=".6"')+E(x_,y_,36,36,c_)+E(x_,y_,26,26,lt(c_,.3))+E(x_-1,y_-1,14,14,c_)
add('table',-160,-160,1400,2700,ov,1.5)

# ---------- render + gouache ----------
def fbm(h,w,s,seed,ax=1):
    g=np.random.default_rng(seed).standard_normal((max(4,int(h/s*2)),max(4,int(w/s*2/ax))),dtype=np.float32)
    return cv2.resize(cv2.GaussianBlur(g,(0,0),.9),(w,h),interpolation=cv2.INTER_CUBIC)
def gouache(im,k,seed):
    h,w=im.shape[:2]; im=im.astype(np.float32)/255; im[...,:3]*=im[...,3:]
    gy,gx=np.mgrid[0:h,0:w].astype(np.float32)
    A=k*.95
    dx=fbm(h,w,16*k,seed)*A+fbm(h,w,5*k,seed+1)*A*.45; dy=fbm(h,w,16*k,seed+2)*A+fbm(h,w,5*k,seed+3)*A*.45
    im=cv2.remap(im,gx+dx,gy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
    al=im[...,3:]; rgb=im[...,:3]
    soft=cv2.GaussianBlur(im,(0,0),2.6*k); rgb=rgb+(rgb-soft[...,:3]/np.maximum(soft[...,3:],.02)*al)*.16
    v=1+.040*fbm(h,w,26*k,seed+4,4)+.022*fbm(h,w,3*k,seed+5,3)+.018*np.random.default_rng(seed).standard_normal((h,w)).astype(np.float32)
    rgb=np.clip(rgb*v[...,None],0,al)
    out=np.where(al>0.002,rgb/np.maximum(al,.002),0); return (np.clip(np.dstack([out,al]),0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    from playwright.sync_api import sync_playwright
    from PIL import Image
    want=sys.argv[1:] or list(S)
    json.dump({n:v[:4] for n,v in S.items()},open(ROOT/'tools/boxes.json','w'))
    exe='C:/Program Files/Google/Chrome/Application/chrome.exe'
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=exe)
        for n in want:
            x,y,w,h,k,svg=S[n]; pg=br.new_page(viewport={'width':math.ceil(w),'height':math.ceil(h)},device_scale_factor=k)
            pg.set_content(f'<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="{w}" height="{h}" viewBox="{x} {y} {w} {h}">{svg}</svg>')
            png=pg.screenshot(omit_background=True); pg.close()
            im=np.array(Image.open(io.BytesIO(png)).convert('RGBA')); im=gouache(im,k,abs(hash(n))%997 if False else sum(map(ord,n)))
            Image.fromarray(im).save(ROOT/f'assets/art/{n}.webp',quality=90,method=4)
        br.close()
    print('ok',len(want))
