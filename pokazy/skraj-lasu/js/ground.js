// Podłoże: teren, trawa zawijana wokół gracza, paprocie, ściółka 3D, kłody, kamienie, kwiaty, pyłki.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, vec4, attribute, texture, uv, positionLocal, normalLocal, positionWorld, normalMap, mix, smoothstep, varying, cameraPosition, transformNormalToView, floor, sin, cos, max, step, select, time, abs, cameraWorldMatrix, fract } from 'three/tsl';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, lerp, clamp, smooth, noise, fbm } from './util.js';
import { SIZE, height, forestDist, pathDist, trackDist, houseDist, HOUSE, CAR, nearProp } from './world.js';
import { U, worldMap, noiseAt, noiseLod, gust, canopyAO, LeafMaterial, placeInstance, instMesh, flatNormal, mossy } from './shading.js';
import { Mesher } from './trees.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MEADOW = vec3(0.112, 0.128, 0.036), STRAW = vec3(0.33, 0.27, 0.13);

export function makeTerrain(T, scene) {
  const axis = (a, b) => { const o = []; let x = -SIZE / 2; while (x < SIZE / 2) { o.push(x); const d = x < a ? a - x : x > b ? x - b : 0; x += clamp(0.5 + d * 0.07, 0.5, 5); } o.push(SIZE / 2); return o; };
  const X = axis(-70, 66), Z = axis(-44, 44), nx = X.length, nz = Z.length, p = new Float32Array(nx * nz * 3), n = new Float32Array(nx * nz * 3), idx = [];
  const t = V();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = (j * nx + i) * 3, x = X[i], z = Z[j], e = 0.4;
    p[k] = x; p[k + 1] = height(x, z); p[k + 2] = z;
    t.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); n[k] = t.x; n[k + 1] = t.y; n[k + 2] = t.z;
    if (i < nx - 1 && j < nz - 1) { const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(idx);
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  const xz = positionWorld.xz, dist = positionWorld.sub(cameraPosition).length();
  const M = worldMap(xz), nA = noiseAt(xz.mul(0.043)), nB = noiseAt(xz.mul(0.21)), nC = noiseAt(xz.mul(0.011));
  const u1 = s => xz.div(s), u2 = s => vec2(xz.x.mul(0.81).add(xz.y.mul(0.587)), xz.y.mul(0.81).sub(xz.x.mul(0.587))).div(s * 1.43).add(0.37);
  const pick = smoothstep(0.42, 0.58, nB.r);
  const layer = (t, s) => ({ c: mix(texture(t.map, u1(s)).rgb, texture(t.map, u2(s)).rgb, pick), n: mix(texture(t.nor, u1(s)), texture(t.nor, u2(s)), pick) });
  const L = layer(T.litter, 2.1), D = layer(T.dirt, 1.9), G = layer(T.thatch, 1.5);
  const wF = smoothstep(0.2, 0.62, M.g.add(nB.g.sub(0.5).mul(0.7)).add(L.n.b.sub(0.5).mul(0.3)));
  const wD = smoothstep(0.22, 0.6, M.b.add(nB.b.sub(0.5).mul(0.55)).add(D.n.b.sub(0.55).mul(0.35))).mul(mix(1, 0.72, M.g));
  const far = smoothstep(18, 75, dist);
  const damp = nA.r.mul(0.7).add(0.62), moss = smoothstep(0.56, 0.7, nA.g).mul(smoothstep(0.35, 0.6, L.n.b.oneMinus().add(nB.a.sub(0.5)))).mul(M.g).mul(0.8);
  let forest = mix(L.c.mul(damp).mul(0.86), vec3(0.05, 0.075, 0.018).mul(nB.b.add(0.5)), moss);
  const grassAvg = mix(MEADOW, STRAW.mul(0.62), smoothstep(0.42, 0.68, nC.r.mul(0.6).add(nA.r.mul(0.4))));
  const meadow = mix(G.c.mul(0.5), grassAvg, far);
  m.colorNode = mix(mix(meadow, forest, wF), D.c.mul(mix(0.62, 0.95, nA.b)).mul(mix(1.12, 0.66, M.g)), wD);
  const nn = mix(mix(G.n, L.n, wF), D.n, wD), s = mix(1.5, 0.35, far);
  const ng = varying(normalLocal);
  m.normalNode = transformNormalToView(vec3(ng.x.add(nn.r.mul(2).sub(1).mul(s)), ng.y, ng.z.add(nn.g.mul(2).sub(1).mul(s))).normalize());
  m.roughnessNode = mix(0.95, 0.8, wD.mul(nA.a)); m.aoNode = canopyAO(0).mul(nn.b.mul(0.75).add(0.4)).mul(mix(M.a.mul(-0.45).add(1), 1, far));
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
}

// losowe instancje w kwadracie o boku size, zawijane wokół kamery w shaderze
function ringAttrs(count, size, seed) {
  const r = rng(seed), a = new Float32Array(count * 4), b = new Float32Array(count * 4), n = Math.ceil(Math.sqrt(count)), order = Array.from({ length: n * n }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  for (let i = 0; i < count; i++) { const q = order[i]; a.set([((q % n) + r()) / n * size, ((q / n | 0) + r()) / n * size, r(), r()], i * 4); b.set([r() * 6.283, r.range(0.6, 1.25), r(), r()], i * 4); }
  return [new THREE.InstancedBufferAttribute(a, 4), new THREE.InstancedBufferAttribute(b, 4)];
}
const wrapCell = size => { const b = attribute('iPos', 'vec4').xy, c = U.cam.xz; return b.add(floor(c.sub(b).div(size).add(0.5)).mul(size)); };
const spin = (v, a) => { const s = sin(a), c = cos(a); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };

function tuft(blades, segs, width, spread, seed, stalks) {
  const p = [], n = [], d = [], ix = [], r = rng(seed);
  for (let b = 0; b < blades; b++) {
    const st = b < stalks, a = r() * 6.283, q = Math.sqrt(r()) * spread, x = Math.cos(a) * q, z = Math.sin(a) * q, H = st ? r.range(1.15, 1.6) : r.range(0.45, 1.1), fa = r() * 6.283, lean = st ? r.range(0.08, 0.3) : r.range(0.15, 0.75) * H, la = a + r.range(-1, 1), w = st ? width * 0.45 : width * r.range(0.7, 1.25), rnd = r(), base = p.length / 3, k = st ? segs + 1 : segs;
    for (let i = 0; i <= k; i++) {
      const t = i / k, o = lean * t * t, h = H * (t - 0.18 * lean * t * t), ww = st ? (i === k ? 0.1 : i >= k - 1 ? 2.6 : 0.5) * w : w * Math.pow(1 - t, 0.62) + 0.0004, cx = Math.cos(fa) * ww, cz = Math.sin(fa) * ww, px = x + Math.cos(la) * o, pz = z + Math.sin(la) * o, nx = -Math.sin(fa), nz = Math.cos(fa);
      if (i < k) for (const s of [-1, 1]) { p.push(px + cx * s, h, pz + cz * s); n.push(nx + cx / ww * s * 0.45, 0.35 + t * 0.4, nz + cz / ww * s * 0.45); d.push(t, rnd, st ? 1 : 0); }
      else { p.push(px, h, pz); n.push(nx, 0.75, nz); d.push(t, rnd, st ? 1 : 0); }
      if (i < k - 1) { const e = base + i * 2; ix.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } else if (i === k - 1) { const e = base + i * 2; ix.push(e, e + 1, e + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(d, 3)); g.setIndex(ix); return g;
}
export function makeGrass(T, scene, opt) {
  const q = opt.grass, rings = [
    { size: 21, count: 9200 * q, inner: 0, outer: 10.2, geo: tuft(17, 4, 0.0042, 0.13, 1, 1), wide: 1, layer: 1 },
    { size: 74, count: 21000 * q, inner: 9.2, outer: 36, geo: tuft(12, 2, 0.0095, 0.25, 2, 1), wide: 1.0, layer: 0 },
    { size: 236, count: 30000 * q, inner: 33, outer: 116, geo: tuft(8, 1, 0.032, 0.7, 3, 0), wide: 1.1, layer: 0 }];
  rings.forEach((R, i) => {
    const [a, b] = ringAttrs(R.count | 0, R.size, 50 + i), m = new LeafMaterial({ side: THREE.DoubleSide }, 0.8, 0.10);
    const cell = wrapCell(R.size), W = varying(worldMap(cell)), pn = varying(noiseLod(cell.mul(0.05))), rr = attribute('iRot', 'vec4'), gd = varying(attribute('aG', 'vec3'));
    m.positionNode = Fn(() => {
      const M = worldMap(cell).toVar(), d = cell.sub(U.cam.xz).length().toVar(), P = noiseLod(cell.mul(0.05)), F = noiseLod(cell.mul(0.19));
      const fade = smoothstep(R.outer, R.outer * 0.86, d).mul(R.inner ? smoothstep(R.inner * 0.9, R.inner * 1.1, d) : float(1));
      const keep = step(rr.w, M.a.mul(1.25).sub(0.06).mul(mix(1, smoothstep(0.38, 0.6, F.r), M.g.mul(0.9))));
      const H = mix(0.68, 0.27, M.g).mul(mix(0.32, 1, M.a)).mul(P.r.mul(1.35).add(0.38)).mul(rr.y).mul(fade).toVar();
      const t = attribute('aG', 'vec3').x, p = spin(positionLocal, rr.x).toVar();
      normalLocal.assign(spin(normalLocal, rr.x).normalize());
      p.y.mulAssign(H); p.xz.mulAssign(mix(0.55, 1, H.mul(1.7).clamp()).mul(R.wide));
      const g = gust(cell), b2 = t.mul(t).mul(H);
      const ph = cell.x.mul(1.7).add(cell.y.mul(2.3)).add(rr.z.mul(4));
      p.x.addAssign(b2.mul(g.mul(0.5).add(sin(time.mul(2.3).add(ph)).mul(g).mul(0.17)).add(sin(time.mul(6.1).add(ph.mul(2))).mul(g).mul(0.05))));
      p.z.addAssign(b2.mul(g.mul(0.28).add(cos(time.mul(1.9).add(ph)).mul(g).mul(0.15))));
      if (i === 0) { const away = cell.sub(U.cam.xz), k = smoothstep(0.75, 0.15, d).mul(t).mul(0.35); p.xz.addAssign(away.div(max(d, 0.05)).mul(k)); p.y.mulAssign(k.mul(-1.2).add(1)); }
      if (i < 2) { const away = cell.sub(U.slime.xz), e = away.length(), k = smoothstep(1.15, 0.5, e).mul(smoothstep(0.45, 0.05, U.slime.y)); p.xz.addAssign(away.div(max(e, 0.05)).mul(k.mul(t).mul(0.4))); p.y.mulAssign(k.mul(-0.8).add(1)); } // slajm przygniata trawę
      const w = vec3(cell.x.add(p.x), M.r.add(p.y).sub(0.015), cell.y.add(p.z));
      return mix(vec3(cell.x, -60, cell.y), w, keep.mul(step(0.02, H)));
    })();
    const t = gd.x, dry = smoothstep(0.36, 0.72, pn.r.mul(0.55).add(gd.y.mul(0.5)).sub(W.g.mul(0.32))).toVar();
    const green = mix(vec3(0.085, 0.125, 0.026), vec3(0.152, 0.185, 0.05), pn.g.mul(0.7).add(gd.y.mul(0.35)));
    const shade = mix(green, vec3(0.062, 0.108, 0.022), W.g), straw = STRAW.mul(gd.y.mul(0.5).add(0.72));
    const col = mix(shade, straw, max(dry.mul(0.75), gd.z.mul(0.85)).add(smoothstep(0.75, 1, t).mul(0.22)).clamp());
    m.colorNode = col.mul(mix(i === 2 ? 0.8 : 0.42, 1.12, t)); m.aoNode = canopyAO(0).mul(mix(i === 2 ? 0.7 : 0.22, 1, t));
    m.normalNode = transformNormalToView(varying(normalLocal).add(vec3(0, i === 0 ? 0.35 : 1.1, 0))).normalize();
    const mesh = instMesh(R.geo, a, b, R.count | 0, m, i < 2); if (i === 0) mesh.layers.set(1); else mesh.castShadow = i === 1 && opt.grass > 0.7; scene.add(mesh);
  });

  // kwiaty na łące
  const f = new Mesher(); f.tube([V(0, 0, 0), V(0.02, 0.5, 0), V(0.0, 1, 0.01)], [0.0022, 0.0018, 0.0014], 3, 1);
  const stem = f.geo(), head = new THREE.CircleGeometry(0.5, 8); head.rotateX(-1.15); head.translate(0, 1, 0); { const c = head.attributes.position.count; head.setAttribute('aData', new THREE.Float32BufferAttribute(new Float32Array(c * 3).fill(1), 3)); }
  const fg = mergeGeometries([stem, head]), n = 5200 * q | 0, [a, b] = ringAttrs(n, 56, 99), m = new LeafMaterial({ side: THREE.DoubleSide }, 0.7, 0.03), cell = wrapCell(56), rr = attribute('iRot', 'vec4'), isHead = varying(attribute('aData', 'vec3').y), type = varying(floor(noiseLod(cell.mul(0.031)).a.mul(2.2).add(attribute('iPos', 'vec4').z.mul(2.4)).sub(0.35).clamp(0, 3)));
  m.positionNode = Fn(() => {
    const M = worldMap(cell), d = cell.sub(U.cam.xz).length(), P = noiseLod(cell.mul(0.045).add(0.3)), hd = attribute('aData', 'vec3').y, H = rr.y.mul(P.r.mul(0.5).add(0.3)), k = step(rr.w, smoothstep(0.42, 0.66, P.g).mul(0.9)).mul(step(0.55, M.a)).mul(step(M.g, 0.35)).mul(step(d, 27));
    const p0 = positionLocal, hp = vec3(p0.x, p0.y.sub(1), p0.z).mul(0.06), p = spin(mix(vec3(p0.x, p0.y.mul(H), p0.z), hp.add(vec3(0, H, 0)), hd), rr.x).toVar(), g = gust(cell).mul(H).mul(p0.y.clamp()).mul(0.3);
    normalLocal.assign(spin(normalLocal, rr.x)); p.x.addAssign(g.add(sin(time.mul(2.2).add(cell.x.mul(3))).mul(g).mul(0.4)));
    return mix(vec3(cell.x, -60, cell.y), vec3(cell.x.add(p.x), M.r.add(p.y), cell.y.add(p.z)), k);
  })();
  const fu = uv(), ft = texture(T.flowers, vec2(fu.x.mul(0.94).add(0.03).add(type).mul(0.25), fu.y.mul(0.48).add(0.51)));
  m.colorNode = Fn(() => { isHead.greaterThan(0.5).and(ft.a.lessThan(0.4)).discard(); return mix(vec3(0.08, 0.12, 0.03), ft.rgb.mul(0.9), step(0.5, isHead)); })();
  m.normalNode = flatNormal(); const fm = instMesh(fg, a, b, n, m, false); scene.add(fm);
}

export function makeLitter(T, scene, opt) {
  // podwinięte liście i patyki leżące na ściółce blisko gracza
  const leaf = new THREE.PlaneGeometry(1, 0.62, 4, 2); leaf.rotateX(-Math.PI / 2); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, z = p.getZ(i) / 0.31; p.setY(i, 0.16 * x * x + 0.13 * Math.abs(z)); p.setZ(i, p.getZ(i) * (1 - x * x * 0.9)); } leaf.computeVertexNormals(); }
  const stick = new Mesher(); stick.tube([V(-0.5, 0.02, 0), V(-0.15, 0.06, 0.03), V(0.2, 0.03, -0.02), V(0.5, 0.08, 0.05)], [0.016, 0.014, 0.012, 0.006], 5, 0.4); stick.tube([V(0.05, 0.05, 0), V(0.25, 0.09, 0.16)], [0.009, 0.003], 4, 0.4);
  const defs = [[leaf, 15, 9500, 0.052, 7.3, true], [stick.geo(), 34, 2600, 0.42, 16.5, false]];
  defs.forEach(([g, size, count, scale, outer, isLeaf], i) => {
    const n = count * opt.litter | 0, [a, b] = ringAttrs(n, size, 300 + i), m = isLeaf ? new LeafMaterial({ side: THREE.DoubleSide }, 0.35, 0.10) : new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
    const cell = wrapCell(size), rr = attribute('iRot', 'vec4'), ip = attribute('iPos', 'vec4'), hue = varying(rr.z), v = varying(ip.z);
    m.positionNode = Fn(() => {
      const M = worldMap(cell), d = cell.sub(U.cam.xz).length(), k = step(rr.w, smoothstep(0.25, 0.8, M.g).mul(M.b.mul(-0.75).add(1))).mul(smoothstep(outer, outer * 0.85, d)), s = rr.y.mul(scale).mul(ip.w.mul(ip.w).mul(isLeaf ? 0.8 : 2.2).add(0.6));
      const q = positionLocal.toVar(), tx = isLeaf ? ip.z.sub(0.5).mul(1.1) : ip.z.sub(0.5).mul(0.12);
      const c = cos(tx), si = sin(tx); q.assign(vec3(q.x.mul(c).sub(q.y.mul(si)), q.x.mul(si).add(q.y.mul(c)), q.z));
      normalLocal.assign(spin(vec3(normalLocal.x.mul(c).sub(normalLocal.y.mul(si)), normalLocal.x.mul(si).add(normalLocal.y.mul(c)), normalLocal.z), rr.x));
      const p = spin(q, rr.x).mul(s);
      return mix(vec3(cell.x, -60, cell.y), vec3(cell.x.add(p.x), M.r.add(p.y).add(isLeaf ? 0.012 : 0.008), cell.y.add(p.z)), step(0.05, k)).toVar();
    })();
    if (isLeaf) {
      const vein = smoothstep(0.0, 0.035, abs(uv().y.sub(0.5))).mul(0.4).add(0.6);
      m.colorNode = mix(mix(vec3(0.115, 0.062, 0.028), vec3(0.24, 0.15, 0.07), v), vec3(0.075, 0.045, 0.026), step(0.6, hue)).mul(vein).mul(hue.mul(0.5).add(0.8)); m.normalNode = flatNormal();
    } else m.colorNode = texture(T.oakBark.map, uv()).rgb.mul(hue.mul(0.5).add(0.5));
    m.aoNode = canopyAO(0).mul(0.9);
    const mesh = instMesh(g, a, b, n, m); mesh.layers.set(1); scene.add(mesh);
  });
}

export function makeUndergrowth(T, scene, forest) {
  const r = rng(808), pack = (list) => { const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4); list.forEach((t, i) => { a.set([t.x, t.y, t.z, nearProp(t.x, t.z, -0.4) ? 0 : t.s], i * 4); b.set([t.rot, r(), r(), t.lean || 0], i * 4); }); return [new THREE.InstancedBufferAttribute(a, 4), new THREE.InstancedBufferAttribute(b, 4)]; };
  // paprocie w kępach
  const ferns = []; for (let i = 0; i < 16000; i++) { const x = r.range(-80, 14), z = r.range(-62, 66), d = forestDist(x, z); if (d < 3 || pathDist(x, z) < 1.1 || fbm(x * 0.085 + 30, z * 0.085, 3) < 0.53 || forest.crowded(x, z, 0.5)) continue; ferns.push({ x, z, y: height(x, z) - 0.02, s: r.range(0.55, 1.25), rot: r() * 6.283 }); if (ferns.length > 1900) break; }
  for (let v = 0; v < 2; v++) {
    const M = new Mesher(), n = v ? 9 : 11; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r.range(-0.25, 0.25), d = V(Math.cos(a), r.range(0.95, 1.7), Math.sin(a)).normalize(), s = V(-Math.sin(a), 0, Math.cos(a)); M.card(V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), d, s, r.range(0.62, 0.95), 0.4, 1.35, V(0, 1, 0), 0.4, r.range(0.75, 1), r(), i & 1, 6); }
    const [a, b] = pack(ferns.filter((_, i) => i % 2 === v)), m = new LeafMaterial({ side: THREE.DoubleSide }, 1.0, 0.05); m.positionNode = placeInstance('leaf', 1);
    const t = texture(T.fern, uv()), tint = varying(attribute('iRot', 'vec4').y), d3 = varying(attribute('aData', 'vec3')), dist = positionWorld.sub(cameraPosition).length();
    m.colorNode = Fn(() => { t.a.lessThan(mix(0.45, 0.3, smoothstep(3, 25, dist))).discard(); return t.rgb.mul(mix(vec3(0.72, 0.8, 0.7), vec3(1.25, 0.95, 0.6), tint.mul(tint))).mul(d3.z.mul(0.45).add(0.5)); })();
    m.normalNode = flatNormal(); m.aoNode = canopyAO(0.6).mul(d3.z.mul(0.55).add(0.35)); scene.add(instMesh(M.geo(), a, b, a.count, m));
  }
  // kamienie
  for (let v = 0; v < 3; v++) {
    let g = new THREE.IcosahedronGeometry(1, 5); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4); const p = g.attributes.position, q = V();
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const n = 0.62 + 0.75 * fbm(q.x * 1.1 + 5 + v * 9, q.y * 1.1 + q.z * 0.9 + 7, 2) + 0.12 * fbm(q.x * 5 + 20, q.z * 5 + q.y * 4 + 20, 3); q.multiplyScalar(n); q.y = Math.max(-0.35, q.y * 0.68); if (q.x > 0.72) q.x = 0.72 + (q.x - 0.72) * 0.25; p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals();
    const list = []; for (let i = 0; i < 520; i++) { const x = r.range(-75, 60), z = r.range(-50, 55), pd = pathDist(x, z); if (houseDist(x, z) < 2 || trackDist(x, z) < 1.4 || pd < 0.75 || (forestDist(x, z) < 0 && r() < 0.8)) continue; const big = r() < 0.12 && pd > 1.6; list.push({ x, z, y: height(x, z), s: big ? r.range(0.3, 0.75) : r.range(0.04, 0.15), rot: r() * 6.283 }); }
    const [a, b] = pack(list), m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 }); m.positionNode = placeInstance('static'); const w = positionWorld.mul(1.3), tn = varying(normalLocal).abs();
    const tri = mix(mix(noiseAt(w.xy), noiseAt(w.zy), step(tn.z, tn.x)), noiseAt(w.xz), smoothstep(0.4, 0.8, tn.y)); m.colorNode = mossy(mix(vec3(0.05, 0.046, 0.04), vec3(0.17, 0.148, 0.118), tri.r.mul(1.6).sub(0.3).clamp()).mul(tri.b.mul(0.7).add(0.65)), -0.04); m.aoNode = canopyAO(0.2); scene.add(instMesh(g, a, b, a.count, m));
  }
  // powalone pnie i pniaki
  const L = new Mesher(), caps = new Mesher(), logs = [[-15.2, 1.4, 0.5, 6.5, 0.24], [-33, 20.5, 2.1, 8, 0.27], [-29, 6, 1.2, 5, 0.17], [-8, 13, 2.7, 5.5, 0.2], [-45, 17, 0.2, 7, 0.22], [-5.5, -8, 1.0, 6, 0.21]], cols = [];
  for (const [x, z, a, l, rad] of logs) {
    const pts = [], rd = []; for (let i = 0; i <= 14; i++) { const t = i / 14, px = x + Math.cos(a) * l * (t - 0.5), pz = z + Math.sin(a) * l * (t - 0.5); pts.push(V(px, height(px, pz) + rad * 0.62 + Math.sin(t * 5) * 0.04, pz)); rd.push(rad * (1 - t * 0.4) * (0.95 + 0.1 * noise(t * 9, x))); cols.push([px, pz, rad + 0.18]); }
    L.tube(pts, rd, 16, 0.9); for (let i = 0; i < 6; i++) { const q = pts[2 + i * 2], an = r() * 3.1, d = V(Math.cos(an) * Math.sin(a), Math.sin(an) + 0.2, -Math.cos(an) * Math.cos(a)); L.tube([q, q.clone().addScaledVector(d, r.range(0.35, 0.9))], [0.03, 0.01], 5, 0.9); }
    for (const [q, w, s] of [[pts[0], pts[1], rd[0]], [pts[14], pts[13], rd[14]]]) { const n = q.clone().sub(w).normalize(), b = caps.p.length / 3, sx = V().crossVectors(n, V(0, 1, 0)).normalize(), sy = V().crossVectors(sx, n); caps.p.push(q.x, q.y, q.z); caps.n.push(n.x, n.y, n.z); caps.u.push(0, 0); caps.d.push(1, 0, 0); for (let i = 0; i <= 16; i++) { const c = Math.cos(i / 16 * 6.283), e = Math.sin(i / 16 * 6.283); caps.p.push(q.x + (sx.x * c + sy.x * e) * s, q.y + (sx.y * c + sy.y * e) * s, q.z + (sx.z * c + sy.z * e) * s); caps.n.push(n.x, n.y, n.z); caps.u.push(c, e); caps.d.push(1, 0, 0); if (i) caps.i.push(b, b + i, b + i + 1); } }
  }
  for (const [x, z, s] of [[-17.5, 11.6, 0.3], [-11.5, 1.2, 0.24], [-37, 24.6, 0.32]]) { const y = height(x, z), pts = [V(x, y - 0.2, z), V(x, y + 0.02, z), V(x, y + 0.12, z), V(x, y + 0.3, z), V(x, y + 0.42, z)]; L.tube(pts, [s * 1.7, s * 1.45, s * 1.18, s, s * 0.97], 20, 0.9); cols.push([x, z, s + 0.2]); const b = caps.p.length / 3; caps.p.push(x, y + 0.42, z); caps.n.push(0, 1, 0); caps.u.push(0, 0); caps.d.push(1, 0, 0); for (let i = 0; i <= 20; i++) { const c = Math.cos(i / 20 * 6.283), e = Math.sin(i / 20 * 6.283); caps.p.push(x + c * s * 0.97, y + 0.42, z + e * s * 0.97); caps.n.push(0, 1, 0); caps.u.push(c, e); caps.d.push(1, 0, 0); if (i) caps.i.push(b, b + i + 1, b + i); } }
  const lm = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }), nt = texture(T.oakBark.nor, uv()); lm.colorNode = mossy(texture(T.oakBark.map, uv()).rgb.mul(0.72), 0.3); lm.normalNode = normalMap(nt.mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(1.4)); lm.aoNode = canopyAO(0.2);
  const cm = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, side: THREE.DoubleSide }), cr = uv().length(), ring = sin(cr.add(noiseAt(uv().mul(0.2)).r.mul(0.12)).mul(75)).mul(0.5).add(0.5); cm.colorNode = mix(vec3(0.26, 0.17, 0.09), vec3(0.4, 0.29, 0.17), ring).mul(noiseAt(uv().mul(0.3)).b.mul(0.8).add(0.4)); cm.aoNode = canopyAO(0.2);
  for (const [g, m] of [[L.geo(), lm], [caps.geo(), cm]]) { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; scene.add(q); }
  // pyłki i owady w słońcu
  const N = 420, qg = new THREE.PlaneGeometry(1, 1), [a, b] = ringAttrs(N, 14, 700), pm = new LeafMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }, 2.2, 0);
  const cell = wrapCell(14), rr = attribute('iRot', 'vec4'), ip = attribute('iPos', 'vec4');
  pm.positionNode = Fn(() => { const tt = time.mul(0.12), y = fract(ip.z.add(tt.mul(rr.w.sub(0.6)).mul(0.25))).mul(4.5), o = vec3(sin(tt.mul(3.1).add(rr.x)).mul(0.5), sin(tt.mul(4).add(rr.x.mul(2))).mul(0.2), cos(tt.mul(2.3).add(rr.x)).mul(0.5)), s = ip.w.mul(ip.w).mul(0.011).add(0.0035); const right = cameraWorldMatrix.mul(vec4(positionLocal.xy, 0, 0)).xyz; normalLocal.assign(vec3(U.sun)); return vec3(cell.x, worldMap(cell).r.add(y), cell.y).add(o).add(right.mul(s)); })();
  pm.colorNode = vec3(0.9, 0.86, 0.72); pm.opacityNode = smoothstep(0.5, 0.1, uv().sub(0.5).length()).mul(0.55); pm.normalNode = flatNormal();
  const pmesh = instMesh(qg, a, b, N, pm, false); scene.add(pmesh);
  return cols;
}
