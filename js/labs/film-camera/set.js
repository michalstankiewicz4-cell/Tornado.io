// Plan zdjęciowy kamery filmowej i studia: wiejska droga (StreetKit), drzewa (PlantKit, instancje), FSO Polonez 1500
// jadący równo prawym pasem w kółko po odcinku 1600 m, trąba na polach ok. 900 m od drogi. Wszystko, co się rusza,
// ustawia się z czasu świata (setWorld(t)) — podklatki pytają o dowolną chwilę.
// createSet(stage, { speed() → km/h, lights() → bool, paint, z0 }) → { car, tornado, TWIST, tornadoPath, tornadoPos, LANE, wind, subject(t), setWorld(t),
//   reset(t), ctx (dla ujęć RigKit), eye, setPaint(i), stepTornado(dt, camera), engineAt(v), sounds(worldTime),
//   drive({ route, speedKeys, start }) — kierowca: trasa przez punkty [[x, z]…] (null — prosto prawym pasem, w kółko)
//   i prędkość z klatek kluczowych (km/h w czasie świata, ujemna — cofanie; null — stała speed()); start — metry od
//   początku trasy w chwili 0; speedAt(t) (m/s); cast — obsada (cast.js), script({ actors, enter, lines }) — ludzie,
//   wsiadanie kierowcy (czas świata albo null — siedzi) i kwestie [{ who, at (czas świata), text, mood }] z planem
//   wypowiedzi (VoiceKit planBabble); pov(on) — ukrycie głowy kierowcy dla ujęcia z jego oczu }
// Kierowca: droga z całki prędkości, położenie i kierunek ze ścieżki (PathKit), skręt kół z krzywizny (Ackermann
// w RoadKit: kąt = atan(rozstaw osi · krzywizna)), światła stopu przy hamowaniu i cofania przy jeździe wstecz (RoadKit).
import * as THREE from '../../../vendor/three/three.module.js';
import { groundDisc } from '../../world/ground.js';
import { buildStreet, PROFILES } from '../../models/streets/streetkit.js';
import { growPlant, plantMaterials, windUniforms } from '../../models/plants/plantkit.js';
import { build as buildPolonez, info as POLONEZ } from '../../models/road/cars/polonez.js';
import { createTornado } from '../../envs/sky/tornado.js';
import { WEATHER } from '../../core/stage.js';
import { makePath } from '../../render/film/path.js';
import { sample, integral } from '../../render/film/anim.js';
import { createCast, ENTER_DUR, ACTOR_DEFAULT } from './cast.js';
import { speak } from '../../audio/speech/speechkit.js';

export { POLONEZ };
const LOOP = 1600, HALF = LOOP / 2;   // odcinek jazdy w kółko (droga ma ±900 m)
// silnik Poloneza: obroty z prędkości przez skrzynię (przełożenia przybliżone, 4 biegi) i przekładnię główną;
// bieg najwyższy, przy którym obroty nie spadają poniżej 1600/min
const GEARS = [3.75, 2.2, 1.4, 1.0], FINAL = 4.1, WHEEL_R = 0.288;
export function engineAt(speed) {
  const E = POLONEZ.sounds.engine;
  if (speed < 0.5) return { rpm: E.idle, load: 0.1, cylinders: E.cylinders };
  const wheelRpm = speed / (2 * Math.PI * WHEEL_R) * 60;
  let rpm = wheelRpm * GEARS[0] * FINAL;
  for (let i = 0; i < GEARS.length; i++) { rpm = wheelRpm * GEARS[i] * FINAL; if (i === GEARS.length - 1 || wheelRpm * GEARS[i + 1] * FINAL < 1600) break; }
  return { rpm: Math.min(E.redline, rpm), load: 0.35, cylinders: E.cylinders };
}

// z0 — gdzie jest auto w chwili 0 (m wzdłuż drogi)
export function createSet(stage, { speed = () => 60, lights = () => true, paint = 0, z0 = -70 } = {}) {
  const Z0 = z0;
  const { scene } = stage;
  // grunt minimalnie pod drogą (obie na y = 0 migotały — droga przegrywała z gruntem w głębi)
  { const gd = groundDisc(1200, 3); gd.position.y = -0.03; scene.add(gd); }
  const LANE = -PROFILES.village.laneW / 2;   // prawy pas przy jeździe w +Z (+X to lewa strona auta)
  scene.add(buildStreet([[0, -900], [0, 900]], PROFILES.village).group);
  // drzewa przy drodze: kilka odmian (brzoza, dąb, sosna), każda jako instancje — wiatr z czasu klatki
  const wind = windUniforms(); wind.uWind.value = 0.7;
  {
    const rnd = (() => { let s = 7; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
    const kinds = [['birch', 2], ['oak', 2], ['pine', 2]], spots = [];
    for (let i = 0; i < 160; i++) { const sd = rnd() < 0.5 ? -1 : 1; spots.push([sd * (14 + rnd() * 140 * rnd()), -880 + rnd() * 1760, rnd() * 6.283, 0.8 + rnd() * 0.45]); }
    let n = 0;
    for (const [sp, vars] of kinds) {
      const mats = plantMaterials(sp, wind);
      for (let k = 0; k < vars; k++) {
        const g = growPlant(sp, { seed: 31 + k * 17 + sp.length, size: 1, detail: 0.8 }), mine = spots.filter((_, i) => i % (kinds.length * vars) === n); n++;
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
  const car = buildPolonez({ paint: POLONEZ.paints[paint] ? POLONEZ.paints[paint][1] : POLONEZ.paints[0][1] }); scene.add(car.group);
  const eye = new THREE.Vector3(POLONEZ.seat.x, 1.19, -0.2);   // oczy kierowcy w układzie nadwozia (siedzisko 0,62 m + tułów i głowa)
  const cast = createCast(car, POLONEZ);
  let SC = { enter: null, lines: [], key: '' };
  // obsada i scenariusz akcji; kwestie mówione SpeechKit (polska wymowa z reguł, głos aktora: wysokość i krtań) —
  // jedne głoski dla dźwięku i ust (plan zgodny z LipsyncKit); ta sama kwestia i głos — z pamięci podręcznej
  const said = new Map();
  function script({ actors = { driver: ACTOR_DEFAULT, passenger: { ...ACTOR_DEFAULT, on: false } }, enter = null, lines = [] } = {}) {
    const key = JSON.stringify(actors);
    if (key !== SC.key) { cast.build('driver', actors.driver); cast.build('passenger', actors.passenger); }
    SC = { key, enter, lines: lines.map((l) => {
      const a = actors[l.who] || ACTOR_DEFAULT, voice = { hz: a.hz, size: Math.min(1.3, a.size) }, k = l.text + '|' + JSON.stringify(voice);
      if (!said.has(k)) { if (said.size > 200) said.clear(); said.set(k, speak(l.text, voice)); }
      const r = said.get(k);
      return { ...l, voice, plan: r.plan, speech: { samples: r.samples, sr: r.sr } };
    }), actors };
  }
  script({});
  let povOn = false;
  function pov(on) { if (on === povOn) return; povOn = on; const d = cast.actors.driver; if (d && d.c.face) d.c.face.group.visible = !on; }
  const tornado = createTornado(scene);
  const TWIST = [-520, 760];   // trąba domyślnie na polach z przodu po lewej, ok. 900 m od drogi
  // położenie trąby w czasie świata: klucze x (od osi drogi, m; ujemne — po lewej przy jeździe w +z) i z (wzdłuż drogi)
  let TW = { x: TWIST[0], z: TWIST[1], xk: null, zk: null };
  const twAt = [TWIST[0], TWIST[1]];
  function tornadoPath({ x = TWIST[0], z = TWIST[1], xKeys = null, zKeys = null } = {}) { TW = { x, z, xk: xKeys && xKeys.keys && xKeys.keys.length ? xKeys : null, zk: zKeys && zKeys.keys && zKeys.keys.length ? zKeys : null }; tornadoPos(0); }
  function tornadoPos(t) { twAt[0] = TW.xk ? sample(TW.xk, t) : TW.x; twAt[1] = TW.zk ? sample(TW.zk, t) : TW.z; return twAt; }
  // kierowca: trasa i prędkość
  const STRAIGHT = [[LANE, -HALF], [LANE, HALF]];
  let D = null;
  function drive({ route = null, speedKeys = null, start = null } = {}) {
    const pts = Array.isArray(route) && route.length >= 2 ? route : STRAIGHT;
    const path = makePath(pts), loop = pts === STRAIGHT;
    const keys = speedKeys && speedKeys.keys && speedKeys.keys.length ? speedKeys : null;
    D = { path, loop, keys, dist: keys ? integral(keys, 1 / 3.6) : null, s0: start ?? (loop ? Z0 + HALF : 0) };
  }
  drive({});
  const speedAt = (t) => { const v0 = D.keys ? sample(D.keys, t) / 3.6 : speed() / 3.6; if (D.loop) return v0; const s = D.s0 + (D.dist ? D.dist(t) : v0 * t); return (s <= 0 && v0 < 0) || (s >= D.path.length && v0 > 0) ? 0 : v0; };
  const distAt = (t) => D.s0 + (D.dist ? D.dist(t) : speed() / 3.6 * t);   // droga (m) — także dla obrotu kół
  const along = (t) => { const s = distAt(t); return D.loop ? ((s % LOOP) + LOOP) % LOOP : Math.max(0, Math.min(D.path.length, s)); };
  const subj = { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1) }, q = { position: new THREE.Vector3(), tangent: new THREE.Vector3() };
  const subject = (t) => { D.path.at(along(t), q); subj.position.copy(q.position).setY(0.72); subj.forward.copy(q.tangent).setY(0).normalize(); return subj; };
  let lastT = 0;
  // świat w chwili t: auto na trasie, kierunek ze stycznej, skręt z krzywizny, koła obrócone o przejechaną drogę,
  // zawieszenie, wiatr w drzewach
  function setWorld(t) {
    const s = along(t); D.path.at(s, q);
    car.group.position.set(q.position.x, 0, q.position.z); car.group.rotation.y = Math.atan2(q.tangent.x, q.tangent.z);
    const k = D.loop ? 0 : D.path.curvature(s), steer = Math.atan(POLONEZ.wheelbase * k) / 0.62;   // 0.62 — największy skręt RoadKit (steerMax)
    car.update(t, Math.max(0, Math.min(0.05, t - lastT)), { speed: speedAt(t), steer, contact: () => 0, lights: lights() });
    lastT = t;
    // ludzie: kierownica z kołami, wsiadanie, kwestie (usta w chwili t)
    const talk = {};
    for (const l of SC.lines) if (t >= l.at - 0.2 && t <= l.at + l.plan.end + 0.4) talk[l.who] = { plan: l.plan, at: l.at, mood: l.mood };
    for (const l of SC.lines) if (t >= l.at - 0.2 && t <= l.at + l.plan.end + 1.2 && !talk[l.who]) talk[l.who] = { plan: { ev: [], end: 0 }, at: l.at, mood: l.mood };
    cast.pose(t, { steer: Math.max(-1, Math.min(1, steer)), enter: SC.enter == null ? 1 : Math.max(0, Math.min(1, (t - SC.enter) / ENTER_DUR)), talk });
    const rolled = D.loop ? distAt(t) : Math.max(0, Math.min(D.path.length, distAt(t)));
    for (const w of car.wheels) w.spin.rotation.x = rolled / w.R;
    car.group.updateMatrixWorld(true);
    wind.uTime.value = t;
    tornadoPos(t);
  }
  const ctx = { subject, get body() { return car.body; }, eye };
  const envOf = () => ({ at: twAt, groundAt: () => 0, isWater: () => false, light: stage.light ? Math.min(1, stage.light.day + 0.2) : 1, fog: scene.fog });
  return {
    car, tornado, TWIST, tornadoPath, tornadoPos, LANE, wind, eye, ctx, subject, setWorld, engineAt, drive, speedAt, cast, script, pov, get lines() { return SC.lines; },
    reset(t = 0) { lastT = t; },
    setPaint(i) { if (POLONEZ.paints[i]) car.setPaint(POLONEZ.paints[i][1]); },
    setTornado(s) { tornado.set(s > 0 ? { strength: s, kind: 'land' } : null); },
    stepTornado(dt, camera) { tornado.update(dt, camera, envOf()); },
    // dźwięki planu dla ścieżki dźwiękowej (js/render/film/sound.js): world(t) — czas świata w chwili t filmu;
    // gains: { engine, wind, tornado } — głośności ścieżek (0 — bez)
    // kwestie dla ścieżki dźwiękowej: filmOf(czas świata) → chwila filmu, w której kwestia zaczyna się w kadrze (albo null),
    // world(t) — czas świata w chwili t filmu; głos z miejsca głowy mówiącego (z położenia auta, bez liczenia pozy)
    voices(world, filmOf, gain = 1) {
      const out = [];
      for (const l of SC.lines) {
        const start = filmOf(l.at); if (start == null) continue;
        const local = new THREE.Vector3(l.who === 'driver' ? POLONEZ.seat.x : -POLONEZ.seat.x, 1.17, -0.1);
        out.push({ start, text: l.text, plan: l.plan, speech: l.speech, gain: 2.2 * gain, ref: 1.5,
          at: (t) => { const s0 = subject(world(t)), side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), s0.forward).normalize();
            return s0.position.clone().setY(0).addScaledVector(side, local.x).addScaledVector(s0.forward, local.z).setY(local.y); } });
      }
      return out;
    },
    sounds(world, { weather = 'fair', tornado: tw = 0, gains = {} } = {}) {
      const w0 = WEATHER[weather] || WEATHER.fair, g = { engine: 1, wind: 1, tornado: 1, ...gains }, out = [];
      if (g.engine > 0) out.push({ sound: 'engine', params: (t) => engineAt(Math.abs(speedAt(world(t)))), at: (t) => subject(world(t)).position.clone().setY(0.6).addScaledVector(subj.forward, 1.5), ref: 6, gain: 0.9 * g.engine });
      if (g.wind > 0) out.push({ sound: 'wind', params: () => ({ strength: Math.min(1, w0.wind / 22), gusts: 0.6 }), gain: 0.5 * g.wind });
      if (tw > 0 && g.tornado > 0) out.push({ sound: 'wind', params: () => ({ strength: 1, gusts: 0.3 }), at: (t) => { const p = tornadoPos(world(t)); return new THREE.Vector3(p[0], 30, p[1]); }, ref: 120 * tw, gain: 1.4 * g.tornado });
      return out;
    },
  };
}
