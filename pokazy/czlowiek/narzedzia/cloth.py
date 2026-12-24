# koszulka i dzinsy: rozdmuchane kopie ciala (poziom 1 podzialu), wagi, zapas do skory; buty z przekrojow
from rig import *; import scipy.sparse as sp; import cv2, trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
body=F[G=='body']; BT=np.vstack([body[:,[0,1,2]],body[:,[0,2,3]]]); Bm=trimesh.Trimesh(V,BT,process=False); NV=np.asarray(Bm.vertex_normals)
armt=np.zeros(len(V)); side=np.where(V[:,0]>0,1,0)
for s in 'LR': a=un(EL[s]-SH[s]); t=(V-SH[s])@a/np.linalg.norm(EL[s]-SH[s]); m=(V[:,0]>0)==(s=='L'); armt[m]=t[m]
aw=sum(W[:,BI[b+'.'+s]] for s in 'LR' for b in ('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist')+tuple(MC)+tuple(F5))
def patch(sel):
    f0=body[sel[body].all(1)]; vi,f=np.unique(f0,return_inverse=True); f=f.reshape(-1,4); S,Q=ex.cc(f,len(vi)); return vi,f,S,Q
def nrm(P,Q): t=trimesh.Trimesh(P,np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]),process=False); return np.asarray(t.vertex_normals)
def adj(Q,n): e=np.vstack([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); A_=sp.csr_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)); A_.data[:]=1; return sp.diags(1/np.asarray(A_.sum(1)).ravel())@A_
from scipy.spatial import ConvexHull
def hullify(B,a_): # dol koszulki zwisa jak walec: promien otoczki wypuklej przekroju
    O_=B.copy(); body_=a_<.5
    for i in np.flatnonzero((B[:,1]<-3.4)&body_):
        y=B[i,1]; m=body_&(np.abs(B[:,1]-max(y,-7.0))<.30); q=B[m][:,[0,2]]
        if len(q)<8: continue
        h=q[ConvexHull(q).vertices]; c=q.mean(0); d=B[i,[0,2]]-c; dn=np.linalg.norm(d); d=d/dn; t=1e9; k=len(h)
        for a in range(k):
            p0,p1=h[a]-c,h[(a+1)%k]-c; e=p1-p0; D_=d[0]*e[1]-d[1]*e[0]
            if abs(D_)<1e-9: continue
            u=(p0[0]*e[1]-p0[1]*e[0])/D_; v=(p0[0]*d[1]-p0[1]*d[0])/D_
            if u>0 and -1e-6<=v<=1+1e-6: t=min(t,u)
        if 0<t<5: w=S01(-3.4,-4.4,y)*.92; O_[i,[0,2]]=c+d*(dn*(1-w)+max(t,dn)*w)
    return O_
def garment(sel,off,sm_it,hull=False):
    vi,f,S,Q=patch(sel); X=S@V[vi]; n=nrm(X,Q); A1=adj(Q,len(X)); w=S@W[vi]; at=S@armt[vi]; a_=S@aw[vi]
    B=X.copy(); ns=n.copy()
    for _ in range(12): B=.4*B+.6*(A1@B); ns=un(.4*ns+.6*(A1@ns))
    d=((B-X)*n).sum(1); B=X+n*0+(B-X) # wygladzona bryla
    if hull: B=hullify(B,a_)
    o=off(X,at,a_); T_=B+ns*(o+np.maximum(0,-d))[:,None]
    for _ in range(sm_it): T_=.5*T_+.5*(A1@T_)
    for _ in range(3):
        g=((T_-X)*n).sum(1); T_=T_+n*np.maximum(0,o*.55-g)[:,None]; T_=.6*T_+.4*(A1@T_)
    for _ in range(6): w=.4*w+.6*(A1@w)
    gap=((T_-X)*nrm(T_,Q)).sum(1); return dict(T=T_,Q=Q,w=w/w.sum(1)[:,None],gap=gap,n=nrm(T_,Q),X=X,at=at,aw=a_)
S01=lambda a,b,x: ss2(np.clip((x-a)/(b-a),0,1)); ss2=lambda t:t*t*(3-2*t)
def off_shirt(X,at,a_): y=X[:,1]; return np.where(a_>.5,.10+.30*S01(.15,.75,at),.07+.12*S01(-2.6,-3.8,y)+.20*S01(-4.2,-5.8,y)-.04*S01(-6.6,-8.,y))
def off_jean(X,at,a_): y=X[:,1]; h=HP['L'][1]; k=KN['L'][1]; a=AN['L'][1]; return .075+.05*S01(h+.6,h-1.2,y)+.09*S01(h-1.5,k,y)+.10*S01(k,k-2.0,y)+.07*S01(k-1.6,a,y)
isarm=aw>.5
shirt=garment(((V[:,1]<-1.42)&(V[:,1]>HP['L'][1]-.85)&(~isarm|(armt<.80))&(np.abs(V[:,0])<5.6)),off_shirt,8,True)
jean=garment((V[:,1]<HP['L'][1]+1.75)&(V[:,1]>GY+.45)&~isarm,off_jean,5)
print('koszulka',shirt['T'].shape,'dzinsy',jean['T'].shape,'biodra',HP['L'],'kolano',KN['L'],'kostka',AN['L'],'palce',TO['L'],'zapas',shirt['gap'].min().round(3),jean['gap'].min().round(3))
# --- buty ---
def shoe(s):
    m=np.zeros(len(V),bool); m[np.unique(body)]=True; m&=(V[:,1]<GY+1.0)&((V[:,0]>0)==(s=='L')); f=un((TO[s]-AN[s])*[1,0,1]); r=np.array([f[2],0,-f[0]]) # r: na lewo od kierunku stopy
    q=V[m]; z=q@f; z0,z1=z.min(),z.max(); L_=z1-z0; c0=AN[s]*[1,0,1]; cx=((q-c0)@r); sg=1 if s=='L' else -1
    def prof(t): # t 0 pieta .. 1 czubek
        b=(z>z0+(t-.05)*L_)&(z<z0+(t+.05)*L_)&(q[:,1]<GY+.55); lo,hi=cx[b].min(),cx[b].max(); return (lo+hi)/2,(hi-lo)/2
    ts=np.linspace(.04,.95,24); pc=np.array([prof(t) for t in ts]); cs=gf(np.interp(np.linspace(0,1,64),ts,pc[:,0]),4); ws=gf(np.interp(np.linspace(0,1,64),ts,pc[:,1]),4); base=GY-.25; zz0=z0-.10; LL_=L_+.10+.17
    out=lambda t: (np.interp(t,np.linspace(0,1,64),cs), (np.interp(t,np.linspace(0,1,64),ws)+.055)*np.clip(1-np.abs((t-.5)/.5)**5.5,0,1)**.42)
    top=lambda t: np.interp(t,[0,.05,.14,.30,.42,.55,.70,.84,.95,1],[1.02,1.20,1.24,1.22,1.10,.90,.70,.585,.50,.36])
    P=[];Fq=[];UV_=[];K=[]
    def grid(fn,nu,nv,kind):
        o=len(P)
        for i in range(nu+1):
            for j in range(nv+1): p,uv=fn(i/nu,j/nv); P.append(p); UV_.append(uv); K.append(kind)
        for i in range(nu):
            for j in range(nv): a=o+i*(nv+1)+j; Fq.append([a,a+nv+1,a+nv+2,a+1])
    W3=lambda t,x,y: c0+r*x+f*(zz0+t*LL_-c0@f)+np.array([0,y,0])
    tt_=.5-.5*np.cos(np.linspace(0,np.pi,4001)); tt_=np.clip(tt_,1e-7,1-1e-7); ww=out(tt_)[1]; al=np.r_[0,np.cumsum(np.hypot(np.diff(tt_)*LL_,np.diff(ww)))]; al/=al[-1]; te=lambda u: np.interp(u,al,tt_)
    def upper(u,v):
        t=np.clip(te(u),1e-5,1-1e-5); c,w=out(t); th=np.pi*v; H=top(t); e=.80; X_=c-w*np.sign(np.cos(th))*np.abs(np.cos(th))**e*(1-.10*np.sin(th)); lean=.10*np.sin(th)*S01(.30,.0,t); Y=base+.20+(H-.20)*np.sin(th)**.78; return W3(t+lean*.35,X_,Y),(t,v)
    grid(upper,56,36,0)
    spring=lambda t: .10*S01(.80,1.,t)+.03*S01(.12,0,t)
    def sole(u,v): # sciana podeszwy: od gory (rant) po dol
        uu=1-abs(2*u-1); a=0; sg_=1 if u<.5 else -1; t=np.clip(1-te(uu) if False else te(1-uu),1e-5,1-1e-5); c,w=out(t); ca=2*t-1; g=1.0+(.05 if v<.9 else .02); y=.33-v*.33; bul=.018*np.sin(np.pi*v); X_=c+sg_*(w*g+(bul+.012)*min(1,w/.12)); tt=t+ca*(.010+bul*.2); return W3(tt,X_,base+y+spring(t)*(v)),(u,v)
    grid(sole,96,8,1)
    def bot(u,v): t=np.clip(te(u),1e-5,1-1e-5); c,w=out(t); return W3(t,c+(2*v-1)*w*1.02,base+spring(t)),(t,v)
    grid(bot,40,8,2)
    def rim(u,v): t=np.clip(te(u),1e-5,1-1e-5); c,w=out(t); return W3(t,c+(2*v-1)*(w*1.05+.012),base+.33),(t,v)
    grid(rim,40,8,1)
    # sznurowadla
    def tube(pts,rad,kind,ns=7):
        pts=np.array(pts); n=len(pts); d=un(np.gradient(pts,axis=0)); up=np.array([0,1.,0]); a_=un(np.cross(d,up)+1e-6); b_=np.cross(a_,d); fn=lambda u,v: (pts[min(int(round(u*(n-1))),n-1)]+rad*(np.cos(2*np.pi*v)*a_[int(round(u*(n-1)))]+rad*0+np.sin(2*np.pi*v)*b_[int(round(u*(n-1)))]*.55),(u,v)); grid(fn,n-1,ns,kind)
    def on(t,v,h): p,_=upper(np.interp(t,tt_,al),v); p2,_=upper(np.interp(t,tt_,al),v+.01); p3,_=upper(np.interp(t+.01,tt_,al),v); n=un(np.cross(p2-p,p3-p)); n=n*np.sign(n[1]+1e-9); return p+n*h
    for i,t in enumerate(np.linspace(.40,.64,6)): 
        wd=.17-.012*i
        tube([on(t+.035*(q-.5)*(1 if i%2 else -1),.5+wd*(2*q-1),.030+.035*np.sin(np.pi*q)) for q in np.linspace(0,1,11)],.034,3)
        tube([on(t+.035*(.5-q)*(1 if i%2 else -1),.5+wd*(2*q-1),.020+.022*np.sin(np.pi*q)) for q in np.linspace(0,1,11)],.034,3)
    for sg2 in (-1,1): tube([on(.385,.5,.06)+r*sg2*(.0+.42*np.sin(np.pi*q)*(.6+.4*q))+f*(.10*q+.12*np.sin(2*np.pi*q))+np.array([0,.10*np.sin(np.pi*q)-.05*q,0]) for q in np.linspace(0,1,15)],.030,3); tube([on(.385,.5,.05)+r*sg2*.30*q+f*(.26*q)+np.array([0,.05*np.sin(np.pi*q)-.26*q*q,0]) for q in np.linspace(0,1,10)],.026,3)
    P=np.array(P); Q=np.array(Fq); tz=((P-c0)@f-(zz0-c0@f))/LL_; w=np.zeros((len(P),len(BN))); k=S01(.60,.82,tz); w[:,BI['toe.'+s]]=k; w[:,BI['foot.'+s]]=1-k
    if s=='R': pass
    nn=nrm(P,Q); cen=c0+f*(zz0+.5*LL_-c0@f)+np.array([0,GY+.3,0]); flip=((P-cen)*nn).sum(1); 
    for kd in (0,1,2):
        mk=np.array(K)==kd
        if np.median(flip[mk])<0: fm=mk[Q[:,0]]; Q[fm]=Q[fm][:,::-1]
    return dict(P=P,Q=Q,uv=np.array(UV_),k=np.array(K),w=w)
SHOE=[shoe(s) for s in 'LR']; print('but',SHOE[0]['P'].shape, SHOE[0]['P'].min(0),SHOE[0]['P'].max(0))
if __name__=='__main__':
    # podglad: cialo + ubranie
    import look
    def render(parts,az,w=420,h=640,s=33.,cy=None):
        im=np.full((h,w),245,np.uint8); r=np.array([np.cos(az),0,-np.sin(az)]); d=np.array([np.sin(az),0,np.cos(az)]); it=[]
        for X,Q,c in parts:
            u=X@r*s+w/2; v=h-20-(X[:,1]-GY+.25)*s; P=np.stack([u,v],-1); q=X[Q]; n=un(np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1])+1e-12); z=(X@d)[Q].mean(1); l=n@un(r*-.5+d*.7+np.array([0,.5,0])); vis=n@d>0
            for i in np.flatnonzero(vis): it.append((z[i],P[Q[i]],int(c*(.35+.65*max(0,l[i])))))
        it.sort(key=lambda a:a[0])
        for z,p,c in it: cv2.fillConvexPoly(im,np.round(p*8).astype(np.int32),c,cv2.LINE_8,3)
        return im
    pr=[(V,body[(aw[body]>.5).all(1)|(V[body][:,:,1]>-2.2).all(1)],225),(shirt['T'],shirt['Q'],150),(jean['T'],jean['Q'],110)]+[(b['P'],b['Q'],200) for b in SHOE]
    a=np.hstack([render(pr,az) for az in (0,.7,1.57,3.14)]); fz=np.hstack([render([(b['P'],b['Q'],220) for b in SHOE],az,560,360,150.) for az in (0.,.7,1.57)]); cv2.imwrite('../shots/c1.png',np.vstack([a[:,:1680],fz[:,:1680]]))
