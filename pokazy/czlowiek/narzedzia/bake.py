# malowanie skory w przestrzeni tekstury: kolor z melaniny i krwi, pory, zmarszczki spoczynkowe i mimiczne
from export import *; from tex import *; import cv2,time,trimesh,sys
from trimesh.ray.ray_pyembree import RayMeshIntersector
W=int(sys.argv[1]) if len(sys.argv)>1 else 2048; t0=time.time(); log=lambda s: print(round(time.time()-t0,1),s,flush=True)
M=prepare(); S=M['S']; P=(S@V[M['vi']]).astype(f32); Q,QT,UV=M['Q'],M['QT'],M['UV'].astype(f32); tp=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]); tt=np.vstack([QT[:,[0,1,2]],QT[:,[0,2,3]]]); isl=M['isl'][tt[:,0]]
mesh=trimesh.Trimesh(P,tp,process=False); N=np.asarray(mesh.vertex_normals,f32)
# okluzja i grubosc na wierzcholkach
rng=np.random.default_rng(3)
def rays(sign,n,cone,maxd):
    R=RayMeshIntersector(mesh); acc=np.zeros(len(P)); up=np.where(np.abs(N[:,[1]])>.9,[[1.,0,0]],[[0,1.,0]]); T1=np.cross(up,N); T1/=np.linalg.norm(T1,axis=1)[:,None]; B1=np.cross(N,T1)
    for k in range(n):
        u=(k+rng.random(len(P)))/n; ph=(k*.618034+rng.random(len(P))*.1)*2*np.pi; r=np.sqrt(u)*cone; z=np.sqrt(1-r*r); d=(T1*(r*np.cos(ph))[:,None]+B1*(r*np.sin(ph))[:,None]+N*z[:,None])*sign
        i,ri,lo=R.intersects_id(P+N*(.010 if sign>0 else -.022),d,multiple_hits=False,return_locations=True); di=np.full(len(P),maxd); di[ri]=np.minimum(np.linalg.norm(lo-P[ri],axis=1),maxd); acc+=di/maxd
    return acc/n
ao=rays(1,96,1.,1.4)**.9; log('ao'); th=rays(-1,40,.8,.45); log('grubosc'); _e=np.vstack([tp[:,[0,1]],tp[:,[1,2]],tp[:,[2,0]]]); _A=sp.csr_matrix((np.ones(len(_e)*2),(np.r_[_e[:,0],_e[:,1]],np.r_[_e[:,1],_e[:,0]])),shape=(len(P),len(P))); _A.data[:]=1; _A=sp.diags(1/np.asarray(_A.sum(1)).ravel())@_A
for _ in range(3): ao=.4*ao+.6*(_A@ao)
for _ in range(6): th=.4*th+.6*(_A@th)
np.savez('/tmp/vert.npz',ao=ao.astype(f32),th=th.astype(f32))
i,b=raster(UV,tt,W,W); ok=np.flatnonzero(i>=0); I=i[ok]; B=np.clip(b[ok],0,1); B/=B.sum(1)[:,None]; log(f'raster {len(ok)}')
ip=lambda a: (a[tp[I]]*(B if a.ndim==1 else B[:,:,None])).sum(1).astype(f32)
X=np.ascontiguousarray(ip(P)); n=ip(N); n/=np.linalg.norm(n,axis=1)[:,None]; sv=lambda a: (S@a).astype(f32)
rm=ip(sv(M['rm'])); re=ip(sv(np.minimum(M['rl'],M['rr']))); IS=isl[I]
def sc(*names): d=sum(np.linalg.norm(T(k),axis=1) for k in names)[M['vi']]; d=S@d; return ip((d/d.max()).astype(f32))
cheek=sc('cheek/l-cheek-volume-incr','cheek/r-cheek-volume-incr'); bag=sc('eyes/l-eye-bag-incr','eyes/r-eye-bag-incr'); ear=sc('ears/l-ear-wing-incr','ears/r-ear-wing-incr'); nose=sc('nose/nose-volume-incr'); wing=sc('nose/nose-flaring-incr'); AO=ip(ao.astype(f32)); TH=ip(th.astype(f32))
x,y,z=X.T; ax=np.abs(x); front=sm(.45,1.0,z)*(IS==0); face=IS==0; g=lambda a,c,w: np.exp(-((a-c)/w)**2)
n1=fbm(X,2.2,4,.55,11); n2=fbm(X,7.5,5,.55,23); n3=fbm(X,28,4,.6,31); n4=fbm(X,95,3,.6,47); log('szumy')
cap=np.abs(fbm(X,9,4,.6,71)-.5)*2 # naczynka
lip=sm(7.95,7.15,rm+(n3-.5)*.5)*(rm>-.5)*face; lipin=sm(4.2,1.5,rm)*(IS<2)
earm=sm(.05,.22,ear); lid=sm(11.5,7,re)*face; water=sm(3.6,2.4,re)*face
# melanina, krew
mel=.70+.16*(n1-.5)*2+.13*(n2-.5)*2+.07*(n3-.5)*2; hem=.50+.17*(n2-.5)*2+.10*(n3-.5)*2+.05*(n4-.5)*2
nb=g(ax,0,.13)*g(y,-.40,.17)*front; hem+=.20*cheek*(.55+.9*n2)*front+.30*nb*(.7+.6*n2)+.30*np.minimum(wing,1)*front+.55*earm+.12*g(ax,0,.25)*g(y,-1.0,.16)*front
hem-=.12*g(y,.55,.28)*front; mel+=.08*g(y,.5,.35)*front; hem+=.07*lid*(.6+.5*n2); mel+=.10*lid+.08*bag; hem+=.10*bag; hem+=.10*(y<-1.5)*(n2-.3); mel+=.05*(y<-1.4); hem+=.22*sm(.80,.95,cap*0+1-np.abs(cap-.5))*0
f1,f2,ci=worley(X,9.5,1.,5); fr=sm(.10,.03,f1+(n4-.5)*.05)*(ci>.62)*(face|(IS==2)); mel+=.30*fr*(.4+ci)*sm(.25,.6,n1)
f1,f2,ci=worley(X,2.3,1.,91); mole=sm(.026,.017,f1+(n4-.5)*.008)*(ci>.86)*(n1>.40)*(IS!=1)*(re>12)*(rm>10); mel+=1.5*mole; hem+=.3*mole
for mx,my,mr in ((.36,-.52,.014),(-.24,-.98,.010),(-.47,.16,.009),(.62,-1.5,.013)): d=np.hypot(x-mx,y-my)*(1+(n4-.5)*.5); q=sm(mr*1.25,mr*.75,d)*(z>.35); mel+=1.25*q; mole=np.maximum(mole,q)
mel+=lip*.14; hem+=lip*(.36+.30*(n2-.5)+.18*(y>-.70)); hem+=lipin*.55; hem=np.where(IS==1,1.9+.5*(n2-.5),hem); mel=np.where(IS==1,.5,mel); hem=np.where(IS>2,1.5,hem); mel=np.where(IS>2,.35,mel); hem+=water*.22; mel-=water*.25
K0=np.array([.17,.20,.24]); Km=np.array([.33,.74,1.22]); Kh=np.array([.13,.70,.56]); col=np.exp(-(K0+mel[:,None]*Km+hem[:,None]*Kh)); col=np.where((IS>2)[:,None],col*.9,col)
col*=1-lip[:,None]*np.array([.17,.24,.10]); col*=1-(sm(4.5,1.,rm)*(rm>-.5)*face)[:,None]*np.array([.30,.45,.42])
# zarost: linia brody
jaw=sm(-.36,-.72,y-.30*sm(.25,.75,ax)*0-(.45*sm(.45,.80,ax)))*sm(-1.62,-1.36,y-.12*(z-.6))*sm(.10,.42,z)*face; mus=g(y,-.565,.062)*sm(.34,.24,ax)*sm(.02,.06,ax+.03)*front; cheekfree=sm(-.72,-.50,y+.9*ax*0)*sm(.12,.28,ax)*sm(.62,.46,ax)*sm(-.86,-.70,y); beard=np.clip(np.maximum(jaw*(1-cheekfree),mus),0,1)*sm(7.7,8.6,rm)*(1-.6*g(ax,.13,.06)*g(y,-.93,.05)); beard*=.55+.75*n2
beard=np.clip(beard,0,1).astype(f32); f1,f2,ci=worley(X,95,.95,13); fol=sm(.20,.08,f1)*beard; col*=1-beard[:,None]*np.array([.30,.265,.22])*.55; col*=1-fol[:,None]*np.array([.62,.60,.56])*(.4+.6*ci[:,None])
# linia wlosow i brwi (te same funkcje rozstawiaja potem prawdziwe wlosy)
np.save('/tmp/zones.npy',0)
def hairline(X,nz):
    x,y,z=X.T; ax=np.abs(x); top=.655+.075*np.cos(x*3.1)+.05*sm(.22,.44,ax)*(1-sm(.44,.60,ax)); s=y-top-(nz-.5)*.10; zt=.68+.15*sm(-.12,.30,y)+.20*sm(.34,.62,y)+(nz-.5)*.05
    return np.where(z>zt,np.maximum(s,(zt-z)*1.),np.maximum(np.maximum(s,np.minimum(zt-z,y+.30)),np.minimum(.27-z+.5*sm(.0,.12,y),y+1.02-.52*sm(-.30,.27,z))))
hl=hairline(X,n2); hair=sm(.02,.17,hl)*face*(1-earm)
def brow(x,y,nz):
    ax=np.abs(x); t=(ax-.105)/.46; c=.205+.085*np.sin(np.clip(t,0,1)*2.15)-.055*np.clip(t,0,1)**3+np.where(x>0,.006,0); w=.040*(1-.62*np.clip(t,0,1)**1.6); return np.exp(-((y-c)/w)**2*1.3)*sm(-.05,.12,t)*sm(1.04,.80,t),t,c
bw,bt,bc=brow(x,y,n2); bw=bw*front; col*=1-(np.clip(bw*1.1,0,1)*.50*(.7+.6*n4))[:,None]*np.array([.80,.86,.90]); col+=(np.array([.050,.034,.025])*(.7+.6*n4[:,None])-col)*(hair*.90)[:,None]
col*=1-np.clip(mole,0,1)[:,None]*np.array([.50,.38,.25]); col*=(.93+.14*n4)[:,None]; col*=(.80+.20*sm(.05,.45,AO))[:,None]; log('kolor')
# wysokosci [dm]
f1,f2,_=worley(X,88,1.,17); por=-sm(.42,.05,f1); f1b,f2b,_=worley(X,60,1.,19); porL=-sm(.36,.06,f1b); H=.0018*(n3-.5)+.0009*(n4-.5)+.0040*(n2-.5)*.6
pk=np.clip(1.2*nb+.8*np.minimum(wing,1)+.65*cheek*sm(.55,.2,ax)+.35*g(y,.5,.3)*sm(.6,.3,ax)+.3*g(y,-1.05,.18)*sm(.4,.2,ax),0,1.3)*front*(1-lip)*(1-lid); H+=.0011*por*(.35+pk)*(1-lip)+.0021*porL*pk; H+=.010*mole
cr=np.sin((x*(1+.5*(np.abs(rm)-4)/8)+.012*(n3-.5))*165+3*(n2-.5))*.5+np.sin(x*92+7*(n2-.5)+1)*.5; H+=lip*(-.0042*np.abs(cr)**1.5+.0022*(n4-.5))*sm(8.2,6.5,rm)*sm(0.,2.5,rm)
H+=.0010*fol*0
neck=(IS==0)|(IS==2)
for yy,amp in ((-1.78,.0045),(-2.12,.0035)): H-=amp*np.exp(-((y+.22*(z-.6)-yy-.03*np.sin(x*4+yy)-(n1-.5)*.10)/.012)**2)*sm(1.0,.4,ax)*neck
def line(px,py,w): # polilinia: odleglosc i polozenie wzdluz
    best=np.full(len(x),9.,f32); s=np.zeros(len(x),f32); L=0; seg=[np.hypot(px[k+1]-px[k],py[k+1]-py[k]) for k in range(len(px)-1)]; tot=sum(seg)
    for k in range(len(px)-1):
        dx,dy=px[k+1]-px[k],py[k+1]-py[k]; t=np.clip(((ax-px[k])*dx+(y-py[k])*dy)/(dx*dx+dy*dy),0,1); d=np.hypot(ax-px[k]-t*dx,y-py[k]-t*dy); m=d<best; best[m]=d[m]; s[m]=(L+t[m]*seg[k])/tot; L+=seg[k]
    return best+(n3-.5)*.012,s
val=lambda d,w: np.exp(-(d/w)**2)-.35*np.exp(-((d-w*2.3)/(w*1.5))**2)
fo=np.zeros(len(x),f32); wob=(n1-.5)*.05+(n2-.5)*.022
for k,(yy,wd,am) in enumerate(((.40,.42,.75),(.485,.50,1.),(.575,.52,.95),(.665,.47,.75),(.745,.36,.4))):
    c=yy+.030*np.cos(x*5.2+k*.6)-.018*np.cos(x*11+k*2.)*.5+wob; fo-=am*val(y-c,.0115)*sm(wd+.10,wd-.12,ax)*(.55+.9*fbm(np.c_[x*1.,np.full_like(x,k*3.),z*0+k].astype(f32),7,3,.5,101+k))
fo*=front; gl=np.zeros(len(x),f32)
for px,py,am in (((.060,.066,.082,.10),(.05,.14,.24,.33),1.),((.115,.125,.15),(.17,.25,.33),.65)): d,s=line(px,py,.01); gl-=am*val(d,.0115)*sm(0,.2,s)*sm(1,.7,s)
for px,py,am in (((.0,.05,.10),(-.045,-.055,-.10),.8),((.0,.05,.10),(-.10,-.115,-.165),.7),((.03,.08,.12),(-.005,-.015,-.05),.5)): d,s=line(px,py,.01); gl-=am*val(d,.009)*sm(1,.6,s)
gl*=front; cf=np.zeros(len(x),f32)
for a,l,am in ((38,.20,.6),(20,.25,.9),(3,.27,1.),(-16,.27,.95),(-34,.24,.75)):
    r=np.radians(a); ox,oy=.485+.012*np.cos(r),-.012+.03*np.sin(r); c2=.35*np.sign(a)*.06; d,s=line((ox,ox+.5*l*np.cos(r),ox+l*np.cos(r)),(oy,oy+.5*l*np.sin(r)+c2*.4,oy+l*np.sin(r)+c2*0-.02),.01); cf-=am*val(d,.0085)*sm(0,.15,s)*sm(1,.55,s)
for rr,am in ((8.2,.55),(9.6,.6),(11.2,.45)): cf-=am*np.exp(-((re-rr+(n2-.5)*1.6)/.30)**2)*(y<-.02)*sm(.10,.2,ax)
d,s=line((.155,.225,.30,.355,.375),(-.355,-.44,-.57,-.70,-.80),.02); cf-=1.7*np.exp(-(d/.016)**2)*sm(0,.12,s)*sm(1,.75,s); d,s=line((.42,.475,.485),(-.50,-.66,-.80),.02); cf-=.8*np.exp(-(d/.016)**2)*sm(0,.3,s)*sm(1,.7,s); cf*=front
H+=.0085*(.17*fo+.10*gl)+.0065*.22*cf; log('wysokosci')
# gradienty w przestrzeni stycznej
def tang(H,W):
    im=np.zeros(W*W,f32); im[ok]=H; im=im.reshape(W,W); m=np.zeros(W*W,bool); m[ok]=True; m=m.reshape(W,W); gx=np.zeros_like(im); gy=np.zeros_like(im); gx[:,1:-1]=(im[:,2:]-im[:,:-2])*.5*(m[:,2:]&m[:,:-2]); gy[1:-1]=(im[:-2]-im[2:])*.5*(m[2:]&m[:-2]); return gx.ravel()[ok],gy.ravel()[ok]
e1,e2=P[tp[:,1]]-P[tp[:,0]],P[tp[:,2]]-P[tp[:,0]]; d1,d2=(UV[tt[:,1]]-UV[tt[:,0]])*W,(UV[tt[:,2]]-UV[tt[:,0]])*W; det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; det=np.where(np.abs(det)<1e-9,1e-9,det); pu=np.linalg.norm((e1*d2[:,[1]]-e2*d1[:,[1]])/det[:,None],axis=1); pv=np.linalg.norm((e2*d1[:,[0]]-e1*d2[:,[0]])/det[:,None],axis=1)
pu=ip(np.bincount(tp.ravel(),np.repeat(pu,3),len(P))/np.bincount(tp.ravel(),minlength=len(P))); pv=ip(np.bincount(tp.ravel(),np.repeat(pv,3),len(P))/np.bincount(tp.ravel(),minlength=len(P))); print('mm na teksel (twarz)',np.median(pu[(front>.9)&(ax<.4)])*100)
def nrm(H): gx,gy=tang(H,W); return np.clip(-gx/np.maximum(pu,1e-6),-1.4,1.4),np.clip(-gy/np.maximum(pv,1e-6),-1.4,1.4)
enc=lambda g: np.clip(g*.36*255+127.5,0,255)
def save(chs,name,size,q,fill):
    im=np.empty((W*W,3),f32); im[:]=fill; im[ok]=np.stack(chs,1); im=im.reshape(W,W,3)
    m=np.zeros(W*W,np.uint8); m[ok]=1; m=m.reshape(W,W); bl=im.copy(); mm=m.astype(f32) # rozlanie za krawedz wysp
    for r in (3,9,33,99): a=cv2.blur(bl*mm[:,:,None],(r,r)); c=cv2.blur(mm,(r,r)); h=(mm==0)&(c>0); bl[h]=a[h]/c[h][:,None]; mm=np.maximum(mm,h)
    if size!=W: bl=cv2.resize(bl,(size,size),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'/home/claude/glowa/{name}.webp',np.clip(bl[:,:,::-1]+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
srgb=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055); s=srgb(np.clip(col,0,1))*255; save([s[:,0],s[:,1],s[:,2]],'skora',W,90,(150,110,95))
rough=.53+.05*(n2-.5)-.11*nb-.10*g(y,.5,.28)*sm(.45,.2,ax)*front-.05*cheek-.07*lip-.16*lipin-.06*lid-.26*water+.05*beard+.08*(n4-.5)-.03*por*pk; rough=np.where(IS==1,.22,np.where(IS>2,.2,rough))
a,c=nrm(H); save([enc(a),enc(c),np.clip(rough,0,1)*255],'relief',W,92,(127.5,127.5,128)); log('relief')
A1,A2=nrm(.0085*fo); G1,G2=nrm(.0080*gl); C1,C2=nrm(.0070*cf); S2=min(W,2048); save([enc(A1),enc(A2),enc(G1)],'mimika1',S2,88,(127.5,)*3); save([enc(G2),enc(C1),enc(C2)],'mimika2',S2,88,(127.5,)*3); log('koniec')
np.savez_compressed('/tmp/prev.npz',hair=0)
if W<=2048:
    im=np.zeros((W*W,3),f32); im[ok]=s; cv2.imwrite('/home/claude/glowa/shots/alb.png',im.reshape(W,W,3)[:,:,::-1].astype(np.uint8)[:1330])
