// Laboratorium biologiczne: wzrost drzewa (GrowKit js/models/plants/growkit/) — symulacja rok po roku z modelu
// samoorganizującego się drzewa, wygląd w chwili t (wiek + pora roku), wykres wysokości i pierśnicy z wiekiem
// na tle krzywej z literatury. Dla AI: BiologyApi { grow, at, season, play, state, view, frame }.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, WEATHER } from '../../core/stage.js';
import { groundDisc } from '../../world/ground.js';
import { SPECIES } from '../../models/plants/growkit/species.js';
import { growTree, cutWound } from '../../models/plants/growkit/grow.js';
import { createTreeView } from '../../models/plants/growkit/mesh.js';
import { loadState } from '../shared/saved.js';
import { GENES, CODE, speciesDNA, allowed, fixDNA, okDNA, dnaCode, parseCode, randomDNA, fromDNA } from '../../models/plants/growkit/dna.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
// laboratorium genetyczne (labs/genetics.html, body data-mode="genetics"): ta sama strona, roślina z DNA (dna.js)
const GEN = document.body.dataset.mode === 'genetics';
// nasz dąb z upiększeniami (labs/oak-beauty.html, body data-mode="oak"): ta sama strona i to samo drzewo, tylko dąb, a grafikę dokłada beauty.js
const OAK = document.body.dataset.mode === 'oak', beautyKit = OAK ? await import('./beauty.js') : null;
const KEY = GEN ? 'tornado.genetics.v1' : OAK ? 'tornado.oakbeauty.tree.v1' : 'tornado.biology.v1';
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toLocaleString('pl', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
// parametry modelu w UI: [klucz, nazwa, min, max, krok, opis]
const PARAMS = [
  ['years', 'Lata symulacji', 1, 70, 1, 'Ile lat liczyć (w osobnym wątku): 50 lat ~1–3 s i ~140 tys. metamerów, 70 lat ~7 s i ~440 tys. (ciężko dla karty); limit 600 tys.'],
  ['seed', 'Ziarno', 1, 999, 1, 'Ten sam zestaw liczb — to samo drzewo; inne ziarno — inny osobnik tego samego gatunku'],
  ['apical0', 'Przewodnik (młode)', 0.4, 0.75, 0.01, 'Kontrola wierzchołkowa λ młodego drzewa: ile zasobu na rozgałęzieniu idzie dalej osią (> 0,5 — przewodnik wygrywa)'],
  ['apical1', 'Przewodnik (stare)', 0.4, 0.75, 0.01, 'λ po ~45 latach: dąb traci przewodnik i rozkłada koronę'],
  ['alpha', 'Zasób na światło', 1.5, 6, 0.05, 'α: ile metamerów rocznie na jednostkę zebranego światła'],
  ['shed', 'Samooczyszczanie', 0, 0.2, 0.005, 'Próg światła na metamer, poniżej którego gałąź boczna obumiera (po 2 latach)'],
  ['leonardo', 'Wykładnik Leonarda', 1.8, 2.6, 0.05, 'Δ w d^Δ = Σ d_i^Δ — pomiary drzew: 1,8–2,3 (Eloy 2011)'],
  ['light', 'Fototropizm', 0, 2, 0.05, 'Siła skręcania pędów do światła (×)'],
  ['gravity', 'Grawitropizm', 0, 2, 0.05, 'Siła wzrostu pędów w górę (×)'],
  ['angle', 'Kąt odgałęzień', 25, 80, 1, 'Kąt między pędem bocznym a osią (°)'],
];
const DEF = (sp) => ({ species: sp.id, years: sp.years || 50, seed: 1, apical0: sp.apical[0], apical1: sp.apical[1], alpha: sp.alpha, shed: sp.shed, leonardo: sp.leonardo, light: 1, gravity: 1, angle: sp.angle });
const CUT_KINDS = { bud: 'Skrócenie nad pąkiem', stub: 'Skrócenie z kikutem', collar: 'Usunięcie przy obrączce', flush: 'Na równo z pniem (błąd)' };
const okCut = (c) => c && typeof c === 'object' && Number.isFinite(c.t) && c.t >= 0 && c.t <= 70 && Number.isInteger(c.node) && c.node >= 0
  && Number.isFinite(c.pos) && c.pos >= 0 && c.pos <= 1 && Object.hasOwn(CUT_KINDS, c.kind) && Number.isFinite(c.angle) && c.angle >= -60 && c.angle <= 60;
const DNA0 = { ...speciesDNA('oak'), leaf: 'birch', flower: 'rose' };   // pierwsza roślina laboratorium genetycznego: dąb z liśćmi brzozy i kwiatami róży
const S = loadState(KEY, { ...(GEN ? { ...DEF(fromDNA(DNA0)), dna: DNA0, age: 12.47 } : DEF(SPECIES.oak)), ...(GEN ? {} : { age: 40.6 }), dnaAge: 0, speed: 1, leaves: true, autoCam: true, weather: OAK ? 'clear' : 'fair', sunEl: OAK ? 24 : 38, sunAz: OAK ? 70 : 215, cuts: [], cutKind: 'bud', cutAngle: 0 }, {
  cuts: (v) => Array.isArray(v) && v.length <= 200 && v.every(okCut), cutKind: Object.keys(CUT_KINDS), cutAngle: (v) => v >= -60 && v <= 60,
  species: GEN ? ['gmo'] : OAK ? ['oak'] : Object.keys(SPECIES), dna: okDNA, weather: Object.keys(WEATHER), sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360, speed: (v) => v > 0 && v <= 16,
  ...Object.fromEntries(PARAMS.map(([k, , lo, hi]) => [k, (v) => v >= lo && v <= hi])),
});
// gatunek teraz: w laboratorium genetycznym — złożony z DNA
const spNow = () => (GEN ? fromDNA(S.dna) : SPECIES[S.species]);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };

const stage = createStage($('view'), { shadow: 4096 });
const { scene, camera, renderer } = stage;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
camera.near = 0.01; camera.updateProjectionMatrix();   // zbliżenie do cięcia na cienkiej gałęzi
const ground = groundDisc(160, 3); scene.add(ground);
// upiększenia; zmiana siatki gałęzi buduje widok od nowa z tego samego drzewa
const beauty = OAK ? beautyKit.createBeauty({ stage, ground, mount: document.getElementById('beauty'), rebuild: () => { if (tree) applyTree(tree, simMs); } }) : null;

/* ---------------- drzewo ---------------- */
let tree = null, view = null, info = null, dirty = true, simMs = 0;
// widok w chwili S.age; ukrytych liści nie buduje (tylko je liczy)
const upd = () => { const r = view.update(S.age, { leaves: S.leaves }); if (view.leaves) view.leaves.visible = S.leaves; if (beauty) beauty.tree(view, tree, S.age, r); return r; };
// limit metamerów: przy skrajnych parametrach (70 lat, duży zasób, bez samooczyszczania) drzewo ma ponad milion
// metamerów i kilka GB pamięci; symulacja kończy się wtedy na roku, w którym limit przekroczono — i mówi o tym
const MAX_NODES = 600000;
const simOpts = () => ({ years: S.years, seed: S.seed, apical: [S.apical0, S.apical1], alpha: S.alpha, shed: S.shed, leonardo: S.leonardo, light: S.light, gravity: S.gravity, angle: S.angle, cuts: canPrune(spNow()) ? S.cuts : [], maxNodes: MAX_NODES });
// liczenie na tej stronie (BiologyApi, testy — od razu, bez czekania)
function regrow() {
  if (worker) { worker.terminate(); worker = null; if (cancelJob) cancelJob(); }   // liczenie w wątku jest już nieaktualne
  const t0 = performance.now();
  applyTree(growTree(spNow(), simOpts()), performance.now() - t0);
}
// liczenie w osobnym wątku (grow-worker.js): strona odpowiada; nowe liczenie przerywa poprzednie
let worker = null, cancelJob = null, jobId = 0;
function growAsync(onProgress) {
  if (worker) { worker.terminate(); worker = null; if (cancelJob) cancelJob(); }
  return new Promise((resolve, reject) => {
    const species = S.species, dna = GEN ? { ...S.dna } : null, spJob = spNow(), id = ++jobId, t0 = performance.now();
    let w;
    try { w = new Worker(new URL('../../models/plants/growkit/grow-worker.js', import.meta.url), { type: 'module' }); }
    catch { const t = growTree(spJob, simOpts()); resolve({ tree: t, ms: performance.now() - t0 }); return; }
    worker = w; cancelJob = () => { cancelJob = null; reject(Object.assign(new Error('przerwane'), { cancelled: true })); };
    const end = () => { w.terminate(); if (worker === w) { worker = null; cancelJob = null; } };
    w.onmessage = (e) => {
      const d = e.data; if (d.id !== id) return;
      if (d.progress) { if (onProgress) onProgress(...d.progress); return; }
      end();
      if (d.error) reject(new Error(d.error)); else { d.tree.sp = spJob; resolve({ tree: d.tree, ms: performance.now() - t0 }); }
    };
    w.onerror = (ev) => { ev.preventDefault(); end(); try { const t = growTree(spJob, simOpts()); resolve({ tree: t, ms: performance.now() - t0 }); } catch (err) { reject(err); } };
    w.postMessage({ id, species, dna, opts: simOpts() });
  });
}
let started = false;
function applyTree(t, ms) {
  tree = t; simMs = ms;
  // zaznaczenie wskazuje metamer starego drzewa — w nowym ten numer to inna gałąź albo nic
  if (sel) { sel = null; showSel(); $('selInfo').textContent = SEL_HINT; }
  if (view) { scene.remove(view.group); view.dispose(); }   // kora, liście, materiały — tekstury są wspólne, zostają
  view = createTreeView(tree, beauty ? beauty.viewOpts() : {}); scene.add(view.group);
  $('age').max = String(tree.years - 0.001);
  if (S.age > tree.years - 0.001) S.age = tree.years - 0.4;
  setAge(S.age);   // suwak i napis wieku — także gdy nowe drzewo ma mniej lat (inny gatunek)
  const last = tree.stats[tree.stats.length - 1], L = tree.limit;
  $('simInfo').textContent = `Policzone w ${fmt(simMs / 1000, 1)} s: ${tree.nodes.length.toLocaleString('pl')} metamerów w ${tree.years} latach (żywych na końcu ${last.nodes.toLocaleString('pl')}).`
    + (L ? ` Zatrzymane po ${L.year} latach z ${L.asked}: przekroczony limit ${L.max.toLocaleString('pl')} metamerów (pamięć). Zmniejsz zasób na światło albo zwiększ samooczyszczanie.` : '');
  buildWounds(); cutList(); why(); pruneUi();
  dirty = true; chart();
  if (!started) {   // pierwsze drzewo: wiek, kamera, BiologyApi
    started = true; setAge(S.age); info = upd(); dirty = false; camFor('Całe drzewo'); window.BiologyApi = API;
  }
}
// liczenie z kartą postępu (rok po roku); przerwane przez nowsze — bez błędu
const regrowUi = (title = 'Drzewo rośnie', after = null) => {
  const go = async (step) => {
    try {
      const r = await growAsync((y, Y, n) => step(`Rok ${y} z ${Y} · ${n.toLocaleString('pl')} metamerów`, 0.05 + 0.85 * y / Y));
      await step('Budowa modelu', 0.92); applyTree(r.tree, r.ms); if (after) after();
    } catch (err) { if (!err.cancelled) throw err; }
  };
  return window.LabLoad && window.LabLoad.run ? window.LabLoad.run(title, go) : go(() => Promise.resolve());
};

/* ---------------- czas ---------------- */
const monthOf = (f) => MONTHS[Math.min(11, Math.floor(f * 12))];
const yearsWord = (n) => (n === 1 ? 'rok' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'lata' : 'lat');
function setAge(t, keep) {
  if (!tree) return;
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
if ($('species')) Object.entries(SPECIES).forEach(([k, s]) => $('species').append(el('option', { value: k, textContent: `${s.name} (${s.latin})` })));
if ($('species')) $('species').value = S.species;
// inny gatunek — jego parametry domyślne i nowe drzewo (cięcia do niego nie pasują)
if ($('species')) $('species').onchange = () => { const k = $('species').value; if (!Object.hasOwn(SPECIES, k)) return; Object.assign(S, DEF(SPECIES[k])); S.cuts = []; fill(); save(); regrowUi(); };
const outs = {};
for (const [k, name, lo, hi, step, title] of PARAMS) {
  const inp = el('input', { type: 'range', min: lo, max: hi, step, value: S[k], title }), out = el('output');
  const show = () => { out.textContent = Number.isInteger(step) ? String(S[k]) : fmt(S[k], step < 0.01 ? 3 : 2); };
  inp.oninput = () => { S[k] = +inp.value; show(); save(); };
  inp.setAttribute('aria-label', name); outs[k] = [inp, show]; show();
  $('params').append(el('div', { className: 'row', title }, el('span', { textContent: name }), inp, out));
}
const fill = () => { for (const k in outs) { outs[k][0].value = S[k]; outs[k][1](); } };
$('regrow').onclick = () => { S.cuts = []; regrowUi(); };   // inne parametry — inne drzewo, cięcia do niego nie pasują
$('defaults').onclick = () => { Object.assign(S, DEF(spNow())); S.cuts = []; fill(); save(); regrowUi(); };
/* ---------------- laboratorium genetyczne: geny ---------------- */
// każdy gen — lista dawców (gatunków), których allel wolno wybrać przy danym pokroju; zmiana genu — nowa roślina
// (parametry z okna Drzewo wracają do wartości pokroju, bo to on niesie geny wzrostu)
const SP_NAME = (k) => (k === '-' ? 'brak' : SPECIES[k].name);
function setDNA(d, why) { S.dna = fixDNA(d); Object.assign(S, DEF(fromDNA(S.dna))); S.cuts = []; fill(); save(); genesUi(); if (why) $('dnaWhy').textContent = why; regrowUi('Roślina rośnie'); }
function genesUi() {
  if (!GEN) return;
  const d = S.dna;
  $('genes').replaceChildren(...GENES.map((g) => {
    const sel = el('select', { title: g.what }); sel.setAttribute('aria-label', g.name);
    for (const k of allowed(g.key, d.form)) sel.append(el('option', { value: k, textContent: (k === '-' ? '— ' : `${CODE[k]} · `) + SP_NAME(k) }));
    sel.value = d[g.key];
    sel.onchange = () => setDNA({ ...S.dna, [g.key]: sel.value }, `${g.name}: ${SP_NAME(sel.value)}.`);
    return el('div', { className: 'row', title: g.what }, el('span', { textContent: g.name }), sel, el('output', { textContent: d[g.key] === '-' ? '-' : CODE[d[g.key]] }));
  }));
  $('dnaCode').value = dnaCode(d);
  $('dnaName').textContent = fromDNA(d).name;
  $('dnaStrand').replaceChildren(...GENES.map((g) => { const k = d[g.key]; return el('span', { className: `base b-${k === '-' ? 'none' : k}`, textContent: k === '-' ? '-' : CODE[k], title: `${g.name}: ${SP_NAME(k)}` }); }));
}
if (GEN) {
  Object.entries(SPECIES).forEach(([k, s]) => $('dnaFrom').append(el('option', { value: k, textContent: `${CODE[k]} · ${s.name}` })));
  $('dnaRandom').onclick = () => setDNA(randomDNA(), 'Wylosowany zestaw genów.');
  $('dnaLike').onclick = () => { const k = $('dnaFrom').value; if (Object.hasOwn(SPECIES, k)) setDNA(speciesDNA(k), `DNA gatunku: ${SPECIES[k].name}.`); };
  $('dnaCode').onchange = () => { const d = parseCode($('dnaCode').value); if (d) setDNA(d, 'DNA z zapisu.'); else { $('dnaWhy').textContent = `Zły zapis: ${GENES.length} znaków, litery gatunków (${Object.values(CODE).join(' ')}) albo „-”, geny pasujące do pokroju.`; $('dnaCode').value = dnaCode(S.dna); } };
  genesUi();
}
$('newTree').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 998); S.cuts = []; fill(); save(); regrowUi(); };
$('showLeaves').checked = S.leaves; $('showLeaves').onchange = () => { S.leaves = $('showLeaves').checked; save(); dirty = true; };
$('autoCam').checked = S.autoCam; $('autoCam').onchange = () => { S.autoCam = $('autoCam').checked; save(); };

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, 4, 0), dist: 18, yaw: 0.7, pitch: 0.12 };
const CAMS = {
  'Całe drzewo': (h) => ({ y: h * 0.48, dist: Math.max(tree && tree.sp.herb ? 0.5 : 3, h * 1.75), pitch: 0.12 }),   // roślina zielna — bliżej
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
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(-1.2, Math.min(1.52, orbit.pitch + dy * 0.004));
});
cv.addEventListener('pointerup', (e) => { if (drag && picking && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) pickAt(e); drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(120, Math.max(0.12, orbit.dist * Math.exp(e.deltaY * 0.0011))); if (S.autoCam) { S.autoCam = false; $('autoCam').checked = false; save(); } }, { passive: false });
const held = new Set(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
function moveKeys(dt) {
  if (!held.size) return;
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0), u = (held.has('KeyQ') ? 1 : 0) - (held.has('KeyE') ? 1 : 0);
  if (!f && !s && !u) return;
  if (S.autoCam) { S.autoCam = false; $('autoCam').checked = false; save(); }
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x);
  const v = Math.max(1, orbit.dist) * 0.8 * dt;
  orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
  orbit.target.y = Math.max(0, orbit.target.y + u * v);   // Q — w górę, E — w dół
}
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); setPlay(!playing); }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(e.code)) held.add(e.code);
});

/* ---------------- przycinanie ---------------- */
// Wskazanie: promień myszy w korę → metamer i miejsce wzdłuż niego. Cięcie dopisuje się do S.cuts (chwila = suwak
// Wiek) i drzewo liczy się od nowa z cięciami (grow.js: applyCut); późniejsze cięcia znikają, bo drzewo po nich jest inne.
let picking = false, sel = null;
const SEL_HINT = $('selInfo').textContent;
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
const markMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a, depthTest: false, transparent: true, opacity: 0.9 });
const mark = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 32), markMat); mark.renderOrder = 10; mark.visible = false; scene.add(mark);
const woundGroup = new THREE.Group(); scene.add(woundGroup);
const woodTex = (() => {   // przekrój drewna: słoje, jaśniejszy biel, ciemniejsza twardziel
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let r = 128; r > 0; r -= 1) { const k = r / 128, ring = 0.5 + 0.5 * Math.sin(r * 0.9); g.fillStyle = `rgb(${Math.round(196 - 40 * (1 - k) - 14 * ring)},${Math.round(160 - 46 * (1 - k) - 12 * ring)},${Math.round(110 - 40 * (1 - k) - 10 * ring)})`; g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
const callusMat = new THREE.MeshStandardMaterial({ color: '#5e4b3a', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 });
const disc = new THREE.CircleGeometry(1, 40);
let wounds = [];
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function axisStart(i) { let a = tree.nodes[i]; while (a.parent >= 0 && tree.nodes[a.parent].main === a.i) a = tree.nodes[a.parent]; return a; }
function pickAt(e) {
  const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObject(view.bark, false)[0];
  if (!hit) { $('selInfo').textContent = 'Nie trafiono w gałąź — kliknij w korę (najłatwiej po zbliżeniu kółkiem myszy).'; return; }
  const i = view.nodeAtVertex(hit.face.a), f = view.frame(i);
  if (!f) return;
  const p0 = V(f.p0), d = V(f.d), along = hit.point.clone().sub(p0).dot(d);
  setSel(i, Math.min(1, Math.max(0, along / Math.max(1e-4, f.len))));
}
function setSel(i, pos) {
  const n = tree.nodes[i], f = view.frame(i);
  if (!n || !f) { sel = null; showSel(); return; }
  sel = { node: i, pos };
  showSel(); placeMark();
}
function placeMark() {
  if (!sel || !view.frame(sel.node)) { mark.visible = false; return; }
  // pierścień leży w płaszczyźnie cięcia: przechylony o kąt cięcia wokół tej samej osi co rana (woundPlace) i wydłużony
  // o 1/cos — tak jak elipsa, którą płaszczyzna wycina z walca gałęzi
  const f = view.frame(sel.node), d = V(f.d), p = V(f.p0).addScaledVector(d, f.len * sel.pos), a = S.cutAngle * Math.PI / 180;
  const side = new THREE.Vector3(0, 1, 0).cross(d); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
  const n = d.clone().applyAxisAngle(side, a), long = n.clone().cross(side).normalize(), s = Math.max(0.004, f.r * 1.7);
  mark.position.copy(p); mark.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, long, n));
  mark.scale.set(s, s / Math.cos(a), s); mark.visible = true;
}
const seasonOf = (t) => { const f = t - Math.floor(t), ph = tree.sp.phen; return f < ph.burst ? 'spoczynek przed pękaniem pąków' : f > ph.fall[1] ? 'spoczynek po opadnięciu liści' : 'sezon wegetacji'; };
const dormant = (t) => seasonOf(t) !== 'sezon wegetacji';
const lowReserve = (t) => { const f = t - Math.floor(t), ph = tree.sp.phen; return f > ph.burst + ph.flush && f < 0.75; };   // jak w grow.js (Kays i Canham 1991)
function leavesUnder(i) { let c = 0; const st = [i], Y = Math.floor(S.age); while (st.length) { const n = tree.nodes[st.pop()]; if (n.removed <= S.age || n.dead <= Y) continue; if (n.y === Y) c += n.leaves; if (n.main >= 0) st.push(n.main); st.push(...n.lats); } return c; }
function showSel() {
  if (sel && !tree.nodes[sel.node]) sel = null;
  $('zoomSel').disabled = !sel; $('doCut').disabled = !sel;
  if (!sel) { mark.visible = false; return; }
  const n = tree.nodes[sel.node], a0 = axisStart(sel.node), Y = Math.floor(S.age);
  const r = Math.max(tree.sp.r0, n.r ? n.r[Math.max(0, Math.min(n.r.length - 1, Y - n.y))] : tree.sp.r0);
  const what = a0.parent < 0 ? 'pień (przewodnik)' : `gałąź ${n.order}. rzędu`;
  $('selInfo').textContent = `${what}, drewno ${Math.max(0, Y - n.y)}-letnie, średnica ${fmt(r * 2000, 1)} mm, ${fmt(n.p0[1], 1)} m nad ziemią; pora: ${seasonOf(S.age)}.`;
  why();
}
function why() {
  const k = S.cutKind, a = S.cutAngle, out = [];
  out.push({
    bud: 'Skrócenie nad pąkiem (1 cm nad nim): znika wierzchołek, więc pąki tuż pod cięciem przestają być hamowane i ruszają — na pędzie pionowym tuż pod cięciem, na pochylonym dalej w dół. Kilka silnych pędów, korona gęstnieje. Gdy tuż pod cięciem jest gałąź boczna co najmniej 1/3 grubości, a drewno ma 3+ lata, to redukcja: gałąź przejmuje prowadzenie i pąki się nie budzą.',
    stub: 'Kikut nad pąkiem: odrasta tak samo jak przy skróceniu (w sadach długość kikuta nie zmieniała liczby nowych pędów), ale kikut zamiera do pąka i rana zaczyna zarastać dopiero po nim — dłużej otwarte martwe drewno.',
    collar: 'Usunięcie przy obrączce (Shigo): obrączka zostaje — to strefa, która odgradza rozkład drewna; rana tylko ~5 % szersza od gałęzi. Wierzchołek osi zostaje, więc pąki się nie budzą — prawie bez nowych pędów.',
    flush: 'Na równo z pniem — błąd do porównania: rana ~40 % szersza, zniszczona obrączka, więcej przebarwień i próchnicy w pniu; zarasta dłużej.',
  }[k]);
  out.push(a !== 0 ? `Kąt ${a}° (${a > 0 ? 'w jedną' : 'w drugą'} stronę — znak to tylko kierunek skosu): rana dłuższa (pole ×${fmt(1 / Math.cos(a * Math.PI / 180), 2)}), ale zarasta od boków, więc prawie tak samo szybko; badania nie wykazały wpływu kąta na odrastanie — rada „45°” to tradycja (żeby woda spływała).` : 'Kąt 0°: prostopadle — najmniejsza rana.');
  out.push(lowReserve(S.age) ? 'Teraz środek sezonu: zapasy w korzeniach najniższe — odrośnie słabiej (w modelu o połowę, liczba przyjęta) i dopiero od następnej wiosny.' : dormant(S.age) ? 'Teraz spoczynek: zapasy w korzeniach nietknięte — najsilniejsze odrastanie wiosną.' : 'Teraz początek albo koniec sezonu: zapasów jeszcze dużo (najmniej ich od końca przyrostu pędów do późnego lata).');
  if (sel && tree.nodes[sel.node]) {
    const Y = Math.floor(S.age), all = tree.stats[Math.min(tree.stats.length - 1, Y)].leaves || 1;
    const root = k === 'collar' || k === 'flush' ? axisStart(sel.node).i : sel.node, part = leavesUnder(root) / all;
    if (part > 0.25) out.push(`Uwaga: usuwasz ~${fmt(part * 100, 0)} % liści — zalecenie: najwyżej 25 % korony naraz (ANSI A300). Ponad to drzewo przez 2 lata rośnie wolniej, pień przyrasta słabiej, a na poziomych konarach wyrasta więcej wilków.`);
    if ((k === 'collar' || k === 'flush') && axisStart(sel.node).parent < 0) out.push('Pnia się nie usuwa — wybierz skrócenie.');
  }
  $('cutWhy').textContent = out.join(' ');
}
$('cutKind').replaceChildren(...Object.entries(CUT_KINDS).map(([k, v]) => el('option', { value: k, textContent: v })));
$('cutKind').value = S.cutKind; $('cutKind').onchange = () => { S.cutKind = $('cutKind').value; save(); why(); };
$('cutAngle').value = S.cutAngle; $('cutAngleV').textContent = S.cutAngle + '°';
$('cutAngle').oninput = () => { S.cutAngle = +$('cutAngle').value; $('cutAngleV').textContent = S.cutAngle + '°'; save(); why(); placeMark(); };
// przycinanie tylko u gatunków z regułami cięcia z badań (dąb, lagerstremia); pozostałe (brzoza, rośliny zielne —
// `noPrune` albo `herb` w species.js) bez przycinania: okno nieczynne, bez wskazywania i znacznika
function canPrune(sp) { return !(sp.herb || sp.noPrune); }
function prunable() { return !(tree && !canPrune(tree.sp)); }
function pruneUi() {
  const on = prunable();
  if (!on) { picking = false; $('pick').classList.remove('on'); document.body.classList.remove('picking'); sel = null; showSel(); mark.visible = false; }
  $('pick').disabled = !on; $('cutKind').disabled = !on; $('cutAngle').disabled = !on;
  $('selInfo').textContent = on ? SEL_HINT : 'Ten gatunek nie ma przycinania — reguły cięcia z badań są na razie tylko dla dębu i lagerstremii.';
}
$('pick').onclick = () => { if (!prunable()) return; picking = !picking; $('pick').classList.toggle('on', picking); document.body.classList.toggle('picking', picking); };
$('zoomSel').onclick = () => zoomSel();
$('doCut').onclick = () => doCut();
function zoomTo(p, r, n = null) {
  S.autoCam = false; $('autoCam').checked = false; orbit.target.copy(p); orbit.dist = Math.max(0.14, r * 16); orbit.pitch = Math.max(orbit.pitch, 0.1);
  if (n) {   // patrz na ranę: z góry, gdy jest na końcu pędu, z boku (od strony rany), gdy na pniu
    const h = Math.hypot(n.x, n.z);
    orbit.pitch = Math.min(1.1, Math.max(0.12, Math.asin(Math.min(1, Math.max(-1, n.y))) * 0.85));
    if (h > 0.3) orbit.yaw = Math.atan2(n.x, n.z);
  }
  save();
}
function zoomSel() { if (!sel) return; const f = view.frame(sel.node); if (f) zoomTo(V(f.p0).addScaledVector(V(f.d), f.len * sel.pos), f.r); }
function doCut() {
  if (sel && !tree.nodes[sel.node]) { sel = null; showSel(); }
  if (!sel) return null;
  const k = S.cutKind;
  if ((k === 'collar' || k === 'flush') && axisStart(sel.node).parent < 0) { why(); return null; }
  const n = tree.nodes[sel.node], pos = k === 'bud' ? Math.min(1, 0.01 / n.len) : k === 'stub' ? sel.pos : 0;
  // w dół: cięcie nie może wypaść po chwili z suwaka — inaczej gałąź zostaje widoczna, dopóki czas nie ruszy
  const t = Math.floor(S.age * 1000 + 1e-6) / 1000;
  const later = S.cuts.filter((c) => c.t > t).length;
  S.cuts = S.cuts.filter((c) => c.t <= t);
  S.cuts.push({ t, node: sel.node, pos, kind: k, angle: S.cutAngle });
  save();
  const i = S.cuts.length - 1;
  const after = () => { setAge(S.age); info = upd(); dirty = false; placeWounds(); sel = null; showSel(); zoomCut(i); $('selInfo').textContent = 'Przycięte. ▶ Rośnij pokaże, jak drzewo odrasta i jak zarasta rana; 🔍 przy cięciu na liście wraca do niego.'; if (later) $('selInfo').textContent = `Usunięte późniejsze cięcia (${later}): drzewo po nowym cięciu rośnie inaczej.`; };
  if (window.BiologyApiSync) { regrow(); after(); } else regrowUi('Drzewo odrasta po cięciu', after);
  return S.cuts[i];
}
function woundOf(i) {
  const c = tree.cuts.find((x) => Math.abs(x.t - S.cuts[i].t) < 1e-6 && x.node === S.cuts[i].node), w = c && c.applied ? cutWound(tree, c, S.cuts[i].angle) : null;
  return w ? { applied: true, widthMm: +(w.width * 1000).toFixed(1), areaCm2: +(w.area * 1e4).toFixed(2), closedYear: w.closed, reduction: !!c.reduction } : { applied: false };
}
// rany: krąg kalusa (ciemny) i odsłonięte drewno (jaśniejsze, ze słojami) — drewno maleje, gdy rana zarasta od brzegu
function buildWounds() {
  woundGroup.clear(); wounds = [];
  S.cuts.forEach((uc, i) => {
    const c = tree.cuts.find((x) => Math.abs(x.t - uc.t) < 1e-6 && x.node === uc.node);
    if (!c || !c.applied) return;
    const w = cutWound(tree, c, uc.angle), g = new THREE.Group();
    const cal = new THREE.Mesh(disc, callusMat), wood = new THREE.Mesh(disc, woodMat); wood.position.z = 0.0004;
    g.add(cal, wood); woundGroup.add(g); wounds.push({ i, c, uc, w, g, cal, wood });
  });
}
function woundPlace(W) {
  const { c, uc, w } = W, nodes = tree.nodes;
  if (c.kind === 'collar' || c.kind === 'flush') {
    const J = view.frame(c.junction), a0 = nodes[c.base];
    if (!J) return null;
    const jd = V(J.d), out = V(a0.d).addScaledVector(jd, -V(a0.d).dot(jd)).normalize();
    return { p: V(J.p1).addScaledVector(out, J.r * 0.98), n: out, along: jd };
  }
  const f = view.frame(c.node);
  if (!f) return null;
  const d = V(f.d), side = new THREE.Vector3(0, 1, 0).cross(d); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
  return { p: V(f.p0).addScaledVector(d, f.len), n: d.clone().applyAxisAngle(side, uc.angle * Math.PI / 180), along: side };
}
const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
function placeWounds() {
  for (const W of wounds) {
    const show = S.age >= W.uc.t, pl = show && woundPlace(W);
    W.g.visible = !!pl; if (!pl) continue;
    W.g.position.copy(pl.p); W.g.quaternion.setFromUnitVectors(Z, pl.n);
    // elipsa: dłuższa oś wzdłuż skosu (przy usunięciu — wzdłuż pnia)
    const a = new THREE.Vector3(1, 0, 0).applyQuaternion(W.g.quaternion), tw = Math.atan2(a.clone().cross(pl.along).dot(pl.n), a.dot(pl.along));
    W.g.rotateZ(tw);
    const R = W.w.width / 2, L = W.w.length / 2, open = W.w.openAt(S.age);
    W.g.scale.set(L, R, 1);
    W.wood.visible = open > 0.02; W.wood.scale.setScalar(Math.max(0.02, open));
  }
}
function zoomCut(i) {
  const W = wounds.find((x) => x.i === i); if (!W) return;
  placeWounds(); const pl = woundPlace(W); if (pl) zoomTo(pl.p.clone().addScaledVector(pl.n, W.w.width * 0.2), W.w.width / 2, pl.n);
}
function cutList() {
  const rows = S.cuts.map((uc, i) => {
    const w = woundOf(i), y = Math.floor(uc.t), m = MONTHS[Math.min(11, Math.floor((uc.t - y) * 12))];
    const txt = `${y} r. ${m} — ${CUT_KINDS[uc.kind].split(' (')[0].toLowerCase()}${uc.angle ? `, ${uc.angle}°` : ''}${w.applied ? `: rana ${fmt(w.widthMm, 0)} mm, ${w.closedYear ? `zarośnie ~${w.closedYear} r.` : 'nie zarośnie do końca symulacji'}${w.reduction ? ', redukcja' : ''}` : ' (nie zadziałało)'}`;
    const z = el('button', { type: 'button', textContent: '🔍', title: 'Zbliż do cięcia' }); z.onclick = () => zoomCut(i);
    const x = el('button', { type: 'button', textContent: '✕', title: 'Cofnij to cięcie' }); x.onclick = () => { S.cuts.splice(i, 1); save(); regrowUi(); };
    return el('div', { className: 'cut' }, el('span', { textContent: txt }), z, x);
  });
  $('cutList').replaceChildren(...(rows.length ? rows : [el('span', { className: 'dimtxt', textContent: 'Jeszcze nic nie przycięto.' })]));
}

/* ---------------- światło ---------------- */
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: w.label || k })));
$('weather').value = S.weather; $('weather').onchange = () => { S.weather = $('weather').value; sky(); save(); };
for (const k of ['sunEl', 'sunAz']) { $(k).value = S[k]; $(k + 'V').textContent = S[k] + '°'; $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + '°'; sky(); save(); }; }
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); if (beauty) beauty.sky(); }
const beautyFrame = (dt) => { if (beauty) beauty.frame(dt, { age: S.age, dist: camera.position.distanceTo(orbit.target), wind: WEATHER[S.weather].wind, trunk: Math.hypot(orbit.target.x, orbit.target.z) < 1 && view && view.frame(0) ? view.frame(0).r / 1.6 : 0 }); };

/* ---------------- pętla ---------------- */
let last = performance.now(), statT = 0, buildT = 0;
function loop(now) {
  if (!tree) { last = now; stage.render(); requestAnimationFrame(loop); return; }   // pierwsze drzewo jeszcze się liczy
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing) { setAge(S.age + dt * S.speed); if (S.age >= tree.years - 0.002) setPlay(false); }
  if (dirty && now - buildT > (playing ? 60 : 0)) {
    info = upd(); dirty = false; buildT = now; placeWounds(); placeMark();
    if (S.autoCam) camFor('Całe drzewo');
  }
  view.tick(dt, playing ? S.speed : 0);   // spadające liście (czas rzeczywisty)
  moveKeys(dt);
  camera.position.set(orbit.target.x + orbit.dist * Math.sin(orbit.yaw) * Math.cos(orbit.pitch), orbit.target.y + orbit.dist * Math.sin(orbit.pitch), orbit.target.z + orbit.dist * Math.cos(orbit.yaw) * Math.cos(orbit.pitch));
  { const g = beauty && beauty.state.meadow ? beauty.groundAt(camera.position.x, camera.position.z) : 0; if (camera.position.y < g + 0.15) camera.position.y = g + 0.15; }
  camera.lookAt(orbit.target);
  const h = info ? info.height : 5;
  stage.follow(new THREE.Vector3(0, 0, 0), Math.max(beauty ? Math.min(6, 1.2 + h * 1.5) : 6, h * 1.2));
  beautyFrame(dt);
  stage.render();
  if (now - statT > 400) { statT = now; statsRows(); chart(); save(); }
  requestAnimationFrame(loop);
}

sky();
requestAnimationFrame(loop);
// pierwsze drzewo w wątku — karta startowa pokazuje lata; BiologyApi pojawia się, gdy drzewo jest gotowe (applyTree)
regrowUi('Drzewo rośnie');

// BiologyApi: grow(params) — od nowa (pola jak w oknie Drzewo, species: 'oak' | 'crape'), at(lata) — wiek i pora roku, season('Wiosna'|…),
// play(bool), view(nazwa ujęcia), state() — wiek, wysokość, pierśnica, liście; frame() — PNG
const API = {
  // laboratorium genetyczne: dna(d | zapis literami) — nowa roślina; random() — losowy zestaw genów; genes() — opis genów
  dna(d) { if (!GEN) throw new Error('BiologyApi.dna: tylko w labs/genetics.html'); const v = typeof d === 'string' ? parseCode(d) : d && okDNA(d) ? d : null; if (!v) throw new Error('BiologyApi.dna: złe DNA'); S.dna = fixDNA(v); Object.assign(S, DEF(fromDNA(S.dna))); S.cuts = []; fill(); save(); genesUi(); regrow(); setAge(S.age); info = upd(); dirty = false; return { code: dnaCode(S.dna), name: tree.sp.name, ...this.state() }; },
  random() { return this.dna(randomDNA()); },
  genes() { return GENES.map((g) => ({ key: g.key, name: g.name, value: GEN ? S.dna[g.key] : null, allowed: GEN ? allowed(g.key, S.dna.form) : g.tree })); },
  grow(p = {}) {
    if (p.species !== undefined) {   // inny gatunek: jego parametry domyślne, cięcia znikają
      if (GEN) throw new Error('BiologyApi.grow: w laboratorium genetycznym gatunek ustawia dna()');
      if (!Object.hasOwn(SPECIES, p.species)) throw new Error(`BiologyApi.grow: species — ${Object.keys(SPECIES).join(', ')}`);
      if (OAK && p.species !== 'oak') throw new Error('BiologyApi.grow: na tej stronie jest tylko dąb');
      Object.assign(S, DEF(SPECIES[p.species])); S.cuts = []; if ($('species')) $('species').value = S.species;
    }
    for (const [k, , lo, hi] of PARAMS) if (Object.hasOwn(p, k)) { const v = +p[k]; if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`BiologyApi.grow: ${k} poza zakresem ${lo}…${hi}`); S[k] = v; }
    fill(); save(); regrow(); setAge(S.age); info = upd(); dirty = false; return this.state();
  },
  at(t) { const v = +t; if (!Number.isFinite(v)) throw new Error('BiologyApi.at: wiek w latach'); setAge(v); info = upd(); dirty = false; placeWounds(); placeMark(); if (S.autoCam) camFor('Całe drzewo'); return this.state(); },
  season(name) { if (!Object.hasOwn(SEASONS, name)) throw new Error(`BiologyApi.season: ${Object.keys(SEASONS).join(', ')}`); return this.at(Math.floor(S.age) + SEASONS[name]); },
  play(on = true) { setPlay(!!on); },
  view(name) { if (!Object.hasOwn(CAMS, name)) throw new Error(`BiologyApi.view: ${Object.keys(CAMS).join(', ')}`); camMode = name; S.autoCam = name === 'Całe drzewo'; camFor(name); return name; },
  state() { const s = tree.stats[Math.min(tree.stats.length - 1, Math.floor(S.age))]; return { age: S.age, height: info ? info.height : s.height, dbh: s.dbh, crown: s.crown, leaves: info ? info.leaves : 0, litter: info ? info.litter || 0 : 0, falling: view ? view.falling : 0, nodes: s.nodes, segments: info ? info.segments : 0, simMs: Math.round(simMs) }; },
  stats() { return tree.stats.map((s) => ({ ...s })); },
  // przycinanie: select({ node, pos }) — wskazanie (jak kliknięcie), cut({ kind, angle }) — cięcie w chwili S.age,
  // cuts() — lista z raną, uncut(i), zoom(i | 'sel'), newTree(seed?)
  select({ node, pos = 0.5 } = {}) { if (!prunable()) throw new Error('BiologyApi.select: ten gatunek nie ma przycinania'); if (!Number.isInteger(node) || !tree.nodes[node]) throw new Error('BiologyApi.select: node — numer metameru'); const p = +pos; if (!Number.isFinite(p) || p < 0 || p > 1) throw new Error('BiologyApi.select: pos 0…1'); info = upd(); setSel(node, p); return sel && { ...sel }; },
  cut({ kind = S.cutKind, angle = S.cutAngle } = {}) { if (!prunable()) throw new Error('BiologyApi.cut: ten gatunek nie ma przycinania'); if (!Object.hasOwn(CUT_KINDS, kind)) throw new Error(`BiologyApi.cut: kind — ${Object.keys(CUT_KINDS).join(', ')}`); const a = +angle; if (!Number.isFinite(a) || a < -60 || a > 60) throw new Error('BiologyApi.cut: angle −60…60'); S.cutKind = kind; S.cutAngle = a; window.BiologyApiSync = true; try { return doCut(); } finally { window.BiologyApiSync = false; } },
  cuts() { return S.cuts.map((c, i) => ({ ...c, ...woundOf(i) })); },
  // żywe gałęzie w chwili S.age (pierwszy metamer osi): rząd, wysokość, średnica, wiek, długość w metamerach
  branches({ order = null, min = 0 } = {}) {
    const Y = Math.floor(S.age), out = [];
    for (const n of tree.nodes) {
      if (n.parent < 0 || tree.nodes[n.parent].main === n.i || n.dead <= Y || n.removed <= S.age || n.y > Y) continue;
      if (order !== null && n.order !== order) continue;
      const r = n.r ? n.r[Math.max(0, Math.min(n.r.length - 1, Y - n.y))] : 0; if (r * 2 < min) continue;
      let len = 0; for (let i = n.i; i >= 0 && tree.nodes[i].removed > S.age; i = tree.nodes[i].main) len++;
      out.push({ node: n.i, order: n.order, y: n.y, height: +n.p0[1].toFixed(2), x: +n.p0[0].toFixed(2), z: +n.p0[2].toFixed(2), diameter: +(r * 2).toFixed(4), metamers: len });
    }
    return out;
  },
  // metamery osi od węzła n w górę (do skracania w wybranym miejscu)
  axis(node) { if (!Number.isInteger(node) || !tree.nodes[node]) throw new Error('BiologyApi.axis: numer metameru'); const a = []; for (let i = node; i >= 0; i = tree.nodes[i].main) a.push({ node: i, y: tree.nodes[i].y, height: +tree.nodes[i].p0[1].toFixed(2) }); return a; },
  camera() { return { target: orbit.target.toArray(), dist: orbit.dist, yaw: orbit.yaw, pitch: orbit.pitch }; },
  setCamera({ target, dist, yaw, pitch } = {}) { if (Array.isArray(target) && target.length === 3 && target.every(Number.isFinite)) orbit.target.fromArray(target); if (Number.isFinite(dist) && dist > 0.05 && dist < 200) orbit.dist = dist; if (Number.isFinite(yaw)) orbit.yaw = yaw; if (Number.isFinite(pitch) && Math.abs(pitch) < 1.55) orbit.pitch = pitch; S.autoCam = false; return this.camera(); },
  uncut(i) { if (!Number.isInteger(i) || i < 0 || i >= S.cuts.length) throw new Error('BiologyApi.uncut: numer cięcia'); S.cuts.splice(i, 1); save(); regrow(); setAge(S.age); info = upd(); return S.cuts.length; },
  zoom(i = 'sel') { if (i === 'sel') { zoomSel(); return true; } if (!Number.isInteger(i) || i < 0 || i >= S.cuts.length) throw new Error("BiologyApi.zoom: numer cięcia albo 'sel'"); zoomCut(i); return true; },
  newTree(seed) { const v = seed === undefined ? 1 + Math.floor(Math.random() * 998) : +seed; if (!Number.isInteger(v) || v < 1 || v > 999) throw new Error('BiologyApi.newTree: ziarno 1…999'); S.seed = v; S.cuts = []; fill(); save(); regrow(); setAge(S.age); info = upd(); return v; },
  // upiększenia (tylko labs/oak-beauty.html): beauty() — stan; beauty(true | false) — wszystkie; beauty({ bark: false, … }) — wybrane
  beauty(o) {
    if (!beauty) throw new Error('BiologyApi.beauty: tylko w labs/oak-beauty.html');
    if (typeof o === 'boolean') beauty.all(o);
    else if (o !== undefined) { if (!o || typeof o !== 'object') throw new Error('BiologyApi.beauty: true, false albo { część: true | false }'); for (const [k, v] of Object.entries(o)) if (!Object.hasOwn(beauty.state, k) || typeof v !== 'boolean') throw new Error(`BiologyApi.beauty: ${Object.keys(beauty.state).join(', ')} — true albo false`); for (const [k, v] of Object.entries(o)) beauty.set(k, v); }
    return { ...beauty.state };
  },
  frame() { beautyFrame(0); stage.render(); return renderer.domElement.toDataURL('image/png'); },
};
