# szkielet zredukowany, wagi, przeniesienie ruchu z CMU na nasza postac
import json; import export as ex; from ident import *; from bvh import *
V=build(A)-ex.O; O=ex.O; sk=json.load(open(D+'rigs/default.mhskel')); WT=json.load(open(D+'rigs/default_weights.mhw'))['weights']
JP={k:V[np.array(v)].mean(0) for k,v in sk['joints'].items()}; BB=sk['bones']; hd=lambda b: JP[BB[b]['head']]; tl=lambda b: JP[BB[b]['tail']]
F5=[f'finger{i}-{j}' for i in range(1,6) for j in range(1,4)]; MC=[f'metacarpal{i}' for i in range(1,5)]
SIDE=['clavicle','shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02','wrist']+MC+F5+['pelvis','upperleg01','upperleg02','lowerleg01','lowerleg02','foot']
BN=['root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head']+[f'{b}.{s}' for s in 'LR' for b in SIDE]+['toe.L','toe.R']; BI={b:i for i,b in enumerate(BN)}
def par(b):
    p=BB[b]['parent']
    while p and p not in BI: p=BB[p]['parent']
    return p
PAR=[-1 if b=='root' else BI['foot.'+b[-1]] if b.startswith('toe') else BI[par(b)] for b in BN]
HEAD=np.array([np.mean([hd(f'toe{i}-1.{b[-1]}') for i in (1,2,3,4,5)],0) if b.startswith('toe') else hd(b) for b in BN]); TAIL=np.array([np.mean([tl(f'toe{i}-2.{b[-1]}') for i in (1,2,3)],0) if b.startswith('toe') else tl(b) for b in BN])
W=np.zeros((19158,len(BN)))
for k,l in WT.items():
    b=k
    if b.startswith('toe'): b='toe.'+b[-1]
    while b not in BI:
        b=BB[b]['parent']
    for i,q in l: W[i,BI[b]]+=q
W/=np.maximum(W.sum(1),1e-9)[:,None]
def top4(w):
    ix=np.argsort(-w,1)[:,:4]; v=np.take_along_axis(w,ix,1); v/=v.sum(1)[:,None]; q=np.floor(v*255+.5).astype(int); q[:,0]+=255-q.sum(1); return ix.astype(np.uint8),q.astype(np.uint8)
# stawy logiczne
LN=['hips','spA','spB','spC','nk','nk1','hd']+[a+s for s in 'LR' for a in ('sh','ar','fa','ha','ul','ll','ft','to')]; LI={k:i for i,k in enumerate(LN)}
SRC=dict(hips='Hips',spA='LowerBack',spB='Spine',spC='Spine1',nk='Neck',nk1='Neck1',hd='Head')
for s,n in (('L','Left'),('R','Right')): SRC.update({'sh'+s:n+'Shoulder','ar'+s:n+'Arm','fa'+s:n+'ForeArm','ha'+s:n+'Hand','ul'+s:n+'UpLeg','ll'+s:n+'Leg','ft'+s:n+'Foot','to'+s:n+'ToeBase'})
un=lambda v: v/np.linalg.norm(v,axis=-1,keepdims=True)
def rot(a,b): # najkrotszy obrot a na b
    a,b=un(a),un(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def ax(v,a):
    v=un(v); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
P_=lambda b: HEAD[BI[b]]
SH={s:P_('upperarm01.'+s) for s in 'LR'}; EL={s:P_('lowerarm01.'+s) for s in 'LR'}; WR={s:P_('wrist.'+s) for s in 'LR'}; MF={s:P_('finger3-1.'+s) for s in 'LR'}; HP={s:P_('upperleg01.'+s) for s in 'LR'}; KN={s:P_('lowerleg01.'+s) for s in 'LR'}; AN={s:P_('foot.'+s) for s in 'LR'}; TO={s:P_('toe.'+s) for s in 'LR'}; GY=V[np.unique(F[G=='body'])][:,1].min()
LL=np.mean([np.linalg.norm(HP[s]-KN[s])+np.linalg.norm(KN[s]-AN[s]) for s in 'LR'])
def m2q(M):
    M=np.asarray(M); q=np.empty(M.shape[:-2]+(4,)); K=np.empty(M.shape[:-2]+(4,4)); a=M; K[...,0,0]=a[...,0,0]-a[...,1,1]-a[...,2,2]; K[...,1,1]=a[...,1,1]-a[...,0,0]-a[...,2,2]; K[...,2,2]=a[...,2,2]-a[...,0,0]-a[...,1,1]; K[...,3,3]=a[...,0,0]+a[...,1,1]+a[...,2,2]
    for i,j,v in ((0,1,a[...,1,0]+a[...,0,1]),(0,2,a[...,2,0]+a[...,0,2]),(1,2,a[...,2,1]+a[...,1,2]),(0,3,a[...,2,1]-a[...,1,2]),(1,3,a[...,0,2]-a[...,2,0]),(2,3,a[...,1,0]-a[...,0,1])): K[...,i,j]=K[...,j,i]=v
    w,v=np.linalg.eigh(K/3); return v[...,:,-1]
def q2m(q): x,y,z,w=np.moveaxis(q,-1,0); return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def ik(H,A_,G1,G2,s): # biodro H, cel kostki A_, obroty uda i lydki -> poprawione
    k0=KN[s]-HP[s]; a0=AN[s]-KN[s]; l1,l2=np.linalg.norm(k0),np.linalg.norm(a0); K=H+G1@k0; B=K+G2@a0; d=A_-H; D_=np.clip(np.linalg.norm(d),.3,(l1+l2)*.9995); dir_=un(d); hinge=np.cross(K-H,B-K); fw=G1@np.array([0,0,1.]); pole=un(fw-dir_*(fw@dir_)); kd=(K-H)-dir_*((K-H)@dir_); w=np.linalg.norm(kd)/l1; pole=un(pole*max(0,.25-w)*4*.5+un(kd+1e-9)*min(1,w*4)); pole=un(pole-dir_*(pole@dir_)); c=(l1*l1+D_*D_-l2*l2)/(2*l1*D_); s_=np.sqrt(max(0,1-c*c)); K2=H+dir_*c*l1+pole*s_*l1; A2=H+dir_*D_
    return rot(G1@k0,K2-H)@G1,rot(G2@a0,A2-K2)@G2
from scipy.ndimage import gaussian_filter1d as gf
def retarget(name,f0,f1,yaw=None,fps=30,lock=True,mirror=False,zero=None):
    N,par,Gs,X,_=load(name); ix=[N.index(SRC[k]) for k in LN]; T=Gs[0,ix]; XT=X[0]; dl=lambda a,b: XT[N.index(b)]-XT[N.index(a)]
    R0=np.tile(np.eye(3),(len(LN),1,1))
    for s,n in (('L','Left'),('R','Right')):
        a=rot(EL[s]-SH[s],dl(n+'Arm',n+'ForeArm')); R0[LI['ar'+s]]=a; f=rot(a@(WR[s]-EL[s]),dl(n+'ForeArm',n+'Hand'))@a; R0[LI['fa'+s]]=f; R0[LI['ha'+s]]=rot(f@(MF[s]-WR[s]),dl(n+'ForeArm',n+'Hand'))@f
        a=rot(KN[s]-HP[s],dl(n+'UpLeg',n+'Leg')); R0[LI['ul'+s]]=a; R0[LI['ll'+s]]=rot(a@(AN[s]-KN[s]),dl(n+'Leg',n+'Foot'))@a
    # stopy: w pozie T podeszwa plaska, kierunek palcow ze zrodla
        d0=TO[s]-AN[s]; d1=dl(n+'Foot',n+'ToeBase'); y=np.arctan2(d1[0],d1[2])-np.arctan2(d0[0],d0[2]); R0[LI['ft'+s]]=ax(np.array([0,1.,0]),y); R0[LI['to'+s]]=R0[LI['ft'+s]]
    st=120//fps; fr=np.arange(f0,f1+1,st); Gd=np.einsum('fjab,jcb->fjac',Gs[fr][:,ix],T); Gt=Gd@R0; ls=np.mean([np.linalg.norm(dl(n+'UpLeg',n+'Leg'))+np.linalg.norm(dl(n+'Leg',n+'Foot')) for n in ('Left','Right')]); sc=LL/ls
    hipc=X[fr][:,[N.index('LeftUpLeg'),N.index('RightUpLeg')]].mean(1); an={s:X[fr][:,N.index(n+'Foot')] for s,n in (('L','Left'),('R','Right'))}; tb={s:X[fr][:,N.index(n+'ToeBase')] for s,n in (('L','Left'),('R','Right'))}
    allx=X[1:]; ga=np.percentile(np.minimum(allx[:,N.index('LeftFoot'),1],allx[:,N.index('RightFoot'),1]),12) if zero is None else zero
    rest=(HP['L']+HP['R'])/2; hp=hipc*sc; hp[:,1]=(hipc[:,1]-ga)*sc+AN['L'][1]; ankle={s:np.c_[an[s][:,0]*sc,(an[s][:,1]-ga)*sc+AN[s][1],an[s][:,2]*sc] for s in 'LR'}
    if yaw is not None: # ustawienie kierunku: srednia orientacja bioder w pierwszych klatkach -> +z, potem obrot
        d=np.einsum('fab,b->fa',Gt[:3,0],np.array([0,0,1.])).mean(0); R=ax(np.array([0,1.,0]),yaw-np.arctan2(d[0],d[2])); Gt=np.einsum('ab,fjbc->fjac',R,Gt); hp=hp@R.T; ankle={s:ankle[s]@R.T for s in 'LR'}
    o=np.array([hp[0,0],0,hp[0,2]]); hp=hp-o; ankle={s:ankle[s]-o for s in 'LR'}
    # poprzeczne ustawienie stop: roznica szerokosci bioder
    if lock:
        for s in 'LR':
            ball=ankle[s]+np.einsum('fab,b->fa',Gt[:,LI['ft'+s]],TO[s]-AN[s]); v=np.linalg.norm(np.gradient(gf(ball,1,axis=0),axis=0)[:,[0,2]],axis=1)*fps; c=(v<2.6)&(ball[:,1]<TO[s][1]+.55); off=np.zeros((len(fr),3)); k=0; seg=[]
            while k<len(c):
                if c[k]:
                    e=k
                    while e+1<len(c) and c[e+1]: e+=1
                    if e-k>=2: m=ball[k:e+1].mean(0); off[k:e+1,0]=m[0]-ball[k:e+1,0]; off[k:e+1,2]=m[2]-ball[k:e+1,2]; lift=np.minimum(ball[k:e+1,1]-TO[s][1],.5); off[k:e+1,1]=-lift*.85; seg.append((k,e))
                    k=e+1
                else: k+=1
            w=np.zeros(len(fr))
            for a,b in seg: w[a:b+1]=1
            o2=off.copy() # plynne wejscie i wyjscie
            for a,b in seg:
                for q in range(1,7):
                    f=(1-q/7)**2*(1+2*q/7)
                    if a-q>=0 and not w[a-q]: o2[a-q]+=off[a]*f
                    if b+q<len(fr) and not w[b+q]: o2[b+q]+=off[b]*f
            ankle[s]=ankle[s]+o2
            mn=GY+.02; tip=ankle[s]+np.einsum('fab,b->fa',Gt[:,LI['ft'+s]],np.array([0,GY-AN[s][1],.9*0+ (TO[s]-AN[s])[2]])); ankle[s][:,1]+=np.maximum(0,GY-tip[:,1])
    Hoff={s:HP[s]-rest for s in 'LR'}
    for i in range(len(fr)):
        for s in 'LR':
            H=hp[i]+Gt[i,0]@Hoff[s]; a,b=ik(H,ankle[s][i],Gt[i,LI['ul'+s]],Gt[i,LI['ll'+s]],s); Gt[i,LI['ul'+s]]=a; Gt[i,LI['ll'+s]]=b
    q=m2q(Gt)
    for i in range(1,len(q)): q[i]*=np.where((q[i]*q[i-1]).sum(-1)<0,-1,1)[:,None]
    return dict(q=q,hip=hp,an=ankle,n=len(fr))
# logiczne -> kosci (globalne odchylenia od pozy spoczynkowej)
def nl(a,b,t):
    if (a*b).sum()<0: b=-b
    return un(a*(1-t)+b*t)
def qm(a,b): x,y,z,w=a; X,Y,Z,W_=b; return np.array([w*X+x*W_+y*Z-z*Y,w*Y-x*Z+y*W_+z*X,w*Z+x*Y-y*X+z*W_,w*W_-x*X-y*Y-z*Z])
def tw(q,axis): p=q[:3]@axis; t=np.array([*(axis*p),q[3]]); n=np.linalg.norm(t); return t/n if n>1e-6 else np.array([0,0,0,1.])
cj=lambda q: q*np.array([-1,-1,-1,1])
def bones(q):
    g=[np.array([0,0,0,1.])]*len(BN); L=lambda k: q[LI[k]]; s=lambda b,v: g.__setitem__(BI[b],v)
    s('root',L('hips')); s('spine05',nl(L('hips'),L('spA'),.6)); s('spine04',L('spA')); s('spine03',L('spB')); s('spine02',nl(L('spB'),L('spC'),.6)); s('spine01',L('spC')); s('neck01',nl(L('spC'),L('nk'),.6)); s('neck02',L('nk1')); s('neck03',nl(L('nk1'),L('hd'),.55)); s('head',L('hd'))
    for S in 'LR':
        sh,ar,fa,ha=[L(k+S) for k in ('sh','ar','fa','ha')]; s('clavicle.'+S,sh); s('shoulder01.'+S,nl(sh,ar,.22))
        rel=qm(cj(sh),ar); a=un(EL[S]-SH[S]); t=tw(rel,a); s('upperarm01.'+S,qm(ar,cj(nl(np.array([0,0,0,1.]),t,.5)))); s('upperarm02.'+S,ar)
        a=un(WR[S]-EL[S]); rel=qm(cj(fa),ha); t=tw(rel,a); I=np.array([0,0,0,1.]); s('lowerarm01.'+S,qm(fa,nl(I,t,.25))); s('lowerarm02.'+S,qm(fa,nl(I,t,.65))); s('wrist.'+S,ha)
        for b in MC+F5: s(b+'.'+S,ha)
        s('pelvis.'+S,L('hips')); ul=L('ul'+S); rel=qm(cj(L('hips')),ul); t=tw(rel,un(KN[S]-HP[S])); s('upperleg01.'+S,qm(ul,cj(nl(I,t,.5)))); s('upperleg02.'+S,ul); s('lowerleg01.'+S,L('ll'+S)); s('lowerleg02.'+S,L('ll'+S)); s('foot.'+S,L('ft'+S)); s('toe.'+S,L('to'+S))
    return np.array(g)
def fk(q,hip):
    g=q2m(bones(q)); rest=(HP['L']+HP['R'])/2; P=np.zeros((len(BN),3)); P[0]=hip+g[0]@(HEAD[0]-rest)
    for i in range(1,len(BN)): p=PAR[i]; P[i]=P[p]+g[p]@(HEAD[i]-HEAD[p]) if i<len(BN) else 0
    return g,P
def skin(X,w,g,P): Y=np.zeros_like(X); 
def lbs(X,w,g,P):
    M=np.einsum('vb,bij->vij',w,g); t=w@(P-np.einsum('bij,bj->bi',g,HEAD)); return np.einsum('vij,vj->vi',M,X)+t
if __name__=='__main__':
    assert all(p<i for i,p in enumerate(PAR)),[BN[i] for i,p in enumerate(PAR) if p>=i]; print(len(BN),'kosci','noga',LL,'ziemia',GY, 'wagi',W[np.unique(F[G=='body'])].sum(1).min())
