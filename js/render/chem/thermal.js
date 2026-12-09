// Kamera termowizyjna (laboratorium chemiczne): zamienia materiały sceny na płaskie barwy z temperatury obiektu
// (paleta jak w kamerach: czarny → granatowy → fioletowy → czerwony → pomarańczowy → żółty → biały) w zadanym
// zakresie. Szkło w podczerwieni jest nieprzezroczyste — kamera widzi temperaturę ścianki (≈ temperatura zawartości),
// a nie ciecz za nią; od góry widać powierzchnię cieczy i metal w naczyniu. Para wodna i płomień palnika świecą,
// powietrze i niebo są zimne.
// createThermal(scene, tempOf) — tempOf(obj) → °C (null — obiekt niewidoczny w podczerwieni) albo { T, grad: [dół,
//   środek, góra] (°C), y0, y1 (wysokości w świecie) } — gradient pionowy (ciecz grzana od dołu);
//   set(on, [tMin, tMax]); update() przed rysowaniem klatki, end() po nim (nowe siatki dołączane co pół sekundy)
import * as THREE from '../../../vendor/three/three.module.js';

// paleta „iron”: punkty [t, r, g, b] (sRGB 0–1)
const PAL = [[0, 0.02, 0.02, 0.1], [0.15, 0.12, 0.05, 0.45], [0.32, 0.45, 0.05, 0.6], [0.5, 0.82, 0.12, 0.35], [0.68, 0.98, 0.45, 0.05], [0.85, 1, 0.82, 0.2], [1, 1, 1, 0.95]];
export function thermalColor(t, out = new THREE.Color()) {
  const x = Math.max(0, Math.min(1, t)); let i = 1; while (i < PAL.length - 1 && PAL[i][0] < x) i++;
  const a = PAL[i - 1], b = PAL[i], f = (x - a[0]) / (b[0] - a[0] || 1);
  return out.setRGB(a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f, THREE.SRGBColorSpace);
}
export const THERMAL_CSS = `linear-gradient(to right, ${PAL.map(([t, r, g, b]) => `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)}) ${Math.round(t * 100)}%`).join(', ')})`;

// paleta w shaderze (te same punkty co PAL, sRGB → liniowe) i gradient temperatury wzdłuż wysokości w świecie
const GLSL_PAL = `vec3 thPal(float x) { x = clamp(x, 0.0, 1.0);
  ${PAL.map((p, i) => (i ? `if (x <= ${p[0].toFixed(3)}) return pow(mix(vec3(${PAL[i - 1].slice(1).map((v) => v.toFixed(3)).join(',')}), vec3(${p.slice(1).map((v) => v.toFixed(3)).join(',')}), (x - ${PAL[i - 1][0].toFixed(3)}) / ${(p[0] - PAL[i - 1][0]).toFixed(3)}), vec3(2.2));` : '')).join('\n  ')}
  return vec3(1.0); }`;
function gradMaterial() {
  const m = new THREE.MeshLambertMaterial({ toneMapped: false, side: THREE.DoubleSide, color: 0x000000 });
  const U = { thOn: { value: 0 }, thT: { value: new THREE.Vector3() }, thY: { value: new THREE.Vector2(0, 1) }, thR: { value: new THREE.Vector2(10, 110) } };
  m.userData.U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float thWY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nthWY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float thWY; uniform float thOn; uniform vec3 thT; uniform vec2 thY, thR; ${GLSL_PAL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (thOn > 0.5) { float f = clamp((thWY - thY.x) / max(1e-4, thY.y - thY.x), 0.0, 1.0); float t = f < 0.5 ? mix(thT.x, thT.y, f * 2.0) : mix(thT.y, thT.z, f * 2.0 - 1.0);
        vec3 c = thPal((t - thR.x) / (thR.y - thR.x)); totalEmissiveRadiance = c * 0.78; diffuseColor.rgb = c * 0.3; }`);
  };
  m.customProgramCacheKey = () => 'thermalGrad';
  return m;
}
export function createThermal(scene, tempOf) {
  let on = false, range = [10, 110], scanT = 0;
  const list = [];   // { o, orig, mat }
  const tmp = new THREE.Color();
  function wrap(o) {
    if (o.userData.thermal || !(o.isMesh || o.isPoints || o.isSprite)) return;
    const mat = o.isPoints ? new THREE.PointsMaterial({ size: o.material.size || 0.01, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })
      : o.isSprite ? new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: o.material.map })
        : gradMaterial();   // barwa świecąca + lekkie cieniowanie (kształty czytelne); opcjonalny gradient pionowy
    o.userData.thermal = { orig: null, vis: true, mat }; list.push(o);
  }
  function scan() { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) wrap(o); }); }
  // materiały podmieniane tylko na czas rysowania klatki (update → render → end): kod sceny zawsze widzi swoje materiały
  function apply(o) {
    const th = o.userData.thermal; th.orig = o.material; th.vis = o.visible;
    const r = tempOf(o); if (r === null) { o.visible = false; return; }
    const T = typeof r === 'object' ? r.T : r, U = th.mat.userData.U;
    if (U) { U.thOn.value = typeof r === 'object' && r.grad ? 1 : 0; if (U.thOn.value) { U.thT.value.set(...r.grad); U.thY.value.set(r.y0, r.y1); U.thR.value.set(range[0], range[1]); } }
    thermalColor((T - range[0]) / (range[1] - range[0]), tmp);
    if (th.mat.emissive) { th.mat.emissive.copy(tmp).multiplyScalar(0.78); th.mat.color.copy(tmp).multiplyScalar(0.3); } else th.mat.color.copy(tmp);
    if (o.isInstancedMesh && o.instanceColor) { th.ic = o.instanceColor; o.instanceColor = null; }   // kolor instancji mnożyłby barwę temperatury
    o.material = th.mat;
  }
  function restore() { for (const o of list) { const th = o.userData.thermal; if (!th || !th.orig) continue; o.material = th.orig; o.visible = th.vis; if (th.ic) { o.instanceColor = th.ic; th.ic = null; } } }
  return {
    get on() { return on; }, get range() { return range; },
    set(v, r) { if (r) range = r; if (v === on) return; on = v; if (on) scan(); },
    update(dt) { if (!on) return; if ((scanT += dt) > 0.5) { scanT = 0; scan(); } for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (!o.parent) { list.splice(i, 1); continue; } apply(o); } },
    end() { if (on) restore(); },
  };
}
