# python tools/sheet.py out.png  idx,idx : side-by-side of the latest snapshots
import sys,glob,os
from PIL import Image
d=max(glob.glob('.hyperframes/artifacts/snapshots/*'),key=os.path.getmtime)
f=sorted(glob.glob(d+'/frame-*.png')); ids=[int(i) for i in sys.argv[2].split(',')]
im=[Image.open(f[i]).convert('RGB').resize((540,960),Image.LANCZOS) for i in ids]
o=Image.new('RGB',(546*len(im),960)); [o.paste(m,(546*k,0)) for k,m in enumerate(im)]; o.save(sys.argv[1])
