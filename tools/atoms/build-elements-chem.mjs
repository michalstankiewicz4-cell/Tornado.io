#!/usr/bin/env node
// Tablica pierwiastków · właściwości chemiczne → js/models/atoms/elements-chem.js (uzupełnienie AtomKit: elements-data.js).
// Z zestawienia Periodic-Table-JSON (github.com/Bowserinator/Periodic-Table-JSON, licencja CC BY-SA 3.0): molowa
// pojemność cieplna, powinowactwo elektronowe, energie jonizacji (I, II, III), promień atomowy (empiryczny albo
// obliczony), wygląd (opis angielski). Ręcznie (tablice chemiczne, wartości 25 °C): typowe stopnie utlenienia,
// potencjał standardowy głównej pary redoks (V względem wodoru), wygląd po polsku i barwa substancji prostej (sRGB).
//   curl -o /tmp/elements.json https://raw.githubusercontent.com/Bowserinator/Periodic-Table-JSON/master/PeriodicTableJSON.json
//   node tools/atoms/build-elements-chem.mjs /tmp/elements.json
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// symbol: [stopnie utlenienia, para redoks [jon, ładunek, E° V] albo [opis pary, E° V], wygląd PL, barwa]
const L = (E) => ['+3', ['3+', 3, E], 'srebrzysty metal ziem rzadkich', '#c4c4c0'];
const CHEM = {
  H: ['−1, +1', ['2 H⁺/H₂', 0], 'bezbarwny, bezwonny gaz', null], He: ['0', null, 'bezbarwny gaz szlachetny', null],
  Li: ['+1', ['+', 1, -3.04], 'miękki, srebrzystobiały metal', '#c8c8c4'], Be: ['+2', ['2+', 2, -1.85], 'stalowoszary, twardy metal', '#9fa3a6'],
  B: ['+3', null, 'czarnobrązowy, twardy półmetal', '#3a3430'], C: ['−4, +2, +4', null, 'grafit — czarny, diament — bezbarwny', '#2b2b2b'],
  N: ['−3, +3, +5', null, 'bezbarwny gaz', null], O: ['−2', ['O₂/H₂O', 1.23], 'bezbarwny gaz (ciekły — bladoniebieski)', null],
  F: ['−1', ['F₂/F⁻', 2.87], 'bladożółty gaz', '#e8e6a0'], Ne: ['0', null, 'bezbarwny gaz (w wyładowaniu — czerwonopomarańczowy)', null],
  Na: ['+1', ['+', 1, -2.71], 'miękki, srebrzysty metal (kroi się nożem)', '#d8d8d4'], Mg: ['+2', ['2+', 2, -2.37], 'srebrzystobiały, lekki metal', '#c9cbcd'],
  Al: ['+3', ['3+', 3, -1.66], 'srebrzysty, lekki metal pokryty tlenkiem', '#d3d5d8'], Si: ['−4, +4', null, 'ciemnoszary, błyszczący półmetal', '#5d6066'],
  P: ['−3, +3, +5', null, 'biały (woskowy, świeci w ciemności) albo czerwony (proszek)', '#ece4cc'], S: ['−2, +4, +6', ['S/S²⁻', -0.48], 'żółte, kruche ciało stałe', '#e8d23a'],
  Cl: ['−1, +1, +5, +7', ['Cl₂/Cl⁻', 1.36], 'żółtozielony gaz', '#c8d870'], Ar: ['0', null, 'bezbarwny gaz', null],
  K: ['+1', ['+', 1, -2.93], 'miękki, srebrzysty metal (szybko matowieje)', '#d0d2d4'], Ca: ['+2', ['2+', 2, -2.87], 'srebrzystoszary metal', '#bfc1bd'],
  Sc: ['+3', ['3+', 3, -2.08], 'srebrzystobiały metal', '#cfd0cf'], Ti: ['+2, +3, +4', ['2+', 2, -1.63], 'srebrzystoszary metal', '#a9aaad'],
  V: ['+2, +3, +4, +5', ['2+', 2, -1.18], 'stalowoszary metal', '#a3a6aa'], Cr: ['+2, +3, +6', ['3+', 3, -0.74], 'srebrzysty, twardy, lśniący metal', '#c4c8cc'],
  Mn: ['+2, +4, +7', ['2+', 2, -1.18], 'srebrzystoszary, kruchy metal', '#a5a3a0'], Fe: ['+2, +3', ['2+', 2, -0.44], 'srebrzystoszary metal (rdzewieje)', '#8e9094'],
  Co: ['+2, +3', ['2+', 2, -0.28], 'srebrzystoszary metal z niebieskawym odcieniem', '#a6a9b0'], Ni: ['+2', ['2+', 2, -0.26], 'srebrzysty metal', '#b8b6ae'],
  Cu: ['+1, +2', ['2+', 2, 0.34], 'czerwonozłocisty (miedziany) metal', '#c87850'], Zn: ['+2', ['2+', 2, -0.76], 'niebieskawoszary metal', '#b4bac2'],
  Ga: ['+3', ['3+', 3, -0.53], 'srebrzystoniebieskawy metal, topi się w dłoni', '#c7ccd6'], Ge: ['−4, +2, +4', null, 'szarobiały, błyszczący półmetal', '#9a9c9e'],
  As: ['−3, +3, +5', null, 'szary, metaliczny (arsen szary)', '#7c7f82'], Se: ['−2, +4, +6', null, 'szary metaliczny albo czerwony proszek', '#6b6060'],
  Br: ['−1, +1, +5', ['Br₂/Br⁻', 1.07], 'ciemnobrunatna ciecz o czerwonobrunatnych parach', '#7a1a08'], Kr: ['0', null, 'bezbarwny gaz', null],
  Rb: ['+1', ['+', 1, -2.98], 'miękki, srebrzystobiały metal', '#d0d0cc'], Sr: ['+2', ['2+', 2, -2.89], 'srebrzystobiały metal, żółknie na powietrzu', '#d6d1c4'],
  Y: ['+3', ['3+', 3, -2.37], 'srebrzysty metal', '#c8c8c6'], Zr: ['+4', ['4+', 4, -1.45], 'szarobiały metal', '#bdbdb8'],
  Nb: ['+3, +5', null, 'szary, błyszczący metal', '#a8acb4'], Mo: ['+4, +6', null, 'srebrzystoszary metal', '#a9abad'],
  Tc: ['+4, +7', null, 'srebrzystoszary metal (promieniotwórczy)', '#a0a2a4'], Ru: ['+3, +4', null, 'srebrzystobiały, twardy metal', '#b8b9ba'],
  Rh: ['+3', null, 'srebrzystobiały metal', '#c6c7c8'], Pd: ['+2, +4', ['2+', 2, 0.95], 'srebrzystobiały metal', '#c3c1bb'],
  Ag: ['+1', ['+', 1, 0.80], 'lśniący, srebrzystobiały metal', '#d9d9d9'], Cd: ['+2', ['2+', 2, -0.40], 'srebrzystoniebieskawy, miękki metal', '#bfc3c8'],
  In: ['+3', ['3+', 3, -0.34], 'srebrzystobiały, bardzo miękki metal', '#c4c4c6'], Sn: ['+2, +4', ['2+', 2, -0.14], 'srebrzystobiały metal (cyna biała)', '#c8c8c6'],
  Sb: ['−3, +3, +5', null, 'srebrzystoszary, kruchy półmetal', '#a6a8aa'], Te: ['−2, +4, +6', null, 'srebrzystoszary, kruchy półmetal', '#9a9a9a'],
  I: ['−1, +1, +5, +7', ['I₂/I⁻', 0.54], 'fioletowoczarne kryształy o fioletowych parach', '#3a2a40'], Xe: ['0, +2, +4, +6', null, 'bezbarwny gaz', null],
  Cs: ['+1', ['+', 1, -3.03], 'złocisty, bardzo miękki metal', '#d8c88a'], Ba: ['+2', ['2+', 2, -2.91], 'srebrzystobiały metal', '#c6c6c0'],
  La: ['+3', ['3+', 3, -2.38], 'srebrzystobiały metal', '#c8c8c4'], Ce: ['+3, +4', ['3+', 3, -2.34], 'stalowoszary metal', '#b8b8b4'],
  Pr: L(-2.35), Nd: L(-2.32), Pm: L(-2.30), Sm: ['+2, +3', ['3+', 3, -2.30], 'srebrzysty metal ziem rzadkich', '#c4c4c0'], Eu: ['+2, +3', ['3+', 3, -1.99], 'srebrzysty metal ziem rzadkich', '#c4c4c0'],
  Gd: L(-2.28), Tb: L(-2.31), Dy: L(-2.29), Ho: L(-2.33), Er: L(-2.33), Tm: L(-2.32), Yb: ['+2, +3', ['3+', 3, -2.19], 'srebrzysty metal ziem rzadkich', '#c4c4c0'], Lu: L(-2.28),
  Hf: ['+4', ['4+', 4, -1.55], 'srebrzystoszary metal', '#b0b0ae'], Ta: ['+5', null, 'szaroniebieskawy metal', '#a0a4ae'],
  W: ['+4, +6', null, 'stalowoszary metal (najwyższa temperatura topnienia)', '#9c9fa4'], Re: ['+4, +7', null, 'srebrzystoszary metal', '#a8a9ac'],
  Os: ['+4, +8', null, 'niebieskawoszary metal (najgęstszy pierwiastek)', '#9aa2b0'], Ir: ['+3, +4', null, 'srebrzystobiały metal', '#c6c7ca'],
  Pt: ['+2, +4', ['2+', 2, 1.18], 'srebrzystobiały, szlachetny metal', '#cfd0d2'], Au: ['+1, +3', ['3+', 3, 1.50], 'złoty, szlachetny metal', '#e6be5a'],
  Hg: ['+1, +2', ['2+', 2, 0.85], 'srebrzysta ciecz', '#d4d6d8'], Tl: ['+1, +3', ['+', 1, -0.34], 'szary, miękki metal', '#a0a2a4'],
  Pb: ['+2, +4', ['2+', 2, -0.13], 'niebieskawoszary, miękki metal', '#8a8d94'], Bi: ['+3, +5', ['3+', 3, 0.31], 'srebrzysty metal z różowawym odcieniem', '#c8b8b8'],
  Po: ['+2, +4', null, 'srebrzysty metal (silnie promieniotwórczy)', '#a8a8a8'], At: ['−1, +1', null, 'wygląd nieznany (promieniotwórczy)', null],
  Rn: ['0', null, 'bezbarwny gaz (promieniotwórczy)', null], Fr: ['+1', null, 'wygląd nieznany (promieniotwórczy)', null],
  Ra: ['+2', ['2+', 2, -2.92], 'srebrzystobiały metal (promieniotwórczy)', '#d0d0c8'], Ac: ['+3', null, 'srebrzysty metal (promieniotwórczy, świeci)', '#c8c8c4'],
  Th: ['+4', ['4+', 4, -1.90], 'srebrzysty metal (promieniotwórczy)', '#b4b4b0'], Pa: ['+5', null, 'srebrzysty metal (promieniotwórczy)', '#b4b4b0'],
  U: ['+3, +4, +6', ['3+', 3, -1.80], 'srebrzystoszary metal (promieniotwórczy)', '#a8a8a4'], Np: ['+3, +4, +5', null, 'srebrzysty metal (promieniotwórczy)', '#acacac'],
  Pu: ['+3, +4', ['3+', 3, -2.0], 'srebrzysty metal (promieniotwórczy)', '#acacac'], Am: ['+3', null, 'srebrzystobiały metal (promieniotwórczy)', '#c0c0bc'],
};
const src = JSON.parse(readFileSync(process.argv[2] || '/tmp/elements.json', 'utf8')).elements.filter((e) => e.number <= 118);
if (src.length !== 118) throw new Error('expected 118 elements, got ' + src.length);
const r = (v, d) => (v == null || !Number.isFinite(+v) ? null : +(+v).toFixed(d));
const rad = (e) => { const a = e.atomic_radii || {}; const v = (a.empirical || a.calculated || a.metallic || [])[0]; return v == null ? null : +v; };
const rows = src.map((e) => {
  const c = CHEM[e.symbol] || [null, null, null, null], ie = e.ionization_energies || [];
  let red = null; if (c[1]) red = typeof c[1][0] === 'string' && c[1].length === 3 ? [e.symbol + c[1][0], c[1][1], c[1][2]] : [c[1][0], 0, c[1][1]];
  return [e.number, r(e.molar_heat, 2), r(e.electron_affinity, 1), r(ie[0], 1), r(ie[1], 1), r(ie[2], 1), rad(e), c[0], red, c[2], e.appearance || null, c[3]];
});
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'js', 'models', 'atoms', 'elements-chem.js');
writeFileSync(OUT, `// Wygenerowane: node tools/atoms/build-elements-chem.mjs (źródła i licencja w nagłówku skryptu). Nie edytować ręcznie.
// Uzupełnienie AtomKit (elements-data.js) o właściwości chemiczne:
// [Z, molowa pojemność cieplna J/(mol·K), powinowactwo elektronowe kJ/mol, energie jonizacji I, II, III kJ/mol,
//  promień atomowy pm, typowe stopnie utlenienia, para redoks [jon (np. "Na+") albo opis, ładunek (0 — opis), E° V],
//  wygląd PL, wygląd EN, barwa substancji prostej (sRGB albo null — bezbarwna)]
export const CHEM_ROWS = [
${rows.map((x) => '  ' + JSON.stringify(x)).join(',\n')},
];
`);
console.log('elements-chem.js:', rows.length, 'pierwiastków');
