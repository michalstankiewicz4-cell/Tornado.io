# siatka: opuszczenie ramion, podzial Catmulla-Clarka (rzadka macierz), cele mimiki, maski
from ident import *
import scipy.sparse as sp, json, sys
def cc(F,n):
    E=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),1); U,inv=np.unique(E,axis=0,return_inverse=True); inv=inv.ravel(); nf=len(F); ne=len(U); fi=np.tile(np.arange(nf),4)
    cnt=np.bincount(inv,minlength=ne); bd=cnt==1
    Fp=sp.csr_matrix((np.full(nf*4,.25),(np.repeat(np.arange(nf),4),F.ravel())),shape=(nf,n))
    Em=sp.csr_matrix((np.full(ne*2,.5),(np.repeat(np.arange(ne),2),U.ravel())),shape=(ne,n))
    EF=sp.csr_matrix((1/cnt[inv],(inv,fi)),shape=(ne,nf)); Ei=.5*Em+.5*(EF@Fp); w=sp.diags(bd.astype(float)); Ep=w@Em+(sp.identity(ne)-w)@Ei
    val=np.bincount(U.ravel(),minlength=n); VF=sp.csr_matrix((np.ones(nf*4),(F.ravel(),np.repeat(np.arange(nf),4))),shape=(n,nf)); fc=np.asarray(VF.sum(1)).ravel(); VF=sp.diags(1/np.maximum(fc,1))@VF
    VE=sp.csr_matrix((np.ones(ne*2),(U.ravel(),np.repeat(np.arange(ne),2))),shape=(n,ne)); VEa=sp.diags(1/np.maximum(val,1))@VE; v=np.maximum(val,3).astype(float)
    Vi=sp.diags(1/v)@(VF@Fp)+sp.diags(2/v)@(VEa@Em)+sp.diags((v-3)/v)
    B=U[bd]; vb=np.zeros(n,bool); vb[B.ravel()]=True; Vb=.75*sp.identity(n)+sp.csr_matrix((np.full(len(B)*2,.125),(np.r_[B[:,0],B[:,1]],np.r_[B[:,1],B[:,0]])),shape=(n,n)); d=sp.diags(vb.astype(float)); Vp=d@Vb+(sp.identity(n)-d)@Vi
    S=sp.vstack([Vp,Ep,Fp]).tocsr(); e=inv.reshape(4,nf)+n; f=np.arange(nf)+n+ne
    Q=np.stack([np.c_[F[:,0],e[0],f,e[3]],np.c_[e[0],F[:,1],e[1],f],np.c_[f,e[1],F[:,2],e[2]],np.c_[e[3],f,e[2],F[:,3]]],1).reshape(-1,4)
    return S,Q
def linuv(F,n): # ta sama kolejnosc scian, UV liniowo
    E=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),1); U,inv=np.unique(E,axis=0,return_inverse=True); inv=inv.ravel(); nf=len(F); ne=len(U)
    S=sp.vstack([sp.identity(n),sp.csr_matrix((np.full(ne*2,.5),(np.repeat(np.arange(ne),2),U.ravel())),shape=(ne,n)),sp.csr_matrix((np.full(nf*4,.25),(np.repeat(np.arange(nf),4),F.ravel())),shape=(nf,n))]).tocsr(); e=inv.reshape(4,nf)+n; f=np.arange(nf)+n+ne
    Q=np.stack([np.c_[F[:,0],e[0],f,e[3]],np.c_[e[0],F[:,1],e[1],f],np.c_[f,e[1],F[:,2],e[2]],np.c_[e[3],f,e[2],F[:,3]]],1).reshape(-1,4); return S,Q
gi=lambda g: np.unique(F[G==g])
V=build(A); O=np.array([0,V[np.r_[gi('helper-l-eye'),gi('helper-r-eye')]][:,1].mean(),0]); V=V-O
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for s,g in ((1,'l'),(-1,'r')): # ramiona wzdluz tulowia
    J=V[gi(f'joint-{g}-shoulder')].mean(0); d=V-J; x=d[:,0]*s; w=sm(-.75,.45,x-.25*d[:,1])*(V[:,1]<J[1]+1.2); th=np.radians(-27)*s*w; c,sn=np.cos(th),np.sin(th); R=np.c_[c*d[:,0]-sn*d[:,1],sn*d[:,0]+c*d[:,1],d[:,2]]; m=w>0; V[m]=(J+R)[m]
MAPS={ # zlozenie UV: twarz obrocona o 90 stopni, tulow, usta, oczodoly
}
def atlas(uv,isl):
    u,v=uv[:,0],uv[:,1]; o=np.zeros_like(uv)
    a=isl==0; k=1/.673; X=(v[a]-.147)*k; Y=(.996-u[a])/.357; t=np.linspace(0,1,2001) # wiecej tekseli na twarz niz na kark i uszy
    def W(x,c,w,g): d=1+g*np.exp(-((t-c)/w)**4); q=np.r_[0,np.cumsum((d[1:]+d[:-1])/2)]; return np.interp(x,t,q/q[-1])
    o[a]=np.c_[.003+.994*W(X,.5,.19,3.2),.352+.645*W(Y,.42,.34,1.4)]
    a=isl==1; o[a]=np.c_[.80+(u[a]-.758)*1.1,.005+(v[a]-.012)*1.1]
    a=isl==2; o[a]=np.c_[.005+(u[a]-.12)*1.4,.004+(v[a]-.648)*1.04]
    a=isl==3; o[a]=np.c_[.80+(u[a]-.012)*.95,.19+(v[a]-.547)*.95]
    a=isl==4; o[a]=np.c_[.88+(u[a]-.086)*.95,.19+(v[a]-.547)*.95]
    return o
def prepare():
    keep=(G=='body')&(V[F][:,:,1].min(1)>-3.7); f0=F[keep]; t0=FT[keep]; vi,f=np.unique(f0,return_inverse=True); f=f.reshape(-1,4); ti,t=np.unique(t0,return_inverse=True); t=t.reshape(-1,4); uv=VT[ti]
    import scipy.sparse.csgraph as cg
    r=np.r_[t[:,0],t[:,1],t[:,2]]; c=np.r_[t[:,1],t[:,2],t[:,3]]; n,l=cg.connected_components(sp.coo_matrix((np.ones(len(r)),(r,c)),shape=(len(ti),len(ti))),False); isl=np.zeros(len(ti),int)
    for k in range(n):
        m=l==k; c0=uv[m].mean(0); isl[m]=1 if c0[1]<.14 else 2 if c0[0]<.6 and c0[1]>.645 else 3 if c0[0]<.08 else 4 if c0[0]<.2 else 0
    uv=atlas(uv,isl); S1,Q1=cc(f,len(vi)); S2,Q2=cc(Q1,S1.shape[0]); S=(S2@S1).tocsr(); a1,q1=linuv(t,len(ti)); a2,q2=linuv(q1,a1.shape[0]); UV=(a2@a1)@uv; I2=(a2@a1)@(isl[:,None]==np.arange(5)).astype(float); assert len(Q2)==len(q2)
    E=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,3]],f[:,[3,0]]]); isv=[set() for _ in range(5)]
    for a,b in zip(f.ravel(),isl[t].ravel()): isv[b].add(int(a))
    def ring(start): # odleglosc w pierscieniach siatki od brzegu ust / oczodolu
        d=np.full(len(vi),30.); q=sorted(start); d[q]=0; nb=[[] for _ in vi]
        for a,b in E: nb[a].append(b); nb[b].append(a)
        while q:
            n=[]
            for a in q:
                for b in nb[a]:
                    if d[b]>d[a]+1: d[b]=d[a]+1; n.append(b)
            q=n
        return d
    rm=ring(isv[0]&isv[1]); rl=ring(isv[0]&(isv[3])); rr=ring(isv[0]&(isv[4])); inn=np.array([(k in isv[1]) and (k not in isv[0]) for k in range(len(vi))]); rm[inn]*=-1
    return dict(f=f,t=t,uv0=uv,isl0=isl,rm=rm,rl=rl,rr=rr,vi=vi,S=S,Q=Q2,UV=UV,QT=q2,isl=I2.argmax(1))
if __name__=='__main__':
    M=prepare(); P=M['S']@V[M['vi']]; print('L2',P.shape,M['Q'].shape,M['UV'].shape,M['UV'].min(0),M['UV'].max(0),'szwy',len(M['UV'])-len(P))
    np.savez('/tmp/m.npz',P=P,Q=M['Q'],UV=M['UV'],QT=M['QT'],isl=M['isl'])
    for g in 'lr': e=V[gi(f'helper-{g}-eye')]; c=(e.min(0)+e.max(0))/2; print(g,'oko',c.round(4),'r',(np.linalg.norm(e-c,axis=1)).max().round(4),np.linalg.norm(e-c,axis=1).min().round(4))
