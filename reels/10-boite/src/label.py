# The lithographed lid: flat four-colour art, one plate per ink, in frame coordinates (1080x1920)
from lib import *
import random
C={'b':'#1E3F9E','o':'#F0702B','c':'#FFF4DC','g':'#C99A3B'}
P0=(66,176,1014,1684,150) # printed panel
def path(p,f,extra=''): return f'<path d="{p}" fill="var(--{f})" {extra}/>'
def rr(x0,y0,x1,y1,r,f=None,s=None,sw=0): return f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" rx="{r}" fill="{f"var(--{f})" if f else "none"}" '+(f'stroke="var(--{s})" stroke-width="{sw}"' if s else '')+'/>'
def circ(x,y,r,f=None,s=None,sw=0): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f"var(--{f})" if f else "none"}" '+(f'stroke="var(--{s})" stroke-width="{sw}"' if s else '')+'/>'
def along(x0,y0,x1,y1,r,step):
    """points and angles around a rounded rectangle"""
    seg=[]; w,h=x1-x0-2*r,y1-y0-2*r; q=math.pi*r/2; tot=2*(w+h)+4*q; n=round(tot/step)
    for i in range(n):
        s=i*tot/n
        for (l,kind,a) in [(w,'l',(x0+r,y0,1,0)),(q,'a',(x1-r,y0+r,-90)),(h,'l',(x1,y0+r,0,1)),(q,'a',(x1-r,y1-r,0)),(w,'l',(x1-r,y1,-1,0)),(q,'a',(x0+r,y1-r,90)),(h,'l',(x0,y1-r,0,-1)),(q,'a',(x0+r,y0+r,180))]:
            if s<l:
                if kind=='l': seg.append((a[0]+a[2]*s,a[1]+a[3]*s,math.degrees(math.atan2(a[3],a[2]))))
                else:
                    t=math.radians(a[2]+90*s/l); seg.append((a[0]+r*math.cos(t),a[1]+r*math.sin(t),math.degrees(t)+90))
                break
            s-=l
    return seg
def border():
    x0,y0,x1,y1,r=P0; s=rr(x0-8,y0-8,x1+8,y1+8,r+8,'b')
    s+=rr(x0+10,y0+10,x1-10,y1-10,r-10,None,'c',5)
    for x,y,a in along(x0+32,y0+32,x1-32,y1-32,r-32,33.5): # rope: leaning beads, orange on cream
        s+=f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.1f})"><path d="M-15 13C-13 -2 -3 -13 13 -13C15 1 4 13 -15 13Z" fill="var(--o)"/><path d="M-9 9C-7 0 -2 -6 7 -9" stroke="var(--c)" stroke-width="3.2" fill="none"/></g>'
    s+=rr(x0+53,y0+53,x1-53,y1-53,r-53,None,'c',5)+rr(x0+63,y0+63,x1-63,y1-63,r-63,None,'g',4)
    return s
def waves(y0,y1,rad,seed,x0=128,x1=952):
    rnd=random.Random(seed); s=''; row=0; y=y0
    while y<y1+rad:
        x=x0-rad+(row%2)*rad
        while x<x1+rad:
            k=rad*rnd.uniform(.97,1.05); dy=rnd.uniform(-2.5,2.5)
            s+=circ(x,y+rad+dy,k,'c')+circ(x,y+rad+dy,k-5,'b')+circ(x,y+rad+dy,k*.72,'c')+circ(x,y+rad+dy,k*.72-6,'b')+circ(x,y+rad+dy,k*.36,'g' if (row+int(x/rad))%3 else 'o')
            x+=2*rad
        y+=rad*.5; row+=1
    return s
def boat(x,y,k=1,mast=True):
    # Safi sardine boat: high prow, wheelhouse, mast with a slack line and a net heap
    g=f'<g transform="translate({x} {y}) scale({k})">'
    g+='<path d="M-190 -62C-120 -30 60 -30 128 -58L196 -112C190 -50 168 0 132 34H-150C-176 4 -188 -28 -190 -62Z" fill="var(--c)" stroke="var(--b)" stroke-width="7"/>'
    g+='<path d="M-178 -30C-110 -2 70 -2 142 -30L186 -76C180 -40 164 0 132 34H-150C-166 14 -174 -8 -178 -30Z" fill="var(--o)"/>'
    g+='<path d="M-166 0C-100 20 70 20 160 -2C152 14 144 24 132 34H-150C-157 24 -162 12 -166 0Z" fill="var(--b)"/>'
    g+='<path d="M-108 -46V-138H-6V-42Z" fill="var(--c)" stroke="var(--b)" stroke-width="7"/><path d="M-124 -138H10V-156H-124Z" fill="var(--o)" stroke="var(--b)" stroke-width="6"/>'
    g+='<path d="M-92 -122h30v34h-30ZM-50 -122h30v34h-30Z" fill="var(--b)"/><path d="M-88 -92l22 -26" stroke="var(--c)" stroke-width="4"/>'
    if mast:
        g+='<path d="M52 -44V-250" stroke="var(--b)" stroke-width="10"/><path d="M52 -238L186 -112M52 -238L-60 -156M52 -190L112 -56" stroke="var(--b)" stroke-width="4" fill="none"/>'
        g+='<path d="M57 -250C84 -262 98 -240 124 -250V-212C98 -204 84 -224 57 -212Z" fill="var(--o)" stroke="var(--b)" stroke-width="4"/>'
    else: g+='<path d="M52 -44V-172" stroke="var(--b)" stroke-width="10"/><path d="M57 -172C78 -182 92 -164 114 -172V-140C92 -132 78 -150 57 -140Z" fill="var(--c)" stroke="var(--b)" stroke-width="4"/><path d="M52 -160L176 -100" stroke="var(--b)" stroke-width="4"/>'
    g+='<path d="M20 -42C24 -84 48 -78 60 -92C84 -96 100 -70 116 -56C100 -44 60 -38 20 -42Z" fill="var(--g)" stroke="var(--b)" stroke-width="5"/><path d="M34 -46L64 -86M54 -44L88 -84M78 -46L104 -70M40 -70L100 -50" stroke="var(--b)" stroke-width="3"/>'
    for i in range(5): g+=f'<circle cx="{-140+i*52}" cy="-14" r="7" fill="var(--c)"/>'
    return g+'</g>'
def rays(cx,cy,r0,r1,n,f,a0=-180,a1=0,duty=.5):
    s=''
    for i in range(n):
        a=math.radians(a0+(a1-a0)*(i+.5)/n); w=math.radians((a1-a0)/n*duty/2)
        s+=path(f'M{cx+r0*math.cos(a-w*.6):.1f} {cy+r0*math.sin(a-w*.6):.1f}L{cx+r1*math.cos(a-w):.1f} {cy+r1*math.sin(a-w):.1f}L{cx+r1*math.cos(a+w):.1f} {cy+r1*math.sin(a+w):.1f}L{cx+r0*math.cos(a+w*.6):.1f} {cy+r0*math.sin(a+w*.6):.1f}Z',f)
    return s
def sun(cx,cy,r):
    s=circ(cx,cy,r+26,'c')+circ(cx,cy,r+16,'b')+circ(cx,cy,r,'o')
    for i in range(9): # engraved shade lines
        y=cy-r*.75+i*r*.17; w=math.sqrt(max(0,r*r-(y-cy)**2)); s+=f'<path d="M{cx+w*(.15-.06*i):.0f} {y:.0f}H{cx+w-5:.0f}" stroke="var(--c)" stroke-width="{2+i*.35:.1f}"/>'
    return s
def ribbon(xa,xb,top,h,tail=74,drop=34):
    """swallow-tailed ribbon following y=top(x)"""
    n=40; X=[xa+(xb-xa)*i/n for i in range(n+1)]
    body='M'+'L'.join(f'{x:.1f} {top(x):.1f}' for x in X)+'L'+'L'.join(f'{x:.1f} {top(x)+h:.1f}' for x in X[::-1])+'Z'
    s=''
    for x,sg in((xa,-1),(xb,1)):
        t=top(x)+drop; e=x+sg*tail; i=x-sg*52
        s+=f'<path d="M{i} {t}L{e} {t+8}L{e-sg*34} {t+8+h/2}L{e} {t+h+8}L{i} {t+h}Z" fill="var(--g)" stroke="var(--b)" stroke-width="7" stroke-linejoin="round"/>'
        for k in range(4): s+=f'<path d="M{x+sg*(8+k*9)} {t+8+k*3}V{t+h-4-k*3}" stroke="var(--b)" stroke-width="3"/>'
        s+=f'<path d="M{x} {top(x)+h}L{i} {t+h}V{top(i)+h-4}Z" fill="var(--b)"/>'
    s+=f'<path d="{body}" fill="var(--o)" stroke="var(--b)" stroke-width="8" stroke-linejoin="round"/>'
    for o in(10,h-10): s+='<path d="M'+'L'.join(f'{x:.1f} {top(x)+o:.1f}' for x in X[1:-1])+'" fill="none" stroke="var(--c)" stroke-width="3.5"/>'
    return s
def medal(x,y,r,kind):
    s=circ(x,y,r+7,'b')
    for i in range(20):
        a=i*math.pi/10; s+=circ(x+r*math.cos(a),y+r*math.sin(a),9,'g')
    s+=circ(x,y,r-2,'g')+circ(x,y,r-9,'b')+circ(x,y,r-14,'c')
    if kind=='anchor': s+=f'<g transform="translate({x} {y})" fill="none" stroke="var(--b)" stroke-width="8" stroke-linecap="round"><circle cy="-27" r="7"/><path d="M0 -19V28M-16 -8H16M-27 6C-24 30 -8 30 0 30C8 30 24 30 27 6"/></g>'
    else: s+=f'<g transform="translate({x} {y})"><path d="M-36 2C-18 -22 14 -20 26 -2L38 -14V16L26 4C14 20 -18 22 -36 2Z" fill="var(--b)"/><circle cx="-20" cy="-1" r="4" fill="var(--c)"/><path d="M-9 -12C-4 -4 -4 6 -9 14" stroke="var(--c)" stroke-width="3" fill="none"/></g>'
    return s
def lettering(p,dx=11,dy=13):
    s=''
    for i in range(dy+1): s+=path(p,'b',f'transform="translate({dx*i/dy+2:.1f} {i+3})" stroke="var(--b)" stroke-width="17" stroke-linejoin="round"') if i in(0,dy) else ''
    s+=path(p,'b','stroke="var(--b)" stroke-width="18" stroke-linejoin="round"')
    for i in range(2,dy+1): s+=path(p,'o',f'transform="translate({dx*i/dy:.1f} {i})"')
    return s+path(p,'b','stroke="var(--b)" stroke-width="5"')+path(p,'c')
def frame(inner,defs=''):
    x0,y0,x1,y1,r=P0
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920" style="STYLE;background:BG"><defs><clipPath id="in"><rect x="{x0+66}" y="{y0+66}" width="{x1-x0-132}" height="{y1-y0-132}" rx="{r-66}"/></clipPath></defs>{border()}<g clip-path="url(#in)">{inner}</g></svg>'
def corner_fans():
    s=''
    for x,y in((132,242),(948,242),(132,1618),(948,1618)):
        for k,f in((104,'g'),(97,'b'),(84,'c'),(77,'b')): s+=circ(x,y,k,f)
        s+=rays(x,y,24,70,18,'g',0,360,.45)+circ(x,y,22,'o')
    return s
def label1():
    arc=lambda c,e:(lambda x:c+(e-c)*((x-540)/400)**2)
    s=rays(540,962,160,1100,31,'g',-180,0,.34)
    s+=corner_fans()+sun(540,962,122)
    s+=boat(540,992,.86,False)
    s+=waves(985,1160,58,3)
    s+=medal(212,908,62,'anchor')+medal(868,908,62,'fish')
    t1=warp('BOÎTE',158,908,arc(338,402),arc(528,580),.02); t2=warp('MAIL',158,908,arc(568,622),arc(792,792),.03)
    s+=lettering(t1)+lettering(t2)
    # small print in its own tablet, over the accent
    rt=arc(1032,1052); s+=ribbon(232,848,rt,112,66)
    p,_=on_curve('CV à l’huile',90,540,lambda x:rt(x)+87); s+=path(p,'c')
    # lower band
    s+=rr(134,1178,946,1420,30,'b')+rr(142,1186,938,1412,24,'c')+rr(153,1197,927,1401,16,None,'g',4)
    s+=path(text('Le recruteur',98,540,1291),'b')+path(text('ouvre sa boîte.',98,540,1385,max_w=740),'b')
    s+=waves(1436,1640,50,9)
    s+=rr(334,1434,746,1502,34,'b')+rr(341,1441,739,1495,27,'g')+path(text('Maroc · Safi',48,540,1485),'b')
    emb=path(t1,'c')+path(t2,'c')
    return frame(s),emb
def label2():
    arc=lambda c,e:(lambda x:c+(e-c)*((x-540)/400)**2)
    s=rays(540,790,166,1100,31,'g',-180,0,.34)+corner_fans()
    s+=rr(110,318,970,560,40,'b')  # quiet ground for the brand
    s+=''.join(f'<path d="M150 {y}H930" stroke="var(--g)" stroke-width="5"/><path d="M150 {y+(11 if y<400 else -11)}H930" stroke="var(--c)" stroke-width="2.5"/>' for y in(326,552))
    s+=sun(540,790,128)+boat(540,838,.8)+waves(836,1130,58,5)+medal(212,712,62,'anchor')+medal(868,712,62,'fish')
    r1=arc(886,904); s+=ribbon(214,866,r1,200,58,30)
    a,_=on_curve('Un CV adapté',78,540,lambda x:r1(x)+84); b,_=on_curve('à chaque offre',78,540,lambda x:r1(x)+170); s+=path(a,'c')+path(b,'c')
    s+=rr(134,1130,946,1418,30,'b')+rr(142,1138,938,1410,24,'c')+rr(153,1149,927,1399,16,None,'g',4)
    s+=rr(196,1178,896,1300,61,'b')+rr(184,1166,884,1288,61,'b')+rr(190,1172,878,1282,55,'o')+rr(200,1182,868,1272,46,None,'c',3.5)+path(text('Créer mon CV',76,534,1254),'c')
    s+=path(text('Lien en bio',68,540,1374),'b')
    s+=waves(1436,1640,50,9)
    return frame(s),''
