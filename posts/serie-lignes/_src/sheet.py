# Contact sheet of the ten posts: python posts/serie-lignes/_src/sheet.py <out.png>
import glob, sys
from PIL import Image
fs = sorted(glob.glob('posts/serie-lignes/[01]*.png')); w, h = 480, 600
o = Image.new('RGB', (5 * (w + 12), 2 * (h + 12)), '#777')
for i, f in enumerate(fs): o.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), ((i % 5) * (w + 12), (i // 5) * (h + 12)))
o.save(sys.argv[1])
