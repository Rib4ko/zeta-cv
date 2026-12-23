#!/bin/bash
# snap.sh out.png t1,t2,...  -> snapshots tiled 7 per row
rm -rf .hyperframes/artifacts/snapshots
bash ../_shared/hf.sh snapshot --at $2 > /tmp/snap.log 2>&1
d=$(ls -d .hyperframes/artifacts/snapshots/*/ | tail -1); ls $d | wc -l
ffmpeg -v error -y -framerate 1 -pattern_type sequence -i /dev/null 2>/dev/null
python - "$d" "$1" "$2" <<'P'
import sys,glob,re
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+"/frame-*.png"),key=lambda p:int(re.search(r"frame-(\d+)",p)[1]))[:len(sys.argv[3].split(","))]
n=len(fs);c=min(n,5 if n>4 else n);w=390;h=693
im=Image.new("RGB",(c*w,((n+c-1)//c)*h))
for i,f in enumerate(fs): im.paste(Image.open(f).convert("RGB").resize((w-6,h-6),1),((i%c)*w,(i//c)*h))
im.save(sys.argv[2])
P
