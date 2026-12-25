"""Ruchy masowe: spływ piroklastyczny, lawina śnieżna, osuwisko skalne i spływ ziemi.
   python3 zbocza.py <Hr.npy: teren po rzeki.py> <folder roboczy>   zapisuje dane/zbocza.bin.gz i src/zbocza-dane.js
   Każdy ruch to równania płytkiej wody dla masy na prawdziwym terenie z tarciem Voellmy'ego: mu — tarcie suche, xi — opór turbulentny [m/s2].
   Grubość masy zapisana w klatkach, do tego czas dojścia czoła, prędkość i wysokość obłoku."""
import sys,os,gzip,json,numpy as np,cv2
from numba import njit,prange
D=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'; H=np.load(sys.argv[1]).astype(np.float32); R=sys.argv[2]; S=49152.; N=256; KL=48; G=9.81
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def h2(x,y): f=lambda v:v-np.floor(v); a=f(x*.1031);b=f(y*.1031);c=a;d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33); return f((a+b+2*d)*(c+d))
def vn(x,y): i=np.floor(x);j=np.floor(y);x=x-i;y=y-j;x=x*x*(3-2*x);y=y*y*(3-2*y); return (h2(i,j)*(1-x)+h2(i+1,j)*x)*(1-y)+(h2(i,j+1)*(1-x)+h2(i+1,j+1)*x)*y
def teren(cx,cy,L,n): q=(np.arange(n)+.5)*L/n-L/2; X,Y=np.meshgrid(cx+q,cy+q); return X,Y,cv2.remap(H,((X+S/2)/12-.5).astype(np.float32),((Y+S/2)/12-.5).astype(np.float32),cv2.INTER_CUBIC)

@njit(parallel=True,fastmath=True,cache=True)
def krok(h,u,v,b,dx,dt,mu,xi,co,h1,u1,v1,er,eros,doer):
    ny,nx=h.shape
    for j in prange(1,ny-1):
        for i in range(1,nx-1):
            fh=0.;fu=0.;fv=0.; hc=h[j,i]; bc=b[j,i]
            if hc<1e-3 and h[j,i-1]<1e-3 and h[j,i+1]<1e-3 and h[j-1,i]<1e-3 and h[j+1,i]<1e-3: h1[j,i]=hc;u1[j,i]=0;v1[j,i]=0;continue
            sx=(b[j,i+1]-b[j,i-1])/(2*dx); sy=(b[j+1,i]-b[j-1,i])/(2*dx); c2=1/(1+sx*sx+sy*sy); g=9.81*c2
            for k in range(4):   # sciany: hydrostatyczna rekonstrukcja, strumien Rusanova
                dj=0;di=0
                if k==0: di=1
                elif k==1: di=-1
                elif k==2: dj=1
                else: dj=-1
                hn=h[j+dj,i+di]; bn=b[j+dj,i+di]; bm=max(bc,bn); hl=max(hc+bc-bm,0.); hr=max(hn+bn-bm,0.); s=di+dj
                if k<2: ul=u[j,i];ur=u[j,i+di];wl=v[j,i];wr=v[j,i+di]
                else: ul=v[j,i];ur=v[j+dj,i];wl=u[j,i];wr=u[j+dj,i]
                a=max(abs(ul)+np.sqrt(g*hl),abs(ur)+np.sqrt(g*hr)); ql=hl*ul*s;qr=hr*ur*s
                Fh=.5*(ql+qr)-.5*a*(hr-hl); Fn=.5*(ql*ul+qr*ur+s*.5*g*(hl*hl+hr*hr))-.5*a*(hr*ur-hl*ul); Ft=.5*(ql*wl+qr*wr)-.5*a*(hr*wr-hl*wl)
                Fn+=s*.5*g*(hc*hc-hl*hl)
                fh+=Fh
                if k<2: fu+=Fn;fv+=Ft
                else: fv+=Fn;fu+=Ft
            e=0.; sp=np.sqrt(u[j,i]**2+v[j,i]**2)
            if doer>0 and hc>.15 and sp>6: e=min(er[j,i],doer*sp*dt); er[j,i]-=e; eros[j,i]+=e
            hh=max(hc-dt/dx*fh+e,0.)
            if hh<1e-3: h1[j,i]=hh;u1[j,i]=0;v1[j,i]=0;continue
            mu_=(hc*u[j,i]-dt/dx*fu)/hh; mv=(hc*v[j,i]-dt/dx*fv)/hh; s=np.sqrt(mu_*mu_+mv*mv)
            tar=dt*(mu*g+co/max(hh,.05)); s2=max(s-tar,0.); s2=s2/(1+dt*9.81*s/(xi*max(hh,.05))); q=s2/s if s>1e-6 else 0.; sm=70.
            if s2>sm: q*=sm/s2
            h1[j,i]=hh;u1[j,i]=mu_*q;v1[j,i]=mv*q

def licz(b,h,dx,T,mu,xi,co=0.,snieg=None,doer=0.,zrodlo=None,mutab=None):
    b=b.astype(np.float64);h=h.astype(np.float64);u=np.zeros_like(h);v=np.zeros_like(h);a=[np.zeros_like(h) for _ in range(3)]; er=snieg if snieg is not None else np.zeros_like(h); eros=np.zeros_like(h); t=0.;Kl=[h.copy()];nast=T/(KL-1); A=np.full(h.shape,1e9);VX=np.zeros_like(h);VY=np.zeros_like(h);VM=np.zeros_like(h);HM=h.copy(); fr=[]
    while t<T-1e-6:
        vm=np.sqrt(u*u+v*v).max()+np.sqrt(9.81*h.max()); dt=min(.4*dx/max(vm,1.),nast*len(Kl)-t,.5)
        if zrodlo is not None: h=h+zrodlo(t)*dt
        krok(h,u,v,b,dx,dt,mu,xi,co,*a,er,eros,doer); h,a[0]=a[0],h; u,a[1]=a[1],u; v,a[2]=a[2],v; t+=dt; sp=np.hypot(u,v); n=(h>.12)&(A>1e8)&(sp>.3); A[n]=t; m=(h>.1)&(sp>VM); VM[m]=sp[m]; VX[m]=u[m];VY[m]=v[m]; HM=np.maximum(HM,h)
        if t>=nast*len(Kl)-1e-6: Kl.append(h.copy()); fr.append((round(t),round(float(sp[h>.3].max() if (h>.3).any() else 0),1)))
    print('  vmax w czasie',fr[::4]); return np.array(Kl),A,VX,VY,VM,HM,eros
def mn(a,k): return a.reshape(a.shape[0]//k,k,a.shape[1]//k,k).mean((1,3)) if k>1 else a
def dojscie(A,L,szer,pr):   # oblok wychodzi poza mase: czas dojscia rosnie z odlegloscia
    dx=L/N; ok=A<1e8; T=np.where(ok,A,1e9).astype(np.float32); r=int(szer/dx)+1; O=T.copy(); Y,X=np.mgrid[-r:r+1,-r:r+1]; d=np.hypot(X,Y)*dx
    for j,i in zip(*np.nonzero(d<=szer)): 
        M=np.float32([[1,0,X[j,i]],[0,1,Y[j,i]]]); w=cv2.warpAffine(T,M,(N,N),borderValue=1e9); O=np.minimum(O,w+d[j,i]/pr)
    dd=cv2.distanceTransform((~ok).astype(np.uint8),cv2.DIST_L2,5)*dx; return O,np.clip(1-dd/szer,0,1)
W=[]
def zapisz(nazwa,cx,cy,L,Kl,A,VX,VY,VM,HM,ero,T,szer,pr,hobl):
    k=Kl.shape[1]//N; Kl=np.array([mn(q,k) for q in Kl]); A2=A.reshape(N,k,N,k).min((1,3)); f=lambda a:mn(np.where(A<1e8,a,0),k)/np.maximum(mn((A<1e8)*1.,k),1e-6); vx,vy=f(VX),f(VY); Tc,wag=dojscie(A2,L,szer,pr); m=A2<1e8
    gl=lambda a:(lambda w:cv2.GaussianBlur((a*m).astype(np.float32),(0,0),max(szer*.35/(L/N),1))/np.maximum(w,1e-4))(cv2.GaussianBlur(m.astype(np.float32),(0,0),max(szer*.35/(L/N),1))); vx,vy=gl(vx),gl(vy); hc=cv2.GaussianBlur((hobl(gl(mn(VM,k)),mn(HM,k))*wag**.6).astype(np.float32),(0,0),1.2)
    hm=float(max(Kl.max(),1e-3)); W.append((nazwa,cx,cy,L,T,hm,Kl,mn(ero,k),Tc,vx,vy,hc)); d=mn(ero,k)
    print(nazwa,'objetosc na koncu [m3]',round(float(Kl[-1].sum()*(L/N)**2)),'max grubosc',round(hm,1),'zloze',round(float(Kl[-1].max()),1),'vmax',round(float(VM.max()),1),'oblok do',round(float(hc.max())),'erozja',round(float(d.max()),1))
    np.save(R+f'/{nazwa}.npy',Kl.astype(np.float32)); np.save(R+f'/{nazwa}_T.npy',Tc)

# ---------- spływ piroklastyczny: z zachodniej krawędzi krateru doliną w dół ----------
cx,cy,L=5700.,7100.,9216.; X,Y,b=teren(cx,cy,L,512); b=cv2.GaussianBlur(b,(0,0),.8); r=np.hypot(X-9330,Y-9080); q0=np.exp(-(r/110.)**2); q0/=q0.sum()*(L/512)**2; VOLU=5.5e6
Kl,A,VX,VY,VM,HM,er=licz(b,np.zeros_like(b),L/512,300.,.095,1100.,zrodlo=lambda t:q0*VOLU/45.*(t<45))
zapisz('piro',cx,cy,L,Kl,A,VX,VY,VM,HM,er*0,300.,520.,9.,lambda v,h:np.clip(110+17*v,0,820))
# ---------- lawina: deska śniegu 1,8 m na ścianie nad lodowcem ----------
cx,cy,L=-16480.,40450.,2048.; X,Y,b=teren(cx,cy,L,512); b=cv2.GaussianBlur(b,(0,0),3.); gy,gx=np.gradient(b,L/512); sl=np.hypot(gx,gy); a,c=-.52,.854; dx_,dy_=X+16245,Y-40085; l=dx_*a+dy_*c; w=dx_*c-dy_*a; rz=np.hypot(l/170,w/230)+.35*(vn(X/70,Y/70)-.5)+.12*(vn(X/19,Y/19)-.5); h0=np.where((rz<1)&(sl>.45),1.8,0.); h0=cv2.GaussianBlur(h0.astype(np.float32),(0,0),.6); sn=np.full(b.shape,.6)
Kl,A,VX,VY,VM,HM,er=licz(b-h0,h0,L/512,80.,.18,4000.,snieg=sn*(h0<.1),doer=.010); er=er+h0
print('  deska [m3]',round(float(h0.sum()*(L/512)**2)))
zapisz('lawina',cx,cy,L,Kl,A,VX,VY,VM,HM,er,80.,170.,12.,lambda v,h:np.clip(3.6*v,0,95)*ss(4,12,v))
# ---------- osuwisko skalne: ściana ostańca nad równiną ----------
cx,cy,L=17780.,27660.,1536.; X,Y,b=teren(cx,cy,L,512); b=cv2.GaussianBlur(b,(0,0),2.); a,c=.59,-.807; dx_,dy_=X-17640,Y-28010; l=dx_*a+dy_*c; w=dx_*c-dy_*a; e=1-(l/150)**2-(w/150)**2+.55*(vn(X/70,Y/70)-.5)+.25*(vn(X/23,Y/23)-.5); h0=36*np.clip(e,0,1)**.62; h0=cv2.GaussianBlur(h0.astype(np.float32),(0,0),1.)
print('  skala [m3]',round(float(h0.sum()*(L/512)**2)))
Kl,A,VX,VY,VM,HM,er=licz(b-h0,h0,L/512,60.,.125,1000.); zapisz('skaly',cx,cy,L,Kl,A,VX,VY,VM,HM,h0.astype(np.float64),60.,130.,9.,lambda v,h:np.clip(2.6*v,0,85)*ss(2,10,v))
# ---------- spływ ziemi: rozmoknięty stok pagórka, powoli ----------
cx,cy,L=-4060.,22930.,896.; X,Y,b=teren(cx,cy,L,512); b=cv2.GaussianBlur(b,(0,0),2.); a,c=.626,-.780; dx_,dy_=X+4160,Y-23070; l=dx_*a+dy_*c; w=dx_*c-dy_*a; e=1-(l/98)**2-(w/72)**2+.35*(vn(X/30,Y/30)-.5); h0=11*np.clip(e,0,1)**.7*ss(-1.2,-.4,-l/98-.0*w+.2); h0=cv2.GaussianBlur(h0.astype(np.float32),(0,0),1.5)
print('  ziemia [m3]',round(float(h0.sum()*(L/512)**2)))
Kl,A,VX,VY,VM,HM,er=licz(b-h0,h0,L/512,75.,.045,28.,co=1.1); zapisz('ziemia',cx,cy,L,Kl,A,VX,VY,VM,HM,h0.astype(np.float64),75.,20.,3.,lambda v,h:v*0)

# ---------- zapis ----------
o=bytearray(); M=[]
for n,cx,cy,L,T,hm,Kl,ero,Tc,vx,vy,hc in W:
    u8=lambda a:np.uint8(np.clip(a,0,1)*255+.5); q=u8(np.sqrt(np.clip(Kl/hm,0,1))); d=np.concatenate([q[:1],(q[1:].astype(np.int16)-q[:-1]).astype(np.uint8)]); em=float(max(ero.max(),1e-3)); vm=float(max(np.abs(vx).max(),np.abs(vy).max(),1e-3)); cm=float(max(hc.max(),1e-3)); M.append(dict(k=n,x=cx,y=cy,L=L,T=T,h=round(hm,3),e=round(em,3),v=round(vm,3),c=round(cm,2)))
    t16=np.uint16(np.clip(Tc/T,0,1.0)*65000+(Tc>1e8)*535); o+=d.tobytes()+u8(np.sqrt(ero/em)).tobytes()+(t16&255).astype(np.uint8).tobytes()+(t16>>8).astype(np.uint8).tobytes()+u8(vx/vm*.5+.5).tobytes()+u8(vy/vm*.5+.5).tobytes()+u8(hc/cm).tobytes()
open(D+'dane/zbocza.bin.gz','wb').write(gzip.compress(bytes(o),9)); open(D+'src/zbocza-dane.js','w').write('/* Plik liczony przez narzedzia/wypiek/zbocza.py: ruchy masowe — środek, bok obszaru, czas trwania, największa grubość, erozja, prędkość i wysokość obłoku */\nexport const N = %d, KL = %d, RUCHY = %s;\n'%(N,KL,json.dumps(M))); print('plik',os.path.getsize(D+'dane/zbocza.bin.gz')/1e6,'MB')
