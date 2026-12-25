// Niebo z chmurami, światło słońca i nieba.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, positionWorld, positionLocal, mix, smoothstep, dot, max, exp, time, cameraPosition } from 'three/tsl';
import { SUN } from './world.js';
import { U, noiseAt, noiseLod } from './shading.js';

export const skyColor = (d, clouds = true) => Fn(() => {
  const y = d.y.max(0), s = dot(d, vec3(SUN)).clamp();
  const c = mix(vec3(1.45, 1.75, 2.1), vec3(0.2, 0.52, 1.35), y.pow(0.42)).toVar();
  c.addAssign(vec3(1.5, 1.2, 0.85).mul(s.pow(7).mul(0.55))); c.addAssign(vec3(3.2, 2.7, 2.0).mul(s.pow(70)));
  if (clouds) {
    const p = d.xz.div(y.add(0.13)).mul(0.055).add(time.mul(0.00035)), q = vec2(SUN.x, SUN.z).mul(0.012);
    const f = v => noiseLod(v).a.mul(0.62).add(noiseLod(v.mul(3.1).add(0.3)).r.mul(0.27)).add(noiseLod(v.mul(9.3)).b.mul(0.11));
    const a = f(p), b = f(p.add(q)), k = smoothstep(0.535, 0.7, a), lit = smoothstep(-0.05, 0.075, a.sub(b)).mul(0.55).add(0.55).sub(k.mul(0.14));
    const cc = mix(vec3(1.35, 1.5, 1.75), vec3(5.4, 5.1, 4.7), lit).add(vec3(5, 4.4, 3.6).mul(s.pow(9)).mul(k.oneMinus()));
    c.assign(mix(c, cc, k.mul(smoothstep(0.02, 0.16, y)).mul(0.92)));
    c.addAssign(vec3(1, 0.92, 0.78).mul(smoothstep(0.99965, 0.9999, s)).mul(900).mul(k.oneMinus()));
  }
  return c;
})();

export function makeSky(scene) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  m.colorNode = skyColor(positionLocal.normalize());
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 40, 24), m); sky.frustumCulled = false; sky.renderOrder = -10; sky.layers.enable(2); scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.color.copy(U.sunColor.value); sun.position.copy(SUN).multiplyScalar(100); sun.castShadow = true; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(new THREE.Color(0.62, 0.8, 1.15), new THREE.Color(0.34, 0.32, 0.15), 2.3); scene.add(hemi);
  return { sky, sun, hemi };
}
