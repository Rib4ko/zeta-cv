import sys
from PIL import Image
o=sys.argv[1]; W=int(sys.argv[3]) if len(sys.argv)>3 else 1700
ims=[Image.open(o+'/'+n+'.png').convert('RGB') for n in sys.argv[2].split(',')]
x=y=h=0; pos=[]
for i in ims:
    if x+i.width>W: x=0;y+=h+8;h=0
    pos.append((x,y)); x+=i.width+8; h=max(h,i.height)
S=Image.new('RGB',(W,y+h),(90,90,90))
for i,p in zip(ims,pos): S.paste(i,p)
S.save(o+'/sheet.png')
