import numpy as np,cv2,json,os
rd=lambda f,s: np.fromfile('out/'+f,np.float32).reshape(s)
def ll(f,a,step,b0):   # 16 bitow w dwoch kanalach, bezstratnie
    q=np.clip(np.round((a-b0)/step),0,65535).astype(np.uint16); im=np.dstack([np.zeros_like(q,np.uint8),(q>>8).astype(np.uint8),(q&255).astype(np.uint8)]); cv2.imwrite('m/'+f,im,[cv2.IMWRITE_WEBP_QUALITY,101]); print(f,os.path.getsize('m/'+f)/1e6)
def g8(f,a,q=90): cv2.imwrite('m/'+f,(np.clip(a,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); print(f,os.path.getsize('m/'+f)/1e6)
z=rd('z.f32',(4096,4096)); W=rd('W.f32',(4096,4096)); w=rd('w2.f32',(2048,2048)); A=rd('A.f32',(4096,4096)); half=lambda a: cv2.resize(a,(2048,2048),interpolation=cv2.INTER_AREA)
ll('wys.webp',z,.08,400); ll('swiat.webp',w,1.,0)
g8('ao.webp',rd('ao.f32',(2048,2048))); 
F=np.log2(np.maximum(A,144.)/144)/22; g8('splyw.webp',cv2.GaussianBlur(F,(0,0),.7),88)
g8('piasek.webp',half(rd('dm.f32',(4096,4096))),88); s=rd('sed.f32',(4096,4096)); g8('osad.webp',half(np.clip(.5+s*.06,0,1)),85)
# poziom wody: 1024, rozciagniety poza brzeg; oraz os rzeki do kierunku nurtu
r=np.fromfile('out/riv.f32',np.float32).reshape(-1,4); r=r[(abs(r[:,0])<26)&(abs(r[:,1])<26)]
from scipy.spatial import cKDTree
n=1024; c=(np.arange(n)+.5)*.048-24.576; X,Y=np.meshgrid(c,c); P=np.stack([X.ravel(),Y.ravel()],1); d,i=cKDTree(r[:,:2]).query(P); L=np.fromfile('out/ph.f32',np.float32).reshape(4096,4096,3)[::4,::4,1]
wl=r[i,2].reshape(n,n); d=d.reshape(n,n); wl=np.where((L<.6)&((L<0)|(d>.25)),780,wl); wl=np.where((d>.45)&(L>.6),400,wl); ll('woda.webp',wl,.01,400)
t=np.gradient(r[:,:2],axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; f=t[i].reshape(n,n,2)*(L>.05)[...,None]*np.clip((.3-d)/.1,0,1)[...,None]; f=cv2.GaussianBlur(f,(0,0),1.2)
cv2.imwrite('m/nurt.webp',np.dstack([np.zeros((n,n)),f[...,1]*127+128,f[...,0]*127+128]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,101]); print('nurt',os.path.getsize('m/nurt.webp')/1e6)
# lawa
l=rd('lawa.f32',(1536,1536,5)); T,h,he,vx,vy=[l[...,k] for k in range(5)]; m=h>.25; print('lawa pokrywa',m.mean()); T=np.where(m,T,1); sp=np.hypot(vx,vy); ang=np.dstack([vx,vy])/(sp[...,None]+1e-9)
cov=cv2.GaussianBlur(np.clip(h/1.2,0,1),(0,0),.8); lsp=np.clip(np.log2(1+sp*60)/8,0,1)
from scipy.ndimage import distance_transform_edt,maximum_filter as mxf
dt=distance_transform_edt(m); wd=np.maximum(cv2.GaussianBlur(mxf(dt,23),(0,0),5),1.5); ctr=np.clip(dt/wd,0,1); lsp=cv2.GaussianBlur((ctr**.8*np.clip(1.15-.55*T,0,1)).astype(np.float32),(0,0),1.); he=(1.02-.36*np.clip(T,0,1))*(.62+.38*ctr)
# kierunek i czas rozlany na sasiedztwo
ii=distance_transform_edt(~m,return_distances=False,return_indices=True); T=T[ii[0],ii[1]]; ang=ang[ii[0],ii[1]]; ang=cv2.GaussianBlur(ang,(0,0),2.); sa=np.zeros((1536,3072,3),np.uint8); sa[:,:1536]=np.dstack([np.clip(lsp,0,1)*255,cov*255,np.clip(T,0,1)*255]); sa[:,1536:]=np.dstack([np.clip(he,0,1)*255,ang[...,1]*127+128,ang[...,0]*127+128]); cv2.imwrite('m/lawa.webp',sa,[cv2.IMWRITE_WEBP_QUALITY,101]); print('lawa',os.path.getsize('m/lawa.webp')/1e6, lsp[m].mean())
# szczyty do podpisow
from scipy.ndimage import maximum_filter
q=half(z); pk=(maximum_filter(q,161)==q)&(q>2900); ys,xs=np.nonzero(pk); o=sorted([(float(q[y,x]),(x+.5)*24-24576,(y+.5)*24-24576) for y,x in zip(ys,xs)],reverse=True)[:9]; print(json.dumps([[round(v) for v in p] for p in o]))
dd=rd('dm.f32',(4096,4096)); print('jezioro km2',((W>z)&(np.fromfile('out/ph.f32',np.float32).reshape(4096,4096,3)[...,1]<0)).sum()*144/1e6)
