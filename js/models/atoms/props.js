// Pierwiastek z właściwościami chemicznymi: AtomKit (elements.js) + uzupełnienie (elements-chem.js).
//   props(Z | 'Na') → { ...pierwiastek AtomKit, cpMol, ea, ie: [I, II, III], radius, ox, redox: { ion, n, E, label },
//     look, lookEn, color (sRGB albo null) } albo null
//   phaseAt(e, T °C) → 'solid' | 'liquid' | 'gas' | null (z temperatur topnienia i wrzenia pod ciśnieniem 1 atm;
//     węgiel i arsen sublimują)
import { ELEMENTS, element, bySymbol } from './elements.js';
import { CHEM_ROWS } from './elements-chem.js';

const SUP = { '+': '⁺', '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (s) => s.replace(/[0-9+-]/g, (c) => SUP[c]);
const BY_Z = new Map(CHEM_ROWS.map((r) => [r[0], r]));
const CACHE = new Map();
export function props(q) {
  const e = typeof q === 'number' ? element(q) : bySymbol(q); if (!e) return null;
  if (CACHE.has(e.Z)) return CACHE.get(e.Z);
  const r = BY_Z.get(e.Z) || [];
  let redox = null;
  if (r[8]) { const [ion, n, E] = r[8]; redox = n ? { ion, n, E, label: `${e.symbol}${sup(ion.slice(e.symbol.length))}/${e.symbol}` } : { ion: null, n: 0, E, label: ion }; }
  const o = Object.freeze({ ...e, cpMol: r[1] ?? null, ea: r[2] ?? null, ie: [r[3] ?? null, r[4] ?? null, r[5] ?? null], radius: r[6] ?? null, ox: r[7] || null, redox, look: r[9] || null, lookEn: r[10] || null, color: r[11] || null });
  CACHE.set(e.Z, o); return o;
}
export const allProps = () => ELEMENTS.map((e) => props(e.Z));
export function phaseAt(e, T) {
  if (!e || e.melt == null) return null;
  const K = T + 273.15;
  if (e.boil != null && e.boil <= e.melt) return K < e.boil ? 'solid' : 'gas';   // sublimacja (C, As)
  if (K < e.melt) return 'solid';
  if (e.boil == null || K < e.boil) return 'liquid';
  return 'gas';
}
