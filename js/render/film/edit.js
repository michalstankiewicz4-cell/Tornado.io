// EditKit — montaż filmu jako dane: projekt (JSON) z ujęciami po kolei, przejściami, korekcją barwną ujęcia, napisami
// i ścieżkami dźwięku. Czas filmu (T) idzie po ujęciach; każde ujęcie ma swój czas świata (akcji): domyślnie ciągły —
// zaczyna się tam, gdzie skończyło poprzednie — albo ustawiony (powtórka tej samej chwili z innej kamery).
// Przejście na początku ujęcia: cięcie, przenikanie (koniec poprzedniego ujęcia nakłada się na początek tego —
// poprzednie gra dalej przez czas przenikania) albo wyłonienie z czerni; na końcu: cięcie albo wyciemnienie.
// Animacja: klatki kluczowe ujęcia (shot.anim: { 'lens.focal': ścieżka, 'params.height': …, 'grade.exposure': … } — czas
// od początku ujęcia) i akcji (world.speedKeys — prędkość auta w km/h, world.tornadoKeys — siła trąby; czas świata),
// trasa auta (world.route: droga prosto, zawracanie albo własne punkty world.points), ścieżka kamery (shot.path).
// normalizeProject(p) → projekt tylko z poprawnymi polami; layout(p) → ujęcia z czasem filmu i świata;
// at(p, T) → { a, b, mix, fade, k } — co widać w chwili T; drawTitles(ctx2d, rect, p, T) — napisy na płótnie.
import { RIGS, RIG_IDS, rigDefaults } from './rigs.js';
import { ASPECTS, SENSORS } from './lens.js';
import { normalizeTrack, sample } from './anim.js';

export const TRANSITIONS_IN = { cut: 'Cięcie', dissolve: 'Przenikanie', fade: 'Z czerni' };
export const TRANSITIONS_OUT = { cut: 'Cięcie', fade: 'Do czerni' };
export const TITLE_KINDS = { title: 'Tytuł (środek, duży)', subtitle: 'Napis dialogowy (na dole)', caption: 'Podpis miejsca (w rogu)', credits: 'Napisy (środek, małe)' };
export const GRADE = { exposure: 0, temperature: 0, tint: 0, contrast: 1, saturation: 1 };
export const GRADE_RANGE = { exposure: [-3, 3], temperature: [-1, 1], tint: [-1, 1], contrast: [0.5, 1.6], saturation: [0, 2] };
export const TRACKS = { engine: 'Silnik Poloneza', wind: 'Wiatr', tornado: 'Trąba' };
// trasy auta: punkty [x, z] (m) toru środka auta; droga — prosto prawym pasem w kółko (bez punktów)
export const ROUTES = {
  road: { label: 'Prosto drogą (w kółko)', points: null },
  uturn: { label: 'Zawracanie na drodze', points: [[-1.45, -60], [-1.45, 16], [-2.8, 30], [-4.6, 40], [-5.0, 46.0], [-3.82, 49.64], [-0.72, 51.9], [3.12, 51.9], [6.22, 49.64], [7.4, 46.0], [7.0, 37], [3.6, 26], [1.6, 14], [1.45, 2], [1.45, -60]] },
  custom: { label: 'Własna trasa (punkty)', points: null },
};
// parametry ujęcia, które mogą mieć klatki kluczowe: [ścieżka, opis, min, max, krok, jednostka]
export function animPaths(shot) {
  return [['lens.focal', 'Ogniskowa', 8, 600, 1, 'mm'], ['lens.focus', 'Ostrość', 0.3, 1000, 0.1, 'm'], ['lens.stop', 'Przysłona', 0.95, 32, 0.1, 'f/'],
    ...RIGS[shot.rig].params.filter(([, , lo, hi, step]) => !(lo === 0 && hi === 1 && step === 1)).map(([k, l, lo, hi, step, , u]) => ['params.' + k, l, lo, hi, step, u]),
    ...Object.keys(GRADE).map((k) => ['grade.' + k, { exposure: 'Ekspozycja', temperature: 'Temperatura', tint: 'Odcień', contrast: 'Kontrast', saturation: 'Nasycenie' }[k], GRADE_RANGE[k][0], GRADE_RANGE[k][1], 0.01, ''])];
}
const pt3 = (p) => Array.isArray(p) && p.length === 3 && p.every((x) => Number.isFinite(x) && Math.abs(x) <= 5000);
const pt2 = (p) => Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(x) && Math.abs(x) <= 5000);
const FPS = [24, 25, 30, 48, 60];

const num = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? v : d);
const str = (v, max, d) => (typeof v === 'string' ? v.slice(0, max) : d);
const oneOf = (v, obj, d) => (typeof v === 'string' && Object.hasOwn(obj, v) ? v : d);

export function normalizeShot(s = {}, i = 0) {
  s = s && typeof s === 'object' ? s : {};
  const rig = typeof s.rig === 'string' && RIG_IDS.includes(s.rig) && s.rig !== 'free' ? s.rig : 'tracking';
  const d = rigDefaults(rig), P = s.params && typeof s.params === 'object' ? s.params : {};
  const params = Object.fromEntries(RIGS[rig].params.map(([k, , lo, hi]) => [k, num(P[k], lo, hi, d[k])]));
  const L = s.lens && typeof s.lens === 'object' ? s.lens : {}, G = s.grade && typeof s.grade === 'object' ? s.grade : {};
  const tin = s.in && typeof s.in === 'object' ? s.in : {}, tout = s.out && typeof s.out === 'object' ? s.out : {};
  const o = {
    name: str(s.name, 60, `Ujęcie ${i + 1}`), dur: num(s.dur, 0.25, 600, 4), world: s.world === null || s.world === undefined ? null : num(s.world, 0, 36000, null),
    rig, params,
    lens: { focal: num(L.focal, 8, 600, 35), stop: num(L.stop, 0.95, 32, 2.8), focus: L.focus === 'auto' || L.focus === undefined ? 'auto' : num(L.focus, 0.3, 1000, 'auto') },
    grade: Object.fromEntries(Object.entries(GRADE).map(([k, dv]) => [k, num(G[k], GRADE_RANGE[k][0], GRADE_RANGE[k][1], dv)])),
    in: { type: oneOf(tin.type, TRANSITIONS_IN, 'cut'), dur: num(tin.dur, 0.04, 10, 1) },
    out: { type: oneOf(tout.type, TRANSITIONS_OUT, 'cut'), dur: num(tout.dur, 0.04, 10, 1) },
    path: Array.isArray(s.path) ? s.path.filter(pt3).slice(0, 64) : null,
    anim: {},
  };
  if (o.path && o.path.length < 2) o.path = null;
  const A = s.anim && typeof s.anim === 'object' ? s.anim : {};
  for (const [k, , lo, hi] of animPaths(o)) if (Object.hasOwn(A, k)) { const tr = normalizeTrack(A[k], lo, hi); if (tr) o.anim[k] = tr; }
  return o;
}
// ujęcie w chwili local (s od początku ujęcia): wartości z klatek kluczowych; postęp na ścieżce bez kluczy — od 0 do 1
// przez całe ujęcie
export function shotAt(s, local) {
  const o = { ...s, lens: { ...s.lens }, params: { ...s.params }, grade: { ...s.grade } };
  for (const [k, tr] of Object.entries(s.anim)) { const [g, f] = k.split('.'); o[g][f] = sample(tr, local); }
  if (s.rig === 'path') { if (!s.anim['params.progress']) o.params.progress = Math.max(0, Math.min(1, local / s.dur)); o.params.points = s.path; }
  return o;
}
export function normalizeTitle(t = {}) {
  return { text: str(t.text, 400, 'Napis'), at: num(t.at, 0, 36000, 0), dur: num(t.dur, 0.25, 600, 3), kind: oneOf(t.kind, TITLE_KINDS, 'title') };
}
export function normalizeProject(p = {}) {
  p = p && typeof p === 'object' ? p : {};
  const shots = (Array.isArray(p.shots) ? p.shots : []).slice(0, 200).map(normalizeShot);
  if (!shots.length) shots.push(normalizeShot({}, 0));
  const A = p.audio && typeof p.audio === 'object' ? p.audio : {};
  const W = p.world && typeof p.world === 'object' ? p.world : {};
  return {
    title: str(p.title, 120, 'Bez tytułu'), fps: FPS.includes(p.fps) ? p.fps : 24, aspect: oneOf(p.aspect, ASPECTS, '2.39'), sensor: oneOf(p.sensor, SENSORS, 's35'),
    angle: num(p.angle, 0, 360, 180),
    world: { speed: num(W.speed, 0, 160, 60), paint: Number.isInteger(W.paint) && W.paint >= 0 && W.paint < 7 ? W.paint : 0, lights: typeof W.lights === 'boolean' ? W.lights : true,
      tornado: num(W.tornado, 0, 1, 0.6), weather: typeof W.weather === 'string' ? W.weather.slice(0, 20) : 'overcast', sunEl: num(W.sunEl, -6, 70, 18), sunAz: num(W.sunAz, 0, 360, 230),
      route: oneOf(W.route, ROUTES, 'road'), points: Array.isArray(W.points) ? W.points.filter(pt2).slice(0, 200) : [], start: W.start === undefined || W.start === null ? null : num(W.start, -800, 5000, null),
      speedKeys: normalizeTrack(W.speedKeys, -40, 160), tornadoKeys: normalizeTrack(W.tornadoKeys, 0, 1) },
    shots, titles: (Array.isArray(p.titles) ? p.titles : []).slice(0, 200).map(normalizeTitle),
    audio: Object.fromEntries(Object.keys(TRACKS).map((k) => [k, num(A[k], 0, 2, 1)])),
  };
}

// przykładowy projekt: próba „Łowców burz” — przelot drona z tytułem, auto z boku, oczy kierowcy, statyw z przenikaniem,
// kran z wyciemnieniem i napisami końcowymi
export const SAMPLE = {
  title: 'Łowcy burz — próba', fps: 24, aspect: '2.39', sensor: 's35', angle: 180,
  world: { speed: 60, paint: 0, lights: true, tornado: 0.6, weather: 'overcast', sunEl: 18, sunAz: 230 },
  shots: [
    { name: 'Przelot nad polami', dur: 5, rig: 'drone', params: { height: 30, dist: 40, orbit: 6, angle: -150 }, lens: { focal: 24, stop: 5.6 }, in: { type: 'fade', dur: 1.5 }, grade: { saturation: 0.85, temperature: -0.2 } },
    { name: 'Polonez z boku', dur: 4, rig: 'tracking', lens: { focal: 35, stop: 2.8 }, grade: { saturation: 0.9 } },
    { name: 'Droga przez szybę', dur: 3.5, rig: 'pov', params: { look: -12, down: 4 }, lens: { focal: 24, stop: 4 } },
    { name: 'Przejazd obok statywu', dur: 4, rig: 'tripod', params: { side: -8, height: 1.3, at: -40, pan: 1 }, lens: { focal: 85, stop: 2 }, in: { type: 'dissolve', dur: 1 } },
    { name: 'Kran w górę', dur: 5, rig: 'crane', params: { side: -9, at: 30, arm: 8, column: 1.6 }, lens: { focal: 28, stop: 5.6 }, out: { type: 'fade', dur: 2 }, grade: { exposure: -0.2, contrast: 1.1, saturation: 0.8 } },
  ],
  titles: [
    { text: 'ŁOWCY BURZ', at: 1, dur: 3.5, kind: 'title' },
    { text: 'Gdzieś na Mazowszu, sierpień', at: 5.3, dur: 3, kind: 'caption' },
    { text: 'Tornado.io · GameLaboratory', at: 19, dur: 2.5, kind: 'credits' },
  ],
  audio: { engine: 1, wind: 1, tornado: 1 },
};

// drugi przykład: zawracanie — prędkość z klatek kluczowych (hamowanie, łuk, przyspieszenie), dron po ścieżce nad
// zakrętem z najazdem ogniskowej, statyw z przeciąganiem ostrości, ścieżka wokół auta przy odjeździe
export const SAMPLE_UTURN = {
  title: 'Zawracanie', fps: 24, aspect: '2.39', sensor: 's35', angle: 180,
  world: { route: 'uturn', start: 0, paint: 1, lights: true, tornado: 0.7, weather: 'overcast', sunEl: 16, sunAz: 230,
    speedKeys: { ease: 'smooth', keys: [{ t: 0, v: 50 }, { t: 4, v: 50 }, { t: 7, v: 17 }, { t: 17, v: 15 }, { t: 21, v: 60 }, { t: 26, v: 80 }] } },
  shots: [
    { name: 'Podjazd', dur: 6, rig: 'tracking', params: { side: 9, height: 1.2, lead: 0, aim: 0.4 }, lens: { focal: 35, stop: 2.8 }, in: { type: 'fade', dur: 1 } },
    { name: 'Zawracanie z góry', dur: 9, rig: 'path', params: { car: 0, aim: 1 }, path: [[-30, 22, 10], [-12, 28, 40], [12, 26, 62], [30, 20, 80]], lens: { focal: 35, stop: 5.6 },
      in: { type: 'dissolve', dur: 0.8 }, anim: { 'lens.focal': { ease: 'smooth', keys: [{ t: 0, v: 28 }, { t: 9, v: 55 }] } } },
    { name: 'Ostrość na auto', dur: 5, rig: 'tripod', params: { side: 10, height: 1.3, at: 26, pan: 1 }, lens: { focal: 85, stop: 1.4, focus: 2.5 },
      anim: { 'lens.focus': { ease: 'smooth', keys: [{ t: 0.4, v: 2.5 }, { t: 2, v: 12 }] } } },
    { name: 'Odjazd', dur: 5, rig: 'path', params: { car: 1, aim: 1 }, lens: { focal: 24, stop: 4 }, out: { type: 'fade', dur: 1.5 } },
  ],
  titles: [{ text: 'Zawracanie', at: 0.6, dur: 3, kind: 'caption' }],
  audio: { engine: 1, wind: 1, tornado: 1 },
};
export const SAMPLES = { storm: ['Łowcy burz — próba', SAMPLE], uturn: ['Zawracanie (animacja)', SAMPLE_UTURN] };
// punkty trasy auta z projektu (null — prosto drogą w kółko)
export function routeOf(world) {
  if (world.route === 'custom') return world.points.length >= 2 ? world.points : null;
  return ROUTES[world.route].points;
}

// ujęcia na osi czasu: start i koniec w czasie filmu, początek w czasie świata
export function layout(p) {
  let T = 0, W = 0;
  return p.shots.map((s, k) => {
    const world = s.world ?? W, o = { k, shot: s, start: T, end: T + s.dur, world };
    T += s.dur; W = world + s.dur; return o;
  });
}
export const duration = (p) => p.shots.reduce((a, s) => a + s.dur, 0);
// co widać w chwili T: a — ujęcie (czas świata), b — poprzednie przy przenikaniu (mix 0…1 — udział a), fade — czerń 0…1
export function at(p, T, L = layout(p)) {
  const total = L.length ? L[L.length - 1].end : 0;
  T = Math.max(0, Math.min(total - 1e-6, T));
  let k = L.findIndex((x) => T < x.end); if (k < 0) k = L.length - 1;
  const x = L[k], s = x.shot, local = T - x.start;
  const r = { k, a: { shot: s, world: x.world + local, local }, b: null, mix: 1, fade: 0 };
  if (s.in.type === 'dissolve' && k > 0 && local < s.in.dur) {
    const y = L[k - 1]; r.b = { shot: y.shot, world: y.world + y.shot.dur + local, local: y.shot.dur + local }; r.mix = smooth(local / s.in.dur);
  }
  if (s.in.type === 'fade' && local < s.in.dur) r.fade = Math.max(r.fade, 1 - local / s.in.dur);
  if (s.out.type === 'fade' && s.dur - local < s.out.dur) r.fade = Math.max(r.fade, 1 - (s.dur - local) / s.out.dur);
  return r;
}
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// napisy na płótnie 2D w prostokącie kadru rect = { x, y, w, h } (piksele płótna); przenikanie 0,35 s na wejściu i wyjściu
export function drawTitles(g, rect, p, T, font = '"Space Grotesk", system-ui, sans-serif') {
  for (const t of p.titles) {
    const local = T - t.at; if (local < 0 || local > t.dur) continue;
    const a = Math.min(1, local / 0.35, (t.dur - local) / 0.35); if (a <= 0) continue;
    const u = rect.h / 100;   // 1 % wysokości kadru
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = t.text.split('\n');
    if (t.kind === 'title') {
      g.font = `600 ${11 * u}px ${font}`; g.fillStyle = '#f4efe6'; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 3 * u;
      if ('letterSpacing' in g) g.letterSpacing = `${1.2 * u}px`;
      lines.forEach((ln, i) => g.fillText(ln, rect.x + rect.w / 2, rect.y + rect.h * 0.5 + (i - (lines.length - 1) / 2) * 13 * u));
    } else if (t.kind === 'subtitle') {
      g.font = `500 ${5.2 * u}px ${font}`; g.lineJoin = 'round'; g.lineWidth = 0.9 * u; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.fillStyle = '#fff';
      lines.forEach((ln, i) => { const y = rect.y + rect.h * 0.88 - (lines.length - 1 - i) * 6.5 * u; g.strokeText(ln, rect.x + rect.w / 2, y); g.fillText(ln, rect.x + rect.w / 2, y); });
    } else if (t.kind === 'caption') {
      g.textAlign = 'left'; g.font = `500 ${4.2 * u}px ${font}`; g.fillStyle = '#f4efe6'; g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 2 * u;
      lines.forEach((ln, i) => g.fillText(ln, rect.x + rect.w * 0.05, rect.y + rect.h * 0.86 + (i - lines.length + 1) * 5.5 * u));
    } else {
      g.font = `400 ${4.4 * u}px ${font}`; g.fillStyle = '#e8e2d8';
      lines.forEach((ln, i) => g.fillText(ln, rect.x + rect.w / 2, rect.y + rect.h * 0.5 + (i - (lines.length - 1) / 2) * 6 * u));
    }
    g.restore();
  }
}
