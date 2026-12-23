"""index.src.html + boxes.json -> index.html.  {{name}} = painted piece at its place in the shop; {{name@x,y}} = same piece moved; {{name#id}} = with an id."""
import json,re,pathlib
R=pathlib.Path(__file__).resolve().parent.parent; b=json.load(open(R/'tools/boxes.json'))
def f(m):
    n,_,i=m[1].partition('#'); n,_,pos=n.partition('@'); x,y,w,h=b[n]
    if pos: x,y=map(float,pos.split(','))
    return f'<img {f"""id="{i}" """ if i else ""}class="s" data-layout-ignore src="assets/art/{n}.webp" alt="" style="left:{x:g}px;top:{y:g}px;width:{w:g}px;height:{h:g}px">'
(R/'index.html').write_text(re.sub(r'\{\{([^}]+)\}\}',f,(R/'tools/index.src.html').read_text(encoding='utf8')),encoding='utf8')
