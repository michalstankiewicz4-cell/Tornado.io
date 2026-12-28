import cv2,numpy as np,math,os,sys,json,base64,time; sys.path.insert(0,'bake')
os.environ['OPENCV_IO_MAX_IMAGE_PIXELS']='4000000000'
import alb; from reg import T5; from multiprocessing import Pool
Z8='/home/claude/src_ziemia/z8/tiles/8/'; F='/home/claude/src_ziemia/fr/src/assets/'
def l5(a):
    x,y=a; T,B=1024,8; H=32768; la=[90-(y*T-B+k+.5)/H*180 for k in range(T+2*B)]; mer=lambda q:(1-math.asinh(math.tan(math.radians(q)))/math.pi)/2*65536-.5; m=[mer(q) for q in la]; j0,j1=int(m[0])//256,int(m[-1]+2)//256; i0=x*4-1
    im=np.vstack([np.hstack([(lambda t: t if t is not None else np.zeros((256,256,3),np.uint8))(cv2.imread(f'{Z8}{(i0+i)%256}/{j}.jpeg')) for i in range(6)]) for j in range(j0,j1+1)])
    yy=np.array(m,np.float32)-j0*256; k=65536/65536; xx=np.arange(256-B,256+T+B,dtype=np.float32); st=abs(m[1]-m[0]); 
    if st>1.3: im=cv2.GaussianBlur(im,(1,3),0,sigmaY=st*.35)
    o=cv2.remap(im,np.tile(xx,(len(yy),1)),np.tile(yy[:,None],(1,len(xx))),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); f=f't/5_{x}_{y}.webp'; cv2.imwrite(f,o,[cv2.IMWRITE_WEBP_QUALITY,74]); return os.path.getsize(f)
if __name__=='__main__':
    with Pool(2) as p: s=p.map(l5,T5); print('L5',len(s),sum(s)/1e6)
    N=cv2.imread(F+'night_lights_modified.png',0); print('noc',N.shape,(N>0).mean()); np.save('/tmp/nig3.npy',N[:,:,None]); L=N
    for z in (2,1,0): L=cv2.resize(L,(L.shape[1]//2,L.shape[0]//2),interpolation=cv2.INTER_AREA); np.save(f'/tmp/nig{z}.npy',L[:,:,None])
    J=[(z,x,y,'nig',80) for z in range(4) for y in range(1<<z) for x in range(2<<z)]
    with Pool(2) as p: s=p.map(alb.tile,J); print('noc',len(s),sum(s)/1e6)
    h=cv2.imread(F+'Bump.jpg',0); print('wys',h.min(),h.max(),np.bincount(h.ravel())[:16]); h=cv2.resize(h,(8192,4096),interpolation=cv2.INTER_AREA).astype(np.float32); lo=np.bincount(cv2.imread(F+'Bump.jpg',0).ravel()).argmax(); h=np.clip((h-lo)/(255-lo),0,1); h=cv2.GaussianBlur(h,(0,0),.7); cv2.imwrite('wys.webp',(np.sqrt(h)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
    c=cv2.imread(F+'Clouds.png',0).astype(np.float32)/255; la=90-(np.arange(2048)+.5)/2048*180; f=np.interp(la,[-90,-74,-61,72,80,90],[.10,.12,1,1,.25,.2])[:,None]; c=c*f; c[:14]*=np.linspace(0,1,14)[:,None]; c=np.clip((c-.03)/.97,0,1); cv2.imwrite('chmury.webp',(c*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]); print('chmury',c.mean())
    # wiatr: 9 terminow GFS co 6 h, wygladzony i podniesiony do poziomu chmur
    W=[]; wd='/home/claude/src_ziemia/wind/demo/wind/'; ty=['2000','2006','2012','2018','2100','2106','2112','2118','2200']
    for t in ty:
        m=json.load(open(f'{wd}201611{t}.json')); i=cv2.imread(f'{wd}201611{t}.png')[:,:,::-1].astype(np.float32); u=i[:,:,0]/255*(m['uMax']-m['uMin'])+m['uMin']; v=i[:,:,1]/255*(m['vMax']-m['vMin'])+m['vMin']; W.append(np.stack([u,v],-1))
    W=np.stack(W); print('wiatr',W.shape,'srednia strefowa u',[(int(90-k),round(float(W[:,k,:,0].mean()),1)) for k in range(5,180,15)])
    out=[]
    for w in W:
        p=np.concatenate([w[:,-20:],w,w[:,:20]],1); p=cv2.GaussianBlur(p,(0,0),1.6)[:,20:-20]; la=np.radians(89.5-np.arange(180)); 
        up=9.*np.exp(-((np.abs(la)-math.radians(44))/math.radians(17))**2)-4.*np.exp(-(la/math.radians(13))**2) # srednie prady na wysokosci chmur ponad wiatrem przy ziemi
        p=p*1.25; p[:,:,0]+=up[:,None]; p*=np.clip((90-np.abs(np.degrees(la)))/9,0,1)[:,None,None]; out.append(p)
    O=np.stack(out); print('zakres',O.min(),O.max()); q=np.clip(np.round(O/45*127),-127,127).astype(np.int8)
    st=json.load(open('/home/claude/src_ziemia/cel/data/stars.8.json'))['features']; S=np.array([[f['geometry']['coordinates'][0]%360/360*65535,f['geometry']['coordinates'][1]/90*32767,f['properties']['mag']*1000,float(f['properties']['bv'] or .6)*1000] for f in st if f['properties']['mag']<7.6]); ra=S[:,0].astype(np.uint16); de=S[:,1].astype(np.int16); mg=S[:,2].astype(np.int16); bv=np.clip(S[:,3],-400,2500).astype(np.int16); print('gwiazd',len(S))
    # granice i nazwy
    T=json.load(open('/home/claude/src_ziemia/wa/package/countries-50m.json')); sc,tr=T['transform']['scale'],T['transform']['translate']; use={}
    def walk(a,g):
        for e in a:
            if isinstance(e,list): walk(e,g)
            else: use.setdefault(e if e>=0 else ~e,set()).add(g)
    for i,g in enumerate(T['objects']['countries']['geometries']): walk(g.get('arcs',[]),i)
    A=[]
    for a in T['arcs']: p=np.cumsum(np.array(a),0); A.append(np.c_[p[:,0]*sc[0]+tr[0],p[:,1]*sc[1]+tr[1]])
    seg=[]; coast=[]
    for k,p in enumerate(A):
        L=seg if len(use.get(k,()))>1 else coast
        for u,v in zip(p[:-1],p[1:]):
            if abs(u[0]-v[0])>180 or (abs(u[0])>179.9 and abs(v[0])>179.9): continue
            L.append([*u,*v])
    seg=np.array(seg); coast=np.array(coast); print('odcinki',len(seg),len(coast)); i16=lambda s: np.round(s/np.array([180,90,180,90])*32767).astype(np.int16)
    al={c[2].zfill(3):c[0] for c in json.load(open('/home/claude/src_ziemia/iso/package/codes.json'))}; pl=json.load(open('/home/claude/src_ziemia/iso/package/langs/pl.json'))['countries']; nm=[]
    for g in T['objects']['countries']['geometries']:
        P=[]; 
        def ring(r): return np.concatenate([A[e] if e>=0 else A[~e][::-1] for e in r])
        for pg in (g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']] if g['type']=='Polygon' else []): P.append(ring(pg[0]))
        if not P: continue
        def ar(p): x=p[:,0]*np.cos(np.radians(p[:,1].mean())); y=p[:,1]; return abs((x[:-1]*y[1:]-x[1:]*y[:-1]).sum()/2)
        b=max(P,key=ar); a=ar(b); cx,cy=b[:-1].mean(0); m=np.zeros((200,200),np.uint8); mn,mx=b.min(0),b.max(0); s=196/max((mx-mn).max(),1e-6); cv2.fillPoly(m,[np.round((b-mn)*s+2).astype(np.int32)],255); d=cv2.distanceTransform(m,cv2.DIST_L2,5); y,x=np.unravel_index((d-(np.abs(np.arange(200)[None]-((cx-mn[0])*s+2))+np.abs(np.arange(200)[:,None]-((cy-mn[1])*s+2)))*.06).argmax(),d.shape); c=al.get(str(g.get('id')).zfill(3)); n=pl.get(c) if c else None; n=n[0] if isinstance(n,list) else n
        if n: nm.append([n,round((x-2)/s+mn[0],2),round((y-2)/s+mn[1],2),round(a,1)])
        else: print('bez nazwy',g['properties'],round(a,1))
    ren={'Stany Zjednoczone Ameryki':'Stany Zjednoczone','Federacja Rosyjska':'Rosja','Iran, Islamska Republika':'Iran'}; nm=[[ren.get(n[0],n[0]),*n[1:]] for n in nm]; nm.sort(key=lambda n:-n[3]); print([n[0] for n in nm[:60]])
    bl=b''; meta={}
    def put(k,a):
        global bl; meta[k]=[len(bl),a.size]; bl+=a.tobytes(); bl+=b'\0'*((-len(bl))%4)
    put('wind',q); put('ra',ra); put('de',de); put('mg',mg); put('bv',bv); put('gr',i16(seg)); put('br',i16(coast)); meta['names']=nm; meta['t5']=[f'{x}_{y}' for x,y in T5]
    open('src/data.js','w').write('const DATA='+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+';\nconst BLOB="'+base64.b64encode(bl).decode()+'";\n'); print(len(bl)/1e3,'kB'); m=cv2.cvtColor(cv2.imread('/home/claude/src_ziemia/lroc_color_poles_1024.webp'),cv2.COLOR_BGR2GRAY); cv2.imwrite('ksiezyc.webp',cv2.merge([m,m,m]),[cv2.IMWRITE_WEBP_QUALITY,90])
