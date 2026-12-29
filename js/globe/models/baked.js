/* Planeta — model wypieczony ze sceny (js/globe/models/baked.js): siatka z barwami w wierzchołkach, assets/globe/<nazwa>.bin.
   Robi je tools/globe/bake.py. Układ: u32 wierzchołki, u32 trójkąty, f32 min[3], max[3], u16 położenia, u16 (albo u32) numery, u8 barwy sRGB. */
import * as THREE from '../../../vendor/three/three.module.js';
import { ground, TOP } from './ground.js';
const cache = new Map();
export async function mesh(name, o = {}) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const buf = await (await fetch(new URL(`../../../assets/globe/${name}.bin`, import.meta.url))).arrayBuffer(), [n, t] = new Uint32Array(buf, 0, 2), b = new Float32Array(buf, 8, 6); let p = 32; const q = new Uint16Array(buf, p, n * 3); p += n * 6; p += p % 4; const I = n > 65535 ? new Uint32Array(buf, p, t * 3) : new Uint16Array(buf, p, t * 3); p += I.byteLength; p += -p & 3; const c = new Uint8Array(buf, p, n * 3);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), K = new THREE.Color(); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = b[k] + q[i * 3 + k] / 65535 * (b[k + 3] - b[k]); K.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); return g;
  })());
  const m = new THREE.Mesh(await cache.get(name), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}
/** wpis w places.js: { model: 'baked', bin: 'pigeon', soil: 'stone' } — model na kawałku gruntu */
export async function build({ R, bin, soil, ground: gr, rough, y = 0 }) {
  const G = new THREE.Group(), m = await mesh(bin, { rough }); if (soil) G.add(ground(soil, R, gr)); m.position.y = (soil ? TOP : 0) + y; G.add(m); m.geometry.computeBoundingBox(); return { group: G, height: m.geometry.boundingBox.max.y + m.position.y };
}
