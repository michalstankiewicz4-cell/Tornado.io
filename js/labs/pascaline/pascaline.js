// Laboratorium Pascaline: uproszczony kalkulator Pascala (3 kolumny) na stole. Model: js/models/mech/pascaline/
// (pascaline.js — bryły, kapsuły, sworznie, sprężyny; pascaline-mesh.js — wygląd). Fizyka: js/behaviors/mech/rigid.js
// (XPBD: sworznie, sprężyny, styk kapsuł z tarciem) i js/behaviors/mech/pascaline.js (rysik w ręce, odczyt cyfr,
// ręka skryptowa do zerowania). Rysik prowadzi mysz; ruch kół wynika tylko ze styku brył. Dla AI: PascalineApi.
// Dla doktora modeli: LabScene (sprawdzenie „clash” złożenia).
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, WEATHER } from '../../core/stage.js';
import { makeMaterial } from '../../render/materials/matkit.js';
import { buildPascaline, DIM } from '../../models/mech/pascaline/pascaline.js';
import { buildPascalineMeshes } from '../../models/mech/pascaline/pascaline-mesh.js';
import { createPascaline } from '../../behaviors/mech/pascaline.js';
import { loadState } from '../shared/saved.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.pascaline.v1';
const S = loadState(KEY, { mode: 'add', alpha: 0.55, debug: false, weather: 'fair', sunEl: 42, sunAz: 210 },
  { mode: ['add', 'sub'], alpha: (v) => v >= 0.1 && v <= 1, weather: Object.keys(WEATHER), sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360 });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };

const stage = createStage($('view'), { shadow: 2048, far: 400 });
const { scene, camera, renderer } = stage;
camera.near = 0.005; camera.updateProjectionMatrix();
// stół: blat z dębu
const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.9), makeMaterial({ kind: 'wood', color: '#9a7449', color2: '#5e4128', tile: 1.6, roughness: 0.55, metalness: 0, planks: 6, grain: 0.6, wear: 0.08, dirt: 0.06 }, { res: 1024 }).material);
desk.position.set(0, -0.021, 0); desk.receiveShadow = true; scene.add(desk);

/* ---------------- maszyna ---------------- */
let model = null, P = null, meshes = null, paused = false;
const bodyMesh = [];
function build() {
  if (meshes) { scene.remove(meshes.root); meshes.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  model = buildPascaline();
  P = createPascaline({ model });
  meshes = buildPascalineMeshes(model); scene.add(meshes.root);
  bodyMesh.length = 0;
  for (const b of P.world.bodies) if (meshes.groups[b.name]) bodyMesh.push([b, meshes.groups[b.name]]);
  meshes.hitboxes.visible = S.debug; meshes.setAlpha(S.alpha); meshes.setBar(S.mode); meshes.tickBar(10);
  sync(); stats();
}
const _q = new THREE.Quaternion(), _p = new THREE.Vector3();
function sync() {
  for (const [b, g] of bodyMesh) { g.position.set(b.x[0], b.x[1], b.x[2]); g.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]); }
  if (S.debug) for (const h of meshes.hitboxes.children) {
    const g = meshes.groups[h.userData.part]; if (!g) continue;
    _p.copy(h.userData.local.p).applyQuaternion(g.quaternion).add(g.position); h.position.copy(_p);
    _q.copy(g.quaternion).multiply(h.userData.local.q); h.quaternion.copy(_q);
  }
}

/* ---------------- pętla: stały krok 1/60 s ---------------- */
const H = 1 / 60;
let last = performance.now(), acc = 0, statT = 0, stepMs = 0;
function simStep() { const t0 = performance.now(); P.step(H); stepMs = stepMs * 0.9 + (performance.now() - t0) * 0.1; }
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) { acc += dt; let n = 0; while (acc >= H && n < 2) { simStep(); acc -= H; n++; } if (acc > H) acc = H; }
  sync(); meshes.tickBar(dt);
  if ((statT += dt) > 0.2) { statT = 0; stats(); }
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  stage.follow(orbit.target, 0.5);
  stage.render();
  requestAnimationFrame(loop);
}

/* ---------------- odczyty ---------------- */
const shown = () => (S.mode === 'sub' ? 999 - P.value() : P.value());
const pad = (v) => String(v).padStart(3, '0');
function stats() {
  const d = P.digits();
  const rows = [
    ['Okienka', `${pad(shown())}${S.mode === 'sub' ? ' (dopełnienie)' : ''}`],
    ['Kolumny', `setki ${d[2]} · dziesiątki ${d[1]} · jednostki ${d[0]}`],
    ['Stan kół (dodawanie)', pad(P.value())],
    ['Rysik', P.stylus.down ? `między szprychami, nacisk ${P.stylus.force.toFixed(1)} N` : 'uniesiony'],
  ];
  $('bStats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
  if (window.LabPerf) window.LabPerf.modelRows([['Bryły', String(P.world.bodies.length)], ['Sworznie', String(P.world.pins.length)], ['Sprężyny', String(P.world.springs.length)],
    ['Pary styku', String(P.world.contacts.length)], ['Kapsuły', String(P.world.bodies.reduce((a, b) => a + b.shapes.length, 0))], ['Fizyka na klatkę', `${stepMs.toFixed(1)} ms (40 podkroków)`]]);
  status(paused ? 'Pauza' : P.hand.busy ? 'Zerowanie — ręka prowadzi rysik' : writing ? 'Prowadź rysik zgodnie ze wskazówkami do ogranicznika' : `Okienka: ${pad(shown())}`);
}

/* ---------------- kamera i rysik ---------------- */
const orbit = { target: new THREE.Vector3(0, 0.05, 0), dist: 0.42, yaw: 0.0, pitch: 0.75 };
const CAMS = {
  'Z góry, ukośnie': { yaw: 0, pitch: 0.75, dist: 0.42, t: [0, 0.05, 0] }, 'Okienka': { yaw: 0, pitch: 0.12, dist: 0.32, t: [0, 0.055, 0.03] },
  'Z góry': { yaw: 0, pitch: 1.45, dist: 0.36, t: [0, 0.06, 0] }, 'Przeniesienie': { yaw: 0.6, pitch: 0.55, dist: 0.16, t: [0.045, 0.025, -0.015] },
  'Z boku': { yaw: Math.PI / 2, pitch: 0.25, dist: 0.4, t: [0, 0.05, 0] },
};
const setCam = (v) => { Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist }); orbit.target.set(...v.t); };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => setCam(v); return b; }));
const cv = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DIM.ys);
function onPlane(e) {
  const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hit) ? hit : null;
}
const nearWheel = (p) => p && model.info.Xc.some((cx) => Math.hypot(p.x - cx, p.z) < 0.040);
let drag = null, writing = false;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  const p = onPlane(e); cv.setPointerCapture(e.pointerId);
  if (e.button === 0 && !P.hand.busy && nearWheel(p)) { writing = true; P.stylus.set(p.x, p.z, true); cv.classList.add('writing'); return; }
  drag = { x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', (e) => {
  const p = onPlane(e);
  if (writing) { if (p) P.stylus.set(p.x, p.z, true); return; }
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(0.02, Math.min(1.52, orbit.pitch + dy * 0.004)); return; }
  if (p && !P.hand.busy) { P.stylus.set(p.x, p.z, false); cv.classList.toggle('stylus', nearWheel(p)); }   // rysik w powietrzu za kursorem
});
cv.addEventListener('pointerup', (e) => {
  if (writing) { const p = onPlane(e); const w = P.stylus.want; P.stylus.set(p ? p.x : w[0], p ? p.z : w[2], false); writing = false; cv.classList.remove('writing'); }
  drag = null;
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(3, Math.max(0.08, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
const held = new Set(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
function moveKeys(dt) {
  if (!held.size) return;
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
  if (!f && !s) return;
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x);
  const v = orbit.dist * 0.8 * dt; orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
}

/* ---------------- UI ---------------- */
function setMode(m) { S.mode = m; save(); for (const b of document.querySelectorAll('#mode button')) b.classList.toggle('on', b.dataset.mode === m); meshes.setBar(m); stats(); }
for (const b of document.querySelectorAll('#mode button')) b.onclick = () => setMode(b.dataset.mode);
$('zero').onclick = () => { if (!P.hand.busy) P.hand.zero(); };
const fmtA = (a) => `${Math.round(a * 100)} %`;
$('alpha').value = S.alpha; $('alphaV').textContent = fmtA(S.alpha);
$('alpha').oninput = () => { S.alpha = +$('alpha').value; $('alphaV').textContent = fmtA(S.alpha); meshes.setAlpha(S.alpha); save(); };
$('debug').checked = S.debug; $('debug').onchange = () => { S.debug = $('debug').checked; meshes.hitboxes.visible = S.debug; save(); };
const setPause = (p) => { paused = p; $('pause').classList.toggle('on', p); $('pause').textContent = p ? 'Wznów' : 'Pauza'; stats(); };
$('pause').onclick = () => setPause(!paused);
$('reset').onclick = () => build();
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: w.label || k })));
$('weather').value = S.weather; $('weather').onchange = () => { S.weather = $('weather').value; sky(); save(); };
for (const k of ['sunEl', 'sunAz']) { $(k).value = S[k]; $(k + 'V').textContent = S[k] + '°'; $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + '°'; sky(); save(); }; }
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); }
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel'));
  if (e.code === 'KeyR') build();
  if (e.code === 'KeyZ' && !P.hand.busy) P.hand.zero();
  if (e.code === 'Space') { e.preventDefault(); setPause(!paused); }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
});

// PascalineApi.dial(kolumna 0–2, n) / number(v) / zero() — ręka skryptowa prowadzi rysik (ten sam mechanizm co mysz);
// mode('add' | 'sub'), state(), run(sekundy) — kroki bez rysowania (czeka też na rękę), steps(n) — n klatek,
// view(target, dist, yaw, pitch)
window.PascalineApi = {
  dial(c, n) { P.hand.dial(c, n); return this; }, number(v) { P.hand.number(v); return this; }, zero() { P.hand.zero(); return this; },
  mode(m) { setMode(m); return S.mode; }, reset() { build(); return this.state(); }, pause(p = true) { setPause(p); },
  state: () => ({ shown: shown(), value: P.value(), digits: P.digits(), mode: S.mode, busy: P.hand.busy, stylusDown: P.stylus.down, force: P.stylus.force, offsets: P.cols.map((_, c) => P.offset(c)), stepMs }),
  run(sec = 1) { for (let t = 0; t < sec; t += H) simStep(); let guard = 0; while (P.hand.busy && guard++ < 3600) simStep(); sync(); return this.state(); },
  steps(n = 1) { for (let i = 0; i < n; i++) simStep(); sync(); return this.state(); },   // n klatek bez czekania na rękę
  view(target, dist = 0.42, yaw = 0, pitch = 0.75) { if (target) orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
  get sim() { return P; },
};
window.LabScene = {
  root: () => meshes.root,
  components: () => [...Object.values(meshes.groups), meshes.box],
  prepare() { meshes.hitboxes.visible = false; meshes.root.updateMatrixWorld(true); },
};

sky(); build(); setMode(S.mode); setCam(CAMS['Z góry, ukośnie']);
requestAnimationFrame(loop);
