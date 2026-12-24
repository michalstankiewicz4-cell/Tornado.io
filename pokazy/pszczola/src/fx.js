import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, NOISE, R, SKY, SUN, SUNVIS, U, V3, WORLD, aimShadow, camera, canvas, clamp, clean, cyl, depthMat, fsMat, fsPass, height, instGeo, lerp, merge, paint, patch, pick, renderer, scene, seed, shadowOnly, sun, sunNear, surf } from './core.js';
import { treeSpots } from './meadow.js';
import { FOUNT, _e, _m, _q, carMeshes, cars, colliders, people, pplMesh, tram } from './city.js';
import { bee } from './bee.js';

/* ============================================================
   5. CZĄSTKI: krople, pył w słońcu, dmuchawce, płatki, ptaki, motyle
   ============================================================ */
const PVS = /* glsl */`
attribute vec4 iA; attribute vec4 iB; uniform float uFocus,uAp; uniform vec2 uRes; uniform float uAmt; ${WORLD} ${SUNVIS}
varying vec2 vQ; varying float vA,vSun; varying vec3 vP;
// Kropka poza ostrością rośnie jak bokeh i proporcjonalnie blednie.
void spr(vec3 c, vec3 vel, float s, float st){
  vec4 mv=viewMatrix*vec4(c,1.); float d=max(-mv.z,.01), k=projectionMatrix[1][1]; float sr=s*k/d, co=min(2.*uAp*abs(d-uFocus)/d,.075);
  float rad=sqrt(sr*sr+co*co); float mn=2.2/uRes.y; float r=max(rad,mn); vA*=min(1.,pow(sr/r,1.25)*1.25)*smoothstep(.10,.35,d);
  vec2 v2=(viewMatrix*vec4(vel,0.)).xy; float vl=length(v2); vec2 ax=vl>1e-4?v2/vl:vec2(0.,1.); float w=r*d/k; vec2 o=ax*position.y*(w+vl*st)+vec2(ax.y,-ax.x)*position.x*w;
  if(vA<.004||mv.z>-.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
  mv.xy+=o; vQ=position.xy; vP=c; gl_Position=projectionMatrix*mv; }
`;
const quad = new THREE.PlaneGeometry(2, 2);
function particles(n, vs, fs, blend = THREE.NormalBlending, extra = {}) {
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) { A[i] = R(); B[i] = R(); }
  const m = new THREE.Mesh(instGeo(quad, { iA: A, iB: B }, n), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { ...U, uAmt: { value: 1 }, ...extra }, vertexShader: PVS + vs, fragmentShader: `varying vec2 vQ; varying float vA,vSun; varying vec3 vP; uniform sampler2D uDep; uniform vec2 uRes; ${SKY}\n${fs.replace('void main(){', 'void main(){ if(texture2D(uDep,gl_FragCoord.xy/uRes).r<gl_FragCoord.z-1e-6) discard;')}` }));
  m.frustumCulled = false; m.layers.set(2); m.renderOrder = 9; m.userData.max = n; scene.add(m); return m;
}
const DROP_FS = `void main(){ float r=dot(vQ,vQ); if(r>1.) discard; vec3 V=normalize(vP-cameraPosition); float g=max(dot(V,SUN),0.);
  float rim=smoothstep(.25,.95,r); vec3 sk=skyBase(normalize(vec3(V.x,.35-vQ.y*.6,V.z))); float hl=smoothstep(.20,.0,length(vQ-vec2(.32,.42))); float cau=smoothstep(.55,.0,length(vQ+vec2(.25,.40)));
  vec3 c=sk*(.55+.35*rim)+vec3(1.,.82,.55)*vSun*(hl*5.+cau*(.5+1.6*g)+pow(g,5.)*2.2+.18); c=fogMix(c,V,length(vP-cameraPosition),cameraPosition.y); gl_FragColor=vec4(c,vA*min(.16+.62*rim+hl+cau*.35*vSun,1.)*smoothstep(1.,.75,r)); }`;
seed(1);
const jets = particles(11000, `
void main(){ float ty=iB.x, t, y0; vec3 p,v; float g=21.; float a=iA.x*6.2832; vec3 c=vec3(${FOUNT.x.toFixed(1)},0.,${FOUNT.z.toFixed(1)}); float life; float s=.011+.034*iA.w*iA.w*iA.w; vA=.85;
  if(ty<.46){ float k=floor(iA.x*16.); a=k/16.*6.2832; vec3 o=vec3(cos(a),0.,sin(a)); float j=.94+.12*iA.z; life=1.42; t=fract(uTime/life+iA.y)*life; float br=smoothstep(.3,1.2,t); v=vec3(-o.x*5.9,14.*j,-o.z*5.9)+(iA.wzy-.5)*vec3(1.1,.5,1.1)*(.35+br); p=o*13.4+vec3(0.,2.75,0.); s*=.8+.5*br; }
  else if(ty<.62){ life=1.9; t=fract(uTime/life+iA.y)*life; v=vec3(cos(a)*1.9*iA.z,15.5*(.85+.15*iA.w),sin(a)*1.9*iA.z); p=vec3(0.,12.6,0.); }
  else if(ty<.74){ life=.62; t=fract(uTime/life+iA.y)*life; vec3 o=vec3(cos(a),0.,sin(a)); v=o*(1.3+.5*iA.z)+vec3(0.,.3,0.); p=o*2.68+vec3(0.,11.3,0.); s*=.8; }
  else if(ty<.90){ life=.80; t=fract(uTime/life+iA.y)*life; vec3 o=vec3(cos(a),0.,sin(a)); v=o*(1.4+.7*iA.z)+vec3(0.,.4,0.); p=o*5.38+vec3(0.,7.6,0.); s*=.9; }
  else { life=.42; float sd=floor(uTime/life+iA.y); t=fract(uTime/life+iA.y)*life; a+=sd*2.4; float ring=iA.z<.5?5.7+iB.y:6.6+iB.y*1.4; p=vec3(cos(a)*ring,1.6,sin(a)*ring); v=vec3((iB.y-.5)*4.,2.5+3.*iB.z,(iB.w-.5)*4.); s*=.62; }
  vec3 q=p+v*t; q.y-=.5*g*t*t; vec3 ve=v-vec3(0.,g*t,0.); float fl=q.y<1.55?0.:1.; if(ty>.62&&ty<.74&&q.y<7.45) fl=0.; if(ty<.62&&ty>.46&&length(q.xz)<5.&&q.y<7.45) fl=0.; vA*=fl; q+=c; ve+=vec3(wind(c.xz).x,0.,0.);
  vSun=sunVis(q); spr(q,ve,s,.012+.012*step(ty,.9)); }`, DROP_FS);
const SPN = 900, splash = particles(SPN, `void main(){ float t=uTime-iA.w; vec3 q=iA.xyz+iB.xyz*t; q.y-=8.5*t*t; vA=(t<0.||t>3.||q.y<-.01||iB.w<=0.)?0.:1.; vSun=sunVis(q); spr(q,iB.xyz-vec3(0.,17.*t,0.),iB.w,.010); }`, DROP_FS);
{ const a = splash.geometry.attributes; for (let i = 0; i < SPN; i++) { a.iA.setW(i, -99); a.iB.setW(i, 0); } }
let spI = 0, ripI = 0;
function ripple(x, z, t, amp) { U.uRip.value[ripI++ % 12].set(x, z, t, amp); }
function splashAt(p, vel, t, pow = 1, n = 150) {
  const { iA, iB } = splash.geometry.attributes; ripple(p.x, p.z, t, .9 * pow); ripple(p.x + vel.x * .06, p.z + vel.z * .06, t + .12, .5 * pow);
  for (let i = 0; i < n; i++) {
    const k = spI++ % SPN, cr = i < n * .6, a = R(6.283), sp = cr ? R(.75, 1.35) : R(.1, 1.1), up = cr ? R(1.9, 2.8) : R(1.2, 4.3);
    iA.setXYZW(k, p.x + Math.cos(a) * .05, .01, p.z + Math.sin(a) * .05, t + R(.05)); iB.setXYZW(k, (Math.cos(a) * sp + vel.x * R(.05, .32)) * pow, up * pow * (1 - .25 * R()), (Math.sin(a) * sp + vel.z * R(.05, .32)) * pow, Math.pow(R(), 3.2) * .017 + .0030);
  }
  iA.needsUpdate = iB.needsUpdate = true;
}
const DUST_FS = `uniform float uAmt; void main(){ float r=length(vQ); if(r>1.) discard; vec3 V=normalize(vP-cameraPosition); float g=max(dot(V,SUN),0.); float e=smoothstep(1.,.82,r)*(.62+.38*smoothstep(.4,.95,r)); vec3 c=vec3(1.,.74,.40)*vSun*(.35+1.1*pow(g,3.)+5.*pow(g,14.))+vec3(.12,.13,.13); gl_FragColor=vec4(c*vA*e*uAmt,0.); }`;
const wrapVS = (S, sz, sp) => `void main(){ vec3 b=vec3(${S[0]},${S[1]},${S[2]}); vec2 w=wind(uCam.xz)*.9+vec2(.12,.05); vec3 dr=vec3(w.x*0.+.42,0.,.18)*uTime*${sp}+vec3(sin(uTime*.7+iB.x*30.),sin(uTime*.53+iB.y*30.),cos(uTime*.61+iB.z*30.))*${sp}*.35;
  vec3 q=uCam+mod(iA.xyz*b+dr-uCam,b)-.5*b; vA=smoothstep(.5,.36,max(abs(q.x-uCam.x)/b.x,max(abs(q.y-uCam.y)/b.y,abs(q.z-uCam.z)/b.z))); vA*=smoothstep(0.,.3,q.y-(q.z>30.?wmap(q.xz).r:0.)); vSun=sunVis(q); vA*=.55+.45*sin(uTime*2.+iB.w*40.); spr(q,vec3(0.),${sz}*(.45+iB.w*iB.w),0.); }`;
const dustAmt = { uAmt: { value: 7 } }, dustA = particles(1800, wrapVS([9, 6, 9], .0062, '.35'), DUST_FS, THREE.AdditiveBlending, dustAmt), dustB = particles(2200, wrapVS([60, 30, 60], .024, '1.1'), DUST_FS, THREE.AdditiveBlending, dustAmt);
// mgiełka przy fontannie; tęcza wychodzi z kąta 42° od punktu przeciwsłonecznego
const mist = particles(70, `void main(){ float l=2.6; float t=fract(uTime/l+iA.y); float a=iA.x*6.2832; float r=mix(4.,9.,iA.z); vec3 q=vec3(${FOUNT.x.toFixed(1)}+cos(a)*r,2.+t*3.5+iA.w*7.*step(.5,iB.x),${FOUNT.z.toFixed(1)}+sin(a)*r)+vec3(1.4,0.,.6)*t; vA=.075*sin(t*3.1416); vSun=sunVis(q); spr(q,vec3(0.),2.2+2.*t,0.); }`,
  `void main(){ float r=length(vQ); vec3 V=normalize(vP-cameraPosition); float g=max(dot(V,SUN),0.), an=degrees(acos(clamp(dot(V,-SUN),-1.,1.))); float x=(an-39.5)/3.6; vec3 rb=clamp(vec3(1.-abs(x-.92)*2.4,1.-abs(x-.52)*2.6,1.-abs(x-.10)*2.6),0.,1.)*step(0.,x+.5);
  vec3 c=(vec3(.42,.46,.52)+vec3(1.,.8,.55)*vSun*(.45+2.2*pow(g,4.)))+rb*vSun*4.; c=fogMix(c,V,length(vP-cameraPosition),cameraPosition.y); gl_FragColor=vec4(c,vA*smoothstep(1.,.0,r)); }`);
{ // kurtyny wody spadające z mis
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U }, vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vP; ${NOISE} ${SKY} ${SUNVIS} void main(){ float t=1.-vUv.y; float s=vn(vec2(vUv.x*170.,sqrt(t+.03)*9.-uTime*4.2)), s2=vn(vec2(vUv.x*420.,sqrt(t+.03)*16.-uTime*6.)); float a=smoothstep(.30+.38*t,.85,s*.65+s2*.45); vec3 V=normalize(vP-cameraPosition); float g=max(dot(V,SUN),0.); float sv=sunVis(vP); vec3 c=skyBase(vec3(V.x,.4,V.z))*.80+vec3(1.,.82,.55)*sv*(.5+s2*.8+2.4*pow(g,4.)); c=fogMix(c,V,length(vP-cameraPosition),cameraPosition.y); gl_FragColor=vec4(c,a*.72*smoothstep(1.2,3.2,length(vP-cameraPosition))); }` });
  for (const [r0, r1, y0, y1] of [[2.7, 3.55, 11.3, 7.45], [5.4, 6.75, 7.62, 1.55]]) { const g = new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => { const k = i / 8, h = Math.sqrt(k); return new THREE.Vector2(lerp(r0, r1, h), lerp(y0, y1, k)); }).reverse(), 72); const q = new THREE.Mesh(g, m); q.position.copy(FOUNT); q.position.y = 0; q.layers.set(1); q.renderOrder = 7; scene.add(q); }
  // ciągłe strugi: 16 łuków z obręczy i słup w środku
  const arcs = []; const tubeUV = (c, r0, r1, seg) => { const g = new THREE.TubeGeometry(c, seg, 1, 7), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = uv.getX(i), k = lerp(r0, r1, t), o = c.getPointAt(t); p.setXYZ(i, o.x + (p.getX(i) - o.x) * k, o.y + (p.getY(i) - o.y) * k, o.z + (p.getZ(i) - o.z) * k); uv.setXY(i, uv.getY(i) * .055, 1 - t); } return g; };
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832, P = Array.from({ length: 14 }, (_, i) => { const t = i / 13 * 1.4, r = 13.4 - 5.9 * t; return new V3(Math.cos(a) * r, 2.75 + 14 * t - 10.5 * t * t, Math.sin(a) * r); }); arcs.push(tubeUV(new THREE.CatmullRomCurve3(P), .07, .26, 34)); }
  arcs.push(tubeUV(new THREE.LineCurve3(new V3(0, 12.5, 0), new V3(.05, 18, 0)), .10, .34, 14)); const am = new THREE.Mesh(mergeGeometries(arcs), m); am.position.set(FOUNT.x, 0, FOUNT.z); am.layers.set(1); am.renderOrder = 7; scene.add(am);
}
/* dmuchawce i płatki: prawdziwa geometria, zawijana wokół kamery */
seed(12);
const drift = (geo, n, S, sp, fall, tint, tr, key) => {
  const A = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) A[i] = R();
  const o = { key, vs: `attribute vec4 iA; varying vec3 vTint; void deform(inout vec3 P,inout vec3 N){ vec3 b=vec3(${S.map((v) => v.toFixed(1))}); float t=uTime; vec3 dr=vec3(.9,-${fall.toFixed(2)},.45)*t*${sp.toFixed(2)}*(.6+iA.w)+vec3(sin(t*.8+iA.x*30.),sin(t*.6+iA.y*30.)*.4,cos(t*.7+iA.z*30.))*.7; vec3 q=uCam+mod(iA.xyz*b+dr-uCam,b)-.5*b; float e=smoothstep(.5,.4,max(abs(q.x-uCam.x)/b.x,max(abs(q.y-uCam.y)/b.y,abs(q.z-uCam.z)/b.z)))*smoothstep(.25,.7,length(q-uCam));
    float gy=q.z>30.?wmap(q.xz).r:0.; e*=step(gy+.05,q.y); float a=t*(${fall > .2 ? '1.8' : '.25'}+iA.w)+iA.x*40., c=${fall > .2 ? 't*1.3+iA.z*30.' : 'sin(t*.9+iA.z*30.)*.4'}; P.xz=r2(a)*P.xz; P.xy=r2(c)*P.xy; N.xz=r2(a)*N.xz; N.xy=r2(c)*N.xy; P=P*e*(.7+.6*iA.w)+q; vTint=${tint}; }`, deform: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint;', translucent: tr };
  const m = new THREE.Mesh(instGeo(geo, { iA: A }, n), patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: !!geo.attributes.color, roughness: .6 }), o)); m.customDepthMaterial = depthMat(o); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; shadowOnly(m, true); m.layers.set(1); scene.add(m); return m;
};
const seedGeo = (() => { const l = [cyl(new V3(0, -.16, 0), new V3(0, .02, 0), .0022, .0016, 4, C('#d8c9a0')), paint(new THREE.SphereGeometry(.009, 6, 5).scale(.7, 2.2, .7).translate(0, -.175, 0), C('#5a3d20'))]; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .10 * R(.8, 1.1), e = new V3(Math.cos(a) * r, .035 + R(.05), Math.sin(a) * r); l.push(cyl(new V3(0, .02, 0), e, .0011, .0008, 3, C('#ffffff'))); for (let k = 0; k < 3; k++) l.push(cyl(e, e.clone().add(new V3(R(-.018, .018), R(.016), R(-.018, .018))), .0007, .0005, 3, C('#ffffff'))); } return merge(l); })();
const seeds = drift(seedGeo, 90, [18, 8, 18], .5, .02, 'vec3(1.)', 2.6, 'seed');
const leaves = drift(surf(4, 2, (u, v) => new V3((v - .5) * .15 * Math.sin(Math.PI * Math.pow(u, .8)), Math.abs(v - .5) * .05 + Math.sin(u * 2.5) * .035, (u - .5) * .26)), 170, [44, 20, 44], 1.1, .55, 'mix(vec3(.75,.42,.08),vec3(.52,.55,.12),step(.5,iA.w))', 1.6, 'leaves');

/* gołębie i motyle: machanie skrzydeł w shaderze, tor liczony w JS */
const flapO = (key, amp) => ({ key, vs: `attribute float pid; attribute vec2 iF; void deform(inout vec3 p,inout vec3 n){ if(pid!=0.){ float a=sin(iF.x)*${amp}*iF.y+(1.-iF.y)*${key === 'bird' ? '-1.35' : '1.2'}; float x=abs(p.x)-.0; float b=a*(1.+.35*smoothstep(.4,1.,x)); p.x=sign(p.x)*x*cos(b)*mix(.45,1.,iF.y); p.y+=x*sin(b)*mix(.25,1.,iF.y); n=normalize(vec3(-sign(pid)*sin(b),cos(b),0.)); } }`, deform: 1, color: '' });
const tagG = (g, id, c) => { g = clean(paint(g, c)); g.setAttribute('pid', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(id), 1)); return g; };
function flock(geo, key, amp, n, col, tr) {
  const g = geo.clone(), F = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('iF', F); const o = { ...flapO(key, amp), translucent: tr }; const m = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .7 }), o), n); m.customDepthMaterial = depthMat(o); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, C(pick(col))); scene.add(m); m.userData.F = F; return m;
}
seed(44);
const birdG = mergeGeometries([tagG(new THREE.SphereGeometry(1, 14, 10).scale(.26, .25, .55), 0, (v) => C('#8d959f').lerp(C('#5d6670'), clamp(.5 - v.y * 2))), tagG(new THREE.SphereGeometry(.17, 10, 8).scale(.9, 1, 1.05).translate(0, .24, .54), 0, C('#4d5b66')), tagG(new THREE.SphereGeometry(.2, 10, 8).scale(1, 1, .8).translate(0, .1, .42), 0, C('#5a7a6a')), tagG(new THREE.ConeGeometry(.045, .16, 5).rotateX(1.7).translate(0, .22, .75), 0, C('#d9b48a')), tagG(surf(3, 4, (u, v) => new V3((v - .5) * (.22 + .4 * u), .02, -.42 - u * .5)), 0, (v) => v.z < -.78 ? C('#2d333a') : C('#8b949e')),
  ...[-1, 1].map((s) => tagG(surf(8, 3, (u, v) => new V3(s * (.12 + u * 1.15), .1, .28 - v * (.54 - .47 * u * u * u) - u * u * .42)), s, (v) => Math.abs(v.x) > .95 ? C('#3b4249') : v.z < -.18 ? C('#4c545d') : C('#a5adb6'))), cyl(new V3(.08, -.2, 0), new V3(.08, -.42, .05), .02, .02, 4), cyl(new V3(-.08, -.2, 0), new V3(-.08, -.42, .05), .02, .02, 4)].map((g, i) => i > 6 ? tagG(g, 0, C('#c4574a')) : g));
const birds = flock(birdG, 'bird', 1.05, 44, ['#ffffff', '#e6e9ee', '#cfd6de', '#fff6ea'], .5), birdS = [];
for (let i = 0; i < 44; i++) { const a = R(6.28), r = Math.sqrt(R()) * 10; birdS.push({ x: -13 + Math.cos(a) * r, z: -119 + Math.sin(a) * r * .8, yaw: R(6.28), dl: R(.9), a: R(-.9, .9), v: R(9, 13), up: R(5.5, 9), ph: R(6.28), s: R(1.05, 1.3) }); }
const butG = mergeGeometries([tagG(new THREE.SphereGeometry(1, 6, 6).scale(.018, .018, .11), 0, C('#1a1410')), ...[-1, 1].flatMap((s) => [tagG(surf(7, 5, (u, v) => { const a = lerp(.15, 1.45, v), r = u * (.26 + .05 * Math.sin(v * 3.1)); return new V3(s * Math.sin(a + .25) * r, 0, Math.cos(a + .25) * r + .02); }), s, (v) => Math.hypot(v.x, v.z) > .235 ? C('#17110d') : C('#ffffff')), tagG(surf(6, 5, (u, v) => { const a = lerp(1.6, 2.75, v), r = u * .2; return new V3(s * Math.sin(a) * r, 0, Math.cos(a) * r); }), s, (v) => Math.hypot(v.x, v.z) > .165 ? C('#2a1c12') : C('#f4e4d0'))])]);
const buts = flock(butG, 'butt', 1.15, 34, ['#ff8a1f', '#ffd23a', '#6aa6ff', '#ffffff', '#ff6a3a'], 1.5), butS = [];
for (let i = 0; i < 34; i++) { const n = i < 20; butS.push({ x: n ? R(-9, 9) : R(-40, 40), z: n ? R(128, 186) : R(125, 205), r: R(1, 3.4), a: R(6.28), v: R(.35, .8), h: R(1.4, 3.2), ph: R(6.28), s: R(.9, 1.5) }); }
let birdT0 = 1e9; // moment zerwania się stada (czas sceny)
const _p = new V3(), _sc = new V3();
function updateFlocks(t) {
  birdS.forEach((b, i) => {
    const T = t - birdT0 - b.dl; let f = 0, w; if (T <= 0) { const k = Math.floor(t * .7 + b.ph); w = Math.max(0, Math.sin(t * 5 + b.ph * 3)) * ((k * 7 + i) % 3 ? 1 : 0); _p.set(b.x + Math.sin(t * .2 + b.ph) * .7, .5, b.z + Math.cos(t * .17 + b.ph) * .7); _e.set(w * .55, b.yaw + Math.sin(t * .3 + b.ph), 0); }
    else { f = 1; const h = b.a - .15 + T * .10 * Math.sign(b.a), q = Math.min(T, 1), dist = b.v * (T - .5 * (1 - Math.exp(-T * 2))); _p.set(b.x - .7 * dist * Math.sin(1.0) + Math.sin(h) * dist * .8, .5 + b.up * T * (.6 + .4 * q) + Math.sin(T * 2 + b.ph) * .4, b.z - dist * .72 * Math.cos(h)); if (T > 9) _p.y = -20; _e.set(-.45 * Math.exp(-T * .4), Math.atan2(-.59 + Math.sin(h) * .8, -.72 * Math.cos(h)), Math.sin(T * 1.4 + b.ph) * .35, 'YXZ'); }
    birds.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _sc.setScalar(b.s))); birds.userData.F.setXY(i, t * 34 + b.ph, f);
  }); _e.order = 'XYZ';
  butS.forEach((b, i) => { const a = b.a + t * b.v, x = b.x + Math.cos(a) * b.r + Math.sin(t * 1.9 + b.ph) * .5, z = b.z + Math.sin(a * 1.3) * b.r + Math.cos(t * 1.4 + b.ph) * .4; _p.set(x, Math.max(height(x, z), 0) + b.h + Math.sin(t * 5 + b.ph) * .12 + Math.sin(t * 1.1 + b.ph) * .4, z); _e.set(-.25, -a + Math.sin(t * 1.9 + b.ph) * .6, 0); buts.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _sc.setScalar(b.s))); buts.userData.F.setXY(i, t * 17 + b.ph * 3, 1); });
  for (const m of [birds, buts]) { m.instanceMatrix.needsUpdate = true; m.userData.F.needsUpdate = true; }
}
function updateCity(t, tramZ) {
  cars.forEach((c, i) => { if (!c.v) return; let z = c.z0 - c.v * t; const a = -112, b = 60, L = b - a; z = ((z - a) % L + L) % L + a; _p.set(c.x, z > 40 || z < -104 ? -9 : Math.sin(t * 9 + i) * .015, z); _m.compose(_p, _q.setFromEuler(_e.set(0, c.r, 0)), _sc.setScalar(.92)); carMeshes.forEach((m) => { m.setMatrixAt(i, _m); m.instanceMatrix.needsUpdate = true; }); });
  tram.position.z = tramZ; tram.rotation.z = Math.sin(t * 2.1) * .004; tram.visible = tramZ < 60;
  people.forEach((p, i) => { if (p.cx === undefined) { const L = 118; let z = p.z + (p.a ? -1 : 1) * p.v * t; z = ((z + 98) % L + L) % L - 98; const gap = z < -33 && z > -55; _p.set(p.x, gap ? 0 : .35, z); _e.set(0, p.a, 0); } else { const k = 9, u = ((p.v * t / k + i * .37) % 2 + 2) % 2, d = (u < 1 ? u : 2 - u) * k - k / 2; _p.set(p.cx + Math.sin(p.a) * d, 0, p.cz + Math.cos(p.a) * d); _e.set(0, p.a + (u < 1 ? 0 : Math.PI), 0); } pplMesh.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _sc.setScalar(p.s))); }); pplMesh.instanceMatrix.needsUpdate = true;
}

/* ============================================================
   6. OBRAZ: odbicia, okluzja, promienie światła, głębia ostrości, bloom
   ============================================================ */
const Q = { mode: 'auto', scale: 1, dpr: 1, level: 2, refl: .5, dof: .5 };
const MAXPX = 8.8e6; // ok. 4K; powyżej bufory HDR z MSAA potrafią zapchać pamięć karty
const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const RT = {}; let W = 2, H = 2;
const reflRT = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: true }); U.uRefl.value = reflRT.texture;
function resize() {
  const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, k = Q.dpr * Q.scale; W = Math.max(2, Math.round(cw * k)); H = Math.max(2, Math.round(ch * k));
  const ow = Math.round(cw * Q.dpr), oh = Math.round(ch * Q.dpr); if (canvas.width !== ow || canvas.height !== oh) { renderer.setPixelRatio(1); renderer.setSize(ow, oh, false); } camera.aspect = cw / ch; U.uRes.value.set(W, H);
  for (const k in RT) RT[k].dispose();
  const dt = new THREE.DepthTexture(W, H, THREE.FloatType); RT.main = new THREE.WebGLRenderTarget(W, H, { ...HF, depthBuffer: true, depthTexture: dt, samples: Q.level > 0 ? 4 : 0 });
  const w2 = Math.ceil(W / 2), h2 = Math.ceil(H / 2); RT.vol = new THREE.WebGLRenderTarget(w2, h2, HF); RT.volB = new THREE.WebGLRenderTarget(w2, h2, HF); RT.comp = new THREE.WebGLRenderTarget(W, H, HF); RT.dof = new THREE.WebGLRenderTarget(Math.ceil(W * Q.dof), Math.ceil(H * Q.dof), HF); PU.uDS.value.set(Q.dof, Q.dof > .5 ? 96 : 52); RT.out = new THREE.WebGLRenderTarget(W, H, HF);
  for (let i = 0; i < 6; i++) { const a = Math.max(2, W >> (i + 1)), b = Math.max(2, H >> (i + 1)); RT['b' + i] = new THREE.WebGLRenderTarget(a, b, HF); if (i < 5) RT['u' + i] = new THREE.WebGLRenderTarget(a, b, HF); }
  const rs = Q.refl * Math.min(1, W ? canvas.width / W : 1); reflRT.setSize(Math.ceil(W * rs), Math.ceil(H * rs));
}
const PU = { tC: { value: null }, tD: { value: null }, tV: { value: null }, tB: { value: null }, uPI: { value: new THREE.Matrix4() }, uCW: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() }, uExp: { value: 1 }, uWet: { value: 0 }, uFade: { value: 0 }, uMB: { value: 0 }, uSeed: { value: 0 }, uSunS: { value: new V3() }, uBar: { value: 0 }, uDS: { value: new THREE.Vector2(.5, 52) }, ...U };
const PF = /* glsl */`uniform sampler2D tC,tD,tV,tB; uniform mat4 uPI,uCW,uPrev; uniform vec2 uPx,uNF,uDS; uniform float uTime,uFocus,uAp,uExp,uWet,uFade,uMB,uSeed,uBar; uniform vec3 uBee,uSunS; uniform vec2 uRes;
float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
vec3 vpos(vec2 uv){ float d=texture2D(tD,uv).r; vec4 p=uPI*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float b4(vec2 p){ vec2 q=floor(mod(p,4.)),a=mod(q,2.),b=floor(q*.5); return (4.*mod(2.*a.x+3.*a.y,4.)+mod(2.*b.x+3.*b.y,4.)+.5)/16.; } // okres 4x4 = rozmiar filtra, więc szum znika bez śladu\n`;
const pass = (f) => fsMat(PU, PF + f);
const P_vol = pass(`${SKY} ${SUNVIS} void main(){ vec3 p=vpos(vUv); float D=length(p); vec3 dv=p/D; float j=b4(gl_FragCoord.xy);
  // okluzja otoczenia
  float ao=1.; if(D<260.){ vec3 dx=dFdx(p),dy=dFdy(p); vec2 e=uPx; vec3 a=vpos(vUv+vec2(e.x,0.))-p,b=p-vpos(vUv-vec2(e.x,0.)),c=vpos(vUv+vec2(0.,e.y))-p,d=p-vpos(vUv-vec2(0.,e.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float R=clamp(-p.z*.075,.09,3.2), rs=R/(-p.z)*.9; float o=0.; for(int i=0;i<10;i++){ float t=(float(i)+j)/10., an=float(i)*2.4+j*6.283; vec2 q=vUv+vec2(cos(an)*uRes.y/uRes.x,sin(an))*rs*t; vec3 v=vpos(q)-p; float l=dot(v,v); o+=max(dot(v,n)-.012*-p.z*.12-.002,0.)/(l+R*R*.02)*smoothstep(R*R*2.2,0.,l)*sqrt(l); } ao=clamp(1.-o*.27,0.,1.); }
  // promienie światła: marsz przez mapę cieni
  vec3 rd=mat3(uCW)*dv, ro=uCW[3].xyz; float L=min(D,150.), s=0.; const int N=22; for(int i=0;i<N;i++){ float u=(float(i)+j)/float(N); float t=L*u*u; float w=2.*u/float(N)*L; vec3 q=ro+rd*t; s+=sunVis(q)*w*exp(-max(q.y,0.)*.022)*exp(-t*.007); }
  float mu=max(dot(rd,SUN),0.); float ph=.10+.9*pow(mu,5.)+1.5*pow(mu,30.); gl_FragColor=vec4(vec3(1.,.70,.38)*s*ph*.0034,ao); }`);
const P_blur = pass(`void main(){ float c=lin(texture2D(tD,vUv).r); vec4 s=vec4(0.); float w=0.; for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){ vec2 q=vUv+(vec2(x,y)+.5)*uPx*2.; float d=lin(texture2D(tD,q).r); float k=exp(-abs(d-c)/(c*.05+.01))+1e-3; s+=texture2D(tV,q)*k; w+=k; } gl_FragColor=s/w; }`);
const P_comp = pass(`void main(){ float d=texture2D(tD,vUv).r; vec4 v=texture2D(tV,vUv); vec4 p=uPI*vec4(vec3(vUv,d)*2.-1.,1.); vec3 wp=(uCW*vec4(p.xyz/p.w,1.)).xyz; vec4 q=uPrev*vec4(wp,1.); vec2 vel=(vUv-(q.xy/q.w*.5+.5))*uMB; float keep=smoothstep(.22,.55,length(wp-uBee)); vel*=keep; float l=length(vel); if(l>.035) vel*=.035/l;
  vec3 c=texture2D(tC,vUv).rgb; if(l>.0008){ float j=ign(gl_FragCoord.xy+uSeed*7.); float w=1.; for(int i=0;i<8;i++){ vec2 u=vUv+vel*((float(i)+j)/8.-.5); vec3 s=texture2D(tC,u).rgb; c+=min(s,vec3(14.)); w+=1.; } c/=w; }
  c=min(c,vec3(40.)); if(d<1.) c*=mix(1.,v.a,.88); gl_FragColor=vec4(c+v.rgb,1.); }`);
const COC = `float coc(float z){ return clamp(uAp*(z-uFocus)/z,-.026,.026)*uRes.y*uDS.x; }`; // promień w pikselach bufora rozmycia
const P_dof = pass(`${COC} void main(){ float cz=lin(texture2D(tD,vUv).r), cs=abs(coc(cz)); vec3 col=min(texture2D(tC,vUv).rgb,vec3(18.)); float tot=1.,cov=0.; float mx=.026*uRes.y*uDS.x; float a=b4(gl_FragCoord.xy)*6.283; for(int i=1;i<=96;i++){ if(float(i)>uDS.y) break; float r=sqrt(float(i)/uDS.y)*mx; a+=2.39996; vec2 uv=vUv+vec2(cos(a),sin(a))/uRes/uDS.x*r; float z=lin(texture2D(tD,uv).r), s=abs(coc(z)); vec3 c=min(texture2D(tC,uv).rgb,vec3(18.)); if(z>cz) s=min(s,cs*2.); float m=smoothstep(r-.7,r+.7,s); col+=mix(col/tot,c,m); cov+=m; tot+=1.; } gl_FragColor=vec4(col/tot,max(smoothstep(.35,1.6,cs),smoothstep(.10,.42,cov/uDS.y))); }`);
const P_mix = pass(`void main(){ vec3 a=texture2D(tC,vUv).rgb; vec2 h=1./(uRes*uDS.x); vec4 b=(texture2D(tV,vUv+h)+texture2D(tV,vUv-h)+texture2D(tV,vUv+vec2(h.x,-h.y))+texture2D(tV,vUv+vec2(-h.x,h.y)))*.25; gl_FragColor=vec4(mix(a,b.rgb,b.a),1.); }`);
const P_dn = pass(`void main(){ vec2 h=uPx; vec3 c=texture2D(tC,vUv).rgb*4.; c+=texture2D(tC,vUv+h).rgb+texture2D(tC,vUv-h).rgb+texture2D(tC,vUv+vec2(h.x,-h.y)).rgb+texture2D(tC,vUv+vec2(-h.x,h.y)).rgb; gl_FragColor=vec4(min(c/8.,vec3(30.)),1.); }`);
const P_up = pass(`void main(){ vec2 h=uPx; vec3 c=vec3(0.); c+=texture2D(tB,vUv+vec2(-2.*h.x,0.)).rgb+texture2D(tB,vUv+vec2(2.*h.x,0.)).rgb+texture2D(tB,vUv+vec2(0.,2.*h.y)).rgb+texture2D(tB,vUv-vec2(0.,2.*h.y)).rgb; c+=2.*(texture2D(tB,vUv+h).rgb+texture2D(tB,vUv-h).rgb+texture2D(tB,vUv+vec2(h.x,-h.y)).rgb+texture2D(tB,vUv+vec2(-h.x,h.y)).rgb); gl_FragColor=vec4(texture2D(tC,vUv).rgb+c/12.*1.12,1.); }`);
const P_fin = pass(`${NOISE}
  vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; v=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b); return clamp(v,0.,1.); }
  vec2 lens(vec2 uv,out float k){ vec2 o=vec2(0.); k=0.; float as=uRes.x/uRes.y; for(int i=0;i<3;i++){ float sc=4.+float(i)*4.5; vec2 p=vec2(uv.x*as,uv.y)*sc; vec2 id=floor(p); float r=h21(id+float(i)*17.); vec2 c=vec2(h21(id+3.),h21(id+9.))*.5+.25; vec2 d=fract(p)-c; d.y*=.88; float R=.11+.16*h21(id+5.); float l=length(d); float m=smoothstep(R,R*.55,l)*step(1.-uWet*.24,r); o+=-d/R*m*.05; k+=m; } return o; }
  void main(){ vec2 uv=vUv; float wk=0.; if(uWet>.01) uv+=lens(uv,wk); vec2 c=uv-.5; float r2=dot(c,c); vec2 ca=c*r2*.0065; vec3 col=vec3(texture2D(tC,uv-ca).r,texture2D(tC,uv).g,texture2D(tC,uv+ca).b);
  vec3 n=texture2D(tC,uv+vec2(uPx.x,0.)).rgb+texture2D(tC,uv-vec2(uPx.x,0.)).rgb+texture2D(tC,uv+vec2(0.,uPx.y)).rgb+texture2D(tC,uv-vec2(0.,uPx.y)).rgb; col=max(col+(col-n*.25)*.32,0.);
  vec3 bl=texture2D(tB,uv).rgb/5.6; col=mix(col,bl,.085)+max(bl-.9,0.)*.10; 
  if(uSunS.z>0.){ vec2 s=uSunS.xy, as=vec2(uRes.x/uRes.y,1.); vec2 ax=.5-s; for(int i=0;i<4;i++){ float k=float(i); vec2 q=(uv-(s+ax*(.7+k*.42)))*as; float R=.035+.028*mod(k*1.7,2.); float d=length(q); col+=uSunS.z*vec3(.9,.55+.12*k,.30+.16*k)*(smoothstep(R,R*.86,d)*.028+smoothstep(R*.12,0.,abs(d-R*.93))*.03); } }
  col*=uExp*(1.-1.05*r2*r2*1.9-.28*r2); col=aces(col*1.32); 
  float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,1.13); col=mix(col,col*vec3(1.035,1.0,.94),smoothstep(.25,.9,l)); col+=vec3(-.004,.002,.010)*(1.-smoothstep(0.,.35,l));
  col=pow(max(col,0.),vec3(1./2.2)); col+=(h21(gl_FragCoord.xy*.731+uSeed)-.5)*.022*(1.-l*.6); col=mix(col,vec3(1.,.955,.87),uFade); if(abs(vUv.y-.5)>.5-uBar) col=vec3(0.); gl_FragColor=vec4(col,1.); }`);
const vcam = new THREE.PerspectiveCamera(), _pl = new THREE.Plane(), _pv = new THREE.Vector4(), _qv = new THREE.Vector4();
function renderReflection() { // odbicie względem płaszczyzny y=0: staw i kałuże dzielą jedną teksturę
  camera.updateMatrixWorld(); const cp = camera.position, d = new V3(0, 0, -1).applyQuaternion(camera.quaternion), up = new V3(0, 1, 0).applyQuaternion(camera.quaternion);
  vcam.position.set(cp.x, -cp.y, cp.z); vcam.up.set(up.x, -up.y, up.z).negate(); vcam.up.set(up.x, -up.y, up.z); vcam.lookAt(cp.x + d.x, -cp.y - d.y, cp.z + d.z); vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
  U.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  _pl.setFromNormalAndCoplanarPoint(new V3(0, 1, 0), new V3(0, -.02, 0)).applyMatrix4(vcam.matrixWorldInverse); const c = _pv.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant), e = vcam.projectionMatrix.elements;
  _qv.set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(_qv)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
  U.uRefl.value = null; renderer.setRenderTarget(reflRT); renderer.render(scene, vcam); U.uRefl.value = reflRT.texture;
}
camera.layers.enable(1); let frameN = 0, histOK = false;
const prevVP = new THREE.Matrix4(), curVP = new THREE.Matrix4();
function draw(refl = true) {
  frameN++; renderer.info.reset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); U.uCam.value.copy(camera.position);
  const fw = new V3(0, 0, -1).applyQuaternion(camera.quaternion); U.uGC.value.set(camera.position.x + fw.x * 11, camera.position.z + fw.z * 11);
  const near = bee.position.clone().lerp(camera.position.clone().addScaledVector(fw, 6), .4); aimShadow(sunNear, near, 2);
  if (frameN % 2 || !histOK) aimShadow(sun, camera.position.clone().addScaledVector(fw, 62).setY(Math.max(8, camera.position.y * .7)), 8);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(RT.main); renderer.render(scene, camera);
  if (sun.shadow.map) { U.uSM.value = sun.shadow.map.texture; U.uSMat.value.copy(sun.shadow.matrix); }
  if (refl) renderReflection();
  PU.uPI.value.copy(camera.projectionMatrixInverse); PU.uCW.value.copy(camera.matrixWorld); PU.uNF.value.set(camera.near, camera.far); curVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (!histOK) prevVP.copy(curVP); PU.uPrev.value.copy(prevVP); prevVP.copy(curVP); histOK = true; PU.uSeed.value = frameN % 64;
  const s = SUN.clone().multiplyScalar(500).add(camera.position).project(camera), on = s.z < 1 && Math.abs(s.x) < 1.1 && Math.abs(s.y) < 1.1; PU.uSunS.value.set(s.x * .5 + .5, s.y * .5 + .5, 0); if (on) sunOcc(); PU.uSunS.value.z = on ? sunK : 0;
  const px = (r) => PU.uPx.value.set(1 / r.width, 1 / r.height); PU.tD.value = RT.main.depthTexture;
  px(RT.main); fsPass(P_vol, RT.vol); PU.tV.value = RT.vol.texture; fsPass(P_blur, RT.volB);
  PU.tC.value = RT.main.texture; PU.tV.value = RT.volB.texture; fsPass(P_comp, RT.comp);
  let src = RT.comp; if (U.uAp.value > .0008) { PU.tC.value = RT.comp.texture; fsPass(P_dof, RT.dof); PU.tV.value = RT.dof.texture; fsPass(P_mix, RT.out); src = RT.out; }
  // skrzydła i cząstki po rozmyciu głębi: mają własny bokeh, a zasłanianie sprawdzają w teksturze głębi
  U.uDep.value = RT.main.depthTexture; camera.layers.set(2); renderer.autoClear = false; renderer.setRenderTarget(src); renderer.render(scene, camera); renderer.autoClear = true; camera.layers.set(0); camera.layers.enable(1);
  let p = src; for (let i = 0; i < 6; i++) { PU.tC.value = p.texture; px(p); fsPass(P_dn, RT['b' + i]); p = RT['b' + i]; }
  for (let i = 4; i >= 0; i--) { PU.tC.value = RT['b' + i].texture; PU.tB.value = p.texture; px(p); fsPass(P_up, RT['u' + i]); p = RT['u' + i]; }
  PU.tC.value = src.texture; PU.tB.value = p.texture; px({ width: Math.min(W, canvas.width), height: Math.min(H, canvas.height) }); // ostrzenie w pikselach ekranu, także w Ultra
  fsPass(P_fin, null);
}
// czy tarczę słońca coś zasłania (promień po prostopadłościanach budynków i koronach)
let sunK = 0; function sunOcc() { let v = 1; const o = camera.position; for (const [x0, x1, z0, z1, h] of colliders) { let a = 0, b = 900; for (const [p, d, lo, hi] of [[o.x, SUN.x, x0, x1], [o.z, SUN.z, z0, z1], [o.y, SUN.y, -1, h]]) { const t0 = (lo - p) / d, t1 = (hi - p) / d; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); } if (b > a && b > 0) { v = 0; break; } } if (v) for (const [x, y, z, s] of treeSpots) { const dx = x - o.x, dy = y - o.y, dz = z - o.z, t = dx * SUN.x + dy * SUN.y + dz * SUN.z; if (t > 0 && dx * dx + dy * dy + dz * dz - t * t < 9) v *= .5; } sunK += (v - sunK) * .15; }

export const setBirdT0 = (v) => (birdT0 = v); // zapis z innych plików
export const setHistOK = (v) => (histOK = v); // zapis z innych plików
export { H, MAXPX, PU, Q, RT, SPN, W, birdT0, draw, histOK, jets, resize, splash, splashAt, updateCity, updateFlocks };
