/* Duże rakiety — Ziemia i powietrze (js/behaviors/launch/earth.js; bez Three.js). Opis i źródła: docs/labs/launch.md.
   Układ: początek na wyrzutni, x — wschód, y — góra, z — południe; obraca się razem z Ziemią, więc w ruchu są siły Coriolisa
   i odśrodkowa. Środek Ziemi: [0, −RE, 0]. Metry, kilogramy, sekundy, kelwiny. */
export const RE = 6371000, MU = 3.986004418e14, OMEGA = 7.2921159e-5, G0 = 9.80665, RA = 287.053, J2 = 1.08263e-3;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => mul(a, 1 / (len(a) || 1));
export function rot(q, v) { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; }
/** kwaternion obracający +y na kierunek d */
export function aim(d) { const c = 1 + d[1]; if (c < 1e-9) return [1, 0, 0, 0]; const q = [d[2], 0, -d[0], c], n = Math.hypot(...q); return q.map((k) => k / n); }
export const turn = (q, p) => [q[3] * p[0] + q[0] * p[3] + q[1] * p[2] - q[2] * p[1], q[3] * p[1] - q[0] * p[2] + q[1] * p[3] + q[2] * p[0], q[3] * p[2] + q[0] * p[1] - q[1] * p[0] + q[2] * p[3], q[3] * p[3] - q[0] * p[0] - q[1] * p[1] - q[2] * p[2]];
// atmosfera wzorcowa USA 1976: warstwy do 86 km, wyżej tabela gęstości i temperatury z tej samej normy
const LAY = [[0, 288.15, -0.0065], [11000, 216.65, 0], [20000, 216.65, 0.001], [32000, 228.65, 0.0028], [47000, 270.65, 0], [51000, 270.65, -0.0028], [71000, 214.65, -0.002], [84852, 186.946, 0]], PB = [101325];
for (let i = 1; i < LAY.length; i++) { const [h0, T0, a] = LAY[i - 1], d = LAY[i][0] - h0; PB[i] = PB[i - 1] * (a ? (1 + a * d / T0) ** (-G0 / RA / a) : Math.exp(-G0 * d / RA / T0)); }
const HI = [[86, 6.958e-6, 186.9], [90, 3.416e-6, 186.9], [100, 5.604e-7, 195.1], [110, 9.708e-8, 240], [120, 2.222e-8, 360], [150, 2.076e-9, 634], [200, 2.541e-10, 855], [300, 1.916e-11, 976], [400, 2.803e-12, 996], [500, 5.215e-13, 999], [700, 3.070e-14, 1000], [1000, 3.561e-15, 1000]];
/** powietrze na wysokości h: { T, p, rho, a — prędkość dźwięku, mu — lepkość } */
export function air(h) {
  let T, p, rho; if (h < 86000) { const z = Math.max(-500, h) * RE / (RE + h); let i = LAY.length - 1; while (i > 0 && z < LAY[i][0]) i--; const [h0, T0, a] = LAY[i], d = z - h0; T = T0 + a * d; p = PB[i] * (a ? (T / T0) ** (-G0 / RA / a) : Math.exp(-G0 * d / RA / T0)); rho = p / RA / T; }
  else { const k = h / 1000; let i = 0; while (i < HI.length - 2 && k > HI[i + 1][0]) i++; const [a, ra, Ta] = HI[i], [b, rb, Tb] = HI[i + 1], f = (k - a) / (b - a); rho = ra * (rb / ra) ** f; T = Ta + (Tb - Ta) * Math.min(1, f); p = rho * RA * T; }
  return { T, p, rho, a: Math.sqrt(1.4 * RA * T), mu: 1.458e-6 * T ** 1.5 / (T + 110.4) };
}
export const up = (x) => unit([x[0], x[1] + RE, x[2]]), alt = (x) => { const y = x[1], s = x[0] * x[0] + x[2] * x[2] + y * y + 2 * RE * y; return s / (Math.sqrt(RE * RE + s) + RE); };   // dokładna też blisko ziemi
/** miejsce startu: wektor obrotu Ziemi i przeliczenia na szerokość i długość */
export function site(lat, lon) {
  const f = lat * Math.PI / 180, l = lon * Math.PI / 180, W = [0, OMEGA * Math.sin(f), -OMEGA * Math.cos(f)], E = [-Math.sin(l), Math.cos(l), 0], U = [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)], N = [-Math.sin(f) * Math.cos(l), -Math.sin(f) * Math.sin(l), Math.cos(f)], axis = mul(W, 1 / OMEGA);
  const ecef = (v) => [E[0] * v[0] + U[0] * v[1] - N[0] * v[2], E[1] * v[0] + U[1] * v[1] - N[1] * v[2], E[2] * v[0] + U[2] * v[1] - N[2] * v[2]], local = (v) => [dot(E, v), dot(U, v), -dot(N, v)];
  return { lat, lon, W, axis, ecef, local, geo(x) { const r = ecef([x[0], x[1] + RE, x[2]]), R = len(r); return [Math.asin(r[2] / R) * 180 / Math.PI, Math.atan2(r[1], r[0]) * 180 / Math.PI]; } };
}
/** przyspieszenie w układzie obracającym się: ciążenie (ze spłaszczeniem J2), Coriolis, odśrodkowa */
export function gravity(x, v, S) {
  const r = [x[0], x[1] + RE, x[2]], R2 = dot(r, r), R = Math.sqrt(R2), s = dot(r, S.axis) / R, k = -MU / (R2 * R), j = 1.5 * J2 * (6378137 / R) ** 2; const g = add(mul(r, k * (1 + j * (1 - 5 * s * s))), S.axis, k * R * 2 * j * s);
  return add(add(g, cross(S.W, v), -2), cross(S.W, cross(S.W, r)), -1);
}
/** orbita z położenia i prędkości: wysokości perygeum i apogeum, nachylenie, okres, mimośród */
export function orbit(x, v, S) { const r = [x[0], x[1] + RE, x[2]], V = add(v, cross(S.W, r)), R = len(r), v2 = dot(V, V), h = cross(r, V), E = v2 / 2 - MU / R, a = -MU / 2 / E, e = Math.sqrt(Math.max(0, 1 + 2 * E * dot(h, h) / MU / MU)); return { r, V, vIn: Math.sqrt(v2), a, e, h, pe: a * (1 - e) - RE, ap: E < 0 ? a * (1 + e) - RE : Infinity, inc: Math.acos(dot(h, S.axis) / len(h)) * 180 / Math.PI, T: E < 0 ? 2 * Math.PI * Math.sqrt(a ** 3 / MU) : Infinity, vr: dot(r, V) / R }; }
/** wiatr: przy ziemi według wysokości, na 11 km prąd strumieniowy; wieje w stronę azymutu D.windTo */
export function windProfile(D) { const a = D.windTo * Math.PI / 180, d = [Math.sin(a), 0, -Math.cos(a)]; return (h) => mul(d, h < 0 ? 0 : (h < 1000 ? D.wind * (Math.max(1, h) / 10) ** 0.16 : D.wind * 2.09 * Math.exp(-(((h - 1000) / 9000) ** 2))) + D.jet * Math.exp(-(((h - 11000) / 3800) ** 2))); }
