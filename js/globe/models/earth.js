/* Planeta — pokaz „Ziemia” (js/globe/models/earth.js): mały obracający się globus ze zdjęć NASA (assets/globe/ziemia.webp, zmniejszone assets/earth/earth.jpg). */
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';
export async function build({ R }) {
  const G = new THREE.Group(), r = 0.52, cy = TOP + 0.8, T = await new THREE.TextureLoader().loadAsync(new URL('../../../assets/globe/ziemia.webp', import.meta.url).href); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8; G.add(ground('dark', R));
  const k = kit(); k.cyl(0.3, 0.34, 0.05, '#6b4a2c', [0, TOP + 0.02, 0], undefined, 48); k.cyl(0.03, 0.05, 0.2, '#c9a45a', [0, TOP + 0.13, 0]); G.add(k.mesh({ roughness: 0.5 }));
  const ax = new THREE.Group(); ax.position.y = cy; ax.rotation.z = -23.4 * Math.PI / 180; const arc = new THREE.Mesh(new THREE.TorusGeometry(r + 0.06, 0.018, 10, 64, Math.PI), new THREE.MeshStandardMaterial({ color: '#c9a45a', roughness: 0.4, metalness: 0.4 })); arc.rotation.z = -Math.PI / 2; arc.castShadow = true; arc.rotation.y = Math.PI; ax.add(arc);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 72, 48), new THREE.MeshStandardMaterial({ map: T, roughness: 0.75 })); ball.castShadow = ball.receiveShadow = true; ax.add(ball); G.add(ax); ball.rotation.y = 4.2; return { group: G, height: cy + r, step(dt) { ball.rotation.y += dt * 0.25; } };
}
