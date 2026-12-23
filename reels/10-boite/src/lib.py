import math, os, subprocess, numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from PIL import Image
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); SH=os.path.join(ROOT,'..','_shared')
TMP=os.path.join(HERE,'tmp'); OUT=os.path.join(ROOT,'assets'); os.makedirs(TMP,exist_ok=True)
F=TTFont(os.path.join(SH,'fonts','Inter-Bold.ttf')); GS=F.getGlyphSet(); CM=F.getBestCmap(); UPM=F['head'].unitsPerEm; CAP=F['OS/2'].sCapHeight/UPM
def outline(text,track=0):
    """contours as point lists, in em units, y down, baseline 0; returns (contours,width)"""
    x=0; cs=[]
    for ch in text:
        g=GS[CM[ord(ch)]]; pen=DecomposingRecordingPen(GS); g.draw(pen); cur=None; c=[]
        def add(p,q0):
            n=max(1,int(math.dist(p,q0)/(UPM*.03)))
            for i in range(1,n+1): c.append((q0[0]+(p[0]-q0[0])*i/n,q0[1]+(p[1]-q0[1])*i/n))
        for op,a in pen.value:
            if op=='moveTo': c=[a[0]]; cur=a[0]
            elif op=='lineTo': add(a[0],cur); cur=a[0]
            elif op=='qCurveTo':
                pts=list(a)
                if pts[-1] is None: # all off-curve
                    pts=pts[:-1]; s=((pts[-1][0]+pts[0][0])/2,(pts[-1][1]+pts[0][1])/2); c=[s]; cur=s; pts.append(s)
                offs=pts[:-1]; end=pts[-1]
                for i,o in enumerate(offs):
                    e=end if i==len(offs)-1 else ((o[0]+offs[i+1][0])/2,(o[1]+offs[i+1][1])/2)
                    for k in range(1,9):
                        t=k/8; c.append(tuple((1-t)**2*cur[j]+2*t*(1-t)*o[j]+t*t*e[j] for j in(0,1)))
                    cur=e
            elif op=='curveTo':
                p1,p2,e=a
                for k in range(1,11):
                    t=k/10; c.append(tuple((1-t)**3*cur[j]+3*t*(1-t)**2*p1[j]+3*t*t*(1-t)*p2[j]+t**3*e[j] for j in(0,1)))
                cur=e
            elif op in('closePath','endPath'):
                if c: cs.append([((px+x)/UPM,-py/UPM) for px,py in c]); c=[]
        x+=g.width+track*UPM
    return cs,(x-track*UPM)/UPM
def d(cs): return ''.join('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in c)+'Z' for c in cs)
def text(t,size,x,y,anchor='m',track=0,max_w=None):
    cs,w=outline(t,track)
    if max_w and w*size>max_w: size=max_w/w
    ox=x-(w*size/2 if anchor=='m' else w*size if anchor=='e' else 0)
    return d([[(ox+px*size,y+py*size) for px,py in c] for c in cs])
def warp(t,x0,x1,top,bot,track=0):
    """stretch a line of capitals between two curves top(x), bot(x)"""
    cs,w=outline(t,track); xs=[p[0] for c in cs for p in c]; a,b=min(xs),max(xs); r=[]
    for c in cs:
        q=[]
        for px,py in c:
            X=x0+(px-a)/(b-a)*(x1-x0); v=-py/CAP; q.append((X,bot(X)+(top(X)-bot(X))*v))
        r.append(q)
    return d(r)
def on_curve(t,size,cx,curve,track=0):
    """text along y=curve(x), sheared with the slope"""
    cs,w=outline(t,track)
    return d([[(cx+(px-w/2)*size,curve(cx+(px-w/2)*size)+py*size) for px,py in c] for c in cs]), w*size
def raster(jobs):
    a=[]
    for name,svg,w,h in jobs:
        s=os.path.join(TMP,name+'.svg'); open(s,'w',encoding='utf8').write(svg); a+=[s,os.path.join(TMP,name+'.png'),str(w),str(h)]
    subprocess.run(['node',os.path.join(HERE,'raster.mjs')]+a,check=True)
    return [np.asarray(Image.open(os.path.join(TMP,j[0]+'.png')).convert('RGBA')).astype(np.float32)/255 for j in jobs]
def save(name,rgb,a=None,q=92):
    im=np.clip(rgb,0,1)
    if a is not None: im=np.dstack([im,np.clip(a,0,1)])
    Image.fromarray((im*255+.5).astype(np.uint8)).save(os.path.join(OUT,name),quality=q,method=5)
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)
def noise(h,w,s,rng,amp=1):
    n=rng.standard_normal((max(2,int(h/s)+3),max(2,int(w/s)+3))).astype(np.float32)
    n=nd.zoom(n,(h/(n.shape[0]-2),w/(n.shape[1]-2)),order=3)[:h,:w]; return amp*n
def rrect(h,w,x0,y0,x1,y1,r):
    """signed distance, negative inside"""
    y,x=np.mgrid[0:h,0:w].astype(np.float32); x+=.5;y+=.5
    qx=np.abs(x-(x0+x1)/2)-(x1-x0)/2+r; qy=np.abs(y-(y0+y1)/2)-(y1-y0)/2+r
    return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
def cov(sd): return np.clip(.5-sd,0,1)
def normals(hm):
    gy,gx=np.gradient(hm); n=np.dstack([-gx,-gy,np.ones_like(hm)]); return n/np.linalg.norm(n,axis=2,keepdims=True)
L=np.array([-.5,-.62,.6],np.float32); L/=np.linalg.norm(L); HV=L+np.array([0,0,1]); HV/=np.linalg.norm(HV)
def metal(n,rng,tint=(.80,.82,.84),grain=.012):
    """tinplate: a banded sky reflected by the surface normal"""
    u=n[...,0]*L[0]/.8+n[...,1]*L[1]/.8
    r=np.interp(u,[-1,-.75,-.5,-.3,-.12,0,.12,.3,.45,.6,.75,1],[.16,.42,.22,.45,.72,.80,.86,.98,.70,.92,1.1,.9]).astype(np.float32)
    s=np.clip((n*HV).sum(2),0,1)**90
    c=r[...,None]*np.array(tint,np.float32)+s[...,None]*.55
    return c+rng.standard_normal(n.shape[:2])[...,None].astype(np.float32)*grain
