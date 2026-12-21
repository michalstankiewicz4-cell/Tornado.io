// Zamknięte terrarium w słoiku — symulacja (bez Three.js, testy w node). Właściciel, 2026-12-21: wybierasz zawartość,
// generuje się wnętrze, obieg wody, tlen i CO₂, życie w czasie, trochę wody.
//
// Przedziały: powietrze w słoiku (para wodna, O₂, CO₂), ziemia (woda, węgiel łatwo rozkładalny, ciepło), woda w drenażu
// (żwir pod ziemią), skropliny na szkle (pasy ścianki od góry do dołu, spód zakrętki), rośliny (sucha masa), opadłe
// liście, pleśń, skoczogonki, równonogi. Jednostki SI (kg, m, s, mol, °C). Wszystkie liczby ze źródeł albo jawne
// założenia — opis i źródła: docs/labs/terrarium.md.
//
// Para wodna: powietrze w słoiku ma pojemność kilkunastu miligramów pary, a wymiana z powierzchniami trwa sekundy, więc
// gęstość pary liczona jest jako stan quasi-ustalony: taka, przy której strumienie ze wszystkich powierzchni się
// równoważą (ziemia i liście parują, chłodniejsze szkło zbiera rosę). Wymiana masy z analogii Chiltona–Colburna
// (h_m = h / (ρ·c_p·Le^(2/3))), prężność nasycenia — wzór Magnusa (Alduchov, Eskridge 1996).

export const RG = 8.314, P0 = 101325, LV = 2.45e6, MW = 0.018015;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// prężność pary nasyconej [Pa] i gęstość pary nasyconej [kg/m³]
export const esat = (T) => 610.94 * Math.exp(17.625 * T / (T + 243.04));
export const rhoSat = (T) => esat(T) * MW / (RG * (T + 273.15));
export const dewPoint = (rho, T) => { const e = rho * RG * (T + 273.15) / MW, a = Math.log(Math.max(1e-6, e) / 610.94); return 243.04 * a / (17.625 - a); };

// słoiki (wnętrze): promień i wysokość części walcowej, szyjka (promień, wysokość), grubość szkła
export const JARS = {
  jar05: { name: ['Słoik 0,5 l', '0.5 l jar'], R: 0.04, H: 0.1, Rn: 0.033, Hn: 0.015, t: 0.003 },
  jar1: { name: ['Słoik 1 l', '1 l jar'], R: 0.05, H: 0.13, Rn: 0.04, Hn: 0.018, t: 0.003 },
  jar3: { name: ['Słoik 3 l', '3 l jar'], R: 0.075, H: 0.17, Rn: 0.05, Hn: 0.02, t: 0.0035 },
};
// podłoża: gęstość nasypowa [kg/m³], porowatość, pojemność polowa i punkt więdnięcia (v/v), oddychanie na starcie
// [kg C / kg suchej masy / doba] w 20 °C. Mieszanka torf + kokos: 46 mg C/kg/dobę (Grunert i in. 2016, PMC4835575:
// torf irlandzki 16, torf darniowy 25, włókno kokosowe 83, mieszanka 46).
export const SOILS = {
  peat: { name: ['Torf z kokosem', 'Peat with coir'], rhoB: 150, por: 0.85, fc: 0.55, wp: 0.15, r0: 46e-6, pH: 5.8, color: [0.16, 0.11, 0.07] },
  coir: { name: ['Włókno kokosowe', 'Coir'], rhoB: 90, por: 0.9, fc: 0.6, wp: 0.12, r0: 83e-6, pH: 6.0, color: [0.27, 0.17, 0.1] },
  garden: { name: ['Ziemia ogrodowa', 'Garden soil'], rhoB: 1100, por: 0.5, fc: 0.35, wp: 0.12, r0: 20e-6, pH: 6.5, color: [0.2, 0.15, 0.1] },
};
// Rośliny. Fotosynteza liścia: A = Amax·I/(I + Ik)·fCO₂·fT − Rd (µmol CO₂/m²/s), Amax przy 400 ppm. Rośliny cienia:
// Amax 0,6–5,2 µmol/m²/s, punkt kompensacji świetlnej 4–6,5 µmol/m²/s (Zotz i Winter, epifity cienia; Plant Biol. 2001).
// Mech: na masę — fotosynteza netto 0,25–2,65 mg CO₂/g/h, oddychanie 0,24–0,57 mg CO₂/g/h w 15 °C (Skre i Oechel 1981),
// kompensacja świetlna mchów 3–20 µmol/m²/s. LMA, udział liści, czas życia liścia, utrzymanie — założenia (docs).
export const PLANTS = {
  moss: { name: ['Mech poduszkowy', 'Cushion moss'], latin: 'Leucobryum glaucum', moss: true, Pm: 1.5, Rm: 0.25, Ik: 40, areaMass: 0.25, life: 730, B0: 0, cover0: 0.5 },
  fern: { name: ['Paproć (zanokcica)', 'Fern (spleenwort)'], latin: 'Asplenium', Amax: 2.5, Ik: 60, Rd: 0.25, LMA: 0.035, fLeaf: 0.5, life: 365, B0: 1.0e-3, maint: 0.006, crown: 0.045 },
  fittonia: { name: ['Fitonia', 'Fittonia'], latin: 'Fittonia albivenis', Amax: 3.0, Ik: 80, Rd: 0.3, LMA: 0.025, fLeaf: 0.6, life: 180, B0: 0.6e-3, maint: 0.008, crown: 0.04 },
};
// CO₂: punkt kompensacji C₃ ok. 50 ppm przy 21 % O₂ (Tolbert i in. 1995); półnasycenie Kc ponad punkt — założenie
// korona rośliny: promień r = crown·(B / 1 g)^(1/3) (założenie, allometria), pod koroną cień liści (Beer, k = 0,7)
export const crownR = (p) => (PLANTS[p.kind].crown || 0) * Math.cbrt(Math.max(0, p.B) / 1e-3);
const GAMMA = 50e-6, KC = 400e-6, Q10 = 2, YG = 0.75, CDRY = 12 / 0.45;   // CDRY: g suchej masy na mol C (45 % węgla)
const CO2_FIX = (C) => Math.max(0, C - GAMMA) / (C - GAMMA + KC) / ((400e-6 - GAMMA) / (400e-6 - GAMMA + KC));
// tlen: oddychanie tlenowe (ziemia, rozkład liści, pleśń, zwierzęta, ciemne oddychanie roślin) ograniczone czynnikiem
// Michaelisa–Menten jak w modelu DAMM (Davidson i in. 2012): O₂ / (O₂ + K), unormowane do 1 przy 20,95 %; K = 2 % O₂
// w powietrzu słoika (założenie — wartości do zacytowania nie znalazłem). Bez tlenu rozkład beztlenowy (fermentacja,
// metan) nie jest liczony.
export const KO2 = 0.02;
export const fO2 = (x) => (Math.max(0, x) / (Math.max(0, x) + KO2)) / (0.2095 / (0.2095 + KO2));
const fTph = (T) => Math.exp(-(((T - 22) / 12) ** 2));   // optimum ok. 22 °C (założenie)
const q10 = (T, ref = 20) => Q10 ** ((T - ref) / 10);
// skropliny: kropla zjeżdża po pionowym szkle, gdy m·g > w·γ·(cos θr − cos θa) (Furmidge 1962); θa 40°, θr 15° (szkło,
// założenie) — promień krytyczny ok. 2,7 mm; pokrycie kropel ok. 55 % (kondensacja kroplowa, Beysens) → masa na m², przy
// której krople spływają
const THA = 40 * Math.PI / 180, THR = 15 * Math.PI / 180, GAM = 0.072, COVER = 0.55;
const fCap = (th) => (2 - 3 * Math.cos(th) + Math.cos(th) ** 3) / Math.sin(th) ** 3;
const TH = (THA + THR) / 2, FTH = fCap(TH);
export const R_SLIDE = Math.sqrt(6 * GAM * (Math.cos(THR) - Math.cos(THA)) / (Math.PI * 1000 * 9.81 * FTH));
export const HOLD = COVER * 1000 * FTH * R_SLIDE / 3;   // kg/m²
export const dropRadius = (mA) => 3 * mA / (COVER * 1000 * FTH);   // średni promień kropli [m] przy masie mA [kg/m²]

// Zwierzęta (właściciel, 2026-12-22: „dżdżownica i ślimak”, para — bez rozmnażania). Osobniki z bilansem: jedzenie →
// przyswojenie → oddychanie → wzrost albo głód. Liczby i źródła: docs/labs/terrarium.md → „Dżdżownice i ślimaki”.
// Dżdżownica kompostowa Eisenia fetida: dojrzała 0,29–0,40 g, 78–88 % wody; oddychanie ok. 120 µl O₂/g/h w 15 °C
// (dżdżownice ogólnie — Šustr, Pižl 2009), w 20–25 °C plateau (Physiol. Zool. 1979); zjada 50–100 % masy ciała na dobę
// (UC ANR, przyjęto 50 % mokrej masy pokarmu, pokarm 20 % suchej masy — założenie), trawi ok. 40 % (Jager i in. 2003);
// pH < 5 — giną w tydzień, optimum ok. 7; wilgotność podłoża 70–85 % najlepsza; 18–25 °C najlepiej (Hartenstein 1982);
// CO₂: LC50 17,8 % (14 dni) i 26,4 % (7 dni) (Zhao i in.).
export const WORM = { adult: 0.35e-3, mature: 0.28e-3, max: 0.6e-3, water: 0.83, q15: 120, eat: 0.5 * 0.2, AE: 0.4, pHlow: 5, pHopt: 7 };
// Wstężyk gajowy Cepaea nemoralis: muszla 18–25 mm, sucha muszla 0,43–0,72 g; je 59,5 mg pokarmu na 1 g suchej tkanki
// na dobę (Richardson 1975 → ADW), przyswaja 30–44 % martwych liści i 71–73 % świeżych (Richardson 1975); w diecie głównie
// martwe szczątki, ok. 9 % świeżych roślin; żeruje nocą; metabolizm podstawowy 0,134 cm³ O₂/g/h (0,014–0,251; ADW).
export const SNAIL = { tissue: 1.5e-3, water: 0.8, qAct: 0.134, qRest: 0.067, qDorm: 0.014, eat: 0.0595, AE: 0.37, AEgreen: 0.72, green: 0.09, speed: 0.00826 / 86400 };
const SNAIL_MORPHS = { colour: [['yellow', 0.6], ['pink', 0.3], ['brown', 0.1]], bands: [['00300', 0.39], ['12345', 0.31], ['00000', 0.2], ['00345', 0.05], ['10345', 0.05]] };
const pickW = (list, r) => { let a = r * list.reduce((s, x) => s + x[1], 0); for (const [v, w] of list) { a -= w; if (a <= 0) return v; } return list[0][0]; };
// masa kropli, która spływa (kropla o promieniu krytycznym — wzór z dropRadius)
export const SLIDE_MASS = () => 1000 * Math.PI * R_SLIDE ** 3 * FTH / 3;

const HI = 3, HO = 9, LE23 = 0.9, HM = HI / (1.2 * 1005 * LE23);   // W/(m²K), wymiana masy [m/s]

function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// o: { jar, soil, drain (m), charcoal (m), soilH (m), water (kg — wlana do drenażu), wet (0–1 pojemności polowej),
//      plants: { moss: pokrycie 0–1, fern: liczba, fittonia: liczba }, springtails, isopods, lid: 'sealed'|'closed'|'open',
//      separator (true — siatka między drenażem a ziemią), light: { kind: 'north'|'south'|'lamp', ppfd, hours },
//      Tday, Tnight, co2 (ppm w pokoju), seed }
export function createTerrarium(o = {}) {
  const J = JARS[o.jar] || JARS.jar1, S = SOILS[o.soil] || SOILS.peat, rnd = rng(o.seed ?? 1);
  const A0 = Math.PI * J.R * J.R, drain = clamp(o.drain ?? 0.025, 0, J.H * 0.3), char = clamp(o.charcoal ?? 0.005, 0, 0.02), soilH = clamp(o.soilH ?? 0.04, 0.01, J.H * 0.5);
  const Vjar = A0 * J.H + Math.PI * J.Rn * J.Rn * J.Hn, Vdrain = A0 * drain, Vsoil = A0 * soilH;
  const T = {
    o, J, S, t: 8 * 3600, A0, drain, char, soilH, Vjar, Vdrain, Vsoil,
    Msoil: S.rhoB * Vsoil,
    Wpool: clamp(o.water ?? 0.03, 0, Vdrain * 0.4 * 1000 + Vsoil * S.por * 1000),
    Wsoil: S.fc * clamp(o.wet ?? 0.8, 0, 1.4) * Vsoil * 1000,
    Clab: 0, CstabOut: 0, Cleak: 0, Wleak: 0,
    Ts: (o.Tday ?? 22), Tg: (o.Tday ?? 22), Tlid: (o.Tday ?? 22), Troom: o.Tday ?? 22,
    nb: 8, film: new Float64Array(8), lidFilm: 0, slid: 0,
    rhoV: 0, nCO2: 0, nO2: 0, nAir: 0,
    plants: [], litter: 0, mold: 1e-7, springtails: o.springtails ?? 20, isopods: o.isopods ?? 0,
    flux: {}, hist: [], dead: [], slideB: new Float64Array(8), worms: [], snails: [],
  };
  // drenaż: woda ponad pojemność porów żwiru wsiąka w ziemię
  const poolMax = Vdrain * 0.4 * 1000; if (T.Wpool > poolMax) { T.Wsoil += T.Wpool - poolMax; T.Wpool = poolMax; }
  // węgiel łatwo rozkładalny: oddychanie na starcie r0 = r_stab + k·C_lab, k = 0,02 /dobę (założenie: okres półtrwania
  // ok. 35 dni), r_stab = 5 mg C/kg/dobę (powolny rozkład torfu — założenie)
  T.kLab = 0.02 / 86400; T.rStab = Math.min(S.r0, 5e-6) / 86400; T.Clab = (S.r0 / 86400 - T.rStab) * T.Msoil / T.kLab;
  // powietrze: objętość słoika bez warstw i roślin
  T.Vair = Math.max(1e-5, Vjar - Vdrain - A0 * char - Vsoil * (1 - S.por * 0.3));
  T.nAir = P0 * T.Vair / (RG * (T.Ts + 273.15)); T.nCO2 = T.nAir * (o.co2 ?? 450) * 1e-6; T.nO2 = T.nAir * 0.2095;
  T.rhoV = rhoSat(T.Ts) * 0.6;
  // rośliny: położenia na ziemi (r, kąt) z ziarna, masa na starcie
  const pl = o.plants || { moss: 0.5, fern: 1, fittonia: 1 };
  const spots = [];
  const place = (minD) => { for (let k = 0; k < 60; k++) { const r = Math.sqrt(rnd()) * J.R * 0.75, a = rnd() * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a); if (spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > minD)) { spots.push([x, z]); return [x, z]; } } return [0, 0]; };
  for (let k = 0; k < (pl.fern | 0); k++) { const [x, z] = place(J.R * 0.5); T.plants.push({ kind: 'fern', B: PLANTS.fern.B0 * (0.8 + 0.4 * rnd()), x, z, seed: (rnd() * 1e9) | 0, alive: true, age: 0 }); }
  for (let k = 0; k < (pl.fittonia | 0); k++) { const [x, z] = place(J.R * 0.45); T.plants.push({ kind: 'fittonia', B: PLANTS.fittonia.B0 * (0.8 + 0.4 * rnd()), x, z, seed: (rnd() * 1e9) | 0, alive: true, age: 0 }); }
  if (pl.moss > 0) T.plants.push({ kind: 'moss', B: clamp(pl.moss, 0, 1) * A0 * PLANTS.moss.areaMass * 0.6, x: 0, z: 0, seed: (rnd() * 1e9) | 0, alive: true, age: 0, cover0: clamp(pl.moss, 0, 1) });
  T.B0 = T.plants.map((p) => p.B);
  // dżdżownice i ślimaki: masa z ziarna (dżdżownice ±15 %), odmiana muszli z częstości (barwa tła, pasy — założenie
  // z prób populacji, De Smet 1982), barwa ciała od jasnoszarej do czarnej (Cain, Sheppard 1952)
  for (let k = 0; k < (o.worms | 0); k++) { const m = WORM.adult * (0.85 + 0.3 * rnd()); T.worms.push({ m, mMax: m, alive: true, seed: (rnd() * 1e9) | 0, a0: rnd() * Math.PI * 2, dir: rnd() < 0.5 ? -1 : 1, dist: 0, dead: 0 }); }
  // ślimaki (właściciel, 2026-12-22: „po dwa identyczne z drobnymi naturalnymi różnicami”): jedna odmiana muszli na słoik
  // (barwa, pasy, warga — z ziarna), osobniki różnią się masą (±10 %) i odcieniem ciała (±0,05)
  const morph = { colour: pickW(SNAIL_MORPHS.colour, rnd()), bands: pickW(SNAIL_MORPHS.bands, rnd()), lip: rnd() < 0.95 ? 'dark' : 'white', body: 0.3 + 0.5 * rnd() };
  for (let k = 0; k < (o.snails | 0); k++) { const m = SNAIL.tissue * (0.9 + 0.2 * rnd()); T.snails.push({ m, mMax: m, alive: true, seed: (rnd() * 1e9) | 0, a0: rnd() * Math.PI * 2, dir: rnd() < 0.5 ? -1 : 1, dist: 0, state: 'rest', colour: morph.colour, bands: morph.bands, body: clamp(morph.body + (rnd() - 0.5) * 0.1, 0, 1), lip: morph.lip, dead: 0 }); }
  T.rand = rng((o.seed ?? 1) * 7 + 3);
  T.rocks = []; for (let k = 0; k < (o.rocks ?? 2); k++) { const [x, z] = place(J.R * 0.3); T.rocks.push({ x, z, s: 0.008 + rnd() * 0.01, seed: (rnd() * 1e9) | 0 }); }
  T.Cair0 = carbon(T); T.W0 = water(T);
  return T;
}

// podlewanie (właściciel, 2026-12-21): woda z konewki wsiąka w ziemię (nadmiar ponad pojemność polową ścieka do drenażu
// w kolejnych krokach); bilans wody liczy dolaną wodę (W0)
export function waterTerrarium(T, kg) { const w = Math.max(0, kg); T.Wsoil += w; T.W0 += w; T.watered = (T.watered || 0) + w; return w; }

// dokarmianie (właściciel, 2026-12-22: „dodaj nakarm”): suszone opadłe liście na ziemię — naturalny pokarm dżdżownic,
// ślimaków i równonogów (martwe szczątki roślin), podłoże dla pleśni; masa sucha [kg]; bilans węgla liczy dodany węgiel
export function feedTerrarium(T, kg) { const m = Math.max(0, kg); T.litter += m; T.Cair0 += m * 1000 / CDRY; T.fed = (T.fed || 0) + m; return m; }

// bilanse (do sprawdzania): węgiel [mol], woda [kg]
export function carbon(T) {
  // węgiel z wolnego rozkładu podłoża (CstabOut) przybywa z puli nieliczonej, wymiana z pokojem (Cleak) ubywa
  let c = T.nCO2 + T.Clab / 0.012 + (T.litter + T.mold) * 1000 / CDRY - T.CstabOut + T.Cleak;
  for (const p of T.plants) c += p.B * 1000 / CDRY;
  for (const a of T.worms) if (a.alive) c += a.m * (1 - WORM.water) * 1000 / CDRY;
  for (const a of T.snails) if (a.alive) c += a.m * (1 - SNAIL.water) * 1000 / CDRY;
  return c;
}
export function water(T) { let w = T.Wpool + T.Wsoil + T.Wleak + T.rhoV * T.Vair + T.lidFilm * Math.PI * T.J.Rn * T.J.Rn; const Ab = 2 * Math.PI * T.J.R * T.J.H / T.nb; for (const f of T.film) w += f * Ab; for (const a of T.worms) if (a.alive) w += a.m * WORM.water; for (const a of T.snails) if (a.alive) w += a.m * SNAIL.water; return w - (T.Wchem || 0); }

// światło nad roślinami [µmol/m²/s] i moc pochłaniana [W/m²] o godzinie h (0–24)
export function lightAt(T, tSec) {
  const L = T.o.light || { kind: 'north', ppfd: 120, hours: 12 }, h = ((tSec / 3600) % 24 + 24) % 24, on = L.hours ?? 12, start = 12 - on / 2;
  let I = 0;
  if (h > start && h < start + on) I = L.kind === 'lamp' ? L.ppfd : L.ppfd * Math.sin(Math.PI * (h - start) / on);
  const W = L.kind === 'lamp' ? I / 4.6 : I / (4.57 * 0.45);   // LED: ok. 4,6 µmol/J; słońce: 4,57 µmol/J PAR, PAR ok. 45 % promieniowania
  return { I, W };
}

// gęstość pary, przy której strumienie się równoważą (bisekcja); zwraca strumienie [kg/s] (dodatnie — do powietrza)
function vapourBalance(T, G) {
  const flows = (rv) => {
    let sum = 0; const f = {};
    f.soil = G.soil * (rhoSat(T.Ts) - rv); if (T.Wsoil <= 0 && f.soil > 0) f.soil = 0; sum += f.soil;
    f.leaf = Math.max(0, G.leaf * (rhoSat(T.Ts) - rv)); if (T.Wsoil <= 0) f.leaf = 0; sum += f.leaf;
    f.glass = []; for (let b = 0; b < T.nb; b++) { let q = G.band * (rhoSat(T.Tg) - rv); if (q > 0 && T.film[b] <= 0) q = 0; f.glass.push(q); sum += q; }
    f.lid = G.lid * (rhoSat(T.Tlid) - rv); if (f.lid > 0 && T.lidFilm <= 0) f.lid = 0; sum += f.lid;
    f.leak = G.leak * (G.rhoRoom - rv); sum += f.leak;
    return { sum, f };
  };
  let lo = 0, hi = rhoSat(Math.max(T.Ts, T.Tg, T.Troom) + 5);
  for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (flows(m).sum > 0) lo = m; else hi = m; }
  const rv = (lo + hi) / 2; return { rv, ...flows(rv).f };
}

// krok symulacji (dt [s], wewnętrznie kroki do 15 min)
export function stepTerrarium(T, dt) {
  const n = Math.max(1, Math.ceil(dt / 900)), h = dt / n;
  for (let k = 0; k < n; k++) step(T, h);
}
function step(T, h) {
  const o = T.o, J = T.J, S = T.S, A0 = T.A0, day = (T.t / 86400) % 1;
  // pokój: temperatura dzień / noc (sinus, najcieplej o 15:00)
  const Td = o.Tday ?? 22, Tn = o.Tnight ?? 18; T.Troom = (Td + Tn) / 2 + (Td - Tn) / 2 * Math.cos(2 * Math.PI * (day - 15 / 24));
  const L = lightAt(T, T.t), fog = T.film.reduce((s, v) => s + v, 0) / T.nb > 0.002 ? 0.9 : 1, Iin = L.I * 0.88 * fog;
  // ciepło: ziemia (z wodą i żwirem) — pochłonięte światło, straty przez szkło i dno, parowanie
  const Awall = 2 * Math.PI * J.R * J.H, Alid = Math.PI * J.Rn * J.Rn, U = 1 / (1 / HI + 1 / HO);
  const Cs = T.Msoil * 1900 + (T.Wsoil + T.Wpool) * 4186 + T.Vdrain * 0.6 * 2600 * 840 + 50;
  const thetaS = T.Wsoil / 1000 / T.Vsoil, wetF = clamp(thetaS / S.fc, 0, 1);
  // przewodności pary [m³/s]: ziemia, liście (aparaty szparkowe szeregowo z warstwą przyścienną), szkło, zakrętka, wyciek
  let LA = 0; for (const p of T.plants) if (p.alive && !PLANTS[p.kind].moss) LA += PLANTS[p.kind].fLeaf * p.B * 1000 / (PLANTS[p.kind].LMA * 1000);
  const gs = (0.01 + 0.14 * Iin / (Iin + 100)) * RG * (T.Ts + 273.15) / P0;   // mol/m²/s → m/s; 0,15 mol/m²/s w pełnym świetle (założenie)
  const lidTau = o.lid === 'sealed' ? Infinity : o.lid === 'open' ? 1800 : 20 * 86400;   // wymiana powietrza z pokojem (założenia)
  const G = { soil: HM * A0 * (0.15 + 0.85 * wetF), leaf: LA / (1 / HM + 1 / gs), band: HM * Awall / T.nb, lid: HM * Alid, leak: Number.isFinite(lidTau) ? T.Vair / lidTau : 0, rhoRoom: rhoSat(T.Troom) * 0.5 };
  const V = vapourBalance(T, G);
  // szkło i zakrętka: ustalona temperatura między wnętrzem a pokojem, z ciepłem skraplania (strumień z poprzedniego kroku)
  const qg = -(V.glass.reduce((s, v) => s + v, 0)) * LV / Awall, ql = -V.lid * LV / Alid;
  T.Tg = (HI * T.Ts + HO * T.Troom + Math.max(0, qg)) / (HI + HO);
  T.Tlid = (HI * T.Ts + HO * T.Troom + Math.max(0, ql)) / (HI + HO);
  // woda: parowanie z ziemi i liści, rosa na szkle, spływanie
  const evS = V.soil * h, evL = V.leaf * h;
  T.Wsoil -= evS + evL;
  let toSoilEdge = 0;
  const Ab = Awall / T.nb;
  for (let b = 0; b < T.nb; b++) T.film[b] = Math.max(0, T.film[b] - V.glass[b] * h / Ab);
  T.lidFilm = Math.max(0, T.lidFilm - V.lid * h / Alid);
  // krople ponad HOLD zjeżdżają do pasa niżej; z najniższego — na brzeg ziemi
  for (let b = 0; b < T.nb; b++) {
    const ex = T.film[b] - HOLD; if (ex <= 0) continue;
    T.film[b] = HOLD; if (b < T.nb - 1) T.film[b + 1] += ex; else toSoilEdge += ex * Ab;
    T.slid += ex * Ab; T.slideB[b] += ex * Ab;
  }
  // zakrętka: krople kapią, gdy ich masa pokona napięcie powierzchniowe (spód poziomy — kapie wcześniej: połowa HOLD, założenie)
  if (T.lidFilm > HOLD * 0.5) { const ex = (T.lidFilm - HOLD * 0.5) * Alid; T.lidFilm = HOLD * 0.5; T.Wsoil += ex; }
  T.Wsoil += toSoilEdge;
  T.rhoV = V.rv;
  // drenaż: woda ponad pojemność polową spływa do żwiru; podsiąkanie z drenażu bez siatki (założenia: stałe czasowe)
  const wFc = S.fc * T.Vsoil * 1000, wSat = S.por * T.Vsoil * 1000;
  if (T.Wsoil > wFc) { const d = (T.Wsoil - wFc) * (1 - Math.exp(-h / 3600)); T.Wsoil -= d; T.Wpool += d; }
  const poolMax = T.Vdrain * 0.4 * 1000;
  if (T.Wpool > poolMax) { T.Wsoil += T.Wpool - poolMax; T.Wpool = poolMax; }   // drenaż pełny — woda stoi w ziemi
  if (o.separator === false && T.Wsoil < wFc && T.Wpool > 0) { const d = Math.min(T.Wpool, (wFc - T.Wsoil) * (1 - Math.exp(-h / (2 * 86400)))); T.Wpool -= d; T.Wsoil += d; }
  T.Wsoil = Math.min(T.Wsoil, wSat);
  // ciepło ziemi: absorpcja ok. 85 % światła (założenie), straty U·A, ciepło parowania
  const Pabs = L.W * fog * 0.88 * A0 * 0.85, Ploss = U * (Awall + Alid) * (T.Ts - T.Troom) + 5 * A0 * (T.Ts - T.Troom), Plat = (V.soil + V.leaf) * LV;
  T.Ts += (Pabs - Ploss - Plat) * h / Cs;
  // gazy: fotosynteza i oddychanie roślin
  const nAir = P0 * T.Vair / (RG * (T.Ts + 273.15)), Ca = T.nCO2 / nAir, fC = CO2_FIX(Ca), fT = fTph(T.Ts), rT = q10(T.Ts), fOx = fO2(T.nO2 / nAir);
  let dCO2 = 0;
  // korony: pokrycie dna fc i LAI pod koronami; światło z boku (przez szkło) dochodzi do dna przy ściance — przy oknie
  // ok. 60 % światła z boku, przy lampie nad słoikiem ok. 10 % (założenia)
  let crownA = 0, leafA = 0; for (const p of T.plants) if (p.alive && !PLANTS[p.kind].moss) { const r = Math.min(crownR(p), J.R); crownA += Math.PI * r * r; leafA += PLANTS[p.kind].fLeaf * p.B / PLANTS[p.kind].LMA; }
  const fcov = clamp(crownA / A0, 0, 1), LAIc = crownA > 0 ? leafA / Math.max(crownA, A0 * 0.05) : 0, side = (o.light && o.light.kind === 'lamp') ? 0.1 : 0.6;
  const wilt = clamp((thetaS - S.wp) / (0.5 * S.fc - S.wp), 0, 1);
  const crowd = (() => { let B = 0; for (const p of T.plants) if (p.alive) B += p.B; return clamp(1 - B / (T.Vair * 25), 0, 1); })();   // ok. 25 kg suchej masy na m³ wnętrza — pełny słoik (założenie)
  // pierwsze przejście: fotosynteza i oddychanie każdej rośliny
  const rates = [];
  let uptake = 0;
  for (const p of T.plants) {
    if (!p.alive) { rates.push(null); continue; }
    const P = PLANTS[p.kind]; let gross, resp;
    if (P.moss) {
      const I = Iin * (side * 0.7 + (1 - side) * (1 - fcov + fcov * Math.exp(-0.7 * LAIc))), wM = clamp((T.rhoV / rhoSat(T.Ts) - 0.6) / 0.3, 0, 1);   // mech wysycha przy wilgotności < 90 % (założenie)
      gross = P.Pm * I / (I + P.Ik) * fC * fT * wM * p.B * 1000 / 44 / 1000 / 3600;   // mg CO₂/g/h → mol/s
      resp = P.Rm * q10(T.Ts, 15) * p.B * 1000 / 44 / 1000 / 3600 * (0.3 + 0.7 * wM) * fOx;
    } else {
      const la = P.fLeaf * p.B / P.LMA, L2 = Math.max(1e-6, LAIc), Iav = Iin * (1 - Math.exp(-0.7 * L2)) / (0.7 * L2);
      gross = P.Amax * Iav / (Iav + P.Ik) * fC * fT * wilt * la * 1e-6;
      resp = (P.Rd * rT * la * 1e-6 + P.maint * rT * (1 - P.fLeaf) * p.B * 1000 / CDRY / 86400) * fOx;
    }
    rates.push({ gross, resp }); uptake += Math.max(0, gross - resp) * crowd * YG;
  }
  // CO₂ nie może spaść poniżej punktu kompensacji w jednym kroku — fotosynteza ograniczona tym, co jest w powietrzu
  const avail = Math.max(0, T.nCO2 - GAMMA * nAir) * 0.9, lim = uptake * h > avail && uptake > 0 ? avail / (uptake * h) : 1;
  T.plants.forEach((p, q) => {
    const r = rates[q]; if (!r) return; const P = PLANTS[p.kind];
    const gross = r.gross * lim, resp = r.resp;
    // przyrost: zużyta asymilacja (w pełnym słoiku fotosynteza zwalnia — crowd), z niej YG = 0,75 w masę, reszta to
    // oddychanie wzrostowe; strata (net < 0) spala zapasy
    const net = gross - resp;
    if (net > 0) { const g = net * crowd * YG; p.B += g * CDRY / 1000 * h; dCO2 -= g * h; }
    else { p.B += net * CDRY / 1000 * h; dCO2 -= net * h; }
    // starzenie liści: część masy co dobę do opadłych liści
    const lost = p.B * h / (P.life * 86400) * (P.moss ? 1 : P.fLeaf);
    p.B -= lost; T.litter += lost; p.age += h;
    if (p.B < (P.moss ? 1e-5 : 0.15 * (P.B0 || 1e-3))) { p.alive = false; T.litter += Math.max(0, p.B); p.B = 0; T.dead.push({ kind: p.kind, t: T.t }); }
    p.gross = gross; p.resp = resp;
  });
  // ziemia: rozkład węgla łatwego i powolny rozkład podłoża, wilgotność i temperatura (Q10 = 2)
  const fW = thetaS < S.fc ? clamp(thetaS / S.fc, 0, 1) : clamp(1 - 0.5 * (thetaS - S.fc) / Math.max(1e-6, S.por - S.fc), 0.5, 1);
  const rLab = T.kLab * T.Clab * fW * rT * fOx, rSt = T.rStab * T.Msoil * fW * rT * fOx;   // kg C/s
  T.Clab = Math.max(0, T.Clab - rLab * h); T.CstabOut += rSt / 0.012 * h;
  dCO2 += (rLab + rSt) / 0.012 * h;
  // opadłe liście: rozkład bakteryjny (0,005 /dobę — założenie) i pleśń
  const RH = T.rhoV / rhoSat(T.Ts);
  const dec = T.litter * 0.005 / 86400 * fW * rT * fOx * h; T.litter -= dec; dCO2 += dec * 1000 / CDRY;
  // pleśń: rośnie na opadłych liściach przy wilgotności > 80 % (aw > 0,8 — założenie), 1,5 /dobę maks., wydajność 0,4
  const fRH = clamp((RH - 0.8) / 0.15, 0, 1), mu = 1.5 / 86400 * fRH * rT * fOx * T.litter / (T.litter + 0.05e-3);
  const gMold = Math.min(T.litter * 0.4, T.mold * mu * h);
  T.mold += gMold; T.litter -= gMold / 0.4; dCO2 += gMold / 0.4 * 0.6 * 1000 / CDRY;
  { const dm = Math.min(T.mold - 1e-7, T.mold * 0.05 / 86400 * h); if (dm > 0) { T.mold -= dm; T.litter += dm; } }   // obumarła grzybnia wraca do szczątków (0,05 /dobę — założenie)
  // skoczogonki (Folsomia candida): jedzą grzybnię; cykl jajo–jajo ok. 25 dni w 20 °C (Fountain i Hopkin 2005) → r maks.
  // ok. 0,12 /dobę; rozród staje przy suchszej ziemi (−15 kPa — nieco poniżej pojemności polowej; tu 70 % pojemności,
  // założenie; Holmstrup i in.); zjedzone
  // 2 µg grzybni na osobnika na dobę (założenie)
  const food = T.mold / (T.mold + 2e-6);
  const graze = Math.min(T.mold - 1e-7, T.springtails * 2e-9 / 86400 * food * rT * h);
  T.mold -= Math.max(0, graze); dCO2 += Math.max(0, graze) * 1000 / CDRY;   // masa skoczogonków pominięta — zjedzone wraca jako CO₂
  const repro = thetaS >= 0.7 * S.fc ? 0.12 : 0, death = 0.02 + 0.08 * (1 - food);
  T.springtails = Math.max(0, T.springtails * (1 + ((repro * food - death) / 86400) * rT * h));
  // równonogi: jedzą opadłe liście, ok. 5 % masy ciała (50 mg) na dobę (założenie); bez jedzenia giną
  const litFood = T.litter / (T.litter + 0.2e-3);
  const eat = Math.min(T.litter, T.isopods * 50e-6 * 0.05 / 86400 * litFood * rT * h);
  T.litter -= eat; dCO2 += eat * 1000 / CDRY;   // masa równonogów pominięta
  T.isopods = Math.max(0, T.isopods * (1 + ((0.005 * litFood - 0.004 - 0.03 * (1 - litFood)) / 86400) * h));
  dCO2 += animals(T, h, { RH, Iin, rT, fW, Ca, fOx, O2: T.nO2 / nAir });
  // CO₂ i O₂ (iloraz oddechowy i fotosyntetyczny 1); wymiana z pokojem przez zakrętkę
  T.nCO2 = Math.max(0, T.nCO2 + dCO2); T.nO2 = Math.max(0, T.nO2 - dCO2);
  // woda związana i uwalniana: 1 H₂O na 1 CO₂ (fotosynteza wiąże, oddychanie oddaje)
  T.Wsoil = Math.max(0, T.Wsoil + dCO2 * MW); T.Wchem = (T.Wchem || 0) + dCO2 * MW;
  if (Number.isFinite(lidTau)) { const f = 1 - Math.exp(-h / lidTau), d = (nAir * (o.co2 ?? 450) * 1e-6 - T.nCO2) * f; T.nCO2 += d; T.Cleak -= d; T.nO2 += (nAir * 0.2095 - T.nO2) * f; T.Wleak += -V.leak * h; }
  T.nAir = nAir;
  T.flux = { evapSoil: V.soil, transp: V.leaf, glass: -V.glass.reduce((s, v) => s + v, 0), lid: -V.lid, I: Iin, Ca, RH };
  T.t += h;
}

// dżdżownice i ślimaki: jedzenie (opadłe liście i pleśń; dżdżownice też łatwo rozkładalny węgiel ziemi, ślimaki ok. 9 %
// świeżych roślin), przyswojenie, oddychanie, wzrost albo spalanie ciała; zwraca CO₂ [mol] w kroku h
function animals(T, h, { RH, Iin, Ca, fOx, O2 }) {
  const S = T.S, Ts = T.Ts, mol = P0 * 1e-9 / (RG * (Ts + 273.15));   // mol gazu w 1 µl
  // wilgotność: 70–85 % wody w podłożu organicznym (Hartenstein) to stan bliski pojemności polowej — miarą jest θ / θ_fc
  // (0,5 → bez żerowania, 0,8 i więcej → pełne; założenie)
  const fM = clamp((T.Wsoil / 1000 / T.Vsoil / S.fc - 0.5) / 0.3, 0, 1), fpH = clamp((S.pH - WORM.pHlow) / (WORM.pHopt - WORM.pHlow), 0, 1);
  const fTw = Ts < 18 ? clamp((Ts - 5) / 13, 0, 1) : Ts <= 25 ? 1 : clamp((35 - Ts) / 10, 0, 1);
  const qW = WORM.q15 * (Ts <= 20 ? 2 ** ((Ts - 15) / 10) : Ts <= 25 ? 2 ** 0.5 : 2 ** 0.5 * 2 ** ((Ts - 25) / 10));
  const night = Iin <= 0, sState = RH < 0.75 ? 'dorm' : night && RH >= 0.85 ? 'active' : 'rest';
  const fTs = 2 ** ((Math.min(Ts, 20) - 15) / 10);
  // zapotrzebowanie [kg suchej masy / s]
  const W = T.worms.filter((a) => a.alive), Sn = T.snails.filter((a) => a.alive);
  const dW = W.map((a) => WORM.eat * a.m / 86400 * fTw * fM * fpH * fOx);
  const dS = Sn.map((a) => (sState === 'active' ? 2 : 0) * SNAIL.eat * a.m * (1 - SNAIL.water) / 86400 * fTs * fOx);   // żer nocą: dobowa porcja w nocy (założenie: noc to połowa doby)
  const litAvail = T.litter + Math.max(0, T.mold - 1e-7);
  const wantLit = (dW.reduce((s, v) => s + v, 0) + dS.reduce((s, v) => s + v, 0) * (1 - SNAIL.green)) * h;
  const fL = wantLit > 0 ? Math.min(1, litAvail / wantLit) : 1;
  const fromMold = litAvail > 0 ? Math.max(0, T.mold - 1e-7) / litAvail : 0;
  const take = (kg) => { const m = kg * fromMold; T.mold -= m; T.litter = Math.max(0, T.litter - (kg - m)); };
  let dCO2 = 0;
  const live = T.plants.filter((p) => p.alive), Blive = live.reduce((s, p) => s + p.B, 0);
  const body = (a, wf, net, R, cap) => {   // net, R: mol C / s
    let co2 = R * h;
    if (net > 0) {
      let g = net * YG * h;
      const roomC = Math.max(0, cap - a.m) * (1 - wf) * 1000 / CDRY; if (g > roomC) { co2 += (g - roomC); g = roomC; }   // ponad największą masę — tylko oddychanie
      co2 += net * (1 - YG) * h;
      const dm = g * CDRY / 1000 / (1 - wf); a.m += dm; T.Wsoil -= dm * wf;
    } else {
      const dm = Math.min(a.m, -net * h * CDRY / 1000 / (1 - wf)); a.m -= dm; T.Wsoil += dm * wf;
      co2 -= (-net * h - dm * (1 - wf) * 1000 / CDRY);   // ciało się skończyło — mniej oddychania
    }
    a.mMax = Math.max(a.mMax, a.m);
    return co2;
  };
  const die = (a, wf) => { a.alive = false; a.dead = T.t; T.litter += a.m * (1 - wf); T.Wsoil += a.m * wf; a.m = 0; };
  // CO₂: z dwóch LC50 (14 i 7 dni) — ryzyko rośnie wykładniczo; poniżej 10 % nie liczone (poza zakresem badań — założenie)
  const hzCO2 = Ca >= 0.1 ? Math.LN2 / (14 * 86400) * Math.exp(Math.LN2 / (0.2639 - 0.1778) * (Ca - 0.1778)) : 0;
  const hzPH = S.pH < WORM.pHlow ? Math.log(100) / (7 * 86400) : 0;
  // niedotlenienie: poniżej 2 % O₂ połowa zwierząt ginie w ciągu 2 dni (założenie; ślimaki z rodzaju Helix znoszą
  // beztlenowe 24–48 h, obniżając metabolizm)
  const hzO2 = O2 < 0.02 ? Math.LN2 / (2 * 86400) : 0;
  W.forEach((a, i) => {
    const lit = dW[i] * fL * h; take(lit);
    // reszta głodu — samo podłoże: przyswajalna jest tylko część łatwo rozkładalna (C_lab / cały węgiel podłoża, ok. 45 %
    // suchej masy — założenie); w torfie dżdżownice tracą na wadze (BES, „Factors affecting the longevity of earthworms
    // stored in peat”)
    const soilIn = Math.max(0, dW[i] * h - lit), labF = clamp(T.Clab / Math.max(1e-9, T.Msoil * 0.45), 0, 1);
    const soilC = Math.min(T.Clab, soilIn * 0.45 * labF * WORM.AE); T.Clab -= soilC;
    const A = (lit * WORM.AE * 1000 / CDRY + soilC / 0.012) / h;
    T.Clab += lit * (1 - WORM.AE) * 0.45;   // odchody z liści (koprolity) — węgiel do ziemi
    const R = qW * a.m * 1000 * mol / 3600 * fOx;
    dCO2 += body(a, WORM.water, A - R, R, WORM.max);
    a.dist += 0.03 / 3600 * h * fM;   // ruch tylko na obrazie: ok. 3 cm/h (założenie)
    if (a.m < 0.5 * a.mMax || T.rand() < 1 - Math.exp(-(hzCO2 + hzPH + hzO2) * h)) die(a, WORM.water);
  });
  Sn.forEach((a, i) => {
    a.state = sState;
    const lit = dS[i] * (1 - SNAIL.green) * fL * h; take(lit);
    let green = Math.min(Blive * 0.5, dS[i] * SNAIL.green * h);
    if (green > 0 && Blive > 0) for (const p of live) { const g = green * p.B / Blive; p.B -= g; }
    const A = (lit * SNAIL.AE + green * SNAIL.AEgreen) * 1000 / CDRY / h;
    T.Clab += (lit * (1 - SNAIL.AE) + green * (1 - SNAIL.AEgreen)) * 0.45;
    const q = sState === 'active' ? SNAIL.qAct : sState === 'rest' ? SNAIL.qRest : SNAIL.qDorm;
    const R = q * 1000 * 2 ** ((Ts - 20) / 10) * a.m * 1000 * mol / 3600 * fOx;   // cm³ → µl, na gram świeżej tkanki
    dCO2 += body(a, SNAIL.water, A - R, R, SNAIL.tissue * 1.2);
    if (sState === 'active') a.dist += SNAIL.speed * 2 * h;   // 0,826 cm na dobę w terenie (ADW) — ruch nocą
    if (a.m < 0.5 * a.mMax || T.rand() < 1 - Math.exp(-hzO2 * h)) die(a, SNAIL.water);
  });
  T.foodW = { fM, fpH, fTw, fL, sState };
  return dCO2;
}

// stan do okien i obrazu
export function terrariumStats(T) {
  const nAir = T.nAir || 1, theta = T.Wsoil / 1000 / T.Vsoil, Ab = 2 * Math.PI * T.J.R * T.J.H / T.nb;
  const glassW = T.film.reduce((s, v) => s + v * Ab, 0) + T.lidFilm * Math.PI * T.J.Rn * T.J.Rn;
  const L = lightAt(T, T.t);
  return {
    t: T.t, day: Math.floor(T.t / 86400), hour: (T.t / 3600) % 24, light: L.I, Troom: T.Troom, Ts: T.Ts, Tg: T.Tg,
    RH: T.rhoV / rhoSat(T.Ts), dew: dewPoint(T.rhoV, T.Ts), co2: T.nCO2 / nAir * 1e6, o2: T.nO2 / nAir * 100,
    theta, wet: theta / T.S.fc, pool: T.Wpool, soilW: T.Wsoil, glassW, slid: T.slid, film: Array.from(T.film), lidFilm: T.lidFilm,
    drop: dropRadius(Math.max(...T.film)), plants: T.plants.map((p) => ({ kind: p.kind, B: p.B, alive: p.alive, net: (p.gross || 0) - (p.resp || 0) })),
    litter: T.litter, mold: T.mold, springtails: T.springtails, isopods: T.isopods, Clab: T.Clab, dead: T.dead.slice(), flux: { ...T.flux },
    carbon: carbon(T), water: water(T), watered: T.watered || 0, fed: T.fed || 0, lid: T.o.lid,
    worms: T.worms.map((a) => ({ m: a.m, alive: a.alive, adult: a.m >= WORM.mature })), snails: T.snails.map((a) => ({ m: a.m, alive: a.alive, state: a.state, colour: a.colour, bands: a.bands })), food: T.foodW || {}, pH: T.S.pH,
  };
}
