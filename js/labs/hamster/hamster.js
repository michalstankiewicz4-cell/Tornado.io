// Chomik syryjski (właściciel, 2026-12-22: „zrób proszę chomika z researchu, ale bez dorastania”): dorosły osobnik na
// piaszczystej ziemi — śpi, stoi, węszy, idzie, biegnie (po okręgu, kamera idzie za nim). Model:
// js/models/life/creatures/hamster.js, chód: js/models/life/move/rodent.js, liczby i źródła: docs/labs/hamster.md.
// Dla AI: HamsterApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { LifeKit } from '../../models/life/lifekit.js';
import { HamsterKit } from '../../models/life/creatures/hamster.js';
import { loadState } from '../shared/saved.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.hamster.v1';
const LIGHTS = { day: ['Dzień', 'Day'], dusk: ['Zmierzch', 'Dusk'] };
const ACTS = { sleep: { speed: 0, sleep: 1 }, stand: { speed: 0 }, sniff: { speed: 0, sniff: 1 }, walk: { speed: 0.12 }, run: { speed: 0.6 } };
const S = loadState(KEY, { act: 'sniff', speed: 0.12, morph: 1, hair: 0.01, shells: 24, seed: 1, light: 'day', cam: 'persp', bones: false },
  { act: Object.keys(ACTS), speed: (v) => v >= 0.03 && v <= 0.83, morph: [0, 1], hair: (v) => v >= 0.006 && v <= 0.014, shells: (v) => Number.isInteger(v) && v >= 8 && v <= 40, seed: (v) => Number.isInteger(v) && v > 0, light: Object.keys(LIGHTS), cam: ['persp', 'iso'], bones: (v) => typeof v === 'boolean' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const num = (v, d) => v.toLocaleString(T('pl', 'en'), { minimumFractionDigits: d, maximumFractionDigits: d });
translateDom();

/* ---------------- scena ---------------- */
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), persp = new THREE.PerspectiveCamera(30, 1, 0.01, 30), iso = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 6);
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
// ziemia: piaszczysta gleba — ziarno i nierówności z szumu (barwa i wypukłość), 0,5 m na powtórzenie
const ground = (() => {
  const N = 1024, a = new Float32Array(N * N), r = LifeKit.util.rng(5);
  for (const [cells, amp] of [[8, 0.35], [32, 0.3], [128, 0.25], [512, 0.35]]) {
    const g = new Float32Array(cells * cells).map(() => r()), k = cells / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * k, v = y * k, i = u | 0, j = v | 0, f = u - i, h = v - j, fx = f * f * (3 - 2 * f), fy = h * h * (3 - 2 * h), i1 = (i + 1) % cells, j1 = (j + 1) % cells;
      a[y * N + x] += amp * ((g[j * cells + i] * (1 - fx) + g[j * cells + i1] * fx) * (1 - fy) + (g[j1 * cells + i] * (1 - fx) + g[j1 * cells + i1] * fx) * fy); }
  }
  const mk = (fn, srgb) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N); for (let i = 0; i < N * N; i++) { const p = fn(a[i] / 1.25); d.data[i * 4] = p[0]; d.data[i * 4 + 1] = p[1]; d.data[i * 4 + 2] = p[2]; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.MeshStandardMaterial({ map: mk((v) => [118 + 90 * v, 96 + 76 * v, 68 + 58 * v], true), bumpMap: mk((v) => [255 * v, 255 * v, 255 * v]), bumpScale: 1.2, roughness: 0.96 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
})();
const sun = new THREE.DirectionalLight(0xffffff, 3), fill = new THREE.HemisphereLight(0xbcd0ea, 0x8a7256, 0.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.0006; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -0.16, right: 0.16, top: 0.16, bottom: -0.16, near: 0.1, far: 3 }); sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, sun.target, fill);
let envRT = null;
function setLight(k) {
  S.light = k; save(); if (envRT) envRT.dispose();
  if (k === 'day') { envRT = skyEnv('#5f8fd0', '#dfe6ea', '#8f7a5e', '#fff2dc', 12); scene.background = new THREE.Color('#cfd6d8'); sun.color.set('#fff1dc'); sun.intensity = 3.4; fill.intensity = 0.35; scene.environmentIntensity = 0.8; }
  else { envRT = skyEnv('#1b2a4c', '#c98a5c', '#4a3c30', '#ffb070', 5); scene.background = new THREE.Color('#7f6a62'); sun.color.set('#ffb57c'); sun.intensity = 1.7; fill.intensity = 0.2; scene.environmentIntensity = 0.7; }
  scene.fog = new THREE.Fog(scene.background, 1.2, 3.8); scene.environment = envRT.texture;
  for (const b of document.querySelectorAll('#lightSeg button')) b.classList.toggle('on', b.dataset.l === k);
}

/* ---------------- chomik ---------------- */
const walker = new THREE.Group(); scene.add(walker);
const RING = 0.45;   // promień okręgu, po którym chodzi (m)
let ham = null, ang = 0, time = 0, dist = 0;
function build() {
  const q = ham && ham.q; if (ham) ham.dispose();
  ham = LifeKit.build('hamster', { morph: S.morph, hair: S.hair, shells: S.shells, seed: S.seed }); if (q) ham.q = q;
  walker.add(ham.group); ham.animate(time, 0, state()); info(); setUI();
}
// szkielet: kreska od stawu do stawu nadrzędnego (kości, którymi rusza chód) i kropka w każdym stawie, na wierzchu
// sierści; stopa ma kreskę do poduszek palców, głowa do nosa. Kolory: tułów, lewe nogi, prawe nogi
const boneView = (() => {
  const g = new THREE.Group(), N = 48, mat = () => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false });
  const lines = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), mat(), N), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mat(), N);
  lines.renderOrder = 1000; dots.renderOrder = 1001; for (const m of [lines, dots]) { m.frustumCulled = false; g.add(m); } scene.add(g);
  const COL = { body: new THREE.Color('#ffd36a'), L: new THREE.Color('#5fd0ff'), R: new THREE.Color('#ff7f9a') }, UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), M = new THREE.Matrix4();
  return { group: g, update(px) {
    g.visible = S.bones; if (!S.bones) return;
    walker.updateMatrixWorld(true); const w = Math.max(0.0003, px * 1.3), K = ham.skeleton; let n = 0, k = 0;
    const line = (c) => { d.subVectors(b, a); const l = d.length(); if (l < 1e-6) return; M.compose(a, q.setFromUnitVectors(UP, d.divideScalar(l)), sc.set(w, l, w)); lines.setMatrixAt(n, M); lines.setColorAt(n++, c); };
    for (const o of K.bones) {
      const c = /^(hip|knee|foot)L/.test(o.name) ? COL.L : /^(hip|knee|foot)R/.test(o.name) ? COL.R : COL.body;
      o.getWorldPosition(b); M.compose(b, q.identity(), sc.setScalar(w * 2.4)); dots.setMatrixAt(k, M); dots.setColorAt(k++, c);
      if (o.parent && o.parent.isBone) { o.parent.getWorldPosition(a); line(c); }
    }
    const tip = (o, x, y, z, c) => { o.getWorldPosition(a); o.localToWorld(b.set(x, y, z)); line(c); };
    ham.rig.legs.forEach((l) => tip(l.foot, 0, -l.ank, l.ball, l.foot.name[4] === 'L' ? COL.L : COL.R));
    const h = K.abs.head, s = ham.dims.s; tip(ham.rig.head, 0, 0.0305 * s - h.y, 0.069 * s - h.z, COL.body);
    lines.count = n; dots.count = k; for (const m of [lines, dots]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  } };
})();
function setBones(on) { S.bones = on; save(); $('bones').classList.toggle('on', on); }
$('bones').onclick = () => setBones(!S.bones);
const state = () => { const a = ACTS[S.act]; return { speed: a.speed ? S.speed : 0, sleep: a.sleep || 0, sniff: a.sniff || 0, curv: 1 / RING }; };
function step(dt) {
  time += dt; ham.animate(time, dt, state());
  const d = ham.q.v * dt; dist += d; ang += d / RING;
  // okrąg wokół środka sceny, skręt w lewo (oś X chomika wskazuje środek)
  walker.position.set(RING * Math.sin(ang - Math.PI / 2) + RING, 0, RING * Math.cos(ang - Math.PI / 2)); walker.rotation.y = ang;
}
function setAct(a) { S.act = a; if (ACTS[a].speed) S.speed = ACTS[a].speed; save(); setUI(); }

/* ---------------- okna ---------------- */
function setUI() {
  for (const b of document.querySelectorAll('#acts button')) b.classList.toggle('on', b.dataset.a === S.act);
  $('speed').value = S.speed; $('speed').disabled = !ACTS[S.act].speed; $('speedOut').textContent = `${num(S.speed * 3.6, 1)} km/h`;
  const kinds = el('div', { className: 'kinds' });
  HamsterKit.MORPHS.forEach((m, i) => { const b = el('button', { type: 'button', textContent: T(m.name, m.nameEn), className: i === S.morph ? 'tBtn on' : 'tBtn' }); b.onclick = () => { S.morph = i; save(); build(); }; kinds.append(b); });
  const range = (min, max, st, v, fmt, on) => { const i = el('input', { type: 'range', min, max, step: st, value: v }), o = el('output', { textContent: fmt(v) }); i.oninput = () => { o.textContent = fmt(+i.value); }; i.onchange = () => on(+i.value); return [i, o]; };
  const seed = el('input', { type: 'number', min: 1, max: 99999, step: 1, value: S.seed }); seed.onchange = () => { S.seed = Math.max(1, Math.round(+seed.value || 1)); save(); build(); };
  const lseg = el('div', { className: 'seg', id: 'lightSeg' }); for (const [id, [pl, en]] of Object.entries(LIGHTS)) { const b = el('button', { type: 'button', textContent: T(pl, en), className: id === S.light ? 'tBtn on' : 'tBtn' }); b.dataset.l = id; b.onclick = () => setLight(id); lseg.append(b); }
  $('hamSet').replaceChildren(el('h3', { textContent: T('Umaszczenie', 'Coat') }), kinds,
    el('div', { className: 'row' }, el('span', { textContent: T('Długość włosa', 'Hair length') }), ...range(6, 14, 0.5, S.hair * 1000, (v) => `${num(v, 1)} mm`, (v) => { S.hair = v / 1000; save(); build(); })),
    el('div', { className: 'row' }, el('span', { textContent: T('Warstwy sierści', 'Fur layers') }), ...range(8, 40, 1, S.shells, String, (v) => { S.shells = v; save(); build(); })),
    el('div', { className: 'row' }, el('span', { textContent: T('Osobnik nr', 'Individual no.') }), seed, el('span')),
    el('h3', { textContent: T('Światło', 'Light') }), lseg);
}
function info() {
  const i = ham.info, rows = [[T('Długość z ogonem', 'Length with tail'), `${num(i.length * 1000, 0)} mm`], [T('Masa', 'Mass'), `${num(i.mass * 1000, 0)} g`], [T('Stopa tylna', 'Hind foot'), `${num(i.footLen * 1000, 1)} mm`], [T('Ucho', 'Ear'), `${num(i.ear * 1000, 1)} mm`]];
  const live = el('div', { className: 'stats', id: 'live' });
  $('hamInfo').replaceChildren(el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])), el('h3', { textContent: T('Teraz', 'Now') }), live);
}
const GAIT = { sleep: ['śpi', 'asleep'], stand: ['stoi', 'standing'], walk: ['chód', 'walk'], trot: ['kłus', 'trot'] };
function status() {
  const q = ham.q; if (!q || !q.G) return; const mv = q.v > 0.004;
  $('status').textContent = `${T(...GAIT[q.gait])}${mv ? ` · ${num(q.v * 3.6, 1)} km/h` : ''}`;
  const rows = [[T('Kroki na sekundę', 'Strides per second'), mv ? num(q.G.f, 1) : '—'], [T('Długość kroku', 'Stride length'), mv ? `${num(q.G.len * 1000, 0)} mm` : '—'], [T('Oddechy na minutę', 'Breaths per minute'), num(q.bpm, 0)], [T('Przebyta droga', 'Distance covered'), `${num(dist, 1)} m`]];
  const L = $('live'); if (L) L.replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
}
for (const b of document.querySelectorAll('#acts button')) b.onclick = () => setAct(b.dataset.a);
$('speed').oninput = () => { S.speed = +$('speed').value; $('speedOut').textContent = `${num(S.speed * 3.6, 1)} km/h`; save(); };

/* ---------------- kamera ---------------- */
const orbit = { dist: 0.42, yaw: 0.9, pitch: 0.28, up: 0.03 }, target = new THREE.Vector3();
const ISO_PITCH = Math.atan(Math.SQRT1_2);   // rzut izometryczny: 35,26° nad poziom, boki pod 45°
let isoYaw = Math.PI / 4;
function fit() { Object.assign(orbit, { dist: S.cam === 'iso' ? 0.5 : 0.42, yaw: 0.9, pitch: 0.28, up: 0.03 }); isoYaw = Math.PI / 4; }
function setCam(c) { S.cam = c; camera = c === 'iso' ? iso : persp; save(); fit(); for (const b of document.querySelectorAll('#camSeg button')) b.classList.toggle('on', b.dataset.c === c); }
for (const b of document.querySelectorAll('#camSeg button')) b.onclick = () => setCam(b.dataset.c);
$('fit').onclick = fit;
const cv = renderer.domElement; let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; if (S.cam === 'iso') isoYaw -= (e.clientX - drag.x) * 0.006; else orbit.yaw -= (e.clientX - drag.x) * 0.006; if (S.cam !== 'iso') orbit.pitch = Math.max(0.02, Math.min(1.5, orbit.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(1.5, Math.max(0.12, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); persp.aspect = v.w / v.h; persp.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true, tick = 0;
function draw() {
  const isIso = S.cam === 'iso', y = isIso ? isoYaw : orbit.yaw + walker.rotation.y, pit = isIso ? ISO_PITCH : orbit.pitch, c = Math.cos(pit), D = isIso ? 1 : orbit.dist, half = orbit.dist * Math.tan(persp.fov * Math.PI / 360);
  if (isIso) { Object.assign(iso, { left: -half * persp.aspect, right: half * persp.aspect, top: half, bottom: -half }); iso.updateProjectionMatrix(); }
  target.copy(walker.position); target.y += orbit.up;
  camera.position.set(target.x + Math.sin(y) * c * D, Math.max(0.01, target.y + Math.sin(pit) * D), target.z + Math.cos(y) * c * D); camera.lookAt(target);
  sun.target.position.copy(target); sun.position.copy(target).add(_sun);
  // włos nie cieńszy niż ok. 1,3 piksela (inaczej migotanie) — skokami co √2, żeby wzór nie pływał przy małych ruchach
  const px = 2 * half / renderer.domElement.height, want = Math.max(0.00033, px * 3);
  ham.fur.uCell.value = 0.00033 * Math.pow(2, Math.round(Math.log2(want / 0.00033) * 2) / 2);
  boneView.update(px);
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
const _sun = new THREE.Vector3(-0.75, 1.0, 0.65);
function loop(now) { requestAnimationFrame(loop); if (!running) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); if (++tick % 12 === 0) status(); }

// HamsterApi: act(id, prędkość?), set({ morph, hair, shells, seed, light }), state(), view(dist, yaw, pitch, up),
// cam('persp' | 'iso'), bones(true) — szkielet, advance(sekundy), pause(true), frame() — jedna klatka, object() — model
window.HamsterApi = {
  acts: () => Object.keys(ACTS), act(a, v) { setAct(a); if (v) { S.speed = v; setUI(); } }, set(o = {}) { for (const k of ['morph', 'hair', 'shells', 'seed']) if (o[k] !== undefined) S[k] = o[k]; save(); build(); if (o.light) setLight(o.light); return this.state(); },
  state: () => ({ ...S, gait: ham.q && ham.q.gait, v: ham.q && ham.q.v, stride: ham.q && ham.q.G, bpm: ham.q && ham.q.bpm, dist, info: { ...ham.info, morph: ham.info.morph.id } }),
  view(d = 0.42, yaw = 0.9, pitch = 0.28, up = 0.03) { Object.assign(orbit, { dist: d, yaw, pitch, up }); }, advance(sec) { for (let t = 0; t < sec; t += 1 / 120) step(1 / 120); status(); }, pause(on) { running = !on; last = performance.now(); }, frame() { draw(); }, cam: setCam, bones: setBones, object: () => ham, walker,
};
build(); setLight(S.light); setCam(S.cam); setBones(S.bones); step(0.001);
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.hamster.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return; for (const w of ['info', 'camera', 'perf']) W.show(w, false); W.show('settings', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
