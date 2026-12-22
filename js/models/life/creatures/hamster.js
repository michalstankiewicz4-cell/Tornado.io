/* LifeKit — chomik syryjski, złocisty (Mesocricetus auratus), dorosły (js/models/life/creatures/hamster.js).
   Właściciel, 2026-12-22: „chomika z researchu, ale bez dorastania”. Liczby, źródła i założenia: docs/labs/hamster.md.

   Ciało, nogi, szyja i ogon to jeden zginany szkielet (LifeKit), chód z move/rodent.js. Szerokość tułowia dobrana tak,
   żeby masa (objętość skóry × gęstość ciała) mieściła się w 110–140 g dorosłego chomika. Sierść: warstwy na zginanym
   ciele — każda to ta sama bryła odsunięta wzdłuż normalnej i z włosem (po zgięciu w stawach); włos rozpoznawany po
   miejscu w spoczynku, więc sierść porusza się z ciałem. Oczy, uszy, nos, wąsy i stopy są sztywne na kościach. */
import { THREE } from '../../../core/three-global.js';
import '../lifekit.js';
import '../move/rodent.js';
(function () {
"use strict";
const LK = window.LifeKit, U = LK.util;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h) => new THREE.Color(h);

// umaszczenia: dzikie i złote hodowlane (czarne pręgi na policzkach, białe półksiężyce)
const MORPHS = [
  { id: "wild", name: "Dzikie", nameEn: "Wild type", back: "#9a6233", flank: "#c29a5e", head: "#9c5a2b", belly: "#d9d4ca", chest: "#96552b", cheek: 0.35, tick: 0.8 },
  { id: "golden", name: "Złote", nameEn: "Golden", back: "#a5703d", flank: "#c49c66", head: "#a2683a", belly: "#e9e3d7", chest: "#9c6238", cheek: 1, tick: 0.6 },
];
const DENSITY = 1050;   // kg/m³ (założenie: tkanki ok. 1,05 g/cm³)

LK.register({
  id: "hamster", name: "Chomik syryjski (dorosły)", group: "Land animals", media: ["land"], moves: ["rodent"],
  blurb: "Mesocricetus auratus, dorosły.",
  params: [
    { key: "morph", name: "Umaszczenie", choices: MORPHS.map((m) => m.name), value: 1 },
    { key: "hair", name: "Długość włosa", min: 0.006, max: 0.014, step: 0.0005, value: 0.01, fmt: (v) => (v * 1000).toFixed(1) + " mm" },
    { key: "shells", name: "Warstwy sierści", min: 8, max: 40, step: 1, value: 24, fmt: (v) => String(v) },
    { key: "seed", name: "Osobnik", seed: true, value: 1 },
  ],
  build,
});

// ---------- sierść ----------
// uH — wysokość warstwy (0..1), aHair — długość włosa w miejscu (ułamek uFur), aFlow — kierunek włosa (styczny do
// skóry), włos leży: odstaje od skóry na LIFT długości, resztę kładzie się z włosem, mocniej ku końcowi
const LIFT = 0.5;
const VERT_HEAD = "#include <common>\nattribute float aHair; attribute float aTick; attribute vec3 aFlow; uniform float uH; uniform float uFur; varying vec3 vRest; varying vec3 vRestN; varying float vHair; varying float vTick;";
const VERT = `#include <skinning_vertex>
  vRest = position; vRestN = normal; vHair = aHair; vTick = aTick;
  { vec3 fl = aFlow;
  #ifdef USE_SKINNING
    fl = (skinMatrix * vec4(fl, 0.0)).xyz;
  #endif
    transformed += (normalize(objectNormal) * uH * ${LIFT.toFixed(2)} + fl * pow(uH, 1.5) * 0.85) * uFur * aHair; }`;
const FRAG_HEAD = `#include <common>
uniform float uH; uniform float uCell; uniform vec3 uSlate; varying vec3 vRest; varying vec3 vRestN; varying float vHair; varying float vTick;
float fh1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
vec3 fh3(vec3 p) { return vec3(fh1(p), fh1(p + 31.7), fh1(p + 57.3)); }
float fn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fh1(i), fh1(i + vec3(1,0,0)), f.x), mix(fh1(i + vec3(0,1,0)), fh1(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(fh1(i + vec3(0,0,1)), fh1(i + vec3(1,0,1)), f.x), mix(fh1(i + vec3(0,1,1)), fh1(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// pasma włosa: łupkowa nasada, barwa strefy w górnej części, na grzbiecie część włosów z ciemnym końcem
const FRAG = `#include <color_fragment>
  { vec3 N = normalize(vRestN), q = vRest / uCell - 0.5, id = floor(q), f = fract(q); float best = 9.0, rnd = 0.0;
    for (int x = 0; x <= 1; x++) for (int y = 0; y <= 1; y++) for (int z = 0; z <= 1; z++) {
      vec3 g = vec3(float(x), float(y), float(z)), h3 = fh3(id + g), o = g + (h3 - 0.5) * 0.7 - f; o -= dot(o, N) * N; float d = dot(o, o);
      if (d < best) { best = d; rnd = h3.x; } }
    float clump = fn(vRest * 450.0), len = (0.55 + 0.45 * rnd) * (0.72 + 0.28 * clump), h = uH / len;
    if (h > 1.0 || sqrt(best) > 0.62 * (1.0 - 0.75 * h * h)) discard;
    vec3 c = diffuseColor.rgb * (0.80 + 0.4 * fract(rnd * 7.3));
    float lg = smoothstep(0.2, 0.55, vHair); c = mix(mix(c, uSlate, lg), c, smoothstep(0.25, 0.6, h));
    c *= mix(1.0, 0.30, vTick * step(0.55, fract(rnd * 13.7)) * smoothstep(0.80, 0.95, h));
    diffuseColor.rgb = c * mix(0.85, 0.35 + 0.65 * smoothstep(0.0, 0.75, uH), lg); }`;
function furMaterial(k, n, W) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.7 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uH: { value: (k + 1) / n } }, W);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", VERT_HEAD).replace("#include <skinning_vertex>", VERT);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", FRAG_HEAD).replace("#include <color_fragment>", FRAG);
  };
  m.customProgramCacheKey = () => "hamster-fur";
  return m;
}
// objętość zamkniętej siatki (m³)
function volume(g) {
  const p = g.attributes.position, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0;
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); v += a.dot(b.cross(c)) / 6; }
  return Math.abs(v);
}
// ucho: zamknięta miseczka (przód i tył o wspólnym brzegu), wysokość L, szerokość W
function earGeometry(L, W, cup, th) {
  const nu = 14, nv = 14, pos = [], uv = [], ix = [];
  for (const side of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu * 2 - 1, v = Math.sin(j / nv * Math.PI / 2), w = W / 2 * (j === nv ? 0 : Math.sqrt(Math.max(0, 1 - ((v - 0.52) / 0.48) ** 2 * (v > 0.52 ? 1 : 0.55)))), e = (1 - u * u);
    pos.push(u * w, L * v, -cup * e * Math.sin(Math.PI * (0.25 + 0.6 * v)) - (side > 0 ? 0 : th * Math.sqrt(e) * Math.sqrt(1 - v * v * 0.999)));
    uv.push(i / nu * W, v * L);
  }
  const N = (nu + 1) * (nv + 1);
  for (let s = 0; s < 2; s++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = s * N + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (s === 0) ix.push(a, b, d, a, d, c); else ix.push(a, d, b, a, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

function build(P, opts) {
  const det = opts.detail || 1, r = U.rng(P.seed * 53 + 11), M = MORPHS[P.morph] || MORPHS[1];
  const s = 0.97 + 0.06 * r(), wide = 0.97 + 0.06 * r();   // osobnik dorosły: długość ±3 %, tusza ±3 %
  const spotTop = r() < 0.4;   // ciemna plamka między uszami — u części osobników
  const mats = U.materials(), seg = Math.max(16, Math.round(56 * det)), steps = Math.max(2, Math.round(7 * det)), S = (v) => v * s;

  // ---------- szkielet (m); kości nóg w spoczynku proste w dół, ustawia je chód ----------
  const LN = ["LF", "RF", "LH", "RH"];
  const LD = [[true, 1], [true, -1], [false, 1], [false, -1]].map(([front, sg]) => front
    ? { front, sg, x: sg * S(0.0105), y: S(0.0270), z: S(0.019), a: S(0.0150), b: S(0.0160), ball: S(0.0045), ank: S(0.0026), xN: sg * S(0.0110), zN: S(0.0235), bend: -1 }
    : { front, sg, x: sg * S(0.0115), y: S(0.0310), z: S(-0.036), a: S(0.0190), b: S(0.0210), ball: S(0.0110), ank: S(0.0034), xN: sg * S(0.0170), zN: S(-0.0165), bend: 1 });
  const spec = [
    { name: "root", at: [0, S(0.032), S(-0.034)] },
    { name: "spine", parent: "root", at: [0, S(0.036), S(-0.010)] },
    { name: "ribs", parent: "spine", at: [0, S(0.034), S(0.003)] },
    { name: "chest", parent: "spine", at: [0, S(0.035), S(0.014)] },
    { name: "neck1", parent: "chest", at: [0, S(0.035), S(0.024)] },
    { name: "neck2", parent: "neck1", at: [0, S(0.035), S(0.031)] },
    { name: "head", parent: "neck2", at: [0, S(0.0345), S(0.037)] },
    { name: "tail1", parent: "root", at: [0, S(0.0190), S(-0.0585)] },
    { name: "tail2", parent: "tail1", at: [0, S(0.0165), S(-0.0635)] },
  ];
  LD.forEach((g, i) => { const n = LN[i];
    spec.push({ name: "hip" + n, parent: g.front ? "chest" : "root", at: [g.x, g.y, g.z] }, { name: "knee" + n, parent: "hip" + n, at: [g.x, g.y - g.a, g.z] }, { name: "foot" + n, parent: "knee" + n, at: [g.x, g.y - g.a - g.b, g.z] }); });
  const skel = U.skeleton(spec), B = skel.byName, group = new THREE.Group(); group.name = "hamster"; group.add(skel.root);

  // ---------- bryła skóry ----------
  // postawa naturalna: grzbiet w łuk, głowa nisko (długość z badań mierzy się wzdłuż rozciągniętego zwierzęcia — tu wzdłuż grzbietu)
  const at = (z, y, h, rx, w, n) => ({ p: [0, S(y), S(z)], rx: S(rx) * wide * 0.915, f: S(h) * 0.915, b: S(h) * 0.915, w, n: n || 2.15 });
  const body = [
    at(-0.0560, 0.0205, 0.0085, 0.0095, { root: 1 }), at(-0.0500, 0.0290, 0.0155, 0.0165, { root: 1 }), at(-0.0370, 0.0335, 0.0205, 0.0212, { root: 1 }),
    at(-0.0180, 0.0358, 0.0222, 0.0222, { root: 0.4, spine: 0.6 }), at(0.0000, 0.0358, 0.0212, 0.0212, { spine: 0.4, ribs: 0.6 }), at(0.0150, 0.0350, 0.0190, 0.0192, { ribs: 0.4, chest: 0.6 }),
    at(0.0270, 0.0348, 0.0170, 0.0180, { chest: 0.6, neck1: 0.4 }), at(0.0370, 0.0345, 0.0156, 0.0178, { neck2: 0.5, head: 0.5 }), at(0.0460, 0.0335, 0.0142, 0.0163, { head: 1 }),
    at(0.0540, 0.0315, 0.0120, 0.0136, { head: 1 }), at(0.0605, 0.0297, 0.0094, 0.0106, { head: 1 }), at(0.0650, 0.0285, 0.0070, 0.0078, { head: 1 }),
  ];
  // gładki profil: przekroje między podanymi z krzywej Catmulla–Roma (bez schodków w cieniowaniu)
  const smoothBody = (B0, k) => { const out = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < B0.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, q = [i - 1, i, i + 1, i + 2].map((z) => B0[clamp(z, 0, B0.length - 1)]), f = (g) => cr(g(q[0]), g(q[1]), g(q[2]), g(q[3]), t), w = {};
      for (const [src, a] of [[q[1].w, 1 - t], [q[2].w, t]]) for (const b in src) w[b] = (w[b] || 0) + src[b] * a;
      out.push({ p: [0, f((z) => z.p[1]), f((z) => z.p[2])], rx: f((z) => z.rx), f: f((z) => z.f), b: f((z) => z.b), w, n: q[1].n }); }
    out.push(B0[B0.length - 1]); return out; };
  const sk = (secs, o) => U.sweep(secs, Object.assign({ seg, steps, bones: skel.index }, o));
  const pieces = [];   // { geo, kind }
  const trunk = sk(smoothBody(body, steps), { steps: 1, front: [0, 1, 0], capStart: 1, capEnd: 1, capLen: 0.7 }), mass0 = volume(trunk);
  pieces.push({ geo: trunk, kind: "body" });
  let legVol = 0;
  LD.forEach((g, i) => { const n = LN[i], par = g.front ? "chest" : "root", hip = "hip" + n, knee = "knee" + n, foot = "foot" + n;
    const R = (y, q, w) => ({ p: [g.x, y, g.z], rx: S(q), f: S(q) * 1.1, b: S(q) * 1.1, w, n: 2 }), K = g.y - g.a, A = K - g.b;
    const geo = sk(g.front
      ? [R(g.y + S(0.003), 0.0050, { [par]: 0.4, [hip]: 0.6 }), R(g.y - g.a * 0.5, 0.0052, { [hip]: 1 }), R(K, 0.0042, { [hip]: 0.5, [knee]: 0.5 }), R(K - g.b * 0.55, 0.0030, { [knee]: 1 }), R(A, 0.0021, { [knee]: 0.5, [foot]: 0.5 })]
      : [R(g.y + S(0.003), 0.0060, { [par]: 0.4, [hip]: 0.6 }), R(g.y - g.a * 0.5, 0.0068, { [hip]: 1 }), R(K, 0.0055, { [hip]: 0.5, [knee]: 0.5 }), R(K - g.b * 0.5, 0.0040, { [knee]: 1 }), R(A, 0.0023, { [knee]: 0.5, [foot]: 0.5 })],
    { front: [0, 0, 1], capStart: 1, capEnd: 1, capLen: 0.8, seg: Math.round(seg * 0.6) });
    legVol += volume(geo) * 0.5;   // połowa nogi leży w tułowiu (założenie do masy)
    pieces.push({ geo, kind: "leg", g }); });
  const tl = skel.abs.tail1, t2 = skel.abs.tail2, T = (p, q, w) => ({ p: [p.x, p.y, p.z], rx: S(q), f: S(q), b: S(q), w, n: 2 });
  pieces.push({ geo: sk([T(tl, 0.0028, { root: 0.5, tail1: 0.5 }), T(t2, 0.0019, { tail1: 0.4, tail2: 0.6 }), T(t2.clone().add(new THREE.Vector3(0, -S(0.0005), -S(0.0025))), 0.0010, { tail2: 1 })], { front: [0, 1, 0], capStart: 1, capEnd: 1, seg: 12 }), kind: "tail" });

  // ---------- strefy sierści na wierzchołkach (barwa, długość, ciemne końce, kierunek włosa) ----------
  const C = { back: hex(M.back), flank: hex(M.flank), head: hex(M.head), belly: hex(M.belly), chest: hex(M.chest), black: hex("#1d1713"), white: hex("#efe9de"), spot: hex("#40291a"), cream: hex("#e2d3bb") };
  const c = new THREE.Color(), nv = new THREE.Vector3(), fv = new THREE.Vector3();
  const eyeAt = [0.0117, 0.0372, 0.0505];
  pieces.forEach(({ geo, kind, g }) => {
    const p = geo.attributes.position, nr = geo.attributes.normal, N = p.count, col = new Float32Array(N * 3), hair = new Float32Array(N), tick = new Float32Array(N), flow = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const x = p.getX(i) / s, y = p.getY(i) / s, z = p.getZ(i) / s; nv.fromBufferAttribute(nr, i);
      let L = 1, tk = 0;
      if (kind === "body") {
        const up = nv.y, hd = sm(0.026, 0.038, z), ax = Math.abs(x);
        c.copy(C.flank).lerp(C.back, sm(0.0, 0.75, up)).lerp(C.head, sm(0.0, 0.050, z) * sm(-0.2, 0.3, up)).lerp(C.belly, sm(-0.25, -0.62, up) * sm(-0.058, -0.040, z));
        // pierś: rudy pas w poprzek przed przednimi łapami, ciemny pośrodku; gardło białe
        const under = sm(-0.1, -0.55, up), band = sm(0.014, 0.020, z) * (1 - sm(0.026, 0.032, z));
        c.lerp(C.chest, band * under).lerp(C.black, band * under * (1 - sm(0.002, 0.007, ax)) * 0.6).lerp(C.white, under * sm(0.028, 0.034, z));
        // policzek: czarna pręga od policzka w tył ku barkowi, pod nią i za nią biały półksiężyc
        const line = 0.0300 - (0.046 - z) * 0.16, inZ = sm(0.014, 0.021, z) * (1 - sm(0.044, 0.050, z)), sideX = sm(0.35, 0.65, Math.abs(nv.x));
        c.lerp(C.white, inZ * sideX * (1 - sm(0.0030, 0.0052, Math.abs(y - line + 0.0062))) * 0.95);
        c.lerp(C.black, inZ * sideX * (1 - sm(0.0018, 0.0034, Math.abs(y - line))) * M.cheek);
        // pysk przy nosie jaśniejszy, wokół oka ciemna obwódka
        c.lerp(C.cream, sm(0.054, 0.066, z) * (1 - sm(0.1, 0.7, up)) * 0.75);
        const de = Math.hypot(ax - eyeAt[0], y - eyeAt[1], z - eyeAt[2]); c.lerp(C.black, (1 - sm(0.0036, 0.0054, de)) * 0.8);
        if (spotTop) c.lerp(C.spot, sm(0.7, 0.95, up) * (1 - sm(0.004, 0.008, Math.hypot(x, (z - 0.036) * 0.8))) * 0.85);
        L = 1 - 0.25 * sm(-0.3, -0.7, up); L *= lerp(1, 0.52, hd); L *= lerp(1, 0.28, sm(0.044, 0.064, z)); L *= sm(0.0030, 0.0056, de) * 0.9 + 0.1; L *= 1 - 0.94 * sm(0.0675, 0.0700, z);
        L *= 1 + 0.12 * sm(-0.03, -0.05, z); tk = M.tick * sm(0.1, 0.7, up) * (1 - 0.4 * hd);
        fv.set(0, -0.30, -1);
      } else if (kind === "leg") {
        const v = clamp((g.y / s - y) / ((g.a + g.b) / s), 0, 1);
        c.copy(C.flank).lerp(C.cream, sm(0.45, 0.8, v)); L = lerp(0.38, 0.12, sm(0.1, 0.85, v)); fv.set(0, -1, g.front ? -0.2 : -0.3);
      } else { c.copy(C.flank).lerp(C.cream, 0.4); L = 0.16; fv.set(0, -0.2, -1); }
      fv.addScaledVector(nv, -fv.dot(nv)); if (fv.lengthSq() > 1e-6) fv.multiplyScalar(Math.min(1, 1 / fv.length()));
      col.set([c.r, c.g, c.b], i * 3); hair[i] = Math.max(0.03, L); tick[i] = tk; flow.set([fv.x, fv.y, fv.z], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.setAttribute("aHair", new THREE.BufferAttribute(hair, 1)); geo.setAttribute("aTick", new THREE.BufferAttribute(tick, 1)); geo.setAttribute("aFlow", new THREE.BufferAttribute(flow, 3));
  });
  const skin = mats.own("skin", true, () => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.4 });
    m.onBeforeCompile = (sh) => {   // pod długą sierścią ciemno, pod krótką widać jasną skórę
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aHair; varying float vHair;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vHair = aHair;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vHair;").replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb *= mix(vec3(0.85, 0.76, 0.72), vec3(0.18), smoothstep(0.2, 0.5, vHair));");
    };
    m.customProgramCacheKey = () => "hamster-skin"; return m; });
  const { meshes, skeleton } = U.skinned(group, skel, pieces.map((q) => ({ geo: q.geo, mat: skin }))); meshes[0].name = "skin";
  const fur = { uFur: { value: P.hair * s }, uCell: { value: 0.0004 }, uSlate: { value: hex("#454a52") } }, shells = [], n = P.shells | 0;
  for (let k = 0; k < n; k++) {
    const m = new THREE.SkinnedMesh(meshes[0].geometry, mats.own("fur" + k, true, () => furMaterial(k, n, fur)));
    m.name = "fur"; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.userData.doctorSkip = true; m.renderOrder = n - k; group.add(m); m.bind(skeleton, meshes[0].bindMatrix); shells.push(m);
  }

  // ---------- głowa: oczy, uszy, nos, wąsy ----------
  const head = B.head, hp = skel.abs.head, loc = (x, y, z) => new THREE.Vector3(S(x), S(y), S(z)).sub(hp);
  const phys = (key, o) => mats.own(key, false, () => new THREE.MeshPhysicalMaterial(o));
  const eyeM = phys("eye", { color: hex("#0a0706"), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }), noseM = phys("nose", { color: hex("#c08078"), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const dark = phys("nostril", { color: hex("#3a1d1b"), roughness: 0.7 }), earM = phys("ear", { color: hex("#6b5751"), roughness: 0.72, sheen: 0.6, sheenRoughness: 0.5, sheenColor: hex("#a08a7c") });
  const whM = mats.own("whisker", false, () => new THREE.MeshStandardMaterial({ color: hex("#cfc6b8"), roughness: 0.4 })), sole = phys("sole", { color: hex("#d39d92"), roughness: 0.6, sheen: 0.4, sheenColor: hex("#f0d0c4") }), claw = phys("claw", { color: hex("#d8c8b4"), roughness: 0.35 });
  const add = (parent, geo, mat, name, sh = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = sh; m.receiveShadow = true; parent.add(m); return m; };
  const eyes = [], ears = [], whiskers = [];
  for (const sg of [1, -1]) {
    const e = add(head, new THREE.SphereGeometry(S(0.0038), 24, 18), eyeM, "eye"); e.position.copy(loc(sg * eyeAt[0], eyeAt[1], eyeAt[2])); eyes.push(e);
    const ear = new THREE.Group(); ear.position.copy(loc(sg * 0.0110, 0.0430, 0.0345)); add(ear, earGeometry(S(0.0205), S(0.0160), S(0.0045), S(0.0007)), earM, "ear");
    ear.userData.rest = [-0.35, sg * 0.75, -sg * 0.42]; ear.rotation.set(...ear.userData.rest); head.add(ear); ears.push(ear);
    const wg = new THREE.Group(); wg.position.copy(loc(sg * 0.0078, 0.0268, 0.0615)); head.add(wg); whiskers.push(wg);
    // wąsy wargowe: 5 rzędów × 5, długość rośnie wykładniczo ku tyłowi (jak u szczura), 7 → 32 mm (założenie)
    const geos = [];
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
      const len = S(0.007 * Math.pow(32 / 7, b / 4)) * (0.9 + 0.2 * r()), th = 0.55 + 0.24 * b + 0.08 * r(), el = 0.45 - 0.27 * a + 0.08 * r();
      const dir = new THREE.Vector3(sg * Math.sin(th) * Math.cos(el), Math.sin(el), Math.cos(th) * Math.cos(el)), o = new THREE.Vector3(sg * S(0.0012 - 0.0003 * Math.abs(a - 2) + 0.0005 * b), S(0.0030 - 0.0014 * a), -S(0.0016 * b));
      const q1 = o.clone().addScaledVector(dir, len * 0.55), q2 = o.clone().addScaledVector(dir, len * 0.95).add(new THREE.Vector3(0, -len * 0.16, -len * 0.20));
      const curve = new THREE.QuadraticBezierCurve3(o, q1, q2), tg = new THREE.TubeGeometry(curve, 8, S(0.00007), 4), tp = tg.attributes.position;
      for (let v = 0; v < tp.count; v++) { const j = Math.floor(v / 5), cp = curve.getPointAt(j / 8), w = 1 - 0.85 * j / 8; tp.setXYZ(v, cp.x + (tp.getX(v) - cp.x) * w, cp.y + (tp.getY(v) - cp.y) * w, cp.z + (tp.getZ(v) - cp.z) * w); }
      geos.push(U.plain(tg));
    }
    const wm = add(wg, U.merge(geos), whM, "whiskers", false); wm.userData.doctorOk = ["floating", "speck", "sliver", "seethrough", "openend"];
  }
  const ng = new THREE.SphereGeometry(1, 20, 14); ng.scale(S(0.0027), S(0.0019), S(0.0020)); add(head, ng, noseM, "nose").position.copy(loc(0, 0.0305, 0.0690));
  for (const sg of [1, -1]) { const h = new THREE.SphereGeometry(1, 10, 8); h.scale(S(0.0009), S(0.0006), S(0.0006)); add(head, h, dark, "nostril", false).position.copy(loc(sg * 0.0013, 0.0301, 0.0705)); }

  // ---------- stopy: przednie 4 palce, tylne 5; podeszwy nagie ----------
  LD.forEach((g, i) => {
    const n = LN[i], F = B["foot" + n], toes = g.front ? 4 : 5, wid = S(g.front ? 0.0050 : 0.0052), gs = [], cl = [], tl = g.front ? 0.0042 : 0.0056;
    // śródstopie od pięty do poduszek (tylna stopa: pięta → najdłuższy palec 18,7 mm)
    const heel = -S(g.front ? 0.0012 : 0.0020), mid = (heel + g.ball) / 2, half = (g.ball - heel) / 2 + S(0.0006), pg = new THREE.SphereGeometry(1, 18, 12); pg.scale(wid / 2, S(0.0017), half); pg.translate(0, -g.ank + S(0.0017), mid); gs.push(U.plain(pg));
    const an = new THREE.SphereGeometry(S(g.front ? 0.0021 : 0.0023), 12, 10); an.scale(1, 1.25, 1); gs.push(U.plain(an));
    for (let q = 0; q < toes; q++) {
      const f = q / (toes - 1) * 2 - 1, edge = Math.abs(f) > 0.9, a = f * (g.front ? 0.60 : 0.42), len = S(tl) * (edge ? 0.68 : 1), tg = new THREE.CapsuleGeometry(S(0.00078), len, 4, 10); tg.rotateX(Math.PI / 2);
      const back = g.ball - S(edge ? 0.0022 : 0.0006), ox = f * wid * 0.36; tg.translate(0, 0, len / 2); tg.rotateY(a); tg.translate(ox, -g.ank + S(0.0008), back); gs.push(U.plain(tg));
      const cg = new THREE.ConeGeometry(S(0.00042), S(0.0019), 8); cg.rotateX(Math.PI / 2 + 0.25); cg.translate(0, S(0.0003), len + S(0.0013)); cg.rotateY(a); cg.translate(ox, -g.ank + S(0.0008), back); cl.push(U.plain(cg));
    }
    for (const [geos, mat, nm] of [[gs, sole, "foot"], [cl, claw, "claws"]]) add(F, U.merge(geos), mat, nm);
  });

  const rig = { root: B.root, spine: B.spine, chest: B.chest, ribs: B.ribs, neck: [B.neck1, B.neck2], head, tail: [B.tail1, B.tail2],
    legs: LD.map((g, i) => ({ hip: B["hip" + LN[i]], knee: B["knee" + LN[i]], foot: B["foot" + LN[i]], a: g.a, b: g.b, ball: g.ball, ank: g.ank, bend: g.bend, front: g.front, xN: g.xN, zN: g.zN })) };
  let spineLen = S(0.0045); { const top = body.map((q) => new THREE.Vector3(0, q.p[1] + q.f * 0.9, q.p[2])); top.unshift(new THREE.Vector3(0, S(0.0190), S(-0.0585))); top.push(new THREE.Vector3(0, S(0.0305), S(0.0710))); for (let i = 1; i < top.length; i++) spineLen += top[i].distanceTo(top[i - 1]); }
  const mass = (mass0 + legVol) * DENSITY, dims = { s, lambda: Math.cbrt(mass / 0.030), length: spineLen, H: S(0.054), drop: S(0.0068) };   // λ względem myszy 30 g
  // twarz: mruganie, sen (oczy zamknięte), uszy, węszenie wąsami (ok. 8 Hz — założenie z zakresu myszy i szczura)
  const face = { wh: 0, blink: 2, update(t, dt) {
    const q = cre.q; if (!q) return; this.blink -= dt; if (this.blink < -0.16) this.blink = 3 + 5 * Math.abs(Math.sin(t * 12.9));
    const shut = Math.max(q.sleep, this.blink < 0 ? 1 : 0); eyes.forEach((e) => { e.scale.set(1 - 0.3 * shut, 1 - 0.95 * shut, 1 - 0.3 * shut); });
    const fl = Math.max(0, Math.sin(t * 0.8)) ** 40; ears.forEach((e, i) => { const R = e.userData.rest; e.rotation.set(R[0] - 0.40 * q.sleep + (i ? 0.25 : 0) * fl, R[1], R[2]); });
    this.wh += dt * 8 * Math.PI * 2; const amp = (0.05 + 0.20 * Math.max(q.sniff, q.m * 0.7)) * (1 - q.sleep); whiskers.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * amp * (0.5 + 0.5 * Math.sin(this.wh)); });
  } };
  const cre = { group, rig, dims, mats, skeleton: skel, meshes: meshes.concat(shells), eyes, params: P, face, fur, shells, tips: [["head", 0, S(0.0305) - hp.y, S(0.069) - hp.z], ...LD.map((g, i) => ["foot" + LN[i], 0, -g.ank, g.ball])], info: { mass, length: dims.length, morph: M, footLen: S(0.0187), ear: S(0.0205) } };
  return cre;
}
window.HamsterKit = { MORPHS };
})();
export const HamsterKit = window.HamsterKit;
