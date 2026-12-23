# bash src/sheet.sh name t1 t2 ... -> src/tmp/name.png
n=$1; shift; d="$(dirname "$0")"; rm -f $d/tmp/$n-*.png; node $d/look.mjs $d/tmp/$n "$@"
python - "$d/tmp/$n" "$@" <<'P'
import sys;from PIL import Image
o,*t=sys.argv[1:];I=[Image.open(f'{o}-{x}.png').convert('RGB').resize((486,864),Image.LANCZOS) for x in t];c=min(5,len(I));S=Image.new('RGB',(c*496,(len(I)+c-1)//c*874),'red')
for i,m in enumerate(I):S.paste(m,(i%c*496,i//c*874))
S.save(o+'.png')
P
