# snapshot the given times and tile them: bash src/look.sh out.png 0,1,2
cd "$(dirname "$0")/.."; bash ../_shared/hf.sh snapshot --at $2 >/dev/null 2>&1
python - "$1" <<'P'
import glob,os,sys
from PIL import Image
d=max(glob.glob('.hyperframes/artifacts/snapshots/*'),key=os.path.getmtime);f=sorted(glob.glob(d+'/frame-*.png'))
print([os.path.basename(x)[9:-4] for x in f]);n=(len(f)+1)//2 if len(f)>5 else len(f)
W=Image.new('RGB',(n*470,836*(2 if len(f)>5 else 1)),'#f0f')
for i,p in enumerate(f): W.paste(Image.open(p).convert('RGB').resize((464,825),1),((i%n)*470,i//n*836))
W.save(sys.argv[1])
P
