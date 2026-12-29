/* Planeta — wspólne klocki modeli składanych na stronie (js/globe/models/parts.js): wiele prostych brył w jednej siatce z barwami w wierzchołkach. */
import * as THREE from '../../../vendor/three/three.module.js';
export { THREE };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Matrix3(), v = new THREE.Vector3();
export const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
/** kit() → { add(geometria, barwa, [x, y, z], [obroty], skala), box, cyl, cone, ball, mesh() } */
export function kit() {
  const pos = [], nor = [], col = [], k = {
    add(g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
      const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, n = q.attributes.normal, w = q.attributes.color, C = new THREE.Color(c || '#ffffff'); M.compose(P.set(...p), Q.setFromEuler(E.set(...r)), Array.isArray(s) ? S.set(...s) : S.setScalar(s)); N.getNormalMatrix(M);
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); if (w && !c) col.push(w.getX(i), w.getY(i), w.getZ(i)); else col.push(C.r, C.g, C.b); } return k;
    },
    box: (w, h, d, c, p, r) => k.add(new THREE.BoxGeometry(w, h, d), c, p, r), cyl: (a, b, h, c, p, r, n = 16) => k.add(new THREE.CylinderGeometry(a, b, h, n), c, p, r), cone: (a, h, c, p, r, n = 14) => k.add(new THREE.ConeGeometry(a, h, n), c, p, r), ball: (r, c, p, s = 1, n = 20) => k.add(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), c, p, [0, 0, 0], s),
    mesh(o = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o })); m.castShadow = m.receiveShadow = true; return m; },
  }; return k;
}
/** profil [[z, y], …] wyciągnięty wzdłuż x od −l/2 do l/2 (dach, szczyt) */
export function prism(pts, l) { const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2).rotateY(Math.PI / 2); }
/** świerk o wysokości h */
export function spruce(k, x, y, z, h, i) { const c = new THREE.Color('#2f5a2c').offsetHSL(0.02 * (rnd(i, 1) - 0.5), 0, 0.05 * (rnd(i, 2) - 0.5)), a = rnd(i, 3) * 6; k.cyl(h * 0.022, h * 0.03, h * 0.2, '#5a4030', [x, y + h * 0.1, z], undefined, 8); for (let q = 0; q < 6; q++) { const t = q / 6; k.cone(h * 0.21 * (1 - t * 0.82), h * 0.3, c.clone().multiplyScalar(0.8 + t * 0.4), [x, y + h * (0.28 + t * 0.6), z], [0.04 * (rnd(i, q + 5) - 0.5), a + q, 0.04 * (rnd(i, q + 9) - 0.5)], 9); } }
