// Laboratorium chemiczne. Stół laboratoryjny z szkłem (ChemKit: zlewki, kolby, menzurka), odczynniki na półkach
// (butelki z etykietami, wkraplacze, słoiki), palnik Bunsena z trójnogiem i siatką.
// - Naczynie ma zawartość (chem.js: jony w molach, pH z bilansu ładunków, osady, reakcje, ciepło) i jej obraz
//   (render/chem/liquid.js: ciecz z załamaniem i barwą z pochłaniania, smugi świeżo wlanego roztworu, bąble, zawiesina,
//   osad, piana); piana ponad pojemność wypływa z szyjki (effects.js), gorąca ciecz paruje.
// - Przelewanie: naczynie unosi się nad cel, obraca wokół dzióbka i przechyla, aż ciecz sięgnie krawędzi; wydatek
//   z przelewu przez krawędź Q = Cd·⅔·b·√(2g)·h^1,5 (h — wysokość cieczy nad dzióbkiem), struga po torze balistycznym
//   (LiquidKit) trafia w otwór celu. Butelki z półki przelewają tak samo, wkraplacz daje krople po 0,05 ml, słoik
//   z sodą sypie proszek, wstążka magnezu wpada do naczynia.
// - Palnik: gaz i powietrze (płomień niebieski albo świecący), moc grzania naczynia na siatce, próba płomieniowa.
// - Pokazy: pasta do zębów dla słonia (scena startowa), wulkan, złoty deszcz, wodorotlenek miedzi, krew z żelaza,
//   miareczkowanie z fenoloftaleiną, magnez w kwasie, chlorek srebra, tęcza wskaźnika uniwersalnego.
// - Pierwiastki (okno Pierwiastki): lit, sód i potas w słoikach pod olejem parafinowym, gal w słoiku, rtęć
//   w grubościennej butelce; przekładanie pęsetą (kawałki) albo pipetą Pasteura (ciekła rtęć, stopiony gal) do probówek
//   i innych naczyń, także z naczynia do naczynia; zachowanie z metals.js (reakcje z wodą i etanolem, topnienie,
//   pływanie, zapłon, spalanie, parowanie rtęci, przechłodzony gal), obraz z render/chem/metal-pieces.js.
// Dla AI i testów: ChemApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage } from '../../core/stage.js';
import { createJet, tickLiquids } from '../../render/fluid/liquid.js';
import { isGlassMat, glassware, stopper, labelTex, label, GLASS, watchGlass } from '../../models/chem/glassware.js';
import { createBurner, hose } from '../../models/chem/burner.js';
import { createBench } from '../../models/chem/bench.js';
import { createVesselVisual, fogMaterial, UVU } from '../../render/chem/liquid.js';
import { mergeStatic } from '../../render/merge-static.js';
import { createScope } from './scope.js';
import { fluoOf, UV_LAMPS, wlRGB } from '../../behaviors/chem/fluo.js';
import { ENV } from '../../behaviors/chem/env.js';
import { createCondense, stepCondense, fogOf, massOf, FLUE_H2O } from '../../behaviors/chem/condense.js';
import { createFoam, createSteam, createFalling } from '../../render/chem/effects.js';
import { Mixture, REAGENTS, SOLIDS, SPECIES, FLAME_SALTS, EQUATIONS, FESCN, gasVolume, ETOH, REDOX_EQ, FUELS, REAGENT_CATS, reagentCat, VOLATILE, ORG, bubble } from '../../behaviors/chem/chem.js';
import { METALS, ALKALI, SHELF, METAL_EQ, OXIDANTS, piece, restorePiece, stepMetals, volOf, radOf, ashMass, nice } from '../../behaviors/chem/metals.js';
import { SPECIES as SP0 } from '../../behaviors/chem/chem.js';
import { createMetalVisual, jarContents, flameTex } from '../../render/chem/metal-pieces.js';
import { drawPeriodicTable } from '../../render/atoms/table.js';
import { createThermal, THERMAL_CSS } from '../../render/chem/thermal.js';
import { createSparks } from '../../render/chem/sparks.js';
import { electrode as makeElectrode, meter as makeMeter, supply as makeSupply, bridge as makeBridge, wire as makeWire } from '../../models/chem/electro.js';
import { stepCell, ELECTRODES, electrodeMass0, restPotential } from '../../behaviors/chem/electro.js';
import { SUBST } from '../../behaviors/chem/substances.js';
import { createColumn } from '../../behaviors/chem/column.js';
import { rack as makeRack, hood as makeHood, cabinet as makeCabinet } from '../../models/chem/furniture.js';
import { createAir, captureEff, AIR_LIMITS } from '../../behaviors/chem/air.js';
import { CATS } from '../../models/atoms/elements.js';
import { props, phaseAt } from '../../models/atoms/props.js';
import { ION_FLUO } from '../../models/atoms/fluorescence.js';
import { loadState } from '../shared/saved.js';
import { createRigs } from './rigs.js';
import { spatula as makeSpatula, stirrer as makeStirrer, stirBar, STIRRER, tweezers as makeTweezers, pasteur as makePasteur } from '../../models/chem/instruments.js';
import { ATTACH } from '../../models/chem/stand.js';
import { corkRing, buildDistill, filterPaper, splint as makeSplint } from '../../models/chem/distill.js';
import { T, num, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
// tryb gry (labs/chem-play.html): sama scena z nakładką (play.js) zamiast okien; osobny zapis stołu i ustawień
const PLAY = document.body.classList.contains('chemPlay');
const hooks = {};   // play.js: placed(v) — nowe naczynie z szuflady trafia na stół jako duch za kursorem
const KEY = PLAY ? 'tornado.chemistry.play.v1' : 'tornado.chemistry.v1';
const S = loadState(KEY, { speed: 1, demo: 'elephant', gas: 0.7, air: 0.8, salt: 'NaCl', envT: 20, envP: 1, tsOn: false, tsT: 80 },
  { speed: [1, 5, 20, 60], demo: (v) => typeof v === 'string', gas: (v) => v >= 0 && v <= 1, air: (v) => v >= 0 && v <= 1, salt: (v) => typeof v === 'string', envT: (v) => v >= -50 && v <= 100, envP: (v) => v >= 0.05 && v <= 10, tsOn: (v) => typeof v === 'boolean', tsT: (v) => v >= 0 && v <= 500 });
// warunki w pracowni (temperatura powietrza, ciśnienie) — przed utworzeniem naczyń (nowe ciecze mają temperaturę pracowni)
ENV.T = S.envT; ENV.P = S.envP;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };
translateDom();

const stage = createStage($('view'), { far: 400, shadow: 2048 });
const { scene, camera } = stage;
stage.renderer.localClippingEnabled = true;   // warstwa heksanu nad wodą (liquid.js)
camera.near = 0.02; camera.updateProjectionMatrix();
const bench = createBench(); scene.add(bench.group);
const TOP = bench.top, UP = new THREE.Vector3(0, 1, 0);
// oprawy świetlówkowe nad stołem (ok. 4000 K): ciepłe światło wnętrza obok dziennego z okna
for (const x of [-0.8, 0.8]) { const l = new THREE.SpotLight(0xfff1de, 6, 4, 1.0, 0.8, 2); l.position.set(x, TOP + 1.5, 0.35); l.target.position.set(x * 0.6, TOP, 0.05); scene.add(l, l.target); }

/* ---------------- meble: dygestorium, szafa na odczynniki, szafki pod blatem, stojaki na probówki ---------------- */
// dygestorium stoi na prawo od stołu, szafa na odczynniki — na lewo, przy ścianie
const HOOD = makeHood(), HOOD_X = bench.size[0] / 2 + 0.04 + 0.6; HOOD.group.position.set(HOOD_X, 0, 0); scene.add(HOOD.group);
const CAB = makeCabinet(), CAB_X = -bench.size[0] / 2 - 0.05 - CAB.width / 2, CAB_Z = -bench.size[1] / 2 - 0.12 + CAB.depth / 2 + 0.005;
CAB.group.position.set(CAB_X, 0, CAB_Z); scene.add(CAB.group);
let cabHold = 0, hoodFan = S.hoodFan ?? true;
HOOD.setSash(S.sash ?? 0.45);
// powierzchnie robocze: blat stołu i blat w komorze dygestorium (marginesy: tył stołu — słupki półek)
const SURF = [
  { x0: -bench.size[0] / 2, x1: bench.size[0] / 2, z0: -bench.size[1] / 2 + 0.17, z1: bench.size[1] / 2 },
  { x0: HOOD_X + HOOD.work.x0, x1: HOOD_X + HOOD.work.x1, z0: HOOD.work.z0, z1: HOOD.work.z1, hood: true },
];
function onSurface(p, mx = 0.08, mz0 = 0.08, mz1 = 0.06) {
  let best = null, bd = Infinity;
  for (const s of SURF) {
    const x = Math.max(s.x0 + mx, Math.min(s.x1 - mx, p.x)), z = Math.max(s.z0 + (s.hood ? 0.01 : mz0), Math.min(s.z1 - (s.hood ? 0.01 : mz1), p.z)), d = Math.hypot(x - p.x, z - p.z);
    if (d < bd) { bd = d; best = new THREE.Vector3(x, TOP, z); }
  }
  return best;
}
const inHood = (v) => v.pos.x > HOOD_X + HOOD.work.x0 - 0.02 && v.pos.x < HOOD_X + HOOD.work.x1 + 0.02 && v.pos.z < HOOD.work.z1 + 0.05 && v.pos.y < TOP + HOOD.height;
// powietrze w pracowni: emisje z naczyń (część w dygestorium zabiera wyciąg)
const air = createAir({ V: 60, ach: 2 });
const faceV = () => (HOOD.sash < 0.02 ? Infinity : HOOD.Q / (HOOD.open.w * HOOD.sash));
function emit(v, k, mol) { air.add(k, mol, inHood(v) && hoodFan ? captureEff(faceV()) : 0); }
function stepAir(cdt, dt) {
  air.step(cdt, hoodFan ? HOOD.Q : 0);
  cabHold = Math.max(0, cabHold - dt); const want = S.cabOpen || cabHold > 0 ? 1 : 0; if (CAB.open !== want) CAB.setOpen(CAB.open + Math.sign(want - CAB.open) * Math.min(Math.abs(want - CAB.open), dt * 1.5));
  for (const cb of bench.cupboards) { cb.hold = Math.max(0, (cb.hold || 0) - dt); const w = cb.hold > 0 ? 1 : 0; if (cb.open !== w) cb.setOpen(cb.open + Math.sign(w - cb.open) * Math.min(Math.abs(w - cb.open), dt * 1.8)); }
  for (const r of racks) for (const [i, vid] of r.tubes) { const v = byId(vid); if (!v || v.anim || v.heldBy || (drag && drag.v === v) || !v.inRack || v.inRack.r !== r) { r.tubes.delete(i); continue; } v.pos.copy(slotPos(r, i)); v.home.copy(v.pos); }
}
// zapas szkła w szafkach pod blatem (dekoracja) i wyjmowanie nowego naczynia z najbliższej szafki
for (const cb of bench.cupboards) {
  [['beaker250', -0.15], ['flask250', 0.02], ['beaker100', 0.17]].forEach(([gid, dx]) => { const g = glassware(gid); g.group.position.set(cb.x + dx * (cb.inner.w / 0.55), cb.y + cb.floors[0], cb.z - 0.08); g.group.traverse((o) => { if (o.isMesh) o.castShadow = false; }); scene.add(g.group); });
}
// nieruchome części mebli scalone w jedną siatkę na materiał (drzwiczki, okno dygestorium i zawór zostają osobno)
const MERGED = [bench.group, HOOD.group, CAB.group].map((g) => mergeStatic(g));
function fromCupboard(v, spot) {
  const cb = bench.cupboards.reduce((a, c) => (Math.abs(c.x - spot.x) < Math.abs(a.x - spot.x) ? c : a), bench.cupboards[0]); cb.hold = 2.2;
  v.pos.set(cb.x, cb.y + cb.floors[0], cb.z + 0.12); v.home.copy(v.pos); v.group.position.copy(v.pos);
  setTimeout(() => flight(v, spot, new THREE.Quaternion(), 1.0, () => { v.home.copy(spot); }), 350);
}
// stojaki na probówki: gniazda (lokalnie), probówki trzymane w gniazdach
const racks = []; let nextR = 1;
function addRack(pos, nTubes = 0) {
  const o = makeRack(), r = { id: nextR++, pos: pos.clone().setY(TOP), obj: o, tubes: new Map() };
  o.group.position.copy(r.pos); o.group.traverse((x) => { if (x.isMesh) x.userData.rackId = r.id; }); scene.add(o.group); racks.push(r);
  for (let i = 0; i < nTubes; i++) { const v = makeVessel('tube', { pos: slotPos(r, i) }); putInRack(v, r, i); }
  return r;
}
const slotPos = (r, i) => new THREE.Vector3(r.pos.x + r.obj.slots[i].x, r.pos.y + r.obj.base, r.pos.z + r.obj.slots[i].z);
function putInRack(v, r, i) { if (v.inRack) v.inRack.r.tubes.delete(v.inRack.i); v.inRack = { r, i }; r.tubes.set(i, v.id); v.pos.copy(slotPos(r, i)); v.home.copy(v.pos); v.onBurner = false; }
function freeSlotNear(p, v) { let best = null, bd = 0.018; for (const r of racks) r.obj.slots.forEach((s, i) => { const q = slotPos(r, i), d = Math.hypot(q.x - p.x, q.z - p.z); const occ = r.tubes.get(i); if (d < bd && (!occ || occ === v.id)) { bd = d; best = { r, i }; } }); return best; }
function pickRack() { const hits = ray.intersectObjects(racks.map((r) => r.obj.group), true); for (const h of hits) { const r = racks.find((x) => x.id === h.object.userData.rackId); if (r) return r; } return null; }
function removeRack(r) { for (const [, vid] of r.tubes) { const v = byId(vid); if (v) v.inRack = null; } scene.remove(r.obj.group); racks.splice(racks.indexOf(r), 1); }
function hoodUI() {
  const box = $('hoodBox'); if (!box) return;
  const kids = [], fan = el('button', { type: 'button', textContent: hoodFan ? T('Wyłącz wyciąg', 'Turn the extraction off') : T('Włącz wyciąg', 'Turn the extraction on') }); fan.onclick = () => { hoodFan = !hoodFan; S.hoodFan = hoodFan; save(); hoodUI(); };
  const ss = el('input', { type: 'range', min: 0, max: 0.75, step: 0.01, value: HOOD.sash }), so = el('output', { textContent: `${Math.round(HOOD.sash * 100)} cm` }); ss.oninput = () => { HOOD.setSash(+ss.value); S.sash = HOOD.sash; so.textContent = `${Math.round(HOOD.sash * 100)} cm`; save(); };
  const cab = el('button', { type: 'button', textContent: S.cabOpen ? T('Zamknij szafę z odczynnikami', 'Close the reagent cabinet') : T('Otwórz szafę z odczynnikami', 'Open the reagent cabinet') }); cab.onclick = () => { S.cabOpen = !S.cabOpen; save(); hoodUI(); };
  kids.push(el('h3', { className: 'chemH', textContent: T('Dygestorium', 'Fume hood') }), el('div', { className: 'btns' }, fan), el('div', { className: 'chemRow' }, el('span', { textContent: T('Okno', 'Sash') }), ss, so), el('div', { id: 'hoodStats' }));
  kids.push(el('h3', { className: 'chemH', textContent: T('Szafa na odczynniki', 'Reagent cabinet') }), el('div', { className: 'btns' }, cab));
  kids.push(el('h3', { className: 'chemH', textContent: T('Powietrze w pracowni (60 m³)', 'Air in the lab (60 m³)') }), el('div', { id: 'airStats' }));
  kids.push(el('p', { className: 'note', textContent: T('Gazy i pary z otwartych naczyń trafiają do powietrza pracowni; z naczyń w dygestorium zabiera je wyciąg (900 m³/h), jeśli prędkość w otworze okna wystarcza (ok. 0,4 m/s). Wentylacja wymienia powietrze ok. 2 razy na godzinę, wyciąg dygestorium dużo szybciej. NDS — najwyższe dopuszczalne stężenie (8 h), NDSCh — chwilowe (15 min).', 'Gases and vapours from open vessels go into the lab air; from vessels in the fume hood the extraction (900 m³/h) takes them away if the air speed in the sash opening is high enough (about 0.4 m/s). Ventilation changes the air about twice an hour, the hood much faster. OEL — 8-hour limit, STEL — 15-minute limit.') }));
  box.replaceChildren(...kids); airStats();
}
function airStats() {
  const hs = $('hoodStats'), as = $('airStats'); if (!hs || !as) return;
  const vf = faceV(); hs.replaceChildren(statRows([[T('Prędkość w otworze', 'Face velocity'), hoodFan ? (vf === Infinity ? T('okno zamknięte', 'sash closed') : `${num(vf, 2)} m/s`) : T('wyciąg wyłączony', 'extraction off')], [T('Wychwyt oparów', 'Capture'), hoodFan ? `${Math.round(captureEff(vf) * 100)} %` : '0 %']]));
  const rows = air.rows().filter((q) => q.c > 1e-6 || q.k === 'Cl2' || q.k === 'Hg');
  as.replaceChildren(statRows(rows.map((q) => [`${q.f} (${T(q.name, q.nameEn)})`, `${num(q.c, q.c < 0.1 ? 3 : 1)} mg/m³ · ${T('NDS', 'OEL')} ${q.nds}${q.frac > 1 ? T(' — PRZEKROCZONE!', ' — EXCEEDED!') : ''}`])));
}

/* ---------------- palnik ---------------- */
const burner = createBurner(), BURNER_POS = new THREE.Vector3(0.62, TOP, 0.06);
burner.group.position.copy(BURNER_POS); scene.add(burner.group);
scene.add(hose(BURNER_POS.clone().add(burner.nozzle), bench.tap));
const TRIPOD = BURNER_POS.clone().setY(TOP + burner.tripodTop);
// iskry z opiłków żelaza: pole płomienia — w stożku gaz ok. 1500 °C (otwarte powietrze; świecący płomień chłodniejszy)
// i 2–3 m/s w górę, nad płomieniem słabnący pióropusz gorącego powietrza
const sparks = createSparks(scene);
function flameGas(p) {
  const on = lit(), lum = Math.max(0, 1 - S.air / 0.35), H = 0.06 + S.gas * 0.06 + lum * 0.07, R0 = 0.009 * (0.75 + S.gas * 0.35) * (1 + lum * 0.15);
  const y = p.y - (TOP + 0.1365), r = Math.hypot(p.x - BURNER_POS.x, p.z - BURNER_POS.z);
  if (!on || y < 0) return { T: ENV.T, vy: 0 };
  const Tf = 1500 - 500 * lum, inR = R0 * Math.sqrt(Math.max(0, 1 - y / H));
  if (y < H && r < inR) return { T: Tf, vy: 1.5 + S.gas * 1.5 };
  const yy = Math.max(0, y - H * 0.7), f = Math.exp(-yy / 0.06) * Math.exp(-((r / (R0 + yy * 0.25)) ** 2));
  return { T: ENV.T + (Tf - ENV.T) * 0.6 * f, vy: (1 + S.gas) * f };
}
function sprinkleFilings(grams = 0.3) {
  if (!burnerOn) { burnerOn = true; burnerUI(); }
  const lum = Math.max(0, 1 - S.air / 0.35), H = 0.06 + S.gas * 0.06 + lum * 0.07;
  sparks.sprinkle(new THREE.Vector3(BURNER_POS.x - 0.004, TOP + 0.1365 + H * 0.75, BURNER_POS.z), grams);
}
let burnerOn = false, flameTest = 0, flameSalt = null;
// termostat palnika: czujnik w naczyniu na palniku (termometr, jeśli włożony — inaczej temperatura cieczy); przy
// temperaturze docelowej zawór gazu się zamyka, 1 °C niżej palnik zapala się znowu (zapalarka) — burnerOn to zamiar
// użytkownika, lit() — czy płomień naprawdę się pali
let thermoCut = false;
let scope = null;   // mikroskop, szkiełko, pipeta (scope.js) — tworzony po scenie
const lit = () => burnerOn && !thermoCut;

/* ---------------- naczynia ---------------- */
const vessels = []; let nextId = 1, selected = null;
const world = new THREE.Group(); scene.add(world);
const foam = createFoam(), steam = createSteam(), falling = createFalling();
scene.add(foam.mesh, steam.points, falling.mesh);
const rigs = createRigs({ scene, TOP, vessels, byId: (id) => byId(id), falling, status, T });
let selStand = null;
// mieszadła magnetyczne z grzaniem i szpatułka (leży na blacie, gdy nie pracuje)
const stirrers = []; let nextM = 1;
function addStirrer(pos) { const o = makeStirrer(), m = { id: nextM++, pos: pos.clone().setY(TOP), obj: o, speed: 0, heat: 0, T: ENV.T }; o.group.position.copy(m.pos); o.group.traverse((x) => { if (x.isMesh) x.userData.stirId = m.id; }); scene.add(o.group); stirrers.push(m); stirUI(); return m; }
function removeStirrer(m) { scene.remove(m.obj.group); stirrers.splice(stirrers.indexOf(m), 1); stirUI(); }
const onStirrer = (v) => (v.anim || v.heldBy || v.reagent ? null : stirrers.find((m) => Math.hypot(v.pos.x - m.pos.x, v.pos.z - m.pos.z) < 0.03 && Math.abs(v.pos.y - (m.pos.y + STIRRER.top)) < 0.004) || null);
const SPAT_REST = new THREE.Vector3(-0.55, TOP + 0.0025, 0.33);
const spat = makeSpatula(); spat.position.copy(SPAT_REST); spat.rotation.set(0, 0.4, Math.PI / 2); scene.add(spat);
let spatAnim = null;
// pęseta i pipeta Pasteura (przekładanie metali) leżą na blacie obok szpatułki
const TWZ_REST = new THREE.Vector3(-0.47, TOP + 0.0035, 0.36), PIP_REST = new THREE.Vector3(-0.4, TOP + 0.0045, 0.36);
const qLie = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, Math.PI / 2)), qWork = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0.08));
const twz = makeTweezers(), pip = makePasteur();
twz.position.copy(TWZ_REST); twz.quaternion.copy(qLie); pip.position.copy(PIP_REST); pip.quaternion.copy(qLie); scene.add(twz, pip);
const heldMat = new THREE.MeshStandardMaterial({ color: 0xd0d0cc, metalness: 1, roughness: 0.15 }), heldPiece = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), heldMat); heldPiece.visible = false; heldPiece.userData.doctorOk = "clash"; scene.add(heldPiece);
let toolAnim = null;
const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.85, depthWrite: false })); ring.visible = false; ring.renderOrder = 5; scene.add(ring);

function makeVessel(gid, { pos, reagent = null, name = null, metal = null } = {}) {
  if (metal) { reagent = 'metal:' + metal; const D = METALS[metal]; name = name || T(`${D.name[0].toUpperCase() + D.name.slice(1)} (${metal})`, `${D.nameEn} (${metal})`); }
  const R = reagent ? REAGENTS[reagent] : null;
  const amber = !!(R && R.amber), gkind = R ? (R.solid ? 'jar' : R.drops ? 'dropper' : 'bottle') : gid;
  const g = glassware(gkind, { amber: amber && gkind !== 'jar' });
  const v = { id: nextId++, g, gid: gkind, reagent, name: name || (R ? T(R.name, R.nameEn) : T(g.def.name, g.def.nameEn)), mix: new Mixture({ glassKg: g.glassKg, area: Math.PI * (g.def.D / 2) * (g.def.D / 2) + Math.PI * g.def.D * g.def.H, path: (g.def.D - 2 * g.def.t) * 100 }),
    group: new THREE.Group(), home: pos.clone(), pos: pos.clone(), quat: new THREE.Quaternion(), anim: null, foamV: 0, stir: 0, onBurner: false, ev: null, hist: [], rod: null, cap: null };
  v.group.add(g.group); v.vis = createVesselVisual(g); g.group.add(v.vis.group); v.mix.Vmax = g.volMax * 1000;   // L — do wyrzutu cieczy
  if (R) {
    if (gkind === 'bottle') { v.cap = stopper(g, R.plastic ? 'cap' : 'glass'); g.group.add(v.cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.comp && Object.keys(R.comp).length ? 'cz.d.a. · 250 ml' : '250 ml', hazard: R.hazard, band: R.amber ? '#8a4b12' : '#2d5ea8' }), { y0: 0.02, h: 0.06, arc: 1.7 })); }
    else if (gkind === 'dropper') { v.cap = stopper(g, 'dropper'); g.group.add(v.cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: '50 ml', band: '#6b4fa8' }), { y0: 0.012, h: 0.035, arc: 1.8 })); }
    else { v.cap = stopper(g, 'cap'); v.cap.children[0].scale.set(1.05, 0.7, 1.05); g.group.add(v.cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.solid === 'Mg' ? '25 g' : '500 g', band: '#3b7d4a' }), { y0: 0.015, h: 0.045, arc: 1.6 })); }
    refill(v);
  }
  if (metal) {
    // słoik z metalem: zawartość (pod olejem, sztabka, rtęć), nakrętka i etykieta
    const D = METALS[metal]; v.metalJar = metal; v.stockG = D.stock; g.group.add(jarContents(g, metal));
    v.cap = stopper(g, 'cap'); v.cap.children[0].scale.set(1.05, 0.7, 1.05); g.group.add(v.cap);
    const sub = D.store === 'oil' ? T(`${D.stock} g · pod olejem parafinowym`, `${D.stock} g · under paraffin oil`) : `${D.stock} g`;
    // etykieta obrócona w bok — z przodu widać przez szkło zawartość
    const lb = label(g, labelTex({ title: T(D.name, D.nameEn), formula: metal, sub, hazard: D.alkali ? 'water' : metal === 'Hg' ? 'tox' : 'corr', band: '#5b5f66' }), D.store === 'vial' ? { y0: 0.006, h: 0.024, arc: 1.6 } : { y0: 0.008, h: 0.03, arc: 1.4 }); lb.rotation.y = 1.25; g.group.add(lb);
  }
  if (!reagent) { v.metals = []; v.ash = {}; v.mvis = createMetalVisual(g); g.group.add(v.mvis.group); }
  if (gkind === 'burette' || gkind === 'sep250') rigs.makeBurette(v);   // rozdzielacz ma taki sam kurek
  if (gkind === 'sep250') v.sep = true;
  if (gkind === 'rbf250') { v.cork = corkRing(); g.group.add(v.cork); }
  if (gkind === 'funnel') { const pf = filterPaper(0.0455, 0.0755); pf.position.y = g.y0 + 0.077; g.group.add(pf); v.cake = {}; v.cakeMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); v.cakeMesh.position.y = g.y0 + 0.0775; v.cakeMesh.visible = false; g.group.add(v.cakeMesh); v.cakeH = -1; }
  if (!R && gkind !== 'burette' && gkind !== 'tube' && gkind !== 'cylinder') { v.bar = stirBar(); v.bar.visible = false; v.bar.position.y = g.y0 + 0.0032; g.group.add(v.bar); v.barA = 0; }
  v.group.traverse((o) => { if (o.isMesh) o.userData.vid = v.id; }); v.group.userData.vid = v.id;
  v.group.position.copy(pos); world.add(v.group); vessels.push(v);
  return v;
}
function refill(v) {
  const R = REAGENTS[v.reagent]; if (!R) return; v.calm = 0; v.mix.empty();
  if (R.solid) { v.stock = R.solid === 'Mg' ? 25 : 500; return; }
  v.mix.add(v.reagent, R.drops ? 0.04 : 0.2);
}
const glassOf = () => vessels.filter((v) => !v.reagent);
const byId = (id) => vessels.find((v) => v.id === id);
function removeVessel(v) { rigs.release(v); setCondenser(v, null); for (const o of vessels) { if (o.onV === v.id) o.onV = null; if (o.cond && o.cond.to === v.id) o.cond.to = null; } for (const th of rigs.thermos) if (th.in === v.id) rigs.lay(th); rigs.setStopper(v, null); for (const o of vessels) if (o.stopper && o.stopper.to === v.id) o.stopper.to = null; world.remove(v.group); vessels.splice(vessels.indexOf(v), 1); if (selected === v) select(null); vesselUI(); }

// półki: butelki (dolna), wkraplacze i słoiki (górna)
const shelfV = [];
{
  // odczynniki ustawione kategoriami (REAGENT_CATS), kolejno od lewej, odstęp z szerokości naczyń
  const byCat = (keys) => REAGENT_CATS.flatMap(([c]) => keys.filter((k) => reagentCat(k) === c));
  const liq = byCat(Object.keys(REAGENTS).filter((k) => !REAGENTS[k].solid && !REAGENTS[k].drops)), top = byCat(Object.keys(REAGENTS).filter((k) => REAGENTS[k].solid || REAGENTS[k].drops));
  const W = bench.size[0] / 2 - 0.06, row = (items, y) => { const D = items.map(([g]) => GLASS[g].D), gap = Math.min(0.04, Math.max(0.006, (2 * W - D.reduce((a, d) => a + d, 0)) / Math.max(1, items.length - 1))); let x = -W; items.forEach(([g, o], i) => { shelfV.push(makeVessel(g, { ...o, pos: new THREE.Vector3(x + D[i] / 2, y, bench.shelfZ) })); x += D[i] + gap; }); };
  row(liq.map((k) => ['bottle', { reagent: k }]), bench.shelves[0]);
  // górna półka: wkraplacze i słoiki z ciałami stałymi, potem pierwiastki (przezroczyste słoiki, rtęć w grubościennej butelce)
  row(top.filter((k) => !REAGENTS[k].solid).map((k) => ['dropper', { reagent: k }]), bench.shelves[1]);
  // szafa na odczynniki: ciała stałe (słoiki) i pierwiastki (litowce pod olejem, rtęć w grubościennej butelce)
  const cabRow = (items, y) => { const W2 = CAB.width / 2 - 0.05, D = items.map(([g]) => GLASS[g].D), gap = Math.max(0.004, (2 * W2 - D.reduce((a, d) => a + d, 0)) / Math.max(1, items.length - 1)); let x = CAB_X - W2; items.forEach(([g, o], i) => { const v = makeVessel(g, { ...o, pos: new THREE.Vector3(x + D[i] / 2, y, CAB_Z + 0.01) }); v.inCab = true; shelfV.push(v); x += D[i] + gap; }); };
  cabRow(top.filter((k) => REAGENTS[k].solid).map((k) => ['jar', { reagent: k }]), CAB.shelves[2]);
  cabRow(SHELF.map((sym) => [METALS[sym].store === 'vial' ? 'vial' : 'jarS', { metal: sym }]), CAB.shelves[3]);
}
const metalJar = (sym) => shelfV.find((v) => v.metalJar === sym);
// szkło butelek i słoików z półek i szafy (ścianki, korki szklane, pipety — wspólne materiały szkła): jedna siatka
// z instancjami na rodzaj części zamiast ok. 280 osobnych; oryginały zostają w grupach naczyń (warstwa 1 — nie są
// rysowane, ale łapie je promień wybierania), instancje idą za nimi, gdy naczynie się rusza albo znika
const shelfGlass = (() => {
  scene.updateMatrixWorld(true); const by = new Map();
  for (const v of shelfV) { let i = 0; v.group.traverse((o) => { if (!o.isMesh || Array.isArray(o.material) || !isGlassMat(o.material)) return; const key = `${v.g.id}|${i++}|${o.geometry.attributes.position.count}|${o.material.uuid}`; if (!by.has(key)) by.set(key, []); by.get(key).push(o); }); }
  const items = [];
  for (const list of by.values()) {
    const f = list[0], im = new THREE.InstancedMesh(f.geometry, f.material, list.length); im.renderOrder = f.renderOrder; im.frustumCulled = false; im.userData.doctorOk = ['clash', 'seethrough', 'zfight']; scene.add(im);
    list.forEach((o, k) => { o.layers.set(1); items.push({ o, im, k, last: new Float32Array(16).fill(NaN), vis: null }); });
  }
  return items;
})();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function syncShelfGlass() {
  const dirty = new Set();
  for (const it of shelfGlass) {
    let vis = it.o.visible, p = it.o; for (; vis && p.parent; p = p.parent) vis = p.parent.visible; vis = vis && p === scene;
    const e = it.o.matrixWorld.elements; let same = vis === it.vis; if (same && vis) for (let j = 0; j < 16; j++) if (e[j] !== it.last[j]) { same = false; break; }
    if (same) continue;
    it.vis = vis; it.last.set(e); it.im.setMatrixAt(it.k, vis ? it.o.matrixWorld : ZERO); dirty.add(it.im);
  }
  for (const im of dirty) im.instanceMatrix.needsUpdate = true;
}

/* ---------------- miejsce na stole ---------------- */
const radiusOf = (v) => v.g.def.D / 2 + (v.g.def.kind === 'cylinder' ? 0.01 : 0);
function freeSpot(r) {
  for (let z of [0.12, 0.0, 0.24, -0.08]) for (let x = -0.9; x <= 0.9; x += 0.04) {
    const p = new THREE.Vector3(x, TOP, z); if (p.distanceTo(BURNER_POS) < 0.17) continue;
    if (vessels.every((o) => o.reagent || o.heldBy || o.pos.distanceTo(p) > r + radiusOf(o) + 0.02) && stirrers.every((m) => Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > 0.16 + r) && rigs.stands.every((st) => Math.hypot(st.pos.x - p.x, st.pos.z + 0.02 - p.z) > 0.1 + r)) return p;
  }
  return new THREE.Vector3(0, TOP, 0.3);
}
function addGlass(gid, pos) { const v = makeVessel(gid, { pos: pos || freeSpot(GLASS[gid].D / 2) }); select(v); return v; }

/* ---------------- ruch naczyń (animacje) ---------------- */
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
// przelot: z pozycji a do b łukiem nad stołem (bezpieczna wysokość), w czasie dur
function flight(v, to, toQuat, dur = 1.1, then) {
  const from = v.pos.clone(), fq = v.quat.clone(), lift = Math.max(from.y, to.y) + 0.12 + (v.reagent ? 0.05 : 0);
  v.anim = { kind: 'fly', t: 0, dur, step(dt) {
    this.t += dt; const f = Math.min(1, this.t / this.dur), e = ease(f);
    v.pos.lerpVectors(from, to, e); v.pos.y = from.y + (to.y - from.y) * e + Math.sin(Math.PI * e) * (lift - Math.max(from.y, to.y)) * 1.0 + 0 * f;
    v.quat.slerpQuaternions(fq, toQuat || fq, e);
    if (f >= 1) { v.anim = null; if (then) then(); }
  } };
}
const busy = () => vessels.some((v) => v.anim) || !!spatAnim || !!splAnim || !!toolAnim;

// przelewanie: źródło nad celem, obrót wokół dzióbka; ml — ile przelać (Infinity — wszystko)
const jets = [createJet({ d: 0.006 }), createJet({ d: 0.006 })]; for (const j of jets) scene.add(j.group);
const buretteJet = createJet({ d: 0.0014, drops: 60 }); scene.add(buretteJet.group);
function pour(src, dst, ml, done) {
  if (src.anim || dst.anim) return status(T('Naczynie jest w ruchu.', 'The vessel is moving.'));
  if (src.mix.Vtot <= 1e-6) return status(T('W naczyniu nic nie ma.', 'The vessel is empty.'));
  if (src.stopper || dst.stopper) return status(T('Najpierw zdejmij korek.', 'Take the stopper off first.'));
  for (const o of [src, dst]) if (o.cover) setCover(o, false);   // szkiełko zdejmuje się przed przelaniem
  if (src.burette) return status(T('Z biurety ciecz wypływa kurkiem.', 'Liquid leaves a burette through the stopcock.'));
  if (src.cond || dst.cond) return status(T('Najpierw zdejmij chłodnicę.', 'Take the condenser off first.'));
  if (dst.lying) return status(T('Wstaw lejek w pierścień statywu albo w naczynie.', 'Put the funnel into a stand ring or into a vessel.'));
  if (src.g.def.kind === 'funnel') return status(T('Z lejka ciecz przecieka przez sączek.', 'Liquid leaves a funnel through the filter.'));
  const jet = jets.find((j) => !j.busy) || jets[0]; jet.busy = true;
  const want = Math.min(ml / 1000, src.mix.Vtot), dstC = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y);
  const u = new THREE.Vector3(src.pos.x - dst.pos.x, 0, src.pos.z - dst.pos.z); if (u.lengthSq() < 1e-6) u.set(-1, 0, 0); u.normalize();
  // obrót wokół pionu: dzióbek (lokalne +x) w stronę celu (−u)
  const qYaw = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(u.z, -u.x));
  // dzióbek nad otworem celu, tak wysoko, żeby przechylone naczynie nie zahaczyło o cel
  const spoutW = dstC.clone().addScaledVector(u, dst.g.rim.r * 0.55).add(new THREE.Vector3(0, 0.02 + src.g.def.D * 0.55, 0));
  const poseAt = (th) => { const q = qYaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -th)); const p = spoutW.clone().sub(src.g.spout.clone().applyQuaternion(q)); return { p, q }; };
  const home = src.pos.clone(), homeQ = src.quat.clone(), start = poseAt(0.35);
  let poured = 0, th = 0.35, phase = 'tilt', still = 0;
  const b = src.g.def.kind === 'beaker' ? 0.012 : src.g.def.kind === 'cylinder' ? 0.008 : src.g.rim.r * 1.1;
  flight(src, start.p, start.q, 1.0, () => {
    src.anim = { kind: 'pour', step(dt) {
      // wysokość lustra nad dzióbkiem (w świecie)
      const surf = src.surfW !== undefined ? src.surfW : -1, sp = src.g.spout.clone().applyQuaternion(src.quat).add(src.pos), h = surf - sp.y;
      let Q = h > 0 ? 0.6 * (2 / 3) * (b + 1.5 * h) * Math.sqrt(2 * 9.81) * h ** 1.5 : 0;
      Q = Math.min(Q, src.mix.Vtot / 1000 / Math.max(dt, 1e-3), (want - poured) / 1000 / Math.max(dt, 1e-3));
      // w celu musi być miejsce (lejek: czekamy, aż ciecz przecieknie przez sączek)
      const room = dst.g.volMax - dst.mix.Vtot / 1000, full = room < 4e-6; if (full) Q = 0;
      if (phase === 'tilt') {
        const target = 2.5e-5 * Math.max(0.3, Math.min(1.6, src.mix.Vtot * 1000 / 100));   // m³/s — ok. 25 ml/s
        th += (full ? -0.4 : Q < target ? 0.75 : -0.25) * dt * (Q > target * 2 ? 3 : 1); th = Math.min(1.53, Math.max(0.3, th));
        if (poured >= want - 1e-7 || src.mix.Vtot < 1e-7) phase = 'back';
        if (th >= 1.52 && Q < 2e-7 && !full) { still += dt; if (still > 0.6) phase = 'back'; }
      } else { th -= dt * 1.6; if (src.metals && src.metals.length && src.mix.Vtot < 1e-7 && dst.metals) { for (const p of src.metals) { p.y = -1; p.state = 'new'; dst.metals.push(p); } src.metals.length = 0; } if (th <= 0.3) { src.anim = null; jet.update(dt, { origin: sp, dir: new THREE.Vector3(1, 0, 0), v: 0, on: false }); jet.busy = false; flight(src, home, homeQ, 1.0, () => { if (src.reagent) refill(src); if (done) done(poured); }); return; } }
      const pose = poseAt(th); src.pos.copy(pose.p); src.quat.copy(pose.q);
      const dV = Q * dt * 1000;   // L
      if (dV > 0) { const parcel = src.mix.take(dV); dst.mix.pourIn(parcel); poured += parcel ? parcel.V : 0; dst.stir = Math.max(dst.stir, 0.35); }
      // struga: prędkość wylotu z wysokości lustra, kierunek w stronę celu
      const vOut = Math.sqrt(2 * 9.81 * Math.max(0, h)) * 0.7 + 0.03, dir = u.clone().negate().multiplyScalar(0.3).add(new THREE.Vector3(0, -0.3, 0)).normalize();
      const look = src.mix.look(src.mix.main), att = look.T.map((x) => Math.max(0.02, x) ** 0.12);
      jet.material.attenuationColor.setRGB(...att); jet.material.attenuationDistance = 0.01; jet.material.thickness = 0.01; jet.material.transmission = 1 - look.turb * 0.8; jet.material.color.setRGB(...look.tcol.map((c) => 1 + (c - 1) * look.turb));
      jet.update(dt, { origin: sp, dir, v: Q > 1e-7 ? Math.max(vOut, 0.12) : 0, on: Q > 1e-7, floorY: dst.surfW !== undefined && dst.mix.Vtot > 1e-6 ? dst.surfW : dst.pos.y + dst.g.y0 });
    } };
  });
}
// krople z wkraplacza: pipeta (korek z gruszką) nad naczyniem
function drops(src, dst, n, done) {
  if (src.anim || dst.anim) return;
  const cap = src.cap, R = REAGENTS[src.reagent]; let left = n, t = 0;
  const from = src.pos.clone(), over = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y + 0.1);
  flight(src, over.clone().setY(over.y - src.g.rim.y - 0.0), null, 1.0, () => {
    src.anim = { kind: 'drops', step(dt) {
      t += dt; if (cap) cap.position.y = src.g.rim.y + 0.03 * Math.min(1, t * 2);
      if (left > 0 && t > 0.4) { t = 0.15; left--; const look = src.mix.look(src.mix.main), tip = src.pos.clone().setY(src.pos.y + src.g.rim.y - 0.03);
        falling.add(tip, 0.0018, look.T.map((x) => 0.4 + 0.6 * x), (dst.surfW ?? dst.pos.y + dst.g.y0), () => { dst.mix.add(src.reagent, 0.00005); dst.stir = Math.max(dst.stir, 0.15); }); }
      if (left <= 0 && !falling.busy) { src.anim = null; if (cap) cap.position.y = src.g.rim.y; flight(src, from, null, 1.0, () => { refill(src); if (done) done(); }); }
    } };
  });
  void R;
}
// ciało stałe: słoik nad naczyniem, proszek (soda) albo wstążka (magnez)
// ciało stałe ze słoika: szpatułką (proszek albo wstążka magnezu)
function solid(src, dst, grams, done) {
  if (src.anim || dst.anim || spatAnim) return;
  if (src.inCab) cabHold = 8;   // szafa otwiera się na czas sięgnięcia po słoik
  scoop(src, dst, grams, done);
}
// dolanie odczynnika z półki: butelka (ml), wkraplacz (krople), słoik (g)
function addReagent(dst, key, amount, done) {
  const src = shelfV.find((v) => v.reagent === key); if (!src || !dst) return;
  if (dst.lying) return status(T('Wstaw lejek w pierścień statywu albo w naczynie.', 'Put the funnel into a stand ring or into a vessel.'));
  if (dst.stopper) return status(T('Najpierw zdejmij korek.', 'Take the stopper off first.'));
  if (dst.cover) setCover(dst, false);
  const R = REAGENTS[key];
  // w zimnej pracowni ciecz w butelce zamarza (temperatura krzepnięcia z jej składu) — nie da się jej wylać
  if (!R.solid && src.mix.V > 1e-7) { const tf = src.mix.freezeT(); if (ENV.T < tf) return status(T(`${R.name}: zamarzło w butelce (krzepnie w ${num(tf, 1)} °C, w pracowni ${ENV.T} °C).`, `${R.nameEn}: frozen in the bottle (freezes at ${num(tf, 1)} °C, the lab is at ${ENV.T} °C).`)); }
  if (R.solid) solid(src, dst, amount, done); else if (R.drops) drops(src, dst, Math.max(1, Math.round(amount)), done); else pour(src, dst, amount, done);
}
// przestawienie na palnik i z powrotem
function toBurner(v, on = true) {
  if (v.anim) return;
  if (on) { const o = vessels.find((x) => x !== v && x.onBurner); if (o) toBurner(o, false); v.onBurner = true; v.before = v.pos.clone(); flight(v, TRIPOD.clone(), null, 1.1); }
  else { v.onBurner = false; const b = v.before, p = b && vessels.every((o) => o === v || o.reagent || o.pos.distanceTo(b) > radiusOf(o) + radiusOf(v)) ? b : freeSpot(radiusOf(v)); v.home.copy(p); flight(v, p, null, 1.1); }
}
// mieszanie ręczne: szklana bagietka albo szpatułka krąży w naczyniu
const rodGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.25, 12);
function stir(v, sec = 4, tool = 'rod') {
  if (!v.rod) { const b = new THREE.Mesh(rodGeo, (v.g.group.children[1] || v.g.group.children[0]).material); b.renderOrder = 15; v.rod = b; v.group.add(b); }
  if (tool === 'spatula') { if (spatAnim) return; v.rod.visible = false; v.useSpat = true; } else v.useSpat = false;
  v.stirT = sec;
}
// szpatułka: nabiera proszek ze słoika i wysypuje nad naczyniem (dst), potem wraca na blat
function scoop(jar, dst, grams, done) {
  const P = (v, dy) => v.pos.clone().add(new THREE.Vector3(0, v.g.rim.y + dy, 0)), R = REAGENTS[jar.reagent], col = SOLIDS[R.solid].col;
  const legs = [[P(jar, 0.08), 0.6, 0], [P(jar, 0.01), 0.4, 0], [P(jar, 0.09), 0.4, 0], [P(dst, 0.07), 0.8, 0], [P(dst, 0.07), 0.5, 1], [SPAT_REST.clone().setY(TOP + 0.08), 0.8, 0], [SPAT_REST, 0.4, 0]];
  let i = 0, t = 0, from = spat.position.clone(), given = 0;
  const qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.4, Math.PI / 2)), qUp = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 0.1)), qTip = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 1.35));
  spatAnim = (dt) => {
    const [to, dur, tip] = legs[i]; t += dt; const f = Math.min(1, t / dur), e = ease(f);
    spat.position.lerpVectors(from, to, e).add(new THREE.Vector3(0, -0.11, 0).multiplyScalar(i < legs.length - 1 ? 1 : 1 - e));
    spat.quaternion.copy(i === legs.length - 1 ? qUp.clone().slerp(qFlat, e) : tip ? qUp.clone().slerp(qTip, e) : qUp);
    if (tip && f > 0.4 && given < grams) { const floorY = dst.surfW ?? dst.pos.y + dst.g.y0, g = R.solid === 'Mg' ? grams : Math.min(grams - given, grams * dt / 0.3); given += g;
      // wstążka magnezu to kawałek metalu (metals.js: reakcje z kwasem i wodą z potencjału i powierzchni paska)
      if (R.solid === 'Mg') falling.add(spat.position.clone(), 0.004, col, floorY, () => { const p = piece('Mg', grams / 1000, dst.mix.T); p.form = 'ribbon'; (dst.metals = dst.metals || []).push(p); dst.stir = Math.max(dst.stir, 0.2); });
      else { for (let k = 0; k < 3; k++) falling.add(spat.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.01, -0.005, (Math.random() - 0.5) * 0.01)), 0.0011, col, floorY, null); dst.mix.add(jar.reagent, g); dst.stir = Math.max(dst.stir, 0.25); } }
    if (f >= 1) { from = spat.position.clone(); i++; t = 0; if (i >= legs.length) { spatAnim = null; spat.position.copy(SPAT_REST); spat.quaternion.copy(qFlat); if (done) done(); } }
  };
}

/* ---------------- przekładanie metali ---------------- */
const cap1 = (t) => t[0].toUpperCase() + t.slice(1);
// src — słoik z półki albo naczynie z metalem; kawałki pęsetą (litowce odcina się nożem na płytce i osusza z oleju
// bibułą — tu od razu kawałek o zadanej masie), ciekłą rtęć i stopiony gal — pipetą Pasteura
function moveMetal(src, dst, sym, grams, done) {
  const D = METALS[sym]; if (!src || !dst || !D) return false;
  if (src.inCab) cabHold = 8;
  if (busy()) { status(T('Poczekaj, aż skończy się poprzednia czynność.', 'Wait until the previous action finishes.')); return false; }
  if (dst.reagent || dst.burette || dst.g.def.kind === 'funnel') { status(T('Metal przekłada się do zlewki, kolby albo probówki.', 'Metal goes into a beaker, a flask or a test tube.')); return false; }
  if (dst.stopper || dst.cond) { status(T('Najpierw zdejmij korek albo chłodnicę.', 'Take the stopper or the condenser off first.')); return false; }
  if (src.stopper || src.cond) { status(T('Naczynie, z którego bierzesz metal, jest zamknięte.', 'The vessel you take the metal from is closed.')); return false; }
  for (const o of [src, dst]) if (o.cover) setCover(o, false);
  let p = null, liquid;
  if (src.metalJar) {
    if (grams > src.stockG) { status(T('W słoiku nie ma już tyle metalu.', 'There is not that much metal left in the jar.')); return false; }
    p = piece(sym, grams / 1000, ENV.T); liquid = p.liq > 0.5;
    if (!liquid && radOf(p) * 1.3 > dst.g.rim.r * 0.85) { status(T(`Kawałek ${num(grams, 2)} g nie zmieści się w otworze naczynia.`, `A ${num(grams, 2)} g piece will not fit through the opening.`)); return false; }
  } else {
    const cand = (src.metals || []).filter((q) => q.sym === sym); if (!cand.length) { status(T('W tym naczyniu nie ma tego metalu.', 'This vessel has none of that metal.')); return false; }
    const q = cand.sort((a, b) => Math.abs(a.m * 1000 - grams) - Math.abs(b.m * 1000 - grams))[0];
    if (q.burn || q.gas > 1e-6) { status(T('Ten kawałek reaguje albo płonie — nie da się go bezpiecznie chwycić.', 'That piece is reacting or burning — it cannot be picked up safely.')); return false; }
    liquid = q.liq > 0.5;
    if (liquid && !ALKALI.includes(sym) && grams < q.m * 1000 - 1e-6) { p = restorePiece({ ...q, m: grams / 1000 }); q.m -= grams / 1000; }   // pipetą tylko część
    else { p = q; src.metals.splice(src.metals.indexOf(q), 1); }
    if (!liquid && radOf(p) * 1.3 > dst.g.rim.r * 0.85) { src.metals.push(p); status(T('Kawałek nie zmieści się w otworze naczynia.', 'The piece will not fit through the opening.')); return false; }
  }
  const tool = liquid ? pip : twz, rest = liquid ? PIP_REST : TWZ_REST, rad = radOf(p);
  const P = (v, dy) => v.pos.clone().add(new THREE.Vector3(0, v.g.rim.y + dy, 0));
  const dip = src.metalJar ? P(src, -src.g.rim.y + 0.012) : src.pos.clone().add(new THREE.Vector3(p.x || 0, src.g.y0 + Math.max(0.003, p.y > 0 ? p.y : rad), p.z || 0));
  const legs = [[rest.clone().setY(TOP + 0.1), 0.5, 'up'], [P(src, 0.08), 0.7, 'up'], [dip, 0.6, 'grab'], [P(src, 0.09), 0.6, 'hold'], [P(dst, 0.05), 0.9, 'hold'], [P(dst, 0.05), 0.35, 'drop'], [rest.clone().setY(TOP + 0.1), 0.8, 'up'], [rest, 0.4, 'lie']];
  let i = 0, t = 0, from = tool.position.clone(), fq = tool.quaternion.clone(), gave = false;
  const col = D.col.map((c, k) => c + ((D.tarnish ? D.tarnish[k] : c) - c) * (src.metalJar ? 0.15 : p.ox));
  heldMat.color.setRGB(...col);
  if (src.metalJar) src.stockG -= grams;
  toolAnim = (dt) => {
    const [to, dur, what] = legs[i]; t += dt; const f = Math.min(1, t / dur), e = ease(f);
    tool.position.lerpVectors(from, to, e); tool.quaternion.slerpQuaternions(fq, what === 'lie' ? qLie : qWork, Math.min(1, e * 2));
    if (tool === twz) twz.userData.open(what === 'grab' ? 0.9 - 0.75 * e : what === 'hold' ? 0.15 : what === 'drop' ? 0.15 + 0.7 * e : 0.3);
    else pip.userData.fill(what === 'grab' ? e * 0.03 : what === 'hold' ? 0.03 : what === 'drop' ? 0.03 * (1 - e) : 0, col);
    heldPiece.visible = tool === twz && (what === 'hold' || what === 'grab' && f > 0.8 || what === 'drop' && f < 0.3);
    if (heldPiece.visible) { const a = Math.cbrt(volOf(p)); heldPiece.scale.set(a, a * 0.85, a); heldPiece.position.copy(tool.position).add(new THREE.Vector3(0, a * 0.3, 0)); }
    if (what === 'drop' && f > 0.3 && !gave) {
      gave = true; const tip = tool.position.clone(), floorY = dst.surfW ?? dst.pos.y + dst.g.y0;
      falling.add(tip, Math.max(0.0012, rad * 0.9), col, floorY, () => {
        const r0 = Math.max(0, dst.g.rAt(0.01) - rad) * 0.5, a = Math.random() * 6.283; Object.assign(p, { x: Math.cos(a) * r0 * Math.random(), z: Math.sin(a) * r0 * Math.random(), y: -1, state: 'new', vx: 0, vz: 0 });
        if (src.metalJar && D.alkali) p.ox = 0.05;   // świeżo odcięty
        dst.metals.push(p); dst.stir = Math.max(dst.stir, 0.15); vesselUI(); elemUI();
      });
    }
    if (f >= 1) { from = tool.position.clone(); fq = tool.quaternion.clone(); i++; t = 0; if (i >= legs.length) { toolAnim = null; tool.position.copy(rest); tool.quaternion.copy(qLie); heldPiece.visible = false; if (done) done(); } }
  };
  status(src.metalJar && D.alkali ? T(`${cap1(D.name)}: kawałek ${num(grams, 2)} g odcięty nożem na płytce, osuszony z oleju bibułą — pęsetą do naczynia.`, `${D.nameEn}: a ${num(grams, 2)} g piece cut with a knife on a tile, blotted dry of oil — into the vessel with tweezers.`) : liquid ? T('Pipetą Pasteura.', 'With a Pasteur pipette.') : T('Pęsetą.', 'With tweezers.'));
  return true;
}
// metale: krok naczynia (reakcje, ciepło, gaz) i obraz
const metalLight = new THREE.PointLight(0xffffff, 0, 1.2, 2); metalLight.position.set(0, TOP + 0.3, 0); scene.add(metalLight);
let lightBest = 0;
function metalBottomVol(v) { let s = 0; for (const p of v.metals) if (p.state === 'sunk' || p.state === 'swim') s += volOf(p); return s; }
function stepVesselMetals(v, cdt, dt) {
  const V = v.mix.Vtot / 1000, d = V > 2e-9 ? v.g.yAt(V + metalBottomVol(v)) : 0, head = v.head || (v.head = { O2: 0.21, H2: 0, CO2: 0.0004 });
  const Vh = Math.max(2e-6, v.g.volMax - V - metalBottomVol(v));
  const o = stepMetals({ pieces: v.metals, ash: v.ash, mix: v.mix, geo: { rAt: v.g.rAt, d, rim: v.g.rim.r, yAt: v.g.yAt, mb: metalBottomVol(v) }, head, Vh, open: !v.stopper, gasVolume, stir: v.stir }, cdt);
  const ev = v.ev; let sub = 0; v.bubbleAt = [];
  for (const p of v.metals) if (p.gas > 0 && p.state !== 'float') { sub += p.gas; v.bubbleAt.push({ x: p.x, y: p.y, z: p.z, r: radOf(p), w: p.gas }); }
  if (ev) { ev.gasMol.H2 += o.H2; ev.gasMol.O2 += o.O2; ev.gas += sub + o.O2; ev.metalGas = sub; for (const k in o.react) ev.react[k] = (ev.react[k] || 0) + o.react[k]; }
  v.mix.total.H2 += o.H2 * cdt; v.mix.total.O2 += o.O2 * cdt;
  if (o.O2used) head.O2 = Math.max(0, head.O2 - gasVolume(o.O2used, Math.min(v.mix.T, 400)) / Vh);
  if (o.hg) { v.hgVap = (v.hgVap || 0) + o.hg; emit(v, 'Hg', o.hg); }
  if (o.boom) {
    const D = METALS[o.boom.sym], c = v.pos.clone().add(new THREE.Vector3(0, v.g.y0 + d, 0)), lk = v.mix.look(v.mix.main);
    for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, sp = 0.6 + Math.random() * 1.6; falling.add(c, 0.0012 + Math.random() * 0.0015, k % 3 ? lk.T.map((x) => 0.6 + 0.4 * x) : D.flame, TOP, null, new THREE.Vector3(Math.cos(a) * sp * 0.4, sp, Math.sin(a) * sp * 0.4)); }
    steam.emit(c, 0.03, 4000, 0.05);
    status(T(`Wybuch! Płonący kawałek (${D.sym}, ${num(o.boom.m0 * 1000, 2)} g) rozprysnął się razem z wrzącym roztworem wodorotlenku — z wodą reaguje się kawałkami wielkości ziarna ryżu.`, `Explosion! The burning ${D.nameEn} piece (${num(o.boom.m0 * 1000, 2)} g) burst, spraying boiling hydroxide solution — use rice-grain-sized pieces with water.`));
  }
  // syk i dym: pływający kawałek wypycha parę i wodór, płonący na sucho dymi tlenkiem
  for (const p of v.metals) {
    const w = v.pos.clone().add(new THREE.Vector3(p.x, v.g.y0 + p.y + radOf(p), p.z));
    if (p.state === 'float' && p.gas > 0) steam.emit(w, radOf(p) * 1.5, Math.min(400, p.gas * 1.5e5), dt);
    if (p.burn && p.state === 'dry') steam.emit(w, radOf(p) * 2, 120, dt);
  }
}
function metalsVis(v, dt, d) {
  const r = v.mvis.update(dt, { pieces: v.metals, ash: v.ash, d });
  if (r.flame > lightBest && r.at) { lightBest = r.flame; metalLight.position.copy(r.at).add(new THREE.Vector3(0, v.g.y0 + 0.02, 0)).applyQuaternion(v.quat).add(v.pos); metalLight.color.setRGB(...r.col); }
}

/* ---------------- wskazywanie i przeciąganie ---------------- */
const cv = stage.renderer.domElement, ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
ray.layers.enable(1);   // szkło butelek z półek (oryginały pod instancjami — shelfGlass)
function pointer(e) { const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); }
// raycaster trafia też w niewidoczne siatki (pusta ciecz, schowana wstążka) — liczą się tylko widoczne
const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
function pickVessel() { const hits = ray.intersectObjects(world.children, true); for (const h of hits) { if (!shown(h.object) || h.object.isInstancedMesh) continue; const v = byId(h.object.userData.vid); if (v) return v; } return null; }
function pickStand() { const hits = ray.intersectObjects(rigs.root.children, true); for (const h of hits) { if (!shown(h.object)) continue; const st = rigs.stands.find((x) => x.id === h.object.userData.standId); if (st) return { st, d: h.distance }; const th = rigs.thermos.find((x) => x.id === h.object.userData.thermoId); if (th) return { th, d: h.distance }; } const hs = ray.intersectObjects(stirrers.map((m) => m.obj.group), true); for (const h of hs) { const m = stirrers.find((x) => x.id === h.object.userData.stirId); if (m) return { m }; } return null; }
function benchPoint() { const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(UP, -TOP), p) ? p : null; }
let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  if (PLAY) return;   // tryb gry: obsługa myszy w play.js
  cv.setPointerCapture(e.pointerId); pointer(e);
  const v = e.button === 0 ? pickVessel() : null, o = e.button === 0 && !v ? pickStand() : null, rk = e.button === 0 && !v && !o ? pickRack() : null;
  drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, v, st: o && o.st, m: o && o.m, rk, moved: false };
  if (v) select(v); else if (o && o.st) selectStand(o.st); else if (o && o.th && o.th.in) select(byId(o.th.in));
});
cv.addEventListener('pointermove', (e) => {
  if (PLAY) return;
  pointer(e); if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
  if (!drag.moved) return;
  if (drag.m) {
    const p0 = benchPoint(); if (!p0) return; const q0 = onSurface(p0, 0.1, 0.03, 0.15), m = drag.m, nx = q0.x, nz = q0.z, dx = nx - m.pos.x, dz = nz - m.pos.z;
    for (const v of vessels) if (onStirrer(v) === m) { v.pos.x += dx; v.pos.z += dz; v.home.copy(v.pos); }
    m.pos.set(nx, TOP, nz); m.obj.group.position.copy(m.pos); return;
  }
  if (drag.st) {
    const p = benchPoint(); if (!p) return; drag.st.pos.copy(onSurface(p, 0.1, 0.03, 0.1)); return;
  }
  if (drag.rk) {
    const p = benchPoint(); if (!p) return; const q = onSurface(p, 0.1, 0.08, 0.06); drag.rk.pos.copy(q); drag.rk.obj.group.position.copy(q); return;
  }
  if (drag.v && !drag.v.reagent && !drag.v.anim && !drag.v.burette) {
    if (drag.v.heldBy) { rigs.release(drag.v); vesselUI(); }
    drag.v.onV = null;
    const p0 = benchPoint(); if (!p0) return; const p = onSurface(p0, 0.08, 0.08, 0.06);
    // probówka nad wolnym gniazdem stojaka — wchodzi do niego
    if (drag.v.gid === 'tube') { const s = freeSlotNear(p, drag.v); if (s) { putInRack(drag.v, s.r, s.i); return; } if (drag.v.inRack) { drag.v.inRack.r.tubes.delete(drag.v.inRack.i); drag.v.inRack = null; } }
    if (racks.some((r) => Math.abs(p.x - r.pos.x) < 0.1 + radiusOf(drag.v) && Math.abs(p.z - r.pos.z) < 0.05 + radiusOf(drag.v))) return;
    const nearB = Math.hypot(p.x - TRIPOD.x, p.z - TRIPOD.z) < 0.09, ms = stirrers.find((m) => Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < 0.07);
    const q = nearB ? TRIPOD.clone() : ms ? ms.pos.clone().setY(ms.pos.y + STIRRER.top) : p.setY(TOP); if (!nearB && q.distanceTo(BURNER_POS) < 0.13) return;
    if (!ms && stirrers.some((m) => Math.hypot(q.x - m.pos.x, q.z - m.pos.z) < 0.14 + radiusOf(drag.v))) return;
    if (drag.v.g.def.kind !== 'funnel' && vessels.some((o) => o !== drag.v && !o.reagent && !o.heldBy && !o.burette && !o.onV && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < radiusOf(o) + radiusOf(drag.v) + 0.005)) return;
    if (nearB && vessels.some((o) => o !== drag.v && o.onBurner)) return;
    drag.v.pos.copy(q); drag.v.onBurner = nearB; drag.v.home.copy(q);
    return;
  }
  orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(0.02, Math.min(1.45, orbit.pitch + dy * 0.004));
});
cv.addEventListener('pointerup', () => {
  if (PLAY) return;
  // naczynie upuszczone przy wolnym uchwycie statywu — chwyta je
  const d = drag; drag = null;
  if (d && d.v && d.moved && d.v.g.def.kind === 'funnel') { const o = glassOf().find((x) => x !== d.v && !x.burette && x.g.def.kind !== 'funnel' && Math.hypot(x.pos.x - d.v.pos.x, x.pos.z - d.v.pos.z) < x.g.rim.r + 0.02); if (o) { rigs.release(d.v); d.v.onV = o.id; vesselUI(); return; } }
  if (d && d.v && d.moved && !d.v.reagent) { const n = rigs.nearAtt(d.v.pos, d.v); if (n && rigs.hold(n.st, n.a, d.v)) { status(T(`${d.v.name} w uchwycie: ${T(ATTACH[n.a.kind].name, ATTACH[n.a.kind].nameEn).toLowerCase()}.`, `${d.v.name} in the ${ATTACH[n.a.kind].nameEn.toLowerCase()}.`)); vesselUI(); standUI(); } }
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(6, Math.max(0.12, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
const held = new Set();
addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => held.clear());
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
  if ((e.code === 'Delete' || e.code === 'Backspace') && selected && !selected.reagent && !selected.anim) removeVessel(selected);
  if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel'));
});

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0.1, TOP + 0.12, 0.05), dist: 1.15, yaw: 0.18, pitch: 0.3 };
const CAMS = { [T('Stół', 'Bench')]: { yaw: 0.18, pitch: 0.3, dist: 1.15, t: [0.1, TOP + 0.12, 0.05] }, [T('Palnik', 'Burner')]: { yaw: 0.25, pitch: 0.22, dist: 0.6, t: [BURNER_POS.x, TOP + 0.17, BURNER_POS.z] }, [T('Dygestorium', 'Fume hood')]: { yaw: 0, pitch: 0.2, dist: 1.5, t: [HOOD_X, TOP + 0.4, 0] }, [T('Szafa', 'Cabinet')]: { yaw: 0, pitch: 0.12, dist: 1.8, t: [CAB_X, 1.0, CAB_Z] }, [T('Półki', 'Shelves')]: { yaw: 0, pitch: 0.12, dist: 1.9, t: [0, TOP + 0.45, -0.2] }, [T('Naczynie', 'Vessel')]: 'sel' };
const setCam = (v) => { if (v === 'sel') { if (!selected) return; orbit.target.copy(selected.pos).add(new THREE.Vector3(0, selected.g.def.H * 0.5, 0)); orbit.dist = Math.max(0.22, selected.g.def.H * 3.2); orbit.pitch = 0.18; return; } Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist }); orbit.target.set(...v.t); };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => setCam(v); return b; }));
const fwd = new THREE.Vector3(), side = new THREE.Vector3();
function moveKeys(dt) { const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0); if (!f && !s) return; fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x); const v = Math.max(0.3, orbit.dist) * 0.7 * dt; orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v); }

/* ---------------- okna ---------------- */
const opt = (v, t) => el('option', { value: String(v), textContent: t });
const statRows = (rows) => el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), typeof b === 'string' ? el('b', { textContent: b }) : b]));
function glassUI() {
  const ids = ['beaker100', 'beaker250', 'beaker600', 'flask250', 'flask500', 'rbf250', 'cylinder100', 'funnel', 'tube'];
  const btn = (t, fn) => { const b = el('button', { type: 'button', textContent: t }); b.onclick = fn; return b; };
  $('glassCat').replaceChildren(
    el('h3', { className: 'chemH', textContent: T('Szkło', 'Glassware') }),
    el('div', { className: 'chemGrid' }, ...ids.map((k) => btn(T(GLASS[k].name, GLASS[k].nameEn), () => { const spot = freeSpot(GLASS[k].D / 2), v = addGlass(k, spot); if (hooks.placed) hooks.placed(v); else fromCupboard(v, spot); }))),
    el('h3', { className: 'chemH', textContent: T('Stojaki na probówki', 'Test-tube racks') }),
    el('div', { className: 'chemGrid' }, btn(T('Stojak na probówki (2 × 6)', 'Test-tube rack (2 × 6)'), () => addRack(freeSpot(0.1))), btn(T('Stojak z 6 probówkami', 'Rack with 6 test tubes'), () => addRack(freeSpot(0.1), 6))),
    el('h3', { className: 'chemH', textContent: T('Statywy i uchwyty', 'Stands and clamps') }),
    el('div', { className: 'chemGrid' },
      btn(T('Statyw (sam pręt)', 'Stand (rod only)'), () => newStand([])),
      btn(T('Statyw z łapą', 'Stand with a clamp'), () => newStand([['clamp', 0.25]])),
      btn(T('Statyw z pierścieniem', 'Stand with a ring'), () => newStand([['ring', 0.2]])),
      btn(T('Statyw z biuretą 50 ml', 'Stand with a 50 ml burette'), () => newBuretteStand()),
      btn(T('Statyw z rozdzielaczem 250 ml', 'Stand with a 250 ml separatory funnel'), () => newSepStand())),
    el('h3', { className: 'chemH', textContent: T('Przyrządy', 'Instruments') }),
    el('div', { className: 'chemGrid' }, btn(T('Mieszadło magnetyczne z grzaniem', 'Magnetic stirrer with hotplate'), () => { addStirrer(freeSpot(0.15)); if (window.LabWindows) window.LabWindows.show('stirrer', true); }), btn(T('Termometr −10…110 °C', 'Thermometer −10…110 °C'), () => { const th = rigs.addThermo(freeSpot(0.03)); if (selected && !selected.reagent && !selected.burette) rigs.insert(th, selected); vesselUI(); })),
    el('p', { className: 'note', textContent: T('Naczynie przeciągnięte nad wolny uchwyt statywu zostaje w nim chwycone. Statyw też da się przeciągać; uchwyty dodaje się i ustawia (wysokość, obrót) w oknie Statyw.', 'A vessel dragged over a free stand clamp is gripped by it. Stands can be dragged too; clamps are added and set (height, turn) in the Stand window.') }));
}
// odczynniki w listach wyboru pogrupowane według kategorii (REAGENT_CATS)
function reagentGroups(filter = () => true) {
  const out = [];
  for (const [c, pl, en] of REAGENT_CATS) {
    const items = Object.entries(REAGENTS).filter((e) => reagentCat(e[0]) === c && filter(e)); if (!items.length) continue;
    const g = el('optgroup', { label: T(pl, en) }); g.append(...items.map(([k, R]) => opt(k, T(R.name, R.nameEn)))); out.push(g);
  }
  return out;
}
function newStand(atts, pos) {
  const p = pos || freeSpot(0.1), st = rigs.addStand(p.clone().add(new THREE.Vector3(0, 0, -0.05)));
  for (const [k, h, yaw] of atts) rigs.addAtt(st, k, { h, yaw: yaw || 0 });
  selectStand(st); return st;
}
function newBuretteStand(pos) {
  const st = newStand([['burette', 0.56]], pos), b = makeVessel('burette', { pos: st.pos.clone() });
  rigs.hold(st, st.atts[0], b); select(b); standUI(); return { st, b };
}
// rozdzielacz w łapie statywu i zlewka pod wylotem kurka
function newSepStand(pos) {
  const st = newStand([['clamp', 0.42]], pos), v = makeVessel('sep250', { pos: st.pos.clone() });
  rigs.hold(st, st.atts[0], v); select(v); standUI(); return { st, v };
}
// wstrząśnięcie zamkniętym rozdzielaczem: emulsja (krople jednej cieczy w drugiej) — duża powierzchnia granicy faz
function shakeSep(v) { v.mix.emul = 1; v.stir = 1; v.stirT = 1.5; status(T('Wstrząśnięty — warstwy rozdzielą się za kilkanaście sekund.', 'Shaken — the layers will separate in some seconds.')); }
function selectStand(st) { selStand = st; standUI(); if (window.LabWindows) window.LabWindows.show('stand', true); }
function standUI() {
  const box = $('standBox'), st = selStand && rigs.stands.includes(selStand) ? selStand : null;
  if (!st) { box.replaceChildren(el('p', { className: 'note', textContent: T('Kliknij statyw na stole albo dodaj go w oknie Sprzęt.', 'Click a stand on the bench or add one in the Equipment window.') })); return; }
  const kids = [el('h3', { className: 'chemH', textContent: `${T('Statyw', 'Stand')} #${st.id}` })];
  const yw = el('input', { type: 'range', min: 0, max: 360, step: 5, value: Math.round(st.yaw * 180 / Math.PI) }), yo = el('output', { textContent: `${Math.round(st.yaw * 180 / Math.PI)}°` }); yw.oninput = () => { st.yaw = +yw.value * Math.PI / 180; yo.textContent = `${yw.value}°`; };
  kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Obrót podstawy', 'Base turn') }), yw, yo));
  for (const a of st.atts) {
    kids.push(el('h3', { className: 'chemH', textContent: T(ATTACH[a.kind].name, ATTACH[a.kind].nameEn) }));
    const hh = el('input', { type: 'range', min: 0.03, max: 0.58, step: 0.005, value: a.h }), ho = el('output', { textContent: `${num(a.h * 100, 1)} cm` }); hh.oninput = () => { a.h = +hh.value; ho.textContent = `${num(a.h * 100, 1)} cm`; const v = a.holds && byId(a.holds), p = v && rigs.heldPose(v); if (p && p.y < TOP + 0.001) { a.h += TOP + 0.001 - p.y; } };
    const ay = el('input', { type: 'range', min: -180, max: 180, step: 5, value: Math.round(a.yaw * 180 / Math.PI) }), ao = el('output', { textContent: `${Math.round(a.yaw * 180 / Math.PI)}°` }); ay.oninput = () => { a.yaw = +ay.value * Math.PI / 180; ao.textContent = `${ay.value}°`; };
    const hs = el('select', {}); hs.append(opt('', T('— pusty —', '— empty —')), ...vessels.filter((v) => !v.reagent && ((a.kind === 'burette') === !!v.burette) && (!v.heldBy || v.id === a.holds)).map((v) => opt(v.id, `${v.name} #${v.id}`))); hs.value = a.holds ? String(a.holds) : '';
    hs.onchange = () => { if (!hs.value) { const v = byId(a.holds); rigs.release(v); if (v && !v.burette) { const p = freeSpot(radiusOf(v)); flight(v, p, new THREE.Quaternion(), 0.9); } } else { const v = byId(+hs.value); if (v && !v.anim) { rigs.hold(st, a, v); } } standUI(); vesselUI(); };
    const del = el('button', { type: 'button', textContent: T('Zdejmij uchwyt', 'Remove clamp') }); del.onclick = () => { const v = a.holds && byId(a.holds); rigs.removeAtt(st, a); if (v && v.burette) removeVessel(v); standUI(); };
    kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Wysokość', 'Height') }), hh, ho), el('div', { className: 'chemRow' }, el('span', { textContent: T('Obrót', 'Turn') }), ay, ao), el('div', { className: 'chemRow' }, el('span', { textContent: T('Trzyma', 'Holds') }), hs), el('div', { className: 'btns' }, del));
  }
  const add = (k) => { const b = el('button', { type: 'button', textContent: `+ ${T(ATTACH[k].name, ATTACH[k].nameEn)}` }); b.onclick = () => { const top = st.atts.reduce((m, a) => Math.max(m, a.h), 0.1); rigs.addAtt(st, k, { h: Math.min(0.55, top + 0.12) }); standUI(); }; return b; };
  const rm = el('button', { type: 'button', textContent: T('Zabierz statyw', 'Take the stand away') }); rm.onclick = () => { for (const a of st.atts) { const v = a.holds && byId(a.holds); if (v && v.burette) removeVessel(v); } rigs.removeStand(st); selStand = null; standUI(); vesselUI(); };
  kids.push(el('div', { className: 'btns' }, add('clamp'), add('burette'), add('ring')), el('div', { className: 'btns' }, rm));
  kids.push(el('p', { className: 'note', textContent: T('Łącznik krzyżowy przesuwa się po pręcie (wysokość) i obraca wokół niego. Łapa chwyta kolbę za szyjkę, zlewkę i probówkę za ściankę; pierścień z siatką nad palnikiem grzeje jak trójnóg; w łapie do biuret — biureta.', 'The boss head slides along the rod (height) and turns around it. The clamp grips a flask by the neck, a beaker or a tube by the wall; a ring with gauze over the burner heats like the tripod; the burette clamp holds a burette.') }));
  box.replaceChildren(...kids);
}
const fmtC = (c) => (c >= 0.1 ? `${num(c, 2)} M` : c >= 1e-3 ? `${num(c * 1000, 1)} mM` : `${num(c * 1e6, 0)} µM`);
const swatch = (rgb) => { const s = el('span', { className: 'chemSwatch' }); s.style.background = `rgb(${rgb.map((v) => Math.round(255 * Math.min(1, v) ** (1 / 2.2))).join(',')})`; return s; };
let uiT = 0;
// okno odświeżane co 0,4 s nie przebudowuje się, gdy użytkownik obsługuje w nim listę albo suwak (inaczej rozwinięta
// lista zamyka się przy przebudowie); po wyborze z listy fokus wraca do strony i odświeżanie rusza
let uiPress = null;
addEventListener('pointerdown', (e) => { uiPress = e.target.closest && e.target.closest('aside') ? e.target.closest('aside') : null; }, true);
addEventListener('pointerup', () => { uiPress = null; }, true);
const uiInUse = (sel) => { const box = $(sel.slice(1)), a = document.activeElement; return !!box && ((a && box.contains(a) && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName)) || (uiPress && uiPress.contains(box))); };
addEventListener('change', (e) => { const t = e.target; if (t && (t.tagName === 'SELECT' || t.type === 'range') && t.closest('aside')) t.blur(); }, true);
function vesselUI(full = true) {
  const box = $('vessel'), v = selected;
  if (!v) { box.replaceChildren(el('p', { className: 'note', textContent: T('Kliknij naczynie na stole albo dodaj nowe w oknie Szkło.', 'Click a vessel on the bench or add one in the Glassware window.') })); return; }
  const rep = v.mix.report(), ml = (rep.V + rep.orgs.reduce((a, o) => a + o.V, 0)) * 1000, look = v.mix.look(v.mix.main);
  const kids = [el('h3', { className: 'chemH', textContent: v.name })];
  const ph = rep.pH;
  kids.push(statRows([[T('Objętość', 'Volume'), `${num(ml, ml < 10 ? 1 : 0)} ml${v.g.cap ? ` / ${v.g.cap} ml` : ''}`], [T('Temperatura', 'Temperature'), `${num(rep.T, 1)} °C`], ...(rep.ice > 1e-6 || (rep.tf != null && rep.T < 4) ? [[T('Lód / krzepnie w', 'Ice / freezes at'), `${num(rep.ice * 1000, 1)} g · ${num(rep.tf ?? 0, 1)} °C`]] : []), [T('pH', 'pH'), ph === null ? '—' : num(ph, 2) + (rep.phiE > 0.5 ? T(' (w etanolu — orientacyjnie)', ' (in ethanol — approximate)') : '')], ...(rep.phiE > 0.01 ? [[T('Etanol / wrzenie', 'Ethanol / boils at'), `${num(rep.phiE * 100, 0)} ${T("% obj.", "% vol")} · ${num(rep.tb, 1)} °C`]] : []), [T('Barwa', 'Colour'), el('b', {}, swatch(look.turb > 0.2 ? look.tcol : look.T), document.createTextNode(look.turb > 0.3 ? T('mętny', 'cloudy') : look.T.every((x) => x > 0.9) ? T('bezbarwny', 'colourless') : T('klarowny', 'clear')))], ...(heatFor(v) > 0 ? [[T('Grzanie z palnika', 'Burner heating'), `${num(heatFor(v), 0)} W`]] : []), ...(onStirrer(v) ? [[T('Na mieszadle', 'On the stirrer'), `${Math.round(onStirrer(v).speed * STIRRER.rpmMax)} ${T('obr./min', 'rpm')} · ${T('płyta', 'plate')} ${num(onStirrer(v).T, 0)} °C`]] : []), ...(rigs.thermoIn(v) ? [[T('Termometr', 'Thermometer'), `${num(rigs.thermoIn(v).T, 1)} °C`]] : []), ...(v.stopper ? [[T('Ciśnienie nad cieczą', 'Pressure above the liquid'), `${num(v.stopper.P / 1e5, 3)} bar`]] : [])]));
  // gaz nad cieczą (gdy inny niż powietrze)
  if (v.head && (v.head.O2 > 0.3 || v.head.H2 > 0.02 || v.head.CO2 > 0.05 || v.head.SO2 > 0.01 || v.head.Cl2 > 0.01)) kids.push(statRows([[T('Gaz nad cieczą', 'Gas above the liquid'), `O₂ ${Math.round(v.head.O2 * 100)} % · H₂ ${Math.round(v.head.H2 * 100)} % · CO₂ ${Math.round(v.head.CO2 * 100)} %${v.head.SO2 > 0.005 ? ` · SO₂ ${Math.round(v.head.SO2 * 100)} % (${T('duszący, trujący', 'choking, toxic')})` : ''}${v.head.Cl2 > 0.005 ? ` · Cl₂ ${Math.round(v.head.Cl2 * 100)} % (${T('żółtozielony, trujący', 'yellow-green, toxic')})` : ''}`]]));
  // lejek: sączenie
  if (v.cake) {
    const cg = Object.entries(v.cake).reduce((a, [k, n]) => a + n * SOLIDS[k].M, 0);
    kids.push(el('h3', { className: 'chemH', textContent: T('Sączenie', 'Filtration') }));
    kids.push(statRows([[T('Na sączku', 'On the filter'), cg > 1e-4 ? Object.entries(v.cake).filter(([, n]) => n > 1e-7).map(([k, n]) => `${SOLIDS[k].f} ${num(n * SOLIDS[k].M, 3)} g`).join(', ') : T('czysty', 'clean')], [T('Przesącz', 'Filtrate'), v.filterQ ? `${num(v.filterQ * 1e6, 2)} ml/s → ${v.filterTo ? `${byId(v.filterTo).name} #${v.filterTo}` : T('zlew', 'waste')}` : T('nie kapie', 'not dripping')]]));
    if (full) {
      const os = el('select', {}); os.append(opt('', T('— nie stoi w naczyniu —', '— not in a vessel —')), ...glassOf().filter((o) => o !== v && !o.burette && o.g.def.kind !== 'funnel').map((o) => opt(o.id, `${o.name} #${o.id}`))); os.value = v.onV ? String(v.onV) : '';
      os.onchange = () => { rigs.release(v); v.onV = os.value ? +os.value : null; if (!v.onV) flight(v, freeSpot(radiusOf(v)), null, 0.8); vesselUI(); };
      const nc = el('button', { type: 'button', textContent: T('Nowy sączek', 'New filter paper') }); nc.onclick = () => { v.cake = {}; v.cakeH = -1; vesselUI(); };
      kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Lejek w', 'Funnel in') }), os), el('div', { className: 'btns' }, nc));
    }
  }
  // chłodnica (kolby)
  if (full && (v.g.def.kind === 'round' || v.g.def.kind === 'flask')) {
    kids.push(el('h3', { className: 'chemH', textContent: T('Chłodnica', 'Condenser') }));
    const cm = el('select', {}); cm.append(opt('', T('bez chłodnicy', 'no condenser')), opt('distill', T('destylacja (nasadka + chłodnica Liebiga)', 'distillation (still head + Liebig condenser)')), opt('reflux', T('chłodnica zwrotna (pionowo)', 'reflux condenser (upright)')), opt('column', T('destylacja frakcyjna (kolumna Vigreux 25 cm + nasadka + chłodnica)', 'fractional distillation (25 cm Vigreux column + still head + condenser)'))); cm.value = v.cond ? v.cond.mode : '';
    const ct = el('select', {}); ct.append(opt('', T('— odbieralnik —', '— receiver —')), ...glassOf().filter((o) => o !== v && !o.burette && o.g.def.kind !== 'funnel').map((o) => opt(o.id, `${o.name} #${o.id}`))); ct.value = v.cond ? (v.cond.to ? String(v.cond.to) : '') : v.condTo ? String(v.condTo) : '';
    cm.onchange = () => { setCondenser(v, cm.value || null, ct.value ? +ct.value : null); vesselUI(); };
    ct.onchange = () => { v.condTo = ct.value ? +ct.value : null; if (v.cond) { v.cond.to = ct.value ? +ct.value : null; v.cond.key = ''; } };
    kids.push(el('div', { className: 'chemRow' }, cm));
    if (v.cond && v.cond.mode === 'column' && v.cond.col) {
      const P = v.cond.col.plates, wt = (nE, nW) => (nE + nW > 1e-12 ? nE * 46.07 / (nE * 46.07 + nW * 18.015) * 100 : 0);
      kids.push(statRows([[T('Termometr w nasadce', 'Still-head thermometer'), `${num(v.cond.Tth ?? 20, 1)} °C`], [T('Półki (od dołu): etanol w cieczy', 'Plates (from the bottom): ethanol in the liquid'), P.map((p) => `${num(wt(p.nE, p.nW), 0)} %`).join(' · ')],
        [T('Destylat: etanol (masowo)', 'Distillate: ethanol (by mass)'), `${num(wt(v.cond.dE || 0, v.cond.dW || 0), 1)} %`]]),
        el('p', { className: 'note', textContent: T('Kolumna Vigreux ≈ 4 półki teoretyczne w równowadze ciecz–para; kolumna traci ciepło, więc część par skrapla się i spływa (orosienie). Im wolniej się destyluje, tym większe orosienie i czystszy destylat — najwyżej azeotrop (ok. 95,6 % masowo etanolu, 78,2 °C). Gdy etanol się skończy, temperatura na górze rośnie do 100 °C.', 'The Vigreux column ≈ 4 theoretical plates in vapour–liquid equilibrium; the column loses heat, so part of the vapour condenses and runs back (reflux). The slower the distillation, the larger the reflux and the purer the distillate — at most the azeotrope (about 95.6 % ethanol by mass, 78.2 °C). When the ethanol runs out, the head temperature rises to 100 °C.') }));
    }
    if (v.cond) {
      const wb = el('button', { type: 'button', textContent: v.cond.water ? T('Zakręć wodę chłodzącą', 'Turn the cooling water off') : T('Odkręć wodę chłodzącą', 'Turn the cooling water on') }); wb.onclick = () => { v.cond.water = !v.cond.water; v.cond.key = ''; vesselUI(); };
      const rb2 = el('button', { type: 'button', textContent: T('Podstaw odbieralnik pod chłodnicę', 'Put the receiver under the condenser') }); rb2.onclick = () => receiverUnder(v);
      if (v.cond.mode === 'distill') kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Do', 'Into') }), ct));
      kids.push(el('div', { className: 'btns' }, wb, ...(v.cond.mode === 'distill' ? [rb2] : [])));
      kids.push(statRows([[T('Skraplanie', 'Condensing'), v.cond.rate ? `${num(v.cond.rate * 3.6e6 / 60, 2)} ml/min` : T('brak par', 'no vapour')], [T('Destylat', 'Distillate'), `${num((v.cond.dist || 0) * 1000, 1)} ml`], ...(v.cond.lost ? [[T('Uciekło (para / obok)', 'Lost (vapour / missed)'), `${num(v.cond.lost * 1000, 1)} ml`]] : [])]));
    }
  }
  // skropliny pary wodnej: na ściankach nad cieczą, na przykryciu, na zewnętrznym dnie nad płomieniem
  if (v.wet && massOf(v.wet.mW) + massOf(v.wet.mC) + v.wet.mO > 2e-6) { const c = v.wet, g0 = (m) => (m < 1e-3 ? `${num(m * 1e6, 0)} mg` : `${num(m * 1000, 2)} g`), g = (m) => (typeof m === 'number' ? g0(m) : g0(massOf(m)) + (m.e > 1e-7 ? T(` (etanol ${num(m.e / massOf(m) * 100, 0)} %)`, ` (ethanol ${num(m.e / massOf(m) * 100, 0)} %)`) : ''));
    kids.push(el('h3', { className: 'chemH', textContent: T('Skropliny', 'Condensation') }), statRows([...(massOf(c.mW) > 1e-6 ? [[T('Na ściankach nad cieczą', 'On the walls above the liquid'), `${g(c.mW)} · ${num(c.Tw, 1)} °C`]] : []), ...(massOf(c.mC) > 1e-6 ? [[v.cover ? T('Na szkiełku zegarkowym', 'On the watch glass') : T('Na korku', 'On the stopper'), `${g(c.mC)} · ${num(c.Tc, 1)} °C`]] : []), ...(c.mO > 1e-6 ? [[T('Na dnie od spodu (para ze spalin)', 'Under the bottom (water from the flame)'), g(c.mO)]] : [])]),
      el('p', { className: 'note', textContent: T(`Para wodna osiada na powierzchniach chłodniejszych od punktu rosy, ciepło skraplania je ogrzewa, a nadmiar kropel spływa do cieczy. Spaliny gazu ziemnego zawierają ok. ${num(FLUE_H2O * 100, 0)} % pary wodnej — zimne dno nad płomieniem zachodzi mgłą, aż się ogrzeje.`, `Water vapour settles on surfaces colder than the dew point, the heat of condensation warms them, and excess drops run back into the liquid. Natural-gas flue gas holds about ${num(FLUE_H2O * 100, 0)} % water vapour — a cold bottom over the flame fogs up until it warms.`) })); }
  // warstwy cieczy niemieszających się z wodą: nad wodą i pod nią (skład, gęstość, jod)
  for (const o of [...rep.orgs].sort((x, y) => (x.pos === 'top' ? -1 : 1) - (y.pos === 'top' ? -1 : 1))) {
    const tot = Object.values(o.comp).reduce((a, x) => a + x, 0), comp = Object.entries(o.comp).map(([k, n]) => [T(ORG[k].name, ORG[k].nameEn), `${num(n / ORG[k].molL * 1000, 1)} ml`, n / Math.max(1e-12, tot)]);
    kids.push(el('h3', { className: 'chemH', textContent: o.pos === 'top' ? T('Warstwa górna (nad wodą)', 'Top layer (above water)') : rep.V > 1e-7 ? T('Warstwa dolna (pod wodą)', 'Bottom layer (below water)') : T('Ciecz organiczna', 'Organic liquid') }),
      statRows([...comp.map(([n, ml2]) => [n, ml2]), [T('Gęstość', 'Density'), `${num(o.rho, 3)} g/cm³`], ...(o.KD > 0 ? [[T('Jod w warstwie', 'Iodine in the layer'), fmtC(o.I2 / o.V)], [T('Współczynnik podziału jodu', 'Iodine partition coefficient'), num(o.KD, 0)]] : o.I2 > 1e-9 ? [[T('Jod w warstwie', 'Iodine in the layer'), fmtC(o.I2 / o.V)]] : [])]));
  }
  if (rep.orgs.length) kids.push(statRows([[T('Woda', 'Water'), `${num(rep.V * 1000, 1)} ml`], [T('Jod w wodzie (I₂)', 'Iodine in water (I₂)'), fmtC((v.mix.main.n.I2 || 0) / Math.max(1e-9, rep.V))], ...(v.mix.emul > 0.02 ? [[T('Emulsja', 'Emulsion'), T('rozwarstwia się…', 'separating…')]] : [])]),
    el('p', { className: 'note', textContent: T('Ciecze organiczne nie mieszają się z wodą, ale mieszają się ze sobą: warstwa lżejsza od wody pływa, cięższa opada na dno. Stykające się warstwy organiczne zlewają się w jedną — po wstrząśnięciu wszystkie, a gęstość mieszaniny decyduje, czy będzie nad wodą, czy pod nią. Jod przechodzi do warstwy aż do stosunku stężeń K_D.', 'Organic liquids do not mix with water but mix with each other: a layer lighter than water floats, a heavier one sinks. Organic layers in contact merge into one — after shaking, all of them, and the density of the mixture decides whether it ends up above or below the water. Iodine moves into the layer until the concentration ratio reaches K_D.') }));
  // rozdzielacz: kurek (dnem wypływa najpierw dolna warstwa), wstrząsanie
  if (v.sep) {
    const b = v.burette;
    kids.push(el('h3', { className: 'chemH', textContent: T('Rozdzielacz', 'Separatory funnel') }), statRows([[T('Wypływ', 'Flow'), b.flow ? `${num(b.flow * 1e6, 2)} ml/s ${rep.V > 1e-6 ? T('(woda)', '(water)') : T('(heksan)', '(hexane)')}` : T('kurek zamknięty', 'stopcock closed')], [T('Pod wylotem', 'Below the outlet'), b.target ? `${byId(b.target).name} #${b.target}` : T('nic — ciecz na stół', 'nothing — onto the bench')]]));
    const quick = (t, f) => { const q = el('button', { type: 'button', textContent: t }); q.onclick = () => { f(); vesselUI(); }; return q; };
    kids.push(el('div', { className: 'btns' }, quick(T('Wstrząśnij (z korkiem)', 'Shake (stoppered)'), () => shakeSep(v)), quick(T('Spuść dolną warstwę', 'Drain the bottom layer'), () => { b.open = 1; v.drainAq = true; v.drainBot = !!v.mix.layers().bot; }), quick(T('Otwórz kurek', 'Open'), () => { b.open = 1; v.drainAq = false; }), quick(T('Zamknij', 'Close'), () => { b.open = 0; v.drainAq = false; })));
  }
  // biureta: kurek, odczyt, wypływ
  if (v.burette && !v.sep) {
    const b = v.burette, rd = rigs.buretteReading(v);
    kids.push(el('h3', { className: 'chemH', textContent: T('Biureta', 'Burette') }));
    kids.push(statRows([[T('Odczyt (od zera)', 'Reading (from zero)'), `${num(rd, 2)} ml`], [T('Wypływ', 'Flow'), b.flow ? (b.flow < 3e-7 ? `${num(b.flow / 5e-8, 1)} ${T('kropli/s', 'drops/s')}` : `${num(b.flow * 1e6, 2)} ml/s`) : T('kurek zamknięty', 'stopcock closed')], [T('Pod wylotem', 'Below the tip'), b.target ? `${byId(b.target).name} #${b.target}` : T('nic — zlew', 'nothing — waste')]]));
    if (full) {
      const oc = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: b.open }), oo = el('output', { textContent: `${Math.round(b.open * 90)}°` }); oc.oninput = () => { b.open = +oc.value; oo.textContent = `${Math.round(b.open * 90)}°`; };
      kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Kurek', 'Stopcock') }), oc, oo));
      const quick = (t, x) => { const q = el('button', { type: 'button', textContent: t }); q.onclick = () => { b.open = x; vesselUI(); }; return q; };
      kids.push(el('div', { className: 'btns' }, quick(T('Zamknij', 'Close'), 0), quick(T('Kroplami', 'Drops'), 0.3), quick(T('Strugą', 'Stream'), 1)));
      const rs = el('select', {}); rs.append(...reagentGroups(([, R]) => !R.solid && !R.drops)); rs.value = v.lastR || 'HCl';
      const fb = el('button', { type: 'button', textContent: T('Napełnij do zera', 'Fill to zero') }); fb.onclick = () => { v.lastR = rs.value; const ml = rigs.fillToZero(v); if (ml > 0.05) addReagent(v, rs.value, ml); };
      kids.push(el('div', { className: 'chemRow' }, rs, fb));
    }
  }
  // skład
  if (rep.ions.length) { kids.push(el('h3', { className: 'chemH', textContent: T('Skład roztworu', 'Solution') })); kids.push(statRows(rep.ions.sort((a, b) => b.c - a.c).slice(0, 10).map((q) => [SPECIES[q.k] ? SPECIES[q.k].f : q.k, fmtC(q.c)]))); }
  if (rep.solids.length) { kids.push(el('h3', { className: 'chemH', textContent: T('Osady i ciała stałe', 'Precipitates and solids') })); kids.push(statRows(rep.solids.map((q) => [T(SOLIDS[q.k].name, SOLIDS[q.k].nameEn), `${num(q.g, q.g < 0.1 ? 3 : 2)} g`]))); }
  const tot = v.mix.total, gas = [['CO2', 'CO₂'], ['O2', 'O₂'], ['H2', 'H₂'], ['SO2', 'SO₂'], ['Cl2', 'Cl₂']].filter(([k]) => tot[k] > 1e-6);
  // odparowane: woda (parowanie i wrzenie), etanol, lotne substancje rozpuszczone (mg)
  const vW = tot.vaporW || tot.vapor || 0, volRows = VOLATILE.filter((X) => (tot['v' + X.air] || 0) * X.M > 1e-6).map((X) => { const L = AIR_LIMITS[X.air], mg = tot['v' + X.air] * X.M * 1e6; return [T(`Uleciało ${L.f}`, `${L.f} given off`), mg < 1000 ? `${num(mg, 1)} mg` : `${num(mg / 1000, 2)} g`]; });
  if (gas.length || vW > 1e-5 || tot.vaporE > 1e-4 || volRows.length) kids.push(statRows([...gas.map(([k, f]) => [T(`Wydzielony ${f}`, `${f} given off`), gasVolume(tot[k], 20) < 1e-4 ? `${num(gasVolume(tot[k], 20) * 1e6, 1)} ml` : `${num(gasVolume(tot[k], 20) * 1000, 2)} l`]), ...(vW > 1e-5 ? [[T('Odparowana woda', 'Water evaporated'), `${num(vW * 1000, 1)} ml`]] : []), ...(tot.vaporE > 1e-4 ? [[T('Odparowany etanol', 'Ethanol evaporated'), `${num(tot.vaporE / ETOH.molL * 1000, 1)} ml`]] : []), ...volRows]));
  // metale w naczyniu
  if (v.metals && (v.metals.length || Object.keys(v.ash).length || v.hgVap)) {
    kids.push(el('h3', { className: 'chemH', textContent: T('Metale', 'Metals') }));
    const st = (p) => { const D = METALS[p.sym]; return [p.liq > 0.5 ? (D.super && p.T < D.mp ? T('ciekły, przechłodzony', 'liquid, supercooled') : T('ciekły', 'liquid')) : p.liq > 0.02 ? T(`topi się (${Math.round(p.liq * 100)} %)`, `melting (${Math.round(p.liq * 100)} %)`) : T('stały', 'solid'), { float: T('pływa', 'floats'), sunk: T('na dnie', 'on the bottom'), swim: p.gas > 0 ? T('unoszą go bąble', 'lifted by bubbles') : T('opada', 'sinking'), dry: T('na sucho', 'dry'), new: '' }[p.state] || '', ...(p.burn ? [T('płonie', 'burning')] : []), ...(p.gas > 1e-7 ? [T('wydziela H₂', 'gives off H₂')] : []), ...(D.alkali && p.ox > 0.5 && !p.burn ? [T('zmatowiał', 'tarnished')] : [])].filter(Boolean).join(', '); };
    kids.push(statRows(v.metals.map((p) => [`${p.sym} ${num(p.m * 1000, p.m < 1e-3 ? 3 : 2)} g`, `${num(p.T, 0)} °C · ${st(p)}`])));
    const ashR = Object.entries(v.ash).filter(([, n]) => n > 1e-7).map(([k, n]) => [T(`Nalot ${nice(METALS[k].ox.k)}`, `${nice(METALS[k].ox.k)} crust`), `${num(ashMass(k, n), 3)} g`]);
    if (ashR.length) kids.push(statRows(ashR));
    if (v.hgVap > 1e-9) kids.push(statRows([[T('Opary rtęci', 'Mercury vapour'), `${num(v.hgVap * 200.59 * 1000, v.hgVap * 2e5 < 1 ? 3 : 1)} mg — ${T('trujące!', 'toxic!')}`]]));
  }
  // reakcje w toku
  const ev = v.ev, rx = ev ? Object.entries(ev.react).filter(([, r]) => Math.abs(r) > 1e-7).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) : [];
  const fe = (rep.ions.find((q) => q.k === 'FeSCN2+') || {}).c > 1e-5;
  if (rx.length || fe) {
    kids.push(el('h3', { className: 'chemH', textContent: T('Reakcje', 'Reactions') }));
    for (const [k, r] of rx.slice(0, 4)) { const E = EQUATIONS[k] || METAL_EQ[k] || REDOX_EQ[k]; if (!E) continue; kids.push(el('div', { className: 'chemEq', textContent: r < 0 && !['H2O2', 'Mg', 'CO2', 'CuO'].includes(k) ? E.eq.replace('→', '←').replace('↓', '') + T(' (rozpuszczanie)', ' (dissolving)') : E.eq }, el('small', { textContent: `${T(E.name, E.nameEn)} · ${num(Math.abs(r) * 1000, 3)} mmol/s${E.dH ? ` · ΔH ${E.dH > 0 ? '+' : ''}${num(E.dH, 1)} kJ/mol` : ''}` }))); }
    if (fe) kids.push(el('div', { className: 'chemEq', textContent: FESCN.eq }, el('small', { textContent: T(FESCN.name, FESCN.nameEn) })));
  }
  // wykres temperatury i pH
  const cvs = el('canvas', { className: 'chemChart', width: 560, height: 200 }); kids.push(cvs); drawChart(cvs, v);
  if (full && !v.reagent && (!v.burette || v.sep)) {
    // dolewanie
    kids.push(el('h3', { className: 'chemH', textContent: T('Dolej z półki', 'Add from the shelf') }));
    const rs = el('select', {}); rs.append(...reagentGroups()); rs.value = v.lastR || 'water';
    const am = el('input', { type: 'range' }), ao = el('output');
    const setR = () => { const R = REAGENTS[rs.value]; v.lastR = rs.value; if (R.solid) Object.assign(am, { min: R.solid === 'Mg' ? 0.02 : 1, max: R.solid === 'Mg' ? 0.3 : (R.max || 20), step: R.solid === 'Mg' ? 0.01 : 0.5 }); else if (R.drops) Object.assign(am, { min: 1, max: 20, step: 1 }); else Object.assign(am, { min: 1, max: Math.max(5, Math.floor((v.g.volMax * 1e6 - ml) * 0.95)), step: 1 }); am.value = String(v.lastA && v.lastA[rs.value] || (R.solid ? (R.solid === 'Mg' ? 0.1 : 10) : R.drops ? 3 : Math.min(50, Number(am.max)))); out(); };
    const out = () => { const R = REAGENTS[rs.value]; ao.textContent = R.solid ? `${num(+am.value, R.solid === 'Mg' ? 2 : 1)} g` : R.drops ? `${am.value} ${T('kr.', 'dr.')}` : `${am.value} ml`; (v.lastA = v.lastA || {})[rs.value] = +am.value; };
    rs.onchange = setR; am.oninput = out; setR();
    const go = el('button', { type: 'button', textContent: T('Dolej', 'Add') }); go.onclick = () => { const R = REAGENTS[rs.value]; addReagent(v, rs.value, R.solid || R.drops ? +am.value : +am.value); };
    kids.push(el('div', { className: 'chemRow' }, rs), el('div', { className: 'chemRow' }, am, ao, go));
    // przelewanie
    const others = glassOf().filter((o) => o !== v);
    if (others.length && ml > 0.5) {
      kids.push(el('h3', { className: 'chemH', textContent: T('Przelej do', 'Pour into') }));
      // wybór celu i ilości pamiętany w naczyniu (okno odświeża się co chwilę)
      const ts = el('select', {}); ts.append(...others.map((o) => opt(o.id, `${o.name} #${o.id}`))); if (others.some((o) => o.id === v.pourTo)) ts.value = String(v.pourTo); ts.onchange = () => { v.pourTo = +ts.value; };
      const pv = Math.min(Math.ceil(ml), v.pourMl || Math.ceil(ml)), pa = el('input', { type: 'range', min: 1, max: Math.max(1, Math.ceil(ml)), step: 1, value: pv }), po = el('output', { textContent: pv >= Math.ceil(ml) ? T('wszystko', 'all') : `${pv} ml` }); pa.oninput = () => { v.pourMl = +pa.value >= Math.ceil(ml) ? 0 : +pa.value; po.textContent = +pa.value >= Math.ceil(ml) ? T('wszystko', 'all') : `${pa.value} ml`; };
      const pb = el('button', { type: 'button', textContent: T('Przelej', 'Pour') }); pb.onclick = () => pour(v, byId(+ts.value), +pa.value >= Math.ceil(ml) ? Infinity : +pa.value);
      kids.push(el('div', { className: 'chemRow' }, ts), el('div', { className: 'chemRow' }, pa, po, pb));
    }
    if (scope) kids.push(...scope.pipetteRow(v));
    // sprzęt: termometr, korek, statyw
    kids.push(el('h3', { className: 'chemH', textContent: T('Termometr, korek, statyw', 'Thermometer, stopper, stand') }));
    const th = rigs.thermoIn(v), tb = el('button', { type: 'button', textContent: th ? T('Wyjmij termometr', 'Take the thermometer out') : T('Włóż termometr', 'Put a thermometer in') });
    tb.onclick = () => { if (th) rigs.lay(th); else { const free = rigs.thermos.find((o) => !o.in) || rigs.addThermo(freeSpot(0.03)); rigs.insert(free, v); } vesselUI(); };
    const noStop = v.cond || v.g.def.kind === 'funnel';
    const sk = el('select', {}); sk.disabled = !!noStop; sk.append(opt('', T('bez korka', 'no stopper')), opt('plug', T('korek gumowy (szczelny)', 'rubber stopper (sealed)')), opt('tube', T('korek z rurką odprowadzającą', 'stopper with a delivery tube'))); sk.value = v.stopper ? v.stopper.kind : '';
    const tt = el('select', {}); tt.append(opt('', T('rurka do powietrza', 'tube to the air')), ...glassOf().filter((o) => o !== v && !o.burette).map((o) => opt(o.id, `→ ${o.name} #${o.id}`))); tt.value = v.stopper ? (v.stopper.to ? String(v.stopper.to) : '') : v.tubeTo ? String(v.tubeTo) : '';
    sk.onchange = () => { if (!v.anim) { if (sk.value) setCover(v, false); rigs.setStopper(v, sk.value || null, tt.value ? +tt.value : null); } vesselUI(); };
    tt.onchange = () => { v.tubeTo = tt.value ? +tt.value : null; if (v.stopper) { v.stopper.to = tt.value ? +tt.value : null; v.stopper.key = ''; } };
    const cvb = el('button', { type: 'button', textContent: v.cover ? T('Zdejmij szkiełko zegarkowe', 'Take the watch glass off') : T('Przykryj szkiełkiem zegarkowym', 'Cover with a watch glass') }); cvb.disabled = !v.cover && !!(v.stopper || noStop); cvb.onclick = () => { setCover(v, !v.cover); vesselUI(); };
    kids.push(el('div', { className: 'btns' }, tb, cvb), el('div', { className: 'chemRow' }, el('span', { textContent: T('Korek', 'Stopper') }), sk), el('div', { className: 'chemRow' }, el('span', { textContent: T('Rurka', 'Tube') }), tt));
    if (v.heldBy) { const hb = el('button', { type: 'button', textContent: T('Wyjmij z uchwytu statywu', 'Take out of the stand clamp') }); hb.onclick = () => { rigs.release(v); flight(v, freeSpot(radiusOf(v)), new THREE.Quaternion(), 0.9); vesselUI(); standUI(); }; kids.push(el('div', { className: 'btns' }, hb)); }
    // czynności
    const bb = el('button', { type: 'button', textContent: v.onBurner ? T('Zdejmij z palnika', 'Take off the burner') : T('Postaw na palniku', 'Put on the burner') }); bb.onclick = () => { toBurner(v, !v.onBurner); vesselUI(); };
    const sb = el('button', { type: 'button', textContent: T('Wymieszaj bagietką', 'Stir with a rod') }); sb.onclick = () => stir(v);
    const sp = el('button', { type: 'button', textContent: T('Wymieszaj szpatułką', 'Stir with a spatula') }); sp.onclick = () => stir(v, 4, 'spatula');
    const eb = el('button', { type: 'button', textContent: T('Wylej (zlew)', 'Empty (sink)') }); eb.onclick = () => { v.mix.empty(); v.foamV = 0; v.hist = []; if (v.metals.length) status(T('Ciecz wylana — metal został w naczyniu.', 'Liquid poured away — the metal stayed in the vessel.')); vesselUI(); };
    const rb = el('button', { type: 'button', textContent: T('Zabierz ze stołu', 'Take away') }); rb.onclick = () => removeVessel(v);
    kids.push(el('div', { className: 'btns' }, bb, sb, sp, eb, rb));
  }
  box.replaceChildren(...kids);
}
function drawChart(cvs, v) {
  const g = cvs.getContext('2d'), W = cvs.width, H = cvs.height, css = getComputedStyle(document.documentElement), col = (n, d) => (css.getPropertyValue(n).trim() || d);
  g.clearRect(0, 0, W, H); const L = v.hist; if (L.length < 2) { g.fillStyle = col('--dim', '#888'); g.font = '22px "Space Grotesk", sans-serif'; g.fillText(T('Wykres temperatury i pH pojawi się po chwili', 'The temperature and pH chart appears shortly'), 16, H / 2); return; }
  const t0 = L[0].t, t1 = L[L.length - 1].t, X = (t) => 40 + (W - 80) * (t - t0) / Math.max(1e-6, t1 - t0);
  g.strokeStyle = col('--line', '#444'); g.lineWidth = 1; for (let i = 0; i <= 4; i++) { const y = 10 + (H - 30) * i / 4; g.beginPath(); g.moveTo(40, y); g.lineTo(W - 40, y); g.stroke(); }
  const line = (key, lo, hi, c) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); L.forEach((p, i) => { if (p[key] === null) return; const y = 10 + (H - 30) * (1 - (p[key] - lo) / (hi - lo)); i ? g.lineTo(X(p.t), y) : g.moveTo(X(p.t), y); }); g.stroke(); };
  line('T', 0, 110, '#ff7a45'); line('pH', 0, 14, '#4aa8ff');
  g.font = '20px "IBM Plex Mono", monospace'; g.fillStyle = '#ff7a45'; g.fillText('T 0–110 °C', 44, H - 4); g.fillStyle = '#4aa8ff'; g.fillText('pH 0–14', W - 150, H - 4);
}
function stirUI() {
  const box = $('stirBox'); if (!box) return;
  if (!stirrers.length) { box.replaceChildren(el('p', { className: 'note', textContent: T('Dodaj mieszadło w oknie Sprzęt i przeciągnij na nie naczynie.', 'Add a stirrer in the Equipment window and drag a vessel onto it.') })); return; }
  const kids = [];
  for (const m of stirrers) {
    kids.push(el('h3', { className: 'chemH', textContent: `${T('Mieszadło', 'Stirrer')} #${m.id}` }));
    const sp = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: m.speed }), so = el('output', { textContent: `${Math.round(m.speed * STIRRER.rpmMax)} ${T('obr./min', 'rpm')}` }); sp.oninput = () => { m.speed = +sp.value; so.textContent = `${Math.round(m.speed * STIRRER.rpmMax)} ${T('obr./min', 'rpm')}`; };
    const hp = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: m.heat }), ho = el('output', { textContent: `${Math.round(ENV.T + m.heat * 320)} °C` }); hp.oninput = () => { m.heat = +hp.value; ho.textContent = `${Math.round(ENV.T + m.heat * 320)} °C`; };
    const rm = el('button', { type: 'button', textContent: T('Zabierz mieszadło', 'Take the stirrer away') }); rm.onclick = () => removeStirrer(m);
    kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Obroty', 'Speed') }), sp, so), el('div', { className: 'chemRow' }, el('span', { textContent: T('Płyta', 'Plate') }), hp, ho), el('div', { className: 'btns' }, rm));
  }
  kids.push(el('p', { className: 'note', textContent: T('Magnes pod płytą kręci mieszadełkiem z PTFE w naczyniu — na powierzchni powstaje lej. Płyta grzejna dochodzi do zadanej temperatury w ok. minutę; ciepło do naczynia płynie przez dno, tym szybciej, im większa różnica temperatur.', 'A magnet under the plate spins the PTFE stir bar in the vessel — a vortex forms on the surface. The hotplate reaches the set temperature in about a minute; heat flows into the vessel through the bottom, faster with a larger temperature difference.') }));
  box.replaceChildren(...kids);
}
function burnerUI() {
  const kids = [];
  const on = el('button', { type: 'button', textContent: burnerOn ? T('Zgaś palnik', 'Turn the burner off') : T('Zapal palnik', 'Light the burner') }); on.onclick = () => { burnerOn = !burnerOn; burnerUI(); vesselUI(); };
  kids.push(el('div', { className: 'btns' }, on));
  const gs = el('input', { type: 'range', min: 0.1, max: 1, step: 0.05, value: S.gas }), go = el('output', { textContent: `${Math.round(S.gas * 150)} l/h` }); gs.oninput = () => { S.gas = +gs.value; go.textContent = `${Math.round(S.gas * 150)} l/h`; save(); };
  const as = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: S.air }), ao = el('output', { textContent: `${Math.round(S.air * 100)} %` }); as.oninput = () => { S.air = +as.value; ao.textContent = `${Math.round(S.air * 100)} %`; save(); };
  kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Gaz', 'Gas') }), gs, go), el('div', { className: 'chemRow' }, el('span', { textContent: T('Powietrze', 'Air') }), as, ao));
  // termostat
  const tc = el('input', { type: 'checkbox', checked: S.tsOn }), ts = el('input', { type: 'range', min: 25, max: 400, step: 1, value: S.tsT }), to = el('output', { textContent: `${S.tsT} °C` });
  tc.onchange = () => { S.tsOn = tc.checked; if (!S.tsOn) thermoCut = false; save(); burnerUI(); }; ts.oninput = () => { S.tsT = +ts.value; to.textContent = `${S.tsT} °C`; save(); };
  kids.push(el('div', { className: 'chemRow' }, el('label', {}, tc, document.createTextNode(' ' + T('Termostat', 'Thermostat'))), ts, to));
  if (S.tsOn) kids.push(el('p', { className: 'note', id: 'tsNote', textContent: thermoNote() }));
  kids.push(el('p', { className: 'note', textContent: T('Gaz ziemny (metan) do 150 l/h — ok. 1,5 kW. Otwarte powietrze: płomień niebieski, gorący (ok. 1500 °C), stożek wewnętrzny; zamknięte: żółty, świecący od sadzy, chłodniejszy — do naczynia trafia mniej ciepła.', 'Natural gas (methane) up to 150 l/h — about 1.5 kW. Air open: a hot blue flame (about 1500 °C) with an inner cone; closed: yellow, luminous with soot, cooler — less heat reaches the vessel.') }));
  kids.push(el('h3', { className: 'chemH', textContent: T('Próba płomieniowa', 'Flame test') }));
  const ss = el('select', {}); ss.append(...Object.entries(FLAME_SALTS).map(([k, f]) => opt(k, `${T(f.name, f.nameEn)} (${f.nm} nm)`))); ss.value = FLAME_SALTS[S.salt] ? S.salt : 'NaCl'; ss.onchange = () => { S.salt = ss.value; save(); };
  const ft = el('button', { type: 'button', textContent: T('Wprowadź do płomienia', 'Put into the flame') }); ft.onclick = () => doFlameTest(ss.value);
  kids.push(el('div', { className: 'chemRow' }, ss), el('div', { className: 'btns' }, ft));
  kids.push(el('p', { className: 'note', textContent: T('Druciki z niklochromu zwilżone kwasem solnym i zanurzone w soli: w płomieniu elektrony atomów metalu przechodzą na wyższe poziomy i wracając, świecą barwą charakterystyczną dla pierwiastka.', 'A nichrome wire loop moistened with hydrochloric acid and dipped in the salt: in the flame the metal atoms’ electrons jump to higher levels and, falling back, glow in the colour of the element.') }));
  kids.push(el('h3', { className: 'chemH', textContent: T('Opiłki żelaza', 'Iron filings') }));
  const fb = el('button', { type: 'button', textContent: T('Sypnij szczyptę w płomień', 'Sprinkle a pinch into the flame') }); fb.onclick = () => sprinkleFilings(0.3);
  kids.push(el('div', { className: 'btns' }, fb), el('p', { className: 'note', textContent: T('Ziarna (ok. 30–300 µm) nagrzewają się w gorącym gazie w setne części sekundy i powyżej ok. 700 °C zapalają: 3 Fe + 2 O₂ → Fe₃O₄. Drobne płoną krótko i gaz płomienia unosi je w górę, grube spadają. Smugi świecą barwą żaru (ok. 2000 °C). W chłodnym, świecącym płomieniu (zamknięte powietrze) zapala się ich mniej.', 'The grains (about 30–300 µm) heat up in the hot gas within hundredths of a second and ignite above about 700 °C: 3 Fe + 2 O₂ → Fe₃O₄. Fine grains burn briefly and are carried upwards by the flame gas, coarse ones fall. The streaks glow with the colour of the heat (about 2000 °C). In the cooler, luminous flame (air closed) fewer of them ignite.') }));
  kids.push(el('h3', { className: 'chemH', textContent: T('Łuczywko', 'Wooden splint') }), el('div', { id: 'splintBox' }));
  $('burnerBox').replaceChildren(...kids); splintUI();
}
// drucik z oczkiem wprowadzany w płomień
const loop = (() => { const g = new THREE.Group(), wire = new THREE.MeshStandardMaterial({ color: 0x9a9a98, metalness: 1, roughness: 0.4 }); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 0.12, 6).rotateZ(Math.PI / 2), wire); rod.position.x = -0.06; const eye = new THREE.Mesh(new THREE.TorusGeometry(0.002, 0.0005, 6, 16), wire); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.7 })); hd.position.x = -0.16; g.add(rod, eye, hd); g.visible = false; g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = 'clash'; }); scene.add(g); return g; })();
function doFlameTest(k) {
  if (!burnerOn) { burnerOn = true; burnerUI(); }
  const o = vessels.find((v) => v.onBurner); if (o) status(T('Na trójnogu stoi naczynie — próbę płomieniową lepiej robić bez niego (płomień jest pod siatką).', 'There is a vessel on the tripod — the flame test is better without it (the flame is under the gauze).'));
  flameSalt = FLAME_SALTS[k]; flameTest = 5;
}
function thermoProbe() {
  const v = glassOf().find((o) => o.onBurner); if (!v) return null;
  const th = rigs.thermoIn(v); return { v, T: th ? th.T : v.mix.T, th: !!th };
}
function thermoNote() {
  const p = thermoProbe(); if (!p) return T('Termostat: postaw naczynie na palniku (czujnik — termometr w naczyniu albo sonda w cieczy).', 'Thermostat: put a vessel on the burner (sensor — a thermometer in the vessel or a probe in the liquid).');
  return T(`Termostat: ${num(p.T, 1)} °C (${p.th ? 'termometr' : 'sonda w cieczy'}) → ${S.tsT} °C — ${!burnerOn ? 'palnik zgaszony' : thermoCut ? 'gaz zamknięty' : 'grzeje'}`, `Thermostat: ${num(p.T, 1)} °C (${p.th ? 'thermometer' : 'probe in the liquid'}) → ${S.tsT} °C — ${!burnerOn ? 'burner off' : thermoCut ? 'gas closed' : 'heating'}`);
}
function stepThermostat() {
  if (!S.tsOn || !burnerOn) { thermoCut = false; return; }
  const p = thermoProbe(); if (!p) { thermoCut = false; return; }
  if (!thermoCut && p.T >= S.tsT) thermoCut = true; else if (thermoCut && p.T <= S.tsT - 1) thermoCut = false;
}
const heatW = () => (lit() ? 1500 * S.gas * (0.18 + 0.27 * Math.min(1, S.air / 0.35)) : 0);
// grzanie z położenia: dno naczynia nad wylotem palnika (trójnóg, pierścień ze statywu albo naczynie w łapie)
const FLAME_Y = TOP + 0.1365;
function heatFor(v) {
  if (!lit() || v.anim || v.reagent) return 0;
  const dx = Math.hypot(v.pos.x - BURNER_POS.x, v.pos.z - BURNER_POS.z), dy = v.pos.y - FLAME_Y;
  if (dx > 0.05 || dy < 0.01 || dy > 0.22) return 0;
  const reach = 0.06 + S.gas * 0.06, f = dy < reach + 0.02 ? 1 : Math.max(0.1, 1 - (dy - reach - 0.02) / 0.1);
  return heatW() * f * (1 - dx / 0.08);
}

/* ---------------- pokazy ---------------- */
const DEMOS = {
  elephant: { name: 'Pasta do zębów dla słonia', nameEn: 'Elephant toothpaste', text: ['Perhydrol (30 % H₂O₂) z płynem do naczyń i barwnikiem w kolbie 500 ml. Jodek potasu jest katalizatorem rozkładu: 2 H₂O₂ → 2 H₂O + O₂. Reakcja jest egzotermiczna, więc sama się przyspiesza (prawo Arrheniusa) — tlen spieniony przez detergent wystrzeliwuje z kolby. Jod barwi pianę na żółtobrązowo.', 'Perhydrol (30 % H₂O₂) with washing-up liquid and dye in a 500 ml flask. Potassium iodide catalyses the decomposition: 2 H₂O₂ → 2 H₂O + O₂. The reaction is exothermic, so it speeds itself up (Arrhenius law) — the oxygen, foamed by the detergent, shoots out of the flask. Iodine tints the foam yellow-brown.'],
    setup() { const f = addGlass('flask500', new THREE.Vector3(0.0, TOP, 0.08)), b = addGlass('beaker100', new THREE.Vector3(-0.22, TOP, 0.12)); f.mix.add('H2O2', 0.06); f.mix.add('soap', 0.01); f.mix.add('dyeR', 0.0006); b.mix.add('KIsat', 0.02); select(f); return { f, b }; },
    steps: [[T('Wlej jodek potasu do kolby', 'Pour the potassium iodide into the flask'), (o) => pour(o.b, o.f, Infinity)]] },
  volcano: { name: 'Wulkan z sody i octu', nameEn: 'Baking soda volcano', text: ['Ocet z płynem do naczyń i czerwonym barwnikiem. Soda oczyszczona rozpuszcza się, a wodorowęglan z kwasem octowym daje kwas węglowy, który rozpada się na wodę i CO₂ — roztwór jest przesycony, gaz uchodzi bąblami, detergent robi z nich pianę. Reakcja jest endotermiczna: ciecz się ochładza.', 'Vinegar with washing-up liquid and red dye. The baking soda dissolves, and bicarbonate with acetic acid gives carbonic acid, which breaks into water and CO₂ — the solution is supersaturated, the gas escapes as bubbles and the detergent foams them. The reaction is endothermic: the liquid cools down.'],
    setup() { const f = addGlass('flask250', new THREE.Vector3(0.0, TOP, 0.08)); f.mix.add('vinegar', 0.1); f.mix.add('soap', 0.006); f.mix.add('dyeR', 0.0004); select(f); return { f }; },
    steps: [[T('Wsyp 12 g sody oczyszczonej', 'Tip in 12 g of baking soda'), (o) => addReagent(o.f, 'soda', 12)]] },
  golden: { name: 'Złoty deszcz (jodek ołowiu)', nameEn: 'Golden rain (lead iodide)', text: ['Azotan ołowiu z jodkiem potasu strąca żółty PbI₂. Jego rozpuszczalność rośnie z temperaturą ponad dziesięciokrotnie: na gorąco osad znika, a przy stygnięciu wraca jako błyszczące, złote płytki. Do stygnięcia ustaw czas × 60.', 'Lead nitrate with potassium iodide precipitates yellow PbI₂. Its solubility grows more than tenfold with temperature: hot, the precipitate disappears, and on cooling it comes back as shiny golden plates. For the cooling set time × 60.'],
    setup() { const b = addGlass('beaker600', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('water', 0.15); b.mix.add('PbNO3', 0.01); select(b); return { b }; },
    steps: [[T('Dolej 20 ml KI 0,1 mol/dm³', 'Add 20 ml of KI 0.1 mol/dm³'), (o) => addReagent(o.b, 'KI', 20)], [T('Postaw na palniku i zapal', 'Put it on the burner and light it'), (o) => { toBurner(o.b, true); burnerOn = true; S.air = 0.9; S.gas = 1; burnerUI(); }], [T('Zdejmij z palnika, zgaś, czas × 60', 'Take it off, turn off, time × 60'), (o) => { toBurner(o.b, false); burnerOn = false; S.speed = 60; $('speed').value = '60'; burnerUI(); }]] },
  copper: { name: 'Wodorotlenek i tlenek miedzi', nameEn: 'Copper hydroxide and oxide', text: ['Siarczan miedzi z wodorotlenkiem sodu strąca niebieski, galaretowaty Cu(OH)₂. Ogrzewany traci wodę i czernieje: Cu(OH)₂ → CuO + H₂O.', 'Copper sulfate with sodium hydroxide precipitates blue gelatinous Cu(OH)₂. When heated it loses water and turns black: Cu(OH)₂ → CuO + H₂O.'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('CuSO4', 0.03); b.mix.add('water', 0.05); select(b); return { b }; },
    steps: [[T('Dolej 30 ml NaOH', 'Add 30 ml of NaOH'), (o) => addReagent(o.b, 'NaOH', 30)], [T('Ogrzej na palniku', 'Heat on the burner'), (o) => { toBurner(o.b, true); burnerOn = true; S.gas = 1; S.air = 0.9; S.speed = 5; $('speed').value = '5'; burnerUI(); }]] },
  blood: { name: 'Krew z żelaza i tiocyjanianu', nameEn: 'Iron thiocyanate “blood”', text: ['Jony żelaza(III) z tiocyjanianem tworzą krwistoczerwony kompleks [Fe(SCN)]²⁺ — barwa pojawia się od razu tam, gdzie roztwory się spotkały, i rozchodzi przy mieszaniu.', 'Iron(III) ions with thiocyanate form the blood-red [Fe(SCN)]²⁺ complex — the colour appears at once where the solutions meet and spreads as they mix.'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('water', 0.12); b.mix.add('FeCl3', 0.006); select(b); return { b }; },
    steps: [[T('Dolej 6 ml KSCN', 'Add 6 ml of KSCN'), (o) => addReagent(o.b, 'KSCN', 6)], [T('Wymieszaj bagietką', 'Stir with a rod'), (o) => stir(o.b)]] },
  titration: { name: 'Miareczkowanie z fenoloftaleiną', nameEn: 'Titration with phenolphthalein', text: ['20 ml NaOH 1 mol/dm³ z fenoloftaleiną jest malinowe (pH > 9). Kwas solny z menzurki zobojętnia zasadę; przy 20 ml kwasu (punkt równoważnikowy) pH spada skokiem i roztwór się odbarwia. Zobojętnianie grzeje: 55,8 kJ na mol wody.', '20 ml of 1 mol/dm³ NaOH with phenolphthalein is pink (pH > 9). Hydrochloric acid from the cylinder neutralises the base; at 20 ml of acid (the equivalence point) the pH drops sharply and the solution turns colourless. Neutralisation heats: 55.8 kJ per mole of water.'],
    setup() { const f = addGlass('flask250', new THREE.Vector3(0.0, TOP, 0.08)), c = addGlass('cylinder100', new THREE.Vector3(-0.22, TOP, 0.1)); f.mix.add('NaOH', 0.02); f.mix.add('water', 0.04); f.mix.add('php', 0.0001); c.mix.add('HCl', 0.03); select(f); return { f, c }; },
    steps: [[T('Dolej 10 ml kwasu z menzurki', 'Add 10 ml of acid from the cylinder'), (o) => pour(o.c, o.f, 10)], [T('Dolej jeszcze 8 ml', 'Add another 8 ml'), (o) => pour(o.c, o.f, 8)], [T('Dolej 3 ml — punkt końcowy', 'Add 3 ml — end point'), (o) => pour(o.c, o.f, 3)]] },
  magnesium: { name: 'Magnez w kwasie solnym', nameEn: 'Magnesium in hydrochloric acid', text: ['Magnez wypiera wodór z kwasu: Mg + 2 H⁺ → Mg²⁺ + H₂↑. Bąble wodoru powstają na powierzchni wstążki, która maleje; reakcja grzeje roztwór (−467 kJ/mol).', 'Magnesium displaces hydrogen from the acid: Mg + 2 H⁺ → Mg²⁺ + H₂↑. Hydrogen bubbles form on the ribbon’s surface as it shrinks; the reaction warms the solution (−467 kJ/mol).'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('HCl', 0.06); select(b); return { b }; },
    steps: [[T('Wrzuć 0,1 g wstążki magnezu', 'Drop in 0.1 g of magnesium ribbon'), (o) => addReagent(o.b, 'Mg', 0.1)]] },
  silver: { name: 'Chlorek srebra', nameEn: 'Silver chloride', text: ['Azotan srebra z chlorkiem sodu strąca biały, serowaty chlorek srebra (iloczyn rozpuszczalności 1,8·10⁻¹⁰), który powoli opada na dno.', 'Silver nitrate with sodium chloride precipitates white, curdy silver chloride (solubility product 1.8·10⁻¹⁰), which slowly settles.'],
    setup() { const b = addGlass('beaker100', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('NaCl', 0.02); b.mix.add('water', 0.03); select(b); return { b }; },
    steps: [[T('Dolej 10 ml AgNO₃', 'Add 10 ml of AgNO₃'), (o) => addReagent(o.b, 'AgNO3', 10)]] },
  yeast: { name: 'Drożdże i woda utleniona', nameEn: 'Yeast and hydrogen peroxide', text: ['Bezpieczniejsza pasta do zębów dla słonia: apteczna woda utleniona (3 %) z płynem do naczyń i barwnikiem, a katalizatorem jest katalaza z drożdży (enzym). Działa najlepiej w ok. 37 °C, a powyżej ok. 55 °C ulega denaturacji. W kolbie termometr.', 'A safer elephant toothpaste: pharmacy hydrogen peroxide (3 %) with washing-up liquid and dye; the catalyst is catalase from yeast (an enzyme). It works best at about 37 °C and is denatured above about 55 °C. A thermometer in the flask.'],
    setup() { const f = addGlass('flask250', new THREE.Vector3(0.0, TOP, 0.08)), b = addGlass('beaker100', new THREE.Vector3(-0.22, TOP, 0.12)); f.mix.add('H2O2l', 0.12); f.mix.add('soap', 0.01); f.mix.add('dyeB', 0.0005); b.mix.add('water', 0.03); b.mix.add('yeast', 4); b.mix.T = 37; rigs.insert(rigs.addThermo(freeSpot(0.03)), f); select(f); return { f, b }; },
    steps: [[T('Wymieszaj drożdże', 'Stir the yeast'), (o) => stir(o.b)], [T('Wlej drożdże do kolby', 'Pour the yeast into the flask'), (o) => pour(o.b, o.f, Infinity)]] },
  pop: { name: 'Korek wystrzeli (MnO₂)', nameEn: 'The stopper pops (MnO₂)', text: ['Tlenek manganu(IV) w kolbie, woda utleniona dolana i kolba od razu zamknięta szczelnym korkiem. Tlen nie ma ujścia: ciśnienie nad cieczą rośnie (p = nRT / V), aż przy ok. 1,4 bar korek wylatuje. MnO₂ się nie zużywa — to katalizator.', 'Manganese(IV) oxide in the flask, hydrogen peroxide poured in and the flask sealed at once with a rubber stopper. The oxygen has no way out: the pressure above the liquid rises (p = nRT / V) until at about 1.4 bar the stopper flies off. MnO₂ is not used up — it is a catalyst.'],
    setup() { const f = addGlass('flask250', new THREE.Vector3(0.0, TOP, 0.08)), c = addGlass('cylinder100', new THREE.Vector3(-0.22, TOP, 0.1)); f.mix.add('water', 0.01); f.mix.add('MnO2', 1); c.mix.add('H2O2l', 0.06); select(f); return { f, c }; },
    steps: [[T('Wlej wodę utlenioną i zamknij korkiem', 'Pour in the peroxide and seal with a stopper'), (o) => pour(o.c, o.f, Infinity, () => { rigs.setStopper(o.f, 'plug'); vesselUI(); })]] },
  limewater: { name: 'CO₂ w wodzie wapiennej', nameEn: 'CO₂ through limewater', text: ['Soda z octem w kolbie zamkniętej korkiem z rurką odprowadzającą: dwutlenek węgla płynie rurką i wychodzi bąblami w wodzie wapiennej, która mętnieje od węglanu wapnia (Ca²⁺ + CO₃²⁻ → CaCO₃↓). Przy dużym nadmiarze CO₂ osad znowu się rozpuszcza (Ca(HCO₃)₂).', 'Baking soda with vinegar in a flask closed with a stopper and delivery tube: the carbon dioxide flows through the tube and bubbles out in the limewater, which turns milky from calcium carbonate (Ca²⁺ + CO₃²⁻ → CaCO₃↓). With a large excess of CO₂ the precipitate dissolves again (Ca(HCO₃)₂).'],
    setup() { const f = addGlass('flask250', new THREE.Vector3(-0.12, TOP, 0.08)), b = addGlass('beaker250', new THREE.Vector3(0.14, TOP, 0.1)); f.mix.add('vinegar', 0.08); b.mix.add('limewater', 0.15); select(f); return { f, b }; },
    steps: [[T('Wsyp 5 g sody i zamknij korkiem z rurką', 'Tip in 5 g of soda and close with the tube stopper'), (o) => addReagent(o.f, 'soda', 5, () => { rigs.setStopper(o.f, 'tube', o.b.id); vesselUI(); })]] },
  burette: { name: 'Miareczkowanie z biuretą', nameEn: 'Titration with a burette', text: ['Biureta 50 ml na statywie, pod nią kolba z 20 ml NaOH 1 mol/dm³, fenoloftaleiną i termometrem. Kwas solny kapie z biurety; przy ok. 20 ml (punkt równoważnikowy) roztwór się odbarwia — odczyt na biurecie od zera. Zobojętnianie grzeje roztwór.', 'A 50 ml burette on a stand, below it a flask with 20 ml of 1 mol/dm³ NaOH, phenolphthalein and a thermometer. Hydrochloric acid drips from the burette; at about 20 ml (the equivalence point) the solution turns colourless — read the burette from zero. Neutralisation warms the solution.'],
    setup() { const { st, b } = newBuretteStand(new THREE.Vector3(-0.05, TOP, 0.12)); b.mix.add('HCl', rigs.fillToZero(b) / 1000); const f = rigs.attFrame(st, st.atts[0]).grip, fl = addGlass('flask250', new THREE.Vector3(f.x, TOP, f.z)); fl.mix.add('NaOH', 0.02); fl.mix.add('water', 0.03); fl.mix.add('php', 0.0001); rigs.insert(rigs.addThermo(freeSpot(0.03)), fl); select(b); return { b, fl }; },
    steps: [[T('Otwórz kurek — struga do 15 ml', 'Open the stopcock — stream up to 15 ml'), (o) => { o.b.burette.open = 1; o.b.until = 15; }], [T('Kroplami do odbarwienia', 'Drop by drop until colourless'), (o) => { o.b.burette.open = 0.3; o.b.until = 21; }], [T('Zamknij kurek', 'Close the stopcock'), (o) => { o.b.burette.open = 0; o.b.until = null; }]] },
  distill: { name: 'Destylacja barwnego roztworu', nameEn: 'Distilling a coloured solution', text: ['Kolba okrągłodenna z niebieskim roztworem siarczanu miedzi stoi na siatce nad palnikiem, przytrzymana łapą statywu; na szyjce nasadka i chłodnica Liebiga z wodą chłodzącą. Wrząca woda odparowuje, para skrapla się w chłodnicy i skapuje do odbieralnika — destylat jest bezbarwny, sól zostaje w kolbie. Ustaw czas × 20.', 'A round-bottom flask with blue copper sulfate solution sits on the gauze over the burner, held by a stand clamp; on the neck a still head and a Liebig condenser with cooling water. The boiling water evaporates, the vapour condenses in the condenser and drips into the receiver — the distillate is colourless, the salt stays in the flask. Set time × 20.'],
    setup() {
      const st = newStand([['clamp', 0.3]], new THREE.Vector3(BURNER_POS.x - 0.15, TOP, BURNER_POS.z + 0.095)), f = addGlass('rbf250', new THREE.Vector3(0.3, TOP, 0.25));
      f.mix.add('water', 0.12); f.mix.add('CuSO4', 0.015); st.atts[0].h = TRIPOD.y - TOP + rigs.gripY(f); rigs.hold(st, st.atts[0], f);
      const r = addGlass('flask250', new THREE.Vector3(1.05, TOP, 0.25)); setCondenser(f, 'distill', r.id); receiverUnder(f); select(f); standUI(); return { f, r };
    },
    steps: [[T('Zapal palnik (pełny płomień)', 'Light the burner (full flame)'), () => { burnerOn = true; S.gas = 1; S.air = 0.9; burnerUI(); }], [T('Czas × 20', 'Time × 20'), () => { S.speed = 20; $('speed').value = '20'; }]] },
  filter: { name: 'Sączenie osadu', nameEn: 'Filtering a precipitate', text: ['Zawiesina niebieskiego wodorotlenku miedzi(II) (CuSO₄ + 2 NaOH → Cu(OH)₂↓ + Na₂SO₄) przelana na lejek z sączkiem: osad zostaje na bibule, a do kolby kapie bezbarwny przesącz z siarczanem sodu. Galaretowaty osad z czasem coraz bardziej zatyka sączek.', 'A suspension of blue copper(II) hydroxide (CuSO₄ + 2 NaOH → Cu(OH)₂↓ + Na₂SO₄) poured onto a funnel with filter paper: the precipitate stays on the paper and a colourless filtrate with sodium sulfate drips into the flask. The gelatinous precipitate clogs the filter more and more.'],
    setup() {
      const r = addGlass('flask250', new THREE.Vector3(-0.1, TOP, 0.12)), st = newStand([['ring', 0.26]], new THREE.Vector3(-0.22, TOP, 0.215)), fu = addGlass('funnel', new THREE.Vector3(0.2, TOP, 0.3));
      st.atts[0].h = r.g.rim.y - 0.035 + fu.g.rim.y - 0.0077; rigs.hold(st, st.atts[0], fu);
      const b = addGlass('beaker250', new THREE.Vector3(0.15, TOP, 0.12)); b.mix.add('CuSO4', 0.03); b.mix.add('water', 0.04); b.mix.add('NaOH', 0.03); select(b); standUI(); return { r, fu, b };
    },
    steps: [[T('Wymieszaj zawiesinę', 'Stir the suspension'), (o) => stir(o.b, 2)], [T('Przelej zawiesinę na lejek', 'Pour the suspension onto the funnel'), (o) => pour(o.b, o.fu, Infinity)]] },
  splint: { name: 'Łuczywko: tlen, wodór, CO₂', nameEn: 'Splint test: oxygen, hydrogen, CO₂', text: ['Trzy kolby: woda utleniona z MnO₂ daje tlen, magnez w kwasie solnym — wodór, soda w occie — dwutlenek węgla. Tlące się łuczywko rozbłyska w tlenie, płonące daje „pyknięcie” w wodorze zmieszanym z powietrzem i gaśnie w CO₂. Gaz nad cieczą stopniowo miesza się z powietrzem, więc lepiej sprawdzać od razu.', 'Three flasks: hydrogen peroxide with MnO₂ gives oxygen, magnesium in hydrochloric acid — hydrogen, soda in vinegar — carbon dioxide. A glowing splint bursts into flame in oxygen, a burning one gives a “pop” in hydrogen mixed with air and goes out in CO₂. The gas above the liquid slowly mixes with air, so test right away.'],
    setup() { const a = addGlass('flask250', new THREE.Vector3(-0.3, TOP, 0.1)), b = addGlass('flask250', new THREE.Vector3(-0.08, TOP, 0.1)), c = addGlass('flask250', new THREE.Vector3(0.14, TOP, 0.1)); a.mix.add('H2O2l', 0.06); b.mix.add('HCl', 0.05); c.mix.add('vinegar', 0.06); burnerOn = true; burnerUI(); select(a); return { a, b, c }; },
    steps: [[T('MnO₂ do wody utlenionej', 'MnO₂ into the peroxide'), (o) => addReagent(o.a, 'MnO2', 1)], [T('Magnez do kwasu', 'Magnesium into the acid'), (o) => addReagent(o.b, 'Mg', 0.15)], [T('Soda do octu', 'Soda into the vinegar'), (o) => addReagent(o.c, 'soda', 3)],
      [T('Tlące się łuczywko → tlen', 'Glowing splint → oxygen'), (o) => splintLight(() => { splintBlow(); splintTest(o.a); })], [T('Płonące łuczywko → wodór', 'Burning splint → hydrogen'), (o) => splintLight(() => splintTest(o.b))], [T('Płonące łuczywko → CO₂', 'Burning splint → CO₂'), (o) => splintLight(() => splintTest(o.c))]] },
  snake: { name: 'Węglowy wąż (cukier + kwas siarkowy)', nameEn: 'Carbon snake (sugar + sulfuric acid)', text: ['50 g cukru w zlewce 250 ml, obok 50 ml stężonego kwasu siarkowego(VI). Kwas odwadnia cukier: C₁₂H₂₂O₁₁ → 12 C + 11 H₂O. Woda z reakcji rozcieńcza kwas, co grzeje mieszaninę i przyspiesza odwadnianie — po kilkudziesięciu sekundach cukier żółknie, brązowieje i czernieje, a porowaty węgiel, pompowany parą, CO₂ i SO₂, wyrasta ze zlewki sztywnym słupem. Temperatura dochodzi do ok. 130 °C (kwas podnosi temperaturę wrzenia wody). Kamera termowizyjna pokaże, jak gorąca jest masa.', '50 g of sugar in a 250 ml beaker, next to it 50 ml of concentrated sulfuric acid. The acid dehydrates the sugar: C₁₂H₂₂O₁₁ → 12 C + 11 H₂O. Water from the reaction dilutes the acid, which heats the mixture and speeds up the dehydration — after a few dozen seconds the sugar turns yellow, brown and black, and the porous carbon, puffed up by steam, CO₂ and SO₂, grows out of the beaker as a rigid column. The temperature reaches about 130 °C (the acid raises the boiling point of water). The thermal camera shows how hot the mass is.'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)), c = addGlass('cylinder100', new THREE.Vector3(-0.25, TOP, 0.12)); b.mix.add('sugar', 50); c.mix.add('H2SO4c', 0.05); select(b); return { b, c }; },
    steps: [[T('Wlej kwas siarkowy na cukier', 'Pour the sulfuric acid onto the sugar'), (o) => pour(o.c, o.b, Infinity)], [T('Kamera termowizyjna 0–400 °C', 'Thermal camera 0–400 °C'), () => { $('thermo').value = '0,400'; $('thermo').onchange(); }]] },
  clock: { name: 'Reakcja zegarowa (jodek, tiosiarczan, skrobia)', nameEn: 'Iodine clock (iodide, thiosulfate, starch)', text: ['W zlewce jodek potasu, trochę tiosiarczanu sodu, skrobia i kwas solny; w menzurce 2 ml wody utlenionej. Po zmieszaniu nadtlenek wodoru powoli utlenia jodek do jodu (Harcourt–Esson: r = (k₁ + k₂[H⁺])·[H₂O₂][I⁻]), ale tiosiarczan natychmiast zamienia jod z powrotem w jodek. Roztwór jest bezbarwny, dopóki tiosiarczan się nie skończy — wtedy jod łączy się ze skrobią i w jednej chwili całość robi się granatowa (tu po ok. 35 s). Więcej tiosiarczanu albo mniej kwasu, nadtlenku lub ciepła — dłużej.', 'In the beaker potassium iodide, a little sodium thiosulfate, starch and hydrochloric acid; in the cylinder 2 ml of hydrogen peroxide. After mixing, the peroxide slowly oxidises iodide to iodine (Harcourt–Esson: r = (k₁ + k₂[H⁺])·[H₂O₂][I⁻]), but thiosulfate instantly turns the iodine back into iodide. The solution stays colourless until the thiosulfate runs out — then iodine binds to starch and the whole beaker turns navy blue at once (here after about 35 s). More thiosulfate, or less acid, peroxide or warmth — longer.'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)), c = addGlass('cylinder100', new THREE.Vector3(-0.25, TOP, 0.12)); b.mix.add('KI', 0.05); b.mix.add('Na2S2O3', 0.02); b.mix.add('starch', 0.002); b.mix.add('HCl', 0.02); c.mix.add('H2O2l', 0.002); select(b); return { b, c }; },
    steps: [[T('Wlej wodę utlenioną i zamieszaj', 'Pour in the peroxide and stir'), (o) => { pour(o.c, o.b, Infinity); stir(o.b, 2); }]] },
  extract: { name: 'Ekstrakcja jodu heksanem (rozdzielacz)', nameEn: 'Extracting iodine with hexane (separatory funnel)', text: ['W rozdzielaczu 100 ml wody jodowej (żółtobrunatnej) i 30 ml heksanu, który nie miesza się z wodą i pływa na wierzchu. Po wstrząśnięciu ciecze tworzą emulsję, a jod przechodzi do heksanu — współczynnik podziału K_D = 26, więc w heksanie zostaje ok. 89 % jodu: warstwa górna robi się fioletowa, dolna prawie bezbarwna. Po rozwarstwieniu kurkiem spuszcza się dolną (wodną) warstwę do zlewki.', '100 ml of iodine water (yellow-brown) and 30 ml of hexane, which does not mix with water and floats on top, in a separatory funnel. After shaking the liquids form an emulsion and iodine moves into the hexane — the partition coefficient K_D = 26, so about 89 % of the iodine ends up in the hexane: the top layer turns violet, the bottom one almost colourless. Once the layers separate, the bottom (aqueous) layer is drained through the stopcock into a beaker.'],
    setup() { const { v } = newSepStand(new THREE.Vector3(-0.2, TOP, 0.1)); v.mix.add('iodwater', 0.1); v.mix.add('hexane', 0.03); rigs.step(0); const p = rigs.heldPose(v) || v.pos; const b = addGlass('beaker250', new THREE.Vector3(p.x, TOP, p.z)); select(v); return { v, b }; },
    steps: [[T('Wstrząśnij rozdzielaczem', 'Shake the funnel'), (o) => shakeSep(o.v)], [T('Spuść dolną warstwę', 'Drain the bottom layer'), (o) => { o.v.burette.open = 1; o.v.drainAq = true; o.v.drainBot = !!o.v.mix.layers().bot; }]] },
  rainbow: { name: 'Tęcza wskaźnika uniwersalnego', nameEn: 'Universal indicator rainbow', text: ['Trzy zlewki: kwas solny, woda, wodorotlenek sodu. Wskaźnik uniwersalny przybiera barwę zależną od pH — czerwoną w kwasie, zieloną w obojętnym, fioletową w zasadzie. Potem możesz je ze sobą mieszać.', 'Three beakers: hydrochloric acid, water, sodium hydroxide. The universal indicator takes a colour that depends on the pH — red in acid, green when neutral, violet in base. Then you can mix them.'],
    setup() { const a = addGlass('beaker100', new THREE.Vector3(-0.3, TOP, 0.1)), w = addGlass('beaker100', new THREE.Vector3(-0.15, TOP, 0.1)), n = addGlass('beaker100', new THREE.Vector3(0.0, TOP, 0.1)); a.mix.add('HCl', 0.05); w.mix.add('water', 0.05); n.mix.add('NaOH', 0.05); select(w); return { a, w, n }; },
    steps: [[T('Wkrop wskaźnik do kwasu', 'Drop indicator into the acid'), (o) => addReagent(o.a, 'univ', 5)], [T('… do wody', '… into the water'), (o) => addReagent(o.w, 'univ', 5)], [T('… do zasady', '… into the base'), (o) => addReagent(o.n, 'univ', 5)]] },
};
let demoObj = null, demoDone = new Set();

/* ---------------- zapis stołu ---------------- */
// naczynia (rodzaj, miejsce, zawartość ze strefami i osadami, temperatura, korek, kurek biurety), statywy z uchwytami
// i tym, co trzymają, termometry, palnik — w przeglądarce; odtwarzane przy następnym otwarciu
const SAVE = KEY + '.bench';
function snapshot() {
  const G = glassOf(), ix = (v) => G.indexOf(v);
  return {
    v: G.map((v) => ({ gid: v.gid, pos: v.pos.toArray().map((x) => +x.toFixed(4)), onBurner: v.onBurner, T: +v.mix.T.toFixed(2), zones: v.mix.zones.map((z) => ({ V: z.V, n: z.n, s: z.s, sed: z.sed })), total: v.mix.total, orgs: v.mix.orgs.map((b) => ({ V: b.V, n: b.n })), cover: !!v.cover, mgN0: v.mix.mgN0, foamV: v.foamV,
      stopper: v.stopper ? { kind: v.stopper.kind, to: v.stopper.to ? ix(byId(v.stopper.to)) : -1, n: v.stopper.nHead } : null, open: v.burette ? v.burette.open : 0, cake: v.cake || null, onV: v.onV ? ix(byId(v.onV)) : -1, cond: v.cond ? { mode: v.cond.mode, to: v.cond.to ? ix(byId(v.cond.to)) : -1, water: v.cond.water } : null, head: v.head || null,
      metals: v.metals.map((p) => ({ sym: p.sym, m: p.m, mi: p.mi, T: +p.T.toFixed(2), liq: p.liq, nuc: p.nuc, ox: p.ox, x: p.x, z: p.z, form: p.form, am: p.am, tree: p.tree, treeK: p.treeK, coat: p.coat, coatCol: p.coatCol })), ash: v.ash, hgVap: v.hgVap || 0 })),
    st: rigs.stands.map((st) => ({ pos: st.pos.toArray(), yaw: st.yaw, atts: st.atts.map((a) => ({ kind: a.kind, h: a.h, yaw: a.yaw, holds: a.holds ? ix(byId(a.holds)) : -1 })) })),
    th: rigs.thermos.map((th) => ({ in: th.in ? ix(byId(th.in)) : -1, pos: th.pos.toArray(), T: th.T })),
    burner: burnerOn, demo: S.demo, stir: stirrers.map((m) => ({ pos: m.pos.toArray(), speed: m.speed, heat: m.heat })),
    racks: racks.map((r) => ({ pos: r.pos.toArray(), tubes: [...r.tubes].map(([i, vid]) => [i, ix(byId(vid))]) })),
  };
}
let saveT = 0;
function persist(force) { if (!force && (busy() || falling.busy)) return; try { localStorage.setItem(SAVE, JSON.stringify(snapshot())); } catch { /* bez zapisu */ } }
function restore() {
  let D = null; try { D = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch { D = null; }
  if (!D || !Array.isArray(D.v)) return false;
  const V = [];
  for (const q of D.v) {
    if (!GLASS[q.gid] || !Array.isArray(q.pos)) { V.push(null); continue; }
    const v = makeVessel(q.gid, { pos: new THREE.Vector3(...q.pos) }); V.push(v);
    v.mix.T = +q.T || 20; v.mix.zones = (q.zones || []).map((z) => ({ V: +z.V || 0, n: { ...z.n }, s: { ...z.s }, sed: { ...z.sed }, h: 1e-7, oh: 1e-7, pH: 7, a0: 0, a2: 0, hac: 0 })); if (!v.mix.zones.length) v.mix.empty();
    Object.assign(v.mix.total, q.total || {}); v.mix.mgN0 = q.mgN0 || 0; v.foamV = q.foamV || 0; v.onBurner = !!q.onBurner;
    if (v.burette) v.burette.open = +q.open || 0;
    if (q.cover) setCover(v, true);
    v.mix.orgs = [...(q.orgs || []), ...(q.org && q.org.V > 0 ? [q.org] : [])].map((b) => ({ V: +b.V, n: { ...b.n } })); if (v.mix.orgs.length) v.mix.normalize();
    v.metals = (q.metals || []).filter((p) => METALS[p.sym] && p.m > 0).map(restorePiece); v.ash = { ...(q.ash || {}) }; v.hgVap = +q.hgVap || 0;
  }
  D.v.forEach((q, i) => { const v = V[i]; if (!v) return; if (q.cake && v.cake) v.cake = { ...q.cake }; if (q.onV >= 0 && V[q.onV]) v.onV = V[q.onV].id; if (q.cond) { setCondenser(v, q.cond.mode, q.cond.to >= 0 && V[q.cond.to] ? V[q.cond.to].id : null); v.cond.water = q.cond.water !== false; } if (q.head) v.head = { ...q.head }; });
  D.v.forEach((q, i) => { const v = V[i]; if (v && q.stopper) { rigs.setStopper(v, q.stopper.kind, q.stopper.to >= 0 && V[q.stopper.to] ? V[q.stopper.to].id : null); if (q.stopper.n) v.stopper.nHead = q.stopper.n; } });
  for (const s0 of D.st || []) { const st = rigs.addStand(new THREE.Vector3(...s0.pos), s0.yaw || 0); for (const a0 of s0.atts || []) { const a = rigs.addAtt(st, a0.kind, { h: a0.h, yaw: a0.yaw }); if (a0.holds >= 0 && V[a0.holds]) rigs.hold(st, a, V[a0.holds]); } }
  for (const t0 of D.th || []) { const th = rigs.addThermo(new THREE.Vector3(...t0.pos)); th.T = t0.T || 20; if (t0.in >= 0 && V[t0.in]) rigs.insert(th, V[t0.in]); }
  for (const r0 of D.racks || []) { const r = addRack(new THREE.Vector3(...r0.pos)); for (const [i, k] of r0.tubes || []) if (V[k]) putInRack(V[k], r, i); }
  for (const m0 of D.stir || []) { const m = addStirrer(new THREE.Vector3(...m0.pos)); m.speed = +m0.speed || 0; m.heat = +m0.heat || 0; } stirUI();
  burnerOn = !!D.burner; burnerUI(); if (D.demo && DEMOS[D.demo]) { S.demo = D.demo; $('demo').value = D.demo; }
  demoObj = null; demoUI(); select(V.find(Boolean) || null);
  return true;
}
function clearBench() { clearCell(); elecUI(); for (const r of [...racks]) removeRack(r); for (const v of glassOf()) { rigs.setStopper(v, null); setCondenser(v, null); world.remove(v.group); vessels.splice(vessels.indexOf(v), 1); } rigs.clear(); for (const m of [...stirrers]) removeStirrer(m); selStand = null; standUI(); select(null); foam.clear(); steam.clear(); burnerOn = false; burnerUI(); }
function prepDemo(id) { if (busy()) return; clearBench(); const D = DEMOS[id]; if (!D) return; S.demo = id; $('demo').value = id; save(); demoObj = D.setup(); demoDone = new Set(); S.speed = 1; $('speed').value = '1'; demoUI(); setCam(CAMS[Object.keys(CAMS)[0]]); }
function demoUI() {
  const D = DEMOS[S.demo]; if (!D) { $('demoBox').replaceChildren(); return; }
  const kids = [el('h3', { className: 'chemH', textContent: T(D.name, D.nameEn) }), el('p', { className: 'note', textContent: T(D.text[0], D.text[1]) })];
  const st = el('div', { className: 'chemSteps' });
  D.steps.forEach(([t, fn], i) => { const b = el('button', { type: 'button', textContent: `${i + 1}. ${t}`, className: demoDone.has(i) ? 'done' : '' }); b.onclick = () => { if (!demoObj) prepDemo(S.demo); if (busy()) return status(T('Poczekaj, aż skończy się poprzednia czynność.', 'Wait until the previous action finishes.')); fn(demoObj); demoDone.add(i); demoUI(); }; st.append(b); });
  kids.push(st); $('demoBox').replaceChildren(...kids);
}
$('demo').replaceChildren(...Object.entries(DEMOS).map(([k, D]) => opt(k, T(D.name, D.nameEn)))); $('demo').value = DEMOS[S.demo] ? S.demo : 'elephant';
$('demo').onchange = () => { S.demo = $('demo').value; save(); demoObj = null; demoUI(); };
$('prep').onclick = () => prepDemo($('demo').value);
$('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = +$('speed').value; save(); };
$('clear').onclick = () => { if (!busy()) { clearBench(); demoObj = null; demoUI(); } };
// wyczyść wszystko: stół (jak wyżej), a do tego pełne butelki i słoiki, powietrze pracowni, ogień, rozprysk oleju,
// łuczywko, lampa UV i termowizja wyłączone, czas × 1 od zera, dygestorium i szafa jak na początku
function clearAll() {
  for (const v of vessels) v.anim = null;
  clearBench(); demoObj = null; demoUI();
  for (const v of shelfV) { if (v.reagent) refill(v); else if (v.metalJar) v.stockG = METALS[v.metalJar].stock; v.pos.copy(v.home); v.quat.identity(); }
  for (const f of fires.values()) { scene.remove(f.a, f.b, f.light); f.a.material.dispose(); f.b.material.dispose(); } fires.clear();
  oilSpray.life.fill(0); falling.clear && falling.clear(); for (const k in air.c) air.c[k] = 0;
  splState = 'cold'; splintUI && splintUI(); if (scope) scope.api.reset();
  setUV(0); if ($('thermo').value) { $('thermo').value = ''; $('thermo').onchange(); }
  S.speed = 1; $('speed').value = '1'; simT = 0;
  hoodFan = true; S.hoodFan = true; HOOD.setSash(0.45); S.sash = 0.45; S.cabOpen = false; hoodUI();
  save(); status(T('Pracownia wyczyszczona — wszystko jak na początku.', 'The lab is cleared — everything as at the start.'));
}
$('clearAll').onclick = () => clearAll();
// suwaki warunków: temperatura −50…100 °C, ciśnienie 0,05…10 atm (skala logarytmiczna)
const P_MIN = 0.05, P_MAX = 10, pOfX = (x) => P_MIN * (P_MAX / P_MIN) ** (x / 100), xOfP = (p) => 100 * Math.log(p / P_MIN) / Math.log(P_MAX / P_MIN);
function envUI() {
  $('envT').value = String(ENV.T); $('envTo').textContent = `${num(ENV.T, 0)} °C`;
  $('envP').value = String(xOfP(ENV.P)); $('envPo').textContent = `${num(ENV.P, ENV.P < 1 ? 2 : 1)} atm · ${T('woda wrze w', 'water boils at')} ${num(bubble(0, 0).T, 0)} °C`;
}
function setEnv(Tc, P) {
  if (Tc != null) ENV.T = Math.round(Math.max(-50, Math.min(100, Tc))); if (P != null) ENV.P = Math.max(P_MIN, Math.min(P_MAX, P));
  S.envT = ENV.T; S.envP = ENV.P; save();
  // zakorkowane butelki na półkach od dawna mają temperaturę pracowni; reszta (naczynia, termometry, płyty) dochodzi do niej sama
  for (const v of shelfV) if (v.reagent) { refill(v); v.calm = 1e9; }   // świeży zapas w temperaturze pracowni (bez kroku chemii)
  envUI();
}
$('envT').oninput = () => setEnv(+$('envT').value, null);
$('envP').oninput = () => setEnv(null, +pOfX(+$('envP').value).toPrecision(2));
envUI();

function select(v) {
  selected = v; ring.visible = !!v && !v.reagent && !v.heldBy && !v.burette; elemSel.dst = null; vesselUI(); elemUI();
}

/* ---------------- tablica pierwiastków ---------------- */
// 118 pierwiastków (AtomKit + właściwości chemiczne): barwa kafelka według wybranej właściwości, stan skupienia
// w zadanej temperaturze (z temperatur topnienia i wrzenia), szczegóły klikniętego pierwiastka i przewidywanie z reguł
const PT = { mode: 'cat', T: 20, Z: 11 };
const FLAME_OF = { Na: 'NaCl', K: 'KCl', Li: 'LiCl', Sr: 'SrCl2', Ca: 'CaCl2', Cu: 'CuCl2', Ba: 'BaCl2' };
const lerpCol = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t)))).join(',')})`;
const ramp = (t) => (t < 0.5 ? lerpCol([46, 94, 200], [235, 235, 225], t * 2) : lerpCol([235, 235, 225], [210, 60, 40], (t - 0.5) * 2));
function ptStyle(Z) {
  const e = props(Z), m = PT.mode, none = { fill: '#2a2d31', ink: '#7a7f86', border: null };
  if (m === 'cat') return { fill: CATS[e.cat] ? CATS[e.cat].color : '#888', ink: '#111', border: Z === PT.Z ? '#ffb648' : null };
  let s = none;
  if (m === 'phase') { const p = phaseAt(e, PT.T); s = p === 'solid' ? { fill: '#8fa3b8', ink: '#111' } : p === 'liquid' ? { fill: '#3d7fd6', ink: '#fff' } : p === 'gas' ? { fill: '#e8eef4', ink: '#333' } : none; }
  else if (m === 'en' && e.en != null) s = { fill: ramp((e.en - 0.7) / 3.3), ink: '#111' };
  else if (m === 'redox' && e.redox) s = { fill: ramp((e.redox.E + 3.1) / 4.6), ink: '#111' };
  else if (m === 'density' && e.density != null) s = { fill: ramp(Math.log10(Math.max(1e-4, e.density) / 1e-4) / Math.log10(22.6 / 1e-4)), ink: '#111' };
  else if (m === 'ie' && e.ie[0] != null) s = { fill: ramp((e.ie[0] - 370) / 2000), ink: '#111' };
  else if (m === 'color') s = e.color ? { fill: e.color, ink: '#111' } : e.phase === 'gas' ? { fill: '#f4f6f8', ink: '#555' } : none;
  return { ...s, border: Z === PT.Z ? '#ffb648' : null };
}
function ptUI() {
  const box = $('ptBox'); if (!box) return;
  const MODES = { cat: T('Kategoria', 'Category'), phase: T('Stan skupienia w temperaturze', 'State at temperature'), en: T('Elektroujemność', 'Electronegativity'), redox: T('Potencjał standardowy E°', 'Standard potential E°'), ie: T('Energia jonizacji', 'Ionisation energy'), density: T('Gęstość', 'Density'), color: T('Barwa substancji prostej', 'Colour of the element') };
  const ms = el('select', {}); ms.append(...Object.entries(MODES).map(([k, t]) => opt(k, t))); ms.value = PT.mode; ms.onchange = () => { PT.mode = ms.value; ptUI(); };
  const kids = [el('div', { className: 'chemRow' }, ms)];
  if (PT.mode === 'phase') {
    const ts = el('input', { type: 'range', min: -273, max: 4000, step: 1, value: PT.T }), to = el('output', { textContent: `${PT.T} °C` });
    ts.oninput = () => { PT.T = +ts.value; to.textContent = `${PT.T} °C`; draw(); }; kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: 'T' }), ts, to));
  }
  const cvs = el('canvas', { className: 'chemPT', width: 900, height: 520 }), legend = el('div', { className: 'chemLegend' });
  const LEG = { phase: [T('stały', 'solid'), T('ciekły', 'liquid'), T('gaz', 'gas')], en: ['0,7', '4,0'], redox: ['−3,1 V', '+1,5 V'], ie: ['370', '2370 kJ/mol'], density: ['0,1 g/l', '22,6 g/cm³'] }[PT.mode];
  if (LEG) legend.append(...LEG.map((t) => el('span', { textContent: t })));
  let tbl = null; const draw = () => { const g = cvs.getContext('2d'); g.clearRect(0, 0, cvs.width, cvs.height); tbl = drawPeriodicTable(g, { x: 2, y: 2, w: cvs.width - 4, h: cvs.height - 4, style: ptStyle, font: 'IBM Plex Mono, monospace' }); };
  cvs.onclick = (ev) => { const r = cvs.getBoundingClientRect(), Z = tbl && tbl.cellAt((ev.clientX - r.left) * cvs.width / r.width, (ev.clientY - r.top) * cvs.height / r.height); if (Z) { PT.Z = Z; ptUI(); } };
  kids.push(cvs, legend); draw();
  // szczegóły
  const e = props(PT.Z);
  const ph = phaseAt(e, PT.T), PHN = { solid: T('stały', 'solid'), liquid: T('ciekły', 'liquid'), gas: T('gaz', 'gas') };
  kids.push(el('h3', { className: 'chemH chemKeep', textContent: `${e.Z} · ${e.symbol} — ${T(e.namePl, e.name)}` }));
  const fl = FLAME_OF[e.symbol] && FLAME_SALTS[FLAME_OF[e.symbol]];
  kids.push(statRows([
    [T('Masa atomowa', 'Atomic mass'), `${num(e.mass, 4)} u`], [T('Konfiguracja', 'Configuration'), e.config || '—'], [T('Grupa / okres / blok', 'Group / period / block'), `${e.group || '—'} / ${e.period} / ${e.block}`],
    [T('Wygląd', 'Appearance'), T(e.look || e.lookEn || '—', e.lookEn || '—')],
    [T(`Stan w ${PT.T} °C`, `State at ${PT.T} °C`), ph ? PHN[ph] : '—'],
    [T('Topnienie / wrzenie', 'Melts / boils'), `${e.melt != null ? num(e.melt - 273.15, 1) : '—'} / ${e.boil != null ? num(e.boil - 273.15, 0) : '—'} °C`],
    [T('Gęstość', 'Density'), e.density != null ? `${num(e.density, e.density < 1 ? 4 : 3)} ${e.phase === 'gas' ? 'g/l' : 'g/cm³'}` : '—'],
    [T('Elektroujemność', 'Electronegativity'), e.en != null ? num(e.en, 2) : '—'], [T('Energia jonizacji I / II / III', 'Ionisation energy I / II / III'), e.ie.map((x) => (x == null ? '—' : num(x, 0))).join(' / ') + ' kJ/mol'],
    [T('Powinowactwo elektronowe', 'Electron affinity'), e.ea != null ? `${num(e.ea, 1)} kJ/mol` : '—'], [T('Promień atomowy', 'Atomic radius'), e.radius != null ? `${e.radius} pm` : '—'],
    [T('Ciepło molowe', 'Molar heat capacity'), e.cpMol != null ? `${num(e.cpMol, 1)} J/(mol·K)` : '—'], [T('Stopnie utlenienia', 'Oxidation states'), e.ox || '—'],
    [T('Para redoks', 'Redox couple'), e.redox ? `${e.redox.label}  E° = ${e.redox.E >= 0 ? '+' : '−'}${num(Math.abs(e.redox.E), 2)} V` : '—'],
    ...(fl ? [[T('Barwa płomienia', 'Flame colour'), el('b', {}, swatch(fl.col), document.createTextNode(`${fl.nm} nm`))]] : []),
    // luminescencja jonów pod UV (dane: fluorescence.js)
    ...(ION_FLUO[e.symbol] || []).map((f) => [T(`Pod UV: ${f.ion}`, `Under UV: ${f.ion}`), el('b', {}, ...(f.vis ? [swatch(wlRGB(f.nm))] : []), document.createTextNode(`${f.nm} nm — ${T(f.pl, f.en)}`))]),
  ]));
  // przewidywanie z reguł dla metali (para M^n+/M): z wodą przy pH 7 i z kwasem, względem wodoru
  if (e.redox && e.redox.n) {
    const E = e.redox.E, w = -0.414 - E, a = -E;
    kids.push(el('h3', { className: 'chemH', textContent: T('Z reguł (bez kinetyki)', 'From the rules (without kinetics)') }));
    kids.push(statRows([[T('Z wodą (pH 7)', 'With water (pH 7)'), w > 0 ? T(`może wypierać wodór (siła napędowa ${num(w, 2)} V; o szybkości decyduje kinetyka, warstewki tlenku i wodorotlenku)`, `can displace hydrogen (driving force ${num(w, 2)} V; the rate depends on kinetics and oxide or hydroxide films)`) : T('nie wypiera wodoru', 'does not displace hydrogen')],
      [T('Z kwasem (pH 0)', 'With acid (pH 0)'), a > 0 ? T(`wypiera wodór (${num(a, 2)} V)`, `displaces hydrogen (${num(a, 2)} V)`) : T('nie wypiera wodoru (szlachetniejszy od wodoru)', 'does not displace hydrogen (nobler than hydrogen)')]]));
  }
  if (METALS[e.symbol]) { const b = el('button', { type: 'button', textContent: T('Weź z półki (okno Pierwiastki)', 'Take from the shelf (Elements window)') }); b.onclick = () => { elemSel.sym = e.symbol; elemSel.src = ''; elemUI(); if (window.LabWindows) window.LabWindows.show('elements', true); }; kids.push(el('div', { className: 'btns' }, b)); }
  box.replaceChildren(...kids);
}

/* ---------------- okno Pierwiastki ---------------- */
const elemSel = { sym: 'Na', src: '', g: {} };
const GR = { Li: [0.02, 0.5, 0.01, 0.05], Na: [0.02, 2, 0.01, 0.1], K: [0.02, 1, 0.01, 0.08], Ca: [0.05, 2, 0.05, 0.2], Mg: [0.05, 2, 0.05, 0.2], Al: [0.05, 2, 0.05, 0.3], Zn: [0.1, 5, 0.1, 1], Fe: [0.1, 5, 0.1, 1], Cu: [0.1, 5, 0.1, 1], Ga: [0.2, 10, 0.1, 2], Hg: [0.5, 30, 0.5, 5] };
function elemUI() {
  const box = $('elemBox'); if (!box) return;
  const sym = elemSel.sym, D = METALS[sym], kids = [];
  const es = el('select', {}); es.append(...SHELF.map((k) => opt(k, `${k} — ${T(METALS[k].name, METALS[k].nameEn)}`))); es.value = sym; es.onchange = () => { elemSel.sym = es.value; elemSel.src = ''; elemUI(); };
  kids.push(el('div', { className: 'chemRow' }, es));
  kids.push(statRows([[T('Masa molowa', 'Molar mass'), `${num(D.M * 1000, 2)} g/mol`], [T('Gęstość', 'Density'), `${num(D.rhoS / 1000, 3)} g/cm³${D.rhoL ? ` (${T('ciecz', 'liquid')} ${num(D.rhoL / 1000, 3)})` : ''}`], [T('Topnienie / wrzenie', 'Melts / boils'), `${num(D.mp, 1)} / ${num(D.bp, 0)} °C`], ...(metalJar(sym) ? [[T('W słoiku', 'In the jar'), `${num(metalJar(sym).stockG, 1)} g`]] : [])]));
  const srcs = vessels.filter((v) => v.metals && v.metals.some((p) => p.sym === sym));
  const ss = el('select', {}); ss.append(opt('', T('z półki (słoik)', 'from the shelf (jar)')), ...srcs.map((v) => opt(v.id, `${T('z', 'from')} ${v.name} #${v.id}`))); ss.value = srcs.some((v) => String(v.id) === elemSel.src) ? elemSel.src : ''; ss.onchange = () => { elemSel.src = ss.value; elemUI(); };
  const dsts = glassOf().filter((v) => !v.burette && v.g.def.kind !== 'funnel' && String(v.id) !== ss.value);
  const ds = el('select', {}); ds.append(...dsts.map((v) => opt(v.id, `${T('do', 'into')} ${v.name} #${v.id}`))); const dk = dsts.find((v) => v.id === elemSel.dst) || (selected && dsts.includes(selected) ? selected : null); if (dk) ds.value = String(dk.id); ds.onchange = () => { elemSel.dst = +ds.value; };
  const [lo, hi, step, def] = GR[sym], am = el('input', { type: 'range', min: lo, max: hi, step, value: elemSel.g[sym] ?? def }), ao = el('output', { textContent: `${num(+am.value, step < 0.1 ? 2 : 1)} g` });
  am.oninput = () => { elemSel.g[sym] = +am.value; ao.textContent = `${num(+am.value, step < 0.1 ? 2 : 1)} g`; };
  const go = el('button', { type: 'button', textContent: D.alkali || sym === 'Ga' && !ss.value ? T('Przełóż pęsetą', 'Move with tweezers') : T('Przenieś (pęseta / pipeta)', 'Move (tweezers / pipette)') });
  go.onclick = () => { const src = ss.value ? byId(+ss.value) : metalJar(sym), dst = byId(+ds.value); if (!dst) return status(T('Dodaj naczynie (okno Sprzęt), np. probówkę.', 'Add a vessel (Equipment window), e.g. a test tube.')); moveMetal(src, dst, sym, +am.value); };
  kids.push(el('div', { className: 'chemRow' }, ss), el('div', { className: 'chemRow' }, ds), el('div', { className: 'chemRow' }, am, ao, go));
  const NOTE = {
    Li: ['Najlżejszy metal (0,53 g/cm³) — pływa nawet po oleju i etanolu. Z wodą reaguje spokojnie, nie topi się (topnieje w 180,5 °C); płomień karminowy.', 'The lightest metal (0.53 g/cm³) — floats even on oil and ethanol. Reacts calmly with water and does not melt (melts at 180.5 °C); crimson flame.'],
    Na: ['Na wodzie topi się od ciepła reakcji w srebrną kulkę i krąży pchany wodorem; duży kawałek albo przyciśnięty do ścianki może się zapalić (żółty płomień), za duży wybucha. W etanolu tonie i reaguje powoli.', 'On water the heat of reaction melts it into a silver ball that skates around pushed by hydrogen; a large piece, or one pinned to the wall, may ignite (yellow flame), a too large one explodes. In ethanol it sinks and reacts slowly.'],
    K: ['Najbardziej reaktywny z trzech: na wodzie od razu się zapala (fioletowy płomień), w etanolu reaguje wyraźnie. Na powietrzu matowieje w kilka sekund; topi się w 63,5 °C.', 'The most reactive of the three: on water it ignites at once (lilac flame), in ethanol it reacts clearly. In air it tarnishes within seconds; melts at 63.5 °C.'],
    Ga: ['Topi się w 29,8 °C (w dłoni); ciekły łatwo się przechładza i potrafi zostać ciekły w temperaturze pokojowej, dopóki nie zarodkuje (wtedy krzepnie i ogrzewa się do 29,8 °C). Przy krzepnięciu rozszerza się. Z wodą i etanolem nie reaguje.', 'Melts at 29.8 °C (in the hand); the liquid supercools easily and can stay liquid at room temperature until it nucleates (then it freezes and warms to 29.8 °C). Expands on freezing. Does not react with water or ethanol.'],
    Hg: ['Ciekła w temperaturze pokojowej, bardzo ciężka (13,5 g/cm³) — tonie pod wodą i etanolem, nie zwilża szkła (wypukły menisk). Nie reaguje z wodą ani etanolem. Paruje (opary trujące), tym szybciej, im cieplej; wrze w 356,7 °C. Pod wodą nie paruje.', 'Liquid at room temperature, very heavy (13.5 g/cm³) — sinks under water and ethanol, does not wet glass (convex meniscus). Does not react with water or ethanol. Evaporates (toxic vapour), faster when warmer; boils at 356.7 °C. It does not evaporate under water.'],
  };
  // przewidywanie z reguł: potencjał metalu względem wodoru (z nadnapięciem) i jonów w roztworze
  if (D.E !== null && D.ion) {
    const EH7 = -0.414, gW = EH7 - D.E - (D.eta || 0), gA = -D.E - (D.eta || 0), disp = OXIDANTS.filter((X) => X.ion !== D.ion && X.E > D.E + 0.02 && D.kd).map((X) => SP0[X.ion] ? SP0[X.ion].f : X.ion);
    const v = (x) => `${x >= 0 ? '+' : '−'}${num(Math.abs(x), 2)} V`;
    kids.push(el('h3', { className: 'chemH', textContent: T('Z reguł (E° i nadnapięcie wodoru)', 'From the rules (E° and hydrogen overpotential)') }));
    kids.push(statRows([[T('Para redoks', 'Redox couple'), `${nice(D.ion + '(aq)')}/${sym}  E° = ${v(D.E)}`],
      [T('Z wodą (pH 7)', 'With water (pH 7)'), gW > 0 ? (D.passive ? T('chroni go warstewka tlenku', 'protected by an oxide film') : D.film < 0.1 ? T('wypiera wodór, ale hamuje go warstewka wodorotlenku (szybciej na gorąco)', 'displaces hydrogen, slowed by a hydroxide film (faster when hot)') : T('wypiera wodór', 'displaces hydrogen')) : T('nie reaguje', 'no reaction')],
      [T('Z kwasem (1 mol/dm³)', 'With acid (1 mol/dm³)'), gA > 0 ? (D.passive ? T('wypiera wodór po rozpuszczeniu tlenku', 'displaces hydrogen once the oxide dissolves') : T('wypiera wodór', 'displaces hydrogen')) : T('nie reaguje (szlachetniejszy od wodoru)', 'no reaction (nobler than hydrogen)')],
      ...(disp.length ? [[T('Wypiera z roztworu', 'Displaces from solution'), disp.join(', ')]] : [])]));
  }
  if (NOTE[sym]) kids.push(el('p', { className: 'note', textContent: T(...NOTE[sym]) }));
  kids.push(el('p', { className: 'note', textContent: T('Grzanie: naczynie na trójnogu nad palnikiem, w łapie statywu nad płomieniem albo na płycie mieszadła. Wodę i etanol 96 % dolewa się z półki (okno Naczynie): z butelki albo kroplami z zakraplacza (0,05 ml na kroplę).', 'Heating: the vessel on the tripod over the burner, in a stand clamp over the flame or on the stirrer hotplate. Water and 96 % ethanol are added from the shelf (Vessel window): from a bottle or drop by drop from a dropper (0.05 ml a drop).') }));
  box.replaceChildren(...kids);
}

/* ---------------- lejek z sączkiem ---------------- */
// cząstki stałe zostają na bibule (placek), ciecz przecieka: wydatek rośnie z wysokością cieczy w lejku i maleje z grubością
// placka (galaretowate osady zatykają sączek mocniej)
function underTip(tip, self) { return vessels.find((o) => o !== self && !o.reagent && !o.burette && o.g.def.kind !== 'funnel' && Math.hypot(o.pos.x - tip.x, o.pos.z - tip.z) < o.g.rim.r * 0.95 && tip.y > o.pos.y && tip.y < o.pos.y + o.g.rim.y + 0.06); }
function stepFunnel(v, dt, cdt) {
  // lejek wstawiony w naczynie podąża za nim
  if (v.onV && !v.anim && !v.heldBy) { const o = byId(v.onV); if (o && !o.anim) { v.pos.copy(o.pos).add(new THREE.Vector3(0, o.g.rim.y - 0.04, 0)); v.quat.identity(); v.home.copy(v.pos); } else if (!o) v.onV = null; }
  // wolny lejek leży na blacie na boku
  v.lying = !v.onV && !v.heldBy && !v.anim; if (v.lying) { v.pos.y = TOP + 0.05; v.quat.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2 - 0.52); v.mix.empty(); }
  for (const z of v.mix.zones) for (const o of [z.s, z.sed]) for (const k in o) { if (k === 'Mg') continue; v.cake[k] = (v.cake[k] || 0) + o[k]; delete o[k]; }
  let res = 0, cv = 0; const col = [0, 0, 0];
  for (const k in v.cake) { const S = SOLIDS[k], vol = v.cake[k] * S.M / 1000 / S.rho / 0.35 * (S.gel ? 4 : 1); cv += vol; res += vol * 1e6 * (S.gel ? 0.9 : 0.25); for (let i = 0; i < 3; i++) col[i] += S.col[i] * vol; }
  const V = v.mix.V / 1000, Q = V > 1e-8 ? 6e-6 * Math.min(1.5, V / 60e-6 + 0.1) / (1 + res) : 0;
  const tip = new THREE.Vector3(0, 0, 0).applyQuaternion(v.quat).add(v.pos), dst = underTip(tip, v);
  if (Q > 0 && !v.anim) {
    const parcel = v.mix.take(Math.min(V, Q * cdt) * 1000); if (dst && parcel) { dst.mix.pourIn(parcel); dst.stir = Math.max(dst.stir, 0.1); }
    v.dripAcc = (v.dripAcc || 0) + Q * dt / 5e-8; const lk = v.mix.look(v.mix.main);
    while (v.dripAcc > 1) { v.dripAcc -= 1; if (Math.random() < 0.6) falling.add(tip.clone().add(new THREE.Vector3(0, -0.002, 0)), 0.0018, lk.T.map((x) => 0.5 + 0.5 * x), dst ? (dst.surfW ?? dst.pos.y + dst.g.y0) : TOP); }
  }
  v.filterQ = Q; v.filterTo = dst ? dst.id : null;
  // placek: stożek na dnie sączka, h = ∛(9V/π) dla stożka o połowie kąta 30°
  const h = cv > 1e-9 ? Math.min(0.07, Math.cbrt(9 * cv / Math.PI)) : 0;
  if (Math.abs(h - v.cakeH) > 0.0004) { v.cakeH = h; v.cakeMesh.visible = h > 0.0006; if (v.cakeMesh.visible) { const r = h * Math.tan(Math.PI / 6) * 0.96, pts = [new THREE.Vector2(1e-4, 0), new THREE.Vector2(r, h), new THREE.Vector2(r * 0.9, h + 0.0008), new THREE.Vector2(1e-4, h + 0.0012)]; v.cakeMesh.geometry.dispose(); v.cakeMesh.geometry = new THREE.LatheGeometry(pts, 40); } }
  if (cv > 0) v.cakeMesh.material.color.setRGB(...col.map((c) => c / cv));
}

/* ---------------- kolba z chłodnicą ---------------- */
// destylacja: para z wrzącej cieczy skrapla się w chłodnicy i skapuje do odbieralnika (czysta woda — sole i barwniki
// zostają w kolbie); chłodnica zwrotna: skropliny wracają do kolby; bez wody chłodzącej para uchodzi
function setCondenser(v, mode, to = null) {
  if (v.cond) { scene.remove(v.cond.obj.group); v.cond = null; }
  if (!mode) return;
  if (v.stopper) rigs.setStopper(v, null);
  if (v.cover) setCover(v, false);
  v.cond = { mode, to, water: true, obj: null, key: '' };
}
function condFrame(v) {
  const neck = new THREE.Vector3(0, v.g.rim.y, 0).applyQuaternion(v.quat).add(v.pos), dst = v.cond.to ? byId(v.cond.to) : null;
  const dir = dst ? new THREE.Vector3(dst.pos.x - neck.x, 0, dst.pos.z - neck.z) : new THREE.Vector3(1, 0, 0.3); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
  return { neck, dir: dir.normalize() };
}
function stepCondenser(v, dt, cdt) {
  const c = v.cond, f = condFrame(v), key = `${f.neck.toArray().map((x) => x.toFixed(3))}|${f.dir.x.toFixed(2)},${f.dir.z.toFixed(2)}|${c.mode}|${c.water}`;
  if (key !== c.key) { c.key = key; if (c.obj) scene.remove(c.obj.group); c.obj = buildDistill({ neck: f.neck, dir: f.dir, mode: c.mode, water: c.water }); scene.add(c.obj.group); }
  // cała odparowana masa: woda, etanol i lotne substancje rozpuszczone (HCl, NH₃, kwas octowy, jod)
  let vw = (v.ev && v.ev.vapW || 0) * cdt, ve = (v.ev && v.ev.vapE || 0) * cdt, vs = {}, vo = {};
  if (v.ev && v.ev.vapS) for (const k in v.ev.vapS) vs[k] = v.ev.vapS[k] * cdt;
  if (v.ev && v.ev.vapO) for (const k in v.ev.vapO) vo[k] = v.ev.vapO[k] * cdt;
  const vsKg = () => VOLATILE.reduce((a, X) => a + (vs[X.k] || 0) * X.M, 0) + Object.entries(vo).reduce((a, [k, n]) => a + n * ORG[k].M, 0);
  const orgParcel = () => { const n = {}; let V = 0; for (const k in vo) if (vo[k] > 0) { n[k] = vo[k]; V += vo[k] / ORG[k].molL; } return V > 0 ? [{ V, n }] : []; };
  let vap = (vw + ve * ETOH.M + vsKg()) / Math.max(1e-9, cdt);
  // kolumna frakcyjna: para przechodzi przez półki; orosienie wraca do kolby, z góry idzie para wzbogacona w etanol;
  // termometr w nasadce nagrzewa się parą (bez przepływu par stygnie)
  if (c.mode === 'column') {
    c.col = c.col || createColumn();
    const nIn = vw / 0.018015 + ve, r = c.col.step(cdt, { nW: vw / 0.018015, nE: ve }, 20), flow = (r.top.nW + r.top.nE) / Math.max(1e-9, cdt);
    // lotne substancje rozpuszczone idą przez kolumnę razem z parą: na górę w stosunku przepływu pary, reszta z orosieniem
    const fTop = nIn > 0 ? Math.min(1, (r.top.nW + r.top.nE) / nIn) : Object.keys(vo).length ? 1 : 0, back = {}, backO = {}; for (const k in vs) { back[k] = vs[k] * (1 - fTop); vs[k] *= fTop; } for (const k in vo) { backO[k] = vo[k] * (1 - fTop); vo[k] *= fTop; }
    const bO = Object.entries(backO).filter(([, n]) => n > 0), bOrg = bO.length ? [{ V: bO.reduce((a, [k, n]) => a + n / ORG[k].molL, 0), n: Object.fromEntries(bO) }] : [];
    if (r.reflux.nW + r.reflux.nE > 0 || Object.keys(back).length || bOrg.length) v.mix.pourIn({ V: r.reflux.nW * 0.018015 + r.reflux.nE / ETOH.molL, n: { ...(r.reflux.nE > 0 ? { EtOH: r.reflux.nE } : {}), ...back }, orgs: bOrg, s: {}, sed: {}, T: c.col.plates[0].T });
    c.Tth = c.Tth ?? ENV.T; c.Tth += ((r.Ttop != null && flow > 2e-5 ? r.Ttop : ENV.T) - c.Tth) * Math.min(1, cdt * (flow > 2e-5 ? 0.5 : 0.01));
    vw = r.top.nW * 0.018015; ve = r.top.nE; vap = (vw + ve * ETOH.M + vsKg()) / Math.max(1e-9, cdt);
    if (vw + ve > 0) { c.dE = (c.dE || 0) + ve; c.dW = (c.dW || 0) + vw / 0.018015; }
  }
  c.rate = vap;   // kg/s
  if (vap <= 0) return;
  const kg = vap * cdt, parcel = (T0) => ({ V: vw + ve / ETOH.molL, n: { ...(ve > 0 ? { EtOH: ve } : {}), ...vs }, orgs: orgParcel(), s: {}, sed: {}, T: T0 });   // destylat: woda, etanol, lotne substancje i ciecze organiczne z par
  // bez wody chłodzącej pary uchodzą z chłodnicy do powietrza pracowni
  if (!c.water) { steam.emit(c.obj.end, 0.004, 30 + vap * 3e5, dt); c.lost = (c.lost || 0) + kg; if (ve > 0) emit(v, 'EtOH', ve); for (const X of VOLATILE) if (vs[X.k]) emit(v, X.air, vs[X.k]); for (const k in vo) if (ORG[k].air) emit(v, ORG[k].air, vo[k]); return; }
  if (c.mode === 'reflux') { v.mix.pourIn(parcel(70)); return; }
  const dst = c.to ? byId(c.to) : null, E = c.obj.end, hit = dst && Math.hypot(dst.pos.x - E.x, dst.pos.z - E.z) < dst.g.rim.r && E.y > dst.pos.y + dst.g.y0;
  const pv = parcel(28).V + orgParcel().reduce((a, b) => a + b.V, 0); if (hit) dst.mix.pourIn(parcel(28)); else c.lost = (c.lost || 0) + pv;
  c.dist = (c.dist || 0) + (hit ? pv : 0);
  c.acc = (c.acc || 0) + kg / 5e-5; while (c.acc > 1) { c.acc -= 1; falling.add(E.clone(), 0.0019, [0.85, 0.92, 1], hit ? (dst.surfW ?? dst.pos.y + dst.g.y0) : TOP); }
}
// ustawia odbieralnik pod wylotem chłodnicy
function receiverUnder(v) { const c = v.cond, dst = c && c.to && byId(c.to); if (!dst || dst.anim || dst.heldBy) return; const f = condFrame(v); c.key = ''; stepCondenser(v, 0, 0); const E = c.obj.end; flight(dst, new THREE.Vector3(E.x, TOP, E.z), null, 1.0); }

/* ---------------- gaz nad cieczą i łuczywko ---------------- */
// skład gazu w naczyniu (ułamki objętości): wydzielany gaz wypiera powietrze, otwarte naczynie wymienia się z powietrzem
// (τ ≈ 20 s, w wąskiej szyjce dłużej), zamknięte — nie
// skraplanie pary wodnej (condense.js): ścianka nad cieczą, przykrycie (szkiełko, korek), zewnętrzne dno nad płomieniem
function stepWet(v, cdt, hw) {
  const c = v.wet || (v.wet = createCondense(ENV.T)), Vl = v.mix.Vtot / 1000, yl = Vl > 0 ? v.g.yAt(Vl) : 0, H = v.g.H, N = 8;
  let Aw = 0; for (let i = 0; i < N; i++) Aw += 2 * Math.PI * v.g.rAt(yl + (H - yl) * (i + 0.5) / N) * (H - yl) / N;
  const rr = v.g.rim.r, seal = v.stopper ? (v.stopper.kind === 'plug' ? 1 : 0.1) : v.cover ? 0.1 : 0;
  const cover = v.cover ? { A: Math.PI * rr * rr, kg: v.cover.userData.kg, cp: 840 } : v.stopper ? { A: Math.PI * rr * rr, kg: 0.01, cp: 1700 } : null;
  const tau = 20 * Math.max(1, (0.02 / Math.max(0.005, rr)) ** 2 * 0.5) / (1 + Math.max(0, v.mix.T - 40) / 60), rB = v.g.rAt(0.001) + v.g.def.t;
  const flue = hw > 0 && lit() ? { A: Math.PI * rB * rB, T: v.mix.T } : null;
  const r = stepCondense(c, { Tl: v.mix.T, Tair: ENV.T, As: Vl > 0 ? v.mix.area0 || 0 : 0, Vh: v.g.volMax - Vl, Aw, Hw: H - yl, per: 2 * Math.PI * v.g.rAt(Math.min(H, yl + 0.002)), t: v.g.def.t, tau, seal, cover, evap: { w: v.ev ? (v.ev.vapW || 0) / 0.018015 : 0, e: v.ev ? v.ev.vapE || 0 : 0 }, flue }, cdt);
  if (r.back.w > 0 || r.back.e > 0 || r.Q) { v.mix.addWater(r.back.w, (c.Tw + v.mix.T) / 2, r.Q); v.mix.addEthanol(r.back.e, (c.Tw + v.mix.T) / 2); v.mix.total.vaporW = Math.max(0, (v.mix.total.vaporW || 0) - r.back.w); v.mix.total.vaporE = Math.max(0, (v.mix.total.vaporE || 0) - r.back.e); }
  v.wetOutE = (v.wetOutE || 0) + r.out.e;   // etanol, który wyszedł do pracowni (powietrze)
  v.fog = { wall: fogOf(c.mW, Aw), bottom: fogOf(c.mO, Math.PI * rB * rB), y0: yl, rB };
  if (v.cover) { const fd = v.cover.userData.fog; fd.material.opacity = 0.8 * fogOf(c.mC, cover.A); fd.visible = fd.material.opacity > 0.015; }
}
// szkiełko zegarkowe na brzegu naczynia (przykrycie: para skrapla się na nim, płomień gaśnie)
function setCover(v, on) {
  if (v.cover) { v.g.group.remove(v.cover); v.cover = null; }
  if (!on || v.stopper || v.cond || v.g.def.kind === 'funnel' || v.burette) return;
  const w = watchGlass(2 * v.g.rim.r + 0.012), fd = new THREE.Mesh(new THREE.CircleGeometry(v.g.rim.r * 0.95, 32).rotateX(Math.PI / 2), fogMaterial());
  fd.position.y = -w.userData.sag * 0.3 - 0.0005; fd.renderOrder = 13; fd.visible = false; w.add(fd); w.userData.fog = fd;
  w.position.y = v.g.rim.y + 0.001 + w.userData.sag * 0.9; w.traverse((o) => { if (o.isMesh) o.userData.vid = v.id; });
  v.g.group.add(w); v.cover = w;
}
function stepHead(v, cdt) {
  const H = v.head || (v.head = { O2: 0.21, H2: 0, CO2: 0.0004 }), Vh = Math.max(2e-6, v.g.volMax - v.mix.Vtot / 1000 - v.foamV * 0.5), ev = v.ev;
  const Vm = gasVolume(1, Math.min(400, v.mix.T)), open = !v.stopper && !v.cond, out = (k, vol) => { if (open && vol > 0) emit(v, k, (H[k] || 0) * vol / Vm); };
  if (ev && ev.gasMol) { let dVt = 0; const dV = {}; for (const k of ['O2', 'H2', 'CO2', 'SO2', 'Cl2']) { dV[k] = gasVolume((ev.gasMol[k] || 0) * cdt, v.mix.T); dVt += dV[k]; }
    if (dVt > 0) { for (const k of ['CO2', 'SO2', 'Cl2']) out(k, dVt);   // wypierany gaz uchodzi z naczynia
      const f = dVt / (Vh + dVt); for (const k of ['O2', 'H2', 'CO2', 'SO2', 'Cl2']) H[k] = (H[k] || 0) * (1 - f) + (dV[k] / dVt) * f; } }
  // gorące naczynie wymienia gaz szybciej (unoszenie ciepłego powietrza z otworu)
  if (!v.stopper && !v.cond) { const tau = 20 * Math.max(1, (0.02 / Math.max(0.005, v.g.rim.r)) ** 2 * 0.5) / (1 + Math.max(0, v.mix.T - 40) / 60), k = Math.min(1, cdt / tau); for (const g of ['CO2', 'SO2', 'Cl2']) out(g, Vh * k); H.O2 += (0.21 - H.O2) * k; H.H2 += (0 - H.H2) * k; H.CO2 += (0.0004 - H.CO2) * k; H.SO2 = (H.SO2 || 0) * (1 - k); H.Cl2 = (H.Cl2 || 0) * (1 - k); }
}
const splint = makeSplint(), SPL_REST = new THREE.Vector3(0.78, TOP + 0.0018, 0.28);
splint.group.position.copy(SPL_REST); splint.group.rotation.set(0, 0.3, Math.PI / 2); scene.add(splint.group);
let splState = 'cold', splAnim = null, splBoost = 1;
function splintPath(points, then) {
  let i = 0, t = 0, from = splint.group.position.clone(), fq = splint.group.quaternion.clone();
  splAnim = (dt) => { const [to, q, dur] = points[i]; t += dt; const f = Math.min(1, t / dur), e = ease(f); splint.group.position.lerpVectors(from, to, e); splint.group.quaternion.slerpQuaternions(fq, q, e); if (f >= 1) { from = to.clone(); fq = q.clone(); i++; t = 0; if (i >= points.length) { splAnim = null; if (then) then(); } } };
}
const qHold = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 2.6)), qRest = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.3, Math.PI / 2));
function splintLight(then) {
  if (splAnim) return; if (!burnerOn) return status(T('Zapal najpierw palnik.', 'Light the burner first.'));
  const f = BURNER_POS.clone().add(new THREE.Vector3(-0.005, 0.19, 0));
  splintPath([[f.clone().add(new THREE.Vector3(-0.04, 0.12, 0)), qHold, 0.8], [f, qHold, 0.5]], () => { splState = 'burning'; splintPath([[f.clone().add(new THREE.Vector3(-0.08, 0.1, 0.05)), qHold, 0.6]], () => { splintUI(); if (then) then(); }); });
}
function splintBlow() { if (splState === 'burning') { splState = 'glowing'; status(T('Łuczywko się tli.', 'The splint is glowing.')); splintUI(); } }
function splintTest(v) {
  if (splAnim || !v) return; if (splState === 'cold') return status(T('Łuczywko trzeba zapalić (albo zapalić i zdmuchnąć, żeby się tliło).', 'Light the splint first (or light it and blow it out so it glows).'));
  if (v.stopper || v.cond) return status(T('Naczynie jest zamknięte.', 'The vessel is closed.'));
  if (v.cover) setCover(v, false);
  const mouth = new THREE.Vector3(0, v.g.rim.y, 0).add(v.pos), above = mouth.clone().add(new THREE.Vector3(-0.02, 0.1, 0)), inside = mouth.clone().add(new THREE.Vector3(-0.006, -0.012, 0));
  splintPath([[above, qHold, 0.9], [inside, qHold, 0.5]], () => {
    const H = v.head || { O2: 0.21, H2: 0, CO2: 0 }; let msg;
    if (splState === 'burning' && ignite(v, T('płonące łuczywko', 'the burning splint'))) msg = $('status').textContent;
    else if (H.H2 > 0.04 && splState === 'burning') { splint.pop(); H.H2 = 0; msg = T('Pyk! Wodór spala się z tlenem z powietrza (2 H₂ + O₂ → 2 H₂O).', 'Pop! Hydrogen burns with oxygen from the air (2 H₂ + O₂ → 2 H₂O).'); }
    else if (H.CO2 > 0.25) { splState = 'cold'; msg = T('Łuczywko zgasło — dwutlenek węgla nie podtrzymuje spalania.', 'The splint went out — carbon dioxide does not support burning.'); }
    else if (H.CO2 + (H.SO2 || 0) > 0.25) { splState = 'cold'; msg = T('Łuczywko zgasło — dwutlenek węgla i dwutlenek siarki nie podtrzymują spalania.', 'The splint went out — carbon dioxide and sulfur dioxide do not support burning.'); }
    else if (H.O2 > 0.4) { splState = 'burning'; splBoost = 1.8; msg = T(`Tlące się łuczywko rozbłysło — tlen (${Math.round(H.O2 * 100)} % w naczyniu)!`, `The glowing splint burst into flame — oxygen (${Math.round(H.O2 * 100)} % in the vessel)!`); }
    else msg = T(`Bez zmian — w naczyniu jest powietrze (O₂ ${Math.round(H.O2 * 100)} %, CO₂ ${Math.round(H.CO2 * 100)} %, H₂ ${Math.round(H.H2 * 100)} %).`, `No change — the vessel holds air (O₂ ${Math.round(H.O2 * 100)} %, CO₂ ${Math.round(H.CO2 * 100)} %, H₂ ${Math.round(H.H2 * 100)} %).`);
    status(msg); splintUI();
    splintPath([[inside, qHold, 1.4], [above, qHold, 0.5], [SPL_REST.clone().add(new THREE.Vector3(0, 0.12, 0)), qHold, 0.8]], () => { splBoost = 1; splintUI(); });
  });
}
function splintUI() {
  const box = $('splintBox'); if (!box) return;
  const st = { cold: T('zgaszone', 'out'), burning: T('płonie', 'burning'), glowing: T('tli się', 'glowing') }[splState];
  const l = el('button', { type: 'button', textContent: T('Zapal w płomieniu palnika', 'Light it in the burner flame') });
  const b = el('button', { type: 'button', textContent: T('Zdmuchnij — niech się tli', 'Blow it out — let it glow') }); b.onclick = splintBlow;
  const vs = el('select', {}); vs.append(...glassOf().filter((o) => !o.burette && o.g.def.kind !== 'funnel').map((o) => opt(o.id, `${o.name} #${o.id}`))); if (selected && !selected.reagent) vs.value = String(selected.id);
  const go = el('button', { type: 'button', textContent: T('Włóż do naczynia', 'Put into the vessel') }); go.onclick = () => splintTest(byId(+vs.value));
  l.onclick = () => splintLight();
  box.replaceChildren(statRows([[T('Łuczywko', 'Splint'), st]]), el('div', { className: 'btns' }, l, b), el('div', { className: 'chemRow' }, vs, go),
    el('p', { className: 'note', textContent: T('Tlące się łuczywko zapala się w tlenie. Płonące daje „pyknięcie” w wodorze zmieszanym z powietrzem, a gaśnie w dwutlenku węgla.', 'A glowing splint relights in oxygen. A burning one gives a “pop” in hydrogen mixed with air and goes out in carbon dioxide.') }));
}

/* ---------------- symulacja ---------------- */
const qInv = new THREE.Quaternion(), tmpV = new THREE.Vector3();
let simT = 0;
function simStep(dt) {
  const cdt = dt * S.speed;
  simT += cdt; lightBest = 0; stepThermostat();
  for (const v of vessels) {
    // butelka z odczynnikiem w spoczynku (zakorkowana na półce, chemia ustalona): bez kroku chemii i obrazu — 5 s po ruchu
    // albo uzupełnieniu liczy się normalnie; wcześniej każda z ~60 butelek liczyła się w każdej klatce
    if (v.reagent) { if (v.anim || v.heldBy) v.calm = 0; else if ((v.calm = (v.calm || 0) + dt) > 5) continue; }
    if (v.anim) v.anim.step(dt);
    else if (v.heldBy) { const p = rigs.heldPose(v); if (p) { v.pos.copy(p); v.quat.identity(); v.home.copy(p); } }
    v.group.position.copy(v.pos); v.group.quaternion.copy(v.quat); v.group.updateMatrixWorld(true);
    if (v.reagent) { v.surfW = undefined; }
    // chemia
    const V = v.mix.Vtot, y = V > 0 ? v.g.yAt(V / 1000) : 0; v.mix.area0 = Math.PI * v.g.rAt(Math.max(0.001, y)) ** 2;
    if (v.stirT > 0) { v.stirT -= dt; v.stir = 1; } else v.stir = Math.max(0, v.stir - dt * 0.5);
    const ms = onStirrer(v); let hw = heatFor(v);
    if (ms) { v.stir = Math.max(v.stir, ms.speed); hw += Math.max(0, ms.T - v.mix.T) * 1.1; if (v.bar) { v.bar.visible = true; v.barA += Math.min(ms.speed * STIRRER.rpmMax / 60, 11.7) * Math.PI * 2 * dt; v.bar.rotation.y = v.barA; } }
    else if (v.bar) v.bar.visible = false;
    v.vortex = ms && v.mix.V > 0 ? 0.014 * ms.speed * ms.speed * (v.g.rAt(0.01) / 0.035) : 0;
    if (!v.reagent || v.mix.Vtot > 0) v.ev = v.mix.step(cdt, { heatW: hw, stir: v.stir });
    // gradient temperatury w cieczy grzanej od dołu (palnik, płyta): przy dnie warstwa przyścienna gorętsza o q/(A·h)
    // — h ≈ 800 W/(m²·K) w konwekcji swobodnej, do ok. 4800 przy mieszaniu (szacunki rzędu wielkości); dno nie
    // przegrzewa się ponad wrzenie o więcej niż ok. 8 °C (wrzenie pęcherzykowe — pęcherzyki przy dnie zapadają się
    // w chłodniejszej cieczy, zanim cała zawrze); u góry zbiera się ciepła ciecz z prądów konwekcyjnych (do ok. 4 °C).
    // Mieszanie wyrównuje temperaturę; po zgaszeniu gradient zanika w kilka sekund. Średnia = temperatura cieczy.
    if (!v.reagent) {
      const g = v.grad || (v.grad = { b: 0, t: 0, tb: 100, tT: 0 });
      if ((g.tT -= cdt) <= 0 && v.mix.V > 1e-7) { g.tT = 0.5; const sv = v.mix.solvent(); g.tb = bubble(sv.xe, sv.xs).T; }
      const A = Math.PI * Math.max(0.005, v.g.rAt(0.001)) ** 2, st = Math.min(1, v.stir), on = hw > 0 && v.mix.V > 1e-7;
      const dB = on ? Math.min(v.mix.T + hw / (A * (800 + 4000 * st)), g.tb + 8) - v.mix.T : 0, dT = on ? Math.min(4, hw / 150) * (1 - st) : 0, k = Math.min(1, cdt / (2 + 6 * (1 - st)));
      g.b += (Math.max(0, dB) - g.b) * k; g.t += (dT - g.t) * k;
    }
    if (v.metals && (v.metals.length || Object.keys(v.ash).length)) stepVesselMetals(v, cdt, dt); else if (v.metals) v.bubbleAt = null;
    // gazy z elektrod (elektroliza, ogniwo): do gazu nad cieczą i do bąbli przy elektrodach
    if (v.extGasMol && v.ev) { let s = 0; for (const k in v.extGasMol) { const r = v.extGasMol[k] / Math.max(1e-6, cdt); v.ev.gasMol[k] = (v.ev.gasMol[k] || 0) + r; s += r; v.mix.total[k] = (v.mix.total[k] || 0) + v.extGasMol[k]; } v.ev.gas += s; v.ev.metalGas = (v.ev.metalGas || 0) + s; v.bubbleAt = (v.bubbleAt || []).concat(v.elecBub || []); v.extGasMol = null; }
    if (v.stopper && v.ev) rigs.stopperGas(v, v.ev, cdt, dt);
    if (v.burette) { rigs.stepBurette(v, dt, buretteJet); if (v.until && rigs.buretteReading(v) >= v.until) { v.burette.open = 0; v.until = null; } if (v.drainAq && (v.drainBot ? !v.mix.layers().bot : v.mix.V < 2e-6)) { v.burette.open = 0; v.drainAq = false; status(T('Dolna warstwa spuszczona — kurek zamknięty.', 'Bottom layer drained — stopcock closed.')); } }
    if (v.cake) stepFunnel(v, dt, cdt);
    if (v.cond) stepCondenser(v, dt, cdt);
    if (v.cork) v.cork.visible = !v.heldBy && !v.anim && Math.abs(v.pos.y - TOP) < 0.002;
    if (!v.reagent) stepHead(v, cdt);
    if (!v.reagent && !v.cond && !v.burette && v.g.def.kind !== 'funnel') stepWet(v, cdt, hw);
    // gaz → piana albo bąble
    const ev = v.ev || { gasMol: {}, gas: 0, vapor: 0 }, T0 = v.mix.T, gasV = gasVolume(ev.gas || 0, T0), vapV = (ev.vapor || 0) / 18.015e-3 * gasVolume(1, 100) * 0.02;
    const n = v.mix.totals().n, surf = V > 0 ? ((n.surf || 0) + (n['Ole-'] || 0)) / V : 0, foamy = surf > 3e-4;   // detergent albo mydło (oleinian)
    const gen = (gasV + vapV * (foamy ? 1 : 0)) * (foamy ? 1.1 : 0.04), tau = foamy ? 140 : 1.5;
    v.foamV += gen * cdt - v.foamV * Math.min(1, cdt / tau);
    const free = Math.max(0, v.g.volMax - V / 1000);
    if (v.burst) { if (foamy) v.foamV += v.burst * 1.1; v.burst = 0; }
    let over = 0; if (v.foamV > free) { over = v.stopper ? 0 : (v.foamV - free) / Math.max(1e-3, dt); v.foamV = free; }
    const lk = v.mix.look(v.mix.main), fcol = lk.T.map((x, i) => (0.35 + 0.65 * Math.max(1e-9, x) ** 0.06) * (lk.turb > 0.2 ? 0.5 + 0.5 * lk.tcol[i] : 1));   // piana: cienkie błonki cieczy — barwa łagodniejsza niż w głębi
    const mouth = v.g.spout.clone().setX(0).add(new THREE.Vector3(0, 0.004, 0)).applyQuaternion(v.quat).add(v.pos);
    foam.emit(v.id, mouth, Math.min(v.g.rim.r * 0.95, 0.03), over, fcol, dt);
    // obraz cieczy
    qInv.copy(v.quat).invert(); const upL = tmpV.copy(UP).applyQuaternion(qInv).normalize();
    const fr = v.mix.fresh, look = { A: lk, B: fr ? v.mix.look(fr) : null, frac: fr ? fr.V / Math.max(1e-9, V) : 0, age: v.mix.mixAge };
    const rep = v.mix.totals(), solids = Object.keys({ ...rep.s, ...rep.sed }).map((k) => { const s = SOLIDS[k]; return { k, susp: rep.s[k] || 0, sedVol: (rep.sed[k] || 0) * s.M / 1000 / s.rho, g: ((rep.s[k] || 0) + (rep.sed[k] || 0)) * s.M, sedG: (rep.sed[k] || 0) * s.M, col: s.col, gel: s.gel, glitter: s.glitter, settle: s.settle, metal: s.metal, heap: s.heap, foam: s.foam }; });
    const mV = v.metals && V > 0 ? metalBottomVol(v) : 0, mg = ev.metalGas ? gasVolume(ev.metalGas, T0) : 0;
    let fvV = 0; for (const so of solids) if (so.foam) fvV += so.sedVol / 0.3;   // ciecz wsiąka w porowaty węgiel
    const vr = v.vis.update(dt, { ice: v.mix.iceV, fog: v.fog, org: v.mix.lookOrg(), V: Math.max(0, V / 1000 + mV - fvV), bubbleAt: v.bubbleAt, bubbleAtFrac: gasV > 0 ? mg / gasV : 0, up: upL, look, solids, gasRate: gasV + (v.extGas || 0), boil: ev.boil, hot: v.grad ? Math.max(0, Math.min(2, (T0 + v.grad.b - (v.grad.tb - 15)) / 15)) : T0 > 85 ? (T0 - 85) / 15 : 0,   /* pęcherzyki przy gorącym dnie — także przed zawrzeniem całej cieczy */ foamV: v.foamV, foamCol: fcol, stir: v.stir, vortex: v.vortex, bubbleSrc: ev.gasMol && ev.gasMol.H2 > 0 ? 'ribbon' : null });
    v.extGas = 0;
    // sztywna piana (porowaty węgiel z cukru): objętość ponad pojemność naczynia rośnie słupem z otworu
    { let fv = 0; for (const so of solids) if (so.foam) fv += so.sedVol / 0.3; const over = fv - v.g.volMax,   /* kwas wsiąka w pory */ Qc = Math.max(0, over - (v.foamOut || 0)) / Math.max(1e-3, dt);
      if (Qc > 0) { const fc = solids.filter((so) => so.foam), cc = fc.length ? fc[0].col : [0.05, 0.05, 0.05]; foam.emit(v.id + ':s', mouth, Math.min(v.g.rim.r * 0.92, 0.04), Qc, cc, dt, { stiff: 1 }); v.foamOut = (v.foamOut || 0) + Qc * dt; }
      else foam.emit(v.id + ':s', mouth, 0.01, 0, [0, 0, 0], dt, { stiff: 1 }); }
    if (v.mvis) metalsVis(v, dt, V > 0 ? vr.d : 0);
    // wysokość lustra w świecie (do przelewania i strug)
    if (V > 0) { const p = upL.clone().multiplyScalar(vr.d).add(new THREE.Vector3(0, v.g.y0, 0)).applyQuaternion(v.quat).add(v.pos); v.surfW = p.y; } else v.surfW = undefined;
    // para nad gorącą cieczą
    if (V > 0 && T0 > 60 && !v.reagent && !v.cond && !v.stopper && !v.cover) steam.emit(mouth, v.g.rim.r * 0.7, (T0 - 60) / 40 * 18 + (ev.boil ? 50 : 0) + (ev.vapor || 0) * 2e5, dt);
    // bagietka
    if (v.useSpat && v.stirT > 0) { const a = simT * 4, r = v.g.rAt(0.01) * 0.45; spat.position.set(v.pos.x + Math.sin(a) * r, v.pos.y + v.g.y0 + 0.004, v.pos.z + Math.cos(a) * r); spat.rotation.set(Math.cos(a) * 0.15, a, -Math.sin(a) * 0.15); if (v.stirT - dt <= 0) { v.useSpat = false; spat.position.copy(SPAT_REST); spat.rotation.set(0, 0.4, Math.PI / 2); } }
    if (v.rod) { v.rod.visible = v.stirT > 0 && !v.useSpat; if (v.rod.visible) { const a = simT * 5, r = v.g.rAt(0.01) * 0.5; v.rod.position.set(Math.sin(a) * r, v.g.y0 + 0.125 - 0.002, Math.cos(a) * r); v.rod.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); } }
    // historia do wykresu
    if (!v.reagent && V > 0 && (!v.hist.length || simT - v.hist[v.hist.length - 1].t > Math.max(0.25, cdt))) { v.hist.push({ t: simT, T: v.mix.T, pH: v.mix.pH() }); if (v.hist.length > 240) v.hist.shift(); }
  }
  metalLight.intensity = lightBest > 0 ? Math.min(0.035, lightBest) * (0.85 + 0.15 * Math.sin(simT * 31)) : 0;
  stepElectro(cdt, dt);
  // pary rozpuszczalników z otwartych naczyń (bez chłodnicy) do powietrza; spaliny z płonących cieczy
  for (const v of vessels) if (!v.reagent && v.ev && !v.cond && !v.stopper) { if (v.wet && v.wetOutE != null) { if (v.wetOutE > 0) emit(v, 'EtOH', v.wetOutE); v.wetOutE = 0; } else if (v.ev.vapE) emit(v, 'EtOH', v.ev.vapE * cdt); for (const k in v.ev.vapO) if (ORG[k].air) emit(v, ORG[k].air, v.ev.vapO[k] * cdt); if (v.ev.vapS) for (const X of VOLATILE) if (v.ev.vapS[X.k]) emit(v, X.air, v.ev.vapS[X.k] * cdt); }
  stepAir(cdt, dt);
  for (const v of vessels) { stepFire(v, cdt, dt); if (v.ev && v.ev.eject) { ejectOil(v, v.ev.eject); v.ev.eject = null; } }
  stepSpatter(dt);
  rigs.step(dt);
  for (const m of stirrers) m.T = m.obj.set(cdt, m.speed, m.heat, ENV.T);
  if (spatAnim) spatAnim(dt);
  if (toolAnim) toolAnim(dt);
  if (splAnim) splAnim(dt);
  splint.group.updateMatrixWorld(true); splint.upright(); splint.update(dt, splState, splBoost);
  // pierścień nad palnikiem żarzy się jak siatka trójnogu
  for (const st of rigs.stands) for (const a of st.atts) if (a.obj.group.userData.ceramic) { const f = rigs.attFrame(st, a); a.obj.group.userData.ceramic.material.emissiveIntensity = Math.hypot(f.grip.x - BURNER_POS.x, f.grip.z - BURNER_POS.z) < 0.05 && f.grip.y - FLAME_Y < 0.12 ? burner.glow() ** 2 * 1.4 : 0; }
  // palnik i próba płomieniowa
  flameTest = Math.max(0, flameTest - dt);
  const covered = vessels.some((v) => v.onBurner);
  burner.update(dt, { gas: lit() ? S.gas : 0, air: S.air, salt: flameSalt && flameSalt.col, saltK: Math.min(1, flameTest * 1.5) * (flameTest > 0 ? 1 : 0), covered });
  loop.visible = flameTest > 0; if (loop.visible) { const k = Math.min(1, (5 - flameTest) * 2, flameTest * 2); loop.position.set(BURNER_POS.x + 0.004 - 0.12 * (1 - k), TOP + 0.175, BURNER_POS.z); }
  bench.lever.rotation.y = burnerOn ? -Math.PI / 2 : 0;
  // efekty
  { const r = sparks.update(dt, flameGas, TOP, (p) => p.y > TRIPOD.y - 0.002 && Math.hypot(p.x - TRIPOD.x, p.z - TRIPOD.z) < 0.055); S.sparks = r; }
  foam.update(dt, TOP, vessels.filter((v) => !v.reagent).map((v) => ({ c: v.pos, r: radiusOf(v), h: v.g.rim.y })).concat([{ c: BURNER_POS, r: 0.09, h: burner.tripodTop }]));
  steam.update(dt, stage.size().h);
  falling.update(dt);
  tickLiquids(dt);
  ring.visible = !!selected && !selected.reagent && !selected.heldBy && !selected.burette && !selected.anim;
  if (selected && ring.visible) { ring.position.set(selected.pos.x, selected.pos.y + 0.0015, selected.pos.z); ring.scale.setScalar(radiusOf(selected) + 0.012); }
}

/* ---------------- płonąca ciecz ---------------- */
// Ciecz zapala się, gdy przy jej powierzchni stężenie par paliwa osiąga dolną granicę wybuchowości (etanol 3,3 %, heksan
// 1,1 % obj.) i jest źródło ognia: płonące łuczywko w naczyniu, płonący metal w cieczy albo płomień palnika, do którego
// sięga obłok par (promień, przy którym para wypływająca z naczynia rozcieńcza się w powietrzu do granicy wybuchowości:
// r = √(Q / (π·u·LFL)), ruch powietrza u ≈ 0,2 m/s). Płomień pali pary z szybkością pożaru powierzchniowego; gaśnie,
// gdy par jest za mało (rozcieńczenie wodą, wypalenie) albo brakuje tlenu (korek). Wysokość płomienia — wzór
// Heskestada L = 0,235·Q^0,4 − 1,02·D (Q w kW).
const fires = new Map();
function fireVis(v) {
  let f = fires.get(v.id); if (f) return f;
  const mat = (o) => new THREE.SpriteMaterial({ map: flameTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o });
  f = { a: new THREE.Sprite(mat(0.9)), b: new THREE.Sprite(mat(0.7)), light: new THREE.PointLight(0xffa040, 0, 1.2, 2) };
  for (const s of [f.a, f.b]) { s.renderOrder = 17; s.userData.doctorOk = 'clash'; s.userData.T = 1200; scene.add(s); } scene.add(f.light); fires.set(v.id, f); return f;
}
function ignite(v, src) {
  if (v.fire || v.reagent || v.stopper || v.cover) return false;
  const fv = v.mix.fuelVapour(); if (fv.x < fv.lfl) return false;
  v.fire = { t: 0, kW: 0 }; const k = Object.keys(fv.f)[0], F = FUELS[k];
  status(T(`Pary (${F.name}, ${num(fv.x * 100, 1)} % przy powierzchni — powyżej granicy wybuchowości ${num(F.lfl * 100, 1)} %) zapaliły się od: ${src}.`, `The vapour (${F.nameEn}, ${num(fv.x * 100, 1)} % at the surface — above the lower flammability limit ${num(F.lfl * 100, 1)} %) caught fire from: ${src}.`));
  return true;
}
function stepFire(v, cdt, dt) {
  // źródła ognia: płonący metal w cieczy, samozapłon (ciecz gorętsza od temperatury samozapłonu), palnik (obłok par
  // sięga płomienia)
  if (!v.fire && !v.reagent && v.mix.Vtot > 1e-6) {
    const fvA = v.mix.fuelVapour(), ait = Object.keys(fvA.f).map((k) => FUELS[k].ait).filter((t) => t != null);
    if (v.metals && v.metals.some((p) => p.burn)) ignite(v, T('płonący metal', 'burning metal'));
    else if (ait.length && v.mix.T >= Math.min(...ait)) ignite(v, T(`samozapłon (${num(v.mix.T, 0)} °C — powyżej temperatury samozapłonu ${Math.min(...ait)} °C)`, `autoignition (${num(v.mix.T, 0)} °C — above the autoignition temperature ${Math.min(...ait)} °C)`));
    else if (lit() && v.ev) {
      let nF = v.ev.vapE || 0; for (const k in v.ev.vapO || {}) if (ORG[k].fuel) nF += v.ev.vapO[k];
      const Qv = nF * gasVolume(1, v.mix.T), fv = v.mix.fuelVapour();
      if (Qv > 0 && fv.x >= fv.lfl) {
        const r = Math.sqrt(Qv / (Math.PI * 0.2 * fv.lfl)), mouth = new THREE.Vector3(0, v.g.rim.y, 0).applyQuaternion(v.quat).add(v.pos);
        const lum = Math.max(0, 1 - S.air / 0.35), H = 0.06 + S.gas * 0.06 + lum * 0.07, fy = Math.max(TOP + 0.1365, Math.min(TOP + 0.1365 + H, mouth.y));
        if (mouth.distanceTo(new THREE.Vector3(BURNER_POS.x, fy, BURNER_POS.z)) < r) ignite(v, T('płomień palnika', 'the burner flame'));
      }
    }
  }
  const f = fires.get(v.id);
  if (!v.fire) { if (f) { f.a.visible = f.b.visible = false; f.light.intensity = 0; } return; }
  const V = v.mix.Vtot / 1000, y = V > 0 ? v.g.yAt(V) : 0, D = 2 * v.g.rAt(Math.max(0.001, y));
  const H = v.head || { O2: 0.21 }, closed = !!v.stopper || !!v.cover, r = closed || H.O2 < 0.12 ? null : v.mix.burn(cdt, D);
  if (!r) { v.fire = null; status(closed ? T('Korek odciął dopływ powietrza — płomień zgasł.', 'The stopper cut off the air — the flame went out.') : T('Płomień zgasł — za mało par palnych nad cieczą.', 'The flame went out — too little flammable vapour above the liquid.')); if (f) { f.a.visible = f.b.visible = false; f.light.intensity = 0; } return; }
  v.fire.t += cdt; v.fire.kW = r.kW; v.fire.fuel = r.fuel;
  v.mix.total.CO2 += r.co2;   // spaliny uchodzą z naczynia
  if (v.cond || v.stopper) { const Vh = Math.max(2e-6, v.g.volMax - V), nAir = Vh / gasVolume(1, v.mix.T); H.O2 = Math.max(0, H.O2 - r.o2 / nAir); }
  const g = fireVis(v), F = FUELS[r.fuel], Lh = Math.max(0.02, Math.min(0.5, 0.235 * Math.max(0.001, r.kW) ** 0.4 - 1.02 * D)), t = simT;
  const surf = new THREE.Vector3(0, v.g.y0 + y, 0).applyQuaternion(v.quat).add(v.pos), fl = 1 + 0.12 * Math.sin(t * 19 + v.id) + 0.08 * Math.sin(t * 31);
  // płomień alkoholu: blady, niebieski, prawie niewidoczny w świetle dnia; heksan — żółty, świecący (sadza)
  const eth = r.fuel === 'EtOH';
  g.a.visible = g.b.visible = true; g.a.material.color.setRGB(...F.flame.map((c) => c * (eth ? 0.45 : 2.2)));
  g.a.scale.set(D * 0.95, Lh * 1.3 * fl, 1); g.a.position.copy(surf).add(new THREE.Vector3(0, Lh * 0.55 * fl, 0));
  g.b.material.color.setRGB(...(eth ? [0.12, 0.2, 0.7] : [1.2, 0.9, 0.5])); g.b.scale.set(D * 0.55, Lh * 0.55, 1); g.b.position.copy(surf).add(new THREE.Vector3(0, Lh * 0.3, 0));
  g.light.position.copy(surf).add(new THREE.Vector3(0, Lh * 0.5, 0)); g.light.color.setRGB(...F.flame); g.light.intensity = (eth ? 0.03 : 0.8) * Math.min(3, r.kW) * fl;
}

/* ---------------- wyrzut cieczy (woda pod gorącą warstwą organiczną) ---------------- */
// Ciecz wyrzucona z naczynia (chem.js: piana z pary i oleju nie mieści się w naczyniu) leci kroplami po rzutach
// (g = 9,81 m/s²; prędkość wylotu 1,5–6 m/s, rośnie z ilością wyrzuconej cieczy — szacunek obrazu); gorący olej powyżej temperatury zapłonu
// zapala się w powietrzu od płomienia (palnik, płonące naczynie) — kula ognia: chmura kropel spala się w ok. 1 s
const oilSpray = { n: 400, pos: new Float32Array(1200), vel: new Float32Array(1200), life: new Float32Array(400), i: 0 };
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(oilSpray.pos, 3)); oilSpray.pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8c770, size: 0.004, transparent: true, opacity: 0.9, depthWrite: false })); oilSpray.pts.frustumCulled = false; oilSpray.pts.userData.doctorOk = 'clash'; scene.add(oilSpray.pts); oilSpray.pts.visible = false; for (let i = 0; i < 400; i++) oilSpray.pos[i * 3 + 1] = -10; }
const balls = [];
function ejectOil(v, out) {
  const mouth = new THREE.Vector3(0, v.g.rim.y, 0).applyQuaternion(v.quat).add(v.pos), r = v.g.rim.r, vel = Math.min(6, 1.5 + out.V * 60);
  const nd = Math.min(160, 20 + Math.round(out.V * 4000));
  for (let k = 0; k < nd; k++) { const i = oilSpray.i = (oilSpray.i + 1) % oilSpray.n, a = Math.random() * 6.283, sp = vel * (0.4 + Math.random() * 0.6); oilSpray.pos.set([mouth.x + Math.cos(a) * r * Math.random(), mouth.y, mouth.z + Math.sin(a) * r * Math.random()], i * 3); oilSpray.vel.set([Math.cos(a) * sp * 0.35, sp, Math.sin(a) * sp * 0.35], i * 3); oilSpray.life[i] = 1.5 + Math.random(); }
  oilSpray.pts.visible = true;
  let fuel = null; for (const k in out.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (F && (F.fp == null || out.T >= F.fp)) fuel = F; }
  const flame = lit() || v.fire || vessels.some((o) => o.fire);
  if (fuel && flame) { const kg = Object.entries(out.n).reduce((a, [k, n]) => a + n * ORG[k].M, 0); for (const k in out.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (F) emit(v, 'CO2', out.n[k] * F.co2); } balls.push({ p: mouth.clone().add(new THREE.Vector3(0, 0.15, 0)), t: 0, kg, vis: fireVis({ id: 'ball' + (balls.length % 3) }) });
    status(T(`Woda pod gorącym olejem zamieniła się w parę i wyrzuciła ${num(out.V * 1000, 0)} ml oleju — krople zapaliły się w powietrzu (kula ognia). Płonącego oleju nie gasi się wodą.`, `Water under the hot oil flashed to steam and threw out ${num(out.V * 1000, 0)} ml of oil — the droplets caught fire in the air (fireball). Never put water on burning oil.`)); }
  else if (out.V > 5e-4) status(T(`Woda pod gorącą warstwą (${num(out.T, 0)} °C) zamieniła się w parę — wyrzuciła ${num(out.V * 1000, 0)} ml cieczy z naczynia.`, `Water under the hot layer (${num(out.T, 0)} °C) flashed to steam — it threw ${num(out.V * 1000, 0)} ml of liquid out of the vessel.`));
}
function stepSpatter(dt) {
  if (oilSpray.pts.visible) { let any = false; for (let i = 0; i < oilSpray.n; i++) { if (oilSpray.life[i] <= 0) continue; any = true; oilSpray.life[i] -= dt; oilSpray.vel[i * 3 + 1] -= 9.81 * dt; for (let a = 0; a < 3; a++) oilSpray.pos[i * 3 + a] += oilSpray.vel[i * 3 + a] * dt; if (oilSpray.pos[i * 3 + 1] < TOP) { oilSpray.pos[i * 3 + 1] = TOP + 0.001; oilSpray.vel.fill(0, i * 3, i * 3 + 3); } if (oilSpray.life[i] <= 0) oilSpray.pos[i * 3 + 1] = -10; } oilSpray.pts.geometry.attributes.position.needsUpdate = true; if (!any) oilSpray.pts.visible = false; }
  for (let j = balls.length - 1; j >= 0; j--) { const b = balls[j]; b.t += dt; const k = b.t / 1.2, s = Math.min(1.2, 0.35 + Math.cbrt(b.kg) * 2.2) * (0.6 + k);
    b.vis.a.visible = b.vis.b.visible = k < 1; b.vis.a.material.color.setRGB(2.2, 1.2, 0.45); b.vis.a.scale.set(s, s * 1.3, 1); b.vis.a.position.copy(b.p).add(new THREE.Vector3(0, b.t * 0.3, 0)); b.vis.b.scale.set(s * 0.6, s * 0.7, 1); b.vis.b.position.copy(b.vis.a.position); b.vis.a.material.opacity = 0.9 * (1 - k);
    b.vis.light.position.copy(b.vis.a.position); b.vis.light.intensity = 6 * (1 - k);
    if (k >= 1) { b.vis.a.visible = b.vis.b.visible = false; b.vis.light.intensity = 0; balls.splice(j, 1); } }
}

/* ---------------- elektrochemia ---------------- */
// ogniwo (dwa naczynia, klucz elektrolityczny, multimetr, przełącznik obwodu z opornikiem 10 Ω) albo elektroliza
// (zasilacz, dwie elektrody w jednym naczyniu); jedno stanowisko naraz
let cell = null;
const ecfg = { mode: 'galvanic', a: null, b: null, ka: 'Zn', kb: 'Cu', v: null, kc: 'C', kn: 'C', U: 6, closed: false };
const elecRoot = new THREE.Group(); scene.add(elecRoot);
function elecTake(o) { elecRoot.add(o); return o; }
function buildCell() {
  clearCell(); const E = (kind, vid) => ({ kind, vid, mass: electrodeMass0(kind), mass0: electrodeMass0(kind), area: 0.001, deposit: {}, obj: makeElectrode(kind, kind === 'C' ? null : METALS[kind].col) });
  if (ecfg.mode === 'galvanic') {
    const va = byId(ecfg.a), vb = byId(ecfg.b); if (!va || !vb || va === vb) return status(T('Wybierz dwa różne naczynia.', 'Choose two different vessels.'));
    cell = { mode: 'galvanic', a: E(ecfg.ka, va.id), b: E(ecfg.kb, vb.id), R: ecfg.closed ? 10 : Infinity, Q: 0, dev: makeMeter(), wires: [], key: '' };
  } else {
    const v = byId(ecfg.v); if (!v) return status(T('Wybierz naczynie.', 'Choose a vessel.'));
    cell = { mode: 'electrolysis', cat: E(ecfg.kc, v.id), an: E(ecfg.kn, v.id), U: ecfg.U, Q: 0, dev: makeSupply(), wires: [], key: '' };
  }
  for (const el of cellEls()) elecTake(el.obj.group); elecTake(cell.dev.group); cell.gas0 = {}; elecUI();
}
function clearCell() { if (!cell) return; elecRoot.clear(); cell = null; }
const cellEls = () => (!cell ? [] : cell.mode === 'galvanic' ? [cell.a, cell.b] : [cell.cat, cell.an]);
// położenie elektrody w naczyniu (lokalnie, x — w poprzek), pole zanurzone, punkt zacisku w świecie
function elPlace(el, v, dx) {
  const r = v.g.rAt(0.02), x = dx * r, d = v.surfW !== undefined ? v.surfW - (v.pos.y + v.g.y0) : 0;
  el.obj.group.position.set(v.pos.x + x, v.pos.y + v.g.y0 + 0.003, v.pos.z); el.local = { x, y0: 0.003, depth: Math.max(0, Math.min(el.obj.height, d - 0.003)) };
  el.area = Math.max(1e-6, el.local.depth * (el.kind === 'C' ? Math.PI * 0.006 : 0.024));
  return el.obj.group.position.clone().add(el.obj.clip);
}
function stepElectro(cdt, dt) {
  if (!cell) return;
  const els = cellEls(), vs = els.map((e) => byId(e.vid)); if (vs.some((v) => !v)) { clearCell(); elecUI(); return; }
  const tips = cell.mode === 'galvanic' ? [elPlace(cell.a, vs[0], -0.3), elPlace(cell.b, vs[1], -0.3)] : [elPlace(cell.cat, vs[0], -0.5), elPlace(cell.an, vs[0], 0.5)];
  // urządzenie przed naczyniami, przewody, klucz elektrolityczny
  // urządzenie z boku, za naczyniami (nie zasłania widoku)
  const xR = Math.max(...vs.map((v) => v.pos.x + radiusOf(v))), zC = vs.reduce((s, v) => s + v.pos.z, 0) / vs.length, devPos = new THREE.Vector3(xR + (cell.mode === 'galvanic' ? 0.08 : 0.1), TOP, zC - 0.05);
  const key = `${tips.map((p) => p.toArray().map((x) => x.toFixed(3)).join(',')).join('|')}|${devPos.x.toFixed(3)}|${vs.map((v) => (v.surfW || 0).toFixed(3)).join(',')}`;
  if (key !== cell.key) {
    cell.key = key; cell.dev.group.position.copy(devPos); for (const w of cell.wires) { elecRoot.remove(w); w.geometry.dispose(); } cell.wires = [];
    const P = (p) => p.clone().add(devPos), sock = [cell.dev.minus, cell.dev.plus];
    tips.forEach((t, i) => cell.wires.push(elecTake(makeWire([t, P(sock[i])], i ? 0xc0201a : 0x1a1a1a, TOP))));
    if (cell.mode === 'galvanic') { const ends = vs.map((v) => v.pos.clone().add(new THREE.Vector3(0.3 * v.g.rAt(0.02), v.g.rim.y, 0))); cell.wires.push(elecTake(makeBridge(ends[0], ends[1], Math.min(vs[0].g.rim.y, vs[1].g.rim.y) * 0.7))); }
  }
  cell.R = cell.mode === 'galvanic' ? (ecfg.closed ? 10 : Infinity) : cell.R; if (cell.mode !== 'galvanic') cell.U = ecfg.U;
  const o = stepCell(cell, cdt, { vessel: (id) => byId(id) }); cell.last = o;
  // produkty gazowe do naczyń (bąble przy elektrodzie, gaz nad cieczą)
  for (const v of vs) v.elecBub = [];
  for (const [el, mol] of o.bub) {
    const v = byId(el.vid); if (!v) continue; const g = el === (o.cath && o.cath.el) ? o.cath.r.gas : o.anode.r.gas;
    (v.extGasMol = v.extGasMol || {})[g] = (v.extGasMol[g] || 0) + mol;
    if (el.local && el.local.depth > 0.002) v.elecBub.push({ x: el.local.x, y: el.local.y0 + el.local.depth * 0.5, z: 0, r: el.local.depth * 0.5, w: mol });
  }
  // wygląd: nalot osadzonego metalu, ubytek anody
  for (const el of els) {
    const dep = Object.entries(el.deposit || {}).sort((a, b) => b[1] - a[1])[0], k = dep ? Math.min(1, dep[1] / (el.area * 0.004 + 1e-9)) : 0;
    if (el.kind !== 'C' || dep) { const base = el.kind === 'C' ? [0.06, 0.06, 0.065] : METALS[el.kind].col, dc = dep && SUBST[dep[0] + '(s)'] ? SUBST[dep[0] + '(s)'].col : base; el.obj.setColor(base.map((x, i) => x + (dc[i] - x) * k), 0.3 + 0.5 * k, 1 - 0.4 * k); }
    if (el.kind !== 'C') el.obj.body.scale.z = Math.max(0.3, el.mass / el.mass0);
  }
  cell.dev.setText(...(cell.mode === 'galvanic' ? [o.U.toFixed(3), 'V'] : [cell.U.toFixed(1), o.I.toFixed(2)]));
}
function elecUI() {
  const box = $('elecBox'); if (!box) return;
  const kids = [], VS = glassOf().filter((v) => !v.burette && v.g.def.kind !== 'funnel');
  const ms = el('select', {}); ms.append(opt('galvanic', T('Ogniwo galwaniczne (dwa naczynia, klucz elektrolityczny)', 'Galvanic cell (two vessels, salt bridge)')), opt('electrolysis', T('Elektroliza (zasilacz, jedno naczynie)', 'Electrolysis (power supply, one vessel)'))); ms.value = ecfg.mode; ms.onchange = () => { ecfg.mode = ms.value; elecUI(); };
  kids.push(el('div', { className: 'chemRow' }, ms));
  const vsel = (key) => { const s = el('select', {}); s.append(opt('', T('— naczynie —', '— vessel —')), ...VS.map((v) => opt(v.id, `${v.name} #${v.id}`))); s.value = ecfg[key] ? String(ecfg[key]) : ''; s.onchange = () => { ecfg[key] = s.value ? +s.value : null; }; return s; };
  const esel = (key) => { const s = el('select', {}); s.append(...ELECTRODES.map((k) => opt(k, k === 'C' ? T('grafit', 'graphite') : `${k} — ${T(METALS[k].name, METALS[k].nameEn)}`))); s.value = ecfg[key]; s.onchange = () => { ecfg[key] = s.value; }; return s; };
  if (ecfg.mode === 'galvanic') {
    kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: 'A' }), vsel('a'), esel('ka')), el('div', { className: 'chemRow' }, el('span', { textContent: 'B' }), vsel('b'), esel('kb')));
    const cb = el('button', { type: 'button', textContent: ecfg.closed ? T('Otwórz obwód (sam woltomierz)', 'Open the circuit (voltmeter only)') : T('Zamknij obwód przez opornik 10 Ω', 'Close the circuit through a 10 Ω resistor') }); cb.onclick = () => { ecfg.closed = !ecfg.closed; elecUI(); };
    kids.push(el('div', { className: 'btns' }, cb));
  } else {
    kids.push(el('div', { className: 'chemRow' }, vsel('v')), el('div', { className: 'chemRow' }, el('span', { textContent: T('Katoda (−)', 'Cathode (−)') }), esel('kc')), el('div', { className: 'chemRow' }, el('span', { textContent: T('Anoda (+)', 'Anode (+)') }), esel('kn')));
    const us = el('input', { type: 'range', min: 0, max: 12, step: 0.1, value: ecfg.U }), uo = el('output', { textContent: `${num(ecfg.U, 1)} V` }); us.oninput = () => { ecfg.U = +us.value; uo.textContent = `${num(ecfg.U, 1)} V`; };
    kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Napięcie', 'Voltage') }), us, uo));
  }
  const bb = el('button', { type: 'button', textContent: cell ? T('Złóż od nowa', 'Rebuild') : T('Złóż stanowisko', 'Set up') }); bb.onclick = () => buildCell();
  const rb = el('button', { type: 'button', textContent: T('Rozbierz', 'Take apart') }); rb.onclick = () => { clearCell(); elecUI(); };
  kids.push(el('div', { className: 'btns' }, bb, ...(cell ? [rb] : [])));
  kids.push(el('div', { id: 'elecStats' })); box.replaceChildren(...kids); elecStats();
}
function elecStats() {
  const box = $('elecStats'); if (!box) return; if (!cell || !cell.last) { box.replaceChildren(el('p', { className: 'note', textContent: T('Do naczyń nalej roztwory (np. ZnSO₄ i CuSO₄ do ogniwa Daniella, Na₂SO₄, NaCl albo CuSO₄ do elektrolizy), wybierz elektrody i złóż stanowisko.', 'Pour solutions into the vessels (e.g. ZnSO₄ and CuSO₄ for a Daniell cell, Na₂SO₄, NaCl or CuSO₄ for electrolysis), choose the electrodes and set up.') })); return; }
  const depM = (el) => Object.entries(el.deposit || {}).reduce((s, [k, n]) => s + n * (METALS[k] ? METALS[k].M : k === 'Ag' ? 0.10787 : 0.2072), 0);
  const o = cell.last, g = (el) => { const m = el.mass + depM(el), d = m - el.mass0; return `${num(m * 1000, 4)} g (${d >= 0 ? '+' : '−'}${num(Math.abs(d) * 1e6, 1)} mg)`; };
  const rows = cell.mode === 'galvanic' ? [[T('SEM (bez prądu)', 'EMF (no current)'), `${num(o.emf, 3)} V`], [T('Woltomierz', 'Voltmeter'), `${num(o.U, 3)} V`], [T('Prąd', 'Current'), `${num(o.I * 1000, 2)} mA`]] : [[T('Napięcie rozkładu', 'Decomposition voltage'), `${num(o.emf, 2)} V`], [T('Prąd', 'Current'), `${num(o.I, 3)} A`]];
  rows.push([T('Ładunek', 'Charge'), `${num(cell.Q, 1)} C`]);
  if (o.cath && o.cath.r) rows.push([T('Katoda (redukcja)', 'Cathode (reduction)'), o.cath.r.label]);
  if (o.anode && o.anode.r) rows.push([T('Anoda (utlenianie)', 'Anode (oxidation)'), o.anode.r.label]);
  for (const e of cellEls()) rows.push([`${T('Elektroda', 'Electrode')} ${e.kind === 'C' ? T('grafit', 'graphite') : e.kind}`, g(e)]);
  box.replaceChildren(statRows(rows), el('p', { className: 'note', textContent: T('Potencjały z tablicy pierwiastków i równania Nernsta, nadnapięcia wydzielania wodoru, tlenu i chloru, prąd z przewodnictwa roztworu, ilości z prawa Faradaya. Gazy wydzielają się bąblami przy elektrodach.', 'Potentials from the periodic table and the Nernst equation, overpotentials for hydrogen, oxygen and chlorine, current from the solution conductivity, amounts from Faraday’s law. Gases bubble out at the electrodes.') }));
}

/* ---------------- kamera termowizyjna ---------------- */
// temperatura obiektu: kawałki metalu i płomienie (userData.T), naczynia (ścianka ≈ zawartość), mieszadło (płyta),
// termometr, palnik (płomień, trójnóg z siatką — z żarzenia), łuczywko, para; reszta — temperatura pokoju, niebo zimne
function tempOf(o) {
  if (o.userData.gpuShape) return null;   // bąble liczone w shaderze — z płaskim materiałem kamery straciłyby kształt
  if (o === steam.points) return null;   // para — w tej kamerze pomijana (cząstki bez kształtu w podczerwieni)
  if (o === foam.mesh) { let t = 25; for (const v of vessels) if (!v.reagent && (v.foamV > 1e-6 || v.foamOut)) t = Math.max(t, v.mix.T); return t; }   // piana ma temperaturę naczynia, z którego wyszła
  if (o === falling.mesh) return 25;
  if (o.geometry && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius > 40) return -30;
  for (let x = o; x; x = x.parent) {
    if (x.userData.T != null) return x.userData.T;
    if (x.userData.vid != null) { const v = byId(x.userData.vid); if (v) { if (v.reagent) return ENV.T; const g = v.grad; if (!g || (g.b < 0.3 && g.t < 0.3) || v.mix.V < 1e-7) return v.mix.T;
      // gradient: dno T + b, środek T − (b + t)/4 (średnia się zgadza w przybliżeniu), wierzch T + t; wysokość w świecie
      const y0 = v.pos.y + v.g.y0, y1 = y0 + (v.g.yAt(v.mix.Vtot / 1000) || 0.01); return { T: v.mix.T, grad: [v.mix.T + g.b, v.mix.T - (g.b + g.t) / 4, v.mix.T + g.t], y0, y1 }; } }
    if (x.userData.stirId) { const m = stirrers.find((q) => q.id === x.userData.stirId); return m ? m.T : ENV.T; }
    if (x.userData.thermoId) { const th = rigs.thermos.find((q) => q.id === x.userData.thermoId); return th ? th.T : ENV.T; }
    if (x === burner.flame) return lit() ? 1400 : null;
    if (x === burner.group) { const m = o.material; return m && m.emissive && (m.emissive.r + m.emissive.g) > 0.1 ? ENV.T + burner.glow() * 700 : ENV.T + burner.glow() * 120; }   // siatka z ceramicznym środkiem żarzy się, trójnóg i rura nagrzewają się słabiej
    if (x === splint.group) return splState === 'burning' ? 700 : splState === 'glowing' ? 450 : ENV.T;
  }
  return ENV.T;
}
const thermal = createThermal(scene, tempOf);
$('thermoBar').style.background = THERMAL_CSS;
$('thermo').onchange = () => { const v = $('thermo').value; if (!v) { thermal.set(false); $('thermoLegend').hidden = true; return; } const r = v.split(',').map(Number); thermal.set(true, r); $('thermoMin').textContent = `${r[0]} °C`; $('thermoMax').textContent = `${r[1]} °C`; $('thermoLegend').hidden = false; };

/* ---------------- lampa UV ---------------- */
// pracownia w ciemności (światło dzienne, oprawy, dygestorium, niebo — wyłączone; płomienie świecą dalej), latarka
// w ręce przy kamerze świeci w stronę kursora; snop nierównomierny (tekstura jak z odbłyśnika diody); ciecze świecą
// z danych fluorescencji (fluo.js) tam, gdzie pada snop — UV-A przechodzi przez szkło, UV-C tylko przez otwór
const uv = { lam: 0, spot: null, cam: new THREE.PerspectiveCamera(30, 1, 0.02, 8), saved: null, ndc: new THREE.Vector2(0, -0.2), cookie: null, tB: 0 };
function uvCookie() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N);
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const blobs = Array.from({ length: 9 }, () => ({ x: (rnd() - 0.5) * 0.9, y: (rnd() - 0.5) * 0.9, r: 0.08 + rnd() * 0.18, k: (rnd() - 0.5) * 0.35 }));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = Math.hypot(x, y);
    // gorący środek, pierścień odbłyśnika, łagodny brzeg i słabe koncentryczne prążki, do tego plamy nierówności
    let v = 0.55 * Math.exp(-((r / 0.28) ** 2)) + 0.38 * Math.exp(-(((r - 0.62) / 0.12) ** 2)) + 0.22 * Math.max(0, 1 - r) + 0.05 * Math.cos(r * 38);
    for (const b of blobs) v *= 1 + b.k * Math.exp(-(((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r)));
    v *= 1 - Math.min(1, Math.max(0, (r - 0.82) / 0.18)) ** 1.5;
    const o = (j * N + i) * 4, q = Math.max(0, Math.min(255, v * 255)); img.data[o] = img.data[o + 1] = img.data[o + 2] = q; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
function setUV(lam) {
  lam = UV_LAMPS[lam] ? +lam : 0; if (lam === uv.lam) return; const was = uv.lam; uv.lam = lam; $('uvLamp').value = String(lam);
  if (!uv.cookie) uv.cookie = uvCookie();
  if (lam && !was) {
    // zgaszenie pracowni (zapamiętane do przywrócenia)
    const L = []; scene.traverse((o) => { if ((o.isSpotLight || o.isDirectionalLight || o.isHemisphereLight) && o !== uv.spot) L.push([o, o.intensity]); });
    uv.saved = { L, env: scene.environmentIntensity, bg: scene.background, fog: scene.fog ? scene.fog.color.clone() : null, sky: stage.sky.visible, sunShadow: stage.sun.castShadow };
    for (const [o] of L) o.intensity = o.isHemisphereLight ? 0.015 : 0;
    scene.environmentIntensity = 0.012; scene.background = new THREE.Color(0x020304); stage.sky.visible = false; stage.sun.castShadow = false; if (scene.fog) scene.fog.color.set(0x020304);
    if (!uv.spot) {
      uv.spot = new THREE.SpotLight(0xffffff, 1, 0, 0.3, 0.25, 2); uv.spot.map = uv.cookie; uv.spot.castShadow = true; uv.spot.shadow.mapSize.set(1024, 1024);
      uv.spot.shadow.camera.near = 0.03; uv.spot.shadow.camera.far = 6; uv.spot.shadow.bias = -0.0004; scene.add(uv.spot, uv.spot.target);
      // nowe światło z cieniem zmienia shadery wszystkich materiałów — kompilacja z kartą ładowania zamiast klatkowania
      if (window.LabLoad) window.LabLoad.run(T('Lampa UV…', 'UV lamp…'), async (step) => { await step(T('Kompilacja shaderów', 'Compiling shaders'), 0.5); await stage.renderer.compileAsync(scene, camera); });
    }
    uv.spot.visible = true;
  } else if (!lam && was) {
    const sv = uv.saved; if (sv) { for (const [o, i] of sv.L) o.intensity = i; scene.environmentIntensity = sv.env; scene.background = sv.bg; stage.sky.visible = sv.sky; stage.sun.castShadow = sv.sunShadow; if (sv.fog) scene.fog.color.copy(sv.fog); }
    uv.spot.visible = false; UVU.uvOn.value = 0; for (const v of vessels) v.vis.glow(null, null, null), v.uvF = null;
  }
  if (lam) { const P = UV_LAMPS[lam]; uv.spot.color.setRGB(...P.col); uv.spot.intensity = P.I; uv.tB = 0; }
}
const uvRay = new THREE.Raycaster(), uvTmp = new THREE.Vector3();
function stepUV(dt) {
  if (!uv.lam) return;
  // latarka w prawej ręce (przy kamerze), snop w stronę kursora: na blat albo w głąb na odległość kamery od celu
  uvRay.setFromCamera(uv.ndc, camera); const o = uvRay.ray.origin, d = uvRay.ray.direction;
  const t = d.y < -0.02 ? (TOP - o.y) / d.y : Infinity, tgt = o.clone().addScaledVector(d, t > 0 && t < 4 ? t : orbit.dist);
  const hand = new THREE.Vector3(0.12, -0.1, -0.05).applyQuaternion(camera.quaternion).add(camera.position);
  uv.spot.position.copy(hand); uv.spot.target.position.copy(tgt); uv.spot.target.updateMatrixWorld();
  uv.cam.fov = THREE.MathUtils.RAD2DEG * 2 * uv.spot.angle; uv.cam.position.copy(hand); uv.cam.up.set(0, 1, 0); uv.cam.lookAt(tgt); uv.cam.updateProjectionMatrix(); uv.cam.updateMatrixWorld();
  UVU.uvSpotM.value.multiplyMatrices(uv.cam.projectionMatrix, uv.cam.matrixWorldInverse); UVU.uvCookie.value = uv.cookie; UVU.uvOn.value = 1;
  // jasność fluorescencji z chemii — co 0,3 s (zmienia się powoli); natężenie ze odległości i drogi przez szkło — co klatkę
  const P = UV_LAMPS[uv.lam], fresh = (uv.tB -= dt) <= 0; if (fresh) uv.tB = 0.3;
  for (const v of vessels) {
    if (fresh || !v.uvF) v.uvF = fluoOf(v.mix, uv.lam);
    const F = v.uvF; if (!F.aq && !F.top && !F.bot) { v.vis.glow(null, null, null); continue; }
    uvTmp.copy(v.pos).y += 0.03; const dist = uvTmp.distanceTo(hand), dir = uvTmp.sub(hand).normalize();
    let E = (0.5 / Math.max(0.15, dist)) ** 2 * P.glass;
    if (uv.lam === 254) { const open = !v.reagent && !v.stopper && !v.cover && !v.cond && !v.metalJar; if (open) E = Math.max(E, (0.5 / Math.max(0.15, dist)) ** 2 * Math.max(0, -dir.y)); }
    const k = E * 3, c = (f) => (f ? f.rgb.map((x) => x * k) : null);
    v.vis.glow(c(F.aq), c(F.top), c(F.bot));
  }
}
if (cv) cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); uv.ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); });
$('uvLamp').onchange = () => setUV(+$('uvLamp').value);

/* ---------------- cienie tylko po zmianie ---------------- */
// mapy cieni liczą się na nowo tylko wtedy, gdy coś rzucającego cień się poruszyło, pojawiło, zmieniło kształt albo
// gdy ruszyło się światło z cieniem (latarka UV); podpis sceny po każdej klatce — różnica: cienie w następnej klatce
stage.renderer.shadowMap.autoUpdate = false; stage.renderer.shadowMap.needsUpdate = true;
const shadow = { list: [], t: 0, sig: NaN, n: 0 };
function shadowWatch(dt) {
  if ((shadow.t -= dt) <= 0) { shadow.t = 0.25; shadow.list = []; scene.traverse((o) => { if (o.castShadow && (o.isMesh || o.isLight)) shadow.list.push(o); }); }
  let s = 0, i = 1;
  for (const o of shadow.list) {
    let vis = o.visible, p = o; for (; vis && p.parent; p = p.parent) vis = p.parent.visible; vis = vis && p === scene;
    const m = o.matrixWorld.elements; let k = m[12] * 1.31 + m[13] * 1.77 + m[14] * 2.03 + m[0] * 0.71 + m[1] * 0.29 + m[4] * 0.53 + m[9] * 0.37 + (vis ? 3.1 : 0);
    if (o.isLight) { if (o.target) { const t = o.target.matrixWorld.elements; k += t[12] * 0.61 + t[13] * 0.83 + t[14] * 0.97; } k += o.intensity * 0.17; }
    else { const g = o.geometry; k += g.id * 0.013 + (g.attributes.position ? g.attributes.position.version * 0.37 : 0) + (o.isInstancedMesh ? o.count * 0.01 + o.instanceMatrix.version * 0.11 : 0) + (g.drawRange.count === Infinity ? 0 : g.drawRange.count * 0.003); }
    s += k * (1 + (i++ % 97) * 0.01);
  }
  if (s !== shadow.sig) { shadow.sig = s; shadow.n++; stage.renderer.shadowMap.needsUpdate = true; }
}

/* ---------------- pętla ---------------- */
let last = performance.now(), statT = 0;
function loopFrame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  simStep(dt);
  if (scope) scope.step(dt, dt * S.speed);
  if ((saveT += dt) > 3) { saveT = 0; persist(); }
  if ((statT += dt) > 0.4) { statT = 0; if (!uiInUse('#elecBox')) elecStats(); if (!uiInUse('#hoodBox')) airStats(); if ($('tsNote')) $('tsNote').textContent = thermoNote(); $('clock').textContent = `${Math.floor(simT / 60)}:${String(Math.floor(simT % 60)).padStart(2, '0')}`; if (selected && !uiInUse('#vessel')) vesselUI(); if (window.LabPerf) window.LabPerf.modelRows([[T('Naczynia', 'Vessels'), String(glassOf().length)], [T('Kulki piany', 'Foam blobs'), String(foam.count)]]); }
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  stage.follow(new THREE.Vector3(0, TOP, 0), 2.2);
  stepUV(dt);
  thermal.update(dt);
  syncShelfGlass();
  stage.render();
  shadowWatch(dt);
  thermal.end();
  requestAnimationFrame(loopFrame);
}

// ChemApi — dla AI i testów
const api = window.ChemApi = {
  demo: (id) => { prepDemo(id); return glassOf().map((v) => v.id); },
  step: (i) => { const D = DEMOS[S.demo]; if (!demoObj || !D.steps[i]) return false; D.steps[i][1](demoObj); demoDone.add(i); demoUI(); return true; },
  add: (gid, x, z) => addGlass(gid, x !== undefined ? new THREE.Vector3(x, TOP, z) : undefined).id,
  list: () => vessels.filter((v) => !v.reagent).map((v) => ({ id: v.id, name: v.name, pos: v.pos.toArray().map((x) => +x.toFixed(3)), ml: +(v.mix.V * 1000).toFixed(2), T: +v.mix.T.toFixed(1), pH: v.mix.pH(), onBurner: v.onBurner })),
  select: (id) => { select(byId(id)); return !!selected; },
  reagent: (id, key, amount) => { addReagent(byId(id), key, amount); return true; },
  fill: (id, key, ml) => { byId(id).mix.add(key, ml / 1000); return byId(id).mix.V * 1000; },
  pour: (a, b, ml = Infinity) => { pour(byId(a), byId(b), ml); return true; },
  sep: () => { const o = newSepStand(); return o.v.id; },
  shake: (id) => { shakeSep(byId(id)); return true; },
  drain: (id, aqOnly = true) => { const v = byId(id); v.burette.open = 1; v.drainAq = aqOnly; v.drainBot = aqOnly && !!v.mix.layers().bot; return true; },
  heat: (id, on = true) => { toBurner(byId(id), on); return true; },
  thermostat: (on = true, Tset = 80) => { S.tsOn = on; S.tsT = Tset; if (!on) thermoCut = false; burnerUI(); return { on: S.tsOn, T: S.tsT, cut: thermoCut, probe: thermoProbe() && thermoProbe().T }; },
  burner: (o = {}) => { if ('on' in o) burnerOn = o.on; if ('gas' in o) S.gas = o.gas; if ('air' in o) S.air = o.air; burnerUI(); return { on: burnerOn, W: heatW() }; },
  flameTest: (k) => { doFlameTest(k); return true; },
  filings: (g = 0.3) => { sprinkleFilings(g); return true; },
  sparks: () => S.sparks || null,
  stir: (id) => { stir(byId(id)); return true; },
  uv: (lam = 365, x, y) => { setUV(lam); if (x != null) uv.ndc.set(x, y); return uv.lam; },
  fluo: (id, lam = 365) => fluoOf(byId(id).mix, lam),
  shadows: () => shadow.n,
  merged: () => MERGED,
  _stage: stage,
  cam: (x, y, z, dist, yaw, pitch) => { orbit.target.set(x, y, z); if (dist != null) orbit.dist = dist; if (yaw != null) orbit.yaw = yaw; if (pitch != null) orbit.pitch = pitch; return true; },   // ile razy liczono mapy cieni (test)
  speed: (x) => { S.speed = x; $('speed').value = String(x); return x; },
  busy: () => busy() || falling.busy,
  wait(sec, dt = 1 / 30) { const n = Math.ceil(sec / dt); for (let i = 0; i < n; i++) simStep(dt); vesselUI(); return simT; },
  state: (id) => { const v = byId(id); if (!v) return null; const r = v.mix.report(); return { ...r, foamV: v.foamV, foam: foam.count, total: v.mix.total, look: v.mix.look(v.mix.main), zones: v.mix.zones.length, onBurner: v.onBurner, fire: v.fire ? { fuel: v.fire.fuel, kW: v.fire.kW } : null }; },
  _v: (id) => byId(id),
  sel: () => (selected ? selected.id : null),
  screen: (vid, dy = 0.03) => { const v = byId(vid), p = v.pos.clone().add(new THREE.Vector3(0, dy, 0)).project(camera), r = cv.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; },
  stand: (x, z, atts = []) => { const st = newStand(atts.map((a) => [a.kind, a.h, a.yaw]), new THREE.Vector3(x, TOP, z + 0.05)); return st.id; },
  burette: (x, z) => { const o = newBuretteStand(new THREE.Vector3(x, TOP, z)); return { stand: o.st.id, burette: o.b.id }; },
  hold: (standId, i, vid) => { const st = rigs.stands.find((s) => s.id === standId), ok = rigs.hold(st, st.atts[i], byId(vid)); standUI(); vesselUI(); return ok; },
  att: (standId, i, o = {}) => { const a = rigs.stands.find((s) => s.id === standId).atts[i]; Object.assign(a, o); return { h: a.h, yaw: a.yaw }; },
  thermo: (vid) => { const th = rigs.thermos.find((o) => !o.in) || rigs.addThermo(freeSpot(0.03)); rigs.insert(th, byId(vid)); return th.id; },
  reading: (vid) => { const v = byId(vid), th = rigs.thermoIn(v); return { thermo: th ? th.T : null, burette: v.burette ? rigs.buretteReading(v) : null, P: v.stopper ? v.stopper.P : null }; },
  cover: (vid, on = true) => { setCover(byId(vid), on); return !!byId(vid).cover; },
  wet: (vid) => { const v = byId(vid), c = v.wet; return c ? { Tw: c.Tw, Tc: c.Tc, wallG: massOf(c.mW) * 1000, wallE: c.mW.e * 1000, coverG: massOf(c.mC) * 1000, bottomG: c.mO * 1000, pv: c.nv, fog: v.fog } : null; },
  stopper: (vid, kind, to = null) => { rigs.setStopper(byId(vid), kind, to); return !!byId(vid).stopper; },
  tap: (vid, open) => { byId(vid).burette.open = open; return open; },
  save: () => { persist(true); return localStorage.getItem(SAVE).length; },
  clear: () => { clearBench(); return true; },
  clearAll: () => { clearAll(); return true; },
  get scope() { return scope && scope.api; },
  env: (Tc, P) => { setEnv(Tc ?? null, P ?? null); return { T: ENV.T, P: ENV.P, tbWater: bubble(0, 0).T }; },
  condenser: (vid, mode, to = null) => { setCondenser(byId(vid), mode, to); return true; },
  receiver: (vid) => { receiverUnder(byId(vid)); return true; },
  funnelIn: (fid, vid) => { const f = byId(fid); rigs.release(f); f.onV = vid; return true; },
  splint: (act, vid) => { if (act === 'light') splintLight(); else if (act === 'blow') splintBlow(); else splintTest(byId(vid)); return splState; },
  head: (vid) => byId(vid).head,
  info: (vid) => { const v = byId(vid); return { cake: v.cake, filterQ: v.filterQ, cond: v.cond ? { rate: v.cond.rate, dist: v.cond.dist, lost: v.cond.lost } : null }; },
  stirrer: (x, z, speed = 0, heat = 0) => { const m = addStirrer(new THREE.Vector3(x, TOP, z)); m.speed = speed; m.heat = heat; stirUI(); return m.id; },
  setStirrer: (id, o) => { const m = stirrers.find((x) => x.id === id); Object.assign(m, o); stirUI(); return { T: m.T }; },
  air: () => air.rows().map((q) => ({ k: q.k, mg: q.c, nds: q.nds })),
  hood: (o = {}) => { if (o.fan !== undefined) hoodFan = !!o.fan; if (o.sash !== undefined) HOOD.setSash(o.sash); return { fan: hoodFan, sash: HOOD.sash, vFace: faceV(), x: HOOD_X, work: HOOD.work }; },
  rack: (x, z, n = 0) => { const r = addRack(new THREE.Vector3(x, TOP, z), n); return [...r.tubes.values()]; },
  place: (vid, x, y, z) => { const v = byId(vid); v.pos.set(x, y, z); v.home.copy(v.pos); return true; },
  stirTop: (id) => { const m = stirrers.find((x) => x.id === id); return [m.pos.x, m.pos.y + STIRRER.top, m.pos.z]; },
  // metale: przełożenie (z półki albo z naczynia from), stan kawałków
  metal: (vid, sym, grams, from = null) => moveMetal(from ? byId(from) : metalJar(sym), byId(vid), sym, grams),
  metals: (vid) => { const v = byId(vid); return { pieces: v.metals.map((p) => ({ sym: p.sym, g: +(p.m * 1000).toFixed(4), T: +p.T.toFixed(1), liq: +p.liq.toFixed(2), state: p.state, burn: p.burn, gas: p.gas, ox: +p.ox.toFixed(2), y: p.y, coat: p.coat, tree: p.tree })), ash: v.ash, hgVap: v.hgVap || 0, head: v.head }; },
  electro: (o = {}) => { Object.assign(ecfg, o); buildCell(); return !!cell; },
  cell: () => (cell && cell.last ? { I: cell.last.I, U: cell.last.U, emf: cell.last.emf, Q: cell.Q, cath: cell.last.cath && cell.last.cath.r.label, anode: cell.last.anode && cell.last.anode.r.label, els: cellEls().map((e) => ({ kind: e.kind, mass: e.mass, dep: e.deposit })) } : null),
  thermal: (r = null) => { $('thermo').value = r ? r.join(',') : ''; $('thermo').onchange(); return thermal.on; },
  view(target = [0.1, TOP + 0.12, 0.05], dist = 1.15, yaw = 0.18, pitch = 0.3) { orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
};
void api;

stage.setSky({ weather: 'broken', sunEl: 58, sunAz: 200 });   // światło dzienne z góry (okna laboratorium), miękkie
glassUI(); burnerUI();
if (window.LabWindows) for (const w of ['vessel', 'burner', 'glass', 'stand', 'stirrer', 'elements', 'ptable', 'electro', 'hood']) window.LabWindows.show(w, true);
standUI(); stirUI(); elemUI(); ptUI(); elecUI(); hoodUI();
if (!restore()) prepDemo(DEMOS[S.demo] ? S.demo : 'elephant');
scope = createScope({ THREE, scene, camera, cv, TOP, T, num, el, status, SOLIDS, Mixture, ENV, fluoOf, uvLam: () => uv.lam, vesselUI: () => vesselUI() });
addEventListener('pagehide', () => persist(true));
requestAnimationFrame(loopFrame);
// ekran ładowania: kompilacja shaderów (asynchroniczna, gdy przeglądarka to umie) i kilka klatek rozgrzewki — bez tego
// pierwsze sekundy klatkują, bo materiały kompilują się przy pierwszym rysowaniu
(async () => {
  const L = window.LabLoad; if (!L) return;
  try {
    await L.step(T('Kompilacja shaderów', 'Compiling shaders'), 0.9);
    await stage.renderer.compileAsync(scene, camera);
    await L.step(T('Pierwsze klatki', 'First frames'), 0.97);
    const t0 = performance.now(); let n = 0, prev = t0;
    // rozgrzewka: do 12 kolejnych równych klatek (poniżej 50 ms) albo najwyżej 4 s
    await new Promise((res) => { const f = (t) => { n = t - prev < 50 ? n + 1 : 0; prev = t; if (n >= 12 || t - t0 > 4000) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  } catch (e) { console.warn(e); }
  L.done();
})();
// tryb gry: nakładka na scenę (zaznaczanie, przenoszenie z duchem, przelewanie przeciąganiem, pierścień czynności)
if (PLAY) import('./play.js').then((m) => m.mountPlay({
  THREE, scene, camera, cv, ray, mouse, pointer, orbit, TOP, UP, hooks, T, num, el, $, status,
  vessels, shelfV, byId, glassOf, racks, stirrers, rigs, burner, BURNER_POS, TRIPOD, STIRRER, HOOD, CAB,
  get selected() { return selected; }, get selStand() { return selStand; }, get burnerOn() { return burnerOn; }, set burnerOn(on) { burnerOn = on; burnerUI(); vesselUI(); },
  select, selectStand, vesselUI, burnerUI, stirUI, standUI, hoodUI, pickVessel, pickStand, pickRack, benchPoint, onSurface, radiusOf,
  freeSlotNear, putInRack, slotPos, onStirrer, busy, flight, pour, addReagent, moveMetal, toBurner, stir, setCover, removeVessel, shakeSep,
  REAGENTS, reagentGroups, GLASS, ATTACH, METALS, setCam, CAMS,
}));
