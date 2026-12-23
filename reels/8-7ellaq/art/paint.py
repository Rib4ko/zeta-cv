# turns flat drawings into house paint: wobbly edges, brush streaks per colour area, ridges, dry edges, sun fade, cracks, chips
import numpy as np,cv2,sys,json
from scipy.ndimage import gaussian_filter as gf
from PIL import Image
def nz(rs,h,w,s,k=1):
    q=max(1,int(s//3)); a=rs.randn(h//q+4,w//q+4).astype(np.float32); a=gf(a,s/q); a=cv2.resize(a,(w+4*q,h+4*q))[:h,:w]; return a/(a.std()+1e-6)
HEX=lambda l:[np.array([int(c[i:i+2],16)/255 for i in(1,3,5)],np.float32) for c in l]
SKIN=HEX(['#E2A273','#C37B4C','#F4C79E','#D08F62','#A8663D','#E9B98D','#B9906F','#A9826B','#F7D9BC','#CD9970','#BC825A'])
WALL=HEX(['#2BA6A0','#2C9C98','#48B8AE','#1B6E6C'])
def near(rgb,L,t): return np.min([np.abs(rgb-c).max(-1) for c in L],0)<t
def field(rgb,a,wall):
    # the brush follows the nearest contours: round a cheek, along a finger, down a fold; the wall is painted in level passes
    g=cv2.GaussianBlur((rgb*a[...,None]+.5*(1-a[...,None])),(0,0),1.6); xx=yy=xy=0
    for c in range(3):
        gx=cv2.Sobel(g[...,c],cv2.CV_32F,1,0);gy=cv2.Sobel(g[...,c],cv2.CV_32F,0,1);xx=xx+gx*gx;yy=yy+gy*gy;xy=xy+gx*gy
    n=np.sqrt((xx-yy)**2+4*xy*xy)+1e-6; m=np.minimum(n,.25)/n
    A=(yy-xx)*m;B=(-2*xy)*m; X=np.zeros_like(A)+1e-4;Y=np.zeros_like(A)   # doubled angle of the tangent
    for sg,w in((5,1),(16,2.2),(48,5)):
        d=max(1,sg//5); f=lambda t:cv2.resize(cv2.GaussianBlur(cv2.resize(t,None,fx=1/d,fy=1/d,interpolation=cv2.INTER_AREA),(0,0),sg/d),(t.shape[1],t.shape[0])); X+=w*f(A);Y+=w*f(B)
    r=np.sqrt(X*X+Y*Y)+1e-9; X/=r;Y/=r; w=cv2.GaussianBlur(wall.astype(np.float32),(0,0),3); X=X*(1-w)+w;Y=Y*(1-w)
    return X,Y
def lic(n,X,Y,steps,st):
    h,w=n.shape; gy,gx=np.mgrid[0:h,0:w].astype(np.float32); out=n.copy()
    for sgn in(1,-1):
        px,py=gx.copy(),gy.copy(); vx=vy=None
        for i in range(steps):
            c=cv2.remap(X,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);d=cv2.remap(Y,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); t=np.arctan2(d,c)/2; ux,uy=np.cos(t),np.sin(t)
            if vx is None: ux*=sgn;uy*=sgn
            else: q=np.where(ux*vx+uy*vy<0,-1,1); ux=ux*q;uy=uy*q
            px+=ux*st;py+=uy*st;vx,vy=ux,uy; out+=cv2.remap(n,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    return (out-out.mean())/out.std()
def cracks(rs,h,w,cell,thr):
    n=int(h*w/cell**2)+4; pts=rs.rand(n,2)*[w,h]; m=np.ones((h,w),np.uint8); 
    for p in pts: m[min(h-1,int(p[1])),min(w-1,int(p[0]))]=0
    _,lab=cv2.distanceTransformWithLabels(m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lab=lab.astype(np.float32)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); lab=cv2.remap(lab,xx+nz(rs,h,w,9)*5,yy+nz(rs,h,w,9)*5,cv2.INTER_NEAREST,borderMode=cv2.BORDER_REFLECT)
    e=(cv2.morphologyEx(lab,cv2.MORPH_GRADIENT,np.ones((2,2)))>0).astype(np.float32); return e
def paint(src,dst,seed=1,wob=2.2,st=.07,edge=1,fade=0,crack=0,dry=1,q=90):
    im=np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)/255; h,w=im.shape[:2]; rs=np.random.RandomState(seed)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    dx=nz(rs,h,w,24)*wob*1.15+nz(rs,h,w,3.6)*wob*.2; dy=nz(rs,h,w,24)*wob*1.15+nz(rs,h,w,3.6)*wob*.2
    pm=im.copy(); pm[...,:3]*=pm[...,3:]; pm=cv2.remap(pm,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    a=pm[...,3]; rgb=pm[...,:3]/np.maximum(a,1e-3)[...,None]
    col=cv2.medianBlur((np.clip(rgb,0,1)*255).astype(np.uint8),5).astype(np.float32)/255
    wall=near(col,WALL,.05)&(a>.5); skin=cv2.GaussianBlur((near(col,SKIN,.055)&(a>.5)).astype(np.float32),(0,0),2)
    X,Y=field(col,a,wall)
    big=lic(nz(rs,h,w,9),X,Y,22,7); fine=lic(nz(rs,h,w,2.2),X,Y,20,4)
    S=np.tanh(big*1.5)*.95+fine*.38; S/=S.std(); st=st*(1-.55*skin); st=st[...]
    low=nz(rs,h,w,70); gy,gx=np.gradient(gf(S,.7)); ridge=np.clip((gx+gy)*1.6,-1.2,1.2)*(1-.5*skin)
    lum=1+st*S+st*.55*low+.055*ridge; rgb=rgb*lum[...,None]
    hue=nz(rs,h,w,45)[...,None]*np.array([.012,0,-.014],np.float32); rgb=np.clip(rgb+hue,0,1)
    if fade: # the sun reaches the lower part
        t=np.clip((yy/h-.38)/.6+low*.07,0,1)*fade; gray=rgb.mean(-1,keepdims=True); pale=(rgb*.55+gray*.45)*.62+np.array([.97,.92,.80],np.float32)*.38; rgb=rgb*(1-t[...,None])+pale*t[...,None]
    if crack:
        d=np.minimum(np.minimum(xx,w-xx),np.minimum(yy,h-yy))/170; z=np.clip(1.15-d+nz(rs,h,w,80)*.42,0,1); e=cracks(rs,h,w,44,0)*(z>.45); e=np.maximum(e,cracks(rs,h,w,120,0)*(nz(rs,h,w,110)>1.05))*crack
        rgb=rgb*(1-e[...,None]*.55); lit=np.roll(e,(1,1),(0,1))*(1-e); rgb=np.clip(rgb+lit[...,None]*.10,0,1)
        chip=((nz(rs,h,w,16)+z*1.5-.2)>3.0)|((nz(rs,h,w,7)+z*.9)>3.35); chip=chip&(z>.62); c=chip.astype(np.float32); c=gf(c,.6)
        under=np.array([.80,.76,.66],np.float32)*(1+.07*nz(rs,h,w,3)[...,None]); rgb=rgb*(1-c[...,None])+under*c[...,None]
        sh=np.clip(np.roll(c,(-2,-2),(0,1))-0,0,1)*0+np.clip(c-np.roll(c,(3,3),(0,1)),0,1); rgb=rgb*(1-.45*sh[...,None])
    if dry and a.min()<.5:
        D=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5); hole=(D<5.5)&(S<-1.55)&(D>0); a=a*(1-gf(hole.astype(np.float32),.55)*.85)
    out=np.dstack([np.clip(rgb,0,1),np.clip(a,0,1)]); out=(out*255+.5).astype(np.uint8)
    I=Image.fromarray(out); 
    if a.min()>.98: I=I.convert('RGB')
    I.save(dst,quality=q,method=4)
def job(j):
    paint(f"art/raw/{j['n']}.png",f"assets/{j['n']}.webp",**j.get('paint',{})); return j['n']
if __name__=='__main__':
    from multiprocessing import Pool
    cv2.setNumThreads(2); jobs=[j for j in json.load(open('art/raw/jobs.json')) if len(sys.argv)<2 or j['n'] in sys.argv[1:]]
    with Pool(4) as p: print(*p.imap_unordered(job,jobs,1))
