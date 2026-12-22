/* Duże rakiety — projekty (js/behaviors/launch/vehicles.js). Człon (unit): { id, y0, y1 miejsce w stosie, r promień, off przesunięcie w bok,
   dry masa pusta, prop paliwo, tank [y0, y1], liquid, eng, fins, nose długość stożka, skin powłoka }. Skąd liczby i co przyjęte: docs/labs/launch.md. */
export const SITES = { andoya: { name: ['Andøya, Norwegia', 'Andøya, Norway'], lat: 69.294, lon: 16.02, az: 310 }, ustka: { name: ['Ustka, Polska', 'Ustka, Poland'], lat: 54.58, lon: 16.86, az: 0 }, kourou: { name: ['Kourou, Gujana Francuska', 'Kourou, French Guiana'], lat: 5.24, lon: -52.77, az: 60 }, canaveral: { name: ['Canaveral, USA', 'Canaveral, USA'], lat: 28.56, lon: -80.58, az: 90 }, mahia: { name: ['Māhia, Nowa Zelandia', 'Māhia, New Zealand'], lat: -39.262, lon: 177.864, az: 150 } };
// E, st — moduł i wytrzymałość (Pa), al — rozszerzalność, soft — temperatura, przy której zostaje połowa wytrzymałości, melt — koniec materiału (K), eps — emisyjność
export const MATS = {
  alu: { name: ['Aluminium', 'Aluminium'], rho: 2700, E: 70e9, st: 270e6, al: 23.6e-6, c: 900, soft: 500, melt: 855, eps: 0.3 }, steel: { name: ['Stal nierdzewna', 'Stainless steel'], rho: 7900, E: 193e9, st: 520e6, al: 16.5e-6, c: 500, soft: 1000, melt: 1700, eps: 0.6 },
  carbon: { name: ['Węgiel z żywicą', 'Carbon fibre'], rho: 1600, E: 65e9, st: 450e6, al: 2e-6, c: 1000, soft: 430, melt: 620, eps: 0.85 }, cork: { name: ['Aluminium z osłoną korkową', 'Aluminium under cork'], rho: 2700, E: 70e9, st: 270e6, al: 23.6e-6, c: 900, soft: 500, melt: 855, eps: 0.8, cork: 0.004 },
};
export const DEF = {
  sounding: { site: 'andoya', payload: 10, coreProp: 70, coreThrust: 3.9, boosters: 2, boostProp: 38, boostThrust: 14.2, span: 230, chord: 330, finT: 8, cant: 0.3, mat: 'alu', skin: 2.2, noseMat: 'cork', noseR: 12, elev: 83, wind: 4, jet: 20, windTo: 90, sepAlt: 70, drogue: 6, main: 3, chute: 3.4 },
  orbital: { site: 'mahia', payload: 150, alt: 500, inc: 97.4, prop1: 9250, prop2: 2050, engines: 9, thrust: 25.8, kick: 9, throttle: 100, mat: 'carbon', skin: 3, fairing: true, wind: 4, jet: 25, windTo: 90 },
};
export const RANGE = {
  sounding: { payload: [0, 40, 1], coreProp: [30, 110, 1], coreThrust: [2, 8, 0.1], boostProp: [15, 50, 1], boostThrust: [5, 25, 0.1], span: [120, 380, 5], chord: [200, 480, 5], finT: [3, 14, 0.5], cant: [0, 1.5, 0.05], skin: [0.6, 5, 0.1], noseR: [3, 40, 1], elev: [70, 89, 0.5], wind: [0, 15, 0.5], jet: [0, 70, 1], windTo: [0, 359, 1], sepAlt: [50, 95, 1], drogue: [3, 12, 0.5], main: [0.5, 5, 0.1], chute: [1.5, 7, 0.1] },
  orbital: { payload: [0, 600, 5], alt: [200, 1000, 10], inc: [0, 110, 0.1], prop1: [5000, 9600, 50], prop2: [1000, 2300, 10], engines: [5, 9, 1], thrust: [18, 32, 0.1], kick: [0.5, 12, 0.1], throttle: [60, 100, 1], skin: [1, 6, 0.1], wind: [0, 15, 0.5], jet: [0, 90, 1], windTo: [0, 359, 1] },
};
export const CHOICE = { sounding: { site: ['andoya', 'ustka', 'kourou', 'mahia'], boosters: [0, 2, 4], mat: ['alu', 'steel', 'carbon'], noseMat: ['alu', 'steel', 'cork'] }, orbital: { site: ['mahia', 'kourou', 'canaveral', 'andoya'], mat: ['carbon', 'alu', 'steel'], fairing: [true, false] } };
export function normalize(kind, o = {}) { const D = { ...DEF[kind] }; for (const k in RANGE[kind]) if (Number.isFinite(o[k])) D[k] = Math.max(RANGE[kind][k][0], Math.min(RANGE[kind][k][1], o[k])); for (const k in CHOICE[kind]) if (CHOICE[kind][k].includes(o[k])) D[k] = o[k]; if (kind === 'orbital') D.inc = Math.max(D.inc, Math.abs(SITES[D.site].lat) + 0.05); return D; }
const shell = (M, r, L, t) => 2 * Math.PI * r * L * t * M.rho;
function sounding(D) {
  const M = MATS[D.mat], r = 0.115, t = D.skin / 1000, U = [], LP = D.coreProp / 70 * 1.75, y1 = 0.35 + LP + 0.35;   // silnik, zbiornik i ziarno, elektronika
  const F = { n: 4, s: D.span / 1000, cr: D.chord / 1000, ct: D.chord / 1000 * 0.55, sw: D.chord / 1000 * 0.45, t: D.finT / 1000, y: 0.02, cant: D.cant * Math.PI / 180, mat: M }; F.S = (F.cr + F.ct) / 2 * F.s; F.mf = F.S * F.t * M.rho * 0.55;   // żebra i pustki wewnątrz
  U.push({ id: 'core', y0: 0, y1, r, dry: 25 + 0.2 * D.coreProp + shell(M, r, y1, t) + 4 * F.mf, prop: D.coreProp, tank: [0.3, 0.3 + LP], eng: { Fv: D.coreThrust * 1000 * 1.07, isp: 252, ae: 0.0062, fade: 0.18, flame: 'hybrid' }, fins: F, skin: t, M });
  U.push({ id: 'payload', y0: y1, y1: y1 + 1.2, r, dry: 14 + D.payload + shell(M, r, 1.2, t), prop: 0, skin: t, M, bay: true }, { id: 'nose', y0: y1 + 1.2, y1: y1 + 2.15, r, nose: 0.95, rn: D.noseR / 1000, dry: 3.5 + shell(MATS[D.noseMat], r * 0.6, 0.8, 0.002), prop: 0, skin: 0.002, M: MATS[D.noseMat] });
  const L = D.boostProp / 38 * 1.35; for (let i = 0; i < D.boosters; i++) { const a = i / D.boosters * 2 * Math.PI + Math.PI / 4; U.push({ id: 'boost' + i, booster: true, y0: 0.05, y1: 0.05 + L + 0.65, r: 0.085, off: [Math.cos(a) * 0.205, Math.sin(a) * 0.205], nose: 0.35, rn: 0.02, dry: 8 + 0.24 * D.boostProp, prop: D.boostProp, tank: [0.25, 0.25 + L], solid: true, eng: { Fv: D.boostThrust * 1000 * 1.09, isp: 246, ae: 0.0109, fade: 0.12, flame: 'solid' }, skin: 0.003, M: MATS.alu }); }
  return { units: U, L: y1 + 2.15, r, rail: 10, guided: false };
}
function orbital(D) {
  const M = MATS[D.mat], r = 0.6, t = D.skin / 1000, U = [], A = Math.PI * r * r * 0.93, V1 = D.prop1 / 1030 / A, V2 = D.prop2 / 1030 / A, y1 = 1.0 + V1 + 1.6, y2 = y1 + 0.35 + V2 + 0.45, n = D.engines, k = shell(M, r, 1, t) - shell(MATS.carbon, r, 1, 0.003);
  U.push({ id: 's1', y0: 0, y1, r, dry: 510 + 38 * n + 0.0053 * D.prop1 + k * y1, prop: D.prop1, tank: [1.0, 1.0 + V1], liquid: true, eng: { n, Fv: D.thrust * 1000 * n, isp: 311, ae: 0.0415 * n, gimbal: 5, flame: 'kero', throttle: true }, skin: t, M });
  U.push({ id: 's2', y0: y1, y1: y2, r, dry: 215 + 0.0073 * D.prop2 + k * (y2 - y1), prop: D.prop2, tank: [y1 + 0.35, y1 + 0.35 + V2], liquid: true, eng: { n: 1, Fv: D.thrust * 1000, isp: 343, ae: 0.0, gimbal: 5, flame: 'kero', vac: true }, skin: t, M });
  U.push({ id: 'kick', y0: y2, y1: y2 + 0.45, r: 0.45, dry: 30, prop: 35, tank: [y2 + 0.1, y2 + 0.35], eng: { n: 1, Fv: 120, isp: 310, ae: 0, gimbal: 5, flame: 'kick', vac: true }, skin: 0.003, M: MATS.carbon }, { id: 'payload', y0: y2 + 0.45, y1: y2 + 1.35, r: 0.4, dry: Math.max(1, D.payload), prop: 0, skin: 0.003, M: MATS.alu, sat: true });
  if (D.fairing) U.push({ id: 'fair', y0: y2, y1: y2 + 2.5, r, nose: 1.5, rn: 0.12, dry: 44, prop: 0, skin: 0.004, M: MATS.carbon, shell: true });
  return { units: U, L: D.fairing ? y2 + 2.5 : y2 + 1.35, r, rail: 0, guided: true };
}
export function vehicle(kind, o) { const D = normalize(kind, o), V = (kind === 'sounding' ? sounding : orbital)(D); V.kind = kind; V.D = D; V.site = SITES[D.site]; V.m0 = V.units.reduce((s, u) => s + u.dry + u.prop, 0); return V; }
