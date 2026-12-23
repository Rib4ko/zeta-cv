# snap.sh 0,1.2,3  -> newest frames joined 3 per sheet in .hyperframes/look/
cd "$(dirname "$0")"; node build.mjs >/dev/null; bash ../_shared/hf.sh snapshot --at $1 >/dev/null 2>&1
python - <<'P'
import glob,os,shutil
from PIL import Image
d=max(glob.glob('.hyperframes/artifacts/snapshots/*'),key=os.path.getmtime)
f=sorted(glob.glob(d+'/frame-*.png'));shutil.rmtree('.hyperframes/look',True);os.makedirs('.hyperframes/look')
for i in range(0,len(f),3):
    im=[Image.open(x).convert('RGB').resize((648,1152)) for x in f[i:i+3]]
    s=Image.new('RGB',(648*len(im)+10*(len(im)-1),1152))
    for j,x in enumerate(im): s.paste(x,(j*658,0))
    s.save(f'.hyperframes/look/{i//3}.png')
print([os.path.basename(x) for x in f])
P
