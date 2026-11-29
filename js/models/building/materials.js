// BuildKit — dane i wygląd materiałów budowlanych laboratorium materiałów budowlanych. Wymiary w metrach, masy z gęstości.
// Wygląd z MatKit (js/render/materials/matkit.js): ceramika i silikaty — powierzchnia porowata (rodzaj concrete z barwą
// cegły), drewno — słoje wzdłuż długości (wood, 1 deska na kafelek), zaprawa i beton — concrete. UV w metrach
// (kafelek MatKit = tile m), więc tekstura ma tę samą gęstość na każdym elemencie.
//   BRICKS — rodzaje cegieł (format NF 250 × 120 × 65 mm), FORMATS — cała, ¾, ½, ¼ (w modułach 65 mm: 4, 3, 2, 1)
//   MORTAR — zaprawa cementowo-wapienna, WOODS — gatunki drewna, BOARD_SIZES, FLOORS — posadzki
// Drewno: kafelek MatKit 2 m z 8 deskami po 0,25 m, bez łączeń czołowych (butt: 0) — element bierze UV z wnętrza
// jednej deski kafelka (woodUV w elements.js), więc nie widać na nim łączeń tekstury; kafelek powtarza się bez szwu.
//   mat(key) → materiał (cache), brickMats(type) → [warianty barwy], mortarMat, woodMat, floorMat, groutMat, slabMat
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial } from '../../render/materials/matkit.js';

export const MODULE = 0.065, COURSE = 0.075, JOINT = 0.010;   // siatka murarska: 65 mm w planie, warstwa 75 mm (65 + spoina 10)
export const FORMATS = { 1: { cells: 4, name: 'cała', nameEn: 'whole', L: 0.25 }, 0.75: { cells: 3, name: '¾ (dziewiątka)', nameEn: '¾ (three-quarter)', L: 0.185 }, 0.5: { cells: 2, name: '½ (połówka)', nameEn: '½ (half bat)', L: 0.12 }, 0.25: { cells: 1, name: '¼ (ćwiartka)', nameEn: '¼ (quarter)', L: 0.055 } };
// ρ — gęstość brutto kg/m³, fb — wytrzymałość na ściskanie MPa, lam — λ W/(m·K), abs — nasiąkliwość %, holes — otwory
export const BRICKS = {
  full: { name: 'Cegła pełna ceramiczna', nameEn: 'Solid clay brick', rho: 1800, fb: 15, lam: 0.77, abs: 16, holes: null, look: { kind: 'concrete', color: '#ad5a3e', color2: '#7a3524', tile: 0.5, roughness: 0.88, metalness: 0, pores: 0.55, wear: 0.25, dirt: 0.12 }, tints: ['#ffffff', '#f2dcd2', '#ffe8de', '#e8c9bd', '#fff2ea'] },
  perforated: { name: 'Cegła dziurawka', nameEn: 'Perforated brick (round holes)', rho: 1400, fb: 10, lam: 0.6, abs: 18, holes: 'round', look: { kind: 'concrete', color: '#a5543a', color2: '#733422', tile: 0.5, roughness: 0.88, metalness: 0, pores: 0.5, wear: 0.2, dirt: 0.1 }, tints: ['#ffffff', '#f4dfd5', '#ffe9e0', '#ecd0c4'] },
  grid: { name: 'Cegła kratówka', nameEn: 'Perforated brick (grid of holes)', rho: 1350, fb: 15, lam: 0.56, abs: 18, holes: 'grid', look: { kind: 'concrete', color: '#a85a3e', color2: '#7a3a26', tile: 0.5, roughness: 0.86, metalness: 0, pores: 0.45, wear: 0.18, dirt: 0.08 }, tints: ['#ffffff', '#f6e2d8', '#efd5c9'] },
  clinker: { name: 'Cegła klinkierowa', nameEn: 'Clinker brick', rho: 2000, fb: 45, lam: 0.9, abs: 5, holes: null, look: { kind: 'concrete', color: '#5c2a1f', color2: '#2f1510', tile: 0.5, roughness: 0.62, metalness: 0, pores: 0.25, wear: 0.1, dirt: 0.05 }, tints: ['#ffffff', '#e6d6d2', '#f7e9e4', '#d9c5bf'] },
  silicate: { name: 'Cegła silikatowa (wapienno-piaskowa)', nameEn: 'Calcium silicate brick', rho: 1850, fb: 20, lam: 0.9, abs: 14, holes: null, look: { kind: 'concrete', color: '#e4e0d4', color2: '#bdb8aa', tile: 0.5, roughness: 0.9, metalness: 0, pores: 0.35, wear: 0.1, dirt: 0.1 }, tints: ['#ffffff', '#f4f2ec', '#e9e6de'] },
  salvage: { name: 'Cegła rozbiórkowa (ręcznie formowana)', nameEn: 'Reclaimed brick (hand-moulded)', rho: 1700, fb: 12, lam: 0.75, abs: 20, holes: null, look: { kind: 'concrete', color: '#8c4630', color2: '#4a2418', tile: 0.5, roughness: 0.92, metalness: 0, pores: 0.7, wear: 0.6, dirt: 0.55 }, tints: ['#ffffff', '#e0cbc0', '#f5ddd2', '#cdb3a6', '#ead3c6'] },
};
export const BRICK = { L: 0.25, W: 0.12, H: 0.065 };
// zaprawa cementowo-wapienna M5 (1 : 1 : 6), suchej mieszanki ok. 1,9 kg na litr zaprawy
export const MORTAR = { name: 'Zaprawa cementowo-wapienna M5', nameEn: 'Cement-lime mortar M5', rho: 1800, dryKgPerL: 1.9, look: { kind: 'concrete', color: '#b7b1a4', color2: '#8f897c', tile: 0.4, roughness: 0.95, metalness: 0, pores: 0.8, wear: 0.05, dirt: 0.1 } };
export const WOODS = {
  pine: { name: 'Sosna', nameEn: 'Pine', rho: 520, look: { kind: 'wood', color: '#c9a067', color2: '#8a5a2c', tile: 2, roughness: 0.72, metalness: 0, planks: 8, butt: 0, grain: 0.75, wear: 0.05, dirt: 0.05 } },
  spruce: { name: 'Świerk', nameEn: 'Spruce', rho: 450, look: { kind: 'wood', color: '#dcc28f', color2: '#a98451', tile: 2, roughness: 0.72, metalness: 0, planks: 8, butt: 0, grain: 0.55, wear: 0.05, dirt: 0.05 } },
  larch: { name: 'Modrzew', nameEn: 'Larch', rho: 590, look: { kind: 'wood', color: '#c2814f', color2: '#7a4322', tile: 2, roughness: 0.7, metalness: 0, planks: 8, butt: 0, grain: 0.85, wear: 0.05, dirt: 0.05 } },
  oak: { name: 'Dąb', nameEn: 'Oak', rho: 700, look: { kind: 'wood', color: '#a98257', color2: '#5e4227', tile: 2, roughness: 0.68, metalness: 0, planks: 8, butt: 0, grain: 0.6, wear: 0.05, dirt: 0.05 } },
};
// posadzki: L × W × t (m), fuga (m), ρ; tile — wygląd
export const FLOORS = {
  gres60: { name: 'Gres 60 × 60 cm', nameEn: 'Porcelain tile 60 × 60 cm', L: 0.6, W: 0.6, t: 0.01, joint: 0.003, rho: 2350, look: { kind: 'concrete', color: '#5f5c58', color2: '#3f3d3a', tile: 0.6, roughness: 0.4, metalness: 0, pores: 0.08, wear: 0.02, dirt: 0.02 }, grout: '#5d5b57' },
  terracotta: { name: 'Terakota 30 × 30 cm', nameEn: 'Terracotta tile 30 × 30 cm', L: 0.3, W: 0.3, t: 0.009, joint: 0.005, rho: 2000, look: { kind: 'concrete', color: '#b2643f', color2: '#7f3f24', tile: 0.3, roughness: 0.7, metalness: 0, pores: 0.3, wear: 0.08, dirt: 0.06 }, grout: '#a39b8d' },
  oakBoard: { name: 'Deska podłogowa dębowa 1200 × 140 mm', nameEn: 'Oak floorboard 1200 × 140 mm', L: 1.2, W: 0.14, t: 0.021, joint: 0, rho: 700, wood: 'oak', stagger: true },
  laminate: { name: 'Panel laminowany 1285 × 192 mm', nameEn: 'Laminate panel 1285 × 192 mm', L: 1.285, W: 0.192, t: 0.008, joint: 0, rho: 850, look: { kind: 'wood', color: '#b89874', color2: '#7a5a3a', tile: 2, roughness: 0.5, metalness: 0, planks: 8, butt: 0, grain: 0.45, wear: 0, dirt: 0 }, stagger: true },
  parquet: { name: 'Klepka parkietowa dębowa 400 × 70 mm', nameEn: 'Oak parquet block 400 × 70 mm', L: 0.4, W: 0.07, t: 0.022, joint: 0, rho: 700, wood: 'oak', stagger: true },
};
export const BOARD = { t: [0.019, 0.025, 0.032, 0.038, 0.05], w: [0.1, 0.125, 0.15, 0.2], L: [1, 1.5, 2, 2.5, 3, 4] };

const CACHE = new Map();
// materiał z opisu MatKit; mapy w metrach: powtórzenie 1 / tile (UV elementów są w metrach)
export function mat(key, look, tint = null) {
  const k = key + (tint || '');
  if (CACHE.has(k)) return CACHE.get(k);
  const base = CACHE.get(key + '#base') || (() => { const m = makeMaterial(look, { res: look.kind === 'wood' ? 1024 : 512 }).material, s = 1 / (m.userData.tile || look.tile || 1); for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(s, s); } CACHE.set(key + '#base', m); return m; })();
  const m = tint ? base.clone() : base; if (tint) m.color = new THREE.Color(tint);
  CACHE.set(k, m); return m;
}
export const brickMats = (type) => BRICKS[type].tints.map((c, i) => mat('brick:' + type, BRICKS[type].look, i ? c : null));
export const mortarMat = () => mat('mortar', MORTAR.look);
export const woodMat = (sp) => mat('wood:' + sp, WOODS[sp].look);
export function floorMat(type) { const F = FLOORS[type]; return F.wood ? woodMat(F.wood) : mat('floor:' + type, F.look); }
export const groutMat = (type) => { const k = 'grout:' + type; if (!CACHE.has(k)) { const m = mortarMat().clone(); m.color = new THREE.Color(FLOORS[type].grout || '#8a857c'); CACHE.set(k, m); } return CACHE.get(k); };
export const slabMat = () => mat('slab', { kind: 'concrete', color: '#a7a399', color2: '#77736a', tile: 2, roughness: 0.92, metalness: 0, pores: 0.5, wear: 0.2, dirt: 0.25 });
