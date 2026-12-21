// Kuźnia — z widoku pierwszej osoby: piec gazowy, kowadło, hartowanie (olej, woda), stół (szlif, piekarnik, trawienie).
// Stal z pierwiastków (js/behaviors/forge/steel.js), kęs z warstw (js/behaviors/forge/billet.js), obraz kęsa z żarem,
// zgorzeliną, wzorem damastu i barwami nalotowymi (js/render/forge/billet-mesh.js), narzędzia
// (js/models/workshop/forge-tools.js), ręce z przegubami (js/models/human/fps-hands.js).
// Sterowanie (właściciel, 2026-12-21): myszka prowadzi młot i pokazuje miejsce uderzenia, A / D — obrót między piecem,
// kowadłem, hartowaniem i stołem; przy kowadle W / S — przesuw kęsa po kowadle, Q / E — słabiej / mocniej (zamach);
// w piecu i przy zbiorniku W / S — góra / dół (głębiej / płycej, wynurz / zanurz). Kucie na rogu kowadła (gięcie,
// wyciąganie), szlifierka taśmowa ze skosem ostrza pod zadanym kątem i ocena wyrobu (właściciel, 2026-12-21).
// Jednostki: metry, kilogramy, sekundy, °C. Światła sceny w luksach × 0,01; żar w cd/m² × 0,01 (te same jednostki).
// Dla AI: ForgeApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { worldUV } from '../../models/workshop/stone-saw.js';
import { makeAnvil, makeHammer, makeTongs, makeGasForge, makeQuench, makeBench, HAMMERS } from '../../models/workshop/forge-tools.js';
import { makeArm, POSES, lerpPose } from '../../models/human/fps-hands.js';
import { STEELS, ALLOY, LIMITS, ELEMENT_Z, critical, flowStress, fullComp, iron } from '../../behaviors/forge/steel.js';
import { createBillet } from '../../behaviors/forge/billet.js';
import { createBilletMesh } from '../../render/forge/billet-mesh.js';
import { glow } from '../../render/forge/optics.js';
import { drawPeriodicTable } from '../../render/atoms/table.js';
import { element } from '../../models/atoms/elements.js';
import { mixer } from '../../audio/mixer.js';
import { start as sfxStart, play as sfxPlay } from '../../audio/sfx/sfxkit.js';
import { loadState } from '../shared/saved.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const num = (v, d = 0) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d).replace('.', T(',', '.')));
const KEY = 'tornado.forge.v1';
const BEVELS = [10, 12.5, 15, 17.5, 20, 22.5, 25, 30];   // kąty przyrządu do szlifu skosu (na stronę), stopnie
const compOk = (v) => v && typeof v === 'object' && ALLOY.every((k) => v[k] === undefined || (typeof v[k] === 'number' && v[k] >= LIMITS[k][0] && v[k] <= LIMITS[k][1]));
const S = loadState(KEY, {
  compA: { ...STEELS['1084'].comp }, compB: { ...STEELS['15N20'].comp }, nameA: '1084', nameB: '15N20', layers: 15, tA: 2.5, tB: 1.2, width: 38, length: 100, single: false,
  hammer: 'cross', face: 'flat', valve: 0.85, medium: 'oil', speed: 1, sound: true, grindT: 0, etchMin: 10, ovenT: 200, ovenMin: 60, twist: 3,
  hornD: 30, gSide: 'top', gd: 0.5, bevelSide: 1, bevelAngle: 20, bevelTe: 0.5, bevelFaces: 'both',
}, { compA: compOk, compB: compOk, layers: (v) => Number.isInteger(v) && v >= 3 && v <= 41, tA: (v) => v >= 0.5 && v <= 6, tB: (v) => v >= 0.3 && v <= 6, width: (v) => v >= 15 && v <= 60, length: (v) => v >= 50 && v <= 200,
  hammer: Object.keys(HAMMERS), face: ['flat', 'peen', 'peenAlong'], valve: (v) => v >= 0 && v <= 1, medium: ['oil', 'water'], speed: [1, 5, 20], sound: (v) => typeof v === 'boolean',
  grindT: (v) => v >= 0 && v <= 30, etchMin: (v) => v >= 1 && v <= 60, ovenT: (v) => v >= 100 && v <= 650, ovenMin: (v) => v >= 5 && v <= 240, twist: (v) => v >= 0.5 && v <= 10,
  hornD: (v) => v >= 16 && v <= 52, gSide: ['top', 'bottom', 'near', 'far', 'tip', 'tang'], gd: (v) => v >= 0.1 && v <= 5, bevelSide: [1, -1],
  bevelAngle: (v) => BEVELS.includes(v), bevelTe: (v) => v >= 0.1 && v <= 1.5, bevelFaces: ['both', 'top', 'bottom'] });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
translateDom();

/* ---------------- renderer, warsztat ---------------- */
const LUX = 0.01;   // jednostka sceny na 1 lx (światła) i na 1 cd/m² (żar, wnętrze pieca)
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.02, 30);
const look = new LookPipeline(renderer);   // ACES (tone 0): jasny żar zostaje pomarańczowo-żółty (AgX przesuwa nasycone czerwienie w róż)
 look.set({ ...LOOK_PRESETS.clean, tone: 0, exposure: 1.1, bloom: 0.35, vignette: 0.45, grain: 0.05 });
scene.background = new THREE.Color(0x0d0d0e);
const mat = (key, over = {}) => makeMaterial({ ...PRESETS[key], ...over }).material;
const MATS = {
  floor: mat('concrete', { color: '#77746c', color2: '#4f4d48', dirt: 0.6 }), brick: mat('brick', { color: '#7a3e2c', dirt: 0.5 }),
  iron: mat('plate', { kind: 'metal', color: '#45494c', color2: '#2a2c2e', roughness: 0.5, metalness: 0.9, wear: 0.3, dirt: 0.3, rivets: 0 }),
  face: mat('brushed', { color: '#a9adb1', roughness: 0.25 }), steel: mat('brushed'),
  wood: mat('planks', { color: '#6e5136', color2: '#3d2b1a', planks: 1, grain: 0.9, tile: 0.6 }), hickory: mat('planks', { color: '#c29a68', color2: '#8a6640', planks: 1, grain: 0.8, tile: 0.4 }),
  plank: mat('planks', { tile: 1.2 }), paint: mat('hull', { color: '#2e3134', color2: '#1d1f21', wear: 0.4, dirt: 0.5, rust: 0.15 }),
  galv: mat('aluminium', { color: '#a7abad', roughness: 0.45, dirt: 0.3 }), refractory: mat('plaster', { color: '#d6ccbb', color2: '#b8ab95' }),
};
const plane = (w, h, m, tile) => { const g = worldUV(new THREE.PlaneGeometry(w, h), tile); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o; };
{
  const floor = plane(8, 8, MATS.floor, 3); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  for (const [x, z, ry] of [[0, -1.6, 0], [-2.2, 0.4, Math.PI / 2], [2.2, 0.4, -Math.PI / 2], [0, 2.6, Math.PI]]) { const w = plane(6, 3.4, MATS.brick, 1.5); w.position.set(x, 1.7, z); w.rotation.y = ry; scene.add(w); }
}
// światło: okno po lewej z tyłu (dzień pochmurny, w kuźni przyciemnionej ok. 150 lx), żarówka nad kowadłem
const hemi = new THREE.HemisphereLight(0xd9dde2, 0x3a3027, 120 * LUX); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xe8ecf2, 250 * LUX); sun.position.set(-1.8, 2.6, 1.5); sun.target.position.set(0, 0.8, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 6 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
scene.add(sun, sun.target);
const bulb = new THREE.PointLight(0xffd9a8, 60 * LUX * 10, 0, 2); bulb.position.set(0.1, 2.4, 0.1); scene.add(bulb);   // żarówka ok. 60 W: ok. 70 cd
{ // mapa otoczenia: ceglany pokój z oknem (odbicia na stali)
  const pm = new THREE.PMREMGenerator(renderer), room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(6, 3, 6), new THREE.MeshBasicMaterial({ color: 0x3a2a24, side: THREE.BackSide })));
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe6f0).multiplyScalar(2.5) })); w.position.set(-2.9, 1.2, 0.5); w.rotation.y = Math.PI / 2; room.add(w);
  scene.environment = pm.fromScene(room, 0.02).texture;
  scene.environmentIntensity = 0.5;
}

/* ---------------- stanowiska ---------------- */
// kowal stoi w jednym miejscu i obraca się: piec z lewej, kowadło przed sobą, zbiorniki z prawej, stół z tyłu
const EYE = new THREE.Vector3(0, 1.62, 0.52);   // x zmienia się przy pracy na rogu (placeCamera)
const anvil = makeAnvil(MATS); anvil.group.position.set(0, 0, -0.05); scene.add(anvil.group);
const FACE_Y = anvil.faceY;
// róg kowadła (oś wzdłuż x świata): miejsce kęsa na rogu wybiera się średnicą rogu w tym miejscu
const HORN = anvil.horn, AZ = anvil.group.position.z;
const hornX = () => HORN.xOfR(S.hornD / 2000);
const hornSurf = (wx, dz) => { const r = HORN.r(wx); return Math.abs(dz) < r ? HORN.axisY(wx) + Math.sqrt(r * r - dz * dz) : -Infinity; };
const forge = makeGasForge(MATS); forge.group.rotation.y = Math.PI / 2; forge.group.position.set(-0.78, 0, 0.5); scene.add(forge.group);
const oil = makeQuench(MATS, 'oil'), water = makeQuench(MATS, 'water');
const stand = new THREE.Mesh(worldUV(new THREE.BoxGeometry(0.75, 0.45, 0.4), 0.4), MATS.paint); stand.position.set(0.82, 0.225, 0.52); stand.castShadow = stand.receiveShadow = true; scene.add(stand);
oil.group.position.set(0.82, 0.45, 0.42); oil.group.rotation.y = -Math.PI / 2; scene.add(oil.group);   // pokrywa na zawiasie od strony ściany, nie od kowala
water.group.position.set(0.82, 0.45, 0.85); scene.add(water.group);
const bench = makeBench(MATS); bench.group.position.set(0, 0, 1.08); bench.group.rotation.y = Math.PI; scene.add(bench.group);
for (const g of [anvil.group, forge.group, oil.group, water.group, bench.group]) g.traverse((o) => { if (o.isMesh && o.name !== 'forgeLining') { o.castShadow = true; o.receiveShadow = true; } });
const STATIONS = ['anvil', 'quench', 'bench', 'forge'];   // w kółko: D — obrót w prawo (o 90°), A — w lewo
const YAW = { forge: Math.PI / 2, anvil: 0, quench: -Math.PI / 2, bench: Math.PI };
const SNAME = { forge: ['Piec', 'Forge'], anvil: ['Kowadło', 'Anvil'], quench: ['Hartowanie', 'Quench'], bench: ['Stół', 'Bench'] };

// wnętrze pieca: świeci w temperaturze ścian (prawo Plancka, emisyjność wyłożenia ok. 0,9 — szacunek)
const FG = { T: 600 + 750 * S.valve, set: 600 + 750 * S.valve };
const forgeLight = new THREE.PointLight(0xff8a40, 0, 0, 2); scene.add(forgeLight);
function forgeLook() {
  const g = glow(FG.T, 0.9), L = g.L * LUX;
  forge.lining.material.emissive.setRGB(g.rgb[0] * L, g.rgb[1] * L, g.rgb[2] * L);
  // światło z otworu: natężenie [cd] ≈ luminancja × pole otworu (Ø 15 cm), barwa z widma
  forgeLight.intensity = g.L * Math.PI * 0.075 ** 2 * LUX; const m = Math.max(...g.rgb) || 1; forgeLight.color.setRGB(g.rgb[0] / m, g.rgb[1] / m, g.rgb[2] / m);
}

/* ---------------- kęs ---------------- */
let billet = null, view = null, lastBlow = null, cutMsg = '', inspection = null;
const BL = { station: 'anvil', place: 'face', hx: 0, from: null, fade: 1, rot: 0, slide: 0.03, depth: 0.12, dip: 0, M: new THREE.Matrix4() };
function newBillet() {
  const steels = [{ name: S.nameA, comp: fullComp(S.compA) }, { name: S.nameB, comp: fullComp(S.compB) }];
  const stack = [];
  const n = S.single ? 1 : S.layers;
  if (S.single) stack.push({ s: 0, t: S.tA * 4 / 1000 });
  else for (let q = 0; q < n; q++) stack.push({ s: q % 2, t: (q % 2 ? S.tB : S.tA) / 1000 });
  if (view) { scene.remove(view.mesh); view.dispose(); }
  billet = createBillet({ steels, stack, L: S.length / 1000, W: S.width / 1000 });
  view = createBilletMesh(billet, { glowK: LUX });
  scene.add(view.mesh); view.mesh.matrixAutoUpdate = false;
  lastBlow = null; cutMsg = ''; inspection = null; BL.rot = 0; BL.slide = 0.03; BL.place = 'face'; BL.depth = 0.12; BL.dip = 0; BL.station = 'anvil'; BL.fade = 1; SIM.t = 0;
  ui.billet(); ui.steel();
}

// położenie kęsa w świecie na stanowisku: oś kęsa (x układu kęsa), kierunek grubości i miejsce
const _m = new THREE.Matrix4(), _v = new THREE.Vector3();
function poseOf(st) {
  const P = billet.P, N = billet.N, M = new THREE.Matrix4(), rx = new THREE.Matrix4().makeRotationX(BL.rot * Math.PI / 2);
  // podstawa: x kęsa → oś, z kęsa → góra
  let X, Z;
  const onHorn = st === 'anvil' && BL.place === 'horn';
  if (onHorn) { X = new THREE.Vector3(0, 0, -1); Z = new THREE.Vector3(0, 1, 0); }   // w poprzek rogu, kleszcze przy kowalu
  else if (st === 'anvil') { X = new THREE.Vector3(1, 0, 0); Z = new THREE.Vector3(0, 1, 0); }
  else if (st === 'forge') { X = new THREE.Vector3(-1, 0, 0); Z = new THREE.Vector3(0, 1, 0); }
  else if (st === 'quench') { X = new THREE.Vector3(0, -1, 0); Z = new THREE.Vector3(1, 0, 0); }
  else { X = new THREE.Vector3(-1, 0, 0); Z = new THREE.Vector3(0, 1, 0); }
  const Y = new THREE.Vector3().crossVectors(Z, X);
  M.makeBasis(X, Y, Z).multiply(st === 'anvil' ? rx : new THREE.Matrix4());
  // obrys kęsa w tym ustawieniu (bez przesunięcia)
  let mn = new THREE.Vector3(Infinity, Infinity, Infinity), mx = new THREE.Vector3(-Infinity, -Infinity, -Infinity), xmin = Infinity, xmax = -Infinity;
  for (let n = 0; n < N; n += 3) { _v.set(P[n * 3], P[n * 3 + 1], P[n * 3 + 2]).applyMatrix4(M); mn.min(_v); mx.max(_v); xmin = Math.min(xmin, P[n * 3]); xmax = Math.max(xmax, P[n * 3]); }
  const c = mn.clone().add(mx).multiplyScalar(0.5), L = xmax - xmin;
  let at;
  if (onHorn) {
    // przekrój x = BL.hx nad osią rogu; kęs opiera się o róg (najwyższy punkt styku z powierzchnią stożka)
    BL.hx = clamp(BL.hx, xmin + 0.004, xmax - 0.004);
    const Tz = AZ + BL.hx, Tx = hornX() - c.x; let Ty = -Infinity;
    for (let n = 0; n < N; n++) { _v.set(P[n * 3], P[n * 3 + 1], P[n * 3 + 2]).applyMatrix4(M); const sf = hornSurf(_v.x + Tx, _v.z + Tz - AZ); if (sf > -Infinity) Ty = Math.max(Ty, sf - _v.y); }
    if (!(Ty > -Infinity)) Ty = HORN.top(hornX()) - mn.y;
    at = new THREE.Vector3(Tx, Ty + 0.0002, Tz);
  } else if (st === 'anvil') at = new THREE.Vector3(BL.slide - c.x, FACE_Y + 0.0002 - mn.y, -0.05 - c.z);
  else if (st === 'forge') { const mouthX = forge.group.position.x + forge.chamber.len / 2; at = new THREE.Vector3(mouthX - BL.depth + L / 2 - c.x, forge.y - c.y, forge.group.position.z - c.z); }
  else if (st === 'quench') { const tank = S.medium === 'oil' ? oil : water, top = tank.group.position.y + tank.level; at = new THREE.Vector3(tank.group.position.x - c.x, top + 0.06 - BL.dip - mn.y, tank.group.position.z - c.z); }
  else at = new THREE.Vector3(0.02 - c.x, bench.top + 0.0002 - mn.y, 0.86 - c.z);
  return M.premultiply(new THREE.Matrix4().makeTranslation(at.x, at.y, at.z));
}
const _p = [new THREE.Vector3(), new THREE.Vector3()], _q = [new THREE.Quaternion(), new THREE.Quaternion()], _s = new THREE.Vector3();
function blendM(A, B, s) { A.decompose(_p[0], _q[0], _s); B.decompose(_p[1], _q[1], _s); return new THREE.Matrix4().compose(_p[0].lerp(_p[1], s), _q[0].slerp(_q[1], s), new THREE.Vector3(1, 1, 1)); }
function placeBillet(dt) {
  const target = poseOf(BL.station);
  if (BL.fade < 1) { BL.fade = Math.min(1, BL.fade + dt / 0.7); BL.M.copy(blendM(BL.from, target, ease(BL.fade))); }
  else BL.M.copy(target);
  view.mesh.matrix.copy(BL.M); view.mesh.matrixWorldNeedsUpdate = true;
}
function goStation(st, turn = 0) {
  if (st === BL.station || !STATIONS.includes(st)) return;
  BL.from = BL.M.clone(); BL.fade = 0; BL.station = st; hammerUp = 0.12;
  // obrót zawsze o ćwierć w stronę klawisza (A — w lewo, D — w prawo), bez zawracania przez pełny obrót
  if (turn) cam.yawTo += turn * Math.PI / 2;
  else { let d = YAW[st] - cam.yawTo; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yawTo += d; }
  ui.billet();
}
const turnStation = (dir) => { const i = STATIONS.indexOf(BL.station), n = STATIONS.length; goStation(STATIONS[(i - dir + n) % n], dir); };

/* ---------------- otoczenie kolumn kęsa (ciepło) ---------------- */
// piec: gaz i ściany w temperaturze pieca (h = 30 W/(m²K), szacunek dla płomienia w piecu gazowym); powietrze:
// konwekcja swobodna h = 10 W/(m²K); kowadło: styk spodu ze stalą (h = 500 W/(m²K) — szacunek dla styku pod ciężarem
// kęsa); zbiornik: Grossmann H = h/2k (k ≈ 25 W/(mK)): olej H ≈ 0,3 in⁻¹ → 590 W/(m²K), woda H ≈ 1 in⁻¹ → 1970 W/(m²K).
const AIR = { Tg: 20, h: 10, Trad: 20 };
const QUENCH = { oil: { T: 50, h: 590 }, water: { T: 20, h: 1970 } };
const OVEN = { on: false };
function envFn() {
  const M = BL.M, st = BL.fade < 1 ? 'move' : BL.station;
  const inv = new THREE.Matrix4().copy(forge.group.matrixWorld).invert(), tank = S.medium === 'oil' ? oil : water, top = tank.group.position.y + tank.level;
  const v = new THREE.Vector3();
  return (c, geo) => {
    if (OVEN.on) return { Tg: S.ovenT, h: 15, Trad: S.ovenT };
    if (st === 'move' || st === 'bench') return AIR;
    v.set(geo.cx[c], geo.cy[c], geo.cz[c]).applyMatrix4(M);
    if (st === 'forge') { const q = v.clone().applyMatrix4(inv), r = Math.hypot(q.x, q.y - forge.y); if (r < forge.chamber.r && Math.abs(q.z) < forge.chamber.len / 2) return { Tg: FG.T, h: 30, Trad: FG.T }; return AIR; }
    if (st === 'quench') { if (v.y < top) return { Tg: QUENCH[S.medium].T, h: QUENCH[S.medium].h, Trad: QUENCH[S.medium].T }; return AIR; }
    if (st === 'anvil' && BL.place === 'horn') return AIR;   // styk z rogiem to linia — pominięty
    if (st === 'anvil') { const zb = geo.zb[c]; const lift = v.y - FACE_Y - (geo.cz[c] - zb); const on = BL.rot === 0 && lift < 0.0015 && Math.abs(v.x) < 0.15; return on ? { Tg: 20, h: 10, Trad: 20, contact: 500, Tc: 20 } : AIR; }
    return AIR;
  };
}

/* ---------------- młot, kleszcze, ręce ---------------- */
let hammer = null, hammerUp = 0.12, aim = { hit: false, p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0) }, swing = null;
function buildHammer() { if (hammer) scene.remove(hammer.group); hammer = makeHammer(MATS, { kind: S.hammer }); scene.add(hammer.group); hammer.group.matrixAutoUpdate = false; }
const tongs = makeTongs(MATS); scene.add(tongs.group); tongs.group.matrixAutoUpdate = false;
const skin = new THREE.MeshPhysicalMaterial({ color: 0xc58c63, roughness: 0.5, sheen: 0.5, sheenColor: 0xff9e80, sheenRoughness: 0.55, clearcoat: 0.05 });
const nail = new THREE.MeshPhysicalMaterial({ color: 0xe6b9a8, roughness: 0.3, clearcoat: 0.6 });
const sleeve = mat('canvas', { color: '#4a3b2c', color2: '#2e241a' }); for (const t of ['map', 'normalMap', 'roughnessMap']) if (sleeve[t]) { sleeve[t].wrapS = sleeve[t].wrapT = THREE.RepeatWrapping; sleeve[t].repeat.set(4, 5); }
const arms = [makeArm({ side: 1, skin, nail, sleeve }), makeArm({ side: -1, skin, nail, sleeve })];
for (const a of arms) scene.add(a.group);
const GRIP = lerpPose(POSES.relaxed, POSES.fist, 0.82);
const palmC = new THREE.Vector3(0, 0.05, 0.0185);
// dłoń na trzonku: kciuk w stronę głowy (X), palce owinięte w dół (Y), wnętrze dłoni do trzonka (Z); lewa — z odbiciem
function handOn(at, dir, side) {
  const X = dir.clone().normalize(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(X, up).normalize();
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
  const Z = right.clone().multiplyScalar(side > 0 ? -1 : 1), Y = new THREE.Vector3().crossVectors(Z, X).multiplyScalar(side > 0 ? 1 : -1);
  const R = new THREE.Matrix4().makeBasis(side > 0 ? X : X, Y, Z);
  return R.setPosition(at.clone().sub(palmC.clone().applyMatrix4(R)).addScaledVector(Z, -0.02));
}
const bodyM = () => new THREE.Matrix4().makeTranslation(EYE.x, EYE.y, EYE.z).multiply(new THREE.Matrix4().makeRotationY(cam.yaw));
const bodyPt = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(bodyM());
const SHOULDER = (s) => bodyPt(s * 0.2, -0.29, 0.08), POLE = (s) => new THREE.Vector3(s * 0.75, -1, 0.35).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), cam.yaw);

function placeTools(dt) {
  const M = BL.M;
  // koniec kęsa w kleszczach: środek przekroju i = 0 (koniec −x układu kęsa)
  const n0 = billet.id(0, (billet.NY / 2) | 0, (billet.NZ / 2) | 0), tip = new THREE.Vector3(billet.P[n0 * 3] - 0.012, billet.P[n0 * 3 + 1], billet.P[n0 * 3 + 2]).applyMatrix4(M);
  const xAxis = new THREE.Vector3().setFromMatrixColumn(M, 0).normalize(), zAxis = new THREE.Vector3().setFromMatrixColumn(M, 2).normalize();
  // kleszcze: od szczęk w stronę lewej dłoni (lewa przed kowalem, nisko)
  const handL = bodyPt(-0.22, -0.62, -0.32);
  const dirT = handL.clone().sub(tip).normalize();
  const Zt = dirT, Yt = zAxis.clone().addScaledVector(Zt, -zAxis.dot(Zt)).normalize(), Xt = new THREE.Vector3().crossVectors(Yt, Zt);
  tongs.group.matrix.makeBasis(Xt, Yt, Zt).setPosition(tip); tongs.group.matrixWorldNeedsUpdate = true;
  tongs.open((billet._H || 0.02) / 2);
  const gripL = tip.clone().addScaledVector(dirT, 0.4);
  // młot
  const H = hammer.handle;
  let target = aim.hit ? aim.p.clone() : new THREE.Vector3(0.0, FACE_Y + 0.03, -0.05);
  if (BL.station !== 'anvil') target = bodyPt(0.25, -0.75, -0.25);
  let lift = BL.station === 'anvil' ? hammerUp : 0.02;
  if (swing) { swing.t += dt; const s2 = swing.t / swing.dur; lift = swing.from * (1 - s2 * s2); if (s2 >= 1) { lift = 0; strike(); swing = null; } }
  // trzonek: głowa nad celem (uniesiona o „lift”), trzonek od głowy do dłoni — w stronę kowala, w prawo i w dół
  const fwd = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), right = new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)), UP = new THREE.Vector3(0, 1, 0);
  // przy uderzeniu trzonek prawie poziomo (dłoń z prawej, bliżej kowala); zamach — obrót głowy wokół nadgarstka o kąt
  // θ = lift/H (łuk), nadgarstek przy tym trochę się unosi
  const dH = fwd.clone().multiplyScalar(0.85).addScaledVector(right, -0.4).normalize();
  const h0 = target.clone().addScaledVector(UP, 0.056 * Math.cbrt(hammer.mass)), th = Math.min(1.5, lift / H);
  const wrist = h0.clone().addScaledVector(dH, -H).addScaledVector(UP, 0.02 + lift * 0.35);
  const d = dH.clone().multiplyScalar(Math.cos(th)).addScaledVector(UP, Math.sin(th));
  const Zh = d, Yh = UP.clone().multiplyScalar(Math.cos(th)).addScaledVector(dH, -Math.sin(th)), Xh = new THREE.Vector3().crossVectors(Yh, Zh);
  hammer.group.matrix.makeBasis(Xh, Yh, Zh).setPosition(wrist); hammer.group.matrixWorldNeedsUpdate = true;
  const atBench = BL.station === 'bench' && BL.fade >= 1;
  tongs.group.visible = !atBench;
  const restL = bodyPt(-0.2, -0.68, -0.3);
  const Mr = handOn(wrist.clone().addScaledVector(d, 0.07), d, 1), Ml = atBench ? handOn(restL, fwd.clone().addScaledVector(right, 0.3), -1) : handOn(gripL, dirT.clone().negate(), -1);
  arms[0].hand.pose(GRIP); arms[1].hand.pose(GRIP);
  arms[0].update(SHOULDER(1), Mr, POLE(1)); arms[1].update(SHOULDER(-1), Ml, POLE(-1));
}

/* ---------------- celowanie i uderzenie ---------------- */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(0, -0.3);
const marker = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, depthTest: false }));
marker.renderOrder = 10; scene.add(marker);
const peenMarker = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide }));
peenMarker.renderOrder = 10; scene.add(peenMarker);
function updateAim() {
  aim.hit = false; marker.visible = peenMarker.visible = false;
  if (BL.station !== 'anvil' || BL.fade < 1) return;
  ray.setFromCamera(mouse, camera);
  const hits = ray.intersectObject(view.mesh, false);
  // pierwsze trafienie od góry (także pochylona ściana skręconego kęsa) — młot uderza z góry
  const h = hits.find((q) => q.face && new THREE.Vector3().copy(q.face.normal).transformDirection(view.mesh.matrixWorld).y > 0.15);
  if (!h) return;
  aim.hit = true; aim.p.copy(h.point); aim.n.set(0, 1, 0);
  const R = HAMMERS[S.hammer].face / 2;
  // na rogu: nad rogiem (obuch nad osią) — wyciąganie (żółty), obok — gięcie wokół rogu (niebieski)
  aim.bend = BL.place === 'horn' && Math.abs(h.point.z - AZ) >= R;
  const onAnvil = BL.place === 'horn' || (Math.abs(h.point.x - anvil.group.position.x) < 0.15 && Math.abs(h.point.z - anvil.group.position.z) < 0.0475 + 0.01);
  aim.onAnvil = onAnvil;
  const mc = !onAnvil ? 0xe0645a : aim.bend ? 0x8ad4ff : 0xffe08a;
  marker.material.color.set(mc); peenMarker.material.color.set(mc);
  if (S.face === 'flat' || aim.bend) { marker.visible = true; marker.position.copy(h.point).add(new THREE.Vector3(0, 0.0008, 0)); marker.rotation.set(-Math.PI / 2, 0, 0); marker.scale.setScalar(R); }
  else { peenMarker.visible = true; peenMarker.position.copy(h.point).add(new THREE.Vector3(0, 0.0008, 0)); peenMarker.rotation.set(-Math.PI / 2, 0, 0); peenMarker.scale.set(S.face === 'peen' ? 0.006 : 0.05, S.face === 'peen' ? 0.05 : 0.006, 1); }
}
function startSwing() {
  if (swing || BL.station !== 'anvil' || !aim.hit) return;
  if (!aim.onAnvil) { cutMsg = '!' + T('Poza kowadłem — przesuń kęs (W / S).', 'Off the anvil — slide the billet (W / S).'); return; }
  swing = { t: 0, dur: 0.12 + hammerUp * 0.25, from: hammerUp, at: aim.p.clone() };
}
// prędkość obucha z wysokości zamachu: przy pełnym zamachu (0,5 m) — prędkość typowa dla młota (HAMMERS.v, szacunek:
// młotek 1 kg ok. 5 m/s), mniejszy zamach — v ∝ √h
function strike() {
  const K = HAMMERS[S.hammer], v = K.v * Math.sqrt(clamp(swing.from, 0.02, 0.5) / 0.5);
  const inv = new THREE.Matrix4().copy(BL.M).invert(), p = swing.at.clone().applyMatrix4(inv);
  const upL = new THREE.Vector3(0, 1, 0).transformDirection(inv);
  const up = Math.abs(upL.z) > Math.abs(upL.y) ? (upL.z > 0 ? 0 : 2) : (upL.y > 0 ? 1 : 3);
  const Lt = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]][up];
  let r;
  if (BL.place === 'horn') {
    const hx = hornX(), cp = new THREE.Vector3(hx, HORN.top(hx), AZ).applyMatrix4(inv), R = HORN.r(hx);
    if (Math.abs(swing.at.z - AZ) < K.face / 2) r = billet.blow({ x: p.x, l: p.x * Lt[0] + p.y * Lt[1] + p.z * Lt[2], up, face: S.face, v, m: K.m, R: K.face / 2, anvilM: anvil.mass, support: { x: cp.x, R } });
    else { const ax = new THREE.Vector3(1, 0, 0).transformDirection(inv); r = billet.bend({ x: p.x, xc: cp.x, p: [p.x, p.y, p.z], cp: [cp.x, cp.y, cp.z], axis: [ax.x, ax.y, ax.z], R, up, v, m: K.m, anvilM: anvil.mass }); }
  } else r = billet.blow({ x: p.x, l: p.x * Lt[0] + p.y * Lt[1] + p.z * Lt[2], up, face: S.face, v, m: K.m, R: K.face / 2, anvilM: anvil.mass });
  lastBlow = { ...r, v };
  if (r.ok) {
    const Tm = r.T;
    if (audioOn()) sfxPlay({ sound: 'impact', params: { material: 0, strength: clamp(0.25 + v / 10, 0.2, 1) * (Tm > 700 ? 0.7 : 1) } }, { at: [swing.at.x, swing.at.y, swing.at.z], ref: 3, gain: 0.9 });
    // zgorzelina odpryskuje spod młota (gorące płatki)
    if (Tm > 600 && r.type !== 'bend') for (let k = 0; k < 18; k++) spawn(swing.at, new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 2.4), Tm - 80 * Math.random(), 'flake');
    cutMsg = r.warn.includes('cold') ? '!' + T('Za zimno — stal pęka! Wróć do pieca.', 'Too cold — the steel cracks! Back to the forge.') : r.warn.includes('burn') ? '!' + T('Przepalenie — stal się sypie.', 'Burning — the steel crumbles.') : '';
  }
  ui.billet();
}

/* ---------------- cząstki: płatki zgorzeliny, iskry, para ---------------- */
const NP = 600, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const hotPts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.006, map: dot, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
hotPts.frustumCulled = false; scene.add(hotPts);
const PT = Array.from({ length: NP }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), T: 0, life: -1, kind: '' }));
const steamGeo = new THREE.BufferGeometry(), sPos = new Float32Array(200 * 3); steamGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ size: 0.06, map: dot, color: 0xdfe3e6, transparent: true, opacity: 0.25, depthWrite: false })); steam.frustumCulled = false; scene.add(steam);
const ST = Array.from({ length: 200 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: -1 }));
function spawn(p, v, Tp, kind) { const o = PT.find((q) => q.life < 0); if (!o) return; o.p.copy(p); o.v.copy(v); o.T = Tp; o.life = 0; o.kind = kind; }
function particles(dt) {
  for (let i = 0; i < NP; i++) {
    const o = PT[i];
    if (o.life >= 0) {
      o.life += dt; o.v.y -= 9.81 * dt; o.p.addScaledVector(o.v, dt);
      // płatek stygnie (cienki: ok. 0,1 mm — sekunda), iskra (spalające się żelazo) świeci jasno do końca lotu
      o.T -= dt * (o.kind === 'spark' ? 150 : 600);
      if (o.p.y < 0.01 || o.life > 2 || o.T < 450) o.life = -1;
    }
    if (o.life < 0) { pPos[i * 3 + 1] = -10; continue; }
    pPos[i * 3] = o.p.x; pPos[i * 3 + 1] = o.p.y; pPos[i * 3 + 2] = o.p.z;
    const g = view.glowAt(o.kind === 'spark' ? Math.max(o.T, 1400) : o.T), m = 1 / (1 + Math.max(...g) * 0.2);
    pCol[i * 3] = g[0] * m; pCol[i * 3 + 1] = g[1] * m; pCol[i * 3 + 2] = g[2] * m;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
  for (let i = 0; i < 200; i++) {
    const o = ST[i];
    if (o.life >= 0) { o.life += dt; o.p.addScaledVector(o.v, dt); o.v.multiplyScalar(Math.exp(-dt)); if (o.life > 2.5) o.life = -1; }
    sPos[i * 3] = o.p.x; sPos[i * 3 + 1] = o.life >= 0 ? o.p.y : -10; sPos[i * 3 + 2] = o.p.z;
  }
  steamGeo.attributes.position.needsUpdate = true;
}

/* ---------------- symulacja ---------------- */
const SIM = { t: 0, playing: true, acc: 0 };
let hotLight = new THREE.PointLight(0xff7a30, 0, 0, 2); scene.add(hotLight);
function physics(dt) {
  // piec dochodzi do temperatury z zaworu: wyłożenie nagrzewa się ze stałą czasową ok. 2 min (szacunek)
  FG.set = 600 + 750 * S.valve; FG.T += (FG.set - FG.T) * (1 - Math.exp(-dt / 120));
  // kroki: przy hartowaniu krótkie (chłodzenie w sekundach), poza tym do 0,5 s
  const quenching = BL.station === 'quench' && BL.dip > 0;
  const hmax = quenching ? 0.05 : 0.5;
  const env = envFn();
  let left = dt; while (left > 1e-6) { const h = Math.min(hmax, left); billet.step(h, env); left -= h; }
  // zdarzenia: iskry z przepalonych kolumn
  for (const e of billet.events.splice(0)) if (e.type === 'spark' && Math.random() < 0.15) {
    const g = billet.geo, c = e.c; _v.set(g.cx[c], g.cy[c], g.zt[c]).applyMatrix4(BL.M);
    spawn(_v, new THREE.Vector3((Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5), 1600, 'spark');
  }
  // para i plusk przy hartowaniu (woda wrze na stali powyżej 100 °C; olej dymi)
  if (quenching) {
    const tank = S.medium === 'oil' ? oil : water, top = tank.group.position.y + tank.level;
    let hot = 0; for (let c = 0; c < billet.NC; c += 7) if (billet.col.T[c] > 150) hot++;
    if (hot && Math.random() < dt * 30) { const o = ST.find((q) => q.life < 0); if (o) { o.p.set(tank.group.position.x + (Math.random() - 0.5) * 0.05, top + 0.01, tank.group.position.z + (Math.random() - 0.5) * 0.05); o.v.set((Math.random() - 0.5) * 0.1, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.1); o.life = 0; } }
  }
}
function lightFromBillet() {
  // światło od żaru: natężenie ≈ Σ luminancja × pole powierzchni górnej (jedna strona), barwa średnia
  const g = billet.geo; let r = 0, gg = 0, b = 0;
  for (let c = 0; c < billet.NC; c++) { const T0 = billet.col.T[c]; if (T0 < 500) continue; const q = view.glowAt(T0); const A = g.A[c]; r += q[0] * A; gg += q[1] * A; b += q[2] * A; }
  const I = r + gg + b; hotLight.intensity = I; if (I > 0) hotLight.color.setRGB(r / I * 3, gg / I * 3, b / I * 3);
  _v.set(0, 0, 0.03).applyMatrix4(BL.M); hotLight.position.copy(_v);
}

/* ---------------- kamera ---------------- */
const cam = { yaw: 0, yawTo: 0, lx: 0, ly: 0, fov: 60 };
function placeCamera(dt) {
  cam.yaw += (cam.yawTo - cam.yaw) * (1 - Math.exp(-dt * 5));
  // przy rogu kowal stoi krok w lewo — róg przed nim (oczy, ręce i kleszcze idą razem)
  const ex = BL.station === 'anvil' && BL.place === 'horn' ? hornX() + 0.06 : 0; EYE.x += (ex - EYE.x) * (1 - Math.exp(-dt * 5));
  // przybliżenie kółkiem myszy
  const fov = cam.fov; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 8)); camera.updateProjectionMatrix(); }
  camera.position.copy(EYE);
  const fwd = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
  const focus = BL.station === 'anvil' ? (BL.place === 'horn' ? new THREE.Vector3(hornX(), HORN.top(hornX()), AZ) : new THREE.Vector3(0.02, FACE_Y, -0.05)) : BL.station === 'forge' ? new THREE.Vector3(forge.group.position.x + 0.1, forge.y - 0.05, forge.group.position.z) : BL.station === 'quench' ? new THREE.Vector3(0.82, 0.95, 0.52) : new THREE.Vector3(0.02, bench.top, 0.86);
  const flat = focus.clone().sub(EYE); flat.y = 0; const dist = flat.length(), pitch = Math.atan2(focus.y - EYE.y, dist);
  const dir = fwd.clone().multiplyScalar(Math.cos(pitch)).add(new THREE.Vector3(0, Math.sin(pitch), 0));
  camera.lookAt(camera.position.clone().add(dir));
  camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), cam.lx); camera.rotateX(cam.ly);
}

/* ---------------- sterowanie ---------------- */
const keys = new Set();
const cv = renderer.domElement; let look2 = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointermove', (e) => {
  const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  if (look2) { cam.lx -= (e.clientX - look2.x) * 0.004; cam.ly = clamp(cam.ly - (e.clientY - look2.y) * 0.004, -0.7, 0.7); look2.x = e.clientX; look2.y = e.clientY; }
});
cv.addEventListener('pointerdown', (e) => { if (e.button === 2) { look2 = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); } else if (e.button === 0) startSwing(); });
cv.addEventListener('pointerup', () => { look2 = null; });
cv.addEventListener('dblclick', () => { cam.lx = cam.ly = 0; });
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  // kółko — przybliżenie; Shift + kółko — przesuw kęsa w kleszczach po kowadle
  if (e.shiftKey && BL.station === 'anvil') slideBillet(Math.sign(e.deltaY || e.deltaX) * 0.006);
  else cam.fov = clamp(cam.fov * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 12, 60);
}, { passive: false });
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  keys.add(e.code);
  if (e.code === 'KeyA') turnStation(1);
  else if (e.code === 'KeyD') turnStation(-1);
  else if (e.code === 'Space') { e.preventDefault(); startSwing(); }
  else if (e.code === 'KeyR' && BL.station === 'anvil') { BL.rot = (BL.rot + 1) % 4; }
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
// przy kowadle W / S — przesuw kęsa w kleszczach (W — od siebie, w stronę dalszego końca), Q / E — zamach (siła);
// w piecu i przy zbiorniku W / S — góra / dół (głębiej / płycej, wynurz / zanurz)
function slideBillet(d) {
  if (BL.place === 'horn') BL.hx -= d;   // kęs w poprzek rogu: W odsuwa go od kowala, na rogu leży miejsce bliżej kleszczy
  else BL.slide = clamp(BL.slide + d, -0.25, 0.3);
}
function controls(dt) {
  if (BL.station === 'anvil') { const f = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0); if (f && !swing) hammerUp = clamp(hammerUp + f * dt * 0.6, 0.03, 0.5); }
  const dir = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0); if (!dir) return;
  if (BL.station === 'anvil') slideBillet(dir * dt * 0.08);
  else if (BL.station === 'forge') BL.depth = clamp(BL.depth + dir * dt * 0.15, 0, 0.35);   // W — wsuń do pieca, S — wysuń
  else if (BL.station === 'quench') { const was = BL.dip; BL.dip = clamp(BL.dip - dir * dt * 0.4, 0, 0.3); if (was === 0 && BL.dip > 0 && audioOn()) sfxPlay({ sound: 'splash', params: { size: 0.4 } }, { at: [0.82, 0.8, 0.5], ref: 2 }); }
}

/* ---------------- dźwięk ---------------- */
let forgeSnd = null;
const audioOn = () => S.sound && mixer().started && mixer().running;
addEventListener('pointerdown', () => { if (S.sound) mixer().unlock(); }, true);
addEventListener('keydown', () => { if (S.sound) mixer().unlock(); }, true);
function sound() {
  if (!audioOn()) { if (forgeSnd && !S.sound) { forgeSnd.stop(0.3); forgeSnd = null; } return; }
  const mx = mixer(), at = forge.group.position;
  if (!forgeSnd) forgeSnd = sfxStart({ sound: 'fire', params: { size: 0.5 } }, { at: [at.x, forge.y, at.z], ref: 1.5, bus: 'ambience' });
  forgeSnd.set({ size: 0.2 + 0.6 * S.valve });
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  mx.listen([camera.position.x, camera.position.y, camera.position.z], [f.x, f.y, f.z], [u.x, u.y, u.z]);
}

/* ---------------- okna ---------------- */
// barwa żaru po nazwie (tablice kowalskie) — tylko opis; obraz liczy prawo Plancka
const HEAT_NAMES = [[480, ['bez żaru', 'no glow']], [580, ['ledwo widoczna czerwień (w ciemności)', 'faint red (in the dark)']], [680, ['ciemnoczerwona', 'dark red']], [780, ['wiśniowa', 'cherry red']],
  [880, ['jasnowiśniowa', 'bright cherry']], [980, ['pomarańczowa', 'orange']], [1100, ['jasnopomarańczowa', 'bright orange']], [1200, ['żółta', 'yellow']], [1300, ['jasnożółta', 'bright yellow']], [9999, ['biała (spawalnicza)', 'white (welding)']]];
const heatName = (Tc) => { for (const [t, n] of HEAT_NAMES) if (Tc < t) return T(n[0], n[1]); return ''; };
const ui = {
  steelTab: 'A', elem: 'C',
  steel() {
    const box = $('steelSet'); if (!box) return;
    const key = ui.steelTab === 'A' ? 'compA' : 'compB', nameKey = ui.steelTab === 'A' ? 'nameA' : 'nameB', comp = fullComp(S[key]);
    const tabs = el('div', { className: 'tabs' });
    for (const t of ['A', 'B']) { const b = el('button', { type: 'button', textContent: `${T('Stal', 'Steel')} ${t}: ${S[t === 'A' ? 'nameA' : 'nameB']}`, className: t === ui.steelTab ? 'on' : '' }); b.onclick = () => { ui.steelTab = t; ui.steel(); }; tabs.append(b); }
    const pre = el('div', { className: 'presets' });
    for (const [id, st] of Object.entries(STEELS)) { const b = el('button', { type: 'button', textContent: st.name, title: T(st.note[0], st.note[1]), className: S[nameKey] === id ? 'on' : '' }); b.onclick = () => { S[key] = { ...st.comp }; S[nameKey] = id; save(); ui.steel(); }; pre.append(b); }
    // tablica: Fe (osnowa) i dodatki stopowe ze wzorów; reszta przygaszona
    const cvs = el('canvas', { className: 'ptable', width: 540, height: 312 }), allowed = new Map(Object.entries(ELEMENT_Z).map(([s, z]) => [z, s]));
    const draw = () => {
      const g = cvs.getContext('2d'); g.clearRect(0, 0, cvs.width, cvs.height);
      return drawPeriodicTable(g, { x: 2, y: 2, w: cvs.width - 4, h: cvs.height - 4, font: 'IBM Plex Mono, monospace', style: (Z) => {
        const s = allowed.get(Z); if (!s) return { fill: '#1d1f22', ink: '#3b3e42', border: null };
        const v = s === 'Fe' ? iron(comp) : comp[s]; const on = s === ui.elem;
        return { fill: s === 'Fe' ? '#8e9094' : v > 0 ? '#e0b04a' : '#e9b6a8', ink: '#111', border: on ? '#ffffff' : null };
      } });
    };
    let tbl = draw();
    cvs.onclick = (ev) => { const r = cvs.getBoundingClientRect(), Z = tbl.cellAt((ev.clientX - r.left) * cvs.width / r.width, (ev.clientY - r.top) * cvs.height / r.height); const s = allowed.get(Z); if (s && s !== 'Fe') { ui.elem = s; ui.steel(); } };
    const e = element(ELEMENT_Z[ui.elem]);
    const rg = el('input', { type: 'range', min: LIMITS[ui.elem][0], max: LIMITS[ui.elem][1], step: ui.elem === 'C' ? 0.01 : 0.05, value: comp[ui.elem] });
    const out = el('output', { textContent: `${num(comp[ui.elem], 2)} %` });
    rg.oninput = () => { out.textContent = `${num(+rg.value, 2)} %`; };
    rg.onchange = () => { S[key] = { ...fullComp(S[key]), [ui.elem]: +rg.value }; S[nameKey] = T('własna', 'custom'); save(); ui.steel(); };
    const cr = critical(comp);
    const compTxt = `Fe ${num(iron(comp), 2)} · ` + ALLOY.filter((k) => comp[k] > 0).map((k) => `${k} ${num(comp[k], 2)}`).join(' · ');
    const rows = (list) => { const t = el('table', { className: 'specs' }); for (const [a, b] of list) t.append(el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }))); return t; };
    const pack = [];
    const ri = (label, k, min, max, step, unit, fn) => { const r = el('input', { type: 'range', min, max, step, value: S[k] }), o = el('output', { textContent: `${num(S[k], step < 1 ? 1 : 0)} ${unit}` }); r.oninput = () => { o.textContent = `${num(+r.value, step < 1 ? 1 : 0)} ${unit}`; }; r.onchange = () => { S[k] = +r.value; save(); if (fn) fn(); }; return el('div', { className: 'row' }, el('span', { textContent: label }), r, o); };
    const single = el('input', { type: 'checkbox', checked: S.single }); single.onchange = () => { S.single = single.checked; save(); ui.steel(); };
    pack.push(el('label', { className: 'row' }, el('span', { textContent: T('Jedna stal (A)', 'One steel (A)') }), single, el('span')));
    if (!S.single) pack.push(ri(T('Warstw', 'Layers'), 'layers', 3, 41, 2, ''), ri(T('Grubość A', 'Thickness A'), 'tA', 0.5, 6, 0.1, 'mm'), ri(T('Grubość B', 'Thickness B'), 'tB', 0.3, 6, 0.1, 'mm'));
    else pack.push(ri(T('Grubość', 'Thickness'), 'tA', 2, 6, 0.1, '×4 mm'));
    pack.push(ri(T('Szerokość', 'Width'), 'width', 15, 60, 1, 'mm'), ri(T('Długość', 'Length'), 'length', 50, 200, 5, 'mm'));
    const go = el('button', { type: 'button', textContent: T('Nowy pakiet', 'New billet') }); go.onclick = () => newBillet();
    box.replaceChildren(el('h3', { textContent: T('Stal', 'Steel') }), tabs, pre,
      el('p', { className: 'note', textContent: T('Kliknij pierwiastek w tablicy (żelazo to osnowa; dodatki: C, Mn, Si, Ni, Cr, Mo, V) i ustaw zawartość.', 'Click an element (iron is the base; additions: C, Mn, Si, Ni, Cr, Mo, V) and set its content.') }),
      cvs, el('div', { className: 'row' }, el('span', { textContent: `${e.symbol} — ${T(e.namePl, e.name)}` }), rg, out), el('div', { className: 'comp', textContent: compTxt }),
      rows([[T('Ac1 (początek austenitu)', 'Ac1 (austenite starts)'), `${num(cr.Ac1)} °C`], [cr.hyper ? T('Acm (cementyt rozpuszczony)', 'Acm (cementite dissolved)') : T('Ac3 (sam austenit)', 'Ac3 (all austenite)'), `${num(cr.upper)} °C`],
        [T('Ms (początek martenzytu)', 'Ms (martensite start)'), `${num(cr.Ms)} °C`], [T('Chłodzenie na 90 % martenzytu', 'Cooling for 90 % martensite'), `${num(cr.Vc90, cr.Vc90 < 10 ? 1 : 0)} °C/s`],
        [T('Zgrzewanie', 'Forge welding'), `${num(cr.weld[0])}–${num(cr.weld[1])} °C`], [T('Przepalenie', 'Burning'), `> ${num(cr.burn)} °C`], [T('Twardość martenzytu', 'Martensite hardness'), `${num(Math.min(20 + 60 * Math.sqrt(comp.C), 66))} HRC`]]),
      el('h3', { textContent: T('Pakiet', 'Billet') }), ...pack, go);
  },
  live() {
    const box = $('bLive'); if (!box || !billet) return;
    const s = billet.stats(), cr = billet.cr; billet._H = s.H;
    const rows = (list) => { const t = el('table', { className: 'specs' }); for (const [a, b] of list) t.append(el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }))); return t; };
    const sw = el('span', { className: 'hot' }); { const g = glow(Math.max(s.Tmax, 300)), m = Math.max(...g.rgb) || 1, L = Math.min(1, Math.log10(1 + g.L) / 3); sw.style.backgroundColor = s.Tmax > 480 ? `rgb(${g.rgb.map((v) => Math.round(255 * Math.pow(v / m * L, 1 / 2.2))).join(',')})` : '#3a3a3a'; }
    const phase = `${num(s.a * 100)} / ${num(s.m * 100)} / ${num(s.p * 100)} %`;
    const out = [el('h3', { textContent: T('Kęs', 'Billet') }), rows([
      [T('Wymiary', 'Size'), `${num(s.L * 1000)} × ${num(s.W * 1000)} × ${num(s.H * 1000, 1)} mm (${T('typowa grubość', 'typical thickness')} ${num(s.Hmed * 1000, 1)})`], [T('Masa', 'Mass'), `${num(s.mass * 1000)} g (${T('zgorzelina', 'scale')} −${num(s.loss * 1000, 1)} g)`],
      [T('Warstwy', 'Layers'), `${s.layers}${s.ops.length > 1 ? ` (${s.ops.slice(1).map((k) => '×' + k).join(' ')})` : ''}`],
      [T('Temperatura', 'Temperature'), `${num(s.Tavg)} °C (${num(s.Tmin)}–${num(s.Tmax)})`], [T('Barwa żaru', 'Heat colour'), heatName(s.Tmax)],
      [T('Austenit / martenzyt / perlit', 'Austenite / martensite / pearlite'), phase], [T('Zgrzanie warstw', 'Layers welded'), `${num(s.weld * 100)} %${billet.fluxOn ? T(' · boraks', ' · borax') : ''}`],
      [T('Twardość', 'Hardness'), s.hrcMax ? `${num(s.hrc ?? 0)} HRC (${s.hrcMin ? num(s.hrcMin) : '<20'}–${num(s.hrcMax)})` : `${num(s.hv)} HV`],
      [T('Opór pod młotem (ε̇ = 100/s)', 'Flow stress (ε̇ = 100/s)'), `${num(flowStress(billet.comp.C, s.Tavg, 0.2, 100))} MPa`],
    ])];
    out[1].querySelector('tr:nth-child(5) td:last-child').prepend(sw);
    const warn = [];
    if (BL.station === 'anvil' && (s.Tavg < 600 || (billet.comp.C >= 0.5 && s.Tavg < cr.Ac1 - 50))) warn.push(T('Za zimno na kucie stali wysokowęglowej — pęka.', 'Too cold to forge high-carbon steel — it cracks.'));
    if (s.Tmax > cr.burn) warn.push(T('Przepalenie: iskry, granice ziaren topią się.', 'Burning: sparks, grain boundaries melt.'));
    if (s.crack > 0.5) warn.push(T('Pęknięcia od kucia za zimno.', 'Cracks from cold forging.'));
    if (s.weld < 0.99 && s.Tmax >= cr.weld[0]) warn.push(billet.fluxOn ? T('Temperatura zgrzewania — uderzaj, żeby zgrzać warstwy.', 'Welding heat — strike to weld the layers.') : T('Temperatura zgrzewania, ale bez boraksu zgorzelina przeszkadza.', 'Welding heat, but without borax the scale gets in the way.'));
    for (const w of warn) out.push(el('p', { className: 'warn', textContent: w }));
    if (cutMsg) out.push(el('p', { className: cutMsg.startsWith('!') ? 'warn' : 'note', textContent: cutMsg.replace(/^!/, '') }));
    if (lastBlow && lastBlow.ok && lastBlow.type === 'bend') out.push(el('p', { className: 'note', textContent: T(`Ostatnie uderzenie: gięcie na rogu o ${num(lastBlow.angle, 1)}° (moment plastyczny ${num(lastBlow.Mp)} N·m, σ = ${num(lastBlow.sigma)} MPa w ${num(lastBlow.T)} °C, promień gięcia ${num(lastBlow.rho * 1000)} mm).`, `Last blow: bent on the horn by ${num(lastBlow.angle, 1)}° (plastic moment ${num(lastBlow.Mp)} N·m, σ = ${num(lastBlow.sigma)} MPa at ${num(lastBlow.T)} °C, bend radius ${num(lastBlow.rho * 1000)} mm).`) }));
    else if (lastBlow && lastBlow.ok) out.push(el('p', { className: 'note', textContent: T(`Ostatnie uderzenie: v = ${num(lastBlow.v, 1)} m/s, energia ${num(lastBlow.E, 1)} J, zgniot do ${num(lastBlow.eps * 100, 1)} %, σ = ${num(lastBlow.sigma)} MPa w ${num(lastBlow.T)} °C.`, `Last blow: v = ${num(lastBlow.v, 1)} m/s, energy ${num(lastBlow.E, 1)} J, reduction up to ${num(lastBlow.eps * 100, 1)} %, σ = ${num(lastBlow.sigma)} MPa at ${num(lastBlow.T)} °C.`) }));
    // stan stanowiska (zmienia się co chwila — tu, nie w kontrolkach)
    const st = BL.station;
    if (st === 'forge') out.push(el('p', { className: 'note', textContent: T(`Piec: ${num(FG.T)} °C (dąży do ${num(FG.set)} °C). W / S — kęs głębiej / płycej (${num(BL.depth * 100)} cm w komorze).`, `Forge: ${num(FG.T)} °C (heading for ${num(FG.set)} °C). W / S — billet deeper / shallower (${num(BL.depth * 100)} cm in the chamber).`) }));
    if (st === 'anvil') out.push(el('p', { className: 'note', textContent: T(`Zamach: ${num(hammerUp * 100)} cm (Q / E) → ${num(HAMMERS[S.hammer].v * Math.sqrt(hammerUp / 0.5), 1)} m/s. W / S — przesuw kęsa. Kęs: obrót ${BL.rot * 90}° (R).${BL.place === 'horn' ? ` Róg: Ø ${num(S.hornD)} mm.` : ''}`, `Swing: ${num(hammerUp * 100)} cm (Q / E) → ${num(HAMMERS[S.hammer].v * Math.sqrt(hammerUp / 0.5), 1)} m/s. W / S — slide the billet. Billet turned ${BL.rot * 90}° (R).${BL.place === 'horn' ? ` Horn: Ø ${num(S.hornD)} mm.` : ''}`) }));
    if (st === 'quench') { let rq = 0, nq = 0; for (let c = 0; c < billet.NC; c++) if (billet.col.rateQ[c] > 0) { rq += billet.col.rateQ[c]; nq++; }
      if (nq) out.push(el('p', { className: 'note', textContent: T(`Chłodzenie 700 → 500 °C: ${num(rq / nq)} °C/s (na 90 % martenzytu potrzeba ${num(cr.Vc90)} °C/s).`, `Cooling 700 → 500 °C: ${num(rq / nq)} °C/s (90 % martensite needs ${num(cr.Vc90)} °C/s).`) })); }
    if (st === 'quench') out.push(el('p', { className: 'note', textContent: T(`W / S — wynurz / zanurz (${num(BL.dip * 100)} cm). Hartuje się stal nagrzana powyżej ${num(cr.upper)} °C. Woda chłodzi ok. 3 razy szybciej niż olej (Grossmann H = 1 i 0,3).`, `W / S — lift / dip (${num(BL.dip * 100)} cm). Steel hardens from above ${num(cr.upper)} °C. Water cools about 3 times faster than oil (Grossmann H = 1 and 0.3).`) }));
    box.replaceChildren(...out);
  },
  billet() {
    const box = $('billetInfo'); if (!box || !billet) return;
    const s = billet._stats || billet.stats(), cr = billet.cr;
    const out = [el('div', { id: 'bLive' })];
    // stanowisko
    const st = BL.station, acts = el('div', { className: 'acts' }), btn = (label, fn, on) => { const b = el('button', { type: 'button', textContent: label, className: on ? 'on' : '' }); b.onclick = fn; acts.append(b); return b; };
    out.push(el('h3', { textContent: `${T('Stanowisko', 'Station')}: ${T(...SNAME[st])}` }));
    const ri = (label, k, min, max, step, unit, fn, live) => { const r = el('input', { type: 'range', min, max, step, value: S[k] }), o = el('output', { textContent: `${num(S[k], step < 1 ? 1 : 0)} ${unit}` }); r.oninput = () => { o.textContent = `${num(+r.value, step < 1 ? 1 : 0)} ${unit}`; if (live) { S[k] = +r.value; live(); } }; r.onchange = () => { S[k] = +r.value; save(); if (fn) fn(); }; return el('div', { className: 'row' }, el('span', { textContent: label }), r, o); };
    if (st === 'forge') {
      out.push(ri(T('Zawór gazu', 'Gas valve'), 'valve', 0, 1, 0.05, '', null, () => {}));
      btn(T('Posyp boraksem', 'Add borax'), () => { if (billet.stats().Tmax < 750) { cutMsg = '!' + T('Boraks topi się dopiero na gorącej stali (ok. 750 °C).', 'Borax only melts on hot steel (about 750 °C).'); } else { billet.flux(); cutMsg = ''; } ui.billet(); });
    } else if (st === 'anvil') {
      const hs = el('div', { className: 'acts' }); for (const [id, K] of Object.entries(HAMMERS)) { const b = el('button', { type: 'button', textContent: T(...K.name), className: S.hammer === id ? 'on' : '' }); b.onclick = () => { S.hammer = id; save(); buildHammer(); ui.billet(); }; hs.append(b); }
      const fs = el('div', { className: 'acts' }); for (const [id, pl, en] of [['flat', 'Obuch', 'Face'], ['peen', 'Klin w poprzek', 'Peen across'], ['peenAlong', 'Klin wzdłuż', 'Peen along']]) { const b = el('button', { type: 'button', textContent: T(pl, en), className: S.face === id ? 'on' : '' }); b.onclick = () => { S.face = id; save(); ui.billet(); }; fs.append(b); }
      const pl = el('div', { className: 'acts' });
      for (const [id, pl1, en] of [['face', 'Gładź', 'Face'], ['horn', 'Róg', 'Horn']]) { const b = el('button', { type: 'button', textContent: T(pl1, en), className: BL.place === id ? 'on' : '' }); b.onclick = () => setPlace(id); pl.append(b); }
      out.push(el('h3', { textContent: T('Miejsce na kowadle', 'Place on the anvil') }), pl);
      if (BL.place === 'horn') {
        out.push(ri(T('Średnica rogu pod kęsem', 'Horn diameter under the billet'), 'hornD', 16, 52, 1, 'mm', null, () => {}),
          el('p', { className: 'note', textContent: T('Kęs leży w poprzek rogu. Uderzenie nad rogiem (żółty pierścień) — wyciąganie: styk z rogiem jest wąski, stal płynie wzdłuż kęsa. Uderzenie obok rogu (niebieski) — gięcie wokół rogu: na płask zgina się w grubości, na krawędzi (R) — w płaszczyźnie głowni (łuk maczety).', 'The billet lies across the horn. A blow over the horn (yellow ring) draws out: the contact with the horn is narrow, so the steel flows along the billet. A blow beside the horn (blue) bends it around the horn: flat, it bends through the thickness; on edge (R), in the plane of the blade (the curve of a machete).') }));
      }
      out.push(el('h3', { textContent: T('Młot', 'Hammer') }), hs, fs);
      for (const k of [2, 3, 4]) btn(T(`Przetnij i złóż ×${k}`, `Cut and stack ×${k}`), () => { if (billet.stats().Tmax < 750) { cutMsg = '!' + T('Kęs tnie się na gorąco (przecinak na kowadle) — najpierw nagrzej.', 'The billet is cut hot (hot cut on the anvil) — heat it first.'); } else { const r = billet.stackCut(k); cutMsg = r.ok ? T('Złożone. Przed zgrzaniem: boraks i temperatura zgrzewania.', 'Stacked. To weld: borax and welding heat.') : '!' + T(`Części byłyby krótsze niż połowa wysokości stosu — najpierw wyciągnij kęs.`, `The pieces would be shorter than half the stack height — draw the billet out first.`); } ui.billet(); });
      out.push(acts);
      const acts2 = el('div', { className: 'acts' });
      out.push(ri(T('Skręcenie', 'Twist'), 'twist', 0.5, 10, 0.5, T('obr.', 'turns')));
      const tb = el('button', { type: 'button', textContent: T('Skręć (imadło i klucz)', 'Twist (vise and wrench)') });
      tb.onclick = () => {
        const r = twistBillet(S.twist);
        cutMsg = !r.ok ? '!' + T('Kęs za krótki albo za gruby na skręcenie (stal by się rwała) — najpierw go wyciągnij.', 'The billet is too short or too thick to twist (the steel would tear) — draw it out first.')
          : r.cold ? '!' + T('Za zimno — krawędzie pękają przy skręcaniu.', 'Too cold — the edges crack while twisting.')
          : r.limited ? '!' + T(`Skręcone tylko o ${num(r.turns, 1)} obr. — ciaśniej stal by się rwała (ścinanie na powierzchni ponad 10). Wyciągnij kęs, żeby skręcić mocniej.`, `Twisted only ${num(r.turns, 1)} turns — tighter, the steel would tear (surface shear above 10). Draw the billet out to twist more.`)
          : T('Skręcone. Skuj na płasko i zeszlifuj, żeby zobaczyć wzór.', 'Twisted. Forge it flat and grind to see the pattern.');
        ui.billet();
      };
      acts2.append(tb); out.push(acts2);
    } else if (st === 'quench') {
      const ms = el('div', { className: 'acts' }); for (const [id, pl, en] of [['oil', 'Olej (50 °C)', 'Oil (50 °C)'], ['water', 'Woda (20 °C)', 'Water (20 °C)']]) { const b = el('button', { type: 'button', textContent: T(pl, en), className: S.medium === id ? 'on' : '' }); b.onclick = () => { S.medium = id; save(); ui.billet(); }; ms.append(b); }
      out.push(ms);
      if (S.medium === 'water' && billet.comp.C >= 0.6) out.push(el('p', { className: 'warn', textContent: T('Stal wysokowęglowa w wodzie często pęka od naprężeń hartowniczych.', 'High-carbon steel often cracks in water from quench stresses.') }));
    } else {
      const hot = () => { if (billet.stats().Tmax > 100) { cutMsg = '!' + T('Kęs jest gorący — najpierw ostudź.', 'The billet is hot — cool it first.'); ui.billet(); return true; } return false; };
      const pick = (key, list) => { const d = el('div', { className: 'acts' }); for (const [id, pl1, en] of list) { const b = el('button', { type: 'button', textContent: T(pl1, en), className: S[key] === id ? 'on' : '' }); b.onclick = () => { S[key] = id; save(); ui.billet(); }; d.append(b); } return d; };
      out.push(el('h3', { textContent: T('Szlifierka taśmowa', 'Belt grinder') }));
      out.push(ri(T('Szlif do grubości (0 — 80 %)', 'Grind to (0 — 80 %)'), 'grindT', 0, 30, 0.5, 'mm'));
      btn(T('Szlifuj obie strony płasko', 'Grind both sides flat'), () => { if (hot()) return; const t = S.grindT > 0 ? S.grindT / 1000 : billet.stats().Hmed * 0.8; /* 0 — 80 % typowej grubości kęsa */ billet.grind(t); cutMsg = T(`Zeszlifowane do ${num(t * 1000, 1)} mm.`, `Ground to ${num(t * 1000, 1)} mm.`); ui.billet(); });
      out.push(acts);
      out.push(el('p', { className: 'note', textContent: T('Jedna strona: bliższy i dalszy bok — tak, jak kęs leży na stole; sztych — koniec dalej od kleszczy.', 'One side: near and far edge as the billet lies on the bench; tip — the end away from the tongs.') }),
        pick('gSide', [['top', 'Wierzch', 'Top'], ['bottom', 'Spód', 'Bottom'], ['near', 'Bok bliższy', 'Near edge'], ['far', 'Bok dalszy', 'Far edge'], ['tip', 'Sztych', 'Tip end'], ['tang', 'Koniec przy kleszczach', 'Tong end']]),
        ri(T('Zdejmij', 'Remove'), 'gd', 0.1, 5, 0.1, 'mm'));
      const a1 = el('div', { className: 'acts' }); const g1 = el('button', { type: 'button', textContent: T('Szlifuj tę stronę', 'Grind this side') });
      g1.onclick = () => { if (hot()) return; const d = S.gd / 1000, sd = S.gSide; if (sd === 'top' || sd === 'bottom') billet.grindFace(sd, d); else if (sd === 'near' || sd === 'far') billet.grindSide(sd === 'far' ? 1 : -1, d); else billet.grindEnd(sd === 'tip' ? 1 : -1, d); cutMsg = T(`Zeszlifowane ${num(S.gd, 1)} mm.`, `Ground off ${num(S.gd, 1)} mm.`); ui.billet(); };
      a1.append(g1); out.push(a1);
      // ostrze w przyrządzie kątowym
      out.push(el('h3', { textContent: T('Ostrze (przyrząd kątowy)', 'Edge bevel (angle jig)') }),
        pick('bevelSide', [[-1, 'Krawędź bliższa', 'Near edge'], [1, 'Krawędź dalsza', 'Far edge']]));
      const ang = el('div', { className: 'acts' }); for (const a of BEVELS) { const b = el('button', { type: 'button', textContent: `${num(a, a % 1 ? 1 : 0)}°`, className: S.bevelAngle === a ? 'on' : '' }); b.onclick = () => { S.bevelAngle = a; save(); ui.billet(); }; ang.append(b); }
      out.push(el('p', { className: 'note', textContent: T('Kąt na stronę (od płaszczyzny środkowej głowni):', 'Angle per side (from the centre plane of the blade):') }), ang,
        pick('bevelFaces', [['both', 'Obie strony', 'Both sides'], ['top', 'Tylko wierzch', 'Top only'], ['bottom', 'Tylko spód', 'Bottom only']]),
        ri(T('Grubość krawędzi', 'Edge thickness'), 'bevelTe', 0.1, 1.5, 0.05, 'mm'));
      { const g = s.Hmed, ta = Math.tan(S.bevelAngle * Math.PI / 180), te = S.bevelTe / 1000, k = S.bevelFaces === 'both' ? 2 : 1, hb = Math.max(0, g - te) / (k * ta);
        out.push(el('p', { className: 'note', textContent: T(`Kąt zawarty ${num(S.bevelAngle * (S.bevelFaces === 'both' ? 2 : 1), 1)}°. Przy grubości ${num(g * 1000, 1)} mm wysokość skosu ≈ ${num(hb * 1000, 1)} mm${hb > s.W ? ' — więcej niż szerokość: szlif płaski na całą szerokość' : ''}.`, `Included angle ${num(S.bevelAngle * (S.bevelFaces === 'both' ? 2 : 1), 1)}°. At ${num(g * 1000, 1)} mm thickness the bevel is ≈ ${num(hb * 1000, 1)} mm high${hb > s.W ? ' — more than the width: a full flat grind' : ''}.`) })); }
      const a4 = el('div', { className: 'acts' }); const gb = el('button', { type: 'button', textContent: T('Szlifuj skos', 'Grind the bevel') });
      gb.onclick = () => { if (hot()) return; const r = billet.grindBevel({ side: S.bevelSide, angle: S.bevelAngle, te: S.bevelTe / 1000, faces: S.bevelFaces }); cutMsg = T(`Skos ${num(S.bevelAngle, 1)}° na stronę, krawędź ${num(S.bevelTe, 2)} mm, wysokość skosu ok. ${num(r.height * 1000, 1)} mm.`, `Bevel ${num(S.bevelAngle, 1)}° per side, edge ${num(S.bevelTe, 2)} mm, bevel about ${num(r.height * 1000, 1)} mm high.`); ui.billet(); };
      a4.append(gb); out.push(a4);
      // ocena wyrobu
      out.push(el('h3', { textContent: T('Ocena wyrobu', 'Inspection') }));
      const a5 = el('div', { className: 'acts' }); const ib = el('button', { type: 'button', textContent: T('Oceń wyrób', 'Inspect the piece') });
      ib.onclick = () => { inspection = { rev: billet.rev, r: billet.inspect() }; ui.billet(); }; a5.append(ib); out.push(a5);
      if (inspection) out.push(...inspectView(inspection));
      out.push(el('h3', { textContent: T('Trawienie i odpuszczanie', 'Etching and tempering') }), ri(T('Trawienie FeCl₃', 'FeCl₃ etch'), 'etchMin', 1, 60, 1, 'min'));
      const a2 = el('div', { className: 'acts' }); const eb = el('button', { type: 'button', textContent: T('Trawić', 'Etch') }); eb.onclick = () => { if (!billet.col.ground.some((g) => g)) { cutMsg = '!' + T('Wzór widać dopiero na szlifie.', 'The pattern only shows on a ground face.'); } else billet.etch(S.etchMin); ui.billet(); }; a2.append(eb); out.push(a2);
      out.push(ri(T('Piekarnik', 'Oven'), 'ovenT', 100, 650, 10, '°C'), ri(T('Czas', 'Time'), 'ovenMin', 5, 240, 5, 'min'));
      const a3 = el('div', { className: 'acts' }); const ob = el('button', { type: 'button', textContent: T('Odpuszczaj w piekarniku', 'Temper in the oven') }); ob.onclick = () => temper(S.ovenMin); a3.append(ob); out.push(a3);
    }
    box.replaceChildren(...out); ui.live();
  },
};
// skręcanie: kęs w kleszczach i w imadle, każdy uchwyt trzyma 20 % długości (najwyżej 3 cm) — po złożeniu kęs bywa
// krótszy niż 6 cm, a stałe 3 cm odwracały odcinek skręcania (cały skręt szedł skokowo, ściany wywijały się do środka)
function twistBillet(turns) {
  const L = billet.stats().L, g = Math.min(0.03, 0.2 * L);
  return billet.twist(-L / 2 + g, L / 2 - g, turns);
}
// miejsce na kowadle: gładź albo róg (kęs w poprzek rogu, na rogu leży miejsce 4 cm od dalszego końca)
function setPlace(id) {
  if (id === BL.place) return;
  BL.from = BL.M.clone(); BL.fade = 0; BL.place = id;
  if (id === 'horn') { const s = billet.stats(); BL.hx = s.L / 2 - 0.04; }
  ui.billet();
}
// Ocena wyrobu: pomiary z billet.inspect(), progi — jawne założenia (docs/labs/forge.md → „Ocena wyrobu”); kowalskich
// norm tolerancji dla ręcznie kutej głowni nie ma
const LIMITS_Q = { outline: 0.3e-3, bow: 0.5e-3, twist: 1, dent: 0.15e-3, angSpread: 1, angSides: 1, te: 1.0e-3, teSpread: 0.2e-3, crack: 0.3 };
function inspectView(I) {
  const r = I.r, Q = LIMITS_Q, out = [], mm = (v, d = 2) => `${num(v * 1000, d)} mm`;
  if (I.rev !== billet.rev) out.push(el('p', { className: 'note', textContent: T('Wyrób zmienił się od oceny — oceń ponownie.', 'The piece has changed since — inspect again.') }));
  const line = (ok, pl, en) => out.push(el('p', { className: ok ? 'note' : 'warn', textContent: (ok ? '✓ ' : '✗ ') + T(pl, en) }));
  const where = (at) => T(`${num(at * 1000)} mm od sztychu`, `${num(at * 1000)} mm from the tip`);
  // obrys w rzucie (właściciel, 2026-12-21): każdy bok podzielony na proste i łuki, odchyłki od nich
  const segTxt = (g) => (g.type === 'arc'
    ? T(`łuk ${num(g.turn)}° (promień średni ${num(g.R * 1000)} mm${g.pieces > 1 ? `, najmniejszy ${num(g.Rmin * 1000)} mm` : ''}, `, `curve ${num(g.turn)}° (mean radius ${num(g.R * 1000)} mm${g.pieces > 1 ? `, smallest ${num(g.Rmin * 1000)} mm` : ''}, `)
    : T(`prosta ${num(g.len * 1000)} mm (`, `straight ${num(g.len * 1000)} mm (`)) + T(`${num(g.to * 1000)}–${num(g.from * 1000)} mm od sztychu, odchyłka ${mm(g.dev)})`, `${num(g.to * 1000)}–${num(g.from * 1000)} mm from the tip, deviation ${mm(g.dev)})`);
  const sideTxt = (o) => {
    if (o.kind === 'teeth') return T(`ząbki (${o.teeth}, głębokość do ${num(o.toothDepth * 1000, 1)} mm)`, `teeth (${o.teeth}, up to ${num(o.toothDepth * 1000, 1)} mm deep)`);
    const names = { straight: ['prosty', 'straight'], arc: ['łuk', 'one curve'], arcs2: ['dwa łuki', 'two curves'], arcsN: [`${o.arcs.length} łuki`, `${o.arcs.length} curves`] }[o.kind];
    const same = o.arcs.every((a) => a.sign === o.arcs[0].sign), dir = o.arcs.length > 1 ? T(same ? ' w tę samą stronę' : ' w przeciwne strony (esowato)', same ? ' in the same direction' : ' in opposite directions (S-shaped)') : '';
    return T(names[0], names[1]) + dir + ' — ' + o.segs.map(segTxt).join('; ');
  };
  out.push(el('p', { className: 'note', textContent: T(`Grzbiet: ${sideTxt(r.outline.spine)}.`, `Spine: ${sideTxt(r.outline.spine)}.`) }),
    el('p', { className: 'note', textContent: T(`Krawędź: ${sideTxt(r.outline.edge)}.`, `Edge: ${sideTxt(r.outline.edge)}.`) }));
  if (r.outline.spine.kind !== 'teeth' && r.outline.edge.kind !== 'teeth') {
    const od = r.outline.spine.dev >= r.outline.edge.dev ? { v: r.outline.spine.dev, at: r.outline.spine.devAt, s: T('grzbiet', 'spine') } : { v: r.outline.edge.dev, at: r.outline.edge.devAt, s: T('krawędź', 'edge') };
    line(od.v <= Q.outline, `Nierówności obrysu: największa odchyłka od prostych i łuków ${mm(od.v)} (${od.s}, ${where(od.at)}; dopuszczalne ${mm(Q.outline, 1)}).`,
      `Outline unevenness: largest deviation from the straights and curves ${mm(od.v)} (${od.s}, ${where(od.at)}; limit ${mm(Q.outline, 1)}).`);
  }
  line(r.flat.bow <= Q.bow && r.flat.twist <= Q.twist, `Boki proste: wygięcie poza płaszczyznę ${mm(r.flat.bow)} (${where(r.flat.at)}), skręt ${num(r.flat.twist, 1)}° (dopuszczalne ${mm(Q.bow, 1)} i ${num(Q.twist)}°).`,
    `Straight sides: bow out of plane ${mm(r.flat.bow)} (${where(r.flat.at)}), twist ${num(r.flat.twist, 1)}° (limits ${mm(Q.bow, 1)} and ${num(Q.twist)}°).`);
  const face = r.dents.face === 'top' ? T('wierzch', 'top') : T('spód', 'bottom');
  line(r.dents.depth <= Q.dent, `Miejscowe zagłębienia: najgłębsze ${mm(r.dents.depth)} (${face}, ${where(r.dents.at)}; dopuszczalne ${mm(Q.dent)}).`,
    `Local dents: deepest ${mm(r.dents.depth)} (${face}, ${where(r.dents.at)}; limit ${mm(Q.dent)}).`);
  // skos: obie ściany pochylone o więcej niż 2° i krawędź wyraźnie cieńsza od głowni (bez szlifu „ściany skosu” to wierzch i spód)
  const b = r.blade, hasBevel = b.top && b.bottom && Math.min(b.top.mean, b.bottom.mean) > 2 && Math.max(b.top.mean, b.bottom.mean) < 60 && b.te.mean < 0.6 * b.thick;
  if (!hasBevel) line(false, 'Ostrze: brak skosu na krawędzi (szlifierka → Ostrze).', 'Edge: no bevel on the edge (grinder → Edge bevel).');
  else {
    const spread = Math.max(b.top.max - b.top.min, b.bottom.max - b.bottom.min), sides = Math.abs(b.top.mean - b.bottom.mean), teS = b.te.max - b.te.min;
    line(spread <= Q.angSpread && sides <= Q.angSides, `Kąt skosu: wierzch ${num(b.top.mean, 1)}°, spód ${num(b.bottom.mean, 1)}° (kąt zawarty ${num(b.top.mean + b.bottom.mean, 1)}°), rozrzut wzdłuż ostrza ${num(spread, 1)}°, różnica stron ${num(sides, 1)}° (dopuszczalne ${num(Q.angSpread)}° i ${num(Q.angSides)}°).`,
      `Bevel angle: top ${num(b.top.mean, 1)}°, bottom ${num(b.bottom.mean, 1)}° (included ${num(b.top.mean + b.bottom.mean, 1)}°), spread along the edge ${num(spread, 1)}°, sides differ by ${num(sides, 1)}° (limits ${num(Q.angSpread)}° and ${num(Q.angSides)}°).`);
    line(b.te.max <= Q.te && teS <= Q.teSpread, `Grubość krawędzi: ${mm(b.te.mean)} (${mm(b.te.min)}–${mm(b.te.max)}; dopuszczalne do ${mm(Q.te, 1)}, rozrzut ${mm(Q.teSpread, 1)}).`,
      `Edge thickness: ${mm(b.te.mean)} (${mm(b.te.min)}–${mm(b.te.max)}; limit ${mm(Q.te, 1)}, spread ${mm(Q.teSpread, 1)}).`);
    line(b.crack < Q.crack, b.crack < Q.crack ? 'Krawędź bez pęknięć.' : 'Krawędź pęknięta (kucie za zimno).', b.crack < Q.crack ? 'No cracks at the edge.' : 'The edge is cracked (forged too cold).');
    out.push(el('p', { className: 'note', textContent: T(`Twardość przy krawędzi: ${b.hrc >= 20 ? `${num(b.hrc)} HRC` : `${num(b.hv)} HV`}.`, `Hardness at the edge: ${b.hrc >= 20 ? `${num(b.hrc)} HRC` : `${num(b.hv)} HV`}.`) }));
  }
  return out;
}
// odpuszczanie: piekarnik nagrzany do ustawionej temperatury, kęs w środku przez zadany czas, potem stygnie na powietrzu
function temper(minutes) {
  if (billet.stats().Tmax > 100) { cutMsg = '!' + T('Kęs jest gorący — najpierw ostudź (odpuszcza się stal zahartowaną do temperatury pokojowej).', 'The billet is hot — cool it first (temper steel quenched to room temperature).'); ui.billet(); return; }
  OVEN.on = true; for (let t = 0; t < minutes * 60; t += 10) billet.step(10, envFn()); OVEN.on = false;
  for (let t = 0; t < 1800; t += 10) billet.step(10, () => AIR);
  SIM.t += minutes * 60 + 1800;
  cutMsg = T(`Odpuszczone ${minutes} min w ${S.ovenT} °C i ostudzone (czas w kuźni +${Math.round(minutes + 30)} min).`, `Tempered ${minutes} min at ${S.ovenT} °C and cooled (forge time +${Math.round(minutes + 30)} min).`);
  ui.billet();
}

/* ---------------- pasek ---------------- */
function bar() {
  const sp = $('speed'); sp.replaceChildren();
  for (const v of [1, 5, 20]) { const b = el('button', { type: 'button', textContent: `×${v}`, title: T('Tempo czasu (ciepło i stygnięcie)', 'Time pace (heating and cooling)'), className: v === S.speed ? 'on' : '' }); b.onclick = () => { S.speed = v; save(); bar(); }; sp.append(b); }
  $('play').textContent = SIM.playing ? T('Pauza', 'Pause') : T('Dalej', 'Play');
  $('sound').textContent = S.sound ? T('Dźwięk: wł.', 'Sound: on') : T('Dźwięk: wył.', 'Sound: off');
}
$('play').onclick = () => { SIM.playing = !SIM.playing; bar(); };
$('sound').onclick = () => { S.sound = !S.sound; save(); if (S.sound) mixer().unlock(); bar(); };
$('restart').onclick = () => newBillet();
function status() {
  const s = billet._stats;
  const mm = Math.floor(SIM.t / 60), ss = Math.floor(SIM.t % 60);
  $('status').textContent = `${T(...SNAME[BL.station])} · ${s ? `${num(s.Tmax)} °C` : ''} · ${T('czas', 'time')} ${mm}:${String(ss).padStart(2, '0')}${S.speed > 1 ? ` (×${S.speed})` : ''}`;
}
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); camera.aspect = v.w / v.h; camera.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true, uiT = 0;
function frame(now, fixedDt) {
  const real = fixedDt !== undefined ? fixedDt : Math.min(0.05, (now - last) / 1000); last = now;
  const dt = SIM.playing ? real * S.speed : 0;
  controls(real);
  placeCamera(real); camera.updateMatrixWorld();
  if (dt > 0) { physics(dt); SIM.t += dt; }
  placeBillet(real); view.update(); updateAim(); placeTools(real);
  forgeLook(); lightFromBillet(); particles(real); sound();
  uiT += real; if (uiT > 0.4) { uiT = 0; billet._stats = billet.stats(); billet._H = billet._stats.H; ui.live(); status(); }
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { if (running) frame(now); requestAnimationFrame(loop); }

// ForgeApi: stan i czynności bez myszy (testy, AI)
window.ForgeApi = {
  state: () => ({ station: BL.station, rot: BL.rot, slide: BL.slide, depth: BL.depth, dip: BL.dip, hammerUp, forgeT: FG.T, t: SIM.t, stats: billet.stats(), ops: billet.ops.map((o) => ({ ...o })) }),
  go: (st) => { goStation(st); return BL.station; },
  // advance(s) — symulacja bez rysowania (kroki 1/30 s)
  advance(sec, d = 1 / 30) { for (let k = 0; k < Math.round(sec / d); k++) { controls(d); placeCamera(d); physics(d * S.speed); SIM.t += d * S.speed; placeBillet(d); } view.update(); return this.state(); },
  // uderzenie w punkt kęsa (x wzdłuż, l w poprzek, w układzie kęsa) z zamachu h [m]
  blowAt(x = 0, l = 0, h = 0.3) {
    if (BL.station !== 'anvil') return null;
    placeBillet(1); view.update(); view.mesh.updateMatrixWorld(true);
    const from = new THREE.Vector3(x, l, billet.stats().Hmed / 2).applyMatrix4(BL.M); from.y = FACE_Y + 0.3;   // środek grubości (kęs na krawędzi też)
    ray.set(from, new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObject(view.mesh, false)[0]; if (!hit) return null;
    swing = { t: 0, dur: 0, from: h, at: hit.point.clone() }; strike(); swing = null; view.update(); return lastBlow;
  },
  set(o = {}) { for (const k of Object.keys(o)) if (k in S) S[k] = o[k]; save(); ui.steel(); ui.billet(); return { ...S }; },
  rotate() { BL.rot = (BL.rot + 1) % 4; return BL.rot; },
  stack: (k) => billet.stackCut(k), twist: (turns) => twistBillet(turns),
  grind: (t) => billet.grind(t), etch: (m) => billet.etch(m),
  place: (id) => { if (id === 'face' || id === 'horn') { setPlace(id); BL.fade = 1; } return BL.place; },
  hornD: (d) => { if (Number.isFinite(d) && d >= 16 && d <= 52) S.hornD = d; return S.hornD; }, slide: (d) => { if (Number.isFinite(d)) slideBillet(d); return BL.place === 'horn' ? BL.hx : BL.slide; },
  grindFace: (side, d) => billet.grindFace(side, d), grindSide: (side, d) => billet.grindSide(side, d), grindEnd: (end, d) => billet.grindEnd(end, d),
  grindBevel: (o) => billet.grindBevel(o), inspect: () => billet.inspect(), flux: () => billet.flux(), temper: (m) => temper(m),
  dip: (d) => { BL.dip = d; }, depth: (d) => { BL.depth = d; }, newBillet: () => newBillet(),
  pause(on) { running = !on; }, frame: (d = 1 / 30) => frame(performance.now(), d),
  objects: () => ({ scene, camera, billet, view, anvil, forge, hammer, tongs, arms, renderOnce: (cam) => look.render(scene, cam || camera) }),
};

buildHammer(); newBillet(); bar(); ui.steel();
// pierwsza klatka: kęs na kowadle, zimny
camera.updateMatrixWorld(); placeCamera(0); forge.group.updateMatrixWorld(true);
forgeLight.position.copy(forge.mouth).applyMatrix4(forge.group.matrixWorld).add(new THREE.Vector3(-0.01, 0, 0));   // 1 cm w głąb otworu: światło wychodzi z komory, czoło pieca (w płaszczyźnie otworu) nie jest nim oświetlone
placeBillet(0); view.update(true);
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.forge.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  for (const w of ['info', 'perf']) W.show(w, false);
  W.show('steel', true); W.show('billet', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
