import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, NOISE, R, SKY, SUNVIS, U, V3, cyl, depthMat, height, instGeo, merge, paint, patch, pick, scene, seed, shadowOnly, shoreZ, surf } from './core.js';

/* ============================================================
   2. LAGUNA: plaża, trawa, trzciny, drzewa, woda
   ============================================================ */
{ // teren: piasek, mokry pas przy wodzie, muszelki i ślady fal
  const g = new THREE.PlaneGeometry(512, 512, 320, 320).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const near = new THREE.PlaneGeometry(70, 44, 280, 176).rotateX(-Math.PI / 2).translate(0, 0, 12), q = near.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, height(q.getX(i), q.getZ(i)) + .012); near.computeVertexNormals();
  const mt = patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    key: 'terr', color: `vec3 w=wPos(); float n=fbm(w.xz*.8), f=vn(w.xz*19.)*.5+vn(w.xz*47.)*.5; float far=smoothstep(18.,60.,length(vFV)); vec3 dry=mix(vec3(.50,.40,.27),vec3(.70,.59,.42),n)*(.82+.32*mix(f,.5,far)); vec3 peb=vec3(.32,.28,.24)+.35*h21(floor(w.xz*7.)); float pm=smoothstep(.80,.84,vn(w.xz*7.))*smoothstep(.45,.7,vn(w.xz*.7+3.))*(1.-far); dry=mix(dry,peb,pm);
    float wet=1.-smoothstep(.05,.34,w.y+(vn(w.xz*.9)-.5)*.16); vec3 c=mix(dry,dry*vec3(.42,.40,.38),wet); float veg=texture2D(uMap,(w.xz+256.)/512.).g; c=mix(c,mix(vec3(.10,.085,.04),vec3(.16,.17,.05),n),clamp(veg*1.2,0.,1.)); c=mix(c,vec3(.075,.075,.05),smoothstep(-.05,-1.6,w.y)); diffuseColor.rgb=c; float wetR=wet;`,
    rough: 'roughnessFactor=mix(1.,.24,wetR*step(-.02,w.y));', normal: '{ vec3 w2=wPos(); float k=1.-smoothstep(10.,34.,length(vFV)); float e=.02,h=vn(w2.xz*6.)*.6+vn(w2.xz*17.)*.3+sin(w2.z*9.+vn(w2.xz*1.3)*7.)*.16; float hx=vn((w2.xz+vec2(e,0.))*6.)*.6+vn((w2.xz+vec2(e,0.))*17.)*.3+sin(w2.z*9.+vn((w2.xz+vec2(e,0.))*1.3)*7.)*.16, hz=vn((w2.xz+vec2(0.,e))*6.)*.6+vn((w2.xz+vec2(0.,e))*17.)*.3+sin((w2.z+e)*9.+vn((w2.xz+vec2(0.,e))*1.3)*7.)*.16; normal=normalize(normal-mat3(viewMatrix)*vec3(hx-h,0.,hz-h)/e*.055*k*(1.-wetR*.7)); }',
  }); for (const q of [g, near]) { const o = new THREE.Mesh(q, mt); o.receiveShadow = true; scene.add(o); }
}
/* --- trawa: źdźbła zawijane wokół kamery, wysokość z mapy terenu --- */
const grassVS = (S, W, inner, far) => /* glsl */`
attribute vec4 iA; uniform vec2 uGC; varying vec3 vTint;
void deform(inout vec3 P, inout vec3 N){
  float S=${S.toFixed(1)}; vec2 p=uGC+mod(iA.xy*S-uGC,S)-.5*S; vec4 m=wmap(p); vec2 q=abs(p-uGC); float md=max(q.x,q.y);
  float e=1.-smoothstep(.40*S,.5*S,md); ${inner ? `e*=smoothstep(${(inner * .78).toFixed(1)},${inner.toFixed(1)},md);` : ''}
  float r1=fract(iA.z*17.31), r2_=fract(iA.w*53.7), pn=vn(p*.16+3.), pn2=vn(p*.7);
  float H=(.42+.95*iA.w*iA.w)*(.62+.75*pn)*smoothstep(iA.z-.05,iA.z+.12,m.g*1.1)*step(.03,m.g)*e*${far ? '1.12' : '1.'};
  float t=P.y, side=P.x; vec2 w=wind(p); float a=r1*6.283; vec2 d=vec2(cos(a),sin(a));
  vec2 lean=w*1.05+d.yx*vec2(1.,-1.)*(.16+.42*r2_)+sin(uTime*(3.+r1*4.)+r2_*40.)*.035*d;
  vec2 bd=p-uBee.xz; float b2=dot(bd,bd), bf=exp(-b2*1.6)*(1.-smoothstep(H*.6,H+1.1,uBee.y-m.r)); lean+=bd/sqrt(b2+.02)*bf*(.75+.15*sin(uTime*31.+r1*20.));
  float l2=dot(lean,lean), yk=1.-.34*l2/(1.+.5*l2)*t;
  vec3 sd=vec3(d.x,0.,d.y), tan_=normalize(vec3(lean.x*2.*t,max(yk,.15),lean.y*2.*t));
  float wd=${W.toFixed(3)}*(.65+.7*r2_)*(1.-pow(t,2.2))*step(.02,H);
  P=vec3(p.x,m.r-.04,p.y)+vec3(lean.x*t*t,t*yk,lean.y*t*t)*H+sd*side*wd;
  vec3 n=normalize(cross(tan_,sd)); if(dot(n,uCam-P)<0.) n=-n; N=normalize(n+sd*side*.55+vec3(0.,.75,0.));
  vec3 tip=mix(vec3(.30,.40,.055),vec3(.52,.50,.12),smoothstep(.35,.8,pn2*.6+r2_*.4)); tip=mix(tip,vec3(.68,.55,.25),step(.93,r1)*.85);
  tip=mix(tip,vec3(.16,.33,.05),pn*.55);
  vTint=mix(vec3(.028,.055,.012),tip,pow(t,${far ? '.7' : '1.05'}))*(.8+.35*r2_);
}`;
function makeGrass(S, W, n, seg, inner, far) {
  const P = [], I = [], N = []; for (let i = 0; i <= seg; i++) { const t = i / seg; if (i < seg) { P.push(-1, t, 0, 1, t, 0); N.push(0, 1, 0, 0, 1, 0); } else { P.push(0, 1, 0); N.push(0, 1, 0); } }
  for (let i = 0; i < seg; i++) { const a = i * 2; if (i < seg - 1) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else I.push(a, a + 1, a + 2); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setIndex(I);
  const A = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) A[i] = R();
  const o = { key: 'grass' + S, vs: grassVS(S, W, inner, far), deform: 1, noFlip: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb=vTint;', translucent: 1.5 };
  const m = new THREE.Mesh(instGeo(b, { iA: A }, n), patch(new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide }), o));
  m.customDepthMaterial = depthMat(o); m.receiveShadow = true; m.frustumCulled = false; m.userData.max = n; scene.add(m); return m;
}
seed(11);
const grassNear = makeGrass(34, .026, 95000, 5, 0, false); grassNear.castShadow = true; shadowOnly(grassNear, true); grassNear.layers.set(1);
const grassFar = makeGrass(190, .10, 110000, 2, 15.5, true);
/* --- kwiaty --- */
const vegVS = /* glsl */`
attribute vec4 iA; attribute vec4 iB; varying vec3 vTint;
void deform(inout vec3 P, inout vec3 N){
  float h=P.y; vec2 w=wind(iA.xz); mat2 r=r2(iB.x); P.xz=r*P.xz; N.xz=r*N.xz; P*=iA.w;
  vec2 bd=iA.xz-uBee.xz; float bf=exp(-dot(bd,bd)*1.4)*(1.-smoothstep(.2,1.6,abs(uBee.y-iA.y-iA.w)));
  vec2 lean=w*.62+vec2(cos(iB.y*6.28),sin(iB.y*6.28))*.14+sin(uTime*(2.+iB.z*2.)+iB.y*30.)*.03+normalize(bd+.001)*bf*.28;
  P.xz+=lean*h*h*iA.w; P.y-=dot(lean,lean)*.35*h*iA.w; P+=iA.xyz; N=normalize(N+vec3(lean.x,0.,lean.y)*.3); vTint=vec3(.82+.36*iB.w);
}`;
const G1 = C('#3f6420'), G2 = C('#7c9a34');
const stem = (h, r = .008, lx = 0) => { const c = new THREE.QuadraticBezierCurve3(new V3(0, 0, 0), new V3(lx, h * .5, 0), new V3(0, h, 0)); return paint(new THREE.TubeGeometry(c, 6, r, 5), (v) => G1.clone().lerp(G2, v.y)); };
const leafG = (y, a, L, w) => paint(surf(5, 2, (u, v) => new V3((v - .5) * w * Math.sin(Math.PI * Math.pow(u, .7)) , y + Math.sin(u * 2.2) * L * .45 + Math.abs(v - .5) * w * .5, u * L)).rotateY(a), (v) => G1.clone().lerp(G2, .4));
const vegOpt = { key: 'veg', vs: vegVS, deform: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint;', translucent: 1.15 };
const vegMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, side: THREE.DoubleSide }), vegOpt), vegDepth = depthMat(vegOpt);
function scatter(geo, list) { // list: [x,z,scale,y?], dzielone na komórki, żeby kamera mogła je odrzucać
  const cells = {}; for (const q of list) (cells[Math.floor(q[0] / 34) + '_' + Math.floor(q[1] / 34)] ??= []).push(q);
  if (Object.keys(cells).length > 1) return Object.values(cells).map((l) => scatter(geo, l));
  const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4);
  list.forEach(([x, z, s, y], i) => { A.set([x, y ?? height(x, z) - .03, z, s], i * 4); B.set([R(6.28), R(), R(), R()], i * 4); });
  const m = new THREE.Mesh(instGeo(geo, { iA: A, iB: B }, n), vegMat); m.customDepthMaterial = vegDepth; m.castShadow = m.receiveShadow = true; const c = new V3(); list.forEach((q, i) => c.add(new V3(A[i * 4], A[i * 4 + 1] + 1, A[i * 4 + 2]))); c.divideScalar(n); m.geometry.boundingSphere = new THREE.Sphere(c, Math.max(...list.map((q, i) => c.distanceTo(new V3(A[i * 4], A[i * 4 + 1], A[i * 4 + 2]))) ) + 3); scene.add(m); return m;
}
seed(21);
{ // trzciny
  const reed = (() => { const l = []; for (let i = 0; i < 9; i++) { const a = R(6.28), r = R(.02, .12), h = R(.55, 1), bend = R(.05, .3); l.push(paint(surf(6, 1, (u, v) => new V3((v - .5) * .035 * (1 - u * u), u * h, r + bend * u * u)).rotateY(a), (p) => C('#3c5a1e').lerp(C('#b3b04c'), p.y))); } for (let i = 0; i < 2; i++) { const x = R(-.08, .08), z = R(-.08, .08), h = R(.85, 1.05); l.push(cyl(new V3(x, 0, z), new V3(x, h, z), .007, .005, 5, C('#8a9a48')), cyl(new V3(x, h - .22, z), new V3(x, h - .04, z), .02, .02, 7, C('#5a3014'))); } return merge(l); })();
  const L = []; for (let i = 0; i < 9000 && L.length < 900; i++) { const far = R() < .5, x = far ? R(-150, 150) : pick([-1, 1]) * R(15, 62), z = far ? R(-178, -120) : shoreZ(x) + R(-7, 2.5), h = height(x, z); if (h > -.75 && h < .3) L.push([x, z, R(2.4, 4.6), h - .1]); } scatter(reed, L);
}
{ // kamienie i konar na plaży
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = 1 + .22 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.7) + .10 * Math.sin(v.z * 7 + v.x * 5) + .04 * Math.sin(v.y * 19 + v.z * 13); p.setXYZ(i, v.x * k, v.y * k * .62, v.z * k); } g.computeVertexNormals(); const o = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .9 }), { key: 'rock', color: 'vec3 w=wPos(); float n=fbm(w.xz*2.+w.y*3.); diffuseColor.rgb=mix(vec3(.17,.15,.13),vec3(.46,.42,.37),n)*(.8+.4*vn(w.xy*21.)); float al=1.-smoothstep(.02,.28,w.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.07,.035),al*.8);', rough: 'roughnessFactor=mix(.9,.35,1.-smoothstep(.0,.3,wPos().y));' }), 46), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < 46; i++) { const c = [[-9, -1], [11, 1.5], [15, -3], [-17, 2]][i % 4], x = c[0] + R(-3, 3), z = c[1] + shoreZ(c[0]) + R(-2.4, 2.4), s = R() < .2 ? R(.5, 1.0) : R(.08, .34); o.setMatrixAt(i, M.compose(new V3(x, height(x, z) + s * .12, z), q.setFromEuler(e.set(R(-.2, .2), R(6.3), R(-.2, .2))), new V3(s, s, s * R(.7, 1.2)))); } o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o);
}
/* --- drzewa: gałęzie rekurencyjne + karty z liśćmi --- */
function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); seed(9);
  for (let i = 0; i < 40; i++) { const a = R(6.28), r = Math.sqrt(R()) * 92, L = R(26, 40), w = L * .36; x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(a + R(-1, 1)); const g = x.createLinearGradient(-L / 2, -w, L / 2, w), b = R(150, 255) | 0; g.addColorStop(0, `rgb(${b * .8 | 0},${b * .86 | 0},${b * .7 | 0})`); g.addColorStop(1, `rgb(${b},${b},${b * .85 | 0})`); x.fillStyle = g; x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, -w, L / 2, 0); x.quadraticCurveTo(0, w, -L / 2, 0); x.fill(); x.strokeStyle = 'rgba(90,110,60,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L / 2, 0); x.stroke(); x.restore(); }
  const d = x.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = d.data[i + 1] = 190; d.data[i + 2] = 150; } x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const trunkG = [], cards = [], treeSpots = [];
function tree(x, z, H, spread, y0 = height(x, z), dens = 1, hue = 0) {
  treeSpots.push([x, y0 + H * .7, z, spread]);
  const grow = (p, d, len, r, lv) => {
    const e = p.clone().addScaledVector(d, len), mid = p.clone().lerp(e, .5).add(new V3(R(-.06, .06) * len, 0, R(-.06, .06) * len));
    trunkG.push(cyl(p, mid, r, r * .84, lv ? 5 : 9), cyl(mid, e, r * .84, r * .66, lv ? 5 : 9));
    if (lv >= 2) { const n = Math.round(13 * dens); for (let i = 0; i < n; i++) { const o = new V3(R(-1, 1), R(-.7, .8), R(-1, 1)).multiplyScalar(H * .115), q = e.clone().lerp(p, R(.45)).add(o); cards.push([q, H * R(.085, .13), hue]); } return; }
    const n = lv ? 3 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.5, .5), up = R(.35, .8); const nd = new V3(Math.cos(a) * spread, up, Math.sin(a) * spread).addScaledVector(d, .5).normalize(); grow(p.clone().lerp(e, R(.72, 1)), nd, len * R(.58, .8), r * .55, lv + 1); }
    if (!lv) grow(e, new V3(R(-.1, .1), 1, R(-.1, .1)).normalize(), len * .7, r * .62, 1);
  };
  const c0 = cards.length; grow(new V3(x, y0 - .3, z), new V3(R(-.05, .05), 1, R(-.05, .05)).normalize(), H * .36, H * .026, 0);
  const cen = new V3(x, y0 + H * .62, z); for (let i = c0; i < cards.length; i++) cards[i][3] = cards[i][0].clone().sub(cen).normalize();
}
seed(303);
for (let i = 0; i < 30; i++) { const x = -150 + i * 10.4 + R(-4, 4), z = -172 + R(-14, 9); if (height(x, z) > .7) tree(x, z, R(13, 25), .95, undefined, .5, R()); }
for (const [x, z, h] of [[-31, 21, 17], [-44, 30, 22], [36, 24, 18], [50, 33, 23], [-60, 24, 19], [66, 25, 20], [-20, 44, 21], [22, 47, 20], [4, 58, 23]]) tree(x, z, h, 1, undefined, 1, R());
{
  const g = mergeGeometries(trunkG.map((q) => { q.deleteAttribute('uv'); return q; }));
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .95 }), { key: 'bark', color: `vec3 w=wPos(); float b=fbm(vec2(atan(w.x,w.z)*40.+w.x*3.,w.y*.8))*.7+.3*vn(w.xy*7.); diffuseColor.rgb=mix(vec3(.075,.05,.035),vec3(.30,.23,.165),b);` })); m.castShadow = m.receiveShadow = true; scene.add(m);
  const n = cards.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); cards.forEach(([p, s, h, nn], i) => { A.set([p.x, p.y, p.z, s], i * 4); B.set([nn.x, nn.y, nn.z, h * .5 + R(.5)], i * 4); });
  const o = { key: 'leaf', vs: `attribute vec4 iA; attribute vec4 iB; varying vec3 vTint;
  void deform(inout vec3 P, inout vec3 N){ float a=fract(iB.w*91.3)*6.283, b=fract(iB.w*37.7)*6.283; vec2 w=wind(iA.xz*.6); a+=w.x*.35; vec2 q=r2(b)*P.xy;
    vec3 t=vec3(cos(a),0.,sin(a)), u=normalize(vec3(-sin(a)*.6*sin(b*3.),1.,cos(a)*.6*sin(b*3.)));
    P=iA.xyz+(t*q.x+u*q.y)*iA.w*2.1; P.xz+=w*(.55+.3*sin(uTime*2.3+iB.w*40.)); P.y+=sin(uTime*3.1+iB.w*60.)*.05; N=normalize(iB.xyz+vec3(0.,.3,0.));
    float k=.55+.45*smoothstep(-.6,.7,iB.y); vTint=mix(vec3(.16,.27,.05),mix(vec3(.38,.42,.08),vec3(.55,.38,.07),smoothstep(.7,1.,iB.w)),fract(iB.w*7.7))*k; }`, deform: 1, noFlip: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint;', translucent: 1.25 };
  const mt = patch(new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: .42, side: THREE.DoubleSide, roughness: .6 }), o);
  const lm = new THREE.Mesh(instGeo(new THREE.PlaneGeometry(1, 1), { iA: A, iB: B }, n), mt); lm.customDepthMaterial = depthMat(o); lm.castShadow = lm.receiveShadow = true; lm.frustumCulled = false; scene.add(lm);
}

/* --- woda: staw i misa fontanny --- */
const waterMat = (deep, pond) => new THREE.ShaderMaterial({
  transparent: true, uniforms: { ...U, uDeep: { value: C(deep) } }, extensions: {},
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform float uTime; uniform vec3 uBee,uDeep; uniform vec4 uRip[12]; uniform sampler2D uRefl,uMap; uniform mat4 uReflM; varying vec3 vW; ${NOISE} ${SKY} ${SUNVIS}
  float wv(vec2 p){ float t=uTime; return vn(p*.55+t*vec2(.25,.18))*.5+vn(p*1.3-t*vec2(.33,-.2))*.28+vn(p*3.1+t*vec2(-.4,.5))*.12+vn(p*7.+t*.8)*.05; }
  void main(){ vec2 p=vW.xz; vec3 V=vW-cameraPosition; float D=length(V); V/=D; float lod=1./(1.+D*.02);
    float e=.05+D*.002, h=wv(p); vec2 g=vec2(wv(p+vec2(e,0.))-h,wv(p+vec2(0.,e))-h)/e*${pond ? '.085' : '.14'}*lod;
    for(int i=0;i<12;i++){ vec4 r=uRip[i]; float age=uTime-r.z; if(r.w>0.&&age>0.&&age<6.){ vec2 d=p-r.xy; float l=length(d)+.001, f=age*1.5; float x=l-f; float w=exp(-x*x*7.)*exp(-age*.75)*r.w/(1.+l*.5); g+=d/l*cos(x*15.)*w; } }
    ${pond ? `{ vec2 d=p-uBee.xz; float l=length(d)+.001; g+=d/l*sin(l*22.-uTime*26.)*exp(-l*1.7)*.30*exp(-max(uBee.y,0.)*2.2); }`
      : `{ vec2 q=p*2.2; for(int k=0;k<2;k++){ vec2 id=floor(q),f=fract(q)-.5; float a=fract(uTime*1.7+h21(id+float(k)*7.)*9.); float l=length(f)+.001; g+=f/l*sin((l-a*.5)*50.)*exp(-pow((l-a*.5)*14.,2.))*(1.-a)*.5; q=q*1.31+3.7; } }`}
    vec3 N=normalize(vec3(-g.x,1.,-g.y)); float F=.02+.98*pow(1.-max(dot(-V,N),0.),5.);
    vec4 rc=uReflM*vec4(vW+vec3(N.x,0.,N.z)*(.6+D*.04),1.); vec3 rf=texture2D(uRefl,rc.xy/rc.w).rgb;
    float sv=sunVis(vW); vec3 H=normalize(SUN-V); float sp=pow(max(dot(N,H),0.),900.)*70.+pow(max(dot(N,H),0.),110.)*1.6;
    float dep=${pond ? 'max(-texture2D(uMap,(p+256.)/512.).r,0.)' : '1.1'}; float ab=1.-exp(-dep*${pond ? '1.5' : '.55'});
    vec3 deep=uDeep*(.35+.65*sv)+vec3(.10,.16,.07)*sv*pow(max(dot(V,SUN),0.),2.)*.35;
    float a=clamp(ab+F,0.,1.); vec3 c=mix(deep*ab/max(ab,.001),rf,F)+vec3(1.,.8,.5)*sp*sv;
    ${pond ? 'a=max(a*smoothstep(0.,.10,dep),min(sp*sv,1.)*smoothstep(0.,.1,dep));' : ''}
    c=fogMix(c,V,D,cameraPosition.y); gl_FragColor=vec4(c,a); }`,
});
const pond = new THREE.Mesh(new THREE.PlaneGeometry(512, 330).rotateX(-Math.PI / 2).translate(0, 0, -95), waterMat('#17383a', true)); pond.layers.set(1); pond.renderOrder = 6; scene.add(pond);
{ // wzgórza na horyzoncie
  const S = []; for (const [r, h, k] of [[330, 34, 0], [430, 62, 2]]) S.push(surf(1, 120, (u, w) => { const a = -Math.PI + w * Math.PI * 2, n = .5 + .5 * Math.sin(a * 5 + k) * Math.sin(a * 11 + k * 2) + .18 * Math.sin(a * 31 + k); return new V3(Math.sin(a) * r, u ? -4 : h * (.35 + .65 * n), Math.cos(a) * r); })); const o = new THREE.Mesh(merge(S), patch(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), { key: 'hill', color: 'vec3 w=wPos(); diffuseColor.rgb=mix(vec3(.07,.10,.045),vec3(.13,.14,.07),fbm(w.xy*.05));' })); scene.add(o);
}

export { grassFar, grassNear, treeSpots };
