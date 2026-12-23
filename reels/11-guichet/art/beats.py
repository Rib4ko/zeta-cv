import subprocess,numpy as np,sys
from scipy.signal import find_peaks
f=sys.argv[1]
d=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','22050','-f','f32le','-'],capture_output=True).stdout,np.float32)
h=220;n=len(d)//h
S=np.abs(np.array([np.fft.rfft(d[i*h:i*h+1024]*np.hanning(1024)) for i in range(n-5)]))
L=np.log1p(20*S);o=np.maximum(np.diff(L,axis=0),0).sum(1);o=(o-o.mean())/o.std()
p,_=find_peaks(o,height=1,distance=9)
print([(round((i+1)*h/22050,2),round(float(o[i]),1)) for i in p])
ac=np.correlate(o,o,'full')[len(o):];k=np.argsort(-ac[25:120])[:6]+26;print('period s',k*h/22050)
lv=[round(float(20*np.log10(np.sqrt((d[i*11025:(i+1)*11025]**2).mean())+1e-6))) for i in range(len(d)//11025)];print(lv)
