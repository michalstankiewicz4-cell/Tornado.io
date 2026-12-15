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
let Q = (() => { try { return { samples: 2, res: 0.75, vol: 0.9, ...JSON.parse(localStorage.getItem(QKEY) || '{}') }; } catch { return { samples: 2, res: 0.75, vol: 0.9 }; } })();
const saveQ = () => { try { localStorage.setItem(QKEY, JSON.stringify(Q)); } catch { /* prywatny tryb */ } };
const fmt = (s) => { if (!Number.isFinite(s)) return '0:00'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r.toFixed(1).padStart(4, '0')}`; };
const msg = (x) => { $('status').textContent = x; };
const fmtS = (s) => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };   // jak YouTube: bez części sekundy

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
  dirty = true; icons();
  // dźwięk policzony z góry (offline): kamera każdej klatki bez rysowania, potem SoundtrackKit
  msg('Dźwięk…'); buffer = null;
  try { const t = performance.now(); buffer = await e.soundtrackFor(); msg(`„${P.title}” · ${fmt(total)} · ${P.shots.length} ujęć · dźwięk policzony w ${((performance.now() - t) / 1000).toFixed(1)} s`); }
  catch (err) { msg('Bez dźwięku: ' + (err.message || err)); }
  setPlay(true);
}
function audioStart(at) {
  if (!buffer) return;
  if (!actx) { actx = new AudioContext(); gain = actx.createGain(); gain.connect(actx.destination); }
  gain.gain.value = level();
  if (src) { try { src.stop(); } catch { /* już */ } }
  src = actx.createBufferSource(); src.buffer = buffer; src.connect(gain);
  src.playbackRate.value = rate;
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
  video.onloadedmetadata = () => setPlay(true);
}

/* ---------------- sterowanie (jak YouTube: na obrazie, chowa się w czasie odtwarzania) ---------------- */
const ICON = {
  play: 'M8 5v14l11-7z', pause: 'M6 5h4v14H6zm8 0h4v14h-4z', replay: 'M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z',
  vol: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z',
  low: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z',
  mute: 'M16.5 12A4.5 4.5 0 0 0 14 8v2.2l2.4 2.4c.1-.2.1-.4.1-.6zM19 12c0 .9-.2 1.8-.5 2.6l1.5 1.5A9 9 0 0 0 14 3.2v2.1A7 7 0 0 1 19 12zM4.3 3 3 4.3 7.7 9H3v6h4l5 5v-6.7l4.3 4.3c-.7.5-1.4.9-2.3 1.2v2.1a9 9 0 0 0 3.7-1.8l2 2 1.3-1.3-9-9L4.3 3zM12 4 9.9 6.1 12 8.2V4z',
  gear: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3h-4l-.4 2.7a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.7c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5L19.4 13zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  full: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
  exit: 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z',
};
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ctl = $('ctl'), prog = $('prog'), tip = $('tip'), fill = prog.querySelector('.fill'), hov = prog.querySelector('.hov'), knob = prog.querySelector('.knob');
$('gear').innerHTML = svg(ICON.gear);
let muted = false, vol = (() => { try { const v = +JSON.parse(localStorage.getItem(QKEY) || '{}').vol; return Number.isFinite(v) ? v : 0.9; } catch { return 0.9; } })(), rate = 1;
$('vol').value = vol;
const ended = () => mode && !playing && now() >= len() - 0.05;
function icons() {
  $('play').innerHTML = svg(playing ? ICON.pause : ended() ? ICON.replay : ICON.play);
  $('play').title = playing ? 'Pauza (k)' : 'Graj (k)';
  const v = muted ? 0 : vol; $('mute').innerHTML = svg(v === 0 ? ICON.mute : v < 0.5 ? ICON.low : ICON.vol);
  $('full').innerHTML = svg(document.fullscreenElement ? ICON.exit : ICON.full);
  $('big').innerHTML = svg(ended() ? ICON.replay : ICON.play); $('big').hidden = !mode || playing;
}
const level = () => (muted ? 0 : vol);
function applyVol() { video.volume = level(); video.muted = false; if (gain) gain.gain.value = level(); Q.vol = vol; saveQ(); icons(); }
function flash(d) { const f = $('flash'); f.innerHTML = svg(d); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function setPlay(on) {
  playing = on;
  if (mode === 'mp4') { video.playbackRate = rate; video.volume = level(); if (on) video.play().catch(() => { playing = false; icons(); }); else video.pause(); }
  else if (mode === 'live') { if (on) { if (T >= total - 1e-3) T = 0; audioStart(T); lastDraw = performance.now(); } else audioStop(); }
  icons(); wake();
}
function toggle() { if (!mode) return; if (ended()) seek(0); setPlay(!playing); flash(playing ? ICON.play : ICON.pause); }
const now = () => (mode === 'mp4' ? video.currentTime : T), len = () => (mode === 'mp4' ? video.duration || 0 : total);
function seek(t) {
  t = Math.max(0, Math.min(len() - 1e-3, t));
  if (mode === 'mp4') video.currentTime = t;
  else if (mode === 'live') { T = t; dirty = true; if (playing) audioStart(T); }
  icons();
}
// pokazywanie i chowanie sterowania (mysz w spoczynku 2,5 s w czasie odtwarzania)
let idleTimer = 0;
function wake() {
  ctl.classList.add('show'); ctl.classList.remove('idle'); clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (playing && !prog.classList.contains('drag') && $('speedMenu').hidden && !ctl.querySelector('.bottom:hover, .menu:hover')) { ctl.classList.remove('show'); ctl.classList.add('idle'); } }, 2500);
}
ctl.addEventListener('pointermove', wake);
ctl.addEventListener('pointerleave', () => { if (playing) { ctl.classList.remove('show'); } });
// kliknięcie w obraz — graj / pauza, dwuklik — pełny ekran (tylko poza paskiem sterowania)
let clickTimer = 0;
ctl.addEventListener('click', (e) => {
  if (e.target.closest('.bottom, .menu, .big')) return;
  if (!$('speedMenu').hidden) { $('speedMenu').hidden = true; return; }
  clearTimeout(clickTimer); clickTimer = setTimeout(toggle, 220);
});
ctl.addEventListener('dblclick', (e) => { if (e.target.closest('.bottom, .menu')) return; clearTimeout(clickTimer); fullscreen(); });
$('big').onclick = toggle;
$('play').onclick = toggle;
$('mute').onclick = () => { muted = !muted || vol === 0; if (!muted && vol === 0) vol = 0.5; $('vol').value = muted ? 0 : vol; applyVol(); };
$('vol').oninput = () => { vol = +$('vol').value; muted = vol === 0; applyVol(); };
function fullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else if (view.requestFullscreen) view.requestFullscreen(); }
$('full').onclick = fullscreen;
document.addEventListener('fullscreenchange', icons);
// pasek postępu: najechanie — dymek z czasem, przeciąganie — przewijanie
const atX = (e) => { const r = prog.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * len(); };
const pct = (t) => (len() > 0 ? (100 * t / len()) + '%' : '0%');
prog.addEventListener('pointermove', (e) => {
  if (!mode) return; const t = atX(e), r = prog.getBoundingClientRect();
  tip.hidden = false; tip.textContent = fmt(t); tip.style.insetInlineStart = Math.max(24, Math.min(r.width - 24, e.clientX - r.left)) + 'px'; hov.style.inlineSize = pct(t);
  if (prog.classList.contains('drag')) seek(t);
});
prog.addEventListener('pointerleave', () => { if (!prog.classList.contains('drag')) { tip.hidden = true; hov.style.inlineSize = '0'; } });
prog.addEventListener('pointerdown', (e) => { if (!mode) return; prog.setPointerCapture(e.pointerId); prog.classList.add('drag'); seek(atX(e)); });
prog.addEventListener('pointerup', (e) => { prog.classList.remove('drag'); tip.hidden = true; hov.style.inlineSize = '0'; try { prog.releasePointerCapture(e.pointerId); } catch { /* już */ } });
// zębatka: tempo, jakość projektów na żywo
const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
function setRate(r) { rate = r; if (mode === 'mp4') video.playbackRate = r; else if (playing) audioStart(T); menu(); }
function menu() {
  const m = $('speedMenu'), item = (label, on, fn) => { const b = el('button', { type: 'button', className: on ? 'on' : '', textContent: label }); b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; };
  const kids = [el('div', { className: 'mh', textContent: 'Tempo' }), ...RATES.map((r) => item(r === 1 ? 'Normalne' : `${String(r).replace('.', ',')}×`, rate === r, () => setRate(r)))];
  if (mode !== 'mp4') {
    kids.push(el('div', { className: 'mh', textContent: 'Jakość (na żywo): podklatki' }), ...[1, 2, 4, 8].map((n) => item(n === 1 ? '1 (najszybciej)' : String(n), Q.samples === n, () => { Q.samples = n; saveQ(); dirty = true; menu(); })));
    kids.push(el('div', { className: 'mh', textContent: 'Rozdzielczość' }), ...[0.5, 0.75, 1].map((x) => item(`${x * 100} %`, Q.res === x, () => { Q.res = x; saveQ(); dirty = true; menu(); })));
  }
  m.replaceChildren(...kids);
}
$('gear').onclick = (e) => { e.stopPropagation(); const m = $('speedMenu'); m.hidden = !m.hidden; if (!m.hidden) menu(); wake(); };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input[type=text],select,textarea')) return;
  const k = e.key;
  if (k === ' ' || k === 'k') { e.preventDefault(); toggle(); }
  else if (!mode) return;
  else if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); seek(now() + (k === 'ArrowRight' ? 5 : -5)); }
  else if (k === 'l' || k === 'j') seek(now() + (k === 'l' ? 10 : -10));
  else if ((k === '.' || k === ',') && !playing) seek(now() + (k === '.' ? 1 : -1) / fps);
  else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); vol = Math.max(0, Math.min(1, vol + (k === 'ArrowUp' ? 0.05 : -0.05))); muted = false; $('vol').value = vol; applyVol(); }
  else if (k === 'm') $('mute').onclick();
  else if (k === 'f') fullscreen();
  else if (k === 'Home') seek(0); else if (k === 'End') seek(len());
  else if (/^[0-9]$/.test(k)) seek(len() * +k / 10);
  else if (k === '>' || k === '<') setRate(RATES[Math.max(0, Math.min(RATES.length - 1, RATES.indexOf(rate) + (k === '>' ? 1 : -1)))]);
  else return;
  wake();
});
video.addEventListener('ended', () => { playing = false; icons(); wake(); });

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
      else T += (t - lastDraw) / 1000 * rate;
      if (T >= total) { T = total - 1e-3; playing = false; audioStop(); icons(); wake(); }
      E.stepTornado(Math.min(0.1, (t - lastDraw) / 1000));
      E.renderAt(T, { samples: Q.samples, res: Q.res }); dirty = false;
    } else if (dirty) { E.renderAt(T, { samples: Q.samples, res: Q.res }); dirty = false; }
    lastDraw = t;
  }
  frameBars();
  if (mode) { const n = now(); fill.style.inlineSize = pct(n); knob.style.insetInlineStart = pct(n); $('time').textContent = `${fmtS(n)} / ${fmtS(len())}`; }
  icons();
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
icons();
requestAnimationFrame(loop);
