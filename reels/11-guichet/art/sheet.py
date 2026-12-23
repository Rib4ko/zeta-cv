import sys,glob
from PIL import Image
fs=sys.argv[2:]; c=6 if len(fs)>8 else 4; w=1980//c; h=int(w*16/9) 
S=Image.new('RGB',(c*w,-(-len(fs)//c)*h),(40,40,40))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB'); im.thumbnail((w-6,h-6)); S.paste(im,(i%c*w,i//c*h))
S.save(sys.argv[1])
