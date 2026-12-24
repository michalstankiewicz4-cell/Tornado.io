# wczytanie BVH (CMU mocap, konwersja B. Hahne) i kinematyka
import numpy as np,re
C='/home/claude/src_cmu/cmu-mocap/data/'
def rx(a): c,s=np.cos(a),np.sin(a); o=np.zeros_like(a); i=o+1; return np.stack([i,o,o,o,c,-s,o,s,c],-1).reshape(a.shape+(3,3))
def ry(a): c,s=np.cos(a),np.sin(a); o=np.zeros_like(a); i=o+1; return np.stack([c,o,s,o,i,o,-s,o,c],-1).reshape(a.shape+(3,3))
def rz(a): c,s=np.cos(a),np.sin(a); o=np.zeros_like(a); i=o+1; return np.stack([c,-s,o,s,c,o,o,o,i],-1).reshape(a.shape+(3,3))
def load(name):
    p=f"{C}{int(name.split('_')[0]):03d}/{name}.bvh"; L=open(p,errors='ignore').read().split('\n'); names=[];par=[];off=[];ch=[];st=[];i=0;cur=-1;end=False
    while not L[i].startswith('MOTION'):
        t=L[i].split(); i+=1
        if not t: continue
        if t[0] in('ROOT','JOINT'): names.append(t[1]);par.append(st[-1] if st else -1);off.append([0,0,0]);ch.append([]);cur=len(names)-1;end=False
        elif t[0]=='End': end=True; cur=-2
        elif t[0]=='{': st.append(cur)
        elif t[0]=='}': st.pop(); cur=st[-1] if st else -1; end=False
        elif t[0]=='OFFSET':
            if st[-1]>=0: off[st[-1]]=[float(x) for x in t[1:]]
        elif t[0]=='CHANNELS': ch[st[-1]]=t[2:]
    n=int(L[i+1].split()[1]); D=np.array([[float(x) for x in l.split()] for l in L[i+3:i+3+n] if l.strip()]); k=0; pos=None; G=[None]*len(names); X=[None]*len(names)
    for j,nm in enumerate(names):
        m=np.tile(np.eye(3),(len(D),1,1)); pp=np.tile(np.array(off[j],float),(len(D),1))
        for c in ch[j]:
            v=D[:,k]; k+=1
            if c.endswith('position'): pp[:,'XYZ'.index(c[0])]=v
            else: m=m@{'X':rx,'Y':ry,'Z':rz}[c[0]](np.radians(v))
        if par[j]<0: G[j]=m; X[j]=pp
        else: G[j]=G[par[j]]@m; X[j]=X[par[j]]+np.einsum('nij,nj->ni',G[par[j]],np.tile(np.array(off[j],float),(len(D),1)))
    return names,par,np.stack(G,1),np.stack(X,1),D
