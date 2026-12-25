// Wspólna strona laboratorium zwierzęcia (gołąb, kura, kaczka, wiewiórka): scena, kamera normalna / izo, szkielet, tempo,
// okna, pasek. Zwierzę opisuje cfg z pliku strony (js/labs/<zwierzę>/<zwierzę>.js):
//   id — nazwa w LifeKit i w zapisie ustawień (key — inna nazwa zapisu: druga strona z tym samym zwierzęciem); api — nazwa API na window (np. PigeonApi); size — ile razy większy od gołębia;
//   acts — czynności { id: { range: [min, max, krok] (m/s), key, air, water } }; defaults — { act, <key>: prędkość };
//   gaits — nazwy stanów; info(i, mm) — wiersze o osobniku; live(q, num) — wiersze „Teraz”; params(S) — parametry modelu;
//   A.fmt(v) — napis przy suwaku (domyślnie km/h); setup(ctx) — własna scena (gałąź, liście), zwraca { light(k), step(dt) };
//   groundY — wysokość ziemi; sizeOf(zwierzę) → [size, up] — wielkość kadru liczona po każdej budowie (zwierzę z DNA);
//   fresh — po przebudowie ruch zaczyna się od stania (inne ciało);
//   window — okno otwarte przy pierwszej wizycie (domyślnie settings);
//   curv — { ground, air } (1/m); extra(S, api) — własne pola okna ustawień; onDraw(zwierzę, px) — przed klatką.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { LifeKit } from '../../models/life/lifekit.js';
import { makeBoneView } from './bone-view.js';
import { loadState } from './saved.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
export function animalLab(cfg) {
const KEY = `tornado.${cfg.key || cfg.id}.v1`; let Z = cfg.size || 1;
const LIGHTS = { day: ['Dzień', 'Day'], dusk: ['Zmierzch', 'Dusk'] };
const ACTS = cfg.acts;
const TEMPO = [[1, '1×'], [0.25, '¼×'], [0.1, '⅒×'], [0.04, '1/25×']];   // tempo oglądania: zwalnia cały czas sceny, liczby zostają prawdziwe
const inR = (R) => (v) => v >= R[0] && v <= R[1];
const keys = {}; for (const a of Object.values(ACTS)) if (a.key) keys[a.key] = inR(a.range);
const S = loadState(KEY, { seed: 1, light: 'day', cam: 'persp', bones: false, tempo: 1, ...cfg.defaults },
  { act: Object.keys(ACTS), ...keys, seed: (v) => Number.isInteger(v) && v > 0, light: Object.keys(LIGHTS), cam: ['persp', 'iso'], bones: (v) => typeof v === 'boolean', tempo: TEMPO.map((t) => t[0]), ...(cfg.checks || {}) });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const num = (v, d) => v.toLocaleString(T('pl', 'en'), { minimumFractionDigits: d, maximumFractionDigits: d });
translateDom();

/* ---------------- scena ---------------- */
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), persp = new THREE.PerspectiveCamera(30, 1, Math.min(0.02, 0.05 * Z), 80), iso = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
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
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.0006 * Math.min(1, Z); sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -0.42 * Z, right: 0.42 * Z, top: 0.42 * Z, bottom: -0.42 * Z, near: 0.1, far: 8 * Z }); sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, sun.target, fill);
let envRT = null;
function setLight(k) {
  S.light = k; save(); if (envRT) envRT.dispose();
  if (k === 'day') { envRT = skyEnv('#5f8fd0', '#dfe6ea', '#8f7a5e', '#fff2dc', 12); scene.background = new THREE.Color('#cfd6d8'); sun.color.set('#fff1dc'); sun.intensity = 3.4; fill.intensity = 0.35; scene.environmentIntensity = 0.8; }
  else { envRT = skyEnv('#1b2a4c', '#c98a5c', '#4a3c30', '#ffb070', 5); scene.background = new THREE.Color('#7f6a62'); sun.color.set('#ffb57c'); sun.intensity = 1.7; fill.intensity = 0.2; scene.environmentIntensity = 0.7; }
  scene.fog = new THREE.Fog(scene.background, 3 * Z, 14 * Z); scene.environment = envRT.texture; if (own && own.light) own.light(k);
  for (const b of document.querySelectorAll('#lightSeg button')) b.classList.toggle('on', b.dataset.l === k);
}

// woda (czynności z water): tafla na wysokości 0, dno opada pod nią; fale — normalna z dwóch szumów płynących w poprzek
const wet = Object.values(ACTS).some((a) => a.water), pond = { on: 0, mesh: null, map: null };
if (wet) {
  const N = 256, r = LifeKit.util.rng(9), W = Array.from({ length: 26 }, () => { const a = r() * 6.283, k = 2 + Math.floor(r() * r() * 22); return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.283, 1 / (3 + k)]; }), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let gx = 0, gy = 0; for (const [kx, ky, p, a] of W) { const c = Math.cos((kx * x + ky * y) / N * 6.283 + p) * a; gx += kx * c; gy += ky * c; } const i = (y * N + x) * 4, l = Math.hypot(gx, gy, 14); d[i] = 128 - 127 * gx / l; d[i + 1] = 128 - 127 * gy / l; d[i + 2] = 127 + 127 * 14 / l; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(100, 100); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; pond.map = t;
  pond.mesh = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshPhysicalMaterial({ color: '#2f4a44', roughness: 0.08, transparent: true, opacity: 0.72, normalMap: t, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.2 }));
  pond.mesh.rotation.x = -Math.PI / 2; pond.mesh.receiveShadow = true; pond.mesh.visible = false; pond.mesh.renderOrder = 1; scene.add(pond.mesh);
}

/* ---------------- zwierzę ---------------- */
const walker = new THREE.Group(); walker.rotation.order = 'YXZ'; scene.add(walker);
const CURV = cfg.curv;   // skręt w lewo (1 / promień)
let bird = null, time = 0, dist = 0;
function build() {
  const q = bird && bird.q; if (bird) bird.dispose();
  bird = LifeKit.build(cfg.id, { seed: S.seed, ...(cfg.params ? cfg.params(S) : {}) }); if (q && !cfg.fresh) bird.q = q;
  walker.add(bird.group); bird.animate(time, 0, state()); info(); setUI(); if (cfg.sizeOf) resizeTo(cfg.sizeOf(bird));
}
// kadr, cień i mgła na nową wielkość zwierzęcia
function resizeTo([z, up]) {
  cfg.up = up; if (Math.abs(z - Z) < 1e-6) return; Z = z; persp.near = Math.min(0.02, 0.05 * Z); persp.updateProjectionMatrix(); sun.shadow.normalBias = 0.0006 * Math.min(1, Z);
  Object.assign(sun.shadow.camera, { left: -0.42 * Z, right: 0.42 * Z, top: 0.42 * Z, bottom: -0.42 * Z, far: 8 * Math.max(0.6, Z) }); sun.shadow.camera.updateProjectionMatrix(); if (scene.fog) { scene.fog.near = 3 * Z; scene.fog.far = 14 * Z; } fit();
}
const flying = () => !!ACTS[S.act].air, speed = () => (ACTS[S.act].key ? S[ACTS[S.act].key] : 0);
const boneView = makeBoneView(scene);
function setBones(on) { S.bones = on; save(); $('bones').classList.toggle('on', on); }
$('bones').onclick = () => setBones(!S.bones);
const state = () => ({ act: S.act, speed: speed(), sleep: S.act === 'sleep' ? 1 : 0, curv: flying() || (bird && bird.q && bird.q.air > 0.5) ? CURV.air : CURV.ground });
function step(dt) {
  time += dt; bird.animate(time, dt, state()); if (own && own.step) own.step(dt, bird); const q = bird.q, d = q.v * dt; dist += d;
  walker.rotation.y += d * q.curv; walker.rotation.z = -(q.bank || 0);
  walker.position.x += Math.sin(walker.rotation.y) * d; walker.position.z += Math.cos(walker.rotation.y) * d; walker.position.y = q.h || 0;
  if (wet) pond.on += ((ACTS[S.act].water ? 1 : 0) - pond.on) * (1 - Math.exp(-dt * 2.2));
  // daleko od początku układu wracamy o pełne powtórzenia ziemi (0,5 m) — obraz się nie zmienia, liczby zostają małe
  if (Math.abs(walker.position.x) > 200) walker.position.x -= Math.sign(walker.position.x) * 200; if (Math.abs(walker.position.z) > 200) walker.position.z -= Math.sign(walker.position.z) * 200;
}
const _sun = new THREE.Vector3(-0.75, 1.0, 0.65);   // kierunek do słońca
function setTempo(v) { S.tempo = v; save(); setUI(); }
const own = cfg.setup ? cfg.setup({ THREE, scene, renderer, look, sun, fill, sunDir: _sun, S, ground, walker, save, el, T, num, get animal() { return bird; }, orbit: () => orbit, camera: () => camera, setUI: () => setUI() }) : null;
function setAct(a) { const was = flying(); S.act = a; save(); setUI(); if (was !== flying()) fit(); }

/* ---------------- okna ---------------- */
const spd = (v) => (ACTS[S.act].fmt ? ACTS[S.act].fmt(v, num) : `${num(v * 3.6, v < 0.1 ? 2 : 1)} km/h`);
function setUI() {
  for (const b of document.querySelectorAll('#acts button')) b.classList.toggle('on', b.dataset.a === S.act);
  const A = ACTS[S.act], sp = $('speed'), R = A.range || [0, 1, 0.01]; Object.assign(sp, { min: R[0], max: R[1], step: R[2], disabled: !A.range }); sp.value = A.range ? speed() : 0; $('speedOut').textContent = A.range ? spd(+sp.value) : '—';
  const seed = el('input', { type: 'number', min: 1, max: 99999, step: 1, value: S.seed }); seed.onchange = () => { S.seed = Math.max(1, Math.round(+seed.value || 1)); save(); build(); };
  const lseg = el('div', { className: 'seg', id: 'lightSeg' }); for (const [id, [pl, en]] of Object.entries(LIGHTS)) { const b = el('button', { type: 'button', textContent: T(pl, en), className: id === S.light ? 'tBtn on' : 'tBtn' }); b.dataset.l = id; b.onclick = () => setLight(id); lseg.append(b); }
  const tseg = el('div', { className: 'seg', id: 'tempoSeg' }); for (const [v, name] of TEMPO) { const b = el('button', { type: 'button', textContent: name, className: v === S.tempo ? 'tBtn on' : 'tBtn' }); b.dataset.t = v; b.onclick = () => setTempo(v); tseg.append(b); }
  $('aniSet').replaceChildren(...(cfg.extra ? cfg.extra(S, { el, T, num, save, build, $ }) : []), el('h3', { textContent: T('Tempo', 'Playback speed') }), tseg, el('div', { className: 'row' }, el('span', { textContent: T('Osobnik nr', 'Individual no.') }), seed, el('span')), el('h3', { textContent: T('Światło', 'Light') }), lseg);
}
function info() {
  const i = bird.info, mm = (v, d = 0) => `${num(v * 1000, d)} mm`, rows = cfg.info(i, mm, num);
  const live = el('div', { className: 'stats', id: 'live' });
  $('aniInfo').replaceChildren(el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])), el('h3', { textContent: T('Teraz', 'Now') }), live);
}
const GAIT = cfg.gaits;
function status() {
  const q = bird.q; if (!q || !q.G) return; const mv = q.v > 0.01;
  $('status').textContent = `${T(...GAIT[q.gait])}${mv ? ` · ${num(q.v * 3.6, q.v < 0.1 ? 2 : 1)} km/h` : ''}`;
  const rows = cfg.live(q, num); rows.push([T('Przebyta droga', 'Distance covered'), `${num(dist, 1)} m`]);
  const L = $('live'); if (L) L.replaceChildren(...rows.flatMap(([x, y]) => [el('span', { textContent: x }), y instanceof Node ? el('b', {}, y) : el('b', { textContent: y })]));
}
for (const b of document.querySelectorAll('#acts button')) b.onclick = () => setAct(b.dataset.a);
$('speed').oninput = () => { const k = ACTS[S.act].key; if (!k) return; S[k] = +$('speed').value; $('speedOut').textContent = spd(S[k]); save(); };

/* ---------------- kamera ---------------- */
const orbit = { dist: 0.85 * Z, yaw: 0.9, pitch: 0.2, up: 0.1 * Z }, target = new THREE.Vector3();
const ISO_PITCH = Math.atan(Math.SQRT1_2);   // rzut izometryczny: 35,26° nad poziom, boki pod 45°
let isoYaw = Math.PI / 4;
function fit() { Object.assign(orbit, { dist: Z * (S.cam === 'iso' ? 1.15 : 1) * (flying() ? 1.75 : 0.85), yaw: 0.9, pitch: flying() ? 0.12 : 0.2, up: (cfg.up || 0.1) * Z }); isoYaw = Math.PI / 4; }
function setCam(c) { S.cam = c; camera = c === 'iso' ? iso : persp; save(); fit(); for (const b of document.querySelectorAll('#camSeg button')) b.classList.toggle('on', b.dataset.c === c); }
for (const b of document.querySelectorAll('#camSeg button')) b.onclick = () => setCam(b.dataset.c);
$('fit').onclick = fit;
const cv = renderer.domElement; let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; if (S.cam === 'iso') isoYaw -= (e.clientX - drag.x) * 0.006; else orbit.yaw -= (e.clientX - drag.x) * 0.006; if (S.cam !== 'iso') orbit.pitch = Math.max(flying() || cfg.groundY ? -0.6 : 0.02, Math.min(1.5, orbit.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(4 * Z, Math.max(0.15 * Math.min(1, Z), orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); persp.aspect = v.w / v.h; persp.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true, tick = 0;
function draw() {
  const isIso = S.cam === 'iso', y = isIso ? isoYaw : orbit.yaw + walker.rotation.y, pit = isIso ? ISO_PITCH : orbit.pitch, c = Math.cos(pit), D = isIso ? 4 : orbit.dist, half = orbit.dist * Math.tan(persp.fov * Math.PI / 360);
  if (isIso) { Object.assign(iso, { left: -half * persp.aspect, right: half * persp.aspect, top: half, bottom: -half }); iso.updateProjectionMatrix(); }
  target.copy(walker.position); target.y += orbit.up;
  camera.position.set(target.x + Math.sin(y) * c * D, Math.max(cfg.groundY ? -9 : 0.01 * Math.min(1, Z), target.y + Math.sin(pit) * D), target.z + Math.cos(y) * c * D); camera.lookAt(target);
  ground.position.set(Math.round(target.x * 2) / 2, cfg.groundY || 0, Math.round(target.z * 2) / 2);
  if (wet) { ground.position.y = -0.45 * pond.on; pond.mesh.visible = pond.on > 0.01; pond.mesh.position.set(ground.position.x, -0.004 + 0.004 * pond.on, ground.position.z); pond.map.offset.set((time * 0.013) % 1, (time * 0.009) % 1); }
  sun.target.position.copy(target); sun.position.copy(target).addScaledVector(_sun, 3 * Math.min(1, Z));
  const px = 2 * half / renderer.domElement.height;
  if (cfg.onDraw) cfg.onDraw(bird, px); if (own && own.draw) own.draw(bird, px);
  boneView.update(S.bones, walker, bird.skeleton, bird.tips, px);
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { requestAnimationFrame(loop); if (!running) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt * S.tempo); draw(); if (++tick % 12 === 0) status(); }

// API (np. PigeonApi): act(id, prędkość?), set({ seed, light }), state(), view(dist, yaw, pitch, up), cam('persp' | 'iso'),
// bones(true) — szkielet, tempo(1 | 0.25 | 0.1 | 0.04), advance(sekundy), pause(true), frame() — jedna klatka, object() — model
window[cfg.api] = {
  acts: () => Object.keys(ACTS), act(a, v) { setAct(a); if (v && ACTS[a].key) { S[ACTS[a].key] = v; setUI(); } }, set(o = {}) { for (const k in o) if (k in S && k !== 'light') S[k] = o[k]; save(); build(); if (o.light) setLight(o.light); return this.state(); },
  state: () => { const q = bird.q; return { ...S, gait: q.gait, v: q.v, h: q.h, bank: q.bank, wf: q.wf, wp: q.wp, step: q.G, dist, info: bird.info }; },
  view(d = 0.85 * Z, yaw = 0.9, pitch = 0.2, up = 0.1 * Z) { Object.assign(orbit, { dist: d, yaw, pitch, up }); }, advance(sec) { for (let t = 0; t < sec; t += 1 / 120) step(1 / 120); status(); }, pause(on) { running = !on; last = performance.now(); }, frame() { draw(); }, cam: setCam, bones: setBones, tempo: setTempo, object: () => bird, walker,
};
build(); setLight(S.light); setCam(S.cam); setBones(S.bones); step(0.001);
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = `tornado.${cfg.key || cfg.id}.windows.v1`; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return; for (const w of ['info', 'camera', 'perf']) W.show(w, false); W.show(cfg.window || 'settings', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
}
