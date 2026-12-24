import sys,cv2; from rig import *
b=F[G=='body']; vi=np.unique(b); 
def draw(X,az,w=230,h=330,c=None,s=15.):
    r=np.array([np.cos(az),0,-np.sin(az)]); d=np.array([np.sin(az),0,np.cos(az)]); c=X[vi].mean(0) if c is None else c; u=(X-c)@r*s+w/2; v=h-14-(X[:,1]-GY)*s; z=X@d; q=X[b]; n=un(np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1])+1e-12); o=np.argsort(z[b].mean(1)); im=np.full((h,w),245,np.uint8); l=n@un(r*-.4+d*.7+np.array([0,.6,0])); P=np.stack([u,v],-1)
    cv2.line(im,(0,h-14),(w,h-14),150,1)
    for i in o:
        if n[i]@d<=0: continue
        cv2.fillConvexPoly(im,np.round(P[b[i]]*8).astype(np.int32),int(60+170*max(0,l[i])),cv2.LINE_8,3)
    return im
if __name__=='__main__':
    rows=[]
    for a in sys.argv[2:]:
        t=a.split(':'); R=retarget(t[0],int(t[1]),int(t[2]),float(t[3]) if len(t)>3 else 0.); K=8; r=[]
        for k in range(K): i=int(k*(R['n']-1)/(K-1)); g,P=fk(R['q'][i],R['hip'][i]); X=lbs(V,W,g,P); im=draw(X,float(t[4]) if len(t)>4 else .6); cv2.putText(im,f'{t[0]} {int(t[1])+i*4}',(4,12),0,.4,0,1); r.append(im)
        rows.append(np.hstack(r))
    cv2.imwrite(sys.argv[1],np.vstack(rows))
