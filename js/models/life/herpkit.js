/* LifeKit — zestaw gada i płaza (HerpKit, js/models/life/herpkit.js): z danych gatunku składa jaszczurkę, padalca, żabę
   albo kameleona. Gatunki to same dane: creatures/sand-lizard.js, slow-worm.js, common-frog.js, tree-frog.js, chameleon.js
   (nowy gad = nowe dane, nie kopia kodu; pod mieszanie genów). Długości w metrach.

   Cała skóra (ciało z ogonem, nogi, palce, grzebień) to jedna zginana bryła. Wzór i łuski liczy shader w układzie skóry:
   łuska to komórka siatki „wzdłuż × dookoła ciała”, więc przy ogonie maleje razem z obwodem; liczba łusek w obwodzie
   pochodzi z danych gatunku (D.skin.around). Barwy: funkcja GLSL gatunku pattern(p, n, part, id) — p w metrach w spoczynku.
   Kości: root (miednica), łańcuch w przód (D.spine, ostatnia to head), ogon (tail1…), nogi hip / knee / foot / toe. */
import { THREE } from '../../core/three-global.js';
import './lifekit.js';
import './move/herp.js';
(function () {
"use strict";
const LK = window.LifeKit, U = LK.util, V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => new THREE.Color(h);

// ---------- bryła z przekrojów: siatka obwód × długość ----------
// ring: { c środek, u, v osie (jednostkowe), ru promień wzdłuż u, vt / vb promień w górę / w dół wzdłuż v, w [[kość, waga], …] }
class Skin {
  constructor() { this.pos = []; this.nor = []; this.s = []; this.part = []; this.si = []; this.sw = []; this.ix = []; }
  get count() { return this.pos.length / 3; }
  vert(p, n, s, t, part, w) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.s.push(s, t); this.part.push(part);
    const q = w.slice().sort((a, b) => b[1] - a[1]).slice(0, 4), sum = q.reduce((a, b) => a + b[1], 0) || 1; for (let i = 0; i < 4; i++) { this.si.push(q[i] ? q[i][0] : 0); this.sw.push(q[i] ? q[i][1] / sum : 0); } }
  loft(rings, seg, part, around, weight) {
    const n = rings.length, P = [], base = this.count, along = [0]; let vol = 0;
    for (const r of rings) { const row = []; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); row.push(r.c.clone().addScaledVector(r.u, c * r.ru).addScaledVector(r.v, s * (s > 0 ? r.vt : r.vb))); } P.push(row); }
    const size = (r) => Math.max(1e-5, Math.PI * (r.ru + (r.vt + r.vb) / 2) / around);   // bok łuski = obwód / liczba łusek
    for (let i = 1; i < n; i++) along.push(along[i - 1] + rings[i].c.distanceTo(rings[i - 1].c) / ((size(rings[i]) + size(rings[i - 1])) / 2));
    const a = V(), b = V(), m = V(), dir = rings[n - 1].c.clone().sub(rings[0].c), flip = V().crossVectors(rings[0].u, rings[0].v).dot(dir) > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
      a.subVectors(P[i][(j + 1) % seg], P[i][(j - 1 + seg) % seg]); b.subVectors(P[Math.min(n - 1, i + 1)][j], P[Math.max(0, i - 1)][j]); m.crossVectors(a, b).multiplyScalar(flip);
      if (i === 0 || i === n - 1 || m.lengthSq() < 1e-20) { if (rings[i].ru < 1e-4 || m.lengthSq() < 1e-20) m.copy(dir).multiplyScalar(i === 0 ? -1 : 1); } m.normalize();
      this.vert(P[i][j], m, along[i], j / seg * around, part, weight ? weight(rings[i], P[i][j], m) : rings[i].w);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const A = base + i * (seg + 1) + j, B = A + 1, C = A + seg + 1, D = C + 1; if (flip > 0) this.ix.push(A, B, C, B, D, C); else this.ix.push(A, C, B, B, C, D); }
    for (let i = 0; i < n - 1; i++) { const r = rings[i], q = rings[i + 1]; vol += Math.PI / 2 * (r.ru * (r.vt + r.vb) + q.ru * (q.vt + q.vb)) / 2 * r.c.distanceTo(q.c); }
    return vol;
  }
  // walec o zmiennym promieniu przez punkty (palce, kolce); końce zaokrąglone
  tube(pts, rad, seg, part, around, w, flat = 1) {
    const cv = new THREE.CatmullRomCurve3(pts), n = Math.max(3, pts.length * 3), R = [], up = V(0, 1, 0), q = (t) => { const f = t * (rad.length - 1), i = Math.min(rad.length - 2, Math.floor(f)); return lerp(rad[i], rad[i + 1], f - i); };
    const add = (t, k, off) => { const c = cv.getPoint(t), T = cv.getTangent(t), u = V().crossVectors(up, T); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const v = V().crossVectors(T, u); const r = q(t) * k; c.addScaledVector(T, off * q(t)); R.push({ c, u, v, ru: r, vt: r * flat, vb: r * flat, w }); };
    add(0, 0.02, -0.95); add(0, 0.7, -0.7); for (let i = 0; i <= n; i++) add(i / n, 1, 0); add(1, 0.7, 0.7); add(1, 0.02, 0.98); return this.loft(R, seg, part, around);
  }
  geometry() { const g = new THREE.BufferGeometry(), A = (k, v, z) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); A("position", this.pos, 3); A("normal", this.nor, 3); A("aS", this.s, 2); A("uv", this.s, 2); A("aPart", this.part, 1); A("skinWeight", this.sw, 4); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.ix); return g; }
}

// ---------- skóra ----------
// łuski: 'keel' — zachodzące, rzędami naprzemiennie (jaszczurka, padalec), 'grain' — okrągłe ziarna różnej wielkości
// (kameleon), 'smooth' — gładka z drobnymi guzkami (żaby)
const SCALES = {
  keel: `vec4 cellOf(vec2 s) { vec2 q = s; float r = floor(q.x); q.y += 0.5 * mod(r, 2.0); vec4 b = vec4(0.0, 0.0, 9.0, 0.0);
    for (int k = 0; k <= 1; k++) { float rr = r + float(k); vec2 w = vec2(s.x - rr, s.y + 0.5 * mod(rr, 2.0)); float j = floor(w.y); vec2 f = vec2(w.x, w.y - j - 0.5); float d = length(vec2(f.x * 0.62 - 0.30, f.y * 1.05)); if (d < 0.52 && b.z > 8.0) b = vec4(rr, j, d / 0.52, f.x); }
    if (b.z > 8.0) b = vec4(r, floor(q.y), 1.0, 0.0); return b; }
  float relief(vec4 c) { return (1.0 - c.z * c.z * c.z) * 0.7 + 0.3 * (1.0 - clamp(c.w, 0.0, 1.0)); }`,
  grain: `vec4 cellOf(vec2 s) { vec2 i = floor(s), f = fract(s); float a = 9.0, b2 = 9.0; vec2 id = vec2(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(float(x), float(y)), o = g + 0.5 + 0.34 * (hs2(i + g) - 0.5) * 2.0 - f; float d = length(o) - 0.16 * (hs2(i + g + 7.3).x - 0.5); if (d < a) { b2 = a; a = d; id = i + g; } else b2 = min(b2, d); } return vec4(id, clamp(1.0 - (b2 - a) * 1.7, 0.0, 1.0), 0.0); }
  float relief(vec4 c) { return 1.0 - c.z * c.z; }`,
  smooth: `vec4 cellOf(vec2 s) { vec2 i = floor(s), f = fract(s); float a = 9.0; vec2 id = vec2(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(float(x), float(y)), o = g + hs2(i + g) - f; float d = length(o) / (0.35 + 0.5 * hs2(i + g + 3.1).x); if (d < a) { a = d; id = i + g; } } return vec4(id, clamp(a, 0.0, 1.0), 0.0); }
  float relief(vec4 c) { float q = 1.0 - c.z; return q * q * (3.0 - 2.0 * q); }`,
};
const NOISE = `vec2 hs2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float hs3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float ns(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hs3(i), hs3(i + vec3(1,0,0)), f.x), mix(hs3(i + vec3(0,1,0)), hs3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs3(i + vec3(0,0,1)), hs3(i + vec3(1,0,1)), f.x), mix(hs3(i + vec3(0,1,1)), hs3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
function skinMaterial(D, uni) {
  const K = D.skin, m = new THREE.MeshPhysicalMaterial({ roughness: K.rough, clearcoat: K.coat || 0, clearcoatRoughness: K.coatRough ?? 0.25, envMapIntensity: K.env ?? 0.8, metalness: 0 });
  if (K.sheen) { m.sheen = K.sheen; m.sheenRoughness = 0.4; m.sheenColor = hex(K.sheenColor || "#ffffff"); }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    const dyn = D.dynamic ? 1 : 0;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nattribute vec2 aS; attribute float aPart; ${dyn ? "attribute vec2 aC; varying vec2 vC;" : ""} varying vec2 vS; varying float vPart; varying vec3 vP; varying vec3 vRN;`).replace("#include <begin_vertex>", `#include <begin_vertex>\n  vS = aS; vPart = aPart; vP = position; vRN = normal; ${dyn ? "vC = aC;" : ""}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vS; varying float vPart; varying vec3 vP; varying vec3 vRN; ${dyn ? "varying vec2 vC;" : ""} ${Object.keys(uni).map((k) => `uniform ${uni[k].type} ${k};`).join(" ")}
${NOISE}${SCALES[K.type]}
${D.glsl}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
  vec2 sS = vS * ${(K.detail || 1).toFixed(2)}; vec4 sc = cellOf(sS); float sFade = clamp(1.6 - max(fwidth(sS.x), fwidth(sS.y)) * 1.8, 0.0, 1.0), sRel = relief(sc), sRnd = hs2(sc.xy).x;
  diffuseColor.rgb = pattern(vP, normalize(vRN), vPart, sc);
  diffuseColor.rgb *= 1.0 + sFade * (${(K.vary ?? 0.12).toFixed(3)} * (sRnd - 0.5) * 2.0 - ${(K.groove ?? 0.35).toFixed(3)} * smoothstep(0.80, 1.0, sc.z));`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  { float H = sRel * ${(K.bump ?? 0.0001).toFixed(7)} * sFade${K.extraRelief ? " + extraRelief(vP, normalize(vRN), vPart)" : ""}; vec3 sp = -vViewPosition, dx = dFdx(sp), dy = dFdy(sp), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1) * faceDirection; vec3 g = sign(dt) * (dFdx(H) * r1 + dFdy(H) * r2); normal = normalize(abs(dt) * normal - g); }`);
  };
  m.customProgramCacheKey = () => "herp-" + D.id; return m;
}

function register(D) { LK.register({ id: D.id, name: D.name, group: "Reptiles and amphibians", media: ["land"], moves: ["herp"], blurb: D.blurb || "", params: [{ key: "seed", name: "Osobnik", seed: true, value: 1 }], build: (P, opts) => build(D, P, opts) }); }

// palce w układzie stawu palców: map(x, y, z) — punkt stopy (+Z przód, +X lewa) w spoczynku, o — staw, bone — numer kości
function toes({ skin, S, claws }, G, { map, o, tw, sg, part, bone }) {
  const F = G.foot;
  if (F.grip) {   // kameleon: dwa pęki palców obejmują gałąź z obu stron
    const Rb = F.grip, cy = -Rb - (G.yN || 0);
    for (const side of [1, -1]) { const n = side > 0 ? F.out : F.in; for (let k = 0; k < n; k++) { const zz = (k - (n - 1) / 2) * F.r * 1.55, pts = []; for (let i = 0; i <= 5; i++) { const an = side * sg * lerp(0.15, 1.75, i / 5) - (G.xN * sg) / Rb * 0, rr = Rb + F.r * 0.8; pts.push(map(Math.sin(an) * rr - sg * G.xN, cy + Math.cos(an) * rr, zz * (1 - 0.15 * i / 5))); } skin.tube(pts, [S(F.r * 1.05), S(F.r), S(F.r * 0.72)], 10, part, 12, tw); claws.push([pts[5], pts[5].clone().sub(pts[4]).normalize(), S(F.claw), bone, S(F.r * 0.42)]); } }
  } else F.toes.forEach(([ang, len]) => {
    const an = ang * sg, dx = Math.sin(an), dz = Math.cos(an), y0 = -(G.yT ?? F.r * 0.6), pts = [map(0, 0, 0), map(dx * len * 0.5, F.arch * len, dz * len * 0.5), map(dx * len, y0 + F.r * 0.3, dz * len)]; skin.tube(pts, [S(F.r * 1.1), S(F.r), S(F.r * 0.72)], 10, part, 12, tw);
    if (F.disc) { const e = pts[2], p2 = map(dx * (len + F.disc * 0.9), y0 + F.r * 0.2, dz * (len + F.disc * 0.9)); skin.tube([e, e.clone().lerp(p2, 0.5), p2], [S(F.disc * 0.62), S(F.disc), S(F.disc * 0.8)], 12, part, 12, tw, 0.42); }
    if (F.claw) claws.push([pts[2], map(dx, -0.35, dz).sub(o).normalize(), S(F.claw), bone, S(F.r * 0.5)]);
  });
  if (F.web) {   // błona między palcami
    const Q = F.toes.slice().sort((p, k) => p[0] - k[0]);
    for (let k = 0; k < Q.length - 1; k++) for (const side of [1, -1]) { const base = skin.count, NA = 6, NR = 5; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) { const u = i / NA, an = lerp(Q[k][0], Q[k + 1][0], u) * sg, L = lerp(Q[k][1], Q[k + 1][1], u) * (F.web - 0.22 * Math.sin(Math.PI * u)) * (j / NR), v = map(Math.sin(an) * L, -F.r * 0.2 + side * (j < NR && i > 0 && i < NA ? F.r * 0.06 : 0) + F.arch * 0.6 * L * (1 - j / NR), Math.cos(an) * L); skin.vert(v, V(0, side, 0), i, j, 3, tw); }
      for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { const A = base + i * (NR + 1) + j, C = A + NR + 1; if (side * sg > 0) skin.ix.push(A, A + 1, C, A + 1, C + 1, C); else skin.ix.push(A, C, A + 1, A + 1, C, C + 1); } }
  }
}
// oczodół z tej samej skóry; at(strona) — środek oka w spoczynku
function socket({ D, S, skin }, head, at) {
  const Y = V(0, 1, 0);
  const E = D.eye, R = E.r * 1.13 + (E.gap || 0.00006), op = E.open ?? 0.95; for (const sg of [1, -1]) {
    const o = at(sg), up = E.up || 0, yw = sg * (Math.PI / 2 - (E.fwd || 0.2)), ax = V(Math.sin(yw) * Math.cos(up), Math.sin(up), Math.cos(yw) * Math.cos(up)), u = V().crossVectors(Y, ax).normalize(), v = V().crossVectors(ax, u), w = [[head, 1]], rg = [];
    for (let i = 0; i <= 12; i++) { const th = lerp(2.6, op, i / 12); rg.push({ c: o.clone().addScaledVector(ax, S(R) * Math.cos(th)), u, v, ru: S(R) * Math.sin(th), vt: S(R) * Math.sin(th), vb: S(R) * Math.sin(th), w }); }
    const e = rg[12]; rg.push({ ...e, c: e.c.clone().addScaledVector(ax, -S(R) * 0.05), ru: e.ru * 0.93, vt: e.vt * 0.93, vb: e.vb * 0.93 }, { ...e, c: e.c.clone().addScaledVector(ax, -S(R) * 0.25), ru: e.ru * 0.9, vt: e.vt * 0.9, vb: e.vb * 0.9 });
    skin.loft(rg, 28, 0, Math.max(10, Math.round(D.skin.around * E.r / D.body.reduce((m, q) => Math.max(m, q[2]), 0) * 1.1)));
  }
}
// oczy na kości głowy (hp — jej miejsce w spoczynku)
function eyeParts({ D, S, phys, add, mats, uni }, head, hp) {
  const eyes = [], E = D.eye, em = phys("iris", { color: hex(E.iris), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, metalness: E.metal || 0 }), pm = phys("pupil", { color: hex("#050505"), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 });
  for (const sg of [1, -1]) {
    const e = new THREE.Group(); e.position.set(sg * S(E.at[0]), S(E.at[1]), S(E.at[2])).sub(hp); e.rotation.order = "YXZ"; e.userData.rest = [E.up || 0, sg * (Math.PI / 2 - (E.fwd || 0.2)), 0]; e.rotation.set(-e.userData.rest[0], e.userData.rest[1], 0); head.add(e); eyes.push(e);
    if (D.turret) D.turret({ THREE, V, S, e, sg, add, mats, uni, D, skinMaterial, phys, hex, em, pm });
    else {
      const R = S(E.r), hole = 0.52, g1 = new THREE.SphereGeometry(R, 28, 12, 0, Math.PI * 2, hole, 1.6 - hole); g1.rotateX(Math.PI / 2); add(e, g1, em, "iris").userData.doctorOk = ["openend", "seethrough", "floating"]; const g2 = new THREE.SphereGeometry(R, 28, 8, 0, Math.PI * 2, 0, hole); g2.rotateX(Math.PI / 2); add(e, g2, em, "iris-front").userData.doctorOk = ["openend", "seethrough", "floating", "zfight"];
      const g3 = new THREE.SphereGeometry(R * 1.04, 24, 8, 0, Math.PI * 2, 0, hole * 0.9); g3.rotateX(Math.PI / 2); { const q = g3.attributes.position, R1 = R * 1.04; for (let i = 0; i < q.count; i++) { const y = q.getY(i) * (E.slit || 1), x = q.getX(i); q.setXYZ(i, x, y, Math.sqrt(R1 * R1 - x * x - y * y)); } g3.computeVertexNormals(); }   // źrenica: elipsa na powierzchni oka
      add(e, g3, pm, "pupil").userData.doctorOk = ["openend", "seethrough", "floating", "zfight"];
    }
  }
  return eyes;
}

function build(D, P, opts) {
  const det = opts.detail || 1, r = U.rng(P.seed * 97 + 3), s = 0.97 + 0.06 * r(), S = (v) => v * s, mats = U.materials(), seg = Math.round((D.seg || 44) * det);
  // ---------- szkielet ----------
  const chain = D.spine, spec = chain.map(([n, y, z], i) => ({ name: n, parent: i ? chain[i - 1][0] : undefined, at: [0, S(y), S(z)] })).map((q) => { if (!q.parent) delete q.parent; return q; });
  D.tail.forEach(([y, z], i) => spec.push({ name: "tail" + (i + 1), parent: i ? "tail" + i : "root", at: [0, S(y), S(z)] }));
  if (D.throat) spec.push({ name: "throat", parent: "head", at: [0, S(D.throat.at[0]), S(D.throat.at[1])] });
  const LN = ["LF", "RF", "LH", "RH"], legs = D.fore ? LN.map((n, i) => ({ n, sg: i % 2 ? -1 : 1, front: i < 2, G: i < 2 ? D.fore : D.hind })) : [];
  for (const g of legs) { const [x, y, z] = g.G.at, q = [0, g.G.a, g.G.a + g.G.b, g.G.a + g.G.b + g.G.c]; ["hip", "knee", "foot", "toe"].forEach((b, i) => spec.push({ name: b + g.n, parent: i ? ["hip", "knee", "foot"][i - 1] + g.n : g.G.par || (g.front ? "chest" : "root"), at: [g.sg * S(x + q[i]), S(y), S(z)] })); }
  const skel = U.skeleton(spec), B = skel.byName, ix = skel.index, group = new THREE.Group(); group.name = D.id; group.add(skel.root);

  // ---------- skóra: ciało z ogonem ----------
  // waga kości z położenia wzdłuż ciała: środki odcinków, między nimi liniowo
  const ax = [...D.tail.map((q, i) => ["tail" + (i + 1), q[1]]).reverse(), ...chain.map(([n, , z]) => [n, z])], NT = D.tail.length;
  const z0 = D.body[0][0], z1 = D.body[D.body.length - 1][0], mid = ax.map(([n], i) => { const a = i < NT ? ax[i][1] : ax[i][1], b = i < NT ? (i ? ax[i - 1][1] : z0) : (i < ax.length - 1 ? ax[i + 1][1] : z1); return [n, (a + b) / 2]; });
  const wAt = (z) => { if (z <= mid[0][1]) return [[ix[mid[0][0]], 1]]; for (let i = 1; i < mid.length; i++) if (z < mid[i][1]) { const t = (z - mid[i - 1][1]) / (mid[i][1] - mid[i - 1][1]); return [[ix[mid[i - 1][0]], 1 - t], [ix[mid[i][0]], t]]; } return [[ix[mid[mid.length - 1][0]], 1]]; };
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), rings = [], K = D.body, sub = D.sub || 6;
  for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub, q = [i - 1, i, i + 1, i + 2].map((k) => K[clamp(k, 0, K.length - 1)]), f = (k) => cr(q[0][k], q[1][k], q[2][k], q[3][k], t); rings.push([f(0), f(1), Math.max(1e-5, f(2)), Math.max(1e-5, f(3)), Math.max(1e-5, f(4))]); }
  rings.push(K[K.length - 1].slice()); const last = K[K.length - 1], first = K[0], cap = D.cap || [0.7, 0.7], ell = (q, k, a) => { const c = Math.max(0.002, Math.cos(a)); return [q[0] + k * q[2] * Math.sin(a), q[1], q[2] * c, q[3] * c, q[4] * c]; };   // zaokrąglone końce
  for (const a of [0.3, 0.6, 0.9, 1.2, 1.4, Math.PI / 2]) { rings.push(ell(last, cap[1], a)); rings.unshift(ell(first, -cap[0], a)); }
  const skin = new Skin(), X = V(1, 0, 0), Y = V(0, 1, 0), T = D.throat;
  const vol = skin.loft(rings.map(([z, y, rx, vt, vb]) => ({ c: V(0, S(y), S(z)), u: X, v: Y, ru: S(rx), vt: S(vt), vb: S(vb), w: wAt(z), z })), seg, 0, D.skin.around, T ? (rg, p, n) => { const k = clamp(1 - Math.abs(rg.z - T.at[1]) / T.len, 0, 1) * clamp(-n.y * 1.6 - 0.2, 0, 1); return k > 0.01 ? rg.w.map(([b, w]) => [b, w * (1 - k)]).concat([[ix.throat, k]]) : rg.w; } : null);
  // ---------- nogi: udo, podudzie, śródstopie w spoczynku prosto w bok ----------
  let legVol = 0; const claws = [];
  for (const g of legs) {
    const G = g.G, [x, y, z] = G.at, q = (d) => V(g.sg * S(x + d), S(y), S(z)), I = (b) => ix[b + g.n], par = ix[G.par || (g.front ? "chest" : "root")], a = G.a, b = G.b, c = G.c, R = G.r, rg = [];
    const ring = (d, rad, w, k = 1) => rg.push({ c: q(d), u: V(0, 0, g.sg), v: Y, ru: S(rad), vt: S(rad) * k, vb: S(rad) * k, w });
    ring(-R[0] * 1.2, 1e-5, [[par, 0.5], [I("hip"), 0.5]]); ring(-R[0] * 0.8, R[0] * 0.7, [[par, 0.5], [I("hip"), 0.5]]);
    const pr = [[0, R[0], [["hip", 1]]], [0.45 * a, R[1], [["hip", 1]]], [0.85 * a, R[2], [["hip", 0.75], ["knee", 0.25]]], [a + 0.12 * b, R[2], [["hip", 0.25], ["knee", 0.75]]], [a + 0.45 * b, R[3], [["knee", 1]]], [a + 0.88 * b, R[4], [["knee", 0.8], ["foot", 0.2]]], [a + b + 0.15 * c, R[4], [["knee", 0.2], ["foot", 0.8]]], [a + b + 0.6 * c, R[5], [["foot", 1]]], [a + b + c, R[5], [["foot", 0.6], ["toe", 0.4]]]];
    for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < 3; j++) { const t = j / 3, h = [i - 1, i, i + 1, i + 2].map((k) => pr[clamp(k, 0, pr.length - 1)]), w = {}; for (const [src, m] of [[pr[i][2], 1 - t], [pr[i + 1][2], t]]) for (const [n, v] of src) w[n] = (w[n] || 0) + v * m; ring(lerp(pr[i][0], pr[i + 1][0], t), cr(h[0][1], h[1][1], h[2][1], h[3][1], t), Object.entries(w).map(([n, v]) => [I(n), v])); }
    ring(a + b + c, R[5], [[I("toe"), 1]]); ring(a + b + c + R[5] * 0.7, R[5] * 0.7, [[I("toe"), 1]]); ring(a + b + c + R[5], 1e-5, [[I("toe"), 1]]);
    legVol += skin.loft(rg, Math.max(14, Math.round(seg * 0.45)), g.front ? 1 : 2, G.around || Math.round(D.skin.around * 0.45));
    // palce: w układzie stawu palców (u nasady), ułożone przez ruch tak, że +Z stopy to przód, a +X lewa strona
    const o = q(a + b + c), tw = [[I("toe"), 1]], F = G.foot;
    // stopa w spoczynku leży w osi nogi: przód stopy (Z) → na zewnątrz (±X), lewa (X) → …; obrót osi w bok o ±90°
    const map = (vx, vy, vz) => V(o.x + g.sg * S(vz), o.y + S(vy), o.z - g.sg * S(vx));
    toes({ skin, S, r, claws }, G, { map, o, tw, sg: g.sg, part: g.front ? 1 : 2, bone: I("toe") });
  }
  // oczodół: wypukłość tej samej skóry wokół oka, otwarta na zewnątrz
  if (!D.turret) socket({ D, S, skin }, ix.head, (sg) => V(sg * S(D.eye.at[0]), S(D.eye.at[1]), S(D.eye.at[2])));
  if (D.extraSkin) D.extraSkin({ THREE, V, S, skin, ix, wAt, r, lerp });

  const uni = D.uniforms ? D.uniforms({ THREE, S, r }) : {}; uni.uSeed = { type: "float", value: (P.seed * 7.31) % 100 }; uni.uScale = { type: "float", value: 1 / s };
  const geo = skin.geometry(); if (D.dynamic) geo.setAttribute("aC", new THREE.BufferAttribute(new Float32Array(skin.count * 2), 2).setUsage(THREE.DynamicDrawUsage));
  const mat = mats.own("skin", true, () => skinMaterial(D, uni)), { meshes, skeleton } = U.skinned(group, skel, [{ geo, mat }]);
  // połączenie części gubi własne atrybuty — skóra ma jedną część, więc bierzemy ją bez łączenia
  const mesh = meshes[0]; if (!mesh.geometry.attributes.aS || (D.dynamic && !mesh.geometry.attributes.aC)) mesh.geometry = geo; mesh.name = "skin"; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;

  // ---------- pazury i oczy ----------
  const phys = (k, o) => mats.own(k, false, () => new THREE.MeshPhysicalMaterial(o)), add = (par, g, m, name) => { const q = new THREE.Mesh(g, m); q.name = name; q.castShadow = q.receiveShadow = true; par.add(q); return q; };
  if (claws.length) { const cm = phys("claw", { color: hex(D.claw || "#3a322a"), roughness: 0.4 }), by = {}; for (const [p, d, L, b, rad] of claws) { const c = new THREE.ConeGeometry(rad, L, 7); c.translate(0, L * 0.4, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d)); const bone = skeleton.bones[b], o = skel.abs[bone.name]; c.translate(p.x - o.x, p.y - o.y, p.z - o.z); (by[b] = by[b] || []).push(U.plain(c)); } for (const b in by) add(skeleton.bones[b], U.merge(by[b]), cm, "claws"); }
  const hp = skel.abs.head, eyes = eyeParts({ D, S, phys, add, mats, uni }, B.head, hp);
  const mass = (vol + legVol * 0.8) * (D.density || 1050);
  const rig = { root: B.root, spine: chain.map(([n]) => B[n]), head: B.head, tail: D.tail.map((q, i) => B["tail" + (i + 1)]), throat: B.throat, eyes, legs: legs.map((g) => ({ hip: B["hip" + g.n], knee: B["knee" + g.n], foot: B["foot" + g.n], toe: B["toe" + g.n], a: S(g.G.a), b: S(g.G.b), c: S(g.G.c), sg: g.sg, front: g.front, xN: g.sg * S(g.G.xN), yN: S(g.G.yN ?? g.G.foot.r * 0.9), zN: S(g.G.zN), pole: g.G.pole, heel: g.G.heel, turn: g.G.turn || 0 })) };
  const cre = { group, rig, dims: { s, pose: D.pose, L: S(z1 - z0) }, mats, skeleton: skel, meshes: [mesh], params: P, uni, mesh, data: D,
    tips: [["head", 0, S(last[1]) - hp.y, S(last[0]) - hp.z], ["tail" + NT, 0, 0, S(z0 - D.tail[NT - 1][1])], ...legs.map((g) => ["toe" + g.n, g.sg * S((g.G.foot.toes ? Math.max(...g.G.foot.toes.map((t) => t[1])) : 0.004)), 0, 0])],
    info: { mass, svl: S(z1 - D.vent), tail: S(D.vent - z0), length: S(z1 - z0), hind: D.hind ? S(D.hind.a + D.hind.b + D.hind.c) : 0 } };
  if (D.after) D.after(cre, { THREE, r });
  return cre;
}
window.HerpKit = { register, Skin, skinMaterial, toes, socket, eyeParts, SCALES, NOISE };
})();
export const HerpKit = window.HerpKit;
