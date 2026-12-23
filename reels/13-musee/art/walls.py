# Walls, parquet and banner cloth. python art/walls.py [day|night|morning|floor|banner]
import sys; keys=sys.argv[1:]; sys.argv=['gen.py','none']
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gen import *
want=lambda k: not keys or k in keys
H=1570
dam=np.asarray(Image.open(f'{A}/_damask.png').convert('L')).astype(float)/255
def rshadow(sh,x,y,w,h,dx,dy,bl,op):
    m=np.zeros_like(sh); x0,y0=int(x+dx),int(y+dy); m[max(0,y0):y0+int(h),max(0,x0):x0+int(w)]=1; return sh*(1-op*G(m,bl))
def wall(name,W,pools,shadows,amb,tint=(1,1,1),after=None,seed=50):
    y,x=np.mgrid[0:H,0:W].astype(np.float32)
    d=np.tile(dam,(H//380+2,W//260+2))[:H,:W]; d=G(d,.9)
    weave=noise(H,W,.8,seed)*.035+np.sin(y*2.1)*.012; stain=noise(H,W,150,seed+1)*.045+noise(H,W,28,seed+2)*.018
    ex,ey=np.gradient(G(d,1.2))[1],np.gradient(G(d,1.2))[0]
    v=1+d*.17+weave*(1-.5*d)+stain-(ex*.5+ey*1.0)*.55
    c=np.array([112,30,42.])[None,None]*v[...,None]
    # joinery: heights by row, lit from above
    def mould(y0,y1,prof,col,horiz_noise):
        r=np.arange(y0,y1); p=np.interp((r-y0)/(y1-y0),[a for a,_ in prof],[b for _,b in prof]); s=np.gradient(G(p,.8)); li=np.clip(.62-s*.55,.18,1.5)
        n=noise(y1-y0,W,2,horiz_noise)*.02+noise(y1-y0,W,60,horiz_noise+1)*.03
        c[y0:y1]=np.array(col)[None,None]*(li[:,None]+n)[...,None]
    wood=[96,26,33.]
    mould(0,H,[(0,0),(1,0)],wood,80) if False else None
    mould(34,82,[(0,0),(.1,9),(.25,10),(.45,4),(.7,7),(.85,2),(1,0)],[168,118,58.],90)            # gilt picture rail
    c[1440:1510]=np.array([88,22,30.])[None,None]*(1+noise(70,W,2,95)*.02+noise(70,W,50,96)*.04)[...,None]
    mould(1412,1446,[(0,0),(.12,8),(.3,10),(.6,6),(.8,8),(1,0)],[120,36,42.],92)                      # dado rail
    mould(1500,1570,[(0,0),(.08,6),(.2,8),(.3,4),(.36,5),(1,5)],[62,17,22.],94)                        # skirting
    sc=(noise(70,W,1.2,97)+noise(70,W,8,98))>3.7; c[1500:1570][sc]=np.array([120,84,62])              # kicks and chips
    c[78:112]*=np.linspace(.62,1,34)[:,None,None]; c[1446:1456]*=.72
    sh=np.ones((H,W),np.float32)
    for s in shadows: sh=rshadow(sh,*s)
    L=np.full((H,W),amb,np.float32)*(1.0-.30*np.clip((y-900)/700,0,1)-.18*np.clip((200-y)/200,0,1))
    P=np.zeros((H,W),np.float32)
    for (px,py,rx,ry,a) in pools:   # light from a picture lamp: tight at the top, wide and soft below
        dy=np.where(y>py,(y-py)/ry,(py-y)/(ry*.16)); wid=rx*(.72+.42*np.clip((y-py)/ry,0,1.2)); P+=a*np.exp(-(np.abs((x-px)/wid)**2.6))*np.exp(-dy**2*1.15)
    warm=np.array([1.0,.80,.56]); lit=(L[...,None]*np.array(tint)+P[...,None]*warm)*sh[...,None]
    c=c*lit
    if after: c=after(c,x,y,d)
    c+=np.random.default_rng(1).standard_normal((H,W,1))*1.6
    Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(f'{O}/{name}.jpg',quality=90); print(name)
FR=(87,190,850,1030)
def fs(x,y,w,h): return [(x,y,w,h,0,26,16,.62),(x,y,w,h,4,60,46,.42)]
if want('day'):
    lab=lambda x,y,w,h:[(x,y,w,h,2,7,5,.5)]
    tw=246; th=101
    wall('wall-day',4160,[(512,150,620,1500,.92),(2012,560,330,620,1.05),(3512,120,560,1700,.85)],
      fs(*FR)+lab(152,1240,720,154)+[(1889,700,tw,th,0,8,5,.6),(1889,700,tw,th,1,18,14,.4)]+[(3182+60,430,0,0,0,0,1,0)],.60)
if want('night'):
    s=.80; 
    wall('wall-night',1080,[(400,100,470,1050,1.0)],[(60,150,680,824,0,24,15,.6),(60,150,680,824,8,60,40,.4)],.30,(.62,.72,1.25))
if want('morning'):
    def after(c,x,y,d):
        # pale rectangle where the paper hung since 2009
        ox,oy,w,h=192,295,640,820; ins=np.minimum(np.minimum(x-ox-34,ox+w-34-x),np.minimum(y-oy-40,oy+h-40-y))+noise(H,c.shape[1],9,300)*1.3
        m=sm(-3,4,ins)[...,None]; pale=np.array([178,96,98.])*(1+d*.10+(c.mean(-1)/c.mean()-1)*.0)[...,None]*(1+noise(H,c.shape[1],1,333)*.03+noise(H,c.shape[1],60,334)*.04)[...,None]; c=c*(1-m)+pale*m
        c*=(1-.38*np.exp(-((ins+5)/6)**2))[...,None]
        rim=(x>=ox)&(x<ox+w)&(y>=oy)&(y<oy+h)&(ins<0); c=np.where(rim[...,None],np.array([74,24,32.])*(1+d*.1)[...,None],c)
        inside=(x>=ox)&(x<ox+w)&(y>=oy)&(y<oy+h); shd=np.exp(-np.clip(y-oy,0,None)/26)*.55+np.exp(-np.clip(x-ox,0,None)/14)*.35
        c*=(1-shd*inside)[...,None]
        # window light: slanted panes
        L=np.zeros(x.shape,np.float32)
        for bx in(1130,1290): 
            for by in(250,560,870):
                X=x-bx-(y-by)*-.0; Y=y-by-(x-bx)*.42; L=np.maximum(L,((X>0)&(X<136)&(Y>0)&(Y<270)).astype(np.float32))
        L=G(L,2.2); return c*(1+L[...,None]*np.array([.42,.75,.55]))+L[...,None]*np.array([22,30,16])
    wall('wall-morning',2660,[(512,150,620,1500,.55)],fs(*FR)+[(152,1240,720,154,2,7,5,.5),(1580,250,866,640,8,26,14,.6),(1580,250,866,640,16,60,44,.4),(1722,940,580,140,3,12,7,.6),(1832,1130,360,96,2,7,5,.5)],.98,(1.0,1.0,.98),after)
if want('floor'):
    W,HH=2800,360; S=2; hz=980; f=580
    out=np.zeros((HH,W,3)); r=np.random.default_rng(4); tone=r.normal(0,1,(4096,)); 
    acc=np.zeros((HH,W,3))
    for sy in(.25,.75):
        for sx in(.25,.75):
            yy=np.arange(HH)[:,None]+1560+sy; xx=np.arange(W)[None,:]-860+sx; k=f/(yy-hz); X=xx*k; Z=1900*(1-k)*1.0+0*xx
            w,l=44,5   # herringbone, planks 1 x 5
            a=(X+Z)/np.sqrt(2)/w; b=(X-Z)/np.sqrt(2)/w; i=np.floor(a).astype(int); j=np.floor(b).astype(int); fa=a-i; fb=b-j
            m=(i-j)%(2*l); horz=m<l; pos=np.where(horz,m,m-l)
            i0=np.where(horz,i-pos,i); j0=np.where(horz,j,j+pos); ido=((i0%16)*131+(i0-j0)*37+np.where(horz,0,1777))%4096   # repeats every 16 cells, so the camera can wrap
            along=np.where(horz,pos+fa,pos+(1-fb)); across=np.where(horz,fb,fa)
            edge=np.minimum(np.minimum(across,1-across),np.minimum(along,l-along))
            t=tone[ido]; g=np.sin(across*23+np.sin(along*1.7+t*9)*1.8+t*40)*.02+np.sin(across*61+along*.3+t*7)*.02
            v=.80+t*.06+g+np.where(horz,.07,-.05); v*=np.clip(.45+edge*9,0,1)*.4+.6
            hue=np.clip(.5+t*.22,0,1)[...,None]; col=np.array([126,74,40.])*(1-hue)+np.array([158,98,52.])*hue
            acc+=col*v[...,None]/4
    y=np.arange(HH)[:,None,None]; acc*=(.42+.62*np.clip(y/200,0,1)); acc*=1-.5*np.exp(-y/9.)
    Image.fromarray(np.clip(acc,0,255).astype(np.uint8)).save(f'{O}/floor.jpg',quality=88); print('floor')
if want('banner'):
    W,HB=866,650; y,x=np.mgrid[0:HB,0:W].astype(float)
    fold=np.sin(x/W*np.pi*7+.6*np.sin(x/130)+y/900)*.5+np.sin(x/W*np.pi*17+1)*.18; g=np.gradient(G(fold,3),axis=1)*46
    v=1-g*.16+noise(HB,W,.7,400)*.012+noise(HB,W,90,401)*.012; v*=1-.16*np.exp(-y/22)-.10*np.exp(-(HB-y)/30)
    c=np.array([246,240,226.])[None,None]*v[...,None]
    for yy in(HB-34,): c*=(1-.25*np.exp(-((y-yy)/1.5)**2))[...,None]
    low=HB-6+4*np.sin(x/W*np.pi*7+.6); al=np.clip(low-y,0,1)*255
    Image.fromarray(np.dstack([np.clip(c,0,255),al]).astype(np.uint8),'RGBA').save(f'{O}/banner.png'); print('banner')

if want('bench'):
    W,HB=1080,1920; y,x=np.mgrid[0:HB,0:W].astype(float); a,b=250,250   # buttoned leather bench seen from above
    u,v=(x-540)/a,(y-900)/b; p,q=u+v,u-v; dp=np.abs(p-np.round(p)); dq=np.abs(q-np.round(q)); cr=np.minimum(dp,dq)
    ht=62*np.abs(np.sin(np.pi*p)*np.sin(np.pi*q))**.42
    bt=np.hypot(p-np.round(p),q-np.round(q)); ht-=30*np.exp(-(bt/.13)**2); ht+=np.where(bt<.085,np.sqrt(np.clip(1-(bt/.085)**2,0,1))*30,0)
    ht=G(ht,3)+noise(HB,W,1.6,700)*.22+noise(HB,W,14,701)*1.2; gy,gx=np.gradient(ht); nz=1/np.sqrt(gx*gx+gy*gy+1); d=np.clip((gx*.35+gy*.72)*nz*-1*-1*1+0,-1,1)
    d=np.clip((-gx*-.35-gy*-.75+.6)*nz,0,1); hx=np.clip((gx*.2+gy*.42+.88)*nz,0,1)**22
    li=.22+.95*np.exp(-((x-540)/700)**2-((y-620)/800)**2); c=np.array([31,74,60.])[None,None]*(.30+1.15*d)[...,None]+np.array([210,190,140.])*(hx*.30)[...,None]
    c=c*li[...,None]*np.array([1.08,1,.84]); Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(f'{O}/bench.jpg',quality=90); print('bench')
