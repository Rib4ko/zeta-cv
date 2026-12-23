from label import *
X0,Y0,X1,Y1,R=20,130,1060,1730,196  # outer tin
W,H=1080,1920
def plates(name,svg):
    jobs=[]
    for k in C: jobs.append((f'{name}-{k}',svg.replace('STYLE',';'.join(f'--{c}:{"#fff" if c==k else "#000"}' for c in C)).replace('BG','#fff' if k=='c' else '#000'),W,H))
    return {k:im[...,0] for k,im in zip(C,raster(jobs))}
def lid(name,svg,emb,seed,plaque=None):
    rng=np.random.default_rng(seed); pl=plates(name,svg)
    x0,y0,x1,y1,r=P0; sd=rrect(H,W,x0,y0,x1,y1,r)
    # each ink a little out of register, uneven in density, with pinholes
    off={'b':(1.1,-.8),'o':(-2.6,2.9),'g':(3.1,1.9)}; paper=hexc(C['c']); col=np.ones((H,W,3),np.float32)*paper
    fine=rng.standard_normal((H,W)).astype(np.float32); mott=noise(H,W,5,rng); big=noise(H,W,130,rng)
    for k in('g','o','b'):
        p=nd.shift(pl[k],off[k][::-1],order=1); p=np.clip(p*(1.02-.035*np.abs(mott)-.03*big)+.03*fine*p,0,1)
        p*=1-.85*(nd.gaussian_filter(rng.random((H,W)).astype(np.float32),.8)>.80)
        ink=hexc(C[k])/paper; col*=1-p[...,None]*(1-ink)
    # height: stepped panel, beads pressed round the edge, raised letters, dents, the odd scratch
    h=np.zeros((H,W),np.float32)
    h+=5*np.clip((-sd-2)/9,0,1)                       # step up to the panel
    for dd,a,w in((58,3.2,7),(74,-2.2,5)): h+=a*np.exp(-((-sd-dd)/w)**2)
    if emb:
        m=raster([(name+'-emb',f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" style="--c:#fff;background:#000">{emb}</svg>',W,H)])[0][...,0]; h+=2.6*nd.gaussian_filter(m,2.2)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    for x,y,a,sx,sy,t in DENTS[name]:
        c,s=math.cos(t),math.sin(t); u=(xx-x)*c+(yy-y)*s; v=-(xx-x)*s+(yy-y)*c; h-=a*np.exp(-(u/sx)**2-(v/sy)**2)
    h+=noise(H,W,170,rng,2.6)+noise(H,W,40,rng,.16)
    scr=np.zeros((H,W),np.uint8); import cv2
    for pts in SCR[name]: cv2.polylines(scr,[np.array(pts,np.int32)],False,255,1,cv2.LINE_AA)
    scr=scr.astype(np.float32)/255
    if plaque is not None:
        m,letters=plaque; bare=m
    else: bare=np.zeros((H,W),np.float32); letters=bare
    h-=1.6*nd.gaussian_filter(bare,2); h+=2.4*nd.gaussian_filter(letters,1.1)
    n=normals(h); lam=np.clip((n*L).sum(2)/L[2],0,2); spec=np.clip((n*HV).sum(2),0,1)
    out=col*(.18+.82*lam)[...,None]
    out+= (np.exp(-((spec-1)/.012)**2)*0 + np.clip(lam-1.10,0,1)*.9)[...,None]  # hard edge highlight
    sheen=np.exp(-(((xx*.62+yy*.38)-520)/95)**2)*.10+np.exp(-(((xx*.62+yy*.38)-690)/22)**2)*.07+np.exp(-(((xx*.62+yy*.38)-1040)/160)**2)*.05
    out+=sheen[...,None]*np.array([1,.98,.92],np.float32)
    mt=metal(n,rng); k=np.clip(bare+scr*.8,0,1)[...,None]; out=out*(1-k)+(mt*.93)*k
    out*=(1-.45*np.clip(nd.gaussian_filter(letters,2.6)*1.6-letters,0,1))[...,None]; out+=(.30*letters)[...,None]
    a=cov(sd+1); np.save(os.path.join(TMP,name+'-lid.npy'),np.dstack([out,a]).astype(np.float32)); save(f'{name}.webp',out,a)
    return out,a
DENTS={'lid1':[(800,1010,7,60,34,.5),(236,700,5,44,70,.2),(610,1560,5,80,26,-.2),(905,420,4,30,52,.4)],'lid2':[(250,1010,6,54,30,-.5),(850,640,5,40,66,.2),(420,1590,5,80,26,.2)]}
SCR={'lid1':[[(700,1120),(760,1090),(842,1068),(900,1062)],[(712,1131),(770,1101),(812,1087)],[(170,560),(182,640),(188,690)],[(420,1650),(520,1642)]],'lid2':[[(170,1060),(240,1030),(330,1018)],[(880,820),(900,900)]]}
def rim():
    """body seen from above: rolled rim, inner wall, oil. Two pictures: 'rim' (goes over the fish) and 'inside' (under them)."""
    rng=np.random.default_rng(5); sd=rrect(H,W,X0,Y0,X1,Y1,R); u=-sd  # depth from the outer edge
    wob=noise(H,W,90,rng,1.1); uu=u+wob
    hm=np.where(uu<40,17*np.sqrt(np.clip(1-((uu-20)/20.5)**2,0,1)),0).astype(np.float32); hm=nd.gaussian_filter(hm,1.1)
    hm-=1.4*np.exp(-((uu-33)/2.2)**2)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    for x,y,a,s in((1042,900,6,34),(34,1290,5,26),(700,1716,5,30),(300,146,4,30)): hm-=a*np.exp(-((xx-x)**2+(yy-y)**2)/s**2)
    m=metal(normals(hm),rng)*1.12
    crisp=np.exp(-((uu-13)/1.7)**2)*np.clip((-(xx-540)/520*.5-(yy-930)/800*.62)+.15,0,1)+np.exp(-((uu-27)/1.3)**2)*np.clip(((xx-540)/520*.5+(yy-930)/800*.62),0,1)*.7
    m+=np.clip(crisp*1.5,0,1)[...,None]*(.75+.25*(noise(H,W,120,rng)>-.6))[...,None]; m*=(1-.55*np.clip((u-34)/8,0,1))[...,None]
    a=cov(sd)*np.clip(41-u,0,1); save('rim.webp',m,a,95)
    # inside: gold lacquer wall then oil
    n=normals(nd.gaussian_filter(np.clip(u-38,0,26)*-1.3,1.5)); wall=metal(n,rng,(.93,.74,.40))*.8
    oil=np.ones((H,W,3),np.float32)*hexc('#8A6420'); oil+=(noise(H,W,60,rng,.05)+np.exp(-((noise(H,W,80,rng))/.05)**2)*.05)[...,None]*np.array([1,.85,.45],np.float32)
    k=np.clip((u-62)/6,0,1)[...,None]; ins=wall*(1-k)+oil*k
    sh=nd.shift(np.clip((38-u)/6,0,1),(26,20),order=1,mode='nearest'); ins*=(1-.5*nd.gaussian_filter(sh,2))[...,None]
    save('inside.webp',ins,cov(sd+30))
def plaque():
    w=outline('À envoyer avant la date limite')[1]*41
    s=f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" style="background:#000">'
    a,b=raster([('plq',s+'<rect x="196" y="1432" width="688" height="66" rx="12" fill="#fff"/></svg>',W,H),('plq-t',s+f'<path fill="#fff" d="{text("À envoyer avant la date limite",44,540,1480,max_w=650)}"/></svg>',W,H)])
    return a[...,0],b[...,0]
if __name__=='__main__':
    import sys; which=sys.argv[1:] or ['1','2','rim']
    if '1' in which: s,e=label1(); lid('lid1',s,e,1)
    if '2' in which: s,e=label2(); lid('lid2',s,e,2,plaque())
    if 'rim' in which: rim()
    # proof sheet
    for nme in('lid1','lid2'):
        f=os.path.join(OUT,nme+'.webp')
        if os.path.exists(f):
            bg=Image.new('RGBA',(W,H),'#7FA6D8')
            for g in('inside.webp',nme+'.webp','rim.webp'): bg.alpha_composite(Image.open(os.path.join(OUT,g)).convert('RGBA'))
            bg.convert('RGB').save(os.path.join(TMP,nme+'-proof.png'))
