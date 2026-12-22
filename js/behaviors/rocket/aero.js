/* Rakieta modelarska — powietrze, opór i siły (js/behaviors/rocket/aero.js). Wzory: Barrowman i dokumentacja OpenRocket
   (Niskanen 2013); trzepotanie: NACA TN 4197. Opis: docs/labs/rocket.md. */
const GG = 9.80665, RA = 287.05;
export function atmosphere(h, Tg, pg) { const T = Tg - 0.0065 * h, p = pg * (T / Tg) ** (GG / RA / 0.0065), mu = 1.458e-6 * T ** 1.5 / (T + 110.4); return { T, p, rho: p / (RA * T), a: Math.sqrt(1.4 * RA * T), mu, k: 0.0257 * (T / 293) ** 0.8 }; }
export const beta = (M) => Math.sqrt(Math.max(0.05, Math.abs(1 - M * M)));
// pochodna siły normalnej jednego statecznika (układ N stateczników = N/2 takich), z wpływem korpusu
export function finCNa(G, M) { const F = G.fin, d = 2 * G.R, b = beta(M); return (1 + G.R / (F.s + G.R)) * 8 * (F.s / d) ** 2 / (1 + Math.sqrt(1 + (2 * F.lm / (F.cr + F.ct)) ** 2 * b * b)); }
export function pressureCenter(G, M = 0.2) { const c = finCNa(G, M) * G.fin.n / 2; return { cna: 2 + c, y: (2 * G.yN + c * G.fin.yq) / (2 + c) }; }
function friction(V, L, rs, at, M) { const Re = at.rho * V * L / at.mu; let c = Re < 1e4 ? 0.0148 : 1 / (1.5 * Math.log(Re) - 5.6) ** 2; if (Re > 51 * (rs / L) ** -1.039) c = Math.max(c, 0.032 * (rs / L) ** 0.2); return c * (1 - 0.1 * M * M); }
export const stagnation = (M) => 1 + M * M / 4 + M ** 4 / 40;
/* składniki oporu osiowego odniesione do pola przekroju: nose, body (tarcie), base, fin (na jeden statecznik), lug */
export function dragParts(G, V, at, burning) {
  const M = V / at.a, v = Math.max(0.5, V), F = G.fin, f = (G.L + G.Ln) / (2 * G.R), Cb = 0.12 + 0.13 * M * M, st = 0.85 * stagnation(M);
  const cfB = friction(v, G.total, 20e-6, at, M), cfF = friction(v, F.mac, G.MF.rough, at, M);
  const nose = 0.8 * Math.sin(G.phi) ** 2 + (G.D.noseShape === 'ellipse' ? 0.01 : 0), body = cfB * (1 + 1 / (2 * f)) * (G.wetN + 2 * Math.PI * G.R * G.L) / G.A;
  const base = Cb * (burning ? Math.max(0, 1 - (G.rm / G.R) ** 2) : 1);
  const le = G.D.finEdge === 'square' ? st : (Math.max(0.05, 1 - M * M) ** -0.417 - 1) + 0.03, te = G.D.finEdge === 'square' ? Cb : G.D.finEdge === 'round' ? Cb / 2 : 0;
  const fin = (cfF * (1 + 2 * F.t / F.mac) * 2 * F.S + (le * Math.cos(F.gl) ** 2 + te) * F.t * F.s) / G.A;
  return { nose, body, base, fin, lug: st * Math.PI * (0.0024 ** 2 - 0.002 ** 2) / G.A * 1.3, M };
}
// prędkość trzepotania statecznika (G i ciśnienie w tych samych jednostkach)
export function flutterSpeed(G, at, soft = 1) { const F = G.fin; return at.a * Math.sqrt(G.MF.G * soft * 2 * (F.AR + 2) * (F.t / F.cr) ** 3 / (1.337 * F.AR ** 3 * at.p * (F.lam + 1))); }
