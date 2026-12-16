// Laboratorium biologiczne: wzrost drzewa (GrowKit js/models/plants/growkit/) — symulacja rok po roku z modelu
// samoorganizującego się drzewa, wygląd w chwili t (wiek + pora roku), wykres wysokości i pierśnicy z wiekiem
// na tle krzywej z literatury. Dla AI: BiologyApi { grow, at, season, play, state, view, frame }.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, WEATHER } from '../../core/stage.js';
import { groundDisc } from '../../world/ground.js';
import { SPECIES } from '../../models/plants/growkit/species.js';
import { growTree } from '../../models/plants/growkit/grow.js';
import { createTreeView } from '../../models/plants/growkit/mesh.js';
import { loadState } from '../shared/saved.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.biology.v1';
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toLocaleString('pl', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
// parametry modelu w UI: [klucz, nazwa, min, max, krok, opis]
const PARAMS = [
  ['years', 'Lata symulacji', 10, 70, 1, 'Ile lat liczyć: 50 lat ~1–2 s, 70 lat ~7 s i ~160 tys. metamerów (ciężko dla karty)'],
  ['seed', 'Ziarno', 1, 999, 1, 'Ten sam zestaw liczb — to samo drzewo; inne ziarno — inny osobnik tego samego gatunku'],
  ['apical0', 'Przewodnik (młode)', 0.4, 0.75, 0.01, 'Kontrola wierzchołkowa λ młodego drzewa: ile zasobu na rozgałęzieniu idzie dalej osią (> 0,5 — przewodnik wygrywa)'],
  ['apical1', 'Przewodnik (stare)', 0.4, 0.75, 0.01, 'λ po ~45 latach: dąb traci przewodnik i rozkłada koronę'],
  ['alpha', 'Zasób na światło', 1.5, 3.5, 0.05, 'α: ile metamerów rocznie na jednostkę zebranego światła'],
  ['shed', 'Samooczyszczanie', 0, 0.2, 0.005, 'Próg światła na metamer, poniżej którego gałąź boczna obumiera (po 2 latach)'],
  ['leonardo', 'Wykładnik Leonarda', 1.8, 2.6, 0.05, 'Δ w d^Δ = Σ d_i^Δ — pomiary drzew: 1,8–2,3 (Eloy 2011)'],
  ['light', 'Fototropizm', 0, 2, 0.05, 'Siła skręcania pędów do światła (×)'],
  ['gravity', 'Grawitropizm', 0, 2, 0.05, 'Siła wzrostu pędów w górę (×)'],
  ['angle', 'Kąt odgałęzień', 25, 80, 1, 'Kąt między pędem bocznym a osią (°)'],
];
const DEF = (sp) => ({ species: 'oak', years: 50, seed: 1, apical0: sp.apical[0], apical1: sp.apical[1], alpha: sp.alpha, shed: sp.shed, leonardo: sp.leonardo, light: 1, gravity: 1, angle: sp.angle });
const S = loadState(KEY, { ...DEF(SPECIES.oak), age: 40.6, speed: 1, leaves: true, autoCam: true, weather: 'fair', sunEl: 38, sunAz: 215 }, {
  species: Object.keys(SPECIES), weather: Object.keys(WEATHER), sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360, speed: (v) => v > 0 && v <= 16,
  ...Object.fromEntries(PARAMS.map(([k, , lo, hi]) => [k, (v) => v >= lo && v <= hi])),
});
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };

const stage = createStage($('view'), { shadow: 4096 });
const { scene, camera, renderer } = stage;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
scene.add(groundDisc(160, 3));

/* ---------------- drzewo ---------------- */
let tree = null, view = null, info = null, dirty = true, simMs = 0;
function regrow() {
  const sp = SPECIES[S.species];
  const t0 = performance.now();
  tree = growTree(sp, { years: S.years, seed: S.seed, apical: [S.apical0, S.apical1], alpha: S.alpha, shed: S.shed, leonardo: S.leonardo, light: S.light, gravity: S.gravity, angle: S.angle });
  simMs = performance.now() - t0;
  if (view) { scene.remove(view.group); view.bark.geometry.dispose(); }
  view = createTreeView(tree); scene.add(view.group);
  $('age').max = String(tree.years - 0.001);
  if (S.age > tree.years - 0.001) S.age = tree.years - 0.4;
  const last = tree.stats[tree.stats.length - 1];
  $('simInfo').textContent = `Policzone w ${fmt(simMs / 1000, 1)} s: ${tree.nodes.length.toLocaleString('pl')} metamerów w ${tree.years} latach (żywych na końcu ${last.nodes.toLocaleString('pl')}).`;
  dirty = true; chart();
}

/* ---------------- czas ---------------- */
const monthOf = (f) => MONTHS[Math.min(11, Math.floor(f * 12))];
const yearsWord = (n) => (n === 1 ? 'rok' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'lata' : 'lat');
function setAge(t, keep) {
  S.age = Math.max(0, Math.min(tree.years - 0.001, t));
  if (!keep) $('age').value = String(S.age);
  const y = Math.floor(S.age);
  $('ageV').textContent = `${y} ${yearsWord(y)} · ${monthOf(S.age - y)}`;
  dirty = true;
}
const SEASONS = { 'Wiosna': 0.4, 'Lato': 0.6, 'Jesień': 0.86, 'Zima': 0.05 };
$('seasons').replaceChildren(...Object.entries(SEASONS).map(([k, f]) => { const b = el('button', { type: 'button', textContent: k, title: `Ten sam rok, ${monthOf(f)}` }); b.onclick = () => { setAge(Math.floor(S.age) + f); save(); }; return b; }));
[0.25, 0.5, 1, 2, 4, 8, 16].forEach((v) => $('speed').append(el('option', { value: String(v), textContent: `${String(v).replace('.', ',')} ${v === 1 ? 'rok' : v < 1 ? 'roku' : v < 5 ? 'lata' : 'lat'}/s` })));
$('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = +$('speed').value; save(); };
$('age').oninput = () => { setAge(+$('age').value, true); save(); };
let playing = false;
const setPlay = (p) => { playing = p; $('play').classList.toggle('on', p); $('play').textContent = p ? '❚❚ Pauza' : '▶ Rośnij'; if (p && S.age >= tree.years - 0.01) setAge(0); };
$('play').onclick = () => setPlay(!playing);

/* ---------------- statystyki i wykres ---------------- */
function statsRows() {
  const y = Math.min(tree.stats.length - 1, Math.floor(S.age)), s = tree.stats[y], sp = tree.sp;
  const rows = [
    ['Wiek', `${fmt(S.age, 1)} ${yearsWord(Math.floor(S.age))}`],
    ['Wysokość', `${fmt(info ? info.height : s.height, 1)} m (drzewostan: ${fmt(sp.heightRef(S.age), 1)} m)`],
    ['Pierśnica (1,3 m)', s.dbh > 0 ? `${fmt(s.dbh * 100, 0)} cm` : 'niższe niż 1,3 m'],
    ['Szerokość korony', `${fmt(s.crown, 1)} m`],
    ['Żywe metamery', s.nodes.toLocaleString('pl')],
    ['Liście teraz', info ? info.leaves.toLocaleString('pl') : '–'],
    ['Liście w pełni lata', s.leaves.toLocaleString('pl')],
  ];
  $('tStats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
  if (window.LabPerf && info) window.LabPerf.modelRows([['Odcinki gałęzi', info.segments.toLocaleString('pl')], ['Trójkąty', Math.round(info.triangles).toLocaleString('pl')], ['Symulacja', `${fmt(simMs, 0)} ms`]]);
}
function chart() {
  const c = $('chart'), g = c.getContext('2d'), W = c.width, H = c.height, L = 34, R = 34, T = 10, B = 22, sp = tree.sp, Y = tree.years;
  const hMax = Math.max(sp.heightRef(Y), ...tree.stats.map((s) => s.height)) * 1.1, dMax = Math.max(0.1, ...tree.stats.map((s) => s.dbh)) * 1.15;
  const X = (t) => L + t / Y * (W - L - R), Yh = (h) => H - B - h / hMax * (H - T - B), Yd = (d) => H - B - d / dMax * (H - T - B);
  g.clearRect(0, 0, W, H); g.font = '11px "IBM Plex Mono", monospace'; g.fillStyle = '#8b96a5'; g.strokeStyle = 'rgba(255,255,255,0.08)';
  for (let h = 0; h <= hMax; h += 5) { g.beginPath(); g.moveTo(L, Yh(h)); g.lineTo(W - R, Yh(h)); g.stroke(); g.fillText(`${h} m`, 2, Yh(h) + 4); }
  for (let t = 0; t <= Y; t += 10) g.fillText(String(t), X(t) - 6, H - 6);
  g.fillText(`${fmt(dMax * 100, 0)} cm`, W - R + 2, T + 8);
  g.strokeStyle = '#7f8a98'; g.lineWidth = 1.5; g.beginPath(); tree.stats.forEach((s, i) => (i ? g.lineTo(X(s.year), Yd(s.dbh)) : g.moveTo(X(s.year), Yd(s.dbh)))); g.stroke();
  g.strokeStyle = '#6fb3d9'; g.setLineDash([5, 4]); g.beginPath(); for (let t = 0; t <= Y; t += 0.5) (t ? g.lineTo(X(t), Yh(sp.heightRef(t))) : g.moveTo(X(t), Yh(sp.heightRef(t)))); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#e0b04a'; g.lineWidth = 2.2; g.beginPath(); tree.stats.forEach((s, i) => (i ? g.lineTo(X(s.year), Yh(s.height)) : g.moveTo(X(s.year), Yh(s.height)))); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(X(S.age), T, 1.5, H - T - B);
}

/* ---------------- UI drzewa ---------------- */
Object.entries(SPECIES).forEach(([k, s]) => $('species').append(el('option', { value: k, textContent: `${s.name} (${s.latin})` })));
$('species').value = S.species;
const outs = {};
for (const [k, name, lo, hi, step, title] of PARAMS) {
  const inp = el('input', { type: 'range', min: lo, max: hi, step, value: S[k], title }), out = el('output');
  const show = () => { out.textContent = Number.isInteger(step) ? String(S[k]) : fmt(S[k], step < 0.01 ? 3 : 2); };
  inp.oninput = () => { S[k] = +inp.value; show(); save(); };
  inp.setAttribute('aria-label', name); outs[k] = [inp, show]; show();
  $('params').append(el('div', { className: 'row', title }, el('span', { textContent: name }), inp, out));
}
const fill = () => { for (const k in outs) { outs[k][0].value = S[k]; outs[k][1](); } };
const regrowUi = () => (window.LabLoad && window.LabLoad.run ? window.LabLoad.run('Drzewo rośnie', async () => { await new Promise((r) => setTimeout(r, 30)); regrow(); }) : regrow());
$('regrow').onclick = regrowUi;
$('defaults').onclick = () => { Object.assign(S, DEF(SPECIES[S.species])); fill(); save(); regrowUi(); };
$('showLeaves').checked = S.leaves; $('showLeaves').onchange = () => { S.leaves = $('showLeaves').checked; save(); dirty = true; };
$('autoCam').checked = S.autoCam; $('autoCam').onchange = () => { S.autoCam = $('autoCam').checked; save(); };

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, 4, 0), dist: 18, yaw: 0.7, pitch: 0.12 };
const CAMS = {
  'Całe drzewo': (h) => ({ y: h * 0.48, dist: Math.max(3, h * 1.75), pitch: 0.12 }),
  'Korona od dołu': (h) => ({ y: 1.6, dist: Math.max(1.5, h * 0.35), pitch: -0.75 }),
  'Pień': (h) => ({ y: 1.3, dist: Math.max(1.2, Math.min(3, h * 0.3)), pitch: 0.05 }),
  'Liście': (h) => ({ y: Math.max(0.3, h * 0.55), dist: Math.max(0.8, Math.min(2.2, h * 0.25)), pitch: 0.2, out: true }),
  'Z góry': (h) => ({ y: h * 0.5, dist: Math.max(3, h * 1.6), pitch: 1.35 }),
};
let camMode = 'Całe drzewo';
function camFor(name) {
  const h = Math.max(0.4, info ? info.height : 5), c = CAMS[name](h);
  orbit.target.set(0, c.y, 0); orbit.dist = c.dist; orbit.pitch = c.pitch;
  if (c.out) { const r = (tree.stats[Math.floor(S.age)] || {}).crown || 1; orbit.target.set(Math.sin(orbit.yaw) * r * 0.32, c.y, Math.cos(orbit.yaw) * r * 0.32); }
}
$('cams').replaceChildren(...Object.keys(CAMS).map((k) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => { camMode = k; camFor(k); if (k !== 'Całe drzewo') { S.autoCam = false; $('autoCam').checked = false; save(); } }; return b; }));
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(-1.2, Math.min(1.52, orbit.pitch + dy * 0.004));
});
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(120, Math.max(0.4, orbit.dist * Math.exp(e.deltaY * 0.0011))); if (S.autoCam) { S.autoCam = false; $('autoCam').checked = false; save(); } }, { passive: false });
const held = new Set(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
function moveKeys(dt) {
  if (!held.size) return;
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
  if (!f && !s) return;
  if (S.autoCam) { S.autoCam = false; $('autoCam').checked = false; save(); }
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x);
  const v = Math.max(1, orbit.dist) * 0.8 * dt;
  orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
}
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); setPlay(!playing); }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
});

/* ---------------- światło ---------------- */
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: w.label || k })));
$('weather').value = S.weather; $('weather').onchange = () => { S.weather = $('weather').value; sky(); save(); };
for (const k of ['sunEl', 'sunAz']) { $(k).value = S[k]; $(k + 'V').textContent = S[k] + '°'; $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + '°'; sky(); save(); }; }
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); }

/* ---------------- pętla ---------------- */
let last = performance.now(), statT = 0, buildT = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing) { setAge(S.age + dt * S.speed); if (S.age >= tree.years - 0.002) setPlay(false); }
  if (dirty && now - buildT > (playing ? 60 : 0)) {
    info = view.update(S.age); view.leaves.visible = S.leaves; dirty = false; buildT = now;
    if (S.autoCam) camFor('Całe drzewo');
  }
  moveKeys(dt);
  camera.position.set(orbit.target.x + orbit.dist * Math.sin(orbit.yaw) * Math.cos(orbit.pitch), orbit.target.y + orbit.dist * Math.sin(orbit.pitch), orbit.target.z + orbit.dist * Math.cos(orbit.yaw) * Math.cos(orbit.pitch));
  if (camera.position.y < 0.15) camera.position.y = 0.15;
  camera.lookAt(orbit.target);
  const h = info ? info.height : 5;
  stage.follow(new THREE.Vector3(0, 0, 0), Math.max(6, h * 1.2));
  stage.render();
  if (now - statT > 400) { statT = now; statsRows(); chart(); save(); }
  requestAnimationFrame(loop);
}

sky();
regrow();
setAge(S.age);
info = view.update(S.age);
camFor('Całe drzewo');
requestAnimationFrame(loop);

// BiologyApi: grow(params) — od nowa (pola jak w oknie Drzewo), at(lata) — wiek i pora roku, season('Wiosna'|…),
// play(bool), view(nazwa ujęcia), state() — wiek, wysokość, pierśnica, liście; frame() — PNG
window.BiologyApi = {
  grow(p = {}) {
    for (const [k, , lo, hi] of PARAMS) if (Object.hasOwn(p, k)) { const v = +p[k]; if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`BiologyApi.grow: ${k} poza zakresem ${lo}…${hi}`); S[k] = v; }
    fill(); save(); regrow(); setAge(S.age); info = view.update(S.age); dirty = false; return this.state();
  },
  at(t) { const v = +t; if (!Number.isFinite(v)) throw new Error('BiologyApi.at: wiek w latach'); setAge(v); info = view.update(S.age); dirty = false; if (S.autoCam) camFor('Całe drzewo'); return this.state(); },
  season(name) { if (!Object.hasOwn(SEASONS, name)) throw new Error(`BiologyApi.season: ${Object.keys(SEASONS).join(', ')}`); return this.at(Math.floor(S.age) + SEASONS[name]); },
  play(on = true) { setPlay(!!on); },
  view(name) { if (!Object.hasOwn(CAMS, name)) throw new Error(`BiologyApi.view: ${Object.keys(CAMS).join(', ')}`); camMode = name; S.autoCam = name === 'Całe drzewo'; camFor(name); return name; },
  state() { const s = tree.stats[Math.min(tree.stats.length - 1, Math.floor(S.age))]; return { age: S.age, height: info ? info.height : s.height, dbh: s.dbh, crown: s.crown, leaves: info ? info.leaves : 0, nodes: s.nodes, segments: info ? info.segments : 0, simMs: Math.round(simMs) }; },
  stats() { return tree.stats.map((s) => ({ ...s })); },
  frame() { stage.render(); return renderer.domElement.toDataURL('image/png'); },
};
