"""Płaskowyż na wzór Wyżyny Kolorado, w północno-wschodnim rogu mapy i dalej poza nią: progi skalne, góry stołowe i iglice na przedpolu, wcięte meandry.
   python3 plaskowyz.py <folder z dane/mapy z commitu f66dae0>
Zapisuje mapy wys2, ao, osad, splyw, swiat, nową b9 (gdzie jest płaskowyż: czerwony — mapa szczegółowa, zielony — cały świat) i wypisuje wymiary do opisów. Uruchamiać po przejscia.py.
Wymiary z natury: ostańce Monument Valley do 300 m (pokrywa, pionowy klif piaskowca, stok z łupku), Goosenecks: kanion ok. 300 m, bieg ok. 4 razy dłuższy od linii prostej.
Poziomy warstw są wspólne dla całego obszaru, więc wierzchołki ostańców leżą na wysokości dawnej powierzchni."""
import cv2,json,os,sys,numpy as np
from scipy.spatial import cKDTree
D=os.path.dirname(os.path.abspath(__file__))+'/../../dane/mapy/'; ORG=sys.argv[1]+'/'; S=49152.; N=2048
def wz(f): a=cv2.imread(ORG+f,-1); return a[:,:,1].astype(np.float32)*256+a[:,:,2]
def zap(f,a,st,b0): q=np.clip(np.round((a-b0)/st),0,65535).astype(np.uint16); cv2.imwrite(D+f,np.dstack([np.zeros(q.shape,np.uint8),(q>>8).astype(np.uint8),(q&255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,101])
g8=lambda f:cv2.imread(ORG+f,0).astype(np.float32); bl=lambda a,s:cv2.GaussianBlur(np.float32(a),(0,0),s); half=lambda a:cv2.resize(np.float32(a),(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); fr=lambda x:x-np.floor(x)
def h2(x,y): a,b=fr(x*.1031),fr(y*.1031); c=a; d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33); return fr((a+d+b+d)*(c+d))
def vn(x,y): i,j=np.floor(x),np.floor(y); x,y=x-i,y-j; x=x*x*(3-2*x); y=y*y*(3-2*y); return (h2(i,j)*(1-x)+h2(i+1,j)*x)*(1-y)+(h2(i,j+1)*(1-x)+h2(i+1,j+1)*x)*y
def fb(x,y,n=4):
    a=0.;w=.5
    for i in range(n): a=a+w*vn(x,y); x,y=1.6*x+1.2*y+7.3,-1.2*x+1.6*y+7.3; w*=.5
    return a
H=np.vstack([wz('wys.webp'),wz('wys2.webp')])*.08+400; H0=H.copy(); W0=wz('swiat.webp')*.1; r12=lambda v:int((v+S/2)/12)
Y0,X0=57600,3000; j0,i0=r12(Y0)//2*2,r12(X0)//2*2; k=np.s_[j0:8192,i0:4096]; h0=H[k].copy(); ny,nx=h0.shape
x6=(np.arange(nx*2)+.5)*6+i0*12-S/2; y6=(np.arange(ny*2)+.5)*6+j0*12-S/2; X,Y=np.meshgrid(x6,y6)                 # maska krawędzi co 6 m
KR=(15600.,67200.); dk=np.hypot(X-KR[0],Y-KR[1])

# ---------- krawędź płaskowyżu ----------
n1=fb(X/5200+3,Y/5200)-.47; n2=fb(X/1500+8,Y/1500+2)-.47; n3=fb(X/400,Y/400+5)-.47; n4=fb(X/110+1,Y/110)-.47
F=np.minimum(Y-(63900+2700*ss(16500,21500,X)),1.0*(X-8300)); F=F+2600*n1+1300*n2+330*n3+42*n4+2600*ss(3600,1700,dk)
zl=np.abs(fb(X/2100+21,Y/2100+4)-.48)+.10*(fb(X/300,Y/300+9)-.47); F=np.minimum(F,(zl-.052*ss(2600,200,F))*9000+4000*ss(1200,3000,F)+4000*ss(3000,2200,dk))   # wąwozy ślepe wcinające się od krawędzi

# ---------- wcięte meandry: krzywa o sinusoidalnym kierunku ----------
s=np.arange(0,60000,10.); L=4100.; om=1.80*(1+.07*np.sin(s/5200+1)); fz=2*np.pi*s/L+.5*np.sin(s/6100); th=-np.pi/2+om*np.sin(fz)+.10*np.sin(s/9000); px=12250+np.cumsum(np.cos(th))*10; py=np.cumsum(np.sin(th))*10; i_=np.argmin(np.abs(fz-np.pi*2)); py+=73400-py[i_]; q=py>62600; px,py,s=px[q],py[q],s[q]
P=np.stack([px,py],1); T=cKDTree(P); dr,ii=T.query(np.stack([X.ravel(),Y.ravel()],1),distance_upper_bound=2600); dr=np.where(np.isfinite(dr),dr,2600).reshape(X.shape).astype(np.float32); ii=np.minimum(ii,len(P)-1).reshape(X.shape); sr=s[ii]
odl=np.hypot(*(P[-1]-P[0])); print('meandry: bieg',round((s[-1]-s[0])/1000,1),'km, prosto',round(odl/1000,1),'km, krętość',round((s[-1]-s[0])/odl,1))
wR=228+34*np.sin(sr/900)+110*n3+26*n4; F=np.minimum(F,dr-wR)
# wąwóz bez wylotu na równinę nie mógłby powstać: zostają tylko połączone
m_=(F[::2,::2]<=0).astype(np.uint8); _,lb,st,_=cv2.connectedComponentsWithStats(m_); gl=1+st[1:,4].argmax(); slepe=(m_>0)&(lb!=gl); F=np.where(cv2.resize(cv2.dilate(slepe.astype(np.uint8),np.ones((5,5))),(X.shape[1],X.shape[0]),interpolation=cv2.INTER_NEAREST)>0,80+40*n3,F)

# ---------- góry stołowe, ostańce i iglice ----------
rng=np.random.default_rng(7); OST=[(9200,61000,620,420,.35),(13900,61150,760,430,-.2),(17300,62250,520,380,.6),(11300,60300,190,130,.2),(11950,60750,170,115,1.1),(12050,59900,105,85,0),(8150,62500,210,150,.8),(15600,60350,150,110,.4),(16150,60800,120,85,1.4),(15200,62350,230,150,-.5),(10350,62300,170,120,.1),(7300,61400,85,70,0)]
IGL=[(11640,59750,34,30),(11780,59640,26,24),(11560,59600,22,20),(10550,61150,30,26),(10660,61240,24,22),(16600,60150,36,28),(16700,60260,24,24),(14700,60150,30,26),(7550,61900,28,26),(17900,61250,30,27)]
def bryla(x,y,a,b,kt): c,e=np.cos(kt),np.sin(kt); u,v=(X-x)*c+(Y-y)*e,-(X-x)*e+(Y-y)*c; r=(np.abs(u/a)**2.6+np.abs(v/b)**2.6)**(1/2.6); return (1-r)*min(a,b)
for x,y,a,b,kt in OST: F=np.maximum(F,bryla(x,y,a,b,kt)+min(a,b)*(.9*n3+.35*n4))
for x,y,a,b in IGL: F=np.maximum(F,bryla(x,y,a,b,0)+8*n4)

# ---------- drugi próg: jasny piaskowiec w głębi ----------
G=np.minimum(Y-70900,X-13600)+3600*(fb(X/3100+31,Y/3100+6)-.47)+1700*n2+420*n3+30*n4; G=np.minimum(G,(dk-3600)); G=np.minimum(G,dr-1500)

def odleglosc(F):
    m=(F>0).astype(np.uint8); return (cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5))*6.
def zejscie(d,p): return np.interp(d,[a for a,_ in p],[b for _,b in p])
n5=fb(X/62+4,Y/62)-.47; rid=1-np.abs(2*fb(X/170+7,Y/170)-.94)*2.2                                                    # spękania klifu i żleby na stokach
def profil(dF,PR,cl): d=np.maximum(-dF,0); d=d+np.where(d>0,1,0)*(26*n5+13*n4)*ss(0,14,d)*ss(cl*2.4,cl,d); d=np.maximum(d,0); return zejscie(d*(1-.30*np.clip(rid,-1,1)*ss(cl,cl+80,d)*ss(700,300,d))*(1+.75*n3*ss(cl,cl+120,d)+.35*n2*ss(cl,cl+120,d)),PR)
# pokrywa 14 m, klif 126 m, stok z łupku z ławicami, potem łagodny stok podnóża
PR1=[(0,0),(3,13),(13,16),(26,140),(40,150),(95,186),(99,196),(165,238),(169,250),(255,302),(259,312),(360,352),(620,392),(1100,425),(2000,455),(9000,480)]
PR2=[(0,0),(10,8),(22,30),(38,100),(56,150),(90,168),(200,188),(900,204),(4000,206)]
dF=odleglosc(F); dG=odleglosc(G); Z1=profil(dF,PR1,30); Z2=profil(dG,PR2,50)
W=half(Z1); W2=half(Z2); dF2,dr2,sr2=half(dF),half(dr),half(sr); Xh,Yh=half(X),half(Y)
kr=np.hypot(Xh-KR[0],Yh-KR[1]); w=1/(1+(kr<3600)*1e6).astype(np.float32); baza=bl(h0*w,40)/np.maximum(bl(w,40),1e-6); baza=np.where(kr<9000,np.where(w>.5,baza,bl(baza,60)),baza); drob=h0-baza
WZ=1096.+(Xh-14000)*.0011+(Yh-64000)*.0042                                                                             # dawna powierzchnia, warstwy lekko pochylone
skala=(3.6*(fb(Xh/260,Yh/260+1)-.47)*2+7*(fb(Xh/900+3,Yh/900)-.47)*2)*ss(0,60,dF2)-5*np.exp(-np.maximum(dF2,0)/22)*(dF2>0)  # naga skała na wierzchu: łagodne garby
gora=WZ-W+skala+np.maximum(206-W2,0)*ss(200,500,dF2)*(dF2>0); r_=gora-baza; nog=np.where(r_>40,r_,40*np.exp(np.clip((r_-40)/40,-6,0))); nowe=baza+nog*1+drob*np.where(kr<4200,1,ss(120,20,r_)*.8+.2)
nowe=nowe-40*np.exp(np.clip((r_-40)/40,-9,0))*ss(-60,-240,r_)
dno=np.interp(sr2,[s[0],s[-1]],[838,800]); dno=dno+1.6*(fb(Xh/90,Yh/90)-.47)+np.maximum(dr2-40,0)*.05-90*ss(64600,63300,Yh); nowe=np.where((dr2<420)&(dF2<0),np.maximum(nowe,dno),nowe)
rg=ss(X0,X0+1800,Xh)*ss(Y0,Y0+900,Yh)*(1-ss(17000,18200,Xh)*ss(62700,61500,Yh)); H[k]=h0*(1-rg)+nowe*rg; maska=np.clip(ss(30,75,r_)+.0,0,1)*rg
hal=np.clip(ss(1500,100,-dF2+900*(half(n2)+half(n3)))*.85,0,1)*(dF2<=0)*rg*ss(58600,59600,Yh); maska=np.maximum(maska,hal)
wys=H[k]; print('wierzch',np.percentile(wys[dF2>300],[5,50,95]).round(),'nad równiną',(np.median(wys[dF2>300])-np.median(baza)).round(),'głębokość meandrów',np.median((WZ-dno)[dr2<30]).round(),(WZ-dno)[(dr2<30)&(Yh>66500)].min().round(),(WZ-dno)[(dr2<30)&(Yh>66500)].max().round())
for x,y,a,b,kt in OST: q=np.hypot(Xh-x,Yh-y); print('ostaniec',x,y,'wierzch',wys[q<max(a,60)].max().round(),'nad podnóżem',(wys[q<max(a,60)].max()-np.percentile(wys[(q>a+700)&(q<a+1200)],20)).round())

# ---------- świat: płaskowyż dalej na wschód i północ (te same wzory w narzedzia/przejscia.mjs i src/kraina.js) ----------
c=(np.arange(N)+.5)*120-122880; XW,YW=np.meshgrid(c,c)
def zwP(x,y):
    a=np.maximum(y-73400,0); x1=x+2300*ss(0,11000,a)+300*np.sin(a/1300); y1=y-2*a; b=np.maximum(x1-24000,0); return x1-2*b,y1-1500*ss(0,12000,b)-260*np.sin(b/1500)*ss(0,900,b)
bx=ss(4500,7500,XW)*ss(45500,42000,XW)*ss(88000,84500,YW)*ss(63500,65200,YW); a,b=zwP(XW,YW); HB=bl(H,4.5)
xx=(np.arange(4096)+.5)*12-S/2-KR[0]; yy=(np.arange(r12(60500),8192)+.5)*12-S/2-KR[1]; xk=np.s_[r12(60500):8192,r12(9500):r12(21500)]; kk=np.hypot(xx[xk[1]][None],yy[:,None]); HK=H.copy(); wz_=1096.+(xx[xk[1]][None]+KR[0]-14000)*.0011+(yy[:,None]+KR[1]-64000)*.0042; f=ss(3600,2600,kk); o_=HK[xk]; HK[xk]=np.where(kk<1130,wz_,np.where(o_>wz_-18,o_*(1-f)+wz_*f,o_))    # odbicia bez krateru: drugi taki obok byłby nieprawdziwy
# brzeg mapy szczegółowej też z odbicia, żeby po obu stronach krawędzi było to samo
for A,kk in ((H,12),):
    y_,x_=np.meshgrid((np.arange(r12(63600),8192)+.5)*12-S/2,(np.arange(r12(7600),4096)+.5)*12-S/2,indexing='ij'); m=(np.maximum(x_-24000,y_-73400)>0); a2,b2=zwP(x_,y_); v=cv2.remap(HK,((a2+S/2)/12-.5).astype(np.float32),((b2+S/2)/12-.5).astype(np.float32),cv2.INTER_LINEAR); f=ss(63600,65200,y_)*ss(7600,9000,x_)*m; A[r12(63600):8192,r12(7600):4096]=A[r12(63600):8192,r12(7600):4096]*(1-f)+v*f
y_=r12(63600); HK[y_:]=np.where(np.maximum(((np.arange(4096)+.5)*12-S/2)[None]-24000,((np.arange(y_,8192)+.5)*12-S/2)[:,None]-73400)>0,H[y_:],HK[y_:])
HB=bl(HK,4.5); g_=lambda A,k,o=0:cv2.remap(A,((a+S/2)/k-.5).astype(np.float32),((b+S/2-o)/k-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); W1=W0*(1-bx)+g_(HB,12)*bx
M=np.zeros((8192,4096),np.float32); M[k]=maska; M24=half(M); mw=g_(bl(M24,1.5),24)*np.maximum(bx,(np.abs(XW)<24576)*(YW<73728)*1.); mi=cv2.resize(M[4096:],(2048,2048),interpolation=cv2.INTER_AREA)
def ao(z):
    h,w=z.shape; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32)); s=np.zeros_like(z); f=((X+Y)%2)*.5
    for a in range(12):
        t=(a+f)*.5235988; c,e=np.cos(t),np.sin(t); m=np.zeros_like(z); R=1.2
        while R<130: m=np.maximum(m,(cv2.remap(z,np.trunc(X+c*R),np.trunc(Y+e*R),cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)-z)/(R*24)); R*=1.42
        s+=1/(1+m*m)
    return s/12*255
AO=g8('ao.webp'); SP=g8('splyw.webp'); OD=g8('osad.webp'); q=np.s_[(j0-300)//2:4096,(i0-300)//2:2048]; Q=np.s_[(j0-300)//2*2:8192,(i0-300)//2*2:4096]; AO[q]=np.clip(AO[q]+ao(half(H[Q]))-ao(half(H0[Q])),0,255); m=M24[q]; SP[q]*=1-m; OD[q]=OD[q]*(1-m)+110*m
kn=np.zeros((8192,4096),np.float32); kn[k]=ss(46,20,dr2)*(dF2<0)*rg; SP=np.maximum(SP,half(kn)*.66*255)                        # piaszczyste, suche dno meandrów
zap('wys2.webp',H[4096:],.08,400); zap('swiat.webp',W1,.1,0)
for f,A,q in (('ao.webp',AO,90),('splyw.webp',SP,90),('osad.webp',OD,87)): cv2.imwrite(D+f,np.uint8(np.clip(A,0,255)+.5),[cv2.IMWRITE_WEBP_QUALITY,q])
cv2.imwrite(D+'b9.webp',np.uint8(np.clip(np.dstack([mi*0,mw,mi]),0,1)*255+.5),[cv2.IMWRITE_WEBP_QUALITY,92]); np.savez('/tmp/plaskowyz.npz',H=H[k],W=W1,mw=mw,mi=mi,P=P)
print('zmiana poza obszarem',np.abs(H-H0)[:r12(Y0)-1].max())
