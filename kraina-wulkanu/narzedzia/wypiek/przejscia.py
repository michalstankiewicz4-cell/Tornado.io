"""Płynne przejścia między krainami: to, co kończyło się równo na krawędzi mapy szczegółowej (24,6 km od środka), ma dalszy ciąg na mapie świata.
   python3 przejscia.py <folder z dane/mapy z commitu 8680709>
Zapisuje mapy wys, wys2, woda, ao, splyw, osad, piasek, swiat (krok 0,1 m) i dwie nowe na cały świat, 2048 x 2048 po 120 m:
b7 = lód, płaskowyż kanionu, piasek; b8 = kierunek spływu lodu (x, y), odległość od rzeki (1 = nurt, 0 = 600 m i dalej). Uruchamiać po rzeki.py, zbocza.py i zatkaj.py.
Lód: bilans masy (przyrost powyżej linii wiecznego śniegu, topnienie poniżej) zsumowany w dół po spływie. Rzeka z kanionu do morza: najniższa droga po terenie."""
import cv2,heapq,os,sys,numpy as np
from numba import njit
from scipy.ndimage import gaussian_filter1d
D=os.path.dirname(os.path.abspath(__file__))+'/../../dane/mapy/'; ORG=sys.argv[1]+'/'; S=49152.; SL=722.; N=2048
def wz(f): a=cv2.imread(ORG+f,-1); return a[:,:,1].astype(np.float32)*256+a[:,:,2]
def zap(f,a,st,b0): q=np.clip(np.round((a-b0)/st),0,65535).astype(np.uint16); cv2.imwrite(D+f,np.dstack([np.zeros(q.shape,np.uint8),(q>>8).astype(np.uint8),(q&255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,101])
def zap3(f,r,g,b,q=92): cv2.imwrite(D+f,np.uint8(np.clip(np.dstack([b,g,r]),0,1)*255+.5),[cv2.IMWRITE_WEBP_QUALITY,q])
g8=lambda f:cv2.imread(ORG+f,0).astype(np.float32); bl=lambda a,s:cv2.GaussianBlur(np.float32(a),(0,0),s)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); fr=lambda x:x-np.floor(x)
def h2(x,y): a,b=fr(x*.1031),fr(y*.1031); c=a; d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33); return fr((a+d+b+d)*(c+d))
def vn(x,y): i,j=np.floor(x),np.floor(y); x,y=x-i,y-j; x=x*x*(3-2*x); y=y*y*(3-2*y); return (h2(i,j)*(1-x)+h2(i+1,j)*x)*(1-y)+(h2(i,j+1)*(1-x)+h2(i+1,j+1)*x)*y
def fb(x,y,n=4):
    a=0.;w=.5
    for i in range(n): a=a+w*vn(x,y); x,y=1.6*x+1.2*y+7.3,-1.2*x+1.6*y+7.3; w*=.5
    return a
H=np.vstack([wz('wys.webp'),wz('wys2.webp')])*.08+400; W0=wz('swiat.webp'); AO=g8('ao.webp'); PS=g8('piasek.webp')
c=(np.arange(N)+.5)*120-122880; X,Y=np.meshgrid(c,c); wsp=lambda x,k:((x+S/2)/k-.5).astype(np.float32)
W=np.clip(bl(W0,1.2),W0-.5,W0+.5)                      # bez schodków co 1 m

# ---------- zakładki piasku na zboczu przy klifie: progi po starym wycięciu wydm ----------
k_=np.s_[int((-20100+S/2)/12):int((-18700+S/2)/12),int((-6600+S/2)/12):int((-3000+S/2)/12)]; h=H[k_].copy(); gy,gx=np.gradient(h,12.); gy2=bl(np.hypot(gx,gy),1); xk=np.arange(h.shape[1])*12-6600.; yk=np.arange(h.shape[0])*12-20100.
m=bl(cv2.dilate((gy2>.5).astype(np.uint8)*((yk[:,None]>-19480)&(yk[:,None]<-19110)).astype(np.uint8),np.ones((9,9))),4); m=np.clip(m*1.5,0,1)*ss(-6600,-6300,xk)[None]*ss(-3000,-3200,xk)[None]*ss(-19520,-19470,yk)[:,None]*ss(-18700,-18800,yk)[:,None]; H[k_]=h*(1-m)+bl(h,8)*m; print('zakładki piasku',int((m>.5).sum()),'komórek')

# ---------- białe wydmy: dalej na wschód, coraz niższe (przesunięty wzór pola, nie odbity: zawietrzne stoki mają patrzeć w tę samą stronę) ----------
XM=23300.; TD=4100.; py=ss(44500,45800,Y)*ss(63500,62200,Y)
def dalej(A,x,y,k): f=lambda n:cv2.remap(A,wsp(x-TD*n,k),wsp(y+900*n,k),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); w=ss(XM+TD-900,XM+TD-100,x); return f(1)*(1-w)+f(2)*w
def dolej(A,k):
    a,b,i=int((44500+S/2)/k),int((63500+S/2)/k),int((XM-700+S/2)/k); s2=np.s_[a:b,i:int(S/k)]; q,p=np.meshgrid((np.arange(i,int(S/k))+.5)*k-S/2,(np.arange(a,b)+.5)*k-S/2); f=ss(44500,45800,p)*ss(63500,62200,p)*ss(XM-700,XM,q); A[s2]=A[s2]*(1-f)+f*dalej(A.copy(),q,p,k)
PS_=PS.copy(); lacz=lambda x,y:cv2.remap(PS_,wsp(np.minimum(x,XM-150),24),wsp(y,24),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*ss(27200,24600,x+2600*(fb(x/1900+3,y/1900)-.47))   # piasek łączy oba pola
dolej(H,12); dolej(AO,24); dolej(PS,24); i_=int((XM-700+S/2)/24); a_,b_=int((44500+S/2)/24),int((63500+S/2)/24); q_,p_=np.meshgrid((np.arange(i_,2048)+.5)*24-S/2,(np.arange(a_,b_)+.5)*24-S/2); PS[a_:b_,i_:]=np.maximum(PS[a_:b_,i_:],lacz(q_,p_)*ss(44500,45800,p_)*ss(63500,62200,p_))
def odbij(x,y,xm,g): return np.where(x>xm,2*xm-x,x),y+g(x)
XC=24000.; gc=lambda x:5600*ss(0,10500,x-XC)+520*np.sin(np.maximum(x-XC,0)/1100.)
def odb(A,k,m=cv2.INTER_LINEAR): a,b,i=int((26000+S/2)/k),int((45500+S/2)/k),int(XC+S/2)//k-2; q,p=np.meshgrid((np.arange(i,int(S/k))+.5)*k-S/2,(np.arange(a,b)+.5)*k-S/2); f=ss(26000,26400,p)*ss(45500,45100,p)*(q>XC); f=np.where(f>.5,1,0) if m==cv2.INTER_NEAREST else f; u,v=odbij(q,p,XC,gc); s2=np.s_[a:b,i:int(S/k)]; A[s2]=A[s2]*(1-f)+f*cv2.remap(A.copy(),wsp(u,k),wsp(v,k),m)
odb(H,12); SP=g8('splyw.webp'); OD=g8('osad.webp'); WO=wz('woda.webp')*.01+400
for A in (AO,SP,OD): odb(A,24)
odb(WO,48,cv2.INTER_NEAREST)
HB=bl(H,4.5); pr=cv2.remap(HB,wsp(X,12),wsp(Y,12),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); w=ss(23900,24300,X); mg=pr*(1-w)+dalej(HB,X,Y,12)*w; nz=fb(X/3000+3,Y/3000); tg=ss(22800,23100,X)*ss(27900,24700,X+3000*(nz-.45))*py; W=W*(1-tg)+mg*tg
pg_=np.maximum(dalej(PS_,X,Y,24),lacz(X,Y))/255*py*(X>XM)*ss(29000,25600,X+4000*(nz-.45))

# ---------- płaskowyż: kanion biegnie dalej do jego wschodniej ściany ----------
bok=(X>20000)&(X<40000)&(Y>22000)&(Y<50000); PL=(W0>1000)&bok; n,l,st,_=cv2.connectedComponentsWithStats(PL.astype(np.uint8)); PL=l==(1+st[1:,4].argmax()); ca=np.clip(bl(cv2.dilate(PL.astype(np.uint8),np.ones((5,5))),1.),0,1)
a,b=odbij(X,Y,XC,gc); mc=cv2.remap(HB,wsp(a,12),wsp(b,12),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); w1=ss(22700,23000,X)*PL; W=np.where(w1>0,W*(1-w1)+np.minimum(W0,mc)*w1,W)

# ---------- rzeka: przez kanion, potem najniższą drogą do morza ----------
x_=np.arange(24060,36000,120.); inside=[]; y=None
for x in x_:
    j=int(round((x+122880)/120-.5)); k=np.where(PL[:,j])[0]
    if not len(k): break
    xs=2*XC-x; wk_=WO[int((30500+S/2)/48):int((38500+S/2)/48),int((xs+S/2)/48)]; col=HB[int((30500+S/2)/12):int((38500+S/2)/12),int((xs+S/2)/12)]; q=np.arange(len(col))*12+30500.; o=0 if y is None else np.abs(q-(y+gc(x)))*.06; kw=np.where(wk_>401)[0]*48+30524.; kw=kw[np.abs(kw-(y+gc(x)))<420] if y is not None and len(kw) else kw; y=(kw.mean() if len(kw) else q[(col+o).argmin()])-gc(x)
    if not PL[int((y+122880)/120),j]: break
    inside.append((x,y))
R1=np.array(inside); print('kanion dalej do',R1[-1].round())
@njit
def droga(K,s,cel):
    ny,nx=K.shape; d=np.full(ny*nx,1e18); p=np.full(ny*nx,-1); d[s]=0; hp=[(0.0,s)]
    while hp:
        e,k=heapq.heappop(hp)
        if e>d[k]: continue
        j,i=k//nx,k%nx
        if cel[j,i]: break
        for dj in (-1,0,1):
            for di in (-1,0,1):
                a,b=j+dj,i+di
                if (dj or di) and 0<=a<ny and 0<=b<nx:
                    f=e+(dj*dj+di*di)**.5*.5*(K[j,i]+K[a,b]); m=a*nx+b
                    if f<d[m]: d[m]=f; p[m]=k; heapq.heappush(hp,(f,m))
    o=[]
    while k!=-1: o.append(k); k=p[k]
    return np.array(o[::-1])
K=1+np.maximum(bl(W0,3)-758,0)*.09+3.4*np.abs(fb(X/2600+9,Y/2600)-.47)*6+40*(X<26500)+60*(ca>.2); sea=(W0<712)&(Y<0)&(X>26000)
e=R1[-1]+[240,-120]; ij=lambda p:(int((p[1]+122880)/120),int((p[0]+122880)/120)); j,i=ij(e); o=droga(K.astype(np.float64),j*N+i,sea); R2=np.stack([X.ravel()[o],Y.ravel()[o]],1); RR=np.vstack([R1,R2]); u=np.r_[0,np.cumsum(np.hypot(*np.diff(RR,axis=0).T))]; t=np.arange(0,u[-1],60.); g_=lambda q,s:gaussian_filter1d(np.interp(t,u,RR[:,q]),s); wg=ss(u[len(R1)-1]-900,u[len(R1)-1]+500,t); RR=np.stack([g_(q,2.2)*(1-wg)+g_(q,8)*wg for q in (0,1)],1); u=np.r_[0,np.cumsum(np.hypot(*np.diff(RR,axis=0).T))]; print('rzeka do morza',round(u[-1]/1000,1),'km, ujście',RR[-1].round())
lin=np.full((N,N),1,np.uint8); z=np.zeros((N,N),np.float32); P=((RR+122880)/120-.5); 
from scipy.spatial import cKDTree
bx=np.where((X>22000)&(X<RR[:,0].max()+6000)&(Y>RR[:,1].min()-6000)&(Y<46000)); dd,ii=cKDTree(RR).query(np.stack([X[bx],Y[bx]],1),distance_upper_bound=5000); ok=np.isfinite(dd); d=np.full((N,N),1e4,np.float32); zr=np.full((N,N),1e4,np.float32); d[bx]=np.where(ok,dd,1e4); zr[bx]=np.where(ok,np.interp(u,[0,u[-1]-2600,u[-1]-900],[741.5,SL+5.5,SL-1.5])[np.minimum(ii,len(u)-1)],1e4)
w_=250+900*fb(X/2100+31,Y/2100); wk=np.where(ca>.3,140,w_); dol=zr-2.5+2.5*ss(70,190,d)+np.maximum(d-190,0)*.004+np.maximum(d-190-wk,0)*(.05+.16*vn(X/900,Y/900)); W=np.where((d<5000)&(X>24100)&((ca<=.3)|(d<200)),np.minimum(W,dol),W)
rz=np.clip(1-d/600,0,1)*np.where(W0>SL-3,1,.6)

# ---------- pagórki poza mapą: bez równego cięcia ----------
gy,gx=np.gradient(bl(W0,2),120.); pl=(np.hypot(gx,gy)<.022).astype(np.float32)*(W0<900)*(W0>740); baza=bl(W0*pl,22)/np.maximum(bl(pl,22),1e-3)
wsch=ss(26500,28000,X)*ss(41000,39500,X)*ss(45500,47000,Y)*ss(66500,65000,Y)*(1-tg); f=ss(30000,37000,X+5200*(fb(X/2300+5,Y/2300+2)-.45)); W=W*(1-wsch)+wsch*(baza*(1-f)+W*f)
poln=ss(-12500,-9500,X)*ss(44000,40000,X)*ss(73500,74600,Y)*ss(98000,90000,Y); f=ss(75500,86000,Y+7500*(fb(X/2700+2,Y/2700+9)-.45)); W=W*(1-poln)+poln*(baza*(1-f)+W*f)

# ---------- piasek: brzeg z językami i płatami zamiast prostej ----------
xk=(np.arange(2048)+.5)*24-S/2; yk=(np.arange(4096)+.5)*24-S/2; Xk,Yk=np.meshgrid(xk,yk); lad=cv2.resize(H,(2048,4096),interpolation=cv2.INTER_AREA)>SL+6
m0=(PS>70)&lad; d_=cv2.distanceTransform((~m0).astype(np.uint8),cv2.DIST_L2,5)*24.; n1=fb(Xk/2100+4,Yk/2100); n2=fb(Xk/420+1,Yk/420+8); n3=fb(Xk/95,Yk/95+3)
pol=(Yk<-5000); zas=np.where(pol,np.where(Xk<11000,3400*np.maximum(n1-.30,0)*2.1,420.*n1),1500*np.maximum(n1-.30,0)*2.); q=1-d_/np.maximum(zas,60); sl=np.gradient(cv2.resize(bl(H,24),(2048,4096),interpolation=cv2.INTER_AREA),24.); sl=np.hypot(*sl); jez=ss(-.05,.55,q+.9*(n2-.47)+.35*(n3-.47))*ss(.20,.10,sl)
gor=H[::2,::2]; ap=np.where(lad&(d_>0),150*jez*np.clip(q+.35,0,1),0); PS2=np.maximum(PS,ap); PS2=np.where(pol|(Yk>40000),PS2,PS)
dw=cv2.distanceTransform((pg_<.27).astype(np.uint8),cv2.DIST_L2,5)*120.; q=1-dw/np.maximum(4200*np.maximum(nz-.28,0)*2,60); ps_w=np.maximum(pg_*ss(29500,26500,X+4500*(nz-.45)),.6*ss(0,.6,q+.8*(fb(X/900+1,Y/900+8)-.47))*np.clip(q+.35,0,1)*ss(23900,25800,X)*(Y>42000)*(Y<66000))
ps_w=np.maximum(ps_w,ss(SL-1,SL-7,W)*(Y<0)*(bl(W<SL-4,2)>.4)); si=cv2.remap(cv2.resize(PS2,(1024,2048),interpolation=cv2.INTER_AREA)/255,wsp(X,48),wsp(Y,48),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT); inn=(np.abs(X)<24000)&(Y>-24000)&(Y<73000); ps_w=np.where(inn,si,ps_w)

# ---------- lód po zachodniej stronie grzbietu ----------
@njit
def splyw(z):
    ny,nx=z.shape; rcv=np.full(ny*nx,-1); vis=np.zeros((ny,nx),np.uint8); hp=[(0.0,0)]; hp.pop(); o=[]
    for j in range(ny):
        for i in range(nx):
            if j==0 or i==0 or j==ny-1 or i==nx-1: heapq.heappush(hp,(1.0*z[j,i],j*nx+i)); vis[j,i]=1
    while hp:
        e,k=heapq.heappop(hp); o.append(k); j,i=k//nx,k%nx
        for dj in (-1,0,1):
            for di in (-1,0,1):
                a,b=j+dj,i+di
                if 0<=a<ny and 0<=b<nx and not vis[a,b]: vis[a,b]=1; rcv[a*nx+b]=k; heapq.heappush(hp,(max(e+.01,z[a,b]),a*nx+b))
    return np.array(o),rcv
g_=np.s_[1150:2048,560:1060]; zz=bl(W,1.)[g_].astype(np.float64); Xg,Yg=X[g_],Y[g_]; zimno=ss(31000,41000,Yg+5000*(fb(Xg/4000,Yg/4000+6)-.47))*ss(90000,74000,Yg+9000*(fb(Xg/5000+4,Yg/5000)-.47)); ELA=2850-900*zimno+260*(fb(Xg/1700,Yg/1700+3)-.47)
b=np.clip((zz-ELA)/500,-1.2,1.)*(zimno>.05); o,rcv=splyw(zz); q=np.zeros(zz.size); br=b.ravel()
@njit
def lodz(o,rcv,b,q):
    for k in o[::-1]:
        q[k]=max(q[k]+b[k]*(1. if b[k]>0 else 2.2+.15*q[k]),0.)
        if rcv[k]>=0: q[rcv[k]]+=q[k]
lodz(o,rcv,br,q); q=q.reshape(zz.shape); gy,gx=np.gradient(zz,120.); s_g=np.hypot(gx,gy); koryto=(q>14).astype(np.uint8); dl,lb=cv2.distanceTransformWithLabels(1-koryto,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); kk=np.zeros(lb.max()+1); kq=np.zeros(lb.max()+1); kk[lb[koryto>0]]=zz[koryto>0]; kq[lb[koryto>0]]=q[koryto>0]
jz=ss(1.,.55,dl*120/(120+34*np.sqrt(kq[lb])))*ss(150,60,zz-kk[lb]); pole=ss(0,.35,b)*ss(.75,.45,s_g); ld=np.clip(bl(np.maximum(jz,pole)*(zimno>.05),.8)*1.15,0,1); L=np.zeros((N,N),np.float32); L[g_]=ld
B0=cv2.imread(ORG+'b0.webp',0).astype(np.float32)/255; Li=cv2.remap(bl(B0,2),((X+S/2)/24-.5).astype(np.float32),((Y-S/2)/24-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT); L=np.where(inn&(Y>25000),Li,L); print('lód poza mapą',round(float((L[~inn]>.5).sum()*.0144)),'km2')
wy=bl(W,3); gy,gx=np.gradient(wy,120.); ng=np.hypot(gx,gy)+1e-5; ma=cv2.dilate((L>.03).astype(np.uint8),np.ones((5,5)))>0; dx,dy=[np.where(ma,-g/ng*.5+.5,.5) for g in (gx,gy)]

zap('wys.webp',H[:4096],.08,400); zap('wys2.webp',H[4096:],.08,400); zap('swiat.webp',W,.1,0); zap('woda.webp',WO,.01,400)
for f,a,q in (('ao.webp',AO,90),('piasek.webp',PS2,90),('splyw.webp',SP,90),('osad.webp',OD,87)): cv2.imwrite(D+f,np.uint8(np.clip(a,0,255)+.5),[cv2.IMWRITE_WEBP_QUALITY,q])
zap3('b7.webp',L,ca,ps_w); zap3('b8.webp',dx,dy,rz,101)
np.savez('/tmp/przejscia.npz',W=W,L=L,ca=ca,ps=ps_w,rz=rz,PS=PS2,RR=RR)
