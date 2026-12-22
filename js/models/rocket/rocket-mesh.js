// Rakieta modelarska — obraz (RocketKit, js/models/rocket/rocket-mesh.js): części w prawdziwych wymiarach z danych
// js/behaviors/rocket/parts.js. Układ: y wzdłuż osi, 0 — koniec korpusu, G.total — czubek głowicy.
//   rocketMaterials(G) → { nose, tube, fin, …, set({ mode, … }) } — materiały jednego projektu (wspólne odkształcenia w shaderze)
//   buildBody(G, M, body) → Group z częściami bryły (body: { ids, y0, y1, finPiece }); części mają name i userData.part
//   buildCanopy(G) → { group, update(sim) } — czasza, linki i guma łącząca
// Odkształcenia: ugięcie korpusu (uBend), zgnieciony koniec z fałdami (uCrush), skręcanie statecznika (uTwist).
// Tryby widoku: 0 wygląd, 1 naprężenia (tablica uSt wzdłuż korpusu), 2 temperatura (uTemp części).
import * as THREE from '../../../vendor/three/three.module.js';
import { noseR } from '../../behaviors/rocket/parts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), NS = 24;
const add = (g, geo, mat, name, part) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; if (part) m.userData.part = part; g.add(m); return m; };

const DEFORM = /* glsl */`
uniform vec4 uBend; uniform vec4 uCrush; uniform vec3 uTwist; attribute float aFin; varying float vRy; varying float vFin; varying float vCr;
vec3 deform(vec3 p) { vCr = 0.0;
  if (uCrush.x > 0.0) {   // zgniecenie: odcinek przy końcu skraca się i układa w fałdy
    float L = uCrush.x * 1.25 + 0.012, top = step(0.5, uCrush.y), e = top > 0.5 ? uCrush.w : uCrush.z, d = top > 0.5 ? e - p.y : p.y - e;
    if (d < 0.0) p.y += top > 0.5 ? -uCrush.x : uCrush.x;
    else if (d < L) { float t = 1.0 - d / L, n = max(2.0, floor(L / 0.021)); vCr = 1.0; float s = sin(t * n * 6.2832), an = atan(p.z, p.x); p.xz *= 1.0 + (0.14 * s + 0.10 * cos(an * 4.0 + floor(t * n + 0.25) * 3.1416) * (0.5 + 0.5 * s)) * smoothstep(0.0, 0.12, t); p.y += (top > 0.5 ? -1.0 : 1.0) * uCrush.x * t; }
  }
  float k = (p.y - uBend.w) / max(0.02, uBend.w); p.xz += uBend.xz * k * k * uBend.y; return p;
}`;
export function rocketMaterials(G) {
  const D = G.D, st = new THREE.DataTexture(new Float32Array(NS * 4), NS, 1, THREE.RGBAFormat, THREE.FloatType); st.magFilter = st.minFilter = THREE.LinearFilter;
  const U = { uBend: { value: new THREE.Vector4(0, 0, 0, G.total / 2) }, uCrush: { value: new THREE.Vector4(0, 1, 0, G.L) }, uTwist: { value: V(0, G.R, G.fin.s) }, uMode: { value: 0 }, uSt: { value: st }, uLen: { value: G.L } };
  const list = [];
  const patch = (m, part) => {
    const u = { ...U, uTemp: { value: 20 }, uFinU: { value: new THREE.Vector3() } }; m.userData.u = u; m.userData.part = part;
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + DEFORM).replace('#include <begin_vertex>', '#include <begin_vertex>\n vRy = position.y; vFin = aFin; transformed = deform(transformed);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uMode, uTemp, uLen; uniform sampler2D uSt; uniform vec3 uFinU; varying float vRy; varying float vFin; varying float vCr;
vec3 heatmap(float t) { t = clamp(t, 0.0, 1.0); vec3 a = mix(vec3(0.03, 0.09, 0.42), vec3(0.02, 0.42, 0.55), smoothstep(0.0, 0.25, t)); a = mix(a, vec3(0.08, 0.55, 0.12), smoothstep(0.2, 0.45, t)); a = mix(a, vec3(0.9, 0.62, 0.03), smoothstep(0.45, 0.72, t)); return mix(a, vec3(0.75, 0.02, 0.02), smoothstep(0.72, 1.0, t)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
 if (uMode > 0.5 && uMode < 1.5) { float s = ${part === 'fin' ? 'uFinU.x * (1.0 - 0.75 * vFin)' : part === 'tube' ? 'texture2D(uSt, vec2(clamp(vRy / uLen, 0.02, 0.98), 0.5)).r' : '0.0'}; diffuseColor.rgb = heatmap(s); }
 if (uMode > 1.5) { diffuseColor.rgb = heatmap((uTemp - 0.0) / 120.0); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if (vCr > 0.01) { vec3 fc = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = fc * sign(dot(fc, vViewPosition)); }');   // fałdy: normalna z prawdziwego kształtu
    }; m.customProgramCacheKey = () => 'rocket-' + part; list.push(m); return m;
  };
  const paint = (c, part) => patch(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c), roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.12, side: THREE.DoubleSide }), part);
  const plain = (c, r, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
  const M = { nose: paint(D.color, 'nose'), tube: paint(D.color2, 'tube'), band: paint(D.color, 'tube'), fin: paint(D.color, 'fin'), kraft: patch(plain('#b58d5d', 0.9), 'tube'), wood: plain('#d9bd8c', 0.8), casing: patch(plain('#c8a274', 0.85), 'motor'), label: patch(plain('#e9e2d0', 0.7), 'motor'), clay: plain('#8d8a84', 0.95), black: plain('#151515', 0.9), steel: plain('#aeb4b8', 0.3, { metalness: 1 }), ring: plain('#c9a56f', 0.85), cord: plain('#e8e2d2', 0.9) };
  M.u = U; M.list = list; M.set = ({ mode }) => { U.uMode.value = mode; };
  M.temps = (H) => { for (const m of list) { const p = m.userData.part; m.userData.u.uTemp.value = (p === 'nose' ? H.nose : p === 'fin' ? H.fin : p === 'motor' ? H.motor : H.tube) - 273.15; } };
  M.stress = (a, fin) => { for (let i = 0; i < NS; i++) st.image.data[i * 4] = a[i]; st.needsUpdate = true; M.fin.userData.u.uFinU.value.x = fin; };
  M.dispose = () => { for (const k in M) if (M[k] && M[k].isMaterial) M[k].dispose(); st.dispose(); }; return M;
}
const withFin = (g, f = 0) => { g.setAttribute('aFin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(f), 1)); return g; };
const lathe = (pts, seg = 56) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg); return withFin(g); };

export function noseGeometry(G, shoulder = true) {
  const pts = [], n = 36; if (shoulder) { const r = G.Ri - Math.max(0, G.D.fit) * 0.5e-3; pts.push([0, -G.sh], [r - 0.0008, -G.sh], [r, -G.sh + 0.0008], [r, -0.0001]); }
  pts.push([G.R, 0]); for (let i = 1; i <= n; i++) { const u = 1 - (1 - i / n) ** 1.6; pts.push([noseR(G.D.noseShape, u, G.R, G.Ln), u * G.Ln]); } return lathe(pts).translate(0, G.L, 0);
}
function tubeGeometry(G, y0, y1, r) { const n = Math.max(6, Math.round((y1 - y0) / 0.0022)), g = new THREE.CylinderGeometry(r, r, y1 - y0, 56, n, true); g.translate(0, (y0 + y1) / 2, 0); return withFin(g); }
// statecznik: płytka z obrobionymi krawędziami, w układzie: x od osi, y wzdłuż, z grubość; aFin — 0 nasada … 1 koniec
export function finGeometry(G) {
  const F = G.fin, nx = 10, ny = 18, h = F.t / 2, pos = [], fin = [], idx = [], edge = G.D.finEdge, rnd = edge === 'square' ? 0 : edge === 'round' ? h : 0;
  const thick = (u) => edge === 'airfoil' ? h * Math.max(0.05, 2.6 * (Math.sqrt(u) * 0.62 - 0.27 * u - 0.72 * u * u + 0.72 * u ** 3 - 0.35 * u ** 4) + 0.02) : edge === 'round' ? h * Math.sqrt(Math.max(0.03, 1 - Math.max(0, 1 - Math.min(u, 1 - u) * F.cr / rnd) ** 2)) : h;
  const us = Array.from({ length: ny + 1 }, (_, i) => { const t = i / ny; return edge === 'square' ? t : 0.5 - 0.5 * Math.cos(Math.PI * t); });
  for (const sg of [1, -1]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const v = i / nx, c = F.cr + (F.ct - F.cr) * v, le = F.y0 + F.cr - F.sw * v, u = us[j]; pos.push(G.R * 0.985 + F.s * v, le - c * u, sg * thick(u)); fin.push(v); }
  const id = (s, i, j) => (s * (nx + 1) + i) * (ny + 1) + j;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = id(0, i, j), b = id(0, i + 1, j), c = id(0, i, j + 1), d = id(0, i + 1, j + 1); idx.push(a, c, b, b, c, d); const e = id(1, i, j), f = id(1, i + 1, j), g = id(1, i, j + 1), k = id(1, i + 1, j + 1); idx.push(e, f, g, f, k, g); }
  // krawędzie: natarcia, spływu i końcówka — osobne wierzchołki (ostry brzeg)
  const strip = (A, B) => { const o = pos.length / 3; for (let i = 0; i < A.length; i++) for (const q of [A[i], B[i]]) { pos.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); fin.push(fin[q]); } for (let i = 0; i < A.length - 1; i++) { const a = o + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  const I = Array.from({ length: nx + 1 }, (_, i) => i), J = Array.from({ length: ny + 1 }, (_, j) => j);
  strip(I.map((i) => id(0, i, 0)), I.map((i) => id(1, i, 0))); strip(I.map((i) => id(1, i, ny)), I.map((i) => id(0, i, ny))); strip(J.map((j) => id(0, nx, j)), J.map((j) => id(1, nx, j))); strip(J.map((j) => id(1, 0, j)), J.map((j) => id(0, 0, j)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function motorGroup(G, M) {
  const g = new THREE.Group(), r = G.rm, L = G.Lm; g.name = 'motor';
  add(g, lathe([[r * 0.62, 0], [r, 0], [r, L], [r * 0.3, L], [0, L]], 40), M.casing, 'motorCasing', 'motor'); add(g, withFin(new THREE.CylinderGeometry(r * 1.004, r * 1.004, L * 0.62, 40, 1, true).translate(0, L * 0.5, 0)), M.label, 'motorLabel', 'motor').userData.doctorOk = ['openend', 'floating', 'zfight', 'seethrough'];
  add(g, lathe([[0, 0.012], [r * 0.2, 0.012], [r * 0.2, 0.007], [r * 0.62, 0]], 32), M.clay, 'nozzle', 'motor'); return g;
}
export function buildBody(G, M, b) {
  const g = new THREE.Group(), D = G.D, has = (id) => b.ids.has(id), whole = b.y1 > b.y0; g.name = 'rocketBody';
  if (whole) {
    add(g, tubeGeometry(G, b.y0, b.y1, G.R), M.tube, 'tube', 'tube'); const inner = tubeGeometry(G, b.y0, b.y1, G.Ri); add(g, inner, M.kraft, 'tubeInside', 'tube');
    for (const y of [b.y0, b.y1]) { const r = new THREE.RingGeometry(G.Ri, G.R, 56, 1).rotateX(y === b.y0 ? Math.PI / 2 : -Math.PI / 2).translate(0, y, 0); add(g, withFin(r), M.kraft, 'tubeEdge', 'tube').material.side = THREE.DoubleSide; }
    for (const [a, z] of [[0.60, 0.635], [0.65, 0.66], [0.90, 0.925]]) { const y0 = Math.max(b.y0, a * G.L), y1 = Math.min(b.y1, z * G.L); if (y1 - y0 > 0.002) add(g, tubeGeometry(G, y0, y1, G.R + 0.00016), M.band, 'band', 'tube').userData.doctorOk = ['openend', 'floating', 'zfight', 'seethrough']; }
    if (b.y0 < G.L * 0.45 && b.y1 > G.L * 0.45) { const l = new THREE.CylinderGeometry(0.0024, 0.0024, 0.05, 14, 1, true).translate(G.R + 0.0024, G.L * 0.45, 0); add(g, withFin(l), M.kraft, 'lug', 'tube').userData.doctorOk = ['openend', 'seethrough']; }
    if (has('mount')) {
      const r1 = G.rm + 0.0005, r2 = r1 + 0.00045, Lm = G.Lm; for (const y of [0.012, Lm - 0.006]) if (G.Ri - r2 > 0.0006) add(g, lathe([[r2, y - 0.002], [G.Ri * 0.999, y - 0.002], [G.Ri * 0.999, y + 0.002], [r2, y + 0.002], [r2, y - 0.002]], 40), M.ring, 'ring');
      add(g, lathe([[r1, -0.001], [r2, -0.001], [r2, Lm + 0.006], [r1, Lm + 0.006], [r1, -0.001]], 40), M.kraft, 'mountTube', 'tube');
      const hk = new THREE.BoxGeometry(0.0032, Lm + 0.009, 0.0006).translate(0, Lm / 2 - 0.003, r2 + 0.0004); add(g, hk, M.steel, 'hook'); add(g, new THREE.BoxGeometry(0.0032, 0.0006, 0.005).translate(0, -0.0075, r2 - 0.0018), M.steel, 'hookEnd');
    }
    if (has('motor')) { const m = motorGroup(G, M); m.position.y = -0.003; g.add(m); }
  }
  const fg = [...b.ids].some((i) => i.startsWith('fin')) ? finGeometry(G) : null;
  for (let i = 0; i < G.fin.n; i++) if (has('fin' + i)) { const p = new THREE.Group(); p.name = 'finPivot'; p.userData.fin = i; p.rotation.y = -i / G.fin.n * 2 * Math.PI; add(p, fg, M.fin, 'fin', 'fin');
    if (G.fin.wf > 0.0004 && whole) for (const s of [1, -1]) { const w = G.fin.wf, h = G.fin.t / 2, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(w, 0); sh.quadraticCurveTo(w * 0.28, w * 0.28, 0, w); sh.lineTo(0, 0); const f = new THREE.ExtrudeGeometry(sh, { depth: G.fin.cr * 0.96, bevelEnabled: false, curveSegments: 6 }); f.rotateX(-Math.PI / 2); if (s > 0) f.scale(1, 1, -1); f.translate(G.R * 0.985, G.fin.y0 + G.fin.cr * 0.02, s * h); if (s > 0) { const ix = f.index; if (ix) for (let q = 0; q < ix.count; q += 3) { const a = ix.getX(q); ix.setX(q, ix.getX(q + 1)); ix.setX(q + 1, a); } else { const P = f.attributes.position; for (let q = 0; q < P.count; q += 3) { const A = V().fromBufferAttribute(P, q), B = V().fromBufferAttribute(P, q + 1); P.setXYZ(q, B.x, B.y, B.z); P.setXYZ(q + 1, A.x, A.y, A.z); } f.computeVertexNormals(); } } add(p, withFin(f), M.fin, 'fillet', 'fin'); }
    g.add(p); }
  if (has('nose')) { add(g, noseGeometry(G), M.nose, 'nose', 'nose'); if (!whole || D.explode) { const e = new THREE.TorusGeometry(0.0022, 0.0006, 8, 20).translate(0, G.L - G.sh - 0.0024, 0); add(g, e, M.steel, 'eyelet'); } }
  return g;
}

/* ---------------- spadochron: czasza z klinów, linki, guma ---------------- */
export function buildCanopy(G) {
  const D = G.D, n = 6, sub = 4, rings = 9, seg = n * sub, geo = new THREE.BufferGeometry(), P = new Float32Array((rings + 1) * (seg + 1) * 3), C = new Float32Array(P.length), ix = [], a = new THREE.Color(D.color), b = new THREE.Color('#f4f1ea');
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const c = Math.floor(Math.min(seg - 1, j) / sub) % 2 ? a : b; C.set([c.r, c.g, c.b], (i * (seg + 1) + j) * 3); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const q = i * (seg + 1) + j; ix.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(ix);
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: D.chuteMat === 'nylon' ? 0.7 : 0.35, transparent: true, opacity: 0.93, emissive: a.clone().multiplyScalar(0.08) }), mesh = new THREE.Mesh(geo, mat); mesh.name = 'canopy'; mesh.castShadow = true; mesh.frustumCulled = false;
  const lg = new THREE.BufferGeometry(), LP = new Float32Array(n * 2 * 3); lg.setAttribute('position', new THREE.BufferAttribute(LP, 3)); const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xe9e4d8 })); lines.frustumCulled = false;
  const CN = 24, cg = new THREE.BufferGeometry(), CP = new Float32Array(CN * 3); cg.setAttribute('position', new THREE.BufferAttribute(CP, 3)); const cord = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: 0xf0ead8 })); cord.frustumCulled = false;
  const group = new THREE.Group(); group.name = 'chute'; group.add(mesh, lines, cord); const X = V(), Y = V(), Z = V(), T = V(), O = V(), W = V();
  return { group, update(S, time) {
    const K = S.chute; mesh.visible = lines.visible = !!K; const l = S.links.find((q) => q.kind === 'cord' && !q.dead); cord.visible = !!(l && l.pa);
    if (cord.visible) { const A = l.pa, B = l.pb, d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), sag = Math.sqrt(Math.max(0, l.L0 * l.L0 - d * d)) * 0.42; for (let i = 0; i < CN; i++) { const t = i / (CN - 1), k = 4 * t * (1 - t) * sag; CP.set([A[0] + (B[0] - A[0]) * t + k * 0.5 * Math.sin(t * 9 + time), Math.max(0.003, A[1] + (B[1] - A[1]) * t - k * 0.8), A[2] + (B[2] - A[2]) * t + k * 0.4], i * 3); } cg.attributes.position.needsUpdate = true; }
    if (!K) return; const o = K.torn ? 0.12 : K.melt < 0.5 ? 0.05 : K.open, R = K.d / Math.PI * (0.06 + 0.94 * Math.sqrt(o)) , H = K.d * 0.5 * (1 - 0.55 * o); Y.set(...K.n).normalize(); if (Math.abs(Y.y) > 0.99) X.set(1, 0, 0); else X.set(0, 1, 0).cross(Y).normalize(); Z.crossVectors(X, Y); O.set(...K.x);
    for (let i = 0; i <= rings; i++) { const u = i / rings, th = u * Math.PI / 2; for (let j = 0; j <= seg; j++) { const an = j / seg * 2 * Math.PI, bulge = 1 + 0.05 * o * Math.abs(Math.sin(an * n / 2)) * u - (1 - o) * 0.35 * Math.abs(Math.sin(an * 3 + u * 2)) * u, rr = R * Math.sin(th) * bulge * (1 + 0.03 * Math.sin(time * 9 + an * 2 + u * 3) * u), y = H * (Math.cos(th) - 0.15) + 0.015 * K.d * Math.sin(time * 11 + an * 3) * u * u; W.copy(O).addScaledVector(X, Math.cos(an) * rr).addScaledVector(Z, Math.sin(an) * rr).addScaledVector(Y, y); W.y = Math.max(0.006 + 0.004 * u, W.y); P.set([W.x, W.y, W.z], (i * (seg + 1) + j) * 3); } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); const p = S.point(K.body, K.y); T.set(...p); for (let k = 0; k < n; k++) { const q = (rings * (seg + 1) + k * sub) * 3; LP.set([P[q], P[q + 1], P[q + 2], T.x, T.y, T.z], k * 6); } lg.attributes.position.needsUpdate = true;
  }, dispose() { geo.dispose(); mat.dispose(); lg.dispose(); cg.dispose(); lines.material.dispose(); cord.material.dispose(); } };
}
