# Moves the Chrome-rendered props into assets/, softening the people who stand near the lens.
import os; from PIL import Image, ImageFilter, ImageEnhance
A=os.path.dirname(os.path.abspath(__file__)); O=A+'/../assets/'
for n in('lamp','post','rope','radiator','pedestal'): Image.open(f'{A}/_{n}.png').save(O+n+'.png')
def soft(src,dst,w,blur,dark):
    i=Image.open(f'{A}/_{src}.png'); i=i.resize((w,int(i.height*w/i.width)),Image.LANCZOS); p=Image.new('RGBA',(i.width+80,i.height+40),(0,0,0,0)); p.paste(i,(40,40))
    b=p.convert('RGBa').filter(ImageFilter.GaussianBlur(blur)).convert('RGBA'); rgb=ImageEnhance.Brightness(b.convert('RGB')).enhance(dark); rgb.putalpha(b.getchannel('A')); rgb.save(O+dst+'.png')
soft('v1h','near-head',640,3.2,.85); soft('v1b','near-body',640,3.2,.85); soft('v6','near-left',640,5,.42)
for n in('v2','v3','v4','v5','v6'): soft(n,'crowd-'+n[1],360,1.6,.78)
soft('v3','pass-a',760,13,.55); soft('v5','pass-b',760,13,.55)
