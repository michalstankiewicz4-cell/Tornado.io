/* LifeKit — gołąb skalny (miejski), Columba livia, dorosły (js/models/life/creatures/pigeon.js).
   Właściciel, 2026-12-22: „może teraz ptaka, chyba gołąb”. Liczby, źródła i założenia: docs/labs/pigeon.md.

   Upierzenie dzikiego typu („niebieski pasiasty”). Pióra są osobnymi blaszkami: pokrywowe na ciele rosną w rzędach
   dachówkowo na zginanej bryle, lotki i sterówki to osobne pióra w liczbie prawdziwej (10 lotek dłoni, 12 przedramienia
   z 3 tertialami, 12 sterówek). Skrzydło składa się w stawach — barku, łokciu i nadgarstku; pasy na złożonym skrzydle
   nie są namalowane na całości: robią je ciemne pola poszczególnych piór. Połysk szyi: interferencja w warstwie
   keratyny 595 nm (pióra zielone) i 530 nm (fioletowe), liczona w shaderze z kąta patrzenia. */
import { THREE } from '../../../core/three-global.js';
import '../lifekit.js';
import '../move/bird.js';
(function () {
"use strict";
const LK = window.LifeKit, U = LK.util, RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h) => new THREE.Color(h);
const DENSITY = 900;   // kg/m³ (założenie: ptak z workami powietrznymi, bez piór)

LK.register({ id: "pigeon", name: "Gołąb skalny (dorosły)", group: "Birds", media: ["land", "air"], moves: ["bird"], blurb: "Columba livia, dorosły.",
  params: [{ key: "seed", name: "Osobnik", seed: true, value: 1 }], build });

// ---------- materiał piór ----------
// vF: x w poprzek (−1..1), y od nasady (0..1); vK: rodzaj; barwa z atrybutu; spód skrzydła jasny
const KIND = { body: 0, prim: 1, sec: 2, gcov: 3, cov: 4, tail: 5, tailOut: 6, tert: 7 };
function featherMaterial(instanced) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: !instanced, roughness: 0.72, metalness: 0, envMapIntensity: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aF; attribute float aK; attribute float aIri; varying vec2 vF; varying float vK; varying float vIri;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vF = aF; vK = aK; vIri = aIri;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vF; varying float vK; varying float vIri;
vec3 film(float ci, float d) { float ct = sqrt(1.0 - (1.0 - ci * ci) / (1.54 * 1.54)); vec3 ph = 3.14159265 * 2.0 * 1.54 * d * ct / vec3(620.0, 540.0, 455.0); vec3 s = sin(ph); return s * s; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
  { float k = floor(vK + 0.5), x = vF.x, y = vF.y; vec3 c = diffuseColor.rgb, dark = vec3(0.022, 0.023, 0.028);
    if (k == 1.0) { c = mix(c, vec3(0.085, 0.088, 0.10), smoothstep(0.25, 0.85, y + 0.25 * x)); }                  // lotka dłoni: ciemnieje ku końcowi i na zewnętrznej chorągiewce
    if (k == 2.0) c = mix(c, dark, smoothstep(0.71, 0.75, y));                                                       // lotka przedramienia: ciemny koniec — tylny pas
    if (k == 7.0) c = mix(c, dark, smoothstep(0.68, 0.72, y) * (1.0 - smoothstep(0.88, 0.92, y)));                   // tertiale: pas i jasny koniec
    if (k == 3.0) c = mix(c, dark, smoothstep(0.50, 0.56, y) * (1.0 - smoothstep(0.90, 0.94, y)));                   // duże pokrywy: przedni pas
    if (k == 5.0 || k == 6.0) { c = mix(c, dark, smoothstep(0.76, 0.79, y) * (1.0 - 0.55 * smoothstep(0.96, 0.98, y))); if (k == 6.0 && x > 0.25) c = mix(c, vec3(0.80), 1.0 - smoothstep(0.74, 0.78, y)); }
    if (!gl_FrontFacing && k > 0.5 && k < 5.0) c = mix(vec3(0.62, 0.64, 0.67), c, k == 1.0 ? 0.45 * smoothstep(0.4, 1.0, y) + 0.1 : k == 2.0 ? 0.35 * smoothstep(0.5, 0.7, y) : 0.05);
    float big = step(0.5, k), barb = sin((y * (big > 0.5 ? 150.0 : 26.0) + abs(x) * (big > 0.5 ? 26.0 : 7.0)) * 3.1416), w = clamp(1.0 - fwidth(y) * (big > 0.5 ? 170.0 : 30.0), 0.0, 1.0);
    c *= 1.0 + 0.07 * barb * w; c *= 1.0 - 0.10 * smoothstep(0.72, 1.0, abs(x)); if (big < 0.5) c *= 0.80 + 0.20 * smoothstep(0.1, 0.7, y);
    c = mix(c, c * 0.45 + 0.012, big * (1.0 - smoothstep(0.02, 0.055, abs(x))) * (1.0 - y * 0.6)); diffuseColor.rgb = c; }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  if (vIri > 0.01) { float a = min(1.0, vIri), d = vIri > 1.0 ? 530.0 : 595.0; if (vIri > 1.0) a = vIri - 1.0; vec3 f = film(abs(dot(normal, normalize(vViewPosition))), d);
    f = mix(vec3(dot(f, vec3(0.333))), f, 0.72); diffuseColor.rgb = mix(diffuseColor.rgb, f * vec3(0.30, 0.34, 0.32) + 0.008, a); metalnessFactor = 0.65 * a; roughnessFactor = mix(roughnessFactor, 0.46, a); }`);
  };
  m.customProgramCacheKey = () => "pigeon-feather" + instanced; return m;
}
// jedno pióro długości 1 (od nasady w +Z), szerokości 1; prof(t): połowa szerokości, asym: chorągiewka przednia (+X) węższa
function featherGeometry(prof, asym, camber, droop, kind, mirror) {
  const nz = 14, nx = 4, pos = [], uv = [], f = [], ix = [], mir = mirror ? -1 : 1;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const t = j / nz, x = i / nx * 2 - 1, w = prof(t) * (x > 0 ? 1 - asym : 1 + asym);
    pos.push(mir * x * w, -camber * x * x * w - droop * t * t, t); uv.push(x, t); f.push(x, t); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (mirror) ix.push(a, b, c, b, d, c); else ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aF", new THREE.Float32BufferAttribute(f, 2));
  g.setAttribute("aK", new THREE.Float32BufferAttribute(new Float32Array(n).fill(kind), 1)); g.setAttribute("aIri", new THREE.Float32BufferAttribute(new Float32Array(n), 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const PROF = {
  prim: (t) => 0.5 * Math.min(1, 0.12 + t * 3.2) * (1 - 0.30 * sm(0.45, 0.9, t)) * Math.sqrt(Math.max(0, 1 - Math.pow(sm(0.80, 1, t), 2) * 0.985)),
  sec: (t) => 0.5 * Math.min(1, 0.15 + t * 3) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp((t - 0.84) / 0.16, 0, 1), 2) * 0.97)),
  cov: (t) => 0.5 * Math.min(1, 0.4 + t * 2.4) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp((t - 0.62) / 0.38, 0, 1), 2) * 0.97)),
};
function volume(g) { const p = g.attributes.position, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0; for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); v += a.dot(b.cross(c)) / 6; } return Math.abs(v); }

// ---------- pióra pokrywowe: rzędy na bryle z przekrojów (siatka obwód × długość), zagięte razem z powierzchnią ----------
// look(p, n, out): barwa out.c, połysk out.iri, długość out.len, szerokość out.w (m)
function contour(geo, seg, look, r, dirSign) {
  const P = geo.attributes.position, N = geo.attributes.normal, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, row = seg + 1, rows = P.count / row;
  const at = (R, J, src, out) => { R = clamp(R, 0, rows - 1.001); J = ((J % seg) + seg) % seg; const i = Math.floor(R), f = R - i, j = Math.floor(J), h = J - j, q = (a, b) => (i + a) * row + j + b, g = ["getX", "getY", "getZ"].map((m) => (src[m](q(0, 0)) * (1 - f) + src[m](q(1, 0)) * f) * (1 - h) + (src[m](q(0, 1)) * (1 - f) + src[m](q(1, 1)) * f) * h); return out.set(g[0], g[1], g[2]); };
  const ctr = [], arc = [0], per = []; const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < rows; i++) { const c = new THREE.Vector3(); let l = 0; for (let j = 0; j < seg; j++) { a.fromBufferAttribute(P, i * row + j); b.fromBufferAttribute(P, i * row + j + 1); c.add(a); l += a.distanceTo(b); } ctr.push(c.divideScalar(seg)); per.push(l); if (i) arc.push(arc[i - 1] + ctr[i].distanceTo(ctr[i - 1]) + Math.abs(per[i] - per[i - 1]) / 6.3 * 0.5); }
  const ringAt = (s) => { let i = 0; while (i < rows - 2 && arc[i + 1] < s) i++; return i + clamp((s - arc[i]) / Math.max(1e-9, arc[i + 1] - arc[i]), 0, 1); };
  const pos = [], nor = [], col = [], f = [], kk = [], iri = [], si = [], sw = [], ix = [], out = { c: new THREE.Color(), iri: 0, len: 0.01, w: 0.008 }, p = new THREE.Vector3(), n = new THREE.Vector3(), L = arc[rows - 1];
  const W = [0.55, 0.95, 1, 0.82, 0.30], T = [0, 0.3, 0.6, 0.86, 1], X = [-1, 0, 1];
  let s = 0.0005, odd = 0;
  while (s < L) {
    const R0 = ringAt(s); at(R0, 0, P, p); at(R0, 0, N, n); look(p, n, out); const step = out.len * 0.36, cnt = Math.max(5, Math.round(per[Math.round(R0)] / (out.w * 0.62)));
    for (let i = 0; i < cnt; i++) {
      const J0 = (i + 0.5 * odd + (r() - 0.5) * 0.35) / cnt * seg, s0 = s + (r() - 0.5) * step * 0.5; at(ringAt(clamp(s0, 0, L)), J0, P, p); at(ringAt(clamp(s0, 0, L)), J0, N, n); out.skip = false; look(p, n, out); if (out.skip) continue;
      const jx = (r() - 0.5) * 0.16, jt = (r() - 0.5) * 0.16, len = out.len * (0.9 + 0.2 * r()), base = pos.length / 3, tone = 0.93 + 0.14 * r();
      for (let j = 0; j < 5; j++) { const sv = s0 + dirSign * len * T[j], R = ringAt(clamp(sv, 0, L)), over = Math.max(0, -sv) + Math.max(0, sv - L); 
        for (const x of X) { const J = J0 + x * W[j] * out.w * 0.5 / Math.max(1e-4, per[Math.round(R)]) * seg; at(R, J, P, p); at(R, J, N, n).normalize(); const lift = 0.0004 + len * 0.10 * T[j] - (x ? 0.0003 : 0);
          p.addScaledVector(n, lift); if (over) { a.copy(ctr[dirSign < 0 ? 0 : rows - 1]).sub(ctr[dirSign < 0 ? 1 : rows - 2]).normalize(); p.addScaledVector(a, over); }
          pos.push(p.x, p.y, p.z); at(R, J + 0.3, P, b); at(R, J - 0.3, P, a); b.sub(a).normalize(); n.addScaledVector(b, x * 0.24 + jx); a.crossVectors(n, b); n.addScaledVector(a, jt).normalize(); nor.push(n.x, n.y, n.z); col.push(out.c.r * tone, out.c.g * tone, out.c.b * tone); f.push(x, T[j]); kk.push(0); iri.push(out.iri);
          const q = Math.round(clamp(ringAt(clamp(s0, 0, L)), 0, rows - 1)) * row; if (SI) for (let z = 0; z < 4; z++) { si.push(SI.array[q * 4 + z]); sw.push(SW.array[q * 4 + z]); } } }
      for (let j = 0; j < 4; j++) for (let x = 0; x < 2; x++) { const A = base + j * 3 + x, B = A + 1, C = A + 3, D = C + 1; if (dirSign > 0) ix.push(A, B, C, B, D, C); else ix.push(A, C, B, B, C, D); }
    }
    s += step; odd = 1 - odd;
  }
  const g = new THREE.BufferGeometry(), A = (k, v, z) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); A("position", pos, 3); A("normal", nor, 3); A("color", col, 3); A("aF", f, 2); A("aK", kk, 1); A("aIri", iri, 1);
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); A("skinWeight", sw, 4); g.setIndex(ix); return g;
}

function build(P, opts) {
  const det = opts.detail || 1, r = U.rng(P.seed * 71 + 5), s = 0.975 + 0.05 * r(), S = (v) => v * s, mats = U.materials(), seg = Math.round(48 * det);
  const HIP = 0.092, RT = [0, S(HIP), 0];
  // długości kości (m): łokciowa 53,8 i skok 32 z pomiarów, pozostałe — założenie z proporcji gołębia
  const LEG = { a: S(0.040), b: S(0.057), c: S(0.031), mh: S(0.0045), xN: S(0.017), hx: S(0.017) }, ARM = { h: S(0.045), u: S(0.054), m: S(0.058) };
  const nb = [0.012, 0.064], nk = [0.036, 0.089], nh = [0.060, 0.115];   // podstawa szyi, jej środek, głowa (y, z od biodra)
  const SH = [0.019, 0.019, 0.043];   // bark (x, y, z od biodra)
  const spread = [-20 * RAD, 15 * RAD, -15 * RAD], folded = [-100 * RAD, 72 * RAD, -78 * RAD], dir2 = (a) => [Math.cos(a), Math.sin(a)];
  const spec = [{ name: "root", at: RT }, { name: "ribs", parent: "root", at: [0, S(HIP - 0.004), S(0.025)] }, { name: "neck1", parent: "root", at: [0, S(HIP + nb[0]), S(nb[1])] }, { name: "neck2", parent: "neck1", at: [0, S(HIP + nk[0]), S(nk[1])] }, { name: "head", parent: "neck2", at: [0, S(HIP + nh[0]), S(nh[1])] }, { name: "tail", parent: "root", at: [0, S(HIP + 0.006), S(-0.056)] }];
  for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R", x = sg * LEG.hx, y = S(HIP);
    spec.push({ name: "hip" + n, parent: "root", at: [x, y, 0] }, { name: "knee" + n, parent: "hip" + n, at: [x, y - LEG.a, 0] }, { name: "ank" + n, parent: "knee" + n, at: [x, y - LEG.a - LEG.b, 0] }, { name: "toe" + n, parent: "ank" + n, at: [x, y - LEG.a - LEG.b - LEG.c, 0] });
    let q = [S(SH[0]), S(HIP + SH[1]), S(SH[2])]; const pts = [q]; [ARM.h, ARM.u, ARM.m].forEach((l, i) => { const d = dir2(spread[i]); q = [q[0] + d[0] * l, q[1], q[2] + d[1] * l]; pts.push(q); });
    ["hum", "uln", "man", "tip"].forEach((b, i) => spec.push({ name: b + n, parent: i ? ["hum", "uln", "man"][i - 1] + n : "root", at: [sg * pts[i][0], pts[i][1], pts[i][2]] })); }
  const skel = U.skeleton(spec), B = skel.byName, group = new THREE.Group(); group.name = "pigeon"; group.add(skel.root);

  // ---------- bryła: tułów z szyją, głowa, golenie ----------
  const at = (z, y, rx, ry, w) => ({ p: [0, S(HIP + y), S(z)], rx: S(rx), f: S(ry), b: S(ry), w, n: 2.05 });
  const key = [at(-0.0660, 0.0060, 0.0071, 0.0046, { root: 1 }), at(-0.0540, 0.0040, 0.0141, 0.0104, { root: 1 }), at(-0.0360, 0.0000, 0.0212, 0.0179, { root: 1 }), at(-0.0120, -0.0030, 0.0270, 0.0249, { root: 0.8, ribs: 0.2 }), at(0.0140, -0.0050, 0.0299, 0.0295, { root: 0.3, ribs: 0.7 }), at(0.0380, -0.0030, 0.0291, 0.0299, { root: 0.3, ribs: 0.7 }),
    at(0.0580, 0.0040, 0.0249, 0.0262, { root: 0.75, neck1: 0.25 }), at(0.0740, 0.0160, 0.0216, 0.0225, { root: 0.35, neck1: 0.65 }), at(0.0870, 0.0310, 0.0178, 0.0185, { neck1: 0.65, neck2: 0.35 }), at(0.0990, 0.0440, 0.0142, 0.0150, { neck1: 0.15, neck2: 0.85 }), at(0.1090, 0.0550, 0.0122, 0.0128, { neck2: 0.6, head: 0.4 }), at(0.1160, 0.0620, 0.0108, 0.0112, { head: 1 })];
  const dense = (K, k) => { const out = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, q = [i - 1, i, i + 1, i + 2].map((z) => K[clamp(z, 0, K.length - 1)]), F = (g) => cr(g(q[0]), g(q[1]), g(q[2]), g(q[3]), t), w = {}; for (const [src, a] of [[q[1].w, 1 - t], [q[2].w, t]]) for (const b in src) w[b] = (w[b] || 0) + src[b] * a;
      out.push({ p: [F((z) => z.p[0]), F((z) => z.p[1]), F((z) => z.p[2])], rx: F((z) => z.rx), f: F((z) => z.f), b: F((z) => z.b), w, n: q[1].n }); } out.push(K[K.length - 1]); return out; };
  const sk = (K, o) => U.sweep(dense(K, 6), Object.assign({ seg, steps: 1, bones: skel.index, front: [0, 1, 0] }, o));
  const trunk = sk(key, { capStart: 1, capEnd: 1, capLen: 0.8 });
  // głowa: od potylicy do nasady dzioba, od nadgłowia (y) głowy
  const hd = (z, y, rx, ry) => at(nh[1] + z, nh[0] + y, rx, ry, { head: 1 });
  const headG = sk([hd(-0.0120, 0.0030, 0.0050, 0.0055), hd(-0.0085, 0.0045, 0.0088, 0.0098), hd(-0.0020, 0.0060, 0.0107, 0.0120), hd(0.0050, 0.0062, 0.0107, 0.0118), hd(0.0115, 0.0050, 0.0090, 0.0098), hd(0.0170, 0.0030, 0.0065, 0.0070), hd(0.0205, 0.0018, 0.0044, 0.0046)], { capStart: 1, capEnd: 1, capLen: 0.6 });
  const legsG = [1, -1].map((sg) => { const n = sg > 0 ? "L" : "R", x = sg * LEG.hx, y = S(HIP), R = (Y, q, w) => ({ p: [x, Y, 0], rx: S(q), f: S(q) * 1.15, b: S(q) * 1.15, w, n: 2 });
    return sk([R(y - LEG.a * 0.75, 0.0085, { ["hip" + n]: 1 }), R(y - LEG.a, 0.0105, { ["hip" + n]: 0.5, ["knee" + n]: 0.5 }), R(y - LEG.a - LEG.b * 0.35, 0.0092, { ["knee" + n]: 1 }), R(y - LEG.a - LEG.b * 0.72, 0.0052, { ["knee" + n]: 1 }), R(y - LEG.a - LEG.b * 0.97, 0.0030, { ["knee" + n]: 1 })], { front: [0, 0, 1], capStart: 1, capEnd: 1, seg: 20 }); });
  const mass = volume(trunk) * DENSITY + volume(headG) * DENSITY + legsG.reduce((q, g) => q + volume(g) * 0.5 * DENSITY, 0) + 0.030;   // + skrzydła i skoki ok. 30 g (założenie)

  // ---------- barwy ciała (opis gatunku) ----------
  const C = { mantle: hex("#98a1ad"), head: hex("#4d5662"), breast: hex("#6f7885"), belly: hex("#9aa2ad"), rump: hex("#eceeef"), upt: hex("#7e8894"), neck: hex("#2b3038") };
  const zone = (p, n, o) => { const y = p.y / s - HIP, z = p.z / s, c = o.c, up = n.y; o.iri = 0;
    c.copy(C.belly).lerp(C.mantle, sm(-0.1, 0.5, up)); const nn = sm(0.066, 0.080, z + y * 0.35), br = sm(0.030, 0.056, z - y * 0.2);
    c.lerp(C.breast, br * (1 - sm(0.2, 0.6, up))); c.lerp(C.neck, nn); const ck = sm(0.040, 0.050, y); c.lerp(C.head, ck);
    const gl = nn * (1 - sm(0.040, 0.052, y)); if (gl > 0.05) { const purple = y - up * 0.006 + (r() - 0.5) * 0.008 < 0.020 ? 1 : 0; o.iri = purple + Math.min(0.85, gl * (0.55 + 0.35 * r())); }
    const rump = sm(0.35, 0.7, up); if (z < -0.018) c.lerp(C.rump, rump * sm(-0.018, -0.024, z) * (1 - sm(-0.046, -0.052, z))).lerp(C.upt, sm(-0.046, -0.054, z));
    const small = sm(0.055, 0.105, z + Math.max(0, y) * 0.3); o.len = S(lerp(0.0175, 0.0088, small)); o.w = S(lerp(0.0125, 0.0066, small)); };
  const feaB = mats.own("feather", true, () => featherMaterial(false)), cards = [contour(trunk, seg, zone, r, -1)];
  const eyeAt = [0.0098, 0.0072, 0.0062];
  cards.push(contour(headG, seg, (p, n, o) => { o.c.copy(C.head); const z = p.z / s - nh[1], y = p.y / s - HIP - nh[0]; o.iri = 0; o.len = S(lerp(0.0066, 0.0030, sm(-0.004, 0.018, z))); o.w = S(lerp(0.0046, 0.0026, sm(-0.004, 0.018, z))); o.skip = Math.hypot(Math.abs(p.x / s) - eyeAt[0], (y - eyeAt[1]) * 1, z - eyeAt[2]) < 0.0046; }, r, -1));
  legsG.forEach((g) => cards.push(contour(g, 20, (p, n, o) => { o.c.copy(C.belly).multiplyScalar(0.92); o.iri = 0; const q = sm(0.02, 0.05, p.y / s); o.len = S(lerp(0.0065, 0.012, q)); o.w = S(lerp(0.0045, 0.008, q)); }, r, 1)));
  const tint = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), o = { c: new THREE.Color() }, P0 = new THREE.Vector3(), N0 = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { f(P0.fromBufferAttribute(p, i), N0.fromBufferAttribute(n, i), o); a.set([o.c.r * 0.6, o.c.g * 0.6, o.c.b * 0.6], i * 3); const q = S(0.0012 + 0.0022 * sm(0.055, 0.075, P0.z / s) * (1 - sm(0.098, 0.112, P0.z / s))); p.setXYZ(i, P0.x - n.getX(i) * q, P0.y - n.getY(i) * q, P0.z - n.getZ(i) * q); } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const under = mats.own("under", true, () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 }));
  const { meshes, skeleton } = U.skinned(group, skel, [trunk, headG, ...legsG].map((g, i) => ({ geo: tint(g, i === 1 ? (p, n, o) => o.c.copy(C.head) : i > 1 ? (p, n, o) => o.c.copy(C.belly) : zone), mat: under }))); meshes[0].name = "skin";
  const coat = new THREE.SkinnedMesh(U.merge(cards), feaB); coat.name = "contour"; coat.userData.doctorSkip = true; coat.castShadow = coat.receiveShadow = true; coat.frustumCulled = false; group.add(coat); coat.bind(skeleton, meshes[0].bindMatrix);

  // ---------- głowa: dziób z woskówką, oczy ----------
  const phys = (k, o) => mats.own(k, false, () => new THREE.MeshPhysicalMaterial(o)), add = (par, geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const billM = phys("bill", { color: hex("#33363b"), roughness: 0.42, clearcoat: 0.25 }), cereM = phys("cere", { color: hex("#d9d6d0"), roughness: 0.85 }), irisM = phys("iris", { color: hex("#d9541a"), roughness: 0.10, clearcoat: 1, clearcoatRoughness: 0.03 }), pupM = phys("pupil", { color: hex("#060505"), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }), ringM = phys("ering", { color: hex("#8d97a3"), roughness: 0.7 }), red = phys("leg", { color: hex("#b5493f"), roughness: 0.62, clearcoat: 0.12 }), clawM = phys("claw", { color: hex("#2a2625"), roughness: 0.4 });
  const H = B.head, st = (K, o) => U.sweep(K, Object.assign({ seg: 18, steps: 5, front: [0, 1, 0], rigid: true, capStart: 1, capEnd: 1 }, o)), q = (z, y, rx, f, b) => ({ p: [0, S(y), S(z)], rx: S(rx), f: S(f), b: S(b), n: 2 });
  // dziób 18 mm od czoła; szczęka lekko zagięta na końcu
  add(H, st([q(0.0190, 0.0025, 0.0036, 0.0024, 0.0016), q(0.0260, 0.0018, 0.0026, 0.0017, 0.0010), q(0.0325, 0.0014, 0.0021, 0.0018, 0.0010), q(0.0372, 0.0002, 0.0012, 0.0013, 0.0009), q(0.0388, -0.0014, 0.0005, 0.0006, 0.0005)]), billM, "bill");
  add(H, st([q(0.0190, 0.0004, 0.0032, 0.0012, 0.0016), q(0.0270, 0.0004, 0.0023, 0.0010, 0.0013), q(0.0345, 0.0002, 0.0015, 0.0008, 0.0009), q(0.0368, -0.0002, 0.0006, 0.0005, 0.0005)]), billM, "bill-lower");
  for (const sg of [1, -1]) {
    const g = new THREE.SphereGeometry(1, 16, 12); g.scale(S(0.0019), S(0.0013), S(0.0038)); add(H, g, cereM, "cere").position.set(sg * S(0.0012), S(0.0044), S(0.0222));
    const e = new THREE.Group(); e.position.set(sg * S(eyeAt[0] - 0.0016), S(eyeAt[1]), S(eyeAt[2])); e.rotation.set(0, sg * -0.22, -sg * (Math.PI / 2 - 0.06), "YXZ"); H.add(e);
    add(e, new THREE.SphereGeometry(S(0.0036), 24, 14, 0, Math.PI * 2, 0.46), irisM, "iris"); const pc = new THREE.SphereGeometry(S(0.0036), 24, 6, 0, Math.PI * 2, 0, 0.46); add(e, pc, pupM, "pupil").userData.doctorOk = ["floating", "openend", "seethrough"];
    const tr = new THREE.TorusGeometry(S(0.0033), S(0.00075), 10, 28); tr.rotateX(Math.PI / 2); add(e, tr, ringM, "eyering").position.y = S(0.0013);
  }
  // ---------- skok i palce: 3 do przodu, 1 do tyłu ----------
  const cap = (a, b, ra, rb) => { const d = new THREE.Vector3().subVectors(b, a), l = d.length(), g = new THREE.CylinderGeometry(rb, ra, l, 12, 5); g.translate(0, l / 2, 0); const e = new THREE.SphereGeometry(rb, 12, 8); e.translate(0, l, 0); const f = new THREE.SphereGeometry(ra, 12, 8); return [g, e, f].map((x) => U.plain(x.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z))); }, V = (x, y, z) => new THREE.Vector3(S(x), S(y), S(z));
  for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R";
    add(B["ank" + n], U.merge(cap(V(0, 0, 0), new THREE.Vector3(0, -LEG.c, 0), S(0.0025), S(0.0023))), red, "tarsus");
    const T = B["toe" + n], g = [], cl = [], y = -0.0045 + 0.0018; for (const [a, l] of [[0.52 * sg, 0.023], [0.02 * sg, 0.029], [-0.50 * sg, 0.022], [Math.PI - 0.12 * sg, 0.013]]) { const d = [Math.sin(a), Math.cos(a)], m1 = V(d[0] * l * 0.5, y + 0.0014, d[1] * l * 0.5), e1 = V(d[0] * l, y - 0.0002, d[1] * l); g.push(...cap(V(0, 0, 0), m1, S(0.0022), S(0.0018)), ...cap(m1, e1, S(0.0018), S(0.0014)));
      const c = new THREE.ConeGeometry(S(0.0010), S(0.0062), 8); c.translate(0, S(0.0031), 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(d[0], -0.16, d[1]).normalize())); c.translate(e1.x, e1.y, e1.z); cl.push(U.plain(c)); }
    add(T, U.merge(g), red, "toes"); add(T, U.merge(cl), clawM, "claws"); }

  // ---------- skrzydła: kości i pióra ustawiane z pozy ----------
  const armM = phys("arm", { color: hex("#9aa2ad"), roughness: 0.85 });
  for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R"; [["hum", ARM.h, 0.0052, 0.0040, 0], ["uln", ARM.u, 0.0044, 0.0032, 1], ["man", ARM.m, 0.0030, 0.0012, 2]].forEach(([b, l, ra, rb, i]) => { const d = dir2(spread[i]); add(B[b + n], U.merge(cap(new THREE.Vector3(), new THREE.Vector3(sg * d[0] * l, 0, d[1] * l), S(ra), S(rb))), armM, "arm-" + b); }); }
  // spis piór lewego skrzydła: k rodzaj, len, w, kąt rozłożony / złożony (°), miejsce: na dłoni (hu) albo na przedramieniu (au, lead) i złożone (X w dół, Z w przód od barku), lift: warstwa
  const F = [], covC = C.mantle, PL = [0.108, 0.113, 0.119, 0.126, 0.134, 0.143, 0.153, 0.162, 0.167, 0.160];
  for (let i = 0; i < 10; i++) { const t = i / 9; F.push({ g: "prim", c: hex("#8f98a3"), len: PL[i], w: lerp(0.027, 0.021, t), a: [lerp(-70, -26, Math.pow(t, 0.9)), lerp(-88, -95, t)], hu: lerp(0.02, 0.94, t), hw: sm(-0.05, 0.35, t), lift: 0.4 - 0.32 * i }); }
  for (let i = 0; i < 9; i++) { const t = i / 8; F.push({ g: "sec", c: covC, len: lerp(0.101, 0.100, t), w: 0.030, a: [lerp(-74, -88, t), lerp(-86, -93, t)], au: lerp(0.97, 0.10, t), lead: -0.001, fx: lerp(0.021, -0.006, t), fz: lerp(0.002, -0.022, t), lift: 0.8 + 0.38 * i }); }
  for (let i = 0; i < 3; i++) { const t = i / 2; F.push({ g: "tert", c: covC, len: lerp(0.098, 0.082, t), w: 0.032, a: [lerp(-90, -94, t), lerp(-94, -97, t)], hum: lerp(0.95, 0.35, t), lead: -0.002, fx: lerp(-0.010, -0.019, t), fz: lerp(-0.024, -0.026, t), lift: 4.6 + 0.4 * i }); }
  const rowOf = (n, g, len, w, lead, fz, lift, a0, a1, xa, xb, c) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); F.push({ g, c: c || covC, len: len * (0.95 + 0.1 * r()), w, a: [lerp(-72, -90, t) + a0, lerp(-84, -95, t) + a1], span: lerp(1.0, -0.62, t), lead, fx: lerp(xa, xb, t), fz: lerp(fz[0], fz[1], t) - 0.040 * (t - 0.35) ** 2, lift: lift + 0.12 * i }); } };
  rowOf(13, "gcov", 0.050, 0.022, 0.002, [0.012, -0.006], 7.2, 0, 0, 0.021, -0.021);
  rowOf(14, "cov", 0.036, 0.019, 0.006, [0.018, 0.002], 8.2, 2, 2, 0.021, -0.022);
  rowOf(15, "cov", 0.027, 0.016, 0.011, [0.0215, 0.011], 9.8, 4, 3, 0.020, -0.022);
  rowOf(15, "cov", 0.022, 0.014, 0.015, [0.0235, 0.018], 11.2, 6, 4, 0.018, -0.021);
  rowOf(15, "cov", 0.017, 0.012, 0.018, [0.0245, 0.022], 12.4, 8, 5, 0.015, -0.019);
  // pokrywy dłoni: na nasadach lotek
  for (let i = 0; i < 10; i++) { const t = i / 9; F.push({ g: "cov", c: hex("#959ea9"), len: lerp(0.036, 0.044, t), w: 0.017, a: [lerp(-68, -24, t) + 2, lerp(-88, -94, t)], hu: lerp(0.02, 0.92, t), hw: sm(-0.05, 0.35, t), lift: 1.7 - 0.2 * i }); }
  for (let i = 0; i < 9; i++) { const t = i / 8; F.push({ g: "cov", c: covC, len: 0.021, w: 0.014, a: [lerp(-60, -20, t), lerp(-86, -92, t)], hu: lerp(0.0, 0.85, t), hw: sm(-0.05, 0.35, t), lead: 0.004, lift: 2.7 - 0.2 * i }); }
  const GEO = { prim: ["prim", 0.45, 0.10, 0.05, KIND.prim], sec: ["sec", 0.18, 0.10, 0.05, KIND.sec], tert: ["sec", 0.08, 0.10, 0.05, KIND.tert], gcov: ["cov", 0.10, 0.10, 0.03, KIND.gcov], cov: ["cov", 0, 0.12, 0.03, KIND.cov] }, feaI = mats.own("featherI", false, () => featherMaterial(true)), inst = {};
  for (const id in GEO) for (const sg of [1, -1]) { const list = F.filter((f) => f.g === id), G = GEO[id], m = new THREE.InstancedMesh(featherGeometry(PROF[G[0]], G[1], G[2], G[3], G[4], sg > 0), feaI, list.length); m.name = `${id}-${sg > 0 ? "L" : "R"}`; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; list.forEach((f, i) => { m.setColorAt(i, new THREE.Color().copy(f.c).multiplyScalar(0.95 + 0.1 * r())); f["i" + (sg > 0 ? "L" : "R")] = i; }); B.root.add(m); inst[id + sg] = m; }

  const Q = () => new THREE.Quaternion(), W3 = () => new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), eu = new THREE.Euler(), qa = Q(), qh = Q(), qf = Q(), qt = Q(), p0 = W3(), p1 = W3(), pw = W3(), nrm = W3(), al = W3(), sd = W3(), org = W3().set(S(SH[0]), S(SH[1]), S(SH[2])), Mx = new THREE.Matrix4(), hb = W3(), sc = W3();
  // punkt płaski skrzydła (x na zewnątrz, z w przód, n nad płaszczyzną) → w układzie tułowia; złożone skrzydło opływa bok ciała
  const wrap = (x, z, w) => { if (w < 1e-3) return 0; const zb = z / s + SH[2], yb = SH[1] - x / s, hw = zb > -0.066 ? 0.0315 * Math.sqrt(Math.max(0.04, 1 - Math.pow((zb - 0.022) / 0.098, 2))) : 0.0160, d = clamp((yb + 0.004) / 0.036, -1, 1); return w * S(hw * Math.sqrt(Math.max(0.05, 1 - d * d * 0.85)) - SH[0] + 0.0045); };
  function wing(o) {
    const w = 1 - sm(0, 1, o.open), fold = lerp(o.fold, 1, w), th = spread.map((a, i) => lerp(a, folded[i], fold)), cw = sm(0.45, 1, fold), aa = (a) => lerp(a[0], a[1], fold) * RAD;
    const el = [ARM.h * Math.cos(th[0]), ARM.h * Math.sin(th[0])], wr = [el[0] + ARM.u * Math.cos(th[1]), el[1] + ARM.u * Math.sin(th[1])], ld = [-Math.sin(th[1]), Math.cos(th[1])], lm = [-Math.sin(th[2]), Math.cos(th[2])];
    // ramię: machnięcie wokół osi ciała (złożone: w dół wzdłuż boku), skręt wokół osi skrzydła, odchylenie w przód
    qa.setFromEuler(eu.set(o.pitch * (1 - w), -o.sweep * (1 - w), lerp(o.flap, -Math.PI / 2, w), "ZYX"));
    // dłoń: ugięcie i odwrócenie w nadgarstku
    al.set(Math.cos(th[2]), 0, Math.sin(th[2])); qh.copy(qt.setFromAxisAngle(al, o.twist * (1 - w))).premultiply(qf.setFromAxisAngle(Z, o.hand * (1 - w)));
    const place = (x, z, n, hw, out) => { out.set(x, n, z); if (hw > 0) { pw.set(x - wr[0], n, z - wr[1]); qt.identity().slerp(qh, hw); pw.applyQuaternion(qt); out.set(wr[0] + pw.x, pw.y, wr[1] + pw.z); } out.y += wrap(out.x, out.z, w); return out.applyQuaternion(qa).add(org); };
    for (const f of F) {
      const a = aa(f.a), L = S(f.len), lead = S(f.lead || 0), n = S(0.00034) * f.lift * (0.55 + 0.85 * w); let x, z, hw = f.hw || 0;
      if (f.hu != null) { x = wr[0] + Math.cos(th[2]) * ARM.m * f.hu + lm[0] * lead; z = wr[1] + Math.sin(th[2]) * ARM.m * f.hu + lm[1] * lead; }
      else { let u = f.au, h = f.hum; if (f.span != null) { if (f.span >= 0) u = f.span; else h = 1 + f.span; }   // span: 1 nadgarstek … 0 łokieć … −1 bark
        if (h != null) { x = el[0] * h; z = el[1] * h; } else { x = lerp(el[0], wr[0], u); z = lerp(el[1], wr[1], u); }
        // rozłożone: wyżej ku krawędzi natarcia (błona między barkiem a nadgarstkiem)
        x += (h != null ? 0 : ld[0]) * lead * 1; z += lead * (h != null ? 1.6 : ld[1]) + (f.span != null ? S(0.010) * (1 - Math.abs(f.span * 1.2 - 0.2)) * sm(0.004, 0.018, f.lead) : 0); x = lerp(x, S(f.fx), cw); z = lerp(z, S(f.fz), cw); }
      const dx = Math.cos(a), dz = Math.sin(a), e = L * 0.55; place(x, z, n, hw, p0); place(x + dx * e, z + dz * e, n * 0.6, hw, p1); al.subVectors(p1, p0).normalize();
      place(x + dx * e - dz * 0.004, z + dz * e + dx * 0.004, n * 0.6, hw, nrm); sd.subVectors(nrm, p1).normalize();   // w stronę krawędzi natarcia
      for (const sg of [1, -1]) { const A = pw.copy(al), Sx = hb.copy(sd); A.x *= sg; Sx.x *= sg; const N = nrm.crossVectors(Sx, A).multiplyScalar(sg).normalize(); Sx.crossVectors(N, A).normalize();
        Mx.makeBasis(Sx, N, A); Mx.scale(sc.set(S(f.w), L, L)); Mx.setPosition(p0.x * sg, p0.y, p0.z); inst[f.g + sg].setMatrixAt(f[sg > 0 ? "iL" : "iR"], Mx); }
    }
    for (const id in inst) inst[id].instanceMatrix.needsUpdate = true;
    // kości: te same kąty (obrót wokół osi Y o −θ)
    const sh = wrap(0, 0, w), ry = (i) => -(th[i] - spread[i]);
    for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R", mir = (Qx) => { if (sg < 0) { Qx.y *= -1; Qx.z *= -1; } return Qx; }; p0.set(0, sh - S(0.010) * w, 0).applyQuaternion(qa).add(org); B["hum" + n].position.set(sg * p0.x, p0.y, p0.z);
      B["hum" + n].quaternion.copy(mir(qf.copy(qa).multiply(qt.setFromAxisAngle(Y, ry(0))))); B["uln" + n].quaternion.copy(mir(qf.setFromAxisAngle(Y, ry(1) - ry(0)))); B["man" + n].quaternion.copy(mir(qf.setFromAxisAngle(Y, -ry(1)).multiply(qh).multiply(qt.setFromAxisAngle(Y, ry(2))))); }
  }
  // ---------- ogon: 12 sterówek, środkowe na wierzchu ----------
  const tG = (k, mir) => featherGeometry(PROF.sec, 0.12, 0.08, 0.03, k, mir), tails = [[KIND.tail, 10], [KIND.tailOut, 2]].flatMap(([k, n]) => [1, -1].map((sg) => { const m = new THREE.InstancedMesh(tG(k, sg > 0), feaI, n / 2); m.name = `tail${k}-${sg > 0 ? "L" : "R"}`; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n / 2; i++) m.setColorAt(i, hex("#87919d")); B.tail.add(m); return m; }));
  function fan(a) { tails.forEach((m) => { const out = m.name.startsWith("tail6"), sg = m.name.endsWith("L") ? 1 : -1; for (let i = 0; i < m.count; i++) { const j = out ? 5 : i, t = (j + 0.5) / 5.5, an = a * t + 0.02 * t; al.set(sg * Math.sin(an), -0.02 * t, -Math.cos(an)).normalize(); nrm.set(sg * 0.18 * t, 1, 0).normalize(); sd.crossVectors(nrm, al).normalize(); nrm.crossVectors(al, sd); Mx.makeBasis(sd, nrm, al); Mx.scale(sc.set(S(0.026), S(0.112), S(0.112))); Mx.setPosition(sg * S(0.0012 + 0.0055 * t), S(0.0015 - 0.0007 * j) + sg * S(0.0002), S(0.004)); m.setMatrixAt(i, Mx); } m.instanceMatrix.needsUpdate = true; }); }

  const nA = Math.hypot(S(nk[0] - nb[0]), S(nk[1] - nb[1])), nB = Math.hypot(S(nh[0] - nk[0]), S(nh[1] - nk[1]));
  const rig = { root: B.root, ribs: B.ribs, neck: [B.neck1, B.neck2], head: B.head, tail: B.tail, nA, nB, nE1: Math.atan2(nk[0] - nb[0], nk[1] - nb[1]), nE2: Math.atan2(nh[0] - nk[0], nh[1] - nk[1]), wing, fan, legs: ["L", "R"].map((n, i) => ({ hip: B["hip" + n], knee: B["knee" + n], ank: B["ank" + n], toe: B["toe" + n], a: LEG.a, b: LEG.b, c: LEG.c, mh: LEG.mh, xN: (i ? -1 : 1) * LEG.xN })) };
  // rozpiętość z ustawienia: skrajny punkt lotek przy rozłożonym skrzydle
  wing({ open: 1, flap: 0, fold: 0, pitch: 0, hand: 0, twist: 0, sweep: 0 }); let half = 0, wtip = 0; { const m = inst.prim1; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, Mx); p0.set(0, 0, 1).applyMatrix4(Mx); half = Math.max(half, p0.x); } }
  wing({ open: 0, flap: 0, fold: 1, pitch: 0, hand: 0, twist: 0, sweep: 0 }); fan(0.06);
  const neckLen = nA + nB, len = S(0.039) + neckLen + S(nb[1] + 0.056 + 0.108);
  return { group, rig, dims: { s }, mats, skeleton: skel, meshes: meshes.concat(coat), params: P, tips: [["head", 0, S(-0.0010), S(0.0385)], ["toeL", 0, S(-0.0027), S(0.029)], ["toeR", 0, S(-0.0027), S(0.029)], ["tail", 0, 0, S(-0.108)]], info: { mass, span: half * 2, length: len, tail: S(0.112), tarsus: LEG.c, bill: S(0.0185), wing: S(0.058 * 0.83 + 0.167), feathers: cards.reduce((a, g) => a + g.index.count / 24, 0) | 0 } };
}
})();
