/* LifeKit — chód małego gryzonia (js/models/life/move/rodent.js). Opis i źródła: docs/labs/hamster.md → „Chód”.

   quad.js jest dla dużych zwierząt (krok ≥ 0,35 s, śródstopie uniesione); mały gryzoń robi 3–8 kroków na sekundę na
   ugiętych nogach i stawia całą stopę. Tu z prędkości wynika wszystko: długość kroku i czas wymachu z pomiarów myszy
   (Herbin i in. 2006: kroki 4,7 → 9,7 cm między 0,2 a 0,85 m/s, wymach 124 → 71 ms między 3 a 8,4 Hz), przeliczone na
   wielkość zwierzęcia podobieństwem dynamicznym (długości × λ, czasy i prędkości × √λ). Częstość = prędkość / krok,
   więc stopa na ziemi nie ślizga się. Poniżej granicy chód (cztery takty: lewa tylna, lewa przednia, prawa tylna,
   prawa przednia), powyżej kłus (pary po przekątnej). Zwierzę z pose.gait = 'bound' (wiewiórka) skacze: obie tylne łapy razem, potem przednie jedna za
   drugą, grzbiet zgina się i prostuje. Siad (act 'sit'): tułów pionowo, przednie łapy przy piersi, ogon nad grzbietem.
   Rig: { root, spine, chest, ribs, neck: [2], head, tail: [..], legs: [{ hip, knee, foot, a, b, ball, ank, bend, front, xN, zN }] }
   (ball: od stawu skokowego / nadgarstka do poduszek palców, ank: wysokość stawu nad ziemią); dims: { lambda, s, drop } (drop: o ile tułów w postawie jest niżej niż w bryle spoczynkowej).
   Stan: { speed (m/s), curv (1/m, + w lewo), sleep: 0..1, sniff: 0..1 }. */
import { THREE } from '../../../core/three-global.js';
import '../lifekit.js';
(function () {
"use strict";
const LK = window.LifeKit, TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const OFF = { walk: [0.75, 0.25, 0, 0.5], trot: [0.5, 1, 1, 0.5], bound: [0.46, 0.55, 0, 0.04] };   // LF, RF, LH, RH — chwila postawienia stopy

// krok przy prędkości v (m/s) dla zwierzęcia λ razy dłuższego od myszy
function stride(v, lambda) {
  const q = Math.sqrt(lambda), vm = v / q;
  const len = lambda * Math.max(0.03, 0.047 + (0.097 - 0.047) / (0.848 - 0.202) * (vm - 0.202));
  const f = v / len, fm = f * q;
  const swing = q * clamp(0.124 + (0.071 - 0.124) / (8.4 - 3) * (fm - 3), 0.036, 0.14);
  return { len, f, swing, duty: clamp(1 - swing * f, 0.36, 0.85), trot: smooth((vm - 0.17) / 0.06) };
}
function ik(a, b, tz, ty, bend) {
  let d = Math.hypot(tz, ty); d = clamp(d, Math.abs(a - b) + 1e-5, (a + b) * 0.9995);
  const al = Math.atan2(tz, -ty), be = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), p1 = al + bend * be;
  return [p1, Math.atan2(tz - a * Math.sin(p1), -(ty + a * Math.cos(p1)))];
}
const _v = new THREE.Vector3();
function animate(c, t, dt, st) {
  const r = c.rig, S = c.q || (c.q = { phase: 0, v: 0, m: 0, sleep: 0, sniff: 0, breath: 0, curv: 0, sit: 0 }), O = c.dims.pose || {};
  const ease = (k) => 1 - Math.exp(-dt * k);
  const asleep = st.sleep || 0, sitW = st.act === "sit" && !asleep ? 1 : 0, sniffW = st.sniff || (st.act === "sniff" ? 1 : 0), want = asleep || sitW ? 0 : st.speed || 0;
  S.v += clamp(want - S.v, -(O.acc || 2.5) * dt, (O.acc || 2.5) * dt); S.curv = st.curv || 0;
  S.m += ((S.v > 0.004 ? 1 : 0) - S.m) * ease(9);
  S.sleep += (asleep - S.sleep) * ease(1.6); S.sniff += (sniffW - S.sniff) * ease(4);
  const G = stride(Math.max(0.03, S.v), c.dims.lambda), k = c.dims.s, m = S.m, sl = S.sleep, bd = O.gait === "bound" ? 1 : 0; S.sit += (sitW - S.sit) * ease(3.5); const si = S.sit * (1 - m);
  if (bd) { G.trot = 0; if (O.reach) G.duty = Math.min(G.duty, O.reach / G.len); }
  if (S.v > 0.004) S.phase = (S.phase + dt * S.v / G.len) % 1;
  const p = S.phase, w2 = Math.sin(2 * TAU * p), w1 = Math.sin(TAU * p);

  // ---------- ciało ----------
  // oddech: 74 / min w spoczynku, 127 / min w biegu, 33 / min we śnie (średnia i granice zakresu z danych)
  const bpm = lerp(lerp(74, 127, m * clamp(S.v / 0.5, 0, 1)), 33, sl); S.breath = (S.breath + dt * bpm / 60) % 1;
  const br = 0.5 - 0.5 * Math.cos(TAU * S.breath);
  if (r.ribs) r.ribs.scale.set(1 + 0.045 * br, 1 + 0.035 * br, 1);
  r.root.position.copy(r.root.userData.rest);
  r.root.position.y += k * (0.0012 * w2 * m * G.trot - 0.0030 * sl) - (c.dims.drop || 0);
  r.root.rotation.set(0.03 * w2 * m * G.trot + 0.03 * sl, 0, 0.035 * w1 * m * (1 - 0.6 * G.trot));
  r.spine.rotation.set(0.04 * sl, 0.05 * w1 * m * (1 - G.trot), 0);
  r.chest.rotation.set(0.06 * sl - 0.025 * w2 * m * G.trot, -0.05 * w1 * m * (1 - G.trot) + 0.10 * sl, 0);
  if (bd) {   // skok: f — zgięcie grzbietu (0 po odbiciu tylnych łap, 1 gdy tylne łapy wyprzedzają przednie); dwa uniesienia na krok
    const f = 0.5 - 0.5 * Math.cos(TAU * (p - 0.38)), A = (O.flex || 0.3) * m * clamp(0.35 + S.v / 2, 0, 1);
    r.root.position.y += m * (O.hop || 0.01) * clamp(0.4 + S.v * 0.4, 0, 1.6) * (0.5 - 0.5 * Math.cos(2 * TAU * (p - 0.18)));
    r.root.rotation.x = -A * f + 0.10 * A; r.root.rotation.z = 0; r.spine.rotation.set(A * f, 0, 0); r.chest.rotation.set(A * f * 0.7 - 0.05 * A, 0, 0); S.comp = -(A * f * 0.7 + 0.05 * A);
  } else S.comp = 0;
  if (si > 0.001) { r.root.position.y -= (O.sitDrop || 0) * si; r.root.rotation.x -= 1.05 * si; r.spine.rotation.x += 0.20 * si; r.chest.rotation.x += 0.25 * si; }
  // rozglądanie i węszenie: powolne ruchy głowy; w ruchu głowa stabilna
  const idle = (1 - m) * (1 - sl), sn = S.sniff * (1 - sl);
  const yaw = idle * (0.30 * Math.sin(t * 0.43) * Math.sin(t * 0.19 + 1) + 0.10 * Math.sin(t * 1.1)) + clamp(S.curv * 0.05, -0.25, 0.25) * m;
  const nod = sn * (0.10 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 4.3)) + 0.02 * Math.sin(t * 0.6) * idle;
  r.neck[0].rotation.set(0.25 * si + S.comp * 0.4 + -0.10 * sn + nod * 0.4 + 0.08 * sl, yaw * 0.4, 0);
  r.neck[1].rotation.set(0.20 * si + S.comp * 0.3 + -0.06 * sn + nod * 0.3 + 0.08 * sl, yaw * 0.3, 0);
  r.head.rotation.set(0.15 * si + S.comp * 0.3 + -0.05 * sn + nod * 0.4 + 0.10 * sl, yaw * 0.4 + 0.15 * sl, 0.08 * idle * Math.sin(t * 0.31));
  if (O.tail) {   // długi ogon: kąty kolejnych kręgów w postawach, w biegu fala od nasady
    const run = m * clamp(S.v / 1.2, 0, 1); r.tail.forEach((b, i) => b.rotation.set(lerp(lerp(lerp(O.tail.stand[i], O.tail.run[i], run), O.tail.sit[i], si), O.tail.sleep[i], sl) + 0.055 * run * Math.sin(TAU * p - i * 0.7) + 0.02 * (1 - m) * Math.sin(t * 1.1 - i * 0.6), 0.05 * (1 - m) * Math.sin(t * 0.7 - i * 0.5) + clamp(-S.curv * 0.08, -0.1, 0.1) * m + 0.22 * sl, 0));
  } else r.tail.forEach((b, i) => b.rotation.set(0.05 * w2 * m, 0.08 * w1 * m + 0.03 * Math.sin(t * 0.9 + i), 0));

  // ---------- nogi ----------
  c.group.updateMatrixWorld(true);
  const contact = G.duty * G.len;
  r.legs.forEach((g, i) => {
    g.hip.getWorldPosition(_v); c.group.worldToLocal(_v);
    const q = (((p + (bd ? OFF.bound[i] : lerp(OFF.walk[i], OFF.trot[i], G.trot))) % 1) + 1) % 1;
    let d, y = 0, pitch;   // d: położenie stopy przed (+) i za (−) miejscem środka podparcia, pitch: pięta w górę
    if (q < G.duty) {
      const u = q / G.duty; d = contact * (0.5 - u); pitch = (g.front ? 0.9 : 0.8) * smooth((u - 0.55) / 0.45);
    } else {
      const u = (q - G.duty) / (1 - G.duty), e = smooth(u);
      d = contact * (e - 0.5); y = (O.lift || k * (g.front ? 0.006 : 0.007)) * Math.sin(Math.PI * u) * (0.6 + 0.4 * G.trot);
      pitch = lerp(g.front ? 0.9 : 0.8, 0, smooth(u * 1.15));
    }
    d *= m; y *= m; pitch *= m;
    // na łuku: stopa stoi w miejscu na ziemi, ciało obraca się wokół środka skrętu
    let fx = g.xN, fz = g.zN + d;
    if (Math.abs(S.curv) > 1e-4 && m > 0) { const R = 1 / S.curv, a = d / R, x0 = g.xN - R, z0 = g.zN; fx = R + x0 * Math.cos(a) + z0 * Math.sin(a); fz = z0 * Math.cos(a) - x0 * Math.sin(a); }
    if (si > 0.001) { if (!g.front) fz += (O.sitFoot || 0) * si; }
    // staw skokowy z poduszki palców i pochylenia stopy
    const az = fz - g.ball * Math.cos(pitch) + g.ank * Math.sin(pitch), ay = y + g.ank * Math.cos(pitch) + g.ball * Math.sin(pitch);
    // noga leży w płaszczyźnie pochylonej w bok o fi (od biodra do stopy)
    let aZ = az, aY = ay; if (si > 0.001 && g.front) { aZ = lerp(az, _v.z + 0.024, si); aY = lerp(ay, _v.y - 0.018 + 0.0015 * Math.sin(t * 9), si); fx = lerp(fx, g.xN * 0.45, si); pitch = lerp(pitch, 0.35, si); }   // siad: łapki razem przy piersi
    const dx = fx - _v.x, dy = _v.y - aY, fi = Math.atan2(dx, Math.max(0.004, dy));
    const [p1, p2] = ik(g.a, g.b, aZ - _v.z, -Math.hypot(dx, dy), g.bend);
    let P = 0; for (let b = g.hip.parent; b && b.isBone; b = b.parent) P += b.rotation.x;
    g.hip.rotation.set(-p1 - P, 0, fi, "ZXY");
    g.knee.rotation.set(-(p2 - p1), 0, 0);
    g.foot.rotation.set(p2 + pitch, 0, -fi);
  });
  S.gait = m < 0.5 ? (sl > 0.5 ? "sleep" : si > 0.5 ? "sit" : "stand") : bd ? "bound" : G.trot > 0.5 ? "trot" : "walk";
  S.G = G; S.bpm = bpm;
  return S;
}
LK.registerMove("rodent", { medium: "land", stride, animate });
})();
