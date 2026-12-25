import { U, V3, bakeClouds, bakeEnv, camera, canvas, clamp, height, lerp, renderer, scene, sst, sun, sunNear } from './core.js';
import { grassFar, grassNear } from './env.js';
import { MAXAGE, PH, T0, UM, WMAX, YEARS, acorn, ageW, bench, growOak, oak, props, rowOf, setYear, settle, stat, trunkR, wAge } from './oak.js';
import { H, MAXPX, PU, Q, W, draw, dustAmt, histOK, resize, setHistOK, snowA } from './fx.js';

/* ============================================================
   6. CZAS, PORY ROKU, KAMERA, STEROWANIE
   ============================================================ */
const $ = (i) => document.getElementById(i), EN = window.LabMenu && window.LabMenu.LANG === 'en', L = (pl, en) => (EN ? en : pl);
if (EN) for (const e of document.querySelectorAll('[data-en]')) e.textContent = e.dataset.en;
const st = { age: 0, film: true, speed: .08, sd: 0, season: 'auto', hold: 0, view: 'drzewo', t: 0, paused: false };
const cam = { az: 1.75, el: .14, d: 1.2, taz: 1.75, tel: .14, td: 1.2, look: new V3(0, .15, 0), free: false, z: 1, tz: 1, drag: 0 };
const NEARP = new V3(); let NH = 13;
U.uBee.value.set(0, -500, 0);
/* połowa boku bliskiej mapy cieni rośnie razem z drzewem, skokami, żeby cienie nie drgały */
function nearShadow() { const w = Math.pow(1.35, Math.ceil(Math.log(clamp(cam.d * .62, .5, 17)) / Math.log(1.35))); if (w !== NH) { NH = w; const c = sunNear.shadow.camera; Object.assign(c, { left: -w, right: w, top: w, bottom: -w }); c.updateProjectionMatrix(); sunNear.userData.half = w; sunNear.shadow.normalBias = .0026 * w; sunNear.shadow.bias = -.00045; } NEARP.copy(cam.look).lerp(camera.position, .18); }
/* pora roku z dnia w roku */
const doyOf = (s) => (80 + (s % 1 + 1) % 1 * 365) % 365, HOLD = { wiosna: 143, lato: 200, jesien: 303, zima: 12 };
const DAY = (f) => f * 365, OUT = DAY(PH.burst), AUT = DAY(PH.autumn), FALL = PH.fall.map(DAY);   // pąki, jesień, opadanie — dni roku z danych dębu
function seasons(d) {
  const early = d < OUT - 8, out = d < 60 ? 0 : sst(OUT, OUT + DAY(PH.flush), d) * (d > 350 ? 0 : 1), aut = early ? 1 : sst(AUT, AUT + 31, d), fall = early ? 1 : sst(FALL[0], FALL[1], d), snow = d < 90 ? 1 - sst(48, 74, d) : sst(338, 356, d); U.uLf.value.set(out, early ? 0 : aut, early ? 0 : fall, d < 128 ? .85 - .7 * sst(80, 128, d) : .15 + .85 * sst(FALL[0], FALL[1], d));
  const dry = d < 128 ? 1 - sst(84, 126, d) : sst(262, 325, d), fl = sst(118, 142, d) * (1 - sst(236, 268, d)); U.uGs.value.set(dry, snow, fl, U.uGs.value.w); oak.fall.value = sst(FALL[0], FALL[0] + 8, d) * (1 - sst(FALL[1] - 5, FALL[1] + 4, d)) * .75 * sst(1.2, 9, st.age) * lerp(.10, 1, sst(6, 60, st.age)); snowA.uAmt.value = d < 90 ? 1 - sst(36, 62, d) : sst(334, 348, d); dustAmt.uAmt.value = 6 * (1 - snow) * sst(.8, 3, cam.d);
  const w = snow * .75 + .25 * dry; PU.uTint.value.set(lerp(1, .90, w), lerp(1, .97, w), lerp(1, 1.12, w)); PU.uExp.value = lerp(1.04, .98, snow);
}
const MON = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'], ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; const month = (d) => { let i = 0; while (i < 11 && d >= ML[i]) d -= ML[i++]; return MON[i]; };
const SLOW = .10; // najszybszy cykl pór roku, który da się oglądać: 10 s
function update(dt) {
  st.t += dt; U.uTime.value = st.t; let v = st.film ? .049 * (st.age + 1.5) * (st.age < .35 ? .8 : 1) : st.speed; if (st.film && st.age >= MAXAGE) v = SLOW; st.v = v; const run = st.paused ? 0 : 1; st.age = clamp(st.age + v * dt * run, 0, MAXAGE);
  if (st.season === 'auto') { if (run) { const f = st.age % 1; if (v <= SLOW && st.age < MAXAGE) { const lag = ((f - st.sd) % 1 + 1) % 1; st.sd = lag < .0005 || lag > .9 ? f : st.sd + Math.min(lag, v * dt + dt * .30 * Math.min(1, lag * 4)); } else st.sd += Math.min(v, SLOW) * dt; } } else { const q = (((HOLD[st.season] - 80) / 365 - st.sd) % 1 + 1) % 1; st.sd += Math.min(q, dt * .16); } st.sd %= 1;
  // drzewo idzie z kalendarzem, gdy pory roku nadążają za wiekiem; przy szybszym czasie przyrost i liście rozkładają się na cały rok
  const f = st.age % 1, off = Math.abs(f - st.sd), real = st.season === 'auto' && v <= SLOW && st.age < MAXAGE && Math.min(off, 1 - off) < .03; oak.fast = clamp(oak.fast + (real ? -1 : 1) * dt * 1.2);
  setAge(); seasons(doyOf(st.sd));
}
function setAge() {
  const t = st.age, T = t + T0, F = doyOf(st.sd) / 365, r = trunkR(T), O = oak.U; U.uAge.value = t; O.uT.value = T; O.uF.value = F; O.uFast.value = oak.fast; O.uKf.value = rowOf(T);
  U.uTr.value.set(Math.max(stat('crown', T) / 2 * UM, .05), Math.max(stat('height', T) * UM, .06), r, t); const g = t < 4 ? 3.4 : lerp(3.4, 1.5 + r * 1.9, sst(4, 25, t)); U.uGs.value.w = g; setYear(T, F, st.paused ? 0 : st.v || 0);
  acorn.visible = t < 5; if (t < 5) { acorn.scale.setScalar(1.25 * (1 - sst(2, 5, t))); acorn.position.y = .022 - .02 * sst(.5, 4, t); } bench.visible = t > 46; bench.scale.setScalar(.001 + sst(46, 49, t));
}
function updateCam(dt, snap) {
  const H = U.uTr.value.y, Rc = U.uTr.value.x, a = camera.aspect, tall = a < 1 ? 1.45 : 1; let d, ly, el; const inn = st.view === 'korona' && H > 5, bark = st.view === 'pien';
  if (inn) { d = Math.max(U.uTr.value.z * 4.2, 3.2); ly = H * .46; el = -.9; } else if (bark) { d = Math.max(U.uTr.value.z * 5.5, .9); ly = Math.min(H * .35, 1.5 + U.uTr.value.z * 1.4); el = .10; } else { d = Math.max(H * 1.95, Rc * 2.5, 1.0 + Math.min(H, .7) * 1.3) * tall; ly = H * .50 + .02; el = lerp(.26, .055, sst(.5, 20, H)); }
  if (!cam.free) { if (!st.paused) cam.taz += dt * .045; cam.tel = el; cam.tz = 1; } cam.z += (cam.tz - cam.z) * (snap ? 1 : 1 - Math.exp(-dt * 8)); const k = snap ? 1 : 1 - Math.exp(-dt * (cam.drag ? 12 : 3)), kd = snap ? 1 : 1 - Math.exp(-dt * 2.4); cam.az += (cam.taz - cam.az) * k; cam.el += (cam.tel - cam.el) * k; cam.d += (d * cam.z - cam.d) * (cam.free ? Math.max(kd, 1 - Math.exp(-dt * 7)) : kd); cam.look.lerp(new V3(0, inn && !cam.free ? ly : ly, 0), kd);
  cam.d = Math.min(cam.d, 158); const p = new V3(Math.sin(cam.az) * Math.cos(cam.el), Math.sin(cam.el), Math.cos(cam.az) * Math.cos(cam.el)).multiplyScalar(cam.d).add(cam.look); if (inn && !cam.free) { p.set(Math.sin(cam.az) * d, 1.7 * 1.2, Math.cos(cam.az) * d); cam.look.set(-Math.sin(cam.az) * Rc * .10, H * .60, -Math.cos(cam.az) * Rc * .10); }
  const gy = height(p.x, p.z) + clamp(cam.d * .06, .035, .9); if (p.y < gy) p.y = gy; camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(cam.look); camera.fov = inn && !cam.free ? 72 : 40; camera.near = clamp(cam.d * .03, .012, .5); const f = p.distanceTo(cam.look), tz = U.uTr.value.z; U.uFocus.value = inn ? H * .5 : Math.max(f - (bark ? tz : H < 1 ? .02 : tz), .05); U.uAp.value = inn ? .0006 : lerp(.034, .0042, sst(.8, 24, cam.d)); PU.uMB.value = 0;
}
/* ---------- opisy ---------- */
const TXT = [[.10, 'Żołądź', 'Leży w wilgotnej ziemi i pęcznieje', 'Acorn', 'Lies in damp soil and swells'], [.22, 'Kiełkuje', 'Najpierw w dół schodzi korzeń, potem w górę rusza pęd', 'Germination', 'First the root goes down, then the shoot goes up'], [1, 'Siewka', 'Pierwsze liście mają już prawdziwy, klapowany kształt', 'Seedling', 'The first leaves already have the real, lobed shape'], [5, 'Kilkuletni dąbek', 'Więcej rośnie pod ziemią niż nad nią', 'Young oak', 'More grows below the ground than above it'], [16, 'Młode drzewo', 'Korona goni za światłem, dolne gałęzie usychają', 'Young tree', 'The crown chases the light, the lower branches die off'], [45, 'Dąb w sile wzrostu', 'Najszybszy przyrost na wysokość', 'Oak in full growth', 'The fastest growth in height'], [1e9, 'Dąb owocujący', 'Na otwartej łące rodzi już żołędzie', 'Fruiting oak', 'In an open meadow it already bears acorns']];
const plural = (n) => n === 1 ? 'rok' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'lata' : 'lat';
const nf = (x, k) => (EN ? x.toFixed(k) : x.toFixed(k).replace('.', ',')), int = (x) => Math.round(x).toLocaleString(EN ? 'en' : 'pl'); const years = (n) => (EN ? (n === 1 ? 'year' : 'years') : plural(n)); const ageT = (t) => { if (t < 1) { const m = Math.floor(t * 12); return m === 0 ? `${Math.floor(t * 365)} ${L('dni', 'days')}` : `${m} ${L('mies.', 'months')}`; } const y = Math.floor(t + 1e-6); return `${y} ${years(y)}`; };
const len = (m) => m < 1 ? `${nf(m * 100, m < .1 ? 1 : 0)} cm` : `${nf(m, 1)} m`;
const speedT = (v) => { const d = v * 365, s = L('na sekundę', 'a second'), z = (x) => x.replace(/[,.]0$/, ''); if (d < 6) return `${z(nf(d, d < 3 ? 1 : 0))} ${d < 1.05 ? L('dzień', 'day') : L('dni', 'days')} ${s}`; if (d < 26) return `${z(nf(d / 7, 1))} ${L('tyg.', 'weeks')} ${s}`; if (v < .92) return `${z(nf(v * 12, v < .3 ? 1 : 0))} ${L('mies.', 'months')} ${s}`; const y = v < 10 ? z(nf(v, 1)) : String(Math.round(v)); return `${y} ${/[,.]/.test(y) ? L('roku', 'years') : years(+y)} ${s}`; };
const V0 = 1 / 365, V1 = 60, s2v = (s) => V0 * Math.pow(V1 / V0, s), v2s = (v) => clamp(Math.log(v / V0) / Math.log(V1 / V0));
let uiT = 0; const set = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function hud() {
  const t = st.age, T = t + T0, d = doyOf(st.sd), q = TXT.find((x) => t < x[0]), up = T - PH.burst > .01, S = (k) => stat(k, T);
  set('age', t >= MAXAGE ? `${MAXAGE} ${years(MAXAGE)}` : ageT(t)); set('stage', q[EN ? 3 : 1]); set('desc', q[EN ? 4 : 2] + '.');
  set('hgt', up ? len(S('height')) : L('pod ziemią', 'underground')); set('cir', S('dbh') > .002 ? len(S('dbh') * Math.PI) : '–'); set('dbh', S('dbh') > .002 ? `${nf(S('dbh') * 100, 0)} cm` : '–'); set('crn', up && S('crown') > .01 ? len(S('crown')) : '–'); set('lvs', up ? int(S('leaves')) : '0'); set('shs', up ? int(S('nodes')) : '0');
  set('mon', month(d)); set('note', st.season !== 'auto' ? L('Pora roku jest zatrzymana.', 'The season is held.') : st.v > SLOW && t < MAXAGE ? L('Pory roku są pokazane wolniej niż wiek.', 'The seasons are shown slower than the age.') : '');
  if (!drag.age) $('time').value = ageW(t) / WMAX * 1000; if (!drag.speed) $('speed').value = v2s(st.v) * 1000; set('sv', st.paused ? L('czas stoi', 'time stands still') : speedT(st.v)); $('time').setAttribute('aria-valuetext', ageT(t)); $('speed').setAttribute('aria-valuetext', speedT(st.v));
}
const drag = {}; function ui() { $('film').classList.toggle('on', st.film); $('film').setAttribute('aria-pressed', st.film); $('pau').textContent = st.paused ? L('▶ Wznów', '▶ Resume') : L('⏸ Pauza', '⏸ Pause'); $('sea').value = st.season; $('viewSel').value = st.view; hud(); }
/* ---------- dźwięk: szum liści zależny od wielkości korony, ptaki wiosną i latem ---------- */
let snd = null; function sound(on) { if (on && !snd) { const a = new AudioContext(), out = a.createGain(); out.gain.value = 0; out.connect(a.destination); const nb = a.createBuffer(1, a.sampleRate * 4, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const L = (type, f, q) => { const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random() * 3); return g; }; snd = { a, out, w: L('lowpass', 420, .4), l: L('bandpass', 3400, .5), next: 0 }; } if (snd) { snd.on = on; snd.a.resume(); snd.out.gain.linearRampToValueAtTime(on ? .9 : 0, snd.a.currentTime + .4); } }
function sndTick() { if (!snd || !snd.on) return; const t = snd.a.currentTime, g = .55 + .45 * Math.sin(st.t * .5) * Math.sin(st.t * .23 + 1), lf = U.uLf.value.x * (1 - U.uLf.value.z), k = sst(1, 40, U.uTr.value.y); snd.w.gain.setTargetAtTime(.10 + .10 * g, t, .4); snd.l.gain.setTargetAtTime(.075 * g * g * lf * k, t, .3); if (t > snd.next && U.uGs.value.z > .5) { snd.next = t + 1.2 + Math.random() * 4; const p = snd.a.createStereoPanner ? snd.a.createStereoPanner() : null, n = 2 + Math.floor(Math.random() * 5), f0 = 2400 + Math.random() * 2200; for (let i = 0; i < n; i++) { const o = snd.a.createOscillator(), e = snd.a.createGain(), s = t + .05 + i * .13; o.frequency.setValueAtTime(f0 * (1 + Math.random() * .25), s); o.frequency.exponentialRampToValueAtTime(f0 * (.75 + Math.random() * .5), s + .09); e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(.035, s + .015); e.gain.linearRampToValueAtTime(0, s + .10); o.connect(e); if (p) { p.pan.value = Math.random() * 1.6 - .8; e.connect(p).connect(snd.out); } else e.connect(snd.out); o.start(s); o.stop(s + .12); } } }
/* jakość */
function setShadowRes(l, n) { n = Math.min(n, renderer.capabilities.maxTextureSize); if (l.shadow.mapSize.x === n) return; l.shadow.map?.dispose(); l.shadow.map = null; l.shadow.mapSize.set(n, n); if (l === sun) U.uSM.value = null; }
const pxN = () => (canvas.clientWidth || innerWidth) * (canvas.clientHeight || innerHeight) * Q.dpr * Q.dpr, cap = (k) => Math.min(k, Math.sqrt(MAXPX / pxN())), AD = { avg: 17, n: 0, good: 0, up: -1e9, next: 0, cool: 20000, reset() { this.avg = 17; this.n = 0; this.good = 0; } };
function applyQ() { const g = [.35, .7, 1][Q.level]; for (const m of [grassNear, grassFar]) m.geometry.instanceCount = Math.floor(m.userData.max * g); oak.thin.value = [.5, .25, 0][Q.level]; oak.litter.geometry.instanceCount = Math.floor(9000 * g); resize(); setHistOK(false); }
function setQuality(m, fresh = true) { Q.mode = m; Q.dpr = Math.min(window.devicePixelRatio || 1, 2); const u = m === 'ultra'; Q.refl = u ? 1 : m === 'high' ? .75 : .5; Q.dof = u ? .75 : .5; if (m === 'auto') Q.scale = fresh ? Math.min(1, Math.sqrt(2.8e6 / pxN())) : Math.min(Q.scale, cap(1)); else Q.scale = cap(u ? 1.5 : 1); if (fresh || m !== 'auto') Q.level = 2; setShadowRes(sun, u ? 6144 : 4096); setShadowRes(sunNear, u ? 4096 : 2048); AD.reset(); if (fresh) AD.cool = 20000; applyQ(); }
function adapt(ms, n) { if (window.__fixed || Q.mode !== 'auto' || ms > 1500) return; AD.avg += (Math.min(ms, AD.avg * 3) - AD.avg) * .06; if (++AD.n < (AD.avg > 60 ? 24 : 70)) return; if (AD.avg > 25) { AD.good = 0; if (Q.scale <= .5 && Q.level === 0) return; if (n - AD.up < 9000) { AD.next = n + AD.cool; AD.cool = Math.min(AD.cool * 2, 3e5); } if (Q.scale > .5) Q.scale = Math.max(.5, Q.scale * (AD.avg > 45 ? .72 : .87)); if (Q.scale < .72 && Q.level > 0) Q.level--; AD.reset(); applyQ(); return; } AD.good = AD.avg < 19.5 ? AD.good + ms : 0; const top = cap(1); if (AD.good < 3500 || n < AD.next || (Q.scale >= top - .005 && Q.level === 2)) return; if (Q.level < 2 && Q.scale >= .7) Q.level++; else Q.scale = Math.min(top, Q.scale * 1.15); AD.up = n; AD.reset(); applyQ(); }
let lastT = 0, ready = false;
const perf = window.LabPerf;
function loop(n) { requestAnimationFrame(loop); const ms = n - lastT; lastT = n; if (!ready || document.hidden) return; adapt(ms, n); const dt = Math.min(ms / 1000, .05); perf?.begin(renderer); update(dt); updateCam(dt); draw(false); perf?.end(renderer); if ((uiT += dt) > .08) { uiT = 0; hud(); sndTick(); } }
const prog = (k, s) => (window.LabLoad ? window.LabLoad.step(s, k) : new Promise((r) => setTimeout(r, 20)));
function speedTo(v) { st.speed = clamp(v, V0, V1); st.film = false; st.paused = false; ui(); }
function wire() {
  const T = $('time'), S = $('speed'); T.oninput = () => { drag.age = 1; st.age = wAge(T.value / 1000 * WMAX); st.film = false; if (st.age >= MAXAGE) st.age = MAXAGE; hud(); }; S.oninput = () => { drag.speed = 1; speedTo(s2v(S.value / 1000)); }; for (const [e, k] of [[T, 'age'], [S, 'speed']]) for (const n of ['change', 'pointerup', 'pointercancel']) e.addEventListener(n, () => { drag[k] = 0; e.blur(); ui(); });
  $('slower').onclick = () => speedTo(st.v / 2.5); $('faster').onclick = () => speedTo(st.v * 2.5); $('film').onclick = () => { st.film = true; st.paused = false; if (st.age >= MAXAGE) { st.age = 0; st.sd = 0; } ui(); }; $('pau').onclick = () => { st.paused = !st.paused; ui(); }; $('zero').onclick = () => { st.age = 0; st.sd = 0; st.paused = false; ui(); };
  $('sea').onchange = (e) => { st.season = e.target.value; e.target.blur(); ui(); }; $('viewSel').onchange = (e) => { st.view = e.target.value; cam.free = false; e.target.blur(); ui(); };
  $('snd').onclick = () => { const on = !(snd && snd.on); try { sound(on); $('snd').textContent = on ? L('Wycisz', 'Mute') : L('Dźwięk', 'Sound'); } catch (e) { $('snd').textContent = L('Brak dźwięku', 'No sound'); } }; $('q').onchange = (e) => { setQuality(e.target.value); try { localStorage.setItem('tornado.oak.quality', Q.mode); } catch (_) {} e.target.blur(); }; $('full').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => {}); }; for (const b of document.querySelectorAll('button')) b.addEventListener('click', () => b.blur());
  const pt = new Map(); let pd = 0; const take = () => { if (!cam.free) { cam.free = true; cam.taz = cam.az; if (st.view === 'korona') cam.tel = cam.el = -.35; } }; canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); }); canvas.addEventListener('pointermove', (e) => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); take(); cam.drag = 1; if (pt.size === 1) { cam.taz -= dx * .006; cam.tel = clamp(cam.tel + dy * .0045, -.5, 1.45); } else { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) cam.tz = clamp(cam.tz * pd / d, .12, 3); pd = d; } }); const up = (e) => { pt.delete(e.pointerId); pd = 0; if (!pt.size) cam.drag = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', (e) => { e.preventDefault(); take(); cam.tz = clamp(cam.tz * Math.exp(e.deltaY * .0011), .12, 3); }, { passive: false });
  addEventListener('keydown', (e) => { if (/SELECT|BUTTON|INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Space') { e.preventDefault(); $('pau').click(); } if (e.code === 'ArrowRight') $('faster').click(); if (e.code === 'ArrowLeft') $('slower').click(); if (e.code === 'KeyF') $('full').click(); }); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => setQuality(Q.mode, false), 120); });
}
async function boot() {
  try {
    await prog(.04, L('Chmury', 'Clouds')); bakeClouds(); bakeEnv(); await prog(.08, L('Wzrost drzewa', 'The tree grows'));
    await growOak((m) => prog(.08 + .72 * Math.pow(m.year / m.years, 2.2), L(`Wzrost drzewa: rok ${m.year} z ${m.years - 1}, ${int(m.nodes)} odcinków pędów`, `The tree grows: year ${m.year} of ${m.years - 1}, ${int(m.nodes)} shoot segments`)));
    props(); let q = 'auto'; try { q = localStorage.getItem('tornado.oak.quality') || q; } catch (e) {} if (!['auto', 'high', 'ultra'].includes(q)) q = 'auto'; $('q').value = q; setQuality(q); update(0); updateCam(0, true); await settle(st.age + T0, doyOf(st.sd) / 365, 0);
    await prog(.86, L('Łąka', 'The meadow')); if (!window.__fixed) { await renderer.compileAsync(scene, camera); await prog(.95, L('Pierwsza klatka', 'The first frame')); draw(false); draw(false); }
    wire(); ready = true; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { st.film = false; st.speed = .25; } ui(); perf?.modelRows([[L('Odcinki pędów (z martwymi)', 'Shoot segments (dead too)'), int(oak.N)], [L('Wierzchołki kory', 'Bark vertices'), int(oak.wood.geometry.attributes.position.count)]]); window.LabLoad?.done(); window.OakApi = API; if (!window.__fixed) requestAnimationFrame((n) => { lastT = n; requestAnimationFrame(loop); });
  } catch (e) { console.error(e); prog(0, L('Nie udało się uruchomić: ', 'Could not start: ') + e.message); }
}
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; try { localStorage.setItem('tornado.oak.quality', 'auto'); } catch (_) {} $('note').textContent = L('Karta graficzna przerwała rysowanie. Odśwież stronę: wrócę do jakości Auto.', 'The graphics card stopped drawing. Reload the page: it will go back to Auto quality.'); });

/* ---------- OakApi — dla AI: argumenty sprawdzane przed zmianą stanu ---------- */
const VIEWS = ['drzewo', 'korona', 'pien'], bad = (fn, m) => { throw new Error(`OakApi.${fn}: ${m}`); };
const API = {
  // at(lata, pora?) — wiek 0…70 i zatrzymana pora roku ('wiosna' | 'lato' | 'jesien' | 'zima'), bez niej pora z wieku; czeka na drzewo
  async at(age, season) {
    if (typeof age !== 'number' || !Number.isFinite(age) || age < 0 || age > MAXAGE) bad('at', `age — a number 0…${MAXAGE} (got ${JSON.stringify(age)})`);
    if (season !== undefined && (typeof season !== 'string' || !Object.hasOwn(HOLD, season))) bad('at', `season — ${Object.keys(HOLD).join(', ')}`);
    Object.assign(st, { age, film: false, paused: true, speed: .08, season: season || 'auto', sd: season ? (((HOLD[season] - 80) / 365) % 1 + 1) % 1 : age % 1 }); oak.fast = season ? 1 : 0; update(0); await settle(age + T0, doyOf(st.sd) / 365, 0); update(0); ui(); return this.state();
  },
  view(name) { if (!VIEWS.includes(name)) bad('view', VIEWS.join(', ')); st.view = name; cam.free = false; updateCam(0, true); updateCam(0, true); ui(); return name; },
  film(on = true) { if (typeof on !== 'boolean') bad('film', 'true or false'); st.film = on; st.paused = false; ui(); return on; },
  state() { const T = st.age + T0, o = { age: st.age, season: st.season, month: month(doyOf(st.sd)), view: st.view }; for (const k of ['height', 'dbh', 'crown', 'leaves', 'nodes']) o[k] = stat(k, T); return o; },
  stats: () => oak.stats.map((s, year) => ({ year, ...s })),
  frame() { updateCam(0, true); draw(false); draw(false); return canvas.toDataURL('image/png'); },
};
window.__d = { st, cam, oak, U, PU, Q, camera, renderer, update, updateCam, draw, setQuality, settle };
boot();

export { NEARP, cam, nearShadow };
