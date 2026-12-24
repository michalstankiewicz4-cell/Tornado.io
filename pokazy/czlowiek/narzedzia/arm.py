# ramiona i dlonie: siatka poziomu 1, atlas, tekstury skory, okluzja
from cloth import *; from tex import *; import sys
def arms():
    lim=np.where(isarm,1,0); f_ok=(aw[body]>.5).all(1)&(armt[body]>.30).all(1); f0=body[f_ok]; t0=FT[G=='body'][f_ok]; vi,f=np.unique(f0,return_inverse=True); f=f.reshape(-1,4); ti,t=np.unique(t0,return_inverse=True); t=t.reshape(-1,4); uv=VT[ti]; S,Q=ex.cc(f,len(vi)); S2,Q2=ex.linuv(t,len(ti)); return vi,f,ti,t,uv,S,Q,S2,Q2
vi,f,ti,t,uv,S,Q,S2,Q2=arms(); X=S@V[vi]; n=nrm(X,Q); w=S@W[vi]
o=np.zeros_like(uv); u,v=uv.T; hand=v<.25; L=(u<.55)&hand; R_=hand&~L; al=~hand&(u<.4); ar=~hand&~al
def box(m,x0,y0,x1,y1):
    a,b=uv[m].min(0),uv[m].max(0); k=min((x1-x0)/(b[0]-a[0]),(y1-y0)/(b[1]-a[1])); o[m]=(uv[m]-a)*k+[x0,y0]; return k
print('skale',box(L,.004,.52,.5,.996),box(R_,.504,.52,.996,.996),box(al,.004,.02,.5,.51),box(ar,.504,.02,.996,.51))
UV=S2@o; vof=np.zeros(len(UV),int); vof[Q2.ravel()]=Q.ravel()
if __name__=='__main__':
    W_=int(sys.argv[1]) if len(sys.argv)>1 else 2048; tp=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]); tt=np.vstack([Q2[:,[0,1,2]],Q2[:,[0,2,3]]]); m=trimesh.Trimesh(X,tp,process=False); I_=RayMeshIntersector(m); rng=np.random.default_rng(1)
    def rays(sign,cnt,cone,maxd):
        acc=np.zeros(len(X)); up=np.where(np.abs(n[:,[1]])>.9,[[1.,0,0]],[[0,1.,0]]); T1=un(np.cross(up,n)); B1=np.cross(n,T1)
        for k in range(cnt): uu=(k+rng.random(len(X)))/cnt; ph=k*.618034*2*np.pi; r=np.sqrt(uu)*cone; z=np.sqrt(1-r*r); d=(T1*(r*np.cos(ph))[:,None]+B1*(r*np.sin(ph))[:,None]+n*z[:,None])*sign; i,ri,lo=I_.intersects_id(X+n*(.008 if sign>0 else -.015),d,multiple_hits=False,return_locations=True); di=np.full(len(X),maxd); di[ri]=np.minimum(np.linalg.norm(lo-X[ri],axis=1),maxd); acc+=di/maxd
        return acc/cnt
    ao=rays(1,64,1.,.8)**.8; th=rays(-1,24,.8,.45); A1=adj(Q,len(X))
    for _ in range(2): ao=.5*ao+.5*(A1@ao); th=.4*th+.6*(A1@th)
    np.savez('/tmp/armv.npz',ao=ao,th=th)
    i,b=raster(UV.astype(f32),tt,W_,W_); ok=np.flatnonzero(i>=0); I=i[ok]; B=np.clip(b[ok],0,1); B/=B.sum(1)[:,None]; ip=lambda a:(a[tp[I]]*(B if a.ndim==1 else B[:,:,None])).sum(1).astype(f32); x=np.ascontiguousarray(ip(X)); nn=ip(n); nn/=np.linalg.norm(nn,axis=1)[:,None]; AO=ip(ao)
    n1=fbm(x,2.2,4,.55,11); n2=fbm(x,7.5,5,.55,23); n3=fbm(x,28,4,.6,31); n4=fbm(x,95,3,.6,47); g=lambda a,w: np.exp(-(a/w)**2); sm=ex.sm
    mel=.74+.16*(n1-.5)*2+.13*(n2-.5)*2+.07*(n3-.5)*2; hem=.46+.17*(n2-.5)*2+.10*(n3-.5)*2; H=.0018*(n3-.5)+.0010*(n4-.5); rough=.52+.05*(n2-.5)+.06*(n4-.5); nail=np.zeros(len(x),f32); lun=nail.copy()
    f1,f2,ci=worley(x,9.,1.,5); mel+=.22*sm(.10,.03,f1)*(ci>.6); fine=worley(x,60,1.,19); H-=.0012*sm(.0,.12,fine[1]-fine[0])*0+.0010*sm(.45,.05,fine[0])
    for s in 'LR':
        sd=(x[:,0]>0)==(s=='L'); wr=WR[s]; up=un(HEAD[BI['finger2-1.'+s]]-HEAD[BI['finger5-1.'+s]]); fw=un(MF[s]-wr); dors=un(np.cross(fw,up))*(1 if s=='L' else -1)
        if s=='L': pass
        # grzbiet dloni: strona, po ktorej paznokcie; w pozie A grzbiet patrzy do gory/przodu
        if dors[1]<0: dors=-dors
        dn=nn@dors; hd_=sm(-.3,.5,(x-wr)@fw)*sd; palm=sm(.0,-.45,dn)*hd_; back=sm(0,.4,dn)*hd_; mel-=.22*palm; hem+=.20*palm; print(s,'grzbiet',dors.round(2))
        for k in range(1,6):
            J=[HEAD[BI[f'finger{k}-{j}.{s}']] for j in (1,2,3)]+[TAIL[BI[f'finger{k}-3.{s}']]]; ax_=un(J[3]-J[2]); bd=dors if k>1 else un(un(np.cross(J[2]-J[1],J[1]-J[0])+1e-6)*0+dors*.5+un(np.cross(fw,dors))*(.86 if ((HEAD[BI['finger1-2.'+s]]-MF[s])@np.cross(fw,dors))>0 else -.86)); bd=un(bd-ax_*(bd@ax_)); lat=np.cross(ax_,bd); L3=np.linalg.norm(J[3]-J[2]); q=x-J[2]; a_=q@ax_/L3; l_=q@lat; h_=q@bd; near=(np.linalg.norm(q-ax_*(q@ax_)[:,None],axis=1)<.16)&sd&(a_>-.2)&(a_<1.35)
            wd=.058 if k>1 else .075; wd*=.88 if k==5 else 1; r=np.sqrt(np.clip(((a_-.80)/.36),-9,9)**4+(l_/wd)**4); d_=nn@bd; N_=sm(1.06,.96,r)*near*(d_>.25); nail=np.maximum(nail,N_); lun=np.maximum(lun,N_*sm(.62,.56,a_+.05*(l_/wd)**2)*.8); edge=np.exp(-((r-1.08)/.07)**2)*near*(d_>.2); H-=.0045*edge; hem+=.30*edge; H+=.003*N_; tip=N_*sm(1.06,1.10,a_+.04*(l_/wd)**2); lun=np.maximum(lun,tip*1.3); hem+=.18*sm(.4,.9,a_)*near*(1-N_)
            for j in (0,1,2): # stawy: zaczerwienienie i zmarszczki
                p=J[j]; e=x-p; ad=un(J[j+1]-J[j]) if j<3 else ax_; al_=e@ad; rr=np.linalg.norm(e,axis=1); m_=np.exp(-(rr/.17)**2)*sd; dk=np.clip(nn@bd,0,1); hem+=.24*m_*dk; mel+=.10*m_*dk
                if j: H-=.0032*m_*dk*np.abs(np.sin(al_*95+4*(n2-.5)+1.5*np.sin((e@np.cross(ad,bd))*22)))**.6; H-=.004*np.exp(-(al_/.012)**2)*sm(.0,-.4,nn@bd)*sd*(rr<.2)
        # zyly na grzbiecie dloni i przedramieniu
        c1=(x-wr)@fw; c2=(x-wr)@np.cross(fw,dors); vv=np.zeros(len(x),f32)
        for k,(c,am) in enumerate(((-.22,1.),(-.02,.9),(.18,.8))): ph=c+.10*np.sin(c1*3.1+k*2)+.05*np.sin(c1*7+k)+(n1-.5)*.25; vv=np.maximum(vv,am*np.exp(-((c2-ph)/.026)**2)*sm(-2.2,-.8,c1)*sm(1.05,.5,c1))
        vv*=back*0+sm(0,.4,dn)*sd; H+=.0075*vv; hem-=.12*vv; mel+=.05*vv
        for c,am in ((0.02,1.),(-.05,.6)): H-=.004*am*np.exp(-((c1-c-.03*np.sin(c2*6))/.010)**2)*sm(0,-.4,dn)*sd # bruzdy nadgarstka
        for (a0,b0,a1,b1) in ((.35,.30,.75,-.30),(.55,.30,.85,-.05),(.15,.02,.72,.25)): e0=np.array([a0,b0]);e1=np.array([a1,b1])-e0; c=np.c_[c1,c2*(1 if s=='L' else -1)]-e0; tt_=np.clip((c@e1)/(e1@e1),0,1); dd=np.linalg.norm(c-tt_[:,None]*e1+np.c_[tt_*0,.06*np.sin(tt_*3.14)],axis=1); H-=.006*np.exp(-(dd/.014)**2)*palm
    f1,f2,ci=worley(x,30,.95,13); 
    K0=np.array([.17,.20,.24]); Km=np.array([.33,.74,1.22]); Kh=np.array([.13,.70,.56]); col=np.exp(-(K0+mel[:,None]*Km+hem[:,None]*Kh)); nc=np.array([.70,.47,.40]); col=col*(1-nail[:,None]*.85)+nc*nail[:,None]*.85; lw=np.clip(lun,0,1)[:,None]*.55; col=col*(1-lw)+np.array([.80,.70,.62])*lw; col*=(.93+.14*n4)[:,None]; col*=(.82+.18*sm(.05,.45,AO))[:,None]; rough=np.where(nail>.5,.24,rough)
    ok_=ok; W=W_
    src=open('bake.py').read(); a=src.index('def tang('); z=src.index('srgb=lambda'); P_s,N_s=X,n; P=X.astype(f32); UVs=UV
    code=src[a:z].replace("print('mm na teksel (twarz)',np.median(pu[(front>.9)&(ax<.4)])*100)","print('mm na teksel',np.median(pu)*100)").replace('/home/claude/glowa/','/home/claude/czl/'); UV=UV.astype(f32); exec(code)
    srgb=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055); s=srgb(np.clip(col,0,1))*255; save([s[:,0],s[:,1],s[:,2]],'ramiona',W,90,(170,125,108)); a,c=nrm_(H) if 'nrm_' in globals() else nrm(H); save([enc(a),enc(c),np.clip(rough,0,1)*255],'ramiona_r',W,91,(127.5,127.5,130)); im=np.zeros((W*W,3),f32); im[ok]=s; cv2.imwrite('../shots/arm.png',cv2.resize(im.reshape(W,W,3)[:,:,::-1],(1000,1000)))
