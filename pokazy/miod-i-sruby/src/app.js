import { DUR, EV, LG, LN, S, TR, bakeEnv, camera, canvas, clamp, renderer, scene } from './core.js';
import { GL, world } from './set.js';
import { P, T, furry } from './cast.js';
import './acting.js';
import { H, MAXPX, PU, Q, SHOTS, W, frame, resize, triN } from './film.js';

/* ============================================================
   7. ODTWARZACZ: zegarem jest dźwięk, obraz go goni
   ============================================================ */
const $ = (i) => document.getElementById(i), st = { t: 0, playing: false, dirty: true, muted: false, subs: true }; let ac = null, gain, buf = null, node = null, t0 = 0, idle = 0, lastT = 0, fN = 0, fT = 0, drew = false, ready = false;
const now = () => (ac && buf ? ac.currentTime - (ac.outputLatency || ac.baseLatency || 0) : performance.now() / 1000);
function startAt(t) { if (node) { try { node.stop(); } catch (e) {} node = null; } if (ac && buf) { node = ac.createBufferSource(); node.buffer = buf; node.connect(gain); node.start(0, Math.min(t, buf.duration - .01)); } t0 = now() - t; }
async function play() { if (!ac) { try { ac = new AudioContext(); gain = ac.createGain(); gain.connect(ac.destination); if (raw) buf = await ac.decodeAudioData(raw.slice(0)); } catch (e) { buf = null; } } gain && (gain.gain.value = st.muted ? 0 : 1); await ac?.resume?.().catch(() => {}); if (st.t >= DUR - .05) st.t = 0; startAt(st.t); st.playing = true; document.body.classList.add('go'); document.body.classList.remove('end'); $('play').textContent = 'Pauza'; if (!buf) $('note').textContent = 'Bez dźwięku: nie udało się go wczytać. Napisy zostają.'; wake(); }
function pause() { st.playing = false; if (node) { try { node.stop(); } catch (e) {} node = null; } $('play').textContent = 'Odtwórz'; wake(); }
function seek(t) { st.t = clamp(t, 0, DUR); st.dirty = true; if (st.playing) startAt(st.t); }
const subPos = () => { const s = $('stage').getBoundingClientRect(), u = $('ui').getBoundingClientRect(), up = document.body.classList.contains('idle') ? 0 : s.bottom - u.top - 28; $('sub').style.bottom = Math.max(s.height * .07, up) + 'px'; }; // napisy uciekają przed paskiem
const wake = () => { idle = performance.now(); document.body.classList.remove('idle'); subPos(); };
let subK = ''; function subs(t) { let l = null; for (const x of TR.lines) if (t >= x.t - .05 && t < x.e + .30) l = x; const k = st.subs && l ? l.id : ''; if (k !== subK) { subK = k; $('sub').textContent = k ? l.s : ''; $('sub').className = k ? l.w : ''; } document.body.classList.toggle('names', t > S('b1') + .3 && t < S('b3', .55)); document.body.classList.toggle('rec', t > .55 && !(t >= EV.title && t < EV.titleEnd)); }
/* jakość: Auto schodzi i wraca, Wysoka i Ultra są stałe */
const AD = { avg: 17, n: 0, good: 0, up: -1e9, next: 0, cool: 20000, reset() { this.avg = 17; this.n = 0; this.good = 0; } }, pxN = () => (canvas.clientWidth || 960) * (canvas.clientHeight || 540) * Q.dpr * Q.dpr, cap = (k) => Math.min(k, Math.sqrt(MAXPX / pxN()));
function furLevel() { for (const f of furry) { f.userData.max ??= f.count; f.count = Math.floor(f.userData.max * [.5, .75, 1][Q.level]); } }
function shadowRes(n) { for (const l of [LG.key, LG.lamp]) { if (l.shadow.mapSize.x === n) continue; l.shadow.map?.dispose(); l.shadow.map = null; l.shadow.mapSize.set(n, n); } }
function setQuality(m, fresh = true) { Q.mode = m; Q.dpr = Math.min(window.devicePixelRatio || 1, 2); const u = m === 'ultra'; Q.dof = u ? .75 : .5; if (m === 'auto') Q.scale = fresh ? Math.min(1, Math.sqrt(3.7e6 / pxN())) : Math.min(Q.scale, cap(1)); else Q.scale = cap(u ? 1.5 : 1); if (fresh || m !== 'auto') Q.level = 2; shadowRes(u ? 4096 : 2048); LG.key.shadow.radius = LG.lamp.shadow.radius = u ? 4.4 : 2.2; AD.reset(); if (fresh) AD.cool = 20000; furLevel(); resize(); st.dirty = true; }
function adapt(ms, n) { if (window.__fixed || Q.mode !== 'auto' || ms > 1500) return; AD.avg += (Math.min(ms, AD.avg * 3) - AD.avg) * .06; if (++AD.n < (AD.avg > 60 ? 24 : 70)) return; if (AD.avg > 25) { AD.good = 0; if (Q.scale <= .5 && Q.level === 0) return; if (n - AD.up < 9000) { AD.next = n + AD.cool; AD.cool = Math.min(AD.cool * 2, 3e5); } if (Q.scale > .5) Q.scale = Math.max(.5, Q.scale * (AD.avg > 45 ? .72 : .87)); if (Q.scale < .72 && Q.level > 0) Q.level--; AD.reset(); furLevel(); resize(); return; } AD.good = AD.avg < 19.5 ? AD.good + ms : 0; const top = cap(1); if (AD.good < 3500 || n < AD.next || (Q.scale >= top - .005 && Q.level === 2)) return; if (Q.level < 2 && Q.scale >= .7) Q.level++; else Q.scale = Math.min(top, Q.scale * 1.15); AD.up = n; AD.reset(); furLevel(); resize(); }
function loop(n) {
  requestAnimationFrame(loop); const ms = n - lastT; lastT = n; if (!ready || document.hidden) return; if (drew) { adapt(ms, n); fN++; fT += ms; } drew = false; if (fT > 600) { $('fps').textContent = `${W}×${H}, ${Math.round(1000 * fN / fT)} kl./s`; fN = fT = 0; }
  if (st.playing) { st.t = now() - t0; if (st.t >= DUR) { st.t = DUR; pause(); document.body.classList.add('end'); st.dirty = true; } $('seek').value = st.t / DUR * 1000; } else if (!st.dirty) return; st.dirty = false; drew = st.playing; frame(st.t); subs(st.t); if (st.playing && n - idle > 2600 && !$('ui').matches(':focus-within')) { document.body.classList.add('idle'); subPos(); }
}
const prog = (k, s) => { $('bar').style.width = (k * 100).toFixed(0) + '%'; $('lt').textContent = s; return new Promise((r) => setTimeout(r, 0)); }; let raw = null;
function wire() {
  for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake); $('big').onclick = play; $('play').onclick = () => (st.playing ? pause() : play()); $('stage').onclick = (e) => { if (e.target === canvas && document.body.classList.contains('go')) st.playing ? pause() : play(); }; $('seek').oninput = (e) => { document.body.classList.add('go'); document.body.classList.remove('end'); seek(e.target.value / 1000 * DUR); };
  $('snd').onclick = () => { st.muted = !st.muted; if (gain) gain.gain.value = st.muted ? 0 : 1; $('snd').textContent = st.muted ? 'Włącz dźwięk' : 'Wycisz'; }; $('cc').onclick = () => { st.subs = !st.subs; $('cc').setAttribute('aria-pressed', st.subs); subK = '?'; subs(st.t); }; $('q').onchange = (e) => { setQuality(e.target.value); try { localStorage.setItem('tornado.pokazy.miod.jakosc', Q.mode); } catch (_) {} e.target.blur(); }; $('full').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => {}); };
  addEventListener('keydown', (e) => { if (/BUTTON|SELECT/.test(e.target.tagName)) return; if (e.code === 'Space') { e.preventDefault(); st.playing ? pause() : play(); } if (e.code === 'ArrowRight' && e.target.id !== 'seek') seek(st.t + 5); if (e.code === 'ArrowLeft' && e.target.id !== 'seek') seek(st.t - 5); }); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setQuality(Q.mode, false); subPos(); }, 120); }); document.addEventListener('visibilitychange', () => { if (document.hidden && st.playing) { pause(); } });
}
async function boot() {
  try {
    await prog(.1, 'Rozstawiam lampy'); await Promise.race([Promise.all([document.fonts.load('800 80px "Baloo 2"', 'MIÓDŚRUBYąęłżź'), document.fonts.ready]), new Promise((r) => setTimeout(r, 4000))]).catch(() => {}); GL.neonDraw(); bakeEnv();
    await prog(.35, 'Sprawdzam mikrofony'); try { const r = await fetch('dane/audio.mp3'); if (r.ok) raw = await r.arrayBuffer(); } catch (e) {} let q = 'auto'; try { q = localStorage.getItem('tornado.pokazy.miod.jakosc') || q; } catch (e) {} if (!['auto', 'high', 'ultra'].includes(q)) q = 'auto'; $('q').value = q; setQuality(q);
    await prog(.6, 'Pudruję nosy'); if (!window.__fixed) { world.visible = true; await renderer.compileAsync(scene, camera); for (const t of [EV.title + 2.5, 40, EV.norm + .3, EV.disco + 3, DUR - 5, POSTER]) { frame(t); await prog(.6 + .06 * t / 20, 'Kamera, akcja'); } }
    wire(); ready = true; if (!window.__fixed) { st.t = 0; frame(POSTER); st.dirty = false; } document.body.classList.add('on'); if (!window.__fixed) requestAnimationFrame((n) => { lastT = n; requestAnimationFrame(loop); });
  } catch (e) { console.error(e); $('lt').textContent = 'Nie udało się uruchomić WebGL 2 w tej przeglądarce: ' + e.message; }
}
const POSTER = S('b1', .75); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; pause(); try { localStorage.setItem('tornado.pokazy.miod.jakosc', 'auto'); } catch (_) {} document.body.classList.remove('on', 'go'); $('lt').textContent = 'Karta graficzna przerwała rysowanie. Odśwież stronę: wrócę do jakości Auto.'; });
window.__f = { frame, seek, play, pause, st, renderer, Q, setQuality, subs, EV, LN, camera, P, T, scene, SHOTS, PU, LG, get tri() { return triN; }, get raw() { return raw; } };
boot();
