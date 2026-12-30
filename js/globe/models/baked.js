/* Planeta — model wypieczony ze sceny (js/globe/models/baked.js): siatka z barwami w wierzchołkach, assets/globe/<nazwa>.bin.
   Robi je tools/globe/bake.py, układ pliku opisuje tools/globe/pack.py. */
import * as THREE from '../../../vendor/three/three.module.js';
import { ground, TOP } from './ground.js';
const cache = new Map();
export async function mesh(name, o = {}) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const buf = await (await fetch(new URL(`../../../assets/globe/${name}.bin`, import.meta.url))).arrayBuffer(), [n, t] = new Uint32Array(buf, 0, 2), b = new Float32Array(buf, 8, 6), z = new Uint8Array(await new Response(new Blob([buf.slice(32)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), m = t * 3, I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let p = 0;
    for (let k = 0; k < 3; k++, p += n * 2) for (let i = 0, v = 0, s = (b[k + 3] - b[k]) / 8191; i < n; i++) { v = (v + z[p + i] + (z[p + n + i] << 8)) & 65535; pos[i * 3 + k] = b[k] + v * s; }
    for (let i = 0, top = 0; i < m; i++) { const v = top - (z[p + i] | z[p + m + i] << 8 | z[p + 2 * m + i] << 16 | z[p + 3 * m + i] << 24); I[i] = v; if (v === top) top++; } p += m * 4;
    const lin = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4)); for (let k = 0; k < 3; k++, p += n) for (let i = 0, v = 0; i < n; i++) { v = (v + z[p + i]) & 255; col[i * 3 + k] = lin[v]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); return g;
  })());
  const m = new THREE.Mesh(await cache.get(name), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}
/** wpis w places.js: { model: 'baked', bin: 'pigeon', soil: 'stone' } — model na kawałku gruntu */
export async function build({ R, bin, soil, ground: gr, rough, y = 0 }) {
  const G = new THREE.Group(), m = await mesh(bin, { rough }); if (soil) G.add(ground(soil, R, gr)); m.position.y = (soil ? TOP : 0) + y; G.add(m); m.geometry.computeBoundingBox(); return { group: G, height: m.geometry.boundingBox.max.y + m.position.y };
}
