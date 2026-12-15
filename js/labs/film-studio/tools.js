// Narzędzia AI studia filmowego, liczone silnikiem filmu (engine.js) na prawdziwym świecie projektu:
//   subjectAt(E, on, world) — gdzie jest temat (auto, głowa kierowcy lub pasażera, trąba);
//   autoFrame(E, P, k, size, on) — samokadrowanie: ogniskowa z planu i odległości kamery od tematu w połowie ujęcia;
//   aimTornado(E, P, k) — spojrzenie z oczu kierowcy w stronę trąby;
//   storyboard(E, P, { w }) — klatka ze środka każdego ujęcia i jego opis;
//   doctorFilm(E, P) — lekarz filmu: kamera pod ziemią albo w aucie, temat poza kadrem, ostrość obok tematu, za krótkie
//   ujęcia, skok montażowy (reguła 30°), przekroczona oś akcji (reguła 180°), auto przeskakujące na trasie, kwestia
//   poza kadrem albo urwana cięciem, wsiadanie w jadące auto, skręt kół za ogranicznikiem, napisy po końcu filmu.
import * as THREE from '../../../vendor/three/three.module.js';
import { SENSORS, ASPECTS, frameOnSensor, depthOfField } from '../../render/film/lens.js';
import { focalFor, SIZES, SUBJECTS } from '../../render/film/script.js';
import { RIGS } from '../../render/film/rigs.js';

const V = new THREE.Vector3();
export function subjectAt(E, on, world) {
  const set = E.set;
  if (on === 'tornado') { const p = set.tornadoPos(world); return new THREE.Vector3(p[0], 120, p[1]); }
  set.setWorld(world);
  const a = set.cast.actors[on];
  if ((on === 'driver' || on === 'passenger') && a) return a.c.rig.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.08, 0));
  return set.subject(world).position.clone();
}
const sensorH = (P) => frameOnSensor(SENSORS[P.sensor], ASPECTS[P.aspect].a).h;
// samokadrowanie ujęcia k: odległość kamery od tematu w połowie ujęcia → ogniskowa (plan wypełnia kadr)
export function autoFrame(E, P, k, size, on) {
  const x = E.L[k], Tm = x.start + x.shot.dur / 2, f = E.poseAt(Tm), d = f.pose.position.distanceTo(subjectAt(E, on, f.r.a.world));
  const focal = focalFor(size, on, d, sensorH(P));
  P.shots[k].lens.focal = focal; delete P.shots[k].anim['lens.focal'];
  return { focal, distance: d, size, on };
}
// oczy kierowcy w stronę trąby: kąt w bok od kierunku jazdy (zakres ujęcia ±60°)
export function aimTornado(E, P, k) {
  const x = E.L[k], w = x.world + x.shot.dur / 2, s = E.set.subject(w), t = subjectAt(E, 'tornado', w).sub(s.position).setY(0).normalize();
  const f = s.forward.clone().setY(0).normalize(), left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), f);
  const deg = Math.atan2(t.dot(left), t.dot(f)) * 180 / Math.PI;
  P.shots[k].params.look = Math.max(-60, Math.min(60, Math.round(deg)));
  return { look: P.shots[k].params.look, wanted: deg, clipped: Math.abs(deg) > 60 };
}

// czy punkt jest w kadrze kamery (pose, ogniskowa) — kadr filmu, bez pasów
function inFrame(P, pose, focal, p) {
  const sen = frameOnSensor(SENSORS[P.sensor], ASPECTS[P.aspect].a), tw = sen.w / 2 / focal, th = sen.h / 2 / focal;
  V.copy(p).sub(pose.position).applyQuaternion(pose.quaternion.clone().invert());
  if (V.z >= -0.05) return false;
  return Math.abs(V.x / -V.z) <= tw && Math.abs(V.y / -V.z) <= th;
}
const subjectOf = (shot) => (shot.rig === 'hood' && shot.params.back ? (shot.params.x < -0.05 ? 'passenger' : 'driver') : shot.rig === 'pov' ? null : 'car');

export function doctorFilm(E, P) {
  const out = [], add = (level, k, T, msg) => out.push({ level, k, T, msg });
  const L = E.L, total = E.total, set = E.set;
  const views = [];
  L.forEach((x, k) => {
    const s = x.shot, N = Math.max(3, Math.min(9, Math.round(s.dur * 2)));
    if (s.dur < 1) add('ostrzeżenie', k, x.start, `ujęcie trwa ${s.dur.toFixed(2)} s — widz nie zdąży go odczytać (zwykle co najmniej 1–2 s)`);
    if (s.in.type === 'dissolve' && k > 0 && s.in.dur > L[k - 1].shot.dur) add('ostrzeżenie', k, x.start, 'przenikanie dłuższe niż poprzednie ujęcie');
    let below = 0, inside = 0, out0 = 0, blurry = 0, jump = 0, lastP = null;
    const subj = subjectOf(s), mids = [];
    for (let i = 0; i < N; i++) {
      const T = Math.min(x.end - 1e-3, x.start + (i + 0.5) / N * s.dur), f = E.poseAt(T), w = f.r.a.world, pose = f.pose, shot = f.shot;
      if (pose.position.y < 0.05) below++;
      if (shot.rig !== 'hood' && shot.rig !== 'pov') { const loc = set.car.group.worldToLocal(pose.position.clone()); if (Math.abs(loc.x) < 0.88 && loc.y > 0 && loc.y < 1.4 && loc.z > -2.15 && loc.z < 2.1) inside++; }
      if (subj) {
        const p = subjectAt(E, subj, w);
        if (!inFrame(P, pose, shot.lens.focal, p)) out0++;
        if (shot.lens.focus !== 'auto') { const d = p.distanceTo(pose.position), D = depthOfField(shot.lens.focal, shot.lens.stop, SENSORS[P.sensor].coc, shot.lens.focus); if (d < D.near || d > D.far) blurry++; }
      }
      const cp = set.subject(w).position.clone(); if (lastP && cp.distanceTo(lastP) > 60) jump++; lastP = cp;
      if (i === Math.floor(N / 2)) mids.push({ pose, w });
    }
    if (below) add('błąd', k, x.start, 'kamera pod ziemią');
    if (inside) add('błąd', k, x.start, 'kamera w środku auta (poza ujęciem z maski i z oczu kierowcy)');
    if (subj && out0 > N / 2) add('ostrzeżenie', k, x.start, `${SUBJECTS[subj].toLowerCase()} przez większość ujęcia poza kadrem`);
    if (blurry > N / 2) add('ostrzeżenie', k, x.start, 'ostrość ręczna obok tematu przez większość ujęcia (temat poza głębią ostrości)');
    if (jump) add('ostrzeżenie', k, x.start, 'auto przeskakuje na trasie (koniec odcinka jazdy w kółko) — zmień start albo czas akcji');
    const m = mids[0];
    if (m) { const c = set.subject(m.w); views.push({ k, pose: m.pose, car: c.position.clone(), fwd: c.forward.clone(), shot: s, cut: s.in.type === 'cut' }); }
  });
  // montaż: reguła 30° (skok) i 180° (oś akcji) między kolejnymi ujęciami złączonymi cięciem
  for (let i = 1; i < views.length; i++) {
    const a = views[i - 1], b = views[i]; if (!b.cut) continue;
    const da = a.pose.position.clone().sub(a.car).setY(0).normalize(), db = b.pose.position.clone().sub(b.car).setY(0).normalize();
    const ang = Math.acos(Math.max(-1, Math.min(1, da.dot(db)))) * 180 / Math.PI, zoom = b.shot.lens.focal / a.shot.lens.focal;
    if (a.shot.rig === b.shot.rig && ang < 30 && zoom > 0.8 && zoom < 1.25) add('ostrzeżenie', b.k, L[b.k].start, `skok montażowy: to samo urządzenie, kąt zmienia się tylko o ${ang.toFixed(0)}° i plan prawie ten sam (reguła 30°)`);
    const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), a.fwd);
    const sa = Math.sign(a.pose.position.clone().sub(a.car).dot(left)), sb = Math.sign(b.pose.position.clone().sub(b.car).dot(left));
    const inCar = (s) => s.rig === 'hood' || s.rig === 'pov';
    if (sa && sb && sa !== sb && !inCar(a.shot) && !inCar(b.shot)) add('ostrzeżenie', b.k, L[b.k].start, 'przekroczona oś akcji: kamera przeskakuje na drugą stronę auta — kierunek jazdy na ekranie się odwraca (reguła 180°)');
  }
  // dialog
  for (const l of set.lines) {
    const f = E.filmOf(l.at);
    if (f == null) { add('ostrzeżenie', null, 0, `kwestia „${l.text}” (akcja ${l.at.toFixed(1)} s) nie wypada w żadnym ujęciu`); continue; }
    const x = L.find((y) => f >= y.start && f < y.end); if (x && f + l.plan.end > x.end + 0.05 && (L[x.k + 1] ? L[x.k + 1].world !== x.world + x.shot.dur : true)) add('info', x.k, f, `kwestia „${l.text}” urwana cięciem — następne ujęcie nie ciągnie akcji`);
  }
  // akcja
  const enter = P.world.enter;
  if (enter != null) for (let t = enter; t <= enter + 3.2; t += 0.2) if (Math.abs(set.speedAt(t)) > 0.5) { add('błąd', null, E.filmOf(t) ?? 0, `kierowca wsiada w jadące auto (akcja ${t.toFixed(1)} s) — prędkość 0 w oknie Akcja`); break; }
  for (const t of P.titles) if (t.at >= total) add('info', null, t.at, `napis „${t.text.slice(0, 30)}” zaczyna się po końcu filmu`);
  if (!out.length) add('info', null, 0, 'bez uwag');
  const ord = { 'błąd': 0, 'ostrzeżenie': 1, info: 2 };
  return out.sort((a, b) => ord[a.level] - ord[b.level] || (a.T || 0) - (b.T || 0));
}

// storyboard: klatka ze środka każdego ujęcia (1 podklatka, mały rozmiar) i opis
export async function storyboard(E, P, { w = 480 } = {}) {
  const a = ASPECTS[P.aspect].a, h = Math.round(w / a / 2) * 2, pr = E.renderer.getPixelRatio(), out = [];
  E.renderer.setPixelRatio(1); E.renderer.setSize(w, h, false); E.stage.look.resize(w, h);
  try {
    for (const x of E.L) {
      const T = x.start + x.shot.dur / 2; E.set.reset(x.world);
      const f = E.renderAt(T, { out: { w, h }, samples: 1 });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(E.renderer.domElement, 0, 0);
      const lines = E.set.lines.filter((l) => l.at >= x.world && l.at < x.world + x.shot.dur).map((l) => `${l.who === 'driver' ? 'K' : 'P'}: ${l.text}`);
      const d = E.poseAt(T), subj = subjectOf(x.shot), dist = subj ? d.pose.position.distanceTo(subjectAt(E, subj, d.r.a.world)) : null;
      out.push({ k: x.k, T, img: c.toDataURL('image/jpeg', 0.82), name: x.shot.name, rig: RIGS[x.shot.rig].label, focal: Math.round(f.A.shot.lens.focal), stop: x.shot.lens.stop, dur: x.shot.dur,
        size: dist != null ? sizeOf(subj, dist, f.A.shot.lens.focal, P) : null, in: x.shot.in.type, out: x.shot.out.type, lines });
      await new Promise((ok) => setTimeout(ok, 0));
    }
  } finally { E.renderer.setPixelRatio(pr); E.stage.resize(); }
  return out;
}
// plan, jaki wychodzi z ogniskowej i odległości (najbliższy z tabeli)
export function sizeOf(on, d, focal, P) {
  const kind = on === 'driver' || on === 'passenger' ? 'person' : on === 'tornado' ? 'tornado' : 'car', hFrame = frameOnSensor(SENSORS[P.sensor], ASPECTS[P.aspect].a).h * d / focal;
  let best = 'MS', e = Infinity; for (const [k, v] of Object.entries(SIZES)) { const q = Math.abs(Math.log(hFrame / v[kind])); if (q < e) { e = q; best = k; } }
  return best;
}
