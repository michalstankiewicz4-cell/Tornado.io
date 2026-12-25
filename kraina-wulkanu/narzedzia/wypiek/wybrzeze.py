"""Morze i wybrzeże: linia brzegu, dno, klify, wyspy i czas dojścia fali do brzegu.
   python3 wybrzeze.py <mapy sprzed zmiany: folder z dane/mapy z commitu 85f60c8> [folder roboczy]
Zapisuje dane/mapy/{wys,swiat,woda,ao,piasek,splyw,brzeg}.webp i dopisuje klif do src/rzezba-dane.js. Uruchamiać po rzezba.py.
Średni poziom morza to 722 m w układzie krainy; na stronie wysokości są liczone od niego."""
import cv2,json,os,re,sys,numpy as np
from scipy.spatial import cKDTree
from numba import njit
D=os.path.dirname(os.path.abspath(__file__))+'/../../'; ORG=sys.argv[1]+'/'; T=(sys.argv[2] if len(sys.argv)>2 else '/tmp')+'/'; S=49152.; SL=722.; NY=1296   # wiersze map 12 m od południa (do y = -9024)
KL=[13000,-16700,5.8,5600,30,0,41,.6]   # klif: ta sama budowa co uskok, na końcu wykładnik zaniku wysokości ku końcom
def wz(f): a=cv2.imread(ORG+f,-1); return a[:,:,1].astype(np.float32)*256+a[:,:,2]
def zap(f,a,st,b0,b=None): q=np.clip(np.round((a-b0)/st),0,65535).astype(np.uint16); cv2.imwrite(D+'dane/mapy/'+f,np.dstack([np.zeros(q.shape,np.uint8) if b is None else np.uint8(np.clip(b,0,1)*255+.5),(q>>8).astype(np.uint8),(q&255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,101])
def zap8(f,a,q): cv2.imwrite(D+'dane/mapy/'+f,np.uint8(np.clip(a,0,255)+.5),[cv2.IMWRITE_WEBP_QUALITY,q])
g8=lambda f:cv2.imread(ORG+f,0).astype(np.float32); half=lambda a:cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); fr=lambda x:x-np.floor(x)
def h2(x,y): a,b=fr(x*.1031),fr(y*.1031); c=a; d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33); return fr((a+d+b+d)*(c+d))
def vn(x,y): i,j=np.floor(x),np.floor(y); x,y=x-i,y-j; x=x*x*(3-2*x); y=y*y*(3-2*y); return (h2(i,j)*(1-x)+h2(i+1,j)*x)*(1-y)+(h2(i,j+1)*(1-x)+h2(i+1,j+1)*x)*y
def ln(x,s): i=np.floor(x); f=x-i; return h2(i,s)*(1-f)+h2(i+1,s)*f-.5
def linia(u,s): return 165*ln(u/430,s)+52*ln(u/118,s+1)+9*ln(u/27,s+2)+1.6*ln(u/6.5,s+3)
def talus(u,t,s): k=(.30+.32*vn(u*.021+3,u*0+s))*(.35 if s==41 else 1); return k,.10*t+.4,k*t/.66
def przekroj(q,u,t,s,x,y): e=np.minimum(t/12,1.); q=q+e*(4.2*(vn(x/9,y/9)-.5)+1.6*(vn(x/2.6,y/2.6)-.5)); k,a,b=talus(u,t,s); c=np.clip(-q/a,0,1); n=np.floor(2.5+t/14); c=c+.13/n*np.sin(6.28318*c*n); return np.where(q>-a,1-(1-k)*c,k*np.clip(1-(-q-a)/np.maximum(b,.1),0,1)**1.25)
a=np.radians(KL[2]); C,N_=np.cos(a),np.sin(a); L=KL[3]
def klif(x,y): dx,dy=x-KL[0],y-KL[1]; u=dx*C+dy*N_; return u,-dx*N_+dy*C-linia(u,KL[6])

# ---------- linia brzegu [km] ----------
u=np.arange(-L,L+1,4.); v=linia(u,KL[6]); kl=np.stack([KL[0]+u*C-v*N_,KL[1]+u*N_+v*C],1)
P1=np.array([[-14,-140],[-12,-118],[-9,-100],[-12.5,-84],[-8,-70],[-11,-55],[-9.5,-42],[-11.5,-31],[-11,-25.5],[-10.6,-22.6],[-9.2,-20.6],[-6.6,-19.7],[-3,-19.45],[1,-19.2],[4.4,-18.6],[6.4,-17.9]])*1000; P2=np.array([[19.4,-15.75],[20.0,-15.1],[20.7,-14.55],[21.6,-13.9],[23,-13.3],[25,-12.7],[28,-11.6],[32,-14],[37,-19],[45,-21.5],[51,-25],[54,-33],[53,-46],[57,-58],[54,-75],[59,-92],[56,-111],[62,-140]])*1000
def gladka(P):   # Catmull-Rom co 4 m i łagodne zatoki
    Q=[]; P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    for i in range(1,len(P)-2):
        n=max(int(np.hypot(*(P[i+1]-P[i]))/4),2); t=np.arange(n)[:,None]/n; a,b,c,d=P[i-1:i+3]; Q.append(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))))
    return np.vstack(Q+[P[-2][None]])
P1=np.vstack([P1,kl[0]]); P2=np.vstack([kl[-1],P2]); A,B=gladka(P1),gladka(P2)
for Q in (A,B): s=np.arange(len(Q))*4.; w=np.minimum(1,np.minimum(s,s[-1]-s)/900); Q[:,1]+=w*(52*(vn(s/1300,s*0+3)-.5)+16*(vn(s/260,s*0+9)-.5))
BR=np.vstack([A,kl,B]); drz=cKDTree(BR); BR2=np.vstack([BR,[[200e3,-140e3],[200e3,-200e3],[-14e3,-200e3]]])
def pole(nx,ny,krok,x0,y0):   # odległość od brzegu w metrach, dodatnia na lądzie; oraz położenie wzdłuż brzegu
    m=np.zeros((ny,nx),np.uint8); cv2.fillPoly(m,[np.round(((BR2-[x0,y0])/krok-.5)*256).astype(np.int64).clip(-2**30,2**30).astype(np.int32)],1,shift=8)
    X,Y=np.meshgrid(x0+(np.arange(nx)+.5)*krok,y0+(np.arange(ny)+.5)*krok); d,i=drz.query(np.stack([X.ravel(),Y.ravel()],1),workers=-1); return X,Y,np.where(m>0,-1,1)*d.reshape(ny,nx),(i*4.).reshape(ny,nx)
def dno(d,s): q=d+3; h=.11*(q**.667-3**.667); h=np.minimum(h,26+(np.maximum(d-3500,0))*.0021); return SL-np.minimum(h,96)+1.15*np.exp(-((d-150-60*(vn(s/520,s*0)-.5))/30)**2)*ss(40,110,d)
def gora(z,d,s): return SL+3+(z-SL)*(1-np.exp(-(np.maximum(d,0)+15)/(300*(.55+.9*vn(s/230,s*0+2)))))   # góry schodzące do wody, grzbiety i żleby zostają
def plaza(d): return SL+np.where(d<62,d*.044,2.73+.6*(1-np.exp(-np.maximum(d-62,0)/40)))

# ---------- mapa 12 m ----------
H=wz('wys.webp')*.08+400; Z=H[:NY].copy(); X,Y,d,s=pole(4096,NY,12.,-S/2,-S/2); wl=wz('woda.webp')*.01+400; rz=np.clip(cv2.GaussianBlur(cv2.dilate(cv2.resize((wl[:NY//4]>401).astype(np.float32),(4096,NY),interpolation=cv2.INTER_NEAREST),np.ones((9,9))),(0,0),5)*1.3,0,1)*ss(-150,150,d)
uk,vk=klif(X,Y); wk=np.abs(uk)<L; e=np.where(wk,np.maximum(1-(uk/L)**2,0)**KL[7],0)
lad=np.where(wk,Z*e+plaza(np.maximum(d,0))*(1-e),plaza(np.maximum(d,0))); lad=lad+(Z-lad)*np.where(wk,ss(0,20+480*(1-e),d),ss(30,470,d)); lad=np.where((Z>860)&~wk&(X<-3500),np.maximum(lad,gora(Z,d,s)),lad)
o=np.maximum(-d,0); bd=dno(o,s); bk=SL-.11*((o+22)**.667)+1.5*(vn(X/34,Y/34)-.5)+.9*(vn(X/13,Y/13)-.5); bd=np.where(wk,bd+(bk-bd)*ss(420,120,o)*np.minimum(e*2,1),bd)
skal=ss(800,900,cv2.GaussianBlur(Z,(0,0),3))*ss(-3500,-7000,X); morze=np.maximum(bd,(SL+3+(Z-SL)*.05-1.0*o+(16*vn(X/75,Y/75)+7*vn(X/27,Y/27)-9)*np.exp(-o/150))*skal+bd*(1-skal)); q=morze-SL; morze=SL+np.where(skal>.02,q+13*skal*ss(0,5,q)*(1-ss(50,170,q)),q)
ujs=np.hypot(X-20900,(Y+15050)*1.3); morze=np.maximum(morze,np.where(ujs<1250,SL-1.3-2.2*vn(X/160,Y/160)-ss(300,1100,ujs)*20,-1e9))
G=np.where(d>0,lad,morze); G=G+(np.minimum(G,Z)-G)*rz
# klif: przekrój uśredniony na komórkę
j,i=np.nonzero(wk&(np.abs(vk)<75)); g_=lad[j,i]; b_=np.where(d[j,i]>0,SL-1.,morze[j,i]); W=np.zeros(len(j))
for p in range(4):
    for r in range(4): x=X[j,i]+((p+.5)/4-.5)*12; y=Y[j,i]+((r+.5)/4-.5)*12; uu,vv=klif(x,y); W+=przekroj(vv,uu,KL[4]*np.maximum(1-(uu/L)**2,0)**KL[7],KL[6],x,y)/16
G[j,i]=b_+(g_-b_)*W; H0=H.copy(); H[:NY]=G; print('najgłębiej w mapie 12 m',round(float(SL-G.min()),1),'klif od',round(float((lad[wk&(vk>5)&(vk<20)]-SL).max()),1))

# ---------- świat 120 m ----------
w=wz('swiat.webp'); X2,Y2,d2,s2=pole(2048,2048,120.,-122880.,-122880.); o2=np.maximum(-d2,0); prog=np.where(Y2<-50000,np.where(X2>22000,1130,1060),1000); bd2=dno(o2,s2); zach=ss(12000,2000,X2)
m2=np.maximum(np.maximum(bd2,(SL+3+(w-SL)*.05-1.0*o2)*zach+bd2*(1-zach)),np.where(w>prog,SL+(w-prog)*1.05,-1e9)); l2=np.where(d2<1500,np.maximum(plaza(np.maximum(d2,0))+(w-plaza(np.maximum(d2,0)))*ss(30,900,d2),np.where((w>860)&(X2<0),gora(w,d2,s2),-1e9)),w)
wsch=(X2>84000)&(w<SL+6); l2=np.where(wsch,np.minimum(l2,SL-3-(SL+6-w)*1.2),np.maximum(l2,729)); w2=np.where(d2>0,l2,m2); wn=(np.abs(X2)<S/2)&(Y2>-S/2)&(Y2<S*1.5)
sr=cv2.remap(cv2.GaussianBlur(np.pad(H,((0,8),(0,0)),mode='edge'),(0,0),4),((X2+S/2)/12-.5).astype(np.float32),((Y2+S/2)/12-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); k=np.clip((np.minimum(S/2-np.abs(X2),Y2+S/2)-100)/900,0,1); k[(Y2>-10000)]=0; w2=w2*(1-k)+sr*k; w2=np.where(wn&(Y2>-10000),w,w2)

# ---------- mapy towarzyszące ----------
ps=g8('piasek.webp'); sp=g8('splyw.webp'); n2=NY//2; ska=np.maximum(np.where(wk,np.minimum(e*1.6,1)*ss(330,150,o),0),skal*np.where(d>0,1,ss(900,200,o))); pi=np.where(d>0,ss(330,120,d)*(1-np.minimum(e*3,1))*(1-skal),1-ska); ps[:n2]=np.maximum(ps[:n2]*half((1-ss(0,40,o)*ska).astype(np.float32)),half((pi*235).astype(np.float32))); sp[:n2]*=half(ss(-30,30,d).astype(np.float32))
def ao(z):
    h,w=z.shape; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32)); s=np.zeros_like(z); f=((X+Y)%2)*.5
    for a in range(12):
        t=(a+f)*.5235988; c,e=np.cos(t),np.sin(t); m=np.zeros_like(z); R=1.2
        while R<130: m=np.maximum(m,(cv2.remap(z,np.trunc(X+c*R),np.trunc(Y+e*R),cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)-z)/(R*24)); R*=1.42
        s+=1/(1+m*m)
    return s/12*255
AO=g8('ao.webp'); q=n2+140; AO[:n2+130]+=(ao(half(H[:q*2]))-ao(half(H0[:q*2])))[:n2+130]
c=wl[:NY//4]; dq=d[1::4,1::4]; c=np.where((c>401)&(dq>-60),np.maximum(c,SL+.05),400); wl[:NY//4]=np.where(Y[1::4,1::4]<-9600,c,wl[:NY//4])

# ---------- czas dojścia fali do brzegu (fala 11 s, prędkość z głębokości) ----------
z=half(G.astype(np.float32)); ny,nx=z.shape; h=np.maximum(SL-z,.45); om=2*np.pi/11; ko=om*om/9.81; cp=om/(ko/np.sqrt(np.tanh(ko*h))); lad_=(z>SL).astype(np.uint8); u8=cv2.resize(G.astype(np.float32),None,fx=1,fy=1)
kt,_=cv2.findContours(cv2.resize((cv2.GaussianBlur(G.astype(np.float32),(0,0),.8)<SL).astype(np.uint8),None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); pk=np.vstack([k[:,0] for k in kt if len(k)>400]).astype(np.float32); pk=pk[(pk[:,0]>2)&(pk[:,0]<8188)&(pk[:,1]>2)&(pk[:,1]<NY*2-3)]; dk,_=cKDTree(pk/4.).query(np.stack(np.meshgrid(np.arange(nx),np.arange(ny)),-1).reshape(-1,2)+.25,workers=-1); dk=dk.reshape(ny,nx)*24
Ts=np.where(lad_>0,0,np.where(dk<40,2*dk/cp/1.3,1e6)).astype(np.float64); f=24./cp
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
zamiataj(Ts,f,(lad_>0)|(dk<40),5); Ts=np.where(lad_>0,-np.minimum(dk,150)/2.5,Ts); Ts=cv2.GaussianBlur(Ts.astype(np.float32),(0,0),1.2); print('czas do brzegu',Ts.min(),Ts.max()); np.save(T+'Ts.npy',Ts)
zap('wys.webp',H,.08,400); zap('swiat.webp',w2,1.,0); zap('woda.webp',wl,.01,400); zap('brzeg.webp',Ts[:608],.02,-70,cv2.GaussianBlur(half(ska.astype(np.float32)),(0,0),1)[:608]); zap8('ao.webp',AO,90); zap8('piasek.webp',ps,90); zap8('splyw.webp',sp,90)
# klif w danych uskoków: brzegi co 20 m
p=D+'src/rzezba-dane.js'; t=open(p).read(); U=[q[:7]+[1.2] for q in json.loads(re.search(r'USK = (.*);',t).group(1)) if q[6]!=41]+[KL]; PA=[q for q in json.loads(re.search(r'PAS = ([\s\S]*?);\n',t).group(1))][:len(U)-1]
uu=np.arange(-L,L+1,20.); vv=linia(uu,KL[6]); t_=KL[4]*np.maximum(1-(uu/L)**2,0)**KL[7]; kk,aa,bb=talus(uu,t_,KL[6]); bil=lambda x,y:cv2.remap(H,((x+S/2)/12-.5).astype(np.float32)[None],((y+S/2)/12-.5).astype(np.float32)[None],cv2.INTER_LINEAR)[0]
PA.append([[round(float(z),1) for z in bil(KL[0]+uu*C-(vv+q)*N_,KL[1]+uu*N_+(vv+q)*C)] for q in (45,-(aa+bb+30))]); i=t.index('export const PAS'); j=t.index('export const PAG'); t=re.sub(r'USK = .*;',lambda m:'USK = '+json.dumps(U,separators=(',',':'))+';',t[:i])+'export const PAS = '+json.dumps(PA,separators=(',',':')).replace(']],',']],\n')+';\n'+t[j:]; t=t.replace('przesunięcie w bok, ziarno;','przesunięcie w bok, ziarno, wykładnik zaniku ku końcom (ostatni to klif nadmorski);') if 'wykładnik' not in t else t; open(p,'w').write(t)
np.save(T+'Hm.npy',H); np.save(T+'Wm.npy',w2)
