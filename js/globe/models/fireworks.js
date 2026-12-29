/* Planeta — fajerwerki (js/globe/models/fireworks.js): barka wypieczona z laboratorium, stoi wprost na morzu; nad nią na zmianę wybuchają kule
   z gwiazdek. Barwy to świecenie pierwiastków z js/behaviors/fireworks/catalog.js. */
import * as THREE from '../../../vendor/three/three.module.js';
import { build as baked } from './baked.js';
import { COL } from '../../behaviors/fireworks/catalog.js';
const N = 130, K = 5, CYC = 5.2, UP = 1.1, rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
export async function build(o) {
  const m = await baked({ ...o, bin: 'fireworks' }), S = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.0105, 0), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), N * K), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), c = new THREE.Color();
  S.frustumCulled = false; S.renderOrder = 6; m.group.add(S); const list = ['sr', 'ba', 'cu', 'na', 'ti'].filter((k) => COL[k]).map((k) => { const q = COL[k].c || COL[k].rgb || COL[k], d = Array.isArray(q) ? q : [1, 1, 1], x = Math.max(...d); return d.map((v) => v / x); }); let t = 40;
  const step = (dt) => { t += dt; for (let b = 0; b < K; b++) { const n = t / CYC + b / K, id = b + Math.floor(n) * K, s = (n - Math.floor(n)) * CYC, x0 = -0.52 + 0.55 * rnd(id, 1), z0 = 0.03, x1 = x0 + 0.5 * (rnd(id, 2) - 0.4), z1 = 0.4 * (rnd(id, 3) - 0.5), H = 1.02 + 0.5 * rnd(id, 4), R = 0.3 + 0.16 * rnd(id, 5), A = list[id % list.length], B = list[(id * 3 + 1) % list.length];
    for (let i = 0; i < N; i++) { let k = 0, w = 1; if (s < UP) { const u = s / UP - i * 0.012; if (i < 14 && u > 0) { const e = 1 - (1 - u) ** 2; P.set(x0 + (x1 - x0) * u, 0.16 + (H - 0.16) * e, z0 + (z1 - z0) * u); k = 0.7 * (1 - i / 14); } c.setRGB(3, 1.9, 0.8); }
      else { const q = s - UP, e = 1 - Math.exp(-2.6 * q), y = 1 - 2 * (i + 0.5) / N, a = i * 2.39996 + id, r = Math.sqrt(1 - y * y), in_ = i % 3 === 0 ? 0.55 : 1; V.set(Math.cos(a) * r, y, Math.sin(a) * r); P.set(x1, H, z1).addScaledVector(V, R * e * in_); P.y -= 0.045 * q * q; w = Math.max(0, 1 - q / 2.7); k = w > 0 ? (0.45 + 0.75 * w) * (w < 0.4 && rnd(i + Math.floor(t * 14), id) < 0.45 ? 0.25 : 1) : 0; const C = in_ < 1 ? B : A, g = 0.5 + 2.2 * w; c.setRGB(C[0] * g, C[1] * g, C[2] * g); }
      const j = b * N + i; S.setMatrixAt(j, M.compose(P, Q, V.setScalar(Math.max(1e-5, k)))); S.setColorAt(j, c); } } S.instanceMatrix.needsUpdate = true; S.instanceColor.needsUpdate = true; };
  step(0); return { ...m, height: 1.5, step };
}
