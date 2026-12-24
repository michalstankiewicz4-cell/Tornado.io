# mercator z7 -> siatka geograficzna 32768x16384 -> kafelki 1024+2*8 px, poziomy 0..4
import cv2,numpy as np,math,os,sys,time
from multiprocessing import Pool
S='/home/claude/src_ziemia/ft/package/tiles/7/'; OUT='/home/claude/ziemia/t/'; W,H=32768,16384; T=1024; B=8; t0=time.time()
def row(j): return np.hstack([cv2.imread(f'{S}{i}/{j}.jpeg') for i in range(128)])
def main():
    A=np.lib.format.open_memmap('/tmp/alb4.npy','w+',np.uint8,(H,W,3)); cache={}
    pol=cv2.imread('/home/claude/src_ziemia/fr/src/assets/Albedo.jpg'); pol=pol[:,:]
    def strip(a,b): # wiersze mercatora a..b
        for k in list(cache):
            if k<a//256-1: del cache[k]
        for k in range(a//256,b//256+1):
            if k not in cache: cache[k]=row(k)
        return np.vstack([cache[k] for k in range(a//256,b//256+1)]),(a//256)*256
    lim=85.0; mer=lambda la: (1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*32768-.5
    y=0
    while y<H:
        n=min(128,H-y); la=[90-(y+k+.5)/H*180 for k in range(n)]; ok=[k for k in range(n) if abs(la[k])<lim]
        if ok:
            ys=[]; h=90/H
            for k in ok: m0,m1=mer(la[k]+h),mer(la[k]-h); c=max(1,int(round(m1-m0))); ys.append([m0+(m1-m0)*(q+.5)/c for q in range(c)])
            a=max(0,int(min(v[0] for v in ys))-2); b=min(32767,int(max(v[-1] for v in ys))+3); M,o=strip(a,b)
            for k,v in zip(ok,ys):
                acc=None
                if len(v)==1:
                    f=v[0]-o; i=int(math.floor(f)); w=f-i; i=max(0,min(i,len(M)-2)); A[y+k]=cv2.addWeighted(M[i],1-w,M[i+1],w,0)
                else:
                    idx=[max(0,min(int(round(q-o)),len(M)-1)) for q in v]; A[y+k]=cv2.resize(M[idx],(W,1),interpolation=cv2.INTER_AREA)[0] if False else np.asarray(M[idx].astype(np.uint16).sum(0)//len(idx),np.uint8)
        y+=n
        if y%2048==0: print(y,round(time.time()-t0),flush=True)
    # bieguny: brzeg mapy przechodzi w mape Blue Marble 8K dopasowana kolorem
    for top in (True,False):
        n=int(9/180*H); e=int((90-lim)/180*H)+2; P=cv2.resize(pol[:int(9/180*4096)] if top else pol[-int(9/180*4096):],(W,n),interpolation=cv2.INTER_CUBIC); R=A[:n] if top else A[-n:]; yy=np.arange(n) if top else n-1-np.arange(n); ref=slice(e+20,e+220) if top else slice(n-e-220,n-e-20); g=np.array([(R[ref,:,c].mean()+1)/(P[ref,:,c].mean()+1) for c in range(3)]); print('biegun',g.round(2)); P=cv2.convertScaleAbs(P,alpha=1) if False else np.clip(P*g[None,None],0,255).astype(np.uint8); w=np.clip((yy-e)/90,0,1).astype(np.float32)
        for k in range(n): R[k]=cv2.addWeighted(R[k],float(w[k]),P[k],1-float(w[k]),0) if yy[k]>=e else P[k]
    A.flush(); L=A
    for z in (3,2,1,0):
        h,w=H>>(4-z),W>>(4-z); N=np.lib.format.open_memmap(f'/tmp/alb{z}.npy','w+',np.uint8,(h,w,3))
        for k in range(0,h,512): N[k:k+512]=cv2.resize(L[2*k:2*k+1024],(w,min(512,h-k)),interpolation=cv2.INTER_AREA)
        N.flush(); L=N
    print('poziomy',round(time.time()-t0))
_c={}
def tile(a):
    z,x,y,pre,q=a; 
    if (pre,z) not in _c: _c[(pre,z)]=np.load(f'/tmp/{pre}{z}.npy',mmap_mode='r')
    L=_c[(pre,z)]; h,w=L.shape[:2]; ys=np.clip(np.arange(y*T-B,y*T+T+B),0,h-1); xs=np.arange(x*T-B,x*T+T+B)%w; y0,y1=ys.min(),ys.max()+1
    if xs[0]<=xs[-1]: im=np.asarray(L[y0:y1,xs[0]:xs[-1]+1])
    else: im=np.concatenate([L[y0:y1,xs[0]:],L[y0:y1,:xs[-1]+1]],1)
    im=np.asarray(im)[ys-y0]; f=f'/home/claude/ziemia/{"t" if pre=="alb" else "n"}/{z}_{x}_{y}.webp'; cv2.imwrite(f,im,[cv2.IMWRITE_WEBP_QUALITY,q]); return os.path.getsize(f)
if __name__=='__main__':
    main(); J=[(z,x,y,'alb',76) for z in range(5) for y in range(1<<z) for x in range(2<<z)]
    with Pool(2) as p: s=p.map(tile,J,chunksize=8)
    print(len(J),'kafelkow',sum(s)/1e6,'MB',round(time.time()-t0))
