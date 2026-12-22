/* LifeKit — ptak: chód z kiwaniem głową, dziobanie, lot z machaniem i szybowanie (js/models/life/move/bird.js).
   Opis, źródła i założenia: docs/labs/pigeon.md.

   Chód: częstość kroków rośnie liniowo z prędkością, głowa kiwa się raz na krok — w fazie trzymania stoi w miejscu
   w przestrzeni (cofa się względem ciała dokładnie z prędkością chodu), w fazie wyrzutu przeskakuje do przodu; wyrzut
   zaczyna się z postawieniem stopy (podparcie na obu nogach). Lot: uderzenie skrzydeł ok. 6 Hz niezależnie od
   prędkości, przy starcie do 9 Hz; w górę skrzydło się składa, wolno — z odwróceniem dłoni, szybko — ze zgiętym
   nadgarstkiem. Tułów ptaka jest sztywny: jedna kość.
   Rig: { root, ribs, neck: [2], head, tail, legs: [{ hip, knee, ank, toe, a, b, c, mh, xN }], wing(pose), fan(kąt) }.
   Stan: { act: 'stand' | 'peck' | 'walk' | 'fly' | 'glide', speed, curv }. W c.q: v, h (wysokość), bank, curv, air. */
import { THREE } from '../../../core/three-global.js';
import '../lifekit.js';
(function () {
"use strict";
const LK = window.LifeKit, TAU = Math.PI * 2, RAD = Math.PI / 180, HEIGHT = 1.6;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// krok (nie dwukrok) przy prędkości v: częstość 3–8 Hz jak częstość kiwania głową
function gait(v) { const f = Math.max(1.2, 2.2 + 6.5 * v), step = v / f; return { f, step, duty: clamp(0.72 - 0.17 * v, 0.55, 0.72), hold: Math.min(0.57, 0.042 / Math.max(1e-4, step)) }; }
// 2 kości w płaszczyźnie (z, y): kąty kości od pionu w dół
function ik(a, b, tz, ty, bend) {
  const d = clamp(Math.hypot(tz, ty), Math.abs(a - b) + 1e-4, (a + b) * 0.9995), al = Math.atan2(tz, -ty), be = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), p1 = al + bend * be;
  return [p1, Math.atan2(tz - a * Math.sin(p1), -(ty + a * Math.cos(p1)))];
}
const _v = new THREE.Vector3();
// postawa: wartości gołębia; gatunek podmienia je w D.pose (długości w jednostkach gołębia, kąty w stopniach)
const POSE = { stand: 30, walk: 20, peck: -20, peckDrop: 0.010, headStand: [0.021, 0.092], headWalk: [0.032, 0.076], headFly: [0.045, 0.036, 0.062, 0.016], peckHead: [0.044, 0.046, 0.092, 0.034], peckTilt: 1.15,
  footZ: 0.012, lift: 0.022, tuck: [-0.029, -0.010], tarsus: [-0.42, -0.62, 0.30], roll: 0.03, breath: 28, tailUp: 0, fan: 3.5, wf: [6.1, 8.8], top: [46, 72], bot: [-34, -55], slowV: [6, 12], bob: true, float: 0.012, swimHead: [0.024, 0.080] };
function animate(c, t, dt, st) {
  const r = c.rig, k = c.dims.s, O = c.pose || (c.pose = { ...POSE, ...c.dims.pose }), S = c.q || (c.q = { v: 0, h: 0, air: 0, curv: 0, bank: 0, phase: 0, m: 0, peck: 0, pk: 0, wp: 0, flap: 0, breath: 0, glide: 0, gl: 0, swim: 0, pad: 0, look: 0, lookTo: 0, lookT: 0 });
  const ease = (q) => 1 - Math.exp(-dt * q), act = st.act || "stand", fly = act === "fly" || act === "glide";
  // ---------- prędkość i wysokość: start z uderzeń skrzydeł, lądowanie z wytracaniem prędkości ----------
  if (fly) { S.air += (1 - S.air) * ease(7); if (S.air > 0.6) S.v += clamp(st.speed - S.v, -5 * dt, 6 * dt); }
  else if (S.v > 0.9) S.v = Math.max(0.6, S.v - 6 * dt);
  else { S.air += (0 - S.air) * ease(8); const w = act === "walk" || act === "swim" ? st.speed : 0; S.v += clamp(w - S.v, -1.5 * dt, 1.2 * dt); }
  const air = S.air; S.h += (HEIGHT * air * sm(0.3, 6, S.v) - S.h) * ease(fly ? 2.5 : 6); if (S.h < 1e-4) S.h = 0;
  S.curv += ((st.curv || 0) * (fly || S.v > 0.9 ? 1 : 1 - air) - S.curv) * ease(3);
  S.bank += (Math.atan2(S.v * S.v * S.curv, 9.81) * air - S.bank) * ease(5);
  S.swim += ((act === "swim" ? 1 : 0) - S.swim) * ease(2.2); if (S.swim < 1e-3) S.swim = 0; const sw = S.swim * (1 - air);
  S.m += ((S.v > 0.01 && air < 0.5 && sw < 0.5 ? 1 : 0) - S.m) * ease(10);
  S.peck += ((act === "peck" && air < 0.3 && S.v < 0.02 ? 1 : 0) - S.peck) * ease(4);
  const G = (c.dims.gait || gait)(clamp(S.v, 0.05, 0.9)); if (!O.bob) G.hold = 0; const m = S.m * (1 - air), v = Math.min(S.v, 0.9);
  if (air < 0.6 && S.v > 0.005) S.phase = (S.phase + dt * v / (2 * G.step)) % 1;
  const p = S.phase, b = (2 * p) % 1, w2 = Math.sin(2 * TAU * p);

  // ---------- skrzydła ----------
  const slow = 1 - sm(O.slowV[0], O.slowV[1], S.v), start = fly || S.v > 0.9 ? 1 - sm(2, 7, S.v) : 0;
  // szybowanie: na życzenie, a w locie krótkie przerwy między seriami uderzeń (w pomiarach przy 8–20 m/s)
  S.gl = S.gl > 0 ? S.gl - dt : 0; const auto = act === "fly" && S.v > 8 && Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1) > 0.72 ? 1 : 0;
  S.glide += ((act === "glide" && S.v > 6 ? 1 : auto) - S.glide) * ease(9);
  const wf = lerp(O.wf[0], O.wf[1], start), ds = lerp(0.56, 0.48, sm(6, 19, S.v)); S.wf = wf * (1 - S.glide);
  if (air > 0.02 && S.glide < 0.97) S.wp = (S.wp + dt * wf) % 1;
  const dn = S.wp < ds, u = dn ? S.wp / ds : (S.wp - ds) / (1 - ds), cs = Math.cos(Math.PI * u), up = dn ? 0 : Math.sin(Math.PI * Math.pow(u, 0.8)), pw = dn ? Math.sin(Math.PI * u) : 0;
  const top = lerp(O.top[0], O.top[1], start), bot = lerp(O.bot[0], O.bot[1], start), fl = 1 - S.glide;
  const flap = lerp(lerp(top, bot, 0.5 - 0.5 * (dn ? cs : -cs)), 5, S.glide);
  r.wing({ open: air, flap: flap * RAD, fold: lerp(0.02 + lerp(0.34, 0.30, slow) * up, lerp(0.10, 0.34, sm(8, 20, S.v)), S.glide),
    pitch: RAD * lerp(-9 * pw + 14 * up, 3, S.glide), hand: RAD * fl * (16 * pw - lerp(10, 30, slow) * up), twist: RAD * fl * (-12 * pw + lerp(12, 65, slow) * up), sweep: RAD * lerp(14 * start * (dn ? -cs : cs) + 6 * slow, 0, S.glide) });
  r.fan(RAD * lerp(O.fan, lerp(lerp(34, 13, sm(6, 11, S.v)), 6, sm(11, 19, S.v)) * (1 + 0.5 * (!fly && S.v > 0.9 ? 1 : 0)), air));

  // ---------- tułów ----------
  S.breath = (S.breath + dt * O.breath / 60) % 1; const br = 0.5 - 0.5 * Math.cos(TAU * S.breath);
  r.ribs.scale.set(1 + 0.015 * br, 1 + 0.02 * br, 1);
  S.pk = (S.pk + dt * 1.1 * S.peck) % 1;   // jedno dziobnięcie: opuszczenie, chwyt, uniesienie
  const pkd = S.peck * (0.62 + 0.38 * sm(0.25, 0.42, S.pk) * (1 - sm(0.55, 0.75, S.pk)));
  const land = !fly && S.v > 0.9 ? 1 - sm(1, 7, S.v) : 0;
  const pitch = RAD * lerp(lerp(lerp(lerp(O.stand, O.walk, m), 2, sw), O.peck, pkd), lerp(lerp(26, 9, sm(5, 10, S.v)), 2, sm(10, 19, S.v)) + 22 * Math.max(land, start * 0.6), air);
  const rest = r.root.userData.rest, base = lerp(rest.y, k * O.float, sw);
  r.root.position.set(k * 0.003 * Math.sin(TAU * p) * m, base + k * (0.0022 * Math.cos(2 * TAU * (p - 0.1)) * m - O.peckDrop * pkd + 0.0012 * Math.sin(t * 1.7) * sw) + (0.012 * (dn ? cs : -cs) * -1) * air * fl * k, rest.z);
  r.root.rotation.set(-pitch, (O.roll - 0.03) * 0.8 * Math.sin(TAU * p) * m, O.roll * Math.sin(TAU * p) * m + 0.012 * Math.sin(t * 1.3) * sw);
  r.tail.rotation.set(lerp(0.06 + O.tailUp, -0.04, air) - 0.10 * (1 - air) * m * 0.3 * w2 + 0.25 * land, 0, 0);

  // ---------- szyja i głowa: cel w układzie ptaka, głowa pozioma ----------
  c.group.updateMatrixWorld(true);
  r.neck[0].getWorldPosition(_v); c.group.worldToLocal(_v); const n0z = _v.z, n0y = _v.y;
  S.padf = 1.0 + 3.2 * S.v; if (sw > 0.01 && S.v > 0.01) S.pad = (S.pad + dt * S.padf) % 1;
  const thr = 1 - G.hold, E = G.step * G.hold, rel = b < thr ? E * (sm(0, 1, b / thr) - 0.5) : E * (0.5 - (b - thr) / G.hold);
  S.hold = b >= thr; S.G = G;
  // rozglądanie w staniu: szybkie skoki głowy i postoje (sakkady), nie płynny obrót
  S.lookT -= dt; if (S.lookT < 0) { S.lookT = 0.5 + 1.6 * Math.abs(Math.sin(t * 7.1)); S.lookTo = 0.9 * Math.sin(t * 13.7); } S.look += (S.lookTo * (1 - m) * (1 - air) * (1 - S.peck) - S.look) * ease(18);
  let hz = lerp(n0z + k * lerp(O.headStand[0], O.swimHead[0], sw), n0z - r.root.position.z + rest.z + k * O.headWalk[0] + rel, m), hy = lerp(base + k * lerp(O.headStand[1], O.swimHead[1], sw), base + k * O.headWalk[1], m), hp = 0;
  const lz = lerp(n0z + k * O.peckHead[0], n0z + k * O.peckHead[1], S.pk), ly = lerp(k * O.peckHead[2], k * O.peckHead[3], sm(0.25, 0.42, S.pk) * (1 - sm(0.55, 0.75, S.pk)));
  hz = lerp(hz, lz, S.peck); hy = lerp(hy, ly, S.peck); hp = lerp(hp, O.peckTilt, S.peck);
  const fz = n0z + k * lerp(O.headFly[0], O.headFly[2], sm(6, 14, S.v)), fy = n0y + k * lerp(O.headFly[1], O.headFly[3], sm(6, 14, S.v)); hz = lerp(hz, fz, air); hy = lerp(hy, fy, air); hp = lerp(hp, 0.08, air);
  const [q1, q2] = ik(r.nA, r.nB, hz - n0z, hy - n0y, 1), e1 = q1 - Math.PI / 2, e2 = q2 - Math.PI / 2;   // uniesienie nad poziom
  const turn = clamp(S.curv * rel * m, -0.3, 0.3);   // na łuku głowa nie obraca się z ciałem w czasie trzymania
  const R0 = r.root.rotation.x, R1 = r.nE1 - e1, R2 = r.nE2 - e2;
  r.neck[0].rotation.set(R1 - R0, S.look * 0.15, 0); r.neck[1].rotation.set(R2 - R1, S.look * 0.2, 0); r.head.rotation.set(hp - R2, S.look * 0.7 + turn, 0);
  // w zakręcie w locie głowa zostaje pozioma (przechył niesie całe ciało)
  r.head.rotation.z = -S.bank * 0.8;

  // ---------- nogi ----------
  c.group.updateMatrixWorld(true);
  const contact = G.duty * 2 * G.step, trunk = r.root;
  r.legs.forEach((g, i) => {
    g.hip.getWorldPosition(_v); c.group.worldToLocal(_v);
    const q = (p + (i ? 0.5 : 0)) % 1; let d, y = 0, psi, curl = 0;   // psi: pochylenie skoku (staw za stopą −, przed +)
    if (q < G.duty) { const s = q / G.duty; d = contact * (0.5 - s); psi = lerp(O.tarsus[1], O.tarsus[2], s); }
    else { const s = (q - G.duty) / (1 - G.duty), e = sm(0, 1, s); d = contact * (e - 0.5); y = k * O.lift * Math.sin(Math.PI * s); psi = lerp(O.tarsus[2], O.tarsus[1], e) + 0.55 * Math.sin(Math.PI * s); curl = Math.sin(Math.PI * Math.min(1, s * 1.15)) ** 1; if (s > 0.87) curl = 0.0 + curl * 1; }
    d *= m; y *= m; curl *= m; psi = lerp(O.tarsus[0], psi, m);
    let fx = g.xN, fz2 = k * O.footZ + d; if (Math.abs(S.curv) > 1e-4 && m > 0) { const R = 1 / S.curv, a = d / R, x0 = g.xN - R, z0 = k * O.footZ; fx = R + x0 * Math.cos(a) + z0 * Math.sin(a); fz2 = z0 * Math.cos(a) - x0 * Math.sin(a); }
    let az = fz2 + g.c * Math.sin(psi), ay = y + g.mh + g.c * Math.cos(psi);
    if (sw > 0.001) {   // pływanie: stopy pod tułowiem na zmianę — pchnięcie w tył z rozpostartą błoną, powrót ze zwiniętymi palcami
      const u = (S.pad + (i ? 0.5 : 0)) % 1, pw2 = u < 0.45, h = pw2 ? u / 0.45 : (u - 0.45) / 0.55, on = Math.min(1, S.v / 0.08), z = (pw2 ? lerp(1, -1, sm(0, 1, h)) : lerp(-1, 1, sm(0, 1, h))) * on;
      az = lerp(az, r.root.position.z + k * (0.002 + 0.012 * z), sw); ay = lerp(ay, r.root.position.y - k * 0.052, sw); psi = lerp(psi, 0.62 - 0.62 * z, sw); curl = lerp(curl, on * (pw2 ? 0.55 : 0.55 + 0.75 * Math.sin(Math.PI * h)) + 0.35 * (1 - on), sw); fx = lerp(fx, _v.x, sw);
    }
    if (air > 0.001) {   // w locie nogi podkurczone do tyłu, pod ogonem; przed lądowaniem wysunięte w dół
      const tk = air * (1 - land * 0.85), cp = Math.cos(R0), sp = Math.sin(R0), ly0 = k * O.tuck[0], lz0 = k * O.tuck[1]; const ty = trunk.position.y + ly0 * cp - lz0 * sp, tz = trunk.position.z + ly0 * sp + lz0 * cp;
      az = lerp(az, tz, tk); ay = lerp(ay, ty, tk); psi = lerp(psi, 1.62 + pitch * 1, tk); curl = lerp(curl, 0.75, tk); fx = lerp(fx, _v.x, tk);
    }
    const dx = fx - _v.x, dy = _v.y - ay, fi = Math.atan2(dx, Math.max(0.01, dy)) * (1 - air), [p1, p2] = ik(g.a, g.b, az - _v.z, -Math.hypot(dx * (1 - air), dy), 1);
    // skok wskazuje w dół od stawu do palców: kąt od pionu = −psi
    const p3 = -psi; g.hip.rotation.set(-p1 - R0, 0, fi, "ZXY"); g.knee.rotation.set(-(p2 - p1), 0, 0); g.ank.rotation.set(-(p3 - p2), 0, 0); g.toe.rotation.set(p3 + curl * 1.2 + air * (1 - land * 0.85) * 1.7, 0, 0); g.curl = curl;
  });
  S.gait = air > 0.5 ? (S.v < 6 && fly ? "start" : !fly ? "land" : S.glide > 0.5 ? "glide" : "fly") : S.swim > 0.5 ? "swim" : S.peck > 0.5 ? "peck" : m > 0.5 ? "walk" : "stand";
  return S;
}
LK.registerMove("bird", { medium: "land", gait, animate });
})();
