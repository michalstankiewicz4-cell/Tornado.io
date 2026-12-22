// Gołąb skalny (właściciel, 2026-12-22: „może teraz ptaka, chyba gołąb”): dorosły osobnik na ziemi i w powietrzu — stoi,
// dziobie, idzie (kiwa głową), leci, szybuje; kamera podąża za nim, ziemia przesuwa się pod nim bez końca. Model:
// js/models/life/creatures/pigeon.js, ruch: js/models/life/move/bird.js, liczby i źródła: docs/labs/pigeon.md.
// Dla AI: PigeonApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { LifeKit } from '../../models/life/lifekit.js';
import '../../models/life/creatures/pigeon.js';
import { makeBoneView } from '../shared/bone-view.js';
import { loadState } from '../shared/saved.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.pigeon.v1';
const LIGHTS = { day: ['Dzień', 'Day'], dusk: ['Zmierzch', 'Dusk'] };
const WALK = [0.1, 0.7, 0.01], FLY = [6, 20, 0.5];   // zakresy prędkości (m/s): chód, lot
const ACTS = { stand: {}, peck: {}, walk: { range: WALK, key: 'walk' }, fly: { range: FLY, key: 'fly' }, glide: { range: FLY, key: 'fly' } };
const TEMPO = [[1, '1×'], [0.25, '¼×'], [0.1, '⅒×'], [0.04, '1/25×']];   // tempo oglądania: zwalnia cały czas sceny, liczby zostają prawdziwe
const inR = (R) => (v) => v >= R[0] && v <= R[1];
const S = loadState(KEY, { act: 'walk', walk: 0.3, fly: 11, seed: 1, light: 'day', cam: 'persp', bones: false, tempo: 1 },
  { act: Object.keys(ACTS), walk: inR(WALK), fly: inR(FLY), seed: (v) => Number.isInteger(v) && v > 0, light: Object.keys(LIGHTS), cam: ['persp', 'iso'], bones: (v) => typeof v === 'boolean', tempo: TEMPO.map((t) => t[0]) });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const num = (v, d) => v.toLocaleString(T('pl', 'en'), { minimumFractionDigits: d, maximumFractionDigits: d });
translateDom();

/* ---------------- scena ---------------- */
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), persp = new THREE.PerspectiveCamera(30, 1, 0.02, 80), iso = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
let camera = persp;
const look = new LookPipeline(renderer); look.set({ ...LOOK_PRESETS.clean, tone: 1, exposure: 1.0, bloom: 0.1, vignette: 0.25, grain: 0.03 });
const pmrem = new THREE.PMREMGenerator(renderer);
function skyEnv(top, hor, ground, sunCol, I) {
  const room = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 24), n = g.attributes.position.count, col = new Float32Array(n * 3), a = new THREE.Color(top), b = new THREE.Color(hor), d = new THREE.Color(ground), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i) / 10; c.copy(b); if (y > 0) c.lerp(a, Math.sqrt(y)); else c.lerp(d, Math.min(1, -y * 8)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); room.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(sunCol).multiplyScalar(I) })); sun.position.set(-4.5, 6, 4); room.add(sun);
  const rt = pmrem.fromScene(room, 0.01); room.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); return rt;
}
// ziemia: piaszczysta gleba — ziarno i nierówności z szumu (barwa i wypukłość), 0,5 m na powtórzenie; koło przesuwa się za ptakiem skokami co 0,5 m
const ground = (() => {
  const N = 1024, a = new Float32Array(N * N), r = LifeKit.util.rng(5);
  for (const [cells, amp] of [[8, 0.35], [32, 0.3], [128, 0.25], [512, 0.35]]) {
    const g = new Float32Array(cells * cells).map(() => r()), k = cells / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * k, v = y * k, i = u | 0, j = v | 0, f = u - i, h = v - j, fx = f * f * (3 - 2 * f), fy = h * h * (3 - 2 * h), i1 = (i + 1) % cells, j1 = (j + 1) % cells;
      a[y * N + x] += amp * ((g[j * cells + i] * (1 - fx) + g[j * cells + i1] * fx) * (1 - fy) + (g[j1 * cells + i] * (1 - fx) + g[j1 * cells + i1] * fx) * fy); }
  }
  const mk = (fn, srgb) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N); for (let i = 0; i < N * N; i++) { const p = fn(a[i] / 1.25); d.data[i * 4] = p[0]; d.data[i * 4 + 1] = p[1]; d.data[i * 4 + 2] = p[2]; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(160, 160); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ map: mk((v) => [118 + 90 * v, 96 + 76 * v, 68 + 58 * v], true), bumpMap: mk((v) => [255 * v, 255 * v, 255 * v]), bumpScale: 1.2, roughness: 0.96 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
})();
const sun = new THREE.DirectionalLight(0xffffff, 3), fill = new THREE.HemisphereLight(0xbcd0ea, 0x8a7256, 0.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.0006; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -0.42, right: 0.42, top: 0.42, bottom: -0.42, near: 0.1, far: 8 }); sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, sun.target, fill);
let envRT = null;
function setLight(k) {
  S.light = k; save(); if (envRT) envRT.dispose();
  if (k === 'day') { envRT = skyEnv('#5f8fd0', '#dfe6ea', '#8f7a5e', '#fff2dc', 12); scene.background = new THREE.Color('#cfd6d8'); sun.color.set('#fff1dc'); sun.intensity = 3.4; fill.intensity = 0.35; scene.environmentIntensity = 0.8; }
  else { envRT = skyEnv('#1b2a4c', '#c98a5c', '#4a3c30', '#ffb070', 5); scene.background = new THREE.Color('#7f6a62'); sun.color.set('#ffb57c'); sun.intensity = 1.7; fill.intensity = 0.2; scene.environmentIntensity = 0.7; }
  scene.fog = new THREE.Fog(scene.background, 3, 14); scene.environment = envRT.texture;
  for (const b of document.querySelectorAll('#lightSeg button')) b.classList.toggle('on', b.dataset.l === k);
}

/* ---------------- gołąb ---------------- */
const walker = new THREE.Group(); walker.rotation.order = 'YXZ'; scene.add(walker);
const CURV = { ground: 1 / 2.5, air: 1 / 22 };   // skręt w lewo: promień 2,5 m na ziemi, 22 m w powietrzu
let bird = null, time = 0, dist = 0;
function build() {
  const q = bird && bird.q; if (bird) bird.dispose();
  bird = LifeKit.build('pigeon', { seed: S.seed }); if (q) bird.q = q;
  walker.add(bird.group); bird.animate(time, 0, state()); info(); setUI();
}
const flying = () => S.act === 'fly' || S.act === 'glide', speed = () => (ACTS[S.act].key ? S[ACTS[S.act].key] : 0);
const boneView = makeBoneView(scene);
function setBones(on) { S.bones = on; save(); $('bones').classList.toggle('on', on); }
$('bones').onclick = () => setBones(!S.bones);
const state = () => ({ act: S.act, speed: speed(), curv: flying() || (bird && bird.q && bird.q.v > 0.9) ? CURV.air : CURV.ground });
function step(dt) {
  time += dt; bird.animate(time, dt, state()); const q = bird.q, d = q.v * dt; dist += d;
  walker.rotation.y += d * q.curv; walker.rotation.z = -q.bank;
  walker.position.x += Math.sin(walker.rotation.y) * d; walker.position.z += Math.cos(walker.rotation.y) * d; walker.position.y = q.h;
  // daleko od początku układu wracamy o pełne powtórzenia ziemi (0,5 m) — obraz się nie zmienia, liczby zostają małe
  if (Math.abs(walker.position.x) > 200) walker.position.x -= Math.sign(walker.position.x) * 200; if (Math.abs(walker.position.z) > 200) walker.position.z -= Math.sign(walker.position.z) * 200;
}
function setTempo(v) { S.tempo = v; save(); setUI(); }
function setAct(a) { const was = flying(); S.act = a; save(); setUI(); if (was !== flying()) fit(); }

/* ---------------- okna ---------------- */
function setUI() {
  for (const b of document.querySelectorAll('#acts button')) b.classList.toggle('on', b.dataset.a === S.act);
  const A = ACTS[S.act], sp = $('speed'), R = A.range || WALK; Object.assign(sp, { min: R[0], max: R[1], step: R[2], disabled: !A.range }); sp.value = A.range ? speed() : S.walk; $('speedOut').textContent = `${num(+sp.value * 3.6, 1)} km/h`;
  const seed = el('input', { type: 'number', min: 1, max: 99999, step: 1, value: S.seed }); seed.onchange = () => { S.seed = Math.max(1, Math.round(+seed.value || 1)); save(); build(); };
  const lseg = el('div', { className: 'seg', id: 'lightSeg' }); for (const [id, [pl, en]] of Object.entries(LIGHTS)) { const b = el('button', { type: 'button', textContent: T(pl, en), className: id === S.light ? 'tBtn on' : 'tBtn' }); b.dataset.l = id; b.onclick = () => setLight(id); lseg.append(b); }
  const tseg = el('div', { className: 'seg', id: 'tempoSeg' }); for (const [v, name] of TEMPO) { const b = el('button', { type: 'button', textContent: name, className: v === S.tempo ? 'tBtn on' : 'tBtn' }); b.dataset.t = v; b.onclick = () => setTempo(v); tseg.append(b); }
  $('pigSet').replaceChildren(el('h3', { textContent: T('Tempo', 'Playback speed') }), tseg, el('div', { className: 'row' }, el('span', { textContent: T('Osobnik nr', 'Individual no.') }), seed, el('span')), el('h3', { textContent: T('Światło', 'Light') }), lseg);
}
function info() {
  const i = bird.info, mm = (v, d = 0) => `${num(v * 1000, d)} mm`, rows = [[T('Długość dziób–ogon', 'Bill to tail'), mm(i.length)], [T('Rozpiętość skrzydeł', 'Wingspan'), mm(i.span)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 0)} g`], [T('Złożone skrzydło', 'Folded wing'), mm(i.wing)], [T('Ogon', 'Tail'), mm(i.tail)], [T('Skok', 'Tarsus'), mm(i.tarsus)], [T('Dziób', 'Bill'), mm(i.bill)]];
  const live = el('div', { className: 'stats', id: 'live' });
  $('pigInfo').replaceChildren(el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])), el('h3', { textContent: T('Teraz', 'Now') }), live);
}
const GAIT = { stand: ['stoi', 'standing'], peck: ['dziobie', 'pecking'], walk: ['idzie', 'walking'], start: ['startuje', 'taking off'], fly: ['leci', 'flying'], glide: ['szybuje', 'gliding'], land: ['ląduje', 'landing'] };
function status() {
  const q = bird.q; if (!q || !q.G) return; const mv = q.v > 0.01, wk = q.gait === 'walk', a = q.air > 0.5;
  $('status').textContent = `${T(...GAIT[q.gait])}${mv ? ` · ${num(q.v * 3.6, 1)} km/h` : ''}`;
  const rows = a ? [[T('Uderzenia skrzydeł na sekundę', 'Wingbeats per second'), num(q.wf, 1)], [T('Wysokość', 'Height'), `${num(q.h, 1)} m`], [T('Przechył w zakręcie', 'Bank angle'), `${num(q.bank * 180 / Math.PI, 0)}°`]]
    : [[T('Kroki na sekundę', 'Steps per second'), wk ? num(q.G.f, 1) : '—'], [T('Długość kroku', 'Step length'), wk ? `${num(q.G.step * 1000, 0)} mm` : '—'], [T('Głowa', 'Head'), wk ? (q.hold ? T('stoi w miejscu', 'held still') : T('wyrzut', 'thrust')) : '—']];
  rows.push([T('Przebyta droga', 'Distance covered'), `${num(dist, 1)} m`]);
  const L = $('live'); if (L) L.replaceChildren(...rows.flatMap(([x, y]) => [el('span', { textContent: x }), el('b', { textContent: y })]));
}
for (const b of document.querySelectorAll('#acts button')) b.onclick = () => setAct(b.dataset.a);
$('speed').oninput = () => { const k = ACTS[S.act].key; if (!k) return; S[k] = +$('speed').value; $('speedOut').textContent = `${num(S[k] * 3.6, 1)} km/h`; save(); };

/* ---------------- kamera ---------------- */
const orbit = { dist: 0.85, yaw: 0.9, pitch: 0.2, up: 0.1 }, target = new THREE.Vector3();
const ISO_PITCH = Math.atan(Math.SQRT1_2);   // rzut izometryczny: 35,26° nad poziom, boki pod 45°
let isoYaw = Math.PI / 4;
function fit() { Object.assign(orbit, { dist: (S.cam === 'iso' ? 1.15 : 1) * (flying() ? 1.75 : 0.85), yaw: 0.9, pitch: flying() ? 0.12 : 0.2, up: 0.1 }); isoYaw = Math.PI / 4; }
function setCam(c) { S.cam = c; camera = c === 'iso' ? iso : persp; save(); fit(); for (const b of document.querySelectorAll('#camSeg button')) b.classList.toggle('on', b.dataset.c === c); }
for (const b of document.querySelectorAll('#camSeg button')) b.onclick = () => setCam(b.dataset.c);
$('fit').onclick = fit;
const cv = renderer.domElement; let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; if (S.cam === 'iso') isoYaw -= (e.clientX - drag.x) * 0.006; else orbit.yaw -= (e.clientX - drag.x) * 0.006; if (S.cam !== 'iso') orbit.pitch = Math.max(flying() ? -0.6 : 0.02, Math.min(1.5, orbit.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(4, Math.max(0.15, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); persp.aspect = v.w / v.h; persp.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true, tick = 0;
function draw() {
  const isIso = S.cam === 'iso', y = isIso ? isoYaw : orbit.yaw + walker.rotation.y, pit = isIso ? ISO_PITCH : orbit.pitch, c = Math.cos(pit), D = isIso ? 4 : orbit.dist, half = orbit.dist * Math.tan(persp.fov * Math.PI / 360);
  if (isIso) { Object.assign(iso, { left: -half * persp.aspect, right: half * persp.aspect, top: half, bottom: -half }); iso.updateProjectionMatrix(); }
  target.copy(walker.position); target.y += orbit.up;
  camera.position.set(target.x + Math.sin(y) * c * D, Math.max(0.01, target.y + Math.sin(pit) * D), target.z + Math.cos(y) * c * D); camera.lookAt(target);
  ground.position.set(Math.round(target.x * 2) / 2, 0, Math.round(target.z * 2) / 2);
  sun.target.position.copy(target); sun.position.copy(target).addScaledVector(_sun, 3);
  const px = 2 * half / renderer.domElement.height;
  boneView.update(S.bones, walker, bird.skeleton, bird.tips, px);
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
const _sun = new THREE.Vector3(-0.75, 1.0, 0.65);
function loop(now) { requestAnimationFrame(loop); if (!running) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt * S.tempo); draw(); if (++tick % 12 === 0) status(); }

// PigeonApi: act(id, prędkość?), set({ seed, light }), state(), view(dist, yaw, pitch, up), cam('persp' | 'iso'),
// bones(true) — szkielet, tempo(1 | 0.25 | 0.1 | 0.04), advance(sekundy), pause(true), frame() — jedna klatka, object() — model
window.PigeonApi = {
  acts: () => Object.keys(ACTS), act(a, v) { setAct(a); if (v && ACTS[a].key) { S[ACTS[a].key] = v; setUI(); } }, set(o = {}) { if (o.seed) { S.seed = o.seed; save(); build(); } if (o.light) setLight(o.light); return this.state(); },
  state: () => { const q = bird.q; return { ...S, gait: q.gait, v: q.v, h: q.h, bank: q.bank, wf: q.wf, wp: q.wp, step: q.G, dist, info: bird.info }; },
  view(d = 0.85, yaw = 0.9, pitch = 0.2, up = 0.1) { Object.assign(orbit, { dist: d, yaw, pitch, up }); }, advance(sec) { for (let t = 0; t < sec; t += 1 / 120) step(1 / 120); status(); }, pause(on) { running = !on; last = performance.now(); }, frame() { draw(); }, cam: setCam, bones: setBones, tempo: setTempo, object: () => bird, walker,
};
build(); setLight(S.light); setCam(S.cam); setBones(S.bones); step(0.001);
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.pigeon.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return; for (const w of ['info', 'camera', 'perf']) W.show(w, false); W.show('settings', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
