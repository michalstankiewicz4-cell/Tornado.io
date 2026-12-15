// ScriptKit — scenariusz filmu w JSON ze słowami operatora i montażysty, zamieniany na projekt studia (EditKit).
// Ujęcie opisuje się tak, jak na planie: plan (ECU detal … EWS bardzo ogólny), na kogo (auto, kierowca, pasażer, trąba),
// skąd (statyw, wózek, kran, dron, z ręki, z auta obok, maska, oczy kierowcy, ścieżka), strona (lewa, prawa, przód,
// tył), kąt (z poziomu oczu, żabi, z góry, z lotu ptaka), ruch (statyczne, najazd, odjazd, zoom, panorama, kran w górę,
// okrążanie), obiektyw (mm albo szeroki / normalny / długi — bez podania: samokadrowanie z planu i odległości), ostrość
// (auto albo przeciąganie „3>12”), kolor (ciepły, zimny, wyblakły, noc, dramatyczny), przejścia, kwestie i napisy.
// compileScript(s) → { project, notes, frame: [{ k, size, on }] } — frame: ujęcia do samokadrowania (ogniskowa z planu
// i odległości kamery od tego, na kogo patrzy — liczy studio, bo potrzebuje świata).
import { SAMPLE } from './edit.js';

// plan → wysokość kadru (m) na odległość, w jakiej jest temat: osoba (głowa, pierś, pas…), auto, trąba
export const SIZES = {
  ECU: { label: 'Detal (ECU)', person: 0.14, car: 0.45, tornado: 120 },
  CU: { label: 'Zbliżenie (CU)', person: 0.34, car: 0.9, tornado: 260 },
  MCU: { label: 'Bliski średni (MCU)', person: 0.55, car: 1.5, tornado: 420 },
  MS: { label: 'Średni (MS)', person: 0.9, car: 2.3, tornado: 650 },
  MLS: { label: 'Amerykański (MLS)', person: 1.3, car: 3.2, tornado: 900 },
  WS: { label: 'Ogólny (WS)', person: 2.4, car: 6, tornado: 1400 },
  EWS: { label: 'Bardzo ogólny (EWS)', person: 6, car: 30, tornado: 2600 },
};
export const SUBJECTS = { car: 'Auto', driver: 'Kierowca', passenger: 'Pasażer', tornado: 'Trąba' };
const FROM = { tripod: 'tripod', statyw: 'tripod', dolly: 'dolly', wozek: 'dolly', 'wózek': 'dolly', crane: 'crane', kran: 'crane', drone: 'drone', dron: 'drone',
  handheld: 'handheld', 'z ręki': 'handheld', tracking: 'tracking', 'z auta': 'tracking', hood: 'hood', maska: 'hood', pov: 'pov', path: 'path', 'ścieżka': 'path' };
const LENS = { wide: 18, szeroki: 18, normal: 35, normalny: 35, tele: 85, 'długi': 85 };
const GRADES = {
  warm: { temperature: 0.35, saturation: 1.05 }, 'ciepły': { temperature: 0.35, saturation: 1.05 },
  cold: { temperature: -0.35, saturation: 0.9 }, zimny: { temperature: -0.35, saturation: 0.9 },
  bleach: { saturation: 0.45, contrast: 1.25 }, 'wyblakły': { saturation: 0.45, contrast: 1.25 },
  night: { exposure: -1.6, temperature: -0.5, saturation: 0.6 }, noc: { exposure: -1.6, temperature: -0.5, saturation: 0.6 },
  dramatic: { contrast: 1.3, saturation: 0.85, exposure: -0.3 }, dramatyczny: { contrast: 1.3, saturation: 0.85, exposure: -0.3 },
};
const SIZE_ALIAS = { detal: 'ECU', 'zbliżenie': 'CU', 'bliski': 'MCU', 'średni': 'MS', 'amerykański': 'MLS', 'ogólny': 'WS', 'bardzo ogólny': 'EWS', 'total': 'EWS' };
const low = (x) => (typeof x === 'string' ? x.trim().toLowerCase() : '');

// domyślne urządzenie z planu i tematu, gdy scenariusz go nie podaje
function pickRig(size, on) {
  if (on === 'driver' || on === 'passenger') return size === 'WS' || size === 'EWS' || size === 'MLS' ? 'tracking' : 'hood';
  if (on === 'tornado') return 'pov';
  return { ECU: 'tracking', CU: 'tracking', MCU: 'tracking', MS: 'tracking', MLS: 'tripod', WS: 'tripod', EWS: 'drone' }[size] || 'tracking';
}

export function compileScript(s) {
  if (!s || typeof s !== 'object') throw new Error('compileScript: scenariusz to obiekt JSON (opis: docs/labs/film-studio.md, „Scenariusz”)');
  const notes = [], frame = [], note = (k, m) => notes.push(k == null ? m : `Ujęcie ${k + 1}: ${m}`);
  const W = s.world && typeof s.world === 'object' ? s.world : {};
  const world = { route: W.route || 'road', start: W.start ?? null, weather: W.weather || 'overcast', tornado: W.tornado ?? 0.7, sunEl: W.sunEl ?? 18, sunAz: W.sunAz ?? 230,
    lights: W.lights ?? true, paint: W.paint ?? 0, enter: W.enter ?? null, actors: W.cast || W.actors || { driver: { on: true }, passenger: { on: !!W.passenger } } };
  // prędkość: liczba (km/h) albo pary [czas akcji, km/h]
  if (Array.isArray(W.speed)) world.speedKeys = { ease: 'smooth', keys: W.speed.filter((p) => Array.isArray(p) && p.length === 2).map(([t, v]) => ({ t, v })) };
  else if (Number.isFinite(W.speed)) world.speed = W.speed;
  // miejsce trąby: [x, z] albo trójki [czas akcji, x, z] (x — od osi drogi, ujemne po lewej; z — wzdłuż drogi)
  if (Array.isArray(W.tornadoAt) && W.tornadoAt.length === 2 && W.tornadoAt.every(Number.isFinite)) [world.tornadoX, world.tornadoZ] = W.tornadoAt;
  else if (Array.isArray(W.tornadoAt)) {
    const tri = W.tornadoAt.filter((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite));
    if (tri.length) { world.tornadoXKeys = { ease: 'smooth', keys: tri.map(([t, x]) => ({ t, v: x })) }; world.tornadoZKeys = { ease: 'smooth', keys: tri.map(([t, , z]) => ({ t, v: z })) }; }
  }
  if (Array.isArray(W.points)) { world.route = 'custom'; world.points = W.points; }
  const shots = [], titles = [], lines = [];
  let Tf = 0, Tw = 0;
  const all = (Array.isArray(s.scenes) ? s.scenes : [{ shots: s.shots }]).flatMap((sc) => (Array.isArray(sc && sc.shots) ? sc.shots.map((x, i) => ({ ...x, heading: i === 0 ? sc.heading : null })) : []));
  if (!all.length) throw new Error('compileScript: brak ujęć (scenes[].shots[] albo shots[])');
  all.forEach((x, k) => {
    const size = SIZES[String(x.shot || x.size || '').toUpperCase()] ? String(x.shot || x.size).toUpperCase() : SIZE_ALIAS[low(x.shot || x.size)] || 'MS';
    const on = Object.hasOwn(SUBJECTS, x.on) ? x.on : 'car';
    const rig = FROM[low(x.from)] || pickRig(size, on);
    if (x.from && !FROM[low(x.from)]) note(k, `nie znam „${x.from}” — ${rig}`);
    const dur = Number.isFinite(x.dur) && x.dur > 0.2 ? x.dur : 4;
    const side = low(x.side), angle = low(x.angle), move = low(x.move), sg = side === 'right' || side === 'prawa' ? -1 : 1;
    const params = {}, anim = {};
    const height = angle === 'low' || angle === 'żabi' ? 0.45 : angle === 'high' || angle === 'z góry' ? 4.5 : angle === 'bird' || angle === 'z lotu ptaka' ? 40 : null;
    if (rig === 'tracking') { params.side = sg * (size === 'WS' || size === 'EWS' ? 14 : size === 'MLS' ? 10 : 7); if (height != null) params.height = Math.min(3, height); if (side === 'front' || side === 'przód') params.lead = 8; if (side === 'behind' || side === 'tył') params.lead = -8; }
    if (rig === 'tripod') { params.side = sg * (size === 'EWS' ? 40 : size === 'WS' ? 18 : 9); params.pan = move === 'static' || move === 'statyczne' ? 0 : 1; if (height != null) params.height = Math.min(6, height); }
    if (rig === 'drone') { params.height = height && height > 10 ? height : size === 'EWS' ? 60 : 25; params.dist = size === 'EWS' ? 120 : 35; params.orbit = move === 'orbit' || move === 'okrążanie' ? 12 : 4; params.angle = side === 'front' || side === 'przód' ? 20 : -160; }
    if (rig === 'crane') { params.side = sg * 9; }
    if (rig === 'hood') { params.back = on === 'driver' || on === 'passenger' ? 1 : 0; params.x = on === 'passenger' ? -0.25 : on === 'driver' ? 0.25 : 0; }
    if (rig === 'pov') { params.look = Number.isFinite(x.look) ? x.look : 0; if (on === 'tornado') frame.push({ k, aimTornado: true }); }
    if (rig === 'handheld') { params.side = sg * 4.5; }
    // ruch kamery: najazd / odjazd (bliżej — dalej), zoom (ogniskowa), kran w górę, okrążanie
    if (/push|najazd/.test(move) && Number.isFinite(params.side)) anim['params.side'] = { ease: 'smooth', keys: [{ t: 0, v: params.side }, { t: dur, v: params.side * 0.55 }] };
    if (/pull|odjazd/.test(move) && Number.isFinite(params.side)) anim['params.side'] = { ease: 'smooth', keys: [{ t: 0, v: params.side * 0.55 }, { t: dur, v: params.side }] };
    let focal = Number.isFinite(x.lens) ? x.lens : LENS[low(x.lens)] || null;
    if (!focal) frame.push({ k, size, on });
    else if (/zoom-in|zoom in|wjazd/.test(move)) anim['lens.focal'] = { ease: 'smooth', keys: [{ t: 0, v: focal }, { t: dur, v: focal * 1.8 }] };
    else if (/zoom-out|zoom out/.test(move)) anim['lens.focal'] = { ease: 'smooth', keys: [{ t: 0, v: focal * 1.8 }, { t: dur, v: focal }] };
    if (/crane|kran/.test(move) && rig !== 'crane') note(k, 'ruch „kran w górę” wymaga urządzenia kran (from: "crane")');
    // ostrość: auto albo przeciąganie „a>b” (m) w pierwszej połowie ujęcia
    const lens = { focal: focal || 35, stop: Number.isFinite(x.stop) ? x.stop : size === 'CU' || size === 'ECU' || size === 'MCU' ? 2 : 4, focus: 'auto' };
    const rack = typeof x.focus === 'string' && x.focus.match(/([\d.]+)\s*>\s*([\d.]+)/);
    if (rack) { lens.focus = +rack[1]; anim['lens.focus'] = { ease: 'smooth', keys: [{ t: Math.min(0.4, dur * 0.1), v: +rack[1] }, { t: dur * 0.5, v: +rack[2] }] }; }
    else if (Number.isFinite(x.focus)) lens.focus = x.focus;
    const grade = GRADES[low(x.grade)] || (x.grade && typeof x.grade === 'object' ? x.grade : {});
    const tin = low(x.in), tout = low(x.out);
    const shot = { name: x.name || `${SIZES[size].label.split(' (')[0]} — ${SUBJECTS[on].toLowerCase()}`, dur, rig, params, lens, grade, anim,
      in: { type: /dissolve|przenik/.test(tin) ? 'dissolve' : /fade|czer/.test(tin) ? 'fade' : 'cut', dur: Number.isFinite(x.inDur) ? x.inDur : /fade|czer/.test(tin) ? 1.2 : 1 },
      out: { type: /fade|czer/.test(tout) ? 'fade' : 'cut', dur: Number.isFinite(x.outDur) ? x.outDur : 1.5 } };
    if (Number.isFinite(x.at)) { shot.world = x.at; Tw = x.at; }
    if (rig === 'path' && Array.isArray(x.path)) shot.path = x.path;
    shots.push(shot);
    for (const l of Array.isArray(x.say) ? x.say : []) if (l && typeof l.text === 'string') lines.push({ who: l.who === 'passenger' ? 'passenger' : 'driver', at: Tw + (Number.isFinite(l.at) ? l.at : 0.3), text: l.text, mood: l.mood || 'none', sub: l.sub !== false });
    if (typeof x.title === 'string') titles.push({ text: x.title, at: Tf + 0.5, dur: Math.max(1.5, dur - 1), kind: 'title' });
    if (typeof x.caption === 'string' || x.heading) titles.push({ text: x.caption || x.heading, at: Tf + 0.4, dur: Math.min(3, dur - 0.5), kind: 'caption' });
    if (typeof x.credits === 'string') titles.push({ text: x.credits, at: Tf + 0.5, dur: Math.max(1.5, dur - 1), kind: 'credits' });
    Tf += dur; Tw += dur;
  });
  const project = { title: s.title || 'Scenariusz', fps: s.fps || 24, aspect: s.aspect || '2.39', sensor: s.sensor || 's35', angle: s.angle ?? 180, world, shots, titles, lines, audio: s.audio || SAMPLE.audio };
  note(null, `${shots.length} ujęć, ${Tf.toFixed(1)} s; ${frame.filter((f) => f.size).length} do samokadrowania, ${lines.length} kwestii, ${titles.length} napisów.`);
  return { project, notes, frame };
}

// ogniskowa (mm), przy której temat o planie size zajmuje kadr z odległości d (m): wysokość kadru = plan,
// f = wysokość kadru na sensorze × d / wysokość kadru w świecie
export function focalFor(size, on, d, sensorFrameH) {
  const kind = on === 'driver' || on === 'passenger' ? 'person' : on === 'tornado' ? 'tornado' : 'car';
  const h = SIZES[size] ? SIZES[size][kind] : SIZES.MS[kind];
  return Math.max(10, Math.min(600, Math.round(sensorFrameH * d / h)));
}

export const SCRIPT_SAMPLE = {
  title: 'Scenariusz — próba', fps: 24, aspect: '2.39',
  world: { weather: 'overcast', tornado: 0.8, route: 'road', start: 600, speed: [[0, 0], [4.2, 0], [7, 50], [20, 70]], enter: 0.6, cast: { driver: { on: true }, passenger: { on: true } } },
  scenes: [
    { heading: 'Wieś pod Warszawą, popołudnie', shots: [
      { shot: 'EWS', on: 'car', from: 'drone', move: 'orbit', in: 'fade', dur: 4.2, title: 'ŁOWCY BURZ', grade: 'cold' },
      { shot: 'MS', on: 'driver', dur: 3.5, say: [{ who: 'driver', text: 'Jedziemy za nią.', at: 0.6 }] },
      { shot: 'MS', on: 'car', from: 'tracking', side: 'left', move: 'push-in', dur: 4 },
      { shot: 'CU', on: 'passenger', dur: 3.5, focus: '0.8>1.7', say: [{ who: 'passenger', text: 'Tam… patrz!', mood: 'surprised', at: 0.5 }] },
      { shot: 'WS', on: 'tornado', from: 'pov', look: -40, dur: 4.5, out: 'fade', grade: 'dramatic' },
    ] },
  ],
};
