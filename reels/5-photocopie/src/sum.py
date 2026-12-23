import json,glob,os,collections
f=max(glob.glob('.hyperframes/artifacts/checks/*.json'),key=os.path.getmtime);j=json.load(open(f,encoding='utf8'));C=collections.OrderedDict()
def w(o):
    if isinstance(o,dict):
        if o.get('severity') in('error','warning','info'):
            k=(o['severity'],o.get('code') or o.get('rule'),str(o.get('selector'))[-70:],str(o.get('message'))[:200]+str(o.get('text',''))[:40]);C.setdefault(k,[]).append(o.get('time'))
        for v in o.values(): w(v)
    elif isinstance(o,list): [w(v) for v in o]
w(j);print(f)
import sys;sys.stdout.reconfigure(encoding="utf8")
for k,v in C.items():
    if k[0]!='info': print(k,v[:4],len(v))
