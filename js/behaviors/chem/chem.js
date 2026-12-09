// Chemia roztworów wodnych (laboratorium chemiczne). Roztwór to jony i cząsteczki w molach, objętość i temperatura.
// - pH z bilansu ładunków: mocne jony (Na⁺, Cl⁻, …) dają różnicę ładunków, kwas octowy i układ węglanowy są słabe
//   (stałe dysocjacji), iloczyn jonowy wody zależy od temperatury — nie ma osobnych H⁺ i OH⁻, wynikają z bilansu;
// - osady z iloczynu rozpuszczalności (AgCl, AgI, PbI₂ — rozpuszczalność rośnie z temperaturą, PbCl₂, wodorotlenki
//   Cu, Mg, Fe, Pb, Ag): przesycenie strąca, niedosycenie rozpuszcza; zawiesina opada (prędkość opadania), mieszanie
//   i bąble ją podnoszą;
// - kompleks FeSCN²⁺ (stała trwałości), rozkład H₂O₂ katalizowany jodkiem (Arrhenius, ciepło — reakcja sama się
//   przyspiesza), magnez w kwasie (powierzchnia wstążki), CO₂ z wodorowęglanu (przesycenie → bąble), Cu(OH)₂ → CuO
//   na gorąco, CuO w kwasie;
// - ciepło: palnik, straty do otoczenia, ciepło zobojętniania (z ubytku wolnych protonów i OH⁻ przy mieszaniu),
//   ciepła reakcji, wrzenie i parowanie;
// - etanol jako drugi rozpuszczalnik (cząsteczki EtOH w molach, objętość = woda + etanol): pojemność cieplna z obu,
//   parowanie z prężności par (Clausius–Clapeyron) i aktywności (równanie van Laara dla układu woda–etanol), wrzenie
//   w temperaturze pęcherzyka mieszaniny (100 °C dla wody, 78,3 °C dla etanolu, azeotrop ok. 78,2 °C), para bogatsza
//   w etanol niż ciecz;
// - mieszanie: świeżo wlana porcja to osobna strefa, która miesza się z resztą (szybciej przy mieszaniu bagietką
//   i przy bąblach) — reakcje biegną w każdej strefie osobno, więc osad rodzi się tam, gdzie spotkały się roztwory;
// - barwa z prawa Lamberta–Beera: pochłanianie w trzech pasmach (R, G, B), wskaźniki zależne od pH.
// - dane z bazy substancji (substances.js): ciepła reakcji (ΔrH z entalpii tworzenia), iloczyny rozpuszczalności
//   i ich zależność od temperatury (van ’t Hoff z ΔrH rozpuszczania — „złoty deszcz” PbI₂ wynika z danych), ciepło
//   strącania osadu, rozkład termiczny ciał stałych tam, gdzie ΔrG(T) < 0 (np. NaHCO₃ powyżej ok. 127 °C).
// Mixture — zawartość naczynia; Mixture.step(dt, { heatW, stir }) → zdarzenia (gazy, ciepło, reakcje).
import { ENV } from './env.js';
import { rxn, kAt, dGat, SUBST, K as Kdb } from './substances.js';

const RG = 8.314, P0 = 101325;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// ε w L/(mol·cm) w trzech pasmach (czerwone ~620 nm, zielone ~540 nm, niebieskie ~450 nm)
export const SPECIES = {
  'Na+': { z: 1, M: 22.99, f: 'Na⁺', name: 'kation sodu', nameEn: 'sodium ion' },
  'K+': { z: 1, M: 39.1, f: 'K⁺', name: 'kation potasu', nameEn: 'potassium ion' },
  'Zn2+': { z: 2, M: 65.38, f: 'Zn²⁺', name: 'kation cynku', nameEn: 'zinc ion' },
  'Fe2+': { z: 2, M: 55.85, f: 'Fe²⁺', name: 'kation żelaza(II)', nameEn: 'iron(II) ion', eps: [1.2, 0.15, 0.4] },
  'Al3+': { z: 3, M: 26.98, f: 'Al³⁺', name: 'kation glinu', nameEn: 'aluminium ion' },
  'Li+': { z: 1, M: 6.94, f: 'Li⁺', name: 'kation litu', nameEn: 'lithium ion' },
  'Ag+': { z: 1, M: 107.87, f: 'Ag⁺', name: 'kation srebra', nameEn: 'silver ion' },
  'Pb2+': { z: 2, M: 207.2, f: 'Pb²⁺', name: 'kation ołowiu(II)', nameEn: 'lead(II) ion' },
  'Cu2+': { z: 2, M: 63.55, f: 'Cu²⁺', name: 'kation miedzi(II)', nameEn: 'copper(II) ion', eps: [8, 2, 0.25] },
  'Fe3+': { z: 3, M: 55.85, f: 'Fe³⁺', name: 'kation żelaza(III)', nameEn: 'iron(III) ion', eps: [1, 15, 120] },
  'Ca2+': { z: 2, M: 40.08, f: 'Ca²⁺', name: 'kation wapnia', nameEn: 'calcium ion' },
  'Mg2+': { z: 2, M: 24.31, f: 'Mg²⁺', name: 'kation magnezu', nameEn: 'magnesium ion' },
  'Cl-': { z: -1, M: 35.45, f: 'Cl⁻', name: 'anion chlorkowy', nameEn: 'chloride ion' },
  'I-': { z: -1, M: 126.9, f: 'I⁻', name: 'anion jodkowy', nameEn: 'iodide ion' },
  'NO3-': { z: -1, M: 62.0, f: 'NO₃⁻', name: 'anion azotanowy', nameEn: 'nitrate ion' },
  'SO42-': { z: -2, M: 96.06, f: 'SO₄²⁻', name: 'anion siarczanowy', nameEn: 'sulfate ion' },
  'SCN-': { z: -1, M: 58.08, f: 'SCN⁻', name: 'anion tiocyjanianowy', nameEn: 'thiocyanate ion' },
  'FeSCN2+': { z: 2, M: 113.9, f: '[Fe(SCN)]²⁺', name: 'kompleks tiocyjanianożelazowy', nameEn: 'thiocyanatoiron complex', eps: [40, 2000, 4500] },
  'I3-': { z: -1, M: 380.7, f: 'I₃⁻', name: 'jod (trójjodek)', nameEn: 'iodine (triiodide)', eps: [50, 1800, 9000] },
  // jod cząsteczkowy w wodzie (żółtobrunatny, ε ≈ 750 przy 460 nm); z jodkiem tworzy I₃⁻ (stała z bazy, ok. 700)
  'I2': { z: 0, M: 253.8, f: 'I₂', name: 'jod cząsteczkowy', nameEn: 'molecular iodine', eps: [20, 150, 740] },
  'EtOH': { z: 0, M: 46.07, f: 'C₂H₅OH', name: 'etanol', nameEn: 'ethanol', solvent: true },
  // etanolan: zapisany osobno (bilans masy — z etanolu, a nie z wody), ale w bilansie ładunków liczony z równowagi
  // z etanolem i jonami OH⁻ (eq — poza sumą mocnych jonów, patrz ETO)
  'EtO-': { z: -1, eq: true, M: 45.06, f: 'C₂H₅O⁻', name: 'anion etanolanowy', nameEn: 'ethoxide ion' },
  'H2O2': { z: 0, M: 34.01, f: 'H₂O₂', name: 'nadtlenek wodoru', nameEn: 'hydrogen peroxide' },
  'Ac': { z: 0, M: 60.05, f: 'CH₃COOH / CH₃COO⁻', name: 'kwas octowy i octany', nameEn: 'acetic acid and acetate', weak: true },
  'C': { z: 0, M: 61.02, f: 'CO₂ / HCO₃⁻ / CO₃²⁻', name: 'CO₂ i węglany', nameEn: 'CO₂ and carbonates', weak: true },
  'N': { z: 0, M: 17.03, f: 'NH₃ / NH₄⁺', name: 'amoniak i jony amonowe', nameEn: 'ammonia and ammonium', weak: true },
  'CuNH3': { z: 2, M: 131.7, f: '[Cu(NH₃)₄]²⁺', name: 'kation tetraaminamiedzi(II) (ciemnoniebieski)', nameEn: 'tetraamminecopper(II) (deep blue)', eps: [55, 14, 1.2] },
  'AgNH3': { z: 1, M: 141.9, f: '[Ag(NH₃)₂]⁺', name: 'kation diaminasrebra(I)', nameEn: 'diamminesilver(I) ion' },
  'MnO4-': { z: -1, M: 118.9, f: 'MnO₄⁻', name: 'anion manganianowy(VII) (fioletowy)', nameEn: 'permanganate (purple)', eps: [300, 2400, 700] },
  'Mn2+': { z: 2, M: 54.94, f: 'Mn²⁺', name: 'kation manganu(II) (prawie bezbarwny)', nameEn: 'manganese(II) ion (almost colourless)' },
  'Cr2O72-': { z: -2, M: 216.0, f: 'Cr₂O₇²⁻', name: 'anion dichromianowy(VI) (pomarańczowy)', nameEn: 'dichromate (orange)', eps: [3, 80, 420] },
  'Cr3+': { z: 3, M: 52.0, f: 'Cr³⁺', name: 'kation chromu(III) (zielony)', nameEn: 'chromium(III) ion (green)', eps: [17, 5, 14] },
  'S2O32-': { z: -2, M: 112.1, f: 'S₂O₃²⁻', name: 'anion tiosiarczanowy', nameEn: 'thiosulfate ion' },
  'S4O62-': { z: -2, M: 224.3, f: 'S₄O₆²⁻', name: 'anion tetrationianowy', nameEn: 'tetrathionate ion' },
  'AcH': { z: 0, M: 44.05, f: 'CH₃CHO', name: 'aldehyd octowy', nameEn: 'acetaldehyde' },
  'starch': { z: 0, M: 1, f: '(C₆H₁₀O₅)ₙ', name: 'skrobia (z jodem — granatowa)', nameEn: 'starch (navy blue with iodine)', ind: true },
  'H2SO4': { z: 0, M: 98.08, f: 'H₂SO₄', name: 'kwas siarkowy(VI) — niezdysocjowany (stężony)', nameEn: 'sulfuric acid — undissociated (concentrated)', solvent: true },
  'Suc': { z: 0, M: 342.3, f: 'C₁₂H₂₂O₁₁', name: 'sacharoza (rozpuszczona)', nameEn: 'sucrose (dissolved)' },
  'surf': { z: 0, M: 300, f: 'SDS…', name: 'detergent (płyn do naczyń)', nameEn: 'detergent (washing-up liquid)' },
  // produkty zmydlania oleju: oleinian (mydło — środek powierzchniowo czynny) i glicerol; vol — objętość molowa w roztworze (L/mol)
  // oleinian: zasada sprzężona kwasu oleinowego (eq — w bilansie ładunków z równowagi, KOLE); niezdysocjowany kwas
  // praktycznie nie rozpuszcza się w wodzie i wydziela się jako oleista warstwa (ORG.HOle)
  'Ole-': { z: -1, eq: true, M: 281.45, f: 'C₁₇H₃₃COO⁻', name: 'anion oleinianowy (mydło)', nameEn: 'oleate ion (soap)', surf: true, vol: 0.31 },
  'DCM': { z: 0, M: 84.93, f: 'CH₂Cl₂', name: 'dichlorometan (rozpuszczony)', nameEn: 'dichloromethane (dissolved)', vol: 0.0641 },
  'Gly': { z: 0, M: 92.09, f: 'C₃H₅(OH)₃', name: 'glicerol', nameEn: 'glycerol', vol: 0.0731 },
  'dyeR': { z: 0, M: 496, f: 'E129', name: 'barwnik czerwony (czerwień Allura)', nameEn: 'red dye (Allura red)', eps: [200, 25000, 12000] },
  'dyeB': { z: 0, M: 793, f: 'E133', name: 'barwnik niebieski (błękit brylantowy)', nameEn: 'blue dye (brilliant blue)', eps: [100000, 15000, 2000] },
  'dyeG': { z: 0, M: 808, f: 'E143', name: 'barwnik zielony (zieleń trwała)', nameEn: 'green dye (fast green)', eps: [60000, 3000, 25000] },
  'php': { z: 0, M: 318.3, f: 'C₂₀H₁₄O₄', name: 'fenoloftaleina', nameEn: 'phenolphthalein', ind: true },
  // fluorofory (lampa UV — fluo.js): śladowe ilości jak wskaźniki; fluoresceina — barwa z pH (fluEps), chinina
  // i rozjaśniacz optyczny w świetle dziennym bezbarwne
  'Flu': { z: 0, M: 332.3, f: 'C₂₀H₁₂O₅', name: 'fluoresceina', nameEn: 'fluorescein', ind: true },
  'Qn': { z: 0, M: 324.4, f: 'C₂₀H₂₄N₂O₂', name: 'chinina', nameEn: 'quinine', eps: [0, 0, 0] },
  'RhB': { z: 0, M: 479.0, f: 'C₂₈H₃₁ClN₂O₃', name: 'rodamina B', nameEn: 'rhodamine B', eps: [9000, 75000, 14000] },
  'OBA': { z: 0, M: 562.6, f: 'C₂₈H₂₀Na₂O₆S₂', name: 'rozjaśniacz optyczny', nameEn: 'optical brightener', eps: [0, 0, 0] },
  'univ': { z: 0, M: 300, f: '—', name: 'wskaźnik uniwersalny', nameEn: 'universal indicator', ind: true },
};

// osady: jony (OH⁻ z pH), iloczyn rozpuszczalności (25 °C; PbI₂ zależny od temperatury), wygląd, opadanie (m/s)
export const SOLIDS = {
  AgCl: { db: 'AgCl(s) -> Ag+(aq) + Cl-(aq)', ions: { 'Ag+': 1, 'Cl-': 1 }, Ksp: 1.8e-10, M: 143.3, rho: 5560, col: [0.92, 0.92, 0.9], settle: 0.004, f: 'AgCl', name: 'chlorek srebra (biały, serowaty)', nameEn: 'silver chloride (white, curdy)' },
  AgI: { db: 'AgI(s) -> Ag+(aq) + I-(aq)', ions: { 'Ag+': 1, 'I-': 1 }, Ksp: 8.5e-17, M: 234.8, rho: 5680, col: [0.95, 0.9, 0.58], settle: 0.004, f: 'AgI', name: 'jodek srebra (bladożółty)', nameEn: 'silver iodide (pale yellow)' },
  PbI2: { db: 'PbI2(s) -> Pb2+(aq) + 2 I-(aq)', ions: { 'Pb2+': 1, 'I-': 2 }, Ksp: 9.8e-9, M: 461, rho: 6160, col: [1.0, 0.76, 0.12], settle: 0.005, glitter: true, f: 'PbI₂', name: 'jodek ołowiu(II) (złocisty)', nameEn: 'lead(II) iodide (golden)' },
  PbCl2: { db: 'PbCl2(s) -> Pb2+(aq) + 2 Cl-(aq)', ions: { 'Pb2+': 1, 'Cl-': 2 }, Ksp: 1.7e-5, M: 278.1, rho: 5850, col: [0.95, 0.95, 0.94], settle: 0.006, glitter: true, f: 'PbCl₂', name: 'chlorek ołowiu(II) (białe igły)', nameEn: 'lead(II) chloride (white needles)' },
  // dehyd — wodorotlenek przechodzi w tlenek, gdy ΔrG(T) < 0 (z bazy); szybkość: k w 80 °C i Ea — szacunek
  'Cu(OH)2': { dehyd: { to: 'CuO', rx: 'Cu(OH)2(s) -> CuO(s) + H2O(l)', k80: 0.06, Ea: 146000 }, db: 'Cu(OH)2(s) -> Cu2+(aq) + 2 OH-(aq)', ions: { 'Cu2+': 1, 'OH-': 2 }, Ksp: 2.2e-20, M: 97.56, rho: 3370, col: [0.32, 0.6, 0.95], settle: 0.0015, gel: true, f: 'Cu(OH)₂', name: 'wodorotlenek miedzi(II) (niebieski, galaretowaty)', nameEn: 'copper(II) hydroxide (blue, gelatinous)' },
  'Mg(OH)2': { db: 'Mg(OH)2(s) -> Mg2+(aq) + 2 OH-(aq)', ions: { 'Mg2+': 1, 'OH-': 2 }, Ksp: 5.6e-12, M: 58.32, rho: 2340, col: [0.94, 0.94, 0.94], settle: 0.002, gel: true, f: 'Mg(OH)₂', name: 'wodorotlenek magnezu (biały)', nameEn: 'magnesium hydroxide (white)' },
  'Fe(OH)3': { db: 'Fe(OH)3(s) -> Fe3+(aq) + 3 OH-(aq)', ions: { 'Fe3+': 1, 'OH-': 3 }, Ksp: 1e-37, M: 106.9, rho: 3400, col: [0.55, 0.26, 0.08], settle: 0.0015, gel: true, f: 'Fe(OH)₃', name: 'wodorotlenek żelaza(III) (rdzawy)', nameEn: 'iron(III) hydroxide (rust brown)' },
  'Pb(OH)2': { db: 'Pb(OH)2(s) -> Pb2+(aq) + 2 OH-(aq)', ions: { 'Pb2+': 1, 'OH-': 2 }, Ksp: 1.4e-20, M: 241.2, rho: 7590, col: [0.93, 0.93, 0.92], settle: 0.003, f: 'Pb(OH)₂', name: 'wodorotlenek ołowiu(II) (biały)', nameEn: 'lead(II) hydroxide (white)' },
  Ag2O: { db: '0.5 Ag2O(s) + 0.5 H2O(l) -> Ag+(aq) + OH-(aq)', ions: { 'Ag+': 1, 'OH-': 1 }, Ksp: 2e-8, M: 115.9, rho: 7140, col: [0.3, 0.2, 0.12], settle: 0.004, f: 'Ag₂O', name: 'tlenek srebra (brunatny)', nameEn: 'silver oxide (brown)' },
  CaCO3: { db: 'CaCO3(s) -> Ca2+(aq) + CO32-(aq)', ions: { 'Ca2+': 1, 'CO32-': 1 }, Ksp: 3.3e-9, M: 100.1, rho: 2710, col: [0.97, 0.97, 0.96], settle: 0.0025, f: 'CaCO₃', name: 'węglan wapnia (biały, mleczny)', nameEn: 'calcium carbonate (white, milky)' },
  MnO2: { M: 86.94, rho: 5030, col: [0.05, 0.045, 0.04], settle: 0.008, f: 'MnO₂', name: 'tlenek manganu(IV) (katalizator)', nameEn: 'manganese(IV) oxide (catalyst)' },
  yeast: { M: 1, rho: 1100, col: [0.82, 0.7, 0.5], settle: 0.0006, gel: true, f: 'drożdże', name: 'drożdże (katalaza)', nameEn: 'yeast (catalase)' },
  yeastDead: { M: 1, rho: 1100, col: [0.72, 0.6, 0.42], settle: 0.0006, gel: true, f: 'drożdże', name: 'drożdże zdenaturowane (bez katalazy)', nameEn: 'denatured yeast (no catalase)' },
  // tlenki zasadowe w kwasie: MO + 2 H⁺ → M²⁺ + H₂O (acid: jon, k — szacunek szybkości roztwarzania)
  CuO: { acid: { ion: 'Cu2+', k: 0.4 }, M: 79.55, rho: 6310, col: [0.06, 0.06, 0.06], settle: 0.006, f: 'CuO', name: 'tlenek miedzi(II) (czarny)', nameEn: 'copper(II) oxide (black)' },
  // soda: rozpuszczalność z tablic (g/100 g wody), ciepło z bazy; 'C' — węgiel nieorganiczny w roztworze
  NaHCO3: { db: 'NaHCO3(s) -> Na+(aq) + HCO3-(aq)', sol: { ions: { 'Na+': 1, C: 1 }, hyd: 0, Ma: 84.01, tab: [[0, 6.9], [10, 8.15], [20, 9.6], [30, 11.1], [40, 12.7], [50, 14.45], [60, 16.4]] }, M: 84.01, rho: 2200, col: [0.97, 0.97, 0.96], settle: 0.02, f: 'NaHCO₃', name: 'wodorowęglan sodu (soda oczyszczona)', nameEn: 'sodium bicarbonate (baking soda)' },
  'Ca(OH)2': { db: 'Ca(OH)2(s) -> Ca2+(aq) + 2 OH-(aq)', ions: { 'Ca2+': 1, 'OH-': 2 }, Ksp: 3.3e-5,   /* stężeniowy (bez współczynników aktywności): nasycony roztwór ok. 0,02 mol/dm³ */ M: 74.09, rho: 2211, col: [0.96, 0.96, 0.95], settle: 0.002, f: 'Ca(OH)₂', name: 'wodorotlenek wapnia (biały)', nameEn: 'calcium hydroxide (white)' },
  'Zn(OH)2': { db: 'Zn(OH)2(s) -> Zn2+(aq) + 2 OH-(aq)', ions: { 'Zn2+': 1, 'OH-': 2 }, Ksp: 3e-17, M: 99.42, rho: 3050, col: [0.95, 0.95, 0.95], settle: 0.002, gel: true, f: 'Zn(OH)₂', name: 'wodorotlenek cynku (biały, galaretowaty)', nameEn: 'zinc hydroxide (white, gelatinous)' },
  'Fe(OH)2': { db: 'Fe(OH)2(s) -> Fe2+(aq) + 2 OH-(aq)', ions: { 'Fe2+': 1, 'OH-': 2 }, Ksp: 4.87e-17, M: 89.86, rho: 3400, col: [0.5, 0.62, 0.45], settle: 0.0015, gel: true, f: 'Fe(OH)₂', name: 'wodorotlenek żelaza(II) (zielonkawy)', nameEn: 'iron(II) hydroxide (greenish)' },
  'Al(OH)3': { db: 'Al(OH)3(s) -> Al3+(aq) + 3 OH-(aq)', ions: { 'Al3+': 1, 'OH-': 3 }, Ksp: 3e-34, M: 78.0, rho: 2420, col: [0.96, 0.96, 0.97], settle: 0.0012, gel: true, f: 'Al(OH)₃', name: 'wodorotlenek glinu (biały, galaretowaty)', nameEn: 'aluminium hydroxide (white, gelatinous)' },
  // metale wydzielone z roztworu (wypieranie) i tlenki ze spalania metali (bez jonów — nie rozpuszczają się)
  Cu: { M: 63.55, rho: 8960, col: [0.62, 0.27, 0.14], settle: 0.02, f: 'Cu', name: 'miedź (czerwonobrunatny nalot)', nameEn: 'copper (red-brown deposit)' },
  Ag: { M: 107.87, rho: 10490, col: [0.6, 0.6, 0.58], settle: 0.02, glitter: true, f: 'Ag', name: 'srebro (szare kryształki)', nameEn: 'silver (grey crystals)' },
  Pb: { M: 207.2, rho: 11340, col: [0.3, 0.31, 0.34], settle: 0.02, glitter: true, f: 'Pb', name: 'ołów (ciemnoszare blaszki)', nameEn: 'lead (dark grey flakes)' },
  Fe: { M: 55.85, rho: 7870, col: [0.18, 0.18, 0.19], settle: 0.02, f: 'Fe', name: 'żelazo (ciemnoszary proszek)', nameEn: 'iron (dark grey powder)' },
  Zn: { M: 65.38, rho: 7140, col: [0.45, 0.47, 0.5], settle: 0.02, f: 'Zn', name: 'cynk (szary proszek)', nameEn: 'zinc (grey powder)' },
  MgO: { M: 40.3, rho: 3580, col: [0.97, 0.97, 0.96], settle: 0.004, f: 'MgO', name: 'tlenek magnezu (biały)', nameEn: 'magnesium oxide (white)' },
  ZnO: { M: 81.38, rho: 5610, col: [0.97, 0.97, 0.95], settle: 0.005, f: 'ZnO', name: 'tlenek cynku (biały)', nameEn: 'zinc oxide (white)' },
  Fe3O4: { M: 231.5, rho: 5170, col: [0.1, 0.1, 0.11], settle: 0.008, f: 'Fe₃O₄', name: 'tlenek żelaza(II,III) (czarny)', nameEn: 'iron(II,III) oxide (black)' },
  Al2O3: { M: 101.96, rho: 3950, col: [0.96, 0.96, 0.96], settle: 0.005, f: 'Al₂O₃', name: 'tlenek glinu (biały)', nameEn: 'aluminium oxide (white)' },
  Ga2O3: { M: 187.44, rho: 5880, col: [0.95, 0.95, 0.95], settle: 0.005, f: 'Ga₂O₃', name: 'tlenek galu (biały)', nameEn: 'gallium oxide (white)' },
  Na2CO3: { db: 'Na2CO3(s) -> 2 Na+(aq) + CO32-(aq)', sol: { ions: { 'Na+': 2, C: 1 }, hyd: 0, Ma: 105.99, tab: [[0, 7.0], [10, 12.5], [20, 21.5], [30, 39.7], [40, 49.0], [60, 46.0], [80, 43.9], [100, 45.5]] }, M: 105.99, rho: 2540, col: [0.97, 0.97, 0.96], settle: 0.02, f: 'Na₂CO₃', name: 'węglan sodu (soda kalcynowana)', nameEn: 'sodium carbonate (soda ash)' },
  // cukier, karmel (częściowo odwodniony) i węgiel z odwodnienia — porowata „gąbka” (gęstość pozorna szkieletu 100 kg/m³,
  // z porowatością osadu ok. 30 kg/m³ — jak węglowy wąż z cukru)
  C12H22O11: { M: 342.3, rho: 1590, col: [0.97, 0.97, 0.96], settle: 0.03, heap: true, f: 'C₁₂H₂₂O₁₁', name: 'cukier (sacharoza)', nameEn: 'sugar (sucrose)' },
  caramel: { M: 270.2, rho: 1500, col: [0.42, 0.2, 0.05], settle: 0.02, f: 'C₁₂H₁₄O₇…', name: 'karmel — cukier częściowo odwodniony (brunatny)', nameEn: 'caramel — partly dehydrated sugar (brown)' },
  C: { M: 12.01, rho: 100, col: [0.035, 0.033, 0.03], settle: 0, foam: true, f: 'C', name: 'węgiel (porowata czarna masa)', nameEn: 'carbon (porous black mass)' },
  // sole dobrze rozpuszczalne: rozpuszczalność z tablic (g soli bezwodnej na 100 g wody) zależna od temperatury —
  // nadmiar krystalizuje (hydrat zabiera wodę z roztworu), niedobór rozpuszcza kryształy; bez zarodków roztwór może być
  // lekko przesycony. Ciepło rozpuszczania z bazy.
  'CuSO4·5H2O': { db: 'CuSO4·5H2O(s) -> Cu2+(aq) + SO42-(aq) + 5 H2O(l)', sol: { ions: { 'Cu2+': 1, 'SO42-': 1 }, hyd: 5, Ma: 159.61, tab: [[0, 14.3], [10, 17.4], [20, 20.7], [30, 25.0], [40, 28.5], [50, 33.3], [60, 40.0], [80, 55.0], [100, 75.4]] },
    M: 249.69, rho: 2286, col: [0.12, 0.36, 0.86], settle: 0.02, glitter: true, heap: true, f: 'CuSO₄·5H₂O', name: 'siarczan(VI) miedzi(II) pięciowodny (niebieskie kryształy)', nameEn: 'copper(II) sulfate pentahydrate (blue crystals)' },
  // bezwodny (biały, z prażenia hydratu): z wodą od razu przyłącza 5 cząsteczek i niebieszczeje (ciepło hydratacji z bazy)
  CuSO4: { hyd: { to: 'CuSO4·5H2O', n: 5, db: 'CuSO4(s) + 5 H2O(l) -> CuSO4·5H2O(s)' }, M: 159.61, rho: 3600, col: [0.93, 0.94, 0.91], settle: 0.02, heap: true, f: 'CuSO₄', name: 'siarczan(VI) miedzi(II) bezwodny (biały proszek)', nameEn: 'anhydrous copper(II) sulfate (white powder)' },
  KNO3: { db: 'KNO3(s) -> K+(aq) + NO3-(aq)', sol: { ions: { 'K+': 1, 'NO3-': 1 }, hyd: 0, Ma: 101.10, tab: [[0, 13.3], [10, 20.9], [20, 31.6], [30, 45.8], [40, 63.9], [50, 85.5], [60, 110], [70, 138], [80, 169], [90, 202], [100, 246]] },
    M: 101.10, rho: 2109, col: [0.97, 0.97, 0.97], settle: 0.02, glitter: true, heap: true, f: 'KNO₃', name: 'azotan(V) potasu (bezbarwne igły)', nameEn: 'potassium nitrate (colourless needles)' },
  // chlorek sodu: rozpuszczalność prawie niezależna od temperatury (CRC: 35,65 g/100 g w 0 °C, 39,07 g w 100 °C) —
  // krystalizuje przy odparowaniu (sześcienne kryształki)
  NaCl: { db: 'NaCl(s) -> Na+(aq) + Cl-(aq)', sol: { ions: { 'Na+': 1, 'Cl-': 1 }, hyd: 0, Ma: 58.44, tab: [[0, 35.65], [10, 35.72], [20, 35.89], [30, 36.09], [40, 36.37], [50, 36.69], [60, 37.04], [70, 37.46], [80, 37.93], [90, 38.47], [100, 39.07]] },
    M: 58.44, rho: 2165, col: [0.97, 0.97, 0.97], settle: 0.02, glitter: true, heap: true, f: 'NaCl', name: 'chlorek sodu (sześcienne kryształki)', nameEn: 'sodium chloride (cubic crystals)' },
  // jod: rozpuszczalność w wodzie z bazy (I₂(s) → I₂(aq): ok. 1,3·10⁻³ mol/dm³ w 25 °C), sublimuje
  I2: { db: 'I2(s) -> I2(aq)', ions: { I2: 1 }, Ksp: Kdb('I2(s) -> I2(aq)'), M: 253.81, rho: 4933, col: [0.18, 0.12, 0.22], settle: 0.02, glitter: true, heap: true, f: 'I₂', name: 'jod (fioletowoczarne kryształy)', nameEn: 'iodine (violet-black crystals)' },
  Mg: { M: 24.31, rho: 1740, col: [0.78, 0.79, 0.8], settle: 0.05, metal: true, f: 'Mg', name: 'magnez (wstążka)', nameEn: 'magnesium (ribbon)' },
};
export const PPT = Object.keys(SOLIDS).filter((k) => SOLIDS[k].ions);
// ciepło rozpuszczania osadu (J/mol) z bazy i Ksp(T) z van ’t Hoffa
for (const k in SOLIDS) { const S = SOLIDS[k]; if (S.db) S.dHdis = rxn(S.db).dH; if (S.hyd) { const H = S.hyd; H.dH = rxn(H.db).dH; H.aEq = (T) => { const g = dGat(H.db, T); return g == null ? 0 : Math.exp(g / (RG * (T + 273.15)) / H.n); }; } }   // aEq — aktywność wody w równowadze hydrat ⇌ sól bezwodna
export const SOLUB = Object.keys(SOLIDS).filter((k) => SOLIDS[k].sol);
// rozpuszczalność (mol soli na kg wody) w temperaturze T — interpolacja tablicy
export function solubility(S, T) { const t = S.sol.tab; let g = t[t.length - 1][1]; if (T <= t[0][0]) g = t[0][1]; else for (let i = 1; i < t.length; i++) if (T <= t[i][0]) { const [a, ga] = t[i - 1], [b, gb] = t[i]; g = ga + (gb - ga) * (T - a) / (b - a); break; } return g * 10 / S.sol.Ma; }
const kspAt = (s, T) => (s.dHdis ? kAt(s.Ksp, s.dHdis, T) : s.Ksp);
// katalizatory: substrat, prawo szybkości, produkty (na mol substratu) i ciepło z bazy. Stałe: MnO₂ — szacunek
// (zależy od rozdrobnienia proszku); katalaza w drożdżach — Km ok. 0,1 mol/dm³ (rząd wielkości z literatury), optimum
// ok. 37 °C, denaturacja powyżej ok. 45 °C
export const CATALYSTS = {
  MnO2: { sub: 'H2O2', law: 'surface', k: 0.01, Ea: 50000, out: { O2: 0.5 }, key: 'H2O2cat' },
  yeast: { sub: 'H2O2', law: 'enzyme', vmax: 0.002, Km: 0.1, Ea: 40000, Topt: 37, Tden: 45, dead: 'yeastDead', out: { O2: 0.5 }, key: 'H2O2cat' },
};
for (const C of Object.values(CATALYSTS)) C.dH = rxn('H2O2(aq) -> H2O(l) + 0.5 O2(g)').dH;
// aktywność wody nad roztworami kwasu siarkowego (25 °C) w funkcji % masowych — interpolacja logarytmu
const AW_H2SO4 = [[0, 1], [10, 0.94], [20, 0.87], [30, 0.75], [40, 0.57], [50, 0.38], [60, 0.18], [70, 0.053], [80, 0.009], [90, 0.0006], [98, 0.00002]];
function awH2SO4(w) { const t = AW_H2SO4; if (w <= 0) return 1; if (w >= t[t.length - 1][0]) return t[t.length - 1][1]; for (let i = 1; i < t.length; i++) if (w <= t[i][0]) { const f = (w - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return Math.exp(Math.log(t[i - 1][1]) + (Math.log(t[i][1]) - Math.log(t[i - 1][1])) * f); } return 1; }
// odwadnianie stężonym kwasem siarkowym (związki organiczne): kolejne etapy — produkt, woda oddana na mol, ile moli
// produktu, k i rząd względem ułamka kwasu, Ea (szacunki dopasowane do przebiegu węglowego węża), ciepło z bazy
export const DEHYDRATE = {
  C12H22O11: { to: 'caramel', per: 1, w: 4, k: 0.0015, order: 2, Ea: 80000, cap: 40, sol: 'Suc', key: 'sugarDehyd', first: true },
  caramel: { to: 'C', per: 12, w: 7, k: 0.004, order: 1, Ea: 80000, cap: 40, key: 'sugarDehyd' },
};
// utlenianie przez gorący stężony kwas siarkowy (szybkość — szacunek)
export const OXACID = { C: { rx: 'C(s) + 2 H2SO4(l) -> CO2(g) + 2 SO2(g) + 2 H2O(l)', acid: 2, water: 2, gas: { CO2: 1, SO2: 2 }, k: 0.004, Ea: 100000, Tmin: 80, key: 'Cox' } };
// gazy rozpuszczone: prawo Henry’ego (k_H w mol/(dm³·atm) w 25 °C, d ln k_H / d(1/T) w K — Sander 2015)
export const GASES = { CO2: { kH: 0.034, vH: 2400 } };
// zmydlanie estrów z warstwy organicznej jonami OH⁻ z wody (reakcja na granicy faz): ester + n OH⁻ → produkty w wodzie.
// Szybkość r = k(T)·[ester]·[OH⁻]·(objętość obu cieczy)·kontakt; k — olej spożywczy z NaOH w 60 °C, 0,0125 dm³/(mol·min)
// przy mocnym mieszaniu (Lestari i in., kinetyka zmydlania oleju), zależność od temperatury: Ea ≈ 41 kJ/mol (zmydlanie
// octanu etylu); kontakt — emulsja (wstrząśnięcie, mieszanie) albo spokojna granica faz (pole powierzchni względem
// emulsji o kroplach ok. 0,1 mm — szacunek). Ciepło na grupę estrową — z danych zmydlania octanu etylu (wzorcowy ester)
// kwas oleinowy (pojedyncze cząsteczki): Ka = 1,26·10⁻⁵ — długołańcuchowy kwas tłuszczowy (kwas mirystynowy, Robb 1966)
export const KOLE = 1.26e-5;
export const SAPONIFY = {
  TG: { n: 3, out: { Gly: 1, 'Ole-': 3 }, k60: 0.0125 / 60, Ea: 41000, key: 'sap', dH: 3 * rxn('CH3COOC2H5(l) + OH-(aq) -> CH3COO-(aq) + C2H5OH(l)').dH },
};
// lotne substancje rozpuszczone: prężność nad roztworem p = a / K(T), K — stała rozpuszczania gazu z bazy (ΔrG, ΔrH:
// van ’t Hoff), a — aktywność postaci lotnej: wolny NH₃ (zależny od pH), niezdysocjowany kwas octowy, jod I₂ (bez I₃⁻),
// chlorowodór z iloczynu [H⁺][Cl⁻]·γ±² (γ± z tablicy HCl — Hamer i Wu 1972, 25 °C; stąd azeotrop kwasu solnego).
// Uchodzą z parą wodną przy parowaniu i wrzeniu (w stosunku p_i do prężności rozpuszczalnika) — do chłodnicy albo do
// powietrza; ciepło odparowania = −ΔrH rozpuszczania. k — klucz w roztworze (usunięcie Cl⁻ zabiera też H⁺ z bilansu ładunków)
const G_HCL = [[0, 1], [0.1, 0.797], [0.5, 0.759], [1, 0.811], [2, 1.009], [3, 1.316], [4, 1.757], [5, 2.38], [6, 3.23], [7, 4.38], [8, 5.90], [10, 10.40], [12, 17.32], [14, 27.4], [16, 42.3]];
export function gammaHCl(I) {
  const t = G_HCL, x = Math.max(0, I); if (x >= t[t.length - 1][0]) return t[t.length - 1][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, ga] = t[i - 1], [b, gb] = t[i], f = (Math.sqrt(x) - Math.sqrt(a)) / (Math.sqrt(b) - Math.sqrt(a)); return Math.exp(Math.log(ga) + f * (Math.log(gb) - Math.log(ga))); }
  return 1;
}
const ionicI = (z, V) => { let I = (z.h || 0) + (z.oh || 0); for (const k in z.n) { const s = SPECIES[k]; if (s && s.z) I += s.z * s.z * z.n[k] / V; } return I / 2; };
export const VOLATILE = [
  { k: 'Cl-', air: 'HCl', M: 0.03646, rx: 'HCl(g) -> H+(aq) + Cl-(aq)', act: (z, V) => (z.h || 0) * (z.n['Cl-'] || 0) / V * gammaHCl(ionicI(z, V)) ** 2, avail: (z, V) => Math.min(z.n['Cl-'] || 0, (z.h || 0) * V) },
  { k: 'N', air: 'NH3', M: 0.01703, rx: 'NH3(g) -> NH3(aq)', act: (z, V) => (z.n.N || 0) / V * KN / (KN + (z.h || 1e-7)), avail: (z) => z.n.N || 0 },
  { k: 'Ac', air: 'AcOH', M: 0.06005, rx: 'CH3COOH(g) -> CH3COOH(aq)', act: (z) => z.hac || 0, avail: (z) => z.n.Ac || 0 },
  { k: 'I2', air: 'I2', M: 0.2538, rx: 'I2(g) -> I2(aq)', act: (z, V) => (z.n.I2 || 0) / V, avail: (z) => z.n.I2 || 0 },
  // rozpuszczony dichlorometan: prężność proporcjonalna do nasycenia, p = (c / c_nas)·p°(T) (nasycony roztwór ma prężność
  // czystej cieczy — obie fazy w równowadze)
  { k: 'DCM', air: 'DCM', M: 0.08493, org: 'CH2Cl2', avail: (z) => z.n.DCM || 0 },
];
// prężność lotnej substancji nad strefą (atm; K z bazy jest na 1 bar)
const volP = (X, z, T) => { const V = z.V; if (V <= 1e-8) return 0; if (X.org) { const o = ORG[X.org]; return (z.n[X.k] || 0) / V / o.sw * psOrg(X.org, T); } const a = X.act(z, V); return a > 0 ? a / Kdb(X.rx, T) / 1.01325 : 0; };
// ciepła reakcji z bazy (J/mol)
const QH = {
  H2O2: -rxn('H2O2(aq) -> H2O(l) + 0.5 O2(g)').dH, Mg: -rxn('Mg(s) + 2 H+(aq) -> Mg2+(aq) + H2(g)').dH, NaHCO3: rxn('NaHCO3(s) -> Na+(aq) + HCO3-(aq)').dH,
  IOX: -rxn('H2O2(aq) + 2 H+(aq) + 3 I-(aq) -> I3-(aq) + 2 H2O(l)').dH, H2SO4: -rxn('H2SO4(l) -> 2 H+(aq) + SO42-(aq)').dH, Suc: rxn('C12H22O11(s) -> C12H22O11(aq)').dH, Dehyd: -rxn('C12H22O11(s) -> 12 C(s) + 11 H2O(l)').dH, Cox: rxn('C(s) + 2 H2SO4(l) -> CO2(g) + 2 SO2(g) + 2 H2O(l)').dH,
  CO2: rxn('HCO3-(aq) + H+(aq) -> CO2(g) + H2O(l)').dH, NEUT: -rxn('H+(aq) + OH-(aq) -> H2O(l)').dH, Na2CO3: rxn('Na2CO3(s) -> 2 Na+(aq) + CO32-(aq)').dH,
};
DEHYDRATE.C12H22O11.dH = QH.Dehyd * 4 / 11; DEHYDRATE.C12H22O11.dHsol = QH.Suc; DEHYDRATE.caramel.dH = QH.Dehyd * 7 / 11;
for (const X of Object.values(OXACID)) X.dH = rxn(X.rx).dH;
// rozkład termiczny ciał stałych: zachodzi, gdy ΔrG(T) < 0, szybkość rośnie z nadwyżką temperatury
export const DECOMP = {
  NaHCO3: { rx: '2 NaHCO3(s) -> Na2CO3(s) + H2O(g) + CO2(g)', per: 2, out: { Na2CO3: 0.5 }, gas: { CO2: 0.5, H2O: 0.5 }, key: 'NaHCO3dec' },
  'CuSO4·5H2O': { rx: 'CuSO4·5H2O(s) -> CuSO4(s) + 5 H2O(g)', per: 1, out: { CuSO4: 1 }, gas: { H2O: 5 }, key: 'CuSO4dehyd' },
};

// odczynniki z półki: skład w mol/L (roztwory) albo ciało stałe (g); gęstość kg/L; barwa butelki; krople (wkraplacz)
export const REAGENTS = {
  water: { name: 'Woda destylowana', nameEn: 'Distilled water', f: 'H₂O', comp: {}, rho: 1.0 },
  // 96 % (18 mol/dm³): woda na 4 % objętości dysocjuje tylko część kwasu (ok. 3 cząsteczki wody na jedną cząsteczkę)
  H2SO4c: { name: 'Kwas siarkowy(VI) 96 %', nameEn: 'Sulfuric acid 96 %', f: 'H₂SO₄', comp: { H2SO4: 17.243, 'SO42-': 0.757 }, rho: 1.84, hazard: 'corr' },
  NH3: { name: 'Woda amoniakalna 2 mol/dm³', nameEn: 'Aqueous ammonia 2 mol/dm³', f: 'NH₃', comp: { N: 2 }, rho: 0.98, hazard: 'corr' },
  KMnO4: { name: 'Manganian(VII) potasu 0,02 mol/dm³', nameEn: 'Potassium permanganate 0.02 mol/dm³', f: 'KMnO₄', comp: { 'K+': 0.02, 'MnO4-': 0.02 }, rho: 1.0, hazard: 'ox' },
  K2Cr2O7: { name: 'Dichromian(VI) potasu 0,05 mol/dm³ (zakwaszony H₂SO₄)', nameEn: 'Potassium dichromate 0.05 mol/dm³ (acidified with H₂SO₄)', f: 'K₂Cr₂O₇', comp: { 'K+': 0.1, 'Cr2O72-': 0.05, 'SO42-': 0.5 }, rho: 1.03, hazard: 'tox' },
  FeSO4: { name: 'Siarczan(VI) żelaza(II) 0,1 mol/dm³ (zakwaszony)', nameEn: 'Iron(II) sulfate 0.1 mol/dm³ (acidified)', f: 'FeSO₄', comp: { 'Fe2+': 0.1, 'SO42-': 0.15 }, rho: 1.01 },
  ZnSO4: { name: 'Siarczan(VI) cynku 0,5 mol/dm³', nameEn: 'Zinc sulfate 0.5 mol/dm³', f: 'ZnSO₄', comp: { 'Zn2+': 0.5, 'SO42-': 0.5003 }, rho: 1.08 },
  Na2SO4: { name: 'Siarczan(VI) sodu 0,5 mol/dm³ (elektrolit)', nameEn: 'Sodium sulfate 0.5 mol/dm³ (electrolyte)', f: 'Na₂SO₄', comp: { 'Na+': 1, 'SO42-': 0.5 }, rho: 1.06 },
  Na2S2O3: { name: 'Tiosiarczan sodu 0,01 mol/dm³', nameEn: 'Sodium thiosulfate 0.01 mol/dm³', f: 'Na₂S₂O₃', comp: { 'Na+': 0.02, 'S2O32-': 0.01 }, rho: 1.0 },
  starch: { name: 'Skrobia 1 % (wskaźnik)', nameEn: 'Starch 1 % (indicator)', f: '(C₆H₁₀O₅)ₙ', comp: { starch: 1 }, rho: 1.0, drops: true },
  ethanol: { name: 'Etanol 96 %', nameEn: 'Ethanol 96 %', f: 'C₂H₅OH', comp: { EtOH: 16.44 }, rho: 0.807, hazard: 'flam' },
  HCl: { name: 'Kwas solny 1 mol/dm³', nameEn: 'Hydrochloric acid 1 mol/dm³', f: 'HCl', comp: { 'Cl-': 1 }, rho: 1.016, hazard: 'corr' },
  NaOH: { name: 'Wodorotlenek sodu 1 mol/dm³', nameEn: 'Sodium hydroxide 1 mol/dm³', f: 'NaOH', comp: { 'Na+': 1 }, rho: 1.04, hazard: 'corr' },
  vinegar: { name: 'Ocet 10 %', nameEn: 'Vinegar 10 %', f: 'CH₃COOH', comp: { Ac: 1.7 }, rho: 1.013 },
  H2O2: { name: 'Nadtlenek wodoru 30 % (perhydrol)', nameEn: 'Hydrogen peroxide 30 % (perhydrol)', f: 'H₂O₂', comp: { H2O2: 9.8 }, rho: 1.11, hazard: 'ox', amber: true },
  KIsat: { name: 'Jodek potasu, roztwór nasycony', nameEn: 'Potassium iodide, saturated solution', f: 'KI', comp: { 'K+': 6, 'I-': 6 }, rho: 1.7, amber: true },
  KI: { name: 'Jodek potasu 0,1 mol/dm³', nameEn: 'Potassium iodide 0.1 mol/dm³', f: 'KI', comp: { 'K+': 0.1, 'I-': 0.1 }, rho: 1.01, amber: true },
  PbNO3: { name: 'Azotan(V) ołowiu(II) 0,1 mol/dm³', nameEn: 'Lead(II) nitrate 0.1 mol/dm³', f: 'Pb(NO₃)₂', comp: { 'Pb2+': 0.1, 'NO3-': 0.2005 }, rho: 1.03, hazard: 'tox' },
  AgNO3: { name: 'Azotan(V) srebra 0,1 mol/dm³', nameEn: 'Silver nitrate 0.1 mol/dm³', f: 'AgNO₃', comp: { 'Ag+': 0.1, 'NO3-': 0.1 }, rho: 1.015, amber: true, hazard: 'corr' },
  NaCl: { name: 'Chlorek sodu 1 mol/dm³', nameEn: 'Sodium chloride 1 mol/dm³', f: 'NaCl', comp: { 'Na+': 1, 'Cl-': 1 }, rho: 1.04 },
  CuSO4: { name: 'Siarczan(VI) miedzi(II) 0,5 mol/dm³', nameEn: 'Copper(II) sulfate 0.5 mol/dm³', f: 'CuSO₄', comp: { 'Cu2+': 0.5, 'SO42-': 0.5003 }, rho: 1.08, hazard: 'env' },
  FeCl3: { name: 'Chlorek żelaza(III) 0,1 mol/dm³ (zakwaszony HCl)', nameEn: 'Iron(III) chloride 0.1 mol/dm³ (acidified with HCl)', f: 'FeCl₃', comp: { 'Fe3+': 0.1, 'Cl-': 0.4 }, rho: 1.02, hazard: 'corr' },
  KSCN: { name: 'Tiocyjanian potasu 0,1 mol/dm³', nameEn: 'Potassium thiocyanate 0.1 mol/dm³', f: 'KSCN', comp: { 'K+': 0.1, 'SCN-': 0.1 }, rho: 1.01 },
  MgCl2: { name: 'Chlorek magnezu 0,5 mol/dm³', nameEn: 'Magnesium chloride 0.5 mol/dm³', f: 'MgCl₂', comp: { 'Mg2+': 0.5, 'Cl-': 1 }, rho: 1.04 },
  // rozjaśniacz optyczny 0,1 g/L — szacunek (nie każdy płyn go zawiera)
  soap: { name: 'Płyn do mycia naczyń', nameEn: 'Washing-up liquid', f: '—', comp: { surf: 0.6, OBA: 1.8e-4 }, rho: 1.03, plastic: true },
  waterD: { name: 'Woda destylowana — zakraplacz', nameEn: 'Distilled water — dropper', f: 'H₂O', comp: {}, rho: 1.0, drops: true },
  ethanolD: { name: 'Etanol 96 % — zakraplacz', nameEn: 'Ethanol 96 % — dropper', f: 'C₂H₅OH', comp: { EtOH: 16.44 }, rho: 0.807, drops: true },
  dyeR: { name: 'Barwnik spożywczy czerwony', nameEn: 'Red food colouring', f: 'E129', comp: { dyeR: 0.004 }, rho: 1.0, drops: true },
  dyeB: { name: 'Barwnik spożywczy niebieski', nameEn: 'Blue food colouring', f: 'E133', comp: { dyeB: 0.0015 }, rho: 1.0, drops: true },
  dyeG: { name: 'Barwnik spożywczy zielony', nameEn: 'Green food colouring', f: 'E143', comp: { dyeG: 0.002 }, rho: 1.0, drops: true },
  php: { name: 'Fenoloftaleina 1 % (w etanolu)', nameEn: 'Phenolphthalein 1 % (in ethanol)', f: 'C₂₀H₁₄O₄', comp: { php: 0.031 }, rho: 0.8, drops: true },
  // fluorescencyjne (świecą pod lampą UV): po 1 g/dm³ w wodzie (siarczan chininy — blisko nasycenia, ok. 1,2 g/L)
  fluor: { name: 'Fluoresceina sodowa (uranina) 1 g/dm³', nameEn: 'Sodium fluorescein (uranine) 1 g/dm³', f: 'C₂₀H₁₀Na₂O₅', comp: { Flu: 1 / 376.27 }, rho: 1.0, drops: true },
  quinine: { name: 'Siarczan chininy 1 g/dm³', nameEn: 'Quinine sulfate 1 g/dm³', f: '(C₂₀H₂₄N₂O₂)₂·H₂SO₄', comp: { Qn: 2 / 782.9 }, rho: 1.0, drops: true },
  rhodB: { name: 'Rodamina B 1 g/dm³', nameEn: 'Rhodamine B 1 g/dm³', f: 'C₂₈H₃₁ClN₂O₃', comp: { RhB: 1 / 479.0 }, rho: 1.0, drops: true },
  univ: { name: 'Wskaźnik uniwersalny', nameEn: 'Universal indicator', f: '—', comp: { univ: 0.002 }, rho: 0.85, drops: true },
  H2O2l: { name: 'Woda utleniona 3 %', nameEn: 'Hydrogen peroxide 3 %', f: 'H₂O₂', comp: { H2O2: 0.88 }, rho: 1.0, amber: true },
  limewater: { name: 'Woda wapienna (nasycony Ca(OH)₂)', nameEn: 'Limewater (saturated Ca(OH)₂)', f: 'Ca(OH)₂', comp: { 'Ca2+': 0.02 }, rho: 1.0, hazard: 'corr' },
  MnO2: { name: 'Tlenek manganu(IV) (braunsztyn)', nameEn: 'Manganese(IV) oxide', f: 'MnO₂', solid: 'MnO2' },
  yeast: { name: 'Drożdże suszone', nameEn: 'Dried yeast', f: '—', solid: 'yeast' },
  soda: { name: 'Soda oczyszczona (NaHCO₃)', nameEn: 'Baking soda (NaHCO₃)', f: 'NaHCO₃', solid: 'NaHCO3' },
  Mg: { name: 'Magnez — wstążka', nameEn: 'Magnesium — ribbon', f: 'Mg', solid: 'Mg' },
  cuso4s: { name: 'Siarczan(VI) miedzi(II) pięciowodny (kryształy)', nameEn: 'Copper(II) sulfate pentahydrate (crystals)', f: 'CuSO₄·5H₂O', solid: 'CuSO4·5H2O', max: 60, hazard: 'env' },
  kno3: { name: 'Azotan(V) potasu (saletra potasowa)', nameEn: 'Potassium nitrate (saltpetre)', f: 'KNO₃', solid: 'KNO3', max: 60, hazard: 'ox' },
  hexane: { name: 'Heksan', nameEn: 'Hexane', f: 'C₆H₁₄', comp: {}, org: { C6H14: 7.60 }, rho: 0.655, hazard: 'flam' },
  oil: { name: 'Olej roślinny', nameEn: 'Vegetable oil', f: 'trójglicerydy', comp: {}, org: { TG: 0.915 / 0.8854 }, rho: 0.915 },
  paraffin: { name: 'Olej parafinowy', nameEn: 'Paraffin oil', f: 'CₙH₂ₙ₊₂', comp: {}, org: { PAR: 0.850 / 0.24 }, rho: 0.850 },
  kerosene: { name: 'Nafta', nameEn: 'Kerosene', f: 'C₉–C₁₆', comp: {}, org: { C12H26: 0.750 / 0.17034 }, rho: 0.750, hazard: 'flam' },
  dcm: { name: 'Dichlorometan', nameEn: 'Dichloromethane', f: 'CH₂Cl₂', comp: {}, org: { CH2Cl2: 1.326 / 0.08493 }, rho: 1.326, hazard: 'tox' },
  iodwater: { name: 'Woda jodowa (nasycony roztwór jodu)', nameEn: 'Iodine water (saturated iodine solution)', f: 'I₂ (aq)', comp: { I2: 0.0012 }, rho: 1.0, amber: true },
  iodine: { name: 'Jod (kryształy)', nameEn: 'Iodine (crystals)', f: 'I₂', solid: 'I2', max: 5, hazard: 'tox' },
  sugar: { name: 'Cukier (sacharoza)', nameEn: 'Sugar (sucrose)', f: 'C₁₂H₂₂O₁₁', solid: 'C12H22O11', max: 60 },
};

// próba płomieniowa: barwa płomienia (liniowe RGB) i długość fali
export const FLAME_SALTS = {
  NaCl: { name: 'NaCl — sód', nameEn: 'NaCl — sodium', col: [1.0, 0.62, 0.08], nm: '589' },
  KCl: { name: 'KCl — potas', nameEn: 'KCl — potassium', col: [0.62, 0.35, 0.95], nm: '404 / 766' },
  LiCl: { name: 'LiCl — lit', nameEn: 'LiCl — lithium', col: [1.0, 0.08, 0.16], nm: '671' },
  SrCl2: { name: 'SrCl₂ — stront', nameEn: 'SrCl₂ — strontium', col: [1.0, 0.12, 0.05], nm: '606 / 650–690' },
  CaCl2: { name: 'CaCl₂ — wapń', nameEn: 'CaCl₂ — calcium', col: [1.0, 0.35, 0.08], nm: '622' },
  CuCl2: { name: 'CuCl₂ — miedź', nameEn: 'CuCl₂ — copper', col: [0.1, 0.9, 0.45], nm: '510–530' },
  BaCl2: { name: 'BaCl₂ — bar', nameEn: 'BaCl₂ — barium', col: [0.55, 0.95, 0.3], nm: '524 / 554' },
};

/* ---------------- rozpuszczalniki: woda i etanol ---------------- */
// etanol: 0,789 kg/L → 17,13 mol/L, cp 2440 J/(kg·K), parowanie 38,6 kJ/mol; woda: 40,7 kJ/mol (prężność par wody liczona
// jak dotąd wzorem dopasowanym do tego laboratorium, etanolu — z Clausiusa–Clapeyrona od wrzenia 351,4 K)
export const ETOH = { molL: 17.13, M: 0.04607, cp: 2440, Lv: 38600, Tb: 351.44 };
// etanolan w roztworze z wodą: C₂H₅OH + OH⁻ ⇄ C₂H₅O⁻ + H₂O, K = [EtO⁻][H₂O]/([OH⁻][EtOH]) = 10^(15,74 − 15,93) ≈ 0,65
// (25 °C, stężenia molowe; Ballinger i Long, J. Am. Chem. Soc. 82, 795, 1960) — w etanolu 96 % większość zasady to
// etanolan, po dolaniu wody przechodzi w wodorotlenek i etanol
export const ETO = { K: 0.65 };
const nEt = (o) => (o.EtOH || 0) + (o['EtO-'] || 0);   // etanol razem z etanolanem (objętość)
// objętość substancji rozpuszczonych o znanej objętości molowej (mydło, glicerol) — nie jest wodą
const solV = (o) => { let v = 0; for (const k in o) { const sp = SPECIES[k]; if (sp && sp.vol) v += o[k] * sp.vol; } return v; };
// kwas siarkowy(VI) stężony: 1,84 kg/L → 0,0533 L/mol, cp 138,9 J/(mol·K)
export const H2SO4L = { molV: 0.0533, cp: 138.9 };
// heksan — druga, niemieszająca się z wodą ciecz (warstwa organiczna na wodzie): gęstość 655 kg/m³, M = 86,18 g/mol,
// ΔvapH = 28,85 kJ/mol w Tb = 341,9 K; jod przechodzi do niego ze współczynnikiem podziału K_D = [I₂]heksan/[I₂]woda = 26
// (25 °C, J. Chem. Educ. 55, 795, 1978); jod w heksanie fioletowy (ε ≈ 950 dm³·mol⁻¹·cm⁻¹ przy 520 nm)
export const HEX = { M: 0.08618, rho: 0.655, molL: 7.60, cp: 195.6, Lv: 28850, Tb: 341.9, KD: 26, epsI2: [180, 950, 380] };
// ciecze niemieszające się z wodą (warstwy): między sobą mieszają się dowolnie, więc w naczyniu są co najwyżej dwie
// warstwy organiczne — nad wodą i pod nią (gęstość warstwy ze składu); stykające się warstwy organiczne zlewają się.
// M (kg/mol), rho (kg/L), cp (J/(mol·K)), Tb (K), Lv — ciepło parowania (J/mol), ps25 — prężność w 25 °C (Pa; razem z Tb
// wyznacza nachylenie Clausiusa–Clapeyrona; bez niej — z Lv), nonvol — nielotna, D — dyfuzja par w powietrzu (cm²/s:
// strumień parowania ∝ D^(2/3), jak dla wody), kd — współczynnik podziału jodu [I₂]org/[I₂]woda (heksan zmierzony;
// pozostałe z rozpuszczalności jodu: S_org·ρ / S_woda, S_woda = 0,34 g/kg — CRC; dla heksanu daje 25, zgodnie z pomiarem),
// fuel — klucz w FUELS, air — klucz w powietrzu pracowni, A — pochłanianie własne (na cm, R, G, B)
export const ORG = {
  C6H14: { name: 'heksan', nameEn: 'hexane', f: 'C₆H₁₄', M: 0.08618, rho: 0.655, cp: 195.6, Tb: 341.9, Lv: 28850, D: 0.0732, kd: 26, fuel: 'C6H14', air: 'C6H14' },
  // nafta — mieszanina węglowodorów C9–C16; model: n-dodekan (CRC: ΔvapH 61,5 kJ/mol w 25 °C, prężność 18 Pa,
  // wrzenie 216 °C); jod — rozpuszczalność jak w n-heptanie (17,3 g/kg, najdłuższy n-alkan w tablicy CRC)
  C12H26: { name: 'nafta (n-dodekan)', nameEn: 'kerosene (n-dodecane)', f: 'C₁₂H₂₆', M: 0.17034, rho: 0.750, cp: 375.8, Tb: 489.5, Lv: 61500, ps25: 18, D: 0.053, kd: 17.3 * 0.750 / 0.34, fuel: 'C12H26', air: 'kero' },
  // olej parafinowy (ciekła parafina, alkany C16–C20, gęstość 0,83–0,86): nielotny; jod jak w n-heptanie
  PAR: { name: 'olej parafinowy', nameEn: 'paraffin oil', f: 'CₙH₂ₙ₊₂ (C₁₆–C₂₀)', M: 0.24, rho: 0.850, cp: 0.24 * 2200, nonvol: true, kd: 17.3 * 0.850 / 0.34 },
  // olej roślinny — model: trioleinian glicerolu (C₅₇H₁₀₄O₆), gęstość 0,915, cp ≈ 1,97 kJ/(kg·K); nielotny; brak danych
  // o rozpuszczalności jodu (jod przyłącza się do wiązań podwójnych) — bez podziału jodu; barwa jasnożółta (szacunek)
  TG: { name: 'olej roślinny (trioleinian glicerolu)', nameEn: 'vegetable oil (glyceryl trioleate)', f: 'C₅₇H₁₀₄O₆', M: 0.8854, rho: 0.915, cp: 0.8854 * 1970, nonvol: true, kd: 0, A: [0.002, 0.012, 0.09], fuel: 'TG' },
  // dichlorometan: cięższy od wody (warstwa pod wodą), wrze w 39,6 °C; jod 58,6 g/L
  // dichlorometan rozpuszcza się w wodzie: 13 g/L (sw — mol/L; temperatura pominięta), rozpuszczony — gatunek DCM
  CH2Cl2: { name: 'dichlorometan', nameEn: 'dichloromethane', f: 'CH₂Cl₂', M: 0.08493, rho: 1.326, cp: 101.2, Tb: 312.8, Lv: 28060, D: 0.101, kd: 58.6 / 0.34, air: 'DCM', sw: 13 / 84.93, aq: 'DCM' },
  // kwas oleinowy (z mydła i kwasu): gęstość 0,89, topnieje w 13–14 °C, w wodzie praktycznie nierozpuszczalny; nielotny
  HOle: { name: 'kwas oleinowy', nameEn: 'oleic acid', f: 'C₁₇H₃₃COOH', M: 0.28246, rho: 0.89, cp: 577, nonvol: true, kd: 0 },
};
for (const k in ORG) { const o = ORG[k]; o.molL = o.rho / o.M; o.Lp = o.nonvol ? 0 : o.ps25 ? RG * Math.log(P0 / o.ps25) / (1 / 298.15 - 1 / o.Tb) : o.Lv; }
// prężność par czystej cieczy (atm)
for (const X of VOLATILE) X.dHv = X.org ? ORG[X.org].Lv : -rxn(X.rx).dH;
export const psOrg = (k, T) => { const o = ORG[k]; return o.nonvol ? 0 : Math.exp(o.Lp / RG * (1 / o.Tb - 1 / (T + 273.15))); };
const orgMolV = (b) => { let V = 0; for (const k in b.n) if (ORG[k]) V += b.n[k] / ORG[k].molL; return V; };
export const orgRho = (b) => { let m = 0; for (const k in b.n) if (ORG[k]) m += b.n[k] * ORG[k].M; return b.V > 0 ? m / b.V : 1; };
// współczynnik podziału jodu warstwy: średnia ważona udziałami objętościowymi rozpuszczalników
const orgKD = (b) => { let s = 0; for (const k in b.n) if (ORG[k]) s += b.n[k] / ORG[k].molL * ORG[k].kd; return b.V > 0 ? s / b.V : 0; };
const orgCap = (b) => { let c = 0; for (const k in b.n) if (ORG[k]) c += b.n[k] * ORG[k].cp; return c; };
const orgX = (b) => { let n = 0; for (const k in b.n) if (ORG[k]) n += b.n[k]; return n; };
// prężności składników warstwy (Raoult: x_i·p_i°)
const orgP = (b, T) => { const n = orgX(b), o = {}; for (const k in b.n) if (ORG[k] && !ORG[k].nonvol && n > 0) o[k] = b.n[k] / n * psOrg(k, T); return o; };
// kategorie odczynników (listy wyboru i półka pogrupowane): rozpuszczalniki, kwasy, zasady, sole, utleniacze
// i reduktory, wskaźniki i barwniki, ciała stałe, inne
export const REAGENT_CATS = [
  ['solv', 'Rozpuszczalniki', 'Solvents'], ['acid', 'Kwasy', 'Acids'], ['base', 'Zasady', 'Bases'], ['salt', 'Sole', 'Salts'],
  ['redox', 'Utleniacze i reduktory', 'Oxidants and reductants'], ['ind', 'Wskaźniki i barwniki', 'Indicators and dyes'], ['solid', 'Ciała stałe', 'Solids'], ['other', 'Inne', 'Other'],
];
const CAT_OF = {
  water: 'solv', waterD: 'solv', ethanol: 'solv', ethanolD: 'solv', hexane: 'solv', oil: 'solv', paraffin: 'solv', kerosene: 'solv', dcm: 'solv',
  H2SO4c: 'acid', HCl: 'acid', vinegar: 'acid',
  NaOH: 'base', NH3: 'base', limewater: 'base',
  ZnSO4: 'salt', Na2SO4: 'salt', KI: 'salt', KIsat: 'salt', PbNO3: 'salt', AgNO3: 'salt', NaCl: 'salt', CuSO4: 'salt', FeCl3: 'salt', KSCN: 'salt', MgCl2: 'salt', FeSO4: 'salt',
  KMnO4: 'redox', K2Cr2O7: 'redox', Na2S2O3: 'redox', H2O2: 'redox', H2O2l: 'redox', iodwater: 'redox',
  starch: 'ind', php: 'ind', univ: 'ind', dyeR: 'ind', dyeB: 'ind', dyeG: 'ind', fluor: 'ind', quinine: 'ind', rhodB: 'ind',
  soap: 'other',
};
export const reagentCat = (k) => (REAGENTS[k] && REAGENTS[k].solid ? 'solid' : CAT_OF[k] || 'other');
// ciecze palne: dolna granica wybuchowości par (% obj.), szybkość spalania z powierzchni m'' = m∞·(1 − e^(−kβ·D))
// (Babrauskas, SFPE Handbook: etanol 0,015 kg/(m²·s), heksan 0,074 kg/(m²·s), kβ = 1,9 m⁻¹), ciepło spalania z bazy
export const FUELS = {
  EtOH: { name: 'etanol', nameEn: 'ethanol', lfl: 0.033, m: 0.015, kb: Infinity, M: 0.04607, Lv: 38600, rx: 'C2H5OH(l) + 3 O2(g) -> 2 CO2(g) + 3 H2O(l)', o2: 3, co2: 2, flame: [0.35, 0.5, 1.0] },
  C6H14: { name: 'heksan', nameEn: 'hexane', lfl: 0.011, m: 0.074, kb: 1.9, M: 0.08618, Lv: 28850, rx: 'C6H14(l) + 9.5 O2(g) -> 6 CO2(g) + 7 H2O(l)', o2: 9.5, co2: 6, flame: [1.0, 0.62, 0.22] },
  // olej roślinny: pary palne dopiero od temperatury zapłonu (olej sojowy 282 °C), sam zapala się w 445 °C (samozapłon;
  // NOAA CAMEO, USCG 1999); pali się 0,014 kg/(m²·s) (NIST: 39 g oleju kukurydzianego w patelni 20 cm w 87 s);
  // ciepło spalania trioleinianu 35 100 kJ/mol (NIST). Pary oleju to w dużej części produkty rozkładu — prężności
  // nie liczymy: poniżej temperatury zapłonu par palnych nie ma, powyżej — wystarcza do palenia (lfl umowne)
  TG: { name: 'olej roślinny', nameEn: 'vegetable oil', lfl: 0.01, fp: 282, ait: 445, Lg: 1.5e6, m: 0.014, kb: Infinity, M: 0.8854, dHc: 35099.6e3, rx: 'C57H104O6(l) + 80 O2(g) -> 57 CO2(g) + 52 H2O(l)', o2: 80, co2: 57, flame: [1.0, 0.55, 0.18] },
  // nafta: 0,039 kg/(m²·s), kβ = 3,5 m⁻¹ (Babrauskas), granica wybuchowości n-dodekanu 0,6 %
  C12H26: { name: 'nafta', nameEn: 'kerosene', lfl: 0.006, m: 0.039, kb: 3.5, M: 0.17034, Lv: 61500, rx: 'C12H26(l) + 18.5 O2(g) -> 12 CO2(g) + 13 H2O(l)', o2: 18.5, co2: 12, flame: [1.0, 0.58, 0.2] },
};
export const psHex = (T) => Math.exp(HEX.Lv / RG * (1 / HEX.Tb - 1 / (T + 273.15)));   // atm
// pojemność cieplna cieczy (J/K): woda + etanol + niezdysocjowany kwas siarkowy (V w L, n w molach)
function capOf(V, n) { const nE = nEt(n), nS = n.H2SO4 || 0, Vw = Math.max(0, V - Math.min(V, nE / ETOH.molL) - nS * H2SO4L.molV - solV(n)); return Vw * 4180 + nE * ETOH.M * ETOH.cp + nS * H2SO4L.cp; }
const LV_W = 40700;
export const psW = (T) => Math.exp(LV_W / RG * (1 / 373.15 - 1 / (T + 273.15)));   // atm
// prężność pary wodnej nasyconej (atm) — równanie Antoine'a (NIST: log₁₀(p/bar) = 4,6543 − 1435,264/(T − 64,848),
// 256–373 K; Bridgeman i Aldrich 1964): 0,023 atm w 20 °C, 1 atm w 100 °C
export const psAnt = (T) => 10 ** (4.6543 - 1435.264 / (T + 273.15 - 64.848)) / 1.01325;
export const psE = (T) => Math.exp(ETOH.Lv / RG * (1 / ETOH.Tb - 1 / (T + 273.15)));   // atm
// współczynniki aktywności (van Laar, woda–etanol: A₁₂ = 1,6798 dla etanolu, A₂₁ = 0,9227 dla wody)
export function gammas(xe) {
  const xw = 1 - xe, A = 1.6798, B = 0.9227, d = A * xe + B * xw;
  return d > 0 ? { e: Math.exp(A * (B * xw / d) ** 2), w: Math.exp(B * (A * xe / d) ** 2) } : { e: Math.exp(A), w: 1 };
}
// temperatura wrzenia (pęcherzyka) mieszaniny o ułamku molowym etanolu xe i skład pary yE (ułamek molowy etanolu)
// xs — ułamek molowy substancji rozpuszczonych (jony, cząsteczki, kwas siarkowy) w cieczy: obniżają prężność par
// rozpuszczalników (prawo Raoulta), więc podnoszą temperaturę wrzenia (sól — o ułamki stopnia, stężony kwas siarkowy —
// o setki stopni; woda z reakcji ją obniża)
export function bubble(xe, xs = 0) {
  const k = 1 - Math.min(0.999, Math.max(0, xs));
  const g = gammas(xe); let lo = -60, hi = 400;   // ciśnienie pracowni ENV.P (atm)
  for (let i = 0; i < 46; i++) { const m = (lo + hi) / 2, P = k * ((1 - xe) * g.w * psW(m) + xe * g.e * psE(m)); if (P > ENV.P) hi = m; else lo = m; }
  const T = (lo + hi) / 2; return { T, ye: Math.min(1, k * xe * g.e * psE(T) / ENV.P) };
}

/* ---------------- równowagi ---------------- */
const KA = 1.75e-5, K1 = 4.45e-7, K2 = 4.7e-11, KN = 5.6e-10;
export const kw = (T) => 10 ** -(14.94 - 0.0425 * T + 1.7e-4 * T * T);
// pH z bilansu ładunków strefy: h + Δ = Kw/h + Ac·Ka/(Ka+h) + C·(K1·h + 2K1K2)/(h² + K1·h + K1·K2)
function solveH(z, T) {
  const V = Math.max(z.V, 1e-9), c = (k) => (z.n[k] || 0) / V;
  let D = 0; for (const k in z.n) { const s = SPECIES[k]; if (s && s.z && !s.eq) D += s.z * z.n[k] / V; }
  const Ac = c('Ac'), C = c('C'), Kw = kw(T);
  // etanol jako bardzo słaby kwas: [EtO⁻] = E·K·[OH⁻]/([H₂O] + K·[OH⁻]) (ETO), E — etanol z etanolanem
  const E = nEt(z.n) / V, cW = Math.max(0.01, Math.max(0, z.V - nEt(z.n) / ETOH.molL - (z.n.H2SO4 || 0) * H2SO4L.molV - solV(z.n)) / 0.018015 / V), eto = (oh) => (E > 0 ? E * ETO.K * oh / (cW + ETO.K * oh) : 0);
  let lo = -16, hi = 1.5;
  for (let i = 0; i < 46; i++) {
    const m = (lo + hi) / 2, h = 10 ** m;
    const f = h + D + c('N') * h / (h + KN) - Kw / h - eto(Kw / h) - c('Ole-') * KOLE / (KOLE + h) - Ac * KA / (KA + h) - C * (K1 * h + 2 * K1 * K2) / (h * h + K1 * h + K1 * K2);
    if (f > 0) hi = m; else lo = m;
  }
  const h = 10 ** ((lo + hi) / 2);
  z.h = h; z.oh = Kw / h; z.pH = -Math.log10(h); z.eto = eto(Kw / h);
  z.a0 = h * h / (h * h + K1 * h + K1 * K2);   // udział CO₂(aq) w węglanach
  z.hac = Ac * h / (KA + h);                   // niezdysocjowany kwas octowy
  z.hole = c('Ole-') * h / (KOLE + h);         // niezdysocjowany kwas oleinowy (wydziela się z wody)
  z.a2 = K1 * K2 / (h * h + K1 * h + K1 * K2);   // udział CO₃²⁻
  return h;
}
// etanolan ⇄ etanol: zapisany podział dochodzi do równowagi z bilansu ładunków (z.eto); OH⁻ + EtOH → EtO⁻ + H₂O —
// woda przybywa, gdy etanolanu przybywa z wodorotlenku (i ubywa, gdy etanolan przechodzi w wodorotlenek po dolaniu wody)
function ethoxide(z) {
  const V = z.V; if (V <= 1e-8) return;
  let d = (z.eto || 0) * V - (z.n['EtO-'] || 0); if (d > 0) d = Math.min(d, z.n.EtOH || 0); else d = Math.max(d, -z.V / 0.018015 * 0.5);
  if (Math.abs(d) < 1e-15) return;
  addN(z.n, 'EtO-', d); addN(z.n, 'EtOH', -d); z.V = Math.max(0, z.V + d * 0.018015);
}
// zapas protonów (wolnych i związanych przez słabe kwasy) i OH⁻ — z ich ubytku przy mieszaniu liczy się ciepło zobojętniania
function inventory(z) { const V = z.V, C = (z.n.C || 0) / Math.max(V, 1e-9), a1 = z.a0 !== undefined ? (1 - z.a0) * z.h / (z.h + K2) : 0; return { A: V * (z.h + z.hac + C * (2 * z.a0 + a1)), B: V * (z.oh + (z.eto || 0)) }; }

// związki kompleksowe — jedna reguła: M + n L ⇄ MLₙ, stała trwałości β; ligand NH₃ — tylko niesprotonowana część
// amoniaku (zależna od pH). Wolny jon metalu maleje, więc osady (Cu(OH)₂, AgCl) mogą się rozpuścić.
export const COMPLEX = [
  { cx: 'FeSCN2+', M: 'Fe3+', L: 'SCN-', n: 1, beta: 138, db: 'Fe3+(aq) + SCN-(aq) -> Fe3+(aq) + SCN-(aq)' },
  { cx: 'CuNH3', M: 'Cu2+', L: 'N', n: 4, beta: 1.1e13, db: 'Cu2+(aq) + 4 NH3(aq) -> Cu(NH3)42+(aq)' },
  { cx: 'AgNH3', M: 'Ag+', L: 'N', n: 2, beta: 1.7e7, db: 'Ag+(aq) + 2 NH3(aq) -> Ag(NH3)2+(aq)' },
];
function complexes(z, T, damp = 1) {
  const V = z.V; if (V <= 0) return 0; let Q = 0;
  for (const C of COMPLEX) {
    const MT = (z.n[C.M] || 0) + (z.n[C.cx] || 0), LT = (z.n[C.L] || 0) + C.n * (z.n[C.cx] || 0);
    if (MT <= 1e-15 || LT <= 1e-15) continue;
    const a = C.L === 'N' ? KN / (KN + (z.h || 1e-7)) : 1, x0 = z.n[C.cx] || 0;
    // [MLₙ] = β [M] [L]ⁿ — pierwiastek z równania szukany bisekcją w skali logarytmicznej
    let lo = 0, hi = Math.min(MT, LT / C.n);
    for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2, cM = (MT - x) / V, cL = (LT - C.n * x) / V * a, g = Math.log(Math.max(1e-300, x / V)) - Math.log(C.beta) - Math.log(Math.max(1e-300, cM)) - C.n * Math.log(Math.max(1e-300, cL)); if (g > 0) hi = x; else lo = x; }
    const x = x0 + ((lo + hi) / 2 - x0) * damp; z.n[C.cx] = x; z.n[C.M] = MT - x; z.n[C.L] = LT - C.n * x;
    Q += (x - x0) * (C.dH ? -C.dH : 0);
  }
  void T; return Q;
}
for (const C of COMPLEX) C.dH = C.cx === 'FeSCN2+' ? 0 : rxn(C.db).dH;

// pary redoks w roztworze (zapis redukcji, E° w V; m — H⁺ w półreakcji, L — szybkość: log k w M⁻¹·s⁻¹ dla pary to średnia L)
// Utleniacz z pary o wyższym potencjale (przy danym pH: E = E° − 0,0592·m/n·pH) utlenia reduktor pary o niższym.
// Protony nie są liczone osobno — wynikają z bilansu ładunków (MnO₄⁻ → Mn²⁺ sam zakwasza albo zużywa kwas).
export const COUPLES = [
  { id: 'MnO4', ox: { 'MnO4-': 1 }, red: { 'Mn2+': 1 }, n: 5, E: 1.51, m: 8, L: 2, acid: true, db: 'MnO4-(aq) + 8 H+(aq) -> Mn2+(aq) + 4 H2O(l)' },
  { id: 'Cr2O7', ox: { 'Cr2O72-': 1 }, red: { 'Cr3+': 2 }, n: 6, E: 1.33, m: 14, L: -1.5, acid: true, db: 'Cr2O72-(aq) + 14 H+(aq) -> 2 Cr3+(aq) + 7 H2O(l)' },
  { id: 'H2O2ox', ox: { H2O2: 1 }, red: {}, n: 2, E: 1.78, m: 2, L: 0, db: 'H2O2(aq) + 2 H+(aq) -> 2 H2O(l)' },
  { id: 'Fe3', ox: { 'Fe3+': 1 }, red: { 'Fe2+': 1 }, n: 1, E: 0.77, m: 0, L: 2, db: 'Fe3+(aq) -> Fe2+(aq)' },
  { id: 'O2H2O2', ox: {}, gas: 'O2', red: { H2O2: 1 }, n: 2, E: 0.695, m: 2, L: 1, db: 'O2(g) + 2 H+(aq) -> H2O2(aq)' },
  { id: 'I3', ox: { 'I3-': 1 }, red: { 'I-': 3 }, n: 2, E: 0.536, m: 0, L: 3, db: 'I3-(aq) -> 3 I-(aq)' },
  { id: 'AcH', ox: { AcH: 1 }, red: { EtOH: 1 }, n: 2, E: 0.19, m: 2, L: -2, db: 'CH3CHO(aq) + 2 H+(aq) -> C2H5OH(l)' },
  // tiosiarczan z jodem reaguje praktycznie natychmiast (stąd duże L) — na tym opiera się miareczkowanie jodometryczne i reakcja zegarowa
  { id: 'S4O6', ox: { 'S4O62-': 1 }, red: { 'S2O32-': 2 }, n: 2, E: 0.08, m: 0, L: 9, db: 'S4O62-(aq) -> 2 S2O32-(aq)' },
];
// kinetyka z literatury dla par, dla których jest zmierzona (zamiast szacunku z ruchliwości L): szybkość utleniacza
// w mol/(dm³·s) z prawa szybkości; z — strefa, c(k) — stężenie, h — [H⁺]
//  • H₂O₂ + I⁻ (Harcourt–Esson, Liebhafsky): r = (k₁ + k₂[H⁺])·[H₂O₂][I⁻], k₁ = 0,0115 M⁻¹·s⁻¹, k₂ = 0,173 M⁻²·s⁻¹,
//    Ea ≈ 56 kJ/mol — w obojętnym jod powstaje wolno, w kwasie szybciej; w zasadowym H₂O₂ od razu redukuje go z powrotem
//    do jodku z wydzieleniem tlenu (para I₃⁻ | O₂/H₂O₂) — tak jodek katalizuje rozkład nadtlenku (pasta dla słonia);
//  • H₂O₂ + S₂O₃²⁻: pomijalnie wolna w czasie pokazów (na tym opiera się reakcja zegarowa).
const KIN = {
  'H2O2ox|I3': (z, c, TK) => (0.0115 + 0.173 * z.h) * Math.exp(-56000 / RG * (1 / TK - 1 / 298.15)) * c('H2O2') * c('I-'),
  'H2O2ox|S4O6': () => 0,
};
// para z samą sobą (H₂O₂ jako utleniacz i reduktor — dysproporcjonowanie) zachodzi tylko z katalizatorem (CATALYSTS)
const SKIP = new Set(['H2O2ox|O2H2O2']);
for (const C of COUPLES) C.dH = rxn(C.db).dH;
export const REDOX_EQ = {};
/* ---------------- strefa (porcja roztworu) ---------------- */
const zone = () => ({ V: 0, n: {}, s: {}, sed: {}, h: 1e-7, oh: 1e-7, pH: 7, a0: 0, a2: 0, hac: 0 });   // s — zawiesina, sed — osad na dnie (mol)
const addN = (o, k, v) => { o[k] = (o[k] || 0) + v; if (o[k] < 1e-15) delete o[k]; };
function mergeInto(a, b, f = 1) {   // przenosi ułamek f strefy b do a
  a.V += b.V * f; for (const k in b.n) addN(a.n, k, b.n[k] * f); for (const k in b.s) addN(a.s, k, b.s[k] * f);
  if (f >= 1) { for (const k in b.sed) addN(a.sed, k, b.sed[k]); b.V = 0; b.n = {}; b.s = {}; b.sed = {}; }
  else { b.V *= 1 - f; for (const k in b.n) b.n[k] *= 1 - f; for (const k in b.s) b.s[k] *= 1 - f; }
}

export class Mixture {
  constructor({ glassKg = 0.1, area = 0.02, path = 5 } = {}) {
    this.zones = [zone()]; this.ice = 0; this.T = ENV.T; this.glassKg = glassKg; this.area = area; this.path = path;   // path — droga światła (cm)
    this.mgN0 = 0; this.total = { CO2: 0, O2: 0, H2: 0, vapor: 0 }; this.ev = { gas: 0, vapor: 0, heat: 0, react: {} };
    this.stirT = 0; this.mixAge = 0;
    this.orgs = []; this.emul = 0;   // warstwy organiczne { V (L), n: { rozpuszczalniki, I2 } }; emul — emulsja po wstrząśnięciu (0–1)
  }
  get V() { return this.zones.reduce((s, z) => s + z.V, 0); }
  get main() { return this.zones[0]; }
  get fresh() { return this.zones[1] || null; }
  // wszystko razem (mol)
  totals() { const n = {}, s = {}, sed = {}; for (const z of this.zones) { for (const k in z.n) addN(n, k, z.n[k]); for (const k in z.s) addN(s, k, z.s[k]); for (const k in z.sed) addN(sed, k, z.sed[k]); } return { n, s, sed }; }
  // dolanie odczynnika: objętość w L albo masa ciała stałego w g; T — temperatura dolewanego
  add(key, amount, T = ENV.T) {
    const R = REAGENTS[key]; if (!R) return;
    if (R.solid) { const s = SOLIDS[R.solid], n = amount / s.M, z = this.main; addN(z.sed, R.solid, n); if (R.solid === 'Mg') this.mgN0 = Math.max(this.mgN0, (z.sed.Mg || 0)); this.T = (this.T * this.heatCap() + T * amount / 1000 * 900) / (this.heatCap() + amount / 1000 * 900); return; }
    const p = { V: R.org ? 0 : amount, n: {}, s: {}, sed: {}, T };
    for (const k in R.comp) p.n[k] = R.comp[k] * amount;
    if (R.org) { const b = { V: amount, n: {} }; for (const k in R.org) b.n[k] = R.org[k] * amount; p.orgs = [b]; }
    this.pourIn(p);
  }
  // porcja odlana z naczynia (do przelania): proporcjonalnie ze stref, z zawiesiną
  // bottom — wypływ dnem (kurek): najpierw woda, potem warstwa organiczna; przelewanie przez brzeg — odwrotnie
  take(dV, { bottom = false } = {}) {
    if (!this.orgs.length) return this.takeAq(dV);
    // kolejność warstw od strony wylotu: przez brzeg — od góry, kurkiem — od dołu
    const L = this.layers(), seq = bottom ? [L.bot, 'aq', L.top] : [L.top, 'aq', L.bot], p = { V: 0, n: {}, s: {}, sed: {}, T: this.T, orgs: [] };
    let left = dV;
    for (const x of seq) {
      if (left <= 1e-12 || !x) continue;
      if (x === 'aq') { if (this.V <= 1e-12) continue; const q = this.takeAq(Math.min(left, this.V)); if (q) { left -= q.V; p.V += q.V; for (const k in q.n) addN(p.n, k, q.n[k]); for (const k in q.s) addN(p.s, k, q.s[k]); } continue; }
      const f = Math.min(1, left / x.V), b = { V: x.V * f, n: {} }; for (const k in x.n) { b.n[k] = x.n[k] * f; x.n[k] *= 1 - f; } x.V *= 1 - f; left -= b.V; p.orgs.push(b);
    }
    this.orgs = this.orgs.filter((b) => b.V > 1e-9);
    return p;
  }
  takeAq(dV) {
    const V = this.V; if (V <= 0) return null; const f = Math.min(1, dV / V), p = { V: 0, n: {}, s: {}, sed: {}, T: this.T };
    for (const z of this.zones) { p.V += z.V * f; for (const k in z.n) { addN(p.n, k, z.n[k] * f); z.n[k] *= 1 - f; } for (const k in z.s) { addN(p.s, k, z.s[k] * f); z.s[k] *= 1 - f; } z.V *= 1 - f; }
    if (f >= 0.999) { for (const z of this.zones) for (const k in z.sed) addN(p.s, k, z.sed[k]); this.zones = [zone()]; }
    return p;
  }
  pourIn(p) {
    const po = p ? [...(p.orgs || []), ...(p.org ? [p.org] : [])].filter((b) => b && b.V > 0) : [];
    for (const b of po) { const C0 = this.heatCap(), C1 = orgCap(b); this.T = (this.T * C0 + p.T * C1) / Math.max(1e-9, C0 + C1); this.orgs.push({ V: b.V, n: { ...b.n } }); }
    if (po.length) this.normalize();
    if (!p || p.V <= 0 && !Object.keys(p.s || {}).length) return;
    const C0 = this.heatCap(), C1 = capOf(p.V, p.n || {});
    this.T = (this.T * C0 + p.T * C1) / Math.max(1e-9, C0 + C1);
    if (this.main.V < 1e-7 && !this.fresh) { mergeInto(this.main, { ...p, n: { ...p.n }, s: { ...p.s }, sed: {} }); solveH(this.main, this.T); this.main.inv = inventory(this.main); return; }
    if (!this.fresh) { this.zones.push(zone()); this.mixAge = 0; }
    const f = this.fresh, before = f.inv ? { A: f.inv.A, B: f.inv.B } : { A: 0, B: 0 };
    const pz = { ...zone(), V: p.V, n: { ...p.n }, s: { ...p.s } }; solveH(pz, p.T); const pi = inventory(pz);
    mergeInto(f, pz);
    solveH(f, this.T); const after = inventory(f), w = Math.max(0, (before.A + before.B + pi.A + pi.B - after.A - after.B) / 2);
    f.inv = after; this.heatJ(w * QH.NEUT);
    this.mixAge = Math.min(this.mixAge, 0.5);
  }
  empty() { this.zones = [zone()]; this.mgN0 = 0; this.ice = 0; this.T = ENV.T; this.orgs = []; this.emul = 0; }
  get orgV() { let V = 0; for (const b of this.orgs) V += b.V; return V; }
  get Vtot() { return this.V + this.orgV; }
  // temperatura krzepnięcia wody w roztworze (°C); a_w = (1 − x_rozp.)·(1 − x_EtOH)·γ_w
  freezeT() { if (this.V < 1e-8) return 0; const sv = this.solvent(), aw = Math.max(1e-3, (1 - sv.xs) * (1 - sv.xe) * gammas(sv.xe).w); return 1 / (1 / 273.15 - RG * Math.log(aw) / 6010) - 273.15; }
  get iceV() { return (this.ice || 0) / 917; }   // m³ lodu (gęstość 917 kg/m³ — pływa)
  // gęstość warstwy wodnej (kg/L): woda, etanol i substancje rozpuszczone
  rhoAq() { const V = this.V; if (V <= 1e-9) return 1; const sv = this.solvent(), t = this.totals().n; let m = sv.Vw * 0.998 + nEt(t) * ETOH.M + (t.H2SO4 || 0) * 0.09808; for (const k in t) if (k !== 'EtOH' && k !== 'EtO-' && k !== 'H2SO4' && SPECIES[k]) m += t[k] * SPECIES[k].M / 1000; return m / V; }
  // warstwy organiczne: stykające się zlewają się (bez wody — wszystkie, w emulsji — wszystkie); top — nad wodą, bot — pod nią
  normalize() {
    let B = this.orgs.filter((b) => b.V > 1e-9);
    for (const b of B) b.V = orgMolV(b);
    const merge = (arr) => { if (arr.length < 2) return arr; const m = { V: 0, n: {} }; for (const b of arr) { m.V += b.V; for (const k in b.n) addN(m.n, k, b.n[k]); } return [m]; };
    if (this.V < 1e-7 || this.emul > 0.05) B = merge(B);
    else { const ra = this.rhoAq(); B = [...merge(B.filter((b) => orgRho(b) < ra)), ...merge(B.filter((b) => orgRho(b) >= ra))]; }
    this.orgs = B;
  }
  layers() { if (!this.orgs.length) return { top: null, bot: null }; if (this.V < 1e-7) return { top: this.orgs[0], bot: null }; const ra = this.rhoAq(); let top = null, bot = null; for (const b of this.orgs) { if (orgRho(b) < ra) top = b; else bot = b; } return { top, bot }; }
  // etanol w naczyniu (mol), jego objętość (L) i ułamek molowy w cieczy
  etoh() { let n = 0; for (const z of this.zones) n += z.n.EtOH || 0; return n; }
  acid() { let n = 0; for (const z of this.zones) n += z.n.H2SO4 || 0; return n; }
  etVol() { let n = 0; for (const z of this.zones) n += nEt(z.n); return n / ETOH.molL; }   // L etanolu (z etanolanem)
  solvent() { const V = this.V, nE = this.etoh(), nS = this.acid(), Ve = Math.min(V, this.etVol()), Vw = Math.max(0, V - Ve - nS * H2SO4L.molV - solV(this.totals().n)), nW = Vw / 0.018015; let nX = 0; for (const z of this.zones) for (const k in z.n) if (k !== 'EtOH') nX += z.n[k];   // cząstki substancji rozpuszczonych
    return { V, Vw, Ve, nE, nW, xs: nW + nE + nX > 0 ? nX / (nW + nE + nX) : 0, xe: nE + nW > 0 ? nE / (nE + nW) : 0, phiE: V > 0 ? Ve / V : 0, rho: V > 0 ? (Vw * 0.998 + Ve * 0.789) / V : 1 }; }
  heatCap() { const t = this.totals().n; let c = capOf(this.V, t) + this.glassKg * 840 + (this.ice || 0) * 2100; for (const b of this.orgs) c += orgCap(b); return c; }   // J/K
  // jony i cząsteczki dodane wprost (produkty reakcji metali): do głównej strefy
  addSpecies(o) { const z = this.main; for (const k in o) addN(z.n, k, o[k]); if (z.V > 0) solveH(z, this.T); }
  addSolid(k, n) { addN(this.main.sed, k, n); }
  removeEtOH(mol) { const nE = this.etoh(); if (nE <= 0) return; const f = Math.min(1, mol / nE); for (const z of this.zones) { const d = (z.n.EtOH || 0) * f; if (!d) continue; addN(z.n, 'EtOH', -d); z.V = Math.max(0, z.V - d / ETOH.molL); } }
  // prężność pary wodnej nad cieczą (atm) — jak przy parowaniu z powierzchni; 0, gdy wodę przykrywa warstwa organiczna
  waterP() { if (this.V < 1e-7 || this.layers().top) return 0; const sv = this.solvent(), g = gammas(sv.xe); return Math.min(1.2, psAnt(this.T)) * (1 - sv.xe) * g.w * (1 - sv.xs); }
  // woda wracająca do cieczy (skropliny ze ścianek): do głównej strefy, w temperaturze T; Q — dodatkowe ciepło (J)
  addWater(kg, T, Q = 0) { if (kg <= 0 && !Q) return; const C0 = this.heatCap(); if (kg > 0) { this.main.V += kg; this.T = (this.T * C0 + T * kg * 4180) / (C0 + kg * 4180); } if (Q) this.heatJ(Q); }
  // etanol wracający do cieczy (skropliny): mol, w temperaturze T
  addEthanol(mol, T) { if (mol <= 0) return; const C0 = this.heatCap(), c1 = mol * 112; this.main.n.EtOH = (this.main.n.EtOH || 0) + mol; this.main.V += mol / ETOH.molL; this.T = (this.T * C0 + T * c1) / (C0 + c1); }
  // etanol → etanolan (metal z etanolem): ta sama objętość, cząsteczki przechodzą w aniony w głównej strefie
  ethoxideFrom(mol) { const z = this.main, d = Math.min(mol, z.n.EtOH || 0); if (d <= 0) return 0; addN(z.n, 'EtOH', -d); addN(z.n, 'EtO-', d); return d; }
  heatJ(Q) { const C = this.heatCap(); if (C > 0) this.T += Q / C; this.ev.heat += Q; }
  // pH całości — z bilansu ładunków składu wszystkich stref razem (nie średnia [H⁺] stref: świeżo wlana obojętna kropla
  // nie może „zakwasić” zasadowego roztworu w odczycie)
  pH() { const V = this.V; if (V <= 1e-7) return null; for (const z of this.zones) solveH(z, this.T); if (this.zones.length === 1) return this.main.pH; const all = { ...zone(), V, n: this.totals().n }; solveH(all, this.T); return all.pH; }
  // przepuszczalność T(R, G, B) strefy przez drogę path (cm) i mętność (0–1) z zawiesiny
  look(z) {
    const V = Math.max(z.V, 1e-9), A = [0, 0, 0], L = this.path;
    for (const k in z.n) { const s = SPECIES[k]; if (!s) continue; const c = z.n[k] / V; let e = s.eps; if (k === 'php') e = phpEps(z.pH); else if (k === 'univ') e = univEps(z.pH); else if (k === 'Flu') e = fluEps(z.pH); if (k === 'I3-' && z.n.starch) for (let i = 0; i < 3; i++) A[i] += [30000, 22000, 3500][i] * c * L; /* skrobia z jodem — granatowa */ if (e) for (let i = 0; i < 3; i++) A[i] += e[i] * c * L; }
    let turb = 0; const tc = [0, 0, 0];
    // mętność: ułamek objętości zawiesiny × droga (cm); duże kryształki (płytki) rozpraszają mniej
    for (const k in z.s) { const S = SOLIDS[k], vol = z.s[k] * S.M / S.rho / V, t = 1 - Math.exp(-vol * (S.gel ? 400 : S.glitter ? 40 : 160) * L); turb += t; for (let i = 0; i < 3; i++) tc[i] += S.col[i] * t; }
    if (turb > 0) for (let i = 0; i < 3; i++) tc[i] /= turb;
    return { T: A.map((a) => 10 ** -Math.min(a, 8)), turb: Math.min(1, turb), tcol: turb > 0 ? tc : [1, 1, 1] };
  }
  // krok czasu: heatW — moc grzania (W), stir — mieszanie bagietką (0–1); zwraca zdarzenia
  step(dt, { heatW = 0, stir = 0, tAir = ENV.T } = {}) {
    const ev = this.ev = { gas: 0, gasMol: { CO2: 0, O2: 0, H2: 0 }, vapor: 0, vapW: 0, vapE: 0, vapS: {}, vapO: {}, heat: 0, react: {}, boil: false, dried: false };
    // puste naczynie: szkło grzane palnikiem, oddaje ciepło konwekcją i promieniowaniem (ε ≈ 0,9) — w płomieniu dochodzi do
    // kilkuset °C
    if (this.V < 1e-7 && this.orgV < 1e-9 && !(this.ice > 0)) {
      const C = this.glassKg * 840 + 1e-3, n = Math.max(1, Math.ceil(dt / 0.2)), hh = dt / n, Ta = tAir + 273.15;
      for (let i = 0; i < n; i++) { const TK = this.T + 273.15, loss = 10 * this.area * (this.T - tAir) + 0.9 * 5.67e-8 * this.area * (TK ** 4 - Ta ** 4); this.T += (heatW - loss) * hh / C; this.decompose(hh, ev); }
      for (const k in ev.react) ev.react[k] /= dt; ev.gas /= dt; ev.vapor /= dt; for (const k in ev.gasMol) ev.gasMol[k] /= dt;
      return ev;
    }
    const nsub = Math.max(1, Math.ceil(dt / 0.025)), h = dt / nsub;
    for (let i = 0; i < nsub; i++) this.sub(h, heatW, stir, tAir);
    for (const k in ev.react) ev.react[k] /= dt;
    ev.gas /= dt; ev.vapor /= dt; ev.vapW /= dt; ev.vapE /= dt; for (const k in ev.gasMol) ev.gasMol[k] /= dt; for (const k in ev.vapS) ev.vapS[k] /= dt; for (const k in ev.vapO) ev.vapO[k] /= dt;
    return ev;
  }
  // pary palne przy powierzchni cieczy: ułamek molowy (prężność × aktywność) i dolna granica wybuchowości mieszaniny
  // par (reguła Le Chateliera); warstwa heksanu przykrywa wodę z etanolem
  fuelVapour() {
    const f = {}, top = this.layers().top || (this.V < 1e-7 ? this.orgs[0] : null);
    if (top) { const P = orgP(top, this.T); for (const k in P) if (ORG[k].fuel) f[ORG[k].fuel] = Math.min(1, P[k] / ENV.P); /* ułamek molowy par pod ciśnieniem pracowni */ for (const k in top.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (F && F.fp != null && this.T >= F.fp && top.n[k] > 0) f[ORG[k].fuel] = F.lfl * (top.n[k] / Math.max(1e-12, orgX(top))); } }
    else { const sv = this.solvent(); if (sv.nE > 0 && sv.V > 1e-7) f.EtOH = Math.min(1, psE(this.T) * sv.xe * gammas(sv.xe).e * (1 - sv.xs) / ENV.P); }
    let x = 0, inv = 0; for (const k in f) x += f[k]; for (const k in f) inv += f[k] / x / FUELS[k].lfl;
    return { x, lfl: x > 0 ? 1 / inv : 1, f };
  }
  // płomień nad cieczą (h — krok, D — średnica powierzchni, m): spala pary paliwa z szybkością pożaru powierzchniowego;
  // ciepło wraca do cieczy na odparowanie paliwa (stan ustalony) i ok. 2 % mocy grzeje naczynie; null — płomień gaśnie
  // (za mało par: poniżej ok. 0,8 granicy wybuchowości, np. etanol rozcieńczony wodą)
  burn(h, D) {
    const fv = this.fuelVapour(); if (fv.x < 0.8 * fv.lfl || !this.area0) return null;
    // pali się paliwo o największym udziale w parach (w mieszaninie heksanu z naftą — heksan)
    const k = Object.keys(fv.f).sort((a, b) => fv.f[b] - fv.f[a])[0], F = FUELS[k], kg = F.m * (F.kb === Infinity ? 1 : 1 - Math.exp(-F.kb * D)) * this.area0 * h;
    const top = k === 'EtOH' ? null : this.layers().top || this.orgs[0], avail = top ? (top.n[k] || 0) : this.etoh(), mol = Math.min(avail, kg / F.M); if (mol <= 0) return null;
    if (top) this.removeOrg(top, k, mol); else this.removeEtOH(mol);
    const dHc = F.dHc || -rxn(F.rx).dH; this.heatJ(0.02 * mol * dHc);   // ciepło wracające do powierzchni idzie na odparowanie paliwa
    return { fuel: k, mol, kW: mol * dHc / h / 1000, o2: mol * F.o2, co2: mol * F.co2, x: fv.x, lfl: fv.lfl };
  }
  // warstwy organiczne: przepuszczalność (jod — fioletowy, barwa własna oleju) na drodze path (cm)
  lookLayer(b) {
    if (!b || b.V <= 1e-9) return null; const c = (b.n.I2 || 0) / b.V, A = [0, 0, 0];
    for (const k in b.n) { const o = ORG[k]; if (o && o.A) { const phi = b.n[k] / o.molL / b.V; for (let i = 0; i < 3; i++) A[i] += o.A[i] * phi; } }
    return { T: HEX.epsI2.map((e, i) => 10 ** -Math.min(8, (e * c + A[i]) * this.path)), V: b.V, rho: orgRho(b), emul: this.emul };
  }
  lookOrg() { const L = this.layers(); return { top: this.lookLayer(L.top), bot: this.lookLayer(L.bot) }; }
  sub(h, heatW, stir, tAir) {
    const ev = this.ev, T = this.T, TK = T + 273.15, react = (k, r) => { ev.react[k] = (ev.react[k] || 0) + r; };
    const bubbling = Math.min(1, ev.gasRate || 0);
    // mieszanie stref
    if (this.fresh) {
      this.mixAge += h;
      const tau = 5 / (1 + stir * 12 + bubbling * 6), f = this.fresh, m = this.main, k = Math.min(1, h / tau);
      if (f.V < 0.02 * this.V || this.mixAge > 4 * tau || m.V < 1e-7) { const b = { A: m.inv ? m.inv.A : 0, B: m.inv ? m.inv.B : 0 }, b2 = f.inv || inventory(f); mergeInto(m, f); this.zones.length = 1; solveH(m, T); const a = inventory(m); this.heatJ(Math.max(0, (b.A + b.B + b2.A + b2.B - a.A - a.B) / 2) * QH.NEUT); m.inv = a; }
      else {
        // wymiana: z każdej strefy ułamek k·min(V)/V przechodzi do drugiej
        const dv = k * Math.min(f.V, m.V), fm = dv / m.V, ff = dv / f.V;
        const ib = [m.inv || inventory(m), f.inv || inventory(f)];
        const pm = { ...zone(), V: m.V * fm, n: {}, s: {} }, pf = { ...zone(), V: f.V * ff, n: {}, s: {} };
        for (const q of [[m, pm, fm], [f, pf, ff]]) { const [z, p, x] = q; for (const kk in z.n) { p.n[kk] = z.n[kk] * x; z.n[kk] *= 1 - x; } for (const kk in z.s) { p.s[kk] = z.s[kk] * x; z.s[kk] *= 1 - x; } z.V -= p.V; }
        mergeInto(m, pf); mergeInto(f, pm);
        solveH(m, T); solveH(f, T); const ia = [inventory(m), inventory(f)];
        const w = Math.max(0, (ib[0].A + ib[0].B + ib[1].A + ib[1].B - ia[0].A - ia[0].B - ia[1].A - ia[1].B) / 2);
        this.heatJ(w * QH.NEUT); m.inv = ia[0]; f.inv = ia[1];
      }
    }
    let Qr = 0;
    for (const z of this.zones) {
      const V = z.V; if (V <= 1e-8) continue;
      // kompleksy i pH zależą od siebie (ligand NH₃ wiąże protony) — kilka przybliżeń z tłumieniem
      solveH(z, T); for (let it = 0; it < 4; it++) { Qr += complexes(z, T, 0.5); solveH(z, T); }
      if (z.n.EtOH || z.n['EtO-']) { ethoxide(z); solveH(z, T); }
      const c = (k) => (z.n[k] || 0) / V;
      // jod z jodkiem: I₂ + I⁻ ⇌ I₃⁻ (stała z bazy w temperaturze T): x = K·(a − x)(b − x)/V
      if (z.n.I2 || z.n['I3-']) {
        const Kt = Kdb('I2(aq) + I-(aq) -> I3-(aq)', T), a = (z.n.I2 || 0) + (z.n['I3-'] || 0), b = (z.n['I-'] || 0) + (z.n['I3-'] || 0);
        const B = Kt * (a + b) + V, x = Math.min(a, b, (B - Math.sqrt(Math.max(0, B * B - 4 * Kt * Kt * a * b))) / (2 * Kt));
        z.n['I3-'] = x; z.n.I2 = a - x; z.n['I-'] = b - x; for (const k of ['I3-', 'I2', 'I-']) if (z.n[k] < 1e-15) delete z.n[k];
      }
      // redoks w roztworze: utleniacz pary o wyższym potencjale (przy tym pH) z reduktorem pary o niższym
      {
        const pH = z.pH, avail = (o) => { let a = Infinity; for (const k in o) a = Math.min(a, (k === 'EtOH' ? (z.n.EtOH || 0) : (z.n[k] || 0)) / o[k]); return a === Infinity ? 0 : a; };
        for (const A of COUPLES) {
          if (A.gas) continue; const aOx = avail(A.ox); if (aOx <= 1e-13) continue;
          const EA = A.E - 0.0592 * A.m / A.n * pH;
          for (const B of COUPLES) {
            if (B === A || SKIP.has(`${A.id}|${B.id}`)) continue; const bRed = avail(B.red); if (bRed <= 1e-13) continue;
            const dE = EA - (B.E - 0.0592 * B.m / B.n * pH); if (dE < 0.05) continue;
            const kin = KIN[`${A.id}|${B.id}`];
            let e;
            if (kin) e = Math.min(aOx * A.n, bRed * B.n * 0.999, kin(z, c, TK) * V * h * A.n);   // prawo szybkości z literatury
            else {
              const k = 10 ** ((A.L + B.L) / 2) * (A.acid || B.acid ? z.h / (z.h + 0.01) : 1) * Math.exp(-50000 / RG * (1 / TK - 1 / 298.15)) * Math.min(1, dE / 0.15);
              // całkowanie wykładnicze: szybkie pary (jod z tiosiarczanem) zużywają się do końca w jednym kroku, wolne — liniowo
              e = Math.min(aOx * A.n * -Math.expm1(-k * (bRed / V) * h), bRed * B.n * -Math.expm1(-k * (aOx / V) * h * A.n / B.n));
            }
            if (e <= 1e-15) continue;
            for (const kk in A.ox) addN(z.n, kk, -e / A.n * A.ox[kk]); for (const kk in A.red) addN(z.n, kk, e / A.n * A.red[kk]);
            for (const kk in B.red) addN(z.n, kk, -e / B.n * B.red[kk]); for (const kk in B.ox) addN(z.n, kk, e / B.n * B.ox[kk]);
            if (B.gas === 'O2') { const o2 = e / B.n; ev.gasMol.O2 += o2; ev.gas += o2; this.total.O2 += o2; }
            Qr -= e * (A.dH / A.n - B.dH / B.n); react(`rx:${A.id}|${B.id}`, e / A.n); solveH(z, T);
            if (!REDOX_EQ[`rx:${A.id}|${B.id}`]) { const f = (o) => Object.keys(o).map((x) => (SPECIES[x] ? SPECIES[x].f : x)).join(' + '); REDOX_EQ[`rx:${A.id}|${B.id}`] = { eq: `${f(A.ox)} + ${B.gas ? '' : f(B.red)} → ${f(A.red) || 'H₂O'} + ${B.gas ? 'O₂↑' : f(B.ox)}`, name: `redoks: ΔE = ${dE.toFixed(2)} V`, nameEn: `redox: ΔE = ${dE.toFixed(2)} V`, dH: +(-(A.dH / A.n - B.dH / B.n) * -1 / 1000 * A.n).toFixed(1) }; }
          }
        }
      }
      // kataliza heterogeniczna i enzymatyczna (CATALYSTS): substrat rozkłada się na powierzchni ciała stałego
      // (r = k·[S]·m, zawieszone ziarna działają mocniej) albo w enzymie (Michaelis–Menten, optimum, denaturacja)
      for (const [ck, C] of Object.entries(CATALYSTS)) {
        const s0 = z.n[C.sub]; if (!s0) continue; const m = (z.s[ck] || 0) + (z.sed[ck] || 0); if (m <= 0) continue;
        let r = 0;
        if (C.law === 'surface') { const g = m * SOLIDS[ck].M; r = C.k * Math.exp(-C.Ea / RG * (1 / TK - 1 / 298.15)) * c(C.sub) * g * (1 + 2 * (z.s[ck] || 0) / m); }
        else { const S0 = c(C.sub), act = Math.exp(-C.Ea / RG * (1 / TK - 1 / (C.Topt + 273.15))) * (T > C.Tden ? Math.exp(-(T - C.Tden) / 6) : 1); r = C.vmax * m * S0 / (C.Km + S0) * act; }
        const dn = Math.min(s0, r * h); if (dn <= 0) continue;
        addN(z.n, C.sub, -dn); for (const [p_, f] of Object.entries(C.out)) { if (p_ === 'O2') { ev.gasMol.O2 += dn * f; ev.gas += dn * f; this.total.O2 += dn * f; } }
        Qr += dn * -C.dH; react(C.key, dn);
      }
      // denaturacja enzymów w gorącu (nieodwracalna)
      for (const [ck, C] of Object.entries(CATALYSTS)) if (C.dead && T > C.Tden + 5) for (const o of [z.s, z.sed]) if (o[ck]) { const d = o[ck] * Math.min(1, 0.02 * Math.exp((T - C.Tden - 10) / 4) * h); addN(o, ck, -d); addN(o, C.dead, d); }
      // kwas siarkowy(VI): cząsteczki dysocjują, gdy jest woda (ok. 3 cząsteczki wody na cząsteczkę kwasu); ciepło
      // rozcieńczania z bazy (−95,3 kJ/mol) — dolewanie wody do stężonego kwasu grzeje
      const zVw = Math.max(0, z.V - nEt(z.n) / ETOH.molL - (z.n.H2SO4 || 0) * H2SO4L.molV - solV(z.n)), zW = zVw / 0.018015;
      if (z.n.H2SO4) {
        // woda poza objętością kwasu (cząsteczek i już zdysocjowanego — objętość roztworu się nie zmienia)
        const tot = z.n.H2SO4 + (z.n['SO42-'] || 0), wA = Math.max(0, z.V - nEt(z.n) / ETOH.molL - tot * H2SO4L.molV - solV(z.n)) / 0.018015;
        const target = tot * (1 - Math.min(1, wA / (3 * tot))), ex = z.n.H2SO4 - target;
        if (ex > 1e-12) { const dn = ex * Math.min(1, h / 0.5); addN(z.n, 'H2SO4', -dn); addN(z.n, 'SO42-', dn); Qr += dn * QH.H2SO4; react('H2SO4dil', dn); solveH(z, T); }
      }
      // aktywność wody: w roztworze kwasu siarkowego z tablicy a_w(% masowe H₂SO₄) (Robinson i Stokes), poza nim ≈ ułamek
      // molowy wody; w stężonym kwasie prawie zero — dlatego odbiera wodę hydratom i cukrowi
      const totA = (z.n.H2SO4 || 0) + (z.n.H2SO4 ? (z.n['SO42-'] || 0) : 0), wFree = zW, aW = totA > 0 ? awH2SO4(100 * totA * 98.08 / (totA * 98.08 + zW * 18.015 + 1e-12)) : 1;
      const acidX = z.n.H2SO4 ? z.n.H2SO4 / (z.n.H2SO4 + zW) : 0;
      // odwadnianie stężonym kwasem (DEHYDRATE): związki organiczne tracą wodę etapami (cukier → karmel → porowaty
      // węgiel); woda z reakcji rozcieńcza kwas, ciepło z bazy — reakcja sama się grzeje (Arrhenius, powyżej ok. 50 °C
      // szybkość ogranicza wnikanie kwasu); w wodzie cukier się rozpuszcza
      for (const o of [z.sed, z.s]) for (const [k, D] of Object.entries(DEHYDRATE)) {
        if (!o[k]) continue;
        if (D.sol && acidX < 0.3 && zW > 1e-3) { const dis = o[k] * Math.min(1, h / (8 / (1 + stir * 3))) * Math.min(1, zW * 0.018 / (o[k] * SOLIDS[k].M / 1000 / 2)); if (dis > 0) { addN(o, k, -dis); addN(z.n, D.sol, dis); Qr -= dis * D.dHsol; } }
        const arr = Math.min(D.cap, Math.exp(-D.Ea / RG * (1 / TK - 1 / 293.15))), r = Math.min(o[k] || 0, (o[k] || 0) * D.k * acidX ** D.order * arr * h);
        if (r > 0) { addN(o, k, -r); addN(z.sed, D.to, r * D.per); z.V += r * D.w * 0.018015; Qr += r * D.dH; react(D.key, D.first ? r : 0); }
      }
      // gorący stężony kwas siarkowy utlenia węgiel (OXACID): C + 2 H₂SO₄ → CO₂ + 2 SO₂ + 2 H₂O (gazy pompują masę)
      for (const [k, X] of Object.entries(OXACID)) {
        const n0 = z.sed[k] || 0; if (n0 <= 0 || !(z.n.H2SO4 > 0) || T < X.Tmin) continue;
        const r3 = Math.min(n0, z.n.H2SO4 / X.acid, n0 * X.k * acidX * Math.exp(-X.Ea / RG * (1 / TK - 1 / 393.15)) * h); if (r3 <= 0) continue;
        addN(z.sed, k, -r3); addN(z.n, 'H2SO4', -X.acid * r3); z.V += r3 * (X.water * 0.018015 - X.acid * H2SO4L.molV);
        for (const [g, f] of Object.entries(X.gas)) { ev.gasMol[g] = (ev.gasMol[g] || 0) + f * r3; ev.gas += f * r3; this.total[g] = (this.total[g] || 0) + f * r3; }
        Qr += r3 * -X.dH; react(X.key, r3);
      }
      // hydraty: sól bezwodna przyłącza wodę, gdy aktywność wody przewyższa równowagową (z ΔG bazy), a stężony kwas
      // odbiera ją hydratowi (niebieski siarczan miedzi bieleje w kwasie siarkowym)
      for (const k in SOLIDS) {
        const H = SOLIDS[k].hyd; if (!H) continue; const aEq = H.aEq(T);
        for (const o of [z.s, z.sed]) {
          if (o[k] && aW > aEq && wFree > 1e-6) { const d = Math.min(o[k] * Math.min(1, h / 1.5), wFree / H.n * 0.5); addN(o, k, -d); addN(o, H.to, d); z.V = Math.max(0, z.V - d * H.n * 0.018015); Qr -= d * H.dH; react(k + 'hyd', d); }
          else if (o[H.to] && aW < aEq * 0.5 && z.V > 1e-7) { const d = o[H.to] * Math.min(1, h / 3); addN(o, H.to, -d); addN(o, k, d); z.V += d * H.n * 0.018015; Qr += d * H.dH; react(k + 'dehydA', d); }
        }
      }
      // CO₂ w roztworze: rozpuszczalność z prawa Henry’ego (GASES: k_H i jego zależność od temperatury), nadmiar uchodzi
      // bąblami (szybkość odgazowania — szacunek)
      if (z.n.C) {
        const G = GASES.CO2, co2 = c('C') * z.a0, sat = G.kH * Math.exp(G.vH * (1 / TK - 1 / 298.15)), r = V * (3 * Math.max(0, co2 - sat * 1.05 * ENV.P) + 0.004 * co2), dn = Math.min(z.n.C * z.a0, r * h);
        if (dn > 0) { addN(z.n, 'C', -dn); ev.gasMol.CO2 += dn; ev.gas += dn; this.total.CO2 += dn; Qr -= dn * QH.CO2; if (co2 > sat) react('CO2', dn); solveH(z, T); }
      }
      // wodorotlenki → tlenki (dehyd): gdy ΔrG(T) < 0, z szybkością Arrheniusa (Cu(OH)₂ czernieje na gorąco)
      for (const [k, S] of Object.entries(SOLIDS)) {
        const D = S.dehyd; if (!D) continue; const n0 = (z.s[k] || 0) + (z.sed[k] || 0); if (n0 <= 0) continue;
        const g = dGat(D.rx, T); if (g == null || g >= 0) continue;
        const x = Math.min(1, Math.min(2, D.k80 * Math.exp(-D.Ea / RG * (1 / TK - 1 / 353.15))) * h);
        for (const o of [z.s, z.sed]) if (o[k]) { const d = o[k] * x; addN(o, k, -d); addN(o, D.to, d); react(D.to, d); }
      }
      // tlenki zasadowe w kwasie (acid): MO + 2 H⁺ → M²⁺ + H₂O
      for (const [k, S] of Object.entries(SOLIDS)) {
        const A = S.acid; if (!A || z.h <= 1e-4) continue; const n0 = (z.s[k] || 0) + (z.sed[k] || 0); if (n0 <= 0) continue;
        const x = Math.min(1, A.k * z.h * h); let d = 0; for (const o of [z.s, z.sed]) if (o[k]) { const q = Math.min(o[k] * x, z.h * V * 0.4); addN(o, k, -q); d += q; } addN(z.n, A.ion, d); solveH(z, T);
      }
      // osady z iloczynu rozpuszczalności
      for (const k of PPT) {
        const S = SOLIDS[k]; let iap = 1, nu = 0, lim = Infinity;
        for (const [ion, v] of Object.entries(S.ions)) { const ci = ion === 'OH-' ? z.oh : ion === 'CO32-' ? c('C') * z.a2 : c(ion); iap *= ci ** v; nu += v; if (ion !== 'OH-') lim = Math.min(lim, (z.n[ion === 'CO32-' ? 'C' : ion] || 0) / v); }
        const Ksp = kspAt(S, T), sat = iap / Ksp, solid = (z.s[k] || 0) + (z.sed[k] || 0);
        if (sat > 1.0001 && lim > 1e-12) {
          // OH⁻ nie jest liczony w molach — wynika z bilansu ładunków, więc wodorotlenek strąca się małymi krokami (pH spada razem z nim)
          const d = lim * (1 - sat ** (-1 / nu)) * Math.min(1, h / 0.15) * (S.ions['OH-'] ? 0.25 : 1);
          if (d > 0) { for (const [ion, v] of Object.entries(S.ions)) if (ion !== 'OH-') addN(z.n, ion === 'CO32-' ? 'C' : ion, -d * v); addN(z.s, k, d); react(k, d); Qr += d * (S.dHdis || 0); solveH(z, T); }
        } else if (sat < 0.9999 && solid > 0) {
          const d = Math.min(solid, solid * (1 - sat ** (1 / nu)) * Math.min(1, h / 6) + 1e-9);
          const fs = (z.s[k] || 0) / solid; addN(z.s, k, -d * fs); addN(z.sed, k, -d * (1 - fs));
          for (const [ion, v] of Object.entries(S.ions)) if (ion !== 'OH-') addN(z.n, ion === 'CO32-' ? 'C' : ion, d * v);
          react(k, -d); Qr -= d * (S.dHdis || 0); solveH(z, T);
        }
      }
      // sole dobrze rozpuszczalne: krystalizacja i rozpuszczanie do rozpuszczalności z tablic (woda w krysztale hydratu
      // zabiera wodę z roztworu albo ją oddaje)
      {
        const wKg = zVw;   // ≈ kg wody
        for (const k of SOLUB) {
          const S = SOLIDS[k], q = S.sol; let nd = Infinity; for (const ion in q.ions) nd = Math.min(nd, (z.n[ion] || 0) / q.ions[ion]);
          const sk = solubility(S, T), w = q.hyd * 0.018015 * sk, solid = (z.s[k] || 0) + (z.sed[k] || 0), ex = (nd - sk * wKg) / Math.max(0.05, 1 - w);
          let d = 0;
          if (ex > 1e-12 && (solid > 1e-9 || nd > 1.08 * sk * wKg)) d = ex * Math.min(1, h / (solid > 1e-9 ? 4 / (1 + stir * 2) : 15));   // bez zarodków — lekkie przesycenie
          else if (ex < 0 && solid > 0) d = -Math.min(solid, -ex * Math.min(1, h / (6 / (1 + stir * 4))));
          if (d > 0) { for (const ion in q.ions) addN(z.n, ion, -d * q.ions[ion]); addN(z.s, k, d); }
          else if (d < 0) { const fs = (z.s[k] || 0) / solid; addN(z.s, k, d * fs); addN(z.sed, k, d * (1 - fs)); for (const ion in q.ions) addN(z.n, ion, -d * q.ions[ion]); }
          if (d) { z.V = Math.max(0, z.V - d * q.hyd * 0.018015); Qr += d * S.dHdis; react(k + 'cr', d); solveH(z, T); }
        }
      }
      // opadanie zawiesiny i podnoszenie osadu przy mieszaniu i bąblach
      const Hl = Math.max(0.01, V / 1000 / Math.max(1e-4, this.area0 || 0.003)), agit = Math.min(1, stir + bubbling * 0.6);
      for (const k in z.s) { if (SOLIDS[k].foam) continue; const d = z.s[k] * Math.min(1, SOLIDS[k].settle * (1 - agit * 0.9) / Hl * h); addN(z.s, k, -d); addN(z.sed, k, d); }
      if (agit > 0.05) for (const k in z.sed) { if (k === 'Mg' || SOLIDS[k].foam) continue; const d = z.sed[k] * Math.min(1, agit * 0.25 * h); addN(z.sed, k, -d); addN(z.s, k, d); }
      z.inv = inventory(z);
    }
    // warstwy organiczne: podział jodu (K_D) przez granicę faz — szybko w emulsji po wstrząśnięciu, powoli przez
    // spokojną granicę; kryształy jodu rozpuszczają się w warstwie (do K_D × rozpuszczalność w wodzie). Emulsja
    // rozwarstwia się tym wolniej, im mniejsza różnica gęstości (prędkość wypływania kropel z prawa Stokesa; dla heksanu
    // w wodzie kilka–kilkanaście sekund)
    if (this.orgs.length) this.normalize();
    const zm = this.main, Lyr = this.layers();
    if (this.orgs.length) {
      const ra = this.rhoAq(), drho = Math.max(0.02, Math.min(...this.orgs.map((b) => Math.abs(orgRho(b) - ra))));
      this.emul = Math.max(0, this.emul - h / 8 * drho / 0.345);
      for (const O of this.orgs) {
        const KD = orgKD(O); if (KD <= 0) continue;
        if (zm.V > 1e-8) {
          const tot = (zm.n.I2 || 0) + (O.n.I2 || 0), aq = tot / (1 + KD * O.V / zm.V), k = Math.min(1, (0.004 + 3 * this.emul + stir * 0.05) * h);
          const d = ((zm.n.I2 || 0) - aq) * k; if (Math.abs(d) > 1e-16) { addN(zm.n, 'I2', -d); addN(O.n, 'I2', d); this.ev.react.I2part = (this.ev.react.I2part || 0) + d; }
        }
        const sI = (zm.s.I2 || 0) + (zm.sed.I2 || 0), cap = KD * Kdb('I2(s) -> I2(aq)', T) * O.V - (O.n.I2 || 0);
        if (sI > 0 && cap > 0) { const d = Math.min(sI, cap, sI * Math.min(1, h * (0.05 + 2 * this.emul + stir))); const fs = (zm.s.I2 || 0) / sI; addN(zm.s, 'I2', -d * fs); addN(zm.sed, 'I2', -d * (1 - fs)); addN(O.n, 'I2', d); }
      }
    }
    // zmydlanie (SAPONIFY): ester z warstwy organicznej z OH⁻ z wody
    if (this.orgs.length && zm.V > 1e-7 && (zm.oh || 0) > 1e-4) {
      for (const O of this.orgs) for (const [ek, X] of Object.entries(SAPONIFY)) {
        const ne = O.n[ek] || 0; if (ne <= 1e-12) continue;
        const Vt = zm.V + O.V, flat = (this.area0 || 0.003) * 1e-4 / (6 * O.V / 1000), contact = Math.min(1, Math.max(this.emul, stir) + flat);
        const k = X.k60 * Math.exp(-X.Ea / RG * (1 / TK - 1 / 333.15)), r = Math.min(ne, zm.oh * zm.V / X.n * 0.5, k * (ne / Vt) * zm.oh * Vt * contact * h);
        if (r <= 1e-15) continue;
        this.removeOrg(O, ek, r); for (const [pk, f] of Object.entries(X.out)) addN(zm.n, pk, r * f);
        zm.V += r * solV(X.out); Qr -= r * X.dH; react(X.key, r); solveH(zm, T);
      }
    }
    // kwas oleinowy: niezdysocjowany (z mydła i kwasu) wydziela się z wody jako oleista warstwa (szybko — szacunek 1 s);
    // kwas oleinowy z warstwy w kontakcie z ługiem przechodzi w mydło (wymiana przez granicę faz jak przy jodzie)
    if (zm.V > 1e-8) {
      for (const z of this.zones) { const d = (z.hole || 0) * z.V * Math.min(1, h); if (d > 1e-14) { addN(z.n, 'Ole-', -d); this.addOrg('HOle', d); react('oleic', d); solveH(z, T); } }
      for (const O of this.orgs) { const n = O.n.HOle || 0; if (n <= 1e-14 || (zm.oh || 0) < 1e-5) continue; const d = Math.min(n, zm.oh * zm.V * 0.5) * Math.min(1, (0.004 + 3 * this.emul + stir * 0.05) * h); if (d > 1e-15) { this.removeOrg(O, 'HOle', d); addN(zm.n, 'Ole-', d); zm.V += d * SPECIES['Ole-'].vol; solveH(zm, T); } }
    }
    // rozpuszczalność cieczy organicznych w wodzie (ORG.sw): woda nasyca się do sw·x (x — udział molowy w warstwie);
    // nadmiar ponad rozpuszczalność wydziela się jako kropelki (nowa warstwa)
    for (const [k, o] of Object.entries(ORG)) {
      if (!o.sw || zm.V <= 1e-8) continue;
      const kk = Math.min(1, (0.004 + 3 * this.emul + stir * 0.05) * h);
      for (const O of this.orgs) { const n = O.n[k] || 0; if (n <= 0) continue; const ceq = o.sw * n / Math.max(1e-12, orgX(O)), d = (ceq - (zm.n[o.aq] || 0) / zm.V) * zm.V * kk; if (d > 0) { const dd = Math.min(d, n); this.removeOrg(O, k, dd); addN(zm.n, o.aq, dd); zm.V += dd * SPECIES[o.aq].vol; } else if (d < 0) { addN(zm.n, o.aq, d); zm.V += d * SPECIES[o.aq].vol; addN(O.n, k, -d); O.V = orgMolV(O); } }
      for (const z of this.zones) { const ex = (z.n[o.aq] || 0) - o.sw * Math.max(0, z.V); if (ex > 1e-12 && !this.orgs.some((O) => O.n[k] > 0)) { const d = ex * Math.min(1, h); addN(z.n, o.aq, -d); z.V -= d * SPECIES[o.aq].vol; this.addOrg(k, d); } }
    }
    // ciepło: palnik, reakcje, straty (konwekcja), parowanie i wrzenie
    const C = this.heatCap(); let Q = heatW * h + Qr - 10 * this.area * (this.T - tAir) * h;
    // parowanie z powierzchni: paruje tylko warstwa na wierzchu. Strumień molowy na jednostkę prężności jak dla pary wodnej
    // (1,2·10⁻³ kg/(m²·s·atm)), przeliczony przez (D/D_wody)^(2/3) — dyfuzja par w powietrzu; warstwa organiczna:
    // prężności składników z prawa Raoulta. Woda pod warstwą organiczną nie paruje, a ciecz pod wodą — też nie
    const KW = 1.2e-3 / 0.018015, topO = Lyr.top || (this.V < 1e-7 ? this.orgs[0] : null), covered = !!topO;
    if (topO && this.area0) {
      const P = orgP(topO, this.T);
      for (const k in P) {
        const o = ORG[k], mol = Math.min((topO.n[k] || 0) * 0.9, this.area0 * KW * (o.D / 0.25) ** (2 / 3) * Math.min(1.2 * ENV.P, P[k]) / ENV.P * h);   // dyfuzja par w powietrzu ∝ 1/p
        if (mol > 0) { Q -= mol * o.Lv; this.removeOrg(topO, k, mol); ev.vapor += mol * o.M * 0.3; ev.vapO[k] = (ev.vapO[k] || 0) + mol; this.total['vO' + k] = (this.total['vO' + k] || 0) + mol; }
      }
    }
    const sv = this.solvent(), g = gammas(sv.xe), ps = Math.min(ENV.P, psAnt(this.T)) / ENV.P * (1 - sv.xe) * g.w * (1 - sv.xs);   // strumień ∝ p_s/p (dyfuzja w powietrzu)
    // ev.vapW, vapE, vapO, vapS — cała odparowana masa (do chłodnicy i powietrza); ev.vapor — tylko do obrazu pary
    const evap = covered ? 0 : Math.min(sv.Vw * 0.9, this.area0 ? this.area0 * 1.2e-3 * ps * h : 0); if (evap > 0) { Q -= evap * 2.257e6; this.removeWater(evap); ev.vapor += evap * 0.3; ev.vapW += evap; this.total.vaporW = (this.total.vaporW || 0) + evap; }
    if (sv.nE > 0 && this.area0 && !covered) { const kgE = Math.min(sv.nE * ETOH.M * 0.9, this.area0 * 1.2e-3 * 1.23 * Math.min(1.2 * ENV.P, psE(this.T)) / ENV.P * sv.xe * g.e * (1 - sv.xs) * h), mol = kgE / ETOH.M; if (mol > 0) { Q -= mol * ETOH.Lv; this.removeEtOH(mol); ev.vapor += kgE * 0.3; ev.vapE += mol; this.total.vaporE = (this.total.vaporE || 0) + mol; } }
    // lotne substancje rozpuszczone z powierzchni: ten sam współczynnik wymiany (mol/(s·atm)) co para wodna
    if (!covered && this.area0) Q -= this.volatilize(this.area0 * KW * h / ENV.P, 0, ev);
    this.T += Q / Math.max(1e-6, C); ev.heat += Qr;
    // nielotna ciecz palna (olej) nie grzeje się ponad temperaturę samozapłonu: nadmiar ciepła rozkłada ją na gazy palne
    // (ciepło zgazowania Lg ≈ 1,5 MJ/kg — szacunek dla ciężkich olejów); gazy idą nad ciecz (płomień, dym)
    for (const O of this.orgs) for (const k in O.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (!F || !F.Lg || this.T <= F.ait || O.n[k] <= 0) continue; const mol = Math.min(O.n[k], (this.T - F.ait) * C / (F.Lg * ORG[k].M)); this.T = F.ait; this.removeOrg(O, k, mol); ev.vapO[k] = (ev.vapO[k] || 0) + mol; this.total['vO' + k] = (this.total['vO' + k] || 0) + mol; }
    // zamarzanie wody i topnienie lodu: temperatura krzepnięcia z aktywności wody (Schröder–van Laar: ln a_w =
    // −ΔfusH/R·(1/T − 1/273,15), ΔfusH 6,01 kJ/mol) — sól i etanol ją obniżają; ciepło krzepnięcia 333,6 kJ/kg trzyma
    // temperaturę na punkcie krzepnięcia, dopóki jest woda (zamarza, gdy ciepło ucieka przez ścianki); lód jest czystą
    // wodą, więc roztwór pod nim się zatęża i krzepnie coraz niżej
    {
      const tf = this.freezeT(), LF = 333600, sF = this.solvent();
      if (this.T < tf && sF.Vw > 2e-7) { const C2 = this.heatCap(), kg = Math.min(sF.Vw - 1e-7, (tf - this.T) * C2 / LF); if (kg > 0) { this.removeWater(kg); this.ice = (this.ice || 0) + kg; this.T += kg * LF / C2; ev.freeze = true; } }
      else if (this.ice > 0 && this.T > tf) { const C2 = this.heatCap(), kg = Math.min(this.ice, (this.T - tf) * C2 / LF); if (kg > 0) { this.ice -= kg; if (this.ice < 1e-9) this.ice = 0; this.T -= kg * LF / C2; this.main.V += kg; ev.melt = true; } }
    }
    // wrzenie: ciecze niemieszające się wrzą, gdy suma prężności stykających się warstw osiągnie 1 atm (para nad granicą
    // faz — heksan z wodą ok. 62 °C, dichlorometan z wodą ok. 38 °C); woda z etanolem — temperatura pęcherzyka.
    // Nadmiar ciepła odparowuje ciecz o składzie pary (udziały = prężności cząstkowe)
    const sB = this.solvent(), aqOn = this.V > 2e-6, k0 = 1 - Math.min(0.999, Math.max(0, sB.xs)), gB = gammas(sB.xe);
    const pAq = (t) => (aqOn ? { w: k0 * (1 - sB.xe) * gB.w * psW(t), e: k0 * sB.xe * gB.e * psE(t) } : { w: 0, e: 0 });
    const sys = this.orgs.length ? [...this.orgs] : aqOn ? [null] : [];   // każda warstwa organiczna styka się z wodą (albo jest sama)
    let best = null;
    for (const O of sys) {
      const Pt = (t) => { const a = pAq(t); let P = a.w + a.e; if (O) { const po = orgP(O, t); for (const k in po) P += po[k]; } return P; };
      if (Pt(400) < ENV.P) continue; let lo = -60, hi = 400; for (let i = 0; i < 46; i++) { const m = (lo + hi) / 2; if (Pt(m) > ENV.P) hi = m; else lo = m; }   // wrze, gdy Σp = ciśnienie pracowni
      const Tb = (lo + hi) / 2; if (!best || Tb < best.Tb) best = { Tb, O };
    }
    if (best && this.T > best.Tb) {
      const ex = (this.T - best.Tb) * C; this.T = best.Tb;
      const a = pAq(best.Tb), po = best.O ? orgP(best.O, best.Tb) : {}; let Lm = a.w * LV_W + a.e * ETOH.Lv, Pt = a.w + a.e;
      for (const k in po) { Lm += po[k] * ORG[k].Lv; Pt += po[k]; }
      const nv = ex / Math.max(1, Lm / Pt), sv2 = this.solvent();
      const nE = Math.min(sv2.nE, nv * a.e / Pt), nW = Math.min(sv2.nW, nv * a.w / Pt), w = Math.min(Math.max(0, sv2.Vw - 1e-6), nW * 0.018015);
      if (nE > 0) { this.removeEtOH(nE); this.total.vaporE = (this.total.vaporE || 0) + nE; }
      if (w > 0) { this.removeWater(w); this.total.vapor += w; this.total.vaporW = (this.total.vaporW || 0) + w; }
      ev.vapor += w + nE * ETOH.M; ev.vapW += w; ev.vapE += nE; if (w > 0 || nE > 0) ev.boil = true;
      let used = w / 0.018015 * LV_W + nE * ETOH.Lv;
      for (const k in po) { const mol = Math.min(best.O.n[k] || 0, nv * po[k] / Pt); if (mol <= 0) continue; used += mol * ORG[k].Lv; this.removeOrg(best.O, k, mol); ev.vapor += mol * ORG[k].M; ev.vapO[k] = (ev.vapO[k] || 0) + mol; this.total['vO' + k] = (this.total['vO' + k] || 0) + mol; ev.boil = true; }
      // gdy zabrakło cieczy do odparowania (np. kropla wody w gorącym oleju), reszta ciepła zostaje w naczyniu
      if (ex - used > 1e-6) this.T += (ex - used) / Math.max(1e-6, this.heatCap());
      // z wrzącej wody lotne substancje uchodzą z parą: na mol pary rozpuszczalnika p_i / (1 atm − Σp_i)
      if (aqOn) { const Qv = this.volatilize(0, w / 0.018015 + nE, ev); if (Qv) this.T -= Qv / C; }
      if (this.V < 2e-6 && aqOn) ev.dried = true;
      // wyrzut (boil-over): woda wrząca pod warstwą organiczną — para musi przejść przez nią i tworzy pianę z cieczy
      // i pary. Pęcherze wypływają z prędkością ok. 0,25 m/s, więc w pianie jest para z czasu H_warstwy/0,25 s; co nie
      // mieści się w naczyniu (wolna objętość nad wodą), wylatuje razem z cieczą organiczną (geometria, bez dopasowania)
      const topB = Lyr.top; if (topB && aqOn && w > 0 && this.Vmax > 0) {
        const Vs = w / 0.018015 * RG * (best.Tb + 273.15) / (P0 * ENV.P) * 1000, Ht = topB.V / 1000 / Math.max(1e-6, this.area0 || 1e-3), held = Math.min(Vs, Vs / h * Ht / 0.25);   // L
        const free = this.Vmax - this.V - topB.V, over = topB.V + held - free;
        if (over > 0) { const f = Math.min(1, over / (topB.V + held)), out = { V: topB.V * f, n: {}, T: this.T }; for (const k in topB.n) { out.n[k] = topB.n[k] * f; topB.n[k] *= 1 - f; } topB.V *= 1 - f; this.orgs = this.orgs.filter((b) => b.V > 1e-9); ev.eject = ev.eject ? { ...ev.eject, V: ev.eject.V + out.V } : out; }
      }
    }
    ev.gasRate = (ev.gas + ev.vapor * 30) > 0 ? 1 : 0;
  }
  // lotne substancje (VOLATILE) z każdej strefy: kS — mol/atm z powierzchni w tym kroku, nB — mol pary rozpuszczalnika
  // z wrzenia; zwraca pobrane ciepło (J)
  volatilize(kS, nB, ev) {
    const V = this.V; if (V <= 1e-8 || (kS <= 0 && nB <= 0)) return 0; let Q = 0;
    const ps = this.zones.map((z) => VOLATILE.map((X) => (z.V > 1e-8 ? volP(X, z, this.T) : 0)));
    let sp = 0; this.zones.forEach((z, i) => ps[i].forEach((p) => { sp += p * z.V / V; }));
    const boilF = nB > 0 ? nB / Math.max(0.1 * ENV.P, ENV.P - sp) : 0;
    this.zones.forEach((z, i) => {
      if (z.V <= 1e-8) return; let ch = false;
      VOLATILE.forEach((X, j) => {
        const p = ps[i][j]; if (p <= 0) return;
        const dn = Math.min(0.5 * X.avail(z, z.V), p * (kS + boilF) * z.V / V); if (dn <= 1e-16) return;
        addN(z.n, X.k, -dn); ev.vapS[X.k] = (ev.vapS[X.k] || 0) + dn; ev.vapor += dn * X.M * 0.3; Q += dn * X.dHv; ch = true;
        this.total['v' + X.air] = (this.total['v' + X.air] || 0) + dn;
      });
      if (ch) solveH(z, this.T);
    });
    return Q;
  }
  // rozkład termiczny ciał stałych (DECOMP): ΔrG(T) < 0 z danych bazy; ciepło rozkładu pobierane z naczynia
  decompose(h, ev) {
    const T = this.T;
    for (const z of this.zones) for (const o of [z.sed, z.s]) for (const k in o) {
      const D = DECOMP[k]; if (!D) continue; const g = dGat(D.rx, T); if (g === null || g >= 0) continue;
      const r = rxn(D.rx), tsw = r.dH / r.dS - 273.15, kk = Math.min(2, 0.03 * Math.exp(Math.min(5, (T - tsw) / 20))), dn = o[k] * Math.min(1, kk * h), x = dn / D.per;
      addN(o, k, -dn); for (const [p, f] of Object.entries(D.out)) addN(z.sed, p, dn * f);
      if (D.gas.CO2) { ev.gasMol.CO2 += dn * D.gas.CO2; ev.gas += dn * D.gas.CO2; this.total.CO2 += dn * D.gas.CO2; }
      if (D.gas.H2O) ev.vapor += dn * D.gas.H2O * 0.018;
      ev.react[D.key] = (ev.react[D.key] || 0) + dn; this.heatJ(-x * r.dH);
    }
  }
  // gaz wprowadzony rurką pod powierzchnię: CO₂ częściowo się rozpuszcza (w zasadzie prawie całkowicie)
  absorb(kind, mol) {
    if (kind !== 'CO2' || this.V < 1e-6 || mol <= 0) return 0;
    const z = this.main; solveH(z, this.T); const f = z.pH > 9 ? 0.9 : z.pH > 7 ? 0.5 : 0.12, d = mol * f; addN(z.n, 'C', d); return d;
  }
  // nowa ciecz organiczna (wydzielona z wody) — dołącza do stykającej się warstwy
  addOrg(k, mol) { if (mol <= 0) return; this.orgs.push({ V: mol / ORG[k].molL, n: { [k]: mol } }); this.normalize(); }
  // ubytek rozpuszczalnika z warstwy (parowanie, spalanie); pusta warstwa zostawia jod jako kryształy
  removeOrg(b, k, mol) { const n = b.n[k] || 0; if (n <= 0) return; const d = Math.min(n, mol); b.n[k] = n - d; if (b.n[k] < 1e-15) delete b.n[k]; b.V = orgMolV(b); if (b.V < 1e-9) { const I = b.n.I2 || 0; this.orgs = this.orgs.filter((x) => x !== b); if (I > 0) addN(this.main.sed, 'I2', I); } }
  removeWater(kg) { const V = this.V; if (V <= 0) return; const f = Math.min(1, kg / V); for (const z of this.zones) z.V *= 1 - f; }
  // podsumowanie do panelu: skład (mmol, mol/L), osady (g), pH, T
  report() {
    const { n, s, sed } = this.totals(), V = this.V;
    return {
      V, T: this.T, pH: this.pH(), orgs: (() => { const L = this.layers(); return this.orgs.map((b) => ({ pos: b === L.bot ? 'bot' : 'top', V: b.V, rho: orgRho(b), I2: b.n.I2 || 0, KD: orgKD(b), comp: Object.fromEntries(Object.entries(b.n).filter(([k]) => ORG[k])) })); })(), phiE: this.solvent().phiE, tb: this.V > 1e-7 ? bubble(this.solvent().xe, this.solvent().xs).T : null, ice: this.ice || 0, tf: this.V > 1e-7 ? this.freezeT() : null,
      ions: Object.entries(n).filter(([, v]) => v > 1e-7).map(([k, v]) => ({ k, mmol: v * 1000, c: V > 0 ? v / V : 0 })),
      solids: Object.keys({ ...s, ...sed }).map((k) => ({ k, g: ((s[k] || 0) + (sed[k] || 0)) * SOLIDS[k].M, susp: s[k] || 0, sed: sed[k] || 0 })).filter((q) => q.g > 1e-5),
    };
  }
}

// wskaźniki: fenoloftaleina (pKa 9,4 — malinowa forma) i uniwersalny (barwa z pH)
// fluoresceina: kation (437 nm, ε 53 000), obojętna (434, 11 000), anion (453/472, 29 000), dianion (490, 76 900) —
// Sjöback i in. 1995; pochłanianie w kanałach R, G, B — przybliżenie z położenia pasm
function fluEps(pH) {
  const h = 10 ** -pH, w = [1, 10 ** -2.08 / h]; w.push(w[1] * 10 ** -4.31 / h); w.push(w[2] * 10 ** -6.43 / h); const s = w[0] + w[1] + w[2] + w[3];
  const E = [[0, 3000, 40000], [0, 800, 9000], [0, 6000, 24000], [0, 14000, 42000]];
  return [0, 1, 2].map((i) => E.reduce((a, e, j) => a + e[i] * w[j] / s, 0));
}
function phpEps(pH) { const f = 1 / (1 + 10 ** (9.4 - pH)); return [250 * f, 30000 * f, 1500 * f]; }
// wskaźnik uniwersalny (typu Yamady) to mieszanina zwykłych wskaźników — każdy ma swoje pKa i barwy form kwasowej
// i zasadowej; barwa mieszaniny to suma ich absorbancji przy danym pH (udziały molowe w „molu” wskaźnika). Pochłanianie
// form w kanałach R, G, B oszacowane z położenia maksimum absorpcji (ε rzędu 10⁴ dm³·mol⁻¹·cm⁻¹)
const UNIV_MIX = [
  // błękit tymolowy: czerwony (λ 544 nm) ⇄ żółty (430) przy pKa 1,65 i żółty ⇄ niebieski (596) przy pKa 8,9
  { x: 0.1, pKa: [1.65, 8.9], eps: [[800, 18000, 5000], [0, 1500, 14000], [16000, 8000, 1500]] },
  // czerwień metylowa: czerwona (520) ⇄ żółta (430), pKa 5,0
  { x: 0.25, pKa: [5.0], eps: [[1500, 22000, 7000], [0, 1800, 16000]] },
  // błękit bromotymolowy: żółty (430) ⇄ niebieski (617), pKa 7,1
  { x: 0.4, pKa: [7.1], eps: [[0, 2000, 15000], [22000, 7000, 1000]] },
  // fenoloftaleina: bezbarwna ⇄ malinowa (553), pKa 9,4
  { x: 0.25, pKa: [9.4], eps: [[0, 0, 0], [1000, 30000, 6000]] },
];
function univEps(pH) {
  const A = [0, 0, 0], h = 10 ** -pH;
  for (const ind of UNIV_MIX) {
    // udziały form: kolejne odszczepienia protonu (f₀ ∝ hⁿ, f₁ ∝ hⁿ⁻¹·K₁, …)
    const Ks = ind.pKa.map((p) => 10 ** -p), w = [1]; for (let k = 0; k < Ks.length; k++) w.push(w[k] * Ks[k] / h);
    const sum = w.reduce((a, b) => a + b, 0);
    w.forEach((f, k) => { for (let c = 0; c < 3; c++) A[c] += ind.x * f / sum * ind.eps[k][c]; });
  }
  return A;
}

// równania do panelu „Reakcje” (klucz zdarzenia → zapis jonowy i cząsteczkowy)
export const EQUATIONS = {
  H2O2cat: { eq: '2 H₂O₂ → 2 H₂O + O₂↑', name: 'rozkład nadtlenku wodoru (MnO₂ albo katalaza z drożdży)', nameEn: 'decomposition of hydrogen peroxide (MnO₂ or yeast catalase)', dH: -98.2 },
  CaCO3: { eq: 'Ca²⁺ + CO₃²⁻ ⇄ CaCO₃↓', name: 'mętnienie wody wapiennej (z nadmiarem CO₂ osad znika: Ca(HCO₃)₂)', nameEn: 'limewater turns milky (with excess CO₂ it clears: Ca(HCO₃)₂)' },
  H2O2: { eq: '2 H₂O₂ → 2 H₂O + O₂↑', cat: 'I⁻', name: 'rozkład nadtlenku wodoru (katalizator: jodek)', nameEn: 'decomposition of hydrogen peroxide (iodide catalyst)', dH: -98.2 },
  Mg: { eq: 'Mg + 2 H⁺ → Mg²⁺ + H₂↑', name: 'magnez wypiera wodór z kwasu', nameEn: 'magnesium displaces hydrogen from the acid', dH: -467 },
  CO2: { eq: 'HCO₃⁻ + H⁺ → H₂O + CO₂↑', name: 'wodorowęglan z kwasem — wydziela się dwutlenek węgla', nameEn: 'bicarbonate with acid — carbon dioxide is released', dH: 12 },
  CuO: { eq: 'Cu(OH)₂ → CuO + H₂O', name: 'rozkład wodorotlenku miedzi(II) na gorąco', nameEn: 'copper(II) hydroxide decomposes when hot', dH: 9 },
  AgCl: { eq: 'Ag⁺ + Cl⁻ → AgCl↓', name: 'strącanie chlorku srebra', nameEn: 'precipitation of silver chloride' },
  AgI: { eq: 'Ag⁺ + I⁻ → AgI↓', name: 'strącanie jodku srebra', nameEn: 'precipitation of silver iodide' },
  PbI2: { eq: 'Pb²⁺ + 2 I⁻ ⇄ PbI₂↓', name: 'jodek ołowiu(II) — „złoty deszcz”', nameEn: 'lead(II) iodide — “golden rain”' },
  PbCl2: { eq: 'Pb²⁺ + 2 Cl⁻ ⇄ PbCl₂↓', name: 'strącanie chlorku ołowiu(II)', nameEn: 'precipitation of lead(II) chloride' },
  'Cu(OH)2': { eq: 'Cu²⁺ + 2 OH⁻ → Cu(OH)₂↓', name: 'strącanie wodorotlenku miedzi(II)', nameEn: 'precipitation of copper(II) hydroxide' },
  'Mg(OH)2': { eq: 'Mg²⁺ + 2 OH⁻ → Mg(OH)₂↓', name: 'strącanie wodorotlenku magnezu', nameEn: 'precipitation of magnesium hydroxide' },
  'Fe(OH)3': { eq: 'Fe³⁺ + 3 OH⁻ → Fe(OH)₃↓', name: 'strącanie wodorotlenku żelaza(III)', nameEn: 'precipitation of iron(III) hydroxide' },
  'Pb(OH)2': { eq: 'Pb²⁺ + 2 OH⁻ → Pb(OH)₂↓', name: 'strącanie wodorotlenku ołowiu(II)', nameEn: 'precipitation of lead(II) hydroxide' },
  Ag2O: { eq: '2 Ag⁺ + 2 OH⁻ → Ag₂O↓ + H₂O', name: 'strącanie tlenku srebra', nameEn: 'precipitation of silver oxide' },
};
EQUATIONS.sap = { eq: 'C₃H₅(OOCC₁₇H₃₃)₃ + 3 OH⁻ → C₃H₅(OH)₃ + 3 C₁₇H₃₃COO⁻', name: 'zmydlanie oleju (mydło i glicerol)', nameEn: 'saponification of oil (soap and glycerol)', dH: +(SAPONIFY.TG.dH / 1000).toFixed(1) };
EQUATIONS.IOX = { eq: 'H₂O₂ + 2 H⁺ + 3 I⁻ → I₃⁻ + 2 H₂O', name: 'utlenianie jodku w kwasie (Harcourt–Esson)', nameEn: 'iodide oxidised in acid (Harcourt–Esson)', dH: +(rxn('H2O2(aq) + 2 H+(aq) + 3 I-(aq) -> I3-(aq) + 2 H2O(l)').dH / 1000).toFixed(1) };
EQUATIONS['CuSO4·5H2Ocr'] = { eq: 'Cu²⁺ + SO₄²⁻ + 5 H₂O → CuSO₄·5H₂O↓', name: 'krystalizacja (rozpuszczalność z tablic)', nameEn: 'crystallisation (solubility from tables)', dH: +(-SOLIDS['CuSO4·5H2O'].dHdis / 1000).toFixed(1) };
EQUATIONS.KNO3cr = { eq: 'K⁺ + NO₃⁻ → KNO₃↓', name: 'krystalizacja (rozpuszczalność z tablic)', nameEn: 'crystallisation (solubility from tables)', dH: +(-SOLIDS.KNO3.dHdis / 1000).toFixed(1) };
EQUATIONS.CuSO4hyd = { eq: 'CuSO₄ + 5 H₂O → CuSO₄·5H₂O', name: 'hydratacja — biały proszek niebieszczeje', nameEn: 'hydration — white powder turns blue', dH: +(SOLIDS.CuSO4.hyd.dH / 1000).toFixed(1) };
EQUATIONS.CuSO4dehyd = { eq: 'CuSO₄·5H₂O → CuSO₄ + 5 H₂O↑', name: 'prażenie — utrata wody krystalizacyjnej', nameEn: 'roasting — loss of water of crystallisation', dH: +(rxn(DECOMP['CuSO4·5H2O'].rx).dH / 1000).toFixed(1) };
EQUATIONS.H2SO4dil = { eq: 'H₂SO₄ → 2 H⁺ + SO₄²⁻', name: 'rozcieńczanie kwasu siarkowego — silnie grzeje', nameEn: 'diluting sulfuric acid — strongly exothermic' };
EQUATIONS.sugarDehyd = { eq: 'C₁₂H₂₂O₁₁ → 12 C + 11 H₂O', cat: 'H₂SO₄', name: 'odwodnienie cukru stężonym kwasem siarkowym (karmel, potem węgiel)', nameEn: 'sugar dehydrated by concentrated sulfuric acid (caramel, then carbon)' };
EQUATIONS.Cox = { eq: 'C + 2 H₂SO₄ → CO₂↑ + 2 SO₂↑ + 2 H₂O', name: 'gorący węgiel utleniany kwasem — gazy pompują masę', nameEn: 'hot carbon oxidised by the acid — gases puff up the mass' };
EQUATIONS.NaHCO3dec = { eq: '2 NaHCO₃ → Na₂CO₃ + H₂O + CO₂↑', name: 'rozkład termiczny sody oczyszczonej', nameEn: 'thermal decomposition of baking soda' };
// ΔH w panelu — z bazy substancji (kJ na mol substancji z pierwszej pozycji klucza)
{ const DB = { H2O2cat: ['H2O2(aq) -> H2O(l) + 0.5 O2(g)'], H2O2: ['H2O2(aq) -> H2O(l) + 0.5 O2(g)'], Mg: ['Mg(s) + 2 H+(aq) -> Mg2+(aq) + H2(g)'], CO2: ['HCO3-(aq) + H+(aq) -> CO2(g) + H2O(l)'], CuO: ['Cu(OH)2(s) -> CuO(s) + H2O(l)'], NaHCO3dec: ['NaHCO3(s) -> 0.5 Na2CO3(s) + 0.5 H2O(g) + 0.5 CO2(g)'], H2SO4dil: ['H2SO4(l) -> 2 H+(aq) + SO42-(aq)'], sugarDehyd: ['C12H22O11(s) -> 12 C(s) + 11 H2O(l)'], Cox: ['C(s) + 2 H2SO4(l) -> CO2(g) + 2 SO2(g) + 2 H2O(l)'] };
  for (const k in DB) EQUATIONS[k].dH = +(rxn(DB[k][0]).dH / 1000).toFixed(1);
  for (const k in SOLIDS) if (SOLIDS[k].dHdis && EQUATIONS[k]) EQUATIONS[k].dH = +(-SOLIDS[k].dHdis / 1000).toFixed(1); }
export const NEUTRAL = { eq: 'H⁺ + OH⁻ → H₂O', name: 'zobojętnianie', nameEn: 'neutralisation', dH: +(rxn('H+(aq) + OH-(aq) -> H2O(l)').dH / 1000).toFixed(1) };
void SUBST;
export const FESCN = { eq: 'Fe³⁺ + SCN⁻ ⇄ [Fe(SCN)]²⁺', name: 'krwistoczerwony kompleks żelaza(III)', nameEn: 'blood-red iron(III) complex' };
// objętość gazu (m³) z moli w temperaturze T (°C) pod ciśnieniem 1 atm
export const gasVolume = (mol, T = ENV.T) => mol * RG * (T + 273.15) / (P0 * ENV.P);   // objętość przy ciśnieniu pracowni
