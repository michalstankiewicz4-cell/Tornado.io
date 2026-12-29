/* Przepisy modeli na planetę: co zbudować z danych sceny i w jakiej pozie (tools/globe/recipes.js; używa ich bake.py).
   Każdy zwraca { root, skip? } — obiekt three.js w metrach, y w górę, stojący na y = 0. */
import * as THREE from '../../vendor/three/three.module.js';
export { THREE };
const LOOSE = { pigeon: 0.007, hen: 0.013, mallard: 0.01, hamster: 0.006, squirrel: 0.007 };   // o ile pióra albo sierść odstają od skóry (m)
/** pogrubienie skóry o grubość piór, coraz mniejsze przy oku i dziobie */
const loose = (g, h) => { const E = []; g.updateMatrixWorld(true); g.traverse((o) => { if (/^(iris|bill|nose)$/.test(o.name)) { const b = new THREE.Box3().setFromObject(o); E.push([b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3()).length() / 2]); } }); const inv = g.matrixWorld.clone(), p = new THREE.Vector3(); return (v) => { p.copy(v).applyMatrix4(inv); let k = 1; for (const [c, r] of E) k = Math.min(k, Math.max(0, Math.min(1, (p.distanceTo(c) - r) / (r * 2.2)))); return h * k; }; };
const animal = async (id, st, sec = 1.2, param = {}) => {
  const [{ LifeKit }] = await Promise.all([import('../../js/models/life/lifekit.js'), import(`../../js/models/life/creatures/${id}.js`)]), an = LifeKit.build(id, { seed: 1, ...param }), s = { act: 'stand', speed: 0, sleep: 0, curv: 0, ...st }; let t = 0; for (; t < sec; t += 1 / 60) an.animate(t, 1 / 60, s);
  return { root: an.group, an, only: (o) => !/^(contour|fur|hair)/.test(o.name) || o.name === 'skin', puff: (o) => (o.name === 'skin' && LOOSE[id] ? loose(an.group, LOOSE[id]) : 0) };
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
  chameleon: () => animal('chameleon', { act: 'stand' }),
};
