// Obsada planu zdjęciowego: ludzie z LifeKit (Człowiek II z GameLaboratory, js/models/human/human.js) w Polonezie.
// Kierowca siedzi z rękami na kierownicy (IK dwóch kości: bark–łokieć–nadgarstek, łokcie w dół i na zewnątrz),
// kierownica obraca się z kołami (przełożenie 17,7 : 1 — 1,75 obrotu od środka do oporu przy skręcie kół 35,5°), ręce
// trzymają ją do ±70°, dalej koło przesuwa się w dłoniach. Pasażer siedzi z rękami na udach. Wsiadanie (3,2 s):
// drzwi się otwierają, człowiek stoi przy progu, schyla się, obraca i siada, chowa nogi, drzwi się zamykają, ręce
// idą na kierownicę. Twarz: usta z planu wypowiedzi (LipsyncKit), mrugnięcia co 2,5–5,5 s z ziarna, nastrój kwestii.
// Wszystko z czasu, bez pamięci — każda podklatka ma ludzi w swojej chwili.
// createCast(car, POLONEZ) → { actors: { driver, passenger }, setup(def), pose(t, { steer, enter, talk }) }
import * as THREE from '../../../vendor/three/three.module.js';
import { LifeKit } from '../../models/life/lifekit.js';
import '../../models/human/human.js';
import { mouthAt } from '../../render/film/lipsync.js';

const STEER_RATIO = 17.7, STEER_MAX = 0.62, HOLD = 1.22;   // ręce trzymają kierownicę do ±70°
export const ENTER_DUR = 3.2;
export const TONES = ['Bardzo jasna', 'Jasna', 'Średnia', 'Oliwkowa', 'Brązowa', 'Ciemna'];
export const HAIR = ['Czarne', 'Ciemnobrązowe', 'Brązowe', 'Rude', 'Blond', 'Siwe'];
export const SUITS = ['Granatowy', 'Grafitowy', 'Rdzawy', 'Piaskowy', 'Biały', 'Zniszczony'];
export const MOODS = { none: 'Spokojnie', smile: 'Uśmiech', surprised: 'Zaskoczenie', afraid: 'Strach', angry: 'Złość', sad: 'Smutek' };
const MOOD = {
  none: {}, smile: { mouthSmileLeft: 0.6, mouthSmileRight: 0.6 },
  surprised: { browInnerUp: 0.8, eyeWideLeft: 0.7, eyeWideRight: 0.7, jawOpen: 0.12 },
  afraid: { browInnerUp: 0.9, eyeWideLeft: 0.9, eyeWideRight: 0.9, mouthFrownLeft: 0.3, mouthFrownRight: 0.3 },
  angry: { browDownLeft: 0.85, browDownRight: 0.85, mouthFrownLeft: 0.35, mouthFrownRight: 0.35 },
  sad: { browInnerUp: 0.7, mouthFrownLeft: 0.6, mouthFrownRight: 0.6 },
};
export const ACTOR_DEFAULT = { on: true, height: 1.78, build: 0.4, tone: 1, hairColor: 1, suit: 0, seed: 3, hz: 118, size: 1 };
const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const seg = (u, a, b) => sm((u - a) / (b - a));
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// mrugnięcie w chwili t: co 2,5–5,5 s (z ziarna aktora), 0,16 s w dół i w górę
function blinkAt(t, seed) {
  let at = 0.7 + hash(seed) * 2;
  for (let k = 0; at <= t + 0.2 && k < 20000; k++) { if (t >= at && t < at + 0.18) { const d = t - at; return d < 0.08 ? d / 0.08 : Math.max(0, 1 - (d - 0.08) / 0.1); } at += 2.5 + hash(seed * 31 + k) * 3; }
  return 0;
}

export function createCast(car, info) {
  const body = car.body, wheelG = body.getObjectByName('steering wheel'), door = car.door;
  const actors = {};
  const Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
  function build(role, d) {
    if (actors[role]) { actors[role].c.dispose(); delete actors[role]; }
    if (!d.on) return;
    const c = LifeKit.build('humanHead', { height: d.height, build: d.build, frame: role === 'driver' ? 0.62 : 0.45, tone: d.tone, hair: role === 'driver' ? 0 : 2, hairColor: d.hairColor, eyes: 0, outfit: 0, suit: d.suit, style: 1, seed: d.seed }, { detail: 1 });
    c.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    body.add(c.group);
    const restDir = (i) => { const r = c.rig; V1.copy(r.forearm[i].position).normalize(); return V1.clone(); };   // kierunek ramienia w spoczynku (A-poza)
    actors[role] = { c, role, d, rest: [restDir(0), restDir(1)], seat: new THREE.Vector3(role === 'driver' ? info.seat.x : -info.seat.x, 0, 0) };
  }
  // poza siedząca (kąty od pozy stojącej; + x — pochylenie w przód / zgięcie kolana)
  // biodro do tyłu 9° (oparcie), uda lekko w górę (−93° od pionu), golenie w przód ku pedałom (−29°), stopy palcami w górę
const SIT = { pelvis: -0.15, spine: 0.03, chest: 0.03, neck: 0.06, head: 0.03, thigh: -1.62, shin: 1.12, foot: 0.15 };
  function setBody(a, k, lean = 0) {   // k: 0 — stoi, 1 — siedzi
    const r = a.c.rig;
    r.pelvis.rotation.set(SIT.pelvis * k, 0, 0); r.spine.rotation.set(SIT.spine * k + lean * 0.5, 0, 0); r.chest.rotation.set(SIT.chest * k + lean * 0.4, 0, 0);
    r.neck.rotation.set(SIT.neck * k - lean * 0.3, 0, 0); r.head.rotation.set(SIT.head * k - lean * 0.3, 0, 0);
    for (let i = 0; i < 2; i++) {
      const spread = (i === 0 ? 1 : -1) * 0.12 * k;   // kolana lekko na boki
      r.thigh[i].rotation.set((SIT.thigh - SIT.pelvis) * k, 0, spread); r.shin[i].rotation.set(SIT.shin * k, 0, 0); r.foot[i].rotation.set(SIT.foot * k, 0, 0);
    }
  }
  // ręka na cel (w układzie nadwozia): IK dwóch kości, łokieć w stronę bieguna
  function reach(a, i, target, pole) {
    const r = a.c.rig, ua = r.upperArm[i], fa = r.forearm[i], hand = r.hand[i];
    a.c.group.updateMatrixWorld(true);
    const S = ua.getWorldPosition(new THREE.Vector3()), W = body.localToWorld(target.clone()), P = body.localToWorld(pole.clone());
    const L1 = fa.position.length(), L2 = hand.position.length();
    const dv = W.clone().sub(S); let d = dv.length(); d = Math.min(d, (L1 + L2) * 0.999); dv.normalize();
    const a1 = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a1 * a1));
    const pv = P.sub(S); pv.addScaledVector(dv, -pv.dot(dv)).normalize();
    const E = S.clone().addScaledVector(dv, a1).addScaledVector(pv, h), Wp = S.clone().addScaledVector(dv, d);
    const aim = (bone, from, to) => { bone.parent.getWorldQuaternion(Q); const dir = to.clone().sub(from).normalize().applyQuaternion(Q.invert()); bone.quaternion.setFromUnitVectors(a.rest[i], dir); bone.updateMatrixWorld(true); };
    aim(ua, S, E); aim(fa, E, Wp); hand.rotation.set(0, 0, 0);
  }
  function face(a, t, talk) {
    const f = a.c.face; if (!f) return;
    const base = {}; for (const k of f.names) base[k] = 0;
    const mood = MOOD[(talk && talk.mood) || a.mood || 'none'] || {};
    for (const [k, v] of Object.entries(mood)) base[k] = v;
    if (talk && talk.plan) {
      const m = mouthAt(talk.plan, t - talk.at);
      base.jawOpen = Math.max(base.jawOpen, m.jawOpen); base.mouthPucker = Math.max(base.mouthPucker, m.mouthPucker);
      base.mouthSmileLeft = Math.max(base.mouthSmileLeft, m.mouthSmile * 0.8); base.mouthSmileRight = Math.max(base.mouthSmileRight, m.mouthSmile * 0.8);
    }
    const b = blinkAt(t, a.d.seed * 13 + (a.role === 'driver' ? 1 : 2)); base.eyeBlinkLeft = Math.max(base.eyeBlinkLeft, b); base.eyeBlinkRight = Math.max(base.eyeBlinkRight, b);
    for (const [k, v] of Object.entries(base)) f.base[k] = v;
    f.set('jawOpen', base.jawOpen);   // set() też przelicza wszystkie
    // wzrok: przed siebie, z małymi skokami co 1–3 s (z czasu), w stronę mówiącego przy kwestii drugiej osoby
    const k = Math.floor(t / 1.7), yaw = (hash(k * 7 + a.d.seed) - 0.5) * 0.3, pitch = (hash(k * 11 + a.d.seed) - 0.5) * 0.12;
    f.gaze(talk && talk.look ? talk.look : yaw, pitch);
  }
  // st: { steer (−1…1 kół), enter (0…1 wsiadania kierowcy, 1 — siedzi), talk: { driver, passenger } — { plan, at, mood } }
  function pose(t, st = {}) {
    // kierownica: kąt kół × przełożenie
    const wheelA = (st.steer || 0) * STEER_MAX * STEER_RATIO;
    if (wheelG) wheelG.rotation.z = -wheelA;
    const e = st.enter == null ? 1 : st.enter;
    if (door) door.rotation.y = -1.15 * sm(Math.min(seg(e, 0, 0.18), 1 - seg(e, 0.78, 0.95)));
    for (const a of Object.values(actors)) {
      const g = a.c.group, dm = a.c.dims, drv = a.role === 'driver';
      const sitP = new THREE.Vector3(a.seat.x, 0.6, -0.1);   // biodro (punkt H) na siedzisku; bark ok. 0,5 m od obręczy — łokcie zgięte
      let k = 1, yaw = 0, lean = 0, pos = sitP;
      if (drv && e < 1) {   // wsiadanie: stoi przy progu twarzą do auta → schyla się i obraca → siedzi
        const out = new THREE.Vector3(1.32, dm.pelvisY, 0.15), mid = new THREE.Vector3(0.78, 0.72, -0.12);
        const u1 = seg(e, 0.15, 0.5), u2 = seg(e, 0.45, 0.82);
        pos = out.clone().lerp(mid, u1).lerp(sitP, u2);
        k = seg(e, 0.25, 0.75); yaw = Math.PI / 2 * (1 - seg(e, 0.3, 0.8)); lean = 0.5 * Math.sin(Math.PI * seg(e, 0.2, 0.85));
      }
      g.rotation.set(0, yaw, 0);
      g.position.copy(pos).sub(new THREE.Vector3(0, dm.pelvisY, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
      setBody(a, k, lean);
      g.updateMatrixWorld(true);
      // ręce: kierowca — na kierownicy (w 10 i 2, obracają się z nią do ±70°), pasażer — na udach
      for (let i = 0; i < 2; i++) {
        const sg = i === 0 ? 1 : -1;   // 0 — lewa ręka (+X)
        let tgt, pole;
        if (drv && wheelG) {
          // chwyt w „za dziesięć druga” (30° nad poziomem, lewa ręka po stronie +X); w układzie kierownicy obraca się
          // z nią — do ±70°, dalej obręcz przesuwa się w dłoniach (chwyt cofnięty o nadmiar obrotu)
          const rot = -wheelA, phi = Math.PI / 2 - sg * Math.PI / 3 + (Math.max(-HOLD, Math.min(HOLD, rot)) - rot), R = 0.19;
          tgt = wheelG.localToWorld(new THREE.Vector3(Math.cos(phi) * R, Math.sin(phi) * R - 0.03, -0.07));   // nadgarstek przed obręczą, od strony kierowcy
          tgt = body.worldToLocal(tgt);
          pole = new THREE.Vector3(a.seat.x + sg * 0.5, 0.3, 0.1);
          const onWheel = seg(e, 0.8, 1);
          if (onWheel < 1) { const lap = new THREE.Vector3(a.seat.x + sg * 0.12, 0.68, 0.12); tgt = lap.lerp(tgt, onWheel); }
        } else {
          tgt = new THREE.Vector3(a.seat.x + sg * 0.11, 0.68, 0.1); pole = new THREE.Vector3(a.seat.x + sg * 0.5, 0.4, -0.2);
        }
        if (k > 0.3) reach(a, i, tgt, pole);
      }
      const talk = st.talk ? st.talk[a.role] : null;
      face(a, t, talk);
    }
  }
  return { actors, build, pose, ENTER_DUR };
}
