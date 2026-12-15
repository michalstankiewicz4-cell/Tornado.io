// Silnik filmu: plan zdjęciowy (js/labs/film-camera/set.js), klatka montażu w chwili T filmu (ujęcia z klatkami
// kluczowymi, przenikanie, korekcja, czerń, napisy — ShootKit, CompositeKit), ścieżka dźwiękowa offline (SoundtrackKit)
// i zapis do MP4 (RecordKit). Wspólny dla studia filmowego (labs/film-studio.html) i playera (tools/player.html).
// createFilmEngine(view, { project(), inset() → px zasłonięte na dole widoku }) → { stage, set, scene, camera, renderer,
//   load(P) — świat z projektu, L, total, filmOf(w), titlesAt, renderAt(T, { add, out, samples, res }),
//   poseAt(T) — kamera bez rysowania, soundtrack({ poses, fades, worlds }) / soundtrackFor() → AudioBuffer,
//   record({ width, height, samples, bitrate, audio, signal, onProgress, onAudio }) → wynik RecordKit z rozmiarem }
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage } from '../../core/stage.js';
import { createSet } from '../film-camera/set.js';
import { SENSORS, ASPECTS, frameOnSensor, apertureDiameter, exposureTime } from '../../render/film/lens.js';
import { createShoot } from '../../render/film/shoot.js';
import { RIGS } from '../../render/film/rigs.js';
import { createComposite } from '../../render/film/composite.js';
import { layout, at, duration, drawTitles, routeOf, shotAt } from '../../render/film/edit.js';
import { sample } from '../../render/film/anim.js';
import { recordMovie } from '../../render/film/record.js';
import { renderSoundtrack } from '../../render/film/sound.js';

const NEAR = 0.05, FAR = 4000;
export function createFilmEngine(view, { project, inset = () => 0 }) {
  const P = () => project();
  const stage = createStage(view, { far: FAR });
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.autoUpdate = false;   // mapa cienia raz na wywołanie ShootKit (pierwsza podklatka)
  const set = createSet(stage, { speed: () => P().world.speed, lights: () => P().world.lights, paint: P().world.paint, z0: -300 });
  const shootA = createShoot(renderer), shootB = createShoot(renderer), comp = createComposite(renderer);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let L = layout(P()), total = duration(P()), lastTw = -1;

  // świat z projektu: niebo, trąba, lakier, kierowca na trasie, obsada i kwestie
  function load() {
    const p = P(); L = layout(p); total = duration(p); lastTw = -1;
    stage.setSky({ weather: p.world.weather, sunEl: p.world.sunEl, sunAz: p.world.sunAz }); set.setTornado(p.world.tornado); set.setPaint(p.world.paint);
    set.drive({ route: routeOf(p.world), speedKeys: p.world.speedKeys, start: p.world.start });
    set.script({ actors: p.world.actors, enter: p.world.enter, lines: p.lines });
    set.tornadoPath({ x: p.world.tornadoX, z: p.world.tornadoZ, xKeys: p.world.tornadoXKeys, zKeys: p.world.tornadoZKeys });
  }
  const relayout = () => { L = layout(P()); total = duration(P()); };
  // chwila filmu, w której akcja (czas świata w) jest w kadrze po raz pierwszy (albo null)
  const filmOf = (w) => { const x = L.find((y) => w >= y.world && w < y.world + y.shot.dur); return x ? x.start + (w - x.world) : null; };
  // napisy z kwestii (sub): od chwili filmu, w której kwestia zaczyna się w kadrze, przez czas wypowiedzi
  const lineTitles = () => set.lines.filter((l) => l.sub).map((l) => ({ text: l.text, at: filmOf(l.at), dur: l.plan.end + 0.7, kind: 'subtitle' })).filter((t) => t.at != null);
  function tornadoAt(world) { const p = P(), v = p.world.tornadoKeys ? sample(p.world.tornadoKeys, world) : p.world.tornado; if (Math.abs(v - lastTw) > 1e-3) { set.setTornado(v); lastTw = v; } return v; }

  // kadr filmu w widoku (nad tym, co zasłania dół) albo cały plik (nagranie)
  function frameRect(out) {
    if (out) return { vw: out.w, vh: out.h, x: 0, y: 0, w: out.w, h: out.h };
    const vs = stage.size(), H = Math.max(40, vs.h - inset()), a = ASPECTS[P().aspect].a, va = vs.w / H;
    const w = va > a ? H * a : vs.w, h = va > a ? H : vs.w / a;
    return { vw: vs.w, vh: vs.h, x: (vs.w - w) / 2, y: (H - h) / 2, w, h };
  }
  // połowa kąta widoku (cały widok) i przesunięcie środka dla ogniskowej ujęcia
  function optics(R, shot) {
    const p = P(), a = ASPECTS[p.aspect].a, sen = frameOnSensor(SENSORS[p.sensor], a), tanWf = sen.w / 2 / shot.lens.focal, tanHf = tanWf / a;
    const tanW = tanWf * R.vw / R.w, tanH = tanHf * R.vh / R.h, dy = R.y + R.h / 2 - R.vh / 2, dx = R.x + R.w / 2 - R.vw / 2;
    return { tanW, tanH, cx: -dx * 2 * tanW / R.vw, cy: dy * 2 * tanH / R.vh };
  }
  const poseOf = (shot, world) => { set.setWorld(world); return RIGS[shot.rig].pose(world, set.ctx, { ...shot.params, points: shot.params.points }); };
  function focusOf(shot, world, p) {
    if (shot.lens.focus !== 'auto') return shot.lens.focus;
    const R = RIGS[shot.rig]; if (R.focusAt) return Math.max(0.3, R.focusAt(world, set.ctx, shot.params, p));
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(p.quaternion);
    return Math.max(0.3, set.subject(world).position.clone().sub(p.position).dot(f));
  }
  function shootOne(shoot, v, R, add, samples) {
    // ujęcie z klatek kluczowych w chwili klatki; podklatki — w swojej chwili (ruch urządzenia rozmywa się poprawnie)
    const base = v.shot, shot = shotAt(base, v.local); set.pov(shot.rig === 'pov');   // z oczu kierowcy — bez jego głowy
    const O = optics(R, shot), p = poseOf(shot, v.world), focus = focusOf(shot, v.world, p);
    return { n: shoot.render(scene, {
      t: v.world, exposure: exposureTime(P().angle, P().fps), samples, add, maxAdd: 256,
      aperture: apertureDiameter(shot.lens.focal, shot.lens.stop), focus, ...O, near: NEAR, far: FAR,
      pose: (tt) => poseOf(shotAt(base, v.local + tt - v.world), tt), onSub: (c, first) => { stage.sky.position.copy(c.position); if (first) renderer.shadowMap.needsUpdate = true; },
    }), p, O, focus, shot };
  }
  // klatka filmu w chwili T: o — { add (doszlifowanie), out ({ w, h } — plik), samples, res (ułamek rozdzielczości podglądu) }
  function renderAt(T, { add = false, out = null, samples = 4, res = 1 } = {}) {
    const p = P(), R = frameRect(out), r = at(p, T, L), pr = out ? 1 : renderer.getPixelRatio();
    const bw = Math.round(R.vw * pr * (out ? 1 : res)), bh = Math.round(R.vh * pr * (out ? 1 : res));
    shootA.resize(bw, bh); if (r.b) shootB.resize(bw, bh);
    tornadoAt(r.a.world); set.tornadoPos(r.a.world); set.stepTornado(0, camera);   // trąba w miejscu z chwili akcji (także po przewinięciu)
    if (window.LabPerf) window.LabPerf.begin(renderer);
    if (r.b) shootOne(shootB, r.b, R, add, samples);
    const A = shootOne(shootA, r.a, R, add, samples);
    // kamera sceny w pozycji ujęcia A: słońce na ekranie, kopuła nieba, cień wokół auta
    camera.position.copy(A.p.position); camera.quaternion.copy(A.p.quaternion); camera.updateMatrixWorld(true);
    camera.projectionMatrix.makePerspective((-A.O.tanW + A.O.cx) * NEAR, (A.O.tanW + A.O.cx) * NEAR, (A.O.tanH + A.O.cy) * NEAR, (-A.O.tanH + A.O.cy) * NEAR, NEAR, FAR);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    stage.prepare(camera); stage.follow(set.subject(r.a.world).position, 70);
    comp.render(shootA.texture, r.a.shot.grade, r.b ? shootB.texture : null, r.b ? r.b.shot.grade : null, r.mix, r.fade, bw, bh);
    stage.look.render(comp.show, qCam);
    // napisy w kadrze (w pikselach płótna)
    const db = renderer.getDrawingBufferSize(new THREE.Vector2()), k = db.x / R.vw;
    if (comp.overlay(db.x, db.y, (g) => drawTitles(g, { x: R.x * k, y: R.y * k, w: R.w * k, h: R.h * k }, { titles: p.titles.concat(lineTitles()) }, T))) comp.drawOverlay();
    if (window.LabPerf) window.LabPerf.end(renderer);
    return { r, A, R, pose: A.p, fade: r.fade, k: r.k, samples: shootA.count };
  }
  // kamera ujęcia w chwili T bez rysowania (słuchacz ścieżki dźwiękowej, lekarz filmu)
  function poseAt(T) { const r = at(P(), T, L), shot = shotAt(r.a.shot, r.a.local); return { pose: poseOf(shot, r.a.world), r, shot }; }
  // ścieżka dźwiękowa: słuchacz w kamerze każdej klatki, akcja w czasie świata ujęcia, cisza razem z czernią
  function soundtrack({ poses, fades, worlds }) {
    const p = P(), fps = p.fps, idx = (tt) => Math.max(0, Math.min(poses.length - 1, Math.floor(tt * fps + 1e-6)));
    return renderSoundtrack({ duration: poses.length / fps, listener: (tt) => poses[idx(tt)], gain: (tt) => 1 - fades[idx(tt)],
      sources: set.sounds((tt) => worlds[idx(tt)], { weather: p.world.weather, tornado: p.world.tornado, gains: p.audio }),
      voices: p.audio.voice > 0 ? set.voices((tt) => worlds[idx(tt)], filmOf, p.audio.voice) : [] });
  }
  // ścieżka dźwiękowa całego filmu bez rysowania (player: dźwięk liczony z góry, kilka sekund)
  function soundtrackFor() {
    const p = P(), n = Math.max(1, Math.round(total * p.fps)), poses = [], fades = [], worlds = [];
    set.reset(L[0].world);
    for (let i = 0; i < n; i++) { const f = poseAt(i / p.fps); poses.push({ position: f.pose.position.clone(), quaternion: f.pose.quaternion.clone() }); fades.push(f.r.fade); worlds.push(f.r.a.world); }
    return soundtrack({ poses, fades, worlds });
  }
  // cały film do MP4: renderer w wymiarach pliku, klatka po klatce, potem dźwięk; potem widok wraca
  async function record({ width, height, samples = 16, bitrate = 16e6, audio = true, signal = null, onProgress = null, onAudio = null }) {
    const p = P(), fps = p.fps, n = Math.max(1, Math.round(total * fps)), pr = renderer.getPixelRatio();
    const rec = { poses: [], fades: [], worlds: [] };
    renderer.setPixelRatio(1); renderer.setSize(width, height, false); stage.look.resize(width, height);
    try {
      set.reset(L[0].world);
      return await recordMovie({ width, height, fps, frames: n, bitrate, signal, onProgress,
        drawFrame(i) {
          const T = i / fps; set.stepTornado(i ? 1 / fps : 0, camera);
          const f = renderAt(T, { out: { w: width, h: height }, samples });
          rec.poses.push({ position: f.pose.position.clone(), quaternion: f.pose.quaternion.clone() }); rec.fades.push(f.fade); rec.worlds.push(f.r.a.world);
          return renderer.domElement;
        },
        audio: audio ? () => { if (onAudio) onAudio(); return soundtrack(rec); } : null,
      });
    } finally { renderer.setPixelRatio(pr); stage.resize(); }
  }
  return {
    stage, set, scene, camera, renderer, shootA, shootB, comp,
    load, relayout, get L() { return L; }, get total() { return total; }, filmOf, lineTitles, renderAt, poseAt, soundtrack, soundtrackFor, record, frameRect,
    stepTornado: (dt) => set.stepTornado(dt, camera),
  };
}
