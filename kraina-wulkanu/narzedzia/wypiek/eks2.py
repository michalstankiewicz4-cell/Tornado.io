import numpy as np,cv2,json,os
from scipy.spatial import cKDTree
rd=lambda f,s: np.fromfile('out/'+f,np.float32).reshape(s)
def ll(f,a,step,b0):
    q=np.clip(np.round((a-b0)/step),0,65535).astype(np.uint16); im=np.dstack([np.zeros_like(q,np.uint8),(q>>8).astype(np.uint8),(q&255).astype(np.uint8)]); cv2.imwrite('m/'+f,im,[cv2.IMWRITE_WEBP_QUALITY,101]); print(f,im.shape,os.path.getsize('m/'+f)/1e6)
def g8(f,a,q=88): cv2.imwrite('m/'+f,(np.clip(a,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); print(f,a.shape,os.path.getsize('m/'+f)/1e6)
N=4608; NR=lambda f:rd(f,(N,N))
def join(c,n): # c: 4096x4096 rdzen, n: siatka polnocna -> 8192x4096
    o=np.empty((8192,4096),np.float32); o[:4096]=c; o[3840:]=n[256:,256:256+4096]; return o
def half(a): return cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA)
z=join(rd('z.f32',(4096,4096)),NR('nz.f32')); print('z',z.min(),z.max()); z.tofile('out/zz.f32')
ll('wys.webp',z[:4096],.08,400); ll('wys2.webp',z[4096:],.08,400)
# swiat: polnoc z usrednionej mapy
w=rd('nw.f32',(2048,2048)).copy(); s=cv2.resize(z,(4096//10,8192//10),interpolation=cv2.INTER_AREA) 
j0=int((-24576+122880)/120)+1; c=(np.arange(2048)+.5)*120-122880; X,Y=np.meshgrid(c,c); m=cv2.remap(cv2.GaussianBlur(z,(0,0),4),((X+24576)/12-.5).astype(np.float32),((Y+24576)/12-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
k=np.clip((np.minimum(np.minimum(24576-abs(X),Y+24576),73728-Y)-100)/900,0,1); k[Y<20000]=0; w=w*(1-k)+m*k; ll('swiat.webp',w,1.,0)
A=join(rd('A.f32',(4096,4096)),NR('nA.f32')); F=np.log2(np.maximum(A,144.)/144)/22
B=[NR(f'nB{i}.f32')[512:,256:4352] for i in range(7)]; F[4096:]*=1-np.clip(B[0]*1.5,0,1)
g8('splyw.webp',half(cv2.GaussianBlur(F,(0,0),.7)),86)
dm=join(rd('dm.f32',(4096,4096)),NR('ndm.f32')); g8('piasek.webp',half(dm)); sd=join(rd('sed.f32',(4096,4096)),NR('nsed.f32')); g8('osad.webp',half(np.clip(.5+sd*.06,0,1)),83)
a0=rd('ao.f32',(2048,2048)); a1=rd('nao.f32',(N//2,N//2)); ao=np.empty((4096,2048),np.float32); ao[:2048]=a0; ao[1900:]=a1[108:,128:128+2048]; g8('ao.webp',ao,88)
# woda
def riv(f): r=np.fromfile('out/'+f,np.float32).reshape(-1,4); return r[(abs(r[:,0])<27)&(r[:,1]>-26)&(r[:,1]<75)]
n=1024; cx=(np.arange(n)+.5)*.048-24.576; cy=(np.arange(2*n)+.5)*.048-24.576; X,Y=np.meshgrid(cx,cy); P=np.stack([X.ravel(),Y.ravel()],1); r=riv('riv.f32'); d,i=cKDTree(r[:,:2]).query(P[:n*n]); L=np.fromfile('out/ph.f32',np.float32).reshape(4096,4096,3)[::4,::4,1]
wl=r[i,2].reshape(n,n); d=d.reshape(n,n); wl=np.where((L<.6)&((L<0)|(d>.25)),780,wl); wl=np.where((d>.45)&(L>.6),400,wl); nw=NR('nW.f32')[512:,256:4352]; q=cv2.erode(nw,np.ones((1,1)))[1::4,1::4]; q=np.where(q<401,400,q); ll('woda.webp',np.vstack([wl,q]),.01,400)
def flow(r,Pq,mask): d,i=cKDTree(r[:,:2]).query(Pq); t=np.gradient(r[:,:2],axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; f=t[i]*np.clip((.3-d)/.1,0,1)[:,None]; return f.reshape(n,n,2)*mask[...,None]
f=np.vstack([flow(r,P[:n*n],L>.05),flow(riv('riv2.f32'),P[n*n:],abs(q-812)>.05)]); f=cv2.GaussianBlur(f,(0,0),1.2); cv2.imwrite('m/nurt.webp',np.dstack([np.zeros((2*n,n)),f[...,1]*127+128,f[...,0]*127+128]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,101])
for i,nm in enumerate(['lod','morena','sol','ily','kanion','less','sandr']): g8(f'b{i}.webp',half(B[i]),88)
# ruch lodu
nx,ny,x0,y0,dx=[float(v) for v in open('out/lod.txt').read().split()]; nx=int(nx);ny=int(ny); l=np.fromfile('out/lod.f32',np.float32).reshape(ny,nx,4); v=l[...,:2]; sp=np.hypot(v[...,0],v[...,1]); m=sp>.3; from scipy.ndimage import distance_transform_edt
ii=distance_transform_edt(~m,return_distances=False,return_indices=True); u=(v/(sp[...,None]+1e-6))[ii[0],ii[1]]; u=cv2.GaussianBlur(u,(0,0),3); xx=((X[n:]-x0)/dx-.5).astype(np.float32); yy=((Y[n:]-y0)/dx-.5).astype(np.float32); u=cv2.remap(u,xx,yy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); s2=cv2.remap(np.clip(np.log2(1+sp)/9,0,1).astype(np.float32),xx,yy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
cv2.imwrite('m/ruch.webp',np.dstack([s2*255,u[...,1]*127+128,u[...,0]*127+128]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,101])
from scipy.ndimage import maximum_filter
h=half(z); pk=(maximum_filter(h,161)==h)&(h>2900); ys,xs=np.nonzero(pk); o=sorted([[round(float(h[y,x])),round((x+.5)*24-24576),round((y+.5)*24-24576)] for y,x in zip(ys,xs)],reverse=True); so=[p for p in o if p[2]<20000][:6]; no=[p for p in o if p[2]>=26000 and p[1]>-24000][:7]; ice=B[0]>.5; lk=(q>811.9)&(q<812.1)
t=l[...,2]; D=dict(dym=181,jezioro=26.8,szczyty=so,szczyty2=no,lod_km2=round(float(ice.sum()*144/1e6),0),grubosc=round(float(t.max())),sol=round(float((B[2]>.5).sum()*144/1e6),0)); json.dump(D,open('src/data.json','w'),separators=(',',':')); print(D); print('MB',sum(os.path.getsize('m/'+f) for f in os.listdir('m'))/1e6)
