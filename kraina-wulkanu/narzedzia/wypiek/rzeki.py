"""Rzeki górskie, wodospady i delta.
   python3 rzeki.py <folder z dane/mapy i src/rzezba-dane.js z commitu 80aca73> [folder roboczy]
Bieg rzek wynika ze spływu po terenie (najniższa droga, zlewnia z sumowania komórek), nie z ręki. Zapisuje dane/rzeki.json, mapy
wys, wys2, swiat, ao, splyw, piasek, osad, brzeg i dopisuje próg wielkiego wodospadu do src/rzezba-dane.js. Uruchamiać po wybrzeze.py."""
import cv2,heapq,json,os,re,sys,numpy as np
from numba import njit
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
D=os.path.dirname(os.path.abspath(__file__))+'/../../'; ORG=sys.argv[1]+'/'; T=(sys.argv[2] if len(sys.argv)>2 else '/tmp')+'/'; S=49152.; SL=722.
def wz(f): a=cv2.imread(ORG+f,-1); return a[:,:,1].astype(np.float32)*256+a[:,:,2]
def zap(f,a,st,b0,b=None): q=np.clip(np.round((a-b0)/st),0,65535).astype(np.uint16); cv2.imwrite(D+'dane/mapy/'+f,np.dstack([np.zeros(q.shape,np.uint8) if b is None else b,(q>>8).astype(np.uint8),(q&255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,101])
def zap8(f,a,q): cv2.imwrite(D+'dane/mapy/'+f,np.uint8(np.clip(a,0,255)+.5),[cv2.IMWRITE_WEBP_QUALITY,q])
g8=lambda f:cv2.imread(ORG+f,0).astype(np.float32); half=lambda a:cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); fr=lambda x:x-np.floor(x)
def h2(x,y): a,b=fr(x*.1031),fr(y*.1031); c=a; d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33); return fr((a+d+b+d)*(c+d))
def vn(x,y): i,j=np.floor(x),np.floor(y); x,y=x-i,y-j; x=x*x*(3-2*x); y=y*y*(3-2*y); return (h2(i,j)*(1-x)+h2(i+1,j)*x)*(1-y)+(h2(i,j+1)*(1-x)+h2(i+1,j+1)*x)*y
def ln(x,s): i=np.floor(x); f=x-i; return h2(i,s)*(1-f)+h2(i+1,s)*f-.5
def linia(u,s): return 165*ln(u/430,s)+52*ln(u/118,s+1)+9*ln(u/27,s+2)+1.6*ln(u/6.5,s+3)
def talus(u,t,s): k=(.30+.32*vn(u*.021+3,u*0+s))*(.35 if s>40 else 1); return k,.10*t+.4,k*t/.66
def przekroj(q,u,t,s,x,y): e=np.minimum(t/12,1.); q=q+e*(4.2*(vn(x/9,y/9)-.5)+1.6*(vn(x/2.6,y/2.6)-.5)); k,a,b=talus(u,t,s); c=np.clip(-q/a,0,1); n=np.floor(2.5+t/14); c=c+.13/n*np.sin(6.28318*c*n); return np.where(q>-a,1-(1-k)*c,k*np.clip(1-(-q-a)/np.maximum(b,.1),0,1)**1.25)
H=np.vstack([wz('wys.webp'),wz('wys2.webp')])*.08+400; H0=H.copy(); bil=lambda a,x,y:cv2.remap(a,((np.asarray(x)+S/2)/12-.5).astype(np.float32),((np.asarray(y)+S/2)/12-.5).astype(np.float32),cv2.INTER_LINEAR)

# ---------- spływ na siatce 24 m ----------
z24=cv2.resize(H,(2048,4096),interpolation=cv2.INTER_AREA)[:2600].astype(np.float64); NX=2048
@njit
def zalej(z):
    ny,nx=z.shape; vis=np.zeros((ny,nx),np.uint8); rcv=np.full(ny*nx,-1); ordr=[]; hp=[(0.0,0)]; hp.pop()
    for j in range(ny):
        for i in range(nx):
            if j==0 or i==0 or j==ny-1 or i==nx-1: heapq.heappush(hp,(1.0*z[j,i],j*nx+i)); vis[j,i]=1
    while hp:
        h,k=heapq.heappop(hp); ordr.append(k); j,i=k//nx,k%nx
        for dj in (-1,0,1):
            for di in (-1,0,1):
                a,b=j+dj,i+di
                if (dj or di) and 0<=a<ny and 0<=b<nx and not vis[a,b]: vis[a,b]=1; rcv[a*nx+b]=k; heapq.heappush(hp,(max(h+1e-4,1.0*z[a,b]),a*nx+b))
    A=np.ones(ny*nx)
    for k in ordr[::-1]:
        if rcv[k]>=0: A[rcv[k]]+=A[k]
    return rcv,A
rcv,A=zalej(z24); A*=576/1e6; don={}
for k in np.nonzero(A>.05)[0]:
    if rcv[k]>=0: don.setdefault(int(rcv[k]),[]).append(int(k))
xy=lambda k:(k%NX*24-S/2+12,k//NX*24-S/2+12); nr=lambda x,y:int((y+S/2)//24)*NX+int((x+S/2)//24)
def wgore(k,amin,xmin=-22700):
    p=[k]
    while True:
        d=don.get(k,[]); 
        if not d: return p
        k=max(d,key=lambda q:A[q])
        if A[k]<amin or xy(k)[0]<xmin: return p
        p.append(k)
def bieg(p,koniec=None):   # komórki od ujścia w górę -> punkty co 8 m od źródła w dół
    P=np.array([xy(k) for k in p[::-1]],float); a=np.array([A[k] for k in p[::-1]]); P=np.stack([gaussian_filter1d(P[:,0],1.6,mode='nearest'),gaussian_filter1d(P[:,1],1.6,mode='nearest')],1)
    if koniec is not None: P=np.vstack([P[:-3],koniec]); a=np.r_[a[:-3],[a[-1]]*len(koniec)]
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; q=np.arange(0,s[-1],8.); X,Y=np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1]); X,Y=gaussian_filter1d(X,3,mode='nearest'),gaussian_filter1d(Y,3,mode='nearest'); a=np.interp(q,s,a); w=.86*np.maximum(a,.05)**.46
    n=np.gradient(np.stack([X,Y],1),axis=0); n/=np.hypot(*n.T)[:,None]+1e-9; am=gaussian_filter1d(np.minimum(w*.95,9.),20)*ss(0,30,np.arange(len(q)))*ss(0,12,len(q)-1-np.arange(len(q))); f=np.cumsum(8/np.maximum(w*19*(.7+.8*vn(q/700,q*0+3)),70.)); m=am*(np.sin(6.283*f+2.4*np.sin(f*1.7))*.75+.5*np.sin(6.283*f*2.3+1.)); X=X-n[:,1]*m; Y=Y+n[:,0]*m
    if koniec is not None: X[-1],Y[-1]=koniec[-1]
    return X,Y,a,w
def malejaco(z):   # najlepsze dopasowanie nierosnące (PAVA)
    v=[];c=[]
    for x in z:
        v.append(float(x));c.append(1)
        while len(v)>1 and v[-2]<v[-1]: a=(v[-2]*c[-2]+v[-1]*c[-1])/(c[-2]+c[-1]); c[-2]+=c[-1]; v[-2]=a; v.pop(); c.pop()
    return np.repeat(v,c)
def profil(X,Y,zk,sp=.0022): z=bil(H0,X[None],Y[None])[0].astype(float); z=gaussian_filter1d(malejaco(z*.6+.4*cv2.erode(z.reshape(-1,1),np.ones((9,1))).ravel()),6,mode='nearest'); z=z-1.0; z=np.minimum.accumulate(z-0); i=np.arange(len(z))*8.*sp; z=np.minimum.accumulate(z+i)-i; return z if zk is None else np.maximum(z,zk+(len(z)-1-np.arange(len(z)))*8*sp)
RZ=[]
p1=wgore(nr(-6636,1908),1.0); kon=np.array([[-6560,1950],[-6500,1985],[-6430,2020]],float); X,Y,a,w=bieg(p1,kon); z=profil(X,Y,780.); RZ.append(dict(n='główna',l=0,X=X,Y=Y,a=a,w=w,z=z))
# wielki wodospad: próg w poprzek doliny
s1=np.arange(len(X))*8.; iF=int(np.argmin(np.hypot(X+13400,Y+1650))); zl=float(np.interp(s1[iF]+900,s1,z))+7; HW=104.; zu=zl+HW; up=s1<=s1[iF]; z=np.where(up,np.maximum(z,zu+(s1[iF]-s1)*.0055),np.minimum(z,zl-(s1-s1[iF])*.0022)); RZ[0]['z']=z; t=np.array([X[iF+6]-X[iF-6],Y[iF+6]-Y[iF-6]]); t/=np.hypot(*t); PF=np.array([X[iF],Y[iF]]); aF=float(np.degrees(np.arctan2(t[0],-t[1]))); LF=190.; sF=53
cF,nF=np.cos(np.radians(aF)),np.sin(np.radians(aF)); f0=float(linia(np.array([0.]),sF)[0]); CF=PF-f0*np.array([-nF,cF]); QF=[round(float(CF[0]),1),round(float(CF[1]),1),round(aF,2),LF,HW,0,sF,.42]; print('wodospad',PF.round(),'poziomy',round(zl),round(zu),'kierunek',round(aF))
# dopływy
wz_=set(p1); kand=[]
for k in p1:
    for q in don.get(k,[]):
        if q not in wz_ and A[q]>2.2 and len(wgore(q,.12))>90: kand.append((A[q],q,k))
kand.sort(reverse=True); wyb=[]
for a_,q,k in kand:
    x,y=xy(k)
    if all(np.hypot(x-xy(o[2])[0],y-xy(o[2])[1])>1300 for o in wyb) and not (abs(x+13400)<700 and abs(y+1650)<700): wyb.append((a_,q,k))
    if len(wyb)>=7: break
T1=cKDTree(np.stack([RZ[0]['X'],RZ[0]['Y']],1))
for a_,q,k in wyb:
    p=wgore(q,.12); d,i=T1.query(xy(k)); i=min(i+4,len(RZ[0]['X'])-1); kon=np.array([[RZ[0]['X'][i],RZ[0]['Y'][i]]]); X,Y,a,w=bieg([k]+p,kon); z=profil(X,Y,float(RZ[0]['z'][i])+.02); d=T1.query(np.stack([X,Y],1))[0]; m=len(X)-1-np.argmax(d[::-1]>float(RZ[0]['w'][i])*1.2); z[m:]=RZ[0]['z'][i]+.02; z=np.minimum.accumulate(z); RZ.append(dict(n='dopływ',l=1,X=X,Y=Y,a=a,w=np.minimum(w,RZ[0]['w'][i]*.8),z=z)); print('dopływ',round(a_,1),'km2, ujście',[round(v) for v in kon[0]],'źródło',round(X[0]),round(Y[0]),'z',round(z[0]),'długość',len(X)*8)
# stopnie: w stromych odcinkach spadek skupia się w małych wodospadach
rng=np.random.default_rng(5)
for q in RZ:
    z=q['z']; n=len(z); st=[]; i=6
    while i<n-8:
        L_=int(rng.integers(5,17)*(1+min(q['w'][i],6)*.12)); j=min(i+L_,n-6); dz=z[i]-z[j]; sl=dz/((j-i)*8+1e-6)
        if q['l']==0 and abs(i-iF)<14: i=iF+16; continue
        if sl>.045 and dz>1.6: st.append([ (i+j)//2*8., round(float(min(dz*rng.uniform(.45,.8),9.5)),2)])
        i=j if j>i else i+1
    if q['l']==0: st.append([iF*8.,HW])
    st.sort(); q['st']=st; s=np.arange(n)*8.; r=z.copy()
    for a_,h in st: r-=np.where(s<=a_,h,0)
    # reszta po odjęciu stopni ma być gładka i nierosnąca
    q['r']=gaussian_filter1d(malejaco(r),2,mode='nearest'); zz=q['r'].copy()
    for a_,h in st: zz+=np.where(s<=a_,h,0)
    q['z']=zz; g=np.maximum(-np.gradient(q['r'],8.),0); q['t']=np.clip(gaussian_filter1d(ss(.006,.050,g),3)+.12,0,1)
print('stopni',[len(q['st']) for q in RZ],'długość razem',sum(len(q['X']) for q in RZ)*8/1000,'km')

# ---------- doliny w mapie ----------
PT=np.vstack([np.stack([q['X'],q['Y']],1) for q in RZ]); zc=np.concatenate([q['z'] for q in RZ]); wc=np.concatenate([q['w'] for q in RZ]); tc=np.concatenate([q['t'] for q in RZ]); gl=np.concatenate([np.full(len(q['X']),i) for i,q in enumerate(RZ)]); sc=np.concatenate([np.arange(len(q['X']))*8. for q in RZ])
j1=int((PT[:,1].max()+S/2+700)/12); i1=int((PT[:,0].max()+S/2+700)/12); j0=max(int((PT[:,1].min()+S/2-700)/12),0)//2*2; j1=j1//2*2; i1=i1//2*2
x=(np.arange(i1)+.5)*12-S/2; y=(np.arange(j0,j1)+.5)*12-S/2; Xg,Yg=np.meshgrid(x,y); kd=cKDTree(PT); d,i=kd.query(np.stack([Xg.ravel(),Yg.ravel()],1),k=3,distance_upper_bound=460,workers=-1); ok=np.isfinite(d[:,0]); i=np.where(np.isfinite(d),i,0); wa=np.where(np.isfinite(d),1/np.maximum(d,1)**2,0); wa/=wa.sum(1,keepdims=True)+1e-12
zi=(zc[i]*wa).sum(1); i=i[:,0]; d=d[:,0]; Z=H[j0:j1,:i1].ravel().astype(float); W=8+2.6*wc[i]+22*(1-tc[i]); su=np.where(gl[i]==0,sc[i]-iF*8.,1e9)
gora=(su<0)&(su>-1500); wn=np.where(gora,260*ss(-1500,-900,su)+W,W); dno=zi+.9+.012*np.minimum(d,W); lo=dno-np.maximum(d-wn,0)*.7-np.minimum(np.maximum(d-wn,0)/40,1)*9*vn(Xg.ravel()/41,Yg.ravel()/41); e_=np.maximum(d-W,0); hi=dno+e_*.95+(e_/62)**2*62+4*ss(W*.8,W*2,d)+np.minimum(e_/45,1)*(26*(vn(Xg.ravel()/83,Yg.ravel()/83)-.35)+11*(vn(Xg.ravel()/29,Yg.ravel()/29)-.35)); dol=(su>0)&(su<700); e2=np.maximum(d-np.maximum(W,95*ss(700,200,su)),0); hi=np.where(dol,zl+.9+e2*1.1+(e2/62)**2*62+np.minimum(e2/45,1)*(26*(vn(Xg.ravel()/83,Yg.ravel()/83)-.35)+11*(vn(Xg.ravel()/29,Yg.ravel()/29)-.35)),hi)
Zn=np.where(ok,np.clip(Z,lo,np.maximum(hi,lo)),Z); kr=ss(430,300,np.where(ok,d,1e9)); Zn=Z+(Zn-Z)*np.where(Zn>Z,kr,1.); Zn=Zn.reshape(j1-j0,i1)
u=(Xg-CF[0])*cF+(Yg-CF[1])*nF; v=-(Xg-CF[0])*nF+(Yg-CF[1])*cF-linia(u,sF); m=(np.abs(u)<LF)&(np.abs(v)<90); b,a=np.nonzero(m); wu=np.maximum(1-(u[b,a]/LF)**2,0)**.42
# strona górna i dolna przedłużone pod próg, przekrój uśredniony na komórkę
V=np.array([-nF,cF]); zg=bil(np.pad(Zn,((j0,0),(0,0))),(Xg[b,a]+V[0]*np.maximum(70-v[b,a],0))[None],(Yg[b,a]+V[1]*np.maximum(70-v[b,a],0))[None])[0]; zd=bil(np.pad(Zn,((j0,0),(0,0))),(Xg[b,a]-V[0]*np.maximum(70+v[b,a],0))[None],(Yg[b,a]-V[1]*np.maximum(70+v[b,a],0))[None])[0]; zg=np.maximum(zg,zd); pr=np.zeros(len(b))
for r1 in range(4):
    for r2 in range(4): x_=Xg[b,a]+((r1+.5)/4-.5)*12; y_=Yg[b,a]+((r2+.5)/4-.5)*12; uu=(x_-CF[0])*cF+(y_-CF[1])*nF; vv=-(x_-CF[0])*nF+(y_-CF[1])*cF-linia(uu,sF); pr+=przekroj(vv,uu,HW*np.maximum(1-(uu/LF)**2,0)**.42,sF,x_,y_)/16
q_=ss(90,60,np.abs(v[b,a]))*ss(0,.35,wu); Zn[b,a]+=(zd+(zg-zd)*pr-Zn[b,a])*q_; H[j0:j1,:i1]=Zn; dR=np.where(ok,d,1e9).reshape(j1-j0,i1); wR=wc[i].reshape(j1-j0,i1); tR=tc[i].reshape(j1-j0,i1)

# ---------- delta ----------
AP=np.array([19235.,-13400.]); K0=-58.; rg=np.random.default_rng(12); KN=[]
def galaz(P,k,w,l,g):   # koryto dzieli się na dwa, węższe i krótsze
    n=int(l/20); q=[P.copy()]; kk=k
    for i in range(n): kk+=rg.normal(0,4.2)+(k-kk)*.06; P=P+20*np.array([np.cos(np.radians(kk)),np.sin(np.radians(kk))]); q.append(P.copy())
    KN.append((np.array(q),np.linspace(w,w*.93,n+1),g))
    if g<4: r=rg.uniform(.40,.62); o=rg.uniform(19,31)*(1-.10*g); galaz(P,kk+o*(1-r)*1.6,w*r**.42,l*rg.uniform(.52,.88),g+1); galaz(P,kk-o*r*1.6,w*(1-r)**.42,l*rg.uniform(.52,.88),g+1)
galaz(AP.copy(),K0,128.,1250.,0)
DP=np.vstack([k[0] for k in KN]); DW=np.concatenate([k[1] for k in KN]); DG=np.concatenate([np.full(len(k[0]),k[2]) for k in KN]); DS=np.hypot(*(DP-AP).T); kon=[k[0][-1] for k in KN if k[2]==4]; print('delta: koryt',len(KN),'zasięg',round(DS.max()))
NYd=1296; c0=ix0=int((17000+S/2)/12)//2*2; Xd,Yd=np.meshgrid((np.arange(c0,4096)+.5)*12-S/2,(np.arange(NYd)+.5)*12-S/2); kd=cKDTree(DP); dd,ii=kd.query(np.stack([Xd.ravel(),Yd.ravel()],1),workers=-1); dd=dd.reshape(Xd.shape); ii=ii.reshape(Xd.shape); G=H[:NYd,c0:].astype(float); rA=np.hypot(Xd-AP[0],Yd-AP[1])
dn=dd-dd*0+110*(vn(Xd/380,Yd/380)-.5)+60*(vn(Xd/120,Yd/120)-.5); ob=cv2.GaussianBlur(ss(430,250,dn).astype(np.float32),(0,0),2.); wd=DW[ii]   # obrys: równina wokół koryt, palczasta przy ujściach
row=SL+.35+1.35*ss(3300,500,rA)+.75*np.exp(-np.maximum(dd-wd*.5,0)/70)+.55*(vn(Xd/190,Yd/190)-.5)+.35*(vn(Xd/60,Yd/60)-.5)-1.1*ss(120,230,dd)*ss(900,2200,rA)*(.4+.9*vn(Xd/310+5,Yd/310))
sk=SL-.9-4.5*ss(300,760,dn)-26*ss(700,1900,dn); mo=G<SL+.6; zat=ss(1700,1000,np.hypot(Xd-20900,Yd+14250)); pl=SL-1.+(row-SL+1.)*ss(.50,.68,ob); mors=np.maximum(np.maximum(G,sk),np.where(ob>.5,pl,-1e9)); mors=np.maximum(mors,SL-1.3+zat*(.5+1.7*vn(Xd/230+3,Yd/230))-60*(1-zat))
zl_=G+(np.minimum(G,np.maximum(row,SL+.5)+ss(0,900,-((Xd-AP[0])*np.cos(np.radians(K0))+(Yd-AP[1])*np.sin(np.radians(K0)))+500)*40)-G)*ss(.35,.65,ob); Gn=mors+(zl_-mors)*ss(SL-.2,SL+1.6,cv2.GaussianBlur(G.astype(np.float32),(0,0),2.))
kor=SL-(1.8+wd*.034)*np.clip(1-(dd/(wd*.5))**2.5,0,1)-.25; bok=SL-.25+np.maximum(dd-wd*.5,0)*.09; Gn=np.where(dd<wd*.5,np.minimum(Gn,kor),np.where(dd<wd*.5+45,np.minimum(Gn,bok+ss(12,45,dd-wd*.5)*30),Gn)); 
LK=np.array([[-430,60],[-370,150],[-290,195],[-190,180],[-110,120],[-50,40],[10,-40]],float)+AP; LK=np.vstack([np.linspace(LK[k],LK[k+1],8,endpoint=False) for k in range(len(LK)-1)]); dl_,il_=cKDTree(LK).query(np.stack([Xd.ravel(),Yd.ravel()],1),workers=-1); dl_=dl_.reshape(Xd.shape); f_=il_.reshape(Xd.shape)/len(LK)   # łącznik: stary nurt rzeki z głównym korytem delty
Gn=np.minimum(Gn,np.where(dl_<100,SL-1.9-2.2*f_+(3.5+3.5*(1-f_))*(dl_/62)**2.4,1e9)); wg=ss(23950,23500,Xd); Gn=G+(Gn-G)*wg; H[:NYd,c0:]=Gn; dl=(ob>.4)&(wg>.3)

# poziom rzeki przed deltą: schodzi do poziomu morza w głównym korycie, a niżej wodę daje już samo morze
WO=wz('woda.webp')*.01+400; c4=(np.arange(1024)+.5)*48-S/2; X4,Y4=np.meshgrid(c4,(np.arange(2048)+.5)*48-S/2); dl4,il4=cKDTree(LK).query(np.stack([X4.ravel(),Y4.ravel()],1)); dl4=dl4.reshape(X4.shape); f4=il4.reshape(X4.shape)/(len(LK)-1); wzd=(X4-AP[0])*np.cos(np.radians(K0))+(Y4-AP[1])*np.sin(np.radians(K0)); r4=np.hypot(X4-AP[0],Y4-AP[1])
WO=np.where((dl4<420)&(WO>401),WO+(SL+.03-WO)*ss(.05,.95,f4),WO); WO=np.where((wzd>70)&(r4<4600)&(WO>401),400,WO); zap('woda.webp',WO,.01,400)

# ---------- mapy towarzyszące ----------
def ao(z):
    h,w=z.shape; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32)); s=np.zeros_like(z); f=((X+Y)%2)*.5
    for a in range(12):
        t=(a+f)*.5235988; c,e=np.cos(t),np.sin(t); m=np.zeros_like(z); R=1.2
        while R<130: m=np.maximum(m,(cv2.remap(z,np.trunc(X+c*R),np.trunc(Y+e*R),cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)-z)/(R*24)); R*=1.42
        s+=1/(1+m*m)
    return s/12*255
j2=(j1+400)//2*2; AO=g8('ao.webp'); AO[:j2//2]+=(ao(half(H[:j2]))-ao(half(H0[:j2]))); sp=g8('splyw.webp'); ps=g8('piasek.webp'); os_=g8('osad.webp'); s_=np.s_[j0//2:j1//2,:i1//2]; hf=lambda a:half(a.astype(np.float32))
rm=hf(ss(1.6,.6,dR/np.maximum(wR+7,9))); sp[s_]=np.maximum(sp[s_],rm*(.44+.12*np.clip(hf(wR)/10,0,1))*255); os_[s_]=np.maximum(os_[s_],hf(ss(W.reshape(dR.shape)*1.5,W.reshape(dR.shape)*.6,dR)*(1-.6*tR))*188)
e_=np.s_[:NYd//2,c0//2:]; ps[e_]=np.where(hf(dl)>.5,120,ps[e_]); os_[e_]=np.where(hf(dl)>.5,170,os_[e_])
c=(np.arange(2048)+.5)*120-122880; X2,Y2=np.meshgrid(c,c); W2=wz('swiat.webp')+cv2.remap(cv2.GaussianBlur(H-H0,(0,0),4),((X2+S/2)/12-.5).astype(np.float32),((Y2+S/2)/12-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
# czas dojścia fali: nowy brzeg delty, koryta traktowane jak ląd
Br=cv2.imread(ORG+'brzeg.webp',-1); T0=(Br[:,:,1].astype(np.float32)*256+Br[:,:,2])*.02-70; zz=half(np.where(np.pad(dl,((0,0),(c0,0))),np.maximum(H[:NYd],SL+.5),H[:NYd]).astype(np.float32)); ny,nx=zz.shape; lad=cv2.morphologyEx((zz>SL).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9))); h=np.maximum(SL-zz,.45); om=2*np.pi/11; ko=om*om/9.81; cp=om/(ko/np.sqrt(np.tanh(ko*h))); dk=cv2.distanceTransform(1-lad,cv2.DIST_L2,5)*24; dkl=cv2.distanceTransform(lad,cv2.DIST_L2,5)*24
@njit
def zamiataj(T,f,st,n):
    ny,nx=T.shape
    for q in range(n):
        for a in range(4):
            for jj in range(ny):
                j=jj if a<2 else ny-1-jj
                for ii in range(nx):
                    i=ii if a%2==0 else nx-1-ii
                    if st[j,i]: continue
                    x=min(T[j,i-1] if i>0 else 1e9,T[j,i+1] if i<nx-1 else 1e9); y=min(T[j-1,i] if j>0 else 1e9,T[j+1,i] if j<ny-1 else 1e9); F=f[j,i]
                    t=min(x,y)+F if abs(x-y)>=F else .5*(x+y+np.sqrt(2*F*F-(x-y)**2))
                    if t<T[j,i]: T[j,i]=t
Ts=np.where(lad>0,0,np.where(dk<30,1.5*dk/cp,1e6)).astype(np.float64); zamiataj(Ts,24./cp,(lad>0)|(dk<30),5); Ts=cv2.GaussianBlur(np.where(lad>0,-np.minimum(dkl,150)/2.5,Ts).astype(np.float32),(0,0),1.6)[:608]; xb=(np.arange(2048)+.5)*24-S/2; mb=ss(18300,19000,xb)[None]; T1_=T0*(1-mb)+Ts*mb
zap('wys.webp',H[:4096],.08,400); zap('wys2.webp',H[4096:],.08,400); zap('swiat.webp',W2,1.,0); zap('brzeg.webp',T1_,.02,-70,Br[:,:,0]); zap8('ao.webp',AO,90); zap8('splyw.webp',sp,90); zap8('piasek.webp',ps,90); zap8('osad.webp',os_,87)
json.dump(dict(rzeki=[dict(l=q['l'],p=[int(round(v)) for v in np.stack([q['X']*10,q['Y']*10],1).ravel()],z=[round(float(v),2) for v in q['r']],w=[round(float(v),2) for v in q['w']],t=[round(float(v),2) for v in q['t']],st=q['st']) for q in RZ],delta=dict(x=float(AP[0]),y=float(AP[1]),r=round(float(DS.max())),k=K0)),open(D+'dane/rzeki.json','w'),separators=(',',':'))
# próg wielkiego wodospadu w danych uskoków
t=open(ORG+'rzezba-dane.js').read(); U=json.loads(re.search(r'USK = (.*);',t).group(1)); PA=json.loads(re.search(r'PAS = ([\s\S]*?);\n',t).group(1)); uu=np.arange(-LF,LF+1,20.); vv=linia(uu,sF); tt=HW*np.maximum(1-(uu/LF)**2,0)**.42; kk,aa,bb=talus(uu,tt,sF); PA.append([[round(float(z_),1) for z_ in bil(H,(CF[0]+uu*cF-(vv+q)*nF)[None],(CF[1]+uu*nF+(vv+q)*cF)[None])[0]] for q in (45,-(aa+bb+30))]); U.append(QF)
i_=t.index('export const PAS'); j_=t.index('export const PAG'); t=re.sub(r'USK = .*;',lambda m:'USK = '+json.dumps(U,separators=(',',':'))+';',t[:i_]).replace('(ostatni to klif nadmorski)','(piąty to klif nadmorski, szósty próg wielkiego wodospadu)')+'export const PAS = '+json.dumps(PA,separators=(',',':')).replace(']],',']],\n')+';\n'+t[j_:]; open(D+'src/rzezba-dane.js','w').write(t)
np.save(T+'Hr.npy',H)
