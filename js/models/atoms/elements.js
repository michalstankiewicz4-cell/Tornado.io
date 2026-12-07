// AtomKit — pierwiastki: prawdziwa tablica Mendelejewa (118 pierwiastków, dane w elements-data.js — wygenerowane przez
// tools/atoms/build-elements.mjs). Model danych bez DOM i bez Three.js: z tego korzystają laboratorium atomowe, model
// atomu, rysowanie tablicy (js/render/atoms/table.js) i fizyka jądrowa (js/behaviors/nuclear/).
//   ELEMENTS[Z − 1] → { Z, symbol, name, namePl, mass, group, period, block, cat, predicted, config, phase, density, melt,
//     boil, en (elektroujemność), col, row (miejsce w tablicy: lantanowce i aktynowce w wierszach 9 i 10), shells }
//   element(Z) — pierwiastek albo null (Z poza 1…118); bySymbol('Fe'); CATS — kategorie (nazwa EN/PL, barwa);
//   PARTICLES — cząstki wiązki (proton, neutron, elektron) jako „nuklidy” { Z, A } (elektron: Z = −1, A = 0).
import { ROWS } from './elements-data.js';

export const ELEMENTS = Object.freeze(ROWS.map((r) => Object.freeze({
  Z: r[0], symbol: r[1], name: r[2], namePl: r[3], mass: r[4], group: r[5], period: r[6], block: r[7], cat: r[8], predicted: !!r[9],
  config: r[10], phase: r[11], density: r[12], melt: r[13], boil: r[14], en: r[15], col: r[16], row: r[17], shells: Object.freeze(r[18].slice()),
})));
const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.symbol.toLowerCase(), e]));
export const element = (Z) => (Number.isInteger(Z) && Z >= 1 && Z <= ELEMENTS.length ? ELEMENTS[Z - 1] : null);
export const bySymbol = (s) => (typeof s === 'string' ? BY_SYMBOL.get(s.trim().toLowerCase()) || null : null);
export const elementName = (Z, pl = false) => { const e = element(Z); return e ? (pl ? e.namePl : e.name) : ''; };

// kategorie: barwy kafelków tablicy (jasne i nasycone tak, żeby czarny symbol był czytelny; na ekranie CRT — fosfor)
export const CATS = Object.freeze({
  alkali: { name: 'Alkali metals', namePl: 'Litowce', color: '#f2a65a' },
  'alkaline-earth': { name: 'Alkaline earth metals', namePl: 'Berylowce', color: '#f5d06b' },
  transition: { name: 'Transition metals', namePl: 'Metale przejściowe', color: '#e9b6a8' },
  'post-transition': { name: 'Post-transition metals', namePl: 'Metale bloku p', color: '#b9c7d6' },
  metalloid: { name: 'Metalloids', namePl: 'Półmetale', color: '#a7d7b0' },
  nonmetal: { name: 'Reactive nonmetals', namePl: 'Niemetale', color: '#9fd3e6' },
  halogen: { name: 'Halogens', namePl: 'Fluorowce', color: '#c4e48b' },
  noble: { name: 'Noble gases', namePl: 'Helowce (gazy szlachetne)', color: '#c9b3ea' },
  lanthanide: { name: 'Lanthanides', namePl: 'Lantanowce', color: '#f0b3d2' },
  actinide: { name: 'Actinides', namePl: 'Aktynowce', color: '#e6a0a0' },
  unknown: { name: 'Unknown properties', namePl: 'Właściwości nieznane', color: '#d4d4d4' },
});

// cząstki wiązki: proton (jądro wodoru-1), neutron, elektron; jony — jądra pierwiastków (np. ⁴He, czyli cząstka α)
export const PARTICLES = Object.freeze({
  p: { Z: 1, A: 1, symbol: 'p', name: 'Proton', namePl: 'Proton' },
  n: { Z: 0, A: 1, symbol: 'n', name: 'Neutron', namePl: 'Neutron' },
  e: { Z: -1, A: 0, symbol: 'e⁻', name: 'Electron', namePl: 'Elektron' },
});
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
// zapis nuklidu: ⁴He, ²³⁸U, ¹H; neutron — n, elektron — e⁻
export function nuclideLabel(Z, A) {
  if (Z === 0 && A === 1) return 'n';
  if (Z === -1) return 'e⁻';
  const e = element(Z); if (!e) return `Z=${Z} A=${A}`;
  return String(A).split('').map((d) => SUP[d]).join('') + e.symbol;
}
