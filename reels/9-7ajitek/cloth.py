# weave + folds of the bedsheet, as a transparent overlay (dark = shade, light = threads)
import numpy as np
from PIL import Image, ImageFilter
r=np.random.default_rng(9); H,W=1920,1080
def smooth(a,k):
    k=np.hanning(k+2)[1:-1];k/=k.sum()
    return np.convolve(np.pad(a,(len(k)//2,len(k)//2),mode='wrap'),k,'valid')[:len(a)]
yy,xx=np.mgrid[0:H,0:W].astype(float)
# threads: slightly slubby, warp and weft of 4 px
wx=r.normal(0,1,W//4+2); wy=r.normal(0,1,H//4+2)
drift=(6*np.sin(yy/310)+3*np.sin(yy/97)); driftx=(5*np.sin(xx/260)+2*np.sin(xx/71))
X=np.clip(xx+drift,0,W+3);Y=np.clip(yy+driftx,0,H+3)
over=((X//4+Y//4)%2)
s=0.05*wx[(X//4).astype(int)]+0.05*wy[(Y//4).astype(int)]+np.where(over,.05,-.05)
s+=-.10*((X%4)<1)-.10*((Y%4)<1)
# long slubs
for _ in range(70):
    x0,y0,l=r.integers(0,W),r.integers(0,H),r.integers(60,260)
    if r.random()<.5: s[y0:y0+3,x0:x0+l]+=.16
    else: s[y0:y0+l,x0:x0+3]+=.16
# soft waviness of a sheet that is not perfectly flat
n=np.asarray(Image.fromarray((r.random((12,7))*255).astype('uint8')).resize((W,H),Image.BICUBIC),float)/255-.5
s+=n*.22
# two folds: ironed creases, light side / shade side
def fold(d,w,a): 
    return a*np.exp(-np.clip(d,0,None)/w)*(d>=0)-a*1.5*np.exp(np.clip(d,None,0)/w)*(d<0)
s+=fold(xx-(742+10*np.sin(yy/420)),34,.17)
s+=fold(yy-(1010+16*np.sin(xx/330)+xx*.03),40,.13)
# tension from the two chairs: rays from upper corners
for cx,sg in((0,1),(W,-1)):
    a=np.arctan2(yy+20,np.abs(xx-cx)+1); rad=np.hypot(xx-cx,yy)
    s+=.16*np.sin(a*15)*np.exp(-rad/330)
s=np.clip(s,-.6,.6)
im=np.zeros((H,W,4),'uint8')
im[...,:3]=np.where(s[...,None]<0,[70,22,4],[255,226,170])
im[...,3]=(np.abs(s)*255*np.where(s<0,.85,.5)).astype('uint8')
Image.fromarray(im).save('assets/cloth.png',optimize=True)
