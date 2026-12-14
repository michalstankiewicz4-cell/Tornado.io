// Player filmów: pliki MP4 (nagrane w studiu albo otwarte z dysku) i projekty studia filmowego grane na żywo
// silnikiem filmu (js/labs/film-studio/engine.js — ten sam obraz co w studiu), z dźwiękiem policzonym z góry
// (SoundtrackKit, offline, kilka sekund) i zsynchronizowanym z obrazem. Galeria: nagrania z IndexedDB
// (js/render/film/library.js), przykłady, projekt ze studia, wczytane pliki JSON. Dla AI: PlayerApi.
import { normalizeProject, SAMPLES, duration } from '../../render/film/edit.js';
import { listFilms, getFilm, removeFilm } from '../../render/film/library.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => k != null && e.append(k)); return e; };
const PKEY = 'tornado.filmstudio.project.v1', JKEY = 'tornado.player.projects.v1', QKEY = 'tornado.player.v1';
const video = $('video'), view = $('view');
let mode = null;   // 'mp4' | 'live'
let Q = (() => { try { return { samples: 2, res: 0.75, ...JSON.parse(localStorage.getItem(QKEY) || '{}') }; } catch { return { samples: 2, res: 0.75 }; } })();
const saveQ = () => { try { localStorage.setItem(QKEY, JSON.stringify(Q)); } catch { /* prywatny tryb */ } };
const fmt = (s) => { if (!Number.isFinite(s)) return '0:00'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r.toFixed(1).padStart(4, '0')}`; };
const msg = (x) => { $('status').textContent = x; };

/* ---------------- projekty na żywo ---------------- */
let E = null, P = null, total = 0, T = 0, playing = false, fps = 24;
let actx = null, buffer = null, src = null, gain = null, t0 = 0, lastDraw = 0, dirty = false;
async function engine() {
  if (E) return E;
  if (window.LabLoad) window.LabLoad.step('Silnik filmu', 0.2);
  const { createFilmEngine } = await import('../../labs/film-studio/engine.js');
  E = createFilmEngine(view, { project: () => P });
  E.renderer.domElement.classList.add('liveCanvas');
  return E;
}
async function playProject(p, label) {
  stopAll();
  P = normalizeProject(p); total = duration(P); fps = P.fps; T = 0;
  msg(`Wczytywanie „${P.title}”…`);
  const e = await engine(); e.load(); mode = 'live'; view.classList.add('live'); view.classList.remove('mp4');
  for (let i = 0; i < 40; i++) e.stepTornado(0.25);
  $('title').textContent = label || P.title;
  $('seek').max = total; dirty = true;
  // dźwięk policzony z góry (offline): kamera każdej klatki bez rysowania, potem SoundtrackKit
  msg('Dźwięk…'); buffer = null;
  try { const t = performance.now(); buffer = await e.soundtrackFor(); msg(`„${P.title}” · ${fmt(total)} · ${P.shots.length} ujęć · dźwięk policzony w ${((performance.now() - t) / 1000).toFixed(1)} s`); }
  catch (err) { msg('Bez dźwięku: ' + (err.message || err)); }
  setPlay(true);
}
function audioStart(at) {
  if (!buffer) return;
  if (!actx) { actx = new AudioContext(); gain = actx.createGain(); gain.connect(actx.destination); }
  gain.gain.value = +$('vol').value;
  if (src) { try { src.stop(); } catch { /* już */ } }
  src = actx.createBufferSource(); src.buffer = buffer; src.connect(gain);
  src.playbackRate.value = +$('speed').value;
  t0 = actx.currentTime - at / src.playbackRate.value; src.start(0, Math.min(at, buffer.duration - 0.01));
  if (actx.state === 'suspended') actx.resume();
}
function audioStop() { if (src) { try { src.stop(); } catch { /* już */ } src = null; } }
function stopAll() { audioStop(); video.pause(); playing = false; }

/* ---------------- MP4 ---------------- */
let currentUrl = null;
function playMp4(blob, label, meta = {}) {
  stopAll(); if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(blob); video.src = currentUrl; mode = 'mp4'; fps = meta.fps || 24;
  view.classList.add('mp4'); view.classList.remove('live');
  $('title').textContent = label; msg(`${label} · ${meta.width ? meta.width + ' × ' + meta.height + ' · ' : ''}${(blob.size / 1048576).toFixed(1)} MB`);
  video.onloadedmetadata = () => { $('seek').max = video.duration; setPlay(true); };
}

/* ---------------- sterowanie ---------------- */
function setPlay(on) {
  playing = on; $('play').textContent = on ? 'Pauza' : 'Graj';
  if (mode === 'mp4') { video.playbackRate = +$('speed').value; video.volume = +$('vol').value; if (on) video.play().catch(() => { playing = false; $('play').textContent = 'Graj'; }); else video.pause(); }
  else if (mode === 'live') { if (on) { if (T >= total - 1e-3) T = 0; audioStart(T); lastDraw = performance.now(); } else audioStop(); }
}
const now = () => (mode === 'mp4' ? video.currentTime : T), len = () => (mode === 'mp4' ? video.duration || 0 : total);
function seek(t) {
  t = Math.max(0, Math.min(len() - 1e-3, t));
  if (mode === 'mp4') video.currentTime = t;
  else if (mode === 'live') { T = t; dirty = true; if (playing) audioStart(T); }
}
$('play').onclick = () => mode && setPlay(!playing);
$('home').onclick = () => seek(0);
$('seek').oninput = () => seek(+$('seek').value);
$('speed').onchange = () => { if (mode === 'mp4') video.playbackRate = +$('speed').value; else if (playing) audioStart(T); };
$('vol').oninput = () => { video.volume = +$('vol').value; if (gain) gain.gain.value = +$('vol').value; };
$('full').onclick = () => { const f = $('stageBox'); if (document.fullscreenElement) document.exitFullscreen(); else if (f.requestFullscreen) f.requestFullscreen(); };
$('samples').value = String(Q.samples); $('res').value = String(Q.res);
$('samples').onchange = () => { Q.samples = +$('samples').value; saveQ(); dirty = true; };
$('res').onchange = () => { Q.res = +$('res').value; saveQ(); dirty = true; };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); if (mode) setPlay(!playing); }
  else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); if (!mode) return; setPlay(false); seek(now() + (e.code === 'ArrowRight' ? 1 : -1) / fps); }
  else if (e.code === 'KeyF') $('full').onclick();
  else if (e.code === 'Home') seek(0);
});

/* ---------------- galeria ---------------- */
const loadedJson = (() => { try { return JSON.parse(localStorage.getItem(JKEY) || '[]').slice(0, 20); } catch { return []; } })();
const saveJson = () => { try { localStorage.setItem(JKEY, JSON.stringify(loadedJson)); } catch { /* za duże albo prywatny tryb */ } };
function card({ title, sub, poster, onPlay, actions = [] }) {
  const img = poster ? el('img', { src: poster, alt: '' }) : el('div', { className: 'noPoster', textContent: '▶' });
  const c = el('div', { className: 'film' }, el('button', { type: 'button', className: 'cover', title: 'Odtwórz' }, img), el('b', { textContent: title }), el('span', { textContent: sub }), el('div', { className: 'acts' }, ...actions));
  c.querySelector('.cover').onclick = onPlay;
  return c;
}
async function gallery() {
  const films = await listFilms().catch(() => null);
  const rec = films == null ? [el('p', { className: 'note', textContent: 'Galeria nagrań niedostępna w tej przeglądarce (IndexedDB).' })]
    : films.length ? films.map((f) => card({ title: f.title || f.name, sub: `${fmt(f.seconds)} · ${f.width} × ${f.height} · ${(f.size / 1048576).toFixed(1)} MB · ${new Date(f.created).toLocaleString('pl-PL')}`, poster: f.poster,
      onPlay: async () => { const full = await getFilm(f.id); if (full) playMp4(full.blob, f.title || f.name, f); },
      actions: [(() => { const b = el('button', { type: 'button', textContent: 'Pobierz' }); b.onclick = async () => { const full = await getFilm(f.id); if (!full) return; const a = el('a', { href: URL.createObjectURL(full.blob), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }; return b; })(),
        (() => { const b = el('button', { type: 'button', textContent: 'Usuń' }); b.onclick = async () => { if (b.dataset.sure) { await removeFilm(f.id); gallery(); } else { b.dataset.sure = '1'; b.textContent = 'Na pewno?'; } }; return b; })()] }))
    : [el('p', { className: 'note', textContent: 'Brak nagrań. Nagraj film w studiu filmowym (● Nagraj MP4) — trafi tutaj.' })];
  const proj = [];
  try { const raw = localStorage.getItem(PKEY); if (raw) { const p = normalizeProject(JSON.parse(raw)); proj.push(card({ title: `${p.title} (ze studia)`, sub: `${fmt(duration(p))} · ${p.shots.length} ujęć · na żywo`, onPlay: () => playProject(p, p.title) })); } } catch { /* brak */ }
  for (const [k, [label, p0]] of Object.entries(SAMPLES)) { const p = normalizeProject(p0); proj.push(card({ title: label, sub: `${fmt(duration(p))} · ${p.shots.length} ujęć · przykład, na żywo`, onPlay: () => playProject(p, label) })); void k; }
  loadedJson.forEach((p0, i) => { const p = normalizeProject(p0); proj.push(card({ title: p.title, sub: `${fmt(duration(p))} · ${p.shots.length} ujęć · wczytany plik`, onPlay: () => playProject(p, p.title),
    actions: [(() => { const b = el('button', { type: 'button', textContent: 'Usuń z listy' }); b.onclick = () => { loadedJson.splice(i, 1); saveJson(); gallery(); }; return b; })()] })); });
  $('recList').replaceChildren(...rec); $('projList').replaceChildren(...proj);
}
// otwieranie pliku: MP4 — do odtworzenia (nie zapisuje się), JSON — projekt na żywo (zostaje na liście)
async function openFile(f) {
  if (!f) return;
  if (/\.json$/i.test(f.name) || f.type === 'application/json') {
    try { const p = JSON.parse(await f.text()); loadedJson.unshift(p); loadedJson.length = Math.min(loadedJson.length, 20); saveJson(); gallery(); playProject(p); }
    catch (e) { msg('To nie jest projekt filmu (JSON): ' + e.message); }
  } else if (/^video\//.test(f.type) || /\.(mp4|webm|mov|m4v)$/i.test(f.name)) playMp4(f, f.name);
  else msg('Nieznany plik — MP4 albo projekt JSON.');
}
$('open').onclick = () => $('file').click();
$('file').onchange = () => { openFile($('file').files[0]); $('file').value = ''; };
addEventListener('dragover', (e) => { e.preventDefault(); });
addEventListener('drop', (e) => { e.preventDefault(); openFile(e.dataTransfer.files[0]); });

// pasy poza kadrem filmu (projekt na żywo rysuje cały widok)
const bars = [0, 1, 2, 3].map(() => el('div', { className: 'pBar' })); $('stageBox').append(...bars);
function frameBars() {
  const on = mode === 'live' && E; bars.forEach((b) => { b.hidden = !on; });
  if (!on) return;
  const R = E.frameRect(null), rects = [[0, 0, R.vw, R.y], [0, R.y + R.h, R.vw, R.vh - R.y - R.h], [0, R.y, R.x, R.h], [R.x + R.w, R.y, R.vw - R.x - R.w, R.h]];
  bars.forEach((b, i) => { const [x, y, w, h] = rects[i]; Object.assign(b.style, { insetInlineStart: x + 'px', insetBlockStart: y + 'px', inlineSize: Math.max(0, w) + 'px', blockSize: Math.max(0, h) + 'px' }); });
}

/* ---------------- pętla ---------------- */
function loop(t) {
  if (mode === 'live' && E) {
    if (playing) {
      if (src && actx) T = (actx.currentTime - t0) * src.playbackRate.value;
      else T += (t - lastDraw) / 1000 * +$('speed').value;
      if (T >= total) { T = total - 1e-3; setPlay(false); }
      E.stepTornado(Math.min(0.1, (t - lastDraw) / 1000));
      E.renderAt(T, { samples: Q.samples, res: Q.res }); dirty = false;
    } else if (dirty) { E.renderAt(T, { samples: Q.samples, res: Q.res }); dirty = false; }
    lastDraw = t;
  }
  frameBars();
  if (mode) { const n = now(); if (document.activeElement !== $('seek')) $('seek').value = n; $('time').textContent = `${fmt(n)} / ${fmt(len())}`; }
  requestAnimationFrame(loop);
}

// PlayerApi: list() — galeria, play(nazwa przykładu | projekt), mp4(blob), seek(t), pause(), state()
window.PlayerApi = {
  async list() { return { films: (await listFilms().catch(() => [])).map((f) => ({ id: f.id, title: f.title, seconds: f.seconds })), samples: Object.keys(SAMPLES), loaded: loadedJson.length }; },
  play(p) { if (typeof p === 'string') { if (!Object.hasOwn(SAMPLES, p)) throw new Error(`PlayerApi.play: nie ma przykładu „${p}” (są: ${Object.keys(SAMPLES).join(', ')})`); return playProject(SAMPLES[p][1], SAMPLES[p][0]); } if (!p || typeof p !== 'object') throw new Error('PlayerApi.play: nazwa przykładu albo projekt'); return playProject(p); },
  async film(id) { const f = await getFilm(id); if (!f) throw new Error('PlayerApi.film: nie ma filmu ' + id); playMp4(f.blob, f.title || f.name, f); return true; },
  seek(t) { if (!Number.isFinite(t)) throw new Error('PlayerApi.seek: czas w sekundach'); seek(t); return now(); },
  pause() { setPlay(false); }, resume() { setPlay(true); },
  frame() { if (mode === 'live' && E) { E.renderAt(T, { samples: Q.samples, res: Q.res }); return T; } return now(); },
  state: () => ({ mode, playing, t: now(), length: len(), sound: !!buffer }),
};
gallery();
if (window.LabLoad) window.LabLoad.step('Gotowe', 1);
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.player.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (!done) { W.show('gallery', true); try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ } }
})();
requestAnimationFrame(loop);
