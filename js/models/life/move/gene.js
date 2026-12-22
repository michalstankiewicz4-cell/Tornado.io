/* LifeKit — ruch zwierzęcia z DNA (js/models/life/move/gene.js). Opis i założenia: docs/labs/animal-genetics.md → „Ruch”.

   Gen chodu daje kolejność nóg, długość kroku i ruch grzbietu — z tych samych pomiarów co u gatunku (rodent.js, D.gait
   ptaka, pose.gait gada). Na nogi innej długości przelicza je podobieństwo dynamiczne: długości × λ, prędkości × √λ
   (λ — długość tylnej nogi względem dawcy chodu). Postawa nie jest podana, tylko wynika z części:
   - cztery nogi: tułów pochyla się tak, żeby biodra i barki stanęły na wysokości swoich nóg;
   - dwie nogi: tułów podnosi się, aż środek masy znajdzie się w zasięgu stóp; stopy stają pod nim;
   - bez nóg: tułów leży na ziemi.
   Nogi: kinematyka odwrotna w 3D, trzy odcinki; stopa na ziemi nie ślizga się. Stan: { act: 'stand' | 'go' | 'fly',
   'auto' (samo wybiera zachowania z gene-acts.js), speed: 0..1 (ułamek zakresu dawcy chodu), curv }. W c.q: v (m/s), h (m), curv, gait, G. */
import { THREE } from '../../../core/three-global.js';
import '../lifekit.js';
import './rodent.js';
import './bird.js';
import './gene-acts.js';
(function () {
"use strict";
const LK = window.LifeKit, TAU = Math.PI * 2, RAD = Math.PI / 180, G9 = 9.81, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const _h = V(), _a = V(), _d = V(), _p = V(), _k = V(), _x = V(), _t = V(), _l = V(), DOWN = V(0, -1, 0), qP = new THREE.Quaternion(), qG = new THREE.Quaternion(), qR = new THREE.Quaternion(), eu = new THREE.Euler();
// zakres prędkości dawcy chodu (m/s; dla żab długość skoku w m) — jak na suwakach ich laboratoriów
const RANGE = { hamster: [0.08, 0.8], squirrel: [0.3, 4], pigeon: [0.1, 0.7], hen: [0.1, 0.9], mallard: [0.1, 0.8], 'sand-lizard': [0.06, 1.7], 'slow-worm': [0.02, 0.3], 'common-frog': [0.15, 0.9], 'tree-frog': [0.1, 0.75], chameleon: [0.02, 0.15] };
const OFF = { walk: [0.75, 0.25, 0, 0.5], trot: [0.5, 1, 1, 0.5], bound: [0.46, 0.55, 0, 0.04] };
const BPOSE = { stand: 30, walk: 20, headStand: [0.021, 0.092], headWalk: [0.032, 0.076], headFly: [0.045, 0.036, 0.062, 0.016], wf: [6.1, 8.8], top: [46, 72], bot: [-34, -55], slowV: [6, 12], bob: true, tailUp: 0, fan: 3.5 };
const birdPose = (d) => ({ ...BPOSE, ...(d.D.pose || {}) });

// ---------- postawa ----------
const rotY = (c, p, f, Y) => Y + (p.y - c.R0.y) * Math.cos(f) + (p.z - c.R0.z) * Math.sin(f), rotZ = (c, p, f) => c.R0.z + (p.z - c.R0.z) * Math.cos(f) - (p.y - c.R0.y) * Math.sin(f);
function stance(c, moving) {
  const L = c.rig.legs, H = L.find((g) => !g.front), F = L.find((g) => g.front); let f = 0, Y, dz = 0;
  if (H && F) { const dy = F.at.y - H.at.y, d = F.at.z - H.at.z, l = Math.hypot(dy, d); f = clamp(Math.asin(clamp((F.h - H.h) / l, -0.95, 0.95)) - Math.atan2(dy, d), -0.4, 0.95); }
  else if (H) {   // dwunożne: środek masy nad stopami (sięgają najwyżej 0,3 długości nogi przed biodro)
    const F0 = c.donors.F; f = F0.kit === 'bird' ? RAD * birdPose(F0)[moving ? 'walk' : 'stand'] : 0.12; const reach = 0.3 * H.len; while (f < 1.3 && rotZ(c, c.com, f) - rotZ(c, H.at, f) > reach) f += 0.02; dz = clamp(rotZ(c, c.com, f) - rotZ(c, H.at, f), -0.35 * H.len, reach);
  }
  Y = H ? H.h - rotY(c, H.at, f, 0) : 0; if (H && F) Y = Math.min(Y, F.h * 1.02 - rotY(c, F.at, f, 0));   // za krótkie przednie nogi: tylne się uginają
  const under = Math.min(...c.belly.map((p) => rotY(c, p, f, Y))); if (!H || under < 0) Y -= under;   // brzuch nie wchodzi w ziemię
  return { f, Y, dz };
}
// ogon: W — kąt każdego odcinka w świecie (dodatni w górę) z postawy dawcy; odcinek, który wszedłby w ziemię, kładzie się na niej.
// f — pochylenie tułowia, y — wysokość nasady nad ziemią
function tailPose(c, f, y, want, out) {
  const J = c.tailRest, r = c.rig.tailR, N = c.rig.tail.length; let prev = -f; for (let i = 0; i < N; i++) { const dy = J[i + 1].y - J[i].y, dz = J[i + 1].z - J[i].z, l = Math.hypot(dy, dz) || 1e-6, p0 = Math.atan2(dy, -dz), need = (r[Math.min(i + 1, r.length - 1)] || 0) * 1.02, W = Math.max(clamp(want[i], prev - 0.7, prev + 0.7), Math.asin(clamp((need - y) / l, -1, 1)) - p0); y += l * Math.sin(W + p0); out[i] = W - prev; prev = W; } return out;
}
const cum = (a) => { let s = 0; return a.map((v) => (s += v)); };
function prepare(c) {
  const abs = c.skeleton.abs, d = c.donors, L = c.rig.legs, G = d.G, gl = G.hind; c.R0 = abs.root.clone(); const tb = c.rig.tail.map((b) => abs[b.name]), tip = c.tips[1], end = abs[tip[0]].clone().add(V(tip[1], tip[2], tip[3])); c.tailRest = [...tb, end];
  c.st = [stance(c, false), stance(c, true)]; const H = L.find((g) => !g.front), F = L.find((g) => g.front); c.biped = !!H && !F; c.legless = !H;
  c.lam = H && gl ? (H.len * c.scale) / (gl.a + gl.b + gl.c) : (c.info.length / (0.36)); c.maxDuty = 1;
  // ile stopa może się przesunąć pod biodrem: z długości nogi, wysokości biodra i ustawienia stopy (najkrótszy zasięg rządzi krokiem)
  c.reach = 1e9; for (const g of L) { for (const q of c.st) { const hl = g.type === 'm' ? [0, 1, 0] : g.type === 'b' ? [0, Math.cos(0.15), -Math.sin(0.15)] : g.heel, n = Math.hypot(...hl), up = g.type === 'm' ? g.ank : g.c * hl[1] / n + (g.type === 'b' ? g.mh : g.yN), side = g.dx + (g.type === 'h' ? g.c * hl[0] / n : 0), back = g.type === 'm' ? -g.ball : g.c * hl[2] / n;
    const r = Math.sqrt(Math.max((0.12 * g.len) ** 2, (0.97 * (g.a + g.b)) ** 2 - (rotY(c, g.at, q.f, q.Y) - up) ** 2 - side * side)), o = (c.biped ? q.dz : g.dz) + back, o1 = clamp(o, -0.55 * r, 0.55 * r); g.off = g.off || []; g.off.push(o1 - back); if (q === c.st[1]) c.reach = Math.min(c.reach, 2 * (r - Math.abs(o1))); } }
  // dla zachowań: długość ogona, boki ciała, promień głowy
  c.tailLen = c.rig.fan ? c.fanLen : c.tailRest.reduce((a, p, i) => (i ? a + p.distanceTo(c.tailRest[i - 1]) : 0), 0);
  const n = c.rig.tail.length, O = d.T.D.pose && d.T.D.pose.tail, fit = (a) => c.rig.tail.map((_, i) => a[Math.min(i, a.length - 1)]), zero = new Array(n).fill(0); c.tailW = O ? { stand: fit(cum(O.stand)), run: fit(cum(O.run)) } : { stand: zero, run: zero }; c.tailA = []; c.tailT = [];
  if (c.rig.fan) { const p = birdPose(d.T), up = 0.06 + p.tailUp; c.fanA = c.st.map((q) => { let W = -q.f + up; const y = rotY(c, c.tailRest[0], q.f, q.Y); while (W < 0 && y + c.fanLen * Math.sin(W) < 0.004) W += 0.02; return W + q.f; }); c.fanOpen = RAD * p.fan; }
  if (c.rig.neck.length === 2) { const a = abs[c.rig.neck[0].name], b = abs[c.rig.neck[1].name], h = abs.head; c.nk = { a: a.distanceTo(b), b: b.distanceTo(h), e1: Math.atan2(b.y - a.y, b.z - a.z), e2: Math.atan2(h.y - b.y, h.z - b.z) }; }
}

// ogon na nowo w każdej klatce: z prawdziwej wysokości nasady i pochylenia tułowia
function tailBase(c, S, want) { const R = c.rig.root, f = -R.rotation.x, p = c.tailRest[0]; tailPose(c, f, R.position.y + (S.h || 0) / c.scale + (p.y - c.R0.y) * Math.cos(f) + (p.z - c.R0.z) * Math.sin(f), want, c.tailA); }

// ---------- noga ----------
const qOf = (c, b, out) => { b.getWorldQuaternion(out); return out.premultiply(c.group.getWorldQuaternion(qG).invert()); };
function aim(c, bone, dir) { qOf(c, bone.parent, qP).invert(); bone.quaternion.setFromUnitVectors(DOWN, _l.copy(dir).applyQuaternion(qP).normalize()); bone.updateMatrixWorld(true); }
// T — miejsce poduszek palców, yaw — obrót stopy, pitch — uniesienie pięty (u ptaka zwinięcie palców), heel — kierunek od palców do stawu skokowego
function leg(c, g, T, yaw, pitch, heel) {
  g.hip.getWorldPosition(_h); c.group.worldToLocal(_h); const cy = Math.cos(yaw), sy = Math.sin(yaw);
  if (g.type === 'm') { const az = -g.ball * Math.cos(pitch) + g.ank * Math.sin(pitch), ay = g.ank * Math.cos(pitch) + g.ball * Math.sin(pitch); _a.set(T.x + sy * az, T.y + ay, T.z + cy * az); } else _a.copy(heel).normalize().multiplyScalar(g.c).add(T);
  _d.subVectors(_a, _h); const d = _d.length(), D = clamp(d, Math.abs(g.a - g.b) + 1e-5, (g.a + g.b) * 0.998); _d.multiplyScalar(1 / Math.max(1e-6, d)); if (D !== d) _a.copy(_h).addScaledVector(_d, D);
  const ca = clamp((g.a * g.a + D * D - g.b * g.b) / (2 * g.a * D), -1, 1), sa = Math.sqrt(1 - ca * ca); _p.set(g.pl[0] * g.sg, g.pl[1], g.pl[2]); if (g.type !== 'h') { const k = 1 - sm(0.35, 0.7, D / (g.a + g.b)); _p.x += k * 1.6 * g.sg; }   // mocno zgięta noga: kolano na bok, nie nad grzbiet
  _p.addScaledVector(_d, -_p.dot(_d)).normalize(); _k.copy(_h).addScaledVector(_d, g.a * ca).addScaledVector(_p, g.a * sa);
  aim(c, g.hip, _x.subVectors(_k, _h)); aim(c, g.knee, _x.subVectors(_a, _k)); const b = g.type === 'm' ? g.foot : g.toe; if (g.type !== 'm') aim(c, g.foot, D !== d ? heel.clone().negate() : _x.subVectors(T, _a)); b.quaternion.copy(qOf(c, b.parent, qP).invert().multiply(qR.setFromEuler(eu.set(pitch, yaw, 0, 'YXZ'))));
}
const heelOf = (g, psi, up, out) => (g.type === 'b' ? out.set(0, Math.cos(psi), Math.sin(psi)) : out.set((g.heel ? g.heel[0] : 0) * g.sg, (g.heel ? g.heel[1] : 1) + up, g.heel ? g.heel[2] : 0));
function neckIK(c, tz, ty, P) {   // głowa w punkcie (z, y) względem nasady szyi; P — suma obrotów x kości przed szyją; zwraca sumę po szyi
  const N = c.nk, d = clamp(Math.hypot(tz, ty), Math.abs(N.a - N.b) + 1e-4, (N.a + N.b) * 0.9995), al = Math.atan2(ty, tz), be = Math.acos(clamp((N.a * N.a + d * d - N.b * N.b) / (2 * N.a * d), -1, 1)), e1 = al + be, e2 = Math.atan2(ty - N.a * Math.sin(e1), tz - N.a * Math.cos(e1)), R1 = N.e1 - e1, R2 = N.e2 - e2; c.rig.neck[0].rotation.x = R1 - P; c.rig.neck[1].rotation.x = R2 - R1; return R2;
}

// ---------- krok z pomiarów dawcy, w skali nóg ----------
function gaitAt(c, v) {
  const G = c.donors.G, l = c.lam, q = Math.sqrt(l), vd = v / q; let g;
  if (G.kit === 'mammal') { const s = LK.MOVES.rodent.stride(Math.max(0.03, vd), G.id === 'hamster' ? 1.6 : 2.2), O = G.D.pose || {}; g = { len: s.len, f: s.f, duty: O.reach ? Math.min(s.duty, O.reach / s.len) : s.duty, trot: O.gait === 'bound' ? 0 : s.trot, bound: O.gait === 'bound' }; }
  else if (G.kit === 'bird') { const s = (G.D.gait || LK.MOVES.bird.gait)(clamp(vd, 0.05, 0.9)); g = { len: 2 * s.step, f: s.f / 2, duty: s.duty, hold: birdPose(G).bob ? s.hold : 0 }; }
  else { const s = G.D.pose.gait(Math.max(0.02, vd)); g = { len: s.len, f: s.f, duty: s.duty }; }
  g.len *= l; g.f /= q; const most = c.reach * c.scale;   // za krótka noga na ten krok: najpierw krótsze podparcie, potem krótszy i częstszy krok
  if (g.duty * g.len > most) { const d = Math.max(0.6 * g.duty, most / g.len); if (d * g.len > most) { const n = most / d; g.f *= g.len / n; g.len = n; } g.duty = d; } return g;
}
const speedOf = (c, rel) => { const R = RANGE[c.donors.G.id]; return c.donors.G.D.pose && c.donors.G.D.pose.mode === 'hop' ? lerp(R[0], R[1], rel) * c.lam : lerp(R[0], R[1], rel) * Math.sqrt(c.lam); };
const flySpeed = (c, rel) => c.info.stall * lerp(1.2, 2.4, rel);

function animate(c, t, dt, st) {
  const r = c.rig, K = c.scale, G = c.donors.G, F = c.donors.F, H = c.donors.H, S = c.q || (c.q = { v: 0, h: 0, m: 0, phase: 0, curv: 0, air: 0, bank: 0, wp: 0, look: 0, lookT: 0, lookTo: 0, s: 0, ph: 'sit', tp: 0, f: 0, blink: 2 });
  const A8 = LK.GENE_ACTS, act = st.act === 'auto' ? A8.plan(c, S, dt, Math.random) : st.act; if (S.beh && (act === 'go' || act === 'fly')) S.beh = null;
  const M = S.air > 0.05 || S.v > 0.02 * Math.sqrt(c.lam) || (S.ph && S.ph !== 'sit') ? null : A8.step(c, S, t, dt), ease = (k) => 1 - Math.exp(-dt * k), fly = act === 'fly' && !!r.wing, go = act === 'go', rel = clamp(st.speed || 0, 0, 1), hop = !c.legless && G.D.pose && G.D.pose.mode === 'hop', P = G.D.pose || {};
  // ---------- prędkość i wysokość ----------
  if (fly) { S.air += (1 - S.air) * ease(5); const w = flySpeed(c, rel); if (S.air > 0.6) S.v += clamp(w - S.v, -6 * dt, 7 * dt); } else if (S.air > 0.02 && S.v > 0.8 * Math.max(0.3, c.lam)) { S.v = Math.max(0, S.v - 7 * dt); } else { S.air += (0 - S.air) * ease(8); if (S.air < 1e-3) S.air = 0; }
  const air = S.air; if (!hop || air) S.h += ((fly ? 1.2 : 0) * sm(0.3, 3, S.v) * air - S.h) * ease(fly ? 2.5 : 6); if (S.h < 1e-4) S.h = 0;
  const vT = go ? speedOf(c, rel) : 0, acc = 4 * Math.max(0.15, c.lam); if (!fly && air < 0.3 && !hop) { S.v += clamp((c.legless ? vT : vT) - S.v, -acc * dt, acc * dt); if (S.v < 1e-5) S.v = 0; }
  S.curv += ((st.curv || 0) - S.curv) * ease(3); S.bank += (Math.atan2(S.v * S.v * S.curv, G9) * air - S.bank) * ease(5); S.m += ((S.v > 1e-4 && air < 0.5 && !hop ? 1 : 0) - S.m) * ease(9); const m = S.m;
  if (hop && air < 0.02) hopStep(c, S, dt, go, speedOf(c, rel), P); else if (!hop) S.hy = 0;
  const g0 = c.legless || hop ? { len: 1, f: 0, duty: 0.6 } : gaitAt(c, Math.max(S.v, 1e-3)); if (!c.legless && !hop) { S.G = g0; if (air < 0.6) S.phase = (S.phase + dt * S.v / g0.len) % 1; }
  const p = S.phase, w1 = Math.sin(TAU * p), w2 = Math.sin(2 * TAU * p), a0 = c.st[0], a1 = c.st[1], breath = 0.5 - 0.5 * Math.cos(TAU * t * 1.1);

  // ---------- tułów ----------
  let f = lerp(lerp(a0.f, a1.f, m), 0.12, air), Y = lerp(lerp(a0.Y, a1.Y, m), c.R0.y, air), pit = 0, yaw = 0, roll = 0, bendX = 0, bendY = 0, lift = 0; const rigid = r.back.length === 0, Lh = (r.legs[0] ? r.legs[0].len : 0.02);
  if (M && M.jump) S.h = M.jump; else if (M && hop) S.h = 0;
  if (M && !c.legless) { const g = r.legs.find((q) => !q.front), hy = rotY(c, g.at, f, Y); if (M.f != null) { f = M.f; Y = hy - rotY(c, g.at, f, 0); } Y -= (M.low || 0) * g.len; roll = M.roll || 0; }
  if (hop && S.ph !== 'sit') f = lerp(f, S.pit, S.pw);
  if (m > 0.001 && !c.legless) {
    if (g0.bound) { const q = 0.5 - 0.5 * Math.cos(TAU * (p - 0.38)), A = P.flex * m * clamp(0.35 + S.v / Math.sqrt(c.lam) / 2, 0, 1) * (rigid ? 0.35 : 1); lift = m * 0.07 * Lh * (0.5 - 0.5 * Math.cos(2 * TAU * (p - 0.18))); pit = A * q - 0.1 * A; bendX = rigid ? 0 : A * q * 1.7 - 0.05 * A; }
    else if (G.kit === 'mammal') { lift = 0.02 * Lh * w2 * g0.trot * m; pit = -0.03 * w2 * g0.trot * m; roll = 0.035 * w1 * m * (1 - 0.6 * g0.trot); bendY = 0.10 * w1 * m * (1 - g0.trot); yaw = -bendY / 2; }
    else if (G.kit === 'bird') { const O = birdPose(G); lift = 0.02 * Lh * Math.cos(2 * TAU * (p - 0.1)) * m; roll = (O.roll || 0.03) * w1 * m; yaw = ((O.roll || 0.03) - 0.03) * 0.8 * w1 * m; }
    else { const A = P.bend * m * (0.55 + 0.45 * clamp(S.v / Math.sqrt(c.lam) / P.vRef, 0, 1)) * (rigid ? 0.4 : 1) * (c.biped ? 0.6 : 1), w = -Math.cos(TAU * p); yaw = A * w; bendY = -2 * A * w; roll = 0.03 * w * m; lift = P.rise * Lh / 0.03 * 0.4 * (1 + w) * m; if (P.rockHz) S.rock = Math.sin(TAU * t * P.rockHz) * m; }
  }
  r.root.position.set(c.R0.x, Y + lift + Lh * 0.006 * breath * (1 - m), c.R0.z + (S.rock || 0) * 0.05 * Lh * (P.rockHz ? 1 : 0)); if (hop && !air) r.root.position.y += (S.crouch || 0) * -0.12 * Lh;
  if (M && M.sway) r.root.position.x += M.sway * Math.abs(r.legs[0].at.x);
  r.root.rotation.set(-f + pit, yaw, roll); let sumX = -f + pit, sumY = yaw; const nb = r.back.length;
  r.back.forEach((b) => { b.rotation.set(bendX / nb * -1 + 0, bendY / nb + S.curv * K * 0.02 * m, 0); sumX += bendX / nb * -1; sumY += bendY / nb; });
  if (c.legless && !air) slither(c, S, t, dt, M); else S.crawl = 0;

  if (!(c.legless && !air)) { const F1 = -r.root.rotation.x; let u = 0; for (const q of c.belly) u = Math.min(u, rotY(c, q, F1, r.root.position.y) + S.h / K); r.root.position.y -= u; }   // brzuch nad ziemią także w ruchu

  // ---------- szyja i głowa: oczy poziomo ----------
  S.lookT -= dt; const quick = H.kit === 'bird'; if (S.lookT < 0) { S.lookT = quick ? 0.5 + 1.6 * Math.abs(Math.sin(t * 7.1)) : 1.5 + 2.5 * Math.abs(Math.sin(t * 3.1)); S.lookTo = (quick ? 0.8 : 0.45) * Math.sin(t * 13.7); } S.look += (S.lookTo * (1 - m) * (1 - air) * (hop && go ? 0.2 : 1) - S.look) * ease(quick ? 18 : 2.5);
  const nN = r.neck.length + 1; let P1 = sumX; const bob = g0.hold && !hop && !c.legless ? g0.hold : 0; S.rel = 0; if (bob) { const b = (2 * p) % 1, thr = 1 - bob, E = g0.len / 2 * bob / K; S.rel = (b < thr ? E * (sm(0, 1, b / thr) - 0.5) : E * (0.5 - (b - thr) / bob)) * m; S.hold = b >= thr; }
  if (!c.legless || air) {
    if (F.kit === 'bird') { const O = birdPose(F), kf = c.k.F * F.u, a = O.headStand, w = O.headWalk; c.group.updateMatrixWorld(true); r.neck[0].getWorldPosition(_h); c.group.worldToLocal(_h);
      let hz = lerp(kf * a[0], kf * w[0] + S.rel, m), hy = r.root.position.y + kf * lerp(a[1], w[1], m) - _h.y; hz = lerp(hz, kf * O.headFly[0], air); hy = lerp(hy, kf * O.headFly[1], air); let hp = 0;
      if (M && M.f != null && !M.ground) { hz = lerp(hz, kf * (a[0] + 0.3 * a[1]), sm(0.3, 1, f)); hp = M.head || 0; } if (M && M.ground) { const l = 0.97 * (c.nk.a + c.nk.b), y1 = Math.max(-0.97 * l, c.headR * 1.6 - _h.y); hz = lerp(hz, Math.min(0.75 * l, Math.sqrt(l * l - y1 * y1)), M.ground); hy = lerp(hy, y1, M.ground); hp = M.head; }
      P1 = neckIK(c, hz, hy, sumX); r.head.rotation.x = hp - P1; }
    else { const keep = M && M.f != null ? 0 : Math.min(Math.max(0, f), 0.3) * (1 - air), comp = f - keep - pit * 0.6 - (sumX + f - pit) + (M && M.head || 0); let rest = comp; if (S.rel && c.nk) { const q = c.nk, z0 = q.a * Math.cos(q.e1 - sumX) + q.b * Math.cos(q.e2 - sumX - comp / 2), y0 = q.a * Math.sin(q.e1 - sumX) + q.b * Math.sin(q.e2 - sumX - comp / 2), P2 = neckIK(c, z0 + clamp(S.rel, -0.35 * (q.a + q.b), 0.35 * (q.a + q.b)) - 0.18 * (q.a + q.b), y0, sumX); r.head.rotation.x = sumX + comp - P2; } else { r.neck.forEach((b) => { b.rotation.x = comp / nN; rest -= comp / nN; }); r.head.rotation.x = rest; } }
    r.neck.forEach((b) => { b.rotation.y = (S.look * 0.25 - sumY * 0.5) / 1; }); r.head.rotation.y = S.look * 0.6 - sumY * (r.neck.length ? 1 - 0.5 * r.neck.length : 1); r.head.rotation.z = -S.bank * 0.6; if (M) { const e = 1 / (r.neck.length + 1); if (M.yaw) { r.neck.forEach((b) => { b.rotation.y += M.yaw * e; }); r.head.rotation.y += M.yaw * e; } r.head.rotation.z += (M.headRoll || 0) - (M.roll || 0); }
  }

  // ---------- skrzydła ----------
  if (r.wing) { if (M && M.wing) r.wing({ open: M.wing.open, flap: M.wing.flap * RAD, fold: M.wing.fold, pitch: 0, hand: 0, twist: 0, sweep: 0 }); else wings(c, S, t, dt, st, fly, air); }
  // ---------- ogon ----------
  if (r.fan) { r.tail[0].rotation.x = lerp(lerp(c.fanA[0], c.fanA[1], m), 0, air); const q = M && M.tail ? M.tail(0, 1) : [0, 0]; r.tail[0].rotation.x += q[0]; r.tail[0].rotation.y = q[1]; r.fan(lerp(lerp(c.fanOpen, RAD * 16, air), Math.max(c.fanOpen, RAD * 55), M && M.fan || 0)); }
  else if (!(c.legless && !air)) { const w = c.tailW; for (let i = 0; i < r.tail.length; i++) c.tailT[i] = lerp(lerp(w.stand[i], w.run[i], m), 0, air); if (M && M.tail) { let a = 0; for (let i = 0; i < r.tail.length; i++) { a += M.tail(i, r.tail.length)[0]; c.tailT[i] += a; } } tailBase(c, S, c.tailT);
    const T = c.donors.T, sway = T.kit === 'herp', coil = T.id === 'chameleon' ? (S.coil = (S.coil ?? 1) + ((m > 0.3 || air > 0.3 ? 0.15 : 1) - (S.coil ?? 1)) * ease(0.9)) : 0, n = r.tail.length, wA = (G.kit === 'herp' && P.tailAmp ? P.bend * P.tailAmp : 0.12) * m, lag = P.tailLag || 0.5; const lz = (P.tailLag ? 1 : 0.6) * lag * 10 / Math.max(10, n);
    r.tail.forEach((b, i) => { b.rotation.order = 'YXZ'; const q = i / Math.max(1, n - 1); b.rotation.set(c.tailA[i] + (T.id === 'squirrel' ? 0.05 * m * Math.sin(TAU * p - i * 0.7) + 0.02 * (1 - m) * Math.sin(t * 1.1 - i * 0.6) : 0), (sway || T.id === 'squirrel' ? -wA * (10 / Math.max(6, n)) * Math.sin(TAU * p - 0.7 - i * lz) * (T.id === 'squirrel' ? 0.3 : 1) : 0.08 * w1 * m) + 0.03 * (1 - m) * Math.sin(t * 0.5 - i * 0.5) * (10 / Math.max(6, n)) + coil * lerp(0.03, 0.5, q ** 1.2) - (i === 0 ? sumY * 0.7 * m : 0) + (M && M.tail ? M.tail(i, n)[1] : 0), 0); }); }

  // ---------- nogi ----------
  c.group.updateMatrixWorld(true); if (M) { const q = c.tips[0]; c.snout = c.group.worldToLocal(r.head.localToWorld((c.snout || V()).set(q[1], q[2], q[3]))); } const contact = g0.duty * g0.len / K;
  r.legs.forEach((g, i) => {
    const s0 = c.st[0], s1 = c.st[1], hz0 = lerp(rotZ(c, g.at, s0.f) + g.off[0], rotZ(c, g.at, s1.f) + g.off[1], m), xN = g.at.x + g.dx * g.sg, idx = (g.front ? 0 : 2) + (g.sg > 0 ? 0 : 1), yN = g.type === 'b' ? g.mh : g.yN; g.pl = g.pole; let psi = g.psi ? g.psi[0] : 0, y = 0, pitch = 0, d = 0; const yw = g.turn * g.sg;
    if (M && M.leg) { g.hip.getWorldPosition(_h); c.group.worldToLocal(_h); const q = M.leg(g, _h.clone()); if (q) { const T = V(xN, yN, hz0).lerp(_x.set(q.T.x, q.T.y, q.T.z), q.w), hl = heelOf(g, g.psi ? g.psi[0] : 0, 0, V()); if (q.out) g.pl = [lerp(g.pole[0], 2.2, q.w), g.pole[1], g.pole[2] * 0.6]; leg(c, g, T, yw * (1 - q.w), q.pitch * q.w, hl); return; } }
    if (hop && !air) { hopLeg(c, S, g, xN, yN, hz0, yw, P); return; }
    if (m > 0.001) {
      const off = g0.bound ? OFF.bound[idx] : G.kit === 'mammal' ? lerp(OFF.walk[idx], OFF.trot[idx], g0.trot) : G.kit === 'bird' ? [0, 0.5, 0, 0.5][idx] : P.off[idx], q = (((p + off) % 1) + 1) % 1, top = g.type === 'm' ? (g.front ? 0.9 : 0.8) : 0.9; let u;
      if (q < g0.duty) { u = q / g0.duty; d = contact * (0.5 - u); pitch = top * sm(0.55, 1, u); if (g.psi) psi = lerp(g.psi[1], g.psi[2], u); }
      else { u = (q - g0.duty) / (1 - g0.duty); const e = sm(0, 1, u); d = contact * (e - 0.5); y = 0.16 * g.len * Math.sin(Math.PI * u) * (g0.bound ? 1.2 : 1); pitch = g.type === 'm' ? lerp(top, 0, sm(0, 0.87, u)) : top * (1 - sm(0, 0.6, u)); if (g.psi) { psi = lerp(g.psi[2], g.psi[1], e) + 0.55 * Math.sin(Math.PI * u); pitch = 1.2 * Math.sin(Math.PI * Math.min(1, u * 1.15)); } }
      if (g.type === 'b' && q < g0.duty) pitch = 0; d *= m; y *= m; pitch *= m; if (g.psi) psi = lerp(g.psi[0], psi, m);
    }
    let x = xN, z = hz0 + d; if (Math.abs(S.curv) > 1e-4 && m > 0) { const R = 1 / (S.curv * K), a = d / R, x0 = xN - R; x = R + x0 * Math.cos(a) + hz0 * Math.sin(a); z = hz0 * Math.cos(a) - x0 * Math.sin(a); }
    _t.set(x, yN + y, z); const heel = heelOf(g, psi, pitch * (g.type === 'h' ? 0.8 : 0), V());
    if (air > 0.001) { g.hip.getWorldPosition(_h); c.group.worldToLocal(_h); const tk = air; _t.lerp(_x.set(_h.x * 1.05, _h.y - 0.24 * g.len, _h.z - (g.front ? -0.12 : 0.62) * g.len), tk); heel.lerp(_x.set(0, 0.25, 0.97), tk); pitch = lerp(pitch, g.type === 'b' ? 1.7 : 1.4, tk); }
    leg(c, g, _t.clone(), yw * (1 - air), g.type === 'h' ? pitch * 0.9 : pitch, heel);
  });
  S.gait = S.beh && M ? S.beh.id : air > 0.5 ? (fly ? 'fly' : 'land') : hop ? (S.ph === 'sit' ? 'stand' : S.ph === 'fly' ? 'leap' : S.ph) : c.legless ? (S.v > 1e-3 ? 'crawl' : 'stand') : m > 0.5 ? (g0.bound ? 'bound' : G.kit === 'mammal' && g0.trot > 0.5 ? 'trot' : 'walk') : 'stand'; if (!S.G) S.G = g0; faceMove(c, S, t, dt); return S;
}

// ---------- pełzanie: stawy leżą na torze jak u padalca ----------
function slither(c, S, t, dt, M) {
  const O = c.donors.G.D.pose, r = c.rig, bird = c.donors.F.kit === 'bird', chain = [r.root, ...r.back, ...(bird ? [] : r.neck), r.head].slice(0, bird ? 1 + r.back.length : undefined), abs = c.skeleton.abs, L = O.wave * c.info.length / c.scale, n = chain.length + r.tail.length, th = O.theta * clamp(n / 14, 0.35, 1), N = 128;
  if (!S.tab || S.tabL !== L) { S.tabL = L; S.tab = [[0, 0]]; let x = 0, z = 0; for (let i = 0; i < N; i++) { const a = th * Math.sin(TAU * (i + 0.5) / N); x += Math.sin(a) * L / N; z += Math.cos(a) * L / N; S.tab.push([x, z]); } S.eff = z / L; }
  const at = (s) => { const q = Math.floor(s / L), f = (s / L - q) * N, i = Math.min(N - 1, Math.floor(f)), a = S.tab[i], b = S.tab[i + 1]; return [lerp(a[0], b[0], f - i), q * S.tab[N][1] + lerp(a[1], b[1], f - i)]; };
  S.s += dt * S.v / c.scale / S.eff; const z0 = at(S.s)[1], pt = (o) => { const [x, z] = at(S.s + o - c.R0.z); return [x, z - z0]; }; S.G = { len: L * S.eff * c.scale, f: S.v / (L * S.eff * c.scale) }; const o = pt(c.R0.z); r.root.position.x = o[0]; let yaw = 0;
  chain.forEach((b, i) => { const a = abs[b.name].z, e = i < chain.length - 1 ? abs[chain[i + 1].name].z : i ? a + (a - abs[chain[i - 1].name].z) : a + c.trunkLen * 0.6, A = pt(a), E = pt(e), y = Math.atan2(E[0] - A[0], E[1] - A[1]); b.rotation.y = y - yaw; if (!i) S.y0 = y; else b.rotation.x = 0; b.rotation.z = 0; yaw = y; });
  if (!r.fan) tailBase(c, S, c.tailW.stand); yaw = S.y0; r.tail.forEach((b, i) => { if (r.fan) return; const a = c.tailRest[i].z, e = c.tailRest[i + 1].z, A = pt(a), E = pt(e), y = Math.atan2(A[0] - E[0], A[1] - E[1]); b.rotation.order = 'YXZ'; b.rotation.set(c.tailA[i], y - yaw, 0); yaw = y; });
  const up = M && M.raise ? M.raise : 0, k0 = Math.floor(chain.length * 0.5); if (up) { const B = chain.slice(Math.max(1, k0), bird ? undefined : -1); B.forEach((b) => { b.rotation.x = -up / B.length; }); if (!bird) { r.head.rotation.x = up; r.head.rotation.y += M.yaw || 0; } }
  if (bird) { const F = c.donors.F, H = birdPose(F).headStand, kf = c.k.F * F.u; const e = neckIK(c, kf * H[0], kf * H[1] * 0.75, 0); r.neck[0].rotation.y = r.neck[1].rotation.y = 0; r.head.rotation.set(-e, -S.y0 * 0.8 + S.look * 0.5, 0); } else r.head.rotation.y += S.look * 0.3 * (S.v > 0 ? 0 : 1);
}

// ---------- skok żaby: odbicie ze stałym przyspieszeniem, lot po paraboli, lądowanie ----------
function hopStep(c, S, dt, on, D, O) {
  const l = c.lam, q = Math.sqrt(l), L = c.rig.legs.find((g) => !g.front).len * c.scale, e = O.push * l; S.tp += dt; S.v = 0;
  if (S.ph === 'sit') { S.h = 0; S.pw = (S.pw || 0) * Math.exp(-dt * 12); if (on && S.tp > O.rest * q) { S.ph = 'push'; S.tp = 0; S.v0 = Math.sqrt(G9 * Math.max(0.3 * D, D - e * Math.cos(O.angle)) / Math.sin(2 * O.angle)); S.T = 2 * e / S.v0; S.back = 0; S.pit = c.st[0].f; } }
  if (S.ph === 'push') { const u = clamp(S.tp / S.T, 0, 1); S.v = S.v0 * Math.cos(O.angle) * u; S.h += S.v0 * Math.sin(O.angle) * u * dt; S.back += S.v * dt; S.pw = 1; S.pit = lerp(c.st[0].f, Math.max(c.st[0].f, 0.36) + 0.30, u); if (u >= 1) { S.ph = 'fly'; S.tp = 0; S.vy = S.v0 * Math.sin(O.angle); S.airT = 2 * S.vy / G9; S.top = 0; S.p0 = S.pit; } }
  else if (S.ph === 'fly') { S.v = S.v0 * Math.cos(O.angle); S.vy -= G9 * dt; S.h += S.vy * dt; S.top = Math.max(S.top, S.h); S.pit = lerp(S.p0, c.biped ? c.st[0].f : -0.04, sm(0, 1, S.tp / S.airT)); if (S.h <= 0 && S.vy < 0) { S.h = 0; S.ph = 'land'; S.tp = 0; S.front = 0; S.p0 = S.pit; } }
  else if (S.ph === 'land') { const T = O.landT * q, u = clamp(S.tp / T, 0, 1); S.v = S.v0 * Math.cos(O.angle) * 0.35 * (1 - u) ** 2; S.front += S.v * dt; S.pit = lerp(S.p0, c.st[0].f, sm(0.2, 1, u)); S.crouch = Math.sin(Math.PI * u); if (u >= 1) { S.ph = 'sit'; S.tp = 0; S.crouch = 0; } }
  S.G = { len: D, f: 1, top: S.top || 0, v0: S.v0 || 0, L };
}
function hopLeg(c, S, g, xN, yN, zN, yw, O) {
  const K = c.scale, T = V(xN, yN, zN), H = heelOf(g, g.psi ? g.psi[0] : 0, 0, V()); let pit = 0; g.hip.getWorldPosition(_h); c.group.worldToLocal(_h); const hip = _h.clone(), u = S.ph === 'fly' ? clamp(S.tp / S.airT, 0, 1) : 0, L = S.ph === 'land' ? clamp(S.tp / (O.landT * Math.sqrt(c.lam)), 0, 1) : 0, P = S.ph === 'push' ? clamp(S.tp / S.T, 0, 1) : 0, floor = yN - S.h / K;
  const back = V(xN * 0.6, hip.y - 0.42 * g.len, hip.z - 0.80 * g.len), tuck = V(xN * 0.85, hip.y - 0.45 * g.len, hip.z - 0.25 * g.len), ahead = V(xN, floor, zN + 0.3 * g.len);
  if (S.ph === 'push') { T.z -= S.back / K; T.y -= S.h / K; if (g.front) { const q = sm(0.25, 0.8, P); T.lerp(tuck, q); pit = 1.2 * q; } else { const q = sm(0.15, 1, P); H.lerp(_x.set(0, 0.85, 0.5), q); pit = 1.4 * q * q; } }
  else if (S.ph === 'fly') { if (g.front) { const q = sm(0.45, 0.9, u); T.copy(tuck).lerp(ahead, q); T.y = Math.max(T.y, floor); pit = lerp(1.2, 0, q); } else { const q = sm(0.35, 1, u); T.copy(back).lerp(_x.set(xN, Math.max(floor, hip.y - 0.7 * g.len), zN), q); T.y = Math.max(T.y, floor); H.lerp(_x.set(0, 0.35, 0.94), 1 - q); pit = lerp(1.9, 0.1, q); } }
  else if (S.ph === 'land' && g.front) { ahead.y = yN; ahead.z -= S.front / K; T.lerp(ahead, 1 - sm(0.55, 1, L)); T.y += 0.08 * g.len * Math.sin(Math.PI * sm(0.55, 1, L)); }
  leg(c, g, T, yw, pit, H);
}

// ---------- uderzenia skrzydeł: kąty dawcy skrzydeł (opis w bird.js), częstość × 1/√λ ----------
function wings(c, S, t, dt, st, fly, air) {
  const r = c.rig, W = c.donors.fore, O = birdPose(W), l = Math.sqrt(c.donors.Z.L / W.L), vr = S.v / Math.max(0.5, c.info.stall), slow = 1 - sm(1.1, 1.9, vr), start = fly ? 1 - sm(0.3, 1.1, vr) : 0; S.glide = (S.glide || 0) + ((fly && vr > 1.4 && Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1) > 0.72 ? 1 : 0) - (S.glide || 0)) * (1 - Math.exp(-dt * 9));
  const wf = lerp(O.wf[0], O.wf[1], start) / l, ds = lerp(0.56, 0.48, 1 - slow), gl = S.glide; S.wf = wf * (1 - gl); if (air > 0.02 && gl < 0.97) S.wp = (S.wp + dt * wf) % 1;
  const dn = S.wp < ds, u = dn ? S.wp / ds : (S.wp - ds) / (1 - ds), cs = Math.cos(Math.PI * u), up = dn ? 0 : Math.sin(Math.PI * Math.pow(u, 0.8)), pw = dn ? Math.sin(Math.PI * u) : 0, top = lerp(O.top[0], O.top[1], start), bot = lerp(O.bot[0], O.bot[1], start), fl = 1 - gl;
  r.wing({ open: air, flap: RAD * lerp(lerp(top, bot, 0.5 - 0.5 * (dn ? cs : -cs)), 5, gl), fold: lerp(0.02 + lerp(0.34, 0.30, slow) * up, 0.14, gl), pitch: RAD * lerp(-9 * pw + 14 * up, 3, gl), hand: RAD * fl * (16 * pw - lerp(10, 30, slow) * up), twist: RAD * fl * (-12 * pw + lerp(12, 65, slow) * up), sweep: RAD * lerp(14 * start * (dn ? -cs : cs) + 6 * slow, 0, gl) });
  r.root.position.y += (dn ? -cs : cs) * 0.05 * c.trunkLen * air * fl;
}
function faceMove(c, S, t, dt) {
  const f = c.faceParts; S.blink -= dt; if (S.blink < -0.16) S.blink = 3 + 5 * Math.abs(Math.sin(t * 12.9)); const shut = S.blink < 0 ? 1 : 0;
  if (f.kit === 'mammal') { f.eyes.forEach((e) => e.scale.set(1 - 0.3 * shut, 1 - 0.95 * shut, 1 - 0.3 * shut)); const tw = Math.max(0, Math.sin(t * 0.8)) ** 40; f.ears.forEach((e, i) => { const R = e.userData.rest; e.rotation.set(R[0] + (i ? 0.25 : 0) * tw, R[1], R[2]); }); S.wh = (S.wh || 0) + dt * 8 * TAU; f.whiskers.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (0.05 + 0.14 * S.m) * (0.5 + 0.5 * Math.sin(S.wh)); }); }
  else if (f.kit === 'herp') { const O = c.donors.H.D.pose; S.eye = S.eye || [{ y: 0, p: 0, ty: 0, tp: 0, t: 0.3 }, { y: 0, p: 0, ty: 0, tp: 0, t: 0.7 }]; f.eyes.forEach((e, i) => { const q = S.eye[i], R = e.userData.rest; q.t -= dt; if (q.t < 0) { q.t = 0.5 + 1.7 * Math.abs(Math.sin(t * 91.7 + i * 5.3)); q.ty = (Math.abs(Math.sin(t * 57.1 + i * 2.9)) * 2 - 1) * O.eyeYaw; q.tp = (Math.abs(Math.sin(t * 33.3 + i)) * 2 - 1) * O.eyePitch; } const w = 1 - Math.exp(-dt * 14); q.y += (q.ty - q.y) * w; q.p += (q.tp - q.p) * w; e.rotation.set(-(R[0] + q.p), R[1] + q.y, 0); }); }
}
LK.registerMove("gene", { medium: "land", prepare, animate, speedOf, flySpeed });
})();
