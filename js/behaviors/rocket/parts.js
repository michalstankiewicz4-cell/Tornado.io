/* Rakieta modelarska — części i dane (js/behaviors/rocket/parts.js; bez Three.js). Liczby, źródła i założenia:
   docs/labs/rocket.md. Jednostki SI (metry, kg, N, Pa, K); projekt w polach design() — milimetry i gramy, jak na suwakach.
   Oś rakiety: y od końca korpusu (0) do czubka głowicy. */
export const T0 = 293.15;   // temperatura montażu (20 °C): wymiary na suwakach są przy niej

// E, G — moduły; st, sc, tau — wytrzymałość na rozciąganie, ściskanie i ścinanie; al — rozszerzalność; soft — mięknie (°C); c, k — cieplne
export const MATS = {
  kraft: { name: ['Papier kraft', 'Kraft paper'], rho: 935, E: 3.0e9, G: 1.1e9, st: 25e6, sc: 8.3e6, al: 10e-6, tau: 6e6, soft: 220, c: 1400, k: 0.12, rough: 20e-6 },
  balsa: { name: ['Balsa', 'Balsa'], rho: 150, E: 3.0e9, G: 0.23e9, st: 14e6, sc: 7e6, al: 6.5e-6, tau: 2.1e6, soft: 230, c: 1700, k: 0.10, rough: 30e-6 },
  plywood: { name: ['Sklejka brzozowa', 'Birch plywood'], rho: 680, E: 9.0e9, G: 0.70e9, st: 50e6, sc: 35e6, al: 8e-6, tau: 9e6, soft: 230, c: 1600, k: 0.15, rough: 25e-6 },
  styrene: { name: ['Polistyren', 'Polystyrene'], rho: 1050, E: 2.3e9, G: 0.85e9, st: 28e6, sc: 40e6, al: 80e-6, tau: 18e6, soft: 90, c: 1300, k: 0.16, rough: 5e-6 },
  g10: { name: ['Laminat szklany G10', 'G10 fibreglass'], rho: 1850, E: 18e9, G: 4.5e9, st: 260e6, sc: 240e6, al: 12e-6, tau: 90e6, soft: 140, c: 1000, k: 0.30, rough: 8e-6 },
};
export const NOSE_MATS = ['balsa', 'styrene'], TUBE_MATS = ['kraft', 'styrene', 'g10'], FIN_MATS = ['balsa', 'plywood', 'styrene', 'g10'];
// sztywność i wytrzymałość maleją blisko temperatury mięknięcia (ułamek 1…0,05)
export function warm(M, T) { const t = (T - 273.15 - (M.soft - 35)) / 45; return t <= 0 ? 1 : t >= 1 ? 0.05 : 1 - 0.95 * t * t * (3 - 2 * t); }

// silniki: impuls, szczyt, czas i masy z certyfikacji (thrustcurve.org); punkty krzywej — patrz docs
const curve = (s) => s.trim().split(/\s*;\s*/).map((q) => q.split(' ').map(Number));
export const MOTORS = {
  A8: { d: 18, L: 70, m: 16.35, p: 3.3, I: 2.3, delays: [3, 5], pts: curve('0 0;0.041 0.512;0.084 2.115;0.127 4.358;0.166 6.794;0.192 8.588;0.206 9.294;0.226 9.73;0.236 8.845;0.247 7.179;0.261 5.063;0.277 3.717;0.306 3.205;0.351 2.884;0.405 2.499;0.467 2.371;0.532 2.307;0.589 2.371;0.632 2.371;0.652 2.243;0.668 1.794;0.684 1.153;0.703 0.448;0.73 0') },
  B6: { d: 18, L: 70, m: 19.5, p: 5.6, I: 4.33, delays: [2, 4, 6], pts: curve('0 0;0.023 0.69;0.057 2.46;0.089 4.82;0.116 7.27;0.148 9.93;0.171 12.1;0.191 11.7;0.2 10.7;0.209 9.24;0.23 7.67;0.255 6.49;0.305 5.5;0.375 4.82;0.477 4.62;0.58 4.62;0.671 4.52;0.746 4.23;0.786 4.33;0.802 3.15;0.825 1.57;0.86 0') },
  C6: { d: 18, L: 70, m: 24, p: 10.8, I: 8.82, delays: [3, 5, 7], pts: curve('0 0;0.031 0.95;0.092 4.83;0.139 9.94;0.192 14.1;0.209 11.4;0.231 7.38;0.248 6.15;0.292 5.49;0.37 4.92;0.475 4.45;0.671 4.26;0.702 4.54;0.723 4.16;0.85 4.45;1.063 4.35;1.211 4.35;1.242 4.07;1.303 4.26;1.468 4.35;1.656 4.45;1.821 4.45;1.834 2.93;1.847 1.33;1.86 0') },
  D12: { d: 24, L: 70, m: 44, p: 21.1, I: 16.84, delays: [3, 5, 7], pts: curve('0 0;0.049 2.57;0.116 9.37;0.184 17.3;0.237 24.3;0.282 29.7;0.297 27;0.311 22.6;0.322 18;0.348 14.1;0.386 12.1;0.442 10.8;0.546 9.88;0.718 9.31;0.879 9.1;1.066 8.9;1.257 8.7;1.436 8.31;1.59 8.29;1.612 4.61;1.65 0') },
  E12: { d: 24, L: 95, m: 59, p: 36, I: 27.2, delays: [4, 6, 8], pts: curve('0 0;0.052 5.05;0.096 9.91;0.196 24.1;0.251 31.4;0.287 33.3;0.3 29.9;0.344 17.1;0.37 14.4;0.4 13;0.5 11.7;0.6 11.2;0.7 10.6;0.8 10.1;0.9 9.73;1 9.55;1.3 9.73;1.7 9.6;2 9.6;2.3 9.3;2.375 9.37;2.4 5.95;2.44 0') },
};
for (const M of Object.values(MOTORS)) {   // całka krzywej (trapezy) i dopasowanie do impulsu z certyfikacji
  const P = M.pts; let I = 0; M.acc = [0]; for (let i = 1; i < P.length; i++) { I += (P[i][1] + P[i - 1][1]) / 2 * (P[i][0] - P[i - 1][0]); M.acc.push(I); }
  M.raw = I; M.k = M.I / I; M.tb = P[P.length - 1][0]; M.peak = Math.max(...P.map((p) => p[1])) * M.k;
}
// ciąg i ułamek spalonego paliwa (masa ubywa proporcjonalnie do impulsu)
export function thrust(M, t) { const P = M.pts; if (t <= 0 || t >= M.tb) return [0, t >= M.tb ? 1 : 0]; let i = 1; while (P[i][0] < t) i++; const a = P[i - 1], b = P[i], u = (t - a[0]) / (b[0] - a[0]), F = a[1] + (b[1] - a[1]) * u; return [F * M.k, (M.acc[i - 1] + (a[1] + F) / 2 * (t - a[0])) / M.raw]; }

export const SHAPES = { ogive: ['Ostrołuk', 'Ogive'], cone: ['Stożek', 'Cone'], ellipse: ['Elipsa', 'Ellipse'], parabola: ['Parabola', 'Parabola'] };
const CPN = { ogive: 0.466, cone: 0.667, ellipse: 0.333, parabola: 0.5 };   // środek parcia głowicy od czubka (× długość)
// promień głowicy: u = 0 podstawa … 1 czubek
export function noseR(shape, u, R, L) { const x = 1 - u; if (x <= 0) return 0; if (shape === 'cone') return R * x; if (shape === 'ellipse') return R * Math.sqrt(1 - u * u); if (shape === 'parabola') return R * (2 * x - x * x); const q = (R * R + L * L) / (2 * R); return Math.max(0, Math.sqrt(q * q - (L * u) ** 2) + R - q); }
export const PROFILES = { square: ['Kanciasty', 'Square'], round: ['Zaokrąglony', 'Rounded'], airfoil: ['Opływowy', 'Airfoil'] };

export const DEFAULTS = {
  noseShape: 'ogive', noseL: 95, noseMat: 'balsa', ballast: 0, fit: 0.08,
  tubeD: 25, wall: 0.33, tubeL: 380, tubeMat: 'kraft',
  finN: 3, finRoot: 62, finTip: 36, finSpan: 42, finSweep: 32, finT: 2.4, finMat: 'balsa', finEdge: 'round', fillet: 2,
  motor: 'C6', delay: 5, chute: 320, chuteMat: 'plastic', cord: 500, wadding: true, color: '#d8472b', color2: '#f3efe6',
  rod: 900, tilt: 2, wind: 3, turb: 0.15, temp: 18, press: 1013, seed: 1,
};
// zakresy suwaków: [min, max, krok]
export const RANGE = { noseL: [30, 250, 1], ballast: [0, 40, 1], fit: [-0.1, 0.3, 0.01], tubeD: [19.5, 66, 0.5], wall: [0.2, 1.6, 0.01], tubeL: [150, 900, 5], finN: [3, 6, 1], finRoot: [20, 160, 1], finTip: [0, 120, 1], finSpan: [15, 120, 1], finSweep: [0, 120, 1], finT: [0.5, 5, 0.1], fillet: [0, 6, 0.5], chute: [150, 900, 10], cord: [150, 1500, 50], rod: [600, 1800, 50], tilt: [0, 30, 1], wind: [0, 14, 0.5], turb: [0, 0.4, 0.01], temp: [-15, 40, 1], press: [960, 1040, 1], seed: [1, 9999, 1] };
export const CHOICE = { noseShape: Object.keys(SHAPES), noseMat: NOSE_MATS, tubeMat: TUBE_MATS, finMat: FIN_MATS, finEdge: Object.keys(PROFILES), motor: Object.keys(MOTORS), chuteMat: ['plastic', 'nylon'] };
export function normalize(o = {}) {
  const D = { ...DEFAULTS }; for (const k in D) { const v = o[k]; if (v === undefined) continue; if (CHOICE[k]) { if (CHOICE[k].includes(v)) D[k] = v; } else if (RANGE[k]) { if (Number.isFinite(+v)) D[k] = Math.min(RANGE[k][1], Math.max(RANGE[k][0], +v)); } else if (typeof v === typeof D[k]) D[k] = v; }
  const M = MOTORS[D.motor]; if (!M.delays.includes(D.delay)) D.delay = M.delays[Math.floor(M.delays.length / 2)];
  D.tubeD = Math.max(D.tubeD, Math.ceil((M.d + 2 + 2 * D.wall) * 2) / 2); D.finTip = Math.min(D.finTip, D.finRoot); D.finRoot = Math.min(D.finRoot, D.tubeL * 0.6); D.finN = Math.round(D.finN); D.seed = Math.round(D.seed); return D;
}

/* wymiary w SI, masy i położenia części: list = [{ id, m, y, h (długość wzdłuż osi), r (promień bezwładności) }] */
export function geometry(D0) {
  const D = normalize(D0), mm = 1e-3, M = MOTORS[D.motor], R = D.tubeD / 2 * mm, w = D.wall * mm, Ri = R - w, L = D.tubeL * mm, Ln = D.noseL * mm, A = Math.PI * R * R;
  const MT = MATS[D.tubeMat], MN = MATS[D.noseMat], MF = MATS[D.finMat], At = Math.PI * (R * R - Ri * Ri);
  // głowica: balsa pełna, polistyren — skorupa 1,2 mm; kołnierz wchodzi w korpus na 0,8 średnicy
  let vN = 0, wN = 0, yN = 0; const n = 40, sh = 0.8 * 2 * R; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, r = noseR(D.noseShape, u, R, Ln), ri = D.noseMat === 'styrene' ? Math.max(0, r - 1.2 * mm) : 0, dv = Math.PI * (r * r - ri * ri) * Ln / n, sl = 1; vN += dv; yN += dv * u * Ln; wN += 2 * Math.PI * r * Ln / n * sl; }
  const vS = Math.PI * (Ri * Ri - (D.noseMat === 'styrene' ? (Ri - 1.2 * mm) ** 2 : 0)) * sh; yN += vS * (-sh / 2); const mN = (vN + vS) * MN.rho; yN /= vN + vS;
  const cr = D.finRoot * mm, ct = D.finTip * mm, s = D.finSpan * mm, sw = D.finSweep * mm, tf = D.finT * mm, S = (cr + ct) / 2 * s, y0 = 2 * mm;
  const mac = 2 / 3 * (cr * cr + cr * ct + ct * ct) / (cr + ct), yb = s / 3 * (cr + 2 * ct) / (cr + ct), xle = sw * yb / s;
  const fMass = S * tf * MF.rho * (D.finEdge === 'airfoil' ? 0.72 : D.finEdge === 'round' ? 0.94 : 1), fCg = cr - (sw * (yb / s) + mac * 0.5), wf = D.fillet * mm;
  const Lm = M.L * mm, rm = M.d / 2 * mm, chuteM = Math.PI * (D.chute * mm / 2) ** 2 * (D.chuteMat === 'nylon' ? 0.045 : 0.030) + D.chute * mm * 6 * 0.0006;
  const list = [
    { id: 'nose', m: mN, y: L + yN, h: Ln, r: R * 0.6 }, { id: 'ballast', m: D.ballast * mm, y: L + Ln * 0.45, h: Ln * 0.1, r: R * 0.4 },
    { id: 'tube', m: At * L * MT.rho, y: L / 2, h: L, r: R }, { id: 'paint', m: 2 * Math.PI * R * L * 0.045, y: L / 2, h: L, r: R },
    { id: 'mount', m: Math.PI * 2 * (rm + 0.5 * mm) * 0.45 * mm * (Lm + 8 * mm) * 935 + 2 * Math.PI * (Ri * Ri - rm * rm) * 4 * mm * 300 + 0.0012, y: Lm * 0.55, h: Lm, r: (Ri + rm) / 2 },
    { id: 'chute', m: chuteM, y: L - sh - Math.min(0.08, L * 0.2), h: 0.05, r: Ri * 0.6 }, { id: 'cord', m: 0.0015 + D.cord * mm * 0.003 + (D.wadding ? 0.0012 : 0), y: L - sh - Math.min(0.14, L * 0.3), h: 0.05, r: Ri * 0.6 }, { id: 'lug', m: 0.0004, y: L * 0.45, h: 0.05, r: R },
  ];
  for (let i = 0; i < D.finN; i++) list.push({ id: 'fin' + i, m: fMass + wf * wf * 0.43 * cr * 1100 * 2, y: y0 + fCg, h: cr * 0.7, r: R + yb });
  return { D, R, Ri, w, L, Ln, A, At, sh, total: L + Ln, wetN: wN, MT, MN, MF, M, Lm, rm, yN: L + Ln - CPN[D.noseShape] * Ln, phi: D.noseShape === 'cone' ? Math.atan(R / Ln) : 0,
    fin: { n: D.finN, cr, ct, s, sw, t: tf, S, mac, yb, y0, yq: y0 + cr - (xle + mac * 0.25), lm: Math.hypot(s, sw + ct / 2 - cr / 2), AR: s * s / S, lam: ct / cr, gl: Math.atan2(sw, s), wf, m: fMass }, list };
}
// masa, środek masy i momenty bezwładności zbioru części; burned — ułamek spalonego paliwa
export function massOf(G, ids, burned) {
  const it = G.list.filter((q) => ids.has(q.id)); if (ids.has('motor')) { const p = G.M.p * 1e-3, c = G.M.m * 1e-3 - p; it.push({ m: c, y: G.Lm / 2, h: G.Lm, r: G.rm * 0.85 }, { m: p * (1 - burned), y: 0.012 + (G.Lm - 0.02) * (0.5 + 0.35 * burned), h: G.Lm * 0.7 * (1 - burned) + 0.002, r: G.rm * 0.5 }); }
  let m = 0, my = 0; for (const q of it) { m += q.m; my += q.m * q.y; } const cg = my / m; let It = 0, Ir = 0; for (const q of it) { It += q.m * ((q.y - cg) ** 2 + q.h * q.h / 12 + q.r * q.r / 2); Ir += q.m * q.r * q.r; } return { m, cg, It, Ir, it };
}
