/* Przepisy modeli na planetę: co zbudować z danych sceny i w jakiej pozie (tools/globe/recipes.js; używa ich bake.py).
   Każdy zwraca { root, skip? } — obiekt three.js w metrach, y w górę, stojący na y = 0. */
import * as THREE from '../../vendor/three/three.module.js';
export { THREE };
const LOOSE = { pigeon: 0.007, hen: 0.013, mallard: 0.01 };   // o ile pióra albo sierść odstają od skóry (m)
const FUR = { hamster: 0.0055, squirrel: 0.0075 };   // długość włosa razy ok. 0,6: tyle sierści widać jako bryłę
/** pogrubienie skóry o grubość piór, coraz mniejsze przy oku i dziobie */
const loose = (g, h) => { const E = []; g.updateMatrixWorld(true); g.traverse((o) => { if (/^(iris|bill|nose)$/.test(o.name)) { const b = new THREE.Box3().setFromObject(o); E.push([b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3()).length() / 2]); } }); const inv = g.matrixWorld.clone(), p = new THREE.Vector3(); return (v) => { p.copy(v).applyMatrix4(inv); let k = 1; for (const [c, r] of E) k = Math.min(k, Math.max(0, Math.min(1, (p.distanceTo(c) - r) / (r * 2.2)))); return h * k; }; };
const animal = async (id, st, sec = 1.2, param = {}) => {
  const [{ LifeKit }] = await Promise.all([import('../../js/models/life/lifekit.js'), import(`../../js/models/life/creatures/${id}.js`)]), an = LifeKit.build(id, { seed: 1, ...param }), s = { act: 'stand', speed: 0, sleep: 0, curv: 0, ...st }; let t = 0; for (; t < sec; t += 1 / 60) an.animate(t, 1 / 60, s);
  return { root: an.group, an, only: (o) => !/^(contour|fur|hair)/.test(o.name) || o.name === 'skin', puff: (o) => (o.name !== 'skin' ? 0 : o.geometry.attributes.aHair ? ((h, k) => (v, i) => h.getX(i) * k)(o.geometry.attributes.aHair, FUR[id]) : LOOSE[id] ? loose(an.group, LOOSE[id]) : 0) };
};
export const R = {
  pigeon: () => animal('pigeon', {}),
  'pigeon-peck': () => animal('pigeon', { act: 'peck' }, 1.55),
  'pigeon-fly': () => animal('pigeon', { act: 'fly', speed: 11 }, 3.32),
  hen: () => animal('hen', {}),
  mallard: () => animal('mallard', { act: 'swim', speed: 0.3 }, 3),
  hamster: () => animal('hamster', { act: 'stand' }),
  squirrel: () => animal('squirrel', { act: 'sit' }, 2.5),
  'sand-lizard': () => animal('sand-lizard', { act: 'stand', curv: 0.5 }),
  'slow-worm': () => animal('slow-worm', { act: 'walk', speed: 0.08, curv: 1 / 1.2 }, 3),
  'common-frog': () => animal('common-frog', { act: 'sit' }),
  'tree-frog': () => animal('tree-frog', { act: 'sit' }),
  chameleon: async () => {   // na gałęzi: pień od ziemi, prosty odcinek pod łapami, kilka liści
    const b = await animal('chameleon', { act: 'stand' }), G = new THREE.Group(), H = 0.13, rb = b.an.dims?.branch || 0.0095, V = (...p) => new THREE.Vector3(...p), bark = new THREE.MeshStandardMaterial({ color: '#7a6248', roughness: 0.95 }), leafM = new THREE.MeshStandardMaterial({ color: '#4c8a34', roughness: 0.8, side: THREE.DoubleSide });
    const limb = (pts, r0, r1, n = 48) => { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, 12), p = g.attributes.position, q = V(); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = typeof r0 === 'function' ? r0(o) : r0 + (r1 - r0) * i / n; for (let j = 0; j <= 12; j++) { const k = i * 13 + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, q.x, q.y, q.z); } } const m = new THREE.Mesh(g, bark); m.name = 'limb'; G.add(m); };
    b.root.position.y += H; G.add(b.root); const y = H - rb, thick = (o) => (o.y < y - 0.004 && o.z < 0 ? rb + (y - o.y) * 0.075 : o.z > 0.08 ? rb * Math.max(0.35, 1 - (o.z - 0.08) * 8) : rb);
    limb([V(0.015, -0.01, -0.165), V(0.01, 0.04, -0.16), V(0.004, y - 0.03, -0.135), V(0, y, -0.085), V(0, y, -0.03), V(0, y, 0.03), V(0, y, 0.085), V(-0.006, y + 0.018, 0.13), V(-0.02, y + 0.04, 0.165)], thick);
    const leaf = new THREE.PlaneGeometry(1, 1, 4, 8), P = leaf.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i) + 0.5, u = P.getX(i) * 2, w = 0.46 * Math.sin(Math.PI * Math.min(0.995, 0.03 + v * 0.97)) ** 0.75 * (1 - 0.35 * v); P.setXYZ(i, u * w, v, Math.abs(u) * w * 0.28 - 0.22 * v * v); } leaf.computeVertexNormals();
    [[-0.02, y + 0.04, 0.165, 0.4, 0.7, 0.06], [-0.015, y + 0.03, 0.15, 2, 0.9, 0.05], [-0.012, y + 0.025, 0.14, -1.6, 1, 0.05], [0, y + 0.004, 0.11, 1.7, 1.5, 0.045], [0.008, 0.07, -0.153, 2.8, 0.8, 0.05], [0.01, 0.045, -0.16, -1.2, 1, 0.045]].forEach(([x, yy, z, a, t, s]) => { const m = new THREE.Mesh(leaf, leafM); m.name = 'leaf'; m.position.set(x, yy, z); m.rotation.set(t, a, 0, 'YXZ'); m.scale.setScalar(s); G.add(m); });
    return { ...b, root: G };
  },
};
