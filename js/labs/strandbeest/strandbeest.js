// Laboratorium Strandbeest: maszyna krocząca Theo Jansena w skali plażowej na lekko nierównym piasku, napędzana wiatrem.
// Model: js/models/mech/linkage/strandbeest.js (dane, bryły, sworznie, hitboksy) i strandbeest-mesh.js (wygląd).
// Fizyka: js/behaviors/mech/rigid.js (bryły sztywne XPBD: sworznie, styk hitboksów z gruntem z tarciem) i
// js/behaviors/mech/strandbeest.js (wiatr na łopatach wirników Savoniusa i na rurach). Ruch nie jest wyliczany —
// wynika z sił i więzów. Dla AI: StrandbeestApi. Dla doktora modeli: LabScene (sprawdzenie „clash” złożenia).
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, WEATHER } from '../../core/stage.js';
import { makeMaterial } from '../../render/materials/matkit.js';
import { buildStrandbeest } from '../../models/mech/linkage/strandbeest.js';
import { buildStrandbeestMeshes } from '../../models/mech/linkage/strandbeest-mesh.js';
import { createStrandbeest } from '../../behaviors/mech/strandbeest.js';
import { loadState } from '../shared/saved.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.strandbeest.v1';
const S = loadState(KEY, { wind: 8, windDir: 0, rough: 0.06, debug: false, follow: true, weather: 'broken', sunEl: 30, sunAz: 225 },
  { wind: (v) => v >= 0 && v <= 20, windDir: (v) => v >= -180 && v <= 180, rough: (v) => v >= 0 && v <= 0.15, weather: Object.keys(WEATHER), sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360 });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toLocaleString('pl', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');

const stage = createStage($('view'), { shadow: 2048 });
const { scene, camera, renderer } = stage;

/* ---------------- plaża: piasek z falami (te same wysokości dla rysunku i fizyki) ---------------- */
// fale piasku o długości 4–17 m; S.rough — wysokość największych (m)
const height = (x, z) => S.rough * (0.6 * Math.sin(x * 0.9 + 0.3) + 0.8 * Math.sin(x * 0.37 + z * 0.5) + 0.35 * Math.sin(z * 1.3 - x * 0.2)) / 1.75;
const ground = {
  height,
  normal(x, z, o) { const e = 0.05, hx = (height(x + e, z) - height(x - e, z)) / (2 * e), hz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(hx, 1, hz); o[0] = -hx / l; o[1] = 1 / l; o[2] = -hz / l; return o; },
};
const sand = makeMaterial({ kind: 'rock', color: '#d9c59b', color2: '#b49c70', tile: 2, roughness: 0.96, metalness: 0, cracks: 0, grains: 0.9, dirt: 0.05 }, { res: 512 }).material;
const BEACH = { x0: -60, x1: 340, w: 120 };
let beach = null;
function buildBeach() {
  if (beach) { scene.remove(beach); beach.geometry.dispose(); }
  const nx = 400, nz = 120, geo = new THREE.PlaneGeometry(BEACH.x1 - BEACH.x0, BEACH.w, nx, nz).rotateX(-Math.PI / 2).translate((BEACH.x0 + BEACH.x1) / 2, 0, 0);
  const p = geo.attributes.position, uv = geo.attributes.uv, t = sand.userData.tile || 2;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z)); uv.setXY(i, x / t, z / t); }
  geo.computeVertexNormals();
  beach = new THREE.Mesh(geo, sand); beach.receiveShadow = true; scene.add(beach);
}

/* ---------------- maszyna ---------------- */
let sim = null, model = null, meshes = null, paused = false;
const bodyMesh = [];   // [ciało fizyki, grupa]
function build() {
  if (meshes) { scene.remove(meshes.root); meshes.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  model = buildStrandbeest({ scale: 1.5, ground: height });
  sim = createStrandbeest({ ground, model });
  meshes = buildStrandbeestMeshes(model); scene.add(meshes.root);
  bodyMesh.length = 0;
  for (const b of sim.world.bodies) bodyMesh.push([b, meshes.groups[b.part.key]]);
  meshes.hitboxes.visible = S.debug;
  stepMs = 0; maxGap = 0;
  sync();
}
function sync() {
  for (const [b, g] of bodyMesh) { g.position.set(b.x[0], b.x[1], b.x[2]); g.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]); }
  if (S.debug) {
    const by = sim.byKey, o = [0, 0, 0];
    for (const h of meshes.hitboxes.children) { sim.world.toWorld(by[h.userData.part], h.userData.local, o); h.position.set(o[0], o[1], o[2]); }
  }
}

/* ---------------- pętla: stały krok fizyki 1/60 s ---------------- */
const H = 1 / 60;
let last = performance.now(), acc = 0, statT = 0, stepMs = 0, maxGap = 0;
const windVec = () => { const a = S.windDir * Math.PI / 180; return [S.wind * Math.cos(a), 0, S.wind * Math.sin(a)]; };
function simStep() {
  const t0 = performance.now();
  sim.step(H, windVec());
  stepMs = stepMs * 0.9 + (performance.now() - t0) * 0.1;
  maxGap = Math.max(maxGap * 0.995, sim.state.gap);
}
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) {
    acc += dt; let n = 0;
    while (acc >= H && n < 2) { simStep(); acc -= H; n++; }
    if (acc > H) acc = H;   // gdy liczenie nie nadąża — symulacja zwalnia zamiast przeskakiwać
  }
  sync();
  if ((statT += dt) > 0.25) { statT = 0; stats(); }
  moveKeys(dt);
  if (S.follow) { const f = sim.frame.x; orbit.target.x += (f[0] - orbit.target.x) * Math.min(1, dt * 2); orbit.target.z += (f[2] - orbit.target.z) * Math.min(1, dt * 2); orbit.target.y += (f[1] - 0.5 - orbit.target.y) * Math.min(1, dt * 2); }
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + 0.3);
  camera.lookAt(orbit.target);
  stage.follow(orbit.target, 12);
  stage.render();
  requestAnimationFrame(loop);
}

/* ---------------- odczyty ---------------- */
function feetDown() {   // stopy na piasku: kula stopy najwyżej 5 mm nad gruntem
  let n = 0; const o = [0, 0, 0];
  for (const b of sim.world.bodies) for (const c of b.colliders) if (c.foot) { sim.world.toWorld(b, c.p, o); if (o[1] - c.r - height(o[0], o[2]) < 0.005) n++; }
  return n;
}
function stats() {
  const s = sim.state, rpm = -s.omega * 60 / (2 * Math.PI);
  const rows = [
    ['Wiatr', `${fmt(S.wind)} m/s · ${S.windDir}°`],
    ['Wał korbowy', `${fmt(rpm, 0)} obr/min`],
    ['Moment od wirników', `${fmt(Math.abs(s.torque), 1)} N·m`],
    ['Moc na wale', `${fmt(Math.max(0, s.power), 0)} W`],
    ['Prędkość marszu', `${fmt(s.speed, 2)} m/s`],
    ['Droga', `${fmt(s.dist, 1)} m`],
    ['Stopy na piasku', `${feetDown()} / ${model.info.legs}`],
    ['Masa maszyny', `${fmt(model.info.mass, 0)} kg`],
  ];
  $('bStats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
  if (window.LabPerf) window.LabPerf.modelRows([['Bryły', String(sim.world.bodies.length)], ['Sworznie', String(sim.world.pins.length)], ['Hitboksy', String(sim.world.bodies.reduce((a, b) => a + b.colliders.length, 0))],
    ['Fizyka na klatkę', `${fmt(stepMs, 1)} ms (40 podkroków)`], ['Rozjazd sworzni (maks.)', `${fmt(maxGap * 1000, 1)} mm`]]);
  status(paused ? 'Pauza' : S.wind < 0.5 ? 'Bez wiatru — maszyna stoi' : Math.abs(rpm) < 1 ? 'Wiatr za słaby, żeby ruszyć wał' : `Idzie — ${fmt(Math.abs(rpm) / 60 * model.info.stride / model.info.duty, 2)} m/s bez poślizgu stóp, ${fmt(s.speed, 2)} m/s naprawdę`);
}
const status = (t) => { $('status').textContent = t || ''; };

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, 1, 0), dist: 9, yaw: 0.9, pitch: 0.25 };
const CAMS = {
  'Z ukosa': { yaw: 0.9, pitch: 0.25, dist: 9 }, 'Z boku': { yaw: 0, pitch: 0.08, dist: 8 }, 'Z przodu': { yaw: Math.PI / 2, pitch: 0.12, dist: 8 },
  'Z góry': { yaw: 0.2, pitch: 1.3, dist: 10 }, 'Nogi z bliska': { yaw: 0.15, pitch: 0.05, dist: 3.2, dy: -0.6 },
};
const setCam = (v) => { Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist }); const f = sim.frame.x; orbit.target.set(f[0], f[1] - 0.5 + (v.dy || 0), f[2]); };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => setCam(v); return b; }));
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(-0.05, Math.min(1.52, orbit.pitch + dy * 0.004));
});
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(60, Math.max(1.5, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
const held = new Set(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
function moveKeys(dt) {
  if (!held.size) return;
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
  if (!f && !s) return;
  if (S.follow) { S.follow = false; $('follow').checked = false; save(); }
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x);
  const v = Math.max(1, orbit.dist) * 0.8 * dt;
  orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
}

/* ---------------- UI ---------------- */
const show = { wind: (v) => `${fmt(v)} m/s`, windDir: (v) => `${v}°`, rough: (v) => `${Math.round(v * 100)} cm` };
for (const k of ['wind', 'windDir', 'rough']) {
  $(k).value = S[k]; $(k + 'V').textContent = show[k](S[k]);
  $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = show[k](S[k]); save(); if (k === 'rough') { buildBeach(); build(); } };
}
$('debug').checked = S.debug; $('debug').onchange = () => { S.debug = $('debug').checked; meshes.hitboxes.visible = S.debug; save(); };
$('follow').checked = S.follow; $('follow').onchange = () => { S.follow = $('follow').checked; save(); };
const setPause = (p) => { paused = p; $('pause').classList.toggle('on', p); $('pause').textContent = p ? 'Wznów' : 'Pauza'; stats(); };
$('pause').onclick = () => setPause(!paused);
$('reset').onclick = () => build();
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: w.label || k })));
$('weather').value = S.weather;
$('weather').onchange = () => { S.weather = $('weather').value; const w = WEATHER[S.weather].wind; if (Number.isFinite(w)) { S.wind = Math.min(20, w); $('wind').value = S.wind; $('windV').textContent = show.wind(S.wind); } sky(); save(); };
for (const k of ['sunEl', 'sunAz']) { $(k).value = S[k]; $(k + 'V').textContent = S[k] + '°'; $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + '°'; sky(); save(); }; }
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); }
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel'));
  if (e.code === 'KeyR') build();
  if (e.code === 'Space') { e.preventDefault(); setPause(!paused); }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
});

// StrandbeestApi.wind(m/s, kierunek°), rough(m), reset(), pause(bool), state(), run(sekundy) — kroki bez rysowania,
// view(target, dist, yaw, pitch)
window.StrandbeestApi = {
  wind(v, dir = S.windDir) { S.wind = v; S.windDir = dir; $('wind').value = v; $('windDir').value = dir; $('windV').textContent = show.wind(v); $('windDirV').textContent = show.windDir(dir); return windVec(); },
  rough(r) { S.rough = r; $('rough').value = r; $('roughV').textContent = show.rough(r); buildBeach(); build(); return r; },
  reset() { build(); return this.state(); },
  pause(p = true) { setPause(p); },
  state: () => ({ ...sim.state, rpm: -sim.state.omega * 60 / (2 * Math.PI), feet: feetDown(), mass: model.info.mass, stepMs, maxGap, x: sim.frame.x.slice(), q: sim.frame.q.slice() }),
  run(sec = 1) { for (let t = 0; t < sec; t += H) simStep(); sync(); return this.state(); },
  view(target, dist = 9, yaw = 0.9, pitch = 0.25) { S.follow = false; $('follow').checked = false; if (target) orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
  get sim() { return sim; },
};
// doktor modeli: złożenie maszyny — każda bryła to osobny model (sprawdzenie „clash”: czy części nie wchodzą jedna w drugą)
window.LabScene = {
  root: () => meshes.root,
  components: () => Object.values(meshes.groups),
  prepare() { meshes.hitboxes.visible = false; meshes.root.updateMatrixWorld(true); },
};

sky(); buildBeach(); build(); setCam(CAMS['Z ukosa']); stats();
requestAnimationFrame(loop);
