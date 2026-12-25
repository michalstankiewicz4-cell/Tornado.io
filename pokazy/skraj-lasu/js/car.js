// Stara terenówka własnego projektu: karoseria z profilu, wnętrze, koła z bieżnikiem, kurz i błoto.
import * as THREE from 'three/webgpu';
import { float, vec3, uv, positionWorld, positionLocal, mix, smoothstep, varying, attribute, sin, abs, normalWorld, step, fract } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Parts } from './house.js';
import { CAR, height } from './world.js';
import { noiseAt } from './shading.js';

export function makeCar(scene, env) {
  const P = new Parts(4), T = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
  const rb = (mat, w, h, d, x, y, z, rad = 0.02, col, rx = 0, ry = 0, rz = 0) => P.add(mat, new RoundedBoxGeometry(w, h, d, 3, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)), T(x, y, z, rx, ry, rz), col);
  const cyl = (mat, r0, r1, h, x, y, z, rx, col, seg = 24, ry = 0, rz = 0) => P.add(mat, new THREE.CylinderGeometry(r0, r1, h, seg), T(x, y, z, rx, ry, rz), col);
  const K = [0.018, 0.018, 0.019], G = [0.3, 0.3, 0.3];
  const W2 = 0.80, AX = 1.28, AR = 0.47, WY = 0.37;
  // dolna część nadwozia z wycięciami na koła
  const s = new THREE.Shape(); s.moveTo(-2.0, 0.5); s.lineTo(-2.06, 0.72); s.lineTo(-2.06, 1.06); s.lineTo(0.82, 1.07); s.quadraticCurveTo(1.5, 1.05, 1.93, 0.99); s.quadraticCurveTo(2.03, 0.97, 2.04, 0.88); s.lineTo(2.04, 0.55); s.lineTo(1.98, 0.48);
  s.lineTo(AX + AR, 0.44); s.absarc(AX, WY + 0.03, AR, 0.08, Math.PI - 0.08, false); s.lineTo(-AX + AR, 0.42); s.absarc(-AX, WY + 0.03, AR, 0.08, Math.PI - 0.08, false); s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: W2 * 2 - 0.06, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 22 }); body.translate(0, 0, -W2 + 0.03); P.add('paint', body);
  P.box('black', 3.5, 0.2, 1.1, 0, 0.45, 0, K); P.box('black', 1.05, 0.62, 1.5, AX, 0.72, 0, K); P.box('black', 1.05, 0.62, 1.5, -AX, 0.72, 0, K);
  // przetłoczenia, linia boczna, drzwi
  rb('paint', 1.02, 0.045, 1.06, 1.38, 1.055, 0, 0.022, undefined, 0, 0, -0.045);
  for (const z of [-1, 1]) {
    rb('paint', 3.98, 0.035, 0.03, 0, 0.93, z * (W2 + 0.003), 0.014); rb('trim', 1.62, 0.07, 0.035, 0.0, 0.60, z * (W2 + 0.006), 0.014, K);
    for (const x of [0.72, -0.12, -0.86]) P.box('trim', 0.007, x < -0.5 ? 0.46 : 0.6, 0.006, x, x < -0.5 ? 0.83 : 0.755, z * (W2 + 0.0008), K);
    P.box('trim', 1.6, 0.007, 0.006, -0.07, 0.462, z * (W2 + 0.0008), K);
    for (const x of [0.02, -0.76]) { rb('trim', 0.15, 0.032, 0.03, x, 0.985, z * (W2 + 0.018), 0.012, K); }
    for (const x of [AX, -AX]) { const f = new THREE.TorusGeometry(AR + 0.012, 0.042, 8, 30, Math.PI * 1.04); P.add('trim', f, T(x, WY + 0.02, z * (W2 + 0.004), 0, 0, -0.06), K); }
    rb('trim', 1.52, 0.05, 0.13, 0, 0.36, z * (W2 + 0.03), 0.02, K); // próg
    rb('trim', 0.09, 0.17, 0.2, 0.62, 1.2, z * (W2 + 0.14), 0.035, K); P.add('mirror', new THREE.PlaneGeometry(0.16, 0.13), T(0.573, 1.2, z * (W2 + 0.14), 0, -Math.PI / 2, 0)); P.box('trim', 0.03, 0.03, 0.1, 0.63, 1.15, z * (W2 + 0.02), K);
  }
  P.add('mirror', new THREE.CylinderGeometry(0.1, 0.1, 0.004, 20), T(-1.55, 0.86, W2 + 0.002, Math.PI / 2)); // klapka wlewu
  // kabina: boki z oknami lekko pochylone do środka
  const TOP = 1.74, side = new THREE.Shape(); side.moveTo(-2.06, 1.05); side.lineTo(-2.02, TOP - 0.05); side.quadraticCurveTo(-2.01, TOP, -1.95, TOP); side.lineTo(0.2, TOP); side.quadraticCurveTo(0.27, TOP, 0.31, TOP - 0.05); side.lineTo(0.8, 1.05); side.closePath();
  const hole = pts => { const h = new THREE.Path(); pts.forEach((p, i) => i ? h.lineTo(...p) : h.moveTo(...p)); h.closePath(); side.holes.push(h); return pts; };
  const wins = [hole([[-0.04, 1.11], [0.62, 1.11], [0.25, 1.66], [-0.04, 1.66]]), hole([[-0.82, 1.11], [-0.16, 1.11], [-0.16, 1.66], [-0.82, 1.66]]), hole([[-1.9, 1.13], [-0.96, 1.13], [-0.96, 1.64], [-1.87, 1.64]])];
  const lean = 0.11;
  for (const z of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(side, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 }); g.translate(0, -1.05, -0.015); P.add('paint', g, T(0, 1.05, z * (W2 - 0.03), -z * lean));
    for (const w of wins) { const sh = new THREE.Shape(w.map(p => new THREE.Vector2(p[0], p[1] - 1.05))), m = T(0, 1.05, z * (W2 - 0.032), -z * lean); P.add('glass', new THREE.ShapeGeometry(sh), m); const c = [w.reduce((a, p) => a + p[0], 0) / 4, w.reduce((a, p) => a + p[1], 0) / 4 - 1.05]; const o = new THREE.Shape(w.map(p => new THREE.Vector2(c[0] + (p[0] - c[0]) * 1.045, c[1] + (p[1] - 1.05 - c[1]) * 1.06))); o.holes.push(new THREE.Path(w.map(p => new THREE.Vector2(c[0] + (p[0] - c[0]) * 0.97, c[1] + (p[1] - 1.05 - c[1]) * 0.96)))); const e = new THREE.ExtrudeGeometry(o, { depth: 0.012, bevelEnabled: false }); e.translate(0, 0, z > 0 ? 0.018 : -0.03); P.add('trim', e, m, K); }
  }
  const tw = W2 - 0.03 - Math.tan(lean) * (TOP - 1.05); rb('paint', 2.3, 0.075, tw * 2 + 0.07, -0.87, TOP + 0.008, 0, 0.036); for (const z of [-0.45, -0.15, 0.15, 0.45]) rb('paint', 1.9, 0.02, 0.05, -0.87, TOP + 0.048, z, 0.009);
  for (const z of [-1, 1]) { rb('trim', 1.9, 0.025, 0.03, -0.87, TOP + 0.13, z * 0.6, 0.01, K); for (const x of [-1.7, -0.87, -0.05]) P.box('trim', 0.03, 0.1, 0.03, x, TOP + 0.08, z * 0.6, K); } for (const x of [-1.6, -0.87, -0.15]) rb('trim', 0.05, 0.02, 1.22, x, TOP + 0.14, 0, 0.009, K);
  // przednia szyba i tył
  const wsA = Math.atan2(0.49, TOP - 0.05 - 1.05), wsL = Math.hypot(0.49, TOP - 0.1);
  const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); return g; };
  P.add('glass', quad([0.79, 1.07, 0.72], [0.79, 1.07, -0.72], [0.32, 1.7, -tw + 0.02], [0.32, 1.7, tw - 0.02]));
  const bar = (a, b, r, mat = 'paint', c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8); P.add(mat, g, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), new THREE.Vector3(1, 1, 1)), c); };
  for (const z of [-1, 1]) bar([0.8, 1.06, z * 0.75], [0.3, 1.72, z * tw], 0.034); bar([0.8, 1.075, -0.75], [0.8, 1.075, 0.75], 0.022, 'trim', K); bar([0.31, 1.71, -tw], [0.31, 1.71, tw], 0.03);
  for (const z of [-0.32, 0.3]) { bar([0.84, 1.09, z], [0.64, 1.3, z + 0.34], 0.008, 'trim', K); }
  P.add('glass', new THREE.PlaneGeometry(1.18, 0.5), T(-2.045, 1.38, 0, 0, -Math.PI / 2)); rb('paint', 0.05, 0.08, 1.36, -2.03, 1.69, 0, 0.02); rb('paint', 0.05, 0.1, 1.5, -2.045, 1.1, 0, 0.02); for (const z of [-1, 1]) rb('paint', 0.05, 0.62, 0.12, -2.035, 1.38, z * 0.66, 0.02, undefined, -z * lean);
  // przód: atrapa, lampy, zderzak
  rb('trim', 0.05, 0.3, 1.44, 2.056, 0.79, 0, 0.02, K); for (let i = 0; i < 5; i++) rb('trim', 0.035, 0.022, 0.82, 2.084, 0.69 + i * 0.05, 0, 0.008, [0.05, 0.05, 0.05]);
  for (const z of [-1, 1]) {
    cyl('chrome', 0.118, 0.118, 0.05, 2.078, 0.79, z * 0.56, 0, undefined, 32, 0, Math.PI / 2); cyl('reflector', 0.1, 0.05, 0.05, 2.084, 0.79, z * 0.56, 0, undefined, 32, 0, -Math.PI / 2); const l = new THREE.SphereGeometry(0.14, 24, 10, 0, 6.283, 0, 0.79); P.add('lens', l, T(2.0, 0.79, z * 0.56, 0, 0, -Math.PI / 2));
    rb('amber', 0.05, 0.075, 0.13, 2.066, 0.985 - 0.36, z * 0.62, 0.015); rb('red', 0.04, 0.24, 0.1, -2.075, 0.86, z * 0.7, 0.014); rb('amber', 0.042, 0.07, 0.1, -2.077, 0.945, z * 0.7, 0.012);
    rb('trim', 0.1, 0.08, 0.05, 2.26, 0.62, z * 0.35, 0.015, K);
  }
  rb('bumper', 0.15, 0.17, 1.72, 2.17, 0.51, 0, 0.035, K); rb('bumper', 0.13, 0.16, 1.68, -2.14, 0.5, 0, 0.035, K); rb('plate', 0.012, 0.11, 0.5, 2.252, 0.51, 0, 0.004); rb('plate', 0.012, 0.11, 0.5, -2.1, 0.72, 0.38, 0.004);
  for (const z of [-1, 1]) { P.add('chrome', new THREE.TorusGeometry(0.045, 0.013, 8, 18), T(2.26, 0.42, z * 0.42, 0, 0, 0)); }
  // wnętrze
  for (const z of [-0.36, 0.36]) { rb('seat', 0.5, 0.16, 0.48, -0.12, 0.98, z, 0.05); rb('seat', 0.15, 0.62, 0.47, -0.42, 1.28, z, 0.05, undefined, 0, 0, 0.18); rb('seat', 0.1, 0.17, 0.26, -0.5, 1.64, z, 0.04, undefined, 0, 0, 0.15); } rb('seat', 0.15, 0.55, 1.2, -1.2, 1.22, 0, 0.05, undefined, 0, 0, 0.15); rb('seat', 0.36, 0.2, 1.36, 0.56, 1.05, 0, 0.05);
  P.add('trim', new THREE.TorusGeometry(0.17, 0.014, 8, 28), T(0.27, 1.19, 0.36, 0, Math.PI / 2 - 0.0, 0.0), K); P.box('seat', 2.6, 0.02, 1.4, -0.7, 0.95, 0, undefined);
  // koła
  const wheel = (x, y, z, sg, spare) => {
    const m0 = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, spare ? -Math.PI / 2 : sg > 0 ? 0 : Math.PI, 0)).setPosition(x, y, z), at = m => m0.clone().multiply(m);
    const prof = [[0.215, -0.1], [0.25, -0.112], [0.325, -0.108], [0.355, -0.088], [0.364, -0.06], [0.366, 0.06], [0.355, 0.088], [0.325, 0.108], [0.25, 0.112], [0.215, 0.1]].map(p => new THREE.Vector2(...p)); const t = new THREE.LatheGeometry(prof, 44); t.rotateX(Math.PI / 2); P.add('tyre', t, at(new THREE.Matrix4()), K);
    for (let i = 0; i < 40; i++) for (const k of [-1, 1]) { const a = (i + (k > 0 ? 0.5 : 0)) / 40 * 6.283, g = new THREE.BoxGeometry(0.036, 0.02, 0.085); P.add('tyre', g, at(new THREE.Matrix4().makeRotationZ(a).multiply(T(0, 0.369, k * 0.05, 0, k * 0.35, 0))), K); if (!(i % 2)) P.add('tyre', new THREE.BoxGeometry(0.05, 0.045, 0.018), at(new THREE.Matrix4().makeRotationZ(a).multiply(T(0, 0.338, k * 0.1, k * 0.35))), K); }
    const rim = new THREE.LatheGeometry([[0.0, 0.062], [0.06, 0.06], [0.085, 0.04], [0.15, 0.028], [0.17, 0.05], [0.19, 0.055], [0.205, 0.03], [0.21, 0.085], [0.222, 0.098], [0.224, 0.085], [0.214, -0.1]].map(p => new THREE.Vector2(...p)), 40); rim.rotateX(Math.PI / 2); P.add('rim', rim, at(new THREE.Matrix4()));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; P.add('black', new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12).rotateX(Math.PI / 2), at(T(Math.cos(a) * 0.162, Math.sin(a) * 0.162, 0.04)), K); if (i < 5) P.add('chrome', new THREE.CylinderGeometry(0.011, 0.011, 0.02, 6).rotateX(Math.PI / 2), at(T(Math.cos(a * 2) * 0.07, Math.sin(a * 2) * 0.07, 0.058))); }
    P.add('black', new THREE.CylinderGeometry(0.04, 0.045, 0.03, 18).rotateX(Math.PI / 2), at(T(0, 0, 0.07)), K);
  };
  for (const x of [AX, -AX]) for (const z of [-1, 1]) wheel(x, WY, z * 0.72, z); wheel(-2.2, 0.98, -0.12, 1, true);

  const g = new THREE.Group(), y0 = (x, z) => { const c = Math.cos(CAR.rot), q = Math.sin(CAR.rot); return height(CAR.x + x * c + z * q, CAR.z - x * q + z * c); };
  const f = y0(AX, 0), b = y0(-AX, 0), l = y0(0, 0.7), r = y0(0, -0.7); g.position.set(CAR.x, (f + b + l + r) / 4 - 0.02, CAR.z); g.rotation.set(Math.atan2(r - l, 1.4) , CAR.rot, Math.atan2(f - b, AX * 2), 'YXZ'); scene.add(g); g.updateMatrixWorld();

  const E = { envMap: env, envMapIntensity: 1 }, mat = (o, c) => { const m = new THREE.MeshStandardNodeMaterial({ ...E, ...o }); if (c) m.colorNode = c; return m; };
  const lp = varying(positionLocal), n = noiseAt(lp.xy.mul(0.7).add(lp.z.mul(0.37))), n2 = noiseAt(lp.xz.mul(1.9).add(lp.y)), up = normalWorld.y.clamp();
  const mud = smoothstep(0.82, 0.34, lp.y.add(n.r.sub(0.5).mul(0.75)).add(n2.b.sub(0.5).mul(0.25))), dust = up.mul(0.24).add(0.07).mul(n.g.mul(1.3).add(0.3)), MUD = vec3(0.185, 0.145, 0.1);
  const paint = new THREE.MeshPhysicalNodeMaterial({ ...E, side: THREE.DoubleSide }); const red = mix(vec3(0.185, 0.012, 0.01), vec3(0.24, 0.032, 0.022), n.r.mul(up).mul(1.3).clamp());
  paint.colorNode = mix(mix(red, MUD, dust), MUD.mul(n2.b.mul(0.6).add(0.65)), mud.mul(0.88)); paint.roughnessNode = mix(n.b.mul(0.16).add(0.3), 0.95, mud.max(dust)); paint.clearcoatNode = mud.oneMinus().mul(0.75); paint.clearcoatRoughnessNode = n2.r.mul(0.12).add(0.05);
  const dirty = c => mix(c, MUD.mul(0.8), mud.mul(0.7).max(dust.mul(0.6))), vc = varying(attribute('color', 'vec3'));
  const glass = new THREE.MeshPhysicalNodeMaterial({ ...E, transparent: true, side: THREE.DoubleSide, metalness: 0, roughness: 0.03, depthWrite: true }); glass.colorNode = mix(vec3(0.012, 0.018, 0.016), vec3(0.3, 0.27, 0.22), n2.r.sub(0.45).clamp()); glass.opacityNode = n2.r.mul(0.25).add(0.42); glass.specularIntensity = 1; glass.ior = 2.0;
  P.build({
    paint, glass, trim: mat({ roughness: 0.6 }, dirty(vc)), black: mat({ roughness: 0.95, envMapIntensity: 0.15 }, vc), bumper: mat({ roughness: 0.5 }, dirty(vc.mul(1.3))), tyre: mat({ roughness: 0.92 }, mix(vc.mul(1.5), MUD.mul(0.62), n2.r.mul(0.9))), rim: mat({ roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide }, mix(vec3(0.5), MUD, n.r.mul(0.75))),
    chrome: mat({ roughness: 0.2, metalness: 1 }, vec3(0.6)), mirror: mat({ roughness: 0.05, metalness: 1 }, vec3(0.7)), reflector: mat({ roughness: 0.16, metalness: 1, side: THREE.DoubleSide }, vec3(0.85)), lens: mat({ roughness: 0.06, transparent: true, opacity: 0.35 }, vec3(0.5)), amber: mat({ roughness: 0.15 }, vec3(0.62, 0.17, 0.01)), red: mat({ roughness: 0.15 }, vec3(0.34, 0.012, 0.01)), seat: mat({ roughness: 0.95, envMapIntensity: 0.25 }, vec3(0.035, 0.034, 0.032)),
    plate: mat({ roughness: 0.4 }, mix(vec3(0.62), vec3(0.02), step(0.35, sin(uv().x.mul(46)).mul(0.5).add(0.5)).mul(step(0.25, uv().y)).mul(step(uv().y, 0.75)).mul(step(0.14, uv().x)).mul(step(uv().x, 0.92)))),
  }, g);
}
