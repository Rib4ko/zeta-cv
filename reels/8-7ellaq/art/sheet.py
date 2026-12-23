import sys
from PIL import Image
o,h,*n=sys.argv[1:];h=int(h);ims=[]
for x in n:
    i=Image.open(x).convert('RGBA');b=Image.new('RGBA',i.size,(90,150,150,255));b.alpha_composite(i);ims.append(b.convert('RGB').resize((int(i.width*h/i.height),h)))
W=Image.new('RGB',(sum(i.width+8 for i in ims),h));x=0
for i in ims:W.paste(i,(x,0));x+=i.width+8
W.save(o)
