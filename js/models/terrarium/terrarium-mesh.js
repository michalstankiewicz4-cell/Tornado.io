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
import { PLANTS, crownR, dropRadius, rhoSat, HOLD, R_SLIDE, SLIDE_MASS, WORM, SNAIL } from '../../behaviors/terrarium/terrarium.js';
import { wormGeometry, wormMaterial, snailShell, snailBody, snailMaterials } from './fauna.js';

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
uniform sampler2D uMask; uniform vec4 uSlide[16]; uniform float uRS;
varying vec3 vP; varying vec3 vN; varying vec3 vW;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p) { float a = h21(p); return vec2(a, h21(p + a)); }
float filmAt(float y) {
  float s = clamp((uY1 - y) / max(1e-5, uY1 - uY0), 0.0, 0.9999) * 8.0 - 0.5; int i = int(clamp(floor(s), 0.0, 7.0)); int j = int(clamp(floor(s) + 1.0, 0.0, 7.0)); float f = clamp(s - floor(s), 0.0, 1.0);
  float a = 0.0, b = 0.0; for (int k = 0; k < 8; k++) { if (k == i) a = uFilm[k]; if (k == j) b = uFilm[k]; }
  return mix(a, b, f);
}
// soczewka kropli: ciemny brzeg, jaśniejszy środek, odblask; d — położenie względem środka w promieniach
void lens(vec2 d, float e, float sub, inout vec3 col, inout float a) {
  float q = dot(d, d), inside = 1.0 - smoothstep(1.0 - e, 1.0 + e, sqrt(q));
  if (inside <= 0.0) return;
  float z = sqrt(max(0.0, 1.0 - q)); vec3 n = normalize(vec3(d * 0.9, z));
  float spec = pow(max(0.0, dot(n, normalize(uLight))), 60.0), rim = smoothstep(0.6, 1.0, sqrt(q));
  float da = mix(0.06, 0.45, rim); vec3 dc = mix(vec3(0.7), vec3(0.2), rim) * da + vec3(spec) * 1.4;
  float sa = clamp(da + spec, 0.0, 1.0) * inside * sub;
  col = dc * inside * sub * uBright + col * (1.0 - sa); a = sa + a * (1.0 - sa);
}
void main() {
  vec2 uv; float film, mask = 1.0, L = 6.2831853 * uR;
  if (uDisc == 1) { uv = vP.xz; film = uFilm[0]; }
  else {
    float ang = atan(vP.z, vP.x); uv = vec2(ang * uR, vP.y); film = filmAt(vP.y); if (vP.y < uY0 || vP.y > uY1) discard;
    // ślad po spływającej kropli: kropelki odrastają od zera (maska z obrazu, 1 — bez śladu)
    mask = texture2D(uMask, vec2(ang / 6.2831853 + 0.5, (vP.y - uY0) / (uY1 - uY0))).r;
  }
  float rm = uK * film * mask;                // średni promień kropli [m]
  float a = 0.0; vec3 col = vec3(0.0);
  float fog = smoothstep(0.0005, 0.02, film) * (1.0 - 0.6 * smoothstep(0.0002, 0.0008, rm)) * (0.3 + 0.7 * mask);
  a = 0.12 * fog; col = vec3(0.8) * a * uBright;
  float px = max(1e-7, length(fwidth(uv)));
  // warstwy od największych kropel do najmniejszych: wokół dużej kropli (zebrała sąsiadki, łącząc się z nimi) małych nie ma
  float r = 0.00012 * pow(2.2, 4.0), clear = 0.0;
  for (int Ly = 4; Ly >= 0; Ly--) {
    float c = r * 2.4; vec2 g = uv / c, id = floor(g), f = fract(g);
    float pres = smoothstep(r * 0.45, r * 1.0, rm) * (1.0 - smoothstep(r * 3.0, r * 6.0, rm) * 0.85);
    float sub = 1.0 - smoothstep(0.8, 2.0, r / px);
    if (sub > 0.0) { float cov = pres * 0.5 * 3.1416 * 0.36 / 5.76 * sub * (1.0 - clear); col = vec3(0.8) * uBright * cov * 0.55 + col * (1.0 - cov * 0.55); a = cov * 0.55 + a * (1.0 - cov * 0.55); }
    float near = 0.0;
    if (sub < 1.0) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 cid = id + vec2(float(i), float(j)), h = h22(cid + float(Ly) * 17.0);
      if (h.x >= pres) continue;
      // promień rośnie z masą wody, aż do rozmiaru warstwy — potem pojawia się warstwa większa (krople się łączą)
      float rad = r * (0.5 + 0.5 * h.y) * clamp(rm / r, 0.55, 1.0) / c; vec2 cen = vec2(float(i), float(j)) + h22(cid + 3.1 + float(Ly) * 5.0);
      vec2 d = (f - cen) / rad; float dn = length(d);
      near = max(near, 1.0 - smoothstep(1.0, 1.5, dn));
      if (clear < 0.99) lens(d, px / (rad * c), (1.0 - sub) * (1.0 - clear), col, a);
    }
    clear = max(clear, near);
    r /= 2.2;
  }
  // spływające krople (u, y, promień, 1 — w ruchu): wydłużone w dół, przed nimi ciemniejszy brzeg
  if (uDisc == 0) for (int k = 0; k < 16; k++) {
    vec4 S = uSlide[k]; if (S.w < 0.5) continue;
    float du = mod(uv.x - S.x + 0.5 * L, L) - 0.5 * L, dy = uv.y - S.y;
    vec2 d = vec2(du / S.z, dy / (S.z * (dy > 0.0 ? 1.35 : 1.0)));
    lens(d, px / S.z, 1.0, col, a);
  }
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, a);
}`;
function dropMaterial(D, side, disc, mask) {
  return new THREE.ShaderMaterial({
    uniforms: { uFilm: { value: new Array(8).fill(0) }, uY0: { value: D.ys }, uY1: { value: D.yB }, uR: { value: D.R }, uDisc: { value: disc ? 1 : 0 },
      uK: { value: dropRadius(1) }, uLight: { value: new THREE.Vector3(-0.4, 0.6, 0.7) }, uBright: { value: 1 },
      uMask: { value: mask }, uSlide: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uRS: { value: R_SLIDE } },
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
// ściana słoika (właściciel, 2026-12-22: „roślina opiera się o brzeg słoika, obliczeniami, nie sztucznie, ale i nie w pełni
// fizycznie”): łańcuch odcinków o stałej długości od nasady — odcinek, który wszedłby w szkło, ślizga się po ściance
// (składowa w stronę szkła usunięta), następne zaczynają od nowego położenia w swoim pierwotnym kierunku, więc liść
// układa się wzdłuż szkła; listki (wierzchołki blaszki) za ścianą — rzutowane na ściankę. wall: { r(y), yMax }
function inWall(p, wall) { if (!wall) return p; const r = Math.hypot(p.x, p.z), R = wall.r(p.y); if (r > R) { p.x *= R / r; p.z *= R / r; } if (p.y > wall.yMax) p.y = wall.yMax; return p; }
function chain(pts, wall) {
  if (!wall) return pts;
  const out = [pts[0].clone()], d = new THREE.Vector3(), n = new THREE.Vector3();
  for (let k = 1; k < pts.length; k++) {
    d.subVectors(pts[k], pts[k - 1]); const L = d.length();
    let p = out[k - 1].clone().add(d);
    if (Math.hypot(p.x, p.z) > wall.r(p.y) || p.y > wall.yMax) {
      n.set(p.x, 0, p.z).normalize(); const t = d.clone().addScaledVector(n, -Math.max(0, d.dot(n)));
      if (p.y > wall.yMax && t.y > 0) t.y = 0;
      if (t.lengthSq() < 1e-14) t.set(0, -1, 0);
      p = out[k - 1].clone().addScaledVector(t.normalize(), L);
      inWall(p, wall);
    }
    out.push(p);
  }
  return out;
}
function ellipse(B, o, ax0, sd0, a, b, col, cup = 0.25, n = 10, uvMap = null, wall = null) {
  // listek sztywny: gdy wchodzi w szkło, obraca się wokół nasady tak, by leżał wzdłuż ścianki (oś bez składowej w stronę
  // szkła); dopiero resztę (nasada tuż przy szkle) rzutuje się na ściankę
  let ax = ax0.clone(), sd = sd0.clone();
  const pts = (ax, sd, nr) => { const out = []; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); out.push(o.clone().addScaledVector(ax, a + a * x).addScaledVector(sd, b * y).addScaledVector(nr, cup * b * y * y)); } return out; };
  let nr = new THREE.Vector3().crossVectors(ax, sd).normalize(), ring = pts(ax, sd, nr);
  if (wall && ring.some((p) => Math.hypot(p.x, p.z) > wall.r(p.y) || p.y > wall.yMax)) {
    // pod zakrętką (strop) — też bez składowej w górę; listek kładzie się płasko pod stropem
    const rn = new THREE.Vector3(o.x, 0, o.z).normalize(), top = ring.some((p) => p.y > wall.yMax), side = ring.some((p) => Math.hypot(p.x, p.z) > wall.r(p.y));
    if (side) ax.addScaledVector(rn, -Math.max(0, ax.dot(rn)));
    if (top) ax.y = Math.min(0, ax.y);
    if (ax.lengthSq() < 1e-10) ax.crossVectors(UP, rn); ax.normalize();
    if (top) sd.y = 0;
    sd.addScaledVector(ax, -sd.dot(ax)); if (sd.lengthSq() < 1e-10) sd.crossVectors(ax, top ? UP : rn); sd.normalize();
    nr = new THREE.Vector3().crossVectors(ax, sd).normalize(); ring = pts(ax, sd, nr);
    // nasada tuż przy szkle albo pod stropem: cały listek przesunięty o tyle, ile wystaje (bez zgniatania kształtu)
    let dy = 0, dr = 0; for (const p of ring) { dy = Math.max(dy, p.y - wall.yMax); dr = Math.max(dr, Math.hypot(p.x, p.z) - wall.r(p.y)); }
    if (dy > 0 || dr > 0) { const sh = new THREE.Vector3(0, -Math.max(0, dy), 0).addScaledVector(rn, -Math.max(0, dr)); o = o.clone().add(sh); ring = ring.map((p) => p.add(sh)); }
  }
  const c0 = B.v(inWall(o.clone().addScaledVector(ax, a).addScaledVector(nr, -cup * b * 0.2), wall), nr, col, uvMap ? uvMap(0.5, 0.5) : [0.5, 0.5]);
  const idx = ring.map((p, k) => { const t = k / n * Math.PI * 2; return B.v(inWall(p, wall), nr, col, uvMap ? uvMap(0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t)) : [0, 0]); });
  for (let k = 0; k < n; k++) B.I.push(c0, idx[k], idx[k + 1]);
}
function tint(base, health, age = 0) {   // health 0…1 (1 — zdrowa), age 0…1 (stare liście żółkną)
  const y = [0.55, 0.5, 0.12], br = [0.3, 0.2, 0.08], h = clamp(health, 0, 1), k = clamp(age * 0.35 + Math.max(0, 0.4 - h) * 1.5, 0, 1);
  const c = base.map((v, i) => v + (y[i] - v) * k); return h < 0.15 ? c.map((v, i) => v + (br[i] - v) * (0.15 - h) / 0.15) : c;
}
const UP = new THREE.Vector3(0, 1, 0);
// zanokcica skalna: rozeta liści — ogonek i oś czarnobrązowe, listki okrągłe parami; liczba liści z powierzchni liści
// w symulacji (pole listków jednego liścia liczone z tego samego wzoru, którym jest rysowany)
function fernGeometry(p, health, wall) {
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
    const seg = 16; let pts = [pos.clone()];
    for (let k = 1; k <= seg; k++) { const s = k / seg, th = at(s), d = Lf / seg; pos = pos.clone().add(new THREE.Vector3(h0 * Math.cos(th) * d, Math.sin(th) * d, h1 * Math.cos(th) * d)); pts.push(pos); }
    pts = chain(pts, wall);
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
        ellipse(Bf, a, out.clone().addScaledVector(UP, 0.15).normalize(), sd, rp, rp * 0.75, col, 0.3, 8, null, wall);
      }
    }
  }
  return { geo: Bf.geo(), n, L };
}
// fitonia: kilka pędów płożących się i wzniesionych, liście naprzeciwległe, pary skrzyżowane (co 90°); liczba liści
// z powierzchni liści; długość liścia rośnie z wielkością rośliny (pierwiastek trzeciego stopnia z masy)
export function fittoniaGeometry(p, health, wall) {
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
      const next = chain([pos, pos.clone().addScaledVector(dir, node)], wall)[1];
      // łodyżka
      const side = new THREE.Vector3().crossVectors(dir, UP).normalize(), nrm = new THREE.Vector3().crossVectors(side, dir).normalize(), w = 0.0008;
      // UV łodyżki w tej samej skali co liście (liść ell ↔ 1): skrawek tekstury przy brzegu blaszki
      const kU = 1 / ell, v0 = (k * node * kU) % 0.8, v1 = v0 + node * kU;
      const i0 = Bf.v(pos.clone().addScaledVector(side, -w), nrm, stemC, [0.02, v0]), i1 = Bf.v(pos.clone().addScaledVector(side, w), nrm, stemC, [0.02 + 2 * w * kU, v0]), i2 = Bf.v(next.clone().addScaledVector(side, -w), nrm, stemC, [0.02, v1]), i3 = Bf.v(next.clone().addScaledVector(side, w), nrm, stemC, [0.02 + 2 * w * kU, v1]);
      Bf.I.push(i0, i1, i2, i1, i3, i2);
      const age = 1 - k / perStem, col = tint([1, 1, 1], health, age * 0.6);
      const rot = (k % 2) * Math.PI / 2;
      for (const sg of [-1, 1]) {
        if (placed >= nLeaf) break;
        const out = side.clone().applyAxisAngle(dir, rot).multiplyScalar(sg).addScaledVector(UP, 0.2).normalize(), sd = new THREE.Vector3().crossVectors(out, UP).normalize();
        if (sd.lengthSq() < 1e-6) sd.copy(dir);
        const sz = ell * (0.55 + 0.45 * age);
        ellipse(Bf, next, out, sd, sz / 2, sz * 0.65 / 2, col, 0.2, 12, (u, v) => [u, v], wall);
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
  // ściana ziemi przy szkle: tam, gdzie dżdżownica przylega do szkła, ziemi nie widać (otwór w kształcie ciała — punkty
// osi u = kąt·R, y i promień; 0 — przerwa między osobnikami)
  const soilSideMat = soilMat.clone(), wormPts = Array.from({ length: 96 }, () => new THREE.Vector3());
  soilSideMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWorm = { value: wormPts }; sh.uniforms.uRi = { value: Ri };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uWorm[96]; uniform float uRi; uniform mat4 uInv;')
      .replace('void main() {', `void main() {
  { vec3 lp = (uInv * vec4(vWp, 1.0)).xyz; vec2 q = vec2(atan(lp.z, lp.x) * uRi, lp.y); float L = 6.2831853 * uRi;
    for (int i = 0; i < 95; i++) { vec3 a = uWorm[i], b = uWorm[i + 1]; if (a.z <= 0.0 || b.z <= 0.0) continue;
      vec2 ab = b.xy - a.xy, aq = q - a.xy; aq.x = mod(aq.x + 0.5 * L, L) - 0.5 * L;
      float t = clamp(dot(aq, ab) / max(1e-12, dot(ab, ab)), 0.0, 1.0); if (length(aq - ab * t) < mix(a.z, b.z, t)) discard; } }`);
    sh.uniforms.uInv = { value: invGroup };
  };
  const invGroup = new THREE.Matrix4();
  const soilSide = new THREE.Mesh(new THREE.CylinderGeometry(Ri, Ri, soilH, 72, 1, true), soilSideMat); soilSide.position.y = D.yc + 0.0006 + soilH / 2; soilSide.receiveShadow = true;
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
  const wall = {
    r: (y) => { const yw = y + D.ys; const R = yw < D.yB ? D.R : yw < D.yN ? D.R + (D.Rn - D.R) * (0.5 - 0.5 * Math.cos(Math.PI * (yw - D.yB) / (D.yN - D.yB))) : D.Rn; return R - 0.0012; },
    yMax: D.yTop - 0.003 - D.ys,
  };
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
  // maska śladów spływających kropel (kąt × wysokość): 1 — kropelki w pełni, 0 — świeżo zebrane; odrasta z szybkością
  // skraplania (masa HOLD przy pełnym rozmiarze); spływające krople: do 16 naraz, ruch ok. 5 mm/s w czasie ekranu
  // (założenie — w czasie symulacji przy przyspieszeniu byłoby niewidoczne)
  const MW_ = 256, MH_ = 64, maskF = new Float32Array(MW_ * MH_).fill(1), maskB = new Uint8Array(MW_ * MH_).fill(255);
  const maskTex = new THREE.DataTexture(maskB, MW_, MH_, THREE.RedFormat, THREE.UnsignedByteType); maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.wrapS = THREE.RepeatWrapping; maskTex.needsUpdate = true;
  const slides = [], slideAcc = new Float64Array(8), slidePrev = Float64Array.from(T.slideB || new Float64Array(8)), m1 = SLIDE_MASS();
  const dropCyl = new THREE.CylinderGeometry(D.R - 0.00012, D.R - 0.00012, D.yB - D.ys, 96, 1, true); dropCyl.translate(0, (D.yB + D.ys) / 2, 0);
  const dropBack = new THREE.Mesh(dropCyl, dropMaterial(D, THREE.BackSide, false, maskTex)), dropFront = new THREE.Mesh(dropCyl, dropMaterial(D, THREE.FrontSide, false, maskTex));
  dropBack.renderOrder = 11; dropFront.renderOrder = 13; dropBack.userData.doctorOk = dropFront.userData.doctorOk = OK; dropBack.name = 'dropsBack'; dropFront.name = 'dropsFront';
  const dropLid = new THREE.Mesh(new THREE.CircleGeometry(D.Rn, 48), dropMaterial(D, THREE.DoubleSide, true, maskTex)); dropLid.rotation.x = Math.PI / 2; dropLid.position.y = D.yTop - 0.0012; dropLid.renderOrder = 13; dropLid.userData.doctorOk = OK; dropLid.name = 'dropsLid';
  group.add(dropBack, dropFront, dropLid);
  A.push(glass);

  // dżdżownice i ślimaki (js/models/terrarium/fauna.js)
  const fauna = new THREE.Group(); fauna.name = 'fauna'; group.add(fauna);
  const wMat = wormMaterial(), worms = new Map(), snails = new Map();
  const wormShape = (a, i) => {   // oś ciała: przy szkle, w górnej warstwie ziemi (gatunek przypowierzchniowy)
    const s3 = Math.cbrt(a.m / WORM.adult), L = 0.065 * s3, rw = 0.0016 * s3, Rw = D.R - 0.0002 - rw;
    const depthMax = Math.max(0.004, D.ys - D.yc - 0.004), pts = [], hole = [];
    for (let k = 0; k <= 15; k++) {
      const q = a.dist - L * k / 15, u = a.a0 * Rw + a.dir * q;
      const y = D.ys - Math.min(depthMax, 0.005 + 0.007 * (0.5 + 0.5 * Math.sin(q * 45 + (a.seed % 100)))) + 0.0012 * Math.sin(q * 160);
      const ang = u / Rw; pts.push(new THREE.Vector3(Math.cos(ang) * Rw, y, Math.sin(ang) * Rw)); hole.push([ang * Ri, y, rw * 0.85]);
    }
    return { pts, hole, rw, i };
  };
  const snailPose = (a) => { const Rp = Ri * 0.55, th = a.a0 + a.dir * a.dist / Rp; return { x: Math.cos(th) * Rp, z: Math.sin(th) * Rp, head: th + a.dir * Math.PI / 2 }; };
  function updateFauna(Tn) {
    const holes = [];
    Tn.worms.forEach((a, i) => {
      let e = worms.get(a);
      if (!a.alive) { if (e) { fauna.remove(e.mesh); e.mesh.geometry.dispose(); worms.delete(a); } return; }
      const sh = wormShape(a, i), adult = a.m >= WORM.mature;
      const geo = wormGeometry(sh.pts, sh.rw, { adult, seed: a.seed, out: (p) => new THREE.Vector3(p.x, 0, p.z).normalize() });
      if (!e) { e = { mesh: new THREE.Mesh(geo, wMat) }; e.mesh.name = 'worm'; e.mesh.castShadow = true; e.mesh.userData.doctorOk = ['clash']; fauna.add(e.mesh); worms.set(a, e); }
      else { e.mesh.geometry.dispose(); e.mesh.geometry = geo; }
      if (holes.length) holes.push([0, 0, 0]);
      holes.push(...sh.hole);
    });
    for (let k = 0; k < wormPts.length; k++) { const h = holes[k]; if (h) wormPts[k].set(h[0], h[1], h[2]); else wormPts[k].set(0, 0, 0); }
    Tn.snails.forEach((a) => {
      let e = snails.get(a);
      const W = 0.022 * Math.cbrt(Math.max(a.mMax, 1e-6) / SNAIL.tissue);   // muszla rośnie z masą ciała; po śmierci zostaje
      if (!e) {
        const M = snailMaterials(a.body), shell = new THREE.Mesh(snailShell(W, { colour: a.colour, bands: a.bands, lip: a.lip }), M.shell); shell.castShadow = true;
        const bodyG = snailBody(W), body = new THREE.Group(), foot = new THREE.Mesh(bodyG.userData.parts.foot, M.body); foot.castShadow = true; body.add(foot);
        for (const t of bodyG.userData.parts.tent) { body.add(new THREE.Mesh(t.geo, M.body)); if (t.eye) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03 * W, 10, 8), M.eye); eye.position.copy(t.tip); body.add(eye); } }
        const root = new THREE.Group(); root.name = 'snail'; root.add(body, shell); fauna.add(root);
        e = { root, body, shell, W, L: bodyG.userData.L, Hh: bodyG.userData.Hh }; snails.set(a, e);
      }
      const P = snailPose(a), active = a.alive && a.state === 'active';
      e.root.position.set(P.x, D.ys, P.z); e.root.rotation.set(0, -P.head, 0);
      e.body.visible = active;
      // muszla: otwór (kierunek końca rurki) do przodu i w dół, na nodze; schowany — otworem w dół, na ziemi
      const ap = e.shell.geometry.userData.aperture.dir, want = active ? new THREE.Vector3(1, -0.55, 0).normalize() : new THREE.Vector3(0.25, -1, 0).normalize();
      e.shell.quaternion.setFromUnitVectors(ap, want); e.shell.position.set(0, 0, 0); e.shell.updateMatrix();
      const bb = new THREE.Box3().setFromBufferAttribute(e.shell.geometry.attributes.position).applyMatrix4(e.shell.matrix);
      // w ruchu noga wychodzi z otworu muszli: muszla leży nisko na nodze (najniższy punkt — brzeg otworu — na 0,25 wysokości
      // nogi), przesunięta do tyłu tak, by otwór był nad środkiem nogi
      e.shell.position.set(active ? -0.18 * e.W - (bb.min.x + bb.max.x) / 2 : -(bb.min.x + bb.max.x) / 2, (active ? e.Hh * 0.25 : 0.0005) - bb.min.y, -(bb.min.z + bb.max.z) / 2);
    });
  }
  const cnt = { moss: 0, fern: 0, fittonia: 0, litter: 0, mold: 0, springtails: 0, isopods: 0 };
  function update(Tn = T, tSec = Tn.t) {
    const st = Tn, theta = st.Wsoil / 1000 / st.Vsoil, wet = clamp(theta / st.S.fc, 0, 1.4);
    // podłoże: mokre ciemnieje (do ok. 55 % jasności suchego)
    soilMat.color.setScalar(1.25 - 0.55 * clamp(wet, 0, 1)); soilSideMat.color.copy(soilMat.color);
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
        const g = p.kind === 'fern' ? fernGeometry(p, health, wall) : fittoniaGeometry(p, health, wall);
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
    placeLid(); updateFauna(st);
    moss.instanceMatrix.needsUpdate = true;
  }
  update(T, T.t);
  return {
    group, dims: D, update, counts: () => ({ ...cnt }),
    // co klatkę: spływające krople (czas ekranu) i odrastanie kropelek w śladach (czas symulacji)
    tick(real, Tn = T) {
      group.updateMatrixWorld(); invGroup.copy(group.matrixWorld).invert();
      const Hs = D.yB - D.ys;
      for (let b = 0; b < 8; b++) {
        const d = (Tn.slideB[b] - slidePrev[b]) / m1; slidePrev[b] = Tn.slideB[b]; slideAcc[b] = Math.min(3, slideAcc[b] + Math.max(0, d));
        while (slideAcc[b] >= 1 && slides.length < 16) { slideAcc[b] -= 1; slides.push({ u: Math.random() * 2 * Math.PI * D.R, y: D.yB - (b + 0.5) / 8 * Hs, r: R_SLIDE * (0.9 + 0.2 * Math.random()) }); }
      }
      // odrastanie: masa skroplin na m² w czasie / masa przy pełnych kroplach
      const simDt = Tn.t - (this._t ?? Tn.t); this._t = Tn.t;
      const rate = Math.max(0, (Tn.flux.glass || 0) / (2 * Math.PI * D.R * D.J.H)), inc = simDt > 0 ? simDt * rate / HOLD : 0;
      let dirty = false;
      if (inc > 0) for (let i = 0; i < maskF.length; i++) if (maskF[i] < 1) { maskF[i] = Math.min(1, maskF[i] + inc); dirty = true; }
      for (const sd of slides) {
        const y0 = sd.y; sd.y -= 0.005 * real;
        // zebrane po drodze: pas szerokości kropli od starego do nowego położenia
        const L = 2 * Math.PI * D.R, cx = (((sd.u / L) + 0.5) % 1) * MW_, half = sd.r / L * MW_ * 1.2;
        const ya = Math.floor((sd.y - D.ys) / Hs * MH_), yb = Math.ceil((y0 + sd.r - D.ys) / Hs * MH_);
        for (let yy = Math.max(0, ya); yy <= Math.min(MH_ - 1, yb); yy++) for (let xx = Math.floor(cx - half); xx <= Math.ceil(cx + half); xx++) { const k = yy * MW_ + ((xx % MW_) + MW_) % MW_; maskF[k] = 0; }
        dirty = true;
      }
      for (let i = slides.length - 1; i >= 0; i--) if (slides[i].y < D.ys - slides[i].r) slides.splice(i, 1);
      if (dirty) { for (let i = 0; i < maskF.length; i++) maskB[i] = maskF[i] * 255; maskTex.needsUpdate = true; }
      for (const m of [dropBack, dropFront]) { const u = m.material.uniforms.uSlide.value; for (let k = 0; k < 16; k++) { const sd = slides[k]; if (sd) u[k].set(sd.u, sd.y, sd.r, 1); else u[k].set(0, 0, 0, 0); } }
    },
    setLight(dir, bright) { for (const m of [dropBack, dropFront, dropLid]) { m.material.uniforms.uLight.value.copy(dir); m.material.uniforms.uBright.value = bright; } },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && !Array.isArray(o.material) && o.material !== glassMat('clear', THREE.BackSide) && o.material !== glassMat('clear', THREE.FrontSide)) { if (o.material.map && o.material.map !== FIT_TEX) o.material.map.dispose(); o.material.dispose(); } }); },
  };
}
