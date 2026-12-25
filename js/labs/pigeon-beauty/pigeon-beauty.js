// Nasz gołąb z upiększeniami (prośba właściciela, 2026-12-25): laboratorium gołębia (dane, budowa, chód i lot bez zmian) i upiększenia
// graficzne dokładane z zewnątrz, każde z własnym przełącznikiem. Pióra i skóra: js/render/nature/bird-look.js, rynek: js/world/square.js,
// smugi, pył: js/render/nature/, zakamarki, ostrość, barwy: js/render/sea/look.js. Opis: docs/labs/pigeon-beauty.md. Dla AI: PigeonApi (+ beauty).
import * as THREE from '../../../vendor/three/three.module.js';
import '../../models/life/creatures/pigeon.js';
import { birdLab } from '../shared/bird-lab.js';
import { loadState } from '../shared/saved.js';
import { T } from '../building/lang.js';
import { AutoResolution, LOOK_PRESETS } from '../../render/sea/look.js';
import { NATURE } from '../../render/nature/parts.js';
import { birdLook } from '../../render/nature/bird-look.js';
import { createSunShafts } from '../../render/nature/sun-shafts.js';
import { createAir } from '../../render/nature/air.js';
import { createSquare } from '../../world/square.js';

const KEY = 'tornado.pigeonbeauty.v1', RING = 22, CENTER = new THREE.Vector3(RING, 0, 0);   // środek koła, po którym lata gołąb
// [klucz, nazwa, name, opis, description]
export const PARTS = [
  ['feathers', 'Pióra z promieniami', 'Barbed feathers', 'Promienie i stosina na każdym piórze, cień u nasady, słońce przez lotki', 'Barbs and a shaft on every feather, shade at the base, sun through the flight feathers'],
  ['soft', 'Puch i wiatr', 'Down and breeze', 'Miękki brzeg sylwetki, pióra na ciele lekko się ruszają', 'A soft outline, the body feathers stir a little'],
  ['gloss', 'Gładki połysk szyi', 'Smooth neck gloss', 'Ta sama warstwa keratyny co w danych, ale barwa płynie po szyi, a nie skacze z pióra na pióro', 'The same keratin film as in the data, with the colour flowing over the neck'],
  ['eye', 'Żywe oko', 'Living eye', 'Tęczówka z promieniami, mokry błysk, mruganie', 'A rayed iris, a wet glint, blinking'],
  ['legs', 'Łuski na nogach', 'Scaly legs', 'Tarczki na skoku i palcach, pudrowa woskówka', 'Scutes on the shank and toes, a powdery cere'],
  ['square', 'Rynek', 'Town square', 'Bruk, kamienice, fontanna, drzewa i niebo zamiast pustej ziemi', 'Cobbles, town houses, a fountain, trees and a sky instead of bare ground'],
  ['shafts', 'Smugi słońca', 'Sun shafts', 'Światło w mgiełce między domami (z rynkiem)', 'Light in the haze between the houses (with the square)'],
  ['air', 'Pył w słońcu', 'Dust in the sun', 'Drobinki świecące pod światło (z rynkiem)', 'Specks glowing against the light (with the square)'],
  ['shade', 'Cienie w zakamarkach', 'Contact shade', 'Mniej światła tam, gdzie pióra się stykają', 'Less light where the feathers meet'],
  ['focus', 'Głębia ostrości', 'Depth of field', 'Ostry gołąb, miękkie tło', 'A sharp pigeon, a soft background'],
  ['grade', 'Ciepłe barwy', 'Warm colours', 'Cieplejsze słońce, kontrast, poświata, winieta', 'A warmer sun, contrast, glow, vignette'],
];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
const PLAIN = { ...LOOK_PRESETS.clean, tone: 1, exposure: 1.0, bloom: 0.1, vignette: 0.25, grain: 0.03 };   // obraz laboratorium gołębia
const GRADE = { ...PLAIN, exposure: 1.04, contrast: 1.16, saturation: 1.08, vibrance: 0.15, temperature: 0.045, bloom: 0.5, vignette: 0.42, grain: 0.08, sharpen: 0.2 };
const S = loadState(KEY, Object.fromEntries(PARTS.map(([k]) => [k, true])), {}), curv = { ground: 1 / 2.5, air: 1 / RING }, on = Object.fromEntries(['feathers', 'soft', 'gloss', 'eye', 'legs'].map((k) => [k, { value: 1 }]));
let beauty = null;

function setup({ scene, renderer, look, sun, fill, sunDir, ground, walker, orbit, camera }) {
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } }, DIR0 = sunDir.clone(), DIR1 = new THREE.Vector3(0.66, 0.60, 0.44), WARM = new THREE.Color(1.08, 0.97, 0.80), base = { kind: 'day', sun: new THREE.Color(), i: 1, fill: 1, bg: null, fog: null, env: 1 };
  const res = new AutoResolution({ target: 22, min: 0.5 }); let square = null, shafts = null, air = null, seen = null, own = null, time = 0, lit = '';
  // rynek powstaje dopiero, gdy jest włączony
  function town() { if (square) return; square = createSquare(renderer); square.group.position.copy(CENTER); scene.add(square.group, square.sky); shafts = createSunShafts(renderer, square.far); air = createAir(square.far); scene.add(air.group); }
  function apply() {
    for (const k in on) on[k].value = S[k] ? 1 : 0; if (S.square) town(); const sq = S.square && square, L = base.kind;
    sunDir.copy(sq ? DIR1 : DIR0); ground.visible = !sq; if (square) { square.group.visible = square.sky.visible = !!sq; }
    sun.color.copy(base.sun); if (S.grade) sun.color.multiply(WARM); sun.intensity = base.i * (S.grade ? 1.22 : 1); fill.intensity = base.fill;
    if (sq) { const key = L + S.grade; if (key !== lit) { lit = key; square.light(L, sunDir, sun); } scene.background = null; scene.fog = new THREE.Fog(square.fog(), 14, 150); } else { scene.background = base.bg; scene.fog = base.fog; }
    look.setMid(shafts ? shafts.pass : null, !!(sq && S.shafts)); if (air) air.group.visible = !!(sq && S.air); look.setAO(S.shade ? 0.7 : 0, 0.014); if (!S.focus) look.setDof(null); look.set(S.grade ? GRADE : PLAIN);
    for (const [k, b] of boxes) b.checked = S[k]; const n = PARTS.filter(([k]) => S[k]).length; allBox.checked = n === PARTS.length; allBox.indeterminate = n > 0 && n < PARTS.length;
  }
  const set = (k, v) => { S[k] = v; save(); apply(); }, all = (v) => { for (const [k] of PARTS) S[k] = v; save(); apply(); };
  const mount = document.getElementById('beauty'), boxes = new Map(), row = (name, title, f) => { const l = document.createElement('label'), i = document.createElement('input'); l.className = 'chk'; l.title = title; i.type = 'checkbox'; i.onchange = () => f(i.checked); l.append(i, ' ' + name); mount.append(l); return i; };
  const allBox = row(T('Wszystkie', 'All'), T('Z upiększeniami albo gołąb taki jak w laboratorium', 'With the extras, or the pigeon as in the lab'), all); allBox.parentElement.classList.add('all'); for (const [k, pl, en, d, de] of PARTS) boxes.set(k, row(T(pl, en), T(d, de), (v) => set(k, v)));
  beauty = { state: S, set, all, square: () => square };
  const f0 = new THREE.Vector3();
  return {
    light(k) { Object.assign(base, { kind: k, i: sun.intensity, fill: fill.intensity, bg: scene.background, fog: scene.fog }); base.sun.copy(sun.color); lit = ''; apply(); },
    step(dt, bird) {
      time += dt; if (bird !== seen) { if (own) own.dispose(); seen = bird; own = birdLook(bird, on); } own.update(dt);
      // lot trzyma się koła 22 m nad rynkiem: ten sam promień i przechył co w laboratorium, tylko środek koła nie wędruje
      if (S.square) { const dx = walker.position.x - CENTER.x, dz = walker.position.z - CENTER.z, r = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) + Math.PI / 2 + clamp((r - RING) / 9, -1, 1) - walker.rotation.y); curv.air = clamp(1 / RING + e * 0.09, -0.1, 0.1); } else curv.air = 1 / RING;
    },
    draw(bird) {
      const cam = camera(), dist = cam.isOrthographicCamera ? 4 : cam.position.distanceTo(f0.copy(walker.position).setY(walker.position.y + orbit().up)), sq = S.square && square; NATURE.uTime.value = time; NATURE.uWind.value = 0.8 + 0.5 * bird.q.air;
      const far = sq ? 260 : 80; if (cam.isPerspectiveCamera && cam.far !== far) { cam.far = far; cam.updateProjectionMatrix(); } if (sq && cam.isOrthographicCamera) { square.sky.visible = false; scene.background = scene.fog.color; } else if (sq) { square.sky.visible = true; scene.background = null; }
      look.sun(cam, f0.copy(sunDir).normalize()); if (shafts) { shafts.dir.copy(f0); shafts.strength = 0.4; } if (sq && S.air) { air.dust.value = 0.8; air.snow.value = 0; air.update(cam, Math.max(2, dist * 3), look.rt ? look.rt.height : 800, null, f0); }
      if (S.focus && cam.isPerspectiveCamera) look.setDof({ aperture: clamp(0.010 + dist * 0.010, 0.008, 0.045), focus: Math.max(0.05, dist - 0.02) }); else look.setDof(null);
      const now = performance.now(), ms = now - (this.last || now); this.last = now; if (ms > 0 && ms < 1500) look.setScale(res.update(ms));
    },
  };
}

const FLY = [6, 20, 0.5];   // m/s
birdLab({ id: 'pigeon', key: 'pigeonbeauty.lab', api: 'PigeonApi', size: 1, curv, setup, window: 'beauty', defaults: { act: 'walk', walk: 0.3, fly: 11 },
  acts: { stand: {}, peck: {}, walk: { range: [0.1, 0.7, 0.01], key: 'walk' }, fly: { range: FLY, key: 'fly', air: true }, glide: { range: FLY, key: 'fly', air: true } } });

// upiększenia: beauty() — stan; beauty(true | false) — wszystkie; beauty({ feathers: false, … }) — wybrane
window.PigeonApi.beauty = (o) => {
  if (typeof o === 'boolean') beauty.all(o);
  else if (o !== undefined) { if (!o || typeof o !== 'object') throw new Error('PigeonApi.beauty: true, false albo { część: true | false }'); for (const [k, v] of Object.entries(o)) if (!Object.hasOwn(S, k) || typeof v !== 'boolean') throw new Error(`PigeonApi.beauty: ${Object.keys(S).join(', ')} — true albo false`); for (const [k, v] of Object.entries(o)) beauty.set(k, v); }
  return { ...S };
};
