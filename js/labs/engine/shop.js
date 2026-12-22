/* Warsztat silnikowy (js/labs/engine/shop.js): stół z blachy, mata, ściana z tablicą, a do odbić w metalu — studio z prostokątnych lamp
   (mapa otoczenia liczona raz). Metal wygląda tak, jak to, co się w nim odbija, więc lampy stoją tam, gdzie w studiu fotograficznym. */
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial, PRESETS } from '../../render/materials/matkit.js';
export const TOP = 0.9;
export function makeShop() {
  const g = new THREE.Group(), mat = (p, o, r = 512) => makeMaterial({ ...PRESETS[p], ...o }, { res: r }).material, box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); const uv = b.geometry.attributes.uv, n = b.geometry.attributes.normal; for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), t = m.userData.tile || 1; uv.setXY(i, uv.getX(i) * (nx > 0.5 ? d : w) / t, uv.getY(i) * (ny > 0.5 ? d : h) / t); } b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const floor = mat('concrete', { color: '#77756f', color2: '#55524c', dirt: 0.4, wear: 0 }), wall = mat('plaster', { color: '#8f9593', color2: '#747a78', wear: 0, dirt: 0.12, bump: 0.35 }), wood = mat('planks', { color: '#a58862', color2: '#84694a', planks: 1, tile: 2.2, grain: 0.35, wear: 0, dirt: 0.25 }, 1024), leg = new THREE.MeshStandardMaterial({ color: 0x2f4250, roughness: 0.5, metalness: 0.3 }), rub = new THREE.MeshStandardMaterial({ color: 0x20272b, roughness: 0.88 });
  box(9, 0.1, 7, floor, 0, -0.05, 0.6); box(9, 3.4, 0.1, wall, 0, 1.7, -1.55); for (const x of [-4.5, 4.5]) box(0.1, 3.4, 7, wall, x, 1.7, 0.6); box(9, 3.4, 0.1, wall, 0, 1.7, 4.1); box(2.5, 0.06, 1.15, wood, 0, TOP - 0.033, 0); for (const x of [-1.15, 1.15]) for (const z of [-0.48, 0.48]) box(0.07, TOP - 0.06, 0.07, leg, x, (TOP - 0.06) / 2, z); box(2.3, 0.08, 0.05, leg, 0, TOP - 0.11, 0.5); box(2.3, 0.03, 0.9, leg, 0, 0.25, 0); const m = box(2.2, 0.003, 0.98, rub, 0, TOP - 0.0016, 0); m.castShadow = false;
  return { group: g };
}
export function studioEnv(renderer) {
  const s = new THREE.Scene(), room = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 9), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x15181b })), p = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; s.add(room);
  p(3.4, 1.5, -1.2, 2.3, 1.2, 0xfff4e6, 9); p(0.7, 2.8, 3.9, 0.7, 1.4, 0xe8f1ff, 8); p(0.5, 2.6, -4.0, 0.4, 1.8, 0xfff0dc, 7); p(2.6, 0.5, 0.6, 1.9, -4.0, 0xffe2c0, 5); p(1.6, 1.1, 1.4, 0.7, 4.2, 0xdfe9f2, 1.6); p(9, 9, 0, -2.4, 0, 0x4a4239, 0.5);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.012, 0.05, 30); pm.dispose(); return rt.texture;
}
