"""python tools/build.py [outdir]  -> index.html (the line, the pen's clock and the camera are computed here)"""
import sys, json, re
sys.path.insert(0,'tools')
from art import *
import art
FPS=30; DUR=25.8
A=world(); B=world(True); a,m=A.build(); b,_=B.build(A)
S=[0.]
for p,q in zip(a,a[1:]): S.append(S[-1]+math.dist(p,q))
def pchip(ks):
    x=[k[0] for k in ks]; y=[k[1] for k in ks]; n=len(x); h=[x[i+1]-x[i] for i in range(n-1)]; d=[(y[i+1]-y[i])/h[i] for i in range(n-1)]
    t=[0]*n
    for i in range(1,n-1):
        if d[i-1]*d[i]>0:
            w1=2*h[i]+h[i-1]; w2=h[i]+2*h[i-1]; t[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])
    def f(u):
        if u<=x[0]: return y[0]
        if u>=x[-1]: return y[-1]
        i=max(j for j in range(n-1) if x[j]<=u); s=(u-x[i])/h[i]
        return (1+2*s)*(1-s)**2*y[i]+s*(1-s)**2*h[i]*t[i]+s*s*(3-2*s)*y[i+1]+s*s*(s-1)*h[i]*t[i+1]
    return f
s=lambda k,o=0: S[m[k]]+o
# --- the pen's clock: slow on faces and in doubt, fast on the road
PEN=[(0,s('tip')),(.7,s('tip')),(1.0,s('f1a')),(1.3,s('f1b')),(1.75,s('f1b')),(2.1,s('f2a')),(2.45,s('dot')),(3.45,s('dot')),(3.95,s('dot',150)),(4.45,s('teaA',-420)),(4.85,s('teaA')),
 (5.5,s('rim')),(6.4,s('teaB')),(6.85,s('teaB',420)),(7.75,s('stepA')),(8.25,s('stepB')),(8.5,s('catA')),(9.3,s('catB')),(9.75,s('catB',860)),(10.35,s('water')),(11.2,s('boatB')),(11.6,s('gullA')),(12.3,s('gullB')),(12.8,s('lightA')),
 (13.75,s('lightB')),(14.4,s('phA')),(14.7,s('phT')),(14.95,s('phU')),(15.55,s('phU',900)),(16.2,s('phV')),(16.45,s('phB')),(17.0,s('pgA')),(17.55,s('pgB')),(19.3,s('r12b')),(19.6,s('pgX')),(20.5,s('inA')),
 (20.7,s('b1a')),(20.95,s('b1b')),(21.02,s('b2a')),(21.14,s('b2b')),(21.2,s('b3a')),(21.32,s('b3b')),(21.38,s('b4a')),(21.5,s('b4b')),(21.57,s('b5a')),(21.85,s('b5b')),(22.05,s('bxA')),(22.7,s('bxB')),(23.2,s('end')),(DUR,s('end'))]
pen=pchip(PEN)
# --- camera: top-left corner of the frame on the sheet
CAM=[(0,0,0),(4.35,0,0),(5.15,1490,0),(6.75,1520,0),(7.35,2960,-150),(7.8,3130,-170),(8.2,3560,-330),(8.85,4590,-690),(9.75,4640,-700),(10.6,6770,120),(11.35,6860,150),(11.95,7730,-540),(12.5,7790,-560),(13.05,8930,-650),(13.9,8980,-630),
 (14.65,10700,900),(16.25,10700,900),(17.05,10700,3800),(19.45,10700,3800),(20.35,12200,3800),(DUR,12200,3800)]
cx=pchip([(k[0],k[1]) for k in CAM]); cy=pchip([(k[0],k[2]) for k in CAM])
N=int(DUR*FPS)+1
SP=[round(pen(i/FPS),1) for i in range(N)]; CX=[round(cx(i/FPS),1) for i in range(N)]; CY=[round(cy(i/FPS),1) for i in range(N)]
# --- weight of the felt pen: a slow wander, a little thinner when it runs
W=[]; j=0
for i,v in enumerate(S):
    while j<N-2 and SP[j+1]<v: j+=1
    sp=(SP[min(N-1,j+1)]-SP[max(0,j-1)])/(2/FPS) if v>SP[0] else 2200
    w=15.4+1.1*math.sin(v/137)+.8*math.sin(v/61+1)+.5*math.sin(v/23)-min(2.6,sp/2600)
    W.append(w)
for n in range(1,6):
    for i in range(m[f'b{n}a'],m[f'b{n}b']+1): W[i]=14*art.K
# --- leave-one check: where is the tip in the frame?
import bisect
for i in range(0,N,3):
    k=min(len(a)-1,bisect.bisect_left(S,SP[i])); X=a[k][0]-CX[i]; Y=a[k][1]-CY[i]
    if not(0<X<1080 and 0<Y<1920): print(f'tip out {i/FPS:.1f}s {X:.0f},{Y:.0f}')
logo=open('../_shared/logo/zeta-cv-logo.svg').read(); d=re.search(r' d="([^"]+)"',logo).group(1); cut=d.index('M133.44'); LET=d[cut:]
cut0,cut1=m['catA'],m['catB']
# --- sound: the pen is heard only while it moves; faster hand, higher and shorter
AU=['<audio id="bgm" src="assets/kalimba.wav" data-start="0" data-duration="%s" data-volume="0.6" data-fade-out="0.6" data-track-index="10"></audio>'%DUR]
PL=[(.72,.55,.9,.3),(1.77,.65,.8,.3),(3.47,1.35,1,.34),(4.85,1.5,1.12,.32),(6.75,1.45,1.05,.28),(8.25,1.05,1.2,.32),(9.35,.95,1.3,.28),(10.35,.85,1.1,.32),(11.65,.65,1.2,.28),(12.8,.95,1.05,.32),
 (14.25,.75,1.3,.28),(15.0,1.2,.85,.24),(17.1,.55,1.35,.3),(17.68,1.3,1.4,.34),(18.98,.6,1.4,.32),(19.65,.9,1.1,.26),(20.7,1.15,.9,.36),(22.05,.65,1,.32),(22.72,.42,.9,.3)]
for i,(t,du,r,v) in enumerate(PL): AU.append(f'<audio id="pen{i}" src="assets/pen-line.wav" data-start="{t}" data-duration="{du}" data-media-start="{round((i*.37)%max(.01,2-du*r),2)}" data-playback-rate="{r}" data-volume="{v}" data-fade-in="0.04" data-fade-out="0.08" data-track-index="{11+i%2}"></audio>')
AU.append('<audio id="pour" src="assets/liquid-pour.mp3" data-start="5.7" data-duration="1.0" data-media-start="0.6" data-volume="0.45" data-fade-in="0.05" data-fade-out="0.2" data-track-index="13"></audio>')
AU.append('<audio id="gull" src="assets/seagull.mp3" data-start="12.12" data-duration="0.39" data-volume="0.85" data-track-index="13"></audio>')
data=dict(p=[round(c*10) for q in a for c in q],w=[round(v*10) for v in W],cat=[cut0,[round(c*10) for q in b[cut0:cut1+1] for c in q]],sp=SP,cx=CX,cy=CY,m={k:v for k,v in m.items()})
html=open('tools/template.html',encoding='utf8').read()
html=html.replace('<!--AUDIO-->','\n  '.join(AU)).replace('/*DATA*/',json.dumps(data,separators=(',',':'))).replace('/*LET*/',LET).replace('/*DUR*/',str(DUR)).replace('/*ROWS*/',json.dumps(ROWS))
open('index.html','w',encoding='utf8').write(html); print(len(html)//1024,'KB')
