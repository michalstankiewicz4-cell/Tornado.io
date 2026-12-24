import json,base64,sys; import arm as AR; from arm import *
import export as ex2
blob=b''
def put(a):
    global blob; o=len(blob); blob+=a.tobytes(); blob+=b'\0'*((-len(blob))%4); return [o,a.size]
M=ex2.prepare(); vh=M['vi']; P0=V[vh].astype(np.float32); T0=lambda k: ex2.T(k)
N=[('blL','eye-left-closure'),('blR','eye-right-closure'),('opL','eye-left-opened-up'),('opR','eye-right-opened-up'),('slL','eye-left-slit'),('slR','eye-right-slit'),('bdL','eyebrows-left-down'),('bdR','eyebrows-right-down'),('beL','eyebrows-left-extern-up'),('beR','eyebrows-right-extern-up'),('biL','eyebrows-left-inner-up'),('biR','eyebrows-right-inner-up'),('buL','eyebrows-left-up'),('buR','eyebrows-right-up'),
('co','mouth-compression'),('cp*','mouth-corner-puller'),('dr*','mouth-depression-retraction'),('de*','mouth-depression'),('el*','mouth-elevation'),('ev','mouth-eversion'),('op','mouth-open'),('pa','mouth-parling'),('pl','mouth-part-later'),('pr','mouth-protusion'),('pu','mouth-pursing'),('re*','mouth-retraction'),('ur*','mouth-upward-retraction'),('pt','neck-platysma'),('nc','nose-compression'),('nd','nose-depression'),('daL','nose-left-dilatation'),('daR','nose-right-dilatation'),('neL','nose-left-elevation'),('neR','nose-right-elevation')]
sm=ex2.sm; gi=ex2.gi; sides=sm(-.16,.16,P0[:,0]); lt=gi('helper-lower-teeth'); jw=V[lt]
def lin(d,idx): a=np.c_[V[idx],np.ones(len(idx))]; return np.linalg.lstsq(a,d[idx],rcond=1e-4)[0].T.round(5).tolist()
ew=sum(np.linalg.norm(T0(k),axis=1) for k in ('ears/l-ear-wing-incr','ears/r-ear-wing-incr'))
meta={'P':put(P0),'F':put(M['f'].astype(np.uint16)),'T':put(M['t'].astype(np.uint16)),'U':put(M['uv0'].astype(np.float32)),'isl':put(M['isl0'].astype(np.uint8)),'rm':put(np.clip(M['rm'],-30,30).astype(np.int8)),'rl':put(np.clip(M['rl'],0,30).astype(np.uint8)),'rr':put(np.clip(M['rr'],0,30).astype(np.uint8)),'tg':{},'ea':put((np.clip(ew[vh]/ew.max(),0,1)*255).astype(np.uint8))}
for k,f_ in N:
    d=T0('expression/units/caucasian/'+f_); dd=d[vh]
    for kk,w_ in ([(k[:-1]+'L',sides),(k[:-1]+'R',1-sides)] if k.endswith('*') else [(k,None)]):
        q=dd if w_ is None else dd*w_[:,None]; m=np.linalg.norm(q,axis=1)>2e-4; meta['tg'][kk]=[put(np.flatnonzero(m).astype(np.uint16)),put(np.round(q[m]/.00005).astype(np.int16))]
    if np.abs(d[lt]).max()>1e-3: meta.setdefault('jaw',{})[k.rstrip('*')]=lin(d,lt)
v_=np.load('/tmp/vert.npz'); meta['ao']=put((np.clip(v_['ao'],0,1)*255).astype(np.uint8)); meta['th']=put((np.clip(v_['th'],0,1)*255).astype(np.uint8))
tf=F[G=='helper-tongue']; ti_,tq=np.unique(tf,return_inverse=True); meta['tP']=put(V[ti_].astype(np.float32)); meta['tF']=put(tq.reshape(-1,4).astype(np.uint16))
meta['eye']=[(lambda e:((e.min(0)+e.max(0))/2-[0,.006,0]).round(4).tolist())(V[gi(f'helper-{g}-eye')]) for g in 'lr']
used=np.flatnonzero(W[vh].max(0)>.004); meta['hb']=used.tolist(); meta['hw']=put(np.round(W[vh][:,used]*255).astype(np.uint8))
i16=lambda a,s: np.clip(np.round(a/s),-32767,32767).astype(np.int16)
I4,W4=top4(w); a_=np.load('/tmp/armv.npz'); u8=lambda a: (np.clip(a,0,1)*255).astype(np.uint8); assert len(X)<65536 and len(UV)<65536
meta['arm']=dict(P=put(i16(X,.0005)),Q=put(Q.astype(np.uint16)),QT=put(Q2.astype(np.uint16)),U=put((np.clip(UV,0,1)*65535).astype(np.uint16)),I=put(I4),W=put(W4),ao=put(u8(a_['ao'])),th=put(u8(a_['th'])),t=put(u8((S@armt[vi])/2)))
# okluzja ubran w pozie spoczynkowej
mm=trimesh.util.concatenate([trimesh.Trimesh(g['T'],np.vstack([g['Q'][:,[0,1,2]],g['Q'][:,[0,2,3]]]),process=False) for g in (shirt,jean)]+[trimesh.Trimesh(X,np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]),process=False)]); RI=RayMeshIntersector(mm); rng=np.random.default_rng(2)
for nm,g in (('shirt',shirt),('jean',jean)):
    n_=g['n']; T_=g['T']; acc=np.zeros(len(T_)); up=np.where(np.abs(n_[:,[1]])>.9,[[1.,0,0]],[[0,1.,0]]); T1=un(np.cross(up,n_)); B1=np.cross(n_,T1)
    for k in range(48): uu=(k+rng.random(len(T_)))/48; ph=k*3.883; r=np.sqrt(uu); z=np.sqrt(1-r*r); d=T1*(r*np.cos(ph))[:,None]+B1*(r*np.sin(ph))[:,None]+n_*z[:,None]; i,ri,lo=RI.intersects_id(T_+n_*.02,d,multiple_hits=False,return_locations=True); di=np.full(len(T_),4.); di[ri]=np.minimum(np.linalg.norm(lo-T_[ri],axis=1),4.); acc+=di/4
    ao=acc/48; A1=adj(g['Q'],len(T_)); ao=.4*ao+.6*(A1@ao); I4,W4=top4(g['w']); meta[nm]=dict(P=put(i16(T_,.0008)),Q=put(g['Q'].astype(np.uint16)),I=put(I4),W=put(W4),gap=put(i16(((T_-g['X'])*n_).sum(1),.0001)),ao=put(u8(ao)),at=put(u8(g['at']/2)),aw=put(u8(g['aw'])))
meta['shoe']=[dict(P=put(i16(b['P'],.0008)),Q=put(b['Q'].astype(np.uint16)),U=put(b['uv'].astype(np.float32)),k=put(b['k'].astype(np.uint8)),w=put(u8(b['w'][:,BI['toe.'+s]]))) for b,s in zip(SHOE,'LR')]
an=open('/tmp/anim.bin','rb').read(); o0=len(blob); blob+=an; am=json.load(open('/tmp/anim.json')); meta['anim']={k:[o0+o,n_,d] for k,(o,n_,d) in am.items()}
fl={}
for s in 'LR':
    # osie zginania palcow: prostopadle do kosci i do grzbietu dloni
    fw=un(MF[s]-WR[s]); upv=un(HEAD[BI['finger2-1.'+s]]-HEAD[BI['finger5-1.'+s]]); do=un(np.cross(fw,upv)); do=do if do[1]>0 else -do; fl[s]=dict(dors=do.round(4).tolist(),fw=fw.round(4).tolist())
meta.update(bn=BN,par=PAR,head=HEAD.round(4).tolist(),tail=TAIL.round(4).tolist(),ln=LN,hand=fl,gy=round(float(GY),4),g0=round(float(GY-.25),4))
z=np.load('/tmp/anim.npy',allow_pickle=True).item()['siada']; print('siad: biodra y',z['hip'][:,1].min()-(GY-.25),'z',z['hip'][:,2].min())
open('../src/data.js','w').write('const DATA='+json.dumps(meta,separators=(',',':'))+';\nconst BLOB="'+base64.b64encode(blob).decode()+'";\n'); print(len(blob)/1e3,'kB kosci twarzy',[BN[i] for i in used],'ramie',len(X),len(UV))
