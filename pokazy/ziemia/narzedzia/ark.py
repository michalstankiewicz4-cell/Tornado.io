# sasiednie kafelki skladane w zwykle arkusze .webp (4x2, noc 4x4)
import os,re,json,glob,shutil,cv2,numpy as np
from concurrent.futures import ThreadPoolExecutor
shutil.rmtree('p',ignore_errors=True); shutil.rmtree('m',ignore_errors=True); os.makedirs('m'); G={}
for d in 'tn':
    for f in sorted(os.listdir(d)):
        z,x,y=map(int,re.findall(r'\d+',f)); w,h=(4,4) if d=='n' else (4,2); G.setdefault((f'{d}{z}_{x//w}_{y//h}'),[]).append((d,z,x,y,x%w,y%h))
S={d:cv2.imread(glob.glob(d+'/*')[0]).shape[0] for d in 'tn'}; print(S); idx={}
def one(it):
    g,L=it; s=S[L[0][0]]; x0=min(l[4] for l in L); y0=min(l[5] for l in L); W=max(l[4] for l in L)-x0+1; H=max(l[5] for l in L)-y0+1; a=np.zeros((H*s,W*s,3),np.uint8)
    for d,z,x,y,i,j in L:
        i-=x0; j-=y0; a[j*s:j*s+s,i*s:i*s+s]=cv2.imread(f'{d}/{z}_{x}_{y}.webp'); idx[f'{d}/{z}_{x}_{y}']=[g,i*s,j*s,s]
    cv2.imwrite(f'm/{g}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,88])
with ThreadPoolExecutor(3) as e: list(e.map(one,G.items()))
s=open('src/data.js').read(); i=s.index('=')+1; j=s.index(';\nconst BLOB'); d=json.loads(s[i:j]); d['pk']=idx
open('src/data.js','w').write(s[:i]+json.dumps(d,ensure_ascii=False,separators=(',',':'))+s[j:])
F=glob.glob('m/*'); print(len(F),'arkuszy',sum(map(os.path.getsize,F))/1e6,'MB; najwiekszy',max(map(os.path.getsize,F))/1e6, len(idx))
a=cv2.imread('t/4_8_3.webp').astype(int); q=idx['t/4_8_3']; b=cv2.imread(f'm/{q[0]}.webp')[q[2]:q[2]+q[3],q[1]:q[1]+q[3]].astype(int); print('sredni blad',abs(a-b).mean())
