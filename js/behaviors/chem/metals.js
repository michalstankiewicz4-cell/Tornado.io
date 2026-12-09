// Metale w naczyniach laboratorium chemicznego. Reakcje nie są wpisane parami — wynikają z ogólnych reguł i danych:
// - pierwiastek (AtomKit + elements-chem: masa molowa, gęstość, temperatury topnienia i wrzenia, ciepło molowe,
//   potencjał standardowy E° głównej pary redoks),
// - substancje (substances.js: entalpie tworzenia jonów, tlenków, wody — z nich ΔrH każdej reakcji),
// - klasy reakcji: metal z wodą i z kwasem (wypiera wodór, gdy E° metalu leży poniżej potencjału wodoru przy danym
//   pH o więcej niż nadnapięcie wydzielania wodoru na tym metalu), z etanolem (litowce), wypieranie metalu
//   szlachetniejszego z roztworu (E° pary jonu w roztworze — z równaniem Nernsta — wyższe niż E° metalu), spalanie
//   w powietrzu (tlenek z bazy), utlenianie na gorąco (nalot), tlenki z wodą (rozpuszczalne → jony, np. CaO, Na₂O₂;
//   nierozpuszczalne → osad). Skład produktów — z zapisu równania.
// Parametry kinetyczne (szybkość na jednostkę powierzchni, nadnapięcie wodoru, warstewka wodorotlenku albo tlenku)
// są danymi pierwiastka, jak w tablicach: termodynamika mówi, czy reakcja zachodzi i z jakim ciepłem, kinetyka — jak
// szybko. Kawałek ma masę, temperaturę i udział fazy ciekłej (ciepło topnienia; gal się przechładza — krzepnie po
// zarodkowaniu, oddając ciepło topnienia). Pływa albo tonie z gęstości (z pęcherzykami wodoru), pływający krąży pchany
// wodorem; ciepło reakcji częściowo zostaje w kawałku (sód topi się w kulkę, potas zapala się nad wodą), za duży
// płonący kawałek wybucha. Rtęć paruje (prężność par z Clausiusa–Clapeyrona), pod wodą nie.
// piece(sym, kg, T) → kawałek; stepMetals(S, dt) → zdarzenia; METALS — dane; METAL_EQ — równania do panelu.
import { bySymbol } from '../../models/atoms/elements.js';
import { props } from '../../models/atoms/props.js';
import { FLAME_SALTS, orgRho } from './chem.js';
import { rxn, SUBST, parseRxn } from './substances.js';

const RG = 8.314, F = 96485;
const fromAtoms = (sym, o) => {
  const e = bySymbol(sym), p = props(sym), M = e.mass / 1000;
  return { sym, Z: e.Z, name: e.namePl, nameEn: e.name, M, rhoS: e.density * 1000, mp: e.melt - 273.15, bp: e.boil - 273.15, cp: (p.cpMol || 25) / M,
    E: p.redox ? p.redox.E : null, n: p.redox ? p.redox.n : 0, ion: p.redox && p.redox.ion ? p.redox.ion : null, ...o };
};
// Dane poza AtomKit:
//  rhoL — gęstość cieczy, Lf — ciepło topnienia (J/kg), cp — nadpisane tam, gdzie zmierzone w kg; kw, ke — szybkość z wodą
//  i etanolem w 20 °C (mol/(m²·s) zwilżonej powierzchni), EaW — energia aktywacji z wodą, film — ułamek szybkości z wodą
//  pod warstewką wodorotlenku (w roztworze zasadowym); kA — z kwasem (mol/(m²·s) na 1 mol/dm³ H⁺), eta — nadnapięcie
//  wydzielania wodoru (V); kd — wypieranie metalu z roztworu (mol/(m²·s) na 1 mol/dm³ jonu, ograniczone dyfuzją);
//  passive — warstewka tlenku (glin: w kwasie znika w ok. minutę, w wodzie i na powietrzu chroni); dHe — ciepło
//  z etanolem (szacunek, J/mol); ox — tlenek: wzór w bazie, mol tlenku na mol metalu, równanie z wodą (rozpuszczalny)
//  albo brak (osad); ignW — zapłon nad wodą (pary metalu ok. 100 Pa, °C); ignAir — zapłon w powietrzu (°C); burnT —
//  temperatura płonącego metalu; kb — spalanie (mol/(m²·s) w powietrzu); hotOx — początek utleniania na gorąco (°C);
//  tarnish, tauOx — barwa nalotu, matowienie w powietrzu (s); boom — masa wrzuconego kawałka, od której płonący wybucha
//  na wodzie (kg); puddle — grubość kałuży stopionego metalu (m); store — przechowywanie; stock — g w słoiku
const ALK = (o) => ({ alkali: true, eta: 0, kA: 0, kd: 0, film: 1, EaW: 20000, ...o });
export const METALS = {
  Li: fromAtoms('Li', ALK({ rhoL: 512, cp: 3582, Lf: 432e3, kw: 8.5, ke: 0.2, dHe: 150e3, ignW: 640, ignAir: 190, burnT: 1300, kb: 8,
    ox: { k: 'Li2O', per: 0.5, aq: 'Li2O(s) + H2O(l) -> 2 Li+(aq) + 2 OH-(aq)' }, flame: FLAME_SALTS.LiCl.col, col: [0.8, 0.8, 0.78], tarnish: [0.16, 0.16, 0.17], tauOx: 900, puddle: 0.006, boom: Infinity, store: 'oil', stock: 10 })),
  Na: fromAtoms('Na', ALK({ rhoL: 927, cp: 1228, Lf: 113e3, kw: 25, ke: 0.34, dHe: 135e3, ignW: 440, ignAir: 125, burnT: 900, kb: 12,
    ox: { k: 'Na2O2', per: 0.5, aq: 'Na2O2(s) + 2 H2O(l) -> 2 Na+(aq) + 2 OH-(aq) + H2O2(aq)' }, flame: FLAME_SALTS.NaCl.col, col: [0.86, 0.86, 0.84], tarnish: [0.78, 0.77, 0.73], tauOx: 90, puddle: 0.006, boom: 1.0e-3, store: 'oil', stock: 25 })),
  K: fromAtoms('K', ALK({ rhoL: 828, cp: 757, Lf: 59.6e3, kw: 40, ke: 1.1, dHe: 140e3, ignW: 330, ignAir: 70, burnT: 850, kb: 15,
    ox: { k: 'KO2', per: 1, aq: '2 KO2(s) + 2 H2O(l) -> 2 K+(aq) + 2 OH-(aq) + H2O2(aq) + O2(g)' }, flame: FLAME_SALTS.KCl.col, col: [0.83, 0.84, 0.85], tarnish: [0.42, 0.44, 0.58], tauOx: 15, puddle: 0.006, boom: 0.5e-3, store: 'oil', stock: 10 })),
  Ca: fromAtoms('Ca', { rhoL: 1378, Lf: 8540 / 0.04008, kw: 0.5, EaW: 30000, film: 0.6, kA: 3, eta: 0.3, kd: 0, ke: 0.01, dHe: 120e3, ignAir: 790, burnT: 1400, kb: 6,
    ox: { k: 'CaO', per: 1, aq: 'CaO(s) + H2O(l) -> Ca2+(aq) + 2 OH-(aq)' }, flame: FLAME_SALTS.CaCl2.col, col: [0.82, 0.82, 0.8], tarnish: [0.62, 0.62, 0.58], tauOx: 1800, puddle: 0.006, store: 'jar', stock: 25 }),
  // kA: 0,1 g wstążki (ok. 6,6 cm²) roztwarza się w 1 mol/dm³ HCl w ok. pół minuty — ok. 0,2 mol/(m²·s)
  Mg: fromAtoms('Mg', { rhoL: 1584, Lf: 8480 / 0.02431, kw: 0.1, EaW: 70000, film: 0.003, kA: 0.2, eta: 0.3, kd: 0.03, ignAir: 470, burnT: 2500, kb: 3,
    ox: { k: 'MgO', per: 1 }, flame: [1, 1, 1], col: [0.9, 0.9, 0.9], tarnish: [0.55, 0.55, 0.53], tauOx: 1e5, hotOx: 300, puddle: 0.006, store: 'jar', stock: 25 }),
  Al: fromAtoms('Al', { rhoL: 2375, Lf: 10710 / 0.02698, kw: 0.3, EaW: 40000, film: 0.01, kA: 1, eta: 0.4, kd: 0.03, passive: true, ox: { k: 'Al2O3', per: 0.5 },
    col: [0.91, 0.92, 0.92], tarnish: [0.72, 0.72, 0.72], tauOx: 1e5, hotOx: 500, puddle: 0.006, store: 'jar', stock: 25 }),
  Zn: fromAtoms('Zn', { rhoL: 6570, Lf: 7320 / 0.06538, kA: 0.5, eta: 0.7, kd: 0.03, ox: { k: 'ZnO', per: 1 }, col: [0.66, 0.8, 0.84], tarnish: [0.55, 0.58, 0.6], tauOx: 1e5, hotOx: 350, puddle: 0.006, store: 'jar', stock: 50 }),
  Fe: fromAtoms('Fe', { rhoL: 6980, Lf: 13810 / 0.05585, kA: 0.15, eta: 0.35, kd: 0.03, ox: { k: 'Fe3O4', per: 1 / 3 }, col: [0.56, 0.57, 0.58], tarnish: [0.09, 0.09, 0.1], tauOx: 1e5, hotOx: 300, puddle: 0.006, store: 'jar', stock: 50 }),
  Cu: fromAtoms('Cu', { rhoL: 8020, Lf: 13260 / 0.06355, eta: 0.2, kd: 0.03, ox: { k: 'CuO', per: 1 }, col: [0.95, 0.64, 0.54], tarnish: [0.12, 0.08, 0.07], tauOx: 1e5, hotOx: 220, puddle: 0.006, store: 'jar', stock: 50 }),
  Ga: fromAtoms('Ga', { rhoL: 6095, cp: 371, Lf: 80.1e3, super: true, kA: 0.02, eta: 0.4, kd: 0.01, ox: { k: 'Ga2O3', per: 0.5 }, col: [0.78, 0.8, 0.86], puddle: 0.005, store: 'jar', stock: 25 }),
  Hg: fromAtoms('Hg', { rhoS: 14184, rhoL: 13534, cp: 140, Lf: 11.4e3, Lv: 59.1e3, col: [0.88, 0.89, 0.9], puddle: 0.0036, store: 'vial', stock: 100 }),
};
export const ALKALI = ['Li', 'Na', 'K'];
export const SHELF = ['Li', 'Na', 'K', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ga', 'Hg'];
const reactive = (D) => !!(D.kw || D.kA || D.kd || D.ke);
// utleniacze w roztworze dla wypierania: jon (klucz SPECIES), elektrony, E° pary (V, z tablicy pierwiastków), produkt
export const OXIDANTS = [
  // tree — kryształy rosnące na pokrytej już powierzchni („drzewko”): srebro igłami (dendryty), ołów błyszczącymi blaszkami
  { ion: 'Ag+', ne: 1, E: props('Ag').redox.E, solid: 'Ag', db: 'Ag+(aq)', prod: 'Ag(s)', tree: 'needle' },
  { ion: 'Cu2+', ne: 2, E: props('Cu').redox.E, solid: 'Cu', db: 'Cu2+(aq)', prod: 'Cu(s)' },
  { ion: 'Fe3+', ne: 1, E: 0.77, aq: 'Fe2+', db: 'Fe3+(aq)', prod: 'Fe2+(aq)' },
  { ion: 'Pb2+', ne: 2, E: props('Pb').redox.E, solid: 'Pb', db: 'Pb2+(aq)', prod: 'Pb(s)', tree: 'plate' },
  { ion: 'Fe2+', ne: 2, E: props('Fe').redox.E, solid: 'Fe', db: 'Fe2+(aq)', prod: 'Fe(s)' },
  { ion: 'Zn2+', ne: 2, E: props('Zn').redox.E, solid: 'Zn', db: 'Zn2+(aq)', prod: 'Zn(s)' },
];

/* ---------------- równania do panelu ---------------- */
const SUBD = '₀₁₂₃₄₅₆₇₈₉', SUPC = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻' };
export function nice(k, prod = true) {
  const ph = /\((aq|s|l|g)\)$/.exec(k); let f = k.replace(/\((aq|s|l|g)\)$/, ''), ch = '';
  const m = /(\d?[+-])$/.exec(f); if (m) { ch = m[1]; if (ch.length === 2 && !(/[0-9)]\d[+-]$/.test(f) || ch[1] === '+')) ch = ch[1]; f = f.slice(0, -ch.length); }
  return f.replace(/\d/g, (c) => SUBD[+c]) + [...ch].map((c) => SUPC[c]).join('') + (prod && ph && ph[1] === 'g' ? '↑' : '');
}
const intMul = (str) => { const { left, right } = parseRxn(str), c = [...left, ...right].map(([n]) => n); for (let d = 1; d <= 6; d++) if (c.every((x) => Math.abs(x * d - Math.round(x * d)) < 1e-6)) return d; return 1; };
export function prettyRxn(str) { const { left, right } = parseRxn(str), d = intMul(str), side = (a, pr) => a.map(([n, k]) => { const x = Math.round(n * d); return (x === 1 ? '' : x + ' ') + nice(k, pr); }).join(' + '); return `${side(left, false)} → ${side(right, true)}`; }
export const METAL_EQ = {};
const NAMES = {
  Li_w: ['lit z wodą — spokojnie musuje', 'lithium with water — fizzes calmly'], Na_w: ['sód z wodą — topi się w kulkę i krąży', 'sodium with water — melts into a ball and skates'],
  K_w: ['potas z wodą — zapala się (fioletowy płomień)', 'potassium with water — ignites (lilac flame)'], Na_e: ['sód z etanolem (etanolan sodu) — wolno', 'sodium with ethanol (sodium ethoxide) — slowly'],
};
const EN = { Li: 'lithium', Na: 'sodium', K: 'potassium', Ca: 'calcium', Mg: 'magnesium', Al: 'aluminium', Zn: 'zinc', Fe: 'iron', Cu: 'copper', Ga: 'gallium', Hg: 'mercury', Ag: 'silver', Pb: 'lead' };
const PLD = { Ag: 'srebro', Cu: 'miedź', Pb: 'ołów', Fe: 'żelazo', Zn: 'cynk' };
const reg = (key, eq, pl, en, dH) => { if (!METAL_EQ[key]) METAL_EQ[key] = { eq, name: (NAMES[key] || [pl])[0], nameEn: (NAMES[key] || [0, en])[1], dH: dH == null ? null : +(dH / 1000).toFixed(1) }; };
// zapisy reakcji metalu (na mol metalu) i ich ΔrH (J/mol) — liczone raz
const RS = new Map();
function reactions(sym) {
  if (RS.has(sym)) return RS.get(sym);
  const D = METALS[sym], o = { water: null, acid: null, disp: {}, burn: null, ash: null }, n = D.n, ionK = D.ion ? D.ion + '(aq)' : null, el = `${sym}(s)`, pl = D.name, en = EN[sym];
  if (ionK && SUBST[ionK] && SUBST[el]) {
    const w = `${el} + ${n} H2O(l) -> ${ionK} + ${n} OH-(aq) + ${n / 2} H2(g)`, a = `${el} + ${n} H+(aq) -> ${ionK} + ${n / 2} H2(g)`;
    o.water = { str: w, dH: rxn(w).dH }; o.acid = { str: a, dH: rxn(a).dH };
    reg(sym + '_w', prettyRxn(w), `${pl} z wodą — wypiera wodór`, `${en} with water — displaces hydrogen`, o.water.dH);
    reg(sym + '_a', prettyRxn(a), `${pl} z kwasem — wypiera wodór`, `${en} with acid — displaces hydrogen`, o.acid.dH);
    for (const X of OXIDANTS) {
      if (X.ion === D.ion || !SUBST[X.prod]) continue;
      const k = n / X.ne, str = `${el} + ${k} ${X.db} -> ${ionK} + ${k} ${X.prod}`;
      o.disp[X.ion] = { str, dH: rxn(str).dH, k };
      reg(`${sym}_d_${X.ion}`, prettyRxn(str), X.solid ? `${pl} wypiera ${PLD[X.solid]} z roztworu` : `${pl} redukuje żelazo(III) do żelaza(II)`, X.solid ? `${en} displaces ${EN[X.solid]} from the solution` : `${en} reduces iron(III) to iron(II)`, o.disp[X.ion].dH);
    }
  }
  if (D.ox && SUBST[D.ox.k + '(s)']) {
    const nO = (/O(\d*)/.exec(D.ox.k)[1] || 1) * 1, o2 = D.ox.per * nO / 2, b = `${el} + ${o2} O2(g) -> ${D.ox.per} ${D.ox.k}(s)`;
    o.burn = { str: b, dH: rxn(b).dH, o2 }; reg(sym + '_air', prettyRxn(b), D.ignAir ? `spalanie: ${pl}` : `utlenianie na gorąco: ${pl}`, D.ignAir ? `${en} burning` : `${en} oxidising when hot`, o.burn.dH);
    if (D.ox.aq) {
      const { left, right } = parseRxn(D.ox.aq), perOx = left.find(([, k]) => k === D.ox.k + '(s)')[0], sp = {}; let o2out = 0;
      for (const [c, k] of right) { if (k === 'O2(g)') o2out += c / perOx; else if (k !== 'OH-(aq)' && k !== 'H2O(l)') sp[k.replace(/\(aq\)$/, '')] = c / perOx; }
      o.ash = { dH: rxn(D.ox.aq).dH / perOx, sp, o2: o2out }; reg(sym + '_ash', prettyRxn(D.ox.aq), `${nice(D.ox.k)} z wodą`, `${nice(D.ox.k)} with water`, o.ash.dH);
    }
  }
  if (D.dHe) reg(sym + '_e', `2 ${sym} + 2 C₂H₅OH → 2 C₂H₅O${sym} + H₂↑`, `${pl} z etanolem (etanolan)`, `${en} with ethanol (ethoxide)`, -D.dHe);
  RS.set(sym, o); return o;
}
for (const s of SHELF) reactions(s);
export const metalReactions = reactions;

let NID = 1;
export function piece(sym, kg, T = 20) {
  const D = METALS[sym], liq = T > D.mp ? 1 : 0;
  return { id: NID++, sym, m: kg, mi: kg, T, liq, nuc: !D.super || liq === 0, ox: 0, pass: D.passive ? 1 : 0, coat: 0, coatCol: null, x: 0, y: -1, z: 0, vx: 0, vz: 0, dir: Math.random() * 6.283, rot: Math.random() * 6.283, burn: false, state: 'new', gas: 0, pinned: 0 };
}
export const restorePiece = (o) => ({ ...piece(o.sym, o.m, o.T), ...o, id: NID++ });
export const volOf = (p) => { const D = METALS[p.sym]; return p.m * (p.liq / D.rhoL + (1 - p.liq) / D.rhoS); };
export const radOf = (p) => Math.cbrt(3 * volOf(p) / (4 * Math.PI));
export const rhoOf = (p) => p.m / volOf(p);

// ciepło do kawałka (J): topnienie w temperaturze topnienia, przechłodzony gal (bez zarodka) nie krzepnie
function heat(p, Q) {
  const D = METALS[p.sym], C = p.m * D.cp, L = p.m * D.Lf;
  if (C <= 0) return;
  if (Q >= 0) {
    if (p.T < D.mp && p.liq < 1) { const need = (D.mp - p.T) * C; if (Q < need) { p.T += Q / C; return; } Q -= need; p.T = D.mp; }
    if (p.T >= D.mp - 1e-9 && p.liq < 1) { const need = (1 - p.liq) * L; if (Q < need) { p.liq += Q / L; return; } Q -= need; p.liq = 1; p.nuc = !D.super; }
    p.T += Q / C; return;
  }
  if (p.liq <= 0) { p.T += Q / C; return; }
  if (p.T > D.mp) { const room = (p.T - D.mp) * C; if (-Q < room) { p.T += Q / C; return; } Q += room; p.T = D.mp; }
  if (D.super && !p.nuc) { p.T += Q / C; return; }
  const have = p.liq * L; if (-Q < have) { p.liq += Q / L; return; } Q += have; p.liq = 0; p.T += Q / C;
}
function nucleate(p) { const D = METALS[p.sym]; p.nuc = true; if (p.T < D.mp && p.liq > 0) { const C = p.m * D.cp, L = p.m * D.Lf, dl = Math.min(p.liq, (D.mp - p.T) * C / L); p.liq -= dl; p.T += dl * L / C; } }
const psHg = (T) => 10 ** (10.122 - 3190 / (T + 273.15));
// siła napędowa z nadwyżki potencjału (V): 0 poniżej zera, nasycenie powyżej ok. 0,1 V
const drive = (dE) => (dE <= 0 ? 0 : 1 - Math.exp(-dE / 0.04));

/* ---------------- amalgamaty ---------------- */
// Metal alkaliczny w zetknięciu z ciekłą rtęcią rozpuszcza się w niej (amalgamat). Dane dla sodu (NASA Lewis Research
// Center, 1967: SEM ogniw Na | Na⁺ | Na(Hg), 150–250 °C): SEM względem czystego sodu 0,876 V przy x = 0,01, 0,842 V przy 0,02, 0,780 V
// przy 0,05 (poniżej 0,01 — z równania Nernsta), cząstkowe ciepło mieszania ΔH_Na ≈ −79 kJ/mol. Sód w amalgamacie jest
// słabszym reduktorem (E = E°(Na⁺/Na) + SEM), a wodór na rtęci ma duże nadnapięcie (ok. 1 V) — amalgamat reaguje z wodą
// powoli. Powyżej ok. 2 % masy sodu amalgamat jest stały w temperaturze pokojowej.
export const AMALGAM = { Na: { emf: [[0.01, 0.8764], [0.02, 0.8422], [0.05, 0.7797]], dH: -79100, k: 5 } };
const ETA_HG = 1.0;
function amalEMF(A, x, TK) {
  const t = A.emf; if (x <= t[0][0]) return t[0][1] + RG * TK / F * Math.log(t[0][0] / Math.max(1e-9, x));
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
  return t[t.length - 1][1];
}
// skład amalgamatu (ułamek molowy metalu rozpuszczonego) i jego potencjał
export function amalgamInfo(p) {
  const out = []; if (!p.am) return out;
  const nHg = Math.max(1e-12, (p.m - Object.entries(p.am).reduce((a, [k, n]) => a + n * METALS[k].M, 0)) / METALS.Hg.M);
  for (const k in p.am) { const n = p.am[k], x = n / (n + nHg); out.push({ sym: k, mol: n, x, wt: n * METALS[k].M / p.m, E: METALS[k].E + amalEMF(AMALGAM[k], x, p.T + 273.15) }); }
  return out;
}
METAL_EQ.Na_amal = { eq: 'Na + Hg → Na(Hg)', name: 'sód rozpuszcza się w rtęci — amalgamat (iskry, trzaski)', nameEn: 'sodium dissolves in mercury — amalgam (sparks, crackling)', dH: AMALGAM.Na.dH / 1000 };
METAL_EQ.Na_amw = { eq: '2 Na(Hg) + 2 H₂O → 2 Na⁺ + 2 OH⁻ + H₂↑ + Hg', name: 'amalgamat sodu z wodą (powoli: nadnapięcie wodoru na rtęci)', nameEn: 'sodium amalgam with water (slow: hydrogen overpotential on mercury)', dH: null };
function stepAmalgam(S, dt, { wet, fw, EH, out, rxnAdd }) {
  const { pieces, mix, geo } = S, hg = pieces.find((p) => p.sym === 'Hg' && p.m > 0 && (p.liq > 0.5 || p.am)); if (!hg) return;
  const DHg = METALS.Hg, n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
  const poolA = () => Math.PI * Math.min(geo.rAt(DHg.puddle), Math.sqrt(volOf(hg) / (Math.PI * DHg.puddle))) ** 2;
  for (let i = 0; i < n; i++) {
    // rozpuszczanie: kawałek leży na rtęci (sód jest lżejszy — pływa po niej); w wodzie styka się, gdy opadł na dno
    if (hg.liq > 0.5) for (const p of pieces) {
      const A = AMALGAM[p.sym]; if (!A || p.m <= 0 || p === hg || !(p.state === 'sunk' || p.state === 'dry')) continue;
      const D = METALS[p.sym], rad = radOf(p), dn = Math.min(p.m / D.M, A.k * 2 * Math.PI * rad * rad * h);
      p.m -= dn * D.M; hg.m += dn * D.M; (hg.am = hg.am || {})[p.sym] = (hg.am[p.sym] || 0) + dn;
      const Q = -dn * A.dH; heat(p, 0.6 * Q); heat(hg, 0.4 * Q);   // ciepło wydziela się w miejscu styku — kawałek rozgrzewa się najbardziej
      rxnAdd(p.sym + '_amal', dn);
    }
    // amalgamat z wodą: sód z amalgamatu wypiera wodór (na rtęci z dużym nadnapięciem)
    if (wet && hg.am) for (const a of amalgamInfo(hg)) {
      const D = METALS[a.sym], R = reactions(a.sym); if (!R.water) continue;
      // szybkość: reakcja na powierzchni albo dopływ sodu z głębi rtęci (dyfuzja, D ≈ 7·10⁻⁹ m²/s, warstwa ok. 0,1 mm)
      const cNa = a.x * DHg.rhoL / DHg.M, jD = 7e-9 * cNa / 1e-4;
      const r = Math.min((D.kw || 0) * fw * fw * drive(EH - a.E - ETA_HG), jD), dn = Math.min(a.mol, r * poolA() * h);
      if (dn <= 1e-15) continue;
      hg.am[a.sym] -= dn; hg.m -= dn * D.M; mix.removeWater(dn * D.n * 0.018015); mix.addSpecies({ [D.ion]: dn });
      const P = dn * (-R.water.dH + AMALGAM[a.sym].dH); heat(hg, 0.2 * P); mix.heatJ(0.8 * P);
      out.H2 += dn * D.n / 2 / dt; hg.gas = (hg.gas || 0) + dn * D.n / 2 / dt / n; rxnAdd(a.sym + '_amw', dn);
    }
  }
  // stały amalgamat powyżej ok. 2 % masy sodu (w temperaturze pokojowej)
  if (hg.am) { const wt = amalgamInfo(hg).reduce((s_, a) => s_ + a.wt, 0); hg.liq = wt > 0.02 && hg.T < 100 ? 0 : 1; }
}

// warstwy cieczy od dna: [{ y0, y1, rho (kg/m³), aq }] — dolna organiczna, wodna, górna organiczna (geo.yAt: objętość → wysokość)
function layerStack(mix, geo) {
  if (!geo.yAt || !(geo.d > 0)) return [];
  const L = mix.layers(), off = geo.mb || 0, out = []; let V = off, y = 0;
  const push = (dV, rho, aq) => { if (dV <= 1e-9) return; V += dV; const y1 = Math.min(geo.d, geo.yAt(V)); out.push({ y0: y, y1, rho: rho * 1000, aq }); y = y1; };
  push(L.bot ? L.bot.V / 1000 : 0, L.bot ? orgRho(L.bot) : 1, false);
  push(mix.V / 1000, mix.rhoAq(), true);
  push(L.top ? L.top.V / 1000 : 0, L.top ? orgRho(L.top) : 1, false);
  if (out.length) out[out.length - 1].y1 = geo.d;
  return out;
}
// udział wysokości kuli [y − r, y + r] w warstwie
const overlap = (y, r, a, b) => Math.max(0, Math.min(y + r, b) - Math.max(y - r, a)) / (2 * r);
// S = { pieces, ash, mix, geo: { rAt(y), d, rim, yAt(V), mb }, head, Vh, open, gasVolume, stir }
export function stepMetals(S, dt) {
  const out = { H2: 0, O2: 0, O2used: 0, hg: 0, react: {}, boom: null };
  const { pieces, mix, geo } = S; if (dt <= 0) return out;
  const rxnAdd = (k, n) => { out.react[k] = (out.react[k] || 0) + n / dt; };
  const sv = mix.solvent(), wet = sv.V > 2e-6 && geo.d > 0.0008, rhoL = sv.rho * 1000, fw = sv.V > 0 ? sv.Vw / sv.V : 0;
  // stos warstw (bez geometrii objętości — sama warstwa wodna o wysokości d)
  const stack = layerStack(mix, geo).length ? layerStack(mix, geo) : wet ? [{ y0: 0, y1: geo.d, rho: rhoL, aq: true }] : [], inLiq = stack.length > 0 && geo.d > 0.0008;
  // roztwór: pH, stężenia jonów (mol/L), potencjał wodoru przy tym pH (Nernst)
  const tot = wet ? mix.totals().n : {}, conc = (k) => (sv.V > 0 ? (tot[k] || 0) / sv.V : 0), zm = mix.main;
  if (wet) mix.pH();
  const pH = wet ? (zm.pH ?? 7) : 7, heff = wet ? (zm.h || 0) + 0.03 * (zm.hac || 0) : 0, EH = -2.303 * RG * (mix.T + 273.15) / F * pH;
  // tlenki ze spalania z wodą: rozpuszczalne dają jony, nierozpuszczalne zostają jako osad
  if (wet && fw > 0.02) for (const sym in S.ash) {
    const n = S.ash[sym], D = METALS[sym], R = reactions(sym); if (n <= 1e-9) { delete S.ash[sym]; continue; }
    if (R.ash) {
      const d = n * Math.min(1, dt * fw / 3), nOx = d * D.ox.per; S.ash[sym] -= d;
      const add = {}; for (const k in R.ash.sp) add[k] = nOx * R.ash.sp[k]; mix.addSpecies(add); mix.heatJ(-nOx * R.ash.dH); rxnAdd(sym + '_ash', nOx);
      if (R.ash.o2) out.O2 += nOx * R.ash.o2 / dt;
    } else { mix.addSolid(D.ox.k, n * D.ox.per); delete S.ash[sym]; }
  }
  let O2mol = S.head && S.Vh ? S.head.O2 * S.Vh / S.gasVolume(1, mix.T) : 0;
  const nsub = Math.min(400, Math.max(1, Math.ceil(dt / 0.02))), h = dt / nsub;
  for (const p of pieces) {
    const D = METALS[p.sym], R = reactions(p.sym);
    if (p.m <= 0) continue;
    if (D.super && p.liq > 0 && !p.nuc && p.T < D.mp && Math.random() < 1e-4 * Math.exp((D.mp - p.T) / 6) * dt) nucleate(p);
    const g0 = p.gas; p.gas = 0;
    for (let i = 0; i < nsub && p.m > 0; i++) {
      // powierzchnia: kawałek ≈ kula o tej objętości; wstążka (magnez 3 × 0,2 mm) — obie strony paska
      const rad = radOf(p), rhoP = rhoOf(p), As = p.form === 'ribbon' ? 2 * p.m / (rhoP * 0.0002) : 4 * Math.PI * rad * rad, Tl = mix.T;
      // położenie w pionie w stosie warstw: kawałek (z przyczepionymi pęcherzykami) opada przez ciecze lżejsze od siebie
      // i zatrzymuje się na granicy z pierwszą cięższą — na wierzchu (pływa), na granicy dwóch cieczy (np. sód między
      // olejem a wodą) albo na dnie; zanurzenie w dolnej cieczy f = (ρ − ρ_góra)/(ρ_dół − ρ_góra). Reaguje tylko ta część
      // powierzchni, która styka się z warstwą wodną
      let sub = 1, wAir = 0;
      if (inLiq) {
        const Vp = volOf(p), Vb = g0 * S.gasVolume(1, Tl) * (p.state === 'float' ? 0.005 : 0.3), rEff = p.m / (Vp + Vb);
        let rest = -1; for (let j = stack.length - 1; j >= 0; j--) if (rEff < stack[j].rho) { rest = j; break; }
        const yB = rad; let target = yB, rhoTop = rhoL;
        if (rest >= 0) { const rb = stack[rest].rho, ra = rest === stack.length - 1 ? 1.2 : stack[rest + 1].rho, f = Math.min(1, Math.max(0, (rhoP - ra) / (rb - ra))); target = Math.max(yB, stack[rest].y1 - rad * (2 * f - 1)); rhoTop = rb; }
        if (p.y < 0) p.y = Math.max(yB, Math.min(geo.d + rad, target));
        const sp = Math.min(0.12, 1.2 * Math.abs(rhoTop - rEff) / rhoTop + 0.01) * h;
        p.y += Math.sign(target - p.y) * Math.min(Math.abs(target - p.y), sp);
        const near = Math.abs(p.y - target) < 2e-4;
        p.state = rest === stack.length - 1 && p.y >= target - 2e-4 ? 'float' : near && rest >= 0 && target > yB + 1e-4 ? 'inter' : p.y <= yB + 2e-4 ? 'sunk' : 'swim';
        sub = 0; for (const Lr of stack) if (Lr.aq) sub += overlap(p.y, rad, Lr.y0, Lr.y1);
        wAir = overlap(p.y, rad, geo.d, geo.d + 1);
        if (p.state === 'float' && stack[stack.length - 1].aq) sub = Math.min(sub, Math.max(0.05, rhoP / rhoL));
      } else { p.state = 'dry'; p.y = p.liq < 0.5 ? rad : Math.min(rad, D.puddle / 2); }
      if (wet && sub > 0.001 && reactive(D) && R.water) {
        // reakcje z roztworem: woda, kwas, etanol, jony metali szlachetniejszych
        const film = D.alkali && p.state === 'float' && fw > 0.3 ? 0.5 : 1, Ac = As * sub * film, TK = Tl + 273.15;
        const arr = (Ea) => Math.exp(-Ea / RG * (1 / TK - 1 / 293.15)), molten = p.liq > 0.5 ? 2 : 1;
        if (D.passive) p.pass = Math.max(0, p.pass - h * (zm.h || 0) / 40);
        const passF = D.passive ? 1 - 0.9995 * p.pass : 1, gH = drive(EH - D.E - D.eta), filmW = pH < 5 ? 1 : (D.film ?? 1);   // przy powierzchni roztwór szybko robi się zasadowy — warstewka wodorotlenku
        const rW = (D.kw || 0) * fw * fw * arr(D.EaW || 20000) * gH * filmW * molten * passF;
        const rA = (D.kA || 0) * heff * arr(40000) * gH * passF;
        const rE = (D.ke || 0) * (1 - fw) * arr(20000) * molten;
        let rD = 0; const dl = [];
        if (D.kd) for (const X of OXIDANTS) { const c = conc(X.ion), d = R.disp[X.ion]; if (c <= 1e-9 || !d) continue; const dE = X.E + 0.0592 / X.ne * Math.log10(c) - D.E - 0.02, r = D.kd * c * (1 + 2 * (S.stir || 0)) * drive(dE) * arr(30000) * passF; if (r > 0) { dl.push([X, d, r]); rD += r; } }
        const rT = rW + rA + rE + rD;
        if (rT > 0) {
          const fW = rW / rT, fA = rA / rT, fE = rE / rT;
          let dn = Math.min(rT * Ac * h, p.m / D.M);
          if (fW > 0) dn = Math.min(dn, sv.nW * 0.4 / (D.n * fW)); if (fE > 0) dn = Math.min(dn, sv.nE * 0.4 / (D.n * fE));
          for (const [X, d, r] of dl) dn = Math.min(dn, (tot[X.ion] || 0) * 0.9 / (d.k * r / rT));
          if (dn > 1e-16) {
            p.m -= dn * D.M;
            if (fW > 0) mix.removeWater(dn * fW * D.n * 0.018015);
            // z etanolu powstaje etanolan (dalej dochodzi do równowagi z wodą i OH⁻ — chem.js, ETO)
            if (fE > 0) mix.ethoxideFrom(dn * fE * D.n);
            mix.addSpecies({ [D.ion]: dn });
            let P = dn * (fW * -R.water.dH + fA * -R.acid.dH + fE * (D.dHe || 0));
            const h2 = dn * (fW + fA + fE) * D.n / 2;
            for (const [X, d, r] of dl) {
              const x = dn * r / rT, nx = x * d.k; P += x * -d.dH; tot[X.ion] = Math.max(0, (tot[X.ion] || 0) - nx);
              mix.addSpecies({ [X.ion]: -nx, ...(X.aq ? { [X.aq]: nx } : {}) });
              if (X.solid) {
                // najpierw cienka warstwa na powierzchni, potem kryształy rosną na zewnątrz (drzewko) albo opadają jako osad
                if (X.tree && p.coat >= 1) { (p.tree = p.tree || {})[X.solid] = (p.tree[X.solid] || 0) + nx; p.treeK = X.tree; } else mix.addSolid(X.solid, nx);
                p.coat = Math.min(1, p.coat + nx / (As * 0.004)); p.coatCol = X.solid;
              }
              rxnAdd(`${p.sym}_d_${X.ion}`, x);
            }
            const fp = p.state === 'float' ? 0.15 : 0.08; heat(p, fp * P); mix.heatJ((1 - fp) * P);
            out.H2 += h2 / dt; p.gas += h2 / h / nsub;
            if (fW > 0) rxnAdd(p.sym + '_w', dn * fW); if (fA > 0) rxnAdd(p.sym + '_a', dn * fA); if (fE > 0) rxnAdd(p.sym + '_e', dn * fE);
            if (!D.alkali) p.ox = Math.max(0, p.ox - h * 0.05);   // trawiona powierzchnia
          }
        }
        // kruche drzewko: kryształy odłamują się (więcej przy mieszaniu i bąblach wodoru) i opadają na dno
        if (p.tree) for (const k in p.tree) { const f = Math.min(1, (0.0003 + 0.01 * (S.stir || 0) + 0.2 * Math.min(1, (p.gas || 0) * 50)) * h), d = p.tree[k] * f; if (d > 0) { p.tree[k] -= d; mix.addSolid(k, d); } }
        // chłodzenie przez ciecz (przez parę i wodór przy dużym wydzielaniu — gorzej); małe kawałki chłodzą się lepiej
        const hh = (p.state === 'float' ? 2500 : 4000) * Math.sqrt(0.003 / Math.max(5e-4, rad)) * (p.pinned > 0.3 ? 0.45 : 1), C = p.m * D.cp;
        const Al = As * Math.max(sub, 1 - wAir), q = hh * Al * (p.T - Tl) * h, qq = Math.sign(q) * Math.min(Math.abs(q), Math.abs(p.T - Tl) * C * 0.9);
        heat(p, -qq); mix.heatJ(qq);
        if (D.ignW && p.state === 'float' && p.T > D.ignW) p.burn = true; else if (p.burn && (p.T < (D.ignW || 0) - 150 || p.state !== 'float')) p.burn = false;
        if (p.burn && p.liq > 0.5 && (p.mi || p.m) > (D.boom || Infinity) && p.m > 0.3 * (p.mi || p.m)) { out.boom = p; break; }
        if (D.alkali) p.ox = Math.max(0, p.ox - h * 2);
        else if (pH < 3) p.ox = Math.max(0, p.ox - h * 0.02);   // nalot tlenku rozpuszcza się w kwasie
      } else if (inLiq) {
        // metal bez reakcji z cieczą, w której jest (rtęć, gal w wodzie, sód pod olejem parafinowym — chroniony przed
        // powietrzem i wilgocią): wymiana ciepła; część wystająca w powietrze matowieje
        const A = p.liq > 0.5 && p.state === 'sunk' ? Math.PI * Math.min(geo.rAt(rad), Math.sqrt(volOf(p) / (Math.PI * D.puddle))) ** 2 * 2 : As, C = p.m * D.cp, q = 600 * A * (p.T - Tl) * h, qq = Math.sign(q) * Math.min(Math.abs(q), Math.abs(p.T - Tl) * C * 0.9);
        heat(p, -qq); mix.heatJ(qq); p.burn = false;
        if (D.alkali && wAir > 0.02 && p.T < D.mp + 400) p.ox = Math.min(1, p.ox + h / D.tauOx * wAir);
      } else {
        // na sucho: ciepło od szkła (styk z dnem i powietrze w naczyniu)
        const C = p.m * D.cp, A = D.alkali && p.liq < 0.5 ? As * 0.5 : Math.PI * Math.min(geo.rAt(D.puddle), Math.sqrt(volOf(p) / (Math.PI * D.puddle))) ** 2, q = (D.alkali && p.liq < 0.5 ? 200 : 400) * A * (p.T - Tl) * h, qq = Math.sign(q) * Math.min(Math.abs(q), Math.abs(p.T - Tl) * C * 0.9);
        heat(p, -qq); mix.heatJ(qq);
        if (D.passive) p.pass = Math.min(1, p.pass + h / 10);
        if (R.burn) {
          const xO2 = S.head ? S.head.O2 : 0.21;
          if (D.ignAir && !p.burn && (D.alkali ? p.liq > 0.5 : true) && p.T >= D.ignAir && xO2 > 0.08) p.burn = true;
          if (p.burn) {
            if (xO2 < 0.05 || O2mol <= 1e-9) p.burn = false;
            else {
              const dn = Math.min(D.kb * As * 0.6 * xO2 / 0.21 * h, p.m / D.M, O2mol / R.burn.o2);
              p.m -= dn * D.M; S.ash[p.sym] = (S.ash[p.sym] || 0) + dn; O2mol -= dn * R.burn.o2; out.O2used += dn * R.burn.o2; rxnAdd(p.sym + '_air', dn);
              mix.heatJ(dn * -R.burn.dH * 0.25);
              p.T += (D.burnT - p.T) * Math.min(1, h / 1.5); if (p.T > D.mp) p.liq = 1;
            }
          } else if (D.alkali && p.T < D.mp + 400) p.ox = Math.min(1, p.ox + h / D.tauOx * (p.liq > 0.5 ? 3 : 1));
          // utlenianie na gorąco bez płomienia: nalot tlenku (miedź czernieje, żelazo pokrywa się zgorzeliną)
          if (D.hotOx && !p.burn && p.T > D.hotOx && xO2 > 0.05) p.ox = Math.min(1, p.ox + h / 40 * Math.exp(Math.min(4, (p.T - D.hotOx) / 120)));
        }
        if (p.sym === 'Hg') {
          const A2 = Math.PI * Math.min(geo.rAt(D.puddle), Math.sqrt(volOf(p) / (Math.PI * D.puddle))) ** 2, J = 2.8e-3 * psHg(p.T) / (RG * (p.T + 273.15)) * A2 * (S.open ? 1 : 0.02);
          let dn = Math.min(J * h, p.m / D.M); if (p.T > D.bp) { dn += (p.T - D.bp) * p.m * D.cp / D.Lv; p.T = D.bp; }
          dn = Math.min(dn, p.m / D.M); p.m -= dn * D.M; heat(p, -dn * D.Lv * (p.T < D.bp ? 1 : 0)); out.hg += dn;
        }
      }
    }
    if (out.boom) break;
    // ruch po powierzchni: wodór wypychany z jednej strony pcha kawałek; odbicia od ścianki
    const rad = radOf(p), lim = Math.max(0, geo.rAt(Math.max(rad, p.y)) - rad);
    if (p.state === 'float' && p.gas > 0) {
      p.dir += (Math.random() - 0.5) * 8 * Math.min(dt, 0.1); const v = Math.min(0.16, p.gas * 60);
      p.vx += (Math.cos(p.dir) * v - p.vx) * Math.min(1, dt / 0.25); p.vz += (Math.sin(p.dir) * v - p.vz) * Math.min(1, dt / 0.25);
    } else { p.vx *= Math.exp(-dt * 6); p.vz *= Math.exp(-dt * 6); }
    p.x += p.vx * Math.min(dt, 0.1); p.z += p.vz * Math.min(dt, 0.1);
    const r = Math.hypot(p.x, p.z);
    if (r > lim) { const nx = r > 0 ? p.x / r : 1, nz = r > 0 ? p.z / r : 0, vn = p.vx * nx + p.vz * nz; p.x = nx * lim; p.z = nz * lim; if (vn > 0) { p.vx -= 2 * vn * nx; p.vz -= 2 * vn * nz; p.dir = Math.atan2(p.vz, p.vx); } }
    p.pinned += ((lim < rad * 0.6 ? 1 : 0) - p.pinned) * Math.min(1, dt / 0.5);
    p.rot += (Math.hypot(p.vx, p.vz) * 120 + (p.gas > 0 ? 2 : 0)) * Math.min(dt, 0.1);
  }
  if (out.boom) {
    // wybuch: cały metal reaguje naraz, ciecz się rozpryskuje
    const p = out.boom, D = METALS[p.sym], R = reactions(p.sym), n = p.m / D.M; p.m0 = p.m; p.m = 0;
    mix.addSpecies({ [D.ion]: n }); mix.removeWater(Math.min(n * 0.018015, mix.solvent().Vw * 0.5)); mix.heatJ(n * -R.water.dH * 0.6); out.H2 += n / 2 / dt; rxnAdd(p.sym + '_w', n);
    mix.take(mix.V * 0.25);
  }
  stepAmalgam(S, dt, { wet, fw, EH, out, rxnAdd });
  // stopiony metal tego samego pierwiastka na dnie (albo na sucho) zlewa się w jedną kałużę; stały gal w przechłodzonym
  // galu wywołuje krzepnięcie
  for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i].m <= 1e-9) pieces.splice(i, 1);
  for (let i = 0; i < pieces.length; i++) for (let j = pieces.length - 1; j > i; j--) {
    const a = pieces[i], b = pieces[j]; if (a.sym !== b.sym) continue;
    const bottom = (p) => p.state === 'sunk' || p.state === 'dry';
    if (!bottom(a) || !bottom(b)) continue;
    if (METALS[a.sym].super && (a.liq > 0 && !a.nuc && b.liq < 1 || b.liq > 0 && !b.nuc && a.liq < 1)) { nucleate(a); nucleate(b); }
    if (a.liq > 0.5 && b.liq > 0.5 && (!METALS[a.sym].alkali || a.state === 'dry')) {
      const m = a.m + b.m; a.T = (a.T * a.m + b.T * b.m) / m; a.liq = (a.liq * a.m + b.liq * b.m) / m; a.ox = Math.min(a.ox, b.ox); a.burn = a.burn || b.burn; a.m = m; a.mi = (a.mi || 0) + (b.mi || 0); a.nuc = a.nuc && b.nuc; pieces.splice(j, 1);
    }
  }
  return out;
}
// tlenek ze spalania: barwa (z bazy) i masa (ze wzoru)
export const ashColor = (sym) => { const D = METALS[sym], s = D.ox && SUBST[D.ox.k + '(s)']; return (s && s.col) || [0.95, 0.95, 0.94]; };
export function ashMass(sym, mol) { const D = METALS[sym]; let mOx = 0; D.ox.k.replace(/([A-Z][a-z]?)(\d*)/g, (_, e, k) => { mOx += bySymbol(e).mass * (k ? +k : 1); return ''; }); return mol * D.ox.per * mOx; }
