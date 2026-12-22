// Widok szkieletu zwierzęcia LifeKit (chomik, gołąb): kreska od stawu do stawu nadrzędnego (kości, którymi rusza ruch)
// i kropka w każdym stawie, na wierzchu sierści albo piór. Kolory: tułów żółty, lewa strona niebieska, prawa różowa
// (z nazwy kości: „…L”, „…R”, „…LF”, „…RH”). tips: [[kość, x, y, z]] — kreski do końców bez stawu (nos, palce).
import * as THREE from '../../../vendor/three/three.module.js';

export function makeBoneView(scene) {
  const g = new THREE.Group(), N = 64, mat = () => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false });
  const lines = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), mat(), N), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mat(), N);
  lines.renderOrder = 1000; dots.renderOrder = 1001; for (const m of [lines, dots]) { m.frustumCulled = false; g.add(m); } scene.add(g); g.visible = false;
  const COL = { body: new THREE.Color('#ffd36a'), L: new THREE.Color('#5fd0ff'), R: new THREE.Color('#ff7f9a') }, UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), M = new THREE.Matrix4();
  const colorOf = (name) => (/L[FH]?$/.test(name) ? COL.L : /R[FH]?$/.test(name) ? COL.R : COL.body);
  return { group: g, update(on, root, skeleton, tips, px) {
    g.visible = on; if (!on) return;
    root.updateMatrixWorld(true); const w = Math.max(0.0003, px * 1.3); let n = 0, k = 0;
    const line = (c) => { d.subVectors(b, a); const l = d.length(); if (l < 1e-6) return; M.compose(a, q.setFromUnitVectors(UP, d.divideScalar(l)), sc.set(w, l, w)); lines.setMatrixAt(n, M); lines.setColorAt(n++, c); };
    for (const o of skeleton.bones) {
      const c = colorOf(o.name); o.getWorldPosition(b); M.compose(b, q.identity(), sc.setScalar(w * 2.4)); dots.setMatrixAt(k, M); dots.setColorAt(k++, c);
      if (o.parent && o.parent.isBone) { o.parent.getWorldPosition(a); line(c); }
    }
    for (const [name, x, y, z] of tips) { const o = skeleton.byName[name]; o.getWorldPosition(a); o.localToWorld(b.set(x, y, z)); line(colorOf(name)); }
    lines.count = n; dots.count = k; for (const m of [lines, dots]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  } };
}
