import sys,cv2; from bvh import *
rows=[]
for a in sys.argv[2:]:
    nm,s0,s1=(a.split(':')+['',''])[:3]; N,par,G,X,D=load(nm); f0=int(s0 or 1); f1=int(s1 or len(X)-1); X=X; W,H=1900,170; im=np.full((H,W,3),255,np.uint8); K=19; hs=X[0][:,1].max()-X[0][:,1].min(); s=120/hs; g=X[1:,:,1].min()
    for q in range(K):
        f=int(f0+(f1-f0)*q/(K-1)); P=X[f]; a0=G[f][0]; th=.6; r=np.array([np.cos(th),0,-np.sin(th)]); c=P[0]*[1,0,1]; u=np.c_[(P-c)@r*s+50+q*100,H-22-(P[:,1]-g)*s]
        for j,p in enumerate(par):
            if p>=0: col=(200,60,30) if 'Left' in N[j] or N[j][0]=='L' and 'Low' not in N[j] else (30,60,200) if 'Right' in N[j] or N[j][0]=='R' else (0,0,0); cv2.line(im,tuple(u[p].astype(int)),tuple(u[j].astype(int)),col,2,cv2.LINE_AA)
        cv2.putText(im,f'{f}',(30+q*100,H-3),0,.4,(0,0,0),1)
    d=np.linalg.norm(X[f1][0,[0,2]]-X[f0][0,[0,2]])/hs; cv2.putText(im,f'{nm} {len(X)/120:.1f}s dist {d:.1f}',(4,14),0,.5,(0,120,0),1); rows.append(im)
cv2.imwrite(sys.argv[1],np.vstack(rows))
