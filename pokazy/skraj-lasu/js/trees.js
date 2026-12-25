// Drzewa: proceduralne pnie, gałęzie i gałązki; trzy poziomy szczegółu dla każdego wariantu.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, attribute, texture, uv, positionWorld, normalMap, mix, smoothstep, varying, cameraPosition, positionLocal, normalWorld, cross, dFdx, dFdy, abs, dot } from 'three/tsl';
import { rng, lerp, clamp, smooth, noise, fbm } from './util.js';
import { forestDist, pathDist, trackDist, houseDist, height, CAR, SUN, nearProp } from './world.js';
import { placeInstance, instMesh, LeafMaterial, flatNormal, canopyAO, noiseAt, mossy } from './shading.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

class Mesher {
  constructor() { this.p = []; this.n = []; this.u = []; this.d = []; this.i = []; }
  tube(pts, rad, seg, vS, ao = 1, flare = 0, seed = 0) {
    const base = this.p.length / 3, a = V(), b = V(), t = V(); let ref = V(1, 0, 0), len = 0;
    for (let i = 0; i < pts.length; i++) {
      t.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
      a.copy(ref).addScaledVector(t, -ref.dot(t)); if (a.lengthSq() < 1e-4) a.set(0, 0, 1).addScaledVector(t, -t.z); a.normalize(); ref = a.clone(); b.crossVectors(t, a);
      if (i) len += pts[i].distanceTo(pts[i - 1]);
      for (let s = 0; s <= seg; s++) {
        const an = s / seg * Math.PI * 2, c = Math.cos(an), q = Math.sin(an);
        let r = rad[i];
        if (flare) { const h = pts[i].y; r *= 1 + flare * Math.exp(-h * 2.6) * (0.55 + 0.9 * Math.pow(Math.abs(Math.sin(an * 2.5 + seed)), 2)) + 0.05 * (noise(c * 2 + 9 + seed, h * 1.4 + q * 2) - 0.5) * 2; }
        const nx = a.x * c + b.x * q, ny = a.y * c + b.y * q, nz = a.z * c + b.z * q;
        this.p.push(pts[i].x + nx * r, pts[i].y + ny * r, pts[i].z + nz * r); this.n.push(nx, ny, nz);
        this.u.push(s / seg * Math.max(1, Math.round(rad[0] * 6.28 / vS)), len / vS); this.d.push(ao * (flare ? lerp(0.55, 1, smooth(0, 0.7, pts[i].y)) : 1), 0, 0);
      }
    }
    const w = seg + 1;
    for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < seg; s++) { const k = base + i * w + s; this.i.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
  }
  // płat gałązki: od punktu wzdłuż dir, wygięty w dół
  card(o, dir, side, len, wid, droop, nrm, blend, ao, ph, mass = 0, segs = 2) {
    const base = this.p.length / 3, n = V().crossVectors(side, dir).normalize(), p = o.clone(), d = dir.clone(), v = V();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; if (i) { p.addScaledVector(d, len / segs); d.y -= droop / segs; d.normalize(); }
      for (const s of [-1, 1]) {
        v.copy(p).addScaledVector(side, s * wid / 2).addScaledVector(n, -Math.abs(s) * wid * 0.05); this.p.push(v.x, v.y, v.z);
        const m = v.copy(n).lerp(nrm, blend).normalize(); this.n.push(m.x, m.y, m.z);
        this.u.push((s * 0.5 + 0.5) * 0.496 + 0.002 + mass * 0.5, t * 0.99 + 0.005); this.d.push(ao, ph, 0.35 + t * 0.9);
      }
      if (i < segs) { const k = base + i * 2; this.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aData', new THREE.Float32BufferAttribute(this.d, 3)); g.setIndex(this.i); return g;
  }
}
export { Mesher };

const SPEC = {
  pine: { H: 23, r: 0.23, crown: 0.6, prim: 34, len: 3.3, up: [0.15, 0.75], sec: 6, size: 1.35, wid: 1.0, droop: 0.12, bark: 'pineBark', vS: 0.95, bend: 0.5, wobble: 0.5, shape: t => 0.55 + 0.6 * Math.sin(t * 2.5), stubs: 26, card: 2 },
  birch: { H: 17.5, r: 0.13, crown: 0.26, prim: 46, len: 3.1, up: [0.5, 1.0], sec: 6, size: 1.05, wid: 0.85, droop: 1.3, bark: 'birchBark', vS: 0.85, bend: 0.9, wobble: 0.55, shape: t => Math.sin(Math.min(1, t * 1.5 + 0.35) * 1.75) * (1 - t * 0.55), stubs: 4, card: 2 },
  oak: { H: 16.5, r: 0.33, crown: 0.24, prim: 30, len: 5.6, up: [0.15, 0.7], sec: 9, size: 1.25, wid: 1.15, droop: 0.35, bark: 'oakBark', vS: 1.25, bend: 0.9, wobble: 0.9, shape: t => Math.sin(Math.min(1, t * 1.15 + 0.32) * 2.3), stubs: 5, card: 3 },
  spruce: { H: 21, r: 0.21, crown: 0.07, bark: 'pineBark', vS: 0.95, bend: 0.4, wobble: 0.12 },
  hazel: { H: 3.1, bush: true, bark: 'oakBark', vS: 0.8 },
};
const LODC = [1, 0.8, 0.5], LODS = [1, 1.1, 1.4];

function build(kind, seed, lod) {
  const S = SPEC[kind], w = new Mesher(), f = new Mesher(), r = rng(seed), keep = rng(seed + 5);
  const center = V(0, S.H * (S.bush ? 0.45 : 0.68), 0), rad = V(S.len || 3, S.H * 0.36, S.len || 3), tmp = V();
  const outward = p => tmp.set((p.x - center.x) / rad.x, (p.y - center.y) / rad.y + 0.25, (p.z - center.z) / rad.z).normalize().clone();
  const depthAO = p => clamp(0.3 + 0.75 * Math.hypot((p.x - center.x) / rad.x, (p.y - center.y) / rad.y, (p.z - center.z) / rad.z), 0.3, 1);
  const leaf = (o, dir, size, wid, droop, blend = 0.72) => {
    const side = V().crossVectors(dir, V(r() - 0.5, r() * 1.2 + 0.3, r() - 0.5)).normalize(), ph = r();
    if (keep() < LODC[lod]) f.card(o, dir, side, size * LODS[lod], wid * LODS[lod], droop, outward(o), blend, depthAO(o), ph, lod === 2 ? 1 : 0, lod === 2 ? 1 : 2);
  };
  if (S.bush) {
    for (let s = 0; s < 9; s++) {
      const a = s / 9 * 6.283 + r(), L = S.H * r.range(0.6, 1.05), lean = r.range(0.2, 0.62), pts = [], rd = []; const p = V(Math.cos(a) * 0.12, -0.1, Math.sin(a) * 0.12), d = V(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
      for (let i = 0; i <= 7; i++) { pts.push(p.clone()); rd.push(0.022 * (1 - i / 8.5)); d.x += Math.cos(a) * 0.07 + r.range(-0.08, 0.08); d.z += Math.sin(a) * 0.07 + r.range(-0.08, 0.08); d.normalize(); p.addScaledVector(d, L / 7); }
      if (lod < 2) w.tube(pts, rd, lod ? 3 : 6, S.vS);
      for (let i = 1; i <= 7; i++) for (let k = 0; k < 5; k++) { const b = r() * 6.283, q = V(Math.cos(b), r.range(-0.1, 0.8), Math.sin(b)).normalize(); leaf(pts[i], q, r.range(0.5, 0.8), r.range(0.45, 0.62), 0.45, 0.45); }
    }
    return { wood: w.geo(), leaf: f.geo() };
  }
  // pień
  const n = lod === 0 ? 26 : lod === 1 ? 10 : 5, pts = [], rd = [], ox = r() * 50, bow = S.wobble;
  const at = t => V((noise(ox, t * 3) - 0.5) * bow * 2.2 * t + (noise(ox + 9, t * 9) - 0.5) * bow * 0.35 * t, S.H * t, (noise(ox + 20, t * 3) - 0.5) * bow * 2.2 * t + (noise(ox + 30, t * 9) - 0.5) * bow * 0.35 * t);
  const rAt = t => S.r * Math.pow(1 - t * 0.93, 0.85);
  for (let i = 0; i <= n; i++) { const t = Math.pow(i / n, 1.35); pts.push(at(t)); rd.push(rAt(t)); }
  pts[0].y = -0.35;
  w.tube(pts, rd, lod === 0 ? 18 : lod === 1 ? 8 : 5, S.vS, 1, lod < 2 ? (kind === 'oak' ? 0.75 : 0.42) : 0.3, seed);
  if (kind === 'spruce') {
    const rows = lod === 0 ? 44 : lod === 1 ? 26 : 13;
    for (let i = 0; i < rows; i++) {
      const t = lerp(S.crown, 0.985, Math.pow(i / rows, 0.92)), q = 1 - t, L = (0.35 + 3.3 * Math.pow(q, 0.82)) * r.range(0.85, 1.1), k = lod === 0 ? 11 : lod === 1 ? 8 : 5, a0 = r() * 6;
      for (let j = 0; j < k; j++) {
        const a = a0 + j / k * 6.283 + r.range(-0.2, 0.2), d = V(Math.cos(a), lerp(-0.22, 0.5, t * t), Math.sin(a)).normalize(), side = V(-Math.sin(a), r.range(-0.35, 0.35), Math.cos(a)).normalize(), o = at(t), LL = L * r.range(0.72, 1.12);
        const nn = V(d.x * 0.7, 0.7, d.z * 0.7).normalize(), ao = clamp(0.34 + q * 0.2 + t * 0.6, 0.3, 1) * r.range(0.8, 1.05);
        f.card(o.clone().addScaledVector(d, 0.02), d, side, LL, LL * (lod === 2 ? 0.95 : 0.66), 0.42, nn, 0.75, ao, r(), lod === 2 ? 1 : (j & 1), lod === 0 ? 3 : 2);
        if (lod === 0 && L > 1.1) { const m = o.clone().addScaledVector(d, LL * 0.45); m.y -= 0.12 * LL * 0.45; f.card(m, V(d.x, d.y - 0.75, d.z).normalize(), side, LL * 0.42, LL * 0.4, 0.3, nn, 0.7, ao * 0.75, r(), 0, 1); }
      }
    }
    if (lod < 2) for (let i = 0; i < 18; i++) { const t = r.range(0.02, 0.12), a = r() * 6.283, o = at(t), d = V(Math.cos(a), -0.12, Math.sin(a)); w.tube([o, o.clone().addScaledVector(d, r.range(0.4, 1.3))], [0.012, 0.004], 3, 1, 0.7); }
    return { wood: w.geo(), leaf: f.geo() };
  }
  // suche kikuty na pniu
  if (lod < 2) for (let i = 0; i < S.stubs; i++) { const t = r.range(0.12, S.crown), a = r() * 6.283, o = at(t), d = V(Math.cos(a), r.range(-0.1, 0.35), Math.sin(a)).normalize(), L = r.range(0.15, 1.1); w.tube([o, o.clone().addScaledVector(d, L * 0.6), o.clone().addScaledVector(d, L).add(V(0, r.range(-0.1, 0.05), 0))], [0.022, 0.014, 0.005], lod ? 3 : 5, 1, 0.8); }
  for (let i = 0; i < S.prim; i++) {
    const t = lerp(S.crown, 0.99, Math.pow((i + r() * 0.8) / S.prim, 0.85)), ct = (t - S.crown) / (1 - S.crown), a = i * 2.4 + r.range(-0.5, 0.5);
    const L = S.len * Math.max(0.18, S.shape(ct)) * r.range(0.7, 1.15), el = lerp(S.up[0], S.up[1], ct) + r.range(-0.15, 0.2), d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), o = at(t), bp = [], br = [], k = lod ? 4 : 7, r0 = Math.min(rAt(t) * 0.62, 0.02 + L * 0.016);
    const p = o.clone(); const pr = [];
    for (let q = 0; q <= 7; q++) { pr.push(p.clone()); p.addScaledVector(d, L / 7); d.x += r.range(-0.14, 0.14); d.z += r.range(-0.14, 0.14); d.y += r.range(-0.1, 0.12) - S.droop * 0.05; d.normalize(); }
    for (let q = 0; q <= k; q++) { bp.push(pr[Math.round(q / k * 7)]); br.push(r0 * (1 - q / k * 0.86)); }
    if (lod < 2) w.tube(bp, br, lod ? 4 : 7, S.vS, 0.85);
    for (let j = 0; j < S.sec; j++) {
      const q = lerp(0.28, 1, (j + r() * 0.7) / S.sec), b = pr[Math.min(7, Math.round(q * 7))], sa = a + (j & 1 ? 1 : -1) * r.range(0.35, 1.15), se = el * 0.7 + r.range(-0.3, 0.6), sd = V(Math.cos(sa) * Math.cos(se), Math.sin(se), Math.sin(sa) * Math.cos(se)), sl = L * (1 - q * 0.6) * r.range(0.25, 0.5) + 0.15, e = b.clone().addScaledVector(sd, sl); e.y -= S.droop * 0.12 * sl;
      if (lod === 0) w.tube([b, b.clone().lerp(e, 0.5).add(V(0, 0.03, 0)), e], [r0 * 0.32, r0 * 0.22, 0.004], 4, S.vS, 0.8);
      for (let c = 0; c < S.card; c++) { const m = b.clone().lerp(e, c / S.card * 0.75 + 0.2), ca = sa + r.range(-0.9, 0.9), ce = se + r.range(-0.6, 0.5) - S.droop * 0.35; leaf(m, V(Math.cos(ca) * Math.cos(ce), Math.sin(ce), Math.sin(ca) * Math.cos(ce)).normalize(), S.size * r.range(0.75, 1.15), S.wid * r.range(0.8, 1.15), S.droop, 0.68); }
    }
  }
  return { wood: w.geo(), leaf: f.geo() };
}

function materials(T, kind) {
  const S = SPEC[kind], B = T[S.bark];
  const wood = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  wood.positionNode = placeInstance('wood', S.bend ?? 1);
  const h = varying(positionLocal.y), ao = varying(attribute('aData', 'vec3').x), tint = varying(attribute('iRot', 'vec4').y);
  let c = texture(B.map, uv()).rgb.mul(tint.mul(0.4).add(0.72));
  if (kind === 'pine') c = mix(c.mul(0.82), c.mul(vec3(1.9, 1.02, 0.55)), smoothstep(7, 14, h)); // rdzawa kora w górze sosny
  if (kind === 'birch') c = mix(c.mul(vec3(0.42, 0.38, 0.34)), c, smoothstep(0.1, 1.9, h.add(texture(B.map, uv().mul(0.3)).r)));
  wood.colorNode = kind === 'hazel' ? c : mossy(c, smoothstep(2.4, 0, h).mul(kind === 'pine' ? 0.12 : 0.24));
  const nt = texture(B.nor, uv());
  wood.normalNode = normalMap(nt.mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(kind === 'birch' ? 0.7 : 1));
  wood.roughnessNode = float(0.9); wood.aoNode = canopyAO(h).mul(ao).mul(nt.b.mul(0.7).add(0.45));

  const leaf = new LeafMaterial({ side: THREE.DoubleSide }, kind === 'pine' || kind === 'spruce' ? 0.45 : 1.05, kind === 'spruce' || kind === 'pine' ? 0.03 : 0.06);
  leaf.positionNode = placeInstance('leaf', S.bend ?? 1);
  const m = texture(T[kind], uv()), d = varying(attribute('aData', 'vec3')), dist = positionWorld.sub(cameraPosition).length();
  leaf.colorNode = Fn(() => {
    const rag = noiseAt(uv().mul(vec2(7, 3.5)).add(d.y.mul(7))).b.sub(0.5).mul(smoothstep(8, 30, dist)).mul(1.5); // poszarpane brzegi z daleka
    m.a.lessThan(mix(0.5, 0.36, smoothstep(5, 60, dist)).add(rag)).discard();
    const v = d.y.sub(0.5).mul(0.3).add(1), warm = mix(vec3(0.96, 1.0, 0.95), vec3(1.16, 1.02, 0.72), tint);
    return m.rgb.mul(v).mul(warm).mul(d.x.mul(0.45).add(0.6));
  })();
  leaf.normalNode = flatNormal(); leaf.aoNode = canopyAO(h).mul(d.x);
  return { wood, leaf };
}

export function makeForest(T, scene, opt) {
  const kinds = { pine: 3, birch: 3, oak: 3, spruce: 3, hazel: 3 }, groups = [];
  const r = rng(2024), trees = [], colliders = [];
  const free = (x, z, m) => pathDist(x, z) > m && trackDist(x, z) > m + 0.8 && houseDist(x, z) > 5.5 + m && Math.hypot(x - CAR.x, z - CAR.z) > 5;
  const taken = new Map(), key = (x, z) => ((x + 200) / 4 | 0) * 1000 + ((z + 200) / 4 | 0);
  const crowded = (x, z, d) => { const i = (x + 200) / 4 | 0, j = (z + 200) / 4 | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of taken.get((i + a) * 1000 + j + b) || []) if (Math.hypot(t[0] - x, t[1] - z) < d) return true; return false; };
  const put = (kind, x, z, s, solid) => {
    const k = key(x, z); if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, z]);
    trees.push({ kind, v: r() * kinds[kind] | 0, x, z, y: height(x, z), s, rot: r() * 6.283, tint: r(), ph: r(), lean: r.range(-0.03, 0.03) });
    if (solid) colliders.push([x, z, SPEC[kind].r * s * 1.25 + 0.22]);
  };
  for (let i = 0; i < 26000 * opt.trees; i++) {
    const x = r.range(-112, 165), z = r.range(-140, 140), d = forestDist(x, z), main = x < 20;
    if (d < 0.6 || d > (main ? 95 : 34)) continue;
    if (!free(x, z, 1.35) || crowded(x, z, d < 7 ? 2.6 : 3.1)) continue;
    const n = fbm(x * 0.035 + 7, z * 0.035, 3), q = r(); let kind;
    if (d < 9) kind = q < 0.36 ? 'oak' : q < 0.72 ? 'birch' : q < 0.85 ? 'pine' : 'spruce';
    else kind = n > 0.54 ? (q < 0.55 ? 'spruce' : q < 0.9 ? 'pine' : 'birch') : (q < 0.66 ? 'pine' : q < 0.82 ? 'birch' : q < 0.92 ? 'oak' : 'spruce');
    if (kind === 'spruce' && pathDist(x, z) < 3.6) kind = 'pine';
    if (kind === 'oak' && pathDist(x, z) < 2.6) kind = 'birch';
    put(kind, x, z, r.range(0.72, 1.14) * (d < 5 ? 0.8 : 1) * (kind === 'spruce' && r() < 0.35 ? r.range(0.18, 0.5) : 1), true);
  }
  for (let i = 0; i < 5200; i++) {
    const x = r.range(-95, 140), z = r.range(-115, 115), d = forestDist(x, z);
    if (d < -3 || d > 60) continue;
    if (r() > (d < 6 ? 0.55 : 0.07 + 0.16 * smooth(0.5, 0.65, fbm(x * 0.06, z * 0.06, 2)))) continue;
    if (!free(x, z, 1.9) || crowded(x, z, 1.5)) continue;
    put('hazel', x, z, r.range(0.45, 1.2), false);
  }
  // samotna brzoza i dąb przy domku oraz krzewy na łące
  put('birch', 41.5, -19, 1, true); put('oak', 59, -23, 1.05, true); put('birch', 60, 2, 0.8, true); put('hazel', 44, -17.5, 0.9, false); put('hazel', 57.5, -9, 0.8, false);

  // miejsce na murek, ławkę i drogowskaz
  for (const a of [trees, colliders]) for (let i = a.length - 1; i >= 0; i--) if (nearProp(a[i].x ?? a[i][0], a[i].z ?? a[i][1])) a.splice(i, 1);

  let k = 0;
  for (const kind in kinds) {
    const M = materials(T, kind);
    for (let v = 0; v < kinds[kind]; v++) {
      const list = trees.filter(t => t.kind === kind && t.v === v); if (!list.length) continue;
      for (let lod = 0; lod < 3; lod++) {
        const g = build(kind, 100 + k * 7, lod);
        const mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
        const pos = mk(), rot = mk(), meshes = [];
        if (g.wood.index.count) meshes.push(instMesh(g.wood, pos, rot, 0, M.wood));
        meshes.push(instMesh(g.leaf, pos, rot, 0, M.leaf));
        meshes.forEach(m => scene.add(m)); groups.push({ list, lod, pos, rot, meshes, bush: kind === 'hazel' });
      }
      k++;
    }
  }
  const last = V(1e6, 0, 0), D = opt.lod;
  function update(cam, force) {
    if (!force && last.distanceTo(cam) < 2.5) return;
    last.copy(cam);
    for (const g of groups) {
      const m = g.bush ? 0.55 : 1, lo = g.lod === 0 ? 0 : g.lod === 1 ? D[0] * m : D[1] * m, hi = g.lod === 0 ? D[0] * m : g.lod === 1 ? D[1] * m : (g.bush ? 100 : 400); let n = 0;
      for (const t of g.list) {
        const d = Math.hypot(t.x - cam.x, t.z - cam.z); if (d < lo || d >= hi) continue;
        g.pos.array.set([t.x, t.y - 0.03, t.z, t.s], n * 4); g.rot.array.set([t.rot, t.tint, t.ph, t.lean], n * 4); n++;
      }
      g.pos.needsUpdate = g.rot.needsUpdate = true;
      for (const q of g.meshes) { q.geometry.instanceCount = n; q.visible = n > 0; }
    }
  }
  // siatka samego pnia (pierwsza rura w geometrii LOD0), potrzebna twarzom w korze
  const trunk = t => { const g = groups.find(q => q.lod === 0 && q.list.includes(t)); return { geo: g.meshes[0].geometry, seg: 18, rings: 27, bark: T[SPEC[t.kind].bark] }; };
  return { update, colliders, trees, crowded, trunk };
}
