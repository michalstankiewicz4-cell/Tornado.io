"""Doktor modeli z GameLaboratory na roślinach bagna.
   python3 narzedzia/doktor-bagno.py <folder GameLaboratory> <folder na wyniki> [dzień roku ...]   (bez dni: 200, 15 i 110)
   Kształt kępek powstaje w shaderze (bagV), więc najpierw liczy je karta, a potem bada je doktor (tools/doctor/modeldoctor.js).
   Pomiary własne: kępka nad gruntem albo wbita w grunt, liść grzybienia na suchym, kwiat i liść nad taflą, wysokości gatunków,
   woda ucięta na brzegu niecki i strefy liczone osobno na procesorze i na karcie."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from zrzut import page,ARGS,CT; from playwright.sync_api import sync_playwright
GL=os.path.abspath(sys.argv[1])+'/'; WY=os.path.abspath(sys.argv[2])+'/'; os.makedirs(WY,exist_ok=True)
PRZYG="""async()=>{const x=__e,T=await import('three/tsl'),{bagV}=await import('https://x.test/src/tsl/bagno.js'),{grZ}=await import('https://x.test/src/tsl/zaspy.js'),{bgR,bgZ}=await import('https://x.test/src/tsl/osobliwosci.js'),R=x.SC.renderer;
x.go('bagno',true);x.S.fly=null;x.step(.001);const D=x.BG.doBadania();await x.BG.osadzone();const wez=async(ile,f)=>{const b=T.instancedArray(ile,'vec4');R.compute(T.Fn(()=>{b.element(T.instanceIndex).assign(f(T.int(T.instanceIndex)))})().compute(ile));const a=new Float32Array(await R.getArrayBufferAsync(b.value));b.value.dispose?.();return a};
window.__d={x,T,bagV,grZ,bgR,bgZ,D,wez,Z0:x.BG.Z0};const A=(a)=>T.instancedArray(a,'vec4');
/* wszystkie kępki (najwyżej 6000 z gatunku): podstawa a dokładny grunt */
const W=[];for(let g=0;g<4;g++){const L=D.B.flatMap(b=>{const o=[];for(let i=0;i<b.L[g].length;i+=4)o.push(b.L[g].slice(i,i+4));return o});const k=Math.max(1,Math.ceil(L.length/6000)),P=L.filter((_,i)=>i%k===0),q=A(new Float32Array(P.flatMap(e=>[e[0],e[1],0,0])));
const h=await wez(P.length,i=>T.vec4(grZ(q.element(i).xy),0,0,0));const zn=await wez(P.length,i=>{const p=q.element(i).xy.toVar();return T.vec4(bgZ(p,T.float(x.BG.Z0).sub(grZ(p))),bgR(p).y)});
const d=P.map((e,i)=>e[2]-h[i*4]),s=d.slice().sort((a,b)=>a-b),pr=t=>+s[Math.min(s.length-1,Math.floor(t*s.length))].toFixed(3),gl=P.map((e,i)=>x.BG.Z0-h[i*4]);const wy=P.map(e=>Math.floor(e[3])/100).sort((a,b)=>a-b);
W.push({g,kepek:L.length,nadGruntem:{min:pr(0),p01:pr(.01),p50:pr(.5),p99:pr(.99),max:pr(1)},glebokosc:[Math.min(...gl).toFixed(2),Math.max(...gl).toFixed(2)],wysokosc:[wy[0],wy[wy.length>>1],wy[wy.length-1]],pozaStrefa:g<3?P.filter((_,i)=>zn[i*4+g]<.001).length:null,najgorsze:P.map((e,i)=>[+d[i].toFixed(2),Math.round(e[0]),Math.round(e[1])]).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0])).slice(0,3)});}
/* brzeg wody: siatka co 1 m; woda jest tam, gdzie grunt pod taflą i udział niecki > 0,05; urwana: obok jest równie nisko, a wody już nie ma */
const n=360,X0=x.BG.X0,Y0=x.BG.Y0;const G=await wez(n*n,i=>{const p=T.vec2(T.float(i.mod(n)),T.float(i.div(n))).sub(n/2).add(T.vec2(X0,Y0)).toVar();return T.vec4(grZ(p),bgR(p).y,0,0)});let w=0,ur=[];const jest=(i,j)=>{const k=(j*n+i)*4;return G[k]<x.BG.Z0&&G[k+1]>.05&&Math.hypot(i-n/2,j-n/2)<=165};
for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){if(!jest(i,j))continue;w++;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=((j+b)*n+i+a)*4,gl=x.BG.Z0-G[k];if(!jest(i+a,j+b)&&gl>.02)ur.push([+gl.toFixed(2),i-n/2,j-n/2]);}}ur.sort((a,b)=>b[0]-a[0]);
return {rosliny:W,woda:{m2:w,urwana:ur.length,najgorsze:ur.slice(0,5)}}}"""
KEPKI="""async([dzien,l])=>{const {x,T,bagV,D,wez,grZ,Z0}=window.__d,O=[];x.PG.P.day=dzien;x.BG.rysuj(x.C.p,[]);
const u=x.K.uO.value,u0=u.clone();for(let g=0;g<4;g++){const G=D.K[g][l],n=G.getAttribute('position').count,at=(k)=>{const a=G.getAttribute(k),o=new Float32Array(n*4);for(let i=0;i<n;i++)for(let e=0;e<a.itemSize;e++)o[i*4+e]=a.array[i*a.itemSize+e];return T.instancedArray(o,'vec4')},p=at('position'),k=at('aK'),L=at('aL');
const b=D.B.filter(q=>q.L[g].length),ile=6;for(let q=0;q<ile;q++){const B=b[Math.floor(b.length*(q+.5)/ile)],e=[...B.L[g].slice(0,4)];const d=[2.5,45,180][l];u.set(e[0]+d*.8,e[1]+d*.6,Z0+1.7);const c=T.uniform(new x.SC.THREE_.Vector4(...e));
const a=await wez(n,i=>T.vec4(bagV(p.element(i).xyz,k.element(i),L.element(i),c,T.vec3(...D.S[l])).get('P'),0));const h=await wez(1,()=>T.vec4(grZ(c.xy),0,0,0));O.push({g,e,h:h[0],P:Array.from({length:n*3},(_,i)=>a[Math.floor(i/3)*4+i%3]-e[i%3]),ty:Array.from({length:n},(_,i)=>G.getAttribute('position').array[i*3+2]),I:Array.from(G.index.array)});}}u.copy(u0);return O}"""
BADAJ="""async([O,Z0])=>{const THREE=await import('/vendor/three/three.module.js'),D=await import('/tools/doctor/modeldoctor.js');const NA=['trzcina','pałka','turzyca','grzybienie'],o={};
for(const q of O){const r=o[NA[q.g]]||={bledy:{},wys:[],szer:[],dol:[],nadTafla:[],zdegenerowane:0,trojkatow:0};const P=q.P,A=[];for(let i=0;i<q.I.length;i+=3){const [a,b,c]=[q.I[i],q.I[i+1],q.I[i+2]].map(k=>[P[k*3],P[k*3+1],P[k*3+2]]);const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],s=Math.hypot(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0])/2;r.trojkatow++;if(!(s>1e-9)){r.zdegenerowane++;continue;}A.push(q.I[i],q.I[i+1],q.I[i+2]);}
if(!A.length)continue;const U=[...new Set(A)],z=U.map(k=>P[k*3+2]),zl=P.filter(v=>!Number.isFinite(v)).length;if(zl)r.bledy.nan=(r.bledy.nan||0)+zl;r.wys.push(+Math.max(...z).toFixed(2));r.szer.push(+(2*Math.max(...U.map(k=>Math.hypot(P[k*3],P[k*3+1])))).toFixed(2));r.dol.push(+(Math.min(...z)+q.e[2]-q.h).toFixed(3));if(q.g===3)r.nadTafla.push(+(Math.min(...z)+q.e[2]-Z0).toFixed(3));
const g=new THREE.BufferGeometry(),B=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){B[i]=P[i];B[i+1]=P[i+2];B[i+2]=-P[i+1];}g.setAttribute('position',new THREE.BufferAttribute(B,3));g.setIndex(A);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({side:THREE.DoubleSide}));m.name=NA[q.g];const root=new THREE.Group();root.add(m);const t=D.examine(root,{checks:['nan','zfight','floating','hidden','speck','sliver'],ground:q.g===3?Z0-q.e[2]:q.h-q.e[2]});for(const f of t.findings)(r.bledy[f.check]||=[]).push(f.severity+': '+String(f.detail).slice(0,140));}
return o}"""
if __name__=='__main__':
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); a=page(b,64,48); d=b.new_page()
    def tr(r):
        f=GL+r.request.url.split('gl.test/')[1].split('?')[0]
        if r.request.url.endswith('/pusta.html'): r.fulfill(body='<!doctype html><title>d</title>',content_type='text/html')
        elif os.path.exists(f): r.fulfill(path=f,content_type=CT.get(f.split('.')[-1],'application/octet-stream'))
        else: r.fulfill(status=404,body='')
    d.route('**/*',tr); d.goto('https://gl.test/pusta.html'); W=a.evaluate(PRZYG); print(json.dumps(W,ensure_ascii=False),flush=True); W['kepki']={}
    for dz in [int(v) for v in sys.argv[3:]] or [200,15,110]:
        for l in range(3):
            O=a.evaluate(KEPKI,[dz,l]); r=d.evaluate(BADAJ,[O,a.evaluate('__d.Z0')]); W['kepki'][f'{dz}/{l}']=r; print('dzień',dz,'szczegół',l,json.dumps(r,ensure_ascii=False)[:2500],flush=True)
    json.dump(W,open(WY+'doktor-bagno.json','w'),ensure_ascii=False,indent=1); b.close()
