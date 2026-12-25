// Wspólne klocki upiększeń natury: szum i wiatr w GLSL, dopisywanie do gotowych materiałów (bez ruszania ich kodu) i wspólny
// stan sceny NATURE (czas, wiatr, śnieg, drzewo). Wzory z pokazu „Dąb” (pokazy/dab/), tu jako osobne części.
//   hook(material, klucz, (sh) => …) — dopisek do onBeforeCompile; wcześniejsze dopiski materiału zostają
//   deform(material, { key, uniforms, vs, fs, color, normal, noFlip }) — materiał z własnym ruchem wierzchołków: vs podaje
//     void deform(inout vec3 P, inout vec3 N) w układzie siatki; color i normal — GLSL po barwie i po normalnej
import * as THREE from '../../../vendor/three/three.module.js';

/** Stan wspólny: uTree — promień korony, wysokość, promień pnia, dół korony [m]; uSway 0…1 — kołysanie (0 przy zbliżeniu). */
export const NATURE = {
  uTime: { value: 0 }, uWind: { value: 1 }, uSway: { value: 1 }, uSnow: { value: 0 }, uTree: { value: new THREE.Vector4(1, 1, 0.1, 0) },
};

export const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
`;
// wiatr: podmuchy idące po łące i drobne zawirowania; p w metrach × 3 (skala wzorów z pokazu)
export const WIND = /* glsl */`
uniform float uTime,uWind;
vec2 wind(vec2 p){ float g=vn(p*.05-uTime*vec2(.42,-.30)), k=vn(p*.33+uTime*vec2(-.9,.6)); return vec2(.86,.5)*(g*g*1.15+.05+(k-.5)*.30)*uWind; }
`;
// kołysanie drzewa: im wyżej i dalej od pnia, tym mocniej (metry); ta sama funkcja dla kory i liści, więc liść nie odrywa się od gałęzi
export const SWAY = /* glsl */`
uniform vec4 uTree; uniform float uSway;
vec3 sway(vec3 p){ float H=max(uTree.y,.07),k=clamp(p.y/H,0.,1.3); vec2 w=wind(p.xz*.75); float am=H*k*k*mix(.10,.012,smoothstep(.33,11.3,H)), e=length(p.xz)/max(uTree.x,.03);
  return vec3(w.x*am, sin(uTime*1.25+p.x*.39+p.z*.27)*H*.0045*e*e*smoothstep(1.,10.,H)*min(uWind,1.5), w.y*am)*uSway; }
`;

export function hook(m, key, fn) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); fn(sh); };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|' + key; };
  m.needsUpdate = true;
  return m;
}
/** Zamiana w kodzie shadera; brak miejsca (zmiana three.js) — ostrzeżenie w konsoli strony zamiast cichego braku efektu. */
export function swap(src, a, b) { if (!src.includes(a)) { if (window.LabLog) window.LabLog.add('warn', `upiększenia: brak miejsca w shaderze — ${a.slice(0, 60)}`); return src; } return src.replace(a, b); }

export function deform(m, o) {
  const depth = m.isMeshDepthMaterial;
  return hook(m, o.key + (depth ? '-d' : ''), (sh) => {
    Object.assign(sh.uniforms, NATURE, o.uniforms || {});
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', `#include <common>\nvarying vec3 vWP;\n${NOISE}${WIND}\n${o.vs}`);
    if (sh.vertexShader.includes('#include <beginnormal_vertex>') && !depth) sh.vertexShader = swap(swap(sh.vertexShader, '#include <beginnormal_vertex>', 'vec3 dP=position; vec3 objectNormal=normal; deform(dP,objectNormal);'), '#include <begin_vertex>', 'vec3 transformed=dP; vWP=dP;');
    else sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', 'vec3 transformed=position; { vec3 dn=vec3(0.,1.,0.); deform(transformed,dn); } vWP=transformed;');
    if (depth) return;
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vWP;\n${NOISE}${o.fs || ''}`);
    if (o.color) f = swap(f, '#include <color_fragment>', `#include <color_fragment>\n${o.color}`);
    if (o.noFlip) f = swap(f, '#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    if (o.normal) f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal}`);
    sh.fragmentShader = f;
  });
}
/** Kopie siatki z atrybutami na kopię: { iA: Float32Array, … } po 4 liczby. */
export function instanced(base, attrs, count) {
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index;
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k], attrs[k].length / count));
  g.instanceCount = count; return g;
}
