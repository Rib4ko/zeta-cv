# Rubber-stamp ink: masks -> ink with squeezed rims, uneven pressure, missing patches, paper grain, double hits.
import numpy as np, json, os, sys, glob
from PIL import Image
from scipy import ndimage as nd
H=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(H,'../assets/img')
V=(0x5b,0x3a,0x8e); D=(0xc6,0x28,0x28)
def noise(rng,shape,s,aniso=1):
    h,w=shape; n=rng.standard_normal((int(h/s*2)+8,int(w/s*2*aniso)+8)); n=nd.gaussian_filter(n,1.1)
    n=np.asarray(Image.fromarray(n.astype(np.float32),'F').resize((w,h),Image.BICUBIC)); return (n-n.mean())/n.std()
# name: colour, seed, wear (0 perfect .. 1 dry), light corner (dx,dy), ghost (dx,dy,strength)
S={'m-naqsek':(D,3,.42,(.8,.5),(7,-5,.20)),'m-exa':(V,11,.35,(-.6,.4),None),'m-exb':(V,12,.56,(.9,-.2),None),'m-exc':(V,13,.22,(.3,.9),(5,4,.2)),
'm-legal':(V,21,.40,(-.7,.7),(-8,5,.18)),'m-timbre':(D,31,.34,(.8,-.6),(6,6,.22)),'m-g4a':(V,41,.40,(.7,.7),None),'m-g7':(D,42,.34,(-.8,.5),(6,-3,.2)),'m-g4b':(V,43,.22,(.2,-.9),(-6,5,.25)),
'm-revenez':(V,51,.32,(.8,.5),None),'m-demain':(D,52,.26,(-.5,.5),(4,5,.18)),
'm-bghiti':(V,61,.16,(.7,.4),None),'m-smiytek':(V,62,.18,(-.5,.5),None),'m-khdemtek':(V,63,.2,(.6,.5),None),'m-safi':(V,64,.26,(.5,.7),None),
'm-bla1':(V,71,.3,(.7,-.5),None),'m-bla2':(V,72,.36,(-.8,.3),(5,-4,.16)),'m-bla3':(V,73,.3,(.6,.6),None),
**{f'm-bar{i}':(V,81+i,.10,(.4,.2),None) for i in range(5)},'m-word':(V,86,.07,(.3,.3),None),'m-cta':(V,87,.08,(-.3,.3),None)}
only=sys.argv[1] if len(sys.argv)>1 else ''
for n,(col,seed,wear,lt,gh) in S.items():
    if only not in n: continue
    rng=np.random.default_rng(seed); im=np.asarray(Image.open(f'{H}/mask/{n}.png').convert('L'),np.float32)/255; m=1-im; pad=24; m=np.pad(m,pad); h,w=m.shape
    # rubber edges are never perfectly straight
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); dx=noise(rng,m.shape,30)*.9+noise(rng,m.shape,6)*.5; dy=noise(rng,m.shape,30)*.9+noise(rng,m.shape,6)*.5
    m=nd.map_coordinates(m,[yy+dy,xx+dx],order=1); 
    inside=nd.distance_transform_edt(m>.5); 
    rim=np.exp(-((inside-3.2)/2.6)**2)                       # ink squeezed out to the edge
    core=np.clip((inside-5)/16,0,1)                          # and thinner in the middle of wide areas
    tilt=(xx/w-.5)*lt[0]+(yy/h-.5)*lt[1]                      # the hand presses harder on one side
    P=1.02-wear*(.55*np.clip(tilt*1.9,-.4,1)+.36*noise(rng,m.shape,150)+.24*noise(rng,m.shape,44))
    grain=noise(rng,m.shape,3.4); mott=noise(rng,m.shape,11)
    miss=1/(1+np.exp(-(P-.47+.10*grain+.10*mott+rim*.10)*22))  # where the rubber did not touch
    dens=np.clip(.86+.10*mott*(.4+wear)+.05*grain-.13*core+.22*rim,.45,1)*np.clip(.55+.5*P,.5,1)
    if wear<=.10: dens=np.clip(.93+.05*mott+.03*grain-.05*core+.10*rim,.7,1)   # the one perfect hit
    specks=(noise(rng,m.shape,5)>3.25-wear*.5)&(m>.5)
    a=m*miss*dens*(1-.85*nd.gaussian_filter(specks.astype(np.float32),1))
    # faint halo where oil bleeds
    a=np.maximum(a,nd.gaussian_filter(m*miss,3.5)*.10)
    if gh:
        g=nd.shift(m,(gh[1]*2,gh[0]*2),order=1)*np.clip(noise(rng,m.shape,60)*.5+.45,0,1)*gh[2]*1.6*(.8+.2*grain); a=np.maximum(a,g*(1-m*.0))
    # a corner of the rubber block that also touched
    a=np.clip(a,0,1); c=np.array(col,np.float32); dark=np.clip((a-.72)/.28,0,1)[...,None]*.30
    rgb=c*(1-dark)+c*.55*dark
    o=np.dstack([np.clip(rgb,0,255),a*255]).astype(np.uint8); o=Image.fromarray(o,'RGBA').resize((w//2,h//2),Image.LANCZOS)
    o.save(f'{OUT}/{n[2:]}.webp',quality=90,method=4,alpha_quality=92)
for f in glob.glob(f'{H}/raw/*.png'):
    b=os.path.basename(f)[:-4]
    if only and only not in b: continue
    im=Image.open(f).convert('RGBA'); a=np.asarray(im,np.float32).copy(); r=np.random.default_rng(len(b))
    if b in('form','photo','ticket','counter','shutter','sill') or b.startswith(('p-','clean')): # paper tooth
        a[...,:3]=np.clip(a[...,:3]+(nd.gaussian_filter(r.standard_normal(a.shape[:2]),.8)*7)[...,None],0,255)
    Image.fromarray(a.astype(np.uint8),'RGBA').save(f'{OUT}/{b}.webp',quality=88,method=4,alpha_quality=95)
if not only:
    K=f'{H}/../../_shared'
    for s in('empty','name','filled'): Image.open(f'{K}/app/samir-form-{s}.png').convert('RGB').crop((48,684,1122,1107)).save(f'{OUT}/app-{s}.png')
    from PIL import ImageDraw
    c=Image.open(f'{OUT}/app-name.png'); ImageDraw.Draw(c).rectangle((40,318,900,400),fill=(255,255,255)); c.save(f'{OUT}/app-cleared.png') # a placeholder leaves when one types
    Image.open(f'{K}/cv/guichet.png').convert('RGB').save(f'{OUT}/cv.webp',quality=93)
