/* LifeKit — zestaw ptaka (BirdKit, js/models/life/birdkit.js): z danych gatunku składa ptaka — bryłę, pióra, skrzydła
   składane w stawach, ogon, dziób, nogi. Gatunki to same dane: creatures/pigeon.js, hen.js, mallard.js (nowy ptak = nowe
   dane, nie kopia kodu; pod mieszanie genów). Wymiary gatunku podaje się w jednostkach wielkości gołębia; D.u to ile razy
   ptak jest większy (metry = wartość · u · osobnik).

   Pióra są osobnymi blaszkami: pokrywowe na ciele rosną w rzędach dachówkowo na zginanej bryle, lotki i sterówki to
   osobne pióra w liczbie z danych. Skrzydło składa się w barku, łokciu i nadgarstku; wzory (pasy, lusterko, prążki) to
   pola poszczególnych piór w shaderze (D.glsl), nie malunek na całości. Połysk: interferencja w cienkiej warstwie keratyny
   (D.film — grubości w nm), liczona z kąta patrzenia. */
import { THREE } from '../../core/three-global.js';
import './lifekit.js';
import './move/bird.js';
(function () {
"use strict";
const LK = window.LifeKit, U = LK.util, RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h) => new THREE.Color(h);

function register(D) {
  LK.register({ id: D.id, name: D.name, group: "Birds", media: ["land", "air"], moves: ["bird"], blurb: D.blurb || "", params: [{ key: "seed", name: "Osobnik", seed: true, value: 1 }], build: (P, opts) => build(D, P, opts) });
}

// ---------- materiał piór ----------
// vF: x w poprzek (−1..1), y od nasady (0..1); vK: rodzaj; barwa z atrybutu; spód skrzydła jasny
const KIND = { body: 0, prim: 1, sec: 2, gcov: 3, cov: 4, tail: 5, tailOut: 6, tert: 7 };
function featherMaterial(D, instanced) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: !instanced, roughness: 0.72, metalness: 0, envMapIntensity: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aF; attribute float aK; attribute float aIri; varying vec2 vF; varying float vK; varying float vIri;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vF = aF; vK = aK; vIri = aIri;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vF; varying float vK; varying float vIri;
vec3 film(float ci, float d) { float ct = sqrt(1.0 - (1.0 - ci * ci) / (1.54 * 1.54)); vec3 ph = 3.14159265 * 2.0 * 1.54 * d * ct / vec3(620.0, 540.0, 455.0); vec3 s = sin(ph); return s * s; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
  { float k = floor(vK + 0.5), x = vF.x, y = vF.y; vec3 c = diffuseColor.rgb, dark = vec3(0.022, 0.023, 0.028);
${D.glsl}
    float big = step(0.5, k) * step(k, 7.5), barb = sin((y * (big > 0.5 ? 150.0 : 26.0) + abs(x) * (big > 0.5 ? 26.0 : 7.0)) * 3.1416), w = clamp(1.0 - fwidth(y) * (big > 0.5 ? 170.0 : 30.0), 0.0, 1.0);
    c *= 1.0 + 0.07 * barb * w; c *= 1.0 - 0.10 * smoothstep(0.72, 1.0, abs(x)); if (big < 0.5) c *= 0.80 + 0.20 * smoothstep(0.1, 0.7, y);
    c = mix(c, c * 0.45 + 0.012, big * (1.0 - smoothstep(0.02, 0.055, abs(x))) * (1.0 - y * 0.6)); diffuseColor.rgb = c; }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  if (vIri > 0.01) { float a = min(1.0, vIri), d = vIri > 1.0 ? ${D.film[1].toFixed(1)} : ${D.film[0].toFixed(1)}; if (vIri > 1.0) a = vIri - 1.0; vec3 f = film(abs(dot(normal, normalize(vViewPosition))), d);
    f = mix(vec3(dot(f, vec3(0.333))), f, 0.72); diffuseColor.rgb = mix(diffuseColor.rgb, f * vec3(0.30, 0.34, 0.32) + 0.008, a); metalnessFactor = 0.65 * a; roughnessFactor = mix(roughnessFactor, 0.46, a); }`);
  };
  m.customProgramCacheKey = () => D.id + "-feather" + instanced; return m;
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
// look(p, n, out, R, J): barwa out.c, połysk out.iri, długość out.len, szerokość out.w (m); R, J — miejsce na siatce (przekrój, obwód)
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
    const R0 = ringAt(s); at(R0, 0, P, p); at(R0, 0, N, n); look(p, n, out, R0, 0); const step = out.len * 0.36, cnt = Math.max(5, Math.round(per[Math.round(R0)] / (out.w * 0.62)));
    for (let i = 0; i < cnt; i++) {
      const J0 = (i + 0.5 * odd + (r() - 0.5) * 0.35) / cnt * seg, s0 = s + (r() - 0.5) * step * 0.5; at(ringAt(clamp(s0, 0, L)), J0, P, p); at(ringAt(clamp(s0, 0, L)), J0, N, n); out.skip = false; look(p, n, out, ringAt(clamp(s0, 0, L)), J0); if (out.skip) continue;
      const jx = (r() - 0.5) * 0.16, jt = (r() - 0.5) * 0.16, len = out.len * (0.9 + 0.2 * r()), base = pos.length / 3, tone = 0.93 + 0.14 * r();
      for (let j = 0; j < 5; j++) { const sv = s0 + dirSign * len * T[j], R = ringAt(clamp(sv, 0, L)), over = Math.max(0, -sv) + Math.max(0, sv - L); 
        for (const x of X) { const J = J0 + x * W[j] * out.w * 0.5 / Math.max(1e-4, per[Math.round(R)]) * seg; at(R, J, P, p); at(R, J, N, n).normalize(); const lift = 0.0004 + len * 0.10 * T[j] - (x ? 0.0003 : 0);
          p.addScaledVector(n, lift); if (over) { a.copy(ctr[dirSign < 0 ? 0 : rows - 1]).sub(ctr[dirSign < 0 ? 1 : rows - 2]).normalize(); p.addScaledVector(a, over); }
          pos.push(p.x, p.y, p.z); at(R, J + 0.3, P, b); at(R, J - 0.3, P, a); b.sub(a).normalize(); n.addScaledVector(b, x * 0.24 + jx); a.crossVectors(n, b); n.addScaledVector(a, jt).normalize(); nor.push(n.x, n.y, n.z); col.push(out.c.r * tone, out.c.g * tone, out.c.b * tone); f.push(x, T[j]); kk.push(out.k || 0); iri.push(out.iri);
          const q = Math.round(clamp(ringAt(clamp(s0, 0, L)), 0, rows - 1)) * row; if (SI) for (let z = 0; z < 4; z++) { si.push(SI.array[q * 4 + z]); sw.push(SW.array[q * 4 + z]); } } }
      for (let j = 0; j < 4; j++) for (let x = 0; x < 2; x++) { const A = base + j * 3 + x, B = A + 1, C = A + 3, D = C + 1; if (dirSign > 0) ix.push(A, B, C, B, D, C); else ix.push(A, C, B, B, C, D); }
    }
    s += step; odd = 1 - odd;
  }
  const g = new THREE.BufferGeometry(), A = (k, v, z) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); A("position", pos, 3); A("normal", nor, 3); A("color", col, 3); A("aF", f, 2); A("aK", kk, 1); A("aIri", iri, 1);
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); A("skinWeight", sw, 4); g.setIndex(ix); return g;
}

// ---------- części: oczy, nogi, skrzydła, ogon ----------
// bryły dzioba: q — przekrój, st — bryła z przekrojów
function sticks(S) { const st = (K, o) => U.sweep(K, Object.assign({ seg: 18, steps: 5, front: [0, 1, 0], rigid: true, capStart: 1, capEnd: 1 }, o)), q = (z, y, rx, f, b, x) => ({ p: [S(x || 0), S(y), S(z)], rx: S(rx), f: S(f), b: S(b), n: 2 }); return { st, q }; }
// oczy na kości głowy H
function eyeParts({ D, S, add, phys }, H) {
  const eyeAt = D.eye.at, irisM = phys("iris", { color: hex(D.eye.iris), roughness: 0.10, clearcoat: 1, clearcoatRoughness: 0.03 }), pupM = phys("pupil", { color: hex("#060505"), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }), ringM = phys("ering", { color: hex(D.eye.ring), roughness: 0.7 });
  for (const sg of [1, -1]) {
    const R = D.eye.r, e = new THREE.Group(); e.position.set(sg * S(eyeAt[0] - R * 0.444), S(eyeAt[1]), S(eyeAt[2])); e.rotation.set(0, sg * -0.22, -sg * (Math.PI / 2 - 0.06), "YXZ"); H.add(e);
    add(e, new THREE.SphereGeometry(S(R), 24, 14, 0, Math.PI * 2, 0.46), irisM, "iris"); const pc = new THREE.SphereGeometry(S(R), 24, 6, 0, Math.PI * 2, 0, 0.46); add(e, pc, pupM, "pupil").userData.doctorOk = ["floating", "openend", "seethrough"];
    const tr = new THREE.TorusGeometry(S(R * 0.917), S(R * 0.208), 10, 28); tr.rotateX(Math.PI / 2); add(e, tr, ringM, "eyering").position.y = S(R * 0.361);
  }
}
const cap = (a, b, ra, rb) => { const d = new THREE.Vector3().subVectors(b, a), l = d.length(), g = new THREE.CylinderGeometry(rb, ra, l, 12, 5); g.translate(0, l / 2, 0); const e = new THREE.SphereGeometry(rb, 12, 8); e.translate(0, l, 0); const f = new THREE.SphereGeometry(ra, 12, 8); return [g, e, f].map((x) => U.plain(x.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z))); };
// skok (długość c, na kości ank) i palce (na kości toe): 3 do przodu, 1 do tyłu
function footParts({ D, S, add, phys }, ank, toe, sg, c, mh) {
  const red = phys("leg", { color: hex(D.foot.color), roughness: 0.62, clearcoat: 0.12 }), clawM = phys("claw", { color: hex(D.foot.claw), roughness: 0.4 }), V = (x, y, z) => new THREE.Vector3(S(x), S(y), S(z)), FR = D.foot.r;
  add(ank, U.merge(cap(V(0, 0, 0), new THREE.Vector3(0, -c, 0), S(FR[0]), S(FR[1]))), red, "tarsus");
  const T = toe, g = [], cl = [], y = -mh + 0.0018; for (const [a0, l, up = 0] of D.foot.toes) { const a = a0 * sg, d = [Math.sin(a), Math.cos(a)], m1 = V(d[0] * l * 0.5, y + 0.0014, d[1] * l * 0.5), e1 = V(d[0] * l, y - 0.0002 + up, d[1] * l); g.push(...cap(V(0, 0, 0), m1, S(FR[2]), S(FR[3])), ...cap(m1, e1, S(FR[3]), S(FR[4])));
    const c = new THREE.ConeGeometry(S(0.0010), S(0.0062), 8); c.translate(0, S(0.0031), 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(d[0], -0.16, d[1]).normalize())); c.translate(e1.x, e1.y, e1.z); cl.push(U.plain(c)); }
  if (D.foot.web) {   // błona pławna między palcami skierowanymi do przodu: wklęsły brzeg, spód osobną powierzchnią
    const F3 = D.foot.toes.filter((q) => Math.abs(q[0]) < 1.2).sort((a, b) => a[0] - b[0]), pos = [], ix = [], uv = [], NA = 8, NR = 6;
    for (let w = 0; w < F3.length - 1; w++) for (const side of [1, -1]) { const b0 = pos.length / 3; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) { const u = i / NA, a = lerp(F3[w][0], F3[w + 1][0], u) * sg, L = lerp(F3[w][1], F3[w + 1][1], u) * (0.93 - 0.22 * Math.sin(Math.PI * u)) * (0.06 + 0.94 * j / NR), v = V(Math.sin(a) * L, y + 0.0002 + side * 0.00025 + 0.0012 * (1 - j / NR), Math.cos(a) * L); pos.push(v.x, v.y, v.z); uv.push(v.x, v.z); }
      for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { const A = b0 + i * (NR + 1) + j, C = A + NR + 1; if (side * sg > 0) ix.push(A, A + 1, C, A + 1, C + 1, C); else ix.push(A, C, A + 1, A + 1, C, C + 1); } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(ix); wg.computeVertexNormals(); add(T, wg, red, "web").userData.doctorOk = ["openend", "seethrough", "zfight", "floating"];
  }
  add(T, U.merge(g), red, "toes"); add(T, U.merge(cl), clawM, "claws");
}
const spread = [-20 * RAD, 15 * RAD, -15 * RAD], folded = [-100 * RAD, 72 * RAD, -78 * RAD], dir2 = (a) => [Math.cos(a), Math.sin(a)];
// kości skrzydła (hum, uln, man, tip) dla skeleton(): at — bark w przestrzeni ptaka [x (dodatnie), y, z]
function wingBones(ARM, at, parent, sides = [1, -1]) {
  const spec = []; for (const sg of sides) { const n = sg > 0 ? "L" : "R"; let q = at; const pts = [q]; [ARM.h, ARM.u, ARM.m].forEach((l, i) => { const d = dir2(spread[i]); q = [q[0] + d[0] * l, q[1], q[2] + d[1] * l]; pts.push(q); });
    ["hum", "uln", "man", "tip"].forEach((b, i) => spec.push({ name: b + n, parent: i ? ["hum", "uln", "man"][i - 1] + n : parent, at: [sg * pts[i][0], pts[i][1], pts[i][2]] })); } return spec;
}
// układ skrzydła z pozy (lewe skrzydło, układ kości tułowia): solve(poza) → at(pióro, p0, al, sd) — nasada, kierunek i strona krawędzi
// natarcia; q — przedział pozy dla kości (w: złożenie, th: kąty ramienia, qa: machnięcie, qh: dłoń). S: jednostki danych → metry
function wingSolver({ D, S, s }) {
  const ARM = Object.fromEntries(Object.entries(D.arm).map(([k, v]) => [k, S(v)])), SH = D.SH;
  const Q = () => new THREE.Quaternion(), W3 = () => new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), eu = new THREE.Euler(), qa = Q(), qh = Q(), qf = Q(), qt = Q(), p1 = W3(), ax = W3(), pw = W3(), nrm = W3(), org = W3().set(S(SH[0]), S(SH[1]), S(SH[2]));
  // punkt płaski skrzydła (x na zewnątrz, z w przód, n nad płaszczyzną) → w układzie tułowia; złożone skrzydło opływa bok ciała
  const WR = D.wing.wrap, wrap = (x, z, w) => { if (w < 1e-3) return 0; const zb = z / s + SH[2], yb = SH[1] - x / s, hw = zb > -0.066 ? WR.hw * Math.sqrt(Math.max(0.04, 1 - Math.pow((zb - WR.zc) / WR.zr, 2))) : WR.back, d = clamp((yb - WR.yc) / WR.yr, -1, 1); return w * S(hw * Math.sqrt(Math.max(0.05, 1 - d * d * 0.85)) - SH[0] + 0.0045); };
  const pose = { ARM, org, qa, qh, wrap, w: 0, th: null, el: null, wr: null };
  function solve(o) {
    const w = 1 - sm(0, 1, o.open), fold = lerp(o.fold, 1, w), th = spread.map((a, i) => lerp(a, folded[i], fold)), cw = sm(0.45, 1, fold), aa = (a) => lerp(a[0], a[1], fold) * RAD;
    const el = [ARM.h * Math.cos(th[0]), ARM.h * Math.sin(th[0])], wr = [el[0] + ARM.u * Math.cos(th[1]), el[1] + ARM.u * Math.sin(th[1])], ld = [-Math.sin(th[1]), Math.cos(th[1])], lm = [-Math.sin(th[2]), Math.cos(th[2])];
    // ramię: machnięcie wokół osi ciała (złożone: w dół wzdłuż boku), skręt wokół osi skrzydła, odchylenie w przód
    qa.setFromEuler(eu.set(o.pitch * (1 - w), -o.sweep * (1 - w), lerp(o.flap, -Math.PI / 2, w), "ZYX"));
    // dłoń: ugięcie i odwrócenie w nadgarstku
    ax.set(Math.cos(th[2]), 0, Math.sin(th[2])); qh.copy(qt.setFromAxisAngle(ax, o.twist * (1 - w))).premultiply(qf.setFromAxisAngle(Z, o.hand * (1 - w)));
    const place = (x, z, n, hw, out) => { out.set(x, n, z); if (hw > 0) { pw.set(x - wr[0], n, z - wr[1]); qt.identity().slerp(qh, hw); pw.applyQuaternion(qt); out.set(wr[0] + pw.x, pw.y, wr[1] + pw.z); } out.y += wrap(out.x, out.z, w); return out.applyQuaternion(qa).add(org); };
    Object.assign(pose, { w, th, el, wr, place });
    pose.at = (f, p0, al, sd) => {
      const a = aa(f.a), L = S(f.len), lead = S(f.lead || 0), n = S(0.00034) * f.lift * (0.55 + 0.85 * w); let x, z, hw = f.hw || 0;
      if (f.hu != null) { x = wr[0] + Math.cos(th[2]) * ARM.m * f.hu + lm[0] * lead; z = wr[1] + Math.sin(th[2]) * ARM.m * f.hu + lm[1] * lead; }
      else { let u = f.au, h = f.hum; if (f.span != null) { if (f.span >= 0) u = f.span; else h = 1 + f.span; }   // span: 1 nadgarstek … 0 łokieć … −1 bark
        if (h != null) { x = el[0] * h; z = el[1] * h; } else { x = lerp(el[0], wr[0], u); z = lerp(el[1], wr[1], u); }
        // rozłożone: wyżej ku krawędzi natarcia (błona między barkiem a nadgarstkiem)
        x += (h != null ? 0 : ld[0]) * lead * 1; z += lead * (h != null ? 1.6 : ld[1]) + (f.span != null ? S(0.010) * (1 - Math.abs(f.span * 1.2 - 0.2)) * sm(0.004, 0.018, f.lead) : 0); x = lerp(x, S(f.fx), cw); z = lerp(z, S(f.fz), cw); }
      const dx = Math.cos(a), dz = Math.sin(a), e = L * 0.55; place(x, z, n, hw, p0); place(x + dx * e, z + dz * e, n * 0.6, hw, p1); al.subVectors(p1, p0).normalize();
      place(x + dx * e - dz * 0.004, z + dz * e + dx * 0.004, n * 0.6, hw, nrm); sd.subVectors(nrm, p1).normalize();   // w stronę krawędzi natarcia
      return p0;
    };
    return pose;
  }
  return solve;
}
// spis piór lewego skrzydła z danych: k rodzaj, len, w, kąt rozłożony / złożony (°), miejsce: na dłoni (hu) albo na przedramieniu
// (au, lead) i złożone (X w dół, Z w przód od barku), lift: warstwa. dens — ile razy gęstsze rzędy pokryw (1: gatunek w BirdKit)
function wingFeathers(D, r, dens = 1) {
  const F = [], WG = D.wing, covC = hex(WG.cov), handC = hex(WG.hand || WG.cov), gy = WG.gy || 1, gl = WG.covLen || 1, NP = WG.prim.length, NS = WG.sec[0], NT = WG.tert[0];
  for (let i = 0; i < NP; i++) { const t = i / (NP - 1); F.push({ g: "prim", c: hex(WG.primC), len: WG.prim[i], w: lerp(WG.primW[0], WG.primW[1], t), a: [lerp(-70, -26, Math.pow(t, 0.9)), lerp(-88, -95, t)], hu: lerp(0.02, 0.94, t), hw: sm(-0.05, 0.35, t), lift: 0.4 - 0.32 * i }); }
  for (let i = 0; i < NS; i++) { const t = i / (NS - 1); F.push({ g: "sec", c: hex(WG.secC || WG.cov), len: lerp(WG.sec[1], WG.sec[2], t), w: WG.sec[3], a: [lerp(-74, -88, t), lerp(-86, -93, t)], au: lerp(0.97, 0.10, t), lead: -0.001, fx: lerp(0.021, -0.006, t) * gy, fz: lerp(0.002, -0.022, t), lift: 0.8 + 0.38 * i }); }
  for (let i = 0; i < NT; i++) { const t = i / (NT - 1); F.push({ g: "tert", c: hex(WG.tertC || WG.cov), len: lerp(WG.tert[1], WG.tert[2], t), w: WG.tert[3], a: [lerp(-90, -94, t), lerp(-94, -97, t)], hum: lerp(0.95, 0.35, t), lead: -0.002, fx: lerp(-0.010, -0.019, t) * gy, fz: lerp(-0.024, -0.026, t), lift: 4.6 + 0.4 * i }); }
  const rowOf = (n0, g, len, w, lead, fz, lift, a0, a1, xa, xb, c) => { const n = Math.round(n0 * dens); for (let i = 0; i < n; i++) { const t = i / (n - 1); F.push({ g, c: c || covC, len: len * gl * (0.95 + 0.1 * r()), w: w * (0.5 + 0.5 * gy), a: [lerp(-72, -90, t) + a0, lerp(-84, -95, t) + a1], span: lerp(1.0, -0.62, t), lead, fx: lerp(xa, xb, t) * gy, fz: lerp(fz[0], fz[1], t) - 0.040 * (t - 0.35) ** 2, lift: lift + 0.12 * i / dens }); } };
  rowOf(13, "gcov", 0.050, 0.022, 0.002, [0.012, -0.006], 7.2, 0, 0, 0.021, -0.021);
  rowOf(14, "cov", 0.036, 0.019, 0.006, [0.018, 0.002], 8.2, 2, 2, 0.021, -0.022);
  rowOf(15, "cov", 0.027, 0.016, 0.011, [0.0215, 0.011], 9.8, 4, 3, 0.020, -0.022);
  rowOf(15, "cov", 0.022, 0.014, 0.015, [0.0235, 0.018], 11.2, 6, 4, 0.018, -0.021);
  rowOf(15, "cov", 0.017, 0.012, 0.018, [0.0245, 0.022], 12.4, 8, 5, 0.015, -0.019);
  // pokrywy dłoni: na nasadach lotek
  for (let i = 0; i < 10; i++) { const t = i / 9; F.push({ g: "cov", c: handC, len: lerp(0.036, 0.044, t), w: 0.017, a: [lerp(-68, -24, t) + 2, lerp(-88, -94, t)], hu: lerp(0.02, 0.92, t), hw: sm(-0.05, 0.35, t), lift: 1.7 - 0.2 * i }); }
  for (let i = 0; i < 9; i++) { const t = i / 8; F.push({ g: "cov", c: covC, len: 0.021, w: 0.014, a: [lerp(-60, -20, t), lerp(-86, -92, t)], hu: lerp(0.0, 0.85, t), hw: sm(-0.05, 0.35, t), lead: 0.004, lift: 2.7 - 0.2 * i }); }
  return F;
}
// skrzydła: kości i pióra ustawiane z pozy. s — metry na jednostkę danych, parent — kość tułowia, D.SH — bark względem
// niej, D.wing.wrap — bryła boku, który opływa złożone skrzydło; feaI — materiał piór. Zwraca { wing(poza), inst }
function buildWings({ D, S, s, B, r, mats, add, phys, feaI, parent }) {
  const ARM = Object.fromEntries(Object.entries(D.arm).map(([k, v]) => [k, S(v)])), SH = D.SH;
  const armM = phys("arm", { color: hex(D.wing.cov), roughness: 0.85 });
  for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R"; [["hum", ARM.h, 0.0052, 0.0040, 0], ["uln", ARM.u, 0.0044, 0.0032, 1], ["man", ARM.m, 0.0030, 0.0012, 2]].forEach(([b, l, ra, rb, i]) => { const d = dir2(spread[i]); add(B[b + n], U.merge(cap(new THREE.Vector3(), new THREE.Vector3(sg * d[0] * l, 0, d[1] * l), S(ra), S(rb))), armM, "arm-" + b); }); }
  const F = wingFeathers(D, r);
  const GEO = { prim: ["prim", 0.45, 0.10, 0.05, KIND.prim], sec: ["sec", 0.18, 0.10, 0.05, KIND.sec], tert: ["sec", 0.08, 0.10, 0.05, KIND.tert], gcov: ["cov", 0.10, 0.10, 0.03, KIND.gcov], cov: ["cov", 0, 0.12, 0.03, KIND.cov] }, inst = {};
  for (const id in GEO) for (const sg of [1, -1]) { const list = F.filter((f) => f.g === id), G = GEO[id], m = new THREE.InstancedMesh(featherGeometry(PROF[G[0]], G[1], G[2], G[3], G[4], sg > 0), feaI, list.length); m.name = `${id}-${sg > 0 ? "L" : "R"}`; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; list.forEach((f, i) => { m.setColorAt(i, new THREE.Color().copy(f.c).multiplyScalar(0.95 + 0.1 * r())); f["i" + (sg > 0 ? "L" : "R")] = i; }); parent.add(m); inst[id + sg] = m; }

  const Q = () => new THREE.Quaternion(), W3 = () => new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), qf = Q(), qt = Q(), p0 = W3(), pw = W3(), nrm = W3(), al = W3(), sd = W3(), Mx = new THREE.Matrix4(), hb = W3(), sc = W3(), solve = wingSolver({ D, S, s });
  function wing(o) {
    const { w, th, qa, qh, wrap, org, at } = solve(o);
    for (const f of F) {
      const L = S(f.len); at(f, p0, al, sd);
      for (const sg of [1, -1]) { const A = pw.copy(al), Sx = hb.copy(sd); A.x *= sg; Sx.x *= sg; const N = nrm.crossVectors(Sx, A).multiplyScalar(sg).normalize(); Sx.crossVectors(N, A).normalize();
        Mx.makeBasis(Sx, N, A); Mx.scale(sc.set(S(f.w), L, L)); Mx.setPosition(p0.x * sg, p0.y, p0.z); inst[f.g + sg].setMatrixAt(f[sg > 0 ? "iL" : "iR"], Mx); }
    }
    for (const id in inst) inst[id].instanceMatrix.needsUpdate = true;
    // kości: te same kąty (obrót wokół osi Y o −θ)
    const sh = wrap(0, 0, w), ry = (i) => -(th[i] - spread[i]);
    for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R", mir = (Qx) => { if (sg < 0) { Qx.y *= -1; Qx.z *= -1; } return Qx; }; p0.set(0, sh - S(0.010) * w, 0).applyQuaternion(qa).add(org); B["hum" + n].position.set(sg * p0.x, p0.y, p0.z);
      B["hum" + n].quaternion.copy(mir(qf.copy(qa).multiply(qt.setFromAxisAngle(Y, ry(0))))); B["uln" + n].quaternion.copy(mir(qf.setFromAxisAngle(Y, ry(1) - ry(0)))); B["man" + n].quaternion.copy(mir(qf.setFromAxisAngle(Y, -ry(1)).multiply(qh).multiply(qt.setFromAxisAngle(Y, ry(2))))); }
  }
  return { wing, inst };
}
// ogon z piór: sterówki od środkowych (na wierzchu) do skrajnych; tent — skos boków w dół (dach u kury). Zwraca fan(kąt)
function buildTail({ D, S, feaI, parent }) {
  const nrm = new THREE.Vector3(), al = new THREE.Vector3(), sd = new THREE.Vector3(), p0 = new THREE.Vector3(), sc = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Mx = new THREE.Matrix4();
  const TL = D.tail, HT = TL.n / 2, inner = TL.outer ? HT - 1 : HT, tG = (k, mir) => featherGeometry(PROF[TL.prof || "sec"], 0.12, 0.08, TL.droop ?? 0.03, k, mir), tails = [[KIND.tail, inner], [KIND.tailOut, HT - inner]].filter((q) => q[1]).flatMap(([k, n]) => [1, -1].map((sg) => { const m = new THREE.InstancedMesh(tG(k, sg > 0), feaI, n); m.name = `tail${k}-${sg > 0 ? "L" : "R"}`; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, hex(TL.color)); parent.add(m); return m; }));
  const tent = TL.tent || 0;
  function fan(a) { tails.forEach((m) => { const out = m.name.startsWith("tail6"), sg = m.name.endsWith("L") ? 1 : -1; for (let i = 0; i < m.count; i++) { const j = out ? inner : i, t = (j + 0.5) / (HT - 0.5), an = a * t + 0.02 * t, L = TL.len * (1 - (TL.grad || 0) * t); al.set(sg * Math.sin(an), -0.02 * t, -Math.cos(an)).normalize(); nrm.set(sg * 0.18 * t, 1, 0).normalize(); if (tent) { al.applyAxisAngle(Z, -sg * tent); nrm.applyAxisAngle(Z, -sg * tent); } sd.crossVectors(nrm, al).normalize(); nrm.crossVectors(al, sd); Mx.makeBasis(sd, nrm, al); Mx.scale(sc.set(S(TL.w), S(L), S(L))); p0.set(sg * S(0.0012 + 0.0055 * t), S(0.0015 - 0.0007 * j) + sg * S(0.0002), S(0.004)); if (tent) p0.set(sg * S(0.0010 + 0.0010 * j), S(0.002 - 0.0022 * j), S(0.004)); Mx.setPosition(p0.x, p0.y, p0.z); m.setMatrixAt(i, Mx); } m.instanceMatrix.needsUpdate = true; }); }
  return fan;
}

function build(D, P, opts) {
  const det = opts.detail || 1, r = U.rng(P.seed * 71 + 5), s = (0.975 + 0.05 * r()) * D.u, S = (v) => v * s, mats = U.materials(), seg = Math.round(48 * det);
  const HIP = D.hip, RT = [0, S(HIP), 0], scl = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, S(v)]));
  const LEG = scl(D.leg), ARM = scl(D.arm), { nb, nk, nh, SH } = D;   // szyja: podstawa, środek, głowa (y, z od biodra); bark (x, y, z od biodra)
  const spec = [{ name: "root", at: RT }, { name: "ribs", parent: "root", at: [0, S(HIP - 0.004), S(0.025)] }, { name: "neck1", parent: "root", at: [0, S(HIP + nb[0]), S(nb[1])] }, { name: "neck2", parent: "neck1", at: [0, S(HIP + nk[0]), S(nk[1])] }, { name: "head", parent: "neck2", at: [0, S(HIP + nh[0]), S(nh[1])] }, { name: "tail", parent: "root", at: [0, S(HIP + D.tail.at[0]), S(D.tail.at[1])] }];
  for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R", x = sg * LEG.hx, y = S(HIP);
    spec.push({ name: "hip" + n, parent: "root", at: [x, y, 0] }, { name: "knee" + n, parent: "hip" + n, at: [x, y - LEG.a, 0] }, { name: "ank" + n, parent: "knee" + n, at: [x, y - LEG.a - LEG.b, 0] }, { name: "toe" + n, parent: "ank" + n, at: [x, y - LEG.a - LEG.b - LEG.c, 0] });
    spec.push(...wingBones(ARM, [S(SH[0]), S(HIP + SH[1]), S(SH[2])], "root", [sg])); }
  const skel = U.skeleton(spec), B = skel.byName, group = new THREE.Group(); group.name = D.id; group.add(skel.root);

  // ---------- bryła: tułów z szyją, głowa, golenie ----------
  const at = (z, y, rx, ry, w) => ({ p: [0, S(HIP + y), S(z)], rx: S(rx), f: S(ry), b: S(ry), w, n: 2.05 });
  const key = D.body.map((q) => at(...q));
  const dense = (K, k) => { const out = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, q = [i - 1, i, i + 1, i + 2].map((z) => K[clamp(z, 0, K.length - 1)]), F = (g) => cr(g(q[0]), g(q[1]), g(q[2]), g(q[3]), t), w = {}; for (const [src, a] of [[q[1].w, 1 - t], [q[2].w, t]]) for (const b in src) w[b] = (w[b] || 0) + src[b] * a;
      out.push({ p: [F((z) => z.p[0]), F((z) => z.p[1]), F((z) => z.p[2])], rx: F((z) => z.rx), f: F((z) => z.f), b: F((z) => z.b), w, n: q[1].n }); } out.push(K[K.length - 1]); return out; };
  const sk = (K, o) => U.sweep(dense(K, 6), Object.assign({ seg, steps: 1, bones: skel.index, front: [0, 1, 0] }, o));
  const trunk = sk(key, { capStart: 1, capEnd: 1, capLen: 0.8 });
  // głowa: od potylicy do nasady dzioba, od nadgłowia (y) głowy
  const hd = (z, y, rx, ry) => at(nh[1] + z, nh[0] + y, rx, ry, { head: 1 });
  const headG = sk(D.head.map((q) => hd(...q)), { capStart: 1, capEnd: 1, capLen: 0.6 });
  const legsG = [1, -1].map((sg) => { const n = sg > 0 ? "L" : "R", x = sg * LEG.hx, y = S(HIP), R = (Y, q, w) => ({ p: [x, Y, 0], rx: S(q), f: S(q) * 1.15, b: S(q) * 1.15, w, n: 2 });
    return sk([R(y - LEG.a * 0.75, D.thigh[0], { ["hip" + n]: 1 }), R(y - LEG.a, D.thigh[1], { ["hip" + n]: 0.5, ["knee" + n]: 0.5 }), R(y - LEG.a - LEG.b * 0.35, D.thigh[2], { ["knee" + n]: 1 }), R(y - LEG.a - LEG.b * 0.72, D.thigh[3], { ["knee" + n]: 1 }), R(y - LEG.a - LEG.b * 0.97, D.thigh[4], { ["knee" + n]: 1 })], { front: [0, 0, 1], capStart: 1, capEnd: 1, seg: 20 }); });
  const mass = (volume(trunk) + volume(headG)) * D.density + legsG.reduce((q, g) => q + volume(g) * 0.5 * D.density, 0) + D.massX;   // + skrzydła i skoki (założenie)

  // ---------- pióra pokrywowe: strefy gatunku (y, z — od biodra, dla głowy od jej stawu) ----------
  const q0 = { x: 0, y: 0, z: 0, up: 0, side: 0, r }, ctx = (p, n, hy, hz) => { q0.x = p.x / s; q0.y = p.y / s - HIP - hy; q0.z = p.z / s - hz; q0.up = n.y; q0.side = Math.abs(n.x); return q0; };
  const run = (f, hy, hz) => (p, n, o) => { o.iri = 0; o.k = 0; o.len = 0.012; o.w = 0.008; f(o, ctx(p, n, hy, hz)); o.len = S(o.len); o.w = S(o.w); };
  const eyeAt = D.eye.at, zone = run(D.zone, 0, 0), headZ = run(D.headZone, nh[0], nh[1]), legZ = run(D.legZone, 0, 0);
  const feaB = mats.own("feather", true, () => featherMaterial(D, false)), cards = [contour(trunk, seg, zone, r, -1)];
  cards.push(contour(headG, seg, (p, n, o) => { headZ(p, n, o); const e = ctx(p, n, nh[0], nh[1]); o.skip = o.skip || Math.hypot(Math.abs(e.x) - eyeAt[0], e.y - eyeAt[1], e.z - eyeAt[2]) < D.eye.gap; }, r, -1));
  legsG.forEach((g) => cards.push(contour(g, 20, legZ, r, 1)));
  const tint = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), o = { c: new THREE.Color() }, P0 = new THREE.Vector3(), N0 = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { f(P0.fromBufferAttribute(p, i), N0.fromBufferAttribute(n, i), o); a.set([o.c.r * 0.6, o.c.g * 0.6, o.c.b * 0.6], i * 3); const q = S(0.0012 + 0.0022 * sm(D.inset[0], D.inset[1], P0.z / s) * (1 - sm(D.inset[2], D.inset[3], P0.z / s))); p.setXYZ(i, P0.x - n.getX(i) * q, P0.y - n.getY(i) * q, P0.z - n.getZ(i) * q); } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const under = mats.own("under", true, () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 }));
  const { meshes, skeleton } = U.skinned(group, skel, [trunk, headG, ...legsG].map((g, i) => ({ geo: tint(g, i === 1 ? headZ : i > 1 ? legZ : zone), mat: under }))); meshes[0].name = "skin";
  const coat = new THREE.SkinnedMesh(U.merge(cards), feaB); coat.name = "contour"; coat.userData.doctorSkip = true; coat.castShadow = coat.receiveShadow = true; coat.frustumCulled = false; group.add(coat); coat.bind(skeleton, meshes[0].bindMatrix);

  // ---------- głowa: dziób z woskówką, oczy ----------
  const phys = (k, o) => mats.own(k, false, () => new THREE.MeshPhysicalMaterial(o)), add = (par, geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const H = B.head, { st, q } = sticks(S);
  D.beak({ THREE, U, H, S, add, phys, hex, st, q });
  eyeParts({ D, S, add, phys }, H);
  // ---------- skok i palce ----------
  for (const sg of [1, -1]) { const n = sg > 0 ? "L" : "R"; footParts({ D, S, add, phys }, B["ank" + n], B["toe" + n], sg, LEG.c, D.leg.mh); }

  // ---------- skrzydła ----------
  const feaI = mats.own("featherI", false, () => featherMaterial(D, true)), { wing, inst } = buildWings({ D, S, s, B, r, mats, add, phys, feaI, parent: B.root });
  const TL = D.tail, fan = buildTail({ D, S, feaI, parent: B.tail });
  if (D.extra) D.extra({ THREE, U, H, S, add, phys, hex, st, q, B, r, sm, lerp });

  const nA = Math.hypot(S(nk[0] - nb[0]), S(nk[1] - nb[1])), nB = Math.hypot(S(nh[0] - nk[0]), S(nh[1] - nk[1]));
  const rig = { root: B.root, ribs: B.ribs, neck: [B.neck1, B.neck2], head: B.head, tail: B.tail, nA, nB, nE1: Math.atan2(nk[0] - nb[0], nk[1] - nb[1]), nE2: Math.atan2(nh[0] - nk[0], nh[1] - nk[1]), wing, fan, legs: ["L", "R"].map((n, i) => ({ hip: B["hip" + n], knee: B["knee" + n], ank: B["ank" + n], toe: B["toe" + n], a: LEG.a, b: LEG.b, c: LEG.c, mh: LEG.mh, xN: (i ? -1 : 1) * LEG.xN })) };
  // rozpiętość z ustawienia: skrajny punkt lotek przy rozłożonym skrzydle
  wing({ open: 1, flap: 0, fold: 0, pitch: 0, hand: 0, twist: 0, sweep: 0 }); let half = 0; { const m = inst.prim1, Mx = new THREE.Matrix4(), p0 = new THREE.Vector3(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, Mx); p0.set(0, 0, 1).applyMatrix4(Mx); half = Math.max(half, p0.x); } }
  wing({ open: 0, flap: 0, fold: 1, pitch: 0, hand: 0, twist: 0, sweep: 0 }); fan(0.06);
  const len = S(D.billTip) + nA + nB + S(nb[1] - TL.at[1] + TL.len - 0.004), ty = -D.leg.mh + 0.0018, tt = Math.max(...D.foot.toes.filter((q) => Math.abs(q[0]) < 0.3).map((q) => q[1]));
  return { group, rig, dims: { s, pose: D.pose || {}, gait: D.gait }, mats, skeleton: skel, meshes: meshes.concat(coat), params: P, tips: [["head", 0, S(-0.0010), S(D.billTip - 0.0005)], ["toeL", 0, S(ty), S(tt)], ["toeR", 0, S(ty), S(tt)], ["tail", 0, 0, S(-TL.len + 0.004)]], info: { mass, span: half * 2, length: len, tail: S(TL.len), tarsus: LEG.c, bill: S(D.billLen), wing: S(D.arm.m * 0.83 + Math.max(...D.wing.prim)), feathers: cards.reduce((a, g) => a + g.index.count / 24, 0) | 0 } };
}
window.BirdKit = { register, featherMaterial, contour, sticks, eyeParts, footParts, wingBones, wingFeathers, wingSolver, buildWings, buildTail };
})();
export const BirdKit = window.BirdKit;
