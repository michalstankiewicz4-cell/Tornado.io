// Skraplanie par (woda i etanol) na powierzchniach naczynia (laboratorium chemiczne).
// Para z cieczy trafia do przestrzeni nad cieczą (prężności cząstkowe z liczby moli i objętości). Na każdej
// powierzchni chłodniejszej od punktu rosy osiada ciecz: strumień J_i = k_i·A·(p_i − x_i·p_i°(T_pow)), x_i — udział
// molowy w kroplach na tej powierzchni (prawo Raoulta), k_i — te same współczynniki wymiany co przy parowaniu
// z powierzchni cieczy (woda 1,2·10⁻³ kg/(m²·s·atm), etanol × 1,23 na kg — chem.js); ujemny — skropliny odparowują.
// Ciepło skraplania (woda 44, etanol 42,3 kJ/mol w 25 °C) ogrzewa powierzchnię, więc ścianki z czasem obsychają.
// Powierzchnie:
//  - ścianka nad cieczą — szkło (2500 kg/m³, grubość ścianki, ciepło właściwe 840 J/(kg·K)), grzane od gazu w środku
//    (konwekcja ok. 5 W/(m²·K)) i przewodzeniem szkła od linii cieczy (λ = 1,1 W/(m·K)), chłodzone powietrzem pracowni
//    (konwekcja i promieniowanie ok. 10 W/(m²·K));
//  - przykrycie (szkiełko zegarkowe, korek) — osobna masa i temperatura;
//  - zewnętrzne dno nad płomieniem — spaliny metanu (CH₄ + 2 O₂ → CO₂ + 2 H₂O) z nadmiarem powietrza λ ≈ 1,5 (szacunek:
//    powietrze pierwotne i zasysane) mają ok. 13 % pary wodnej (punkt rosy ok. 51 °C) — zimne naczynie na palniku
//    zachodzi mgłą, aż dno się ogrzeje.
// Skropliny trzymają się do ok. 0,1 kg/m² (warstewka kropel), nadmiar spływa do cieczy; mgiełka widoczna od ok. 0,02 kg/m².
// Para nad cieczą wraca też wprost do cieczy (k·A·p — razem z parowaniem z cieczy daje strumień k·A·(p_c − p)) i ucieka
// otworem (wymiana z powietrzem pracowni w czasie tau; pod szkiełkiem 10 razy wolniej, pod szczelnym korkiem wcale).
// createCondense() → stan; stepCondense(c, o, dt) → { back: { w (kg), e (mol) }, Q (J do cieczy), out: { w, e } (mol do pracowni) }

import { ENV } from './env.js';
import { psAnt, psE } from './chem.js';

const RG = 8.314, P0 = 101325;
// w — woda, e — etanol: M (kg/mol), L (J/mol), k (mol/(m²·s·atm)), p° (atm)
const SP = {
  w: { M: 0.018015, L: 44000, k: 1.2e-3 / 0.018015, ps: (T) => Math.min(1.2, psAnt(T)) },
  e: { M: 0.04607, L: 42300, k: 1.2e-3 * 1.23 / 0.04607, ps: (T) => Math.min(1.5, psE(T)) },
};
const KEYS = ['w', 'e'], HOLD = 0.1, FOG = 0.02;
export const psatW = SP.w.ps;
export const FLUE_H2O = 2 / (1 + 9.52 * 1.5);   // ułamek molowy pary wodnej w spalinach metanu przy λ = 1,5

const zero = () => ({ w: 0, e: 0 });
export function createCondense(Tair = ENV.T) { return { nv: zero(), Tw: Tair, Tc: Tair, mW: zero(), mC: zero(), mO: 0, hadCover: false }; }
// masa skroplin (kg)
export const massOf = (m) => m.w + m.e;

// osadzanie i odparowanie na powierzchni A o temperaturze T (m — skropliny w kg); zwraca ciepło (J)
function surface(c, m, A, T, pv, h) {
  const nW = m.w / SP.w.M, nE = m.e / SP.e.M, nT = nW + nE;
  let q = 0;
  for (const s of KEYS) {
    const S = SP[s], x = nT > 1e-12 ? (s === 'w' ? nW : nE) / nT : 1;   // bez kropel skrapla się to, czego para przekracza prężność czystej cieczy
    let J = S.k * A * (pv[s] - x * S.ps(T)) * h;
    if (J < 0) J = Math.max(J, -m[s] / S.M); else J = Math.min(J, c.nv[s] * 0.5);
    c.nv[s] -= J; m[s] += J * S.M; q += J * S.L;
  }
  return q;
}

// o: { Tl, Tair, As (m²), Vh (m³), Aw (m², ścianka nad cieczą), Hw (m, jej wysokość), per (m, obwód), t (m, grubość
//      szkła), tau (s, wymiana z pracownią), seal (0 — otwarte, 0,1 — szkiełko, 1 — korek), cover: null | { A, kg, cp },
//      evap: { w, e } (mol/s pary z cieczy), flue: null | { A, T } }
export function stepCondense(c, o, dt) {
  const out = { back: zero(), Q: 0, out: zero() }; if (dt <= 0) return out;
  const n = Math.max(1, Math.ceil(dt / 0.2)), h = dt / n, TK = o.Tl + 273.15, Vh = Math.max(2e-6, o.Vh);
  const Cw = Math.max(1e-4, o.Aw * o.t * 2500 * 840), G = 1.1 * o.per * o.t / Math.max(0.005, o.Hw / 2);
  const toBack = (m, f) => { for (const s of KEYS) { const d = m[s] * f; m[s] -= d; out.back[s] += s === 'w' ? d : d / SP.e.M; } };
  if (!o.cover) { if (c.hadCover) toBack(c.mC, 1); c.Tc = o.Tair; }
  c.hadCover = !!o.cover;
  const pv = () => { const k = RG * TK / (Vh * P0); return { w: c.nv.w * k, e: c.nv.e * k }; };
  for (let i = 0; i < n; i++) {
    for (const s of KEYS) c.nv[s] += ((o.evap && o.evap[s]) || 0) * h;
    let p = pv(); const P = p.w + p.e;
    if (P > ENV.P) { const f = 1 - ENV.P / P; for (const s of KEYS) { const ex = c.nv[s] * f; c.nv[s] -= ex; out.out[s] += ex; } p = pv(); }   // nadmiar wypycha powietrze
    // para wraca do cieczy (razem z parowaniem z cieczy: strumień netto k·A·(p_c − p))
    if (o.As > 0) for (const s of KEYS) { const d = Math.min(c.nv[s] * 0.5, SP[s].k * o.As * p[s] * h); c.nv[s] -= d; out.back[s] += s === 'w' ? d * SP.w.M : d; out.Q += d * SP[s].L; }
    // ścianka nad cieczą
    if (o.Aw > 1e-6) {
      const q = surface(c, c.mW, o.Aw, c.Tw, pv(), h);
      c.Tw += ((5 * o.Aw + G) * (o.Tl - c.Tw) * h - 10 * o.Aw * (c.Tw - o.Tair) * h + q) / Cw;
      const hold = HOLD * o.Aw, m = massOf(c.mW); if (m > hold) toBack(c.mW, (m - hold) / m * Math.min(1, h / 5));
    }
    // przykrycie
    if (o.cover) {
      const q = surface(c, c.mC, o.cover.A, c.Tc, pv(), h);
      c.Tc += (5 * o.cover.A * (o.Tl - c.Tc) * h - 10 * o.cover.A * (c.Tc - o.Tair) * h + q) / (o.cover.kg * o.cover.cp);
      const hold = HOLD * o.cover.A, m = massOf(c.mC); if (m > hold) toBack(c.mC, (m - hold) / m * Math.min(1, h / 5));
    }
    // wymiana z powietrzem pracowni przez otwór
    if (o.seal < 1) { const f = Math.min(1, h / (o.tau / Math.max(0.02, 1 - o.seal * 9))); for (const s of KEYS) { const d = c.nv[s] * f; c.nv[s] -= d; out.out[s] += d; } }
    // zewnętrzne dno nad płomieniem: para wodna ze spalin osiada, gdy dno jest zimniejsze od ich punktu rosy
    if (o.flue) { let J = SP.w.k * o.flue.A * (FLUE_H2O - psatW(o.flue.T)) * h; if (J < 0) J = Math.max(J, -c.mO / SP.w.M); c.mO += J * SP.w.M; out.Q += Math.max(0, J) * SP.w.L; }
    else if (c.mO > 0) { const J = SP.w.k * Math.PI * 1e-3 * psatW(o.Tl) * h; c.mO = Math.max(0, c.mO - J * SP.w.M); }
  }
  return out;
}
// zamglenie (0–1) z masy skroplin na powierzchni A (kg albo { w, e })
export const fogOf = (m, A) => { const kg = typeof m === 'number' ? m : massOf(m); return A > 1e-6 ? Math.min(1, kg / (A * FOG)) : 0; };
