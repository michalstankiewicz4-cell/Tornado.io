import { SCIEZKA, CZCIONKA } from '../dane/film.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ============================================================
   1. RDZEŃ: matematyka, światło, materiały
   ============================================================ */
const V3 = THREE.Vector3, C = (h) => new THREE.Color(h), v = (x, y, z) => new V3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const back = (x, k = 1.4) => { x = clamp(x); const y = x - 1; return 1 + (k + 1) * y * y * y + k * y * y; }; // dojazd z lekkim przestrzeleniem
let _s = 1; const seed = (n) => { _s = n >>> 0; };
const R = (a = 1, b) => { _s = (_s + 0x6D2B79F5) | 0; let t = Math.imul(_s ^ (_s >>> 15), 1 | _s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
const pick = (a) => a[Math.floor(R() * a.length)];
const TR = SCIEZKA, FONT = CZCIONKA, EV = TR.ev, DUR = TR.dur;
const LN = Object.fromEntries(TR.lines.map((l) => [l.id, l])), S = (i, k = 0) => lerp(LN[i].t, LN[i].e, k), E = (i) => LN[i].e;

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .08, 260);
const BALL = v(0, 6.1, .2);
const U = { uTime: { value: 0 }, uDisco: { value: 0 }, uBall: { value: BALL }, uRes: { value: new THREE.Vector2(1, 1) }, uBeat: { value: 0 } };

const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
`;
const SC = THREE.ShaderChunk;
{ // miękkie cienie, które rozmywają się z odległością od obiektu (PCSS)
  const s = SC.shadowmap_pars_fragment, a = s.indexOf('\tfloat getShadow('), b = s.indexOf('return mix( 1.0, shadow, shadowIntensity );', a), e = s.indexOf('}', b) + 1;
  SC.shadowmap_pars_fragment = `uniform float uDisco,uTime,uBeat; uniform vec3 uBall;\n` + s.slice(0, a) + /* glsl */`
  float linS(float d){ return 240./(60.-d*56.); }
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ){
    vec3 p=shadowCoord.xyz/shadowCoord.w; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.||shadowCoord.w<0.) return 1.; float z=p.z+shadowBias;
    float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; vec2 tx=1./shadowMapSize; float bs=0.,bn=0.;
    for(int i=0;i<10;i++){ float r=sqrt((float(i)+.5)/10.)*shadowRadius*9.; an+=2.39996; float d=unpackRGBAToDepth(texture2D(shadowMap,p.xy+vec2(cos(an),sin(an))*r*tx)); if(d<z){ bs+=d; bn+=1.; } }
    if(bn<.5) return 1.; float zl=linS(z), bl=linS(bs/bn); float pen=clamp((zl-bl)/bl*shadowRadius*95.,1.4,shadowRadius*9.); float s=0.;
    for(int i=0;i<22;i++){ float r=sqrt((float(i)+.5)/22.)*pen; an+=2.39996; s+=step(z,unpackRGBAToDepth(texture2D(shadowMap,p.xy+vec2(cos(an),sin(an))*r*tx))); } return mix(1.,s/22.,shadowIntensity); }
  ` + s.slice(e);
  // plamki z kuli dyskotekowej liczone wprost w świetle każdego materiału
  SC.lights_fragment_begin += /* glsl */`
  if(uDisco>.001){ vec3 dw=cameraPosition-vViewPosition*mat3(viewMatrix); vec3 dd=dw-uBall; float dl=length(dd); dd/=dl; float ca=cos(uTime*.55),sa=sin(uTime*.55); vec3 q=vec3(ca*dd.x+sa*dd.z,dd.y,-sa*dd.x+ca*dd.z);
    float la=asin(clamp(q.y,-1.,1.))*7.5; float ring=floor(la); float n=max(3.,floor(46.*cos((ring+.5)/7.5))); vec2 c=vec2(atan(q.z,q.x)/6.28318*n,la); vec2 f=fract(c)-.5; float id=fract(sin(dot(floor(c),vec2(12.99,78.23)))*43758.5);
    float dot_=smoothstep(.34,.20,length(f*vec2(1.,1.15)))*step(.30,id); vec3 dc=.55+.45*cos(6.283*(id*3.+vec3(0.,.33,.67))); float nl=max(dot(geometryNormal,normalize((viewMatrix*vec4(-dd,0.)).xyz)),0.);
    reflectedLight.directDiffuse+=uDisco*dot_*dc*nl*diffuseColor.rgb*(1.3+1.1*uBeat); }`;
}
/* fabryka materiałów: standardowe PBR z wstrzykiwanym GLSL */
let _mk = 0;
function mk(p = {}, o = {}) {
  const m = new (o.phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(p), key = o.key || 'm' + (o.vs || o.color || o.normal || o.out || o.rough ? ++_mk : 'plain');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vL; uniform float uTime;\n${NOISE}\n${o.vs || ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvL=position;\n${o.deform || ''}`);
    let f = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nvarying vec3 vL;\n${NOISE}\nvec3 wPos(){ return cameraPosition-vViewPosition*mat3(viewMatrix); }\n${o.fs || ''}`);
    if (o.color) f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${o.color}`);
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough}`);
    if (o.noFlip) f = f.replace('#include <normal_fragment_begin>', SC.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    if (o.normal) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal}`);
    if (o.out) f = f.replace('#include <opaque_fragment>', `${o.out}\n#include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key; return m;
}
const add = (par, g, m, cast = true, recv = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; par.add(o); return o; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const rbox = (x, y, z, r = .06, s = 4) => new RoundedBoxGeometry(x, y, z, s, r);
function paint(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3), p = new V3(); for (let i = 0; i < n; i++) { const k = typeof c === 'function' ? c(p.fromBufferAttribute(g.attributes.position, i)) : c; a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const clean = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; };
const merge = (l) => mergeGeometries(l.map(clean));
function cyl(a, b, r0, r1, seg = 10) { const d = new V3().subVectors(b, a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1).translate(0, d.length() / 2, 0); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); }
function surf(n, m, fn) { const P = [], T = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = fn(i / n, j / m); P.push(p.x, p.y, p.z); T.push(j / m, i / n); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
const hexShape = (r, rot = 0) => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + rot; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
function instances(par, g, m, list, cast = true) { const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach(([p, r, s, c], i) => { M.compose(p, q.setFromEuler(e.set(...(r || [0, 0, 0]))), s ? (s.isVector3 ? s : v(s, s, s)) : v(1, 1, 1)); o.setMatrixAt(i, M); if (c) o.setColorAt(i, c); }); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; par.add(o); return o; }
function canvasTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [c.getContext('2d'), t]; }

/* litery logo jako prawdziwe bryły */
function glyph(ch, depth, bevel = .03) {
  const sp = new THREE.ShapePath(); for (const [op, a] of FONT[ch].c) {
    if (op === 'M') sp.moveTo(...a); else if (op === 'L') sp.lineTo(...a); else if (op === 'C') sp.bezierCurveTo(...a);
    else { let i = 0; for (; i + 4 < a.length; i += 2) { const mx = (a[i] + a[i + 2]) / 2, my = (a[i + 1] + a[i + 3]) / 2; sp.quadraticCurveTo(a[i], a[i + 1], mx, my); } sp.quadraticCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3]); }
  }
  const area = sp.subPaths.map((q) => THREE.ShapeUtils.area(q.getPoints())), ccw = area[area.map(Math.abs).indexOf(Math.max(...area.map(Math.abs)))] > 0;
  return new THREE.ExtrudeGeometry(sp.toShapes(ccw), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel * 1.3, bevelSegments: 4, curveSegments: 10 });
}

/* światła: główna lampa, wypełnienie, dwa kontry, lampa biurkowa, dyskoteka */
const mkSpot = (col, p, l, ang, pen, sh) => { const s = new THREE.SpotLight(col, 0, 0, ang, pen, 2); s.position.copy(p); s.target.position.copy(l); s.layers.enable(3); scene.add(s, s.target); s.target.updateMatrixWorld(); if (sh) { s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.camera.near = 4; s.shadow.camera.far = 60; s.shadow.bias = -.0004; s.shadow.normalBias = .02; s.shadow.radius = sh; } return s; };
const LG = {
  key: mkSpot('#ffe2bd', v(-4.6, 8.4, 8.6), v(0, 2.7, 0), .52, .7, 2.2),
  lamp: mkSpot('#ffd6a0', v(6, 27, 9), v(2, 0, 6), .95, .8, 2.0),
  fill: mkSpot('#a9c6ff', v(7.2, 4.8, 7.5), v(.4, 2.8, 0), .6, .9),
  rimL: mkSpot('#ff8f5a', v(-5.6, 6.6, -3.2), v(-.6, 3, 0), .7, .7),
  rimR: mkSpot('#5ad1ff', v(5.6, 6.6, -3.2), v(.6, 3, 0), .7, .7),
  wall: mkSpot('#ffb060', v(0, 7.6, 1.4), v(0, 3.0, -4), .9, .9),
  d1: mkSpot('#ff2f7a', v(-5, 8, 4), v(0, 2, 0), .35, .6), d2: mkSpot('#2fd6ff', v(5, 8, 4), v(0, 2, 0), .35, .6),
};
const face = new THREE.PointLight('#5affd8', 0, 6, 2); face.layers.enable(3); scene.add(face);
function bakeEnv() { // softboxy odbijające się w oczach, szkle i chromie
  const s = new THREE.Scene(), b = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: new THREE.Color(.085, .07, .075) }))); b(-7, 6, 8, 5, 4, '#ffe6c4', 11); b(8, 3, 7, 3, 5, '#bcd4ff', 5); b(0, 9, -1, 9, 2, '#ffd9a8', 3); b(-9, 3, -5, 2, 6, '#ff8a4a', 5); b(9, 3, -5, 2, 6, '#46c8ff', 5); b(0, -8, 0, 14, 14, '#6b3f1e', .35);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, .02, .1, 40).texture;
}

export { BALL, C, DUR, E, EV, FONT, LG, LN, NOISE, R, S, TR, U, add, at, back, bakeEnv, camera, canvas, canvasTex, clamp, cyl, face, glyph, hexShape, instances, lerp, merge, mk, paint, pick, rbox, renderer, scene, seed, sst, surf, v };
