"""Doktor modeli z GameLaboratory na siatkach krainy.
   python3 narzedzia/doktor-swiat.py <folder GameLaboratory> <folder na wyniki> [miejsce ...]   (bez miejsc: wszystkie)
   Siatki powstają w shaderach, więc najpierw karta liczy wierzchołki terenu, głazów, sopli i wody przy każdym miejscu, a potem bada je
   doktor (tools/doctor/modeldoctor.js, testy bez tych, które wymagają opisu modelu). Dodatkowo własne pomiary względem terenu:
   głaz nad ziemią, brzeg wody nad ziemią, szpary między kaflami."""
import sys,os,json,base64,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import zrzut; from zrzut import page,ARGS,CT; from playwright.sync_api import sync_playwright
GL=os.path.abspath(sys.argv[1])+'/'; WY=os.path.abspath(sys.argv[2])+'/'; os.makedirs(WY,exist_ok=True); PROM=140
ZBIERZ="""async([k,prom])=>{const x=__e,T=await import('three/tsl'),{terenV}=await import('https://x.test/src/tsl/teren.js'),{glazV}=await import('https://x.test/src/tsl/glazy.js'),R=x.SC.renderer,o={k};
x.go(k,true);x.S.fly=null;x.S.ruch=null;x.step(.001);{const r=R.render;R.render=()=>{};x.draw(0);R.render=r;}const O=x.C.p.slice(),A=x.SC.gTeren.attributes.aI.array,n=x.SC.gTeren.instanceCount;let kaf=[];
for(let pr=prom;pr<4e4&&kaf.length<9;pr*=2){prom=pr;kaf=[];for(let i=0;i<n;i++){const [X,Y,s,z]=A.slice(i*4,i*4+4),dx=Math.max(X-O[0],0,O[0]-X-s),dy=Math.max(Y-O[1],0,O[1]-Y-s);if(Math.hypot(dx,dy)<prom)kaf.push([X,Y,s,z,Math.hypot(dx,dy)]);}}
kaf.sort((a,b)=>a[4]-b[4]);kaf.length=Math.min(kaf.length,90);const N=kaf.length,V=65*65,wez=async(ile,f)=>{const b=T.instancedArray(ile,'vec4');R.compute(T.Fn(()=>{b.element(T.instanceIndex).assign(f(T.int(T.instanceIndex)))})().compute(ile));const a=new Float32Array(await R.getArrayBufferAsync(b.value));b.value.dispose?.();return a};
const ib=T.instancedArray(new Float32Array(kaf.flatMap(q=>q.slice(0,4))),'vec4');const P=await wez(N*V,i=>{const k=i.div(V),v=i.mod(V);return T.vec4(terenV(T.vec2(T.float(v.mod(65)),T.float(v.div(65))).div(64),ib.element(k),T.float(0)).get('P'),0)});
/* głazy: bryła jednostkowa i miejsca z glazV */
const THREE=x.SC.THREE_,ico=new THREE.IcosahedronGeometry(1,1).getAttribute('position').array,iv=T.instancedArray(new Float32Array(Array.from({length:240},(_,i)=>[ico[i*3],ico[i*3+1],ico[i*3+2],0]).flat()),'vec4');const G=[];
for(const [ce,m] of x.pier()){if(ce>40)continue;const s=await wez(m*m,i=>{const r=glazV(iv.element(0).xyz,i,T.float(ce),T.int(m),T.float(0)).toVar();return T.vec4(r.get('P'),r.get('S'))});const id=[];for(let i=0;i<m*m;i++)if(s[i*4+3]>.12&&Math.hypot(s[i*4]-O[0],s[i*4+1]-O[1])<prom)id.push(i);id.sort((a,b)=>s[b*4+3]-s[a*4+3]);id.length=Math.min(id.length,120);if(!id.length)continue;const q=T.instancedArray(new Uint32Array(id),'uint');const p=await wez(id.length*240,i=>T.vec4(glazV(iv.element(i.mod(240)).xyz,T.int(q.element(i.div(240))),T.float(ce),T.int(m),T.float(0)).get('P'),0));for(let j=0;j<id.length;j++)G.push(Array.from({length:240},(_,i)=>[0,1,2].map(e=>p[(j*240+i)*4+e]-O[e])).flat());}
/* woda: wstęgi i tafle przy kamerze */
const W=[];for(const q of x.RZK.kawalki){if(Math.hypot(q.c[0]-O[0],q.c[1]-O[1])>q.R+prom)continue;const a=q.g.attributes.position.array,ix=q.g.index.array;W.push([Array.from(a,(v,i)=>v-O[i%3]),Array.from(ix),Array.from(q.g.attributes.aR.array)]);}
let J=null;const j=x.OS.aktywna;if(j&&Math.hypot(j.o[0]+j.w[0]/2-O[0],j.o[1]+j.w[1]/2-O[1])<Math.max(...j.w))J={p:Array.from({length:j.P.length/4*3},(_,i)=>j.o[i%3]+j.P[Math.floor(i/3)*4+i%3]/65535*j.w[i%3]-O[i%3]),i:Array.from(j.I)};
const T_=new Float32Array(N*V*3);for(let i=0;i<N*V;i++)for(let e=0;e<3;e++)T_[i*3+e]=P[i*4+e]-O[e];const b64=(u)=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
return JSON.stringify({k,n:x.PLACES.find(p=>p.k===k).n,O,kaf,T:b64(new Uint8Array(T_.buffer)),G:b64(new Uint8Array(new Float32Array(G.flat()).buffer)),W,J})}"""
BADAJ="""async(d)=>{d=JSON.parse(d);const THREE=await import('/vendor/three/three.module.js'),D=await import('/tools/doctor/modeldoctor.js');const f32=(b)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Float32Array(u.buffer)};
const root=new THREE.Group(),m=()=>new THREE.MeshStandardMaterial(),Zd=(a)=>{const o=new Float32Array(a.length);for(let i=0;i<a.length;i+=3){o[i]=a[i];o[i+1]=a[i+2];o[i+2]=-a[i+1];}return o};const dodaj=(n,p,ix,ok)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Zd(p),3));if(ix)g.setIndex(ix);g.computeVertexNormals();const q=new THREE.Mesh(g,m());q.name=n;if(ok)q.userData.doctorOk=ok;root.add(q);return q};
const T=f32(d.T),V=65*65,ix=[];for(let j=0;j<64;j++)for(let i=0;i<64;i++){const a=j*65+i,b=a+1,c=a+65,e=c+1;ix.push(...((i+j)&1?[a,b,e,a,e,c]:[a,b,c,b,e,c]));}
let lo=1e9,X0=1e9,X1=-1e9,Y0=1e9,Y1=-1e9;d.kaf.forEach((q,k)=>{const p=T.subarray(k*V*3,(k+1)*V*3);for(let i=0;i<p.length;i+=3){lo=Math.min(lo,p[i+2]);X0=Math.min(X0,p[i]);X1=Math.max(X1,p[i]);Y0=Math.min(Y0,p[i+1]);Y1=Math.max(Y1,p[i+1]);}dodaj('teren, kafel '+q[2].toFixed(0)+' m',p,ix,['zfight','floating','sliver'])});
/* podstawa: ściany pod zewnętrznym brzegiem kafli, bo spod terenu nikt nie patrzy */
{const p=[],ii=[],jest=(x,y,k)=>d.kaf.some((q,n)=>n!==k&&x>q[0]&&x<q[0]+q[2]&&y>q[1]&&y<q[1]+q[2]);d.kaf.forEach((q,k)=>{for(let e=0;e<4;e++)for(let i=0;i<64;i++){const v=(m)=>e===0?m:e===1?64*65+m:e===2?m*65:m*65+64,t=(i+.5)/64*q[2],X=e<2?q[0]+t:q[0]+(e===2?-.2:q[2]+.2),Y=e<2?q[1]+(e===0?-.2:q[2]+.2):q[1]+t;if(jest(X,Y,k))continue;const A=(k*V+v(i))*3,B=(k*V+v(i+1))*3,n=p.length/3;p.push(T[A],T[A+1],T[A+2],T[B],T[B+1],T[B+2],T[A],T[A+1],lo-2,T[B],T[B+1],lo-2);ii.push(n,n+1,n+2,n+1,n+3,n+2);}});const q=dodaj('podstawa',new Float32Array(p),ii,['facing','seethrough','zfight','floating','hidden','speck','sliver']);q.material.side=THREE.DoubleSide;}
const G=f32(d.G),nad=(x,y)=>d.kaf.some(q=>x+d.O[0]>q[0]+3&&x+d.O[0]<q[0]+q[2]-3&&y+d.O[1]>q[1]+3&&y+d.O[1]<q[1]+q[2]-3);for(let i=0;i<G.length;i+=720)if(nad(G[i],G[i+1]))dodaj('głaz',G.subarray(i,i+720));d.W.forEach(([p,i])=>dodaj('woda',new Float32Array(p),i,['facing','seethrough']));const w={};
const ex=(r,o)=>{const e=D.examine(r,o);for(const f of e.findings){const k=f.check+' | '+f.parts.slice(0,3).join(', ');(w[k]||=[0,f.severity,f.detail])[0]++;}return e.stats};const testy=['nan','inverted','facing','seethrough','zfight','floating','hidden','speck','sliver'];const st=ex(root,{checks:testy,ground:lo-1,seeGrid:64});
if(d.J){const r=new THREE.Group(),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Zd(d.J.p),3));g.setIndex(d.J.i);const q=new THREE.Mesh(g,m());q.name='jaskinia';r.add(q);ex(r,{checks:['nan','inverted','seethrough','sliver'],interior:true});}
/* ---------- pomiary względem terenu ---------- */
const kr=new Map();d.kaf.forEach((q,k)=>{kr.set(k,q)});const wys=(x,y)=>{let o=null,s=1e9;d.kaf.forEach((q,k)=>{const a=(x+d.O[0]-q[0])/q[2],b=(y+d.O[1]-q[1])/q[2];if(a<0||b<0||a>1||b>1||q[2]>=s)return;s=q[2];const i=Math.min(63,Math.floor(a*64)),j=Math.min(63,Math.floor(b*64)),f=a*64-i,g=b*64-j,z=(p,r)=>T[(k*V+(j+r)*65+i+p)*3+2];o=(z(0,0)*(1-f)+z(1,0)*f)*(1-g)+(z(0,1)*(1-f)+z(1,1)*f)*g;});return o};
const pom={glazow:G.length/720,wisi:[],woda:[],szpary:[]};for(let i=0;i<G.length;i+=720){let m_=1e9,x=0,y=0;for(let e=0;e<720;e+=3){const h=wys(G[i+e],G[i+e+1]);if(h===null){m_=null;break}const v=G[i+e+2]-h;if(v<m_)m_=v;x+=G[i+e]/240;y+=G[i+e+1]/240;}if(m_!==null&&m_>.05)pom.wisi.push([+m_.toFixed(2),Math.round(x+d.O[0]),Math.round(y+d.O[1])]);}
d.W.forEach(([p,,a])=>{for(let i=0;i<p.length/3;i++){if(a[i*4+3]>.1||Math.abs(Math.abs(a[i*4])-a[i*4+2])>.02*a[i*4+2])continue;const h=wys(p[i*3],p[i*3+1]);if(h!==null&&p[i*3+2]-h>.25)pom.woda.push([+(p[i*3+2]-h).toFixed(2),Math.round(p[i*3]+d.O[0]),Math.round(p[i*3+1]+d.O[1]),Math.round(Math.hypot(p[i*3],p[i*3+1],p[i*3+2]))]);}});
/* szpary: różnica wysokości na styku kafli większa niż fartuch pod brzegiem (8 oczek i 0,4 m) */
d.kaf.forEach((q,k)=>{for(let e=0;e<4;e++)for(let i=0;i<=64;i+=1){const v=e===0?i:e===1?64*65+i:e===2?i*65:i*65+64,x=T[(k*V+v)*3],y=T[(k*V+v)*3+1],z=T[(k*V+v)*3+2],X=x+d.O[0],Y=y+d.O[1];d.kaf.forEach((r,n)=>{if(n===k||r[2]<q[2])return;const a=(X-r[0])/r[2],b=(Y-r[1])/r[2];if(a<-1e-6||b<-1e-6||a>1+1e-6||b>1+1e-6)return;const I=Math.min(63,Math.max(0,Math.floor(a*64))),J=Math.min(63,Math.max(0,Math.floor(b*64))),f=a*64-I,g=b*64-J,Z=(p,s)=>T[(n*V+(J+s)*65+I+p)*3+2],h=(Z(0,0)*(1-f)+Z(1,0)*f)*(1-g)+(Z(0,1)*(1-f)+Z(1,1)*f)*g;const s=Math.abs(z-h);if(s>q[2]/8+.4)pom.szpary.push([+s.toFixed(2),Math.round(X),Math.round(Y),q[2].toFixed(0)+'/'+r[2].toFixed(0)]);});}});
for(const k of['wisi','woda','szpary'])pom[k].sort((a,b)=>b[0]-a[0]);return {k:d.k,n:d.n,kafli:d.kaf.length,wody:d.W.length,st,w,ile:{wisi:pom.wisi.length,woda:pom.woda.length,szpary:pom.szpary.length},pom:{glazow:pom.glazow,wisi:pom.wisi.slice(0,6),woda:pom.woda.slice(0,6),szpary:pom.szpary.slice(0,6)}}}"""
if __name__=='__main__':
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); a=page(b,64,48); d=b.new_page()
    def tr(r):
        f=GL+r.request.url.split('gl.test/')[1].split('?')[0]
        if r.request.url.endswith('/pusta.html'): r.fulfill(body='<!doctype html><title>d</title>',content_type='text/html')
        elif os.path.exists(f): r.fulfill(path=f,content_type=CT.get(f.split('.')[-1],'application/octet-stream'))
        else: r.fulfill(status=404,body='')
    d.route('**/*',tr); d.goto('https://gl.test/pusta.html'); M=sys.argv[3:] or a.evaluate('__e.PLACES.map(p=>p.k)'); W=json.load(open(WY+'doktor.json')) if os.environ.get('DALEJ') else []
    M=[k for k in M if k not in {w['k'] for w in W}]
    for k in M:
        t=time.time()
        try: s=a.evaluate(ZBIERZ,[k,PROM]); t1=time.time(); r=d.evaluate(BADAJ,s); W.append(r); print(k,'|',r['n'],'| kafli',r['kafli'],'głazów',r['pom']['glazow'],'wody',r['wody'],'|',round(t1-t),'+',round(time.time()-t1),'s |',json.dumps({q:v[0] for q,v in r['w'].items()},ensure_ascii=False),r['ile'],flush=True)
        except Exception as e: print('BLAD',k,str(e)[:500],flush=True)
        json.dump(W,open(WY+'doktor.json','w'),ensure_ascii=False,indent=1)
    b.close()
