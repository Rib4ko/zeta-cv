# bash tools/shots.sh <outdir> <times> : frames + one sheet
bash ../_shared/hf.sh snapshot --no-end -o "$1/snap" --at "$2" > "$1/log.txt" 2>&1 || tail -20 "$1/log.txt"
python - "$1" <<'P'
import sys,glob,os
from PIL import Image
f=sorted(x for x in glob.glob(sys.argv[1]+'/snap/*.png') if 'contact' not in x)
n=6;w=330;h=587;S=Image.new('RGB',(n*(w+6),-(-len(f)//n)*(h+6)),(70,70,70))
for i,x in enumerate(f): S.paste(Image.open(x).convert('RGB').resize((w,h),Image.LANCZOS),((i%n)*(w+6),i//n*(h+6)))
S.save(sys.argv[1]+'/sheet.png'); print([os.path.basename(x) for x in f])
P
