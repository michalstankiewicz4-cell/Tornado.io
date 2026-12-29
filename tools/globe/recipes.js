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
  oak: () => tree(70, 7, 0.86), 'oak-beauty': () => tree(110, 3, 0.55),
  forge: async () => {   // kowadło na pniu, na nim młotek; rozżarzony kęs dokłada js/globe/models/forge.js
    const T = await import('../../js/models/workshop/forge-tools.js'), G = new THREE.Group(), a = T.makeAnvil(), low = 0.33, h = T.makeHammer(undefined, { kind: 'cross15' }); G.add(a.group); h.group.position.set(0.19, a.faceY + 0.0645, 0.33); h.group.rotation.set(0, Math.PI + 0.35, 0); G.add(h.group); for (const o of G.children) o.position.y -= low; a.group.getObjectByName('stump').scale.y = 0.4; a.group.getObjectByName('stump').position.y = low + 0.11; window.INFO = { faceY: a.faceY }; return { root: G };
  },
  engine: async () => { const { buildEngine } = await import('../../js/models/engine/engine-mesh.js'), k = buildEngine(); return { root: k.root }; },
  rocket: async () => {
    const [P, B, S] = await Promise.all(['behaviors/rocket/parts.js', 'models/rocket/rocket-mesh.js', 'models/rocket/site.js'].map((q) => import('../../js/' + q))), g = P.geometry(P.normalize({})), M = B.rocketMaterials(g), root = new THREE.Group(), r = B.buildBody(g, M, { ids: new Set([...g.list.map((q) => q.id), 'motor']), y0: 0, y1: g.L }); r.position.y = 0.12; root.add(S.makePad(g, paint({ steel: '#aeb4b8', paint: '#2c2f33', black: '#141516', wireR: '#b02a20' }), 0.66, 0), r); return { root, skip: (o) => o.name === 'wire' };
  },
  'sounding-rocket': () => launch('sounding'), 'orbital-rocket': () => launch('orbital'),
  fireworks: async () => { const { buildBarge } = await import('../../js/models/fireworks/barge.js'), b = buildBarge(paint({ hull: '#3a4d5c', deck: '#7d6a4f', steel: '#7f868b', tube: '#2b2d30', wood: '#a58a62', white: '#e8e6df', red: '#b23327', lamp: '#ffe2a0' })); return { root: b.group }; },
  terrarium: async () => {   // wnętrze słoika; szkło dokłada js/globe/models/terrarium.js
    const [B, V] = await Promise.all([import('../../js/behaviors/terrarium/terrarium.js'), import('../../js/models/terrarium/terrarium-mesh.js')]), T = B.createTerrarium({ jar: 'jar3', seed: 4, plants: { moss: 0.7, fern: 2, fittonia: 4 }, snails: 1 }); for (const p of T.plants) p.B *= p.kind === 'moss' ? 1.4 : 5; const v = V.createTerrariumMesh(T); if (v.update) v.update(T); window.INFO = V.jarDims(T); return { root: v.group, skip: (o) => o.material.transparent || o.material.isShaderMaterial || o.material.transmission > 0 || o.name === 'charcoalBits' || o.name === 'springtails' };
  },
  'animal-genetics': (dna = 'GGKWWWWKW') => gene(dna),
};
async function gene(dna) { const [{ LifeKit }] = await Promise.all([import('../../js/models/life/lifekit.js'), import('../../js/models/life/genekit.js')]), a = LifeKit.build('gene-animal', { seed: 1, dna }); for (let t = 0; t < 1.5; t += 1 / 60) a.animate(t, 1 / 60, { act: 'stand', speed: 0, curv: 0, sleep: 0 }); return { root: a.group, only: (o) => !/^(contour|fur|hair)/.test(o.name) || o.name === 'skin', puff: (o) => (o.name === 'skin' && o.geometry.attributes.aHair ? ((h) => (v, i) => h.getX(i) * 0.006)(o.geometry.attributes.aHair) : 0) };
}
/** materiały po nazwie, w jednej barwie */
function paint(C) { const S = {}; return new Proxy({}, { get: (_, k) => S[k] || (S[k] = new THREE.MeshStandardMaterial({ color: C[k] || '#8b8f92', roughness: 0.9 })) }); }
/** dąb z symulacji GrowKit: lata, ziarno, pora roku (ułamek) */
async function tree(years, seed, season) {
  const [{ growTree }, { OAK }, { createTreeView }] = await Promise.all(['grow.js', 'species.js', 'mesh.js'].map((q) => import('../../js/models/plants/growkit/' + q))), t = growTree(OAK, { years, seed, maxNodes: 500000 }), v = createTreeView(t, { fine: true }); window.INFO = { lata: t.years, wezly: t.nodes.length, ...v.update(t.years - 1 + season) }; const L = v.leaves, N = L.count, K = 10000, M = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < K && i < N; i++) { const j = i + Math.floor((Math.sin(i * 91.7) * 43758.5453 % 1 + 1) % 1 * (N - i)), P = new THREE.Matrix4(), q = new THREE.Color(); L.getMatrixAt(i, M); L.getMatrixAt(j, P); L.setMatrixAt(i, P); L.setMatrixAt(j, M); L.getColorAt(i, c); L.getColorAt(j, q); L.setColorAt(i, q); L.setColorAt(j, c); } L.count = Math.min(K, N); window.INFO.liscie = N; // losowe 10 000 liści, bake.py je powiększa
  const G = new THREE.Group(); G.add(v.bark, v.leaves); v.bark.name = 'bark'; v.leaves.name = 'leaves'; return { root: G };
}
async function launch(kind) {
  const [V, B, S] = await Promise.all(['behaviors/launch/flight.js', 'models/launch/rockets.js', 'models/launch/site.js'].map((q) => import('../../js/' + q))), { DEF } = {}, F = V.createLaunch(kind, (await import('../../js/behaviors/launch/vehicles.js')).normalize?.(kind, {}) || {}), M = B.launchMaterials(F.V), G = new THREE.Group(), r = new THREE.Group(); void DEF; for (const u of F.V.units) r.add(B.buildUnit(u, F.V, M)); r.traverse((o) => { if (o.name === 'inner') o.visible = false; });
  const p = S.makePad(F.V, F.rail, F.dir, paint({ concrete: '#a7a59d', steel: '#8d9296', paint: '#c9502c', dark: '#33363a', white: '#e6e6e1', roof: '#6a4034', wall: '#c9c2b2', yellow: '#d9a520', road: '#5b5d60', lamp: '#fff2cc' })); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...F.rail)); r.position.set(...(F.main.p0 || [0, 0, 0])); G.add(p.group, r); window.INFO = { rail: F.rail, dir: F.dir, x: F.main.x && [...F.main.x], h: F.V.L, kids: p.group.children.map((c) => { const b = new THREE.Box3().setFromObject(c); return [c.name, ...b.min.toArray(), ...b.max.toArray()].map((q) => (q.toFixed ? +q.toFixed(1) : q)); }).filter((q) => q[0]).slice(0, 60) }; return { root: G, skip: (o) => { let q = o; while (q && q.name !== 'site') q = q.parent; if (!q) return false; const b = new THREE.Box3().setFromObject(o), m = kind === 'sounding' ? 3.2 : 9; return b.min.x < -m || b.max.x > m || b.min.z < -m || b.max.z > m; } };
}
