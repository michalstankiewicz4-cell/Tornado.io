// Rynek z kamienicami, brukiem, fontanną, drzewami, latarniami i ławkami — tło do upiększonych widoków zwierząt (wzory z pokazu „Gołąb
// miejski”, tu jako osobna część; bez ulicy, aut i przechodniów). Nieruchomy, więc cień całego rynku liczy się raz.
//   createSquare(renderer) → { group (środek — fontanna), sky, light(kind, dir, sun) — barwa nieba i cień rynku dla kierunku słońca,
//     far — „światło” z mapą cienia rynku dla smug i pyłu ({ shadow, color, intensity }), update(camera), dispose() }
// W środku liczy się w jednostkach 0,3 m (skala wzorów z pokazu); grupa ma skalę 0,3. Rynek ma 60 × 60 m; pas 20–25 m od środka jest pusty,
// bo tamtędy lata ptak (promień 22 m).
import * as THREE from '../../vendor/three/three.module.js';
import { NATURE, NOISE, WIND, hook, swap, deform, instanced } from '../render/nature/parts.js';
import { translucent } from '../render/translucency.js';

const U = 0.3, HALF = 100, V3 = THREE.Vector3, C = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t;
let _s = 1337; const seed = (n) => { _s = n >>> 0; };
const R = (a = 1, b) => { _s = (_s + 0x6D2B79F5) | 0; let t = Math.imul(_s ^ (_s >>> 15), 1 | _s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
const pick = (a) => a[Math.floor(R() * a.length)];

/* ---------- siatki ---------- */
function mergeGeometries(list) {
  const g = new THREE.BufferGeometry(), idx = list.every((q) => q.index); let n = 0; const I = [];
  for (const q of list) { if (idx) for (const i of q.index.array) I.push(i + n); n += q.attributes.position.count; }
  for (const k of Object.keys(list[0].attributes)) { const s = list[0].attributes[k].itemSize, a = new Float32Array(n * s); let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  if (idx) g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); return g;
}
function paint(g, fn) { const p = g.attributes.position, a = new Float32Array(p.count * 3), v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = typeof fn === 'function' ? fn(v) : fn; a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const clean = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; };
const merge = (l) => mergeGeometries(l.map(clean));
const box = (x, y, z, sx, sy, sz, c) => { const g = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z); return c ? paint(g, c) : g; };
function cyl(a, b, r0, r1, seg = 8, c) { const d = new V3().subVectors(b, a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1).translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); return c ? paint(g, c) : g; }
function surf(n, m, fn) { const P = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = fn(i / n, j / m); P.push(p.x, p.y, p.z); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

/* ---------- materiały: wzór liczony z miejsca na rynku (wPos — jednostki 0,3 m od fontanny) i cień rynku z jednej mapy ---------- */
const FAR = { uFar: { value: null }, uFarM: { value: new THREE.Matrix4() }, uFarOn: { value: 0 } };
const FARSUN = `uniform highp sampler2DShadow uFar; uniform mat4 uFarM; uniform float uFarOn; float farSun(){ if(uFarOn<.5) return 1.; vec4 s=uFarM*vec4(vWM,1.); if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.; float v=0.; for(int i=0;i<4;i++) v+=texture(uFar,vec3(s.xy+(vec2(i%2,i/2)-.5)*vec2(.00036),s.z-.0011)); return v*.25; }`;
let dirChunk = null;
function farChunk() { if (dirChunk) return dirChunk; const s = THREE.ShaderChunk.lights_fragment_begin, a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = s.indexOf('RE_Direct(', a); return (dirChunk = a < 0 || b < 0 ? s : s.slice(0, b) + 'directLight.color *= farSun();\n\t\t' + s.slice(b)); }
function patch(m, o) {
  if (o.translucent) translucent(m, { amount: 0.55, tint: [1.05, 1, 0.9] });
  return hook(m, 'rynek-' + o.key, (sh) => {
    Object.assign(sh.uniforms, NATURE, FAR);
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', `#include <common>\nvarying vec3 vWM,vWU;\n${NOISE}${WIND}\n${o.vs || ''}`), '#include <project_vertex>', `#include <project_vertex>\n { vec4 q=vec4(transformed,1.);\n #ifdef USE_INSTANCING\n q=instanceMatrix*q;\n #endif\n vWU=q.xyz; vWM=(modelMatrix*q).xyz; }`);
    if (o.deform) sh.vertexShader = swap(swap(sh.vertexShader, '#include <beginnormal_vertex>', 'vec3 dP=position; vec3 objectNormal=normal; deform(dP,objectNormal);'), '#include <begin_vertex>', 'vec3 transformed=dP;');
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vWM,vWU;\n${NOISE}${FARSUN}\nvec3 wPos(){ return vWU; }\n#define vFV (vViewPosition*3.333)\n${o.fs || ''}`);
    if (o.color) f = swap(f, '#include <color_fragment>', `#include <color_fragment>\n${o.color}`);
    if (o.rough) f = swap(f, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough}`);
    if (o.normal) f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal}`);
    sh.fragmentShader = swap(f, '#include <lights_fragment_begin>', farChunk());
  });
}
const groundFS = /* glsl */`
float gPud=0.; float gH(vec2 p){ return 0.; }
float cob(vec2 p){ float r=floor(p.y); p.x+=.5*mod(r,2.)+h21(vec2(r,3.))*.3; vec2 f=fract(p)-.5; float d=max(abs(f.x)*1.02,abs(f.y)*1.05)+dot(f,f)*.35; return 1.-smoothstep(.30,.60,d); }
float cobId(vec2 p){ float r=floor(p.y); p.x+=.5*mod(r,2.)+h21(vec2(r,3.))*.3; return h21(floor(p)); }
bool isSq(vec2 p){ return max(abs(p.x),abs(p.y))<96.; }
vec2 cobUV(vec2 p){ vec2 c=p; float r=length(c); if(isSq(p)&&r<46.){ float ring=floor(r/.40); float n=floor(6.283*max(ring,1.)*.40/.46); return vec2(atan(c.y,c.x)/6.2832*n,r/.40); } return p*vec2(1.25,1.6); }
`;

export function createSquare(renderer) {
  const group = new THREE.Group(); group.name = 'rynek'; group.scale.setScalar(U);
  const L_ = { box: [], frame: [], glass: [], balc: [], gera: [], awn: [], roof: [], far: [] }, signs = [], _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const solid = (m) => { m.userData.solid = true; group.add(m); return m; };

  /* ---------- kamienice ---------- */
  function at(o, x, y, z) { const c = Math.cos(o.r), s = Math.sin(o.r); return new V3(o.x + x * c + z * s, y, o.z - x * s + z * c); }
  const put = (k, o, x, y, z, sx, sy, sz, col, ry = 0, rz = 0) => L_[k].push([at(o, x, y, z), o.r + ry, sx, sy, sz, col, rz]);
  const TRIM = C('#e9e0cc'), G0 = 8.5, FH = 6.6;
  const WALLS = ['#d9a05b', '#c97b57', '#e3cfa0', '#a9b594', '#d8a79a', '#9fb0b8', '#e6dcc6', '#c9b27a', '#b5694c', '#dfc3a5'];
  const ROOFS = ['#8a3b26', '#7a3a2a', '#4b4f55', '#96492e', '#5b5a58'];
  function windowAt(o, x, y, z, w, h, col, rot = 0) {
    const lit = R() < .16 ? R(.5, 1) : 0; put('frame', o, x, y, z, w, h, 1, col, rot); put('glass', o, x, y, z, w, h, 1, new THREE.Color(lit, R(), R()), rot);
  }
  function building(x, z, r, w, d, floors, opt = {}) {
    const o = { x, z, r }, H = G0 + floors * FH, wall = C(opt.wall || pick(WALLS)), base = wall.clone().multiplyScalar(.62), tr = TRIM.clone().lerp(wall, R(.35));
    put('box', o, 0, H / 2, -d / 2, w, H, d, wall);
    put('box', o, 0, G0 / 2, .06, w + .12, G0, .5, base); put('box', o, 0, .55, .2, w + .2, 1.1, .7, C('#77705f'));
    put('box', o, 0, G0 + .1, .25, w + .3, .55, 1.0, tr); put('box', o, 0, G0 + .5, .15, w + .2, .3, .6, tr);
    for (const [dy, dz, h] of [[-.9, .25, .5], [-.35, .5, .6], [.2, .85, .5]]) put('box', o, 0, H + dy, dz - d / 2, w + .3 + dz * .4, h, d + dz * .8, tr);
    for (const s of [-1, 1]) for (let y = G0 + 1.4, i = 0; y < H - 2; y += 1.5, i++) put('box', o, s * (w / 2 - (i % 2 ? .55 : .8)), y, .1, i % 2 ? 1.1 : 1.6, 1.25, .4, tr);
    if (floors > 3) put('box', o, 0, G0 + FH * (floors - 1) - .2, .1, w, .35, .6, tr);
    const n = Math.max(2, Math.round((w - 2.4) / 4.3)), sp = (w - 3) / n, balcCol = R() < .75 ? (R() < .5 ? [0, n - 1] : [Math.floor(n / 2)]) : [];
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const wx = (i - (n - 1) / 2) * sp, wy = G0 + f * FH + 3.4, big = f < floors - 1; windowAt(o, wx, wy, .06, 2.2, big ? 4.2 : 3.4, tr);
      if (f === 0 || (f === 1 && opt.rich)) { put('box', o, wx, wy + 2.65, .3, 3.2, .35, .8, tr); put('box', o, wx, wy + 2.95, .25, 2.2, .3, .6, tr); }
      if (balcCol.includes(i) && f > 0 && f < floors - 1) { put('balc', o, wx, wy - 2.3, .1, sp * .86 / 4, 1, 1, C('#1d1f22')); if (R() < .8) put('gera', o, wx, wy - 1.05, 1.95, sp * .8 / 4, 1, 1, C('#ffffff')); }
      else if (R() < .22 && f < 4) put('gera', o, wx, wy - 2.2, .5, .52, .8, .8, C('#ffffff'));
    }
    const shops = Math.max(1, Math.round(w / 8)), sw = (w - 1.6) / shops, aw = pick([['#b3262a'], ['#1f5b46'], ['#d99a1f'], ['#28456e'], ['#7a2f4c']])[0];
    for (let i = 0; i < shops; i++) {
      const sx = (i - (shops - 1) / 2) * sw, dark = C(pick(['#2b1d16', '#1b2a24', '#1a2230', '#3a1a18']));
      put('box', o, sx, 3.9, .32, sw * .86, 6.6, .35, dark); put('glass', o, sx - sw * .12, 3.7, .56, sw * .52, 4.6, 1, new THREE.Color(R(.5, 1), R(), R())); put('glass', o, sx + sw * .27, 3.2, .56, sw * .2, 5.4, 1, new THREE.Color(R(.2, .7), R(), R()));
      if (opt.shops !== 0 && R() < .8) put('awn', o, sx, 7.0, .5, sw * .84, 1, 1, C(aw)); signs.push([at(o, sx, 7.75, .66), o.r, sw * .6]);
    }
    for (const s of opt.sides || []) { const m = Math.floor((d - 2) / 5); for (let f = 0; f < floors; f++) for (let i = 0; i < m; i++) { const lz = -d / 2 + (i - (m - 1) / 2) * 5; windowAt(o, s * (w / 2 + .06), G0 + f * FH + 3.4, lz, 2.2, 4.0, tr, s * Math.PI / 2); } put('box', o, s * (w / 2), G0 + .2, -d / 2, .8, .5, d, tr); }
    const rc = C(pick(ROOFS));
    if (opt.flat) { for (const [x0, z0, sx, sz] of [[0, -.3, w, .8], [0, -d + .3, w, .8], [-w / 2 + .3, -d / 2, .8, d], [w / 2 - .3, -d / 2, .8, d]]) { put('box', o, x0, H + 1.1, z0, sx, 1.5, sz, wall); put('box', o, x0, H + 1.95, z0, sx + .4, .3, sz + .4, tr); } put('box', o, 0, H + .3, -d / 2, w - 1, .3, d - 1, C('#b98d6a')); return H; }
    const rh = R(5, 7.5); put('roof', o, 0, H + .4, -d / 2, w + .6, rh, d + .8, rc);
    for (let i = 0; i < n; i++) if (i % 2 === (n > 3 ? 1 : 0)) { const wx = (i - (n - 1) / 2) * sp; put('box', o, wx, H + 2.6, -2.2, 2.4, 3.6, 3.6, tr); windowAt(o, wx, H + 2.5, -.36, 1.6, 2.4, tr); put('roof', o, wx, H + 4.3, -2.2, 3.0, 1.2, 4.2, rc); }
    for (let i = 0; i < 3; i++) { const cx = R(-w * .38, w * .38), cz = -d * R(.35, .7), ch = rh + R(1, 3); put('box', o, cx, H + ch / 2, cz, 1.5, ch, 2.2, C('#8d5a44')); put('box', o, cx, H + ch, cz, 1.8, .4, 2.5, C('#6d6560')); }
    return H;
  }
  seed(4242);
  // cztery pierzeje, na rogach uliczki
  for (const [r, sx, sz] of [[0, 0, -1], [Math.PI / 2, -1, 0], [Math.PI, 0, 1], [-Math.PI / 2, 1, 0]]) { const n = 8, w = (HALF * 2 - 24) / n; for (let i = 0; i < n; i++) { const t = -HALF + 12 + w * (i + 0.5); building(sx ? sx * HALF : t, sz ? sz * HALF : t, r, w, 22, 3 + (i * 5 + Math.round(r * 3 + 9)) % 3, { rich: 1, sides: i === 0 ? [r === 0 || r === -Math.PI / 2 ? -1 : 1] : i === n - 1 ? [r === 0 || r === -Math.PI / 2 ? 1 : -1] : [] }); } }
  // dachy dalszych domów
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + R(-.05, .05), r = HALF * 1.41 * R(1.18, 1.7), h = R(26, 44), w = R(18, 24), o = { x: Math.sin(a) * r * 1.1, z: Math.cos(a) * r * 1.1, r: pick([0, Math.PI / 2]) }; if (Math.max(Math.abs(o.x), Math.abs(o.z)) < HALF + 38) continue; put('box', o, 0, h / 2, 0, w, h, w, C(pick(WALLS)).multiplyScalar(R(.8, 1))); put('roof', o, 0, h, 0, w + .8, R(4, 8), w + .8, C(pick(ROOFS))); }
  { const o = { x: -60, z: -HALF - 90, r: 0 }, c = C('#cdb591'); let y = 0; for (const [w, h] of [[34, 40], [24, 26], [16, 30], [10, 14]]) { put('box', o, 0, y + h / 2, 0, w, h, w, c); y += h; put('box', o, 0, y, 0, w + 1.4, 1.2, w + 1.4, TRIM); } const g = solid(new THREE.Mesh(new THREE.ConeGeometry(4.5, 30, 8), new THREE.MeshStandardMaterial({ color: '#4f6f63', roughness: .5 }))); g.position.set(o.x, y + 15, o.z); }

  const plaster = patch(new THREE.MeshStandardMaterial({ roughness: .92 }), {
    key: 'plaster', color: `vec3 w=wPos(); vec2 q=vec2(w.x+w.z,w.y); float a=fbm(q*.35), b=vn(q*vec2(1.6,.12)+3.), c=fbm(q*5.);
    diffuseColor.rgb*=.80+.28*a; diffuseColor.rgb*=1.-.22*smoothstep(.55,.95,b)*smoothstep(0.,.5,a); diffuseColor.rgb*=.92+.14*c; diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.62,.58,.52),diffuseColor.rgb,smoothstep(-.5,3.8,w.y+a*2.));`,
  });
  const inst = (geo, mat, list, cast = true, recv = true, whole = false) => {
    if (!whole && list.length > 24) {   // komórki 64 × 64: osobne odrzucanie poza kadrem
      const cells = {}; for (const q of list) (cells[Math.floor(q[0].x / 64 + .5) + '_' + Math.floor(q[0].z / 64)] ??= []).push(q); return Object.values(cells).map((l) => inst(geo, mat, l, cast, recv, true));
    }
    const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([p, r, sx, sy, sz, c, rz], i) => { m.setMatrixAt(i, _m.compose(p, _q.setFromEuler(_e.set(0, r, rz || 0)), new V3(sx, sy, sz))); m.setColorAt(i, c); });
    m.castShadow = false; m.userData.solid = cast; m.computeBoundingSphere(); m.boundingSphere.radius += 2; group.add(m); return m;
  };
  const cityMeshes = () => {
    inst(new THREE.BoxGeometry(1, 1, 1), plaster, L_.box);
    const fr = merge([box(-.56, 0, .06, .14, 1.06, .34), box(.56, 0, .06, .14, 1.06, .34), box(0, .54, .1, 1.3, .1, .44), box(0, -.55, .16, 1.36, .07, .62), box(0, 0, .02, .05, 1, .12), box(0, .2, .02, 1, .025, .12), box(-.47, 0, .02, .05, 1, .12), box(.47, 0, .02, .05, 1, .12), box(0, .48, .02, 1, .03, .12), box(0, -.48, .02, 1, .03, .12), box(0, -.62, .06, .2, .08, .36), box(-.45, -.62, .06, .12, .08, .36), box(.45, -.62, .06, .12, .08, .36)]);
    inst(fr, new THREE.MeshStandardMaterial({ roughness: .75 }), L_.frame);
    const gl = patch(new THREE.MeshStandardMaterial({ roughness: .07, metalness: 1 }), {
      key: 'glass', color: `vec3 kk=vColor.rgb; vec3 w=wPos(); vec2 q=vec2(w.x+w.z,w.y); diffuseColor.rgb=mix(vec3(.07,.085,.10),vec3(.25,.29,.33),kk.g*kk.g);
      float cur=smoothstep(.35,.6,vn(vec2(q.x*2.6,kk.b*40.)))*step(.35,kk.b); totalEmissiveRadiance+=vec3(.10,.09,.075)*cur; totalEmissiveRadiance+=vec3(1.,.56,.22)*kk.r*(.18+.95*vn(q*vec2(1.7,1.1)+kk.g*20.)*vn(q*vec2(4.3,.9)+kk.b*30.)*1.6)*.95*mix(.55,1.,smoothstep(1.5,5.5,w.y));`,
      normal: `{ vec3 w=wPos(); normal=normalize(normal+.030*(vec3(vn(w.xy*.7+vColor.g*50.),vn(w.zy*.7+vColor.b*50.),vn(w.xz+w.y*.6))-.5)+(vColor.gbg-.5)*.035); }`,
    }); inst(new THREE.PlaneGeometry(1, 1).translate(0, 0, .03), gl, L_.glass, false);
    const bl = [box(0, 0, 1, 4, .28, 2.0), box(0, 1.5, 1.95, 4, .09, .09), box(-1.96, 1.5, 1, .08, .09, 1.95), box(1.96, 1.5, 1, .08, .09, 1.95), box(-1.5, -.45, .5, .25, .7, .9), box(1.5, -.45, .5, .25, .7, .9)];
    for (let i = 0; i <= 18; i++) bl.push(box(-1.96 + i * 3.92 / 18, .8, 1.95, .045, 1.4, .045)); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) bl.push(box(s * 1.96, .8, i * .24, .045, 1.4, .045));
    inst(merge(bl), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .4 }), L_.balc);
    seed(8); const ge = [box(0, 0, 0, 3.8, .5, .55, C('#8a5638'))]; for (let i = 0; i < 95; i++) { const f = R() < .5; ge.push(paint(new THREE.IcosahedronGeometry(f ? R(.09, .17) : R(.12, .24), 0).translate(R(-1.85, 1.85), R(.2, .85) - (R() < .3 ? .7 : 0), R(-.2, .55)), f ? C(pick(['#ff2b3a', '#ff5a8a', '#ff3b1e', '#ffd0e0'])) : C(pick(['#3f6b22', '#5b8a2e', '#2f5219'])))); }
    inst(merge(ge), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), L_.gera);
    const awG = surf(10, 24, (u, v) => { const x = v - .5; if (u <= .8) { const t = u / .8; return new V3(x, -Math.sin(t * 1.35) * 1.25 + .3 * (1 - t), t * 3.3); } return new V3(x, -Math.sin(1.35) * 1.25 - (u - .8) / .2 * (.42 + .12 * Math.cos(v * 24 * Math.PI)), 3.3); });
    inst(awG, patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 }), { key: 'awn', vs: 'varying vec3 vL; void deform(inout vec3 p,inout vec3 n){ vL=p; float k=smoothstep(2.6,3.3,p.z); p.z+=k*sin(uTime*2.6+p.x*9.)*.07; }', deform: 1, fs: 'varying vec3 vL;', color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.88,.78),step(.5,fract((vL.x+.5)*6.)));', translucent: .9 }), L_.awn);
    const rg = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) if (rp.getY(i) > .5) { rp.setX(i, rp.getX(i) * .74); rp.setZ(i, rp.getZ(i) * .5); } const rgn = rg.toNonIndexed(); rgn.computeVertexNormals();
    inst(rgn, patch(new THREE.MeshStandardMaterial({ roughness: .8 }), { key: 'roof', color: `vec3 w=wPos(); vec2 q=vec2(w.x+w.z,w.y*1.5)*1.5; float row=floor(q.y); vec2 t=vec2(fract(q.x+.5*mod(row,2.)),fract(q.y)); diffuseColor.rgb*=(.62+.55*t.y)*(.75+.5*h21(vec2(floor(q.x+.5*mod(row,2.)),row)))*(.8+.35*vn(w.xz*.4)); diffuseColor.rgb*=1.-.4*smoothstep(.42,.5,abs(t.x-.5));` }), L_.roof);
    // szyldy
    const words = ['KAWIARNIA', 'PIEKARNIA', 'KSIĘGARNIA', 'MIÓD I WOSK', 'KWIATY', 'ANTYKWARIAT', 'HERBATA', 'ZEGARMISTRZ'];
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); words.forEach((w, i) => { x.fillStyle = ['#1f3a30', '#3a1d18', '#1c2740', '#c98a14', '#4a1f38', '#2c2a26', '#214a4a', '#2d2036'][i]; x.fillRect(0, i * 64, 512, 64); x.strokeStyle = '#d9c48a'; x.lineWidth = 3; x.strokeRect(5, i * 64 + 5, 502, 54); x.fillStyle = '#f3e3b4'; x.font = '600 38px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w.split('').join('\u200a'), 256, i * 64 + 34); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const gs = signs.map(([p, r, w], i) => { const g = new THREE.PlaneGeometry(w, 1.05), k = (i * 5 + (i >> 2)) % 8, uv = g.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, 1 - (k + 1 - uv.getY(j)) / 8); return g.rotateY(r).translate(p.x, p.y, p.z); });
    const sm = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); group.add(sm);
  };
  cityMeshes();

  /* ---------- bruk ---------- */
  const groundMat = patch(new THREE.MeshStandardMaterial({ roughness: .95 }), {
    key: 'ground', fs: groundFS, color: `vec3 w=wPos(); vec2 p=w.xz; float D=length(vFV); float fade=1.-smoothstep(25.,75.,D);
    bool cobz=isSq(p); float n=fbm(p*.5), fine=vn(p*14.)*.5+vn(p*31.)*.5;
    vec3 col; float pm=smoothstep(.50,.60,fbm(p*vec2(.16,.09)+4.));
    if(cobz){ vec2 cu=cobUV(p); float k=mix(.72,cob(cu),fade); col=mix(vec3(.135,.118,.10),mix(vec3(.25,.225,.20),vec3(.42,.36,.30),mix(.5,cobId(cu),fade)),k)*(.75+.5*n); float r=length(p); col*=1.-.35*(1.-smoothstep(.0,.35,abs(mod(r,9.2)-4.6)-.3)); gPud=pm*(1.-k*.45); }
    else { col=mix(vec3(.055,.056,.06),vec3(.10,.098,.095),n)*(.75+.5*mix(.5,fine,fade)); float cr=smoothstep(.485,.5,abs(vn(p*.45)-.5)+.47); 
      gPud=pm; }
    col*=.80+.40*vn(p*46.)*mix(.6,1.,vn(p*9.)); col*=mix(1.,.55,smoothstep(.0,.8,pm+smoothstep(.4,.5,fbm(p*vec2(.16,.09)+4.))*.4)); diffuseColor.rgb=col;`,
    rough: 'roughnessFactor=mix(.9,.22,smoothstep(.2,.9,gPud));',
    normal: `{ vec3 w=wPos(); vec2 p=w.xz; float D=length(vFV); vec2 g=vec2(0.); float k=(1.-gPud)*(1.-smoothstep(14.,46.,D)); if(isSq(p)){ float e=.03,h=cob(cobUV(p)); g=vec2(cob(cobUV(p+vec2(e,0.)))-h,cob(cobUV(p+vec2(0.,e)))-h)/e*.060*k; } else { float e=.02,h=vn(p*14.); g=vec2(vn((p+vec2(e,0.))*14.)-h,vn((p+vec2(0.,e))*14.)-h)/e*.018*k; } normal=normalize(mat3(viewMatrix)*normalize(vec3(-g.x,1.,-g.y))); }`,
  });
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), groundMat); g.receiveShadow = true; g.name = 'bruk'; group.add(g); }

  /* ---------- latarnie, ławki, fontanna ---------- */
  const lamps = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; lamps.push([Math.cos(a) * 40, 0, Math.sin(a) * 40]); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) lamps.push([s * 92, 0, -72 + i * 36], [-72 + i * 36, 0, s * 92]);
  const iron = C('#1c211f'), l = []; const g = [new THREE.LatheGeometry([[.55, 0], [.5, .5], [.28, .8], [.2, 1.4], [.24, 1.6], [.13, 2], [.1, 8.2], [.2, 8.4], [.1, 8.6]].map(([a, b]) => new THREE.Vector2(a, b)), 10), box(0, 8.0, 0, 1.6, .1, .1), new THREE.CylinderGeometry(.62, .3, .25, 8).translate(0, 10.35, 0), new THREE.ConeGeometry(.6, .6, 8).translate(0, 10.75, 0), new THREE.CylinderGeometry(.24, .2, .2, 8).translate(0, 8.75, 0)];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; g.push(cyl(new V3(Math.cos(a) * .25, 8.8, Math.sin(a) * .25), new V3(Math.cos(a) * .5, 10.3, Math.sin(a) * .5), .035, .035, 4)); }
  const gl = lamps.map(([x, y, z]) => [new V3(x, y, z), 0, 1, 1, 1, C('#ffffff')]); inst(merge(g), new THREE.MeshStandardMaterial({ color: iron, roughness: .45, metalness: .6 }), gl);
  inst(new THREE.CylinderGeometry(.42, .2, 1.4, 8).translate(0, 9.5, 0), new THREE.MeshStandardMaterial({ color: '#4a3a22', emissive: '#ffb865', emissiveIntensity: 2.2, roughness: .2 }), gl, false, false);
  const wood = C('#8a5a30'), b = []; for (let i = 0; i < 4; i++) b.push(box(0, 1.5, -.5 + i * .33, 5, .12, .27, wood)); for (let i = 0; i < 3; i++) b.push(box(0, 2.1 + i * .42, -.75 - i * .1, 5, .3, .1, wood)); for (const s of [-2, 2]) b.push(box(s, .75, .4, .16, 1.5, .16, iron), box(s, 1.6, -.7, .16, 3.2, .16, iron));
  const bl = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; bl.push([new V3(Math.sin(a) * 34, 0, Math.cos(a) * 34), a + Math.PI, 1, 1, 1, C('#ffffff')]); } inst(merge(b), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), bl);
  const st = patch(new THREE.MeshStandardMaterial({ roughness: .62 }), { key: 'stone', color: 'vec3 w=wPos(); float n=fbm(w.xz*1.4+w.y*1.7), m=fbm(w.xy*5.+w.z); diffuseColor.rgb=mix(vec3(.42,.37,.31),vec3(.70,.63,.53),n*.7+m*.4); diffuseColor.rgb*=mix(.62,1.,smoothstep(.2,.65,vn(vec2(atan(w.x,w.z)*14.,w.y*.6))+.2));', rough: 'roughnessFactor=.45;' });
  const la = (a, s = 72) => new THREE.LatheGeometry(a.map(([r, y]) => new THREE.Vector2(r, y)), s);
  const parts = [la([[14.6, 0], [14.6, .4], [14.1, .5], [14.1, 1.5], [14.5, 1.7], [14.5, 2.1], [14.2, 2.25], [12.7, 2.25], [12.5, 2.05], [12.5, .3]], 96), la([[12.6, .15], [0, .15]], 48), la([[2.6, .2], [2.4, 1.6], [1.3, 2.2], [1.0, 3.6], [1.5, 4.4], [.9, 5.2], [1.6, 5.9]]), la([[1.2, 5.7], [3.4, 6.1], [5.0, 6.9], [5.4, 7.5], [5.2, 7.7], [4.8, 7.35], [0, 6.7]], 96), la([[1, 6.6], [.6, 7.6], [.8, 8.8], [.45, 9.6], [.9, 10.2]]), la([[.7, 10.1], [1.8, 10.4], [2.6, 11], [2.7, 11.35], [2.4, 11.2], [0, 10.9]], 64), la([[.35, 10.9], [.3, 11.9], [.55, 12.2], [.2, 12.6], [0, 12.65]], 24)];
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; parts.push(new THREE.SphereGeometry(.42, 12, 8).translate(Math.cos(a) * 13.4, 2.45, Math.sin(a) * 13.4)); }
  st.side = THREE.DoubleSide; solid(new THREE.Mesh(merge(parts), st));
  const water = patch(new THREE.MeshStandardMaterial({ color: '#1c5c60', roughness: .06, metalness: .1 }), { key: 'woda', normal: '{ vec2 p=vWU.xz; float t=uTime; vec2 e=vec2(.06,0.); float h=vn(p*1.3+t*vec2(.5,.36))+.5*vn(p*3.1-t*vec2(.8,-.9)), hx=vn((p+e)*1.3+t*vec2(.5,.36))+.5*vn((p+e)*3.1-t*vec2(.8,-.9)), hz=vn((p+e.yx)*1.3+t*vec2(.5,.36))+.5*vn((p+e.yx)*3.1-t*vec2(.8,-.9)); normal=normalize(mat3(viewMatrix)*normalize(vec3((h-hx)/.06*.14,1.,(h-hz)/.06*.14))); }', fs: 'uniform float uTime;' });
  for (const [r, y] of [[12.55, 1.55], [5, 7.48], [2.5, 11.22]]) { const w = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), water); w.position.y = y; group.add(w); }
  { // strugi: 16 łuków z obręczy i słup w środku
    const arc = (c, r0, r1, seg) => { const g = new THREE.TubeGeometry(c, seg, 1, 7), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = uv.getX(i), k = lerp(r0, r1, t), o = c.getPointAt(t); p.setXYZ(i, o.x + (p.getX(i) - o.x) * k, o.y + (p.getY(i) - o.y) * k, o.z + (p.getZ(i) - o.z) * k); } return g; }, A = [];
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832; A.push(arc(new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => { const t = i / 13 * 1.4, r = 13.4 - 5.9 * t; return new V3(Math.cos(a) * r, 2.75 + 14 * t - 10.5 * t * t, Math.sin(a) * r); })), .07, .24, 30)); }
    A.push(arc(new THREE.LineCurve3(new V3(0, 12.5, 0), new V3(.05, 18, 0)), .10, .34, 14));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: NATURE.uTime, uC: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; uniform float uTime; uniform vec3 uC; ${NOISE} void main(){ float s=vn(vec2(vU.y*9.,sqrt(vU.x+.03)*16.-uTime*5.)); gl_FragColor=vec4(uC*(.75+.5*s),smoothstep(.15,.8,s)*.75); }` }), me = new THREE.Mesh(mergeGeometries(A), m); me.userData.jets = 1; me.renderOrder = 3; group.add(me);
  }

  /* ---------- drzewa ---------- */
  function leafTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); seed(9);
    for (let i = 0; i < 40; i++) { const a = R(6.28), r = Math.sqrt(R()) * 92, L = R(26, 40), w = L * .36; x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(a + R(-1, 1)); const g = x.createLinearGradient(-L / 2, -w, L / 2, w), b = R(150, 255) | 0; g.addColorStop(0, `rgb(${b * .8 | 0},${b * .86 | 0},${b * .7 | 0})`); g.addColorStop(1, `rgb(${b},${b},${b * .85 | 0})`); x.fillStyle = g; x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, -w, L / 2, 0); x.quadraticCurveTo(0, w, -L / 2, 0); x.fill(); x.strokeStyle = 'rgba(90,110,60,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L / 2, 0); x.stroke(); x.restore(); }
    const d = x.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = d.data[i + 1] = 190; d.data[i + 2] = 150; } x.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const trunkG = [], cards = [];
  function tree(x, z, H, spread, dens = 1) {
    const grow = (p, d, len, r, lv) => {
      const e = p.clone().addScaledVector(d, len), mid = p.clone().lerp(e, .5).add(new V3(R(-.06, .06) * len, 0, R(-.06, .06) * len)); trunkG.push(cyl(p, mid, r, r * .84, lv ? 5 : 9), cyl(mid, e, r * .84, r * .66, lv ? 5 : 9));
      if (lv >= 2) { const n = Math.round(13 * dens); for (let i = 0; i < n; i++) { const o = new V3(R(-1, 1), R(-.7, .8), R(-1, 1)).multiplyScalar(H * .115); cards.push([e.clone().lerp(p, R(.45)).add(o), H * R(.085, .13)]); } return; }
      const n = lv ? 3 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.5, .5), nd = new V3(Math.cos(a) * spread, R(.35, .8), Math.sin(a) * spread).addScaledVector(d, .5).normalize(); grow(p.clone().lerp(e, R(.72, 1)), nd, len * R(.58, .8), r * .55, lv + 1); } if (!lv) grow(e, new V3(R(-.1, .1), 1, R(-.1, .1)).normalize(), len * .7, r * .62, 1);
    };
    const c0 = cards.length; grow(new V3(x, -.3, z), new V3(R(-.05, .05), 1, R(-.05, .05)).normalize(), H * .36, H * .026, 0); const cen = new V3(x, H * .62, z); for (let i = c0; i < cards.length; i++) cards[i][2] = cards[i][0].clone().sub(cen).normalize();
  }
  seed(303); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .2; tree(Math.cos(a) * 50, Math.sin(a) * 50, 17, .85); } for (const s of [-1, 1]) for (const t of [-58, -20, 24, 60]) { tree(s * 90, t, 14, .75, .8); tree(t, s * 90, 14, .75, .8); }
  {
    solid(new THREE.Mesh(mergeGeometries(trunkG.map((q) => { q.deleteAttribute('uv'); return q; })), patch(new THREE.MeshStandardMaterial({ roughness: .95 }), { key: 'pnie', color: 'vec3 w=wPos(); float b=fbm(vec2(atan(w.x,w.z)*40.+w.x*3.,w.y*.8))*.7+.3*vn(w.xy*7.); diffuseColor.rgb=mix(vec3(.075,.05,.035),vec3(.30,.23,.165),b);' })));
    const n = cards.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); cards.forEach(([p, s, nn], i) => { A.set([p.x, p.y, p.z, s], i * 4); B.set([nn.x, nn.y, nn.z, R()], i * 4); });
    const o = { key: 'rynek-liscie', noFlip: 1, vs: `attribute vec4 iA,iB; varying vec3 vTint; mat2 r2(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
    void deform(inout vec3 P, inout vec3 N){ float a=fract(iB.w*91.3)*6.283, b=fract(iB.w*37.7)*6.283; vec2 w=wind(iA.xz*.6); a+=w.x*.35; vec2 q=r2(b)*P.xy; vec3 t=vec3(cos(a),0.,sin(a)), u=normalize(vec3(-sin(a)*.6*sin(b*3.),1.,cos(a)*.6*sin(b*3.)));
      P=iA.xyz+(t*q.x+u*q.y)*iA.w*2.1; P.xz+=w*(.35+.2*sin(uTime*2.3+iB.w*40.)); N=normalize(iB.xyz+vec3(0.,.3,0.)); float k=.55+.45*smoothstep(-.6,.7,iB.y); vTint=mix(vec3(.16,.27,.05),mix(vec3(.38,.42,.08),vec3(.50,.40,.07),smoothstep(.7,1.,iB.w)),fract(iB.w*7.7))*k; }`, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint;' };
    const map = leafTexture(), g = instanced(new THREE.PlaneGeometry(1, 1), { iA: A, iB: B }, n), lm = solid(new THREE.Mesh(g, translucent(deform(new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, roughness: .6 }), o), { amount: .55, tint: [1.05, 1.15, .5] }))); lm.frustumCulled = false; lm.userData.bake = deform(new THREE.MeshDepthMaterial({ map, alphaTest: .42, side: THREE.DoubleSide }), o);
  }

  /* ---------- niebo ---------- */
  const SK = { uSun: { value: new V3(0, 1, 0) }, uZen: { value: C('#3f74b8') }, uMid: { value: C('#9dbfdc') }, uHor: { value: C('#e9dcc6') }, uGlow: { value: C('#ffd9a0') }, uCl: { value: C('#ffffff') }, uTime: NATURE.uTime, uI: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SK, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSun,uZen,uMid,uHor,uGlow,uCl; uniform float uTime,uI; ${NOISE} float den(vec2 p){ vec2 q=vec2(fbm(p*1.3),fbm(p*1.3+9.)); return smoothstep(.46,.78,fbm(p*2.+q*1.1)*.7+fbm(p*7.+q*2.)*.3); }
    void main(){ vec3 d=normalize(vD); float y=max(d.y,0.), g=max(dot(d,uSun),0.); vec3 c=mix(uHor,uMid,smoothstep(0.,.28,y)); c=mix(c,uZen,smoothstep(.15,.95,y)); c+=uGlow*(pow(g,5.)*.18+pow(g,40.)*.4+smoothstep(.9994,.9997,g)*18.); if(d.y>.02){ vec2 p=d.xz/(d.y+.16)*.6+uTime*vec2(.004,.002); float k=den(p)*smoothstep(.02,.22,d.y); float s=den(p+uSun.xz*.12); c=mix(c,uCl*mix(1.05,.62,s)+uGlow*pow(g,6.)*.4,k*.85); } gl_FragColor=vec4(c*uI,1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.name = 'niebo rynku';

  /* ---------- cień rynku: jedna mapa, liczona tylko po zmianie słońca ---------- */
  const S = 4096, dt = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
  const rt = new THREE.WebGLRenderTarget(S, S, { depthTexture: dt, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), cam = new THREE.OrthographicCamera(-46, 46, 46, -46, 1, 170), plain = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  const far = { shadow: { map: null, matrix: FAR.uFarM.value }, color: new THREE.Color(), intensity: 1 };
  function bake(dir) {
    group.updateMatrixWorld(true); const c = new V3().setFromMatrixPosition(group.matrixWorld); cam.position.copy(c).addScaledVector(dir, 85); cam.lookAt(c); cam.updateMatrixWorld(); const keep = [], par = group.parent, sc = new THREE.Scene(); sc.matrixWorldAutoUpdate = false;
    group.traverse((m) => { if (!m.isMesh) return; keep.push([m, m.material, m.visible]); if (m.userData.solid) m.material = m.userData.bake || plain; else m.visible = false; }); sc.add(group); FAR.uFar.value = null;
    const t = renderer.getRenderTarget(), sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(t); renderer.shadowMap.enabled = sm; for (const [m, a, v] of keep) { m.material = a; m.visible = v; } if (par) par.add(group); else sc.remove(group);
    FAR.uFarM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); FAR.uFar.value = dt; FAR.uFarOn.value = 1; far.shadow.map = { depthTexture: dt };
  }
  const LOOK = { day: { zen: '#3a6fb5', mid: '#9cc0de', hor: '#e6dfd0', glow: '#ffe0b0', cl: '#ffffff', i: 1 }, dusk: { zen: '#26365e', mid: '#8d7f98', hor: '#e79a62', glow: '#ff9a50', cl: '#e8b79a', i: .75 } };
  return {
    group, sky, far,
    light(kind, dir, sun) { const L = LOOK[kind] || LOOK.day; SK.uSun.value.copy(dir).normalize(); for (const [k, v] of [['uZen', L.zen], ['uMid', L.mid], ['uHor', L.hor], ['uGlow', L.glow], ['uCl', L.cl]]) SK[k].value.set(v); SK.uI.value = L.i; far.color.copy(sun.color); far.intensity = sun.intensity; group.traverse((m) => { if (m.userData.jets) m.material.uniforms.uC.value.copy(sun.color).multiplyScalar(.35 * L.i).addScalar(.45 * L.i); }); bake(SK.uSun.value); },
    fog: () => SK.uHor.value.clone().lerp(SK.uMid.value, .45).multiplyScalar(SK.uI.value * .9),
    dispose() { group.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); sky.geometry.dispose(); sky.material.dispose(); rt.dispose(); },
  };
}
