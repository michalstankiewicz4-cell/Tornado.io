/* Planeta — kuźnia (js/globe/models/forge.js): kowadło i młotek wypieczone z laboratorium, rozżarzony kęs dołożony tutaj. */
import * as THREE from '../../../vendor/three/three.module.js';
import { build as baked } from './baked.js';
import { TOP } from './ground.js';
export async function build(o) {
  const m = await baked({ ...o, bin: 'forge' }), K = 2.008, bar = new THREE.Mesh(new THREE.BoxGeometry(0.03 * K, 0.026 * K, 0.21 * K, 1, 1, 12), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const p = bar.geometry.attributes.position, c = new THREE.Color(), hot = new THREE.Color('#ffb24a'), red = new THREE.Color('#b3240c'), col = []; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / (0.21 * K) + 0.5; c.copy(red).lerp(hot, Math.min(1, (1 - t) * 1.6)); c.toArray(col, i * 3); } bar.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bar.position.set(-0.02, TOP + (0.45 + 0.0135) * K, -0.06); bar.rotation.y = 0.12; m.group.add(bar); let t = 0; return { ...m, step(dt) { t += dt; bar.material.color.setScalar(0.92 + 0.08 * Math.sin(t * 2.3) * Math.sin(t * 5.1 + 1)); } };
}
