// Rzut kostką (laboratorium losowości, docs/labs/randomness.md): kostka, także ze ściętymi bokami, jako bryła sztywna z własnym środkiem
// ciężkości i bezwładnością, powietrze (opór, hamowanie obrotu, siła Magnusa) i stół (odbicie, tarcie Coulomba). Bez Three.js i bez
// losowania: ten sam rzut zawsze kończy się tak samo, a cały przypadek siedzi w niedokładności ręki (hand()). Rzut jest skrajnie czuły —
// błąd liczenia działa jak drżąca ręka, dlatego lot liczy metoda Rungego–Kutty 4. rzędu, a chwila zderzenia jest wyznaczana
// dokładnie. Metry, kilogramy, sekundy; stół to y = 0, rzut leci w +x.
import { faces, massOf, vertices, inv3 } from './solid.js';
export const G = 9.81, DT = 1 / 1000, DTC = 1 / 8000, TMAX = 8;   // krok lotu i krok w styku
export const DIE = { a: 0.016, r: 0.0012, rho: 1180 };   // bok 16 mm, zaokrąglenie krawędzi 1,2 mm, akryl
export const AIR = { vacuum: { rho: 0, name: ['Próżnia', 'Vacuum'] }, air: { rho: 1.204, name: ['Powietrze', 'Air'] }, sf6: { rho: 6.17, name: ['SF₆, gaz 5× gęstszy', 'SF₆, a gas 5× denser'] } };
// tarcie i odbicie plastiku o stół: założenia (rząd wielkości z tablic), do zmiany suwakami
export const TABLES = { felt: { mu: 0.55, e: 0.30, name: ['Zamsz', 'Suede'] }, wood: { mu: 0.35, e: 0.50, name: ['Drewno', 'Wood'] }, glass: { mu: 0.20, e: 0.65, name: ['Szkło', 'Glass'] }, rubber: { mu: 0.85, e: 0.55, name: ['Guma', 'Rubber'] }, ice: { mu: 0.04, e: 0.45, name: ['Lód', 'Ice'] } };
const CD = 1.05, CT = 0.1, CL = 0.5, HAND = 0.1, RAD = Math.PI / 180;   // opór sześcianu; hamowanie obrotu i siła Magnusa — założenia; droga ręki 10 cm — założenie
/** ścianki: liczba oczek → kierunek na zewnątrz w układzie kostki (naprzeciwległe dają razem 7) */
export const FACE = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] };
const SIDE = { 1: [1, 0, 0], 6: [1, 0, 0], 2: [1, 0, 0], 5: [1, 0, 0], 3: [0, 0, 1], 4: [0, 0, 1] };   // kierunek 0° pochylenia ścięcia
export const NOCUT = '0,0,0;0,0,0;0,0,0;0,0,0;0,0,0;0,0,0';
/** zapis ścięć: dla boków 1…6 „głębokość mm, kąt °, kierunek °” → [[mm, °, °] × 6] albo null */
export function parseCuts(t) { const c = String(t).split(';').map((q) => q.split(',').map(Number)); return c.length === 6 && c.every((q) => q.length === 3 && q.every(Number.isFinite) && q[0] >= 0 && q[0] <= 8 && Math.abs(q[1]) <= 60 && q[2] >= 0 && q[2] <= 360) ? c : null; }
const cache = new Map();
/** kostka ze ścięciami: ściany, masa, środek ciężkości (od środka sześcianu), bezwładność, punkty styku; null, gdy ścięto za dużo */
export function dieShape(cuts = NOCUT) {
  if (cache.has(cuts)) return cache.get(cuts); const h = DIE.a / 2, P = Object.entries(FACE).map(([k, n]) => ({ n, d: h, id: +k })), C = parseCuts(cuts) || parseCuts(NOCUT);
  C.forEach(([mm, ang, dir], i) => { if (!(mm > 0)) return; const f = i + 1, n = FACE[f], s = SIDE[f], t = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]], ca = Math.cos(ang * RAD), sa = Math.sin(ang * RAD), cd = Math.cos(dir * RAD), sd = Math.sin(dir * RAD), m = [0, 1, 2].map((k) => n[k] * ca + (s[k] * cd + t[k] * sd) * sa); P.push({ n: m, d: h * (Math.abs(m[0]) + Math.abs(m[1]) + Math.abs(m[2])) - mm / 1000, id: 10 + f }); });
  const F = faces(P), I = F && faces(P.map((p) => ({ ...p, d: p.d - DIE.r }))); let o = null;
  if (F && I) { const q = massOf(F), m = q.V * DIE.rho; if (m > 0.0006) { const V = vertices(I).map((v) => [v[0] - q.c[0], v[1] - q.c[1], v[2] - q.c[2]]); o = { cuts, faces: F, inner: I, c: q.c, m, J: q.J.map((v) => v * DIE.rho), Ji: inv3(q.J.map((v) => v * DIE.rho)), V, R: Math.max(...V.map((v) => Math.hypot(...v))) + DIE.r, r: DIE.r, A: 1.5 * Math.cbrt(q.V) ** 2, a: Math.cbrt(q.V), k5: Math.cbrt(q.V) ** 5, flat: 3, roll: 0 }; } }
  if (cache.size > 40) cache.clear(); cache.set(cuts, o); return o;
}
export const FULLM = DIE.a ** 3 * DIE.rho;
/** siła ręki (N) działająca na drodze 10 cm → prędkość wyrzutu (m/s) */
export const speedOf = (F, m = FULLM) => Math.sqrt(2 * F * HAND / m);
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const axis = (x, y, z, d) => { const s = Math.sin(d * RAD / 2); return [x * s, y * s, z * s, Math.cos(d * RAD / 2)]; };
/** rzut: x0, h, z0 — miejsce w powietrzu (m; y = wysokość nad stołem), dir — kierunek nad stołem (° od osi x ku z), angle — kąt nad poziom (°),
    force (N), rx, ry, rz — ustawienie kostki (°, obrót kolejno wokół osi x, y, z stołu), sx, sy, sz — podkręcenie wokół osi stołu (obr/s; −z: do przodu) */
export const THROW = { x0: 0, h: 0.3, z0: 0, dir: 0, angle: 20, force: 0.1, rx: 15, ry: 20, rz: 0, sx: 0, sy: 3, sz: -7, air: 'air', mu: 0.55, e: 0.3, cuts: NOCUT };

// stan Y: 0–2 położenie środka ciężkości, 3–5 prędkość, 6–9 obrót (x, y, z, w), 10–12 kręt
export function createDie(p) {
  const P = { ...THROW, ...p }, B = dieShape(P.cuts) || dieShape(NOCUT), v = speedOf(P.force, B.m), q = qMul(axis(0, 0, 1, P.rz), qMul(axis(0, 1, 0, P.ry), axis(1, 0, 0, P.rx))), ca = Math.cos(P.angle * RAD), s = { B, Y: new Float64Array(13), t: 0, rest: 0, hits: 0, touch: false, done: false, rho: (AIR[P.air] || AIR.air).rho, mu: P.mu, e: P.e, gap: 1 };
  s.Y.set([P.x0, P.h, P.z0, v * ca * Math.cos(P.dir * RAD), v * Math.sin(P.angle * RAD), v * ca * Math.sin(P.dir * RAD), ...q]); s.Y.set(turn(rot(s.Y), B.J, [P.sx, P.sy, P.sz].map((w) => w * 2 * Math.PI)), 10);
  s.gap = gapOf(s.Y, B); if (s.gap < 0.001) { s.Y[1] += 0.001 - s.gap; s.gap = 0.001; } return s;   // kostka nie zaczyna w stole
}
const rm = new Float64Array(9);
function rot(Y, o = rm) { const x = Y[6], y = Y[7], z = Y[8], w = Y[9]; o[0] = 1 - 2 * (y * y + z * z); o[1] = 2 * (x * y - z * w); o[2] = 2 * (x * z + y * w); o[3] = 2 * (x * y + z * w); o[4] = 1 - 2 * (x * x + z * z); o[5] = 2 * (y * z - x * w); o[6] = 2 * (x * z - y * w); o[7] = 2 * (y * z + x * w); o[8] = 1 - 2 * (x * x + y * y); return o; }
// R · m · Rᵀ · v
function turn(R, m, v) { const a = R[0] * v[0] + R[3] * v[1] + R[6] * v[2], b = R[1] * v[0] + R[4] * v[1] + R[7] * v[2], c = R[2] * v[0] + R[5] * v[1] + R[8] * v[2], d = m[0] * a + m[1] * b + m[2] * c, e = m[3] * a + m[4] * b + m[5] * c, f = m[6] * a + m[7] * b + m[8] * c; return [R[0] * d + R[1] * e + R[2] * f, R[3] * d + R[4] * e + R[5] * f, R[6] * d + R[7] * e + R[8] * f]; }
export const omega = (s) => turn(rot(s.Y), s.B.Ji, [s.Y[10], s.Y[11], s.Y[12]]);
const lv = [0, 0, 0], k1 = new Float64Array(13), k2 = new Float64Array(13), k3 = new Float64Array(13), k4 = new Float64Array(13), yy = new Float64Array(13);
function deriv(Y, B, rho, o) {
  lv[0] = Y[10]; lv[1] = Y[11]; lv[2] = Y[12]; const w = turn(rot(Y), B.Ji, lv), vx = Y[3], vy = Y[4], vz = Y[5]; o[0] = vx; o[1] = vy; o[2] = vz; o[3] = 0; o[4] = -G; o[5] = 0; o[10] = o[11] = o[12] = 0;
  if (rho) { const v = Math.sqrt(vx * vx + vy * vy + vz * vz), W = Math.sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]), k = 0.5 * rho * CD * B.A * v / B.m, l = 0.5 * rho * CL * B.A * B.a / 2 / B.m, c = 0.5 * rho * CT * B.k5 * W; o[3] = -k * vx + l * (w[1] * vz - w[2] * vy); o[4] += -k * vy + l * (w[2] * vx - w[0] * vz); o[5] = -k * vz + l * (w[0] * vy - w[1] * vx); o[10] = -c * w[0]; o[11] = -c * w[1]; o[12] = -c * w[2]; }
  const x = Y[6], y = Y[7], z = Y[8], q = Y[9]; o[6] = 0.5 * (w[0] * q + w[1] * z - w[2] * y); o[7] = 0.5 * (w[1] * q + w[2] * x - w[0] * z); o[8] = 0.5 * (w[2] * q + w[0] * y - w[1] * x); o[9] = -0.5 * (w[0] * x + w[1] * y + w[2] * z);
}
function fly(Y, B, rho, h) {
  deriv(Y, B, rho, k1); for (let i = 0; i < 13; i++) yy[i] = Y[i] + h / 2 * k1[i]; deriv(yy, B, rho, k2); for (let i = 0; i < 13; i++) yy[i] = Y[i] + h / 2 * k2[i]; deriv(yy, B, rho, k3); for (let i = 0; i < 13; i++) yy[i] = Y[i] + h * k3[i]; deriv(yy, B, rho, k4);
  for (let i = 0; i < 13; i++) Y[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); const n = 1 / Math.sqrt(Y[6] * Y[6] + Y[7] * Y[7] + Y[8] * Y[8] + Y[9] * Y[9]); for (let i = 6; i < 10; i++) Y[i] *= n;
}
// odstęp najniższego punktu od stołu
function gapOf(Y, B) { if (Y[1] > B.R) return Y[1] - B.R + 1e-9; const x = Y[6], y = Y[7], z = Y[8], w = Y[9], a = 2 * (x * y + z * w), b = 1 - 2 * (x * x + z * z), c = 2 * (y * z - x * w); let m = 1e9; for (const v of B.V) { const h = a * v[0] + b * v[1] + c * v[2]; if (h < m) m = h; } return Y[1] + m - B.r; }
const Y0 = new Float64Array(13), CT0 = Array.from({ length: 32 }, () => new Float64Array(16));
/** krok najwyżej o dt (krótszy, gdy kostka dotknie stołu) */
export function stepDie(s, dt = 1) {
  if (s.done) return; const { Y, B } = s; dt = Math.min(dt, s.gap > 1e-8 ? s.dtf || DT : (s.dtc || DTC) * (s.flat ? 8 : 1)); Y0.set(Y); fly(Y, B, s.rho, dt); let g = gapOf(Y, B);
  if (g < 0 && s.gap > 1e-8) { let a = 0, b = dt, ga = s.gap, gb = g, h = dt; for (let i = 0; i < 40 && Math.abs(g) > 1e-13; i++) { h = a + (b - a) * ga / (ga - gb); if (!(h > a && h < b)) h = (a + b) / 2; Y.set(Y0); fly(Y, B, s.rho, h); g = gapOf(Y, B); if (g > 0) { a = h; ga = g; gb /= 2; } else { b = h; gb = g; ga /= 2; } } dt = h; }   // chwila zderzenia (reguła falsi)
  s.t += dt; s.gap = g; if (g > 1e-8) { s.touch = false; if (s.t > TMAX) s.done = true; return; }
  const R = rot(Y), M = 1 / B.m; let n = 0, deep = 0; let w = turn(R, B.Ji, [Y[10], Y[11], Y[12]]);
  for (const v of B.V) { const b = R[3] * v[0] + R[4] * v[1] + R[5] * v[2] - B.r, gp = Y[1] + b; if (gp > 2e-7 || n >= 32) continue; const c = CT0[n++], a = R[0] * v[0] + R[1] * v[1] + R[2] * v[2], d = R[6] * v[0] + R[7] * v[1] + R[8] * v[2], vn = Y[4] + w[2] * a - w[0] * d;
    c[0] = a; c[1] = b; c[2] = d; c[3] = vn < -0.05 ? -s.e * vn : 0; c[4] = c[5] = c[6] = 0; const rn = turn(R, B.Ji, [-d, 0, a]), rx = turn(R, B.Ji, [0, d, -b]), rz = turn(R, B.Ji, [b, -a, 0]); c.set(rn, 7); c.set(rx, 10); c.set(rz, 13); if (gp < deep) deep = gp; }
  if (!n) return; if (!s.touch) { s.touch = true; s.hits++; } if (deep < 0) { Y[1] -= deep; s.gap = 0; }
  let vx = Y[3], vy = Y[4], vz = Y[5], wx = w[0], wy = w[1], wz = w[2];
  for (let it = 0; it < (n > 1 ? 8 : 1); it++) for (let i = 0; i < n; i++) {   // impulsy w stykach: normalny (odbicie) i tarcie w stożku μ
    const c = CT0[i], a = c[0], b = c[1], d = c[2], kn = M - d * c[7] + a * c[9], old = c[4]; c[4] = Math.max(0, old + (c[3] - (vy + wz * a - wx * d)) / kn); let j = c[4] - old; vy += j * M; wx += j * c[7]; wy += j * c[8]; wz += j * c[9];
    const ux = vx + wy * d - wz * b, uz = vz + wx * b - wy * a, A = M + d * c[11] - b * c[12], C = M + b * c[13] - a * c[14], E = d * c[14] - b * c[15], D = A * C - E * E; let fx = c[5] - (C * ux - E * uz) / D, fz = c[6] - (A * uz - E * ux) / D; const f = Math.hypot(fx, fz), lim = s.mu * c[4]; if (f > lim) { const k = lim / f; fx *= k; fz *= k; } const jx = fx - c[5], jz = fz - c[6]; c[5] = fx; c[6] = fz;
    vx += jx * M; vz += jz * M; wx += jx * c[10] + jz * c[13]; wy += jx * c[11] + jz * c[14]; wz += jx * c[12] + jz * c[15];
  }
  if (B.roll && n >= B.flat) { const v = Math.hypot(vx, vz), k = Math.max(0, 1 - B.roll * G * dt / Math.max(v, 1e-9)), sp = Math.max(0, 1 - B.roll * G * dt / Math.max(Math.abs(wy) * B.a, 1e-9)); vx *= k; vz *= k; wx *= k; wz *= k; wy *= sp; }   // opór toczenia
  Y[3] = vx; Y[4] = vy; Y[5] = vz; const L = turn(R, B.J, [wx, wy, wz]); Y[10] = L[0]; Y[11] = L[1]; Y[12] = L[2];
  s.flat = n >= B.flat && wx * wx + wz * wz < 1e-4 && Math.abs(vy) < 1e-3;   // sunie albo wiruje na płasko
  const e = vx * vx + vy * vy + vz * vz + (wx * wx + wy * wy + wz * wz) * B.a * B.a / 6; s.rest = e < 2e-5 && n >= B.flat ? s.rest + dt : 0; if (s.rest > 0.03 || s.t > TMAX) s.done = true;
}
/** posuń o czas sec */
export function advance(s, sec) { const end = s.t + sec; while (!s.done && s.t < end - 1e-9) stepDie(s, end - s.t); }
export const SKEWED = 7;   // wynik „na skosie”: żadna ścianka nie patrzy w górę (odchylenie ponad 30°)
/** oczka na górze: ścianka odchylona od pionu najwyżej o 30°, inaczej 7 — kostka stoi na ścięciu */
export function topFace(s) { const R = rot(s.Y); let best = 0.866, f = SKEWED; for (const k in FACE) { const n = FACE[k], d = R[3] * n[0] + R[4] * n[1] + R[5] * n[2]; if (d > best) { best = d; f = +k; } } return f; }
/** cały rzut naraz → { face, x, z, t, hits } */
export function throwDie(p) { const s = createDie(p); while (!s.done) stepDie(s); return { face: topFace(s), x: s.Y[0], z: s.Y[2], t: s.t, hits: s.hits }; }

/** liczba z rozkładu normalnego (metoda biegunowa) */
export function gauss(r) { let u, v, s; do { u = 2 * r() - 1; v = 2 * r() - 1; s = u * u + v * v; } while (s >= 1 || s === 0); return u * Math.sqrt(-2 * Math.log(s) / s); }
/** ręka: rzut p powtórzony z niedokładnością k — odchylenie standardowe k stopni kątów, k mm położenia, k % siły i podkręcenia */
export function hand(p, k, r) { if (!(k > 0)) return { ...p }; const o = { ...p }, g = () => gauss(r) * k; for (const a of ['dir', 'angle', 'rx', 'ry', 'rz']) o[a] += g(); for (const a of ['x0', 'z0', 'h']) o[a] += g() / 1000; for (const a of ['force', 'sx', 'sy', 'sz']) o[a] *= 1 + g() / 100; o.force = Math.max(1e-4, o.force); o.h = Math.max(0.01, o.h); return o; }
/** odchyłka od kostki uczciwej: chi² dla 5 stopni swobody; ponad 11,07 zdarza się uczciwej kostce w 5 % serii */
export const CHI95 = 11.07; export const chi2 = (n) => { const m = n.slice(0, 6), N = m.reduce((a, b) => a + b, 0), e = N / 6; return N ? m.reduce((a, b) => a + (b - e) ** 2 / e, 0) : 0; };
