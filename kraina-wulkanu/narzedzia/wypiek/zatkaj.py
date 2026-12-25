"""Zamyka otwarte końce nacieków w jaskiniach (wierzchołek i nasada): dokłada trójkąty do dane/jaskinie/*.bin.gz, wierzchołki zostają te same.
   Ściana jaskini ma jeden otwór, wylot, i ten zostaje. Uruchamiać raz po wypieku jaskiń; drugi raz nic już nie zmienia."""
import gzip,os,numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/../../dane/jaskinie/'
for k in ('gora','lej'):
    b=gzip.open(D+k+'.bin.gz').read(); u=np.frombuffer(b,np.uint8); h=np.array(u[:64].view('<f4')); nv,ni=int(h[6]),int(h[7]); o=64; P=[]
    for e in range(4):
        z=u[o:o+nv].astype(np.int64)|(u[o+nv:o+2*nv].astype(np.int64)<<8); P.append(np.cumsum((z>>1)^-(z&1))&65535); o+=nv*2
    o+=nv*4; oi=o; z=sum(u[o+j*ni:o+(j+1)*ni].astype(np.int64)<<(8*j) for j in range(4)); I=np.cumsum((z>>1)^-(z&1)).reshape(-1,3); reszta=b[oi+4*ni:]
    kod=P[0]<<32|P[1]<<16|P[2]; _,pierw,W=np.unique(kod,return_index=True,return_inverse=True); T=W[I]; ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); T=T[ok]
    E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); s=np.sort(E,1); kl=s[:,0]*len(kod)+s[:,1]; _,inv,cnt=np.unique(kl,return_inverse=True,return_counts=True); B=E[cnt[inv]==1]; nast={}
    for a,c in B: nast.setdefault(int(a),[]).append(int(c))
    N=[]; pet=0; pominiete=0
    while nast:
        a=next(iter(nast)); L=[a]; x=a
        while x in nast:
            y=nast[x].pop(); 
            if not nast[x]: del nast[x]
            x=y
            if x==a: break
            L.append(x)
        if x!=a or not 3<=len(L)<=64: pominiete+=1; continue
        pet+=1
        for i in range(1,len(L)-1): N.append((pierw[L[0]],pierw[L[i+1]],pierw[L[i]]))
    print(k,'zamkniętych końców',pet,'pominiętych pętli',pominiete,'nowych trójkątów',len(N))
    if not N: continue
    J=np.concatenate([I.ravel(),np.array(N).ravel()]).astype(np.int64); d=np.diff(J,prepend=0); z=((d<<1)^(d>>63)).astype(np.uint32); h[7]=len(J); gl=b''.join(((z>>(8*j))&255).astype(np.uint8).tobytes() for j in range(4)); open(D+k+'.bin.gz','wb').write(gzip.compress(h.astype('<f4').tobytes()+b[64:oi]+gl+reszta,9))
