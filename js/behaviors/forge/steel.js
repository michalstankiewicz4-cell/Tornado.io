// ForgeKit — stal z tablicy pierwiastków: przemiany, płynięcie na gorąco, hartowanie, odpuszczanie, ciepło, tlenki.
// Bez Three.js i bez DOM (testy w node). Liczby i wzory z literatury; to, co jest założeniem, opisane przy funkcji
// i w docs/labs/forge.md → „Założenia”.
//
// Skład: { C, Mn, Si, Ni, Cr, Mo, V } w % masy, reszta żelazo. Pierwiastki spoza ALLOY nie wchodzą do wzorów.
//   critical(comp)  → { Ac1, Ac3, Acm, upper, Ms, solidus, burn, weld: [lo, hi], Vc90, Td, hyper }
//   flowStress(C, T, eps, rate) → MPa (Shida 1969, stal węglowa)
//   cpSteel(T), kSteel(T)        → J/(kg·K), W/(m·K) (EN 1993-1-2, stal węglowa)
//   martensiteShare(rate, comp)  → udział austenitu, który przy chłodzeniu z szybkością rate (K/s przy 700 °C) staje się
//                                  martenzytem (reszta — perlit)
//   kmFraction(Ms, T)            → Koistinen–Marburger
//   hrcMartensite(C), hvPearlite(comp, rate), hv2hrc, hrc2hv
//   temperDrop(C, Tc, hours)     → spadek twardości martenzytu po odpuszczaniu (Hollomon–Jaffe + krzywa 1084)
//   hjParam(C, Tc, hours), hjHours(C, Tc, P)
//   kpScale(T)                   → stała paraboliczna utleniania żelaza (g²·cm⁻⁴·s⁻¹)
//   STEELS — gatunki; ALLOY, LIMITS, ELEMENT_Z
export const ALLOY = ['C', 'Mn', 'Si', 'Ni', 'Cr', 'Mo', 'V'];
export const ELEMENT_Z = { Fe: 26, C: 6, Mn: 25, Si: 14, Ni: 28, Cr: 24, Mo: 42, V: 23 };
// zakresy, w których wzory były dopasowane (Andrews, van Bohemen, Ueno–Itoh, Shida: stale węglowe i niskostopowe)
export const LIMITS = { C: [0, 1.5], Mn: [0, 2], Si: [0, 2], Ni: [0, 5], Cr: [0, 3], Mo: [0, 1], V: [0, 0.5] };
export const RHO = 7850;   // kg/m³
export const RG = 8.314;

// Gatunki (typowe wartości ze środka norm; 15N20 — Uddeholm UHB 15N20, w damaście warstwa jasna przez nikiel)
export const STEELS = {
  '1084': { name: '1084', comp: { C: 0.84, Mn: 0.75, Si: 0.2 }, note: ['stal węglowa eutektoidalna — ciemna warstwa damastu', 'eutectoid carbon steel — the dark layer of damascus'] },
  '15N20': { name: '15N20', comp: { C: 0.75, Mn: 0.4, Si: 0.3, Ni: 2.0 }, note: ['stal z 2 % niklu — jasna warstwa damastu', '2 % nickel steel — the bright layer of damascus'] },
  '1095': { name: '1095', comp: { C: 0.95, Mn: 0.4, Si: 0.2 }, note: ['stal węglowa nadeutektoidalna', 'hypereutectoid carbon steel'] },
  '1075': { name: '1075', comp: { C: 0.75, Mn: 0.55, Si: 0.2 }, note: ['stal węglowa', 'carbon steel'] },
  '80CrV2': { name: '80CrV2', comp: { C: 0.8, Mn: 0.4, Si: 0.25, Cr: 0.5, V: 0.2 }, note: ['stal narzędziowa z chromem i wanadem', 'tool steel with chromium and vanadium'] },
  '52100': { name: '52100', comp: { C: 1.0, Mn: 0.35, Si: 0.25, Cr: 1.5 }, note: ['stal łożyskowa', 'bearing steel'] },
  '1018': { name: '1018', comp: { C: 0.18, Mn: 0.75, Si: 0.2 }, note: ['stal miękka — nie hartuje się', 'mild steel — does not harden'] },
};
export const fullComp = (c = {}) => Object.fromEntries(ALLOY.map((k) => [k, Math.min(LIMITS[k][1], Math.max(0, +c[k] || 0))]));
export const iron = (c) => 100 - ALLOY.reduce((s, k) => s + (c[k] || 0), 0);

// ---------------- przemiany ----------------
// Ac1, Ac3 — Andrews 1965 (J. Iron Steel Inst. 203, 721): Ac1 = 723 − 10,7 Mn − 16,9 Ni + 29,1 Si + 16,9 Cr;
//   Ac3 = 910 − 203 √C − 15,2 Ni + 44,7 Si + 104 V + 31,5 Mo (stale do ok. 0,6 % C).
// Stale nadeutektoidalne (C > 0,77 %): górna temperatura to Acm — linia ES układu Fe–Fe₃C od 727 °C przy 0,77 % C
//   do 1147 °C przy 2,11 % C (odcinek prosty).
// Ms — van Bohemen 2012 (Mater. Sci. Technol. 28, 487): 565 − 600(1 − e^(−0,96 C)) − 31 Mn − 13 Si − 18 Ni − 10 Cr − 12 Mo
//   (wzór wykładniczy działa też dla stali wysokowęglowych — liniowy Andrewsa zaniża Ms 1084 o ok. 50 °C).
// Solidus — linia austenitu w układzie Fe–Fe₃C: 1495 °C przy 0,17 % C, 1147 °C przy 2,11 % C (prosta), niżej 0,17 % C —
//   perytektyka (1495 °C).
// Przepalenie (iskry, topienie granic ziaren) — 50 °C pod solidusem; okno zgrzewania — od 250 do 50 °C pod solidusem.
//   Założenie dopasowane do praktyki kowalskiej: stal miękka zgrzewa się w ok. 1250–1300 °C, wysokowęglowa
//   w ok. 1100–1150 °C („im więcej węgla, tym niżej”).
// Vc90 — Ueno, Itoh 1988 (Tetsu-to-Hagane 74, 1073): log Vc90 = 3,69 − 0,75 β, β = 2,7 C + 0,4 Si + Mn + 0,45 Ni + 0,8 Cr + Mo
//   (°C/s, 90 % martenzytu; stal bez boru). Sprawdzenie: Fe–0,8 C bez Mn → 102 °C/s (Callister: 140), 4340 → 10 °C/s (8,3).
// Td — granica obszarów we wzorze Shidy.
export function critical(c0) {
  const c = fullComp(c0), C = c.C;
  const Ac1 = 723 - 10.7 * c.Mn - 16.9 * c.Ni + 29.1 * c.Si + 16.9 * c.Cr;
  const Ac3 = 910 - 203 * Math.sqrt(Math.min(C, 0.77)) - 15.2 * c.Ni + 44.7 * c.Si + 104 * c.V + 31.5 * c.Mo;
  const hyper = C > 0.77, Acm = hyper ? 727 + (C - 0.77) * (1147 - 727) / (2.11 - 0.77) + (Ac1 - 723) : null;
  const upper = hyper ? Acm : Math.max(Ac1 + 1, Ac3);
  const Ms = 565 - 600 * (1 - Math.exp(-0.96 * C)) - 31 * c.Mn - 13 * c.Si - 18 * c.Ni - 10 * c.Cr - 12 * c.Mo;
  const solidus = C <= 0.17 ? 1495 : 1495 - (C - 0.17) * (1495 - 1147) / (2.11 - 0.17);
  const beta = 2.7 * C + 0.4 * c.Si + c.Mn + 0.45 * c.Ni + 0.8 * c.Cr + c.Mo;
  const Vc90 = 10 ** (3.69 - 0.75 * beta);
  const Td = 0.95 * (C + 0.41) / (C + 0.32) * 1000 - 273;
  return { Ac1, Ac3, Acm, upper, hyper, Ms, Mf: Ms - 215, solidus, burn: solidus - 50, weld: [solidus - 250, solidus - 50], Vc90, Td, beta };
}
// Austenit w równowadze przy nagrzewaniu (ułamek osnowy): 0 poniżej Ac1, rośnie do 1 w Ac3 (nadeutektoidalne: osnowa cała
// w austenicie tuż nad Ac1, nadmiar cementytu rozpuszcza się do Acm — dla twardości liczy się osnowa).
export function austeniteEq(cr, T) {
  if (T <= cr.Ac1) return 0;
  const top = cr.hyper ? cr.Ac1 + 15 : cr.upper;
  return Math.min(1, (T - cr.Ac1) / Math.max(1, top - cr.Ac1));
}

// ---------------- płynięcie na gorąco (Shida 1969, za Pietrzykiem i Lenardem) ----------------
// σ = 9,81·σf·f(ε)·(ε̇/10)^m MPa, T' = (T + 273)/1000, Td' = 0,95 (C + 0,41)/(C + 0,32)
//   T' ≥ Td': σf = 0,28 exp(5/T' − 0,01/(C + 0,05)),  m = (−0,019 C + 0,126) T' + (0,076 C − 0,05)
//   T' < Td': σf = 0,28 g exp(5/Td' − 0,01/(C + 0,05)), g = 30 (C + 0,9)(T' − 0,95 (C + 0,49)/(C + 0,42))² + (C + 0,06)/(C + 0,09),
//             m = (0,081 C − 0,154) T' − 0,019 C + 0,207 + 0,027/(C + 0,32)
//   f(ε) = 1,3 (ε/0,2)^n − 0,3 (ε/0,2), n = 0,41 − 0,07 C
// Wzór jest dla stali węglowych w ok. 700–1200 °C; poniżej 650 °C liczymy jak dla 650 °C (kucie na zimno opisuje
// osobno ostrzeżenie — tam stal pęka, zanim popłynie).
export function flowStress(C, T, eps = 0.2, rate = 10) {
  const Tp = (Math.max(650, Math.min(1300, T)) + 273) / 1000, Td = 0.95 * (C + 0.41) / (C + 0.32);
  let sf, m;
  if (Tp >= Td) { sf = 0.28 * Math.exp(5 / Tp - 0.01 / (C + 0.05)); m = (-0.019 * C + 0.126) * Tp + (0.076 * C - 0.05); }
  else {
    const g = 30 * (C + 0.9) * (Tp - 0.95 * (C + 0.49) / (C + 0.42)) ** 2 + (C + 0.06) / (C + 0.09);
    sf = 0.28 * g * Math.exp(5 / Td - 0.01 / (C + 0.05)); m = (0.081 * C - 0.154) * Tp - 0.019 * C + 0.207 + 0.027 / (C + 0.32);
  }
  const n = 0.41 - 0.07 * C, e = Math.max(0.02, eps) / 0.2, f = 1.3 * e ** n - 0.3 * e;
  return 9.81 * sf * Math.max(0.3, f) * Math.max(1e-3, rate / 10) ** m;
}
// średnie naprężenie w czasie jednego uderzenia (odkształcenie od ε0 do ε0 + dε): całka f(ε) liczona kilkoma punktami
export function meanFlow(C, T, eps0, deps, rate) { let s = 0; for (let i = 0; i < 4; i++) s += flowStress(C, T, eps0 + deps * (i + 0.5) / 4, rate); return s / 4; }

// ---------------- ciepło (EN 1993-1-2, 3.4.1.2 i 3.4.1.3 — stal węglowa) ----------------
export function cpSteel(T) {
  if (T < 600) return 425 + 0.773 * T - 1.69e-3 * T * T + 2.22e-6 * T ** 3;
  if (T < 735) return 666 + 13002 / (738 - T);
  if (T < 900) return 545 + 17820 / (T - 731);
  return 650;
}
export const kSteel = (T) => (T < 800 ? 54 - 3.33e-2 * Math.max(0, T) : 27.3);
export const EMISSIVITY = 0.7;   // EN 1993-1-2: powierzchnia stali węglowej
export const SIGMA = 5.670374e-8;

// ---------------- hartowanie ----------------
// Udział martenzytu w funkcji szybkości chłodzenia: przy Vc90 — 90 %, przy Vc90/3 — 10 % (krzywa logistyczna w log v).
// Ueno–Itoh dają tylko Vc90; szerokość przejścia z wykresu CTPc stali eutektoidalnej (Callister: sam martenzyt od
// 140 °C/s, sam perlit poniżej 35 °C/s — stosunek 4) — przyjęte: od 10 do 90 % martenzytu w stosunku szybkości 3.
export function martensiteShare(rate, cr) {
  if (!(rate > 0)) return 0;
  const w = Math.log10(3), s = 2 * Math.log(9) / w, x = Math.log10(rate) - (Math.log10(cr.Vc90) - w / 2);
  return 1 / (1 + Math.exp(-s * x));
}
// Koistinen–Marburger 1959: udział austenitu przemienionego w martenzyt po ochłodzeniu do T poniżej Ms
export const kmFraction = (Ms, T) => (T >= Ms ? 0 : 1 - Math.exp(-0.011 * (Ms - T)));
// Twardość martenzytu po hartowaniu (HRC): 20 + 60 √C (wzór używany przy obliczeniach odpuszczania, Canale i in. 2008),
// z górnym pułapem 66 HRC — powyżej ok. 0,6 % C twardość już nie rośnie (więcej austenitu szczątkowego); 1084 po
// hartowaniu ma ok. 65–66 HRC.
export const hrcMartensite = (C) => Math.min(20 + 60 * Math.sqrt(Math.max(0, C)), 66);
// Twardość ferrytu z perlitem (Maynier i in. 1978), v — szybkość chłodzenia przy 700 °C w K/h:
//   HV = 42 + 223 C + 53 Si + 30 Mn + 12,6 Ni + 7 Cr + 19 Mo + (10 − 19 Si + 4 Ni + 8 Cr + 130 V) log v
export function hvPearlite(c0, rate) {
  const c = fullComp(c0), lv = Math.log10(Math.max(1, rate * 3600));
  return 42 + 223 * c.C + 53 * c.Si + 30 * c.Mn + 12.6 * c.Ni + 7 * c.Cr + 19 * c.Mo + (10 - 19 * c.Si + 4 * c.Ni + 8 * c.Cr + 130 * c.V) * lv;
}
export const HV_AUSTENITE = 220;   // austenit szczątkowy — miękki (szacunek)
// HV ↔ HRC (ASTM E140, stal): punkty tablicy, między nimi liniowo
const HV_HRC = [[237, 20], [246, 22], [258, 24], [272, 26], [286, 28], [302, 30], [318, 32], [336, 34], [354, 36], [372, 38], [392, 40], [412, 42], [434, 44], [458, 46], [484, 48],
  [513, 50], [544, 52], [577, 54], [613, 56], [653, 58], [697, 60], [746, 62], [800, 64], [865, 66], [940, 68]];
export function hv2hrc(hv) {
  if (hv <= HV_HRC[0][0]) return null;   // poniżej 20 HRC skala C nie ma sensu
  for (let i = 1; i < HV_HRC.length; i++) if (hv <= HV_HRC[i][0]) { const [a, x] = HV_HRC[i - 1], [b, y] = HV_HRC[i]; return x + (y - x) * (hv - a) / (b - a); }
  return 68;
}
export function hrc2hv(hrc) {
  if (hrc <= 20) return 237 - (20 - hrc) * 5;
  for (let i = 1; i < HV_HRC.length; i++) if (hrc <= HV_HRC[i][1]) { const [a, x] = HV_HRC[i - 1], [b, y] = HV_HRC[i]; return a + (b - a) * (hrc - x) / (y - x); }
  return 940;
}

// ---------------- odpuszczanie ----------------
// Hollomon–Jaffe 1945: P = T_K (C_HJ + log10 t_h). C_HJ zależy od węgla (TWI): 19,5 dla 0,15–0,45 % C, 15 dla 0,9–1,2 % C,
// liniowo między. Równoważna temperatura odpuszczania 1 h: T1 = P / C_HJ.
// Spadek twardości martenzytu po 1 h w T1 — krzywa dla 1084 (K. Cashen: 66 HRC po hartowaniu; 149 °C → 65, 177 → 63,5,
// 204 → 60,5, 232 → 57,5, 260 → 55,5, 288 → 53,5, 316 → 52,5, 343 → 50) i dalej przybliżone punkty dla stali eutektoidalnej
// (427 °C → 45, 538 → 38, 649 → 29). Spadek przenoszony na inne stale jako ta sama liczba HRC (założenie: przy tej samej
// temperaturze strata twardości jest prawie stała, mniej zależy od twardości wyjściowej).
export const cHJ = (C) => (C <= 0.45 ? 19.5 : C >= 0.9 ? 15 : 19.5 - (C - 0.45) * 4.5 / 0.45);
export const hjParam = (C, Tc, hours) => (Tc + 273.15) * (cHJ(C) + Math.log10(Math.max(1e-6, hours)));
export const hjHours = (C, Tc, P) => 10 ** (P / (Tc + 273.15) - cHJ(C));
const TEMPER_1084 = [[20, 66], [100, 66], [149, 65], [177, 63.5], [204, 60.5], [232, 57.5], [260, 55.5], [288, 53.5], [316, 52.5], [343, 50], [427, 45], [538, 38], [649, 29], [700, 24]];
export function temperDropP(C, P) {
  if (!(P > 0)) return 0;
  const T1 = P / cHJ(C) - 273.15, t = TEMPER_1084;
  if (T1 <= t[0][0]) return 0;
  for (let i = 1; i < t.length; i++) if (T1 <= t[i][0]) { const [a, x] = t[i - 1], [b, y] = t[i]; return 66 - (x + (y - x) * (T1 - a) / (b - a)); }
  return 66 - 24;
}
export const temperDrop = (C, Tc, hours) => temperDropP(C, hjParam(C, Tc, hours));

// ---------------- zgorzelina ----------------
// Utlenianie żelaza w powietrzu (warstwa FeO + Fe₃O₄ + Fe₂O₃) — prawo paraboliczne (Δm)² = kp t, Δm — przyrost tlenu
// na jednostkę pola. kp = 6,1 exp(−169 kJ·mol⁻¹/RT) g²·cm⁻⁴·s⁻¹ (Païdassi, 700–1250 °C, wartość jak cytowana w literaturze
// o utlenianiu żelaza). Poniżej ok. 570 °C wustyt nie powstaje, utlenianie jest dużo wolniejsze — tam zgorzeliny nie
// przybywa (barwy nalotowe liczy osobny model cienkiej warstwy).
export const kpScale = (T) => (T < 570 ? 0 : 6.1 * Math.exp(-169000 / (RG * (T + 273.15))));
// tlen [g/cm²] → grubość zgorzeliny [m] (FeO, 5,7 g/cm³) i ubytek stali [m]
export const scaleThick = (mO) => mO * (71.85 / 16) / 5.7 / 100;
export const steelLoss = (mO) => mO * (55.85 / 16) / 7.85 / 100;

// ---------------- barwy nalotowe (cienka warstwa tlenku) ----------------
// Barwę liczy optyka cienkiej warstwy (js/render/forge/optics.js: tlenek n ≈ 2,6 na żelazie) — tu tylko grubość.
// Grubość w funkcji temperatury i czasu: d = d1(T)·(t/600 s)^(1/4) — wzrost wolniejszy niż paraboliczny (dla cienkich
// warstw wykładnik jest duży, NIST: Vernon i in.), d1(T) — grubość po 10 min. Punkty d1 dobrane tak, żeby optyka dała
// kolejność barw z tablic kowalskich (200 °C — jasnosłomkowa, 220 — słomkowa, 240 — brązowa, 270 — purpurowa,
// 290 — ciemnoniebieska, 320 — jasnoniebieska, 360 — szara): dopasowanie do tablicy, nie do pomiaru grubości.
const FILM_D1 = [[150, 0], [200, 15], [220, 20], [240, 28], [270, 34], [290, 40], [320, 55], [360, 75], [400, 95], [450, 120]];
export function filmD1(Tc) {
  const t = FILM_D1; if (Tc <= t[0][0]) return 0; if (Tc >= t[t.length - 1][0]) return t[t.length - 1][1];
  for (let i = 1; i < t.length; i++) if (Tc <= t[i][0]) { const [a, x] = t[i - 1], [b, y] = t[i]; return x + (y - x) * (Tc - a) / (b - a); }
  return 0;
}
export function filmGrowth(d, Tc, dt) {
  const d1 = filmD1(Tc); if (d1 <= d || d1 <= 0) return d;
  const teq = 600 * (d / d1) ** 4;   // czas, po którym w tej temperaturze byłaby obecna grubość
  return d1 * ((teq + dt) / 600) ** 0.25;
}
