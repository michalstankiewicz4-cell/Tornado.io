/* Planeta — laboratorium losowości (js/globe/models/dice.js): dwie kostki i wykałaczki z modeli laboratorium, na zielonym zamszu. */
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';
import { buildDie, pickGeometry } from '../../models/random/die-mesh.js';
import { dieShape, DIE } from '../../behaviors/random/die.js';
export async function build({ R }) {
  const G = new THREE.Group(), U = 0.52 / DIE.a, e = 0.26; G.add(ground('dark', R)); const k = kit(); k.cyl(0.82, 0.84, 0.05, '#1f5a3c', [0, TOP + 0.02, 0], undefined, 72); G.add(k.mesh({ roughness: 1 })); const y = TOP + 0.045;
  for (const [x, z, h, r] of [[-0.24, 0.1, e, [0, 0.5, 0]], [0.36, -0.2, e, [Math.PI / 2, 0, 0.9]], [0.02, -0.07, e * 3, [0, 1.05, Math.PI / 2]]]) { const d = buildDie(dieShape()); d.group.scale.setScalar(U); d.group.position.set(x, y + h, z); d.group.rotation.set(...r); d.group.traverse((o) => { if (o.name === 'pips') o.scale.setScalar(1.004); }); G.add(d.group); }
  const t = kit(), pick = pickGeometry(0.062, 0.0011); for (let i = 0; i < 9; i++) { const a = rnd(i, 1) * 6.283, q = 0.6 + 0.1 * rnd(i, 2); t.add(pick, '#d9b27a', [Math.cos(a) * q, y + 0.012 + 0.012 * (i % 2), Math.sin(a) * q], [0, Math.PI / 2 - a + 0.5 * (rnd(i, 3) - 0.5), 0], 6); } G.add(t.mesh()); return { group: G, height: 0.9 };
}
