// Studio filmowe: montaż na osi czasu z ujęć kamery filmowej — ujęcia po kolei (każde z własnym urządzeniem,
// obiektywem i korekcją barwną), przejścia (cięcie, przenikanie, z czerni, do czerni), napisy (tytuł, dialog, podpis
// miejsca, napisy końcowe), ścieżki dźwięku (silnik, wiatr, trąba) i zapis całego filmu do MP4. Projekt to dane
// (EditKit js/render/film/edit.js) — zapisany w przeglądarce, do pobrania i wczytania jako JSON.
// Animacja: klatki kluczowe parametrów ujęcia (◆ przy suwaku) i akcji (prędkość auta, trąba), trasa auta (kierowca),
// ścieżka kamery (AnimKit, PathKit). Plan zdjęciowy wspólny z kamerą filmową (js/labs/film-camera/set.js). Dla AI: FilmStudioApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { WEATHER } from '../../core/stage.js';
import { createFilmEngine } from './engine.js';
import { saveFilm } from '../../render/film/library.js';
import { compileScript, SCRIPT_SAMPLE, SIZES, SUBJECTS } from '../../render/film/script.js';
import { autoFrame, aimTornado, doctorFilm, storyboard } from './tools.js';
import { loadState, pick } from '../shared/saved.js';
import { POLONEZ } from '../film-camera/set.js';
import { SENSORS, ASPECTS, STOPS, frameOnSensor, apertureDiameter, exposureTime, shutterText } from '../../render/film/lens.js';
import { RIGS, RIG_IDS, rigDefaults, PATH_DEFAULT } from '../../render/film/rigs.js';
import { normalizeProject, normalizeShot, normalizeTitle, layout, at, duration, drawTitles, SAMPLE, SAMPLES, TRANSITIONS_IN, TRANSITIONS_OUT, TITLE_KINDS, GRADE, GRADE_RANGE, TRACKS, ROUTES, routeOf, animPaths, shotAt, ROLES, MOODS, normalizeLine } from '../../render/film/edit.js';
import { TONES, HAIR, SUITS } from '../film-camera/cast.js';
import { sample, setKey, keyAt, normalizeTrack, EASES } from '../../render/film/anim.js';
import { canRecord, frameSize, RESOLUTIONS, BITRATES } from '../../render/film/record.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.filmstudio.v1', PKEY = 'tornado.filmstudio.project.v1';
const FPS = [24, 25, 30, 48, 60];
const DEFAULTS = { samples: 4, res: 0.6, refine: true, guides: false, recW: 1920, recRate: 16, recSamples: 16, recAudio: true, frameSize: 'MS', frameOn: 'car' };
const CHOICES = { samples: (v) => Number.isInteger(v) && v >= 1 && v <= 64, res: (v) => v >= 0.25 && v <= 1, refine: (v) => typeof v === 'boolean', guides: (v) => typeof v === 'boolean',
  recW: (v) => Object.hasOwn(RESOLUTIONS, String(v)), recRate: (v) => Object.hasOwn(BITRATES, String(v)), recSamples: (v) => Number.isInteger(v) && v >= 1 && v <= 256, recAudio: (v) => typeof v === 'boolean',
  frameSize: ['ECU', 'CU', 'MCU', 'MS', 'MLS', 'WS', 'EWS'], frameOn: ['car', 'driver', 'passenger', 'tornado'] };
const S = loadState(KEY, DEFAULTS, CHOICES);
const saveUI = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
let P = (() => { try { const raw = localStorage.getItem(PKEY); return normalizeProject(raw ? JSON.parse(raw) : SAMPLE); } catch { return normalizeProject(SAMPLE); } })();
const saveP = () => { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch { /* prywatny tryb */ } };
let selLine = -1, sel = 0, selTitle = -1, T = 0, playing = false, dirty = true, L = layout(P), total = duration(P);

/* ---------------- świat i klatka (silnik filmu, wspólny z playerem) ---------------- */
if (window.LabLoad) window.LabLoad.step('Plan zdjęciowy', 0.3);
const TLH = () => ($('timeline') ? $('timeline').offsetHeight : 0);
const E = createFilmEngine($('view'), { project: () => P, inset: TLH });
const { stage, scene, camera, renderer, set, shootA, shootB, comp } = E;
const applyWorld = () => E.load();
const filmOf = (w) => E.filmOf(w);
let lastInfo = null;
function renderAt(Tf, { add = false } = {}) {
  lastInfo = E.renderAt(Tf, { add, samples: S.samples, res: S.res });
  hud();
  return lastInfo;
}

/* ---------------- nakładka: pasy, dane, oś czasu ---------------- */
const ui = el('div', { id: 'studioUI' });
const bars = [0, 1, 2, 3].map(() => el('div', { className: 'fcBar' }));
const box = el('div', { className: 'fcFrame' }, ...[0, 1, 2, 3].map((i) => el('i', { className: 'fcLine l' + i })));
const tag = el('div', { className: 'fcTag' });
const prog = el('div', { className: 'fcProgress', hidden: true }, el('b', { textContent: 'Nagrywanie filmu' }), el('progress', { max: 1, value: 0 }), el('span'));
box.append(tag); ui.append(...bars, box, prog); $('view').append(ui);
const tl = $('timeline'); $('view').append(tl);
function hud() {
  if (!lastInfo) return;
  const { R, r, A } = lastInfo, H = R.vh - TLH();
  const rects = [[0, 0, R.vw, R.y], [0, R.y + R.h, R.vw, H - R.y - R.h], [0, R.y, R.x, R.h], [R.x + R.w, R.y, R.vw - R.x - R.w, R.h]];
  bars.forEach((b, i) => { const [x, y, w, h] = rects[i]; Object.assign(b.style, { insetInlineStart: x + 'px', insetBlockStart: y + 'px', inlineSize: Math.max(0, w) + 'px', blockSize: Math.max(0, h) + 'px' }); });
  Object.assign(box.style, { insetInlineStart: R.x + 'px', insetBlockStart: R.y + 'px', inlineSize: R.w + 'px', blockSize: R.h + 'px' });
  box.classList.toggle('guides', S.guides);
  const s = A.shot;
  tag.textContent = `${r.k + 1}. ${s.name} · ${RIGS[s.rig].label} · ${Math.round(s.lens.focal)} mm · f/${+s.lens.stop.toFixed(1)} · ostrość ${A.focus.toFixed(1)} m${r.b ? ' · przenikanie' : ''}${r.fade > 0.001 ? ' · czerń ' + Math.round(r.fade * 100) + ' %' : ''}`;
  $('tc').textContent = `${tc(T)} / ${tc(total)}`;
  $('status').textContent = `${shootA.count} podkl. · ${Math.round(S.res * 100)} %`;
  playhead(); refreshAnimated();
}
const tc = (s) => { const f = Math.floor(s * P.fps + 1e-6), fr = f % P.fps, sec = Math.floor(f / P.fps); return [Math.floor(sec / 60), sec % 60, fr].map((x) => String(x).padStart(2, '0')).join(':'); };

/* ---------------- oś czasu ---------------- */
const pps = () => { const w = $('tlTracks').clientWidth - 8; return w / Math.max(1, total); };
function buildTimeline() {
  const k = pps(), ruler = $('tlRuler'), shots = $('tlShots'), titles = $('tlTitles'), keys = $('tlKeys');
  const step = [0.5, 1, 2, 5, 10, 30, 60].find((s) => s * k >= 48) || 60;
  ruler.replaceChildren(...Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => { const m = el('span', { className: 'tlTick', textContent: `${i * step} s` }); m.style.insetInlineStart = i * step * k + 'px'; return m; }));
  shots.replaceChildren(...L.map((x) => {
    const s = x.shot, b = el('div', { className: 'tlShot' + (x.k === sel ? ' sel' : ''), title: `${s.name} — ${RIGS[s.rig].label}, ${s.lens.focal} mm, ${s.dur} s` });
    b.style.insetInlineStart = x.start * k + 'px'; b.style.inlineSize = Math.max(4, s.dur * k) + 'px';
    b.append(el('b', { textContent: `${x.k + 1}. ${s.name}` }), el('span', { textContent: `${RIGS[s.rig].label} · ${s.lens.focal} mm · ${s.dur} s` }));
    if (s.in.type !== 'cut') { const tIn = el('i', { className: 'tlIn ' + s.in.type, title: TRANSITIONS_IN[s.in.type] }); tIn.style.inlineSize = Math.min(s.dur, s.in.dur) * k + 'px'; b.append(tIn); }
    if (s.out.type !== 'cut') { const tOut = el('i', { className: 'tlOut fade', title: TRANSITIONS_OUT[s.out.type] }); tOut.style.inlineSize = Math.min(s.dur, s.out.dur) * k + 'px'; b.append(tOut); }
    const edge = el('i', { className: 'tlEdge', title: 'Przeciągnij — długość ujęcia' }); b.append(edge);
    b.onpointerdown = (e) => {
      if (e.target === edge) { dragEdge(e, x); return; }
      sel = x.k; selTitle = -1; T = x.start + (s.in.type === 'dissolve' ? s.in.dur : 0) + 0.001; playing = false; dirty = true; buildTimeline(); showShot(); showTitles();
    };
    return b;
  }));
  // klucze: zaznaczone ujęcie (przeciąganie — inna chwila klucza) i akcja (prędkość, trąba — w czasie filmu, gdzie akcja jest w kadrze)
  const ks = [], x0 = L[sel];
  for (const [path, tr] of Object.entries(x0.shot.anim)) tr.keys.forEach((key, i) => {
    const d = el('i', { className: 'tlKey', textContent: '◆', title: `${path}: ${+key.v.toFixed(2)} (${key.t.toFixed(2)} s ujęcia)` });
    d.style.insetInlineStart = (x0.start + key.t) * k + 'px'; d.onpointerdown = (e) => dragKey(e, path, i); ks.push(d);
  });
  for (const [name, tr] of [['prędkość', P.world.speedKeys], ['trąba', P.world.tornadoKeys], ['trąba od drogi', P.world.tornadoXKeys], ['trąba wzdłuż drogi', P.world.tornadoZKeys]]) if (tr) for (const key of tr.keys) for (const y of L) if (key.t >= y.world && key.t < y.world + y.shot.dur) {
    const d = el('i', { className: 'tlKey world', textContent: '◆', title: `${name}: ${+key.v.toFixed(2)} (akcja ${key.t.toFixed(2)} s)` });
    d.style.insetInlineStart = (y.start + key.t - y.world) * k + 'px'; d.onpointerdown = () => { T = y.start + key.t - y.world; playing = false; dirty = true; }; ks.push(d);
  }
  keys.replaceChildren(...ks);
  $('tlLines').replaceChildren(...set.lines.map((l, i) => {
    const at0 = filmOf(l.at); if (at0 == null) return null;
    const b = el('div', { className: 'tlLine ' + l.who + (i === selLine ? ' sel' : ''), textContent: `${ROLES[l.who][0]}: ${l.text}`, title: `${ROLES[l.who]} (akcja ${l.at.toFixed(2)} s): ${l.text}` });
    b.style.insetInlineStart = at0 * k + 'px'; b.style.inlineSize = Math.max(4, l.plan.end * k) + 'px';
    b.onpointerdown = () => { selLine = i; T = at0 + Math.min(0.5, l.plan.end / 2); playing = false; dirty = true; showLines(); buildTimeline(); };
    return b;
  }).filter(Boolean));
  titles.replaceChildren(...P.titles.map((t, i) => {
    const b = el('div', { className: 'tlTitle ' + t.kind + (i === selTitle ? ' sel' : ''), textContent: t.text.split('\n')[0], title: `${TITLE_KINDS[t.kind]}: ${t.text}` });
    b.style.insetInlineStart = t.at * k + 'px'; b.style.inlineSize = Math.max(4, t.dur * k) + 'px';
    b.onpointerdown = (e) => dragTitle(e, i);
    return b;
  }));
  playhead();
}
function playhead() { const k = pps(); $('tlHead').style.insetInlineStart = (4 + T * k) + 'px'; }
const snap = (x) => Math.round(x * P.fps) / P.fps;
function dragEdge(e, x) {
  e.stopPropagation(); const k = pps(), x0 = e.clientX, d0 = x.shot.dur; const tgt = e.target; tgt.setPointerCapture(e.pointerId);
  tgt.onpointermove = (m) => { P.shots[x.k].dur = Math.max(0.25, snap(d0 + (m.clientX - x0) / k)); changedProject(false); };
  tgt.onpointerup = () => { tgt.onpointermove = tgt.onpointerup = null; changedProject(); };
}
function dragKey(e, path, i) {
  e.stopPropagation(); const k = pps(), x0 = e.clientX, tgt = e.currentTarget, tr = P.shots[sel].anim[path], key = tr.keys[i], t0 = key.t; tgt.setPointerCapture(e.pointerId); let moved = false;
  tgt.onpointermove = (m) => { if (Math.abs(m.clientX - x0) > 2) moved = true; key.t = Math.max(0, Math.min(P.shots[sel].dur, snap(t0 + (m.clientX - x0) / k))); tgt.style.insetInlineStart = (L[sel].start + key.t) * k + 'px'; dirty = true; };
  tgt.onpointerup = () => { tgt.onpointermove = tgt.onpointerup = null; if (!moved) { T = L[sel].start + key.t; playing = false; } P.shots[sel].anim[path] = normalizeTrack(tr) || undefined; changedProject(false); };
}
function dragTitle(e, i) {
  const k = pps(), x0 = e.clientX, a0 = P.titles[i].at, tgt = e.currentTarget; tgt.setPointerCapture(e.pointerId);
  selTitle = i; showTitles(); let moved = false;
  tgt.onpointermove = (m) => { if (Math.abs(m.clientX - x0) > 2) moved = true; P.titles[i].at = Math.max(0, snap(a0 + (m.clientX - x0) / k)); tgt.style.insetInlineStart = P.titles[i].at * k + 'px'; dirty = true; };
  tgt.onpointerup = () => { tgt.onpointermove = tgt.onpointerup = null; if (!moved) { T = P.titles[i].at + Math.min(1, P.titles[i].dur / 2); playing = false; } changedProject(); };
}
// przewijanie: kliknięcie i przeciąganie po linijce
$('tlRuler').onpointerdown = (e) => {
  const r = $('tlRuler'), go = (ev) => { T = Math.max(0, Math.min(total - 1e-3, (ev.clientX - r.getBoundingClientRect().left - 4) / pps())); playing = false; dirty = true; };
  r.setPointerCapture(e.pointerId); go(e); r.onpointermove = go;
  r.onpointerup = () => { r.onpointermove = r.onpointerup = null; const k = at(P, T, L).k; if (k !== sel) { sel = k; buildTimeline(); showShot(); } };   // zaznaczone — ujęcie pod głowicą
};

/* ---------------- zmiany projektu ---------------- */
function changedProject(rebuild = true) {
  P = normalizeProject(P); L = layout(P); total = duration(P); E.relayout();
  sel = Math.min(sel, P.shots.length - 1); if (selTitle >= P.titles.length) selTitle = -1;
  T = Math.min(T, total - 1e-3); dirty = true; saveP();
  buildTimeline(); if (rebuild) { showShot(); showTitles(); showFilm(); showAction(); showCast(); showLines(); } else showKeys();
  recInfo();
}
const opt = (sel0, entries) => sel0.replaceChildren(...entries.map(([k, l]) => el('option', { value: k, textContent: l })));
const LOGF = [8, 600];
const fToS = (f) => Math.log(f / LOGF[0]) / Math.log(LOGF[1] / LOGF[0]) * 1000, sToF = (x) => Math.round(LOGF[0] * Math.pow(LOGF[1] / LOGF[0], x / 1000));
function row(label, input, out) { return el('div', { className: 'row' }, el('span', { textContent: label }), input, out || el('output')); }
function slider(lo, hi, step, val, fmt, on) { const o = el('output', { textContent: fmt(val) }), r = el('input', { type: 'range', min: lo, max: hi, step, value: val }); r.oninput = () => { o.textContent = fmt(+r.value); on(+r.value); }; return [r, o]; }
// czas lokalny zaznaczonego ujęcia w chwili głowicy (klucze ◆ trafiają w tę chwilę)
const localNow = () => { const x = L[sel]; return Math.max(0, Math.min(x.shot.dur, snap(T - x.start))); };
const worldNow = () => at(P, T, L).a.world;
// suwaki z kluczami: odświeżane przy przewijaniu (pokazują wartość z klatek kluczowych w chwili głowicy)
let animated = [];
function refreshAnimated() { for (const f of animated) f(); }
// ◆ przy suwaku: track() — ścieżka (albo null), put(tr) — zapis, now() — chwila, base() / setBase(v) — wartość bez kluczy
function keyed({ label, lo, hi, step, fmt, now, track, put, base, setBase }) {
  const o = el('output'), r = el('input', { type: 'range', min: lo, max: hi, step }), d = el('button', { type: 'button', className: 'key', title: 'Klatka kluczowa w tej chwili (jeszcze raz — usuwa)' });
  const val = () => { const tr = track(); return tr ? sample(tr, now()) : base(); };
  const show = () => { const v = val(); if (document.activeElement !== r) r.value = v; o.textContent = fmt(v); const tr = track(); d.classList.toggle('has', !!tr); d.classList.toggle('on', keyAt(tr, now()) >= 0); d.textContent = keyAt(tr, now()) >= 0 ? '◆' : '◇'; };
  r.oninput = () => { const v = +r.value, tr = track(); if (tr) put(setKey(tr, now(), v)); else setBase(v); o.textContent = fmt(v); };
  r.onchange = () => changedProject(false);
  d.onclick = () => { const tr = track(), k = keyAt(tr, now()); if (k >= 0) { tr.keys.splice(k, 1); put(tr.keys.length ? tr : null); } else put(setKey(tr, now(), val())); changedProject(false); show(); };
  animated.push(show); show();
  return el('div', { className: 'row keyed' }, el('span', { textContent: label }), r, o, d);
}
function shotKeyed(path, label, lo, hi, step, fmt, base, setBase) {
  return keyed({ label, lo, hi, step, fmt, now: localNow, base, setBase,
    track: () => P.shots[sel].anim[path] || null, put: (tr) => { if (tr) P.shots[sel].anim[path] = tr; else delete P.shots[sel].anim[path]; dirty = true; } });
}
// okno Ujęcie: wszystko o zaznaczonym ujęciu
function showShot() {
  animated = animated.filter((f) => f.world);
  const s = P.shots[sel], cur = () => P.shots[sel], set1 = (fn) => { fn(cur()); changedProject(false); };   // zawsze bieżące ujęcie (projekt po zmianie jest czyszczony od nowa)
  const name = el('input', { type: 'text', value: s.name, maxLength: 60 }); name.onchange = () => set1((x) => { x.name = name.value; });
  const rig = el('select'); opt(rig, RIG_IDS.filter((k) => k !== 'free').map((k) => [k, RIGS[k].label])); rig.value = s.rig;
  rig.onchange = () => { cur().rig = rig.value; cur().params = rigDefaults(rig.value); cur().anim = {}; changedProject(); };
  const dur = el('input', { type: 'number', min: 0.25, max: 600, step: 0.25, value: s.dur }); dur.onchange = () => set1((x) => { x.dur = +dur.value; });
  const cont = el('input', { type: 'checkbox', checked: s.world === null }), wt = el('input', { type: 'number', min: 0, max: 36000, step: 0.5, value: s.world ?? L[sel].world, disabled: s.world === null });
  cont.onchange = () => { cur().world = cont.checked ? null : L[sel].world; changedProject(); };
  wt.onchange = () => set1((x) => { x.world = +wt.value; });
  const params = RIGS[s.rig].params.map(([k, label, lo, hi, step, , unit]) => {
    if (lo === 0 && hi === 1 && step === 1) { const c = el('input', { type: 'checkbox', checked: !!s.params[k] }); c.onchange = () => set1((x) => { x.params[k] = c.checked ? 1 : 0; }); return el('label', { className: 'chk' }, c, document.createTextNode(' ' + label)); }
    return shotKeyed('params.' + k, label, lo, hi, step, (v) => `${+(+v).toFixed(2)} ${unit}`, () => (s.rig === 'path' && k === 'progress' && !cur().anim['params.progress'] ? localNow() / cur().dur : cur().params[k]), (v) => { cur().params[k] = v; dirty = true; });
  });
  let pathBox = [];
  if (s.rig === 'path') {   // punkty ścieżki: wiersz „x y z” na punkt
    const ta = el('textarea', { rows: 5, value: (s.path || PATH_DEFAULT).map((p) => p.join(' ')).join('\n'), title: 'Punkt w wierszu: x y z (m)' });
    ta.onchange = () => { const pts = ta.value.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number)).filter((p) => p.length === 3 && p.every(Number.isFinite)); set1((x) => { x.path = pts.length >= 2 ? pts : null; }); };
    pathBox = [el('h3', { textContent: 'Ścieżka kamery' }), ta, el('p', { className: 'note', textContent: 'Punkt w wierszu: x y z w metrach — względem auta (x w lewo, y w górę, z do przodu) albo w świecie (oś drogi to x = 0, jazda w +z). Postęp bez kluczy idzie od 0 do 1 przez całe ujęcie.' })];
  }
  const lf = (v) => `${Math.round(v)} mm`;
  const focal = shotKeyed('lens.focal', 'Ogniskowa', 8, 300, 1, lf, () => cur().lens.focal, (v) => { cur().lens.focal = Math.round(v); dirty = true; });
  const stop = el('select'); opt(stop, STOPS.map((n) => [String(n), 'f/' + n])); stop.value = String(STOPS.reduce((a, b) => (Math.abs(b - s.lens.stop) < Math.abs(a - s.lens.stop) ? b : a)));
  stop.onchange = () => set1((x) => { x.lens.stop = +stop.value; });
  const af = el('input', { type: 'checkbox', checked: s.lens.focus === 'auto' && !s.anim['lens.focus'] });
  af.onchange = () => set1((x) => { if (af.checked) { x.lens.focus = 'auto'; delete x.anim['lens.focus']; } else x.lens.focus = lastInfo ? +lastInfo.A.focus.toFixed(1) : 10; });
  const focus = shotKeyed('lens.focus', 'Ostrość', 0.3, 100, 0.1, (v) => `${(+v).toFixed(1)} m`, () => (cur().lens.focus === 'auto' ? (lastInfo ? lastInfo.A.focus : 10) : cur().lens.focus), (v) => { cur().lens.focus = v; af.checked = false; dirty = true; });
  const tin = el('select'); opt(tin, Object.entries(TRANSITIONS_IN)); tin.value = s.in.type; tin.onchange = () => { cur().in.type = tin.value; changedProject(); };
  const tinD = el('input', { type: 'number', min: 0.04, max: 10, step: 0.25, value: s.in.dur }); tinD.onchange = () => set1((x) => { x.in.dur = +tinD.value; });
  const tout = el('select'); opt(tout, Object.entries(TRANSITIONS_OUT)); tout.value = s.out.type; tout.onchange = () => { cur().out.type = tout.value; changedProject(); };
  const toutD = el('input', { type: 'number', min: 0.04, max: 10, step: 0.25, value: s.out.dur }); toutD.onchange = () => set1((x) => { x.out.dur = +toutD.value; });
  const GL = { exposure: ['Ekspozycja', (v) => `${v > 0 ? '+' : ''}${(+v).toFixed(2)} EV`], temperature: ['Temperatura', (v) => (+v).toFixed(2)], tint: ['Odcień', (v) => (+v).toFixed(2)], contrast: ['Kontrast', (v) => (+v).toFixed(2)], saturation: ['Nasycenie', (v) => (+v).toFixed(2)] };
  const grade = Object.keys(GRADE).map((k) => shotKeyed('grade.' + k, GL[k][0], GRADE_RANGE[k][0], GRADE_RANGE[k][1], 0.01, GL[k][1], () => cur().grade[k], (v) => { cur().grade[k] = v; dirty = true; }));
  const gReset = el('button', { type: 'button', textContent: 'Bez korekcji' }); gReset.onclick = () => { cur().grade = { ...GRADE }; for (const k of Object.keys(GRADE)) delete cur().anim['grade.' + k]; changedProject(); };
  $('shotBox').replaceChildren(
    el('h3', { textContent: `Ujęcie ${sel + 1} z ${P.shots.length}` }), row('Nazwa', name), row('Urządzenie', rig), el('p', { className: 'note', textContent: RIGS[s.rig].note }), ...params, ...pathBox,
    row('Długość', dur, el('output', { textContent: 's' })), el('label', { className: 'chk' }, cont, document.createTextNode(' Akcja ciągła (od końca poprzedniego)')), row('Czas akcji', wt, el('output', { textContent: 's' })),
    el('h3', { textContent: 'Obiektyw' }), focal, row('Przysłona', stop), el('label', { className: 'chk' }, af, document.createTextNode(' Ostrość za autem (śledzenie)')), focus, frameRow(),
    el('h3', { textContent: 'Przejścia' }), row('Na początku', tin), row('Czas', tinD, el('output', { textContent: 's' })), row('Na końcu', tout), row('Czas', toutD, el('output', { textContent: 's' })),
    el('h3', { textContent: 'Korekcja barwna' }), ...grade, el('div', { className: 'btns' }, gReset),
    el('p', { className: 'note', textContent: '◇ przy suwaku — klatka kluczowa w chwili głowicy (◆ — jest; kliknięcie usuwa). Gdy parametr ma klucze, suwak pokazuje wartość z nich, a przesunięcie zmienia klucz w tej chwili.' }));
  showKeys();
}
// samokadrowanie zaznaczonego ujęcia: plan i temat → ogniskowa z odległości kamery w połowie ujęcia
function frameRow() {
  const size = el('select'); opt(size, Object.entries(SIZES).map(([k, v]) => [k, v.label])); size.value = S.frameSize || 'MS';
  const on = el('select'); opt(on, Object.entries(SUBJECTS)); on.value = S.frameOn || 'car';
  const go = el('button', { type: 'button', textContent: 'Kadruj', title: 'Ogniskowa, przy której temat wypełnia kadr w tym planie (odległość kamery w połowie ujęcia)' });
  const note = el('p', { className: 'note' });
  go.onclick = () => {
    S.frameSize = size.value; S.frameOn = on.value; saveUI();
    const r = on.value === 'tornado' && P.shots[sel].rig === 'pov' ? aimTornado(E, P, sel) : null;
    const f = autoFrame(E, P, sel, size.value, on.value);
    changedProject(); note.textContent = `${SIZES[f.size].label}: ${f.focal} mm z ${f.distance.toFixed(1)} m${r ? `, spojrzenie ${r.look}°${r.clipped ? ' (trąba dalej w bok niż 60°)' : ''}` : ''}.`;
  };
  return el('div', { className: 'frameBox' }, el('div', { className: 'row' }, el('span', { textContent: 'Samokadrowanie' }), size, el('output')), el('div', { className: 'row' }, el('span', { textContent: 'Na kogo' }), on, go), note);
}
// okno Akcja: trasa auta, prędkość i trąba (klucze w czasie świata), lakier, światła
function showAction() {
  animated = animated.filter((f) => !f.world);
  const W = () => P.world;
  const route = el('select'); opt(route, Object.entries(ROUTES).map(([k, r]) => [k, r.label])); route.value = P.world.route;
  route.onchange = () => { W().route = route.value; W().start = null; applyWorld(); changedProject(); showAction(); };
  const kids = [row('Trasa', route)];
  if (P.world.route === 'custom') {
    const ta = el('textarea', { rows: 5, value: P.world.points.map((p) => p.join(' ')).join('\n'), title: 'Punkt w wierszu: x z (m)' });
    ta.onchange = () => { W().points = ta.value.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)); applyWorld(); changedProject(false); };
    kids.push(ta, el('p', { className: 'note', textContent: 'Punkt w wierszu: x z w metrach (tor środka auta). Oś drogi to x = 0, prawy pas przy jeździe w +z: x = −1,45. Najciaśniejszy łuk Poloneza ok. 5 m.' }));
  }
  const start = el('input', { type: 'number', min: -800, max: 5000, step: 1, value: P.world.start ?? '', placeholder: 'domyślnie' }); start.onchange = () => { W().start = start.value === '' ? null : +start.value; applyWorld(); changedProject(false); };
  kids.push(row('Start (m trasy)', start));
  const sp = keyed({ label: 'Prędkość', lo: -40, hi: 150, step: 1, fmt: (v) => `${Math.round(v)} km/h`, now: () => snap(worldNow()), base: () => W().speed, setBase: (v) => { W().speed = v; dirty = true; },
    track: () => W().speedKeys, put: (tr) => { W().speedKeys = tr; set.drive({ route: routeOf(W()), speedKeys: tr, start: W().start }); dirty = true; } });
  const tw = keyed({ label: 'Trąba', lo: 0, hi: 1, step: 0.05, fmt: (v) => (v > 0 ? `${Math.round(v * 100)} %` : 'brak'), now: () => snap(worldNow()), base: () => W().tornado, setBase: (v) => { W().tornado = v; dirty = true; },
    track: () => W().tornadoKeys, put: (tr) => { W().tornadoKeys = tr; dirty = true; } });
  // położenie trąby: od osi drogi (x, ujemne — po lewej przy jeździe w +z) i wzdłuż drogi (z)
  const twPath = () => set.tornadoPath({ x: W().tornadoX, z: W().tornadoZ, xKeys: W().tornadoXKeys, zKeys: W().tornadoZKeys });
  const twX = keyed({ label: 'Trąba od drogi', lo: -1100, hi: 1100, step: 5, fmt: (v) => `${Math.round(v)} m`, now: () => snap(worldNow()), base: () => W().tornadoX, setBase: (v) => { W().tornadoX = v; twPath(); dirty = true; },
    track: () => W().tornadoXKeys, put: (tr) => { W().tornadoXKeys = tr; twPath(); dirty = true; } });
  const twZ = keyed({ label: 'Trąba wzdłuż drogi', lo: -1100, hi: 1100, step: 5, fmt: (v) => `${Math.round(v)} m`, now: () => snap(worldNow()), base: () => W().tornadoZ, setBase: (v) => { W().tornadoZ = v; twPath(); dirty = true; },
    track: () => W().tornadoZKeys, put: (tr) => { W().tornadoZKeys = tr; twPath(); dirty = true; } });
  animated.slice(-4).forEach((f) => { f.world = true; });
  const paint = el('select'); opt(paint, POLONEZ.paints.map(([n], i) => [String(i), n])); paint.value = String(P.world.paint); paint.onchange = () => { W().paint = +paint.value; set.setPaint(W().paint); changedProject(false); };
  const lights = el('input', { type: 'checkbox', checked: P.world.lights }); lights.onchange = () => { W().lights = lights.checked; changedProject(false); };
  kids.push(sp, tw, twX, twZ, row('Lakier', paint), el('label', { className: 'chk' }, lights, document.createTextNode(' Światła mijania')),
    el('p', { className: 'note', textContent: 'Prędkość, trąba i jej miejsce (od osi drogi: ujemne — po lewej przy jeździe w +z; wzdłuż drogi: z w metrach): ◇ — klatka kluczowa w czasie akcji pod głowicą. Kierowca jedzie po trasie z prędkością z kluczy (ujemna — cofanie); skręt kół z krzywizny trasy, światła stopu przy hamowaniu.' }));
  $('actionBox').replaceChildren(...kids);
}
// okno Klucze: ścieżki zaznaczonego ujęcia i akcji — krzywa, klucze (kliknięcie — przewinięcie, × — usunięcie)
function showKeys() {
  const s = P.shots[sel], labels = Object.fromEntries(animPaths(s).map(([k, l, , , , u]) => [k, [l, u]]));
  const block = (title, tr, toFilm, put, fmt) => {
    const ease = el('select'); opt(ease, Object.entries(EASES)); ease.value = tr.ease; ease.onchange = () => { tr.ease = ease.value; put(tr); changedProject(false); };
    const chips = tr.keys.map((k, i) => {
      const go = el('button', { type: 'button', textContent: `${k.t.toFixed(2)} s: ${fmt(k.v)}` }); go.onclick = () => { const f = toFilm(k.t); if (f != null) { T = f; playing = false; dirty = true; } };
      const x = el('button', { type: 'button', className: 'x', textContent: '×', title: 'Usuń klucz' }); x.onclick = () => { tr.keys.splice(i, 1); put(tr.keys.length ? tr : null); changedProject(); };
      return el('span', { className: 'chip' }, go, x);
    });
    const del = el('button', { type: 'button', className: 'x', textContent: 'Usuń ścieżkę' }); del.onclick = () => { put(null); changedProject(); };
    return el('div', { className: 'kTrack' }, el('div', { className: 'row' }, el('b', { textContent: title }), ease, del), el('div', { className: 'chips' }, ...chips));
  };
  const out = [el('h3', { textContent: `Ujęcie ${sel + 1}: ${s.name}` })];
  const ent = Object.entries(s.anim);
  if (!ent.length) out.push(el('p', { className: 'note', textContent: 'Bez kluczy — ◇ przy suwaku w oknie Ujęcie.' }));
  for (const [k, tr] of ent) out.push(block(labels[k] ? labels[k][0] : k, tr, (t) => L[sel].start + t, (x) => { if (x) P.shots[sel].anim[k] = x; else delete P.shots[sel].anim[k]; dirty = true; }, (v) => `${+v.toFixed(2)} ${labels[k] ? labels[k][1] : ''}`));
  out.push(el('h3', { textContent: 'Akcja (czas świata)' }));
  const W = P.world, toFilmW = (w) => { const x = L.find((y) => w >= y.world && w < y.world + y.shot.dur); return x ? x.start + (w - x.world) : null; };
  if (W.speedKeys) out.push(block('Prędkość auta', W.speedKeys, toFilmW, (x) => { W.speedKeys = x; applyWorld(); }, (v) => `${Math.round(v)} km/h`));
  if (W.tornadoKeys) out.push(block('Trąba', W.tornadoKeys, toFilmW, (x) => { W.tornadoKeys = x; }, (v) => `${Math.round(v * 100)} %`));
  const twPath = () => set.tornadoPath({ x: W.tornadoX, z: W.tornadoZ, xKeys: W.tornadoXKeys, zKeys: W.tornadoZKeys });
  if (W.tornadoXKeys) out.push(block('Trąba od drogi', W.tornadoXKeys, toFilmW, (x) => { W.tornadoXKeys = x; twPath(); }, (v) => `${Math.round(v)} m`));
  if (W.tornadoZKeys) out.push(block('Trąba wzdłuż drogi', W.tornadoZKeys, toFilmW, (x) => { W.tornadoZKeys = x; twPath(); }, (v) => `${Math.round(v)} m`));
  if (!W.speedKeys && !W.tornadoKeys && !W.tornadoXKeys && !W.tornadoZKeys) out.push(el('p', { className: 'note', textContent: 'Bez kluczy — ◇ przy prędkości i trąbie w oknie Akcja.' }));
  $('keysBox').replaceChildren(...out);
}
// okno Obsada: kierowca i pasażer (LifeKit — Człowiek II), głos, wsiadanie
function showCast() {
  const kids = [];
  for (const role of Object.keys(ROLES)) {
    const A = () => P.world.actors[role], a = A(), up = () => { applyWorld(); changedProject(false); };
    const on = el('input', { type: 'checkbox', checked: a.on }); on.onchange = () => { A().on = on.checked; up(); showCast(); };
    kids.push(el('h3', { textContent: ROLES[role] }), el('label', { className: 'chk' }, on, document.createTextNode(' W aucie')));
    if (!a.on) continue;
    const sl = (label, k, lo, hi, step, fmt) => row(label, ...slider(lo, hi, step, a[k], fmt, (v) => { A()[k] = v; }));
    const sel3 = (label, k, list) => { const s0 = el('select'); opt(s0, list.map((n, i) => [String(i), n])); s0.value = String(a[k]); s0.onchange = () => { A()[k] = +s0.value; up(); }; return row(label, s0); };
    const seed = el('input', { type: 'number', min: 0, max: 999, step: 1, value: a.seed }); seed.onchange = () => { A().seed = Math.round(+seed.value) || 0; up(); };
    const rows = [sl('Wzrost', 'height', 1.5, 2.05, 0.01, (v) => `${(+v).toFixed(2)} m`), sl('Budowa', 'build', 0, 1, 0.05, (v) => `${Math.round(v * 100)} %`),
      sel3('Skóra', 'tone', TONES), sel3('Włosy', 'hairColor', HAIR), sel3('Kombinezon', 'suit', SUITS), row('Twarz (ziarno)', seed),
      sl('Głos', 'hz', 60, 320, 1, (v) => `${Math.round(v)} Hz`), sl('Krtań', 'size', 0.7, 1.4, 0.01, (v) => `${(+v).toFixed(2)}×`)];
    rows.forEach((r) => r.querySelector('input[type=range]') && r.querySelector('input[type=range]').addEventListener('change', up));
    kids.push(...rows);
  }
  const enter = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: P.world.enter ?? '', placeholder: 'siedzi od początku' });
  enter.onchange = () => { P.world.enter = enter.value === '' ? null : +enter.value; applyWorld(); changedProject(false); };
  kids.push(el('h3', { textContent: 'Wsiadanie kierowcy' }), row('W chwili akcji', enter, el('output', { textContent: 's' })),
    el('p', { className: 'note', textContent: 'Wsiadanie trwa 3,2 s: drzwi, tyłem do fotela, schylenie, obrót i nogi do środka, drzwi, ręce na kierownicę. Auto powinno wtedy stać (prędkość 0 w oknie Akcja). Ludzie z GameLaboratory (Człowiek II, LifeKit) w kombinezonach — innych ubrań LifeKit jeszcze nie ma.' }));
  $('castBox').replaceChildren(...kids);
}
// okno Dialog: kwestie w czasie akcji — kto, kiedy, tekst, nastrój, napis
function showLines() {
  if (selLine >= P.lines.length) selLine = -1;
  const list = P.lines.map((l, i) => { const b = el('button', { type: 'button', className: i === selLine ? 'on' : '', textContent: `${l.at.toFixed(1)} s · ${ROLES[l.who]}: ${l.text.slice(0, 26)}` });
    b.onclick = () => { selLine = i; const f = filmOf(l.at); if (f != null) { T = f; playing = false; dirty = true; } showLines(); buildTimeline(); }; return b; });
  const add = el('button', { type: 'button', textContent: '+ Kwestia' });
  add.onclick = () => { P.lines.push(normalizeLine({ who: 'driver', at: snap(worldNow()), text: 'Nowa kwestia.', mood: 'none', sub: true })); P.lines.sort((a, b) => a.at - b.at); selLine = P.lines.findIndex((l) => l.text === 'Nowa kwestia.'); applyWorld(); changedProject(false); showLines(); };
  const kids = [el('div', { className: 'tlList' }, ...list), el('div', { className: 'btns' }, add)];
  if (selLine >= 0) {
    const cur = () => P.lines[selLine], l = cur(), up = () => { applyWorld(); changedProject(false); buildTimeline(); };
    const who = el('select'); opt(who, Object.entries(ROLES)); who.value = l.who; who.onchange = () => { cur().who = who.value; up(); };
    const atI = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: l.at }); atI.onchange = () => { cur().at = +atI.value; up(); };
    const text = el('input', { type: 'text', value: l.text, maxLength: 300 }); text.onchange = () => { cur().text = text.value; up(); };
    const mood = el('select'); opt(mood, Object.entries(MOODS)); mood.value = l.mood; mood.onchange = () => { cur().mood = mood.value; up(); };
    const sub = el('input', { type: 'checkbox', checked: l.sub }); sub.onchange = () => { cur().sub = sub.checked; up(); };
    const del = el('button', { type: 'button', textContent: 'Usuń kwestię' }); del.onclick = () => { P.lines.splice(selLine, 1); selLine = -1; up(); showLines(); };
    const ln = set.lines[selLine];
    kids.push(el('h3', { textContent: 'Kwestia' }), row('Kto', who), row('Akcja (s)', atI), text, row('Nastrój', mood), el('label', { className: 'chk' }, sub, document.createTextNode(' Napis na dole')),
      el('p', { className: 'note', textContent: ln ? `Wypowiedź: ${ln.plan.end.toFixed(2)} s, ${ln.plan.ev.filter((e) => e.k === 'v').length} sylab.` : '' }), el('div', { className: 'btns' }, del));
  }
  $('linesBox').replaceChildren(...kids);
}
// okno Napisy
function showTitles() {
  const list = P.titles.map((t, i) => { const b = el('button', { type: 'button', className: i === selTitle ? 'on' : '', textContent: `${t.at.toFixed(1)} s · ${t.text.split('\n')[0].slice(0, 28)}` }); b.onclick = () => { selTitle = i; T = t.at + Math.min(1, t.dur / 2); playing = false; dirty = true; showTitles(); buildTimeline(); }; return b; });
  const add = el('button', { type: 'button', textContent: '+ Napis' }); add.onclick = () => { P.titles.push(normalizeTitle({ text: 'Nowy napis', at: snap(T), dur: 3, kind: 'subtitle' })); selTitle = P.titles.length - 1; changedProject(); };
  const kids = [el('div', { className: 'tlList' }, ...list), el('div', { className: 'btns' }, add)];
  if (selTitle >= 0) {
    const t = P.titles[selTitle], cur = () => P.titles[selTitle], up = () => changedProject(false);
    const text = el('textarea', { value: t.text, rows: 2, maxLength: 400 }); text.oninput = () => { cur().text = text.value; dirty = true; }; text.onchange = up;
    const kind = el('select'); opt(kind, Object.entries(TITLE_KINDS)); kind.value = t.kind; kind.onchange = () => { cur().kind = kind.value; up(); };
    const atI = el('input', { type: 'number', min: 0, max: 36000, step: 0.25, value: t.at }); atI.onchange = () => { cur().at = +atI.value; up(); };
    const durI = el('input', { type: 'number', min: 0.25, max: 600, step: 0.25, value: t.dur }); durI.onchange = () => { cur().dur = +durI.value; up(); };
    const del = el('button', { type: 'button', textContent: 'Usuń napis' }); del.onclick = () => { P.titles.splice(selTitle, 1); selTitle = -1; changedProject(); };
    kids.push(el('h3', { textContent: 'Napis' }), text, row('Rodzaj', kind), row('Od', atI, el('output', { textContent: 's' })), row('Przez', durI, el('output', { textContent: 's' })), el('div', { className: 'btns' }, del));
  }
  $('titleBox').replaceChildren(...kids);
}
// okno Film: projekt, kadr, migawka, świat
function showFilm() {
  $('pTitle').value = P.title; $('pFps').value = String(P.fps); $('pAspect').value = P.aspect; $('pSensor').value = P.sensor;
  $('pAngle').value = P.angle; $('pAngleV').textContent = `${P.angle}° (${shutterText(exposureTime(P.angle, P.fps))})`;
  $('weather').value = P.world.weather; for (const k of ['sunEl', 'sunAz']) { $(k).value = P.world[k]; $(k + 'V').textContent = P.world[k] + '°'; }
  $('pLen').textContent = `${P.shots.length} ujęć · ${total.toFixed(2)} s · ${Math.round(total * P.fps)} klatek`;
  $('audioBox').replaceChildren(...Object.entries(TRACKS).map(([k, label]) => row(label, ...slider(0, 2, 0.05, P.audio[k], (v) => (v > 0 ? `${Math.round(v * 100)} %` : 'wył.'), (v) => { P.audio[k] = v; saveP(); }))));
}
opt($('pFps'), FPS.map((f) => [String(f), `${f} kl./s`])); opt($('pAspect'), Object.entries(ASPECTS).map(([k, a]) => [k, a.label])); opt($('pSensor'), Object.entries(SENSORS).map(([k, s]) => [k, s.label]));
opt($('pSample'), Object.entries(SAMPLES).map(([k, [l]]) => [k, l])); opt($('weather'), Object.entries(WEATHER).map(([k, w]) => [k, w.label || k]));
$('pTitle').onchange = () => { P.title = $('pTitle').value; changedProject(false); };
$('pFps').onchange = () => { P.fps = +$('pFps').value; changedProject(); };
$('pAspect').onchange = () => { P.aspect = $('pAspect').value; changedProject(); };
$('pSensor').onchange = () => { P.sensor = $('pSensor').value; changedProject(); };
$('pAngle').oninput = () => { P.angle = +$('pAngle').value; changedProject(); };
$('weather').onchange = () => { P.world.weather = $('weather').value; applyWorld(); changedProject(); };
for (const k of ['sunEl', 'sunAz']) $(k).oninput = () => { P.world[k] = +$(k).value; applyWorld(); changedProject(); };
// projekt jako plik JSON
$('pSave').onclick = () => { const b = new Blob([JSON.stringify(P, null, 2)], { type: 'application/json' }), a = el('a', { href: URL.createObjectURL(b), download: (P.title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-') + '.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('pLoad').onclick = () => $('pFile').click();
$('pFile').onchange = async () => { const f = $('pFile').files[0]; if (!f) return; try { load(JSON.parse(await f.text())); $('pMsg').textContent = `Wczytano „${P.title}”.`; } catch (e) { $('pMsg').textContent = 'To nie jest projekt filmu (JSON): ' + e.message; } $('pFile').value = ''; };
$('pSampleGo').onclick = () => { const [l, p] = SAMPLES[$('pSample').value]; load(p); $('pMsg').textContent = `Wczytano przykład „${l}”.`; };
function load(p) { P = normalizeProject(p); sel = 0; selTitle = -1; selLine = -1; T = 0; applyWorld(); changedProject(); }
// okno Podgląd
for (const [k, f] of [['samples', (v) => String(v)], ['res', (v) => Math.round(v * 100) + ' %']]) { $(k).value = S[k]; $(k + 'V').textContent = f(S[k]); $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = f(S[k]); dirty = true; saveUI(); }; }
for (const k of ['refine', 'guides']) { $(k).checked = S[k]; $(k).onchange = () => { S[k] = $(k).checked; dirty = true; saveUI(); }; }

/* ---------------- pasek: odtwarzanie i ujęcia ---------------- */
function setPlay(on) { playing = on; if (playing && T >= total - 1e-3) T = 0; $('play').textContent = playing ? 'Pauza' : 'Graj'; dirty = true; }
$('play').onclick = () => setPlay(!playing);
$('home').onclick = () => { T = 0; dirty = true; };
$('addShot').onclick = () => { const c = JSON.parse(JSON.stringify(P.shots[sel])); c.name = `${c.name} (2)`; c.world = null; c.in = { type: 'cut', dur: 1 }; c.out = { type: 'cut', dur: 1 }; P.shots.splice(sel + 1, 0, c); sel++; changedProject(); T = L[sel].start + 0.001; };
$('delShot').onclick = () => { if (P.shots.length < 2) return; P.shots.splice(sel, 1); sel = Math.max(0, sel - 1); changedProject(); };
$('left').onclick = () => { if (sel < 1) return; [P.shots[sel - 1], P.shots[sel]] = [P.shots[sel], P.shots[sel - 1]]; sel--; changedProject(); };
$('right').onclick = () => { if (sel >= P.shots.length - 1) return; [P.shots[sel + 1], P.shots[sel]] = [P.shots[sel], P.shots[sel + 1]]; sel++; changedProject(); };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); setPlay(!playing); }
  else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); setPlay(false); T = Math.max(0, Math.min(total - 1e-3, snap(T) + (e.code === 'ArrowRight' ? 1 : -1) / P.fps)); }
  else if (e.code === 'Home') { T = 0; dirty = true; }
});
addEventListener('resize', () => { dirty = true; buildTimeline(); });
if (window.LabView && window.LabView.onChange) window.LabView.onChange(() => { dirty = true; buildTimeline(); });

/* ---------------- nagranie całego filmu ---------------- */
let rec = null;
const even = (x) => Math.round(x / 2) * 2;
async function record() {
  if (rec) return null;
  if (!canRecord()) { $('recMsg').textContent = 'Ta przeglądarka nie ma WebCodecs — nagrywanie działa w Chrome, Edge i Firefox 130+.'; return null; }
  const { w, h } = frameSize(+S.recW, ASPECTS[P.aspect].a), fps = P.fps, n = Math.max(1, Math.round(total * fps));
  const ac = new AbortController(); rec = { abort: () => ac.abort() };
  const was = { T, playing };
  playing = false; $('recGo').disabled = true; $('recBar').disabled = true; $('recStop').disabled = false; $('recLink').hidden = true; prog.hidden = false;
  const msg = (x) => { $('recMsg').textContent = x; prog.lastChild.textContent = x; };
  const started = performance.now();
  let poster = null;
  try {
    const r = await E.record({ width: even(w), height: even(h), samples: S.recSamples, bitrate: S.recRate * 1e6, audio: S.recAudio, signal: ac.signal,
      onProgress(i, N) {
        prog.children[1].value = i / N; const e = (performance.now() - started) / 1000; msg(`Klatka ${i} / ${N} · ${tc(i / fps)} · zostało ok. ${Math.round(e / i * (N - i))} s`);
        if (i === Math.max(1, Math.round(N * 0.4)) && !poster) poster = thumb(renderer.domElement, 320);   // okładka do galerii
      },
      onAudio: () => msg('Dźwięk…') });
    const d = new Date(), z = (x) => String(x).padStart(2, '0'), base = (P.title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-') || 'film';
    const name = `${base}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.mp4`, url = URL.createObjectURL(r.blob), a = $('recLink');
    if (a.href) URL.revokeObjectURL(a.href);
    a.href = url; a.download = name; a.textContent = `Pobierz ${name} (${(r.blob.size / 1048576).toFixed(1)} MB)`; a.hidden = false;
    // do galerii playera (IndexedDB w tej przeglądarce)
    const kept = await saveFilm({ name, title: P.title, blob: r.blob, poster, width: w, height: h, seconds: r.seconds, fps, video: r.video, audio: r.audio }).then(() => true, () => false);
    msg(`Gotowe: ${w} × ${h}, ${r.frames} kl. (${r.seconds.toFixed(1)} s), obraz ${r.video}${r.audio ? ', dźwięk ' + r.audio : ''}, ${((performance.now() - started) / 1000).toFixed(0)} s liczenia.${kept ? ' Film jest też w galerii playera (Narzędzia → Player).' : ''}`);
    a.click();
    return { size: r.blob.size, video: r.video, audio: r.audio, frames: r.frames, width: w, height: h, url, name, gallery: kept };
  } catch (e) {
    msg(e.name === 'AbortError' ? 'Przerwano nagrywanie.' : 'Błąd: ' + (e.message || e));
    if (e.name !== 'AbortError' && window.LabLog) window.LabLog.add('error', 'Nagrywanie MP4: ' + (e.message || e));
    return { error: e.message || String(e) };
  } finally {
    T = was.T; playing = was.playing; dirty = true; rec = null; prog.hidden = true;
    $('recGo').disabled = false; $('recBar').disabled = false; $('recStop').disabled = true;
  }
}
// miniatura płótna (JPEG, szerokość w px) — okładka filmu w galerii
function thumb(canvas, w) { try { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * canvas.height / canvas.width); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); } catch { return null; } }
opt($('recW'), Object.entries(RESOLUTIONS)); opt($('recRate'), Object.entries(BITRATES));
function recInfo() {
  $('recW').value = String(S.recW); $('recRate').value = String(S.recRate); $('recAudio').checked = S.recAudio; if (document.activeElement !== $('recSamples')) $('recSamples').value = S.recSamples;
  const { w, h } = frameSize(+S.recW, ASPECTS[P.aspect].a); $('recSize').textContent = `${w} × ${h} · ${Math.round(total * P.fps)} kl. · ${P.fps} kl./s · ${total.toFixed(1)} s`;
}
$('recW').onchange = () => { S.recW = +$('recW').value; recInfo(); saveUI(); };
$('recRate').onchange = () => { S.recRate = +$('recRate').value; saveUI(); };
$('recSamples').oninput = () => { const x = Math.round(+$('recSamples').value); if (CHOICES.recSamples(x)) { S.recSamples = x; recInfo(); saveUI(); } };
$('recAudio').onchange = () => { S.recAudio = $('recAudio').checked; saveUI(); };
$('recGo').onclick = () => record(); $('recStop').onclick = () => rec && rec.abort();
$('recBar').onclick = () => { if (window.LabWindows) window.LabWindows.show('record', true); record(); };

/* ---------------- scenariusz, lekarz filmu, storyboard, dziennik ---------------- */
// scenariusz (JSON ze słowami filmowymi) → projekt; ujęcia bez obiektywu — samokadrowanie, trąba z oczu kierowcy — spojrzenie
function buildScript(json) {
  const { project, notes, frame } = compileScript(json);
  load(project);
  for (const f of frame) {
    if (f.aimTornado) { const r = aimTornado(E, P, f.k); notes.push(`Ujęcie ${f.k + 1}: spojrzenie na trąbę ${r.look}°${r.clipped ? ' (dalej niż 60° w bok — obcięte)' : ''}`); }
    if (f.size) { const r = autoFrame(E, P, f.k, f.size, f.on); notes.push(`Ujęcie ${f.k + 1}: ${SIZES[f.size].label} na ${SUBJECTS[f.on].toLowerCase()} — ${r.focal} mm z ${r.distance.toFixed(1)} m`); }
  }
  changedProject();
  return { notes, project: JSON.parse(JSON.stringify(P)) };
}
$('scriptText').value = JSON.stringify(SCRIPT_SAMPLE, null, 2);
$('scriptSample').onclick = () => { $('scriptText').value = JSON.stringify(SCRIPT_SAMPLE, null, 2); };
$('scriptBuild').onclick = () => {
  try { const r = buildScript(JSON.parse($('scriptText').value)); $('scriptNotes').replaceChildren(...r.notes.map((n) => el('li', { textContent: n }))); }
  catch (e) { $('scriptNotes').replaceChildren(el('li', { className: 'bad', textContent: 'Błąd: ' + e.message })); }
};
// lekarz filmu
function runDoctor() {
  const r = doctorFilm(E, P); dirty = true;
  $('docList').replaceChildren(...r.map((d) => { const b = el('button', { type: 'button', className: 'doc ' + (d.level === 'błąd' ? 'err' : d.level === 'ostrzeżenie' ? 'warn' : 'info'), textContent: `${d.k != null ? (d.k + 1) + '. ' : ''}${d.msg}` });
    b.onclick = () => { if (d.k != null) { sel = d.k; showShot(); } T = Math.max(0, Math.min(total - 1e-3, d.T || 0)); playing = false; dirty = true; buildTimeline(); }; return b; }));
  $('docSum').textContent = `${r.filter((d) => d.level === 'błąd').length} błędów, ${r.filter((d) => d.level === 'ostrzeżenie').length} ostrzeżeń`;
  return r;
}
$('docRun').onclick = () => runDoctor();
// storyboard: klatka ze środka każdego ujęcia na arkuszu; pobieranie jako PNG
async function showBoard() {
  $('board').hidden = false; $('boardGrid').replaceChildren(el('p', { className: 'note', textContent: 'Liczenie klatek…' }));
  const b = await storyboard(E, P); dirty = true;
  $('boardGrid').replaceChildren(...b.map((x) => el('figure', { className: 'sb' }, el('img', { src: x.img, alt: '' }),
    el('figcaption', {}, el('b', { textContent: `${x.k + 1}. ${x.name}` }), el('span', { textContent: `${x.size ? SIZES[x.size].label + ' · ' : ''}${x.rig} · ${x.focal} mm f/${x.stop} · ${x.dur} s${x.in !== 'cut' ? ' · wejście: ' + x.in : ''}${x.out !== 'cut' ? ' · wyjście: ' + x.out : ''}` }),
      ...x.lines.map((l) => el('i', { textContent: l }))))));
  $('boardPng').onclick = () => {
    const cols = 3, cw = 480, ch = Math.round(cw / ASPECTS[P.aspect].a), rowH = ch + 64, c = document.createElement('canvas'); c.width = cols * (cw + 16) + 16; c.height = Math.ceil(b.length / cols) * (rowH + 16) + 60;
    const g = c.getContext('2d'); g.fillStyle = '#101317'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f4efe6'; g.font = '600 22px "Space Grotesk", sans-serif'; g.fillText(`${P.title} — storyboard`, 16, 36);
    let left = b.length; const done = () => { if (--left) return; const a = el('a', { href: c.toDataURL('image/png'), download: `${(P.title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-')}-storyboard.png` }); a.click(); };
    b.forEach((x, i) => { const im = new Image(); im.onload = () => { const X = 16 + (i % cols) * (cw + 16), Y = 56 + Math.floor(i / cols) * (rowH + 16); g.drawImage(im, X, Y, cw, ch);
      g.fillStyle = '#f4efe6'; g.font = '600 15px "Space Grotesk", sans-serif'; g.fillText(`${x.k + 1}. ${x.name}`, X, Y + ch + 20);
      g.fillStyle = '#9aa3ad'; g.font = '12px "Space Grotesk", sans-serif'; g.fillText(`${x.size ? x.size + ' · ' : ''}${x.rig} · ${x.focal} mm · ${x.dur} s`, X, Y + ch + 38); if (x.lines[0]) g.fillText(x.lines[0].slice(0, 60), X, Y + ch + 56); done(); }; im.src = x.img; });
  };
  return b;
}
$('boardBtn').onclick = () => showBoard(); $('boardClose').onclick = () => { $('board').hidden = true; };
// dziennik poleceń FilmStudioApi (tej karty): co, z czym, wynik; kopia JSON, powtórzenie
const JKEY = 'tornado.filmstudio.journal';
let journal = (() => { try { return JSON.parse(sessionStorage.getItem(JKEY) || '[]'); } catch { return []; } })();
function logCmd(cmd, args, ok, info) {
  journal.push({ t: new Date().toISOString(), cmd, args: JSON.parse(JSON.stringify(args, (k, v) => (typeof v === 'string' && v.length > 400 ? v.slice(0, 400) + '…' : v)) || '[]'), ok, info: info == null ? null : String(info).slice(0, 200) });
  if (journal.length > 300) journal = journal.slice(-300);
  try { sessionStorage.setItem(JKEY, JSON.stringify(journal)); } catch { /* pełne */ }
  showJournal();
}
function showJournal() {
  $('jrList').replaceChildren(...journal.slice(-60).reverse().map((j) => el('li', { className: j.ok ? '' : 'bad', textContent: `${j.t.slice(11, 19)} ${j.cmd}(${JSON.stringify(j.args).slice(1, -1).slice(0, 80)})${j.ok ? '' : ' — ' + j.info}` })));
  $('jrCount').textContent = `${journal.length} poleceń`;
}
$('jrCopy').onclick = () => { const t = JSON.stringify(journal, null, 1); if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {}); $('jrCount').textContent = `${journal.length} poleceń — skopiowano`; };
$('jrClear').onclick = () => { journal = []; try { sessionStorage.removeItem(JKEY); } catch { /* nic */ } showJournal(); };
showJournal();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (running && !rec) {
    if (playing) { T += dt; if (T >= total) { T = total - 1e-3; setPlay(false); } }
    E.stepTornado(playing ? dt : 0);
    if (playing || dirty) { renderAt(T); dirty = false; }
    else if (S.refine && shootA.count < 256) renderAt(T, { add: true });
  }
  requestAnimationFrame(loop);
}

// FilmStudioApi: project() — kopia projektu (JSON, format EditKit), load(p) — wczytanie (tylko poprawne pola), seek(T),
// play(on), pause(on) — pętla, frame() — jedna klatka, select(k), layout() — ujęcia w czasie filmu i świata, record()
window.FilmStudioApi = {
  project: () => JSON.parse(JSON.stringify(P)),
  load(p) { if (!p || typeof p !== 'object') throw new Error('FilmStudioApi.load: projekt to obiekt (format: docs/labs/film-studio.md)'); load(p); return this.project(); },
  seek(t) { if (!(Number.isFinite(t) && t >= 0)) throw new Error('FilmStudioApi.seek: czas filmu w sekundach ≥ 0'); T = Math.min(t, total - 1e-3); dirty = true; return { T, ...at(P, T, L) }; },
  play(on = true) { setPlay(!!on); }, pause(on = true) { running = !on; },
  frame(add = false) { renderAt(T, { add }); return { T, samples: shootA.count }; },
  select(k) { if (!(Number.isInteger(k) && k >= 0 && k < P.shots.length)) throw new Error(`FilmStudioApi.select: ujęcie 0…${P.shots.length - 1}`); sel = k; changedProject(); return P.shots[k]; },
  layout: () => L.map((x) => ({ k: x.k, name: x.shot.name, start: x.start, end: x.end, world: x.world })),
  set(o = {}) { const bad = pick(S, DEFAULTS, o, CHOICES); dirty = true; saveUI(); recInfo(); return { ...S, rejected: bad }; },
  // key(k, path, t, v) — klatka kluczowa ujęcia k (path: 'lens.focal', 'params.height', 'grade.exposure'…; t — s od początku ujęcia);
  // worldKey('speed' | 'tornado', t, v) — klucz akcji (t — czas świata); ease(k, path, rodzaj)
  key(k, path, t, v) {
    if (!(Number.isInteger(k) && k >= 0 && k < P.shots.length)) throw new Error('FilmStudioApi.key: zły numer ujęcia');
    const d = animPaths(P.shots[k]).find((x) => x[0] === path); if (!d) throw new Error(`FilmStudioApi.key: „${path}” nie ma kluczy w tym ujęciu (są: ${animPaths(P.shots[k]).map((x) => x[0]).join(', ')})`);
    if (!(Number.isFinite(t) && t >= 0 && t <= P.shots[k].dur && Number.isFinite(v))) throw new Error('FilmStudioApi.key: t w 0…długość ujęcia, v liczba');
    P.shots[k].anim[path] = setKey(P.shots[k].anim[path] || null, t, v); changedProject(); return P.shots[k].anim[path];
  },
  worldKey(which, t, v) {
    const f = { speed: 'speedKeys', tornado: 'tornadoKeys', tornadoX: 'tornadoXKeys', tornadoZ: 'tornadoZKeys' }[which]; if (!f) throw new Error("FilmStudioApi.worldKey: 'speed', 'tornado', 'tornadoX' albo 'tornadoZ'");
    if (!(Number.isFinite(t) && t >= 0 && Number.isFinite(v))) throw new Error('FilmStudioApi.worldKey: t ≥ 0, v liczba');
    P.world[f] = setKey(P.world[f], t, v); applyWorld(); changedProject(); return P.world[f];
  },
  ease(k, path, kind) { const tr = P.shots[k] && P.shots[k].anim[path]; if (!tr || !Object.hasOwn(EASES, kind)) throw new Error(`FilmStudioApi.ease: ścieżka ujęcia i rodzaj (${Object.keys(EASES).join(', ')})`); tr.ease = kind; changedProject(); return tr; },
  // script(json) — scenariusz ze słowami filmowymi → projekt (z samokadrowaniem) → { notes, project }; doctor() — lekarz
  // filmu; frame(k, plan, temat) — samokadrowanie ujęcia; storyboard() — klatki ze środka ujęć; journal() — dziennik
  script: (json) => buildScript(json),
  doctor: () => runDoctor().map(({ level, k, T, msg }) => ({ level, shot: k, T, msg })),
  autoframe(k, size, on = 'car') { if (!(Number.isInteger(k) && k >= 0 && k < P.shots.length) || !Object.hasOwn(SIZES, size) || !Object.hasOwn(SUBJECTS, on)) throw new Error(`FilmStudioApi.autoframe(k, plan: ${Object.keys(SIZES).join('|')}, temat: ${Object.keys(SUBJECTS).join('|')})`); const r = autoFrame(E, P, k, size, on); changedProject(); return r; },
  storyboard: () => showBoard().then((b) => b.map(({ img, ...x }) => ({ ...x, img: img.length }))),
  journal: () => journal.slice(),
  record: () => record(), stopRecording() { if (rec) rec.abort(); return !!rec; },
  objects: () => ({ scene, stage, set, shootA, shootB, comp, engine: E }),
};

// dziennik: każde wywołanie zmieniające film zapisane (polecenie, argumenty, wynik albo błąd)
for (const name of ['load', 'seek', 'select', 'set', 'key', 'worldKey', 'ease', 'script', 'autoframe', 'record']) {
  const f = window.FilmStudioApi[name];
  window.FilmStudioApi[name] = function (...args) {
    try { const r = f.apply(this, args); if (r && typeof r.then === 'function') return r.then((v) => { logCmd(name, args, !(v && v.error), v && v.error); return v; }, (e) => { logCmd(name, args, false, e.message); throw e; }); logCmd(name, args, true); return r; }
    catch (e) { logCmd(name, args, false, e.message); throw e; }
  };
}
applyWorld(); set.setWorld(L[0].world);
for (let i = 0; i < 40; i++) set.stepTornado(0.25, camera);   // trąba od razu widoczna
showShot(); showTitles(); showFilm(); showAction(); showCast(); showLines(); recInfo();
requestAnimationFrame(() => { buildTimeline(); dirty = true; });
if (window.LabLoad) window.LabLoad.step('Gotowe', 1);
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.filmstudio.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  W.show('shot', true); W.show('film', true); W.show('action', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
