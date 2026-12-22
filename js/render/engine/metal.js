/* Powierzchnie po obróbce (js/render/engine/metal.js): PBR bez tekstur i bez rozwijania UV. Ślady obróbki liczy shader z położenia punktu
   na części (metry, układ części), więc nie ma szwów, rozciągnięć ani granicy rozdzielczości: rowki noża biegną wokół osi toczenia, łuki
   freza po płaszczyźnie, siatka honowania po ściance cylindra, ziarno odlewu w całej bryle. Rowki drobniejsze niż piksel nie migoczą —
   ich nachylenie przechodzi w chropowatość. Połysk jest kierunkowy: rowki rozpraszają światło w poprzek siebie (anizotropia). Przekrój: zaślepki
   z bufora szablonu (buildCaps, setCut).
   surface(kind, opts) → MeshPhysicalMaterial; opts: color, rough, metal, axis ('x'|'y'|'z' — oś toczenia), pitch (posuw, m), oil 0…1, cut (kolor przekroju) */
import * as THREE from '../../../vendor/three/three.module.js';
export const KINDS = { cast: 0, turned: 1, ground: 2, milled: 3, honed: 4, forged: 5, paint: 6, plain: 7, stamped: 8 };
/* Przekrój i prześwietlenie: dwie płaszczyzny (pionowa i pozioma, dowolne położenie). Pełny materiał zostaje tam, gdzie leży po dobrej stronie
   obu; reszta znika albo — w prześwietleniu — zostaje półprzezroczysta. Miejsce cięcia zakrywają zaślepki z bufora szablonu: karta liczy,
   w ilu bryłach leży punkt płaszczyzny (tylne ścianki + 1, przednie − 1); gdzie wynik nie jest zerem, tam jest materiał. Działa też dla brył,
   które się przenikają (żebra w cylindrze). buildCaps(root) → { group, move(środek) } — raz, po zbudowaniu części; scena musi mieć bufor szablonu. */
export const CUT = { planes: [new THREE.Plane(new THREE.Vector3(0, 0, -1), 9), new THREE.Plane(new THREE.Vector3(0, -1, 0), 9)], on: false, ghost: 0 };
const uHeat = { value: 0 }, all = new Set(), caps = [], ghosts = [], BACK = CUT.planes.map((p) => p.clone().negate()), uGhost = { value: 0.5 };
const uSkirt = { value: new THREE.Vector4() }, uLand = { value: new THREE.Vector2() }, uScuff = { value: new THREE.Vector2() }, uBore = { value: Array.from({ length: 40 }, () => new THREE.Vector3()) };
/** ślady tarcia: starcie z fizyki [m] → mikrometry w shaderze (płaszcz tłoka: cztery miejsca styku, ściana cylindra: 40 pasów) */
export function setWear(W, on) { const k = on ? 1e6 : 0; uSkirt.value.set(W.d[0] * k, W.d[1] * k, W.d[2] * k, W.d[3] * k); uLand.value.set(W.d[4] * k, W.d[5] * k); uScuff.value.set(on ? 1 : 0, on ? Math.sqrt(W.scuff) : 0); uBore.value.forEach((v, i) => v.set(W.bore[i * 3] * k, W.bore[i * 3 + 1] * k, W.bore[i * 3 + 2] * k)); }
export const setHeat = (T) => { uHeat.value = T; };
function apply(m) { if (!m.userData.cut) return; m.clippingPlanes = CUT.on ? CUT.planes : null; m.clipShadows = true; m.needsUpdate = true; }
const ghostMat = () => new THREE.ShaderMaterial({ uniforms: { uK: uGhost, uCol: { value: new THREE.Color(0x9fc4d8) } }, clipping: true, clippingPlanes: BACK, clipIntersection: true, transparent: true, depthWrite: false,
  vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec3 vN; varying vec3 vV; void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
  fragmentShader: '#include <clipping_planes_pars_fragment>\nvarying vec3 vN; varying vec3 vV; uniform float uK; uniform vec3 uCol; void main() {\n#include <clipping_planes_fragment>\nfloat f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = uK * (0.035 + 0.55 * f * f * f); gl_FragColor = vec4(uCol * (0.25 + 0.9 * f), a); }' });
export function buildCaps(root, size = 1.6) {
  const by = new Map(), group = new THREE.Group(), quad = new THREE.PlaneGeometry(size, size), G = ghostMat(); group.name = 'caps'; group.visible = false; const quads = [];
  root.traverse((o) => { if (o.isMesh && o.material.userData.cut) { const k = o.material.userData.cut; if (!by.has(k)) by.set(k, []); by.get(k).push(o); } });
  const add = (o, m, order, list, name) => { const q = new THREE.Mesh(o.geometry, m); q.renderOrder = order; q.raycast = () => {}; q.visible = false; q.name = name; o.add(q); list.push(q); return q; };
  for (const list of by.values()) for (const o of list) add(o, G, 60, ghosts, 'ghost');
  let i = 0; CUT.planes.forEach((plane, side) => { for (const [color, list] of by) {
    const st = (face, op) => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: face, clippingPlanes: [plane], stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op }), B = st(THREE.BackSide, THREE.IncrementWrapStencilOp), F = st(THREE.FrontSide, THREE.DecrementWrapStencilOp);
    for (const o of list) for (const m of [B, F]) add(o, m, 10 + i * 2, caps, 'stencil').userData.plane = side;
    const m = surface('plain', { color, rough: 0.42, metal: 0, clearcoat: 0.35, clearcoatRoughness: 0.3 }); Object.assign(m, { clippingPlanes: [CUT.planes[1 - side]], stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ZeroStencilOp, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp }); const q = new THREE.Mesh(quad, m); q.renderOrder = 11 + i * 2; q.receiveShadow = true; q.raycast = () => {}; q.userData.plane = side; q.onAfterRender = (R) => R.clearStencil(); group.add(q); quads.push(q); i++;
  } });
  caps.push(group); const z = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(); return { group, move(center) { for (const q of quads) { const P = CUT.planes[q.userData.plane]; P.projectPoint(center, q.position); q.quaternion.setFromUnitVectors(z, n.copy(P.normal).negate()); } } };
}
/** on — cięcie włączone; v, h — położenie płaszczyzny pionowej (z) i poziomej (y) [m, w świecie]; ghost 0…1 — widoczność odciętej części */
export function setCut(on, v, h, ghost) { CUT.planes[0].constant = v; CUT.planes[1].constant = h; CUT.planes.forEach((p, i) => BACK[i].copy(p).negate()); uGhost.value = ghost; if (on !== CUT.on) { CUT.on = on; for (const m of all) apply(m); } for (const c of caps) c.visible = on; for (const g of ghosts) g.visible = on && ghost > 0.001; }

const NOISE = /* glsl */`
float eH(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.23, 0.37)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float eN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(eH(i), eH(i + vec3(1,0,0)), f.x), mix(eH(i + vec3(0,1,0)), eH(i + vec3(1,1,0)), f.x), f.y), mix(mix(eH(i + vec3(0,0,1)), eH(i + vec3(1,0,1)), f.x), mix(eH(i + vec3(0,1,1)), eH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float eL(float x, float s) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(eH(vec3(i, s, 1.7)), eH(vec3(i + 1.0, s, 1.7)), f); }
float eFade(float per) { return 1.0 - smoothstep(0.22, 0.6, ePx / per); }   // ślad o okresie per [m] wobec wielkości piksela ePx [m]
`;
const FRAG = /* glsl */`
varying vec3 vOP; varying vec3 vON; uniform mat3 normalMatrix; uniform vec4 uSurf; uniform float uHeat; float ePx = 1e-4; vec3 eDir = vec3(0.0);
${NOISE}
vec3 eAxis() { return AXIS; }
// wysokość śladów obróbki w punkcie p (metry); n — normalna części
float eHeight0(vec3 p, vec3 n) {
  vec3 a = eAxis(); float ax = dot(p, a), r = length(p - a * ax), face = step(0.7, abs(dot(n, a)));
#if KIND == 0
  return 34e-6 * eFade(0.8e-3) * eN(p / 0.8e-3) + 60e-6 * eFade(2.6e-3) * eN(p / 2.6e-3 + 7.0) + 90e-6 * eN(p / 9e-3 + 3.0);
#elif KIND == 5
  return 70e-6 * eFade(2.2e-3) * eN(p / 2.2e-3) + 160e-6 * eN(p / 7e-3 + 3.0);
#elif KIND == 1
  float s = mix(ax, r, face), P = uSurf.x; return eFade(P) * P * 0.045 * abs(sin(3.14159 * s / P)) + eFade(P * 3.0) * P * 0.05 * eL(s / P * 0.4, 3.0);
#elif KIND == 2
  float s = mix(ax, r, face); return eFade(0.09e-3) * 1.1e-6 * eL(s / 0.045e-3, 1.0) + eFade(0.3e-3) * 2.0e-6 * eL(s / 0.15e-3, 5.0);
#elif KIND == 3
  vec3 q = abs(n.y) > 0.7 ? p.xzy : abs(n.z) > 0.7 ? p.xyz : p.zyx; float R = 0.031, c = clamp(q.y / R, -0.97, 0.97), s = q.x - R * sqrt(1.0 - c * c), P = uSurf.x; return eFade(P) * P * 0.022 * abs(sin(3.14159 * s / P)) + eFade(P * 4.0) * P * 0.03 * eL(s / P * 0.31, 2.0);
#elif KIND == 4
  float th = atan(p.x, p.z) * 0.034, u = ax * 0.92 + th * 0.39, v = ax * 0.92 - th * 0.39; return -eFade(0.35e-3) * 4.5e-6 * (pow(eL(u / 0.16e-3, 1.0), 4.0) + pow(eL(v / 0.16e-3, 2.0), 4.0)) - eFade(1.2e-3) * 7e-6 * (pow(eL(u / 0.5e-3, 4.0), 7.0) + pow(eL(v / 0.5e-3, 6.0), 7.0));
#elif KIND == 6
  return 7e-6 * eFade(1.6e-3) * eN(p / 1.6e-3) + 14e-6 * eN(p / 5e-3);
#elif KIND == 8
  return 5e-6 * eFade(0.5e-3) * eN(p / 0.5e-3) + 25e-6 * eN(p / 12e-3);
#else
  return 0.0;
#endif
}
#ifdef WEAR
uniform vec4 uSkirt; uniform vec2 uLand; uniform vec2 uScuff;
float eAng(float a, float c) { float q = abs(a - c); q = min(q, 6.28318 - q); return exp(-q * q / 0.36); }
#if WEAR == 2
uniform vec3 uBore[40];
#endif
// głębokość starcia w punkcie [µm]
float eWorn(vec3 p) { float th = atan(p.z, p.x), a = eAng(th, 0.0), b = eAng(abs(th), 3.14159), y = p.y * 1000.0, r = length(p.xz) * 1000.0;
#if WEAR == 1
  if (y > 11.6) return (a * uLand.x + b * uLand.y) * exp(-(y - 28.0) * (y - 28.0) / 132.0) * step(32.0, r);
  float t = exp(-(y - 6.0) * (y - 6.0) / 132.0), u = exp(-(y + 19.0) * (y + 19.0) / 132.0); return (a * (uSkirt.x * t + uSkirt.y * u) + b * (uSkirt.z * t + uSkirt.w * u)) * step(32.0, r) * step(y, 11.6);
#else
  float f = clamp((y - 56.0) / 80.5 * 40.0 - 0.5, 0.0, 38.999); int i = int(f); vec3 v = mix(uBore[i], uBore[i + 1], f - float(i)); return (a * v.x + b * v.y + v.z) * step(r, 35.2);
#endif
}
float eMark(vec3 p) { return (1.0 - exp(-eWorn(p) / 5.0)) * smoothstep(0.75, 0.95, length(normalize(vON).xz)); }   // tylko ścianka, nie czoła i fazy
float eScr(vec3 p) { float u = atan(p.z, p.x) * 0.034; return 0.6 * eFade(0.5e-3) * pow(eL(u / 0.25e-3, 9.0), 3.0) + eFade(2e-3) * pow(eL(u / 1.0e-3, 11.0), 5.0); }   // rysy wzdłuż ruchu tłoka
float eHeight(vec3 p, vec3 n) { float m = eMark(p); return eHeight0(p, n) * (1.0 - 0.9 * m) - (m * 7e-6 + uScuff.y * 1.6e-5) * eScr(p) * eFade(0.5e-3); }
#else
#define eHeight eHeight0
#endif
void eSurface(inout vec3 nView, inout float rough, inout vec3 col, vec3 geoN) {
  vec3 n = normalize(vON); ePx = max(length(dFdx(vOP)), length(dFdy(vOP))); float e = max(ePx * 0.6, 6e-6), h0 = eHeight(vOP, n);
  vec3 g = vec3(eHeight(vOP + vec3(e, 0, 0), n), eHeight(vOP + vec3(0, e, 0), n), eHeight(vOP + vec3(0, 0, e), n)) - h0; g /= e; g -= n * dot(g, n);
  vec3 a = eAxis(), t = cross(a, vOP); float P = uSurf.x;
#if KIND == 1
  rough = sqrt(rough * rough + 0.012 * (1.0 - eFade(P))); eDir = t;
#elif KIND == 2 
  eDir = t;
#elif KIND == 3
  rough = sqrt(rough * rough + 0.010 * (1.0 - eFade(P))); { vec3 q = abs(n.y) > 0.7 ? vec3(0, 0, 1) : abs(n.z) > 0.7 ? vec3(0, 1, 0) : vec3(0, 1, 0); eDir = q; }
#elif KIND == 4
  eDir = t; rough = sqrt(rough * rough + 0.02 * (1.0 - eFade(0.35e-3)));
#elif KIND == 0
  { float d = eN(vOP / 2.6e-3 + 7.0), w = eN(vOP / 14e-3); rough += 0.05 * (w - 0.5); col *= 0.95 + 0.08 * w; col *= mix(0.86, 1.03, smoothstep(0.15, 0.6, d)); }
#elif KIND == 5
  { float d = eN(vOP / 5e-3 + 1.0); col *= 0.75 + 0.45 * d; rough += 0.16 * (d - 0.5); }
#elif KIND == 8
  rough += 0.08 * (eN(vOP / 9e-3) - 0.5);
#endif
#ifdef WEAR
  { float m = eMark(vOP), s = eScr(vOP), th = atan(vOP.z, vOP.x), sc = 0.0;
#if WEAR == 1
    sc = uScuff.y * smoothstep(0.35, 0.65, eN(vec3(th * 34.0, vOP.y * 22.0, 2.0)) + 0.35 * uScuff.y) * step(0.032, length(vOP.xz)) * step(vOP.y, 0.0116);
#else
    sc = uScuff.y * smoothstep(0.4, 0.7, eN(vec3(th * 34.0, vOP.y * 16.0, 5.0)) + 0.3 * uScuff.y) * step(length(vOP.xz), 0.0352);
#endif
    col = mix(col, col * (0.52 + 0.75 * s), 0.85 * m); rough = mix(rough, 0.24 + 0.2 * s, m); eDir = normalize(mix(normalize(eDir + 1e-6), vec3(0.0, 1.0, 0.0), smoothstep(0.1, 0.9, max(m, sc))));
    col = mix(col, vec3(0.20, 0.17, 0.15) * (0.6 + 1.1 * s), sc * 0.85); rough = mix(rough, 0.62, sc); }
#endif
#ifdef HEAT_TINT
  { float T = uHeat * exp(-max(0.0, vHeatS) / 0.075) + 20.0; T += 26.0 * (eN(vOP / 6e-3) - 0.5); vec3 c = vec3(1.0);
    c = mix(c, vec3(1.0, 0.86, 0.52), smoothstep(200.0, 245.0, T)); c = mix(c, vec3(0.78, 0.48, 0.24), smoothstep(245.0, 270.0, T)); c = mix(c, vec3(0.50, 0.25, 0.50), smoothstep(270.0, 285.0, T)); c = mix(c, vec3(0.22, 0.34, 0.68), smoothstep(285.0, 305.0, T)); c = mix(c, vec3(0.55, 0.66, 0.70), smoothstep(315.0, 345.0, T)); c = mix(c, vec3(0.34, 0.33, 0.33), smoothstep(360.0, 460.0, T)); col *= c; rough += 0.25 * smoothstep(340.0, 460.0, T); }
#endif
  vec3 q = normalize(n - g); nView = normalize(normalMatrix * q); if (dot(nView, geoN) < 0.0) nView = geoN; rough = clamp(rough, 0.04, 1.0);
}
`;
export function surface(kind, { color = 0xb8bcc0, rough = 0.35, metal = 1, axis = 'z', pitch = 0.15e-3, oil = 0, cut = 0, aniso = null, heat = false, wear = null, ...rest } = {}) {
  const K = KINDS[kind], an = aniso ?? ({ turned: 0.75, ground: 0.45, milled: 0.55, honed: 0.35 })[kind] ?? 0, m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, clearcoat: oil * 0.9 + (kind === 'paint' ? 0.9 : 0), clearcoatRoughness: kind === 'paint' ? 0.09 : 0.16, anisotropy: an, ...rest });
  m.userData.cut = cut || 0; const surf = { value: new THREE.Vector4(pitch, 0, 0, 0) }; m.defines = { ...m.defines };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSurf: surf, uHeat, ...(wear ? { uSkirt, uLand, uScuff, uBore } : {}) });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP; varying vec3 vON;${heat ? 'attribute float heatS; varying float vHeatS;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvOP = position; vON = normal;${heat ? 'vHeatS = heatS;' : ''}`);
    const ax = { x: 'vec3(1.0, 0.0, 0.0)', y: 'vec3(0.0, 1.0, 0.0)', z: 'vec3(0.0, 0.0, 1.0)' }[axis];
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define KIND ${K}\n#define AXIS ${ax}\n${wear ? `#define WEAR ${wear === 'skirt' ? 1 : 2}\n` : ''}${heat ? '#define HEAT_TINT\nvarying float vHeatS;' : ''}\n${FRAG}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        eSurface(normal, roughnessFactor, diffuseColor.rgb, normal);`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          clearcoatNormal = normalize(mix(nonPerturbedNormal, normal, 0.35));   // olej i lakier wypełniają rowki
        #endif`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_ANISOTROPY
          { vec3 eT = normalMatrix * eDir; eT -= normal * dot(eT, normal); float l = length(eT); if (l > 1e-9) { eT /= l; material.anisotropyB = eT; material.anisotropyT = cross(eT, normal); } else { material.anisotropy = 0.0; material.alphaT = pow2(material.roughness); } }
        #endif`);
  };
  m.customProgramCacheKey = () => `eng|${K}|${axis}|${heat}|${wear}`; all.add(m); apply(m); return m;
}
