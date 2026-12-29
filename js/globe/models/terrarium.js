/* Planeta — terrarium (js/globe/models/terrarium.js): wnętrze słoika 3 l wypieczone z laboratorium i szkło o tych samych wymiarach (jarDims). */
import * as THREE from '../../../vendor/three/three.module.js';
import { build as baked } from './baked.js';
import { TOP } from './ground.js';
const K = 7.538, D = { R: 0.0785, Rn: 0.0535, yB: 0.1515, yN: 0.177, yTop: 0.182 };
export async function build(o) {
  const m = await baked({ ...o, bin: 'terrarium' }), P = [[0, 0.0002], [D.R - 0.004, 0.0002], [D.R - 0.001, 0.0015], [D.R, 0.005], [D.R, D.yB]]; for (let i = 1; i <= 10; i++) { const s = i / 10; P.push([D.R + (D.Rn - D.R) * (0.5 - 0.5 * Math.cos(Math.PI * s)), D.yB + (D.yN - D.yB) * s]); } P.push([D.Rn, D.yTop]);
  const g = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r * K, y * K)), 72), mat = new THREE.MeshPhysicalMaterial({ color: '#dff0ee', transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }), glass = new THREE.Mesh(g, mat); glass.position.y = TOP; glass.renderOrder = 5; m.group.add(glass); return m;
}
