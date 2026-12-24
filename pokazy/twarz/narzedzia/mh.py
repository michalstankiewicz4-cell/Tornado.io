# Wczytanie siatki MakeHuman (CC0) i jej celow
import numpy as np, glob, os, functools
D='/home/claude/src_mh/mh/makehuman/data/'
def obj(p):
    V=[];VT=[];F=[];FT=[];G=[];g=''
    for l in open(p):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g=l[2:].strip()
        elif l.startswith('f '):
            a=[t.split('/') for t in l.split()[1:]]; f=[int(t[0])-1 for t in a]; ft=[int(t[1])-1 if len(t)>1 and t[1] else 0 for t in a]
            if len(f)==3: f.append(f[2]); ft.append(ft[2])
            F.append(f);FT.append(ft);G.append(g)
    return np.array(V),np.array(VT),np.array(F),np.array(FT),np.array(G)
@functools.lru_cache(None)
def target(name,n=19158):
    d=np.zeros((n,3))
    for l in open(D+'targets/'+name+'.target'):
        if l.startswith('#') or not l.strip(): continue
        a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
