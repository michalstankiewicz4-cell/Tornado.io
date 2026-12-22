/* Skóra kameleona — barwa z budowy skóry i dopasowanie do otoczenia (js/behaviors/life/chameleon-skin.js; bez Three.js).
   Opis, źródła i założenia: docs/labs/chameleon.md.

   Warstwy od góry: żółty (i w prążkach czerwony) barwnik → komórki z siecią nanokryształów guaniny → melanina.
   - Kryształy: odstęp a (1 = spoczynek, 1,3 = najbardziej rozsunięte) przesuwa odbijaną długość fali: λ = 500 nm · a.
   - Barwnik przepuszcza tylko fale dłuższe od swojej krawędzi (żółty ok. 490 nm, czerwony ok. 585 nm).
   - Melanina m (0 — skupiona, 1 — rozproszona) zasłania odbite światło.
   Z widma liczy się kolor (krzywe CIE 1931), a z siatki wszystkich (a, m) — zbiór barw, które ta skóra umie pokazać.
   Dopasowanie: oczy dają średni kolor otoczenia, szukamy (a, m) o najmniejszej różnicy barwy w CIELAB; każdy fragment
   skóry dochodzi do celu sam, w swoim tempie, więc zmiana rozlewa się plamami. */
export const NA = 48, NM = 32, A0 = 1, A1 = 1.3, M0 = 0.05, M1 = 0.9, PEAK = 500, TAU_S = 32;
const g = (x, m, a, b) => Math.exp(-0.5 * ((x - m) / (x < m ? a : b)) ** 2);
const cie = (l) => [1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2), 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8)];
const day = (l) => 100 * (1 - 0.18 * ((l - 460) / 240));   // światło dzienne, w przybliżeniu
const LAM = Array.from({ length: 33 }, (_, i) => 390 + i * 10), W = LAM.map((l) => cie(l).map((v) => v * day(l))), WHITE = [0, 1, 2].map((k) => W.reduce((s, w) => s + w[k], 0));
export const toRGB = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
const D65 = [0.9505, 1, 1.089];

// widmo odbicia skóry (0..1) dla odstępu kryształów a, melaniny m i czerwonego barwnika red (0..1)
export function reflect(l, a, m, red = 0) {
  const peak = PEAK * a, width = 48 + 150 * (a - 1), crystal = 0.05 + 0.62 * Math.exp(-(((l - peak) / width) ** 2)) + 0.14 * (1 / (1 + Math.exp(-(l - 620) / 25)));
  const yellow = 0.10 + 0.90 / (1 + Math.exp(-(l - 492) / 13)), ery = 0.10 + 0.90 / (1 + Math.exp(-(l - 585) / 12));
  return ((1 - m) * crystal + m * 0.028) * yellow * (1 - red + red * ery);
}
export function skinColor(a, m, red = 0) { const c = [0, 0, 0]; LAM.forEach((l, i) => { const R = reflect(l, a, m, red); for (let k = 0; k < 3; k++) c[k] += R * W[i][k]; }); return toRGB(c.map((v, k) => v / WHITE[k] * D65[k])).map((v) => Math.max(0, v)); }
const fl = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
export function lab([r, gg, b]) { const x = fl((0.4124 * r + 0.3576 * gg + 0.1805 * b) / 0.9505), y = fl(0.2126 * r + 0.7152 * gg + 0.0722 * b), z = fl((0.0193 * r + 0.1192 * gg + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }

let GRID = null;
// wszystkie barwy skóry: [a, m, lab]; tablica dla karty graficznej (dwie warstwy: skóra i czerwone prążki)
export function grid() {
  if (GRID) return GRID; const list = [], tex = new Float32Array(NA * NM * 2 * 4);
  for (let red = 0; red < 2; red++) for (let j = 0; j < NM; j++) for (let i = 0; i < NA; i++) { const a = A0 + (A1 - A0) * i / (NA - 1), m = j / (NM - 1), c = skinColor(a, m, red * 0.8); tex.set([...c, 1], ((red * NM + j) * NA + i) * 4); if (!red && m >= M0 && m <= M1) list.push([a, m, lab(c)]); }
  return (GRID = { list, tex });
}
// najlepsze (a, m) dla koloru otoczenia (liniowe RGB, albedo)
export function match(rgb, wL = 1) { const t = lab(rgb); let best = null, e = 1e9; for (const q of grid().list) { const d = Math.hypot((q[2][0] - t[0]) * wL, q[2][1] - t[1], q[2][2] - t[2]); if (d < e) { e = d; best = q; } } return { a: best[0], m: best[1], err: Math.hypot(best[2][0] - t[0], best[2][1] - t[1], best[2][2] - t[2]) }; }
export const REST = { a: 1.06, m: 0.30 };

// stan skóry: n miejsc, każde ma własne (a, m) i własne tempo (rate — 0,6..1,5)
export function createSkin(n, rate) { const A = new Float32Array(n * 2); for (let i = 0; i < n; i++) { A[i * 2] = REST.a; A[i * 2 + 1] = REST.m; } return { n, rate, A, goal: { ...REST }, mean: { ...REST }, still: false }; }
export function stepSkin(K, dt) {
  const { A, rate, goal, n } = K; if (dt <= 0) return K; let sa = 0, sm = 0, far = 0;
  for (let i = 0; i < n; i++) { const w = 1 - Math.exp(-dt * rate[i] / TAU_S), j = i * 2; A[j] += (goal.a - A[j]) * w; A[j + 1] += (goal.m - A[j + 1]) * w; sa += A[j]; sm += A[j + 1]; const d = Math.abs(goal.a - A[j]) / 0.3 + Math.abs(goal.m - A[j + 1]); if (d > far) far = d; }
  K.mean.a = sa / n; K.mean.m = sm / n; K.still = far < 0.002; return K;
}
