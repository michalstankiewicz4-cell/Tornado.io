// Laboratorium skał i minerałów: przecięty i wypolerowany agat (js/models/rocks/agate.js) na podstawce w studiu —
// odmiany (Botswana, Brazylia, Jezioro Górne, Urugwaj z warstwami onyksowymi, geoda ametystowa), inny kamień tej
// samej odmiany (ziarno), wielkość, jedna połówka albo obie rozłożone jak książka, oświetlenie (studio, okno,
// reflektor). Odbicia na wypolerowanej powierzchni z mapy otoczenia studia (softboksy). Dla AI: RocksApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { AGATE_KINDS, AGATE_DEFAULTS, makeAgate } from '../../models/rocks/agate.js';
import { loadState } from '../shared/saved.js';
import { examine } from '../../../tools/doctor/modeldoctor.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.rocks.v1';
const LIGHTS = { studio: ['Studio', 'Studio'], window: ['Okno, dzień', 'Window, daylight'], spot: ['Reflektor', 'Spotlight'] };
const S = loadState(KEY, { ...AGATE_DEFAULTS, halves: 1, light: 'studio', spin: false },
  { kind: Object.keys(AGATE_KINDS), seed: (v) => Number.isInteger(v) && v > 0, size: (v) => v >= 0.05 && v <= 0.22, detail: (v) => v >= 0.5 && v <= 1.5, halves: [1, 2], light: Object.keys(LIGHTS), spin: (v) => typeof v === 'boolean' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
translateDom();

/* ---------------- scena: studio ---------------- */
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.005, 50);
const look = new LookPipeline(renderer); look.set({ ...LOOK_PRESETS.clean, tone: 1, exposure: 1.0, bloom: 0.25, vignette: 0.35, grain: 0.05 });

// tło: ciemny gradient (fotograficzne tło bez szwu)
function backdrop(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// mapa otoczenia: pokój ze softboksami (świecące prostokąty) — z niej odbicia na polerowanym przekroju i kryształach
const pmrem = new THREE.PMREMGenerator(renderer);
function studioEnv(kind) {
  const room = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshBasicMaterial({ color: kind === 'spot' ? 0x050506 : kind === 'window' ? 0x3a3f46 : 0x1c1d20, side: THREE.BackSide }));
  box.position.y = 2; room.add(box);
  const panel = (w, h, col, I, p, look) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(...look); room.add(m); };
  if (kind === 'studio') { panel(3, 1.6, 0xffffff, 6, [0, 4.5, 1], [0, 0, 0]); panel(1, 3.5, 0xfff4e6, 3, [-4.5, 2, 1.5], [0, 0.5, 0]); panel(1, 3.5, 0xe8f0ff, 2.2, [4.5, 2, -1], [0, 0.5, 0]); }
  else if (kind === 'window') { panel(2.5, 3, 0xdfeaff, 9, [-4.9, 2.3, 0.5], [0, 2.3, 0.5]); panel(6, 2, 0xfff2dc, 0.8, [0, 4.9, 0], [0, 0, 0]); }
  else panel(0.8, 0.8, 0xfff0dd, 12, [1.5, 4.5, 2.5], [0, 0, 0]);
  const rt = pmrem.fromScene(room, 0.02); room.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); return rt;
}
// podstawka: krążek z czarnego aksamitu na niskim cokole z łupka
const PED = 0.06;
const ped = new THREE.Group(); scene.add(ped);
{
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, PED, 64), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6, envMapIntensity: 0.4 }));
  base.position.y = PED / 2; base.receiveShadow = base.castShadow = true;
  const velvet = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.004, 64), new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 1, metalness: 0, sheen: 0.6, sheenColor: 0x15151b, sheenRoughness: 0.6, envMapIntensity: 0.15 }));
  velvet.position.y = PED + 0.002; velvet.receiveShadow = true; ped.add(base, velvet);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
}
const TOP = PED + 0.004;
const key = new THREE.DirectionalLight(0xfff3e4, 2.6), fill = new THREE.HemisphereLight(0xdde6f0, 0x16171a, 0.25), rim = new THREE.SpotLight(0xdfe9ff, 18, 3, 0.5, 0.6, 2);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.002; key.shadow.radius = 5;
Object.assign(key.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.1, far: 4 }); key.shadow.camera.updateProjectionMatrix();
key.target.position.set(0, TOP, 0); rim.target.position.set(0, TOP + 0.05, 0);
scene.add(key, key.target, fill, rim, rim.target);
let envRT = null;
function setLight(kind) {
  S.light = kind; save(); if (envRT) envRT.dispose(); envRT = studioEnv(kind); scene.environment = envRT.texture;
  if (kind === 'studio') { scene.background = backdrop('#2b2d31', '#0c0d0f'); key.color.set(0xfff3e4); key.intensity = 2.6; key.position.set(-0.6, 1.1, 0.9); rim.intensity = 18; rim.position.set(0.5, 0.6, -0.8); fill.intensity = 0.25; scene.environmentIntensity = 1; }
  else if (kind === 'window') { scene.background = backdrop('#4a4f57', '#1b1d21'); key.color.set(0xfff0d6); key.intensity = 4.2; key.position.set(-1.4, 0.9, 0.35); rim.intensity = 0; fill.intensity = 0.4; scene.environmentIntensity = 0.9; }
  else { scene.background = backdrop('#0b0b0d', '#030304'); key.color.set(0xfff0dd); key.intensity = 5.5; key.position.set(0.5, 1.4, 0.8); rim.intensity = 10; rim.position.set(-0.5, 0.4, -0.7); fill.intensity = 0.03; scene.environmentIntensity = 0.5; }
  for (const b of document.querySelectorAll('#lightSeg button')) b.classList.toggle('on', b.dataset.l === kind);
}

/* ---------------- kamień ---------------- */
const turn = new THREE.Group(); turn.position.y = TOP; scene.add(turn);
let cur = null;   // { halves: [{ built, holder }], data, tris, note }
const TILT = 0.42;   // położenie startowe: przekrój odchylony o tyle od poziomu w stronę widza; dalej kamień sam się układa
const VELVET = 0.104;   // promień aksamitu przy podstawce domyślnej
function disposeTree(o) { o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { const ms = Array.isArray(x.material) ? x.material : [x.material]; for (const m of ms) m.dispose(); } }); }

// wierzchołki siatki w układzie uchwytu (holder bez obrotu): skorupa (cała zewnętrzna powierzchnia poza przekrojem)
function meshPoints(mesh, holder, every = 1) {
  holder.updateMatrixWorld(true); const M = new THREE.Matrix4().copy(holder.matrixWorld).invert().multiply(mesh.matrixWorld), p = mesh.geometry.attributes.position, out = [];
  for (let i = 0; i < p.count; i += every) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(M));
  return out;
}
// środek masy połówki: bryła zamknięta skorupą i przekrojem (z = 0) minus pustka — czworościany z punktu na
// płaszczyźnie cięcia (przekrój nic nie wnosi), chalcedon jednorodny; kryształy pominięte (mała masa)
function centerOfMass(built, holder) {
  holder.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(holder.matrixWorld).invert(), o = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const part = (mesh) => {
    const M = inv.clone().multiply(mesh.matrixWorld), p = mesh.geometry.attributes.position, ix = mesh.geometry.index.array, c = new THREE.Vector3(); let V = 0;
    o.set(0, 0, 0).applyMatrix4(M);   // punkt na płaszczyźnie cięcia (początek układu modelu)
    for (let t = 0; t < ix.length; t += 3) {
      A.fromBufferAttribute(p, ix[t]).applyMatrix4(M).sub(o); B.fromBufferAttribute(p, ix[t + 1]).applyMatrix4(M).sub(o); C.fromBufferAttribute(p, ix[t + 2]).applyMatrix4(M).sub(o);
      const v = A.dot(B.clone().cross(C)) / 6; V += v; c.addScaledVector(A.clone().add(B).add(C), v / 4);
    }
    return { V, c: c.divideScalar(V || 1).add(o) };
  };
  const out = part(built.group.getObjectByName('rind')), cavM = built.group.getObjectByName('cavity');
  if (!cavM) return out.c;
  const cav = part(cavM);   // ściana pustki zwrócona do środka — objętość liczona tym samym wzorem
  const Vc = Math.abs(cav.V), Vo = Math.abs(out.V);
  return out.c.clone().multiplyScalar(Vo).addScaledVector(cav.c, -Vc).divideScalar(Math.max(1e-12, Vo - Vc));
}
// stabilne położenie na płaskim blacie: kamień kołysze się, aż środek masy jest najniżej — szukamy minimum
// wysokości środka masy nad podparciem h(u) = max (v − c)·u po kierunkach „w dół” u, zaczynając od położenia startowego
function restDown(pts, c, u0) {
  const h = (u) => { let m = -1e9; for (const v of pts) { const d = (v.x - c.x) * u.x + (v.y - c.y) * u.y + (v.z - c.z) * u.z; if (d > m) m = d; } return m; };
  const u = u0.clone().normalize(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q = new THREE.Vector3(); let best = h(u);
  for (let step = 0.12; step > 0.0015; ) {
    t1.set(1, 0, 0); if (Math.abs(u.x) > 0.9) t1.set(0, 1, 0); t1.sub(u.clone().multiplyScalar(t1.dot(u))).normalize(); t2.crossVectors(u, t1);
    let moved = false;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; q.copy(u).addScaledVector(t1, Math.cos(a) * step).addScaledVector(t2, Math.sin(a) * step).normalize(); const v = h(q); if (v < best - 1e-7) { best = v; u.copy(q); moved = true; break; } }
    if (!moved) step *= 0.5;
  }
  return u;
}
// obrót uchwytu: kierunek u modelu w dół, „góra” przekroju (oś y modelu) od widza (−z świata), potem obrót wokół pionu
function restQuat(u, yUp, yaw) {
  const up = u.clone().negate(), back = yUp.clone().addScaledVector(up, -yUp.dot(up)); if (back.lengthSq() < 1e-6) back.set(0, 0, -1).addScaledVector(up, -up.z);
  back.normalize(); const right = new THREE.Vector3().crossVectors(back, up);
  const E = new THREE.Matrix4().makeBasis(right, up, back), W = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1));
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromRotationMatrix(W.multiply(E.transpose())));
}
function build() {
  if (cur) for (const h of cur.halves) { turn.remove(h.holder); disposeTree(h.holder); h.built.uniforms.agBand.value.dispose(); h.built.uniforms.agLayer.value.dispose(); }
  turn.rotation.y = 0; turn.updateMatrixWorld(true);
  const spec = { kind: S.kind, seed: S.seed, size: S.size, detail: S.detail }, halves = [];
  for (let i = 0; i < S.halves; i++) {
    const built = makeAgate(spec, T), holder = new THREE.Group(), inner = new THREE.Group();
    // druga połówka to lustrzane odbicie pierwszej (piła zabiera tylko ok. 1–2 mm)
    if (i === 1) { built.group.scale.z = -1; inner.rotation.y = Math.PI; }
    inner.add(built.group); holder.add(inner); turn.add(holder);
    built.group.traverse((o) => { if (o.isMesh && o.name !== 'face' && o.name !== 'quartz') o.castShadow = true; });
    // położenie: kamień leży na blacie tam, gdzie sam się ułoży (środek masy nad podparciem)
    const rind = built.group.getObjectByName('rind'), pts = meshPoints(rind, holder, 3), com = centerOfMass(built, holder);
    const M = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(holder.matrixWorld).invert().multiply(built.group.matrixWorld));
    const n = new THREE.Vector3(0, 0, 1).applyMatrix3(M).normalize(), yM = new THREE.Vector3(0, 1, 0).applyMatrix3(M).normalize();   // normalna przekroju i „góra” przekroju w uchwycie
    const u0 = n.clone().multiplyScalar(-Math.cos(TILT)).addScaledVector(yM, -Math.sin(TILT));
    const u = restDown(pts, com, u0);
    holder.quaternion.copy(restQuat(u, yM, S.halves > 1 ? (i === 0 ? 0.14 : -0.14) : 0));   // dwie: rozłożone jak książka
    halves.push({ built, holder, pts });
  }
  // na aksamicie: najniższy punkt skorupy na blacie, połówki obok siebie wg rzeczywistego obrysu z odstępem
  const gap = 0.006, boxes = halves.map((h) => { h.holder.position.set(0, 0, 0); h.holder.updateMatrix(); const b = new THREE.Box3(); for (const v of h.pts) b.expandByPoint(v.clone().applyMatrix4(h.holder.matrix)); return b; });
  const total = boxes.reduce((s, b) => s + b.max.x - b.min.x, 0) + gap * (halves.length - 1);
  let x = -total / 2, R = 0;
  halves.forEach((h, i) => {
    const b = boxes[i], w = b.max.x - b.min.x, cz = (b.min.z + b.max.z) / 2;
    h.holder.position.set(x - b.min.x, -b.min.y, -cz); x += w + gap;
    for (const [px, pz] of [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z]]) R = Math.max(R, Math.hypot(px + h.holder.position.x, pz - cz));
  });
  // podstawka: aksamit większy, gdy kamienie by się nie zmieściły (zapas 1,5 cm)
  const k = Math.max(1, (R + 0.015) / VELVET); ped.scale.set(k, 1, k);
  const B = halves[0].built;
  cur = { halves, data: B.data, tris: halves.reduce((s, h) => s + h.built.tris, 0), note: B.note, R };
  setUI(); info();
}

/* ---------------- okna ---------------- */
function setUI() {
  const kinds = el('div', { className: 'kinds' });
  for (const [id, k] of Object.entries(AGATE_KINDS)) { const b = el('button', { type: 'button', textContent: T(k.namePl, k.name), className: id === S.kind ? 'on' : '' }); b.onclick = () => { S.kind = id; save(); rebuild(); }; kinds.append(b); }
  const r = el('input', { type: 'range', min: 6, max: 20, step: 1, value: Math.round(S.size * 100) }), out = el('output', { textContent: `${Math.round(S.size * 100)} cm` });
  r.oninput = () => { out.textContent = `${r.value} cm`; }; r.onchange = () => { S.size = +r.value / 100; save(); rebuild(); };
  const q = el('select', {}); for (const [v, pl, en] of [[0.6, 'szybka', 'fast'], [1, 'zwykła', 'normal'], [1.4, 'wysoka', 'high']]) q.append(el('option', { value: v, textContent: T(pl, en) }));
  q.value = String(S.detail); q.onchange = () => { S.detail = +q.value; save(); rebuild(); };
  const seed = el('input', { type: 'number', min: 1, max: 99999, step: 1, value: S.seed }); seed.onchange = () => { const v = Math.max(1, Math.round(+seed.value || 1)); S.seed = v; save(); rebuild(); };
  const lseg = el('div', { className: 'seg', id: 'lightSeg' }); for (const [id, [pl, en]] of Object.entries(LIGHTS)) { const b = el('button', { type: 'button', textContent: T(pl, en), className: id === S.light ? 'on' : '' }); b.dataset.l = id; b.onclick = () => setLight(id); lseg.append(b); }
  $('rockSet').replaceChildren(el('h3', { textContent: T('Odmiana', 'Kind') }), kinds,
    el('div', { className: 'row' }, el('span', { textContent: T('Wielkość', 'Size') }), r, out),
    el('div', { className: 'row' }, el('span', { textContent: T('Kamień nr', 'Stone no.') }), seed, el('span')),
    el('div', { className: 'row' }, el('span', { textContent: T('Szczegóły', 'Detail') }), q, el('span')),
    el('h3', { textContent: T('Światło', 'Light') }), lseg);
  for (const b of document.querySelectorAll('#halves button')) b.classList.toggle('on', +b.dataset.h === S.halves);
}
function info() {
  const rows = cur.data.map(([pl, en, v]) => [T(pl, en), v]).concat([[T('Trójkąty', 'Triangles'), cur.tris.toLocaleString()]]);
  const doc = el('button', { type: 'button', textContent: T('Zbadaj doktorem modeli', 'Examine with the model doctor') }); doc.onclick = () => runDoctor();
  $('rockInfo').replaceChildren(el('p', { className: 'note', textContent: cur.note }), el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])),
    el('div', { className: 'btns' }, doc), ...(cur.doc ? [cur.doc] : []));
}
// doktor modeli (tools/doctor/modeldoctor.js) na pokazywanej połówce: odwrócone ścianki, ścianki odwrócone do środka,
// prześwity, podwójne powierzchnie, części w powietrzu… (ten sam zestaw co tools/doctor.py rocks/)
function runDoctor() {
  let res; try { res = examine(cur.halves[0].built.group, { planeEps: 0.0002 }); } catch (e) { res = { findings: [{ check: 'error', severity: 'error', parts: [String(e)], detail: '' }] }; }
  const f = res.findings.filter((q) => q.severity !== 'info');
  cur.doc = el('div', {}, el('p', { className: 'note', textContent: f.length ? T(`Uwagi: ${f.length}`, `Findings: ${f.length}`) : T('Czysto — bez uwag.', 'Clean — no findings.') }),
    ...f.slice(0, 12).map((q) => el('p', { className: 'note', textContent: `${q.check} (${q.severity}): ${q.parts.slice(0, 3).join(', ')}${q.detail ? ' — ' + q.detail : ''}` })));
  info(); return { findings: res.findings.map((q) => [q.check, q.severity, q.parts.join(', '), q.detail]) };
}
async function rebuild() {
  const L = window.LabLoad;
  if (L && L.run) await L.run(T('Przecinanie kamienia…', 'Cutting the stone…'), async (step) => { await step(T('Bryła, pasma i kryształy', 'Nodule, bands and crystals'), 0.3); build(); await step(T('Kompilacja shaderów', 'Compiling shaders'), 0.8); await renderer.compileAsync(scene, camera); });
  else build();
}

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, TOP + 0.04, 0), dist: 0.42, yaw: 0, pitch: 0.32 };
function fit() { const r = cur ? cur.R : S.size; Object.assign(orbit, { dist: Math.max(0.16, r * 3.6), yaw: 0, pitch: 0.62 }); orbit.target.set(0, TOP + S.size * 0.2, 0); }
const cv = renderer.domElement; let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; orbit.yaw -= dx * 0.006; orbit.pitch = Math.max(-0.1, Math.min(1.45, orbit.pitch + dy * 0.005)); });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(2, Math.max(0.05, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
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
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); camera.aspect = v.w / v.h; camera.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (S.spin && !drag) turn.rotation.y += dt * 0.3;
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { if (running) frame(now); requestAnimationFrame(loop); }

for (const b of document.querySelectorAll('#halves button')) b.onclick = () => { S.halves = +b.dataset.h; save(); rebuild().then(fit); };
$('reroll').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 99999); save(); rebuild(); };
$('spin').checked = S.spin; $('spin').onchange = () => { S.spin = $('spin').checked; save(); if (!S.spin) turn.rotation.y = 0; };
$('fit').onclick = fit;

// RocksApi: kinds(), set({ kind, seed, size, detail, halves, light }), state(), view(target, dist, yaw, pitch), doctor(),
// pause(true) — zatrzymana pętla, frame() — jedna klatka (zrzuty)
window.RocksApi = {
  kinds: () => Object.keys(AGATE_KINDS),
  set(o = {}) { for (const k of ['kind', 'seed', 'size', 'detail', 'halves']) if (o[k] !== undefined) S[k] = o[k]; save(); build(); if (o.light) setLight(o.light); if (o.fit !== false) fit(); return this.state(); },
  state: () => ({ rest: cur && cur.halves.map((h) => { h.holder.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(h.built.group.getObjectByName('rind'), true); return { minY: +(b.min.y - TOP).toFixed(5), x: [+b.min.x.toFixed(4), +b.max.x.toFixed(4)], z: [+b.min.z.toFixed(4), +b.max.z.toFixed(4)] }; }), pedR: +(VELVET * ped.scale.x).toFixed(3), kind: S.kind, seed: S.seed, size: S.size, halves: S.halves, light: S.light, tris: cur && cur.tris, data: cur && cur.data.map(([pl, , v]) => [pl, v]) }),
  view(target, dist = 0.4, yaw = 0, pitch = 0.3) { if (target) orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
  pause(on) { running = !on; }, frame: () => frame(performance.now()), doctor: () => runDoctor(),
};

setLight(S.light); build(); fit();
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
// domyślne okna: z bocznych paneli tylko Kamień (lewy); raz — potem zostaje to, co ustawi użytkownik.
// Okna powstają po wczytaniu strony (ui/shell/windows.js, DOMContentLoaded), więc czekamy, aż LabWindows je ma
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.rocks.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  for (const w of ['info', 'camera', 'perf']) W.show(w, false);
  W.show('settings', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
