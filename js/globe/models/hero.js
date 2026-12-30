/* Planeta — „Pikselowy spacer” (js/globe/models/hero.js): bohater w granatowej kurtce ułożony z kostek. Wymyślony na wzór postaci z pokazu (jej obraz liczy shader). */
import { THREE, rnd } from './parts.js';
import { ground, TOP } from './ground.js';
const C = Object.fromEntries(Object.entries({ hair: '#8a4f26', hair2: '#a86634', skin: '#efc09a', eye: '#22304a', lip: '#d98a78', coat: '#2f63b0', coat2: '#234e94', gold: '#d8b04a', collar: '#f1ead8', scarf: '#c43a32', strap: '#6a3a1c', bag: '#c98f46', pants: '#cbb083', pants2: '#a98f66', shoe: '#5a3018' }).map(([k, c]) => [k, new THREE.Color(c)]));
const el = (x, y, z, a, b, c) => (x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2;
/** barwa kostki (x — w bok, y — w górę, z — w przód) albo null */
function at(x, y, z) {
  if (y > 45 || y < 0) return null; const s = Math.sign(x) || 1, ax = Math.abs(x);
  if (y < 4) { if (el(ax - 3, 0, z - 1.6, 2.5, 1, 4) < 1 && (y < 3 || z < 1.8)) return 'shoe'; if (el(ax - 3, 0, z, 2.2, 1, 2.3) < 1 && y >= 3) return 'pants2'; return null; }
  if (y < 18 && el(ax - 3 + (y - 11) * 0.03, 0, z, 2.7, 1, 2.8) < 1) return s > 0 ? 'pants' : 'pants2';
  if (el(x - 7.2, y - 18.5, z + 3, 2, 3.4, 3.2) < 1) return 'bag';
  const w = 6.3 - (y - 16) * 0.035, d = 4 - Math.max(0, y - 26) * 0.1; if (y >= 15 && y < 33 && el(x, 0, z, w * (y > 30 ? 1 - (y - 30) * 0.1 : 1), 1, d) < 1) { if (y > 31) return 'collar'; const edge = el(x, 0, z, w - 1.2, 1, d - 1.1) > 1; if (edge && Math.abs(x + (y - 24) * 0.62) < 0.95) return 'strap'; if (edge && z > 2 && ax > 1.4 && ax < 2.6 && y % 3 === 0 && y < 28) return 'gold'; return ax < 0.6 && z > 0 ? 'coat2' : s > 0 ? 'coat' : 'coat2'; }
  const sx = 7.6 + (31 - y) * 0.05, sz = s > 0 ? (31 - y) * 0.09 : (y - 31) * 0.09; if (y >= 13 && y < 32 && el(ax - sx, y > 30 ? y - 30 : 0, z - sz, 2.2, 2.2, 2.3) < 1) return y < 16 ? 'skin' : y < 17.5 ? 'collar' : s > 0 ? 'coat' : 'coat2';
  if (y >= 32 && y < 34 && el(x, 0, z, 3.6, 1, 3.4) < 1) return y === 32 && z > 1 ? 'scarf' : 'collar';
  const face = el(x, y - 38.2, z, 5.3, 5.7, 5.2) < 1, cap = el(x, y - 39.4, z + 0.5, 6.1, 5.9, 6) < 1; if (cap && (y > 41 - (z > 3 ? 0 : 1) + (x > 1 ? -0.8 : 0.4) || z < -0.5 || (ax > 4.4 && z < 2.2 && y > 36))) return rnd(x * 3 + y, z) > 0.6 ? 'hair2' : 'hair';
  if (face) { if (z > 3 && y >= 37 && y <= 38.5 && ax > 1.2 && ax < 2.9) return 'eye'; if (z > 3 && y === 35 && ax < 1.6) return 'lip'; return 'skin'; } return null;
}
export async function build({ R }) {
  const G = new THREE.Group(), U = 1.12 / 46, L = [], c = new THREE.Color(); G.add(ground('meadow', R)); for (let y = 0; y < 46; y++) for (let x = -11; x <= 11; x++) for (let z = -8; z <= 8; z++) { const k = at(x, y, z); if (!k) continue; if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([a, b, d]) => at(x + a, y + b, z + d))) continue; L.push([x, y, z, k]); }
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(U, U, U), new THREE.MeshStandardMaterial({ roughness: 0.85 }), L.length), M = new THREE.Matrix4(); L.forEach(([x, y, z, k], i) => { m.setMatrixAt(i, M.makeTranslation(x * U, TOP + (y + 0.5) * U, z * U)); m.setColorAt(i, c.copy(C[k]).multiplyScalar(0.9 + 0.2 * rnd(x * 7 + y * 3, z + 5))); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m);
  // kwiatki i kamienie z kostek
  const F = 60, f = new THREE.InstancedMesh(new THREE.BoxGeometry(U, U, U), new THREE.MeshStandardMaterial({ roughness: 0.9 }), F); for (let i = 0; i < F; i++) { const a = rnd(i, 1) * 6.283, q = 0.32 + 0.44 * rnd(i, 2), s = i < 14 ? 2 + rnd(i, 3) * 1.6 : 1; f.setMatrixAt(i, M.makeScale(s, i < 14 ? s * 0.7 : 1, s).setPosition(Math.round(Math.cos(a) * q / U) * U, TOP + 0.01 + (i < 14 ? 0 : 0.02), Math.round(Math.sin(a) * q / U) * U)); f.setColorAt(i, c.set(i < 14 ? '#b4b0a8' : ['#f6f4ee', '#f2d23c', '#e4a3cf'][i % 3])); } f.castShadow = f.receiveShadow = true; f.frustumCulled = false; G.add(f); return { group: G, height: TOP + 1.12 };
}
