// Wygląd cząstek osadów i kryształów pod mikroskopem: pokrój (kształt wynikający z układu krystalograficznego albo
// postaci osadu) i typowy rozmiar (µm). Pokrój — z układu krystalograficznego i opisu osadu; rozmiary — typowe
// wartości dla świeżych osadów strąceniowych i kryształów z odparowania (szacunki rzędu wielkości).
//   HABIT[klucz SOLIDS] → { shape, size: [min, max] µm, grow?: µm/s wzrost na szkiełku przy odparowaniu, sys? }
//   shape: cube | hexplate | needle | rhomb | prism | plate | floc | gel | grain | cell | dendrite | blob
//   prim — dla osadów koloidalnych (kłaczki, galarety, drobne ziarna): rozmiar najmniejszej widocznej jednostki (µm);
//   z takich jednostek zlepiają się skupiska (koagulacja), więc size opisuje wtedy skupisko po kilku minutach
export const HABIT = {
  AgCl: { shape: 'floc', size: [5, 30], sys: 'regularny (kłaczki koloidu)' },
  AgI: { shape: 'floc', size: [3, 15], sys: 'heksagonalny (kłaczki)' },
  PbI2: { shape: 'hexplate', size: [10, 60], sys: 'heksagonalny — złociste blaszki' },
  PbCl2: { shape: 'needle', size: [20, 200], sys: 'rombowy — igły' },
  'Cu(OH)2': { shape: 'gel', size: [15, 80], sys: 'galaretowaty' },
  'Mg(OH)2': { shape: 'gel', size: [10, 60], sys: 'galaretowaty' },
  'Fe(OH)3': { shape: 'gel', size: [15, 80], sys: 'galaretowaty' },
  'Pb(OH)2': { shape: 'floc', size: [5, 25] },
  Ag2O: { shape: 'grain', size: [1, 5] },
  CaCO3: { shape: 'rhomb', size: [3, 15], sys: 'trygonalny — romboedry kalcytu' },
  MnO2: { shape: 'grain', size: [1, 10] },
  yeast: { shape: 'cell', size: [5, 10], sys: 'komórki drożdży (jajowate, z pączkami)' },
  yeastDead: { shape: 'cell', size: [5, 10] },
  CuO: { shape: 'grain', size: [0.5, 5] },
  NaHCO3: { shape: 'prism', size: [20, 100], sys: 'jednoskośny' },
  'Ca(OH)2': { shape: 'hexplate', size: [1, 10], sys: 'trygonalny — sześciokątne płytki' },
  'Zn(OH)2': { shape: 'gel', size: [10, 60] },
  'Fe(OH)2': { shape: 'gel', size: [10, 60] },
  'Al(OH)3': { shape: 'gel', size: [10, 60] },
  Cu: { shape: 'dendrite', size: [10, 100], sys: 'regularny — dendryty z wypierania' },
  Ag: { shape: 'dendrite', size: [20, 200], sys: 'regularny — „drzewko” srebra' },
  Pb: { shape: 'dendrite', size: [20, 150] },
  Fe: { shape: 'grain', size: [2, 20] },
  Zn: { shape: 'grain', size: [5, 40] },
  MgO: { shape: 'grain', size: [1, 10] }, ZnO: { shape: 'grain', size: [0.5, 5] }, Fe3O4: { shape: 'grain', size: [1, 10] },
  Al2O3: { shape: 'grain', size: [1, 10] }, Ga2O3: { shape: 'grain', size: [1, 10] },
  Na2CO3: { shape: 'prism', size: [20, 150], grow: 2, sys: 'jednoskośny' },
  C12H22O11: { shape: 'prism', size: [100, 500], sys: 'jednoskośny' },
  caramel: { shape: 'blob', size: [20, 200] },
  C: { shape: 'grain', size: [10, 200] },
  'CuSO4·5H2O': { shape: 'prism', size: [50, 400], grow: 3, sys: 'trójskośny — niebieskie słupki' },
  CuSO4: { shape: 'grain', size: [5, 50] },
  KNO3: { shape: 'needle', size: [50, 400], grow: 4, sys: 'rombowy — igły' },
  NaCl: { shape: 'cube', size: [20, 300], grow: 3, sys: 'regularny — sześciany' },
  I2: { shape: 'plate', size: [50, 300], sys: 'rombowy — fioletowoczarne płytki' },
};
// osady, które zlepiają się w skupiska (koloidy), i ich jednostka
for (const [k, H] of Object.entries(HABIT)) if (!H.prim && (H.shape === 'floc' || H.shape === 'gel' || (H.shape === 'grain' && H.size[1] <= 20))) H.prim = Math.max(0.6, H.size[0] * (H.shape === 'gel' ? 0.3 : 0.25));
// stała szybkiej koagulacji Smoluchowskiego (każde zderzenie skleja): k = 8kT/(3η) — m³/s
export const kCoag = (T) => 8 * 1.380649e-23 * (T + 273.15) / (3 * etaWater(T));
// lepkość wody (Pa·s) w temperaturze T (°C) — wzór Vogla (dopasowanie do tablic, 0–100 °C)
export const etaWater = (T) => 2.414e-5 * 10 ** (247.8 / (T + 273.15 - 140));
// współczynnik dyfuzji cząstki o średnicy d (µm) w wodzie: D = kT/(6πηr) — µm²/s (ruchy Browna)
export const brownD = (dUm, T) => 1.380649e-23 * (T + 273.15) / (6 * Math.PI * etaWater(T) * dUm * 0.5e-6) * 1e12;
