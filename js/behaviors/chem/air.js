// Powietrze w pracowni i dygestorium. Gazy i pary uchodzące z naczyń (Cl₂, SO₂, pary rtęci, etanolu i heksanu, CO₂,
// lotne substancje z roztworów: HCl, NH₃, kwas octowy, jod)
// trafiają do powietrza pracowni (objętość 60 m³), chyba że naczynie stoi w dygestorium z włączonym wyciągiem — wtedy
// wyciąg zabiera je z wydajnością zależną od prędkości powietrza w otworze okna (v = Q / (szerokość · otwarcie);
// EN 14175: zwykle 0,3–0,5 m/s; przy małej prędkości opary wydostają się z komory — szacunek liniowy 0,15–0,4 m/s).
// Stężenie maleje przez wentylację: wymiana naturalna ok. 2 razy na godzinę plus wyciąg dygestorium (zasysa powietrze
// z pracowni). Wartości dopuszczalne: NDS (8 h) i NDSCh (15 min) z polskiego rozporządzenia, mg/m³.
// createAir({ V, ach }) → { c (mg/m³), add(k, mol, captured), step(dt, extraQ), rows() }
export const AIR_LIMITS = {
  Cl2: { M: 70.9, nds: 0.7, ndsch: 1.5, name: 'chlor', nameEn: 'chlorine', f: 'Cl₂' },
  SO2: { M: 64.07, nds: 1.3, ndsch: 2.7, name: 'dwutlenek siarki', nameEn: 'sulfur dioxide', f: 'SO₂' },
  Hg: { M: 200.6, nds: 0.02, ndsch: null, name: 'pary rtęci', nameEn: 'mercury vapour', f: 'Hg' },
  C6H14: { M: 86.18, nds: 72, ndsch: null, name: 'heksan', nameEn: 'hexane', f: 'C₆H₁₄' },
  EtOH: { M: 46.07, nds: 1900, ndsch: null, name: 'etanol', nameEn: 'ethanol', f: 'C₂H₅OH' },
  CO2: { M: 44.01, nds: 9000, ndsch: 27000, name: 'dwutlenek węgla', nameEn: 'carbon dioxide', f: 'CO₂' },
  HCl: { M: 36.46, nds: 5, ndsch: 10, name: 'chlorowodór', nameEn: 'hydrogen chloride', f: 'HCl' },
  NH3: { M: 17.03, nds: 14, ndsch: 28, name: 'amoniak', nameEn: 'ammonia', f: 'NH₃' },
  AcOH: { M: 60.05, nds: 25, ndsch: 50, name: 'kwas octowy', nameEn: 'acetic acid', f: 'CH₃COOH' },
  I2: { M: 253.8, nds: 0.5, ndsch: 1, name: 'pary jodu', nameEn: 'iodine vapour', f: 'I₂' },
  DCM: { M: 84.93, nds: 88, ndsch: 353, name: 'dichlorometan', nameEn: 'dichloromethane', f: 'CH₂Cl₂' },
  kero: { M: 170.3, nds: 100, ndsch: 300, name: 'nafta', nameEn: 'kerosene', f: 'nafta' },
};
// wydajność wychwytu w zależności od prędkości w otworze okna (m/s)
export const captureEff = (vFace) => Math.max(0, Math.min(1, (vFace - 0.15) / 0.25));

export function createAir({ V = 60, ach = 2 } = {}) {
  const c = {}, src = {};   // c — mg/m³; src — mg/s z ostatniego kroku (do panelu)
  for (const k in AIR_LIMITS) { c[k] = 0; src[k] = 0; }
  let pend = {}, captured = {};
  // mol wydzielone w kroku; captured — ułamek zabrany przez wyciąg (0–1)
  function add(k, mol, cap = 0) { if (!Object.hasOwn(AIR_LIMITS, k) || !(mol > 0)) return; pend[k] = (pend[k] || 0) + mol * (1 - cap); captured[k] = (captured[k] || 0) + mol * cap; }
  // extraQ — dodatkowy wyciąg z pracowni (m³/s, dygestorium)
  function step(dt, extraQ = 0) {
    if (dt <= 0) return;
    const k = ach / 3600 + extraQ / V;
    for (const s in AIR_LIMITS) {
      const mg = (pend[s] || 0) * AIR_LIMITS[s].M * 1000; src[s] = mg / dt;
      c[s] = (c[s] + mg / V) * Math.exp(-k * dt);
    }
    pend = {}; captured = {};
  }
  const rows = () => Object.entries(AIR_LIMITS).map(([k, L]) => ({ k, ...L, c: c[k], src: src[k], frac: c[k] / L.nds }));
  return { c, add, step, rows, V, ach };
}
