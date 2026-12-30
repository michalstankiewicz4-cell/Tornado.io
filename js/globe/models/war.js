/* Planeta — gra strategiczna (js/globe/models/war.js): kolumna ciężarówek, żołnierze, koszary i las z modeli gry (js/models/war/pieces.js). */
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';
import { buildTruck, buildSupply, buildBarrack, buildSoldier, buildTree } from '../../models/war/pieces.js';
const paint = (g, c) => { const a = g.attributes.color, C = new THREE.Color(c); for (let i = 0; i < a.count; i++) if (a.getX(i) === 1 && a.getY(i) === 0 && a.getZ(i) === 1) a.setXYZ(i, C.r, C.g, C.b); return g; };
export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP; G.add(ground('meadow', R)); const road = (u) => [-0.86 + 1.72 * u, 0.16 + 0.16 * Math.sin(u * 4.2)], dir = (u) => { const a = road(u - 0.01), b = road(u + 0.01); return Math.atan2(-(b[1] - a[1]), b[0] - a[0]); };
  for (let i = 0; i < 40; i++) { const u = 0.03 + 0.94 * i / 39, p = road(u); k.box(0.05, 0.012, 0.16, '#6d675c', [p[0], y + 0.002, p[1]], [0, dir(u), 0]); if (i % 2) k.box(0.026, 0.0125, 0.008, '#d8d2bf', [p[0], y + 0.003, p[1]], [0, dir(u), 0]); }
  const S = 0.03, T = paint(buildTruck(), '#d9822b'), Z = paint(buildSupply(), '#d9822b'); [[0.2, T], [0.44, T], [0.68, Z]].forEach(([u, g]) => { const p = road(u); k.add(g, null, [p[0], y + 0.008, p[1]], [0, dir(u), 0], S); });
  k.add(paint(buildBarrack(), '#d9822b'), null, [-0.12, y, -0.42], [0, 0.12, 0], [0.0085, 0.0145, 0.0135]);
  const man = paint(buildSoldier(), '#d9822b'); for (let i = 0; i < 24; i++) k.add(man, null, [-0.42 + (i % 8) * 0.075, y, 0.56 + Math.floor(i / 8) * 0.075], [0, 0.1, 0], 0.05);
  const tr = [buildTree(0), buildTree(1)]; for (let i = 0, n = 0; n < 34 && i < 200; i++) { const a = rnd(i, 1) * 6.283, q = 0.5 + 0.34 * rnd(i, 2), x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(z - 0.2) < 0.3 || (z < 0 && Math.abs(x + 0.12) < 0.48 && z > -0.62) || (z > 0.4 && x < 0.25)) continue; k.add(tr[n % 2], null, [x, y, z], [0, a * 3, 0], 0.17 + 0.08 * rnd(i, 3)); n++; }
  k.cyl(0.006, 0.006, 0.42, '#c8c8c4', [0.52, y + 0.21, -0.34], undefined, 8); k.box(0.17, 0.1, 0.004, '#d9822b', [0.608, y + 0.365, -0.34], [0, 0.15, 0]);   // armia jest umowna, więc flaga też
  G.add(k.mesh({ roughness: 0.8, side: THREE.DoubleSide })); return { group: G, height: 0.45 };
}
