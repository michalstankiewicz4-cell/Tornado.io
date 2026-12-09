// Baza substancji (laboratorium chemiczne): jony w roztworze, cząsteczki, gazy, ciecze, metale, tlenki, wodorotlenki,
// sole. Dane standardowe w 25 °C i 1 bar z tablic termodynamicznych (NBS/CRC): entalpia tworzenia ΔfH° i entalpia
// swobodna tworzenia ΔfG° (kJ/mol), entropia S° (J/(mol·K); dla jonów — umowna, S°(H⁺) = 0), ciepło molowe Cp,
// iloczyn rozpuszczalności Ksp (25 °C) tam, gdzie substancja jest trudno rozpuszczalna, barwa (RGB 0–1).
// Z tego liczą się reakcje: ΔrH i ΔrG z zapisu równania (rxn), ΔrS = (ΔrH − ΔrG)/T° (umowa dla jonów się znosi),
// ΔrG(T) = ΔrH − T·ΔrS, stała równowagi K = exp(−ΔrG/RT), zależność Ksp od temperatury z van ’t Hoffa (ΔrH rozpuszczania).
// Masy molowe — ze wzoru i mas atomowych AtomKit (formulaMass).
//   SUBST[klucz] → { H, G, S, cp, name, nameEn, col, ksp }   klucz: wzór z fazą, np. 'Na+(aq)', 'H2O(l)', 'AgCl(s)'
//   rxn('2 H2O2(aq) -> 2 H2O(l) + O2(g)') → { dH, dG, dS (J/mol reakcji, J/(mol·K)) }   (dG, dS = null, gdy brak danych)
//   kAt(K25, dH, T) — stała w temperaturze T (°C) z van ’t Hoffa;   K(rxn, T) — z ΔrG(T)
//   formulaMass('CuSO4·5H2O') → g/mol;  composition('Ca(OH)2') → { Ca: 1, O: 2, H: 2 }
import { bySymbol } from '../../models/atoms/elements.js';

const R = 8.314, T0 = 298.15;
// [ΔfH°, ΔfG°, S°, Cp] + opis; null — brak w tablicach (reakcja nie da wtedy ΔrG, tylko ΔrH)
const D = (H, G, S, o = {}) => ({ H, G, S, ...o });
export const SUBST = {
  // jony i cząsteczki w roztworze wodnym
  'H+(aq)': D(0, 0, 0, { name: 'kation wodoru', nameEn: 'hydrogen ion' }),
  'OH-(aq)': D(-230.0, -157.2, -10.8, { name: 'anion wodorotlenkowy', nameEn: 'hydroxide ion' }),
  'Li+(aq)': D(-278.5, -293.3, 13.4, { name: 'kation litu', nameEn: 'lithium ion' }),
  'Na+(aq)': D(-240.1, -261.9, 59.0, { name: 'kation sodu', nameEn: 'sodium ion' }),
  'K+(aq)': D(-252.4, -283.3, 102.5, { name: 'kation potasu', nameEn: 'potassium ion' }),
  'Mg2+(aq)': D(-466.9, -454.8, -138.1, { name: 'kation magnezu', nameEn: 'magnesium ion' }),
  'Ca2+(aq)': D(-542.8, -553.6, -53.1, { name: 'kation wapnia', nameEn: 'calcium ion' }),
  'Al3+(aq)': D(-531.0, -485.0, -321.7, { name: 'kation glinu', nameEn: 'aluminium ion' }),
  'Zn2+(aq)': D(-153.9, -147.1, -112.1, { name: 'kation cynku', nameEn: 'zinc ion' }),
  'Fe2+(aq)': D(-89.1, -78.9, -137.7, { name: 'kation żelaza(II)', nameEn: 'iron(II) ion' }),
  'Fe3+(aq)': D(-48.5, -4.7, -315.9, { name: 'kation żelaza(III)', nameEn: 'iron(III) ion' }),
  'Cu2+(aq)': D(64.8, 65.5, -99.6, { name: 'kation miedzi(II)', nameEn: 'copper(II) ion' }),
  'Ag+(aq)': D(105.6, 77.1, 72.7, { name: 'kation srebra', nameEn: 'silver ion' }),
  'Pb2+(aq)': D(-1.7, -24.4, 10.5, { name: 'kation ołowiu(II)', nameEn: 'lead(II) ion' }),
  'Hg2+(aq)': D(171.1, 164.4, -32.2, { name: 'kation rtęci(II)', nameEn: 'mercury(II) ion' }),
  'Ga3+(aq)': D(-211.7, -159.0, -331.0, { name: 'kation galu', nameEn: 'gallium ion' }),
  'Cl-(aq)': D(-167.2, -131.2, 56.5, { name: 'anion chlorkowy', nameEn: 'chloride ion' }),
  'Br-(aq)': D(-121.6, -104.0, 82.4, { name: 'anion bromkowy', nameEn: 'bromide ion' }),
  'I-(aq)': D(-55.2, -51.6, 111.3, { name: 'anion jodkowy', nameEn: 'iodide ion' }),
  'I3-(aq)': D(-51.5, -51.4, 239.3, { name: 'anion trójjodkowy', nameEn: 'triiodide ion' }),
  'NO3-(aq)': D(-207.4, -111.3, 146.4, { name: 'anion azotanowy(V)', nameEn: 'nitrate ion' }),
  'SO42-(aq)': D(-909.3, -744.5, 20.1, { name: 'anion siarczanowy(VI)', nameEn: 'sulfate ion' }),
  'CO32-(aq)': D(-677.1, -527.8, -56.9, { name: 'anion węglanowy', nameEn: 'carbonate ion' }),
  'HCO3-(aq)': D(-692.0, -586.8, 91.2, { name: 'anion wodorowęglanowy', nameEn: 'bicarbonate ion' }),
  'CO2(aq)': D(-413.8, -386.0, 117.6, { name: 'dwutlenek węgla (rozpuszczony)', nameEn: 'carbon dioxide (dissolved)' }),
  'CH3COO-(aq)': D(-486.0, -369.3, 86.6, { name: 'anion octanowy', nameEn: 'acetate ion' }),
  'CH3COOH(aq)': D(-485.8, -396.5, 178.7, { name: 'kwas octowy', nameEn: 'acetic acid' }),
  'SCN-(aq)': D(76.4, 92.7, 144.3, { name: 'anion tiocyjanianowy', nameEn: 'thiocyanate ion' }),
  'NH3(aq)': D(-80.3, -26.5, 111.3, { name: 'amoniak', nameEn: 'ammonia' }),
  'NH4+(aq)': D(-132.5, -79.3, 113.4, { name: 'kation amonowy', nameEn: 'ammonium ion' }),
  'Cu(NH3)42+(aq)': D(-348.5, -111.3, 273.6, { name: 'kation tetraaminamiedzi(II)', nameEn: 'tetraamminecopper(II) ion' }),
  'Ag(NH3)2+(aq)': D(-111.3, -17.1, 245.2, { name: 'kation diaminasrebra(I)', nameEn: 'diamminesilver(I) ion' }),
  'MnO4-(aq)': D(-541.4, -447.2, 191.2, { name: 'anion manganianowy(VII)', nameEn: 'permanganate ion' }),
  'Mn2+(aq)': D(-220.8, -228.1, -73.6, { name: 'kation manganu(II)', nameEn: 'manganese(II) ion' }),
  'Cr2O72-(aq)': D(-1490.3, -1301.1, 261.9, { name: 'anion dichromianowy(VI)', nameEn: 'dichromate ion' }),
  'Cr3+(aq)': D(-256.0, -215.5, null, { name: 'kation chromu(III)', nameEn: 'chromium(III) ion' }),
  'I2(aq)': D(22.6, 16.4, 137.2, { name: 'jod', nameEn: 'iodine' }),
  'I2(s)': D(0, 0, 116.1, { name: 'jod (kryształy)', nameEn: 'iodine (crystals)', col: [0.18, 0.12, 0.22] }),
  // n-heksan: ΔfH i S° z tablic, ΔfG z nich i entropii pierwiastków z bazy (6 C + 7 H₂)
  'C6H14(l)': D(-198.7, -3.7, 295, { cp: 195.6, name: 'heksan', nameEn: 'hexane' }),
  // octan etylu — wzorcowy ester: z jego zmydlania ciepło na grupę estrową (klasa SAPONIFY w chem.js)
  'CH3COOC2H5(l)': D(-479.3, -332.7, 257.7, { cp: 170.7, name: 'octan etylu', nameEn: 'ethyl acetate' }),
  // n-dodekan (model nafty): ΔfH i S° z tablic (NIST), ΔfG z nich i entropii pierwiastków (12 C + 13 H₂)
  'C12H26(l)': D(-350.9, 29.9, 490.66, { cp: 375.8, name: 'n-dodekan', nameEn: 'n-dodecane' }),
  'S2O32-(aq)': D(-648.5, -522.5, 67.0, { name: 'anion tiosiarczanowy', nameEn: 'thiosulfate ion' }),
  'S4O62-(aq)': D(-1224.2, -1040.1, 257.3, { name: 'anion tetrationianowy', nameEn: 'tetrathionate ion' }),
  'CH3CHO(aq)': D(-212.2, -139.0, null, { name: 'aldehyd octowy', nameEn: 'acetaldehyde' }),
  'Cl2(g)': D(0, 0, 223.1, { cp: 33.9, name: 'chlor', nameEn: 'chlorine' }),
  'H2O2(aq)': D(-191.2, -134.0, 143.9, { name: 'nadtlenek wodoru', nameEn: 'hydrogen peroxide' }),
  // ciecze i gazy
  'H2O(l)': D(-285.83, -237.13, 69.95, { cp: 75.3, name: 'woda', nameEn: 'water' }),
  'H2O(g)': D(-241.82, -228.57, 188.83, { cp: 33.6, name: 'para wodna', nameEn: 'water vapour' }),
  'H2O2(l)': D(-187.8, -120.4, 109.6, { cp: 89.1, name: 'nadtlenek wodoru (ciecz)', nameEn: 'hydrogen peroxide (liquid)' }),
  'C2H5OH(l)': D(-277.6, -174.8, 160.7, { cp: 112.3, name: 'etanol', nameEn: 'ethanol' }),
  'C2H5OH(g)': D(-234.8, -167.9, 281.6, { cp: 65.6, name: 'pary etanolu', nameEn: 'ethanol vapour' }),
  'H2(g)': D(0, 0, 130.68, { cp: 28.8, name: 'wodór', nameEn: 'hydrogen' }),
  'O2(g)': D(0, 0, 205.15, { cp: 29.4, name: 'tlen', nameEn: 'oxygen' }),
  'N2(g)': D(0, 0, 191.6, { cp: 29.1, name: 'azot', nameEn: 'nitrogen' }),
  'CO2(g)': D(-393.51, -394.36, 213.79, { cp: 37.1, name: 'dwutlenek węgla', nameEn: 'carbon dioxide' }),
  'H2SO4(l)': D(-814.0, -690.0, 156.9, { cp: 138.9, name: 'kwas siarkowy(VI) (stężony)', nameEn: 'sulfuric acid (concentrated)' }),
  'SO2(g)': D(-296.8, -300.1, 248.2, { cp: 39.9, name: 'dwutlenek siarki', nameEn: 'sulfur dioxide' }),
  'C12H22O11(s)': D(-2226.1, -1544.3, 360.2, { cp: 425, name: 'sacharoza (cukier)', nameEn: 'sucrose (sugar)', col: [0.97, 0.97, 0.96] }),
  'C12H22O11(aq)': D(-2220.3, null, null, { name: 'sacharoza (rozpuszczona)', nameEn: 'sucrose (dissolved)' }),
  'CH4(g)': D(-74.6, -50.5, 186.3, { cp: 35.7, name: 'metan', nameEn: 'methane' }),
  'Hg(g)': D(61.4, 31.8, 175.0, { cp: 20.8, name: 'pary rtęci', nameEn: 'mercury vapour' }),
  // gazy lotnych substancji rozpuszczonych — z nich prężności nad roztworem (prawo Henry’ego: ΔrG rozpuszczania gazu)
  'HCl(g)': D(-92.31, -95.30, 186.91, { cp: 29.1, name: 'chlorowodór', nameEn: 'hydrogen chloride' }),
  'NH3(g)': D(-45.9, -16.4, 192.8, { cp: 35.1, name: 'amoniak', nameEn: 'ammonia' }),
  'CH3COOH(g)': D(-432.25, -374.0, 282.5, { cp: 63.4, name: 'pary kwasu octowego', nameEn: 'acetic acid vapour' }),
  'I2(g)': D(62.42, 19.33, 260.69, { cp: 36.9, name: 'pary jodu', nameEn: 'iodine vapour' }),
  // metale (substancje proste)
  'Li(s)': D(0, 0, 29.1, { cp: 24.8 }), 'Na(s)': D(0, 0, 51.3, { cp: 28.2 }), 'K(s)': D(0, 0, 64.7, { cp: 29.6 }),
  'Mg(s)': D(0, 0, 32.7, { cp: 24.9 }), 'Ca(s)': D(0, 0, 41.6, { cp: 25.9 }), 'Al(s)': D(0, 0, 28.3, { cp: 24.2 }),
  'Zn(s)': D(0, 0, 41.6, { cp: 25.4 }), 'Fe(s)': D(0, 0, 27.3, { cp: 25.1 }), 'Cu(s)': D(0, 0, 33.2, { cp: 24.4, name: 'miedź (osad)', nameEn: 'copper (deposit)', col: [0.62, 0.27, 0.14] }),
  'Ag(s)': D(0, 0, 42.6, { cp: 25.4, name: 'srebro (kryształki)', nameEn: 'silver (crystals)', col: [0.62, 0.62, 0.6] }), 'Pb(s)': D(0, 0, 64.8, { cp: 26.4, name: 'ołów („drzewko”)', nameEn: 'lead (“tree”)', col: [0.32, 0.33, 0.36] }),
  'Ga(s)': D(0, 0, 40.8, { cp: 25.9 }), 'Hg(l)': D(0, 0, 75.9, { cp: 28.0 }), 'C(s)': D(0, 0, 5.7, { cp: 8.5 }),
  // tlenki
  'Li2O(s)': D(-597.9, -561.2, 37.6, { name: 'tlenek litu', nameEn: 'lithium oxide', col: [0.95, 0.95, 0.94] }),
  'Na2O(s)': D(-414.2, -375.5, 75.1, { name: 'tlenek sodu', nameEn: 'sodium oxide', col: [0.95, 0.95, 0.93] }),
  'Na2O2(s)': D(-510.9, -447.7, 95.0, { name: 'nadtlenek sodu', nameEn: 'sodium peroxide', col: [0.97, 0.92, 0.66] }),
  'KO2(s)': D(-284.9, -239.4, 116.7, { name: 'ponadtlenek potasu', nameEn: 'potassium superoxide', col: [1.0, 0.76, 0.28] }),
  'MgO(s)': D(-601.6, -569.3, 27.0, { name: 'tlenek magnezu', nameEn: 'magnesium oxide', col: [0.97, 0.97, 0.96] }),
  'CaO(s)': D(-634.9, -603.3, 38.1, { name: 'tlenek wapnia (wapno palone)', nameEn: 'calcium oxide (quicklime)', col: [0.95, 0.95, 0.93] }),
  'Al2O3(s)': D(-1675.7, -1582.3, 50.9, { name: 'tlenek glinu', nameEn: 'aluminium oxide', col: [0.96, 0.96, 0.96] }),
  'ZnO(s)': D(-350.5, -320.5, 43.7, { name: 'tlenek cynku', nameEn: 'zinc oxide', col: [0.97, 0.97, 0.95] }),
  'Fe3O4(s)': D(-1118.4, -1015.4, 146.4, { name: 'tlenek żelaza(II,III) (zgorzelina)', nameEn: 'iron(II,III) oxide (mill scale)', col: [0.1, 0.1, 0.11] }),
  'Fe2O3(s)': D(-824.2, -742.2, 87.4, { name: 'tlenek żelaza(III)', nameEn: 'iron(III) oxide', col: [0.45, 0.14, 0.07] }),
  'CuO(s)': D(-157.3, -129.7, 42.6, { name: 'tlenek miedzi(II)', nameEn: 'copper(II) oxide', col: [0.06, 0.06, 0.06] }),
  'Cu2O(s)': D(-168.6, -146.0, 93.1, { name: 'tlenek miedzi(I)', nameEn: 'copper(I) oxide', col: [0.6, 0.12, 0.06] }),
  'Ag2O(s)': D(-31.1, -11.2, 121.3, { name: 'tlenek srebra', nameEn: 'silver oxide', col: [0.3, 0.2, 0.12] }),
  'PbO(s)': D(-217.3, -187.9, 68.7, { name: 'tlenek ołowiu(II)', nameEn: 'lead(II) oxide', col: [0.95, 0.75, 0.2] }),
  'HgO(s)': D(-90.8, -58.5, 70.3, { name: 'tlenek rtęci(II)', nameEn: 'mercury(II) oxide', col: [0.85, 0.25, 0.1] }),
  'Ga2O3(s)': D(-1089.1, -998.3, 85.0, { name: 'tlenek galu', nameEn: 'gallium oxide', col: [0.95, 0.95, 0.95] }),
  'MnO2(s)': D(-520.0, -465.1, 53.1, { name: 'tlenek manganu(IV)', nameEn: 'manganese(IV) oxide', col: [0.05, 0.045, 0.04] }),
  // wodorotlenki (Ksp: [M][OH]ⁿ)
  'LiOH(s)': D(-487.5, -441.5, 42.8, { name: 'wodorotlenek litu', nameEn: 'lithium hydroxide' }),
  'NaOH(s)': D(-425.8, -379.7, 64.4, { name: 'wodorotlenek sodu', nameEn: 'sodium hydroxide' }),
  'KOH(s)': D(-424.6, -379.4, 81.2, { name: 'wodorotlenek potasu', nameEn: 'potassium hydroxide' }),
  'Mg(OH)2(s)': D(-924.5, -833.5, 63.2, { ksp: 5.61e-12, name: 'wodorotlenek magnezu', nameEn: 'magnesium hydroxide' }),
  'Ca(OH)2(s)': D(-985.2, -897.5, 83.4, { ksp: 5.02e-6, name: 'wodorotlenek wapnia', nameEn: 'calcium hydroxide' }),
  'Zn(OH)2(s)': D(-641.9, -553.5, 81.2, { ksp: 3e-17, name: 'wodorotlenek cynku', nameEn: 'zinc hydroxide' }),
  'Fe(OH)2(s)': D(-569.0, -486.5, 88.0, { ksp: 4.87e-17, name: 'wodorotlenek żelaza(II)', nameEn: 'iron(II) hydroxide' }),
  'Fe(OH)3(s)': D(-823.0, -696.5, 106.7, { ksp: 2.79e-39, name: 'wodorotlenek żelaza(III)', nameEn: 'iron(III) hydroxide' }),
  // ΔfG z Ksp (2,2·10⁻²⁰) i ΔfG jonów, S° z ΔfH i ΔfG (pierwiastki z bazy)
  'Cu(OH)2(s)': D(-449.8, -361.1, 71.5, { ksp: 2.2e-20, name: 'wodorotlenek miedzi(II)', nameEn: 'copper(II) hydroxide' }),
  'Al(OH)3(s)': D(-1276.0, null, null, { ksp: 3e-34, name: 'wodorotlenek glinu', nameEn: 'aluminium hydroxide' }),
  'Pb(OH)2(s)': D(-515.9, null, null, { ksp: 1.43e-20, name: 'wodorotlenek ołowiu(II)', nameEn: 'lead(II) hydroxide' }),
  // sole
  'AgCl(s)': D(-127.0, -109.8, 96.3, { ksp: 1.77e-10, name: 'chlorek srebra', nameEn: 'silver chloride' }),
  'AgI(s)': D(-61.8, -66.2, 115.5, { ksp: 8.52e-17, name: 'jodek srebra', nameEn: 'silver iodide' }),
  'PbI2(s)': D(-175.5, -173.6, 174.9, { ksp: 9.8e-9, name: 'jodek ołowiu(II)', nameEn: 'lead(II) iodide' }),
  'PbCl2(s)': D(-359.4, -314.1, 136.0, { ksp: 1.7e-5, name: 'chlorek ołowiu(II)', nameEn: 'lead(II) chloride' }),
  'CaCO3(s)': D(-1207.6, -1129.1, 91.7, { ksp: 3.36e-9, name: 'węglan wapnia', nameEn: 'calcium carbonate' }),
  'NaHCO3(s)': D(-950.8, -851.0, 101.7, { name: 'wodorowęglan sodu', nameEn: 'sodium bicarbonate' }),
  'Na2CO3(s)': D(-1130.7, -1044.4, 135.0, { name: 'węglan sodu', nameEn: 'sodium carbonate' }),
  'NaCl(s)': D(-411.2, -384.1, 72.1, { name: 'chlorek sodu', nameEn: 'sodium chloride' }),
  'CuSO4(s)': D(-771.4, -662.2, 109.2, { name: 'siarczan(VI) miedzi(II) bezwodny', nameEn: 'anhydrous copper(II) sulfate', col: [0.92, 0.93, 0.9] }),
  'KNO3(s)': D(-494.6, -394.9, 133.1, { name: 'azotan(V) potasu', nameEn: 'potassium nitrate', col: [0.97, 0.97, 0.97] }),
  'CuSO4·5H2O(s)': D(-2279.7, -1879.7, 300.4, { name: 'siarczan(VI) miedzi(II) — pięciowodny', nameEn: 'copper(II) sulfate pentahydrate', col: [0.15, 0.4, 0.85] }),
};

/* ---------------- wzory i masy ---------------- */
// skład pierwiastkowy wzoru (nawiasy, hydraty „·”, ładunek i faza pomijane)
export function composition(f) {
  // ładunek: „SO42-” → SO4, „Fe3+” → Fe, „Na+” → Na; „I3-” to trójjodek (cyfra po literze przy minusie — liczba atomów)
  let s = f.replace(/\((aq|s|l|g)\)$/, '');
  const ch = /(\d?)([+-])$/.exec(s);
  if (ch) { s = s.slice(0, -1); if (ch[1] && (/[0-9)]\d$/.test(s) || ch[2] === '+')) s = s.slice(0, -1); }
  const out = {};
  for (const part of s.split('·')) {
    const m = /^(\d+)(.*)$/.exec(part), mul = m ? +m[1] : 1, body = m ? m[2] : part;
    const stack = [{}]; let i = 0;
    while (i < body.length) {
      const c = body[i];
      if (c === '(') { stack.push({}); i++; continue; }
      if (c === ')') { i++; let n = ''; while (/\d/.test(body[i] || '')) n += body[i++]; const g = stack.pop(), k = n ? +n : 1; for (const e in g) stack[stack.length - 1][e] = (stack[stack.length - 1][e] || 0) + g[e] * k; continue; }
      const em = /^[A-Z][a-z]?/.exec(body.slice(i)); if (!em) { i++; continue; }
      i += em[0].length; let n = ''; while (/\d/.test(body[i] || '')) n += body[i++];
      stack[stack.length - 1][em[0]] = (stack[stack.length - 1][em[0]] || 0) + (n ? +n : 1);
    }
    for (const e in stack[0]) out[e] = (out[e] || 0) + stack[0][e] * mul;
  }
  return out;
}
export function formulaMass(f) { let m = 0; for (const [e, n] of Object.entries(composition(f))) { const el = bySymbol(e); if (!el) return NaN; m += el.mass * n; } return m; }

/* ---------------- termodynamika reakcji ---------------- */
const RX = new Map();
// „a A + b B -> c C + d D” (współczynniki ułamkowe dozwolone)
export function parseRxn(str) {
  const [l, r] = str.split('->'); if (!r) throw new Error('rxn: ' + str);
  const side = (s) => s.trim().split(/\s\+\s/).map((t) => { const m = /^([0-9.]+)\s+(.+)$/.exec(t.trim()); return m ? [+m[1], m[2].trim()] : [1, t.trim()]; });
  return { left: side(l), right: side(r) };
}
export function rxn(str) {
  if (RX.has(str)) return RX.get(str);
  const { left, right } = parseRxn(str); let dH = 0, dG = 0, ok = true;
  for (const [n, k] of right) { const s = SUBST[k]; if (!s) throw new Error('substancja: ' + k); dH += n * s.H; if (s.G == null) ok = false; else dG += n * s.G; }
  for (const [n, k] of left) { const s = SUBST[k]; if (!s) throw new Error('substancja: ' + k); dH -= n * s.H; if (s.G == null) ok = false; else dG -= n * s.G; }
  const o = { dH: dH * 1000, dG: ok ? dG * 1000 : null, dS: ok ? (dH - dG) * 1000 / T0 : null }; RX.set(str, o); return o;
}
// ΔrG w temperaturze T (°C): ΔrH − T·ΔrS (ΔrH i ΔrS stałe — przybliżenie Ellinghama)
export const dGat = (str, T) => { const r = rxn(str); return r.dG == null ? null : r.dH - (T + 273.15) * r.dS; };
export const K = (str, T = 25) => { const g = dGat(str, T); return g == null ? null : Math.exp(-g / (R * (T + 273.15))); };
// van ’t Hoff: K(T) = K(25 °C)·exp(−ΔrH/R·(1/T − 1/T°))
export const kAt = (K25, dH, T) => K25 * Math.exp(-dH / R * (1 / (T + 273.15) - 1 / T0));
// temperatura, w której ΔrG zmienia znak (°C) — np. rozkład termiczny
export const tSwitch = (str) => { const r = rxn(str); return r.dS ? r.dH / r.dS - 273.15 : null; };
