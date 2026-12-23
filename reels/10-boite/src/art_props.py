from lib import *
import base64, io, sys
which=sys.argv[1:] or 'cloth fish fork ring roll hand food strip stamp'.split()
SV='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
def svg(w,h,b): return SV.format(w=w,h=h)+b+'</svg>'
def alpha(mask,w,h): return raster([('m',svg(w,h,mask),w,h)])[0][...,3]
def over(top,ta,bot,ba):
    a=ta+ba*(1-ta); return np.where(a[...,None]>0,(top*ta[...,None]+bot*(ba*(1-ta))[...,None])/np.maximum(a,1e-4)[...,None],0),a
def halo(rgb,a,col,off=(6,8),s=1.2,k=.42,s2=7,k2=.35):
    sh=np.maximum(nd.gaussian_filter(nd.shift(a,off[::-1],order=1),s)*k,nd.gaussian_filter(a,s2)*k2); return over(rgb,a,np.ones_like(rgb)*hexc(col),sh)
def solid(m,w,h,rnd,tint,seed,k=1.0):
    """turn a silhouette into bent sheet metal: height from the distance to its edge, worked at 3x then reduced"""
    rng=np.random.default_rng(seed); q=3
    big=raster([('m3',SV.format(w=w*q,h=h*q).replace(f'0 0 {w*q} {h*q}',f'0 0 {w} {h}')+m+'</svg>',w*q,h*q)])[0][...,3]
    dt=nd.gaussian_filter(nd.distance_transform_edt(big>.5).astype(np.float32),2.5)/q; t=np.clip(dt/rnd,0,1)
    hm=nd.gaussian_filter((rnd*k*np.sqrt(np.clip(1-(1-t)**2,0,1))).astype(np.float32),3.2)*q+noise(h*q,w*q,180,rng,1.6)
    c=metal(normals(hm),rng,tint,.02); return c.reshape(h,q,w,q,3).mean((1,3))
if 'cloth' in which:
    W,H=1080,1920; rng=np.random.default_rng(2); per=lambda s:(lambda n:n/n.std())(nd.gaussian_filter(rng.standard_normal((H,W)).astype(np.float32),s,mode='wrap'))
    y,x=np.mgrid[0:H,0:W]; wx=((x+per(40)*1.2)%120>=60); wy=((y+per(40)*1.2)%120>=60)
    w,m,dk=hexc('#F6F4EC'),hexc('#A9C3E4'),hexc('#6A93CC')
    c=np.where((wx&wy)[...,None],dk,np.where((wx|wy)[...,None],m,w)).astype(np.float32); c=nd.gaussian_filter(c,(.6,.6,0),mode='wrap')
    thread=.018*np.sin(x*math.pi*2/3)+.018*np.sin(y*math.pi*2/3); c+=thread[...,None]*.6+(per(.7)*.012)[...,None]+(per(90)*.012)[...,None]
    for pos,ax in((806,x),(960,y)): # folds of the oilcloth
        dd=ax-pos; c+=(.10*np.exp(-((dd+4)/4.)**2)-.11*np.exp(-((dd-4)/5.)**2)+.03*np.exp(-(dd/40.)**2))[...,None]
    save('cloth.webp',c,None,88)
def crop(f,x0,y0,w,h):
    im=Image.open(os.path.join(SH,'cv',f)).convert('RGB').crop((int(x0*2),int(y0*2),int((x0+w)*2),int((y0+h)*2))); a=np.asarray(im).astype(np.float32)/255
    if f=='sardine.png':
        k=np.clip(1-np.abs(a-hexc('#0B66C3')).max(2)/.25,0,1)[...,None]; a=a*(1-k)+hexc('#1E3F9E')*k
    im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)); b=io.BytesIO(); im.save(b,'PNG'); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
if 'fish' in which:
    w,h=990,216; OY=22
    BODY='M12 92L66 42L182 12L420 2L520 8L700 34L812 70L940 4L908 88L948 176L812 108L690 144L440 174L180 168L62 134Z'
    HEAD='M12 92L66 42L182 12L214 90L180 168L62 134Z'
    def fish(name,colour,flip):
        k=1.13; X0=(205-53*k) if colour else (212-53*k if not flip else 262-53*k)
        px=lambda v:v if not flip else 960-v
        tex=crop('sardine.png' if colour else 'sardine-same.png',0,40 if colour else (18 if flip else 28),794,170)
        T='transform="translate(960 0) scale(-1 1)"' if flip else ''
        c=(dict(h1='#F58A4A',h2='#E25F1C',t1='#F0702B',t2='#C9500F',belly='#FFF4DC',fin='#C99A3B',line='#122A70') if colour else dict(h1='#D5D9DC',h2='#B4BCC2',t1='#C3CACF',t2='#9BA5AD',belly='#EEF0F0',fin='#AAB3BA',line='#5C6770'))
        b=f'<defs><clipPath id="b"><path d="{BODY}" {T}/></clipPath><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="{"#9DB0E8" if colour else "#93A0AB"}"/><stop offset=".22" stop-color="{"#fff" if colour else "#CDD4D9"}"/><stop offset=".6" stop-color="{"#fff" if colour else "#DDE1E3"}"/><stop offset="1" stop-color="{"#8FA3DE" if colour else "#A4AEB6"}"/></linearGradient></defs>'
        b+=f'<g transform="translate(14 {OY})"><g {T}><path d="M392 10L470 -18L548 14Z" fill="{c["fin"]}"/><path d="M392 10L470 -18L462 8Z" fill="#000" opacity=".16"/></g>'
        b+=f'<g clip-path="url(#b)"><rect width="960" height="180" fill="{"#1E3F9E" if colour else "#fff"}"/><image href="{tex}" x="{X0}" y="0" width="{794*k}" height="{170*k}"/>'
        b+=f'<rect y="-4" width="960" height="190" fill="url(#g)" style="mix-blend-mode:multiply"/><g {T}>'
        b+=f'<path d="M180 168L440 174L690 144L812 108L700 122L440 150L196 146Z" fill="{c["belly"]}"/><path d="M196 146L440 150L700 122L812 108" stroke="{c["line"]}" stroke-width="2" opacity=".7" fill="none"/>'
        b+=f'<path d="{HEAD}" fill="{c["h1"]}"/><path d="M12 92L214 90L180 168L62 134Z" fill="{c["h2"]}"/><path d="M182 12L214 90L180 168" stroke="{c["line"]}" stroke-width="3" fill="none"/><path d="M190 14L224 90L190 168" stroke="#000" stroke-width="9" opacity=".17" fill="none"/>'
        b+=f'<path d="M14 95L64 100" stroke="{c["line"]}" stroke-width="4"/>'
        b+=f'<path d="M812 70L940 4L908 88L800 90Z" fill="{c["t1"]}"/><path d="M800 90L908 88L948 176L812 108Z" fill="{c["t2"]}"/><path d="M800 89L908 88M832 74L926 24M832 104L930 158" stroke="{c["line"]}" stroke-width="2.5" opacity=".7"/>'
        b+=f'<path d="M262 118L372 160L282 164Z" fill="{c["fin"]}"/><path d="M262 118L372 160L318 150Z" fill="#fff" opacity=".35"/>'
        b+='</g></g></g>'
        im=raster([(name,svg(w,h,b),w,h)])[0]; rgb,a=im[...,:3],im[...,3]; rng=np.random.default_rng(7)
        # crumple, folded edge, oil
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32); X=(xx-14) if not flip else 960-(xx-14); Y=yy-OY
        n=normals(noise(h,w,34,rng,1.2)+noise(h,w,12,rng,.22)); rgb=rgb*(1+.55*((n*L).sum(2)/L[2]-1))[...,None]
        ed=a-nd.shift(a,(2.2,1.2),order=1); rgb+=np.clip(ed,0,1)[...,None]*.5; ed=a-nd.shift(a,(-2.2,-1.2),order=1); rgb-=np.clip(ed,0,1)[...,None]*.28
        cy=20+(X-420)**2*.00016; wet=np.exp(-((Y-cy-7-noise(h,w,50,rng,2.2))/3.4)**2)*np.clip((X-(190 if flip or colour else 440))/60,0,1)*np.clip(((500 if flip else 800)-X)/60,0,1)*(noise(h,w,55,rng)>-.75)
        wet=nd.gaussian_filter(wet,.7); rgb+=wet[...,None]*(.75 if not colour else .6)
        bl=np.exp(-((Y-138+(X-440)**2*.00012)/5)**2)*np.clip((X-230)/90,0,1)*np.clip((720-X)/90,0,1); rgb+=bl[...,None]*.28
        rgb,a=halo(np.clip(rgb,0,1),a,'#2A2410',(3,5),1.5,.55,6,.55); save(name+'.webp',rgb,a,93)
    fish('fish-l',0,False); fish('fish-r',0,True); fish('fish-c',1,False)
if 'fork' in which:
    w,h=330,1500
    m='<path d="M60 40C60 18 88 18 90 40L96 250C97 268 110 268 111 250L113 34C114 14 142 14 143 34L146 252C147 268 162 268 163 252L166 34C167 14 195 14 196 34L199 250C200 268 213 268 214 250L220 40C222 18 250 18 250 40L246 330C244 420 196 450 180 520L176 760C178 980 206 1180 206 1360C206 1440 184 1476 155 1476C126 1476 104 1440 104 1360C104 1180 132 980 134 760L130 520C114 450 66 420 64 330Z" fill="#fff"/>'
    a=alpha(m,w,h); c=solid(m,w,h,15,(.90,.92,.94),4,.9); yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    for r in(17,24): # beaded handle
        dt=nd.distance_transform_edt(a>.5); g=np.exp(-((dt-r)/1.6)**2)*(yy>1050); c*=(1-.5*g)[...,None]; g=np.exp(-((dt-r-3)/1.6)**2)*(yy>1050); c+=(.25*g)[...,None]
    g=np.interp((yy*.8+xx*1.3)%1500,[0,250,330,420,470,560,700,820,900,1050,1200,1500],[1.0,1.12,.82,1.2,1.32,.9,1.05,.86,1.18,.95,1.1,1.0]).astype(np.float32); c=c*nd.gaussian_filter(g,2)[...,None]
    save('fork.webp',c,a,94); save('fork-sh.webp',np.ones((h,w,3),np.float32)*hexc('#14224A'),a*.42)
if 'ring' in which:
    w,h=300,260
    m='<g transform="translate(25 14)"><path fill-rule="evenodd" d="M125 0C200 0 246 44 246 100C246 146 210 186 164 200L156 226H94L86 200C40 186 4 146 4 100C4 44 50 0 125 0ZM125 32C70 32 40 62 40 98C40 134 72 160 125 160C178 160 210 134 210 98C210 62 180 32 125 32Z" fill="#fff"/></g>'
    a=alpha(m,w,h); c=solid(m,w,h,13,(.94,.95,.96),8,1.0); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); r=np.hypot(xx-150,yy-216)
    hm=np.where(r<17,9*np.sqrt(np.clip(1-(r/17.5)**2,0,1)),0).astype(np.float32); rv=metal(normals(nd.gaussian_filter(hm,1)),np.random.default_rng(1)); k=np.clip(17-r,0,1)[...,None]; c=c*(1-k)+rv*k; c*=(1-.5*np.exp(-((r-18)/1.8)**2))[...,None]
    top=a*(yy<48) ; save('ring-top.webp',c,top,95)
    c,a=halo(np.clip(c,0,1),a,'#0B1840',(7,10),1.0,.5,3,.3); save('ring.webp',c,a,95)
if 'roll' in which:
    w,h=960,190; rng=np.random.default_rng(12); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); R=80; cy=88+nd.gaussian_filter1d(rng.standard_normal(w),60)*22
    t=np.clip((yy-cy)/R,-1,1); hm=R*np.sqrt(np.clip(1-t*t,0,1)).astype(np.float32)+noise(h,w,46,rng,1.5)*(1-t*t)+np.exp(-((xx-300-yy*.4)/8)**2)*-3+np.exp(-((xx-690+yy*.3)/7)**2)*-3
    c=metal(normals(nd.gaussian_filter(hm,1)),rng,(1.0,.86,.56)); c=c*.82+np.array([.93,.74,.38],np.float32)*.24; c*=(1-.18*np.clip((yy-cy)/R,0,1)**2)[...,None]
    for e in(0,w-1): c*=(1-.55*np.exp(-(np.abs(xx-e)/9)))[...,None]
    # the coil edge: one turn of the print shows under the lip
    lip=np.exp(-((yy-cy-R*.58)/2.2)**2); c*=(1-.7*lip)[...,None]; lip=np.exp(-((yy-cy-R*.58+4)/1.5)**2); c+=(.5*lip)[...,None]
    a=np.clip(R-np.abs(yy-cy),0,1)*np.clip(np.minimum(xx-2-2*np.abs(t),w-2-xx-2*np.abs(t)),0,1)
    c,a=halo(np.clip(c,0,1),a,'#1A1405',(4,16),3,.55,2,.2); save('roll.webp',c,a,94)
def paper(rgb,a,seed,amp=1.):
    h,w=a.shape; rng=np.random.default_rng(seed); n=normals(noise(h,w,40,rng,1.3*amp)+noise(h,w,3,rng,.08)); rgb=rgb*(1+.5*((n*L).sum(2)/L[2]-1))[...,None]
    ed=a-nd.shift(a,(2,1.4),order=1); return np.clip(rgb+np.clip(ed,0,1)[...,None]*.25,0,1)
if 'hand' in which:
    w,h=620,1000; sk,sd,dk='#DDA27B','#C2835B','#8E5636'
    b=f'''<g transform="translate(40 20)"><path d="M130 640L118 990H470L452 640Z" fill="#2C3A5E"/><path d="M130 640L118 990H200L222 640Z" fill="#22304F"/><path d="M138 590L128 676H460L446 590Z" fill="#FBF7EC"/><path d="M138 590L128 676H200L206 590Z" fill="#DCD8CC"/><circle cx="410" cy="740" r="13" fill="#C99A3B"/><circle cx="406" cy="800" r="13" fill="#C99A3B"/>
    <path d="M388 268C396 246 440 250 446 280L452 372C450 400 420 404 404 396Z" fill="{sd}"/><path d="M324 238C332 212 388 214 394 246L402 380C396 402 344 404 334 386Z" fill="{sk}"/><path d="M258 224C266 196 322 196 330 230L338 384C330 402 276 402 266 386Z" fill="{sk}"/>
    <path d="M150 340C160 300 250 296 330 312C400 316 452 330 452 372C456 450 440 530 440 612H150C146 540 128 420 150 340Z" fill="{sk}"/><path d="M300 612C330 540 420 520 446 420C450 500 440 560 440 612Z" fill="{sd}"/>
    <path d="M182 34C188 0 244 0 250 36L268 330L262 400L176 392Z" fill="{sk}"/><path d="M250 36L268 330L262 400L240 396L232 40Z" fill="{sd}"/><path d="M192 32C196 10 236 10 240 34L236 62C226 70 204 70 196 60Z" fill="#F2CDB2"/>
    <path d="M186 176C206 184 234 182 252 172M190 190C208 196 232 194 252 186" stroke="{dk}" stroke-width="4" fill="none"/>
    <path d="M156 560C96 500 70 420 92 344C104 296 142 236 170 238C200 244 196 280 178 312C164 344 172 380 208 420Z" fill="{sk}"/><path d="M178 312C164 344 172 380 208 420L196 440C150 400 146 340 162 304Z" fill="{sd}"/><path d="M148 250C164 236 186 244 184 262L172 290C156 292 142 284 140 272Z" fill="#F2CDB2"/>
    <path d="M334 250C334 300 336 340 340 384M400 262C400 310 404 350 406 392M262 240C262 300 264 340 268 386" stroke="{dk}" stroke-width="5" fill="none"/><path d="M276 300C290 308 308 308 322 300M342 304C356 312 376 312 388 304" stroke="{dk}" stroke-width="4" fill="none" opacity=".7"/></g>'''
    im=raster([('hand',svg(w,h,b),w,h)])[0]; a=im[...,3]; rgb=paper(im[...,:3],a,3); rgb,a=halo(rgb,a,'#0B1840',(16,22),1.4,.42,3,.2); save('hand.webp',rgb,a)
if 'food' in which:
    rng=np.random.default_rng(3); seg=''
    for i in range(9):
        t=i*2*math.pi/9; p=lambda r,x:(200+r*math.cos(t+x),200+r*math.sin(t+x)); q=[p(22,.0),p(132,-.27),p(146,0),p(132,.27)]
        seg+=f'<path d="M{q[0][0]:.0f} {q[0][1]:.0f}L{q[1][0]:.0f} {q[1][1]:.0f}Q{q[2][0]:.0f} {q[2][1]:.0f} {q[3][0]:.0f} {q[3][1]:.0f}Z" fill="{["#F6C73B","#F9D35A","#F3BE2C"][i%3]}" stroke="#FBE48F" stroke-width="7" stroke-linejoin="round"/>'
    lem=f'<circle cx="200" cy="200" r="176" fill="#E3A917"/><circle cx="198" cy="197" r="168" fill="#FFF3C4"/>{seg}<path d="M150 118l10 24M262 170l-14 14M150 262l16-12" stroke="#FFF9DD" stroke-width="7" stroke-linecap="round"/><path d="M236 246c10-8 22 0 20 12c-10 12-26 6-20-12Z" fill="#F4E9B8" stroke="#B98A1A" stroke-width="3"/>'
    br='<path d="M20 250C20 110 140 18 290 24C440 30 548 130 540 270C534 410 420 520 280 516C130 510 20 400 20 250Z" fill="#B9722E"/><path d="M34 246C40 120 150 36 288 40C424 46 524 140 518 262C500 380 400 470 280 472C140 470 36 370 34 246Z" fill="#DDA253"/><path d="M84 236C92 150 176 84 284 88C392 92 466 160 462 250C450 340 370 408 280 408C170 404 84 330 84 236Z" fill="#EBBE78"/>'
    for i in range(46):
        r_,t_=205*math.sqrt(rng.random()),rng.random()*6.28; x,y=280+r_*math.cos(t_),258+r_*math.sin(t_); br+=f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{rng.uniform(4,17):.0f}" ry="{rng.uniform(3,9):.0f}" transform="rotate({rng.uniform(-40,40):.0f} {x:.0f} {y:.0f})" fill="{["#C78438","#D79A4C","#A8652A"][i%3]}" opacity="{rng.uniform(.35,.8):.2f}"/>'
    ol=''.join(f'<ellipse cx="{x}" cy="{y}" rx="34" ry="27" transform="rotate({t} {x} {y})" fill="#2E2233"/><path d="M{x-18} {y-10}q10-12 24-8" stroke="#B9A6C6" stroke-width="6" stroke-linecap="round" fill="none"/>' for x,y,t in((60,60,-20),(134,92,30)))
    for n,b,w,h in(('lemon',lem,420,420),('bread',br,580,560),('olives',ol,200,150)):
        im=raster([(n,svg(w,h,b),w,h)])[0]; a=im[...,3]; rgb=paper(im[...,:3],a,5,1.6); rgb,a=halo(rgb,a,'#14305F',(12,17),1,.4,3,.12); save(n+'.webp',rgb,a)
if 'strip' in which:
    for n,w,h,seed in(('strip1',940,230,1),('strip2',960,196,2)):
        rng=np.random.default_rng(seed); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); f=lambda s,k:nd.gaussian_filter1d(rng.standard_normal(w),s)*k
        t=14+f(14,14)+f(2,3.5); b=h-26+f(1.5,1.); l=14+nd.gaussian_filter1d(rng.standard_normal(h),2)*4; r=w-26+nd.gaussian_filter1d(rng.standard_normal(h),9)*12+nd.gaussian_filter1d(rng.standard_normal(h),2)*4
        a=np.clip(yy-t,0,1)*np.clip(b-yy,0,1)*np.clip(xx-l[:,None],0,1)*np.clip(r[:,None]-xx,0,1)
        rgb=np.ones((h,w,3),np.float32)*hexc('#FFF7E4'); core=np.clip(1-np.minimum(yy-t,r[:,None]-xx)/7,0,1); rgb+=core[...,None]*.04; rgb-=(np.exp(-((np.minimum(yy-t,r[:,None]-xx)-9)/2)**2)*.07)[...,None]
        rgb=paper(rgb,a,seed,1.3); rgb,a=halo(rgb,a,'#14224A',(9,12),1,.42,3,.15); save(n+'.webp',rgb,a)
if 'stamp' in which:
    # thin hand-printed ovals; css page units x 2.645 = pixels at the push-in
    for n,wc,hc,seed in(('oval1',84.0,33,3),('oval2',84,33,8)):
        w,h=round(wc*2.645)+24,round(hc*2.645)+24; rng=np.random.default_rng(seed); rx,ry=(w-34)/2,(h-34)/2; o=[];q=[]
        ph=rng.uniform(0,6,4)
        for i in range(181):
            t=math.radians(-110+i*2.06); wob=1+.018*math.sin(2*t+ph[0])+.012*math.sin(3*t+ph[1]); th=2.6+1.5*math.sin(t+ph[2])+.5*math.sin(5*t+ph[3]); g=(i/180-.5)*5
            for l,sg in((o,1),(q,-1)): l.append((w/2+(rx*wob+sg*th+g)*math.cos(t),h/2+(ry*wob+sg*th+g)*math.sin(t)))
        a=alpha(f'<path fill="#fff" d="{d([o+q[::-1]])}"/>',w,h)
        k=np.clip(1.1-.35*np.clip(noise(h,w,22,rng)-.2,0,1),0,1)*(1-.6*(nd.gaussian_filter(rng.random((h,w)),.8)>.70)); save(n+'.webp',np.ones((h,w,3),np.float32)*hexc('#EC5A12'),a*k,96); print(n,w,h)
