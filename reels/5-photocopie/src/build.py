# Writes index.html. Every time is a beat of the 128 BPM track.
import json,os,random
H=os.path.dirname(os.path.abspath(__file__));B=60/128;b=lambda n:round(n*B,4)
END=b(47);N=' '
R=random.Random(5)
bx=json.load(open(H+'/../../_shared/cv/boxes.json',encoding='utf8'))
# ---- the pile: (beat it leaves the slot, x, y, turn, copy generation, number on the LCD)
beats=[0,1,2,3,3.5,4,4.33,4.67,5]+[5+.2*k for k in range(1,11)]
nums=[1,2,3,4,5,6,8,10,12,14,17,20,23,26,29,32,35,38,40]
rest=[(-34,250,-5),(150,330,6),(-150,300,-8),(60,215,3),(210,250,9),(-190,210,-4),(0,140,-2),(170,165,5),(-120,150,-7),(40,200,4),(230,130,7),(-210,120,-9),(20,95,2),(130,110,-4),(-90,85,5),(200,70,3),(-180,70,-3),(60,55,-5),(-20,48,2)]
sheets=[]
for i,(t,n) in enumerate(zip(beats,nums)):
    x,y,r=rest[i];sheets.append(dict(t=b(t),x=x,y=y,r=r,g=min(9,round(i*.52)),n=n))
offers=[('Conseiller de vente',['vente','conseil','caisse'],'vente'),('Gestionnaire de stock',['inventaire','réception','Excel'],'stock'),('Assistant commercial',['devis','factures','suivi client'],'admin')]
def ln(cls,txt,extra=''):
    return f'<div class="ln {cls}" {extra}><span class="tx" data-t="{txt}">{txt}</span></div>'
def world(k):
    t=k=='t';w=f'<div id="w-{k}" class="world {"toner" if t else "colour"}"><div class="cam">'
    w+=f'<img class="full" src="assets/bg-{k}.png" alt=""/>'
    if t:
        w+=ln('l1','Le même CV.')+ln('l2',f'40 fois.')+ln('l3 same','Le même CV.')+ln('l4 same','Le même CV.')+ln('l5 same faded','Le même CV.')
    w+=f'<img class="full" src="assets/body-{k}.png" alt=""/>'
    w+='<div class="slit"><i class="lamp"></i></div>'
    w+='<div class="lcd">'+''.join(f'<b class="num d{i}">{q["n"]:02d}</b>' for i,q in enumerate(sheets))+'<b class="jam">BOURRAGE<br/>PAPIER</b><b class="ok"></b></div><div class="go"><i></i></div>'
    w+='<div class="sign" data-layout-allow-occlusion><div class="sg"><span class="sa">Photocopie</span> <span class="sb">0,50 DH</span></div><div class="ar" data-layout-allow-occlusion lang="ar" dir="rtl">نسخ</div></div>'
    w+=f'<div class="lidup"><img src="assets/lidopen-{k}.png" alt=""/>'+ln('l6','Collez l’offre.')+'</div>'
    w+=f'<div class="liddown"><img src="assets/lid-{k}.png" alt=""/></div>'
    w+='<div class="chute">'
    for i,s in enumerate(sheets):
        w+=f'<div class="sh s{i}"><img src="assets/{"same-g%d"%s["g"] if t else "same-c"}.png" alt=""/></div>'
    if t: w+='<div class="sh jamflat"><img src="assets/same-g2.png" alt=""/></div>'
    if not t: 
        for i,o in enumerate(offers): w+=f'<div class="sh nw n{i}"><img src="assets/{o[2]}.png" alt=""/></div>'
    w+='</div>'
    if t:
        w+='<div class="crwrap"><div class="cr"><img src="assets/crumple.png" alt=""/></div></div>'
        for i,(ti,kw,_) in enumerate(offers):
            w+=offer(ti,kw,f'of{i}',i)
            w+=f'<div class="slap sl{i}"><img src="assets/{["same-g1","same-g5","same-faded"][i]}.png" alt=""/></div>'
        w+='<div class="gripw"><img src="assets/grip-t.png" alt=""/></div>'
    w+=f'<div class="phone"><div class="scr"><img src="assets/job-{k}.png" alt=""/></div></div>'
    w+=f'<div class="ptr"><img src="assets/point-{k}.png" alt=""/></div>'
    if not t: w+=colour_only()
    w+='</div>'
    if t: w+='<img class="dust" src="assets/dust.png" alt=""/><div class="band"></div>'
    return w+'</div>'
def offer(ti,kw,cls,i,marks=False):
    ks=', '.join(f'<span class="kw">{"<i class=mk></i>" if marks else ""}<em>{q}</em></span>' for q in kw)
    return f'<div class="offer {cls} c{i}"><u class="tape ta"></u><u class="tape tb"></u><div class="h">{ti}</div><div class="k">{ks}</div><div class="rows"><s></s><s></s></div></div>'
S=1.5
# exact words on each CV: (run text start, page y, chars before, word, total)
from PIL import ImageFont
F=ImageFont.truetype(H+'/../../_shared/fonts/Inter-Regular.ttf',100)
def mark(cv,starts,word,near=None):
    for r in bx[cv]:
        if r[0].startswith(starts) and (near is None or abs(r[2]-near)<3):
            q=r[0];p=q.rindex(word);tot=F.getlength(q)
            return (r[1]+r[3]*F.getlength(q[:p])/tot-3,r[2]-1,r[3]*F.getlength(word)/tot+6,r[4]+1)
    raise SystemExit((cv,starts,word))
M=[[mark('copier-vente','Six ans','vente'),mark('copier-vente','Six ans','conseil'),mark('copier-vente','Encaissement et','caisse')],
   [mark('copier-stock','Inventaire et','Inventaire'),mark('copier-stock','Réception et','Réception'),mark('copier-stock','Inventaire et','Excel')],
   [mark('copier-admin','Saisie','devis'),mark('copier-admin','Saisie','factures'),mark('copier-admin','Suivi des','Suivi des clients')]]
def colour_only():
    w=ln('l7','Une offre, un CV.')
    for i,(ti,kw,n) in enumerate(offers):
        ms=''.join(f'<i class="mk m{j}" style="left:{x*S:.1f}px;top:{y*S:.1f}px;width:{ww*S:.1f}px;height:{h*S:.1f}px"></i>' for j,(x,y,ww,h) in enumerate(M[i]))
        w+=f'<div class="big g{i}"><img src="assets/{n}.png" alt=""/>{ms}</div>'+offer(ti,kw,f'co{i}',i,True)
    w+='<div class="fan">'+''.join(f'<div class="f f{i}"><img src="assets/{o[2]}.png" alt=""/></div>' for i,o in enumerate(offers))+'</div>'
    return w
keys=''.join(f'<i style="left:{60+c*150}px;top:{1330+r*122}px">{["1","2","3","C","4","5","6","*","7","8","9","","*","0","C",""][r*4+c]}</i>' for r in range(4) for c in range(3))
import re
LP=re.search(r' d="([^"]+)"',open(H+'/../../_shared/logo/zeta-cv-logo.svg',encoding='utf8').read()).group(1)
# the first five subpaths are the lines of the Z, the rest is "eta CV"
BARS=re.findall(r'M[^zZ]*z',LP)[:5];LET=LP[LP.index(BARS[4])+len(BARS[4]):]
assert ''.join(BARS)+LET==LP
LOGO='<svg class="logo" viewBox="0 -1.34 516.26 102.89" role="img" aria-label="Zeta CV">'+''.join(f'<path class="lb lb{i}" d="{q}"/>' for i,q in enumerate(BARS))+f'<path class="let" d="{LET}"/></svg>'
close=f'''<div id="close"><div class="cl"><div class="lidlip"></div><div class="cslit"></div>
<div class="clcd"><div class="glassy">{LOGO}<div class="zz">Un CV adapté<br/>à chaque offre</div><div class="scan"></div></div></div>
<div class="ckeys">{keys}</div><div class="cled"></div><div class="cslider"><i></i></div>
<div class="cbez"><div class="cbtn"><span>Créer<br/>mon CV</span></div></div>
<div class="csign"><u class="tape ta"></u><u class="tape tb"></u><div class="old"><span>Photocopie</span><br/><span>0,50 DH</span></div>
<svg class="strike" viewBox="0 0 440 180"><path class="p1" pathLength="1" d="M12 58C110 40 250 66 420 38"/><path class="p2" pathLength="1" d="M20 136C130 112 260 140 400 112"/></svg><div class="new">Lien en bio</div></div>
<div class="cbody"></div><div class="cptr"><img src="assets/point-c.png" alt=""/></div></div></div>'''
# ---- sound
A=[];n=[0]
def snd(f,t,d,v,rate=1,ms=0,x=''):
    n[0]+=1;A.append(f'<audio id="a{n[0]}" src="assets/{f}" data-start="{round(t,3)}" data-duration="{round(d,3)}" data-volume="{v}" data-track-index="{20+n[0]%12}"'+(f' data-playback-rate="{rate}"' if rate!=1 else '')+(f' data-media-start="{ms}"' if ms else '')+f' {x}></audio>')
F1=1/30
snd('office-quirky.wav',0,b(17),.55)
snd('office-quirky.wav',b(24),END-b(24),.55,1,b(24),'data-fade-out="0.6"')
scan=[(0,1,1,.6),(1,1,1.1,.6),(2,1,1.25,.5),(3,1,1.4,.42),(4,1,1.7,.32),(5,2,1.5,.24)]
for t,d,r,v in scan: snd('sfx/copier-scan.wav',b(t),min(b(d),1.3/r),v,r)
for i in (0,1,2,3,5,7,9,12,15,18): snd('sfx/page-turn.mp3',sheets[i]['t']+(.2 if i<5 else .1),min(.5,.32),round(.75-.02*i,2),[1,1.12,.9,1.05][i%4])
C0=[7,11,14];C1=[8,12,15]
for i,t in enumerate(C0): snd('sfx/page-turn.mp3',b(t)+.05,.45,.55,[.95,1.1,.85][i])
for i,t in enumerate(C1): snd('sfx/heavy-clack.mp3',b(t)+.1,.7,[.85,.8,.72][i],[.62,.56,.5][i])
snd('sfx/copier-scan.wav',b(17),.5,.5,.7);snd('sfx/paper-crumple.mp3',b(17.5),1.0,.8,.9);snd('sfx/two-beeps.mp3',b(18)+F1,.43,.6)
snd('sfx/paper-crumple.mp3',b(19.5),.75,.9,1.2)
snd('sfx/heavy-clack.mp3',b(21)+.12,.8,.75,.9);snd('sfx/heavy-clack.mp3',b(23.75)+.2,.5,.5,1.35)
snd('sfx/click.mp3',b(24.5),.36,.9);snd('sfx/copier-scan.wav',b(25),b(2),.8,1.2)
NEW=[27,31,34]
for i,t in enumerate(NEW):
    snd('sfx/copier-scan.wav',b(t),.45,.4,1.0);snd('sfx/page-turn.mp3',b(t+1)+.03,.45,.75,[1,1.08,.94][i]);
    snd('sfx/heavy-clack.mp3',b(t+1)+.19,.5,.42,[.8,.86,.75][i])
for i,t in enumerate([37,37.33,37.67]): snd('sfx/page-turn.mp3',b(t)+.08,.4,.6,[1.05,1.15,.95][i])
snd('sfx/copier-scan.wav',b(39.6),1.05,.5,1.2);snd('sfx/click.mp3',b(43)+F1,.36,.9);snd('sfx/beep-short.mp3',b(43)+.1,.14,.5)
css=open(H+'/style.css',encoding='utf8').read();js=open(H+'/film.js',encoding='utf8').read()
js=js.replace('__SHEETS__',json.dumps(sheets)).replace('__END__',str(END))
html=f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
{css}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{END}" data-width="1080" data-height="1920">
<div id="stage" data-layout-allow-overflow data-layout-allow-overlap>
{world('t')}
<div id="reveal">{world('c')}</div>
<div id="beam"></div>
{close}
</div>
{chr(10).join(A)}
</div>
<script>
{js}
</script>
</body>
</html>'''
html=html.replace('<div class="ln','\n<div data-layout-allow-overlap data-layout-allow-occlusion class="ln').replace('<div class="offer','\n<div data-layout-allow-overlap class="offer').replace('<div class="sh ','\n<div class="sh ')
open(H+'/../index.html','w',encoding='utf8').write(html);print(END,len(html))
