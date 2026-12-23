# Gallery art: gilt frames from a height map, walls, parquet, aged paper. python art/gen.py [frames|wall|floor|paper]
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as G, zoom
A=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(A,'..','assets')
do=lambda k: len(sys.argv)<2 or k in sys.argv[1:]
R=np.random.default_rng(11)
def noise(h,w,s,seed):
    r=np.random.default_rng(seed); k=max(1,int(s/3)); a=r.standard_normal((h//k+8,w//k+8)); a=G(a,s/k)
    if k>1: a=zoom(a,(k,k),order=1)
    a=a[:h,:w]; return (a-a.mean())/a.std()
def ramp(v,stops):
    x=[s[0] for s in stops]; c=np.array([[int(s[1][i:i+2],16) for i in (1,3,5)] for s in stops],float)
    return np.stack([np.interp(v,x,c[:,i]) for i in range(3)],-1)
GOLD=[(0,'#1d0f05'),(.18,'#4a2d0e'),(.36,'#8A6322'),(.58,'#C79A3E'),(.76,'#E6C06A'),(.9,'#F8E2A0'),(1,'#FFF6D2')]
sm=lambda a,b,x: np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def shade(h,seed,lx=-.35,ly=-.75,amp=1.0,stops=GOLD,patina=1.0):
    H,W=h.shape; h=h+noise(H,W,1.2,seed)*.16+noise(H,W,5,seed+1)*.25
    gy,gx=np.gradient(h*amp); nz=1/np.sqrt(gx*gx+gy*gy+1); nx,ny=-gx*nz,-gy*nz
    L=np.array([lx,ly,.62]); L/=np.linalg.norm(L); d=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1)
    hv=L+np.array([0,0,1]); hv/=np.linalg.norm(hv); s=np.clip(nx*hv[0]+ny*hv[1]+nz*hv[2],0,1)**26
    ao=np.clip((h-G(h,7))/7,-1,1)
    v=.10+.60*d+.42*s+ao*.20*patina+noise(H,W,40,seed+2)*.03
    c=ramp(np.clip(v,0,1),stops)
    wear=sm(1.25,1.9,noise(H,W,3,seed+3)*.55+noise(H,W,16,seed+4)*.75+ao*1.5)*patina      # rubbed gilding shows red bole
    bole=ramp(np.clip(v*1.05,0,1),[(0,'#1c0805'),(.5,'#7d3320'),(1,'#c67a52')]); c=c*(1-wear[...,None]*.8)+bole*wear[...,None]*.8
    dust=np.clip(-ao,0,1)[...,None]*.35*patina; return c*(1-dust)+np.array([46,30,18])*dust
def frame(name,W,H,P,L,bead,seed,rich=1.0):
    y,x=np.mgrid[0:H,0:W].astype(float); dl,dr,dt,db=x,W-1-x,y,H-1-y
    d=np.minimum(np.minimum(dl,dr),np.minimum(dt,db)); hor=np.minimum(dt,db)<=np.minimum(dl,dr); t=d/P
    u=np.where(hor,x-W/2,y-H/2); Lh=W/max(1,round(W/L)); Lv=H/max(1,round(H/L)); per=np.where(hor,Lh,Lv)
    k=P/130
    # moulding: outer bead, scotia, big leafy torus, cove, astragal, sand frieze, sight edge
    base=np.interp(t,[0,.03,.06,.10,.13,.22,.36,.50,.55,.60,.72,.80,.84,.93,.955,1.0],[4,14,15,9,10,30,38,31,17,12,7,9,9,8,11,2])*k
    base=G(base,1.0)
    s=(t-.12)/.42; q=(u/per)%1*2-1; inn=(s>0)&(s<1)
    def lf(q,s,wd):
        w=wd*np.clip(np.sin(np.pi*np.clip(s,0,1)**.8),0,1)**.55*(1+.13*np.cos(s*34)); a=np.abs(q)/np.maximum(w,.02)
        return np.where((a<1)&inn,np.sqrt(np.clip(1-a*a,0,1))*(.62+.38*np.cos((np.abs(q)*9-s*5)*2.4))+.5*np.exp(-(q/.05)**2),0)
    q2=((u/per+.5)%1)*2-1
    leaf=np.maximum(lf(q,s,.88),.55*lf(q2,s,.55)); h=base+leaf*11*k*rich
    def beads(tc,rt,b,amp):
        bw=W/round(W/b); bh=H/round(H/b); bp=np.where(hor,bw,bh); du=((u/bp)%1-.5)*bp; dv=(t-tc)*P; r=bp*.44
        return np.sqrt(np.clip(1-(du*du+dv*dv)/(r*r),0,1))*amp*(np.abs(dv)<r)
    h+=beads(.775,0,bead,9*k)+beads(.045,0,bead*1.9,6*k)
    fr=(t>.84)&(t<.925); h+=np.where(fr,noise(H,W,1.0,seed+9)*.55,0)
    # corner and centre cartouches: scallop shell + scrolls
    def shell(cx,cy,rad,ang,n=9,amp=26):
        nonlocal h
        X,Y=x-cx,y-cy; r=np.hypot(X,Y)/rad; a=(np.arctan2(Y,X)-ang+np.pi)%(2*np.pi)-np.pi
        edge=.92+.08*np.cos(a*n); m=sm(edge+.03,edge-.05,r); rib=.55+.45*np.abs(np.cos(a*n/2)); dome=(1-.55*r**2)*rib
        kn=np.sqrt(np.clip(1-(r/.26)**2,0,1)); z=(dome*amp+kn*amp*.75)*k; h=h*(1-m)+m*(np.minimum(base,20*k)+z)
    c=P*.36
    for cx,cy,a in((c,c,np.pi/4),(W-c,c,3*np.pi/4),(c,H-c,-np.pi/4),(W-c,H-c,-3*np.pi/4)): shell(cx,cy,P*.47,a)
    if rich>=1:
        for cx,cy,a in((W/2,c*.95,np.pi/2),(W/2,H-c*.95,-np.pi/2),(c*.95,H/2,0),(W-c*.95,H/2,np.pi)): shell(cx,cy,P*.41,a,7,22)
    img=shade(h,seed,amp=.72)
    # each side turns away from the lamp a little differently; mitre joints open with age
    side=np.where(hor,np.where(dt<db,1.10,.93),np.where(dl<dr,.98,.82)); img*=side[...,None]
    mit=np.abs(np.minimum(dl,dr)-np.minimum(dt,db)); img*=(1-.55*np.exp(-(mit/.9)**2)*(t<1))[...,None]
    al=np.where(d>=P,0,255.); edge=np.clip(d+1,0,1)
    im=np.dstack([np.clip(img,0,255),al*edge]).astype(np.uint8); Image.fromarray(im,'RGBA').save(f'{O}/{name}.png'); print(name)
if do('frames'):
    frame('frame-big',850,1030,105,74,13,3)
    frame('frame-tiny',800,330,92,60,12,40,.8)
if do('paper'):
    im=np.asarray(Image.open(f'{A}/_oldcv.png').convert('RGB')).astype(float); H,W,_=im.shape
    t=noise(H,W,2,5)*1.6+noise(H,W,60,6)*4; im=im*np.array([.985,.955,.87])+t[...,None]
    y,x=np.mgrid[0:H,0:W].astype(float); e=np.minimum(np.minimum(x,W-x),np.minimum(y,H-y)); im*=(1-.22*np.exp(-e/70))[...,None]
    for yy in (H*.34,H*.67): # letter folds
        dd=y-yy-3*np.sin(x/90); im*=(1-.20*np.exp(-(dd/2.2)**2))[...,None]; im+=(14*np.exp(-((dd-6)/6)**2))[...,None]
    r=np.hypot(x-W*.80,y-H*.585); ring=np.exp(-((r-112)/6)**2)*(.6+.4*np.sin(np.arctan2(y-H*.585,x-W*.80)*2+1)); im=im*(1-ring[...,None]*np.array([.22,.36,.55]))
    Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save(f'{O}/old-cv.jpg',quality=92); print('paper')
