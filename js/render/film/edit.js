// EditKit — montaż filmu jako dane: projekt (JSON) z ujęciami po kolei, przejściami, korekcją barwną ujęcia, napisami
// i ścieżkami dźwięku. Czas filmu (T) idzie po ujęciach; każde ujęcie ma swój czas świata (akcji): domyślnie ciągły —
// zaczyna się tam, gdzie skończyło poprzednie — albo ustawiony (powtórka tej samej chwili z innej kamery).
// Przejście na początku ujęcia: cięcie, przenikanie (koniec poprzedniego ujęcia nakłada się na początek tego —
// poprzednie gra dalej przez czas przenikania) albo wyłonienie z czerni; na końcu: cięcie albo wyciemnienie.
// normalizeProject(p) → projekt tylko z poprawnymi polami; layout(p) → ujęcia z czasem filmu i świata;
// at(p, T) → { a, b, mix, fade, k } — co widać w chwili T; drawTitles(ctx2d, rect, p, T) — napisy na płótnie.
import { RIGS, RIG_IDS, rigDefaults } from './rigs.js';
import { ASPECTS, SENSORS } from './lens.js';

export const TRANSITIONS_IN = { cut: 'Cięcie', dissolve: 'Przenikanie', fade: 'Z czerni' };
export const TRANSITIONS_OUT = { cut: 'Cięcie', fade: 'Do czerni' };
export const TITLE_KINDS = { title: 'Tytuł (środek, duży)', subtitle: 'Napis dialogowy (na dole)', caption: 'Podpis miejsca (w rogu)', credits: 'Napisy (środek, małe)' };
export const GRADE = { exposure: 0, temperature: 0, tint: 0, contrast: 1, saturation: 1 };
export const GRADE_RANGE = { exposure: [-3, 3], temperature: [-1, 1], tint: [-1, 1], contrast: [0.5, 1.6], saturation: [0, 2] };
export const TRACKS = { engine: 'Silnik Poloneza', wind: 'Wiatr', tornado: 'Trąba' };
const FPS = [24, 25, 30, 48, 60];

const num = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? v : d);
const str = (v, max, d) => (typeof v === 'string' ? v.slice(0, max) : d);
const oneOf = (v, obj, d) => (typeof v === 'string' && Object.hasOwn(obj, v) ? v : d);

export function normalizeShot(s = {}, i = 0) {
  const rig = typeof s.rig === 'string' && RIG_IDS.includes(s.rig) && s.rig !== 'free' ? s.rig : 'tracking';
  const d = rigDefaults(rig), P = s.params && typeof s.params === 'object' ? s.params : {};
  const params = Object.fromEntries(RIGS[rig].params.map(([k, , lo, hi]) => [k, num(P[k], lo, hi, d[k])]));
  const L = s.lens && typeof s.lens === 'object' ? s.lens : {}, G = s.grade && typeof s.grade === 'object' ? s.grade : {};
  const tin = s.in && typeof s.in === 'object' ? s.in : {}, tout = s.out && typeof s.out === 'object' ? s.out : {};
  return {
    name: str(s.name, 60, `Ujęcie ${i + 1}`), dur: num(s.dur, 0.25, 600, 4), world: s.world === null || s.world === undefined ? null : num(s.world, 0, 36000, null),
    rig, params,
    lens: { focal: num(L.focal, 8, 600, 35), stop: num(L.stop, 0.95, 32, 2.8), focus: L.focus === 'auto' || L.focus === undefined ? 'auto' : num(L.focus, 0.3, 1000, 'auto') },
    grade: Object.fromEntries(Object.entries(GRADE).map(([k, dv]) => [k, num(G[k], GRADE_RANGE[k][0], GRADE_RANGE[k][1], dv)])),
    in: { type: oneOf(tin.type, TRANSITIONS_IN, 'cut'), dur: num(tin.dur, 0.04, 10, 1) },
    out: { type: oneOf(tout.type, TRANSITIONS_OUT, 'cut'), dur: num(tout.dur, 0.04, 10, 1) },
  };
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
      tornado: num(W.tornado, 0, 1, 0.6), weather: typeof W.weather === 'string' ? W.weather.slice(0, 20) : 'overcast', sunEl: num(W.sunEl, -6, 70, 18), sunAz: num(W.sunAz, 0, 360, 230) },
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
