// Igła Buffona z wykałaczek (laboratorium losowości, docs/labs/randomness.md): wykałaczki spadają na podłogę w linie co d, odbijają się
// i suną (ten sam silnik co kostka, die.js), a π ≈ 2 · L · n / (d · k), gdzie k — ile razy wykałaczki przecięły linie. Bez Three.js.
// Losowanie nie zna liczby π: położenie jest równomierne, a kierunek to punkt wylosowany w kuli (odrzucanie), nie kąt z przedziału 0…π.
import { createDie, stepDie, NOCUT } from './die.js';
export const PICK = { r: 0.001, rho: 600, mu: 0.35, e: 0.4 };   // średnica 2 mm; drewno; tarcie i odbicie — założenia; obrót wokół własnej osi (toczenie) pominięty
const cache = new Map();
/** wykałaczka długości L (m) jako bryła silnika: dwa końce jako punkty styku */
export function pickBody(L) {
  if (cache.has(L)) return cache.get(L); const { r, rho } = PICK, m = Math.PI * r * r * L * rho, I = m * L * L / 12 + m * r * r / 4, A = m * r * r / 2, k = L / 2 - r;   // tu π jest objętością walca (masa), nie losowaniem
  const o = { m, J: [A, 0, 0, 0, I, 0, 0, 0, I], Ji: [0, 0, 0, 0, 1 / I, 0, 0, 0, 1 / I], V: [[k, 0, 0], [-k, 0, 0]], R: L / 2, r, A: 1.57 * L * r, a: 0.29 * L, k5: 0, flat: 2, roll: 0 }; cache.set(L, o); return o;
}
function ball(r) { let x, y, z, s; do { x = 2 * r() - 1; y = 2 * r() - 1; z = 2 * r() - 1; s = x * x + y * y + z * z; } while (s > 1 || s < 1e-4); return [x, y, z, Math.sqrt(s)]; }
/** nowa wykałaczka nad podłogą W × D (m), z wysokości h; r — generator [0, 1) */
export function dropPick({ L, h, W, D }, r) {
  const B = pickBody(L), s = createDie({ cuts: NOCUT, mu: PICK.mu, e: PICK.e }), [x, y, z, l] = ball(r), d = [x / l, y / l, z / l], Y = s.Y; s.B = B; Y.fill(0); Y[0] = (r() - 0.5) * W; Y[2] = (r() - 0.5) * D; Y[1] = h + L / 2;
  const c = 1 + d[0]; if (c > 1e-6) { const n = Math.sqrt((c * c + d[2] * d[2] + d[1] * d[1])); Y[7] = -d[2] / n; Y[8] = d[1] / n; Y[9] = c / n; } else Y[8] = 1;   // obrót osi x na kierunek d
  const [a, b, e] = ball(r), w = 12; const I = B.J[4] * w, p = a * d[0] + b * d[1] + e * d[2]; Y[10] = (a - p * d[0]) * I; Y[11] = (b - p * d[1]) * I; Y[12] = (e - p * d[2]) * I; s.gap = 1; s.dtf = 1 / 500; s.dtc = 1 / 2000; return s;
}
/** końce wykałaczki [x1, z1, x2, z2] */
export function ends(s, L) { const [x, y, z, w] = s.Y.subarray(6, 10), k = L / 2; const a = (1 - 2 * (y * y + z * z)) * k, c = 2 * (x * z - y * w) * k; return [s.Y[0] - a, s.Y[2] - c, s.Y[0] + a, s.Y[2] + c]; }
/** ile linii (x = i · d) przecina */
export const crossings = (e, d) => Math.abs(Math.floor(e[0] / d) - Math.floor(e[2] / d));
export function settle(s) { while (!s.done) stepDie(s); return s; }
/** oszacowanie π i jego odchylenie standardowe z n wykałaczek i k przecięć */
export function estimate(n, k, L, d) { if (!k) return null; const pi = 2 * L * n / (d * k), p = Math.min(0.999, k / n); return { pi, sd: pi * Math.sqrt((1 - p) / (p * n)) }; }
