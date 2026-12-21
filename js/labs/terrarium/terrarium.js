// Zamknięte terrarium w słoiku (właściciel, 2026-12-21): „jak labo chemiczne, wybierasz zawartość, generuje się wnętrze,
// rośliny, ekosystem; słoik stoi na stole, obserwujesz z pierwszej osoby z poziomu zakrętki, lekko patrzysz w dół”.
// Zakres: budowa warstw, obieg wody, tlen i CO₂, życie w czasie i trochę wody.
// Symulacja: js/behaviors/terrarium/terrarium.js (liczby i źródła: docs/labs/terrarium.md), obraz:
// js/models/terrarium/terrarium-mesh.js. Światło w pokoju i na słoiku z symulacji (godzina, okno albo lampa).
// Jednostki: metry, kg, s; światła w luksach × LUX. Dla AI: TerrariumApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { worldUV } from '../../models/workshop/stone-saw.js';
import { JARS, SOILS, PLANTS, createTerrarium, stepTerrarium, terrariumStats, lightAt, waterTerrarium, feedTerrarium } from '../../behaviors/terrarium/terrarium.js';
import { createTerrariumMesh } from '../../models/terrarium/terrarium-mesh.js';
import { loadState, pick } from '../shared/saved.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v, d = 0) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d).replace('.', T(',', '.')));
const big = (v) => (v == null || !Number.isFinite(v) ? '—' : Math.round(v).toLocaleString(T('pl-PL', 'en-GB')));
const KEY = 'tornado.terrarium.v1';
const SHELL = { yellow: ['żółta', 'yellow'], pink: ['różowa', 'pink'], brown: ['brązowa', 'brown'] };
const SSTATE = { active: ['żeruje (noc)', 'feeding (night)'], rest: ['odpoczywa', 'resting'], dorm: ['w uśpieniu (sucho)', 'dormant (dry)'] };
const LIDS = { sealed: ['Zakręcona szczelnie', 'Sealed'], closed: ['Zakręcona (nieszczelna)', 'Closed, not airtight'], open: ['Zdjęta', 'Off'] };
const LIGHTS = { north: ['Okno północne', 'North window'], south: ['Okno południowe', 'South window'], lamp: ['Lampa LED', 'LED lamp'] };
const SPEEDS = [[1, T('1 s/s (zwykły czas)', '1 s/s (real time)')], [60, '1 min/s'], [600, '10 min/s'], [3600, '1 h/s'], [21600, '6 h/s'], [86400, T('1 doba/s', '1 day/s')], [604800, T('1 tydz./s', '1 week/s')]];
const DEF = {
  jar: 'jar1', drain: 25, water: 30, charcoal: 5, separator: true, soil: 'peat', soilH: 40, wet: 80,
  moss: 50, fern: 1, fittonia: 1, springtails: 20, isopods: 0, worms: 2, snails: 2, rocks: 2, lid: 'sealed',
  light: 'north', ppfd: 120, hours: 12, Tday: 22, Tnight: 18, seed: 1, speed: 3600, pour: 10, feed: 50,
};
const CH = {
  jar: Object.keys(JARS), soil: Object.keys(SOILS), lid: Object.keys(LIDS), light: Object.keys(LIGHTS), speed: SPEEDS.map((s) => s[0]),
  drain: (v) => v >= 0 && v <= 40, water: (v) => v >= 0 && v <= 300, charcoal: (v) => v >= 0 && v <= 15, soilH: (v) => v >= 15 && v <= 60, wet: (v) => v >= 20 && v <= 130,
  moss: (v) => v >= 0 && v <= 100, fern: (v) => Number.isInteger(v) && v >= 0 && v <= 3, fittonia: (v) => Number.isInteger(v) && v >= 0 && v <= 3, springtails: (v) => Number.isInteger(v) && v >= 0 && v <= 200,
  isopods: (v) => Number.isInteger(v) && v >= 0 && v <= 10, worms: (v) => Number.isInteger(v) && v >= 0 && v <= 4, snails: (v) => Number.isInteger(v) && v >= 0 && v <= 2, rocks: (v) => Number.isInteger(v) && v >= 0 && v <= 4, ppfd: (v) => v >= 10 && v <= 1500, hours: (v) => v >= 0 && v <= 24,
  pour: [5, 10, 20, 50], feed: [20, 50, 100, 200], Tday: (v) => v >= 5 && v <= 35, Tnight: (v) => v >= 0 && v <= 35, seed: (v) => Number.isInteger(v) && v > 0, separator: (v) => typeof v === 'boolean',
};
const S = loadState(KEY, DEF, CH);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
translateDom();
// opcje symulacji z ustawień (milimetry → metry, ml → kg, % → ułamki)
const simOpts = () => ({
  jar: S.jar, soil: S.soil, drain: S.drain / 1000, charcoal: S.charcoal / 1000, soilH: S.soilH / 1000, water: S.water / 1000, wet: S.wet / 100,
  separator: S.separator, plants: { moss: S.moss / 100, fern: S.fern, fittonia: S.fittonia }, springtails: S.springtails, isopods: S.isopods, worms: S.worms, snails: S.snails,
  lid: S.lid, light: { kind: S.light, ppfd: S.ppfd, hours: S.hours }, Tday: S.Tday, Tnight: S.Tnight, seed: S.seed, rocks: S.rocks,
});

/* ---------------- scena: pokój, stół ---------------- */
const LUX = 0.01;
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.01, 20);
const look = new LookPipeline(renderer); look.set({ ...LOOK_PRESETS.clean, tone: 1, exposure: 1, bloom: 0.2, vignette: 0.35, grain: 0.04 });
const mat = (key, over = {}) => makeMaterial({ ...PRESETS[key], ...over }).material;
const MATS = { wood: mat('planks', { color: '#8a6a4a', color2: '#5a4128', planks: 4, grain: 0.8, tile: 0.9, wear: 0.15, dirt: 0.1 }), wall: mat('plaster', { color: '#d8d2c4' }), floor: mat('planks', { color: '#6e5136', color2: '#3d2b1a', planks: 6, tile: 1.5 }) };
const TABLE_Y = 0.75;
const plane = (w, h, m, tile) => { const o = new THREE.Mesh(worldUV(new THREE.PlaneGeometry(w, h), tile), m); o.receiveShadow = true; return o; };
{
  const top = new THREE.Mesh(worldUV(new THREE.BoxGeometry(1.2, 0.03, 0.8), 0.9), MATS.wood); top.position.set(0, TABLE_Y - 0.015, 0); top.receiveShadow = top.castShadow = true; scene.add(top);
  for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) { const l = new THREE.Mesh(worldUV(new THREE.BoxGeometry(0.05, TABLE_Y - 0.03, 0.05), 0.5), MATS.wood); l.position.set(x, (TABLE_Y - 0.03) / 2, z); l.castShadow = true; scene.add(l); }
  const floor = plane(6, 6, MATS.floor, 1.5); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  for (const [x, z, ry] of [[0, -1.2, 0], [-1.6, 0, Math.PI / 2], [1.6, 0, -Math.PI / 2], [0, 2, Math.PI]]) { const w = plane(4, 2.8, MATS.wall, 1); w.position.set(x, 1.4, z); w.rotation.y = ry; scene.add(w); }
}
// okno w ścianie z lewej (szyba świeci barwą nieba, ramy z drewna)
const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
windowPane.position.set(-1.595, 1.35, 0); windowPane.rotation.y = Math.PI / 2; scene.add(windowPane);
for (const [w, h, y, z] of [[0.06, 1.3, 1.35, -0.53], [0.06, 1.3, 1.35, 0.53], [1.12, 0.06, 0.72, 0], [1.12, 0.06, 1.98, 0], [0.04, 1.2, 1.35, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, w), MATS.wood); f.position.set(-1.58, y, z); scene.add(f); }
// lampa LED nad słoikiem (gdy wybrana): panel 12 × 12 cm na wysięgniku, 30 cm nad zakrętką
const lamp = new THREE.Group(); scene.add(lamp);
const lampPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.12), new THREE.MeshStandardMaterial({ color: 0x222326, roughness: 0.5, metalness: 0.4 }));
const lampFace = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ color: 0xffffff })); lampFace.rotation.x = Math.PI / 2; lampFace.position.y = -0.0065;
const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.6, roughness: 0.4 }));
lampPanel.add(lampFace); lamp.add(lampPanel, lampArm);
// światła: niebo (półkula), słońce / okno (kierunkowe), lampa (reflektor), noc (słaba poświata)
const hemi = new THREE.HemisphereLight(0xdfe8f5, 0x6b5a48, 0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 0.5, far: 6 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.004; sun.shadow.radius = 4;
sun.target.position.set(0, TABLE_Y, 0); scene.add(sun, sun.target);
const spot = new THREE.SpotLight(0xfff6ee, 0, 0, 0.9, 0.5, 2); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; scene.add(spot, spot.target);
{ // mapa otoczenia: pokój z oknem (odbicia na szkle)
  const pm = new THREE.PMREMGenerator(renderer), room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(4, 2.8, 4), new THREE.MeshBasicMaterial({ color: 0x8a8478, side: THREE.BackSide })));
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe6eef8).multiplyScalar(4) })); w.position.set(-1.95, 0.2, 0); w.rotation.y = Math.PI / 2; room.add(w);
  scene.environment = pm.fromScene(room, 0.02).texture;
}

/* ---------------- terrarium ---------------- */
let sim = null, view = null, hist = [], lastHist = -1;
const SIM = { playing: true };
function build() {
  if (view) { scene.remove(view.group); view.dispose(); }
  sim = createTerrarium(simOpts());
  view = createTerrariumMesh(sim);
  view.group.position.set(0, TABLE_Y, 0); scene.add(view.group);
  view.group.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = o.castShadow || o.name === 'lid'; });
  hist = []; lastHist = -1; record(); bar();
  built = JSON.stringify(simOpts());
  placeLamp(); ui.content(); ui.measure();
}
let built = '';
function placeLamp() {
  const D = view.dims, on = S.light === 'lamp', y = TABLE_Y + D.yTop + 0.3;
  lamp.visible = on; lampPanel.position.set(0, y, 0); lampArm.position.set(0.06 + 0.004, y + 0.25, 0);
  spot.position.set(0, y - 0.01, 0); spot.target.position.set(0, TABLE_Y, 0);
}
// historia: co godzinę symulacji (do wykresów)
function record() {
  const st = terrariumStats(sim), B = {};
  for (const p of st.plants) B[p.kind] = (B[p.kind] || 0) + (p.alive ? p.B : 0);
  hist.push({ t: st.t, co2: st.co2, o2: st.o2, RH: st.RH, Ts: st.Ts, Tg: st.Tg, glassW: st.glassW, wet: st.wet, pool: st.pool, B, sp: st.springtails, mold: st.mold, litter: st.litter });
  if (hist.length > 24 * 800) hist.splice(0, hist.length - 24 * 800);
}
function advance(dt) {
  let left = dt;
  while (left > 0) {
    const nextH = (Math.floor(sim.t / 3600) + 1) * 3600, d = Math.min(left, nextH - sim.t + 1e-6);
    stepTerrarium(sim, d); left -= d;
    const h = Math.floor(sim.t / 3600); if (h !== lastHist) { lastHist = h; record(); }
  }
}

/* ---------------- światło z symulacji ---------------- */
// natężenie na wierzchu słoika z PPFD: światło dzienne ok. 54 lx na µmol/m²/s, białe LED ok. 70 (szacunki);
// nocą w pokoju ok. 2 lx (poświata z ulicy — założenie). Ekspozycja dobierana jak wzrok: E ∝ (250 lx / E)^0,75.
let expo = 1;
function lights(real) {
  const L = lightAt(sim, sim.t), h = ((sim.t / 3600) % 24 + 24) % 24, kind = S.light;
  const night = 2, sky = kind === 'lamp' ? Math.max(0, Math.sin(Math.PI * (h - 6) / 12)) * 150 : 0;   // przy lampie: dzień za oknem, słabo (ok. 150 lx przy stole — założenie)
  let lux = night;
  if (kind === 'lamp') {
    const E = L.I * 70; spot.intensity = E * 0.3 ** 2 * LUX; sun.intensity = sky * 0.3 * LUX; hemi.intensity = (sky * 0.7 + night) * LUX; lux = E + sky + night;
    sun.position.set(-1.4, TABLE_Y + 1.0, 0.2); sun.color.set(0xe8eefa);
  } else {
    const E = L.I * 54; spot.intensity = 0;
    if (kind === 'south') { sun.color.set(0xfff1dc); sun.intensity = E * 0.75 * LUX; hemi.intensity = (E * 0.25 + night) * LUX; const a = Math.PI * (h - 6) / 12; sun.position.set(-1.6, TABLE_Y + 0.4 + 1.2 * Math.max(0.1, Math.sin(a)), -0.9 * Math.cos(a)); }
    else { sun.color.set(0xe3ebf7); sun.intensity = E * 0.3 * LUX; hemi.intensity = (E * 0.7 + night) * LUX; sun.position.set(-1.5, TABLE_Y + 0.9, 0.1); }
    lux = E + night;
  }
  hemi.color.set(kind === 'south' ? 0xf2f0ea : 0xdfe8f5);
  const dayK = kind === 'lamp' ? sky / 150 : clamp(L.I / Math.max(1, S.ppfd), 0, 1);
  windowPane.material.color.setRGB(0.05 + 2.5 * dayK, 0.06 + 2.7 * dayK, 0.09 + 3.0 * dayK);
  lampFace.material.color.setScalar(kind === 'lamp' && L.I > 0 ? 6 : 0.05);
  // odbicia pokoju (mapa otoczenia) jasne jak pokój: w południe przy oknie północnym (ok. 6500 lx) — 1; nocą prawie
  // zero (inaczej po dopasowaniu ekspozycji szkło świeci odbiciem okna, którego w nocy nie ma)
  const roomLux = kind === 'lamp' ? sky + night : lux;
  scene.environmentIntensity = clamp(roomLux / 6500, 0.0005, 3);
  const target = clamp(1.1 * Math.pow(250 / Math.max(lux, 1), 0.75), 0.08, 25);
  expo += (target - expo) * clamp(real * 2, 0, 1);
  // widzenie w półmroku (pręciki): mniej barw i chłodniej poniżej ok. 10 lx (przybliżenie — założenie)
  const scot = 1 - clamp((Math.log10(Math.max(lux, 0.1)) - 0) / 1.5, 0, 1);
  look.set({ exposure: expo, saturation: 1 - 0.6 * scot, temperature: -0.12 * scot });
  // krople: odblask z kierunku głównego światła, jasność jak oświetlenie szkła
  view.setLight(kind === 'lamp' ? new THREE.Vector3(0, 0.9, 0.4) : new THREE.Vector3(-0.6, 0.5, 0.6), lux * LUX / Math.PI * 0.35);
}

/* ---------------- kamera: z wysokości zakrętki ---------------- */
const CAM = { az: 0, dist: 0.36, yaw: 0, pitch: 0, fov: 40 };
const keys = new Set();
addEventListener('keydown', (e) => { if (e.target.closest('input,select,textarea')) return; keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
{
  let drag = null; const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: CAM.yaw, pitch: CAM.pitch }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; CAM.yaw = clamp(drag.yaw - (e.clientX - drag.x) * 0.004, -1.1, 1.1); CAM.pitch = clamp(drag.pitch - (e.clientY - drag.y) * 0.004, -0.7, 0.6); });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); CAM.fov = clamp(CAM.fov * Math.exp(e.deltaY * 0.001), 14, 60); }, { passive: false });
}
function placeCamera(real) {
  if (keys.has('KeyA')) CAM.az -= real * 0.9; if (keys.has('KeyD')) CAM.az += real * 0.9;
  if (keys.has('KeyW')) CAM.dist = clamp(CAM.dist - real * 0.15, 0.16, 0.9); if (keys.has('KeyS')) CAM.dist = clamp(CAM.dist + real * 0.15, 0.16, 0.9);
  const D = view.dims, eyeY = TABLE_Y + D.yTop + 0.025, midY = TABLE_Y + (D.ys + D.yB) / 2;
  camera.position.set(Math.sin(CAM.az) * CAM.dist, eyeY, Math.cos(CAM.az) * CAM.dist);
  const base = Math.atan2(eyeY - midY, CAM.dist);   // lekko w dół — na środek wnętrza
  camera.rotation.set(0, 0, 0, 'YXZ'); camera.rotation.y = CAM.az + CAM.yaw; camera.rotation.x = -base + CAM.pitch;
  if (camera.fov !== CAM.fov) { camera.fov = CAM.fov; camera.updateProjectionMatrix(); }
}

/* ---------------- okna ---------------- */
const rows = (list) => { const t = el('table', { className: 'specs' }); for (const [a, b] of list) t.append(el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }))); return t; };
const ui = {
  range: 'week',
  content() {
    const box = $('contentSet'); if (!box) return;
    const pending = JSON.stringify(simOpts()) !== built;
    const opt = (k, map) => { const d = el('div', { className: 'opts' }); for (const [id, nm] of Object.entries(map)) { const b = el('button', { type: 'button', textContent: Array.isArray(nm) ? T(nm[0], nm[1]) : nm, className: S[k] === id ? 'on' : '' }); b.onclick = () => { S[k] = id; if (k === 'light') S.ppfd = id === 'south' ? 600 : id === 'lamp' ? 150 : 120; if (k === 'light') S.hours = id === 'lamp' ? 14 : 12; save(); ui.content(); }; d.append(b); } return d; };
    const rng = (label, k, min, max, step, unit, d = 0, title = '') => { const r = el('input', { type: 'range', min, max, step, value: S[k], title }), o = el('output', { textContent: `${num(S[k], d)} ${unit}` }); r.oninput = () => { o.textContent = `${num(+r.value, d)} ${unit}`; }; r.onchange = () => { S[k] = step >= 1 && Number.isInteger(step) ? Math.round(+r.value) : +r.value; save(); ui.content(); }; return el('label', { className: 'row', title }, el('span', { textContent: label }), r, o); };
    const jarNames = Object.fromEntries(Object.entries(JARS).map(([k, v]) => [k, v.name])), soilNames = Object.fromEntries(Object.entries(SOILS).map(([k, v]) => [k, v.name]));
    const sep = el('input', { type: 'checkbox', checked: S.separator }); sep.onchange = () => { S.separator = sep.checked; save(); ui.content(); };
    const go = el('button', { type: 'button', className: 'go', textContent: T('Załóż terrarium', 'Set up the terrarium') }); go.onclick = () => build();
    const reroll = el('button', { type: 'button', textContent: T('Inne ułożenie', 'Another layout'), title: T('Inne miejsca roślin, kamieni i kępek mchu (ziarno)', 'Other places for plants, stones and moss (seed)') }); reroll.onclick = () => { S.seed = S.seed % 9999 + 1; save(); build(); };
    box.replaceChildren(
      el('h3', { textContent: T('Słoik', 'Jar') }), opt('jar', jarNames),
      el('h3', { textContent: T('Warstwy (od dołu)', 'Layers (from the bottom)') }),
      rng(T('Keramzyt (drenaż)', 'Clay pebbles (drainage)'), 'drain', 0, 40, 1, 'mm'),
      rng(T('Woda w drenażu', 'Water in the drainage'), 'water', 0, 300, 5, 'ml', 0, T('„Trochę wody” — wlana na dno; nadmiar ponad pory keramzytu wsiąka w ziemię', '“A little water” — poured to the bottom; what does not fit in the pebbles soaks into the soil')),
      rng(T('Węgiel drzewny', 'Charcoal'), 'charcoal', 0, 15, 1, 'mm'),
      el('label', { className: 'row' }, el('span', { textContent: T('Separator (włóknina)', 'Separator (fleece)') }), sep, el('span')),
      el('p', { className: 'note', textContent: T('Bez separatora ziemia podsiąka wodą z drenażu.', 'Without a separator the soil draws water up from the drainage.') }),
      opt('soil', soilNames), rng(T('Podłoże', 'Substrate'), 'soilH', 15, 60, 1, 'mm'), rng(T('Wilgotność podłoża', 'Substrate moisture'), 'wet', 20, 130, 5, T('% poj. polowej', '% field cap.')),
      el('h3', { textContent: T('Rośliny i zwierzęta', 'Plants and animals') }),
      rng(T('Mech (pokrycie)', 'Moss (cover)'), 'moss', 0, 100, 5, '%'), rng(T('Paproć (zanokcica)', 'Fern (spleenwort)'), 'fern', 0, 3, 1, T('szt.', 'pcs')),
      rng(T('Fitonia', 'Fittonia'), 'fittonia', 0, 3, 1, T('szt.', 'pcs')), rng(T('Skoczogonki', 'Springtails'), 'springtails', 0, 200, 5, T('szt.', 'pcs')),
      rng(T('Równonogi', 'Isopods'), 'isopods', 0, 10, 1, T('szt.', 'pcs')),
      rng(T('Dżdżownice kompostowe', 'Compost worms'), 'worms', 0, 4, 1, T('szt.', 'pcs'), 0, 'Eisenia fetida'),
      rng(T('Ślimaki (wstężyk gajowy)', 'Snails (grove snail)'), 'snails', 0, 2, 1, T('szt.', 'pcs'), 0, 'Cepaea nemoralis'),
      el('p', { className: 'note', textContent: T('Oba gatunki to obojnaki: bez samców i samic — osobniki prawie jednakowe, z drobnymi naturalnymi różnicami (masa, odcień ciała; ślimaki z jednej odmiany muszli). Rozmnażanie nie jest liczone. Jedzą opadłe liście i pleśń; ślimak też trochę żywych liści.', 'Both species are hermaphrodites: no males or females — the individuals are nearly identical, with small natural differences (mass, body shade; snails of one shell morph). Breeding is not computed. They eat leaf litter and mould; the snail also some living leaves.') }), rng(T('Kamienie', 'Stones'), 'rocks', 0, 4, 1, T('szt.', 'pcs')),
      el('h3', { textContent: T('Zakrętka', 'Lid') }), opt('lid', LIDS),
      el('h3', { textContent: T('Światło i pokój', 'Light and room') }), opt('light', LIGHTS),
      rng(T('Światło (PPFD)', 'Light (PPFD)'), 'ppfd', 10, 1500, 10, 'µmol/m²/s', 0, T('W południe przy słoiku (okno) albo stale (lampa)', 'At noon at the jar (window) or steady (lamp)')),
      rng(T('Dzień trwa', 'Day length'), 'hours', 0, 24, 0.5, 'h', 1), rng(T('Pokój w dzień', 'Room by day'), 'Tday', 5, 35, 0.5, '°C', 1), rng(T('Pokój w nocy', 'Room at night'), 'Tnight', 0, 35, 0.5, '°C', 1),
      ...(pending ? [el('p', { className: 'pending', textContent: T('Zmiany wejdą po założeniu terrarium od nowa.', 'Changes apply when the terrarium is set up again.') })] : []),
      go, reroll,
    );
  },
  measure() {
    const box = $('measure'); if (!box || !sim) return;
    const st = terrariumStats(sim), hh = Math.floor(st.hour), mm = Math.floor((st.hour - hh) * 60), cnt = view.counts();
    const plantRows = [];
    const byKind = {}; for (const p of st.plants) { const k = byKind[p.kind] || (byKind[p.kind] = { B: 0, n: 0, alive: 0 }); k.B += p.alive ? p.B : 0; k.n++; if (p.alive) k.alive++; }
    for (const [k, v] of Object.entries(byKind)) { const P = PLANTS[k]; plantRows.push([T(P.name[0], P.name[1]), v.alive ? `${num(v.B * 1e6)} mg${k === 'fern' ? ` · ${cnt.fern} ${T('liści', 'fronds')}` : k === 'fittonia' ? ` · ${cnt.fittonia} ${T('liści', 'leaves')}` : ` · ${T('pokrycie', 'cover')} ${num(cnt.moss)} ${T('kępek', 'cushions')}`}` : T('obumarła', 'dead')]); }
    const out = [
      el('h3', { textContent: T(`Dzień ${st.day + 1}, ${hh}:${String(mm).padStart(2, '0')}`, `Day ${st.day + 1}, ${hh}:${String(mm).padStart(2, '0')}`) }),
      rows([
        [T('Światło na roślinach', 'Light on the plants'), `${num(st.light)} µmol/m²/s`], [T('Pokój / ziemia / szkło', 'Room / soil / glass'), `${num(st.Troom, 1)} / ${num(st.Ts, 1)} / ${num(st.Tg, 1)} °C`],
        [T('Wilgotność powietrza', 'Air humidity'), `${num(Math.min(st.RH, 1) * 100)} % (${T('punkt rosy', 'dew point')} ${num(st.dew, 1)} °C)`],
        ['CO₂', `${big(st.co2)} ppm`], ['O₂', `${num(st.o2, 1)} %`],
      ]),
      el('h3', { textContent: T('Woda', 'Water') }),
      rows([
        [T('Ziemia', 'Soil'), `${num(st.soilW * 1000)} g (${num(st.wet * 100)} % ${T('poj. polowej', 'of field cap.')})`], [T('Drenaż', 'Drainage'), `${num(st.pool * 1000)} g`],
        ...(st.watered ? [[T('Dolano (razem)', 'Watered (total)'), `${num(st.watered * 1000)} g`]] : []),
        [T('Na szkle i zakrętce', 'On the glass and lid'), `${num(st.glassW * 1000, 2)} g (${T('krople do', 'drops up to')} ${num(st.drop * 1000, 2)} mm)`], [T('Spłynęło po szkle (razem)', 'Slid down the glass (total)'), `${num(st.slid * 1000)} g`],
      ]),
      el('h3', { textContent: T('Życie', 'Life') }),
      rows([...plantRows,
        [T('Skoczogonki', 'Springtails'), `${big(st.springtails)}`], ...(S.isopods || st.isopods ? [[T('Równonogi', 'Isopods'), `${big(st.isopods)}`]] : []),
        ...st.worms.map((a, i) => [`${T('Dżdżownica', 'Worm')} ${i + 1}`, a.alive ? `${num(a.m * 1e6)} mg${a.adult ? T(' · dorosła (siodełko)', ' · adult (clitellum)') : T(' · młoda', ' · juvenile')}` : T('padła (do szczątków)', 'dead (to litter)')]),
        ...st.snails.map((a, i) => [`${T('Ślimak', 'Snail')} ${i + 1} (${T(...SHELL[a.colour])}, ${a.bands})`, a.alive ? `${num(a.m * 1e6)} mg ${T('ciała', 'body')} · ${T(...SSTATE[a.state] || SSTATE.rest)}` : T('padł — została muszla', 'dead — the shell remains')]),
        [T('Opadłe liście', 'Leaf litter'), `${num(st.litter * 1e6)} mg`], ...(st.fed ? [[T('Dokarmiono (razem)', 'Fed (total)'), `${num(st.fed * 1e6)} mg`]] : []), [T('Pleśń', 'Mould'), `${num(st.mold * 1e6, 1)} mg`]]),
    ];
    if (st.worms.some((a) => a.alive)) {
      if (st.pH < 5) out.push(el('p', { className: 'warn', textContent: T('Podłoże ma pH < 5 — dżdżownice giną w ciągu tygodnia.', 'Substrate pH < 5 — worms die within a week.') }));
      if (st.co2 > 4000) out.push(el('p', { className: 'note', textContent: T('CO₂ ponad 0,4 % hamuje oddychanie dżdżownic (pomiar), o ile — nie wiadomo; nie liczone.', 'CO₂ above 0.4 % inhibits worm respiration (measured); by how much is unknown; not computed.') }));
      if (st.food.fM < 0.5) out.push(el('p', { className: 'warn', textContent: T('Ziemia za sucha — dżdżownice prawie nie żerują.', 'Soil too dry — worms hardly feed.') }));
    }
    if (st.co2 > 10000) out.push(el('p', { className: 'warn', textContent: T('CO₂ ponad 10 000 ppm — w takich słoikach siewki ginęły (relacje z doświadczeń, opis w docs). Wpływ na rośliny nie jest liczony.', 'CO₂ above 10 000 ppm — seedlings died in such jars (reported experiments, see docs). The effect on plants is not computed.') }));
    if (st.wet > 1.05) out.push(el('p', { className: 'warn', textContent: T('Ziemia ponad pojemność polową — woda ścieka do drenażu.', 'Soil above field capacity — water drains to the bottom.') }));
    // wykresy
    const seg = el('div', { className: 'opts' });
    for (const [id, nm] of [['day', T('2 doby', '2 days')], ['week', T('tydzień', 'week')], ['month', T('30 dni', '30 days')], ['all', T('całość', 'all')]]) { const b = el('button', { type: 'button', textContent: nm, className: ui.range === id ? 'on' : '' }); b.onclick = () => { ui.range = id; ui.measure(); }; seg.append(b); }
    out.push(el('h3', { textContent: T('Wykresy', 'Charts') }), seg);
    const c1 = el('canvas', { className: 'chart', width: 300, height: 112 }), c2 = el('canvas', { className: 'chart', width: 300, height: 112 }), c3 = el('canvas', { className: 'chart', width: 300, height: 112 });
    out.push(c1, c2, c3);
    box.replaceChildren(...out);
    charts(c1, c2, c3);
  },
};
// wykresy: CO₂ (skala log.) i O₂; wilgotność i woda na szkle; masa roślin
function charts(c1, c2, c3) {
  const span = { day: 2 * 86400, week: 7 * 86400, month: 30 * 86400, all: Infinity }[ui.range];
  const t1 = sim.t, data = hist.filter((h) => h.t >= t1 - span), t0 = data.length ? data[0].t : t1;
  const plot = (cv, series, { log = false, title }) => {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, L = 44, Rr = 44, Tp = 18, B = 18;
    g.clearRect(0, 0, W, H); g.font = '10px IBM Plex Mono, monospace'; g.fillStyle = '#9aa3ad'; g.fillText(title, L, 12);
    if (data.length < 2) return;
    const X = (t) => L + (t - t0) / Math.max(1, t1 - t0) * (W - L - Rr);
    series.forEach((s, si) => {
      let lo = Infinity, hi = -Infinity; for (const h of data) { const v = s.f(h); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
      if (s.min !== undefined) lo = Math.min(lo, s.min); if (s.max !== undefined) hi = Math.max(hi, s.max);
      if (log) { lo = Math.max(10, lo); hi = Math.max(lo * 10, hi); }
      if (hi - lo < 1e-9) { hi = lo + 1; }
      const Y = (v) => { const q = log && s.log !== false ? (Math.log10(Math.max(v, 1e-9)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) : (v - lo) / (hi - lo); return H - B - clamp(q, 0, 1) * (H - B - Tp); };
      g.strokeStyle = s.col; g.lineWidth = 1.5; g.beginPath(); data.forEach((h, i) => { const x = X(h.t), y = Y(s.f(h)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      g.fillStyle = s.col; const right = si % 2 === 1, x = right ? W - Rr + 4 : 2;
      g.fillText(s.fmt(hi), x, Tp + 4); g.fillText(s.fmt(lo), x, H - B); g.fillText(s.name, L + 4 + si * 110, H - 3);
    });
    // doby
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; const days = (t1 - t0) / 86400, every = days > 60 ? 30 : days > 14 ? 7 : 1;
    for (let d = Math.ceil(t0 / 86400 / every) * every; d * 86400 <= t1; d += every) { const x = X(d * 86400); g.beginPath(); g.moveTo(x, Tp); g.lineTo(x, H - B); g.stroke(); }
  };
  plot(c1, [{ name: 'CO₂ [ppm]', col: '#e0b04a', f: (h) => h.co2, fmt: (v) => big(v) }, { name: 'O₂ [%]', col: '#7ec8e3', f: (h) => h.o2, fmt: (v) => num(v, 1), log: false }], { log: true, title: T('CO₂ (skala logarytmiczna) i O₂', 'CO₂ (log scale) and O₂') });
  plot(c2, [{ name: T('wilgotność [%]', 'humidity [%]'), col: '#7ec8e3', f: (h) => Math.min(h.RH, 1) * 100, fmt: (v) => num(v), max: 100 }, { name: T('na szkle [g]', 'on glass [g]'), col: '#cfd6dc', f: (h) => h.glassW * 1000, fmt: (v) => num(v, 1), min: 0 }], { title: T('Wilgotność i skropliny', 'Humidity and condensation') });
  const kinds = Object.keys(PLANTS).filter((k) => hist.some((h) => h.B[k] > 0)), cols = { moss: '#7fb35a', fern: '#4f9a4a', fittonia: '#d9d2b4' };
  plot(c3, kinds.slice(0, 3).map((k) => ({ name: `${T(PLANTS[k].name[0], PLANTS[k].name[1]).split(' ')[0]} [mg]`, col: cols[k], f: (h) => (h.B[k] || 0) * 1e6, fmt: (v) => num(v), min: 0 })), { title: T('Sucha masa roślin', 'Plant dry mass') });
}

/* ---------------- pasek ---------------- */
function bar() {
  const sp = $('speed'); sp.replaceChildren();
  for (const [v, nm] of SPEEDS) { const b = el('button', { type: 'button', textContent: nm, title: T('Tempo czasu', 'Time pace'), className: v === S.speed ? 'on' : '' }); b.onclick = () => { S.speed = v; save(); bar(); }; sp.append(b); }
  $('play').textContent = SIM.playing ? T('Pauza', 'Pause') : T('Dalej', 'Play');
  if (sim) $('lid').textContent = sim.o.lid === 'open' ? T('Zamknij zakrętkę', 'Close the lid') : T('Otwórz zakrętkę', 'Open the lid');
  const fs = $('feedSeg'); fs.replaceChildren();
  for (const v of CH.feed) { const b = el('button', { type: 'button', textContent: `${v} mg`, title: T('Ile suszonych liści (sucha masa) przy dokarmianiu', 'How many dried leaves (dry mass) per feeding'), className: v === S.feed ? 'on' : '' }); b.onclick = () => { S.feed = v; save(); bar(); }; fs.append(b); }
  const ps = $('pourSeg'); ps.replaceChildren();
  for (const v of CH.pour) { const b = el('button', { type: 'button', textContent: `${v} ml`, title: T('Ile wody przy podlaniu', 'How much water per watering'), className: v === S.pour ? 'on' : '' }); b.onclick = () => { S.pour = v; save(); bar(); }; ps.append(b); }
}
$('play').onclick = () => { SIM.playing = !SIM.playing; bar(); };
// zakrętka w trakcie (właściciel, 2026-12-21): zdjęcie i założenie z powrotem — zakręcona tak, jak w zawartości
// (szczelnie albo nieszczelnie; gdy w zawartości była zdjęta — szczelnie)
const lidClosedKind = () => (S.lid === 'open' ? 'sealed' : S.lid);
function toggleLid() { sim.o.lid = sim.o.lid === 'open' ? lidClosedKind() : 'open'; view.update(sim, sim.t); bar(); ui.measure(); status(); return sim.o.lid; }
// podlewanie (właściciel, 2026-12-21): S.pour ml wody na ziemię
function pourWater(ml = S.pour) { waterTerrarium(sim, ml / 1000); view.update(sim, sim.t); flash(T(`Podlano ${ml} ml`, `Watered ${ml} ml`)); ui.measure(); status(); return ml; }
let flashMsg = '', flashT = 0;
function flash(m) { flashMsg = m; flashT = 3; }
// dokarmianie (właściciel, 2026-12-22): S.feed mg suszonych liści na ziemię
function feed(mg = S.feed) { feedTerrarium(sim, mg * 1e-6); view.update(sim, sim.t); flash(T(`Dokarmiono: ${mg} mg suszonych liści`, `Fed: ${mg} mg of dried leaves`)); ui.measure(); status(); return mg; }
$('lid').onclick = () => toggleLid();
$('feed').onclick = () => feed();
$('pour').onclick = () => pourWater();
function status() {
  const st = terrariumStats(sim), hh = Math.floor(st.hour), mm = Math.floor((st.hour - hh) * 60);
  $('status').textContent = (flashT > 0 ? flashMsg + ' · ' : '') + (sim.o.lid === 'open' ? T('zakrętka zdjęta · ', 'lid off · ') : '') + `${T('dzień', 'day')} ${st.day + 1}, ${hh}:${String(mm).padStart(2, '0')} · CO₂ ${big(st.co2)} ppm · O₂ ${num(st.o2, 1)} % · RH ${num(Math.min(1, st.RH) * 100)} %`;
}
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); camera.aspect = v.w / v.h; camera.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true, meshT = 0, uiT = 0;
function frame(now, fixedDt) {
  const real = fixedDt !== undefined ? fixedDt : Math.min(0.05, (now - last) / 1000); last = now;
  if (SIM.playing) advance(real * S.speed);
  placeCamera(real); lights(real);
  meshT += real; if (meshT > 0.2 || fixedDt !== undefined) { meshT = 0; view.update(sim, sim.t); }
  view.tick(real, sim);
  if (flashT > 0) flashT -= real;
  uiT += real; if (uiT > 1) { uiT = 0; ui.measure(); status(); }
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { if (running) frame(now); requestAnimationFrame(loop); }

// TerrariumApi: stan i czynności bez myszy (testy, AI)
window.TerrariumApi = {
  state: () => terrariumStats(sim), settings: () => ({ ...S }), counts: () => view.counts(), history: () => hist.slice(),
  set(o = {}) { const bad = pick(S, DEF, o, CH); save(); ui.content(); return bad; },
  build() { build(); return terrariumStats(sim); },
  advance(sec) { advance(sec); view.update(sim, sim.t); ui.measure(); status(); return terrariumStats(sim); },
  camera(o = {}) { Object.assign(CAM, o); return { ...CAM }; },
  lid: () => toggleLid(), feed: (mg) => feed(Number.isFinite(mg) && mg > 0 && mg <= 2000 ? mg : S.feed), water: (ml) => pourWater(Number.isFinite(ml) && ml > 0 && ml <= 200 ? ml : S.pour),
  pause(on) { running = !on; }, frame: (d = 1 / 30) => frame(performance.now(), d),
  objects: () => ({ scene, camera, sim, view, renderOnce: (cam) => look.render(scene, cam || camera) }),
};

build(); status();
placeCamera(0); lights(1);
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.terrarium.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  for (const w of ['info', 'perf']) W.show(w, false);
  W.show('content', true); W.show('measure', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
