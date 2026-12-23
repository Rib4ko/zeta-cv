# writes ../index.html
import os,re,random
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); rnd=random.Random(4)
logo=open(os.path.join(ROOT,'..','_shared','logo','zeta-cv-logo-white.svg'),encoding='utf8').read()
dd=re.search(r' d="([^"]+)"',logo).group(1); parts=re.findall(r'M[^M]+',dd); bars,rest=parts[:5],''.join(parts[5:])
assert all('a7 7' in b for b in bars)
def eye(i,cx,cy,cls='',lid='#C3CACF',open_=False):
    return (f'<g class="eye {cls}" transform="translate({cx} {cy})"><circle r="25" fill="#FBFBF4" stroke="#333C44" stroke-width="4"/><circle class="pup" r="11.5" cx="0" cy="3" fill="#15191D"/>'
      +('' if open_ else f'<path class="half" d="M-25 -2A25 25 0 0 1 25 -2Z" fill="{lid}" stroke="#333C44" stroke-width="4" stroke-linejoin="round"/><g class="shut"><circle r="25" fill="{lid}" stroke="#333C44" stroke-width="4"/><path d="M-21 5Q0 17 21 5" fill="none" stroke="#333C44" stroke-width="5" stroke-linecap="round"/></g>')+'</g>')
def fish(i,kind,x,y,rot,cls='fish',idn=None,**k):
    cx=14+102 if kind!='r' else 14+858
    return f'<div class="{cls}" id="{idn or f"f{i}"}" style="left:{x}px;top:{y}px"><div class="tilt" style="transform:rotate({rot:.2f}deg)"><img src="assets/fish-{kind}.webp" width="990" height="216" alt=""><svg width="990" height="216" viewBox="0 0 990 216">{eye(i,cx,22+72,**k)}</svg></div></div>'
Y=lambda i:172+i*101
rows=[]
for i in range(14):
    if i==7: rows.append(fish(0,'c',45,Y(7),-.4,idn='fishC',cls='colour',open_=True))
    rows.append(fish(i,'r' if i%2==0 else 'l',45+rnd.randint(-6,6),Y(i),rnd.uniform(-.7,.7),cls='fish'))
fishes='\n'.join(rows)
folds=[0,177,354,707,1040,1414]
panels='\n'.join(f'<div class="pan" id="p{i}" style="top:{folds[i]}px;height:{folds[i+1]-folds[i]}px"><img class="gs" src="assets/sardine-same.png" width="1000" height="1414" style="top:-{folds[i]}px" alt=""><img class="cs" src="assets/sardine.png" width="1000" height="1414" style="top:-{folds[i]}px" alt=""><i class="shade"></i><i class="crease"></i></div>' for i in range(5))
mini='';y=[0,21.5,43,64.5,86]; X=[0,47,25.5,4,0]; Wd=[88,37,37,37,88]
for i in range(5):
    x,yy,w=X[i],y[i],Wd[i]
    mini+=f'<g class="bar" id="bar{i}"><path d="{bars[i]}" fill="#FFF4DC"/></g><g class="mf" id="mf{i}"><path d="M{x} {yy+7}C{x+6} {yy-2} {x+w*.55} {yy-2} {x+w-11} {yy+5}L{x+w} {yy-1}V{yy+15}L{x+w-11} {yy+9}C{x+w*.55} {yy+16} {x+6} {yy+16} {x} {yy+7}Z" fill="#FFF4DC"/><circle cx="{x+7}" cy="{yy+5.5}" r="1.9" fill="#1E3F9E"/></g>'
snd=[]
def s(f,t,d,v,rate=None,ms=None): snd.append((f,t,d,v,rate,ms))
html=open(os.path.join(HERE,'template.html'),encoding='utf8').read()
A=[ # file, time, length, volume, rate
('seagull.mp3',.1,.39,.9,1),('tin-clack.wav',.93,.4,.35,1.35),('tin-clack.wav',2.93,.45,.5,1),('tin-peel.wav',3.03,.46,.6,1),('tin-peel.wav',3.61,.46,.6,1.12),('tin-peel.wav',4.19,.6,.6,.9),
('card-place.wav',5.45,.4,.6,1),('fork-clink.mp3',5.78,.5,.4,1),('fork-clink.mp3',6.2,.5,.4,1.15),('fork-clink.mp3',6.7,.9,.4,.8),
('page-turn.mp3',7.03,.6,.5,1.2),('card-place.wav',7.53,.4,.6,.85),('card-place.wav',7.6,.4,.5,1),('card-place.wav',7.86,.4,.55,1.1),('click-soft.mp3',10.95,.36,.5,1),
('page-turn.mp3',11.53,.5,.55,1.1),('page-turn.mp3',11.95,.5,.5,.95),('card-place.wav',12.20,.4,.5,.8),('stamp-2.wav',14.61,.5,.6,1),('stamp-2.wav',14.94,.5,.6,1.1),
('page-turn.mp3',15.70,.5,.5,1.05),('page-turn.mp3',16.05,.5,.55,1.25),('card-place.wav',16.86,.4,.65,.8),('fork-clink.mp3',17.53,.5,.4,1.2),('fork-clink.mp3',17.95,.6,.45,.95),
('tin-clack.wav',18.60,.45,.6,.9),('tin-clack.wav',19.05,.45,.4,1.15)]+[('card-place.wav',19.35+i*.1667,.3,.45,1.3+i*.05) for i in range(5)]+[('stamp.wav',20.20,.5,.5,1)]
import json
DUR={'card-place.wav':.12,'click-soft.mp3':.36,'fork-clink.mp3':1,'page-turn.mp3':1,'seagull.mp3':.39,'stamp-2.wav':.24,'stamp.wav':.28,'tin-clack.wav':.5,'tin-peel.wav':1.3}
A=[(f,t,round(min(l,DUR[f]/r),2),v,r) for f,t,l,v,r in A]
au='\n'.join(f'<audio id="s{i}" src="assets/snd/{f}" data-start="{t:.2f}" data-duration="{l}" data-volume="{v}" data-playback-rate="{r}" data-track-index="{20+i%6}"></audio>' for i,(f,t,l,v,r) in enumerate(A))
for k,v in dict(FISHES=fishes,PANELS=panels,MINI=mini,REST=rest,AUDIO=au,HERO=fish(0,'l',45,Y(13),0,idn='hero',cls='colour'),HEROC=fish(0,'c',45,0,0,idn='heroC',cls='colour',open_=True)).items(): html=html.replace('{{'+k+'}}',v)
open(os.path.join(ROOT,'index.html'),'w',encoding='utf8').write(html)
