"""One line that never lifts: points -> smooth curves -> dense samples with arc length."""
import math, re
from PIL import Image, ImageDraw
def crom(p, step=5, ref=None):
    ref=ref or p
    """centripetal Catmull-Rom through p"""
    if len(p)==2:
        n=max(1,int(math.dist(*ref)/step)); return [(p[0][0]+(p[1][0]-p[0][0])*i/n,p[0][1]+(p[1][1]-p[0][1])*i/n) for i in range(n+1)]
    a=(2*p[0][0]-p[1][0],2*p[0][1]-p[1][1]); b=(2*p[-1][0]-p[-2][0],2*p[-1][1]-p[-2][1])
    q=[a]+p+[b]; out=[p[0]]
    for i in range(1,len(q)-2):
        P=q[i-1:i+3]; t=[0]
        for k in range(3): t.append(t[-1]+max(1e-3,math.dist(P[k],P[k+1]))**.5)
        n=max(2,int(math.dist(ref[i-1],ref[i])/step)+1)
        for j in range(1,n+1):
            u=t[1]+(t[2]-t[1])*j/n
            def L(A,B,ta,tb): return tuple((tb-u)/(tb-ta)*A[d]+(u-ta)/(tb-ta)*B[d] for d in(0,1))
            A1=L(P[0],P[1],t[0],t[1]);A2=L(P[1],P[2],t[1],t[2]);A3=L(P[2],P[3],t[2],t[3])
            B1=L(A1,A2,t[0],t[2]);B2=L(A2,A3,t[1],t[3]); out.append(L(B1,B2,t[1],t[2]))
    return out
class Pen:
    """points as text: 'x,y' smooth, 'x,y!' corner, '#name' marks the last point"""
    def __init__(s,ox=0,oy=0,k=1): s.raw=[]; s.f=(ox,oy,k)
    def frame(s,ox,oy,k=1): s.f=(ox,oy,k); return s
    def d(s,txt):
        for w in txt.split():
            if w[0]=='#': s.raw[-1][3].append(w[1:]); continue
            c=w.endswith('!'); x,y=map(float,w.rstrip('!').split(',')); s.p(x,y,c)
        return s
    def p(s,x,y,c=False):
        o=s.f; s.raw.append([o[0]+x*o[2],o[1]+y*o[2],c,[]]); return s
    def curls(s,base,radii,turn=1,phase=0,per=26):
        """loops of the given radii along a smooth base curve; turn=+1 clockwise on screen"""
        b=crom(base,4); L=[0]
        for i in range(1,len(b)): L.append(L[-1]+math.dist(b[i-1],b[i]))
        n=len(radii); N=n*per; j=0
        for i in range(N+1):
            u=i/N; d=u*L[-1]
            while j<len(L)-2 and L[j+1]<d: j+=1
            f=(d-L[j])/max(1e-6,L[j+1]-L[j]); x=b[j][0]+(b[j+1][0]-b[j][0])*f; y=b[j][1]+(b[j+1][1]-b[j][1])*f
            v=u*n; k=min(n-1,int(v)); r0=radii[k]; r1=radii[min(n-1,k+1)]; fr=v-k; e=fr*fr*(3-2*fr); r=r0+(r1-r0)*e
            r*=min(1,4*u*n/2,4*(1-u)*n/2) if n>2 else 1
            a=phase+turn*2*math.pi*v
            if i%2==0: s.p(x+r*math.cos(a),y+r*math.sin(a))
        return s
    def build(s,other=None):
        """other: a second pose with the same points, sampled one for one"""
        out=[]; marks={}; run=[]; pend=[]
        r=[q[:4]+[o] for q,o in zip([[*q[:3],list(q[3])] for q in s.raw],(other or s).raw)]
        def flush(run):
            pts=[(q[0],q[1]) for q in run]
            # sample piecewise so marks keep exact indexes
            c=crom(pts,ref=[(q[4][0],q[4][1]) for q in run]) if len(pts)>1 else pts
            base=len(out)-1 if out else 0
            if out: c=c[1:]
            idx0=len(out); out.extend(c)
            for q in run:
                if q[3]:
                    best=min(range(max(0,idx0-1),len(out)),key=lambda h:(out[h][0]-q[0])**2+(out[h][1]-q[1])**2) if q is not run[-1] else len(out)-1
                    for m in q[3]: marks.setdefault(m,best)
        run=[r[0]]
        for q in r[1:]:
            if math.dist(run[-1][4][:2],q[4][:2])<.5:
                run[-1][3].extend(q[3]); run[-1][2]|=q[2]; continue
            run.append(q)
            if q[2]: flush(run); run=[q[:3]+[[],q[4]]]
        if len(run)>1: flush(run)
        return out,marks
INK=(15,81,50); PAP=(239,230,210); RED=(228,87,46)
def show(pts,box,fn,w=15,scale=.5,ss=3,fills=()):
    x0,y0,x1,y1=box; k=scale*ss; im=Image.new('RGB',(int((x1-x0)*k),int((y1-y0)*k)),PAP); d=ImageDraw.Draw(im)
    T=lambda p:((p[0]-x0)*k,(p[1]-y0)*k)
    for f in fills: d.polygon([T(p) for p in f],fill=RED)
    r=w*k/2
    for a,b in zip(pts,pts[1:]):
        A,B=T(a),T(b); d.line([A,B],fill=INK,width=int(2*r)); d.ellipse([B[0]-r,B[1]-r,B[0]+r,B[1]+r],fill=INK)
    e=T(pts[-1]); d.ellipse([e[0]-2*r,e[1]-2*r,e[0]+2*r,e[1]+2*r],fill=RED)
    im.resize((im.width//ss,im.height//ss),Image.LANCZOS).save(fn)
