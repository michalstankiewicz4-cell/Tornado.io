import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, R, V3, clamp, cyl, depthMat, height, instGeo, merge, paint, patch, scene, seed, shadowOnly, sst, surf } from './core.js';

/* ============================================================
   2. ŁĄKA: teren, trawa, kwiaty, odległy las. Wszystko reaguje na porę roku.
   uLf: rozwój liści, przebarwienie, opadanie, śnieg na gałęziach
   uGs: zeschnięcie trawy, śnieg, kwiaty, promień wolny od trawy
   ============================================================ */

{
  const g = new THREE.PlaneGeometry(520, 520, 260, 260).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    key: 'terr', color: `vec3 w=wPos(); vec2 q=w.xz; float D=length(vFV); float nr=1.-smoothstep(2.,14.,D); float n=fbm(q*.9), f1=fbm(q*7.), f2=mix(.5,vn(q*46.)*.6+vn(q*110.)*.4,nr); float rt=length(q);
    vec3 soil=mix(vec3(.060,.040,.024),vec3(.17,.12,.075),clamp(f1*.75+f2*.45,0.,1.)), moss=mix(vec3(.045,.080,.016),vec3(.15,.19,.040),clamp(n*.5+f2*.6,0.,1.));
    float bare=1.-smoothstep(uGs.w*.35,uGs.w*1.7,rt+(n-.5)*uGs.w*1.2); float mo=mix(1.,smoothstep(.42,.62,fbm(q*2.3+4.)),bare); moss=mix(moss,vec3(.24,.18,.085)*(.6+.6*f2),uGs.x*.55); vec3 c=mix(soil,moss,mo*.85); vec3 mead=mix(vec3(.17,.245,.045),vec3(.27,.29,.075),n)*(.85+.3*fbm(q*.13)); mead=mix(mead,vec3(.34,.27,.125),uGs.x*.75); c=mix(c,mead,smoothstep(14.,60.,D)*.92);
    float cr=uTr.x*1.12; float lit=(1.-smoothstep(cr*.55,cr*1.1,rt+n*cr*.25))*smoothstep(2.,20.,uTr.x); c=mix(c,mix(vec3(.17,.085,.030),vec3(.36,.20,.065),f2)*(.7+.5*n),lit*(.30+.55*uLf.w));
    c*=mix(1.,.55+.9*f2,nr*.6); float sn=smoothstep(.10,.55,uGs.y*1.25-.35*n-.1*f1); c=mix(c,vec3(.80,.85,.93)*(.9+.12*f2),sn); diffuseColor.rgb=c;`,
    normal: `{ vec3 w=wPos(); float D=length(vFV); float k=(1.-smoothstep(3.,16.,D))*(1.-.6*uGs.y); vec2 q=w.xz; float e=.006; float h=fbm(q*7.)*.10+vn(q*46.)*.012; vec2 g=vec2(fbm((q+vec2(e*4.,0.))*7.)*.10+vn((q+vec2(e,0.))*46.)*.012-h,fbm((q+vec2(0.,e*4.))*7.)*.10+vn((q+vec2(0.,e))*46.)*.012-h)/(e*4.)*k; normal=normalize(mat3(viewMatrix)*normalize(vec3(-g.x,1.,-g.y))*.75+normal*.45); }`,
  })); m.receiveShadow = true; scene.add(m);
}

/* --- trawa: źdźbła zawijane wokół kamery, wysokość z mapy terenu --- */
const grassVS = (S, W, inner, far) => /* glsl */`
attribute vec4 iA; uniform vec2 uGC,uGN; varying vec3 vTint;
void deform(inout vec3 P, inout vec3 N){
  vec2 gc=${far ? 'uGC' : 'uGN'}; float S=${S.toFixed(1)}; vec2 p=gc+mod(iA.xy*S-gc,S)-.5*S; vec4 m=wmap(p); vec2 q=abs(p-gc), qn=abs(p-uGN); float md=max(q.x,q.y), mn=max(qn.x,qn.y);
  float e=1.-smoothstep(.40*S,.5*S,md); ${inner ? `e*=smoothstep(${(inner * .78).toFixed(1)},${inner.toFixed(1)},mn);` : ''}
  float r1=fract(iA.z*17.31), r2_=fract(iA.w*53.7), pn=vn(p*.16+3.), pn2=vn(p*.7);
  float H=(.42+.95*iA.w*iA.w)*(.62+.75*pn)*smoothstep(iA.z-.05,iA.z+.12,m.g*1.1)*e*${far ? '1.12' : '1.'};
  float rt=length(p), cr=uTr.x*1.05; H*=smoothstep(uGs.w*.75,uGs.w*2.1,rt+pn*uGs.w*.5)*(1.-.40*uGs.x*smoothstep(0.,1.,uGs.y+.6))*(1.-uGs.y*.35); H*=1.-.45*smoothstep(12.,34.,uTr.x)*(1.-smoothstep(cr*.35,cr*.95,rt))*step(.2+.3*r1,1.); H*=1.-smoothstep(12.,34.,uTr.x)*(1.-smoothstep(cr*.2,cr*.9,rt))*step(r2_,.45); float t=P.y, side=P.x; vec2 w=wind(p); float a=r1*6.283; vec2 d=vec2(cos(a),sin(a));
  vec2 lean=w*1.05+d.yx*vec2(1.,-1.)*(.16+.42*r2_)+sin(uTime*(3.+r1*4.)+r2_*40.)*.035*d;
  vec2 bd=p-uBee.xz; float b2=dot(bd,bd), bf=exp(-b2*1.6)*(1.-smoothstep(H*.6,H+1.1,uBee.y-m.r)); lean+=bd/sqrt(b2+.02)*bf*(.75+.15*sin(uTime*31.+r1*20.));
  float l2=dot(lean,lean), yk=1.-.34*l2/(1.+.5*l2)*t;
  vec3 sd=vec3(d.x,0.,d.y), tan_=normalize(vec3(lean.x*2.*t,max(yk,.15),lean.y*2.*t));
  float wd=${W.toFixed(3)}*(.65+.7*r2_)*(1.-pow(t,2.2))*step(.02,H);
  P=vec3(p.x,m.r-.04,p.y)+vec3(lean.x*t*t,t*yk,lean.y*t*t)*H+sd*side*wd;
  vec3 n=normalize(cross(tan_,sd)); if(dot(n,uCam-P)<0.) n=-n; N=normalize(n+sd*side*.55+vec3(0.,.75,0.));
  vec3 tip=mix(vec3(.30,.40,.055),vec3(.52,.50,.12),smoothstep(.35,.8,pn2*.6+r2_*.4)); tip=mix(tip,vec3(.68,.55,.25),step(.93,r1)*.85);
  tip=mix(tip,vec3(.16,.33,.05),pn*.55); tip=mix(tip,vec3(.56,.44,.20)*(.75+.4*r1),uGs.x*(.45+.45*r2_));
  vTint=mix(vec3(.028,.055,.012),tip,pow(t,${far ? '.7' : '1.05'}))*(.8+.35*r2_); vTint=mix(vTint,vec3(.80,.85,.94),uGs.y*smoothstep(.05,.85,t+.25*r1));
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
  float h=P.y; vec2 w=wind(iA.xz); mat2 r=r2(iB.x); P.xz=r*P.xz; N.xz=r*N.xz; P*=iA.w*uGs.z;
  vec2 bd=iA.xz-uBee.xz; float bf=exp(-dot(bd,bd)*1.4)*(1.-smoothstep(.2,1.6,abs(uBee.y-iA.y-iA.w)));
  vec2 lean=w*.62+vec2(cos(iB.y*6.28),sin(iB.y*6.28))*.14+sin(uTime*(2.+iB.z*2.)+iB.y*30.)*.03+normalize(bd+.001)*bf*.28;
  P.xz+=lean*h*h*iA.w; P.y-=dot(lean,lean)*.35*h*iA.w; P+=iA.xyz; N=normalize(N+vec3(lean.x,0.,lean.y)*.3); vTint=vec3(.82+.36*iB.w);
}`;
const G1 = C('#3f6420'), G2 = C('#7c9a34');
const stem = (h, r = .008, lx = 0) => { const c = new THREE.QuadraticBezierCurve3(new V3(0, 0, 0), new V3(lx, h * .5, 0), new V3(0, h, 0)); return paint(new THREE.TubeGeometry(c, 6, r, 5), (v) => G1.clone().lerp(G2, v.y)); };
const leafG = (y, a, L, w) => paint(surf(5, 2, (u, v) => new V3((v - .5) * w * Math.sin(Math.PI * Math.pow(u, .7)) , y + Math.sin(u * 2.2) * L * .45 + Math.abs(v - .5) * w * .5, u * L)).rotateY(a), (v) => G1.clone().lerp(G2, .4));
function petals(n, r0, L, w, y, lift, droop, col, twist = 0, notch = 0, seg = 4) {
  const l = []; for (let i = 0; i < n; i++) {
    const g = surf(seg, 2, (u, v) => { const x = (v - .5) * w * Math.pow(Math.sin(Math.PI * (.12 + .86 * Math.pow(u, .75))), .8); return new V3(x, y + lift * u * L - droop * u * u * L + Math.abs(v - .5) * w * -.12 - (notch && v === .5 && u === 1 ? .0 : 0), r0 + u * L * (1 - (v === .5 ? 0 : notch * (u === 1 ? 1 : 0)))); });
    const t = i / n; l.push(paint(g.rotateY(t * Math.PI * 2 + twist + R(-.06, .06)), (p) => { const k = clamp((Math.hypot(p.x, p.z) - r0) / L); return typeof col === 'function' ? col(k) : col; }));
  } return l;
}
const dome = (r, h, y, c0, c1, seg = 10) => paint(new THREE.SphereGeometry(1, seg, 6, 0, 6.3, 0, 1.6).scale(r, h, r).translate(0, y, 0), (v) => c0.clone().lerp(c1, clamp(Math.hypot(v.x, v.z) / r)));
seed(5);
const FL = {
  daisy: merge([stem(1), leafG(.15, 1, .2, .05), leafG(.3, 3.4, .16, .04), ...petals(15, .035, .115, .042, 1, .12, .25, (k) => C('#ffffff').lerp(C('#e8ecd8'), 1 - k)), dome(.045, .03, .998, C('#ffcf1a'), C('#e08a00'))]),
  poppy: merge([stem(1, .007, .05), leafG(.12, 2, .28, .07), leafG(.2, 5, .22, .06), ...petals(4, .0, .165, .21, .985, .72, .18, (k) => C('#3a0505').lerp(C('#ff2a0c'), sst(.05, .4, k)), 0, .06, 5), ...petals(4, .0, .15, .2, .98, .95, .1, (k) => C('#3a0505').lerp(C('#f01c08'), sst(.05, .4, k)), .78, .06, 5), dome(.026, .045, .995, C('#1c2410'), C('#0b0b0b'), 7)]),
  corn: merge([stem(1), leafG(.3, 0, .24, .025), leafG(.5, 2.6, .2, .022), ...petals(11, .02, .095, .05, 1, .55, .3, (k) => C('#3b2a9c').lerp(C('#3f6bff'), k), 0, .3), ...petals(8, .0, .05, .03, 1.01, .9, 0, C('#5a34c8'), .3), dome(.028, .05, .975, C('#4b5a2a'), C('#33421c'), 7)]),
  cone: merge([stem(1, .010), leafG(.2, .6, .26, .08), leafG(.42, 3.9, .2, .06), ...petals(15, .045, .15, .05, .99, -.05, .55, (k) => C('#c2417f').lerp(C('#f58ac0'), k)), dome(.058, .062, .985, C('#ff9a2a'), C('#7a2a0c'))]),
  butter: merge([stem(.9, .006), leafG(.2, 1, .2, .07), ...petals(5, .0, .075, .075, .9, .65, .1, (k) => C('#ffb400').lerp(C('#ffe81f'), k)), dome(.018, .02, .905, C('#d8b400'), C('#a88a00'), 6)]),
  lupin: (() => { const l = [stem(1, .010), leafG(.12, 0, .3, .07), leafG(.14, 2, .3, .07), leafG(.16, 4, .28, .07)]; for (let i = 0; i < 46; i++) { const t = i / 46, a = i * 2.4, r = .055 * (1 - t * .75); l.push(paint(new THREE.IcosahedronGeometry(.022 * (1.1 - t * .6), 0).scale(1, 1.3, 1).translate(Math.cos(a) * r, .48 + t * .55, Math.sin(a) * r), C('#5b3fd0').lerp(C('#c79bff'), R()))); } return merge(l); })(),
};
const vegOpt = { key: 'veg', vs: vegVS, deform: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint;', translucent: 1.15 };
const vegMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, side: THREE.DoubleSide }), vegOpt), vegDepth = depthMat(vegOpt);
const flowerMeshes = [];
function scatter(geo, list) { // list: [x,z,scale,y?], dzielone na komórki, żeby kamera mogła je odrzucać
  const cells = {}; for (const q of list) (cells[Math.floor(q[0] / 34) + '_' + Math.floor(q[1] / 34)] ??= []).push(q);
  if (Object.keys(cells).length > 1) return Object.values(cells).map((l) => scatter(geo, l));
  const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4);
  list.forEach(([x, z, s, y], i) => { A.set([x, y ?? height(x, z) - .03, z, s], i * 4); B.set([R(6.28), R(), R(), R()], i * 4); });
  const m = new THREE.Mesh(instGeo(geo, { iA: A, iB: B }, n), vegMat); m.customDepthMaterial = vegDepth; m.castShadow = m.receiveShadow = true; const c = new V3(); list.forEach((q, i) => c.add(new V3(A[i * 4], A[i * 4 + 1] + 1, A[i * 4 + 2]))); c.divideScalar(n); m.geometry.boundingSphere = new THREE.Sphere(c, Math.max(...list.map((q, i) => c.distanceTo(new V3(A[i * 4], A[i * 4 + 1], A[i * 4 + 2]))) ) + 3); scene.add(m); return m;
}
seed(77);
{
  const conf = { daisy: [.9, 1.5, 520], corn: [1.1, 1.8, 260], butter: [.9, 1.5, 520], poppy: [1.1, 1.8, 260], lupin: [1.2, 2.0, 150] };
  for (const k in conf) { const [a, b, n] = conf[k], L = []; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { if (i % 8 === 0) { const an = R(6.28), r = R() < .6 ? R(9, 34) : R(34, 95); cx = Math.cos(an) * r; cz = Math.sin(an) * r; } const x = cx + (R() + R() - 1) * 6, z = cz + (R() + R() - 1) * 6; if (Math.hypot(x, z) > 7) L.push([x, z, R(a, b)]); } scatter(FL[k], L); }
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
    trunkG.push(cyl(p, mid, r, r * .84, lv ? 4 : 7), cyl(mid, e, r * .84, r * .66, lv ? 4 : 7));
    if (lv >= 2) { const n = Math.round(13 * dens); for (let i = 0; i < n; i++) { const o = new V3(R(-1, 1), R(-.7, .8), R(-1, 1)).multiplyScalar(H * .115), q = e.clone().lerp(p, R(.45)).add(o); cards.push([q, H * R(.085, .13), hue]); } return; }
    const n = lv ? 3 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.5, .5), up = R(.35, .8); const nd = new V3(Math.cos(a) * spread, up, Math.sin(a) * spread).addScaledVector(d, .5).normalize(); grow(p.clone().lerp(e, R(.72, 1)), nd, len * R(.58, .8), r * .55, lv + 1); }
    if (!lv) grow(e, new V3(R(-.1, .1), 1, R(-.1, .1)).normalize(), len * .7, r * .62, 1);
  };
  const c0 = cards.length; grow(new V3(x, y0 - .3, z), new V3(R(-.05, .05), 1, R(-.05, .05)).normalize(), H * .36, H * .026, 0);
  const cen = new V3(x, y0 + H * .62, z); for (let i = c0; i < cards.length; i++) cards[i][3] = cards[i][0].clone().sub(cen).normalize();
}
seed(303);
for (let i = 0; i < 74; i++) { const a = i / 74 * 6.283 + R(-.04, .04), near = i % 5 === 0, r = near ? R(172, 186) : R(196, 240); if (Math.sin(a * 3 + 2.1) > .72 && !near) continue; tree(Math.cos(a) * r, Math.sin(a) * r, R(34, 54), R(.8, 1), undefined, .62, R()); }
{
  const g = mergeGeometries(trunkG.map((q) => { q.deleteAttribute('uv'); return q; }));
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .95 }), { key: 'bark', color: `vec3 w=wPos(); float b=fbm(vec2(atan(w.x,w.z)*40.+w.x*3.,w.y*.8))*.7+.3*vn(w.xy*7.); diffuseColor.rgb=mix(vec3(.075,.05,.035),vec3(.30,.23,.165),b);` })); m.castShadow = m.receiveShadow = true; scene.add(m);
  const n = cards.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); cards.forEach(([p, s, h, nn], i) => { A.set([p.x, p.y, p.z, s], i * 4); B.set([nn.x, nn.y, nn.z, h * .5 + R(.5)], i * 4); });
  const o = { key: 'fleaf', vs: `attribute vec4 iA; attribute vec4 iB; varying vec3 vTint;
  void deform(inout vec3 P, inout vec3 N){ float a=fract(iB.w*91.3)*6.283, b=fract(iB.w*37.7)*6.283; vec2 w=wind(iA.xz*.6); a+=w.x*.35; vec2 q=r2(b)*P.xy;
    vec3 t=vec3(cos(a),0.,sin(a)), u=normalize(vec3(-sin(a)*.6*sin(b*3.),1.,cos(a)*.6*sin(b*3.)));
    float h_=fract(iB.w*53.1); float out_=smoothstep(h_*.4,h_*.4+.5,uLf.x)*(1.-smoothstep(h_*.8,h_*.8+.18,uLf.z)); P=iA.xyz+(t*q.x+u*q.y)*iA.w*2.1*out_; P.xz+=w*(.55+.3*sin(uTime*2.3+iB.w*40.)); P.y+=sin(uTime*3.1+iB.w*60.)*.05; N=normalize(iB.xyz+vec3(0.,.3,0.));
    float k=.55+.45*smoothstep(-.6,.7,iB.y); vTint=mix(vec3(.16,.27,.05),mix(vec3(.38,.42,.08),vec3(.55,.38,.07),smoothstep(.7,1.,iB.w)),fract(iB.w*7.7))*k; vTint=mix(vTint,mix(vec3(.80,.52,.10),vec3(.55,.20,.05),fract(iB.w*17.3))*k,smoothstep(h_*.5,h_*.5+.5,uLf.y)); vTint=mix(vTint*vec3(1.25,1.25,.9),vTint,smoothstep(.6,1.,uLf.x)); }`, deform: 1, noFlip: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint;', translucent: 1.25 };
  const mt = patch(new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: .42, side: THREE.DoubleSide, roughness: .6 }), o);
  const lm = new THREE.Mesh(instGeo(new THREE.PlaneGeometry(1, 1), { iA: A, iB: B }, n), mt); lm.customDepthMaterial = depthMat(o); lm.castShadow = lm.receiveShadow = true; lm.frustumCulled = false; scene.add(lm);
}

export { grassFar, grassNear };
