from rig import *; import json
def handfix(R):
    for i in range(R['n']):
        for s in 'LR':
            for _ in range(2):
                g,P=fk(R['q'][i],R['hip'][i]); w=P[BI['wrist.'+s]]; tip=w+g[BI['wrist.'+s]]@((TAIL[BI['finger3-3.'+s]]-WR[s])*.55); lo=min(w[1]-.55,tip[1]-.12); 
                if lo>=GY-.2: break
                T_=w+np.array([0,GY-.2-lo,0]); S0=P[BI['upperarm01.'+s]]; E0=P[BI['lowerarm01.'+s]]; l1=np.linalg.norm(E0-S0); l2=np.linalg.norm(w-E0); d=T_-S0; D_=np.clip(np.linalg.norm(d),.3,(l1+l2)*.999); u=un(d); pole=(E0-S0)-u*((E0-S0)@u); 
                if np.linalg.norm(pole)<.05: pole=g[BI['spine01']]@np.array([.6 if s=='L' else -.6,0,-1.])
                pole=un(pole-u*(pole@u)); c=np.clip((l1*l1+D_*D_-l2*l2)/(2*l1*D_),-1,1); E1=S0+u*c*l1+pole*np.sqrt(1-c*c)*l1; W1=S0+u*D_; a=LI['ar'+s]; f=LI['fa'+s]; M=q2m(R['q'][i][[a,f]]); R['q'][i][a]=m2q(rot(E0-S0,E1-S0)@M[0]); R['q'][i][f]=m2q(rot(w-E0,W1-E1)@M[1])
    return R
def cont(q):
    for i in range(1,len(q)): q[i]*=np.where((q[i]*q[i-1]).sum(-1)<0,-1,1)[:,None]
    return q
def loop(name,f0,lo,hi): # cykl kroku: szukamy klatki najbardziej podobnej do poczatku, prostujemy kierunek i domykamy szew
    best=None
    for f1 in range(lo,hi,4):
        R=retarget(name,f0,f1,0.,lock=False); a,b=R['q'][0],R['q'][-1]; va=R['q'][1]-R['q'][0]; vb=R['q'][-1]-R['q'][-2]; e=(1-np.abs((a*b).sum(-1))).sum()*4+np.abs(va-vb).sum()*.5+abs(R['hip'][0,1]-R['hip'][-1,1])
        if best is None or e<best[0]: best=(e,f1)
    f1=best[1]; pad=24; R=retarget(name,f0,f1+pad,0.) ; n=(f1-f0)//4; d=R['hip'][n]-R['hip'][0]; y=-np.arctan2(d[0],d[2]); R=retarget(name,f0,f1+pad,y); d=R['hip'][n]-R['hip'][0]; d[1]=0; q=R['q'][:n+1].copy(); h=R['hip'][:n+1].copy(); an={s:R['an'][s][:n+1].copy() for s in 'LR'}
    k=pad//4
    for j in range(k): # poczatek przechodzi w ciag dalszy konca
        w=1-ss_((j+.5)/k); a=R['q'][n+j]; a=a*np.where((a*q[j]).sum(-1)<0,-1,1)[:,None]; q[j]=un(q[j]*(1-w)+a*w); h[j]=h[j]*(1-w)+(R['hip'][n+j]-d)*w
        for s in 'LR': an[s][j]=an[s][j]*(1-w)+(R['an'][s][n+j]-d)*w
    q[n]=q[0]*np.where((q[0]*q[n-1]).sum(-1)<0,-1,1)[:,None]; h[n]=h[0]+d
    h[:,0]-=np.linspace(0,1,n+1)*0; print(name,'cykl',f0,f1,'blad',round(best[0],3),'krok',d.round(2),'predkosc m/s',round(np.linalg.norm(d)/((f1-f0)/120)/10,2)); 
    for s in 'LR': an[s][n]=an[s][0]+d
    return dict(q=cont(q),hip=h,n=n+1,an=an,d=d.tolist())
ss_=lambda t: t*t*(3-2*t)
OUT={}
OUT['idzie']=loop('35_01',1,120,160); OUT['biegnie']=loop('09_01',1,76,104)
def one(k,name,a,b,face=None,travel=False,hands=False,**kw):
    R=retarget(name,a,b,0.,**kw)
    if travel: d=R['hip'][-1]-R['hip'][0]; y=-np.arctan2(d[0],d[2]); R=retarget(name,a,b,y,**kw)
    if hands: handfix(R)
    d=(R['hip'][-1]-R['hip'][0]); f=q2m(R['q'][:,0])@np.array([0,0,1.]); print(k,R['n'],'kl. przemieszczenie',d.round(1),'kierunek pocz/kon',np.degrees(np.arctan2(f[0,0],f[0,2])).round(),np.degrees(np.arctan2(f[-1,0],f[-1,2])).round(),'min kostek',min(R['an'][s][:,1].min() for s in 'LR')-AN['L'][1]); OUT[k]=dict(q=cont(R['q']),hip=R['hip'],n=R['n'],d=d.tolist())
one('macha','143_25',40,640); one('tanczy','143_35',60,1064); one('skacze','118_01',140,580); one('pajacyki','13_29',100,540); one('przysiady','13_29',3810,4500); one('kopie','10_02',190,590,travel=False); one('gwiazda','49_06',54,481,travel=True,hands=True); one('salto','90_08',126,337); one('siada','143_18',10,360); one('stoi','13_11',20,96); one('boks','14_01',100,900)
if __name__=='__main__':
    b=b''; meta={}
    for k,R in OUT.items():
        q=(np.clip(R['q'],-1,1)*32767).astype(np.int16); h=np.round(R['hip']*100).astype(np.int16) # biodra wzgledem (0,ziemia?,0)
        meta[k]=[len(b),R['n'],[round(x,3) for x in R['d']]]; b+=q.tobytes()+h.tobytes(); b+=b'\0'*((-len(b))%4)
    open('/tmp/anim.bin','wb').write(b); json.dump(meta,open('/tmp/anim.json','w')); np.save('/tmp/anim.npy',{k:dict(q=R['q'],hip=R['hip']) for k,R in OUT.items()},allow_pickle=True); print(len(b)/1e3,'kB')
