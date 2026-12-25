// Drewniany domek: każda deska, dachówka i sztacheta to osobna bryła.
import * as THREE from 'three/webgpu';
import { float, vec2, vec3, texture, uv, attribute, positionWorld, normalWorld, normalMap, mix, smoothstep, varying, positionLocal } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, lerp, clamp } from './util.js';
import { HOUSE, height, PATH } from './world.js';
import { noiseAt, canopyAO } from './shading.js';
import { Mesher } from './trees.js';

export class Parts {
  constructor(seed) { this.g = {}; this.r = rng(seed); this.stack = new THREE.Matrix4(); }
  add(mat, geo, m, col = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); g.applyMatrix4(this.stack);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); (this.g[mat] ||= []).push(g); return this;
  }
  // pudełko z UV w metrach, słój wzdłuż najdłuższej osi
  box(mat, w, h, d, x, y, z, col, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ax = w >= h && w >= d ? 0 : h >= d ? 1 : 2, o1 = this.r() * 9, o2 = this.r() * 9;
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)], q = [n.getX(i), n.getY(i), n.getZ(i)], na = Math.abs(q[0]) > 0.5 ? 0 : Math.abs(q[1]) > 0.5 ? 1 : 2; const a = na === ax ? (ax + 1) % 3 : ax, b = 3 - na - a; u.setXY(i, c[a] * 0.55 + o1, c[b] * 0.55 * 2 + o2); }
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)); m.setPosition(x, y, z); return this.add(mat, g, m, col);
  }
  build(mats, scene) { for (const k in this.g) { const g = mergeGeometries(this.g[k]); const m = new THREE.Mesh(g, mats[k]); m.castShadow = !mats[k].transparent; m.receiveShadow = true; scene.add(m); } }
}
const vcol = () => varying(attribute('color', 'vec3'));

export function makeHouse(T, scene, env) {
  const P = new Parts(12), r = P.r, base = new THREE.Matrix4().makeRotationY(HOUSE.rot); base.setPosition(HOUSE.x, HOUSE.y, HOUSE.z);
  const W = HOUSE.w, D = HOUSE.d, F = 0.38, H = 2.75, R = 2.35; // F = wysokość podmurówki
  const wall = () => { const m = r.range(0.72, 1.12), g = r.range(-0.03, 0.05); return [0.30 * m, (0.215 + g * 0.4) * m, (0.145 + g) * m]; };
  const white = () => { const m = r.range(0.82, 1); return [0.72 * m, 0.7 * m, 0.64 * m]; };
  P.stack.copy(base);
  P.box('stone', W + 0.16, F + 0.7, D + 0.16, 0, F / 2 - 0.35, 0, [1, 1, 1]);
  P.box('dark', W - 0.7, H, D - 0.7, 0, F + H / 2, 0, [0.05, 0.042, 0.035]);
  const siding = (mat, L, open, gable) => {
    P.stack.copy(base).multiply(mat); const bh = 0.165, rows = Math.ceil((H + (gable ? R : 0)) / bh);
    for (let i = 0; i < rows; i++) {
      const y = i * bh, half = y < H ? L / 2 : (L / 2) * (1 - (y + bh * 0.5 - H) / R); if (half < 0.12) continue;
      let seg = [[-half, half]]; for (const o of open) if (y + bh > o.y - 0.03 && y < o.y + o.h + 0.03) seg = seg.flatMap(([a, b]) => { const l = o.x - o.w / 2 - 0.03, q = o.x + o.w / 2 + 0.03; return [[a, Math.min(b, l)], [Math.max(a, q), b]].filter(s => s[1] - s[0] > 0.02); });
      for (const [a, b] of seg) { let x = a; while (x < b - 0.02) { const e = Math.min(b, x + r.range(2.2, 4.4)), q = b - e < 0.5 ? b : e; P.box('wood', q - x - 0.004, bh + 0.022, 0.026, (x + q) / 2, F + y + bh / 2, r.range(-0.002, 0.003), wall(), 0.085 + r.range(-0.01, 0.01), 0, r.range(-0.0016, 0.0016)); x = q; } }
    }
    for (const o of open) {
      const y0 = F + o.y, cy = y0 + o.h / 2, t = 0.1;
      P.box('paint', o.w + t * 2 + 0.06, t, 0.06, o.x, y0 + o.h + t / 2, 0.035, white()); P.box('paint', t, o.h, 0.055, o.x - o.w / 2 - t / 2, cy, 0.034, white()); P.box('paint', t, o.h, 0.055, o.x + o.w / 2 + t / 2, cy, 0.034, white());
      if (o.door) {
        for (let k = 0; k < 6; k++) P.box('door', o.w / 6 - 0.006, o.h, 0.045, o.x - o.w / 2 + (k + 0.5) * o.w / 6, cy, -0.045, [0.10 * r.range(0.8, 1.15), 0.155 * r.range(0.85, 1.1), 0.125]);
        for (const q of [0.35, 1.05, 1.75]) P.box('door', o.w - 0.08, 0.11, 0.03, o.x, y0 + q, -0.014, [0.09, 0.14, 0.112]);
        P.box('metal', 0.03, 0.17, 0.02, o.x + o.w / 2 - 0.11, y0 + 1.03, 0.006, [0.1, 0.1, 0.1]); P.box('metal', 0.13, 0.02, 0.022, o.x + o.w / 2 - 0.15, y0 + 1.07, 0.04, [0.3, 0.27, 0.2]);
        P.box('wood', o.w + 0.1, 0.05, 0.2, o.x, y0 - 0.02, 0.02, [0.3, 0.26, 0.2]);
      } else {
        P.box('paint', o.w + 0.3, 0.045, 0.15, o.x, y0 - 0.02, 0.07, white());
        for (const s of [-1, 1]) { P.box('paint', 0.05, o.h, 0.04, o.x + s * (o.w / 2 - 0.025), cy, -0.03, white()); P.box('paint', o.w, 0.05, 0.04, o.x, cy + s * (o.h / 2 - 0.025), -0.03, white()); }
        P.box('paint', 0.055, o.h, 0.042, o.x, cy, -0.028, white()); P.box('paint', o.w, 0.03, 0.036, o.x, cy + o.h * 0.18, -0.03, white());
        P.add('glass', new THREE.PlaneGeometry(o.w, o.h), new THREE.Matrix4().makeTranslation(o.x, cy, -0.035));
        for (const s of [-1, 1]) for (let k = 0; k < 7; k++) P.box('cloth', 0.05, o.h * 0.96, 0.02, o.x + s * (o.w / 2 - 0.03 - k * 0.04), cy, -0.14 - (k % 2) * 0.025, [0.62, 0.58, 0.5], 0, (k % 2 ? 1 : -1) * 0.7);
      }
    }
  };
  const M = (x, z, a) => { const m = new THREE.Matrix4().makeRotationY(a); m.setPosition(x, 0, z); return m; };
  const win = (x, w = 1.15) => ({ x, y: 0.85, w, h: 1.2 });
  siding(M(0, D / 2, 0), W, [win(-2.45), win(2.45), { x: 0, y: 0, w: 0.98, h: 2.05, door: true }], false);
  siding(M(0, -D / 2, Math.PI), W, [win(-1.8), win(1.8)], false);
  siding(M(W / 2, 0, Math.PI / 2), D, [win(0, 1.3), { x: 0, y: H + 0.55, w: 0.6, h: 0.7 }], true);
  siding(M(-W / 2, 0, -Math.PI / 2), D, [win(-1.1), win(1.2, 0.8), { x: 0, y: H + 0.55, w: 0.6, h: 0.7 }], true);
  P.stack.copy(base);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { P.box('paint', 0.13, H, 0.03, x * (W / 2 - 0.045), F + H / 2, z * (D / 2 + 0.03), white()); P.box('paint', 0.03, H, 0.13, x * (W / 2 + 0.03), F + H / 2, z * (D / 2 - 0.045), white()); }
  // dach z pojedynczych dachówek holenderek
  const tile = (() => { const g = new THREE.PlaneGeometry(0.25, 0.37, 9, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.25 + 0.5; p.setZ(i, 0.030 * Math.sin(u * 6.283 - 0.6) + 0.018 * (0.5 - p.getY(i) / 0.37)); } g.computeVertexNormals(); return g; })();
  const slope = Math.atan2(R, D / 2), over = 0.5, SL = Math.hypot(R, D / 2) + over, RL = W + 0.9, cols = Math.round(RL / 0.215), rows = Math.round(SL / 0.315);
  for (const s of [-1, 1]) {
    const fr = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2 + slope, 0, 0)); const side = new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).multiply(new THREE.Matrix4().makeTranslation(0, F + H + R + 0.11, 0)).multiply(fr);
    P.stack.copy(base).multiply(side); P.box('wood', RL - 0.1, SL, 0.05, 0, -SL / 2, -0.06, [0.24, 0.2, 0.16]);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = r.range(0.72, 1.12), old = r() < 0.12 ? 0.62 : 1, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05 + r.range(-0.012, 0.012), 0, r.range(-0.014, 0.014))); m.setPosition((i + 0.5 - cols / 2) * RL / cols, -(j + 0.45) * SL / rows, 0.018 + r.range(0, 0.005)); P.add('tile', tile, m, [0.40 * q * old, 0.165 * q * old, 0.098 * q * old]); }
    P.stack.copy(base); P.box('metal', RL, 0.02, 0.12, 0, F + H - 0.36, s * (D / 2 + 0.5), [0.2, 0.2, 0.19]); P.box('metal', RL, 0.1, 0.012, 0, F + H - 0.32, s * (D / 2 + 0.56), [0.24, 0.24, 0.23]);
    P.box('metal', 0.075, H - 0.2, 0.075, W / 2 - 0.02, F + H / 2 - 0.3, s * (D / 2 + 0.1), [0.22, 0.22, 0.21]);
    for (const e of [-1, 1]) { P.stack.copy(base).multiply(side); P.box('paint', 0.035, SL, 0.17, e * (RL / 2 - 0.02), -SL / 2, -0.03, white()); }
  }
  P.stack.copy(base);
  for (let i = 0; i < 24; i++) { const q = r.range(0.75, 1.05), g = new THREE.CylinderGeometry(0.115, 0.125, 0.42, 9, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2 * 0); const m = new THREE.Matrix4().makeTranslation((i - 11.5) * RL / 24, F + H + R + 0.1, 0); P.add('tile', new THREE.CylinderGeometry(0.115, 0.125, 0.42, 10).rotateZ(Math.PI / 2), m, [0.38 * q, 0.155 * q, 0.09 * q]); }
  // komin z cegieł
  for (let j = 0; j < 20; j++) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, q = r.range(0.7, 1.1); for (const e of [-1, 1]) { const o = (j % 2 ? 1 : -1) * 0.03; const cx = Math.cos(a) * 0.25 - Math.sin(a) * (e * 0.13 + o), cz = Math.sin(a) * 0.25 + Math.cos(a) * (e * 0.13 + o); P.box('tile', 0.1, 0.066, 0.245, 1.9 + cx, F + H + R - 0.75 + j * 0.076, -0.45 + cz, [0.36 * q, 0.17 * q, 0.115 * q], 0, -a, 0); } }
  P.box('stone', 0.5, 1.5, 0.5, 1.9, F + H + R - 0.02, -0.45, [0.7, 0.68, 0.64]); P.box('stone', 0.74, 0.08, 0.74, 1.9, F + H + R + 0.79, -0.45, [0.8, 0.8, 0.78]);
  // ganek
  for (let i = 0; i < 11; i++) P.box('wood', 2.3, 0.04, 0.128, 0, F - 0.02, D / 2 + 0.12 + i * 0.136, [0.33 * r.range(0.8, 1.1), 0.285 * r.range(0.85, 1.1), 0.22]);
  P.box('wood', 2.3, 0.2, 0.05, 0, F - 0.16, D / 2 + 1.5, [0.25, 0.2, 0.15]); P.box('stone', 1.5, 0.2, 0.36, 0, 0.09, D / 2 + 1.76, [1, 1, 1]);
  for (const s of [-1, 1]) {
    P.box('wood', 0.12, 2.25, 0.12, s * 1.05, F + 1.12, D / 2 + 1.38, [0.3, 0.23, 0.16]); P.box('wood', 0.07, 0.07, 1.35, s * 1.05, F + 0.9, D / 2 + 0.72, [0.3, 0.24, 0.17]);
    for (let i = 0; i < 9; i++) P.box('wood', 0.035, 0.85, 0.05, s * 1.05, F + 0.44, D / 2 + 0.14 + i * 0.145, [0.29 * r.range(0.8, 1.1), 0.23, 0.165]);
  }
  P.box('wood', 2.4, 0.14, 0.1, 0, F + 2.27, D / 2 + 1.38, [0.27, 0.21, 0.15]);
  { const a = 0.3, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2 + a, 0, 0)); m.setPosition(0, F + 2.86, D / 2 + 0.02); P.stack.copy(base).multiply(m); P.box('wood', 2.7, 1.75, 0.04, 0, -0.86, -0.05, [0.25, 0.2, 0.15]); for (let j = 0; j < 6; j++) for (let i = 0; i < 13; i++) { const q = r.range(0.72, 1.1); P.add('tile', tile, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, 0, r.range(-0.012, 0.012))).setPosition((i - 6) * 0.212, -0.14 - j * 0.31, 0.02), [0.4 * q, 0.165 * q, 0.098 * q]); } P.stack.copy(base); }
  // drewno opałowe pod ścianą, ławka, beczka, wiadro
  for (let j = 0; j < 7; j++) for (let i = 0; i < 17; i++) { const R0 = r.range(0.062, 0.088), g = new THREE.CylinderGeometry(R0, R0 * 1.05, 0.42, 9), m = new THREE.Matrix4().makeRotationZ(Math.PI / 2); m.setPosition(-W / 2 - 0.36 + r.range(-0.03, 0.03), 0.12 + j * 0.142, -2.35 + i * 0.158 + (j % 2) * 0.075); const q = r.range(0.75, 1.1); P.add('logs', g, m, [0.34 * q, 0.245 * q, 0.15 * q]); }
  for (const z of [-2.5, 0.42]) P.box('wood', 0.09, 1.25, 0.09, -W / 2 - 0.3, 0.55, z, [0.26, 0.21, 0.16]);
  P.box('wood', 0.75, 0.03, 3.3, -W / 2 - 0.36, 1.3, -1.05, [0.24, 0.2, 0.16], 0, 0, 0.12);
  for (const q of [0, 0.15]) P.box('wood', 1.5, 0.04, 0.13, 2.45, 0.47, D / 2 + 0.42 + q, [0.34, 0.29, 0.22]); for (const x of [1.85, 3.05]) P.box('wood', 0.07, 0.45, 0.28, x, 0.23, D / 2 + 0.5, [0.28, 0.23, 0.17]);
  P.add('metal', new THREE.CylinderGeometry(0.29, 0.27, 0.86, 22), new THREE.Matrix4().makeTranslation(W / 2 + 0.1, 0.43, D / 2 + 0.42), [0.13, 0.19, 0.24]); for (const y of [0.02, 0.29, 0.57, 0.85]) P.add('metal', new THREE.TorusGeometry(0.29, 0.013, 6, 24).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(W / 2 + 0.1, y, D / 2 + 0.42), [0.12, 0.17, 0.21]);
  P.add('metal', new THREE.CylinderGeometry(0.15, 0.11, 0.27, 18, 1, true), new THREE.Matrix4().makeTranslation(1.35, 0.14, D / 2 + 1.9), [0.42, 0.42, 0.41]);
  // płot ze sztachet przy ścieżce, z otwartym przejściem
  P.stack.identity();
  const fence = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.135), a = Math.atan2(-(bz - az), bx - ax), pn = Math.round(L / 2.1);
    for (let i = 0; i <= pn; i++) { const t = i / pn, x = lerp(ax, bx, t), z = lerp(az, bz, t); P.box('wood', 0.1, 1.25, 0.1, x, height(x, z) + 0.45, z, [0.27, 0.24, 0.2], r.range(-0.03, 0.03), a, r.range(-0.03, 0.03)); if (i < pn) { const t2 = (i + 0.5) / pn, mx = lerp(ax, bx, t2), mz = lerp(az, bz, t2), x2 = lerp(ax, bx, (i + 1) / pn), z2 = lerp(az, bz, (i + 1) / pn), sl = Math.atan2(height(x2, z2) - height(x, z), L / pn); for (const y of [0.3, 0.78]) P.box('wood', L / pn, 0.075, 0.035, mx, (height(x, z) + height(x2, z2)) / 2 + y, mz, [0.29, 0.255, 0.21], 0, a, sl); } }
    for (let i = 0; i < n; i++) { if (r() < 0.045) continue; const t = (i + 0.5) / n, x = lerp(ax, bx, t) + Math.sin(a) * 0.04, z = lerp(az, bz, t) + Math.cos(a) * 0.04, q = r.range(0.72, 1.15), h = r.range(0.94, 1.03); P.box('wood', 0.082, h, 0.018, x, height(x, z) + h / 2 + 0.06, z, [0.31 * q, 0.28 * q, 0.235 * q], r.range(-0.02, 0.02), a, r.range(-0.035, 0.035)); }
  };
  fence(43.6, -14.6, 42.4, -7.6); fence(43.9, -4.3, 49.5, -0.4); fence(43.6, -14.6, 45.8, -20.2);

  // słup z przewodami do domku
  const pole = [63.5, -3], py = height(...pole); P.add('wood', new THREE.CylinderGeometry(0.1, 0.15, 8.6, 12), new THREE.Matrix4().makeTranslation(pole[0], py + 4, pole[1]), [0.24, 0.2, 0.16]); P.box('wood', 1.5, 0.1, 0.1, pole[0], py + 7.8, pole[1], [0.22, 0.19, 0.15], 0, 0.9, 0);
  const wires = new Mesher(), end = new THREE.Vector3(3.9, F + H + 1.5, 0).applyMatrix4(base); const sag = (a, b, s) => { const p = []; for (let i = 0; i <= 18; i++) { const t = i / 18, v = a.clone().lerp(b, t); v.y -= s * 4 * t * (1 - t); p.push(v); } wires.tube(p, p.map(() => 0.011), 4, 1); };
  for (const o of [-0.6, 0.6]) { const s = new THREE.Vector3(pole[0] + Math.cos(0.9) * o, py + 7.9, pole[1] - Math.sin(0.9) * o); sag(s, end.clone().add(new THREE.Vector3(0, o * 0.1, 0)), 0.5); sag(s, new THREE.Vector3(122 + o, py + 9.5, 30), 2.2); }

  const std = (o, tx, tint = 1, ns = 1) => { const m = new THREE.MeshStandardNodeMaterial(o), c = vcol(), n = noiseAt(positionWorld.xz.mul(0.23).add(positionWorld.y.mul(0.31))), low = smoothstep(1.1, 0, positionWorld.y.sub(HOUSE.y)); let q = c.mul(tint); if (tx) { q = q.mul(texture(tx.map, uv()).rgb.mul(1.45)); const t = texture(tx.nor, uv()); m.normalNode = normalMap(t.mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(ns)); } m.colorNode = mix(q.mul(n.r.mul(0.7).add(0.62)), vec3(0.09, 0.08, 0.055), low.mul(n.g).mul(0.75)); m.aoNode = canopyAO(2); return m; };
  const tileM = std({ roughness: 0.88, side: THREE.DoubleSide }); { const c = vcol(), n = noiseAt(positionWorld.xz.mul(0.35)), n2 = noiseAt(positionWorld.xz.mul(1.3).add(positionWorld.y)); tileM.colorNode = mix(c.mul(n2.b.mul(0.8).add(0.6)), vec3(0.085, 0.088, 0.04), smoothstep(0.5, 0.72, n.r.mul(0.6).add(n2.r.mul(0.4))).mul(0.75)); }
  const stoneM = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }); { const s = uv().mul(vec2(1.3, 0.65)), c = texture(T.stone.map, s).rgb; stoneM.colorNode = c.mul(vcol()).mul(noiseAt(positionWorld.xz.mul(0.4)).r.mul(0.7).add(0.55)); stoneM.normalNode = normalMap(texture(T.stone.nor, s).mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(1.6)); }
  const glass = new THREE.MeshStandardNodeMaterial({ color: 0x0b0e0f, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.42, envMap: env, envMapIntensity: 1 }); glass.normalNode = undefined; delete glass.normalNode; glass.normalNode = null;
  glass.colorNode = vec3(0.02, 0.025, 0.025); glass.metalnessNode = float(0.55); glass.colorNode = vec3(0.55, 0.6, 0.6); glass.roughnessNode = noiseAt(uv().mul(1.7)).r.mul(0.1).add(0.02);
  P.build({ wood: std({ roughness: 0.9 }, T.wood, 1.1, 1.2), paint: std({ roughness: 0.62 }, T.wood, 0.95, 0.5), door: std({ roughness: 0.6 }, T.wood, 1.1, 0.8), logs: std({ roughness: 0.95 }, T.wood, 1, 1), dark: std({ roughness: 1 }), cloth: std({ roughness: 1 }), metal: std({ roughness: 0.55, metalness: 0.5 }), tile: tileM, stone: stoneM, glass }, scene);
  const wm = new THREE.Mesh(wires.geo(), new THREE.MeshStandardNodeMaterial({ color: 0x0c0c0c, roughness: 0.8 })); wm.castShadow = false; scene.add(wm);
}
