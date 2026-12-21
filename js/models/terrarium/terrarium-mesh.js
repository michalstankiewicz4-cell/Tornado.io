// Terrarium w słoiku — obraz stanu symulacji (js/behaviors/terrarium/terrarium.js). Właściciel, 2026-12-21.
// Słoik ze szkła (obrót przekroju ścianki: dno, walec, bark, szyjka z gwintem), zakrętka z blachy, warstwy: keramzyt
// (kulki 8–16 mm przy szkle) z wodą w drenażu, węgiel drzewny, separator (włóknina), podłoże; kamienie RockKit; mech
// (poduszki), zanokcica skalna (Asplenium trichomanes — pierzaste liście z okrągłymi listkami), fitonia (liście
// naprzeciwległe z białymi nerwami), opadłe liście, pleśń, skoczogonki, równonogi; skropliny na szkle i pod zakrętką
// (krople w shaderze — promień z masy wody na m², jak w symulacji).
// Ilość widoczna wynika z symulacji: liczba liści paproci i fitonii z powierzchni liści (masa · udział liści / LMA),
// pokrycie mchem z jego masy, liczba skoczogonków i równonogów z populacji, krople z masy skroplin w pasie szkła.
// createTerrariumMesh(T) → { group, update(T, tSec), dims, dispose() }; układ: środek dna słoika w (0, 0, 0), metry.
import * as THREE from '../../../vendor/three/three.module.js';
import { glassMat } from '../chem/glassware.js';
import { makeRock } from '../rocks/rockkit.js';
import { PLANTS, crownR, dropRadius, rhoSat } from '../../behaviors/terrarium/terrarium.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const OK = ['clash', 'seethrough', 'zfight'];

/* ---------------- wymiary słoika ---------------- */
// wnętrze z symulacji (R, H, Rn, Hn, t); dno grubsze (ok. 2 t), bark w górnych 15 % części walcowej
export function jarDims(T) {
  const J = T.J, y0 = 2 * J.t, yB = y0 + J.H * 0.85, yN = y0 + J.H, yTop = yN + J.Hn;
  const yd = y0 + T.drain, yc = yd + T.char, ys = yc + T.soilH;
  return { J, y0, yB, yN, yTop, yd, yc, ys, R: J.R, Rn: J.Rn, t: J.t, lidH: J.Hn * 0.85, lidR: J.Rn + J.t + 0.0018 };
}

/* ---------------- szkło ---------------- */
function jarGeometry(D) {
  const { R, Rn, t, y0, yB, yN, yTop } = D, pts = [];
  const arc = (cx, cy, r, a0, a1, n) => { for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; pts.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a))); } };
  const shoulder = (r0, r1, ya, yb, n = 10) => { for (let k = 1; k < n; k++) { const s = k / n, e = 0.5 - 0.5 * Math.cos(Math.PI * s); pts.push(new THREE.Vector2(r0 + (r1 - r0) * e, ya + (yb - ya) * s)); } };
  // na zewnątrz: od osi po dnie, zaokrąglenie, ścianka, bark, szyjka, krawędź
  pts.push(new THREE.Vector2(0, 0)); arc(R + t - 0.005, 0.005, 0.005, -Math.PI / 2, 0, 6);
  pts.push(new THREE.Vector2(R + t, yB)); shoulder(R + t, Rn + t, yB, yN); pts.push(new THREE.Vector2(Rn + t, yN));
  pts.push(new THREE.Vector2(Rn + t, yTop - t / 2)); arc(Rn + t / 2, yTop - t / 2, t / 2, 0, Math.PI, 6);
  // wewnątrz: w dół
  pts.push(new THREE.Vector2(Rn, yN)); shoulder(Rn, R, yN, yB); pts.push(new THREE.Vector2(R, yB));
  pts.push(new THREE.Vector2(R, y0 + 0.004)); arc(R - 0.004, y0 + 0.004, 0.004, 0, -Math.PI / 2, 6); pts.push(new THREE.Vector2(0, y0));
  const g = new THREE.LatheGeometry(pts, 96); g.computeVertexNormals(); return g;
}
function glassPair(geo, g, ro = [10, 14]) {
  const b = new THREE.Mesh(geo, glassMat('clear', THREE.BackSide)), f = new THREE.Mesh(geo, glassMat('clear', THREE.FrontSide));
  b.renderOrder = ro[0]; f.renderOrder = ro[1]; b.userData.doctorOk = f.userData.doctorOk = OK; g.add(b, f); return [b, f];
}
// gwint na szyjce: zwój szkła (dwa obroty, skok 4 mm)
class Helix extends THREE.Curve { constructor(r, y0, pitch, turns) { super(); Object.assign(this, { r, y0, pitch, turns }); } getPoint(s, out = new THREE.Vector3()) { const a = s * this.turns * Math.PI * 2; return out.set(this.r * Math.cos(a), this.y0 + this.pitch * this.turns * s, this.r * Math.sin(a)); } }

/* ---------------- skropliny: krople w shaderze ---------------- */
// Warstwy kropel o promieniach r_i = 0,12 mm · 2,2^i (komórki 2,4 r_i): kropla w komórce, gdy średni promień przy
// danej masie wody (dropRadius) dochodzi do r_i; drobna mgiełka, gdy masa jest mała. Kropla to soczewka: ciemny brzeg,
// jaśniejszy środek, odblask. Pasy szkła od góry (0) do dołu (nb − 1), wartości z symulacji (kg/m²).
const DROP_VERT = `varying vec3 vP; varying vec3 vN; varying vec3 vW;
void main() { vP = position; vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const DROP_FRAG = `uniform float uFilm[8]; uniform float uY0; uniform float uY1; uniform float uR; uniform int uDisc; uniform float uK; uniform vec3 uLight; uniform float uBright;
varying vec3 vP; varying vec3 vN; varying vec3 vW;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p) { float a = h21(p); return vec2(a, h21(p + a)); }
float filmAt(float y) {
  float s = clamp((uY1 - y) / max(1e-5, uY1 - uY0), 0.0, 0.9999) * 8.0 - 0.5; int i = int(clamp(floor(s), 0.0, 7.0)); int j = int(clamp(floor(s) + 1.0, 0.0, 7.0)); float f = clamp(s - floor(s), 0.0, 1.0);
  float a = 0.0, b = 0.0; for (int k = 0; k < 8; k++) { if (k == i) a = uFilm[k]; if (k == j) b = uFilm[k]; }
  return mix(a, b, f);
}
void main() {
  vec2 uv; float film;
  if (uDisc == 1) { uv = vP.xz; film = uFilm[0]; }
  else { uv = vec2(atan(vP.z, vP.x) * uR, vP.y); film = filmAt(vP.y); if (vP.y < uY0 || vP.y > uY1) discard; }
  float rm = uK * film;                       // średni promień kropli [m]
  float a = 0.0; vec3 col = vec3(0.0);
  float fog = smoothstep(0.0005, 0.02, film) * (1.0 - 0.6 * smoothstep(0.0002, 0.0008, rm));
  a = 0.12 * fog; col = vec3(0.8) * a * uBright;
  float r = 0.00012, px = max(1e-7, length(fwidth(uv)));
  for (int L = 0; L < 5; L++) {
    float c = r * 2.4; vec2 g = uv / c, id = floor(g), f = fract(g);
    float pres = smoothstep(r * 0.45, r * 1.0, rm) * (1.0 - smoothstep(r * 3.0, r * 6.0, rm) * 0.85);
    float sub = 1.0 - smoothstep(0.8, 2.0, r / px);   // kropla mniejsza niż ok. 1,5 piksela — tylko średnie pokrycie
    if (sub > 0.0) { float cov = pres * 0.5 * 3.1416 * 0.6 * 0.6 / (2.4 * 2.4) * sub; col = vec3(0.8) * uBright * cov * 0.55 + col * (1.0 - cov * 0.55); a = cov * 0.55 + a * (1.0 - cov * 0.55); }
    // kropla w każdej komórce (z prawdopodobieństwem pres) w dowolnym miejscu komórki — szukanie w sąsiednich komórkach,
    // żeby środki nie układały się w siatkę
    if (sub < 1.0) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 cid = id + vec2(float(i), float(j)), h = h22(cid + float(L) * 17.0);
      if (h.x >= pres) continue;
      float rad = r * (0.5 + 0.5 * h.y) / c; vec2 cen = vec2(float(i), float(j)) + h22(cid + 3.1 + float(L) * 5.0);
      vec2 d = (f - cen) / rad; float q = dot(d, d), e = px / (rad * c);
      float inside = 1.0 - smoothstep(1.0 - e, 1.0 + e, sqrt(q));
      if (inside > 0.0) {
        float z = sqrt(max(0.0, 1.0 - q)); vec3 n = normalize(vec3(d * 0.9, z));
        float spec = pow(max(0.0, dot(n, normalize(uLight))), 60.0);
        float rim = smoothstep(0.6, 1.0, sqrt(q));
        float da = mix(0.06, 0.45, rim); vec3 dc = mix(vec3(0.7), vec3(0.2), rim) * da + vec3(spec) * 1.4;
        float sa = clamp(da + spec, 0.0, 1.0) * inside * (1.0 - sub);
        col = dc * inside * (1.0 - sub) * uBright + col * (1.0 - sa); a = sa + a * (1.0 - sa);
      }
    }
    r *= 2.2;
  }
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, a);
}`;
function dropMaterial(D, side, disc) {
  return new THREE.ShaderMaterial({
    uniforms: { uFilm: { value: new Array(8).fill(0) }, uY0: { value: D.ys }, uY1: { value: D.yB }, uR: { value: D.R }, uDisc: { value: disc ? 1 : 0 },
      uK: { value: dropRadius(1) }, uLight: { value: new THREE.Vector3(-0.4, 0.6, 0.7) }, uBright: { value: 1 } },
    vertexShader: DROP_VERT, fragmentShader: DROP_FRAG, transparent: true, depthWrite: false, side,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}

/* ---------------- tekstury ---------------- */
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const hex = (rgb, k = 1) => `rgb(${rgb.map((v) => Math.round(255 * clamp(Math.pow(v * k, 1 / 2.2), 0, 1))).join(',')})`;
// podłoże: ziarna torfu i włókna kokosu, perlit — białe grudki (torf), jasne włókna (kokos), drobne grudki (ziemia)
function soilTex(kind, color, seed) {
  const r = rng(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = hex(color); g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { const v = 0.6 + r() * 0.8; g.fillStyle = hex(color, v); const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); }
    if (kind !== 'garden') for (let k = 0; k < (kind === 'coir' ? 260 : 90); k++) { g.strokeStyle = hex(color, 1.3 + r() * 0.6); g.lineWidth = 0.6 + r(); g.beginPath(); const x = r() * w, y = r() * h, a = r() * 6.28, L = 6 + r() * 18; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * L * 0.5, y + Math.sin(a + 0.6) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    if (kind === 'peat') for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(235,232,222,${0.7 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 1.2 + r() * 2.2, 0, 6.28); g.fill(); }
  });
}
// liść fitonii: zielona blaszka z siecią białych nerwów (Fittonia albivenis — „białonerwa”); u, v ∈ [0, 1], nerw główny v = 0,5
let FIT_TEX = null;
function fittoniaTex() {
  if (FIT_TEX) return FIT_TEX;
  const r = rng(7);
  FIT_TEX = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2f5a2a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(236,240,228,0.95)'; g.lineCap = 'round';
    g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) { const x = k / 7 * w; g.lineWidth = 2; g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 18, h / 2 + s * h * 0.2, x + 34, h / 2 + s * h * 0.48); g.stroke(); }
    g.lineWidth = 0.9;
    for (let k = 0; k < 140; k++) { const x = r() * w, y = r() * h, a = r() * 6.28, L = 6 + r() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  });
  FIT_TEX.wrapS = FIT_TEX.wrapT = THREE.ClampToEdgeWrapping;
  return FIT_TEX;
}

/* ---------------- rośliny: siatki z masy ---------------- */
// bufor trójkątów z barwą
function Buf() { const P = [], N = [], C = [], U = [], I = []; return { P, N, C, U, I, v(p, n, c, u = [0, 0]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(c[0], c[1], c[2]); U.push(u[0], u[1]); return P.length / 3 - 1; }, geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; } }; }
// listek-elipsa w płaszczyźnie (o, kierunek osi ax, w poprzek sd), półosie a (wzdłuż) i b, wygięty (cup) w stronę normalnej
function ellipse(B, o, ax, sd, a, b, col, cup = 0.25, n = 10, uvMap = null) {
  const nr = new THREE.Vector3().crossVectors(ax, sd).normalize(), c0 = B.v(o.clone().addScaledVector(ax, a).addScaledVector(nr, -cup * b * 0.2), nr, col, uvMap ? uvMap(0.5, 0.5) : [0.5, 0.5]);
  const ring = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n * Math.PI * 2, x = Math.cos(t), y = Math.sin(t);
    const p = o.clone().addScaledVector(ax, a + a * x).addScaledVector(sd, b * y).addScaledVector(nr, cup * b * y * y);
    ring.push(B.v(p, nr, col, uvMap ? uvMap(0.5 + 0.5 * x, 0.5 + 0.5 * y) : [0, 0]));
  }
  for (let k = 0; k < n; k++) B.I.push(c0, ring[k], ring[k + 1]);
}
function tint(base, health, age = 0) {   // health 0…1 (1 — zdrowa), age 0…1 (stare liście żółkną)
  const y = [0.55, 0.5, 0.12], br = [0.3, 0.2, 0.08], h = clamp(health, 0, 1), k = clamp(age * 0.35 + Math.max(0, 0.4 - h) * 1.5, 0, 1);
  const c = base.map((v, i) => v + (y[i] - v) * k); return h < 0.15 ? c.map((v, i) => v + (br[i] - v) * (0.15 - h) / 0.15) : c;
}
const UP = new THREE.Vector3(0, 1, 0);
// zanokcica skalna: rozeta liści — ogonek i oś czarnobrązowe, listki okrągłe parami; liczba liści z powierzchni liści
// w symulacji (pole listków jednego liścia liczone z tego samego wzoru, którym jest rysowany)
function fernGeometry(p, health) {
  const P = PLANTS.fern, r = rng(p.seed), Bf = Buf();
  const L = Math.max(0.015, crownR(p) * 1.6), m = 18, rp0 = L / m * 0.62;
  let frondA = 0; for (let i = 0; i < m; i++) { const rp = rp0 * (1 - 0.6 * i / m); frondA += 2 * Math.PI * rp * rp * 0.75; }
  const la = P.fLeaf * p.B / P.LMA, n = clamp(Math.round(la / frondA), 3, 40);
  const stem = [0.12, 0.07, 0.05];
  for (let f = 0; f < n; f++) {
    const az = (f / n) * Math.PI * 2 * 2.618 + r() * 0.4, el = (f < n * 0.2 ? 0.25 : 0.55) + r() * 0.7, Lf = L * (0.65 + 0.35 * r()), droop = 1.4 + r() * 0.8;
    const age = f < n * 0.2 ? 1 - f / (n * 0.2) : 0;   // pierwsze w kolejności — najstarsze, zewnętrzne (najniżej)
    const h0 = Math.cos(az), h1 = Math.sin(az);
    const at = (s) => { const th = el - droop * s * s * 0.5; return th; };
    let pos = new THREE.Vector3(p.x, 0, p.z), prev = pos.clone();
    const seg = 16, pts = [pos.clone()];
    for (let k = 1; k <= seg; k++) { const s = k / seg, th = at(s), d = Lf / seg; pos = pos.clone().add(new THREE.Vector3(h0 * Math.cos(th) * d, Math.sin(th) * d, h1 * Math.cos(th) * d)); pts.push(pos); }
    // oś liścia: wąska wstęga (0,6 mm)
    const side = new THREE.Vector3(-h1, 0, h0);
    for (let k = 0; k < seg; k++) {
      const a = pts[k], b = pts[k + 1], w = 0.0004 * (1 - 0.6 * k / seg), nrm = new THREE.Vector3().subVectors(b, a).cross(side).normalize();
      const i0 = Bf.v(a.clone().addScaledVector(side, -w), nrm, stem), i1 = Bf.v(a.clone().addScaledVector(side, w), nrm, stem), i2 = Bf.v(b.clone().addScaledVector(side, -w), nrm, stem), i3 = Bf.v(b.clone().addScaledVector(side, w), nrm, stem);
      Bf.I.push(i0, i1, i2, i1, i3, i2);
    }
    void prev;
    // listki: pary od 1/5 długości (ogonek bez listków), okrągłe, mniejsze ku szczytowi
    const col = tint([0.06, 0.26, 0.04], health, age);
    for (let i = 0; i < m; i++) {
      const s = 0.2 + 0.78 * i / m, k = Math.min(seg - 1, Math.floor(s * seg)), a = pts[k].clone().lerp(pts[k + 1], s * seg - k), dir = new THREE.Vector3().subVectors(pts[k + 1], pts[k]).normalize();
      const rp = rp0 * (1 - 0.6 * i / m) * (Lf / L);
      for (const sg of [-1, 1]) {
        const out = side.clone().multiplyScalar(sg).addScaledVector(dir, 0.25).normalize(), sd = new THREE.Vector3().crossVectors(UP, out).normalize();
        if (sd.lengthSq() < 1e-6) sd.copy(dir);
        ellipse(Bf, a, out.clone().addScaledVector(UP, 0.15).normalize(), sd, rp, rp * 0.75, col, 0.3, 8);
      }
    }
  }
  return { geo: Bf.geo(), n, L };
}
// fitonia: kilka pędów płożących się i wzniesionych, liście naprzeciwległe, pary skrzyżowane (co 90°); liczba liści
// z powierzchni liści; długość liścia rośnie z wielkością rośliny (pierwiastek trzeciego stopnia z masy)
function fittoniaGeometry(p, health) {
  const P = PLANTS.fittonia, r = rng(p.seed), Bf = Buf();
  const ell = clamp(0.02 * Math.cbrt(p.B / 1e-3), 0.008, 0.035), leafA = Math.PI * (ell / 2) * (0.65 * ell / 2);
  const la = P.fLeaf * p.B / P.LMA, nLeaf = clamp(Math.round(la / leafA), 2, 120);
  const nStem = clamp(Math.round(Math.sqrt(nLeaf / 2)), 1, 8), perStem = Math.ceil(nLeaf / 2 / nStem);
  const stemC = [0.25, 0.3, 0.12];
  let placed = 0;
  for (let s = 0; s < nStem; s++) {
    const az = s / nStem * Math.PI * 2 + r() * 0.6, rise = 0.12 + r() * 0.45, dir = new THREE.Vector3(Math.cos(az) * Math.cos(rise), Math.sin(rise), Math.sin(az) * Math.cos(rise));
    const node = ell * 0.42; let pos = new THREE.Vector3(p.x, 0.001, p.z);
    for (let k = 0; k < perStem && placed < nLeaf; k++) {
      const next = pos.clone().addScaledVector(dir, node);
      // łodyżka
      const side = new THREE.Vector3().crossVectors(dir, UP).normalize(), nrm = new THREE.Vector3().crossVectors(side, dir).normalize(), w = 0.0008;
      const i0 = Bf.v(pos.clone().addScaledVector(side, -w), nrm, stemC), i1 = Bf.v(pos.clone().addScaledVector(side, w), nrm, stemC), i2 = Bf.v(next.clone().addScaledVector(side, -w), nrm, stemC), i3 = Bf.v(next.clone().addScaledVector(side, w), nrm, stemC);
      Bf.I.push(i0, i1, i2, i1, i3, i2);
      const age = 1 - k / perStem, col = tint([1, 1, 1], health, age * 0.6);
      const rot = (k % 2) * Math.PI / 2;
      for (const sg of [-1, 1]) {
        if (placed >= nLeaf) break;
        const out = side.clone().applyAxisAngle(dir, rot).multiplyScalar(sg).addScaledVector(UP, 0.2).normalize(), sd = new THREE.Vector3().crossVectors(out, UP).normalize();
        if (sd.lengthSq() < 1e-6) sd.copy(dir);
        const sz = ell * (0.55 + 0.45 * age);
        ellipse(Bf, next, out, sd, sz / 2, sz * 0.65 / 2, col, 0.2, 12, (u, v) => [u, v]);
        placed++;
      }
      pos = next; dir.addScaledVector(UP, 0.06).normalize();
    }
  }
  return { geo: Bf.geo(), n: placed, L: ell };
}

/* ---------------- drobne obiekty (instancje) ---------------- */
function inst(geo, mat, n, name) { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.name = name; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m; }
const _o = new THREE.Object3D();

/* ---------------- całość ---------------- */
export function createTerrariumMesh(T) {
  const D = jarDims(T), group = new THREE.Group(); group.name = 'terrarium';
  const r = rng((T.o.seed ?? 1) * 977 + 5), A = [];
  const Ri = D.R - 0.0003;   // warstwy tuż przy szkle
  // szkło i gwint
  const glass = glassPair(jarGeometry(D), group);
  const thread = new THREE.TubeGeometry(new Helix(D.Rn + D.t + 0.0006, D.yN + D.J.Hn * 0.25, 0.004, 2), 160, 0.0007, 6);
  glassPair(thread, group);
  // zakrętka: blacha 0,25 mm lakierowana, wierzch lekko wypukły, bok radełkowany (żłobki co ok. 2 mm)
  const lid = new THREE.Group(); lid.name = 'lid';
  {
    const lm = new THREE.MeshStandardMaterial({ color: 0xc9a54a, metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide });   // blacha — cienka, widać obie strony
    const nK = Math.round(2 * Math.PI * D.lidR / 0.002), side = new THREE.CylinderGeometry(D.lidR, D.lidR, D.lidH, nK * 2, 1, true), sp = side.attributes.position;
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.004 * Math.cos(a * nK); sp.setX(i, x * k); sp.setZ(i, z * k); }
    side.computeVertexNormals();
    const sm = new THREE.Mesh(side, lm); sm.position.y = D.lidH / 2;
    const topPts = []; for (let k = 0; k <= 12; k++) { const s = k / 12; topPts.push(new THREE.Vector2(D.lidR * s, D.lidH + 0.0012 * (1 - s * s))); }
    topPts.push(new THREE.Vector2(D.lidR, D.lidH));
    const top = new THREE.Mesh(new THREE.LatheGeometry(topPts.reverse(), 64), lm);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(D.lidR - 0.0003, 64), new THREE.MeshStandardMaterial({ color: 0xe8e4da, metalness: 0.1, roughness: 0.6, side: THREE.DoubleSide }));   // uszczelka (plastizol)
    inner.rotation.x = Math.PI / 2; inner.position.y = D.lidH - 0.0004;
    lid.add(sm, top, inner);
    lid.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  group.add(lid);
  const lidOn = () => T.o.lid !== 'open';
  const placeLid = () => {
    lid.userData.doctorOk = lidOn() ? undefined : ['floating'];   // zdjęta leży na stole obok słoika
    if (lidOn()) { lid.position.set(0, D.yTop - D.lidH + 0.0008, 0); lid.rotation.set(0, 0, 0); }
    else { lid.position.set(D.R + 0.07, D.lidH + 0.0012, 0.03); lid.rotation.set(Math.PI, 0, 0); lid.position.y = D.lidH + 0.0012; }
  };
  placeLid();

  // keramzyt: kulki 8–16 mm przy szkle, rdzeń jako walec
  const leca = new THREE.MeshStandardMaterial({ color: 0x8a5436, roughness: 0.95 });
  const core = (y0, y1, mat, name) => { if (y1 - y0 < 1e-4) return null; const m = new THREE.Mesh(new THREE.CylinderGeometry(Ri - 0.004, Ri - 0.004, y1 - y0, 48), mat); m.position.y = (y0 + y1) / 2; m.name = name; m.receiveShadow = true; group.add(m); return m; };
  if (T.drain > 0.004) {
    core(D.y0, D.yd - 0.002, new THREE.MeshStandardMaterial({ color: 0x4a2c1c, roughness: 1 }), 'drainCore');
    const balls = [];
    for (let y = D.y0 + 0.005; y < D.yd - 0.002; y += 0.0085) {
      const n = Math.floor(2 * Math.PI * Ri / 0.0105), ph = r() * 6.28;
      for (let k = 0; k < n; k++) { const rad = 0.004 + r() * 0.0018, a = ph + k / n * Math.PI * 2 + (r() - 0.5) * 0.08; balls.push([Math.cos(a) * (Ri - rad), Math.min(y + (r() - 0.5) * 0.002, D.yd - rad), Math.sin(a) * (Ri - rad), rad]); }
    }
    const bm = inst(new THREE.IcosahedronGeometry(1, 2), leca, balls.length, 'leca');
    balls.forEach((b, i) => { _o.position.set(b[0], b[1], b[2]); _o.scale.set(b[3], b[3] * 0.92, b[3]); _o.rotation.set(r() * 6, r() * 6, 0); _o.updateMatrix(); bm.setMatrixAt(i, _o.matrix); });
    bm.count = balls.length; group.add(bm);
  }
  // woda w drenażu: poziom z objętości wody i porów żwiru (40 %, jak w symulacji)
  const water = new THREE.Mesh(new THREE.CylinderGeometry(Ri - 0.0002, Ri - 0.0002, 1, 64), new THREE.MeshPhysicalMaterial({ color: 0x6b7d6a, roughness: 0.05, transparent: true, opacity: 0.45, depthWrite: false }));
  water.renderOrder = 12; water.userData.doctorOk = OK; water.name = 'drainWater'; group.add(water);
  // węgiel drzewny
  if (T.char > 0.001) {
    core(D.yd, D.yc, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }), 'charcoal');
    const n = Math.floor(2 * Math.PI * Ri / 0.006), cm = inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: 0.7, metalness: 0.1 }), n, 'charcoalBits');
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, s = Math.min(0.003, T.char * 0.5); _o.position.set(Math.cos(a) * (Ri - s), (D.yd + D.yc) / 2, Math.sin(a) * (Ri - s)); _o.scale.set(s * (1 + r()), s, s * (0.8 + r() * 0.6)); _o.rotation.set(r() * 6, r() * 6, r() * 6); _o.updateMatrix(); cm.setMatrixAt(k, _o.matrix); }
    cm.count = n; group.add(cm);
  }
  // separator: włóknina 0,6 mm
  if (T.o.separator !== false) { const s = new THREE.Mesh(new THREE.CylinderGeometry(Ri, Ri, 0.0006, 64), new THREE.MeshStandardMaterial({ color: 0xd8d3c6, roughness: 1 })); s.position.y = D.yc + 0.0003; s.name = 'separator'; group.add(s); }
  // podłoże: walec z powierzchnią lekko pofalowaną (±1,5 mm), barwa ciemnieje z wilgotnością
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex(T.o.soil || 'peat', T.S.color, (T.o.seed ?? 1) + 11), roughness: 0.95 });
  const soilH = D.ys - D.yc - 0.0006;
  const soilSide = new THREE.Mesh(new THREE.CylinderGeometry(Ri, Ri, soilH, 72, 1, true), soilMat); soilSide.position.y = D.yc + 0.0006 + soilH / 2; soilSide.receiveShadow = true;
  soilSide.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * soilH / 0.03 : v * 2 * Math.PI * Ri / 0.03; }); soilSide.geometry.attributes.uv.needsUpdate = true;
  const soilTop = new THREE.Mesh(new THREE.CircleGeometry(Ri, 72, 0, Math.PI * 2), soilMat); soilTop.rotation.x = -Math.PI / 2; soilTop.position.y = D.ys; soilTop.receiveShadow = true;
  {
    const g = soilTop.geometry, sp = g.attributes.position, uv = g.attributes.uv, rr = rng((T.o.seed ?? 1) + 3), ph = [rr() * 6, rr() * 6, rr() * 6];
    // więcej podziałów: siatka z okręgu ma tylko obwód — zastępujemy płaską siatką polarną
    const nr = 14, na = 72, P = [], U = [], I = [];
    for (let i = 0; i <= nr; i++) for (let k = 0; k <= na; k++) {
      const rad = Ri * i / nr, a = k / na * Math.PI * 2, x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      const h = (i === nr ? 0 : 1) * 0.0012 * (Math.sin(x * 90 + ph[0]) * Math.cos(y * 70 + ph[1]) + 0.5 * Math.sin((x + y) * 160 + ph[2]));
      P.push(x, y, h); U.push(x / 0.03, y / 0.03);
    }
    for (let i = 0; i < nr; i++) for (let k = 0; k < na; k++) { const a = i * (na + 1) + k, b = a + na + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    void sp; void uv;
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ng.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); ng.setIndex(I); ng.computeVertexNormals();
    g.dispose(); soilTop.geometry = ng;
  }
  group.add(soilSide, soilTop);
  // kamienie
  for (const k of T.rocks) { const rk = makeRock({ kind: 'granite', shape: 'pebble', size: k.s * 1.6, seed: k.seed, moss: 0.15, lichen: 0, detail: 0.8 }); rk.mesh.position.set(k.x, D.ys + rk.size[1] * 0.25, k.z); rk.mesh.rotation.y = (k.seed % 628) / 100; group.add(rk.mesh); }

  // mech: poduszki rozłożone po ziemi (równomiernie z ziarna, poza kamieniami i środkami roślin); pokrycie = masa /
  // (pole dna · masa na m² · 0,6) — tak jak w symulacji na starcie
  const mossP = [];
  {
    const tries = 3000, minD = 0.0075;
    for (let k = 0; k < tries && mossP.length < 900; k++) {
      const rad = Math.sqrt(r()) * (Ri - 0.004), a = r() * 6.283, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      if (T.rocks.some((q) => Math.hypot(q.x - x, q.z - z) < q.s * 0.9)) continue;
      if (mossP.some((q) => Math.hypot(q[0] - x, q[1] - z) < minD)) continue;
      mossP.push([x, z, 0.0045 + r() * 0.003, r()]);
    }
    // kolejność: od miejsc posadzenia (kępy) — wzrost pokrycia dokłada sąsiednie poduszki
    const cx = (r() - 0.5) * D.R, cz = (r() - 0.5) * D.R; mossP.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) * (0.6 + 0.8 * a[3]) - Math.hypot(b[0] - cx, b[1] - cz) * (0.6 + 0.8 * b[3]));
  }
  const mossGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, rr = rng(5); for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 + 0.12 * (rr() - 0.5); p.setXYZ(i, p.getX(i) * k, y < 0 ? y * 0.15 : y * 0.45 * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
  const moss = inst(mossGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), mossP.length, 'moss');
  mossP.forEach((m, i) => { _o.position.set(m[0], D.ys + 0.0005, m[1]); _o.scale.set(m[2], m[2], m[2]); _o.rotation.set(0, m[3] * 6.28, 0); _o.updateMatrix(); moss.setMatrixAt(i, _o.matrix); moss.setColorAt(i, new THREE.Color(1, 1, 1)); });
  group.add(moss);
  const discA = Math.PI * Ri * Ri, cushionA = mossP.reduce((s, m) => s + Math.PI * m[2] * m[2], 0) / Math.max(1, mossP.length);
  // rośliny naczyniowe: przebudowa siatki, gdy masa zmieni się o ponad 4 %
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  const fitMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: fittoniaTex(), roughness: 0.55, side: THREE.DoubleSide });
  const plantMesh = new Map();
  const plants = new THREE.Group(); plants.position.y = D.ys; group.add(plants);
  // opadłe liście, pleśń, skoczogonki, równonogi
  const litter = inst(new THREE.CircleGeometry(1, 7), new THREE.MeshStandardMaterial({ color: 0x5a3f22, roughness: 0.9, side: THREE.DoubleSide }), 300, 'litter');
  const litP = Array.from({ length: 300 }, () => { const rad = Math.sqrt(r()) * (Ri - 0.004), a = r() * 6.283; return [Math.cos(a) * rad, Math.sin(a) * rad, 0.002 + r() * 0.002, r() * 6.28, (r() - 0.5) * 0.5]; });
  litP.forEach((l, i) => { _o.position.set(l[0], D.ys + 0.0012, l[1]); _o.rotation.set(-Math.PI / 2 + l[4], 0, l[3]); _o.scale.set(l[2], l[2] * 0.6, 1); _o.updateMatrix(); litter.setMatrixAt(i, _o.matrix); });
  group.add(litter);
  const mold = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false }), 120, 'mold');
  mold.renderOrder = 12; mold.userData.doctorOk = OK; group.add(mold);
  const spring = inst(new THREE.CapsuleGeometry(0.00035, 0.0009, 2, 6), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.5 }), 400, 'springtails'); group.add(spring);
  const isoGeo = (() => { const g = new THREE.SphereGeometry(1, 12, 8), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = Math.max(-0.1, p.getY(i)); p.setY(i, y); const seg = 0.5 + 0.5 * Math.cos(x * 22); c.push(0.28 + 0.06 * seg, 0.28 + 0.06 * seg, 0.3 + 0.06 * seg); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })();
  const iso = inst(isoGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), 30, 'isopods'); group.add(iso);
  // skropliny
  const dropCyl = new THREE.CylinderGeometry(D.R - 0.00012, D.R - 0.00012, D.yB - D.ys, 96, 1, true); dropCyl.translate(0, (D.yB + D.ys) / 2, 0);
  const dropBack = new THREE.Mesh(dropCyl, dropMaterial(D, THREE.BackSide, false)), dropFront = new THREE.Mesh(dropCyl, dropMaterial(D, THREE.FrontSide, false));
  dropBack.renderOrder = 11; dropFront.renderOrder = 13; dropBack.userData.doctorOk = dropFront.userData.doctorOk = OK; dropBack.name = 'dropsBack'; dropFront.name = 'dropsFront';
  const dropLid = new THREE.Mesh(new THREE.CircleGeometry(D.Rn, 48), dropMaterial(D, THREE.DoubleSide, true)); dropLid.rotation.x = Math.PI / 2; dropLid.position.y = D.yTop - 0.0012; dropLid.renderOrder = 13; dropLid.userData.doctorOk = OK; dropLid.name = 'dropsLid';
  group.add(dropBack, dropFront, dropLid);
  A.push(glass);

  const cnt = { moss: 0, fern: 0, fittonia: 0, litter: 0, mold: 0, springtails: 0, isopods: 0 };
  function update(Tn = T, tSec = Tn.t) {
    const st = Tn, theta = st.Wsoil / 1000 / st.Vsoil, wet = clamp(theta / st.S.fc, 0, 1.4);
    // podłoże: mokre ciemnieje (do ok. 55 % jasności suchego)
    soilMat.color.setScalar(1.25 - 0.55 * clamp(wet, 0, 1));
    // woda w drenażu
    const poolMax = st.Vdrain * 0.4 * 1000, hp = poolMax > 0 ? (st.drain - 0.002) * clamp(st.Wpool / poolMax, 0, 1) : 0;
    water.visible = hp > 0.0005; if (water.visible) { water.scale.y = hp; water.position.y = D.y0 + hp / 2; }
    // mech: pokrycie z masy, barwa z wilgotności (sucha — oliwkowobrązowa)
    const mp = st.plants.find((p) => p.kind === 'moss'), RH = st.rhoV / rhoSat(st.Ts);
    const cover = mp && mp.alive ? clamp(mp.B / (discA * PLANTS.moss.areaMass * 0.6), 0, 1) : 0;
    cnt.moss = Math.min(mossP.length, Math.round(cover * discA / cushionA)); moss.count = cnt.moss;
    const wM = clamp((RH - 0.6) / 0.3, 0, 1), cw = new THREE.Color(0.16, 0.36, 0.07), cd = new THREE.Color(0.38, 0.36, 0.16);
    for (let i = 0; i < cnt.moss; i++) { const c = cd.clone().lerp(cw, wM).multiplyScalar(0.8 + 0.4 * mossP[i][3]); moss.setColorAt(i, c); }
    if (moss.instanceColor) moss.instanceColor.needsUpdate = true;
    // paproć i fitonia
    for (const p of st.plants) {
      if (p.kind === 'moss') continue;
      let e = plantMesh.get(p);
      const health = p.alive ? clamp(0.5 + ((p.gross || 0) - (p.resp || 0)) / Math.max(1e-12, (p.gross || 0) + (p.resp || 0) + 1e-12) * 0.5, 0, 1) : 0;
      if (!p.alive) { if (e) { plants.remove(e.mesh); e.mesh.geometry.dispose(); plantMesh.delete(p); } continue; }
      if (!e || Math.abs(p.B - e.B) / e.B > 0.04 || Math.abs(health - e.h) > 0.2) {
        const g = p.kind === 'fern' ? fernGeometry(p, health) : fittoniaGeometry(p, health);
        if (e) { e.mesh.geometry.dispose(); e.mesh.geometry = g.geo; } else { const m = new THREE.Mesh(g.geo, p.kind === 'fern' ? leafMat : fitMat); m.castShadow = true; m.receiveShadow = true; m.name = p.kind; m.userData.doctorOk = ['seethrough', 'clash']; plants.add(m); e = { mesh: m }; plantMesh.set(p, e); }
        e.B = p.B; e.h = health; e.n = g.n;
      }
    }
    cnt.fern = 0; cnt.fittonia = 0; for (const [p, e] of plantMesh) cnt[p.kind] += e.n;
    // opadłe liście: kawałek ok. 3 mg suchej masy
    cnt.litter = Math.min(300, Math.round(st.litter / 3e-6)); litter.count = cnt.litter;
    // pleśń: kolonia widoczna od ok. 0,5 mg, promień rośnie z masą
    const nMold = Math.min(120, Math.floor(st.mold / 5e-7)); cnt.mold = nMold;
    if (nMold !== mold.count) {
      const rr = rng(91);
      for (let i = 0; i < nMold; i++) { const l = litP[(i * 7) % litP.length], s = 0.0015 + 0.003 * rr(); _o.position.set(l[0] + (rr() - 0.5) * 0.004, D.ys + 0.001, l[1] + (rr() - 0.5) * 0.004); _o.scale.set(s, s * 0.35, s); _o.rotation.set(0, 0, 0); _o.updateMatrix(); mold.setMatrixAt(i, _o.matrix); }
      mold.count = nMold; mold.instanceMatrix.needsUpdate = true;
    }
    // skoczogonki: skaczą — miejsca losowane z czasu (co ok. minutę inne), część przy szkle
    const nS = Math.min(400, Math.round(st.springtails)); cnt.springtails = Math.round(st.springtails);
    const rs = rng(Math.floor(tSec / 60) + 17);
    for (let i = 0; i < nS; i++) { const wall = rs() < 0.4, rad = wall ? Ri - 0.001 : Math.sqrt(rs()) * (Ri - 0.003), a = rs() * 6.283; _o.position.set(Math.cos(a) * rad, D.ys + 0.0012, Math.sin(a) * rad); _o.rotation.set(Math.PI / 2, 0, rs() * 6.28); _o.scale.set(1, 1, 1); _o.updateMatrix(); spring.setMatrixAt(i, _o.matrix); }
    spring.count = nS; spring.instanceMatrix.needsUpdate = true;
    // równonogi: wędrują powoli po okręgach (położenie z czasu)
    const nI = Math.min(30, Math.round(st.isopods)); cnt.isopods = nI;
    for (let i = 0; i < nI; i++) { const ri = rng(i * 31 + 7), rad = (0.25 + 0.6 * ri()) * (Ri - 0.006), w = (ri() < 0.5 ? -1 : 1) * (0.0004 + 0.0004 * ri()), a = ri() * 6.28 + w * tSec * 0.05; _o.position.set(Math.cos(a) * rad, D.ys + 0.001, Math.sin(a) * rad); _o.rotation.set(0, -a - Math.sign(w) * Math.PI / 2, 0); _o.scale.set(0.0042, 0.002, 0.0024); _o.updateMatrix(); iso.setMatrixAt(i, _o.matrix); }
    iso.count = nI; iso.instanceMatrix.needsUpdate = true;
    // skropliny
    for (const m of [dropBack, dropFront]) { const u = m.material.uniforms.uFilm.value; for (let b = 0; b < 8; b++) u[b] = st.film[b] || 0; }
    dropLid.material.uniforms.uFilm.value[0] = lidOn() ? st.lidFilm : 0; dropLid.visible = lidOn();
    placeLid();
    moss.instanceMatrix.needsUpdate = true;
  }
  update(T, T.t);
  return {
    group, dims: D, update, counts: () => ({ ...cnt }),
    setLight(dir, bright) { for (const m of [dropBack, dropFront, dropLid]) { m.material.uniforms.uLight.value.copy(dir); m.material.uniforms.uBright.value = bright; } },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && !Array.isArray(o.material) && o.material !== glassMat('clear', THREE.BackSide) && o.material !== glassMat('clear', THREE.FrontSide)) { if (o.material.map && o.material.map !== FIT_TEX) o.material.map.dispose(); o.material.dispose(); } }); },
  };
}
