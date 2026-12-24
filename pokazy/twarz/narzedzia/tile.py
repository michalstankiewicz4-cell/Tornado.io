# powtarzalny kafel mikroreliefu skory (sieć drobnych bruzdek i porów)
import numpy as np,cv2
from scipy.spatial import cKDTree
n=1024; r=np.random.default_rng(4); k=34; g=np.stack(np.meshgrid(np.arange(k),np.arange(k)),-1).reshape(-1,2)
def F(k,j,seed):
    r=np.random.default_rng(seed); g=np.stack(np.meshgrid(np.arange(k),np.arange(k)),-1).reshape(-1,2); p=(g+.5+j*(r.random(g.shape)-.5))/k; q=np.vstack([p+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); t=cKDTree(q); y,x=np.mgrid[0:n,0:n]/n; d,_=t.query(np.c_[x.ravel(),y.ravel()],k=2); return d[:,0].reshape(n,n)*k,d[:,1].reshape(n,n)*k
a1,a2=F(34,.95,1); b1,b2=F(61,.95,2); c1,_=F(26,1.,3); h=1.0*np.clip((a2-a1)/.32,0,1)**.7+.55*np.clip((b2-b1)/.35,0,1)**.7-.9*np.clip(1-c1/.20,0,1)
h=cv2.GaussianBlur(np.tile(h,(3,3)),(0,0),1.1)[n:2*n,n:2*n]; gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2; gy=(np.roll(h,1,0)-np.roll(h,-1,0))/2; s=.16/np.sqrt((gx**2+gy**2).mean()); im=np.stack([np.zeros_like(h)+.5,.5-gy*s*.5,.5-gx*s*.5],-1); cv2.imwrite('/home/claude/glowa/mikro.webp',np.clip(im*255,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
