# dane siatki dla przegladarki: poziom 0, cele rzadko, okluzja z poziomu 2
from export import *; import base64,json
M=prepare(); vi=M['vi']; P0=V[vi].astype(np.float32); E=D+'targets/expression/units/caucasian/'
N=[('blL','eye-left-closure'),('blR','eye-right-closure'),('opL','eye-left-opened-up'),('opR','eye-right-opened-up'),('slL','eye-left-slit'),('slR','eye-right-slit'),('bdL','eyebrows-left-down'),('bdR','eyebrows-right-down'),('beL','eyebrows-left-extern-up'),('beR','eyebrows-right-extern-up'),('biL','eyebrows-left-inner-up'),('biR','eyebrows-right-inner-up'),('buL','eyebrows-left-up'),('buR','eyebrows-right-up'),
('co','mouth-compression'),('cp*','mouth-corner-puller'),('dr*','mouth-depression-retraction'),('de*','mouth-depression'),('el*','mouth-elevation'),('ev','mouth-eversion'),('op','mouth-open'),('pa','mouth-parling'),('pl','mouth-part-later'),('pr','mouth-protusion'),('pu','mouth-pursing'),('re*','mouth-retraction'),('ur*','mouth-upward-retraction'),('pt','neck-platysma'),('nc','nose-compression'),('nd','nose-depression'),('daL','nose-left-dilatation'),('daR','nose-right-dilatation'),('neL','nose-left-elevation'),('neR','nose-right-elevation')]
sides=sm(-.16,.16,P0[:,0]); tg={}; jaw={}; lt=np.r_[gi('helper-lower-teeth')]; to=gi('helper-tongue'); J=V[lt]
def lin(d,idx): # przesuniecie sztywne zebow jako funkcja liniowa polozenia
    a=np.c_[V[idx],np.ones(len(idx))]; s,_,_,_=np.linalg.lstsq(a,d[idx],rcond=1e-4); return s.T.round(5).tolist()
blob=b''; 
def put(a): 
    global blob; o=len(blob); blob+=a.tobytes(); blob+=b'\0'*((-len(blob))%4); return [o,a.size]
meta={'P':put(P0),'F':put(M['f'].astype(np.uint16)),'T':put(M['t'].astype(np.uint16)),'U':put(M['uv0'].astype(np.float32)),'isl':put(M['isl0'].astype(np.uint8)),'rm':put(np.clip(M['rm'],-30,30).astype(np.int8)),'rl':put(np.clip(M['rl'],0,30).astype(np.uint8)),'rr':put(np.clip(M['rr'],0,30).astype(np.uint8)),'tg':{},'ea':put((np.clip(sum(np.linalg.norm(T(k),axis=1) for k in ('ears/l-ear-wing-incr','ears/r-ear-wing-incr'))[vi]/sum(np.linalg.norm(T(k),axis=1) for k in ('ears/l-ear-wing-incr','ears/r-ear-wing-incr')).max(),0,1)*255).astype(np.uint8))}
for k,f in N:
    d=T('expression/units/caucasian/'+f); dd=d[vi]
    for kk,w in ([(k[:-1]+'L',sides),(k[:-1]+'R',1-sides)] if k.endswith('*') else [(k,None)]):
        q=dd if w is None else dd*w[:,None]; m=np.linalg.norm(q,axis=1)>2e-4; meta['tg'][kk]=[put(np.flatnonzero(m).astype(np.uint16)),put(np.round(q[m]/.00005).astype(np.int16))]
    if np.abs(d[lt]).max()>1e-3: meta.setdefault('jaw',{})[k.rstrip('*')]=lin(d,lt); print(k,'zeby',np.abs(d[lt]).max().round(3))
v=np.load('/tmp/vert.npz'); meta['ao']=put((np.clip(v['ao'],0,1)*255).astype(np.uint8)); meta['th']=put((np.clip(v['th'],0,1)*255).astype(np.uint8))
tf=F[G=='helper-tongue']; ti,tq=np.unique(tf,return_inverse=True); meta['tP']=put(V[ti].astype(np.float32)); meta['tF']=put(tq.reshape(-1,4).astype(np.uint16))
ut=gi('helper-upper-teeth'); meta['eye']=[(lambda e:((e.min(0)+e.max(0))/2-[0,.006,0]).round(4).tolist())(V[gi(f'helper-{g}-eye')]) for g in 'lr']; meta['ut']=[V[ut].min(0).round(3).tolist(),V[ut].max(0).round(3).tolist()]; meta['lt']=[J.min(0).round(3).tolist(),J.max(0).round(3).tolist()]
meta['joint']={g:V[gi('joint-'+g)].mean(0).round(3).tolist() for g in ('head','neck','jaw')}
open('../src/data.js','w').write('const DATA='+json.dumps(meta,separators=(',',':'))+';\nconst BLOB="'+base64.b64encode(blob).decode()+'";\n'); print(len(blob)/1e3,'kB',meta['eye'],meta['ut'],meta['lt'],meta['joint'])
# luk zebowy z siatki pomocniczej
u=V[ut]; print('gorne luk', u[u[:,1]<u[:,1].min()+.06][:,[0,2,1]].round(2)[np.argsort(u[u[:,1]<u[:,1].min()+.06][:,0])].tolist())
