# Draws the set (SVG), renders it in Chrome, then makes the photocopied versions of everything.
import subprocess,os,sys,random,math,json
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
H=os.path.dirname(os.path.abspath(__file__));A=H+'/../assets/';K=H+'/../../_shared/';T=sys.argv[1]+'/'
CH=r'C:\Program Files\Google\Chrome\Application\chrome.exe'
only=sys.argv[2] if len(sys.argv)>2 else 'all'
R=random.Random(7)
LL='stroke="{o}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'
def pal(tone):
    C=dict(o='#1d2320',wall='#F2B632',wall2='#D99A1C',plank='#8A5330',plankd='#5E361D',
      lid='#EFE6D2',lidf='#DCCFB3',lidd='#B9A985',body='#E4D9C0',bodyd='#C6B893',panel='#6F8577',paneld='#566A5D',
      glass='#2E4A4C',glassl='#4C6C6C',black='#161a18',bezel='#2b332f',key='#F4EEDF',keyd='#b9ad92',pad='#FBF8F0',red='#D2402B',floor='#B8573A',
      metal='#AEB6B2',skin='#C98A5E',skind='#A96C44',nail='#F0C9AC',shirt='#2F5FA8',shirtd='#234A86')
    if tone:
        C.update(o='#000',wall='#fff',wall2='#fff',plank='#555',plankd='#000',lid='#fff',lidf='#d2d2d2',lidd='#888',body='#ededed',bodyd='#a8a8a8',
          panel='#8a8a8a',paneld='#4a4a4a',glass='#161616',glassl='#5a5a5a',black='#000',bezel='#000',key='#fff',keyd='#777',pad='#fff',red='#444',floor='#777',
          metal='#bbb',skin='#c4c4c4',skind='#7d7d7d',nail='#fff',shirt='#333',shirtd='#000')
    return C
def shelf(C,tone):
    L=LL.format(o=C['o'])
    s='';x=-30;R.seed(11)
    cols=['#C8372D','#1F6FB2','#2E8B57','#F4EEDF','#6B3FA0','#E8752A','#22303C','#D64C7F'] if not tone else ['#222','#777','#aaa','#fff','#444','#999','#000','#ccc']
    i=0
    while x<1110:
        t='bsbbnpbbnsbnbp'[i%14]
        c=cols[(i*3+R.randrange(2))%8];lt=c.upper() in('#F4EEDF','#FFF','#CCC','#AAA')
        if t=='b':   # lever-arch binder
            w=R.randint(62,78);h=R.randint(178,205);y=162-h
            s+=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {L}/><rect x="{x+12}" y="{y+38}" width="{w-24}" height="62" fill="#fff" stroke="{C["o"]}" stroke-width="3"/><path d="M{x+20} {y+56}h{w-40}M{x+20} {y+72}h{w-48}" stroke="{C["o"]}" stroke-width="4"/><circle cx="{x+w/2}" cy="{y+h-34}" r="13" fill="{C["black"]}" stroke="{C["metal"]}" stroke-width="5"/>'
            x+=w+R.choice([0,0,3])
        elif t=='n': # thin notebooks, spines out, one leaning
            for k in range(R.randint(3,5)):
                w=R.randint(15,24);h=R.randint(118,150);c2=cols[R.randrange(8)]
                s+=f'<rect x="{x}" y="{162-h}" width="{w}" height="{h}" fill="{c2}" {L}/>';x+=w
            x+=4
        elif t=='s': # stacked spiral pads, lying flat
            w=R.randint(130,160);y=162
            for k in range(R.randint(3,5)):
                h=R.randint(20,28);y-=h;d=R.randint(-6,8)
                s+=f'<rect x="{x+8+d}" y="{y}" width="{w-16}" height="{h}" fill="{cols[R.randrange(8)]}" {L}/><path d="M{x+16+d} {y+h/2}h{w-40}" stroke="#fff" stroke-width="5" stroke-dasharray="3 6"/>'
            x+=w+6
        else:       # pencil pot
            s+=''.join(f'<path d="M{x+18+k*13} 100l{R.randint(-10,12)} -{R.randint(50,82)}" stroke="{C["o"]}" stroke-width="13" stroke-linecap="round"/><path d="M{x+18+k*13} 100l{R.randint(-8,8)} -{R.randint(44,60)}" stroke="{cols[k]}" stroke-width="7"/>' for k in range(5))
            s+=f'<path d="M{x+4} 84h78l-7 78h-64z" fill="{c}" {L}/>';x+=92
        i+=1
    s+=f'<rect x="-10" y="160" width="1100" height="24" fill="{C["plank"]}" {L}/><path d="M-10 190h1100" stroke="{C["plankd"]}" stroke-width="{0 if tone else 14}" opacity=".35"/>'
    s+=f'<path d="M34 184v60l46 -60z M1046 184v60l-46 -60z" fill="{C["plankd"]}" {L}/>'
    return s
def bg(C,t):
    L=LL.format(o=C['o'])
    s=f'<rect width="1080" height="1920" fill="{C["wall"]}"/>'
    if not t: s+=f'<path d="M0 196H1080V214H0z" fill="{C["wall2"]}"/>'
    s+=shelf(C,t)
    # reams and a leaning folder, cropped by the frame beside the copier
    s+=f'<rect x="1012" y="452" width="120" height="66" fill="{C["pad"]}" {L}/><rect x="1020" y="388" width="120" height="64" fill="{C["pad"]}" {L}/><path d="M1012 474h80M1020 410h80" stroke="{C["red"]}" stroke-width="12"/>'
    s+=f'<rect x="0" y="1700" width="1080" height="220" fill="{C["floor"]}"/><path d="M0 1700h1080M0 1800h1080M160 1700L60 1920M430 1700L390 1920M700 1700L730 1920M960 1700L1070 1920" {L} fill="none"/>'
    return s
def body(C,t):
    o=C['o'];s='';L=LL.format(o=o)
    # glass bed (seen when the lid is up)
    s+=f'<path d="M96 505H984L1044 705H36z" fill="{C["body"]}" {L}/><path d="M170 526H910L956 684H124z" fill="{C["glass"]}" {L}/>'
    s+=f'<path d="M250 526h90L250 684h-110z M420 526h34L370 684h-40z" fill="{C["glassl"]}"/>'
    s+='<path d="'+''.join(f'M{170+k*37} 518v-{10 if k%4 else 16}' for k in range(21))+f'" stroke="{o}" stroke-width="3"/>'
    # slit
    s+=f'<rect x="30" y="704" width="1020" height="44" fill="{C["black"]}" {L}/>'
    # control panel
    s+=f'<path d="M22 746H1058L1072 948H8z" fill="{C["panel"]}" {L}/><path d="M14 930H1070L1072 950H8z" fill="{C["paneld"]}"/>'
    s+=f'<rect x="70" y="758" width="420" height="174" rx="14" fill="{C["bezel"]}" {L}/>'
    for r in range(3):
        for c in range(4):
            x=520+c*60;y=768+r*54
            s+=f'<rect x="{x}" y="{y+5}" width="48" height="40" rx="8" fill="{C["black"]}"/><rect x="{x}" y="{y}" width="48" height="40" rx="8" fill="{C["key"]}" stroke="{o}" stroke-width="4"/>'
            n='123*4567890#'
            n=['1','2','3','C','4','5','6','*','7','8','9','0'][r*4+c]
            s+=f'<text x="{x+24}" y="{y+30}" font-family="Arial" font-weight="700" font-size="27" text-anchor="middle" fill="{o}">{n}</text>'
    s+=f'<circle cx="878" cy="846" r="84" fill="{C["bezel"]}" {L}/><circle cx="878" cy="846" r="70" fill="{C["key"]}" stroke="{o}" stroke-width="4"/>'
    s+=f'<circle cx="1002" cy="800" r="13" fill="{C["red"]}" stroke="{o}" stroke-width="4"/><rect x="984" y="838" width="38" height="66" rx="8" fill="{C["key"]}" stroke="{o}" stroke-width="4"/>'
    # front
    s+=f'<path d="M12 950H1068V1720H12z" fill="{C["body"]}" {L}/><path d="M1000 950h68V1720h-68z" fill="{C["bodyd"]}"/><path d="M12 950h1056v14H12z" fill="{C["bodyd"]}"/>'
    s+='<path d="'+''.join(f'M{640+k*24} 1000v64' for k in range(12))+f'" stroke="{o}" stroke-width="10" stroke-linecap="round"/>'
    # slot
    s+=f'<rect x="130" y="1108" width="820" height="66" rx="14" fill="{C["bodyd"]}" {L}/><rect x="160" y="1124" width="760" height="34" rx="6" fill="{C["black"]}"/>'
    # paper drawers
    for y in (1230,1420,1600):
        s+=f'<rect x="60" y="{y}" width="900" height="{165 if y<1600 else 110}" rx="10" fill="{C["lid"]}" {L}/><rect x="380" y="{y+36}" width="260" height="42" rx="20" fill="{C["black"]}"/><rect x="390" y="{y+60}" width="240" height="16" rx="8" fill="{C["metal"]}"/><rect x="880" y="{y+30}" width="26" height="90" fill="{C["black"]}"/><rect x="884" y="{y+(60 if y<1400 else 90)}" width="18" height="{56 if y<1400 else 26}" fill="{C["pad"]}"/>'
    s+=f'<path d="M12 1700h1056v24H12z" fill="{C["black"]}"/><circle cx="110" cy="1748" r="30" fill="{C["black"]}"/><circle cx="960" cy="1748" r="30" fill="{C["black"]}"/>'
    return s
def lid(C,t):
    L=LL.format(o=C['o'])
    s=f'<path d="M118 486H962L1046 640H34z" fill="{C["lid"]}" {L}/>'
    s+=f'<path d="M150 512H930M96 606h888" stroke="{C["lidd"]}" stroke-width="4"/>'
    s+=f'<path d="M700 486l84 154h90l-68 -154z" fill="{C["lidf"]}"/><path d="M118 486H962L1046 640H34z" fill="none" {L}/>'
    s+=f'<path d="M200 470h90v20h-90zM790 470h90v20h-90z" fill="{C["black"]}"/>'
    s+=f'<path d="M34 640H1046V684q0 22 -22 22H56q-22 0 -22 -22z" fill="{C["lidf"]}" {L}/><path d="M390 662h300v16q0 16 -16 16H406q-16 0 -16 -16z" fill="{C["black"]}"/>'
    return s
def lidopen(C,t):
    L=LL.format(o=C['o'])
    s=f'<path d="M60 150H1020L984 506H96z" fill="{C["lidf"]}" {L}/><path d="M104 176H976L950 484H130z" fill="{C["pad"]}" {L}/>'
    s+=f'<path d="M200 484h90v30h-90zM790 484h90v30h-90z" fill="{C["black"]}"/><path d="M130 470H950" stroke="{C["lidd"]}" stroke-width="4"/>'
    return s
def point(C,t): # index finger up, back of the hand to us; 700x1200
    o=f'stroke="{C["o"]}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';k=C['skin'];d=C['skind']
    s=f'<path d="M206 640C190 780 214 860 214 940H500C500 860 540 790 530 640z" fill="{k}" {o}/>'
    s+=f'<path d="M190 902h336l60 320H130z" fill="{C["shirt"]}" {o}/><rect x="176" y="884" width="366" height="86" rx="20" fill="{C["shirtd"]}" {o}/><circle cx="480" cy="928" r="13" fill="{C["pad"]}" stroke="{C["o"]}" stroke-width="5"/>'
    s+=f'<path d="M196 470V86C196 22 296 22 296 86V430L516 440C552 520 548 640 524 706C480 770 270 770 216 706C176 640 184 560 196 470z" fill="{k}" {o}/>'
    s+=f'<path d="M486 470C540 540 536 640 512 700C480 740 420 752 372 752C450 700 480 600 486 470z" fill="{d}"/>'
    for i,(x,y,w,h) in enumerate([(294,376,84,150),(372,392,82,146),(448,416,74,130)]):
        s+=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="38" fill="{k}" {o}/><path d="M{x+20} {y+h-50}h{w-40}" stroke="{C["o"]}" stroke-width="5" stroke-linecap="round"/>'
    s+=f'<path d="M212 98C212 48 280 48 280 98V122C280 140 212 140 212 122z" fill="{C["nail"]}" stroke="{C["o"]}" stroke-width="6"/><path d="M212 262q34 14 68 0M214 282q32 12 64 0" fill="none" stroke="{C["o"]}" stroke-width="5" stroke-linecap="round"/>'
    s+=f'<path d="M206 706C120 660 96 570 122 500C138 460 190 470 192 510C196 560 236 590 330 584C380 582 384 640 340 652C290 664 250 700 206 706z" fill="{k}" {o}/>'
    return s
def grip(C,t): # fist closing on paper, coming from the right; 1200x620
    o=f'stroke="{C["o"]}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';k=C['skin'];d=C['skind']
    s=f'<path d="M560 130L1220 190V500L560 470z" fill="{k}" {o}/><path d="M760 100L1220 130V560L760 520z" fill="{C["shirt"]}" {o}/><path d="M730 92l96 6V530l-96 -8z" fill="{C["shirtd"]}" {o}/>'
    s+=f'<path d="M230 110C330 40 520 50 620 140V470C520 560 330 560 230 500z" fill="{k}" {o}/><path d="M300 520C420 556 540 530 616 466V400C540 480 420 510 300 520z" fill="{d}"/>'
    for i,(x,y,w,h) in enumerate([(66,150,270,98),(40,240,290,98),(56,330,274,94),(96,416,232,82)]):
        s+=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="46" fill="{k}" {o}/><path d="M{x+16} {y+h*.3}q-6 {h*.2} 0 {h*.4}h40q10 -{h*.2} 0 -{h*.4}z" fill="{C["nail"]}" stroke="{C["o"]}" stroke-width="5"/><path d="M{x+w-70} {y+24}q12 {h/2-20} 0 {h-46}" fill="none" stroke="{C["o"]}" stroke-width="5"/>'
    s+=f'<path d="M430 96C340 40 220 30 150 60C104 82 116 142 170 142C240 140 300 160 350 206" fill="{k}" {o}/>'
    return s
def shot(name,svg,w,h):
    p=T+name+'.html';open(p,'w',encoding='utf8').write(f'<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="display:block">{svg}</svg>')
    subprocess.run([CH,'--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--force-device-scale-factor=2',f'--window-size={max(w,520)},{h}',f'--screenshot={T}{name}.png','file:///'+p.replace('\\','/')],check=True,capture_output=True,timeout=90)
    return Image.open(T+name+'.png').convert('RGBA').crop((0,0,w*2,h*2))
def half(g,cell=17.,ang=45,noise=.03,seed=1,lo=.10,hi=.90):
    """grey float array at 2x -> 1-bit toner (still at 2x)"""
    h,w=g.shape;y,x=np.mgrid[0:h,0:w].astype(np.float32);a=math.radians(ang)
    u=(x*math.cos(a)+y*math.sin(a))*math.pi/cell*1.0;v=(-x*math.sin(a)+y*math.cos(a))*math.pi/cell
    scr=.5+.25*(np.cos(2*u)+np.cos(2*v))
    n=np.random.default_rng(seed).normal(0,1,(h//3+1,w//3+1)).repeat(3,0).repeat(3,1)[:h,:w]*noise
    q=g+n
    out=np.where(q<lo,0.,np.where(q>hi,1.,(q>scr*.94+.03).astype(float)))
    return out.astype(np.float32)
def toner(im,**k):
    a=np.asarray(im).astype(np.float32)/255;al=a[...,3];g=(a[...,:3]*[.3,.59,.11]).sum(2)
    b=half(g,**k);z=Image.merge('LA',[Image.fromarray((b*255).astype('u1')),Image.fromarray(((al>.5)*255).astype('u1'))])
    return z.resize((im.width//2,im.height//2),Image.LANCZOS)
def specks(b,rng,n,smax=3):
    im=Image.fromarray((b*255).astype('u1'));d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y=rng.integers(0,im.width),rng.integers(0,im.height);r=rng.exponential(smax*.5)+.7;d.ellipse([x-r,y-r,x+r*1.3,y+r],fill=0 if rng.random()<.8 else 255)
    return np.asarray(im).astype(np.float32)/255
if only in('all','set'):
    for n,f,w,h in [('bg',bg,1080,1920),('body',body,1080,1920),('lid',lid,1080,760),('lidopen',lidopen,1080,540),('point',point,700,1200),('grip',grip,1200,620)]:
        c=shot(n+'-c',f(pal(0),0),w,h);c.resize((w,h),Image.LANCZOS).save(A+n+'-c.png')
        toner(shot(n+'-t',f(pal(1),1),w,h)).save(A+n+'-t.png');print(n)
    # dust and copy-glass dirt, white is transparent
    rng=np.random.default_rng(4);z=np.ones((2100,1200),np.float32);z=specks(z,rng,360,2.4)
    im=Image.fromarray(((1-z)*255).astype('u1'));d=ImageDraw.Draw(im)
    for _ in range(9):
        x,y=rng.integers(0,1200),rng.integers(0,2100);p=[(x,y)]
        for k in range(6): x+=rng.integers(-16,18);y+=rng.integers(4,18);p.append((int(x),int(y)))
        d.line(p,fill=255,width=2)
    Image.merge('LA',[Image.new('L',im.size,0),im]).save(A+'dust.png')
if only in('all','cv'):
    src=Image.open(K+'cv/copier-same.png').convert('RGB');src.resize((740,1047),Image.LANCZOS).convert('P',palette=1,colors=96).save(A+'same-c.png')
    for n in('vente','stock','admin'):
        Image.open(K+f'cv/copier-{n}.png').convert('RGB').resize((1300,1839),Image.LANCZOS).save(A+n+'.png',optimize=True)
    W,Hh=1480,2093
    g=np.asarray(src.convert('L').resize((W,Hh),Image.LANCZOS)).astype(np.float32)/255
    g=np.clip((g-.12)/.8,0,1)
    rng=np.random.default_rng(3);cur=g.copy()
    G=10
    for k in range(G):
        # each generation is a copy of the one before: blur, drift, threshold, dirt
        ang=rng.uniform(-.35,.35)*(1+k*.15)
        z=nd.rotate(cur,ang,reshape=False,order=1,cval=1.);z=nd.gaussian_filter(z,1.0+k*.17)
        z=nd.shift(z,(rng.uniform(-3,3),rng.uniform(-3,3)),order=1,cval=1.)
        if k==0: b=half(z,cell=13,noise=.05,seed=k,lo=.36,hi=.88)
        else:
            low=nd.zoom(rng.normal(0,1,(9,7)),(Hh/9,W/7),order=1)[:Hh,:W]
            fine=rng.normal(0,1,(Hh//2+1,W//2+1)).repeat(2,0).repeat(2,1)[:Hh,:W]
            thr=.56-(.012*k)+low*.018*k+fine*(.03+.022*k)
            b=(z>thr).astype(np.float32)
            for _ in range(k//2): # white drum streaks
                x=int(rng.integers(60,W-60));b[:,x:x+int(rng.integers(3,12))]=np.maximum(b[:,x:x+1]*0+1,0)
        b=specks(b,rng,30+k*26,2.4+k*.25)
        cur=b*1.0
        out=b.copy()
        e=8+k*3;sl=np.linspace(0,rng.uniform(-14,26),Hh) # dark band where the sheet sat badly on the glass
        xx=np.arange(W)[None,:];band=(xx>W-e-np.clip(sl,0,99)[:,None]-rng.normal(0,1.2,Hh)[:,None]);out[band]=0
        out[:5]=0;out[-5:]=0;out[:,:5]=0;out[:,-5:]=0
        Image.fromarray((out*255).astype('u1')).resize((740,1047),Image.LANCZOS).save(A+f'same-g{k}.png',optimize=True)
        if k==4: mid=out
    # nearly no ink left
    f=np.where(rng.random((Hh//3+1,W//3+1)).repeat(3,0).repeat(3,1)[:Hh,:W]<.62,1,cur);f[:5]=0;f[-5:]=0;f[:,:5]=0;f[:,-5:]=0
    Image.fromarray((f*255).astype('u1')).resize((740,1047),Image.LANCZOS).save(A+'same-faded.png',optimize=True)
    # the jammed sheet: facets, each shifted, tilted and shaded, folded like an accordion
    base=np.asarray(Image.open(A+'same-g2.png').convert('L').resize((1480,2093))).astype(np.float32)/255
    from scipy.spatial import Delaunay
    cw,chh=1480,1100;y,x=np.mgrid[0:chh,0:cw]
    gx,gy=np.meshgrid(np.linspace(-120,cw+120,9),np.linspace(-120,chh+120,10));gx=gx+(np.arange(10)%2)[:,None]*80
    pts=np.c_[(gx+rng.uniform(-75,75,gx.shape)).ravel(),(gy+rng.uniform(-48,48,gy.shape)).ravel()]
    D=Delaunay(pts);ix=D.find_simplex(np.c_[x.ravel(),y.ravel()]).reshape(chh,cw)
    z=(np.arange(10)%2)[:,None]*.62+rng.uniform(-.75,.75,gx.shape);z=z.ravel()      # valley / ridge rows = accordion
    P=np.c_[pts,z*170];t=P[D.simplices];n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n*=np.sign(n[:,2:]);n/=np.linalg.norm(n,axis=1)[:,None]
    sh=np.clip(.74+.8*(n@np.array([-.6,-.6,.5])-.35),.2,1.2)
    k=len(sh);dx=rng.uniform(-40,40,k);dy=rng.uniform(-34,34,k);sk=rng.uniform(-.22,.22,k);cx=t[:,:,0].mean(1);cy=t[:,:,1].mean(1)
    X=np.clip(x+dx[ix]+sk[ix]*(y-cy[ix]),20,1440).astype(int);Y=np.clip(y*1.25+dy[ix]+50+sk[ix]*(x-cx[ix])*.6,20,2070).astype(int)
    c=base[Y,X]*np.clip(sh[ix],0,1)
    poly=[(60,120),(210,60),(390,96),(560,40),(760,88),(900,50),(1130,100),(1290,56),(1420,150),(1370,300),(1440,420),(1385,560),(1430,700),(1340,800),(1390,930),(1240,1010),(1080,965),(930,1050),(760,985),(600,1040),(420,970),(260,1030),(110,960),(140,820),(50,700),(120,560),(40,430),(110,300)]
    M=Image.new('L',(cw,chh),0);ImageDraw.Draw(M).polygon(poly,fill=1);m=np.asarray(M)>0;er=nd.binary_erosion(m,iterations=8);c[m&~er]=0
    b=half(c.astype(np.float32),cell=13,noise=.03,lo=.12,hi=.8)
    Image.merge('LA',[Image.fromarray((b*255).astype('u1')),Image.fromarray((m*255).astype('u1'))]).resize((740,550),Image.LANCZOS).save(A+'crumple.png')
    ph=Image.open(K+'app/yassine-job.png').convert('RGB');ph.resize((620,1342),Image.LANCZOS).save(A+'job-c.png',optimize=True)
    p=np.asarray(ph.convert('L').resize((1240,2684),Image.LANCZOS)).astype(np.float32)/255;p=np.where(p>.93,1,p)
    b=specks(half(p,cell=12,noise=.03,lo=.45,hi=.9),rng,120,2.5);Image.fromarray((b*255).astype('u1')).resize((620,1342),Image.LANCZOS).save(A+'job-t.png',optimize=True)
