"""Pagórki i uskoki: dopisuje je do gotowych map terenu.
   gcc -O3 -march=native -ffast-math -o pagorki pagorki.c -lm
   python3 rzezba.py <mapy sprzed zmiany: folder z dane/mapy z commitu d0e981f> <program pagorki> [folder roboczy]
Zapisuje dane/mapy/{wys,wys2,swiat,ao,splyw,osad}.webp i src/rzezba-dane.js (uskoki i wysokości wzdłuż krawędzi dla procesora).
Wzory linii i przekroju uskoku są w trzech miejscach: tutaj, w narzedzia/rzezba.mjs (karta) i w src/osobliwosci.js (kamera). Zmieniać razem."""
import cv2,json,os,subprocess,sys,numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/../../'; ORG,PRG=sys.argv[1]+'/',sys.argv[2]; T=(sys.argv[3] if len(sys.argv)>3 else '/tmp')+'/'; S=49152.
# x, y środka, kierunek [stopnie], połowa długości, zrzut, przesunięcie w bok, ziarno; strona podniesiona jest na lewo od kierunku
USK=[[16500,-5000,-12,5200,46,70,3],[17900,-5640,-9,1700,13,18,11],[14900,-4250,-15,2100,17,24,23],[700,21300,64,4300,24,62,37]]
def wz(f): a=cv2.imread(ORG+f,-1); return a[:,:,1].astype(np.float32)*256+a[:,:,2]
def zap(f,a,st,b0): q=np.clip(np.round((a-b0)/st),0,65535).astype(np.uint16); cv2.imwrite(D+'dane/mapy/'+f,np.dstack([np.zeros(q.shape,np.uint8),(q>>8).astype(np.uint8),(q&255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,101])
def zap8(f,a,q): cv2.imwrite(D+'dane/mapy/'+f,np.uint8(np.clip(a,0,255)+.5),[cv2.IMWRITE_WEBP_QUALITY,q])
H0=np.vstack([wz('wys.webp'),wz('wys2.webp')])*.08+400; H=H0.copy(); ix=lambda v:int(round((v+S/2)/12))
g8=lambda f:cv2.imread(ORG+f,0).astype(np.float32); splyw,osad=g8('splyw.webp'),g8('osad.webp')

# ---------- pagórki ----------
NX=NY=1216; i0,j0=ix(-7300)//2*2,ix(14600)//2*2; X,Y=np.meshgrid((np.arange(NX)+i0+.5)*12-S/2,(np.arange(NY)+j0+.5)*12-S/2); X=X.astype(np.float32); Y=Y.astype(np.float32)
def sz(L,s): n=int(NX*12/L)+4; return cv2.resize(np.random.default_rng(s).normal(size=(n,n)).astype(np.float32),(NX,NY),interpolation=cv2.INTER_CUBIC)
Z=H[j0:j0+NY,i0:i0+NX].copy(); r=np.hypot((X+100)/6300,(Y-21700)/5600)+.075*sz(2600,1)+.03*sz(900,2); m=np.clip((1-r)/.30,0,1); m=m*m*(3-2*m)
rl=cv2.dilate(Z,np.ones((31,31)))-cv2.erode(Z,np.ones((31,31))); rl=cv2.GaussianBlur(cv2.dilate(rl,np.ones((25,25))),(0,0),16); m*=np.clip((110-rl)/75,0,1)   # omija góry, stok wulkanu i skalną wyspę
U=m*np.clip(.72+.33*sz(2600,3),.35,1.3); U[m<.004]=0; k=np.clip(m*1.5,0,1); base=np.where(m>0,Z*(1-k)+cv2.GaussianBlur(Z,(0,0),14)*k,Z)
np.concatenate([base.ravel(),U.ravel(),(m*(6*sz(420,4)+4*sz(170,5)+1.5*sz(60,6))).ravel()]).astype(np.float32).tofile(T+'we.f32'); subprocess.check_call([PRG,T+'we.f32',T+'wy.f32',str(NX),str(NY)]); z,A=np.fromfile(T+'wy.f32',np.float32).reshape(2,NY,NX)
w=np.clip(m*3,0,1); mx=(np.arange(NX,dtype=np.float32)[None]+w*(9*sz(900,7)+3.5*sz(330,8))).astype(np.float32); my=(np.arange(NY,dtype=np.float32)[:,None]+w*(9*sz(900,9)+3.5*sz(330,10))).astype(np.float32)   # grzbiety nie idą wzdłuż siatki
z=cv2.remap(z,mx,my,cv2.INTER_CUBIC); A=cv2.remap(A,mx,my,cv2.INTER_LINEAR); H[j0:j0+NY,i0:i0+NX]=np.where(m>0,z,Z)
F=cv2.GaussianBlur(np.log2(np.maximum(A,144)/144)/22*255,(0,0),.7); half=lambda a:cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA); s=np.s_[j0//2:(j0+NY)//2,i0//2:(i0+NX)//2]; assert i0%2==0 and j0%2==0,(i0,j0)
mh=half(m); splyw[s]=splyw[s]*(1-mh)+half(F)*mh; kr=cv2.GaussianBlur(z,(0,0),5)-z; osad[s]=osad[s]*(1-mh)+half(np.clip(122+kr*8,85,146))*mh

# ---------- uskoki ----------
fr=lambda x:x-np.floor(x); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def h2(x,y): a,b=fr(x*.1031),fr(y*.1031); c=a; d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33); return fr((a+d+b+d)*(c+d))
def vn(x,y): i,j=np.floor(x),np.floor(y); x,y=x-i,y-j; x=x*x*(3-2*x); y=y*y*(3-2*y); return (h2(i,j)*(1-x)+h2(i+1,j)*x)*(1-y)+(h2(i,j+1)*(1-x)+h2(i+1,j+1)*x)*y
def ln(x,s): i=np.floor(x); f=x-i; return h2(i,s)*(1-f)+h2(i+1,s)*f-.5
def linia(u,s): return 165*ln(u/430,s)+52*ln(u/118,s+1)+9*ln(u/27,s+2)+1.6*ln(u/6.5,s+3)
def zrzut(u,L,t): return t*np.maximum(1-(u/L)**2,0)**1.2
def talus(u,t,s): k=.30+.32*vn(u*.021+3,u*0+s); return k,.10*t+.4,k*t/.66
def przekroj(q,u,t,s,x,y):   # q: odległość od linii, + po stronie podniesionej; wynik 0..1
    e=np.minimum(t/12,1.); q=q+e*(4.2*(vn(x/9,y/9)-.5)+1.6*(vn(x/2.6,y/2.6)-.5)); k,a,b=talus(u,t,s); c=np.clip(-q/a,0,1); n=np.floor(2.5+t/14); c=c+.13/n*np.sin(6.28318*c*n); return np.where(q>-a,1-(1-k)*c,k*np.clip(1-(-q-a)/np.maximum(b,.1),0,1)**1.25)
ZL=[[-3700,15,3.5,.22,1900],[-2050,24,5.5,-.10,2700],[-1250,12,3.,.30,1200],[620,27,6.,-.16,2700],[1480,15,3.6,.12,1500],[3300,20,4.6,-.30,2200]]   # suche łożyska przecięte pierwszym uskokiem: miejsce, półszerokość, głębokość, skos, początek
bil=lambda a,x,y:cv2.remap(a,((x+S/2)/12-.5).astype(np.float32),((y+S/2)/12-.5).astype(np.float32),cv2.INTER_LINEAR)
def uklad(q): a=np.radians(q[2]); return np.cos(a),np.sin(a)
def lozyska(x,y):   # głębokość łożysk i wysokość stożków w układzie pierwszego uskoku, przed przesunięciem; oraz ślad spływu
    q=USK[0]; c,s=uklad(q); dx,dy=x-q[0],y-q[1]; u=dx*c+dy*s; v=-dx*s+dy*c-linia(u,q[6]); o=np.zeros_like(x); w_=np.zeros_like(x)
    for u0,w,g,sk,vp in ZL:
        d=(u-u0-sk*v-150*(vn(v/420,v*0+u0)-.5)-34*(vn(v/95,v*0+u0+5)-.5)); f=np.exp(-np.abs(d/w)**3); gl=g*(1+1.3*np.exp(-np.maximum(v,0)/200)*(v>0))*ss(vp,vp-800,v)*ss(-1500,-350,v); o-=gl*f; w_=np.maximum(w_,np.exp(-(d/(w*.55))**2)*ss(vp,vp-800,v)*ss(-1500,-900,v))
        o+=np.where(v<20,1,0)*(1-f)*g*.9*np.maximum(1-np.hypot(d,(v+60)*.8)/190,0)
    return o,w_
def nalozenie(H,q,pierwszy):
    x0,y0,_,L,t,lat,s=q; c,n=uklad(q); R=5200; i0,i1=max(ix(x0-abs(c)*L-abs(n)*R),0),min(ix(x0+abs(c)*L+abs(n)*R),4096); j0,j1=max(ix(y0-abs(n)*L-abs(c)*R),0),min(ix(y0+abs(n)*L+abs(c)*R),8192); W=np.zeros((j1-j0,i1-i0),np.float32); sl=np.zeros_like(W); N=4
    X,Y=np.meshgrid((np.arange(i0,i1)+.5)*12-S/2,(np.arange(j0,j1)+.5)*12-S/2)
    for a in range(N):
        for b in range(N):
            x=X+((a+.5)/N-.5)*12; y=Y+((b+.5)/N-.5)*12; dx,dy=x-x0,y-y0; u=dx*c+dy*n; v=-dx*n+dy*c; e=v-linia(u,s); T_=zrzut(u,L,t); P=przekroj(e,u,T_,s,x,y); g=np.exp(-(v/2300)**2); p=np.maximum(1-(u/L)**2,0)**1.2*g*lat*np.where(e>0,-.5,.5)
            px,py=x+p*c,y+p*n; h=bil(H,px,py)
            if pierwszy: o,w_=lozyska(px,py); h=h+o; sl+=w_/N/N
            W+=(h+T_*g*(P-.4))/N/N
    U=np.maximum(1-((X-x0)*c+(Y-y0)*n)**2/L**2,0); B=H[j0:j1,i0:i1]; V=np.abs(-(X-x0)*n+(Y-y0)*c); f=np.where((U>0)&(V<R),1,0) if not pierwszy else ss(R,R-300,V)*np.where(U>0,1,0); H[j0:j1,i0:i1]=B*(1-f)+W*f; return (i0,i1,j0,j1),sl
for n,q in enumerate(USK):
    b,sl=nalozenie(H,q,n==0)
    if n==0:
        i0,i1,j0,j1=[v//2*2 for v in b]; s_=np.s_[j0//2:j1//2,i0//2:i1//2]; splyw[s_]=np.maximum(splyw[s_],half(cv2.GaussianBlur(sl,(0,0),1.)[:j1-j0,:i1-i0])*.60*255)
# wysokości obu brzegów co 20 m, 45 m od linii na górze i za usypiskiem na dole
pas=[]
for q in USK:
    c,n=uklad(q); u=np.arange(-q[3],q[3]+1,20.); f=linia(u,q[6]); t=zrzut(u,q[3],q[4]); k,a,b=talus(u,t,q[6]); o=[]
    for d in (45,-(a+b+30)): v=(f+d)[None]; uu=u[None]; o.append([round(float(z),1) for z in bil(H,q[0]+uu*c-v*n,q[1]+uu*n+v*c)[0]])
    pas.append(o)
rel=(cv2.dilate(H[ix(16000):ix(27000),ix(-6200):ix(1500)],np.ones((61,61)))-cv2.erode(H[ix(16000):ix(27000),ix(-6200):ix(1500)],np.ones((61,61))))
print('pagórki: różnica wysokości w 730 m',np.percentile(rel,[10,50,90]).round())

# ---------- zapis ----------
def ao(z): # jak w kraina.c: 12 kierunków, siatka 24 m
    h,w=z.shape; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32)); s=np.zeros_like(z); f=((X+Y)%2)*.5
    for a in range(12):
        t=(a+f)*.5235988; c,e=np.cos(t),np.sin(t); m=np.zeros_like(z); R=1.2
        while R<130: m=np.maximum(m,(cv2.remap(z,np.trunc(X+c*R),np.trunc(Y+e*R),cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)-z)/(R*24)); R*=1.42
        s+=1/(1+m*m)
    return s/12*255
AO=g8('ao.webp'); a0,a1=ao(half(H0)),ao(half(H)); print('ao: różnica od dawnego wypieku',np.abs(a0-AO).mean().round(2)); AO+=a1-a0
d=H-H0; c=(np.arange(2048)+.5)*120-122880; X,Y=np.meshgrid(c,c); W=wz('swiat.webp')+cv2.remap(cv2.GaussianBlur(d,(0,0),4),((X+S/2)/12-.5).astype(np.float32),((Y+S/2)/12-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
zap('wys.webp',H[:4096],.08,400); zap('wys2.webp',H[4096:],.08,400); zap('swiat.webp',W,1.,0); zap8('ao.webp',AO,90); zap8('splyw.webp',splyw,90); zap8('osad.webp',osad,87)
open(D+'src/rzezba-dane.js','w').write('/* Plik liczony przez narzedzia/wypiek/rzezba.py. Uskoki: x, y środka, kierunek [stopnie], połowa długości, zrzut, przesunięcie w bok, ziarno;\n   wysokości górnego i dolnego brzegu co 20 m wzdłuż linii; pagórki: środek i półosie */\nexport const USK = '+json.dumps(USK,separators=(',',':'))+';\nexport const PAS = '+json.dumps(pas,separators=(',',':')).replace(']],',']],\n')+';\nexport const PAG = [-100,21700,6300,5600];\n'); np.save(T+'Hn.npy',H)
