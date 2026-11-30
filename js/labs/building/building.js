// Laboratorium materiałów budowlanych. Dwa tryby:
//   Budowanie — katalog (cegły sześciu rodzajów w czterech formatach, deski czterech gatunków, posadzki), element na
//     kursorze przyciąga się do siatki (place.js), R — obrót o 90°, F — deska na sztorc, klik — postaw, prawy klik / Del —
//     usuń; cegły leżą na zaprawie (spoiny wsporne i czołowe), zestawienie materiałów w oknie Opis;
//   Wykończenie — narzędzia na licu muru (BuildKit finish.js): paca (nakładanie tynku gipsowego do zadanej grubości),
//     paca do wygładzania (tylko póki gips nie związał), papier ścierny (tylko suchy tynk), wałek z farbą (nie na mokrym);
//     schnięcie w czasie (behaviors/building/curing.js), upływ czasu na pasku.
// Zapis elementów w przeglądarce (tynk i farba — nie). Dla AI i testów: BuildingApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, WEATHER } from '../../core/stage.js';
import { groundDisc } from '../../world/ground.js';
import * as BK from '../../models/building/index.js';
import { GYPSUM, PAINT } from '../../behaviors/building/curing.js';
import { createBuilder } from './place.js';
import { BONDS, slots as bondSlots } from './bonds.js';
import { loadState } from '../shared/saved.js';
import { T, num, translateDom } from './lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.building.v1';
const S = loadState(KEY, { mode: 'build', speed: 600, weather: 'fair', sunEl: 38, sunAz: 215, cat: 'brick', type: 'full', fmt: 1, species: 'pine', bt: 0.025, bw: 0.15, bL: 2, floor: 'gres60', tool: 'apply', thick: 0.01, color: '#efe9dc', bond: 'none', wallN: 20, wallK: 10, wallDir: 0, anchor: null },
  { mode: ['build', 'finish'], speed: [1, 60, 600, 3600, 86400], weather: Object.keys(WEATHER), sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360, cat: ['brick', 'board', 'floor'], type: Object.keys(BK.BRICKS), fmt: [1, 0.75, 0.5, 0.25], species: Object.keys(BK.WOODS), bt: BK.BOARD.t, bw: BK.BOARD.w, bL: BK.BOARD.L, floor: Object.keys(BK.FLOORS), tool: ['apply', 'smooth', 'sand', 'paint'], thick: (v) => v >= 0.003 && v <= 0.02, color: (v) => /^#[0-9a-f]{6}$/i.test(v), bond: Object.keys(BONDS), wallN: (v) => Number.isInteger(v) && v >= 4 && v <= 80, wallK: (v) => Number.isInteger(v) && v >= 1 && v <= 30, wallDir: [0, 1], anchor: (v) => v === null || (Array.isArray(v) && v.length === 3 && v.every(Number.isInteger)) });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };
translateDom();

const stage = createStage($('view'));
const { scene, camera, renderer } = stage;
{ const gd = groundDisc(120); gd.position.y = -0.15; scene.add(gd); }   // trawa pod spodem płyty (płyta wystaje 15 cm)
// płyta fundamentowa 8 × 8 m (beton, wierzch na y = 0) — na niej murujemy i układamy posadzki
const SLAB = 8, slab = new THREE.Mesh(BK.boxesGeometry([[0, -0.075, 0, SLAB, 0.15, SLAB]]), BK.slabMat()); slab.receiveShadow = slab.castShadow = true; slab.userData.slab = true; scene.add(slab);
const world = new THREE.Group(); scene.add(world);
const B = createBuilder({ group: world });
let rot = 0, edge = false, placing = true, ghost = null, cand = null, hover = null;

/* ---------------- duch elementu na kursorze ---------------- */
const ghostMat = new THREE.MeshStandardMaterial({ color: 0x55dd77, transparent: true, opacity: 0.45, depthWrite: false, emissive: 0x113311 });
function makeGhost() {
  if (ghost) { world.remove(ghost); ghost = null; }
  if (S.mode !== 'build' || !placing) return;
  const g = S.cat === 'brick' ? new THREE.Mesh(BK.brickGeometry(S.type, S.fmt), ghostMat) : S.cat === 'board' ? new THREE.Mesh(BK.board(S.species, S.bt, S.bw, S.bL).geometry, ghostMat) : BK.floorTile(S.floor);
  g.traverse((o) => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; o.raycast = () => {}; } });
  g.visible = false; ghost = g; world.add(g);
}
const sel = () => (S.cat === 'brick' ? { kind: 'brick', type: S.type, fmt: S.fmt, rot } : S.cat === 'board' ? { kind: 'board', species: S.species, t: S.bt, w: S.bw, L: S.bL, rot, edge } : { kind: 'floor', type: S.floor, rot });
function showGhost(c) {
  if (!ghost) return;
  if (!c || !c.box) { ghost.visible = false; return; }
  ghost.visible = true; ghostMat.color.set(c.ok ? 0x55dd77 : 0xdd5544); ghostMat.emissive.set(c.ok ? 0x113311 : 0x331111);
  if (c.kind === 'brick') { const g = BK.brickGeometry(c.type, c.fmt); if (ghost.geometry !== g) ghost.geometry = g; ghost.position.copy(c.box.getCenter(new THREE.Vector3())); ghost.rotation.set(0, c.rot % 2 ? Math.PI / 2 : 0, 0); }   // podpowiedź może zmienić format
  else if (c.kind === 'board') { ghost.rotation.order = 'YXZ'; ghost.rotation.set(c.edge ? Math.PI / 2 : 0, c.rot % 2 ? Math.PI / 2 : 0, 0); ghost.position.copy(c.pos); }
  else { ghost.position.copy(c.pos); ghost.rotation.set(0, c.rot % 2 ? Math.PI / 2 : 0, 0); }
}

/* ---------------- podpowiedź: wzór wiązania ---------------- */
// gniazda wzoru w polach świata (kierunek ściany x albo z, początek S.anchor = [i, j, k]); stan: puste, zajęte zgodnie, zajęte inaczej
const hintG = new THREE.Group(); world.add(hintG);
const hintMat = [new THREE.LineBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.95, depthTest: true }), new THREE.LineBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.3 }), new THREE.LineBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.9 })];
const hintOn = () => S.mode === 'build' && S.cat === 'brick' && S.bond !== 'none' && S.anchor;
function hintSlots() {
  if (!hintOn()) return [];
  const [ai, aj, ak] = S.anchor;
  return bondSlots(S.bond, S.wallN, S.wallK).map((q) => {
    const x = S.wallDir ? { i: ai + q.b, j: aj + q.a, nx: q.wid, nz: q.len, rot: q.head ? 0 : 1 } : { i: ai + q.a, j: aj + q.b, nx: q.len, nz: q.wid, rot: q.head ? 1 : 0 };
    const c = { kind: 'brick', type: S.type, fmt: q.fmt, k: ak + q.k, ...x };
    const e = B.cells.get(`${c.i},${c.j},${c.k}`), st = !e ? 0 : e.i === c.i && e.j === c.j && e.nx === c.nx && e.nz === c.nz ? 1 : 2;
    return { ...c, st };
  });
}
function drawHint() {
  hintG.clear();
  const L = hintSlots(); if (!L.length) return;
  const open = L.filter((q) => q.st !== 1), k0 = open.length ? Math.min(...open.map((q) => q.k)) : -1;
  const pos = [[], [], []];
  for (const q of L) {
    if (q.st === 1 || q.k > k0 + 1) continue;
    const b = B.brickBox(q), m = q.st === 2 ? 2 : q.k === k0 ? 0 : 1, P = pos[m], x0 = b.min.x, x1 = b.max.x, y0 = b.min.y, y1 = b.max.y, z0 = b.min.z, z1 = b.max.z;
    for (const [a, c] of [[[x0, y0, z0], [x1, y0, z0]], [[x1, y0, z0], [x1, y0, z1]], [[x1, y0, z1], [x0, y0, z1]], [[x0, y0, z1], [x0, y0, z0]], [[x0, y1, z0], [x1, y1, z0]], [[x1, y1, z0], [x1, y1, z1]], [[x1, y1, z1], [x0, y1, z1]], [[x0, y1, z1], [x0, y1, z0]], [[x0, y0, z0], [x0, y1, z0]], [[x1, y0, z0], [x1, y1, z0]], [[x1, y0, z1], [x1, y1, z1]], [[x0, y0, z1], [x0, y1, z1]]]) P.push(...a, ...c);
  }
  pos.forEach((P, m) => { if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const l = new THREE.LineSegments(g, hintMat[m]); l.raycast = () => {}; hintG.add(l); });
}
// kandydat z podpowiedzią: jeśli punkt (środek zwykłego kandydata) wpada w puste gniazdo tej warstwy — gniazdo (format i obrót z wzoru)
function hinted(c) {
  if (!c || c.kind !== 'brick' || !c.box || !hintOn()) return c;
  const P = c.box.getCenter(new THREE.Vector3()), M = BK.MODULE;
  const q = hintSlots().find((s) => s.st === 0 && s.k === c.k && P.x >= s.i * M && P.x <= (s.i + s.nx) * M && P.z >= s.j * M && P.z <= (s.j + s.nz) * M);
  if (!q) return c;
  const v = B.validate({ ...q }); v.hint = true; return v;
}

/* ---------------- wskazywanie ---------------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), cv = renderer.domElement;
function pointer(e) { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
// trafienie: element (cegła, deska, posadzka), lico z tynkiem albo płyta; normalna w świecie
function pick(withFinish = false) {
  const objs = [...B.els.map((e) => e.mesh), slab, ...(withFinish ? [...SURF.values()].map((s) => s.f.mesh) : [])];
  const hits = ray.intersectObjects([...objs, B.mortarMesh], true);
  let h = hits[0];
  if (h && h.object === B.mortarMesh) {   // spoina: przy licu (cofnięta 3 mm) — to lico muru; inaczej — co jest za nią
    const n = h.face.normal.clone(), N = axisN(n);
    if (withFinish && Math.abs(n.y) < 0.5) { const c = N.x ? h.point.x : h.point.z, e = B.els.find((q) => q.kind === 'brick' && Math.abs(faceOf(q, N) - c) < 0.0045 * 1.01 + 0.0001); if (e) return { point: h.point.clone().addScaledVector(N, Math.abs(faceOf(e, N) - c)), normal: N, el: e, fin: null }; }
    h = hits.find((q) => q.object !== B.mortarMesh);
  }
  if (!h) return null;
  const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
  let el2 = null; for (let o = h.object; o && !el2; o = o.parent) el2 = o.userData && o.userData.el ? o.userData.el : null;
  let fin = null; for (let o = h.object; o && !fin; o = o.parent) if (o.userData && o.userData.finish) fin = [...SURF.values()].find((s) => s.f.mesh === o);
  return { point: h.point.clone(), normal: n, el: el2, fin };
}

/* ---------------- wykończenie: lica muru ---------------- */
// lico = płaszczyzna pionowa (oś x albo z, zwrot, położenie) — prostokąty podkładu z cegieł, których ściana na niej leży
const SURF = new Map();
const axisN = (n) => (Math.abs(n.x) > Math.abs(n.z) ? new THREE.Vector3(Math.sign(n.x), 0, 0) : new THREE.Vector3(0, 0, Math.sign(n.z)));
function faceOf(e, N) { const b = e.box; return N.x > 0.5 ? b.max.x : N.x < -0.5 ? b.min.x : N.z > 0.5 ? b.max.z : b.min.z; }
function surfaceFor(e, N) {
  const c = faceOf(e, N), key = `${N.x}:${N.z}:${c.toFixed(3)}`;
  const on = B.els.filter((q) => q.kind === 'brick' && Math.abs(faceOf(q, N) - c) < 0.002);
  const V = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3().crossVectors(V, N);   // U × V = N: U w prawo, patrząc na lico
  const uOf = (p) => p.clone().dot(U), j = 0.005;
  const rects = on.map((q) => { const a = uOf(q.box.min), b = uOf(q.box.max); return [Math.min(a, b) - j, q.box.min.y - j, Math.max(a, b) + j, q.box.max.y + j]; });
  const u0 = Math.min(...rects.map((r) => r[0])), u1 = Math.max(...rects.map((r) => r[2])), v0 = Math.max(0, Math.min(...rects.map((r) => r[1]))), v1 = Math.max(...rects.map((r) => r[3]));
  const sig = `${u0.toFixed(3)}:${u1.toFixed(3)}:${v1.toFixed(3)}:${on.length}`;
  const old = SURF.get(key); if (old && old.sig === sig) return old;
  const origin = U.clone().multiplyScalar(u0).add(new THREE.Vector3(0, v0, 0)).setComponent(N.x ? 0 : 2, c);   // róg lica: u0, v0 na płaszczyźnie
  const f = BK.createFinish({ origin, U, V, N, W: u1 - u0, H: v1 - v0, rects: rects.map((r) => [r[0] - u0, r[1] - v0, r[2] - u0, r[3] - v0]) });
  if (old) {   // ściana urosła: przepisz tynk i farbę ze starego lica (po położeniu w świecie)
    const o = old.f, F = f.fields, O = o.fields, du = old.u0 - u0, dv = old.v0 - v0;
    for (let jj = 0; jj < f.nv; jj++) for (let ii = 0; ii < f.nu; ii++) { const ui = Math.round(ii - du / 0.005), vj = Math.round(jj - dv / 0.005); if (ui < 0 || vj < 0 || ui >= o.nu || vj >= o.nv) continue; const k = jj * f.nu + ii, ko = vj * o.nu + ui; for (const a of ['t', 'rh', 'w', 'age', 'c', 'pr', 'pg', 'pb', 'pw']) F[a][k] = O[a][ko]; }
    world.remove(o.mesh); f.refresh(); if (o.wet) f.wake();
  }
  world.add(f.mesh);
  const s = { key, sig, f, u0, v0, U, V, N, used: { kg: 0, l: 0 } }; if (old) s.used = old.used; SURF.set(key, s); return s;
}
let stroke = null, lastMsg = '';
function toolAt(h, dt) {
  if (!h) return;
  let s = h.fin;
  if (!s) { if (!h.el || h.el.kind !== 'brick' || Math.abs(h.normal.y) > 0.5) { status(T('Narzędzia działają na licu muru z cegieł.', 'The tools work on the face of a brick wall.')); return; } s = surfaceFor(h.el, axisN(h.normal)); }
  const rel = h.point.clone().sub(s.f.origin), u = rel.dot(s.U), v = rel.dot(s.V);
  const du = stroke && stroke.s === s ? u - stroke.u : 0, dv = stroke && stroke.s === s ? v - stroke.v : 0;
  const hex = parseInt(S.color.slice(1), 16), r = s.f.brush(S.tool, u, v, du || 0.001, dv, dt, { thick: S.thick, rgb: [hex >> 16 & 255, hex >> 8 & 255, hex & 255] });
  s.used.kg += r.kg; s.used.l += r.l; stroke = { s, u, v };
  const msg = r.why ? T(r.why, WHY_EN[r.why] || r.why) : ''; if (msg !== lastMsg) { lastMsg = msg; status(msg); }
  s.f.refresh();
}
const WHY_EN = { 'gips już związał — wygładzi go tylko papier ścierny': 'the plaster has set — only sandpaper will smooth it now', 'tynk jeszcze mokry — papier się zatyka': 'the plaster is still wet — the sandpaper clogs', 'tynk jeszcze mokry — farba nie zwiąże, poczekaj aż wyschnie': 'the plaster is still wet — the paint will not bond, wait until it dries' };

/* ---------------- początek ściany wzoru ---------------- */
let anchoring = false;
function setAnchor(h) {
  anchoring = false;
  if (!h) { status(''); return; }
  const M = BK.MODULE, k = h.el && h.el.kind === 'brick' && h.normal.y > 0.5 ? h.el.k + 1 : 0;
  if (h.el && !(h.el.kind === 'brick' && h.normal.y > 0.5)) { status(T('Początek ściany wskazuje się na płycie albo na wierzchu cegły.', 'The start of the wall is picked on the slab or on top of a brick.')); return; }
  S.anchor = [Math.round(h.point.x / M), Math.round(h.point.z / M), k]; save(); drawHint(); catUI(); status(T('Podpowiedź ustawiona — kliknij w złote obrysy, cegła sama dobierze format i obrót.', 'Hint set — click into the gold outlines, the brick picks its size and rotation itself.'));
}

/* ---------------- mysz i klawisze ---------------- */
let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  pointer(e);
  if (S.mode === 'finish' && e.button === 0) { const h = pick(true); if (h && (h.fin || (h.el && h.el.kind === 'brick' && Math.abs(h.normal.y) < 0.5))) { stroke = null; drag = { tool: true, t: performance.now() }; toolAt(h, 0.05); return; } }
  drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, button: e.button };
});
cv.addEventListener('pointermove', (e) => {
  pointer(e);
  if (drag && drag.tool) { const now = performance.now(), dt = Math.min(0.1, (now - drag.t) / 1000); drag.t = now; toolAt(pick(true), dt); return; }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
    if (drag.moved) { orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(0.02, Math.min(1.52, orbit.pitch + dy * 0.004)); }
    return;
  }
  if (S.mode === 'build') { hover = pick(); cand = placing && hover ? hinted(B.candidate(hover, sel())) : null; showGhost(cand); if (cand && !cand.ok) status(T(cand.why, WHYB_EN[cand.why] || cand.why)); else status(''); }
});
cv.addEventListener('pointerup', (e) => {
  const d = drag; drag = null; stroke = null; if (!d || d.tool) { if (d && d.tool) { save(); qty(); } return; }
  if (d.moved) return;
  pointer(e);
  if (S.mode !== 'build') return;
  const h = pick();
  if (e.button === 2) { if (h && h.el) { B.remove(h.el); qty(); persist(); drawHint(); } return; }
  if (e.button === 0 && anchoring) { setAnchor(h); return; }
  if (e.button === 0 && placing) { const c = h ? hinted(B.candidate(h, sel())) : null; if (c && c.ok) { B.place(c); qty(); persist(); drawHint(); hover = pick(); cand = hover ? hinted(B.candidate(hover, sel())) : null; showGhost(cand); } else if (c) status(T(c.why, WHYB_EN[c.why] || c.why)); }
});
const WHYB_EN = { 'Cegły układa się na płycie fundamentowej albo na cegłach.': 'Bricks are laid on the foundation slab or on bricks.', 'Pod płytą nie da się murować.': 'You cannot lay bricks below the slab.', 'Tu już leży cegła.': 'There is a brick here already.', 'Cegła nie ma podparcia — pod nią musi być cegła niższej warstwy.': 'The brick has no support — a brick of the course below must be under it.', 'Koliduje z innym elementem.': 'Collides with another element.', 'Deskę kładzie się na poziomej powierzchni (wierzch płyty, cegły, deski).': 'A board is laid on a horizontal surface (the top of the slab, a brick, a board).', 'Posadzkę układa się na płycie.': 'Floors are laid on the slab.', 'Koliduje z innym elementem (z fugą).': 'Collides with another element (with the joint).' };
const held = new Set();
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
  if (e.code === 'KeyR') { rot = (rot + 1) % 4; refreshCand(); }
  if (e.code === 'KeyF') { edge = !edge; makeGhost(); refreshCand(); }
  if (e.code === 'Escape') { placing = !placing; makeGhost(); refreshCand(); status(placing ? '' : T('Układanie przerwane — Esc wznawia.', 'Placing paused — Esc resumes.')); }
  if ((e.code === 'Delete' || e.code === 'Backspace') && hover && hover.el) { B.remove(hover.el); qty(); persist(); hover = null; refreshCand(); }
  if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel'));
});
function refreshCand() { cand = placing && hover ? hinted(B.candidate(hover, sel())) : null; showGhost(cand); }
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(40, Math.max(0.4, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, 0.5, 0), dist: 4.5, yaw: 0.6, pitch: 0.4 };
const CAMS = { [T('Plac', 'Site')]: { yaw: 0.6, pitch: 0.42, dist: 6, t: [0, 0.4, 0] }, [T('Ściana', 'Wall')]: { yaw: 0.25, pitch: 0.15, dist: 2.4, t: [0.6, 0.55, 0] }, [T('Z bliska', 'Close up')]: { yaw: 0.3, pitch: 0.2, dist: 0.9, t: [0.4, 0.45, 0] }, [T('Z góry', 'From above')]: { yaw: 0, pitch: 1.4, dist: 6, t: [0, 0, 0] } };
const setCam = (v) => { Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist }); orbit.target.set(...v.t); };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => setCam(v); return b; }));
const fwd = new THREE.Vector3(), side = new THREE.Vector3();
function moveKeys(dt) {
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0); if (!f && !s) return;
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x); const v = Math.max(0.6, orbit.dist) * 0.8 * dt;
  orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
}

/* ---------------- katalog i narzędzia ---------------- */
const opt = (v, t) => el('option', { value: String(v), textContent: t });
const row = (label, ctl, out) => el('div', { className: 'row' }, el('span', { textContent: label }), ctl, ...(out ? [out] : []));
const mmTxt = (v) => `${Math.round(v * 1000)} mm`;
function catUI() {
  const kids = [];
  if (S.mode === 'build') {
    const cats = [['brick', T('Cegły', 'Bricks')], ['board', T('Deski', 'Boards')], ['floor', T('Posadzki', 'Floors')]];
    kids.push(el('div', { className: 'grid' }, ...cats.map(([k, t]) => { const b = el('button', { type: 'button', textContent: t, className: S.cat === k ? 'on' : '' }); b.onclick = () => { S.cat = k; save(); catUI(); makeGhost(); drawHint(); }; return b; })));
    if (S.cat === 'brick') {
      kids.push(el('div', { className: 'grid' }, ...Object.entries(BK.BRICKS).map(([k, b]) => { const x = el('button', { type: 'button', textContent: T(b.name, b.nameEn), className: S.type === k ? 'on' : '' }); x.onclick = () => { S.type = k; save(); catUI(); makeGhost(); }; return x; })));
      const f = el('select', {}); f.append(...Object.entries(BK.FORMATS).sort((a, b) => b[0] - a[0]).map(([k, v]) => opt(k, `${T(v.name, v.nameEn)} — ${Math.round(v.L * 1000)} mm`))); f.value = String(S.fmt); f.onchange = () => { S.fmt = +f.value; save(); makeGhost(); refreshCand(); };
      kids.push(row(T('Format', 'Size'), f));
      // wzór wiązania — podpowiedź
      const bd = el('select', {}); bd.append(...Object.entries(BONDS).map(([k, v]) => opt(k, T(v.name, v.nameEn)))); bd.value = S.bond; bd.onchange = () => { S.bond = bd.value; save(); drawHint(); catUI(); };
      kids.push(row(T('Wzór wiązania', 'Bond pattern'), bd));
      if (S.bond !== 'none') {
        const ln = el('input', { type: 'range', min: 4, max: 80, step: 1, value: S.wallN }), lo = el('output', { textContent: `${num(S.wallN * BK.MODULE - BK.JOINT, 2)} m` });
        ln.oninput = () => { S.wallN = +ln.value; lo.textContent = `${num(S.wallN * BK.MODULE - BK.JOINT, 2)} m`; save(); drawHint(); };
        const hk = el('input', { type: 'range', min: 1, max: 30, step: 1, value: S.wallK }), ho = el('output', { textContent: `${S.wallK} (${num(S.wallK * BK.COURSE, 2)} m)` });
        hk.oninput = () => { S.wallK = +hk.value; ho.textContent = `${S.wallK} (${num(S.wallK * BK.COURSE, 2)} m)`; save(); drawHint(); };
        const dr = el('select', {}); dr.append(opt(0, T('wzdłuż osi x', 'along the x axis')), opt(1, T('wzdłuż osi z', 'along the z axis'))); dr.value = String(S.wallDir); dr.onchange = () => { S.wallDir = +dr.value; save(); drawHint(); };
        kids.push(row(T('Długość ściany', 'Wall length'), ln, lo), row(T('Warstwy', 'Courses'), hk, ho), row(T('Kierunek', 'Direction'), dr));
        const ab = el('button', { type: 'button', textContent: S.anchor ? T('Przestaw początek ściany', 'Move the wall start') : T('Wskaż początek ściany', 'Pick the wall start') }); ab.onclick = () => { anchoring = true; status(T('Kliknij na płycie (albo na wierzchu cegły), gdzie ma się zaczynać ściana.', 'Click on the slab (or on top of a brick) where the wall should start.')); };
        const cb = el('button', { type: 'button', textContent: T('Usuń podpowiedź', 'Remove the hint') }); cb.onclick = () => { S.anchor = null; save(); drawHint(); catUI(); };
        kids.push(el('div', { className: 'btns' }, ab, ...(S.anchor ? [cb] : [])));
        const B0 = BONDS[S.bond];
        kids.push(el('p', { className: 'note', textContent: T(`Grubość muru: ${B0.thick === 2 ? '½ cegły (12 cm)' : '1 cegła (25 cm)'}. Złote obrysy — bieżąca warstwa, blade — następna, czerwone — gniazdo zajęte inną cegłą. W obrysie cegła sama dobiera format (cała, ¾, ½, ¼) i obrót (główka / wozówka).`, `Wall thickness: ${B0.thick === 2 ? '½ brick (12 cm)' : '1 brick (25 cm)'}. Gold outlines — the current course, faint — the next one, red — a slot taken by another brick. Inside an outline the brick picks its size (whole, ¾, ½, ¼) and rotation (header / stretcher) itself.`) }));
      }
      const b = BK.BRICKS[S.type], L = BK.FORMATS[S.fmt].L, m = b.rho * L * 0.12 * 0.065;
      kids.push(el('div', { className: 'stats' }, ...[[T('Wymiary', 'Size'), `${Math.round(L * 1000)} × 120 × 65 mm (NF)`], [T('Masa', 'Mass'), `${num(m, 2)} kg`], [T('Gęstość', 'Density'), `${b.rho} kg/m³`], [T('Wytrzymałość na ściskanie', 'Compressive strength'), `${b.fb} MPa`], [T('Przewodność cieplna λ', 'Thermal conductivity λ'), `${num(b.lam, 2)} W/(m·K)`], [T('Nasiąkliwość', 'Water absorption'), `${b.abs} %`], [T('Zaprawa', 'Mortar'), T(BK.MORTAR.name, BK.MORTAR.nameEn) + T(', spoiny 10 mm', ', 10 mm joints')]].flatMap(([a, v]) => [el('span', { textContent: a }), el('b', { textContent: v })])));
    } else if (S.cat === 'board') {
      const sp = el('select', {}); sp.append(...Object.entries(BK.WOODS).map(([k, w]) => opt(k, T(w.name, w.nameEn)))); sp.value = S.species; sp.onchange = () => { S.species = sp.value; save(); makeGhost(); };
      const mk = (key, list, label) => { const s = el('select', {}); s.append(...list.map((v) => opt(v, key === 'bL' ? `${num(v, 1)} m` : mmTxt(v)))); s.value = String(S[key]); s.onchange = () => { S[key] = +s.value; save(); makeGhost(); refreshCand(); catUI(); }; return row(label, s); };
      kids.push(row(T('Gatunek', 'Species'), sp), mk('bt', BK.BOARD.t, T('Grubość', 'Thickness')), mk('bw', BK.BOARD.w, T('Szerokość', 'Width')), mk('bL', BK.BOARD.L, T('Długość', 'Length')));
      const W = BK.WOODS[S.species];
      kids.push(el('div', { className: 'stats' }, ...[[T('Masa', 'Mass'), `${num(W.rho * S.bt * S.bw * S.bL, 2)} kg`], [T('Gęstość (wilgotność 12 %)', 'Density (12 % moisture)'), `${W.rho} kg/m³`], [T('Objętość', 'Volume'), `${num(S.bt * S.bw * S.bL * 1000, 1)} l`]].flatMap(([a, v]) => [el('span', { textContent: a }), el('b', { textContent: v })])));
    } else {
      kids.push(el('div', { className: 'grid' }, ...Object.entries(BK.FLOORS).map(([k, f]) => { const x = el('button', { type: 'button', textContent: T(f.name, f.nameEn), className: S.floor === k ? 'on' : '' }); x.onclick = () => { S.floor = k; save(); catUI(); makeGhost(); }; return x; })));
      const F = BK.FLOORS[S.floor];
      kids.push(el('div', { className: 'stats' }, ...[[T('Wymiary', 'Size'), `${Math.round(F.L * 1000)} × ${Math.round(F.W * 1000)} × ${num(F.t * 1000, 0)} mm`], [T('Fuga', 'Joint'), F.joint ? mmTxt(F.joint) : T('bez fugi (pióro-wpust / zatrzask)', 'none (tongue and groove / click)')], [T('Masa', 'Mass'), `${num(F.rho * F.L * F.W * F.t, 2)} kg`], [T('Układanie', 'Laying'), F.stagger ? T('rzędy przesunięte o ⅓ długości', 'rows offset by ⅓ of the length') : T('w siatce z fugą', 'in a grid with joints')]].flatMap(([a, v]) => [el('span', { textContent: a }), el('b', { textContent: v })])));
    }
    kids.push(el('p', { className: 'note', textContent: T('Klik — postaw, R — obrót o 90°, F — deska na sztorc, prawy klik / Del — usuń, Esc — przerwij. Zielony duch — można postawić, czerwony — nie (powód na pasku).', 'Click — place, R — rotate 90°, F — board on edge, right click / Del — remove, Esc — pause. Green ghost — can be placed, red — cannot (reason on the bar).') }));
  } else {
    const tools = [['apply', T('Paca — nakładanie tynku', 'Trowel — apply plaster')], ['smooth', T('Paca — wygładzanie', 'Trowel — smooth')], ['sand', T('Papier ścierny P120', 'Sandpaper P120')], ['paint', T('Wałek z farbą', 'Paint roller')]];
    kids.push(el('div', { className: 'grid' }, ...tools.map(([k, t]) => { const b = el('button', { type: 'button', textContent: t, className: S.tool === k ? 'on' : '' }); b.onclick = () => { S.tool = k; save(); catUI(); }; return b; })));
    if (S.tool === 'apply') { const r = el('input', { type: 'range', min: 0.003, max: 0.02, step: 0.001, value: S.thick }), o = el('output', { textContent: mmTxt(S.thick) }); r.oninput = () => { S.thick = +r.value; o.textContent = mmTxt(S.thick); save(); }; kids.push(row(T('Grubość tynku', 'Plaster thickness'), r, o)); }
    if (S.tool === 'paint') { const c = el('input', { type: 'color', value: S.color }); c.oninput = () => { S.color = c.value; save(); }; kids.push(row(T('Kolor farby', 'Paint colour'), c)); }
    const info = { apply: T(`${GYPSUM.name}: nakłada się warstwę do zadanej grubości; czas obróbki ok. 40 min, potem gips wiąże. Schnie ok. 19 h na każdy milimetr.`, `${GYPSUM.nameEn}: applied up to the set thickness; workable for about 40 min, then the gypsum sets. Dries about 19 h per millimetre.`), smooth: T('Wyrównuje grubość i zaciera ślady pacy — tylko póki gips jest plastyczny (do ok. 40 min).', 'Evens the thickness and wipes out trowel marks — only while the gypsum is workable (up to about 40 min).'), sand: T('Szlifuje suchy tynk: zbiera ślady i nierówności (na mokrym papier się zatyka).', 'Sands dry plaster: takes off marks and bumps (on wet plaster the paper clogs).'), paint: T(`${PAINT.name}: jedna warstwa kryje ok. 55 %, druga po 2 h; schnie w dotyku po 1 h. Nie na mokry tynk.`, `${PAINT.nameEn}: one coat covers about 55 %, the second after 2 h; touch-dry after 1 h. Not on wet plaster.`) }[S.tool];
    kids.push(el('p', { className: 'note', textContent: info }));
    kids.push(el('p', { className: 'note', textContent: T('Przeciągnij po licu muru, żeby pracować narzędziem. Prawy przycisk — obrót kamery.', 'Drag over the face of a wall to work with the tool. Right button — orbit the camera.') }));
  }
  $('cat').replaceChildren(...kids);
}
function setMode(m) {
  S.mode = m; save();
  for (const b of document.querySelectorAll('#modes button')) b.classList.toggle('on', b.dataset.mode === m);
  cv.classList.toggle('tool', m === 'finish'); placing = true; makeGhost(); catUI(); drawHint(); if (window.LabWindows) window.LabWindows.show('catalog', true);
}
for (const b of document.querySelectorAll('#modes button')) b.onclick = () => setMode(b.dataset.mode);
$('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = +$('speed').value; save(); };
$('clear').onclick = () => { B.clear(); for (const s of SURF.values()) world.remove(s.f.mesh); SURF.clear(); qty(); persist(); drawHint(); };
$('example').onclick = () => example();
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: w.label || k })));
$('weather').value = S.weather; $('weather').onchange = () => { S.weather = $('weather').value; sky(); save(); };
for (const k of ['sunEl', 'sunAz']) { $(k).value = S[k]; $(k + 'V').textContent = S[k] + '°'; $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + '°'; sky(); save(); }; }
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); }

/* ---------------- przykład, zapis ---------------- */
// ściana 1,3 m z cegły pełnej w wiązaniu wozówkowym (pół cegły grubości), co druga warstwa przesunięta o połowę — połówki na końcach
function example() {
  B.clear(); for (const s of SURF.values()) world.remove(s.f.mesh); SURF.clear();
  const courses = 12, n = 5;
  for (let k = 0; k < courses; k++) {
    const odd = k % 2, list = odd ? [[0.5, 0], ...Array.from({ length: n - 1 }, (_, q) => [1, 2 + q * 4]), [0.5, 2 + (n - 1) * 4]] : Array.from({ length: n }, (_, q) => [1, q * 4]);
    for (const [fmt, i] of list) { const [nx, nz] = B.footprint(fmt, 0), c = { kind: 'brick', type: 'full', fmt, rot: 0, i: i - 10, j: -1, k, nx, nz, ok: true }; c.box = B.brickBox(c); B.place(c); }
  }
  qty(); persist(); drawHint(); setCam(CAMS[Object.keys(CAMS)[1]]);
}
function persist() { try { localStorage.setItem(KEY + '.els', JSON.stringify(B.els.map((e) => (e.kind === 'brick' ? { k: 'b', type: e.type, fmt: e.fmt, rot: e.rot, i: e.i, j: e.j, c: e.k } : e.kind === 'board' ? { k: 'd', species: e.species, t: e.t, w: e.w, L: e.L, rot: e.rot, edge: e.edge, p: e.pos.toArray() } : { k: 'f', type: e.type, rot: e.rot, p: e.pos.toArray() })))); } catch { /* bez zapisu */ } }
function restore() {
  let L = null; try { L = JSON.parse(localStorage.getItem(KEY + '.els') || 'null'); } catch { L = null; }
  if (!Array.isArray(L)) return false;
  for (const q of L) {
    if (q.k === 'b' && BK.BRICKS[q.type] && BK.FORMATS[q.fmt]) { const [nx, nz] = B.footprint(q.fmt, q.rot), c = { kind: 'brick', type: q.type, fmt: q.fmt, rot: q.rot, i: q.i, j: q.j, k: q.c, nx, nz, ok: true }; c.box = B.brickBox(c); B.place(c); }
    else if (q.k === 'd' && BK.WOODS[q.species]) { const dims = q.edge ? [q.L, q.w, q.t] : [q.L, q.t, q.w], sx = q.rot % 2 ? dims[2] : dims[0], sz = q.rot % 2 ? dims[0] : dims[2], p = new THREE.Vector3().fromArray(q.p); B.place({ kind: 'board', species: q.species, t: q.t, w: q.w, L: q.L, rot: q.rot, edge: q.edge, ok: true, pos: p, box: new THREE.Box3(new THREE.Vector3(p.x - sx / 2, p.y - dims[1] / 2, p.z - sz / 2), new THREE.Vector3(p.x + sx / 2, p.y + dims[1] / 2, p.z + sz / 2)) }); }
    else if (q.k === 'f' && BK.FLOORS[q.type]) { const F = BK.FLOORS[q.type], p = new THREE.Vector3().fromArray(q.p), sx = q.rot % 2 ? F.W : F.L, sz = q.rot % 2 ? F.L : F.W; B.place({ kind: 'floor', type: q.type, rot: q.rot, ok: true, pos: p, box: new THREE.Box3(new THREE.Vector3(p.x - sx / 2, 0, p.z - sz / 2), new THREE.Vector3(p.x + sx / 2, F.t, p.z + sz / 2)) }); }
  }
  return true;
}

/* ---------------- zestawienie, zegar, pętla ---------------- */
function qty() {
  const q = B.quantities(), rows = [];
  for (const [t, n] of Object.entries(q.bricks)) rows.push([T(BK.BRICKS[t].name, BK.BRICKS[t].nameEn), `${num(n, n % 1 ? 2 : 0)} ${T('szt. (w całych)', 'pcs (as whole bricks)')}`]);
  if (q.brickMass) rows.push([T('Masa cegieł', 'Brick mass'), `${num(q.brickMass, 1)} kg`], [T('Zaprawa w spoinach', 'Mortar in the joints'), `${num(q.mortarL, 1)} l · ${num(q.mortarKg, 1)} kg ${T('suchej mieszanki', 'dry mix')} (${num(Math.ceil(q.mortarKg / 25), 0)} × 25 kg)`]);
  if (q.boards) rows.push([T('Deski', 'Boards'), `${q.boards} ${T('szt.', 'pcs')} · ${num(q.boardM3, 3)} m³ · ${num(q.boardMass, 1)} kg`]);
  for (const [t, n] of Object.entries(q.floors)) rows.push([T(BK.FLOORS[t].name, BK.FLOORS[t].nameEn), `${n} ${T('szt.', 'pcs')}`]);
  if (q.floorM2) rows.push([T('Posadzka', 'Flooring'), `${num(q.floorM2, 2)} m² · ${num(q.floorMass, 1)} kg`]);
  let pl = 0, pa = 0, wet = 0, kg = 0, l = 0; for (const s of SURF.values()) { const a = s.f.area(); pl += a.plaster; pa += a.paint; wet += a.wet; kg += s.used.kg; l += s.used.l; }
  if (pl || pa) rows.push([T('Tynk gipsowy', 'Gypsum plaster'), `${num(pl, 2)} m² · ${num(kg, 1)} kg ${T('suchej mieszanki', 'dry mix')}${wet > 0.001 ? T(` · mokre ${num(wet, 2)} m²`, ` · wet ${num(wet, 2)} m²`) : ''}`], [T('Farba', 'Paint'), `${num(pa, 2)} m² ${T('kryte', 'covered')} · ${num(l, 2)} l`]);
  if (!rows.length) rows.push([T('Na płycie', 'On the slab'), T('pusto — wybierz element w Katalogu albo „Przykładowa ściana”', 'empty — choose an element in the Catalogue or “Example wall”')]);
  $('qty').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
}
let simT = 0, last = performance.now(), statT = 0;
const clockTxt = (t) => { const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60); return d ? `${d} ${T('d', 'd')} ${h} h ${m} min` : `${h} h ${String(m).padStart(2, '0')} min`; };
function loop(now) {
  // pierwsza klatka: znacznik czasu klatki bywa wcześniejszy niż performance.now() z ładowania strony — bez ujemnego
  // kroku (przy przyspieszeniu czasu cofałby zegar schnięcia)
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const sdt = dt * S.speed; simT += sdt;
  for (const s of SURF.values()) if (s.f.wet) { s.f.tick(sdt); s.f.refresh(); }
  if ((statT += dt) > 0.5) { statT = 0; $('clock').textContent = clockTxt(simT); if ([...SURF.values()].some((s) => s.f.wet)) qty(); if (window.LabPerf) window.LabPerf.modelRows([[T('Elementy', 'Elements'), String(B.els.length)], [T('Lica z tynkiem', 'Plastered faces'), String(SURF.size)]]); }
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  stage.follow(orbit.target, 8);
  stage.render();
  requestAnimationFrame(loop);
}

// BuildingApi — dla AI i testów: mode('build' | 'finish'), select({ cat, type, fmt, … }), rot(n), at(x, y, z, nx, ny, nz) —
// trafienie jak kursorem → kandydat, place(...) — postaw w tym miejscu, brick(i, j, k, …) — cegła w polu siatki, example(),
// tool(nazwa, opcje), stroke([[x, y, z], …], nx, ny, nz, dt) — przeciągnięcie narzędziem po licu, wait(sekundy symulacji),
// state(), view(target, dist, yaw, pitch)
const api = window.BuildingApi = {
  mode: (m) => { setMode(m); return S.mode; },
  select(o = {}) { Object.assign(S, o); save(); catUI(); makeGhost(); return sel(); },
  rot(n = 1) { rot = (rot + n) % 4; return rot; },
  edge(v = true) { edge = v; makeGhost(); return edge; },
  at(x, y, z, nx = 0, ny = 1, nz = 0) { const o = new THREE.Vector3(x, y, z).addScaledVector(new THREE.Vector3(nx, ny, nz), 0.3); ray.set(o, new THREE.Vector3(-nx, -ny, -nz)); const h = pick(true); return h; },
  place(x, y, z, nx, ny, nz) { const h = this.at(x, y, z, nx, ny, nz), c = h ? hinted(B.candidate(h, sel())) : null; if (c && c.ok) { B.place(c); qty(); persist(); drawHint(); return { ok: true, hint: !!c.hint, fmt: c.fmt, rot: c.rot }; } return { ok: false, why: c ? c.why : 'brak trafienia' }; },
  brick(i, j, k, o = {}) { const fmt = o.fmt || 1, r = o.rot || 0, [nx, nz] = B.footprint(fmt, r), c = { kind: 'brick', type: o.type || 'full', fmt, rot: r, i, j, k, nx, nz, ok: true }; c.box = B.brickBox(c); B.place(c); qty(); return B.els.length; },
  example: () => { example(); return B.els.length; },
  bond(name, o = {}) { S.bond = name; Object.assign(S, o); save(); catUI(); drawHint(); return hintSlots().length; },
  list: () => B.els.filter((e) => e.kind === 'brick').map((e) => ({ i: e.i, j: e.j, k: e.k, nx: e.nx, nz: e.nz, fmt: e.fmt })),
  hint: () => { const L = hintSlots(); return { slots: L.length, open: L.filter((q) => q.st === 0).length, done: L.filter((q) => q.st === 1).length, wrong: L.filter((q) => q.st === 2).length }; },
  fillHint() { let n = 0; for (const q of hintSlots().sort((a, b) => a.k - b.k)) { if (q.st) continue; const v = B.validate({ ...q }); if (v.ok) { B.place(v); n++; } } qty(); persist(); drawHint(); return n; },
  clear: () => { $('clear').onclick(); return 0; },
  tool(name, o = {}) { S.tool = name; Object.assign(S, o); catUI(); return S.tool; },
  stroke(pts, nx, ny, nz, dt = 0.05) { stroke = null; let out = null; for (const p of pts) { const h = this.at(p[0], p[1], p[2], nx, ny, nz); toolAt(h, dt); out = h && (h.fin || h.el) ? true : out; } stroke = null; qty(); return { msg: $('status').textContent, hit: !!out }; },
  wait(sec) { const n = Math.ceil(sec / 600); for (let i = 0; i < n; i++) for (const s of SURF.values()) s.f.tick(sec / n); for (const s of SURF.values()) s.f.refresh(); simT += sec; qty(); return clockTxt(simT); },
  sample(x, y, z) { for (const s of SURF.values()) { const r = new THREE.Vector3(x, y, z).sub(s.f.origin), u = r.dot(s.U), v = r.dot(s.V), d = r.dot(s.N); if (Math.abs(d) < 0.03 && u >= 0 && v >= 0 && u <= s.f.W && v <= s.f.H) return s.f.sample(u, v); } return null; },
  state: () => ({ els: B.els.length, bricks: B.els.filter((e) => e.kind === 'brick').length, qty: B.quantities(), surfaces: [...SURF.values()].map((s) => ({ key: s.key, ...s.f.area(), kg: +s.used.kg.toFixed(3), l: +s.used.l.toFixed(4) })), status: $('status').textContent, clock: clockTxt(simT) }),
  view(target = [0, 0.5, 0], dist = 4, yaw = 0.6, pitch = 0.4) { orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
};
void api;

sky(); restore(); qty(); setMode(S.mode); drawHint(); setCam(Object.values(CAMS)[0]);
requestAnimationFrame(loop);
