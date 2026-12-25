// Dane naukowe gołębia dla sceny z pokazu: wymiary, przekroje i pióra z js/models/life/creatures/pigeon.js (źródła: docs/labs/pigeon.md),
// a ruch — chód z kiwaniem głową, dziobanie, uderzenia skrzydeł — z js/models/life/move/bird.js. Tu tylko przeliczenie na jednostki
// pokazu (1 jednostka = 12,8 cm) i szkielet bez siatki, którym ten ruch steruje. Liczb gatunku w tym pliku nie ma.
import * as THREE from '../../../vendor/three/three.module.js';
import { LifeKit } from '../../models/life/lifekit.js';
import { BirdKit } from '../../models/life/birdkit.js';
import { PIGEON as D } from '../../models/life/creatures/pigeon.js';

export { BirdKit, D, LifeKit };
export const UNIT = 0.128, m = (x) => x / UNIT;   // metry → jednostki ptaka
const lerp = (a, b, t) => a + (b - a) * t, V = (y, z) => new THREE.Vector3(0, m(y), m(z));

/* ---------- oś ciała i przekroje: tułów (s 0 … ½, ogon → nasada szyi) i szyja (s ½ … 1) ---------- */
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function line(pts) {   // pts: [z, y, pół szerokości, pół wysokości] (m) → funkcja drogi po osi 0 … 1
  const n = pts.length, at = (i, t) => [0, 1, 2, 3].map((j) => cr(pts[Math.max(0, i - 1)][j], pts[i][j], pts[i + 1][j], pts[Math.min(n - 1, i + 2)][j], t)), S = [at(0, 0)], cum = [0];
  for (let i = 0; i < n - 1; i++) for (let k = 1; k <= 12; k++) { const p = at(i, k / 12), q = S[S.length - 1]; cum.push(cum[cum.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); S.push(p); }
  const L = cum[cum.length - 1];
  return { len: L, at(t) { const l = Math.max(0, Math.min(1, t)) * L; let i = 0; while (i < cum.length - 2 && cum[i + 1] < l) i++; const k = (l - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]); return S[i].map((a, j) => lerp(a, S[i + 1][j], k)); } };
}
const B = D.body, cut = B.findIndex((q) => q[0] > D.nb[1]), k0 = (D.nb[1] - B[cut - 1][0]) / (B[cut][0] - B[cut - 1][0]), base = [D.nb[1], D.nb[0], lerp(B[cut - 1][2], B[cut][2], k0), lerp(B[cut - 1][3], B[cut][3], k0)];
const TR = line([...B.slice(0, cut).map((q) => q.slice(0, 4)), base]), NK = line([base, ...B.slice(cut).filter((q) => q[0] < D.nh[1]).map((q) => q.slice(0, 4)), [D.nh[1], D.nh[0], B[B.length - 1][2], B[B.length - 1][3]]]);
export const TORSO = m(TR.len), NECK = m(NK.len);
export const torso = (t, o) => { const q = TR.at(t); return o.set(0, m(q[1]), m(q[0])); };
export const prof = (s) => { const q = s < 0.5 ? TR.at(s * 2) : NK.at(s * 2 - 1); return [m(q[2]), m(q[3])]; };
/** Punkt skóry w spoczynku dla miejsca pióra (s, kąt): y i z od biodra w metrach, up — normalna w górę; tak pytają strefy gatunku. */
export function restAt(s, a) {
  const F = s < 0.5 ? TR : NK, t = s < 0.5 ? s * 2 : s * 2 - 1, q = F.at(t), p = F.at(t - 0.02), n = F.at(t + 0.02), l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, uz = -(n[1] - p[1]) / l, uy = (n[0] - p[0]) / l, c = Math.cos(a), k = Math.sin(a);
  const nx = c / q[2], nu = k / q[3], nl = Math.hypot(nx, nu); return { x: c * q[2], y: q[1] + k * q[3] * uy, z: q[0] + k * q[3] * uz, up: nu / nl * uy, side: Math.abs(nx / nl) };
}

/* ---------- szkielet bez siatki ---------- */
const bird = LifeKit.MOVES.bird;
export function makeRig() {
  const group = new THREE.Group(), bone = (par, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.userData.rest = o.position.clone(); par.add(o); return o; }, { nb, nk, nh, leg: L } = D;
  const root = bone(group, 0, D.hip, 0), ribs = bone(root, 0, -0.004, 0.025), n1 = bone(root, 0, nb[0], nb[1]), n2 = bone(n1, 0, nk[0] - nb[0], nk[1] - nb[1]), head = bone(n2, 0, nh[0] - nk[0], nh[1] - nk[1]), tail = bone(root, 0, ...D.tail.at);
  const legs = [1, -1].map((s) => { const hip = bone(root, s * L.hx, 0, 0), knee = bone(hip, 0, -L.a, 0), ank = bone(knee, 0, -L.b, 0), toe = bone(ank, 0, -L.c, 0); return { hip, knee, ank, toe, a: L.a, b: L.b, c: L.c, mh: L.mh, xN: s * L.xN }; });
  const O = {}, rig = { root, ribs, neck: [n1, n2], head, tail, legs, nA: Math.hypot(nk[0] - nb[0], nk[1] - nb[1]), nB: Math.hypot(nh[0] - nk[0], nh[1] - nk[1]), nE1: Math.atan2(nk[0] - nb[0], nk[1] - nb[1]), nE2: Math.atan2(nh[0] - nk[0], nh[1] - nk[1]), wing: (o) => Object.assign(O, o), fan: (a) => { rig.fanA = a; }, fanA: 0 };
  const c = { rig, group, dims: { s: 1, pose: D.pose || {}, gait: D.gait } }; let t = 0; const A = new THREE.Vector3(), K = new THREE.Vector3(), Q = new THREE.Quaternion();
  return {
    c, group, O,
    get q() { return c.q; },
    step(dt, st) { t += dt; bird.animate(c, t, dt, st); return c.q; },
    /** Ostatnia poza w polach pokazu (jednostki ptaka, radiany). */
    read(o = {}) {
      group.updateMatrixWorld(true); const R = root.rotation, q = c.q, hp = R.x + n1.rotation.x + n2.rotation.x + head.rotation.x;
      head.getWorldPosition(A); n1.getWorldPosition(K); const pw = Math.max(0, O.hand / (16 * Math.PI / 180)), up = Math.max(0, -O.hand);
      Object.assign(o, { x: m(root.position.x), y: m(root.position.y), pitch: -R.x, yaw: R.y, roll: R.z, hx: m(A.x - K.x), hy: m(A.y - K.y), hz: m(A.z - K.z), hyaw: head.rotation.y + n1.rotation.y + n2.rotation.y - q.look * 1.05, hpit: -hp, hrol: 0,
        nb: -R.x + 0.64, ne: lerp(0.785, 0.30, q.air), jaw: 0, puff: 0, fL: 1 - O.open, fR: 1 - O.open, phL: O.flap, phR: O.flap, dhL: O.hand, dhR: O.hand, fold: O.fold, tw: O.pitch, ht: O.twist, sw: O.sweep, bend: q.air * (pw * 0.8 - up * 0.35 + 0.18 * q.glide),
        tail: rig.fanA, tp: tail.rotation.x, ruf: 0, lid: 0, gulp: 0, gs: 1, drop: 0 });
      legs.forEach((g, i) => { const k = i ? 'r' : 'l'; g.toe.getWorldPosition(A); g.ank.getWorldPosition(K); g.toe.getWorldQuaternion(Q); o[k + 'x'] = m(A.x); o[k + 'y'] = m(A.y - g.mh); o[k + 'z'] = m(A.z); o[k + 't'] = Math.atan2(K.z - A.z, K.y - A.y); A.set(0, 0, 1).applyQuaternion(Q); o[k + 'p'] = Math.atan2(-A.y, A.z); o[k + 'c'] = Math.min(1, g.curl || 0); });
      return o;
    },
  };
}
/** Chwyt ziarna: jak daleko przed stopą (m) sięga koniec dzioba i w którym miejscu ruchu jest najniżej — zmierzone na ruchu z danych. */
export const PECK = (() => { const r = makeRig(), h = r.c.rig.head, p = new THREE.Vector3(); let best = [9, 0, 0]; for (let i = 0; i < 400; i++) { r.step(1 / 80, { act: 'peck' }); if (i < 240) continue; r.group.updateMatrixWorld(true); p.set(0, -0.001, D.billTip).applyMatrix4(h.matrixWorld); if (p.y < best[0]) best = [p.y, p.z, r.q.pk]; } return { low: best[0], reach: best[1], at: best[2] }; })();
