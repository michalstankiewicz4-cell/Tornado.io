import * as THREE from '../../../vendor/three/three.module.js';
import { SPECIES } from '../../models/plants/growkit/species.js';
import { C, R, U, V3, box, clamp, cyl, depthMat, height, instGeo, lerp, merge, outward, patch, scene, seed, sst, sun, surf } from './core.js';

/* ============================================================
   3. DĄB
   Kształt, grubość, usychanie i każdy liść pochodzą z symulacji GrowKit (oak-worker.js: ten sam model i dane
   gatunku co w laboratorium biologicznym). Tu jest tylko wygląd: kora, liście i ruch na wietrze.
   Czas: T — lata kalendarzowe (0 — 1 stycznia roku, w którym kiełkuje żołądź); wiek liczy się od 21 marca (dzień 80).
   ============================================================ */
const UM = 3, SP = SPECIES.oak, PH = SP.phen;           // jednostek na metr; dane gatunku i fenologia
const YEARS = 71, T0 = 80 / 365, MAXAGE = 70;           // rok 70 potrzebny do pełnego 70. roku życia
const ageW = (t) => Math.log(1 + t / 1.5), WMAX = ageW(MAXAGE), wAge = (w) => 1.5 * (Math.exp(w) - 1);
const oak = { stats: [], trunk: null, sets: [], fast: 0 };
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

/* ---------- wątek symulacji ---------- */
const worker = new Worker(new URL('./oak-worker.js', import.meta.url), { type: 'module' });
const wait = { leaves: -1, index: null }; let onTree = null, onProgress = null, onFail = null;
const cache = new Map();                                 // liście: rok → tablice
worker.onmessage = ({ data: m }) => {
  if (m.type === 'progress') onProgress?.(m);
  else if (m.type === 'tree') onTree(m);
  else if (m.type === 'leaves') { cache.set(m.y, m); wait.leaves = -1; }
  else if (m.type === 'index') { wait.index = null; setIndex(m); }
  else if (m.type === 'error') onFail ? onFail(new Error(m.error)) : console.error(m.error);
};
worker.onerror = (e) => onFail?.(new Error(e.message || 'wątek symulacji nie ruszył'));
function growOak(progress) {
  onProgress = progress;
  return new Promise((ok, fail) => { onFail = fail; onTree = (m) => { onFail = null; build(m); ok(); }; worker.postMessage({ type: 'grow', years: YEARS, seed: 1 }); });
}

/* ---------- stan drzewa w chwili T ---------- */
// wartość ze statystyk symulacji: między końcem zeszłego i tego roku; przyrost idzie od pękania pąków (chyba że lata płyną szybko)
function stat(key, T, fast = oak.fast) { const Y = Math.min(Math.floor(T), YEARS - 1), f = T - Y, a = Y > 0 ? oak.stats[Y - 1][key] : 0, b = oak.stats[Y][key]; return lerp(a, b, lerp(sst(PH.burst, PH.burst + PH.flush, f), f, fast)); }
const cambium = (f) => smooth((f - .33) / .4);           // przyrost na grubość: maj–sierpień (grow.js, radiusAt)
const rowOf = (T, fast = oak.fast) => { const Y = Math.min(Math.floor(T), YEARS - 1), f = T - Y; return Math.min(Y + lerp(cambium(f), f, fast), YEARS - .001); };
const trunkR = (T) => { const k = rowOf(T), a = Math.floor(k); return Math.max(.35 * SP.r0, lerp(oak.trunk[a], oak.trunk[Math.min(a + 1, YEARS)], k - a)) * UM; };

const UO = { uRad: { value: null }, uKf: { value: 0 }, uRH: { value: 1 }, uT: { value: 0 }, uF: { value: 0 }, uFast: { value: 0 } };
oak.U = UO;
// wydłużanie przyrostu (wspólne dla kory i liści): ~4 tygodnie od pęknięcia pąka; gdy lata płyną szybko — rozłożone na cały rok
const GROW = `uniform float uT,uF,uFast; float gs(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float grown(float y,float f){ float rn=fract(f*913.7); return gs((uT-y-mix(f,.02+rn*.25,uFast))/mix(${PH.flush.toFixed(4)},.7,uFast)); }`;
const SWAY = `vec3 sway(vec3 p){ float H=max(uTr.y,.2),k=clamp(p.y/H,0.,1.3); vec2 w=wind(p.xz*.25); float am=H*k*k*mix(.10,.012,smoothstep(1.,34.,H)); float e=length(p.xz)/max(uTr.x,.1); p.xz+=w*am; p.y+=sin(uTime*1.25+p.x*.13+p.z*.09)*H*.0045*e*e*smoothstep(3.,30.,H); return p; }`;

/* ---------- kora ---------- */
let nIdx = 0, win = [-1, -1], cap = 0;
function setIndex(m) { const g = oak.wood.geometry, i = g.index; i.array.set(m.idx); i.clearUpdateRanges(); i.addUpdateRange(0, m.idx.length); i.needsUpdate = true; nIdx = m.idx.length; g.setDrawRange(0, nIdx); win = [m.a, m.b]; }
function build(m) {
  oak.stats = m.stats; oak.trunk = m.trunk; oak.N = m.N; cap = m.cap;
  const rt = new THREE.DataTexture(m.tex, m.RW, m.RH * m.KF, THREE.RedFormat, THREE.HalfFloatType); rt.needsUpdate = true; UO.uRad.value = rt; UO.uRH.value = m.RH;
  const g = new THREE.BufferGeometry(), at = (k, a, s, n) => g.setAttribute(k, new THREE.BufferAttribute(a, s, n));
  at('position', m.P, 3, false); at('aO', m.O, 4, true); at('normal', m.Nn, 4, true); at('aW', m.W, 2, false); at('aB', m.B, 4, false); at('aE', m.E, 2, true);
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(cap), 1)); g.index.setUsage(THREE.DynamicDrawUsage); g.setDrawRange(0, 0);
  const BARK = `float hw(vec2 i,float n){ i.x=mod(i.x,n); return h21(i+n*.37); } float vw(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hw(i,n),hw(i+vec2(1,0),n),f.x),mix(hw(i+vec2(0,1),n),hw(i+vec2(1,1),n),f.x),f.y); }
  float bark(vec4 e){ float n=floor(e.z+.5); e.w=floor(e.w+.5); vec2 p=vec2(e.x/6.28318*n,e.y*.95+e.w*7.); p.x+=(vw(vec2(p.x*.5,p.y*.55),max(floor(n*.5),1.))-.5)*1.5; float a=abs(2.*vw(p,n)-1.), b=abs(2.*vw(vec2(p.x*2.,p.y*1.9+3.),n*2.)-1.); return smoothstep(.0,.42,a)*(.62+.38*smoothstep(.0,.38,b)); }`;
  // progi kory z danych: stara kora od 1,2 do 8,2 cm promienia; pęd tegoroczny zielonawy, martwa gałąź szara (stoi 3 lata)
  const o = { key: 'oakwood2', uniforms: UO, vs: `attribute vec4 aO,aB; attribute vec2 aW,aE; uniform sampler2D uRad; uniform float uKf,uRH; varying vec4 vE; varying float vR; varying vec2 vL; ${SWAY} ${GROW} ${BARK}
    float radN(float id){ int i=int(id+.5),k=int(uKf),h=int(uRH+.5); int x=i&${m.RW - 1},y=i>>${Math.log2(m.RW)}; return mix(texelFetch(uRad,ivec2(x,y+k*h),0).r,texelFetch(uRad,ivec2(x,y+(k+1)*h),0).r,fract(uKf)); }
    void deform(inout vec3 P,inout vec3 N){ float g=grown(aB.x,aE.x), gone=aB.y+${SP.deadStays.toFixed(1)}; vec3 c=P+aO.xyz*3.*(1.-g); bool root=aB.w>239.;
      float r=(aW.x<0.?0.:radN(aW.x)); if(!root) r=max(r,${(SP.r0 * UM).toFixed(4)}*(.35+.65*g))*step(1e-4,g)*(aB.y>254.?1.:1.-smoothstep(gone-.12,gone,uT))*(1.-.8*max(aO.w,0.)); vR=r; vE=vec4(aE.y*6.28318,aW.y,aB.z,aB.w); float f=0.;
      vL=vec2(step(aB.x,uT)*step(uT,aB.x+1.)*(1.-smoothstep(.1,.3,uT-aB.x-aE.x))*(1.-uFast),aB.y>254.?0.:step(aB.y,uT));
      if(aB.w<.5){ float y=max(P.y,0.); f=exp(-y/(r*1.25+.004)); r*=1.+f*smoothstep(.05,2.2,r)*(.62+.42*cos(vE.x*5.+.8)+.24*cos(vE.x*3.+2.2)); }
      float B=(vw(vec2(vE.x/6.28318*9.,vE.y*.55+vE.w*3.),9.)-.5)*smoothstep(.12,1.,r); r+=B*min(r*.13,.30); P=sway(c)+N*r; if(root) P.y-=r*.55; N=normalize(N+vec3(0.,f*.35,0.)); }`, deform: 1, noFlip: 1, fs: `varying vec4 vE; varying float vR; varying vec2 vL; ${BARK}`,
    color: `float old=smoothstep(OLD0,OLD1,vR), bh=bark(vE); vec3 w_=wPos(); float mt=fbm(vec2(vE.x*1.6,vE.y*.7)+vE.w); float fine=vn(vec2(vE.x*vE.z*3.,vE.y*22.)); vec3 yng=mix(vec3(.15,.13,.075),vec3(.17,.16,.115),smoothstep(.02,.14,vR))*(.75+.45*mt); if(uAge<.9) yng=mix(vec3(.26,.10,.055),yng,smoothstep(.3,.9,uAge)); yng=mix(yng,vec3(.13,.17,.055)*(.8+.4*fine),vL.x);
      vec3 od=mix(vec3(.030,.022,.016),mix(vec3(.115,.093,.072),vec3(.225,.20,.165),mt),bh)*(.78+.40*fine); vec3 c=mix(yng,od,old); c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.09,1.07,1.035)*1.25,vL.y); vec3 wn=normalize(vNormal*mat3(viewMatrix)); float ms=smoothstep(.42,.75,fbm(vec2(vE.x*2.2,vE.y*.9)+3.)+.35*exp(-w_.y*.14)*step(vE.w,.5)+wn.y*.22+max(wn.z,0.)*.12-.10)*smoothstep(1.2,3.6,vR+uAge*.008); c=mix(c,vec3(.13,.17,.045)*(.6+.7*fine),ms*.62*(1.-.4*uLf.w)); c=mix(c,vec3(.34,.37,.30),smoothstep(.70,.80,fbm(vec2(vE.x*3.+9.,vE.y*1.3)))*old*.45);
      c=mix(c,vec3(.84,.88,.95),smoothstep(.42,.78,wn.y+.22*(mt-.5)+.12*fine)*uLf.w); diffuseColor.rgb=c;`,
    normal: `{ float old=smoothstep(OLD0,OLD1,vR); float D=length(vFV); vec3 q=-vFV; float h=bark(vE)*old*min(vR*.075,.16); vec3 dx=dFdx(vFV),dy=dFdy(vFV); float hs=old*min(vR*.075,.16), hx=(bark(vE+dFdx(vE))*hs-h), hy=(bark(vE+dFdy(vE))*hs-h); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(hx*r1+hy*r2); float k=1.-smoothstep(40.,120.,D); normal=normalize(mix(normal,normalize(abs(det)*normal-gr*1.0),k)); }` };
  for (const k of ['color', 'normal']) o[k] = o[k].replaceAll('OLD0', (.012 * UM).toFixed(4)).replaceAll('OLD1', (.082 * UM).toFixed(4));
  const w = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .93, side: THREE.DoubleSide }), o)); w.customDepthMaterial = depthMat(o); w.castShadow = w.receiveShadow = true; w.frustumCulled = false; w.onBeforeShadow = (r, o_, c, sc) => { if (sc === sun.shadow.camera && U.uTr.value.y < 5) g.setDrawRange(0, 0); }; w.onAfterShadow = () => g.setDrawRange(0, nIdx); scene.add(w); oak.wood = w;
  leafMeshes(m.leafCap);
}

/* --- liście dębu: klapowany kształt rysowany raz na płótnie --- */
function oakLeaf(x, L, tone) { // liść wzdłuż +x, ogonek w (0,0)
  const n = 60, w = (t) => L * .27 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t), 1.35)), .72) * (1 + .30 * Math.cos(t * 6.283 * 4.6 + 2.6) * (.4 + .6 * t)) * (1 - .1 * t) + L * .012; const g = x.createLinearGradient(0, -L * .25, 0, L * .25); g.addColorStop(0, `rgb(${tone * .80 | 0},${tone * .82 | 0},${tone * .74 | 0})`); g.addColorStop(.49, `rgb(${tone * .93 | 0},${tone * .94 | 0},${tone * .86 | 0})`); g.addColorStop(.51, `rgb(${tone},${tone},${tone * .92 | 0})`); g.addColorStop(1, `rgb(${tone * .92 | 0},${tone * .93 | 0},${tone * .82 | 0})`);
  x.fillStyle = g; x.beginPath(); for (let i = 0; i <= n; i++) x[i ? 'lineTo' : 'moveTo'](L * (.06 + .94 * i / n), -w(i / n)); for (let i = n; i >= 0; i--) x.lineTo(L * (.06 + .94 * i / n), w(i / n + .02)); x.closePath(); x.fill();
  x.strokeStyle = `rgba(${Math.min(255, tone * 1.18) | 0},${Math.min(255, tone * 1.15) | 0},${tone * .85 | 0},.85)`; x.lineCap = 'round'; x.lineWidth = L * .020; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * .95, 0); x.stroke(); x.lineWidth = L * .009; for (let i = 1; i < 6; i++) { const t = i / 6.2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(L * (.04 + t * .8), 0); x.quadraticCurveTo(L * (.12 + t * .84), s * w(t) * .5, L * (.18 + t * .84), s * w(t + .08) * .88); x.stroke(); } }
}
function leafTex(size, fn) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); fn(x); const d = x.getImageData(0, 0, size, size); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 10) { d.data[i] = d.data[i + 1] = 200; d.data[i + 2] = 175; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const single = () => leafTex(256, (x) => { x.translate(4, 128); oakLeaf(x, 248, 235); });
// barwy: lato z pokazu; młode żółtozielone, świętojańskie czerwonawe, jesienią żółtobrązowe do brązowych (dane gatunku)
const LEAFCOL = `vec3 summer(float r2){ return mix(vec3(.12,.235,.034),vec3(.27,.375,.060),r2); }
vec3 autumn(float r){ return mix(vec3(.58,.36,.050),vec3(.42,.21,.040),r); } vec3 dryC(float r){ return mix(vec3(.33,.185,.070),vec3(.23,.125,.055),r); }
vec3 leafCol(float r,float r2,float out_,float aut){ return mix(summer(r2),mix(autumn(r2),dryC(r2),smoothstep(.2,.7,r)),aut)*(.86+.28*r); }`;
function leafMeshes(capN) {
  seed(77);
  const leafGeo = (nx, ny) => { const lf = new THREE.PlaneGeometry(1, 1, nx, ny), p = lf.attributes.position, uv = lf.attributes.uv; for (let i = 0; i < p.count; i++) { const u = p.getY(i) + .5, v = p.getX(i); uv.setXY(i, u, v + .5); p.setXYZ(i, v * .98, Math.abs(v) * .32 + Math.sin(u * 3) * .10 + Math.sin(v * 14 + u * 9) * .012, u); } lf.computeVertexNormals(); return lf; };
  const lf = leafGeo(4, 7), low = leafGeo(2, 3), map = single();   // dokładny liść z bliska i u młodego drzewa, prostszy w dużej koronie
  oak.leafGeo = [lf, low];
  // dwa zestawy: liście tego roku i zeszłoroczne (suche na młodym dębie zimą; płynne przejście, gdy lata płyną szybko)
  for (let q = 0; q < 2; q++) {
    const g = new THREE.InstancedBufferGeometry(); for (const [k, s, T, n] of [['iA', 4, Float32Array, false], ['iQ', 4, Int16Array, true], ['iC', 4, Int16Array, true], ['iB', 4, Uint16Array, true]]) { const a = new THREE.InstancedBufferAttribute(new T(capN * s), s, n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0;
    const own = { uThin: oak.thin ??= { value: 0 }, uSet: { value: 0 }, uFd: { value: new THREE.Vector2(0, 1) }, uWin: { value: 0 }, uKeep: { value: 0 } };
    const o = { key: 'oakleaf2', uniforms: { ...UO, ...own }, vs: `attribute vec4 iA,iQ,iC,iB; uniform float uThin,uSet,uWin,uKeep; uniform vec2 uFd; varying vec3 vTint; ${SWAY} ${GROW} ${LEAFCOL}
      void deform(inout vec3 P,inout vec3 N){ float r=iC.w,r2_=iB.z,f0=iB.x;
      // fenologia liścia: rozwija się po pęknięciu swojego pąka, od października brązowieje, opada w swoim dniu; młody dąb trzyma suche do wiosny
      float fallAt=${PH.fall[0].toFixed(3)}+r*${(PH.fall[1] - PH.fall[0]).toFixed(3)}, keep=uKeep*step(r,.7), wint=uWin*keep*step(uF,${(PH.burst + .03).toFixed(3)});
      float e=max(gs((uF-f0-.006)/.06),wint), dry=max(smoothstep(fallAt-.025,fallAt,uF),wint), aut=gs((uF-${PH.autumn.toFixed(3)}-r*.035)/.05), on=max(1.-smoothstep(fallAt,fallAt+.006,uF),keep);
      float hs=fract(r*13.7+r2_*7.3); on*=step(uFd.x,hs)*step(hs,uFd.y)*step(.001,e)*(1.+uThin*.45);
      float s=iA.w*max(e,.05)*on; if(s<=0.){ P=vec3(0.,-50.,0.); return; }
      vec3 c=sway(iA.xyz+iQ.xyz*3.*(1.-grown(uSet,f0))); vec2 w=wind(iA.xz*.7); float fl=sin(uTime*(3.2+r*2.5)+r2_*40.)*(.05+.13*length(w));
      P.x*=1.-.4*dry; P.y+=fl*P.z*.9-P.z*P.z*(.35+.5*dry);
      vec3 v=iC.xyz*2.; v.y-=.9*dry; vec3 f=normalize(v), sd=normalize(cross(vec3(0.,1.,0.001),f)), u=cross(f,sd); float cr=cos(iQ.w),sr=sin(iQ.w); vec3 s2=sd*cr+u*sr; u=u*cr-sd*sr; sd=s2;
      P=c+(sd*P.x+u*P.y+f*P.z)*s; N=normalize(sd*N.x+u*N.y+f*N.z); if(dot(N,uCam-P)<0.) N=-N;
      // z daleka korona świeci jak bryła, z bliska każdy liść osobno (oba sposoby z pokazu)
      float big=smoothstep(4.,16.,uTr.y), far=big*smoothstep(6.,30.,distance(uCam,P)); vec3 cd=(P-vec3(0.,uTr.y*.58,0.))/vec3(max(uTr.x,.2),max(uTr.y*.42,.2),max(uTr.x,.2));
      N=normalize(mix(N+vec3(0.,.35,0.),N*.42+normalize(cd+vec3(0.,.25,0.))*.75,far));
      vec3 t=mix(mix(vec3(.343,.571,.073),vec3(.477,.119,.047),iB.y),summer(r2_),gs((uF-f0)/.12)*(1.-wint)+wint); t=mix(t,autumn(r2_),aut); t=mix(t,dryC(r2_),dry); vTint=t*(.86+.28*r)*mix(1.,mix(.34,1.,smoothstep(.30,.95,length(cd))),big); }`, deform: 1, noFlip: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint*1.35;', translucent: 1.55 };
    const me = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map, alphaTest: .32, side: THREE.DoubleSide, roughness: .50 }), o)); me.customDepthMaterial = depthMat(o); me.customDepthMaterial.map = map; me.customDepthMaterial.alphaTest = .32; me.castShadow = me.receiveShadow = true; me.frustumCulled = false; me.visible = false; scene.add(me);
    oak.sets.push({ me, g, y: -1, own });
  }
  // opadające liście i ściółka
  const small = lf.clone(), FN = 2600; const FA = new Float32Array(FN * 4); for (let i = 0; i < FN * 4; i++) FA[i] = R(); const fall = { uFR: { value: 0 } }, sT = map;
  const of = { key: 'oakfall', uniforms: fall, vs: `attribute vec4 iA; uniform float uFR; varying vec3 vTint; ${LEAFCOL} void deform(inout vec3 P,inout vec3 N){ float H=uTr.y,Rc=uTr.x; float life=clamp(H*.55,2.5,13.); float t=fract(uTime/life+iA.x); float cyc=floor(uTime/life+iA.x); float a=h21(vec2(iA.y*91.,cyc))*6.283, q=sqrt(h21(vec2(iA.z*57.,cyc+3.)))*Rc*.95; float y0=H*mix(.35,.92,iA.w)*sqrt(max(1.-pow(q/(Rc+.01),2.)*.6,0.)); vec2 w=wind(vec2(a,q)); vec3 c=vec3(cos(a)*q,0.,sin(a)*q); c.xz+=(w*1.6+vec2(.8,.4))*t*H*.10+vec2(sin(t*21.+iA.y*9.),cos(t*17.+iA.z*9.))*min(H*.05,.7); float gy=wmap(c.xz).r; c.y=mix(y0,gy+.03,min(t*1.12,1.)); float on=step(iA.y*.999+.0005,uFR)*smoothstep(0.,.04,t)*(1.-smoothstep(.95,1.,t)); float sp=(1.-step(.89,t)); float b=uTime*(2.2+3.*iA.w)*sp+iA.x*40.; P.z-=.5; P*=.34*on; P.yz=r2(b)*P.yz; P.xz=r2(b*.6)*P.xz; N.yz=r2(b)*N.yz; N.xz=r2(b*.6)*N.xz; P+=c; vTint=leafCol(iA.z,iA.w,1.,1.); }`, deform: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint*1.35;', translucent: 1.5 };
  const fm = new THREE.Mesh(instGeo(small, { iA: FA }, FN), patch(new THREE.MeshStandardMaterial({ map: sT, alphaTest: .45, side: THREE.DoubleSide, roughness: .6 }), of)); fm.frustumCulled = false; fm.receiveShadow = true; scene.add(fm); oak.fall = fall.uFR;
  const LN = 9000, LA = new Float32Array(LN * 4); for (let i = 0; i < LN * 4; i++) LA[i] = R(); const flat = lf.clone(); { const q = flat.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) * .6); }
  const ol = { key: 'oaklit', vs: `attribute vec4 iA; varying vec3 vTint; ${LEAFCOL} void deform(inout vec3 P,inout vec3 N){ float a=iA.x*6.283, q=sqrt(iA.y); float early=step(iA.w,.022); q=mix(q*uTr.x*1.12,.35+q*4.2,early); vec2 c=vec2(cos(a),sin(a))*q; float on=max(step(iA.z,uLf.w*smoothstep(1.,12.,uTr.x)),early*(1.-smoothstep(20.,40.,uAge))); on*=1.-uGs.y*.75*step(.25,fract(iA.z*13.)); P.z-=.5; P*=.34*on*(.8+.4*iA.w); float b=iA.z*400.; P.xz=r2(b)*P.xz; N.xz=r2(b)*N.xz; float t=(iA.w-.5)*.7; P.y+=P.x*t; P+=vec3(c.x,wmap(c).r+.012+.03*iA.w,c.y); N=normalize(N*sign(N.y)+vec3(0.,.6,0.)); vTint=leafCol(.45+.55*iA.w,iA.z,1.,1.)*mix(1.,.72,uGs.x)*mix(vec3(1.),vec3(.62,.50,.46),early); }`, deform: 1, noFlip: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint*1.2;' };
  const lm = new THREE.Mesh(instGeo(flat, { iA: LA }, LN), patch(new THREE.MeshStandardMaterial({ map: sT, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), ol)); lm.frustumCulled = false; lm.receiveShadow = true; scene.add(lm); oak.litter = lm;
}

/* ---------- który rok jest na karcie ---------- */
function fill(s, m) {
  for (const [k, a] of [['iA', m.A], ['iQ', m.Q], ['iC', m.C], ['iB', m.B]]) { const t = s.g.attributes[k]; t.array.set(a); t.clearUpdateRanges(); t.addUpdateRange(0, a.length); t.needsUpdate = true; }
  const b = oak.leafGeo[m.n > 24000 ? 1 : 0]; s.g.setIndex(b.index); for (const k in b.attributes) s.g.setAttribute(k, b.attributes[k]); s.n = m.n; s.y = m.y; s.own.uSet.value = m.y;
}
/** Rok Y na karcie: liście (tego i zeszłego roku) i gałęzie, które wtedy stoją; v — lat na sekundę. */
function setYear(T, F, v) {
  const Y = Math.min(Math.floor(T), YEARS - 1), f = T - Y, fast = oak.fast, keep = T < PH.keepDryAge ? 1 : 0, need = [Y]; if (Y > 0 && (fast > .01 || keep)) need.push(Y - 1); if ((fast < .5 || v < 8) && Y + 1 < YEARS) need.push(Y + 1);
  // na kartę: rok Y i poprzedni; gdy wątek nie nadąża za bardzo szybkim czasem — najnowszy, który już jest
  let last = -1; for (const y of cache.keys()) if (y <= Y && y > last) last = y;
  for (const y of new Set([...need.slice(0, 2), last])) if (y >= 0 && y <= Y && cache.has(y) && !oak.sets.some((s) => s.y === y)) { const s = oak.sets.reduce((q, w) => (w.y > Y || (q.y <= Y && w.y < q.y) ? w : q)); if (s.y > Y || s.y < y) fill(s, cache.get(y)); }
  if (wait.leaves < 0) { const y = need.find((q) => !cache.has(q)); if (y !== undefined) { wait.leaves = y; worker.postMessage({ type: 'leaves', y }); if (cache.size > 4) { let far = -1; for (const k of cache.keys()) if (far < 0 || Math.abs(k - Y) > Math.abs(far - Y)) far = k; cache.delete(far); } } }
  const now = oak.sets.find((s) => s.y === Y); let prev = null; for (const s of oak.sets) if (s !== now && s.y >= 0 && s.y < Y && (!prev || s.y > prev.y)) prev = s;
  const fade = now ? lerp(1, smooth((f - .08) / .7), fast) : 0;
  for (const s of oak.sets) {
    const isNow = s === now, isPrev = s === prev; s.own.uKeep.value = keep;
    if (isNow) { s.own.uFd.value.set(-1, fade >= .999 ? 2 : fade); s.own.uWin.value = fast > .5 ? 1 : 0; s.me.visible = fade > 0; }
    else if (isPrev) { const dryOnly = fast < .5; s.own.uFd.value.set(dryOnly ? -1 : fade, 2); s.own.uWin.value = 1; s.me.visible = dryOnly ? !!keep && F < PH.burst + .03 && s.y === Y - 1 : fade < 1; }
    else s.me.visible = false;
  }
  for (const s of oak.sets) s.g.instanceCount = Math.round((s.n || 0) * (1 - oak.thin.value));
  // gałęzie: w tempie kalendarza tylko te z lat do Y (pędy z następnego roku jeszcze nie istnieją), przy szybszym czasie okno lat naprzód
  if (!wait.index) {
    const b = Math.min(YEARS - 1, fast < .5 ? Y : Y + Math.max(2, Math.ceil(v * .8) + 1)), stale = Y < win[0] || (fast < .5 ? win[1] !== b : win[1] < Math.min(YEARS - 1, Y + 1)) || Y > win[0] + (b - Y) + 1;
    if (stale) { wait.index = [Y, b]; worker.postMessage({ type: 'index', a: Y, b, cap }); }
  }
}
/** Czeka, aż wątek odda wszystko, co potrzebne w tej chwili (pierwsza klatka, zrzuty). */
async function settle(T, F, v) { for (let i = 0; i < 400; i++) { setYear(T, F, v); const Y = Math.min(Math.floor(T), YEARS - 1); if (wait.leaves < 0 && !wait.index && oak.sets.some((s) => s.y === Y) && win[0] <= Y && win[1] >= Y && (oak.fast >= .5 || win[1] === Y)) return; await new Promise((r) => setTimeout(r, 15)); } }

/* --- żołądź, z którego wszystko się zaczyna, i ławka dla skali --- */
let acorn, bench;
function props() {
  acorn = new THREE.Group(); const nut = surf(22, 26, (u, w) => { const a = w * 6.2832, r = .036 * Math.pow(Math.sin(Math.PI * Math.min(.06 + u * .94, 1)), .42) * (u > .93 ? 1 - (u - .93) * 5 : 1) * (1 - .12 * u); return new V3(Math.cos(a) * r, (u - .5) * .115 + (u > .97 ? .004 : 0), Math.sin(a) * r); });
  const nm = new THREE.Mesh(outward(nut), patch(new THREE.MeshPhysicalMaterial({ color: '#9a6428', roughness: .32, clearcoat: .5, clearcoatRoughness: .3, side: THREE.DoubleSide }), { key: 'acorn', vs: 'varying vec3 vO; void deform(inout vec3 P,inout vec3 N){ vO=P; }', deform: 1, fs: 'varying vec3 vO;', color: 'float a=atan(vO.x,vO.z); diffuseColor.rgb*=.62+.55*vn(vec2(a*9.,vO.y*30.))+.22*vn(vec2(a*42.,vO.y*8.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.36,.10),smoothstep(.0,-.06,vO.y)*.4);' }));
  const cup = surf(18, 40, (u, w) => { const a = w * 6.2832, k = Math.sin(u * 1.75), r = .0445 * Math.pow(k, .75), bump = .0022 * Math.sin(a * 20 + Math.floor(u * 9) * 3.14) * Math.sin(u * 28); return new V3(Math.cos(a) * (r + bump), -.064 + u * .046, Math.sin(a) * (r + bump)); }), cm = new THREE.Mesh(outward(cup), new THREE.MeshStandardMaterial({ color: '#6b5a40', roughness: .95, side: THREE.DoubleSide })); const st = new THREE.Mesh(cyl(new V3(0, -.063, 0), new V3(.012, -.105, .006), .006, .005, 7), cm.material); acorn.add(nm, cm, st); acorn.traverse((o) => { o.castShadow = o.receiveShadow = true; }); acorn.rotation.set(1.40, 0, .12); acorn.position.set(.045, .022, .055); acorn.scale.setScalar(1.25); scene.add(acorn);
  const w = C('#7a5a3a'), l = []; for (let i = 0; i < 4; i++) l.push(box(0, 1.35, -.48 + i * .33, 5, .11, .28, w)); for (let i = 0; i < 3; i++) l.push(box(0, 1.85 + i * .40, -.72 - i * .10, 5, .30, .10, w)); const ir = C('#22262a'); for (const s of [-2, 2]) l.push(box(s, .66, .42, .16, 1.34, .16, ir), box(s, 1.4, -.68, .16, 2.8, .16, ir), box(s, 1.27, -.1, .14, .12, 1.2, ir));
  bench = new THREE.Mesh(merge(l), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })); bench.castShadow = bench.receiveShadow = true; bench.position.set(9.5, height(9.5, 4.5), 4.5); bench.rotation.y = 1.15; bench.visible = false; scene.add(bench);
}

export { MAXAGE, PH, T0, UM, WMAX, YEARS, acorn, ageW, bench, growOak, oak, props, rowOf, setYear, settle, stat, trunkR, wAge };
