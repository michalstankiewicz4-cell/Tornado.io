// Dodatki przy ścieżce: ruina ceglanego murku, ławka w lesie i strzałka „kierunek zwiedzania”.
import * as THREE from 'three/webgpu';
import { vec2, vec3, texture, uv, attribute, positionWorld, normalMap, mix, smoothstep, varying } from 'three/tsl';
import { Parts } from './house.js';
import { height, PROPS } from './world.js';
import { rng, noise, smooth, clamp, lerp } from './util.js';
import { noiseAt, canopyAO, mossy } from './shading.js';

// strzałka: tekstura z napisem, górna połowa = przód, dolna = tył
const BW = 1.5, BH = 0.44, TIP = 0.3;
function signTexture() {
  const W = 1536, H = 450, c = document.createElement('canvas'); c.width = W; c.height = H * 2;
  const x = c.getContext('2d'), r = rng(17);
  for (let s = 0; s < 2; s++) {
    const y0 = s * H, mid = W * (0.5 + (s ? 1 : -1) * TIP / BW * 0.36);
    x.fillStyle = 'rgb(38,66,46)'; x.fillRect(0, y0, W, H);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '18,34,24' : '70,98,72'},${r.range(0.04, 0.16)})`; x.fillRect(r() * W, y0 + r() * H, r.range(80, 700), r.range(1, 5)); }
    x.fillStyle = 'rgb(236,228,200)'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 158px "Barlow Condensed","Arial Narrow",Arial,sans-serif';
    x.fillText('KIERUNEK', mid, y0 + H * 0.31, W * 0.7); x.fillText('ZWIEDZANIA', mid, y0 + H * 0.71, W * 0.7);
    // łuszcząca się farba odsłania drewno
    for (let i = 0; i < 420; i++) { const e = r() < 0.6, px = r() * W, py = e ? (r() < 0.5 ? r() * r() * 46 : H - r() * r() * 46) : r() * H, q = r.range(1, e ? 9 : 3.5); x.fillStyle = `rgba(${r.pick(['126,108,86', '98,82,64', '146,130,106'])},.85)`; x.beginPath(); x.ellipse(px, y0 + py, q * r.range(1, 4), q * 0.6, 0, 0, 7); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function makeProps(T, scene) {
  const P = new Parts(77), r = P.r, cols = [], M4 = () => new THREE.Matrix4();
  const frame = o => { const m = M4().makeRotationY(o.rot); m.setPosition(o.x, height(o.x, o.z), o.z); return m; };
  const world = (m, x, z) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(m); return [v.x, v.z]; };

  // --- murek ---
  const W = PROPS.wall, wm = frame(W), y0 = height(W.x, W.z);
  const ground = (x, z) => height(...world(wm, x, z)) - y0;
  // wyszczerbiona cegła: wierzchołki skrzynki lekko przesunięte, wspólnie dla sąsiednich ścian
  const brick = (w, h, d, chip) => {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, u = g.attributes.uv, off = new Map(), o1 = r() * 5, o2 = r() * 5;
    for (let i = 0; i < p.count; i++) { const k = `${p.getX(i) > 0}${p.getY(i) > 0}${p.getZ(i) > 0}`; if (!off.has(k)) { const c = r() < chip ? r.range(0.12, 0.4) : 0.02; off.set(k, [1 - r() * c, 1 - r() * c, 1 - r() * c]); } const q = off.get(k); p.setXYZ(i, p.getX(i) * q[0], p.getY(i) * q[1], p.getZ(i) * q[2]); u.setXY(i, u.getX(i) * 0.16 + o1, u.getY(i) * 0.08 + o2); }
    const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
  };
  const red = () => { const m = r.range(0.7, 1.15), t = r(); return t < 0.1 ? [0.13 * m, 0.075 * m, 0.06 * m] : t < 0.24 ? [0.37 * m, 0.2 * m, 0.125 * m] : [0.31 * m, 0.115 * m, 0.07 * m]; };
  const BL = 0.262, BR = 0.077;
  // top(x) = wysokość ruiny; open = otwór okienny
  const wall = (len, top, place, open) => {
    const n = Math.round(len / BL);
    for (let j = 0; j < 27; j++) for (let i = 0; i <= n; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * BL, y = j * BR - 0.24, gone = top(x) + (noise(i * 0.9 + 3, j * 0.8) - 0.5) * 0.24; if (x > len || y > gone) continue;
      if (open && y > open[2] && y < open[3] && x > open[0] && x < open[1]) continue;
      const edge = y > gone - 0.13;
      for (const s of [-1, 1]) {
        if (edge && r() < 0.35) continue;
        const [px, pz, a] = place(x, s * 0.066), m = M4().makeRotationFromEuler(new THREE.Euler(edge ? r.range(-0.05, 0.05) : r.range(-0.008, 0.008), a + (edge ? r.range(-0.14, 0.14) : r.range(-0.01, 0.01)), edge ? r.range(-0.05, 0.05) : 0));
        m.setPosition(px, y + BR / 2, pz + r.range(-0.003, 0.003)); P.add('brick', brick(0.25, 0.066, 0.122, edge ? 0.5 : 0.1), m, red());
        if (!edge) { const q = M4().makeRotationY(a); q.setPosition(px, y + BR / 2, pz); const v = r.range(0.75, 1.05); P.box('mortar', BL + 0.002, BR + 0.002, 0.108, 0, 0, 0, [0.3 * v, 0.28 * v, 0.24 * v]); P.g.mortar.at(-1).applyMatrix4(M4().multiplyMatrices(P.stack, q).multiply(M4().copy(P.stack).invert())); }
      }
    }
    for (let x = 0; x < len; x += 0.28) if (top(x) > 0.35) { const [px, pz] = place(x, 0); cols.push([...world(wm, px, pz), 0.42]); }
  };
  P.stack.copy(wm);
  const L = 6.4, prof = x => { const a = 1.62 - 0.35 * smooth(1.2, 0, x), gap = smooth(0.95, 0.2, Math.abs(x - 4.35)); return lerp(a, 0.12, gap) - smooth(4.9, 6.5, x) * 0.85 + (noise(x * 1.7, 4) - 0.5) * 0.5; };
  wall(L, prof, (x, o) => [x - L / 2, o, 0], [1.55, 2.6, 0.62, 1.38]);
  P.box('stone', 1.35, 0.11, 0.27, 2.08 - L / 2, 1.43, 0, [0.36, 0.34, 0.3], 0, 0, -0.025); // nadproże
  wall(2.6, x => 1.45 - x * 0.52 + (noise(x * 2.1, 9) - 0.5) * 0.4, (x, o) => [-L / 2 + o, -x - 0.14, Math.PI / 2]);
  // gruz: stos pod wyłomem i cegły rozrzucone w trawie
  for (let i = 0; i < 250; i++) {
    const pile = i < 175, a = r() * 6.283, q = Math.sqrt(-2 * Math.log(r() + 1e-3)), x = pile ? 1.15 + Math.cos(a) * q * 0.5 : r.range(-3.9, 4.6), z = pile ? 0.42 + Math.sin(a) * q * 0.42 : r.range(-1.7, 1.9);
    if (!pile && Math.abs(z) < 0.2) continue;
    const heap = pile ? 0.36 * Math.exp(-((x - 1.15) ** 2 + (z - 0.4) ** 2) * 1.5) * r() : 0, half = r() < 0.5 ? r.range(0.35, 0.7) : 1, tilt = pile ? 0.55 : 0.2;
    const m = M4().makeRotationFromEuler(new THREE.Euler(r.range(-tilt, tilt), r() * 6.283, r.range(-tilt, tilt))); m.setPosition(x, ground(x, z) + 0.022 + heap, z);
    if (r() < 0.16) { const v = r.range(0.7, 1); P.add('mortar', brick(r.range(0.06, 0.17), r.range(0.04, 0.09), r.range(0.06, 0.13), 0.9), m, [0.31 * v, 0.29 * v, 0.25 * v]); } else P.add('brick', brick(0.25 * half, 0.066, 0.122, 0.55), m, red());
  }
  cols.push([...world(wm, 1.15, 0.5), 0.55]);

  // --- ławka: dwa pieńki, siedzisko z bali, oparcie z desek ---
  const B = PROPS.bench, bm = frame(B); P.stack.copy(bm); const by = height(B.x, B.z), g2 = x => height(...world(bm, x, 0)) - by, wc = () => { const m = r.range(0.78, 1.12); return [0.265 * m, 0.225 * m, 0.17 * m]; };
  for (const x of [-0.68, 0.68]) {
    P.box('wood', 0.13, 0.56, 0.4, x, g2(x) + 0.14, 0, wc()); P.box('wood', 0.09, 1.12, 0.075, x, g2(x) + 0.42, -0.235, wc(), -0.17);
  }
  for (let i = 0; i < 3; i++) P.box('wood', 1.86, 0.052, 0.138, r.range(-0.012, 0.012), 0.45 + r.range(-0.003, 0.003), -0.14 + i * 0.15, wc(), r.range(-0.012, 0.012), r.range(-0.004, 0.004), 0);
  for (const [y, z] of [[0.68, -0.222], [0.86, -0.252]]) P.box('wood', 1.86, 0.135, 0.036, r.range(-0.015, 0.015), y, z, wc(), -0.17, 0, r.range(-0.006, 0.006));
  for (const x of [-0.68, 0.68]) { for (let i = 0; i < 3; i++) P.add('metal', new THREE.CylinderGeometry(0.011, 0.011, 0.006, 10), M4().makeTranslation(x, 0.479, -0.14 + i * 0.15), [0.1, 0.075, 0.055]); }
  for (const x of [-0.7, -0.25, 0.25, 0.7]) cols.push([...world(bm, x, -0.03), 0.5]);

  // --- drogowskaz ---
  const S = PROPS.sign; P.stack.copy(frame(S)); P.stack.multiply(M4().makeRotationZ(0.022));
  P.add('wood', new THREE.CylinderGeometry(0.05, 0.062, 2.35, 12), M4().makeTranslation(-0.22, 0.85, 0), [0.25, 0.205, 0.155]);
  P.add('wood', new THREE.ConeGeometry(0.056, 0.07, 12), M4().makeTranslation(-0.22, 2.06, 0), [0.23, 0.19, 0.14]);
  const sh = new THREE.Shape(); sh.moveTo(-BW / 2, -BH / 2); sh.lineTo(BW / 2 - TIP, -BH / 2); sh.lineTo(BW / 2, 0); sh.lineTo(BW / 2 - TIP, BH / 2); sh.lineTo(-BW / 2, BH / 2); sh.closePath();
  const ar = new THREE.ExtrudeGeometry(sh, { depth: 0.028, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }), ap = ar.attributes.position, an = ar.attributes.normal, au = ar.attributes.uv;
  for (let i = 0; i < ap.count; i++) { const u = clamp(ap.getX(i) / BW + 0.5, 0.004, 0.996), v = clamp(ap.getY(i) / BH + 0.5, 0.01, 0.99), back = an.getZ(i) < -0.5; au.setXY(i, back ? 1 - u : u, (back ? v : v + 1) / 2); }
  P.add('sign', ar, M4().makeTranslation(0.12, 1.66, 0.056));
  for (const y of [1.55, 1.77]) P.add('metal', new THREE.CylinderGeometry(0.013, 0.013, 0.008, 10).rotateX(Math.PI / 2), M4().makeTranslation(-0.22, y, 0.092), [0.32, 0.3, 0.27]);
  cols.push([S.x, S.z, 0.32]);

  // --- materiały ---
  const vc = varying(attribute('color', 'vec3')), n = noiseAt(positionWorld.xz.mul(0.43).add(positionWorld.y.mul(0.37))), n2 = noiseAt(positionWorld.xy.mul(1.7).add(positionWorld.z.mul(1.3)));
  const mat = (color, nor, ns, o = {}) => { const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.93, ...o }); m.colorNode = color; if (nor) m.normalNode = normalMap(texture(nor, uv()).mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(ns)); m.aoNode = canopyAO(0.5); return m; };
  const lime = smoothstep(0.55, 0.72, n.r.mul(0.6).add(n2.b.mul(0.4))).mul(0.5);
  P.build({
    brick: mat(mossy(mix(vc.mul(n2.b.mul(0.9).add(0.55)), vec3(0.34, 0.31, 0.27), lime), -0.02), T.dirt.nor, 1.1),
    mortar: mat(mossy(vc.mul(n2.b.mul(0.8).add(0.55)), 0.02), T.dirt.nor, 1.2), stone: mat(mossy(vc.mul(n2.r.mul(0.7).add(0.6)), 0.02), T.dirt.nor, 1),
    wood: mat(mossy(texture(T.wood.map, uv()).rgb.mul(1.45).mul(vc).mul(n.r.mul(0.7).add(0.62)), -0.1), T.wood.nor, 1.3), metal: mat(vc, null, 0, { roughness: 0.6, metalness: 0.5 }),
    sign: mat(texture(signTexture(), uv()).rgb.mul(n.r.mul(0.5).add(0.72)), null, 0, { roughness: 0.7 }),
  }, scene);
  return cols;
}
