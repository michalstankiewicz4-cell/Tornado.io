// Laboratorium kamery filmowej: wiejska droga, Polonez jadący równo, trąba na horyzoncie — i kamera jak na planie
// filmowym. Obiektyw (sensor, ogniskowa w mm, przysłona, ostrość) i migawka (kl./s, kąt) z prawdziwej optyki
// (js/render/film/lens.js), klatka z podklatek — rozmycie ruchu i głębia ostrości (js/render/film/shoot.js), ujęcia
// ze statywu, wózka, kranu, drona, z ręki, z auta obok, z maski i z oczu kierowcy (js/render/film/rigs.js). Zapis
// filmu do MP4 klatka po klatce w stałym kroku czasu (js/render/film/record.js), dźwięk offline (js/render/film/sound.js).
// Dla AI: FilmCameraApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, WEATHER } from '../../core/stage.js';
import { groundDisc } from '../../world/ground.js';
import { loadState, pick } from '../shared/saved.js';
import { buildStreet, PROFILES } from '../../models/streets/streetkit.js';
import { growPlant, plantMaterials, windUniforms } from '../../models/plants/plantkit.js';
import { build as buildPolonez, info as POLONEZ } from '../../models/road/cars/polonez.js';
import { createTornado } from '../../envs/sky/tornado.js';
import { SENSORS, ASPECTS, PRIMES, STOPS, fov, frameOnSensor, depthOfField, hyperfocal, apertureDiameter, exposureTime, shutterText } from '../../render/film/lens.js';
import { createShoot } from '../../render/film/shoot.js';
import { RIGS, RIG_IDS, rigDefaults, lookPose } from '../../render/film/rigs.js';
import { recordMovie, canRecord, frameSize, RESOLUTIONS, BITRATES } from '../../render/film/record.js';
import { renderSoundtrack } from '../../render/film/sound.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.filmcamera.v1';
const FPS = [24, 25, 30, 48, 60];

const DEFAULTS = {
  rig: 'tracking', sensor: 's35', aspect: '2.39', focal: 35, stop: 2.8, af: true, focus: 12, fps: 24, angle: 180, samples: 8, res: 0.75, refine: true, guides: true,
  speed: 60, paint: 0, lights: true, tornado: 0.6, weather: 'overcast', sunEl: 18, sunAz: 230, rigs: {},
  recFrom: 0, recLen: 8, recW: 1920, recRate: 16, recSamples: 16, recAudio: true,
};
const CHOICES = {
  rig: RIG_IDS, sensor: Object.keys(SENSORS), aspect: Object.keys(ASPECTS), weather: Object.keys(WEATHER),
  focal: (v) => v >= 8 && v <= 600, stop: (v) => v >= 0.95 && v <= 32, focus: (v) => v >= 0.3 && v <= 1000, fps: (v) => FPS.includes(v), angle: (v) => v >= 0 && v <= 360,
  samples: (v) => Number.isInteger(v) && v >= 1 && v <= 64, res: (v) => v >= 0.25 && v <= 1, speed: (v) => v >= 0 && v <= 160, paint: (v) => Number.isInteger(v) && v >= 0 && v < POLONEZ.paints.length,
  tornado: (v) => v >= 0 && v <= 1, recFrom: (v) => v >= 0 && v <= 3600, recLen: (v) => v >= 0.5 && v <= 600, recW: (v) => Object.hasOwn(RESOLUTIONS, String(v)),
  recRate: (v) => Object.hasOwn(BITRATES, String(v)), recSamples: (v) => Number.isInteger(v) && v >= 1 && v <= 256, recAudio: (v) => typeof v === 'boolean', sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360, rigs: (v) => !!v && typeof v === 'object' && !Array.isArray(v),
};
const S = loadState(KEY, DEFAULTS, CHOICES);
// parametry każdego ujęcia: zapisane, ale tylko znane klucze w zakresie
for (const id of RIG_IDS) {
  const d = rigDefaults(id), saved = (S.rigs && Object.hasOwn(S.rigs, id) && S.rigs[id]) || {};
  for (const [k, , lo, hi] of RIGS[id].params) if (!(Number.isFinite(saved[k]) && saved[k] >= lo && saved[k] <= hi)) saved[k] = d[k];
  S.rigs[id] = Object.fromEntries(Object.keys(d).map((k) => [k, saved[k]]));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };

/* ---------------- świat ---------------- */
if (window.LabLoad) window.LabLoad.step('Scena', 0.1);
const stage = createStage($('view'), { far: 4000 });
const { scene, camera, renderer } = stage;
renderer.shadowMap.autoUpdate = false;   // mapa cienia liczona raz na klatkę (pierwsza podklatka), nie w każdej
scene.add(groundDisc(1200, 3));
const LANE = -PROFILES.village.laneW / 2;   // prawy pas przy jeździe w +Z (+X to lewa strona auta)
scene.add(buildStreet([[0, -900], [0, 900]], PROFILES.village).group);

// drzewa przy drodze: kilka odmian (brzoza, dąb, sosna), każda jako instancje — wiatr z czasu klatki
const wind = windUniforms(); wind.uWind.value = 0.7;
{
  const rnd = (() => { let s = 7; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
  const kinds = [['birch', 2], ['oak', 2], ['pine', 2]], spots = [];
  for (let i = 0; i < 90; i++) { const sd = rnd() < 0.5 ? -1 : 1; spots.push([sd * (14 + rnd() * 140 * rnd()), -500 + rnd() * 1000, rnd() * 6.283, 0.8 + rnd() * 0.45]); }
  let n = 0;
  for (const [sp, vars] of kinds) {
    const mats = plantMaterials(sp, wind);
    for (let v = 0; v < vars; v++) {
      const g = growPlant(sp, { seed: 31 + v * 17 + sp.length, size: 1, detail: 0.8 }), mine = spots.filter((_, i) => i % (kinds.length * vars) === n); n++;
      const M4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      for (const [geo, mat, depth] of [[g.bark, mats.bark, mats.barkDepth], [g.leaf, mats.leaf, mats.leafDepth]]) {
        if (!geo) continue;
        const im = new THREE.InstancedMesh(geo, mat, mine.length); im.castShadow = true; im.receiveShadow = true; im.customDepthMaterial = depth;
        mine.forEach(([x, z, a, s], i) => im.setMatrixAt(i, M4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(s, s, s))));
        im.computeBoundingSphere(); scene.add(im);
      }
    }
  }
}
if (window.LabLoad) window.LabLoad.step('Polonez', 0.5);
let car = buildPolonez({ paint: POLONEZ.paints[S.paint][1] }); scene.add(car.group);
const EYE = new THREE.Vector3(POLONEZ.seat.x, 1.19, -0.2);   // oczy kierowcy w układzie nadwozia (siedzisko 0,62 m + tułów i głowa)
const tornado = createTornado(scene);
const TWIST = [-520, 760];   // trąba na polach z przodu po lewej, ok. 900 m od drogi

/* ---------------- czas, auto, ujęcie ---------------- */
const LOOP = 420, Z0 = -70;   // auto jeździ w kółko po odcinku 420 m; na starcie 70 m przed środkiem
let t = 0, playing = true, lastCarT = 0, dirty = true;
const v = () => S.speed / 3.6;
const carZ = (tt) => { const d = Z0 + 210 + v() * tt; return ((d % LOOP) + LOOP) % LOOP - 210; };
const subj = { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1) };
const subject = (tt) => { subj.position.set(LANE, 0.72, carZ(tt)); return subj; };
// świat w chwili tt: auto na drodze, koła obrócone o przejechaną drogę, zawieszenie, wiatr w drzewach
function setWorld(tt) {
  car.group.position.set(LANE, 0, carZ(tt));
  car.update(tt, Math.max(0, Math.min(0.05, tt - lastCarT)), { speed: v(), contact: () => 0, lights: S.lights });
  lastCarT = tt;
  for (const w of car.wheels) w.spin.rotation.x = (Z0 + v() * tt) / w.R;
  car.group.updateMatrixWorld(true);
  wind.uTime.value = tt;
}
const orbit = { yaw: 2.4, pitch: 0.18, dist: 9 };
const ctx = { subject, get body() { return car.body; }, eye: EYE };
function pose(tt) {
  setWorld(tt);
  if (S.rig === 'free') {
    const s = subject(tt), c = Math.cos(orbit.pitch);
    return lookPose(new THREE.Vector3(s.position.x + Math.sin(orbit.yaw) * c * orbit.dist, s.position.y + Math.sin(orbit.pitch) * orbit.dist + 0.3, s.position.z + Math.cos(orbit.yaw) * c * orbit.dist), s.position);
  }
  return RIGS[S.rig].pose(tt, ctx, S.rigs[S.rig]);
}

/* ---------------- obiektyw i kadr ---------------- */
// kadr filmu w widoku (pasy u góry i u dołu albo po bokach) i połowa kąta widzenia całego widoku na 1 m
function frame() {
  const vs = stage.size(), a = ASPECTS[S.aspect].a, va = vs.w / vs.h;
  const fw = va > a ? vs.h * a : vs.w, fh = va > a ? vs.h : vs.w / a;
  const sen = frameOnSensor(SENSORS[S.sensor], a), tanWf = sen.w / 2 / S.focal, tanHf = tanWf / a;
  return { vs, a, fw, fh, sen, tanW: tanWf * vs.w / fw, tanH: tanHf * vs.h / fh, hfov: fov(S.focal, sen.w), vfov: fov(S.focal, sen.h) };
}
function focusDistance(p) {
  if (!S.af) return S.focus;
  const R = RIGS[S.rig]; if (R.focusAt) return Math.max(0.3, R.focusAt(t, ctx, S.rigs[S.rig], p));
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(p.quaternion);
  return Math.max(0.3, subject(t).position.clone().sub(p.position).dot(f));
}
const shoot = createShoot(renderer);
const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const NEAR = 0.05, FAR = 4000;
let lastFocus = S.focus;

// out: { w, h, samples } — klatka do nagrania: dokładnie kadr filmu (bez pasów), w rozmiarze pliku
function renderFrame(add = false, out = null) {
  let F;
  if (out) { const sen = frameOnSensor(SENSORS[S.sensor], ASPECTS[S.aspect].a), tanW = sen.w / 2 / S.focal; F = { vs: { w: out.w, h: out.h }, tanW, tanH: tanW * out.h / out.w }; } else F = frame();
  const p = pose(t), focus = focusDistance(p); lastFocus = focus;
  // kamera sceny (słońce na ekranie, cień, kopuła nieba) w pozycji klatki
  camera.position.copy(p.position); camera.quaternion.copy(p.quaternion); camera.updateMatrixWorld(true);
  camera.projectionMatrix.makePerspective(-F.tanW * NEAR, F.tanW * NEAR, F.tanH * NEAR, -F.tanH * NEAR, NEAR, FAR); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  stage.prepare(camera);
  stage.follow(subject(t).position, 70);
  if (out) shoot.resize(out.w, out.h); else { const pr = renderer.getPixelRatio(); shoot.resize(F.vs.w * pr * S.res, F.vs.h * pr * S.res); }
  if (window.LabPerf) window.LabPerf.begin(renderer);
  const n = shoot.render(scene, {
    t, exposure: exposureTime(S.angle, S.fps), samples: out ? out.samples : S.samples, add, maxAdd: 256,
    aperture: apertureDiameter(S.focal, S.stop), focus, tanW: F.tanW, tanH: F.tanH, near: NEAR, far: FAR,
    pose, onSub: (c, first) => { stage.sky.position.copy(c.position); if (first) renderer.shadowMap.needsUpdate = true; },   // cień raz na klatkę
  });
  setWorld(t);
  stage.look.render(shoot.show, qCam);
  if (window.LabPerf) window.LabPerf.end(renderer);
  if (!out) hud(F, focus);
  return n;
}

/* ---------------- nakładka: pasy kadru, linie trójpodziału, dane kamery ---------------- */
const ui = el('div', { id: 'filmUI' });
const bars = [0, 1, 2, 3].map(() => el('div', { className: 'fcBar' }));
const box = el('div', { className: 'fcFrame' }, ...[0, 1, 2, 3].map((i) => el('i', { className: 'fcLine l' + i })));
const tag = el('div', { className: 'fcTag' }), recTag = el('div', { className: 'fcRec' });
ui.append(...bars, box); box.append(tag, recTag); $('view').append(ui);
const fmtM = (m) => (m === Infinity ? '∞' : m >= 100 ? `${Math.round(m)} m` : `${m.toFixed(m < 10 ? 2 : 1)} m`);
function hud(F, focus) {
  const x0 = (F.vs.w - F.fw) / 2, y0 = (F.vs.h - F.fh) / 2;
  const R = [[0, 0, F.vs.w, y0], [0, y0 + F.fh, F.vs.w, F.vs.h - y0 - F.fh], [0, y0, x0, F.fh], [x0 + F.fw, y0, F.vs.w - x0 - F.fw, F.fh]];
  bars.forEach((b, i) => { const [x, y, w, h] = R[i]; Object.assign(b.style, { insetInlineStart: x + 'px', insetBlockStart: y + 'px', inlineSize: Math.max(0, w) + 'px', blockSize: Math.max(0, h) + 'px' }); });
  Object.assign(box.style, { insetInlineStart: x0 + 'px', insetBlockStart: y0 + 'px', inlineSize: F.fw + 'px', blockSize: F.fh + 'px' });
  box.classList.toggle('guides', S.guides);
  const c = SENSORS[S.sensor].coc, d = depthOfField(S.focal, S.stop, c, focus);
  tag.textContent = `${RIGS[S.rig].label} · ${S.focal} mm · f/${S.stop} · ostrość ${fmtM(focus)} · ${S.fps} kl./s ${S.angle}° (${shutterText(exposureTime(S.angle, S.fps))})`;
  recTag.textContent = `${playing ? '▶' : '❚❚'} ${tc(t)}`;
  if (S.af) { $('focus').value = toSlider('focus', focus); $('focusV').textContent = fmtM(focus); }
  $('dof').textContent = `${fmtM(d.near)} – ${fmtM(d.far)}`;
  $('hyper').textContent = fmtM(hyperfocal(S.focal, S.stop, c));
  $('fovTxt').textContent = `${(F.hfov * 180 / Math.PI).toFixed(1)}° × ${(F.vfov * 180 / Math.PI).toFixed(1)}°`;
  $('status').textContent = `${shoot.count} podkl. · ${Math.round(S.res * 100)} % · ${ASPECTS[S.aspect].label.split(' (')[0]}`;
}
// kod czasowy jak na kamerze: godziny:minuty:sekundy:klatki
const tc = (s) => { const f = Math.floor(s * S.fps + 1e-6), fr = f % S.fps, sec = Math.floor(f / S.fps); return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60, fr].map((x) => String(x).padStart(2, '0')).join(':'); };

/* ---------------- okna ---------------- */
const opt = (sel, entries) => sel.replaceChildren(...entries.map(([k, l]) => el('option', { value: k, textContent: l })));
opt($('rig'), RIG_IDS.map((k) => [k, RIGS[k].label]));
opt($('sensor'), Object.entries(SENSORS).map(([k, s]) => [k, `${s.label} (${s.w} × ${s.h} mm)`]));
opt($('aspect'), Object.entries(ASPECTS).map(([k, s]) => [k, s.label]));
opt($('rate'), FPS.map((f) => [String(f), `${f} kl./s`]));
opt($('weather'), Object.entries(WEATHER).map(([k, w]) => [k, w.label || k]));
opt($('paint'), POLONEZ.paints.map(([n], i) => [String(i), n]));
$('primes').replaceChildren(...PRIMES.map((mm) => { const b = el('button', { type: 'button', textContent: mm + ' mm' }); b.onclick = () => { S.focal = mm; changed(); }; return b; }));
$('stopBtns').replaceChildren(...STOPS.map((n) => { const b = el('button', { type: 'button', textContent: 'f/' + n }); b.onclick = () => { S.stop = n; changed(); }; return b; }));
// suwaki: [id, klucz, zapis]; ogniskowa i ostrość na skali logarytmicznej
const LOGS = { focal: [8, 600], focus: [0.3, 1000] };
const toSlider = (k, val) => (LOGS[k] ? Math.log(val / LOGS[k][0]) / Math.log(LOGS[k][1] / LOGS[k][0]) * 1000 : val);
const fromSlider = (k, x) => (LOGS[k] ? +(LOGS[k][0] * Math.pow(LOGS[k][1] / LOGS[k][0], x / 1000)).toFixed(k === 'focal' ? 0 : 2) : x);
const SL = { focal: (x) => `${x} mm`, stop: (x) => `f/${x}`, focus: (x) => fmtM(x), angle: (x) => `${x}°`, samples: (x) => String(x), res: (x) => `${Math.round(x * 100)} %`, speed: (x) => `${x} km/h`, tornado: (x) => (x > 0 ? `${Math.round(x * 100)} %` : 'brak'), sunEl: (x) => `${x}°`, sunAz: (x) => `${x}°` };
function changed(rebuildRig = false) { dirty = true; save(); show(rebuildRig); if (typeof recInfo === 'function') recInfo(); }
for (const k of Object.keys(SL)) {
  const inp = $(k); if (!inp) continue;
  inp.oninput = () => { S[k] = fromSlider(k, +inp.value); if (k === 'focus') S.af = false; if (k === 'sunEl' || k === 'sunAz') sky(); if (k === 'tornado') setTornado(); changed(); };
}
for (const k of ['rig', 'sensor', 'aspect', 'weather']) $(k).onchange = () => { S[k] = $(k).value; if (k === 'weather') sky(); changed(k === 'rig'); };
$('rate').onchange = () => { S.fps = +$('rate').value; changed(); };
$('paint').onchange = () => { S.paint = +$('paint').value; car.setPaint(POLONEZ.paints[S.paint][1]); changed(); };
for (const k of ['af', 'refine', 'guides', 'lights']) $(k).onchange = () => { S[k] = $(k).checked; changed(); };
function rigParams() {
  const R = RIGS[S.rig], P = S.rigs[S.rig];
  $('rigNote').textContent = R.note;
  $('rigParams').replaceChildren(...R.params.map(([k, label, lo, hi, step, , unit]) => {
    if (lo === 0 && hi === 1 && step === 1) {   // przełącznik
      const c = el('input', { type: 'checkbox', checked: !!P[k] }); c.onchange = () => { P[k] = c.checked ? 1 : 0; changed(); };
      return el('label', { className: 'chk' }, c, document.createTextNode(' ' + label));
    }
    const o = el('output', { textContent: `${P[k]} ${unit}` }), r = el('input', { type: 'range', min: lo, max: hi, step, value: P[k] });
    r.oninput = () => { P[k] = +r.value; o.textContent = `${P[k]} ${unit}`; changed(); };
    return el('div', { className: 'row' }, el('span', { textContent: label }), r, o);
  }));
}
function show(rebuildRig = true) {
  for (const k of ['rig', 'sensor', 'aspect', 'weather']) $(k).value = S[k];
  $('rate').value = String(S.fps); $('paint').value = String(S.paint);
  for (const k of ['af', 'refine', 'guides', 'lights']) $(k).checked = S[k];
  for (const [k, f] of Object.entries(SL)) { const inp = $(k); if (!inp) continue; inp.value = toSlider(k, k === 'focus' ? (S.af ? lastFocus : S.focus) : S[k]); $(k + 'V').textContent = f(k === 'focus' && S.af ? +lastFocus.toFixed(2) : S[k]); }
  $('play').textContent = playing ? 'Pauza' : 'Graj';
  if (rebuildRig) rigParams();
}
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); }
function setTornado() { tornado.set(S.tornado > 0 ? { strength: S.tornado, kind: 'land' } : null); }
$('play').onclick = () => { playing = !playing; dirty = true; show(false); };
$('restart').onclick = () => { t = 0; lastCarT = 0; dirty = true; };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); $('play').onclick(); }
});

/* ---------------- wolna kamera: przeciąganie i kółko ---------------- */
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', (e) => { if (S.rig !== 'free') return; drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; orbit.yaw -= (e.clientX - drag.x) * 0.005; orbit.pitch = Math.max(-0.05, Math.min(1.45, orbit.pitch + (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; dirty = true; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { if (S.rig !== 'free') return; e.preventDefault(); orbit.dist = Math.min(200, Math.max(2.5, orbit.dist * Math.exp(e.deltaY * 0.0011))); dirty = true; }, { passive: false });
addEventListener('resize', () => { dirty = true; });

/* ---------------- nagranie do MP4 ---------------- */
// silnik Poloneza: obroty z prędkości przez skrzynię (przełożenia przybliżone, 4 biegi) i przekładnię główną;
// bieg najwyższy, przy którym obroty nie spadają poniżej 1600/min
const GEARS = [3.75, 2.2, 1.4, 1.0], FINAL = 4.1;
function engineAt(speed) {
  if (speed < 0.5) return { rpm: POLONEZ.sounds.engine.idle, load: 0.1, cylinders: POLONEZ.sounds.engine.cylinders };
  const wheelRps = speed / (2 * Math.PI * 0.288);
  let rpm = 0; for (const g of GEARS) { rpm = wheelRps * 60 * g * FINAL; if (g === GEARS[GEARS.length - 1] || wheelRps * 60 * GEARS[GEARS.indexOf(g) + 1] * FINAL < 1600) break; }
  return { rpm: Math.min(POLONEZ.sounds.engine.redline, rpm), load: 0.35, cylinders: POLONEZ.sounds.engine.cylinders };
}
let rec = null;   // trwające nagranie: { abort, poses }
const prog = el('div', { className: 'fcProgress', hidden: true }, el('b', { textContent: 'Nagrywanie' }), el('progress', { max: 1, value: 0 }), el('span'));
ui.append(prog);
const even = (x) => Math.round(x / 2) * 2;
async function record() {
  if (rec) return null;
  if (!canRecord()) { $('recMsg').textContent = 'Ta przeglądarka nie ma WebCodecs — nagrywanie działa w Chrome, Edge i Firefox 130+.'; return null; }
  const { w, h } = frameSize(+S.recW, ASPECTS[S.aspect].a), fps = S.fps, n = Math.max(1, Math.round(S.recLen * fps)), t0 = S.recFrom;
  const ac = new AbortController(); rec = { abort: () => ac.abort(), poses: [] };
  const was = { t, playing, pr: renderer.getPixelRatio() };
  $('recGo').disabled = true; $('recStop').disabled = false; $('recLink').hidden = true; prog.hidden = false;
  const msg = (x) => { $('recMsg').textContent = x; prog.lastChild.textContent = x; };
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); stage.look.resize(w, h);
  const started = performance.now();
  try {
    lastCarT = t0;
    const r = await recordMovie({ width: even(w), height: even(h), fps, frames: n, bitrate: S.recRate * 1e6, signal: ac.signal,
      drawFrame(i) {
        t = t0 + i / fps;
        tornado.update(i ? 1 / fps : 0, camera, { at: TWIST, groundAt: () => 0, isWater: () => false, light: stage.light ? Math.min(1, stage.light.day + 0.2) : 1, fog: scene.fog });
        renderFrame(false, { w, h, samples: S.recSamples });
        rec.poses.push({ position: camera.position.clone(), quaternion: camera.quaternion.clone() });
        return renderer.domElement;
      },
      onProgress(i, total) { prog.children[1].value = i / total; const el2 = (performance.now() - started) / 1000; msg(`Klatka ${i} / ${total} · ${tc(i / fps)} · zostało ok. ${Math.round(el2 / i * (total - i))} s`); },
      // dźwięk po obrazie: słuchacz w kamerze z nagranych klatek, auto i trąba w tych samych chwilach
      audio: S.recAudio ? () => {
        msg('Dźwięk…');
        const poses = rec.poses, at = (tt) => poses[Math.max(0, Math.min(poses.length - 1, Math.floor(tt * fps + 1e-6)))];
        const w0 = WEATHER[S.weather] || WEATHER.fair;
        return renderSoundtrack({ duration: n / fps, listener: at, sources: [
          { sound: 'engine', params: () => engineAt(v()), at: (tt) => subject(t0 + tt).position.clone().setY(0.6).addScaledVector(subj.forward, 1.5), ref: 6, gain: 0.9 },
          { sound: 'wind', params: () => ({ strength: Math.min(1, w0.wind / 22), gusts: 0.6 }), gain: 0.5 },
          ...(S.tornado > 0 ? [{ sound: 'wind', params: () => ({ strength: 1, gusts: 0.3 }), at: () => new THREE.Vector3(TWIST[0], 30, TWIST[1]), ref: 120 * S.tornado, gain: 1.4 }] : []),
        ] });
      } : null,
    });
    const url = URL.createObjectURL(r.blob), d = new Date(), z = (x) => String(x).padStart(2, '0'), name = `kamera-filmowa-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.mp4`;
    const a = $('recLink'); if (a.href) URL.revokeObjectURL(a.href);
    a.href = url; a.download = name; a.textContent = `Pobierz ${name} (${(r.blob.size / 1048576).toFixed(1)} MB)`; a.hidden = false;
    msg(`Gotowe: ${w} × ${h}, ${r.frames} kl. (${r.seconds.toFixed(1)} s), obraz ${r.video}${r.audio ? ', dźwięk ' + r.audio : ''}, ${((performance.now() - started) / 1000).toFixed(0)} s liczenia.`);
    a.click();
    return { size: r.blob.size, video: r.video, audio: r.audio, frames: r.frames, width: w, height: h, url, name };
  } catch (e) {
    msg(e.name === 'AbortError' ? 'Przerwano nagrywanie.' : 'Błąd: ' + (e.message || e));
    if (e.name !== 'AbortError' && window.LabLog) window.LabLog.add('error', 'Nagrywanie MP4: ' + (e.message || e));
    return { error: e.message || String(e) };
  } finally {
    renderer.setPixelRatio(was.pr); stage.resize();
    t = was.t; playing = was.playing; lastCarT = t; dirty = true; rec = null; prog.hidden = true;
    $('recGo').disabled = false; $('recStop').disabled = true;
  }
}
opt($('recW'), Object.entries(RESOLUTIONS)); opt($('recRate'), Object.entries(BITRATES));
$('recW').onchange = () => { S.recW = +$('recW').value; recInfo(); save(); };
$('recRate').onchange = () => { S.recRate = +$('recRate').value; save(); };
for (const k of ['recFrom', 'recLen', 'recSamples']) $(k).oninput = () => { const x = +$(k).value; if (CHOICES[k](k === 'recSamples' ? Math.round(x) : x)) { S[k] = k === 'recSamples' ? Math.round(x) : x; recInfo(); save(); } };
$('recAudio').onchange = () => { S.recAudio = $('recAudio').checked; save(); };
$('recGo').onclick = () => record(); $('recStop').onclick = () => rec && rec.abort(); $('recBar').onclick = () => { if (window.LabWindows) window.LabWindows.show('record', true); record(); };
function recInfo() {
  for (const k of ['recFrom', 'recLen', 'recSamples']) if (document.activeElement !== $(k)) $(k).value = S[k];
  $('recW').value = String(S.recW); $('recRate').value = String(S.recRate); $('recAudio').checked = S.recAudio;
  const { w, h } = frameSize(+S.recW, ASPECTS[S.aspect].a), n = Math.round(S.recLen * S.fps);
  $('recSize').textContent = `${w} × ${h} · ${n} kl. · ${S.fps} kl./s`;
}

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (running && !rec) {
    if (playing) t += dt;
    tornado.update(playing ? dt : 0, camera, { at: TWIST, groundAt: () => 0, isWater: () => false, light: stage.light ? Math.min(1, stage.light.day + 0.2) : 1, fog: scene.fog });
    if (playing || dirty) { renderFrame(false); dirty = false; }
    else if (S.refine && shoot.count < 256) renderFrame(true);   // zatrzymany obraz: kolejne podklatki — coraz gładsza głębia i ruch
  }
  requestAnimationFrame(loop);
}

// FilmCameraApi: set({ rig, sensor, aspect, focal, stop, af, focus, fps, angle, samples, res, speed, … }), rig(id, params),
// seek(t), pause(on), frame(add) — jedna klatka bez pętli, refine(n) — dołożenie n podklatek, state(), dof(),
// record() — nagranie MP4 z ustawień okna Nagranie (recFrom, recLen, recW, recRate, recSamples, recAudio) → { size, url, … }
window.FilmCameraApi = {
  rigs: Object.fromEntries(RIG_IDS.map((k) => [k, { label: RIGS[k].label, params: RIGS[k].params.map((p) => p[0]) }])),
  set(o = {}) { const bad = pick(S, DEFAULTS, o, CHOICES); if (o.weather !== undefined || o.sunEl !== undefined || o.sunAz !== undefined) sky(); if (o.tornado !== undefined) setTornado(); if (o.paint !== undefined) car.setPaint(POLONEZ.paints[S.paint][1]); changed(true); return { ...this.state(), rejected: bad }; },
  rig(id, params = {}) {
    if (!Object.hasOwn(RIGS, id)) throw new Error(`FilmCameraApi.rig: nie ma ujęcia „${id}” (są: ${RIG_IDS.join(', ')})`);
    S.rig = id; const P = S.rigs[id], bad = [];
    for (const [k, val] of Object.entries(params)) { const d = RIGS[id].params.find((p) => p[0] === k); if (d && Number.isFinite(val) && val >= d[2] && val <= d[3]) P[k] = val; else bad.push(k); }
    changed(true); return { rig: id, params: { ...P }, rejected: bad };
  },
  orbit(yaw, pitch, dist) { for (const [k, val] of [['yaw', yaw], ['pitch', pitch], ['dist', dist]]) if (Number.isFinite(val)) orbit[k] = val; dirty = true; return { ...orbit }; },
  seek(tt) { if (!(Number.isFinite(tt) && tt >= 0 && tt < 36000)) throw new Error('FilmCameraApi.seek: czas w sekundach, 0…36000'); t = tt; lastCarT = tt; setWorld(tt); dirty = true; return this.state(); },
  pause(on = true) { running = !on; },
  frame(add = false) { return renderFrame(!!add); },
  refine(n = 64) { let k = 0; for (let i = 0; i < 64 && shoot.count < Math.min(256, n); i++) k += renderFrame(true); return { added: k, samples: shoot.count }; },
  play(on = true) { playing = !!on; show(false); },
  state: () => ({ t, playing, rig: S.rig, focal: S.focal, stop: S.stop, focus: lastFocus, af: S.af, fps: S.fps, angle: S.angle, exposure: exposureTime(S.angle, S.fps), samples: shoot.count, car: car.group.position.toArray() }),
  dof() { const c = SENSORS[S.sensor].coc; return { ...depthOfField(S.focal, S.stop, c, lastFocus), coc: c, focus: lastFocus }; },
  record: () => record(), stopRecording() { if (rec) rec.abort(); return !!rec; },
  objects: () => ({ scene, car, stage, shoot }),
};

sky(); setTornado(); show(); recInfo(); setWorld(0);
for (let i = 0; i < 40; i++) tornado.update(0.25, camera, { at: TWIST, groundAt: () => 0, isWater: () => false });   // trąba od razu widoczna (narasta przez kilka sekund)
if (window.LabLoad) window.LabLoad.step('Gotowe', 1);
// przy pierwszej wizycie: okna Ujęcie i Obiektyw (po lewej i po prawej), reszta z menu Okna
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.filmcamera.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  W.show('shot', true); W.show('lens', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
