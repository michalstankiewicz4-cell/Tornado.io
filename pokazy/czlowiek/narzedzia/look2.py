import sys; from look import *
A_=np.load('/tmp/anim.npy',allow_pickle=True).item(); rows=[]
for t in sys.argv[2:]:
    k,az=t.split(':'); R=A_[k]; r=[]
    for j in range(9): i=int(j*(len(R['q'])-1)/8); g,P=fk(R['q'][i],R['hip'][i]); X=lbs(V,W,g,P); im=draw(X,float(az),200,300,None,13.5); cv2.putText(im,f'{k} {i} {R["hip"][i].round(1)}',(2,11),0,.33,0,1); r.append(im)
    rows.append(np.hstack(r))
cv2.imwrite(sys.argv[1],np.vstack(rows))
