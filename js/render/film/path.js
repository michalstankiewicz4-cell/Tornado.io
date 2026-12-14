// PathKit — ścieżka ruchu przez punkty: krzywa Catmulla–Roma (dośrodkowa — bez pętelek przy nierównych odstępach)
// mierzona długością łuku, więc ruch ze stałą prędkością po ścieżce jest naprawdę stały. Krzywizna ze zmiany
// kierunku stycznej (znak: + w lewo, patrząc z góry przy jeździe wzdłuż ścieżki) — z niej skręt kół auta.
// makePath(points [[x, y, z] | [x, z]]) → { length, at(s) → { position, tangent }, curvature(s) }; cachedPath(points)
import * as THREE from '../../../vendor/three/three.module.js';

export function makePath(points) {
  const P = points.map((p) => (p.length === 2 ? new THREE.Vector3(p[0], 0, p[1]) : new THREE.Vector3(p[0], p[1], p[2])));
  if (P.length < 2) P.push(P[0].clone().add(new THREE.Vector3(0, 0, 1)));
  const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal');
  curve.arcLengthDivisions = Math.max(200, P.length * 60);
  const length = curve.getLength(), pos = new THREE.Vector3(), tan = new THREE.Vector3(), t2 = new THREE.Vector3();
  const u = (s) => Math.max(0, Math.min(1, s / length));
  return {
    length, points: P,
    at(s, out = { position: new THREE.Vector3(), tangent: new THREE.Vector3() }) { curve.getPointAt(u(s), out.position); curve.getTangentAt(u(s), out.tangent); return out; },
    // krzywizna (1/m) na płaszczyźnie: ze zmiany kierunku stycznej na odcinku ds
    curvature(s, ds = 0.5) {
      const a = Math.max(0, Math.min(length - ds, s - ds / 2));
      curve.getTangentAt(u(a), tan); curve.getTangentAt(u(a + ds), t2);
      tan.y = 0; t2.y = 0; tan.normalize(); t2.normalize();
      return (tan.z * t2.x - tan.x * t2.z) / ds;   // składowa y iloczynu wektorowego: + gdy kierunek skręca w stronę +X przy jeździe w +Z (lewa strona auta)
    },
    pos, tan,
  };
}
const cache = new Map();
export function cachedPath(points) {
  const k = JSON.stringify(points); let p = cache.get(k);
  if (!p) { p = makePath(points); cache.set(k, p); if (cache.size > 64) cache.delete(cache.keys().next().value); }
  return p;
}
