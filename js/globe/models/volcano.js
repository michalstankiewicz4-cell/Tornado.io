/* Planeta — wulkan z Krainy wulkanu (js/globe/models/volcano.js). Rzeźba stożka, żleby, krater i obie rzeki lawy są z prawdziwej mapy tej sceny:
   assets/globe/volcano.bin robi tools/globe/volcano.py. Układ pliku: u16 kąty, u16 pierścienie, f32 promienie (m), u16 wysokości, u8 lawa.
   Na potrzeby planety środek jest powiększony (WARP), a wysokość przewyższona, bo prawdziwy stożek ma tylko 2,3 km na 15 km szerokości. */
import * as THREE from '../../../vendor/three/three.module.js';
const WARP = 0.72, TOP = 0.6, PUFFS = 44;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
/** wspólne wierzchołki — gładkie cieniowanie */
function round(g) { const p = g.attributes.position, key = new Map(), pos = [], idx = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => Math.round(q * 1e4)).join(); if (!key.has(k)) { key.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(key.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o; }
/** R — promień planety w jednostkach modelu (podstawa ma promień 1) */
export async function build({ R }) {
  const buf = await (await fetch(new URL('../../../assets/globe/volcano.bin', import.meta.url))).arrayBuffer(), [NA, NR] = new Uint16Array(buf, 0, 2), n = NA * (NR + 1);
  const rr = new Float32Array(buf, 4, NR + 1), H = new Uint16Array(buf, 4 + 4 * (NR + 1), n), L = new Uint8Array(buf, 4 + 4 * (NR + 1) + 2 * n, n), RAD = rr[NR]; let top = 0; for (const h of H) top = Math.max(top, h);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), glow = new Float32Array(n), idx = [], c = new THREE.Color(), C = ['#7d6a50', '#4f443b', '#322d2b', '#5e4438'].map((q) => new THREE.Color(q)), at = (j, i) => H[j * NA + (i + NA) % NA] / top;
  for (let j = 0, k = 0; j <= NR; j++) { const u = (rr[j] / RAD) ** WARP, drop = R - Math.sqrt(R * R - u * u), wd = Math.max(2, Math.round(NA * 0.02));
    for (let i = 0; i < NA; i++, k++) { const a = i / NA * Math.PI * 2, h = at(j, i), y = h * TOP - 0.012 - 0.03 * ss(0.86, 1, u); pos[k * 3] = Math.cos(a) * u; pos[k * 3 + 1] = y - drop; pos[k * 3 + 2] = -Math.sin(a) * u;
      // żleb jest ciemniejszy, grzbiet jaśniejszy
      let m = 0; for (let q = 1; q <= wd; q++) m += at(j, i - q) + at(j, i + q); const cv = Math.max(-1, Math.min(1, (h - m / wd / 2) * 34));
      c.copy(C[0]).lerp(C[1], ss(0.04, 0.3, h)).lerp(C[2], ss(0.3, 0.72, h)).lerp(C[3], ss(0.86, 1, h)).multiplyScalar(1 + 0.34 * cv); col.set([c.r, c.g, c.b], k * 3);
      glow[k] = Math.max(L[k] / 255, 1 - ss(0.045, 0.085, u)); } }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA; idx.push(a, b + NA, b, a, a + NA, b + NA); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); g.setIndex(idx); g.computeVertexNormals();
  const time = { value: 0 }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying vec3 vP; uniform float uTime;').replace('#include <emissivemap_fragment>', `float r = length(vP.xz), w = 0.5 + 0.5 * sin(r * 46.0 - uTime * 1.6 + 2.0 * sin(atan(vP.z, vP.x) * 9.0)); float q = smoothstep(0.12, 0.75, vGlow); totalEmissiveRadiance += mix(vec3(1.4, 0.07, 0.005), vec3(6.5, 1.25, 0.07), q * (0.45 + 0.55 * w)) * q;`); };
  const G = new THREE.Group(), cone = new THREE.Mesh(g, m); cone.castShadow = cone.receiveShadow = true; G.add(cone);
  // słup popiołu: kłęby rosną, skręcają z wiatrem i znikają
  const pg = round(new THREE.IcosahedronGeometry(1, 5)), v = new THREE.Vector3(); for (let i = 0; i < pg.attributes.position.count; i++) { v.fromBufferAttribute(pg.attributes.position, i); v.multiplyScalar(1 + 0.13 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2)); pg.attributes.position.setXYZ(i, v.x, v.y, v.z); } pg.computeVertexNormals();
  const pm = new THREE.MeshStandardMaterial({ roughness: 1 }), P = new THREE.InstancedMesh(pg, pm, PUFFS); P.castShadow = P.receiveShadow = true; P.frustumCulled = false; G.add(P);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), hot = new THREE.Color(2.2, 0.62, 0.14), dark = new THREE.Color('#6d6763'), pale = new THREE.Color('#d8d3cd');
  const step = (dt) => { time.value += dt; const t = time.value / 22; for (let i = 0; i < PUFFS; i++) { const n = i / PUFFS + t, f = n - Math.floor(n), id = i + Math.floor(n) * PUFFS, a = rnd(id, 1) * 6.283, spread = 0.02 + 0.13 * f, r = (0.045 + 0.17 * f ** 0.8) * (0.75 + 0.5 * rnd(id, 2)) * ss(0, 0.05, f) * (1 - ss(0.74, 1, f));
      v.set(Math.cos(a) * spread + 0.62 * f * f, TOP * 0.9 + 0.98 * f ** 0.82 + 0.05 * (rnd(id, 3) - 0.5), Math.sin(a) * spread - 0.16 * f * f); P.setMatrixAt(i, M.compose(v, Q.setFromEuler(E.set(a, a * 2 + f * 1.5, 0)), S.setScalar(Math.max(1e-4, r)))); c.copy(hot).lerp(dark, ss(0, 0.09, f)).lerp(pale, ss(0.1, 0.8, f)); P.setColorAt(i, c); } P.instanceMatrix.needsUpdate = true; P.instanceColor.needsUpdate = true; };
  time.value = 40; step(0); return { group: G, height: 1.45, step };
}
