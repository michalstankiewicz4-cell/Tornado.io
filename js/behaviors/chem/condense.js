// Skraplanie pary wodnej na powierzchniach naczynia (laboratorium chemiczne).
// Para z cieczy trafia do przestrzeni nad cieczą (prężność cząstkowa p_v z liczby moli i objętości). Na każdej
// powierzchni chłodniejszej od punktu rosy osiada woda: strumień J = k·A·(p_v − p_nas(T_pow)), k — ten sam
// współczynnik wymiany co przy parowaniu z powierzchni cieczy (1,2·10⁻³ kg/(m²·s·atm), mol: ÷ M wody); ujemny —
// skropliny odparowują. Ciepło skraplania (44 kJ/mol) ogrzewa powierzchnię, więc ścianki z czasem obsychają.
// Powierzchnie:
//  - ścianka nad cieczą — szkło (2500 kg/m³, grubość ścianki, ciepło właściwe 840 J/(kg·K)), grzane od gazu w środku
//    (konwekcja ok. 5 W/(m²·K)) i przewodzeniem szkła od linii cieczy (λ = 1,1 W/(m·K)), chłodzone powietrzem pracowni
//    (konwekcja i promieniowanie ok. 10 W/(m²·K));
//  - przykrycie (szkiełko zegarkowe, korek) — osobna masa i temperatura;
//  - zewnętrzne dno nad płomieniem — spaliny metanu (CH₄ + 2 O₂ → CO₂ + 2 H₂O) z nadmiarem powietrza λ ≈ 1,5 (szacunek:
//    powietrze pierwotne i zasysane) mają ok. 13 % pary wodnej (punkt rosy ok. 51 °C) — zimne naczynie na palniku
//    zachodzi mgłą, aż dno się ogrzeje.
// Skropliny trzymają się do ok. 0,1 kg/m² (warstewka kropel), nadmiar spływa do cieczy; mgiełka widoczna od ok. 0,02 kg/m².
// Para nad cieczą wraca też wprost do cieczy (k·A·p_v — razem z parowaniem z cieczy daje strumień k·A·(p_c − p_v)) i ucieka
// otworem (wymiana z powietrzem pracowni w czasie tau; pod szkiełkiem 10 razy wolniej, pod szczelnym korkiem wcale).
// createCondense() → stan; stepCondense(c, o, dt) → { back (kg wody do cieczy), Q (J do cieczy), out (mol do pracowni) }

import { psAnt } from './chem.js';

const RG = 8.314, P0 = 101325, MW = 0.018015, LV = 44000, KM = 1.2e-3 / MW;   // KM — mol/(m²·s·atm)
const HOLD = 0.1, FOG = 0.02;
// prężność pary wodnej nasyconej (atm) — równanie Antoine'a, to samo co przy parowaniu z powierzchni cieczy (chem.js)
export const psatW = (T) => Math.min(1.2, psAnt(T));
export const FLUE_H2O = 2 / (1 + 9.52 * 1.5);   // ułamek molowy pary wodnej w spalinach metanu przy λ = 1,5

export function createCondense(Tair = 20) { return { nv: 0, Tw: Tair, Tc: Tair, mW: 0, mC: 0, mO: 0, hadCover: false }; }

// o: { Tl, Tair, ps (atm, prężność wody nad cieczą), As (m²), Vh (m³), Aw (m², ścianka nad cieczą), Hw (m, jej wysokość),
//      per (m, obwód), t (m, grubość szkła), tau (s, wymiana z pracownią), seal (0 — otwarte, 0,1 — szkiełko, 1 — korek),
//      cover: null | { A, kg, cp }, evap (mol/s pary z cieczy), flue: null | { A, T } }
export function stepCondense(c, o, dt) {
  const out = { back: 0, Q: 0, out: 0 }; if (dt <= 0) return out;
  const n = Math.max(1, Math.ceil(dt / 0.2)), h = dt / n, TK = o.Tl + 273.15, Vh = Math.max(2e-6, o.Vh);
  const Cw = Math.max(1e-4, o.Aw * o.t * 2500 * 840), G = 1.1 * o.per * o.t / Math.max(0.005, o.Hw / 2);
  if (!o.cover) { if (c.hadCover && c.mC > 0) out.back += c.mC; c.mC = 0; c.Tc = o.Tair; }
  c.hadCover = !!o.cover;
  for (let i = 0; i < n; i++) {
    c.nv += (o.evap || 0) * h;
    let pv = c.nv * RG * TK / (Vh * P0);
    if (pv > 1) { const ex = c.nv - P0 * Vh / (RG * TK); c.nv -= ex; out.out += ex; pv = 1; }   // nadmiar wypycha powietrze z naczynia
    // para wraca do cieczy (razem z parowaniem z cieczy: strumień netto k·A·(p_c − p_v))
    if (o.As > 0) { const d = Math.min(c.nv * 0.5, KM * o.As * pv * h); c.nv -= d; out.back += d * MW; out.Q += d * LV; pv = c.nv * RG * TK / (Vh * P0); }
    // ścianka nad cieczą
    if (o.Aw > 1e-6) {
      let J = KM * o.Aw * (pv - psatW(c.Tw)) * h; if (J < 0) J = Math.max(J, -c.mW / MW); else J = Math.min(J, c.nv * 0.5);
      c.nv -= J; c.mW += J * MW;
      const q = 5 * o.Aw * (o.Tl - c.Tw) + G * (o.Tl - c.Tw) - 10 * o.Aw * (c.Tw - o.Tair);
      c.Tw += (q * h + J * LV) / Cw;
      const hold = HOLD * o.Aw; if (c.mW > hold) { const d = (c.mW - hold) * Math.min(1, h / 5); c.mW -= d; out.back += d; }
    }
    // przykrycie
    if (o.cover) {
      pv = c.nv * RG * TK / (Vh * P0);
      let J = KM * o.cover.A * (pv - psatW(c.Tc)) * h; if (J < 0) J = Math.max(J, -c.mC / MW); else J = Math.min(J, c.nv * 0.5);
      c.nv -= J; c.mC += J * MW;
      c.Tc += (5 * o.cover.A * (o.Tl - c.Tc) * h - 10 * o.cover.A * (c.Tc - o.Tair) * h + J * LV) / (o.cover.kg * o.cover.cp);
      const hold = HOLD * o.cover.A; if (c.mC > hold) { const d = (c.mC - hold) * Math.min(1, h / 5); c.mC -= d; out.back += d; }
    }
    // wymiana z powietrzem pracowni przez otwór
    if (o.seal < 1) { const d = c.nv * Math.min(1, h / (o.tau / Math.max(0.02, 1 - o.seal * 9))); c.nv -= d; out.out += d; }
    // zewnętrzne dno nad płomieniem: para ze spalin osiada, gdy dno jest zimniejsze od ich punktu rosy
    if (o.flue) { let J = KM * o.flue.A * (FLUE_H2O - psatW(o.flue.T)) * h; if (J < 0) J = Math.max(J, -c.mO / MW); c.mO += J * MW; out.Q += Math.max(0, J) * LV; }
    else if (c.mO > 0) { const J = KM * Math.PI * 1e-3 * psatW(o.Tl) * h; c.mO = Math.max(0, c.mO - J * MW); }
  }
  return out;
}
// zamglenie (0–1) z masy skroplin na powierzchni A
export const fogOf = (m, A) => (A > 1e-6 ? Math.min(1, m / (A * FOG)) : 0);
