import numpy as np,cv2,sys
R=int(sys.argv[2]); a=np.memmap(sys.argv[1],np.uint8,'r').reshape(-1,160//R,112//R,192//R); print(a.shape); r=[]
ter=np.fromfile('out/dymteren.f32',np.float32).reshape(112,192)
F=[int(x) for x in sys.argv[3].split(',')]
for i in F:
    v=(a[i]/255.)**2; k=1.2*R*1.2; t=np.exp(-np.cumsum(v,1)*k); L=np.exp(-np.cumsum(v[:,:,::-1],2)[:,:,::-1]*.35*R)*.8+.2; im=(v*k*t*L).sum(1); r.append(cv2.resize(np.flipud(np.clip(im,0,1)*255).astype(np.uint8),(480,400),interpolation=cv2.INTER_CUBIC))
n=len(r)//2; cv2.imwrite('out/p.jpg',np.vstack([np.hstack(r[:n]),np.hstack(r[n:])]))
