// Układ świata: rzeźba terenu, linia lasu, ścieżka, koleiny, miejsce domku i auta.
import * as THREE from 'three/webgpu';
import { noise, fbm, smooth, clamp, lerp } from './util.js';

export const SIZE = 360;           // bok mapy świata w metrach
export const MAP = 1024;           // rozdzielczość mapy świata
export const HOUSE = { x: 50, z: -14, rot: -0.6435, y: 0, w: 8, d: 6 };
export const CAR = { x: 38.5, z: 5.5, rot: 0.5, y: 0 };
export const SPAWN = { x: -21, z: 9.5, yaw: -1.2 };
// murek na skraju łąki, ławka przy ścieżce i drogowskaz; clear = promień bez drzew i głazów
export const PROPS = {
  wall: { x: 7.5, z: -3.6, rot: -0.12, clear: 5.2 },
  bench: { x: -7.6, z: 2.5, rot: 0.12, clear: 1.7 },
  sign: { x: -14.7, z: 4.35, rot: -0.395, clear: 1.5 },
};
export const nearProp = (x, z, m = 0) => Object.values(PROPS).some(p => Math.hypot(x - p.x, z - p.z) < p.clear + m);
export const SUN = new THREE.Vector3(0.42, 0.66, 0.62).normalize();

const edge = z => 4 * Math.sin(z * 0.045) + 2.4 * Math.sin(z * 0.13 + 1);
// > 0 w lesie, < 0 na łące (przybliżona odległość od skraju)
export function forestDist(x, z) {
  return Math.max(
    edge(z) - x,
    x - (112 + 7 * Math.sin(z * 0.06) + 3 * Math.sin(z * 0.19)),
    Math.abs(z) - (92 + 6 * Math.sin(x * 0.07 + (z > 0 ? 0 : 2)) + 3 * Math.sin(x * 0.17)));
}

const facade = { x: Math.sin(HOUSE.rot), z: Math.cos(HOUSE.rot) };
export const DOOR = { x: HOUSE.x + facade.x * 4.9, z: HOUSE.z + facade.z * 4.9 };
const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))).getSpacedPoints(240);
export const PATH = curve([[-95, 40], [-64, 30], [-42, 23], [-26, 11.5], [-12, 5], [2, 6], [15, 3.5], [27, -1.5], [38, -6.5], [DOOR.x, DOOR.z]]);
export const TRACK = curve([[36.5, 7], [44, 3.2], [56, 4], [72, 14], [92, 34], [118, 50], [170, 70]]);
function distTo(poly, x, z) {
  let best = 1e9, k = 0;
  for (let i = 0; i < poly.length; i += 4) { const d = (poly[i].x - x) ** 2 + (poly[i].z - z) ** 2; if (d < best) { best = d; k = i; } }
  if (best > 400) return Math.sqrt(best);
  best = 1e9;
  for (let i = Math.max(0, k - 5); i < Math.min(poly.length - 1, k + 5); i++) {
    const a = poly[i], b = poly[i + 1], vx = b.x - a.x, vz = b.z - a.z;
    const t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz));
    best = Math.min(best, (a.x + vx * t - x) ** 2 + (a.z + vz * t - z) ** 2);
  }
  return Math.sqrt(best);
}
export const pathDist = (x, z) => distTo(PATH, x, z);
export const trackDist = (x, z) => distTo(TRACK, x, z);

function toHouse(x, z) {
  const dx = x - HOUSE.x, dz = z - HOUSE.z, c = Math.cos(HOUSE.rot), s = Math.sin(HOUSE.rot);
  return [dx * c - dz * s, dx * s + dz * c];
}
export function houseDist(x, z) {
  const [lx, lz] = toHouse(x, z);
  return Math.hypot(Math.max(0, Math.abs(lx) - HOUSE.w / 2), Math.max(0, Math.abs(lz) - HOUSE.d / 2));
}
function rawHeight(x, z) {
  const f = smooth(-4, 14, forestDist(x, z));
  let h = 5.2 * (fbm(x * 0.011 + 40, z * 0.011 + 9, 3) - 0.5) + 0.9 * (noise(x * 0.055 + 3, z * 0.055 + 70) - 0.5);
  h += f * (0.75 * (fbm(x * 0.13 + 8, z * 0.13 + 4, 3) - 0.5) + 0.8);
  h += 15 * smooth(100, 172, Math.hypot(x - 14, z * 1.12)); // zalesione wzgórza zamykają horyzont
  h += 0.09 * (noise(x * 0.7 + 11, z * 0.7) - 0.5);
  return h;
}
HOUSE.y = rawHeight(HOUSE.x, HOUSE.z) + 0.25;
CAR.y = lerp(rawHeight(CAR.x, CAR.z), HOUSE.y, 0.6);

const N = MAP;
const H = new Float32Array(N * N), G = new Float32Array(N * N), W = new Float32Array(N * N), A = new Float32Array(N * N);
export function bake() {
  const t = { };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) - 0.5) * SIZE, z = (j / (N - 1) - 0.5) * SIZE, k = j * N + i;
    const fd = forestDist(x, z), pd = pathDist(x, z), td = trackDist(x, z), hd = houseDist(x, z);
    const n1 = noise(x * 0.9 + 5, z * 0.9 + 2), n2 = fbm(x * 0.07, z * 0.07, 3);
    let h = rawHeight(x, z);
    h = lerp(h, HOUSE.y - 0.02, smooth(9, 1.2, hd));
    h = lerp(h, CAR.y, smooth(7, 2.4, Math.hypot(x - CAR.x, z - CAR.z)));
    // wydeptana ścieżka i dwie koleiny
    const pw = smooth(0.95, 0.2, pd + (n1 - 0.5) * 0.55);
    const rut = Math.abs(td - 0.72), rw = smooth(0.5, 0.1, rut + (n1 - 0.5) * 0.3) * smooth(170, 60, x);
    const yard = smooth(3.4, 0.4, hd + (n1 - 0.5) * 2.2) * 0.8;
    h -= 0.075 * pw + 0.07 * rw;
    const wear = Math.max(pw, rw, yard);
    const canopy = smooth(-3.5, 7, fd);
    let grass = lerp(1, 0.16 + 0.35 * smooth(0.5, 0.75, n2), smooth(-1, 6, fd));
    grass *= smooth(0.35, 1.7, pd + (n1 - 0.5) * 0.5) * lerp(0.35, 1, smooth(0.8, 2.6, pd));
    grass *= smooth(0.12, 0.42, rut) * lerp(0.4, 1, smooth(0.6, 2.4, td));
    grass *= lerp(0.0, 1, smooth(0.1, 1.2, hd)) * lerp(0.4, 1, smooth(1, 6, hd));
    grass *= lerp(0.45, 1, smooth(1.2, 3.4, Math.hypot(x - CAR.x, z - CAR.z)));
    H[k] = h; G[k] = canopy; W[k] = wear; A[k] = clamp(grass);
  }
  const data = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < N * N; k++) { data[k * 4] = hf(H[k]); data[k * 4 + 1] = hf(G[k]); data[k * 4 + 2] = hf(W[k]); data[k * 4 + 3] = hf(A[k]); }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}
function sample(arr, x, z) {
  const u = clamp((x / SIZE + 0.5) * (N - 1), 0, N - 1.001), v = clamp((z / SIZE + 0.5) * (N - 1), 0, N - 1.001);
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i;
  return (arr[k] * (1 - a) + arr[k + 1] * a) * (1 - b) + (arr[k + N] * (1 - a) + arr[k + N + 1] * a) * b;
}
export const height = (x, z) => sample(H, x, z);
export const canopyAt = (x, z) => sample(G, x, z);
export const wearAt = (x, z) => sample(W, x, z);
