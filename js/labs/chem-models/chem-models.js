// Laboratorium modeli sprzętu chemicznego: każdy model z laboratorium chemicznego osobno, z ustawieniami (szkło
// brunatne, zamknięcia, odczynnik na etykiecie, metal w słoiku, płomień palnika, uchwyt statywu, materiał elektrody…),
// wymiarami i danymi z modelu, liczbą części i trójkątów oraz badaniem doktora modeli; albo wszystkie naraz na stole.
// Katalog modeli: catalog.js (ten sam czyta doktor modeli). Dla AI: ChemModelsApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage } from '../../core/stage.js';
import { createBench } from '../../models/chem/bench.js';
import { examine } from '../../../tools/doctor/modeldoctor.js';
import { CATS, MODELS, defaults } from './catalog.js';
import { loadState } from '../shared/saved.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const opt = (v, t) => el('option', { value: v, textContent: t });
const KEY = 'tornado.chemmodels.v1';
const S = loadState(KEY, { mode: 'one', id: 'glass/beaker250', spin: true, opts: {} },
  { mode: ['one', 'all'], id: (v) => MODELS.some((m) => m.id === v), spin: (v) => typeof v === 'boolean', opts: (v) => v && typeof v === 'object' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };
translateDom();

const stage = createStage($('view'), { far: 400, shadow: 2048 });
const { scene, camera, renderer } = stage;
camera.near = 0.01; camera.updateProjectionMatrix();
const bench = createBench(); scene.add(bench.group);
const TOP = bench.top;
for (const x of [-0.8, 0.8]) { const l = new THREE.SpotLight(0xfff1de, 6, 4, 1.0, 0.8, 2); l.position.set(x, TOP + 1.5, 0.35); l.target.position.set(x * 0.6, TOP, 0.05); scene.add(l, l.target); }
// obrotowy talerz pod pokazywanym modelem
const turn = new THREE.Group(); turn.position.set(0, TOP, 0.12); scene.add(turn);
const allRoot = new THREE.Group(); allRoot.position.set(0, TOP, 0); scene.add(allRoot);

/* ---------------- model ---------------- */
let cur = null;   // { m, o, built, box }
const optsOf = (m) => ({ ...defaults(m), ...(S.opts[m.id] || {}) });
// obrys z widocznych siatek (ukryte płomienie, kulki i światła nie powiększają modelu)
function boxOf(root) {
  const box = new THREE.Box3(), b = new THREE.Box3(); root.updateMatrixWorld(true);
  const vis = (o) => { for (let q = o; q && q !== root.parent; q = q.parent) if (!q.visible) return false; return true; };
  root.traverse((x) => { if (!x.isMesh || x.isSprite || !vis(x) || !x.geometry.attributes.position || !x.geometry.attributes.position.count) return; if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); b.copy(x.geometry.boundingBox).applyMatrix4(x.matrixWorld); box.union(b); });
  return box.isEmpty() ? box.setFromCenterAndSize(root.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(0.05, 0.05, 0.05)) : box;
}
function dispose(root) { root.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }
function measure(root) {
  let parts = 0, tris = 0; const mats = new Set();
  root.traverse((x) => { if (!x.isMesh || !x.visible) return; parts++; const g = x.geometry, n = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0); tris += n * (x.isInstancedMesh ? x.count : 1); (Array.isArray(x.material) ? x.material : [x.material]).forEach((q) => mats.add(q)); });
  const box = boxOf(root), size = box.getSize(new THREE.Vector3());
  return { parts, tris: Math.round(tris), mats: mats.size, box, size };
}
function show(id) {
  const m = MODELS.find((q) => q.id === id) || MODELS[0]; S.id = m.id; save();
  if (cur) { turn.remove(cur.built.root); dispose(cur.built.root); }
  const o = optsOf(m), built = m.build(o, T);
  // na blacie: dół bryły na wysokości talerza
  turn.add(built.root); built.root.position.set(0, 0, 0); built.root.updateMatrixWorld(true);
  const b0 = boxOf(built.root); built.root.position.y = -(b0.min.y - turn.position.y);
  cur = { m, o, built, ...measure(built.root), doc: null };
  listUI(); setUI(); info(); fit();
}
function fit() {
  if (!cur) return; const s = cur.size, R = Math.max(0.04, s.length() / 2), c = cur.box.getCenter(new THREE.Vector3());
  orbit.target.copy(c); orbit.dist = Math.min(2.5, R * 3.2);
}

/* ---------------- wszystkie naraz ---------------- */
let allItems = [];
// modele na stole rzędami od przodu; duże (meble: dygestorium, szafy) na podłodze obok stołu, pod ścianą — na stole
// zasłaniały resztę i kamerę. allView: kamera z obrysu modeli na stole (widać je wszystkie; meble — obrotem w prawo)
let allView = null;
const BIG = (sz) => sz.y > 0.6 || sz.x > 0.7;
function buildAll() {
  for (const it of allItems) { allRoot.remove(it.root); dispose(it.root); } allItems = [];
  let x = -1.3, z = -0.12, rowD = 0, fx = bench.size[0] / 2 + 0.15;
  const onBench = new THREE.Box3(), wallZ = -bench.size[1] / 2 - 0.12;
  for (const m of MODELS) {
    const b = m.build(defaults(m), T), r = b.root; allRoot.add(r); r.updateMatrixWorld(true);
    const box = boxOf(r), sz = box.getSize(new THREE.Vector3());
    if (BIG(sz)) { r.position.set(fx - box.min.x, -box.min.y, wallZ + 0.02 - box.min.z); fx += sz.x + 0.1; }
    else {
      if (x + sz.x > 1.3) { x = -1.3; z += rowD + 0.05; rowD = 0; }
      r.position.set(x - box.min.x + 0.01, -(box.min.y - TOP), z - box.min.z); x += sz.x + 0.04; rowD = Math.max(rowD, sz.z);
      r.updateMatrixWorld(true); onBench.union(boxOf(r));
    }
    r.traverse((q) => { q.userData.modelId = m.id; }); allItems.push({ m, root: r, tick: b.tick });
  }
  const c = onBench.getCenter(new THREE.Vector3()), R = onBench.getSize(new THREE.Vector3()).length() / 2;
  allView = { target: c, dist: Math.min(4, Math.max(0.5, R * 1.25)), yaw: 0, pitch: 0.75 };
}
function setMode(mode) {
  S.mode = mode; save();
  for (const b of document.querySelectorAll('#modes button')) b.classList.toggle('on', b.dataset.mode === mode);
  turn.visible = mode === 'one'; allRoot.visible = mode === 'all';
  if (mode === 'all') { if (!allItems.length) buildAll(); Object.assign(orbit, { dist: allView.dist, yaw: allView.yaw, pitch: allView.pitch }); orbit.target.copy(allView.target); status(T('Kliknij model, by obejrzeć go osobno', 'Click a model to view it on its own')); }
  else { fit(); status(''); }
}

/* ---------------- okna ---------------- */
function listUI() {
  const kids = [];
  for (const c of CATS) {
    const ms = MODELS.filter((m) => m.cat === c.id); if (!ms.length) continue;
    kids.push(el('h3', { textContent: T(c.name, c.nameEn) }));
    const box = el('div', { className: 'btns modelList' });
    for (const m of ms) { const b = el('button', { type: 'button', textContent: T(m.name, m.nameEn), className: cur && cur.m === m ? 'on' : '' }); b.onclick = () => { if (S.mode !== 'one') setMode('one'); show(m.id); }; box.append(b); }
    kids.push(box);
  }
  $('modelList').replaceChildren(...kids);
}
function setUI() {
  const m = cur.m, kids = [el('h3', { textContent: T(m.name, m.nameEn) })];
  const rebuild = () => { S.opts[m.id] = { ...cur.o }; save(); const keep = { ...orbit, target: orbit.target.clone() }; show(m.id); Object.assign(orbit, { dist: keep.dist, yaw: keep.yaw, pitch: keep.pitch }); };
  for (const q of m.opts || []) {
    const name = el('span', { textContent: T(q.name, q.nameEn) });
    if (q.type === 'select') { const s = el('select', {});
      if (q.groups) for (const [c, gpl, gen] of q.groups) { const items = q.values.filter((x) => x[3] === c); if (!items.length) continue; const g = el('optgroup', { label: T(gpl, gen) }); g.append(...items.map(([v, pl, en]) => opt(v, T(pl, en)))); s.append(g); }
      else s.append(...q.values.map(([v, pl, en]) => opt(v, T(pl, en)))); s.value = String(cur.o[q.key]); s.onchange = () => { cur.o[q.key] = s.value; rebuild(); }; kids.push(el('div', { className: 'row' }, name, s)); }
    else if (q.type === 'check') { const c = el('input', { type: 'checkbox', checked: !!cur.o[q.key] }); c.onchange = () => { cur.o[q.key] = c.checked; rebuild(); }; kids.push(el('label', { className: 'chk' }, c, ` ${T(q.name, q.nameEn)}`)); }
    else { const r = el('input', { type: 'range', min: q.min, max: q.max, step: q.step, value: cur.o[q.key] }), out = el('output', { textContent: `${cur.o[q.key]}${q.unit ? ' ' + q.unit : ''}` });
      // suwaki z ruchem (płomień, obroty, temperatura) zmieniają model na żywo; reszta buduje go od nowa po puszczeniu
      r.oninput = () => { cur.o[q.key] = +r.value; out.textContent = `${r.value}${q.unit ? ' ' + q.unit : ''}`; if (cur.built.tick) { S.opts[m.id] = { ...cur.o }; save(); } };
      r.onchange = () => { if (!cur.built.tick) rebuild(); };
      kids.push(el('div', { className: 'row' }, name, r, out)); }
  }
  if (!(m.opts || []).length) kids.push(el('p', { className: 'note', textContent: T('Ten model nie ma ustawień.', 'This model has no settings.') }));
  $('modelSet').replaceChildren(...kids);
}
const stat = (rows) => el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
const mm = (v) => `${(v * 1000).toFixed(v < 0.1 ? 1 : 0)} mm`;
function info() {
  const c = cur, rows = c.built.data.map(([pl, en, v]) => [T(pl, en), v]);
  const geo = [[T('Wymiary (szer. × wys. × gł.)', 'Size (w × h × d)'), `${mm(c.size.x)} × ${mm(c.size.y)} × ${mm(c.size.z)}`], [T('Części (siatki)', 'Parts (meshes)'), String(c.parts)], [T('Trójkąty', 'Triangles'), c.tris.toLocaleString()], [T('Materiały', 'Materials'), String(c.mats)]];
  const doc = el('button', { type: 'button', textContent: T('Zbadaj doktorem modeli', 'Examine with the model doctor') }); doc.onclick = () => runDoctor();
  const kids = [el('h3', { textContent: T(c.m.name, c.m.nameEn) })];
  if (rows.length) kids.push(stat(rows));
  kids.push(el('h3', { textContent: T('Bryła', 'Geometry') }), stat(geo), el('div', { className: 'btns' }, doc));
  if (c.doc) kids.push(c.doc);
  $('modelInfo').replaceChildren(...kids);
}
// doktor modeli (tools/doctor/modeldoctor.js) na pokazywanym modelu: przenikania, odwrócone ścianki, podwójne
// powierzchnie, części w powietrzu… — części szklane i płomienie mają swoje wyjątki (doctorOk) jak w doktorze
function runDoctor() {
  const r = cur.built.root; turn.updateMatrixWorld(true);
  // badanie w układzie modelu: dół bryły (blat) jako grunt
  let res; try { res = examine(r, { planeEps: 0.0002, ground: -r.position.y }); } catch (e) { res = { findings: [{ check: 'error', severity: 'error', parts: [String(e)], detail: '' }] }; }
  const f = res.findings.filter((q) => q.severity !== 'info');
  cur.doc = el('div', {}, el('p', { className: 'note', textContent: f.length ? T(`Uwagi: ${f.length}`, `Findings: ${f.length}`) : T('Czysto — bez uwag.', 'Clean — no findings.') }),
    ...f.slice(0, 12).map((q) => el('p', { className: 'note', textContent: `${q.check} (${q.severity}): ${q.parts.slice(0, 3).join(', ')}${q.detail ? ' — ' + q.detail : ''}` })));
  info();
}

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, TOP + 0.05, 0.12), dist: 0.4, yaw: 0, pitch: 0.35 };
const cv = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(-0.2, Math.min(1.52, orbit.pitch + dy * 0.004)); });
cv.addEventListener('pointerup', (e) => {
  if (drag && drag.moved < 4 && S.mode === 'all') {
    const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(allRoot, true).find((h) => h.object.userData.modelId);
    if (hit) { setMode('one'); show(hit.object.userData.modelId); }
  }
  drag = null;
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(4, Math.max(0.03, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
const held = new Set(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
addEventListener('keydown', (e) => { if (e.target.closest('input,select,textarea')) return; if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code); });
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
function moveKeys(dt) {
  if (!held.size) return;
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x);
  const v = orbit.dist * 0.8 * dt; orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
}

/* ---------------- pętla ---------------- */
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (S.mode === 'one' && cur) { if (S.spin && !drag) turn.rotation.y += dt * 0.35; if (cur.built.tick) cur.built.tick(dt, cur.o); }
  if (S.mode === 'all') for (const it of allItems) if (it.tick) it.tick(dt);
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  stage.follow(orbit.target, 0.5);
  stage.render();
  requestAnimationFrame(loop);
}

for (const b of document.querySelectorAll('#modes button')) b.onclick = () => setMode(b.dataset.mode);
$('spin').checked = S.spin; $('spin').onchange = () => { S.spin = $('spin').checked; save(); if (!S.spin) turn.rotation.y = 0; };
$('fit').onclick = () => { if (S.mode === 'one') fit(); };

// ChemModelsApi.list() — identyfikatory, show(id, opcje?), mode('one' | 'all'), state(), doctor() — wynik doktora,
// view(target, dist, yaw, pitch)
window.ChemModelsApi = {
  list: () => MODELS.map((m) => m.id),
  show(id, o = null) { const m = MODELS.find((q) => q.id === id); if (!m) return false; if (o) S.opts[id] = { ...optsOf(m), ...o }; setMode('one'); show(id); return this.state(); },
  mode(m) { setMode(m); return S.mode; },
  state: () => (cur ? { id: cur.m.id, opts: cur.o, size: cur.size.toArray(), parts: cur.parts, tris: cur.tris, data: cur.built.data.map(([pl, en, v]) => [pl, v]), mode: S.mode, all: allItems.length } : null),
  doctor() { runDoctor(); return cur.doc ? cur.doc.textContent : ''; },
  spin(on) { S.spin = !!on; $('spin').checked = S.spin; if (!S.spin) turn.rotation.y = 0; },
  view(target, dist = 0.4, yaw = 0, pitch = 0.35) { if (target) orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
};

show(S.id); setMode(S.mode);
if (window.LabWindows) for (const w of ['models', 'settings']) window.LabWindows.show(w, true);
requestAnimationFrame(loop);
