// Ludzkie twarze wypychające korę od środka pnia. Powierzchnia startuje dokładnie z geometrii drzewa,
// więc słoje, mech i światło przechodzą na twarz bez szwu. Mimika to kilkanaście parametrów liczonych w shaderze.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, vec4, uniform, attribute, texture, uv, positionLocal, normalLocal, positionWorld, mix, smoothstep, varying, normalMap, exp, max, min, sin, cos, abs, sqrt, clamp as tclamp } from 'three/tsl';
import { placeInstance, canopyAO, mossy, noiseAt } from './shading.js';
import { SUN, height } from './world.js';
import { rng, clamp, lerp } from './util.js';

const UNIT = 0.178, NX = 150, NY = 190, HX = 1.06, HY = 1.36; // jednostka twarzy w metrach, siatka i zasięg płata

// --- miny: [usta, uśmiech, dzióbek, język | brewL, brewP, marszczenie, policzki | okoL, okoP, zez, żuchwa w bok] ---
const REST = [0.02, 0, 0, 0, 0, 0, 0, 0, 0.75, 0.75, 0, 0];
const MINY = [
  [0.42, 0.45, 0, 1, 0.9, -0.5, 0, 0, 1.15, 0.0, 0, 0.15],     // język i puszczone oko
  [0.0, -0.15, 0.9, 0, 0.7, 0.7, 0, 1.15, 1.35, 1.35, 1, 0],   // nadęte policzki, zez
  [0.34, 1.25, 0, 0, 1, 1, 0, 0.3, 1.3, 1.3, 0, 0],            // za szeroki uśmiech
  [1.15, -0.1, 0.35, 0, 1.2, 1.2, 0, 0, 1.45, 1.45, 0, 0],     // niemy krzyk
  [0.12, 0.35, 0, 0, -0.8, 0.9, 0.7, 0, 0.3, 1.15, 0, 1],      // żuchwa na bok
  [0.05, -0.2, 1.25, 0, 1.1, -0.6, 0.2, 0, 1.0, 0.55, 0, -0.5],// kaczy dzióbek
  [0.10, -1.2, 0, 0, 0.5, 0.5, 1, 0.2, 0.55, 0.55, 0, 0],      // wielki smutek
  [0.75, 0.7, 0, 1.25, 1.1, 1.1, 0, 0, 1.4, 1.4, 1, 0],        // język i zez
];
const SHOCK = [0.7, -0.2, 0.6, 0, 1.3, 1.3, 0, 0, 1.5, 1.5, 0, 0];

function makeSlot(T, scene) {
  const u4 = () => uniform(new THREE.Vector4()), A = u4(), B = u4(), C = u4(), D = u4(), out = uniform(new THREE.Vector3(1, 0, 0)), inv = uniform(1), mossK = uniform(0.12), base = uniform(1), lift = uniform(1);
  // D = wysunięcie, spojrzenie x, spojrzenie y, język w bok
  const g = (x, y, cx, cy, sx, sy) => exp(x.sub(cx).div(sx).pow(2).add(y.sub(cy).div(sy).pow(2)).negate());
  const sq = v => v.mul(v);
  const mouth = (x0, y) => { // wspólna geometria ust dla kształtu i koloru
    const x = x0.sub(C.w.mul(0.10)), w = A.y.mul(0.075).sub(A.z.mul(0.105)).add(0.235).max(0.07), q = x.div(w), arc = sqrt(sq(q).oneMinus().max(0)), mid = A.y.mul(0.085).mul(sq(q).sub(0.35)).sub(0.52);
    const hi = A.x.mul(0.055).mul(arc), lo = A.x.mul(0.215).mul(arc), dy = y.sub(mid);
    return { x, w, q, arc, mid, dy, hi, lo, inside: smoothstep(-0.012, 0.012, min(hi.sub(dy), dy.add(lo)).sub(0.004)).mul(smoothstep(1.0, 0.93, abs(q))) };
  };
  const eye = (x, y) => {
    const s = smoothstep(-0.03, 0.03, x), open = mix(C.x, C.y, s), ex = abs(x).sub(0.29), ey = y.sub(0.105), arc = sq(ex.div(0.142)).oneMinus().max(0), up = arc.mul(open).mul(0.074), dn = arc.mul(open).mul(0.040);
    return { s, ex, ey, inside: smoothstep(-0.006, 0.008, min(up.sub(ey), ey.add(dn)).sub(0.003)).mul(smoothstep(0.01, 0.06, open)) };
  };
  const tongue = (x, y) => { const cy = float(-0.60).sub(A.w.mul(0.13)), tx = x.sub(C.w.mul(0.1)).sub(D.w.mul(0.06)), r = sq(tx.div(0.105)).add(sq(y.sub(cy).div(A.w.mul(0.10).add(0.09)))); return r.oneMinus().max(0).mul(smoothstep(0.05, 0.3, A.w)); };
  const relief = Fn(([x0, y0]) => {
    // dolna szczęka zjeżdża w dół i na bok
    const jaw = smoothstep(-0.38, -0.72, y0), x = x0.sub(jaw.mul(C.w).mul(0.10)), y = y0.add(jaw.mul(A.x).mul(0.15)), ax = abs(x), s = smoothstep(-0.05, 0.05, x), brow = mix(B.x, B.y, s);
    const wd = float(0.76).sub(smoothstep(-0.15, -1.05, y).mul(0.27)).add(B.w.mul(g(ax, y, 0.5, -0.42, 0.5, 0.3)).mul(0.08)), m = sq(x.div(wd)).add(sq(y.sub(0.03).div(1.06))).oneMinus().max(0);
    const h = float(1).sub(sq(m.oneMinus())).mul(0.40).add(m.mul(0.10)).toVar();
    const by = brow.mul(0.075).add(0.285).sub(B.z.mul(0.04)).sub(sq(ax.sub(0.28)).mul(0.9)).sub(B.z.mul(0.22).mul(float(0.3).sub(ax)));
    h.addAssign(exp(sq(y.sub(by).div(0.062)).negate()).mul(smoothstep(0.62, 0.42, ax)).mul(smoothstep(0.03, 0.14, ax)).mul(0.085));       // łuk brwiowy
    h.subAssign(g(ax, y, 0.285, 0.10, 0.19, 0.125).mul(0.17));                                                                          // oczodoły
    const e = eye(x, y0); h.addAssign(sqrt(sq(e.ex.div(0.165)).add(sq(e.ey.div(0.125))).oneMinus().max(0)).mul(0.115)); h.addAssign(sqrt(sq(e.ex.div(0.165)).add(sq(e.ey.div(0.125))).oneMinus().max(0)).mul(e.inside.oneMinus()).mul(0.030)); // gałka i powieka
    h.subAssign(exp(sq(e.ey.sub(sq(e.ex).mul(-2.2)).sub(0.088).div(0.013)).negate()).mul(smoothstep(0.15, 0.08, abs(e.ex))).mul(0.026)); // fałda powieki
    h.subAssign(exp(sq(e.ey.add(0.085).add(sq(e.ex).mul(-1.5)).div(0.018)).negate()).mul(smoothstep(0.16, 0.06, abs(e.ex))).mul(0.020)); // worek pod okiem
    const nl = smoothstep(0.30, -0.20, y), nw = nl.mul(0.035).add(0.052);                                                                 // nos
    h.addAssign(exp(sq(x.div(nw)).negate()).mul(smoothstep(0.42, 0.18, y)).mul(smoothstep(-0.315, -0.235, y)).mul(nl.mul(0.19).add(0.095)));
    h.addAssign(g(x, y, 0, -0.205, 0.082, 0.072).mul(0.095)); h.addAssign(g(ax, y, 0.098, -0.245, 0.044, 0.048).mul(0.095)); h.subAssign(g(ax, y, 0.047, -0.300, 0.024, 0.017).mul(0.12));
    h.addAssign(g(ax, y, 0.43, -0.07, 0.17, 0.13).mul(A.y.max(0).mul(0.05).add(0.062)));                                                  // kości policzkowe
    h.addAssign(g(ax, y, 0.37, -0.42, 0.19, 0.17).mul(B.w.mul(0.17).sub(0.030)));                                                         // policzki
    const fold = ax.sub(float(-0.22).sub(y).mul(0.58).add(0.135)); h.subAssign(exp(sq(fold.div(0.026)).negate()).mul(smoothstep(-0.18, -0.27, y)).mul(smoothstep(-0.62, -0.46, y)).mul(abs(A.y).mul(0.045).add(0.022)));
    const M = mouth(x0, y0), lip = A.z.mul(0.075).add(0.062), edge = smoothstep(1.12, 0.72, abs(M.q));                                      // usta
    h.addAssign(g(x0.sub(C.w.mul(0.1)), y0, 0, -0.53, 0.25, 0.17).mul(0.06)); h.subAssign(g(x, y, 0, -0.38, 0.020, 0.055).mul(0.022));
    h.addAssign(exp(sq(M.dy.sub(M.hi).sub(0.036).div(0.032)).negate()).mul(edge).mul(lip)); h.addAssign(exp(sq(M.dy.add(M.lo).add(0.042).div(0.038)).negate()).mul(edge).mul(lip.mul(1.15)));
    h.subAssign(exp(sq(M.dy.div(0.011)).negate()).mul(edge).mul(M.inside.oneMinus()).mul(0.055));
    const teeth = smoothstep(0.085, 0.06, M.hi.sub(M.dy)).mul(M.inside); h.subAssign(M.inside.mul(mix(0.27, 0.075, teeth)));
    h.addAssign(sqrt(tongue(x0, y0)).mul(A.w.mul(0.17).add(0.16)));
    h.addAssign(g(x, y, 0, -0.83, 0.17, 0.115).mul(0.105)); h.subAssign(g(x, y, 0, -0.685, 0.17, 0.035).mul(0.035));                          // broda
    h.subAssign(exp(sq(ax.sub(0.052).div(0.014)).negate()).mul(g(x, y, 0, 0.30, 0.2, 0.11)).mul(B.z.max(0)).mul(0.045));                  // lwia zmarszczka
    h.addAssign(sin(y.add(sq(x).mul(0.12)).mul(62)).mul(smoothstep(0.36, 0.48, y)).mul(smoothstep(0.80, 0.62, y)).mul(smoothstep(0.52, 0.2, ax)).mul(brow.max(0)).mul(0.011));
    // wyłanianie: twarz jest dociskana od środka, a kora napina się na niej jak błona
    const a = h.sub(D.x.oneMinus().mul(0.95)), k = float(0.085), mx = k.sub(abs(a)).max(0).div(k);
    return max(a, 0).add(sq(mx).mul(k).mul(0.25));
  });

  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), F = attribute('aF', 'vec2');
  m.positionNode = Fn(() => {
    const p0 = positionLocal.toVar(), n0 = normalLocal.toVar(), f = F, e = 0.011, dir = mix(n0, vec3(out), 0.6).normalize().toVar(), rim = smoothstep(HX, HX - 0.1, abs(f.x)).mul(smoothstep(HY, HY - 0.1, abs(f.y)));
    const h = relief(f.x, f.y).toVar(), hx = relief(f.x.add(e), f.y).sub(h).div(e), hy = relief(f.x, f.y.add(e)).sub(h).div(e), T1 = vec3(0, 1, 0).cross(n0).normalize(), T2 = n0.cross(T1);
    positionLocal.assign(p0.add(dir.mul(h.mul(rim).mul(UNIT * 1.2).sub(0.006).mul(inv))));
    normalLocal.assign(n0.sub(T1.mul(hx.mul(rim))).sub(T2.mul(hy.mul(rim))).normalize());
    return placeInstance('wood', 0.7);
  })();
  const h = varying(positionLocal.y), ao = varying(attribute('aData', 'vec3').x), tint = varying(attribute('iRot', 'vec4').y), map = texture(T.pineBark.map, uv()), soft = texture(T.pineBark.map, uv()).level(5.2), nt = texture(T.pineBark.nor, uv()), f = varying(F), D1 = varying(relief(F.x, F.y));
  const on = smoothstep(0.02, 0.16, D1), E = eye(f.x, f.y), M = mouth(f.x, f.y), eyeM = E.inside.mul(smoothstep(0.55, 0.85, D.x)), tg = smoothstep(0.02, 0.16, tongue(f.x, f.y)), mouthM = M.inside.mul(smoothstep(0.5, 0.8, D.x));
  // zagłębienia przyciemniane tak, jak robi to brud w korze
  const cav = tclamp(g(abs(f.x), f.y, 0.17, 0.12, 0.07, 0.10).mul(0.55).add(g(abs(f.x), f.y, 0.29, 0.215, 0.17, 0.04).mul(0.5)).add(g(abs(f.x), f.y, 0.047, -0.30, 0.035, 0.022).mul(0.85)).add(g(f.x, f.y, 0, -0.685, 0.18, 0.045).mul(0.35)).add(g(abs(f.x), f.y, 0.17, -0.28, 0.04, 0.09).mul(0.4)).add(exp(sq(M.dy.div(0.018)).negate()).mul(smoothstep(1.1, 0.8, abs(M.q))).mul(0.7)), 0, 0.88).mul(on);
  const smoothed = mix(map.rgb, soft.rgb.mul(vec3(2.5, 2.3, 2.05)).mul(lift).mul(map.g.div(soft.g.max(0.02)).pow(0.62)), on.mul(0.85)), bark = smoothed.mul(tint.mul(0.4).add(0.72)).mul(base), barkM = mossy(bark, smoothstep(2.4, 0, h).mul(mossK).sub(on.mul(0.16)));
  const gz = vec2(D.y.sub(mix(float(-1), 1, E.s).mul(C.z).mul(0.05)), D.z), ep = vec2(f.x.sub(mix(float(-0.29), 0.29, E.s)), E.ey).sub(gz), er = ep.length(), fib = noiseAt(vec2(ep.x.mul(9), ep.y.mul(9))).b;
  const iris = mix(vec3(0.24, 0.12, 0.025), vec3(0.05, 0.022, 0.008), smoothstep(0.02, 0.055, er)).mul(fib.mul(1.2).add(0.4)), eyeC = mix(mix(vec3(0.004), iris, smoothstep(0.019, 0.026, er)), vec3(0.27, 0.205, 0.12).mul(noiseAt(f.mul(1.7)).b.mul(0.5).add(0.7)), smoothstep(0.052, 0.062, er)).mul(smoothstep(0.15, 0.07, abs(E.ex)).mul(0.6).add(0.4)).mul(smoothstep(0.075, 0.02, E.ey).mul(0.45).add(0.55));
  const teeth = smoothstep(0.075, 0.055, M.hi.sub(M.dy)), gap = smoothstep(0.03, 0.16, abs(sin(M.x.mul(52)))), mouthC = mix(vec3(0.010, 0.005, 0.003), vec3(0.25, 0.185, 0.10).mul(gap.mul(0.8).add(0.2)), teeth.mul(smoothstep(0.98, 0.6, abs(M.q))));
  const tongueC = vec3(0.21, 0.095, 0.055).mul(noiseAt(f.mul(4)).b.mul(0.7).add(0.6)).mul(smoothstep(0.0, 0.018, abs(f.x.sub(C.w.mul(0.1)).sub(D.w.mul(0.06)))).mul(0.45).add(0.55));
  const worn = barkM.mul(on.mul(0.16).add(1)).mul(cav.mul(0.82).oneMinus()); // wypukłości lekko wytarte
    const wet = max(eyeM, tg);
  // rzeźbiarskie światło z góry i z boku: w cieniu lasu bez niego rysy się gubią
  const nl = varying(normalLocal).normalize(), key = vec3(out).mul(0.45).add(vec3(0, 0.72, 0)).add(vec3(0, 1, 0).cross(vec3(out)).mul(-0.5)).normalize(), form = mix(float(1), smoothstep(-0.15, 1.0, nl.dot(key)).mul(1.5).add(0.42), on.mul(wet.mul(0.7).oneMinus()));
  m.colorNode = mix(mix(mix(worn, mouthC, mouthM), tongueC, tg), eyeC.mul(1.25), eyeM).mul(form);
  m.normalNode = normalMap(nt.mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(on.mul(-0.35).add(1).mul(wet.oneMinus()).mul(mouthM.mul(0.8).oneMinus())));
  m.roughnessNode = mix(mix(float(0.9), 0.35, tg), 0.07, eyeM); m.aoNode = canopyAO(h).mul(ao).mul(mix(nt.b.mul(0.7).add(0.45), 0.9, wet)).mul(cav.mul(0.6).oneMinus());
  m.emissiveNode = vec3(1.0, 1.05, 0.95).mul(smoothstep(0.013, 0.006, ep.sub(vec2(0.018, 0.022)).length())).mul(eyeM).mul(canopyAO(2)); // błysk nieba w oku

  const geo = new THREE.InstancedBufferGeometry(), W = NX + 1, V = W * (NY + 1), idx = [], mk = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(V * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a; };
  const P = mk('position', 3), N = mk('normal', 3), UV = mk('uv', 2), AD = mk('aData', 3), FA = mk('aF', 2);
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const k = j * W + i; FA.setXY(k, (i / NX * 2 - 1) * HX, (j / NY * 2 - 1) * HY); if (i < NX && j < NY) idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
  geo.setIndex(idx); const ip = new THREE.InstancedBufferAttribute(new Float32Array([0, -80, 0, 1]), 4), ir = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); geo.setAttribute('iPos', ip); geo.setAttribute('iRot', ir); geo.instanceCount = 1;
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.layers.set(1); scene.add(mesh);

  // przykleja płat do pnia: próbkuje siatkę drzewa wokół kierunku dir (świat) na wysokości oczu
  function attach(tree, trunk, dir) {
    const c = Math.cos(tree.rot), s = Math.sin(tree.rot), dx = dir.x * c - dir.z * s, dz = dir.z * c + dir.x * s, an0 = Math.atan2(-dz, dx), S = trunk.seg, w = S + 1, tp = trunk.geo.attributes.position, tn = trunk.geo.attributes.normal, tu = trunk.geo.attributes.uv, ta = trunk.geo.attributes.aData;
    const rows = []; for (let i = 0; i < trunk.rings; i++) { let y = 0; for (let q = 0; q < S; q++) y += tp.getY(i * w + q); rows.push(y / S); }
    const y0 = 1.42 / tree.s, K = tu.getX(S) - tu.getX(0), row = y => { let i = 0; while (i < rows.length - 2 && rows[i + 1] < y) i++; return [i, clamp((y - rows[i]) / (rows[i + 1] - rows[i]))]; };
    const [ri] = row(y0), cx = (tp.getX(ri * w) + tp.getX(ri * w + S / 2)) / 2, cz = (tp.getZ(ri * w) + tp.getZ(ri * w + S / 2)) / 2, rad = Math.hypot(tp.getX(ri * w) - cx, tp.getZ(ri * w) - cz), U = clamp(rad * tree.s * 1.18, 0.19, 0.265) / tree.s;
    for (let j = 0; j <= NY; j++) {
      const [r, b] = row(y0 + FA.getY(j * W) * U);
      for (let i = 0; i <= NX; i++) {
        const k = j * W + i, an = an0 + FA.getX(i) * U / rad, q0 = an / (Math.PI * 2) * S, q = ((q0 % S) + S) % S, a = Math.floor(q), t = q - a, k0 = r * w + a, get = (A, g) => lerp(lerp(A[g](k0), A[g](k0 + 1), t), lerp(A[g](k0 + w), A[g](k0 + w + 1), t), b);
        P.setXYZ(k, get(tp, 'getX'), get(tp, 'getY'), get(tp, 'getZ')); const nx = get(tn, 'getX'), ny = get(tn, 'getY'), nz = get(tn, 'getZ'), l = Math.hypot(nx, ny, nz); N.setXYZ(k, nx / l, ny / l, nz / l);
        UV.setXY(k, q0 / S * K, get(tu, 'getY')); AD.setXYZ(k, get(ta, 'getX'), 0, 0);
      }
    }
    for (const a of [P, N, UV, AD]) a.needsUpdate = true;
    out.value.set(Math.cos(an0), 0, -Math.sin(an0)); inv.value = U / UNIT; map.value = soft.value = trunk.bark.map; nt.value = trunk.bark.nor; mossK.value = tree.kind === 'pine' ? 0.12 : 0.24; lift.value = tree.kind === 'pine' ? 1 : 0.7; base.value = tree.kind === 'pine' ? 0.82 : 1;
    ip.array.set([tree.x, tree.y - 0.03, tree.z, tree.s]); ir.array.set([tree.rot, tree.tint, tree.ph, tree.lean]); ip.needsUpdate = ir.needsUpdate = true;
  }
  return { A, B, C, D, mesh, attach, tree: null };
}

export function makeFaces(T, scene, forest, audio) {
  const slots = [makeSlot(T, scene), makeSlot(T, scene)], r = rng(Date.now() & 0xffff), cand = forest.trees.filter(t => (t.kind === 'pine' || t.kind === 'oak') && t.s > 0.8);
  slots.forEach(s => Object.assign(s, { cur: REST.slice(), vel: REST.map(() => 0), goal: REST, out: 0, state: 'off', t: 0, left: 0, blink: 2, gx: 0, gy: 0, last: null })); let wait = 2.5, frames = 0, t = 0;
  const blocked = (px, pz, q) => forest.trees.some(o => { if (o === q) return false; const vx = q.x - px, vz = q.z - pz, l2 = vx * vx + vz * vz, u = ((o.x - px) * vx + (o.z - pz) * vz) / l2; return u > 0.05 && u < (o.kind === 'hazel' || o.kind === 'spruce' ? 1.15 : 0.98) && Math.hypot(px + vx * u - o.x, pz + vz * u - o.z) < (o.kind === 'hazel' ? 1.1 * o.s : o.kind === 'spruce' ? 2.4 * o.s : 0.45); });
  function choose(pl) { // blisko, przed oczami, niezasłonięte, najlepiej z odrobiną słońca na korze
    let best = null, bs = 1e9; const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw);
    for (const q of cand) { const dx = q.x - pl.x, dz = q.z - pl.z, d = Math.hypot(dx, dz); if (d < 3.4 || d > 10.5 || slots.some(s => s.tree === q || s.last === q)) continue; const c = (dx * fx + dz * fz) / d; if (c < 0.80) continue; const sc = Math.abs(d - 5) + (1 - c) * 9 + (dx * SUN.x + dz * SUN.z) / d * 3.5; if (sc < bs && !blocked(pl.x, pl.z, q)) { bs = sc; best = q; } }
    return best;
  }
  const sound = (kind, s, pl) => { const dx = s.tree.x - pl.x, dz = s.tree.z - pl.z, d = Math.hypot(dx, dz); audio.bark(kind, 1 / (1 + d * d * 0.05), clamp((dx * Math.cos(pl.yaw) - dz * Math.sin(pl.yaw)) / Math.max(d, 1), -1, 1) * 0.8); };
  function summon(s, q, pl) {
    const l = Math.hypot(pl.x - q.x, pl.z - q.z); s.tree = q; s.dir = { x: (pl.x - q.x) / l, z: (pl.z - q.z) / l }; s.attach(q, forest.trunk(q), s.dir); s.state = 'in'; s.t = 0; s.goal = REST.map((v, i) => i === 8 || i === 9 ? 0 : v); s.cur = s.goal.slice(); s.left = 3 + (r() * 3 | 0); s.mesh.visible = true; sound('in', s, pl);
  }
  function update(dt, pl) {
    t += dt; if (++frames === 3) slots.forEach(s => { if (s.state === 'off') s.mesh.visible = false; }); // pierwsze klatki tylko kompilują shader
    if (pl.active && (wait -= dt) < 0) { const s = slots.find(q => q.state === 'off'), q = s && choose(pl); if (q) { summon(s, q, pl); wait = r.range(5, 13); } else wait = 0.7; }
    for (const s of slots) {
      if (s.state === 'off') continue; s.t += dt; const q = s.tree, dx = pl.x - q.x, dz = pl.z - q.z, d = Math.hypot(dx, dz), side = Math.abs(dx * s.dir.z - dz * s.dir.x) / Math.max(d, 0.1), front = (dx * s.dir.x + dz * s.dir.z) / Math.max(d, 0.1);
      if (s.state === 'in') { s.out += (1 - s.out) * (1 - Math.exp(-dt * 1.15)); if (s.out > 0.72) s.goal = REST; if (s.t > 3.4) { s.state = 'play'; s.t = 9; } }
      else if (s.state === 'play') { s.out += (1.02 - s.out) * Math.min(1, dt * 2); if (s.t > s.hold || s.t >= 9) { if (s.left-- <= 0) { s.state = 'out'; s.t = 0; s.goal = REST; sound('out', s, pl); } else { let g; do g = r.pick(MINY); while (g === s.goal); s.goal = g; s.t = 0; s.hold = r.range(1.3, 2.5); sound(g[3] > 0.5 ? 'pop' : 'creak', s, pl); } } }
      else if (s.state === 'shock') { if (s.t > 0.75) { s.state = 'out'; s.t = 0; s.fast = true; sound('out', s, pl); } }
      else { s.goal = REST.map((v, i) => i === 8 || i === 9 ? 0 : v); s.out -= dt * (s.fast ? 1.9 : 0.55); if (s.out <= 0) { s.out = 0; s.state = 'off'; s.fast = false; s.last = s.tree; s.tree = null; s.mesh.visible = false; continue; } }
      // podejdziesz za blisko: zdziwienie i ucieczka w drewno; odejdziesz: chowa się spokojnie
      if ((s.state === 'play' || s.state === 'in') && d < 1.75 && s.out > 0.4) { s.state = 'shock'; s.t = 0; s.goal = SHOCK; sound('gasp', s, pl); } else if (s.state === 'play' && (d > 16 || front < 0.15)) { s.state = 'out'; s.t = 0; }
      for (let i = 0; i < 12; i++) { const k = i === 8 || i === 9 ? 260 : i === 3 ? 95 : 62 + i * 3; s.vel[i] += ((s.goal[i] - s.cur[i]) * k - s.vel[i] * Math.sqrt(k) * 1.45) * dt; s.cur[i] += s.vel[i] * dt; }
      if ((s.blink -= dt) < -0.13) s.blink = r.range(1.6, 5); const lid = s.blink < 0 ? 0.04 : 1, n = (a, b) => Math.sin(t * a + b) * Math.sin(t * a * 0.63 + b * 2), v = s.cur, sg = (dx * s.dir.z - dz * s.dir.x) / Math.max(d, 0.1);
      s.gx += (clamp(sg * 0.075, -0.055, 0.055) - s.gx) * Math.min(1, dt * 7); s.gy += (clamp((1.44 - 1.42) / d * 0.1 + n(0.9, 2) * 0.004, -0.02, 0.02) - s.gy) * Math.min(1, dt * 7);
      s.A.value.set(Math.max(0, v[0] + n(3.1, 1) * 0.018), v[1] + n(1.7, 4) * 0.05, Math.max(0, v[2]), Math.max(0, v[3])); s.B.value.set(v[4] + n(1.3, 7) * 0.09, v[5] + n(1.5, 9) * 0.09, v[6], v[7] + (v[7] > 0.5 ? n(5, 3) * 0.08 : 0)); s.C.value.set(Math.max(0, v[8]) * lid, Math.max(0, v[9]) * lid, v[10], v[11] + n(1.1, 5) * 0.05); s.D.value.set(clamp(s.out, 0, 1), s.gx, s.gy, v[3] > 0.4 ? Math.sin(t * 5.5) : 0);
    }
  }
  return { update, slots, summon, choose, MINY, set wait(v) { wait = v; } };
}
