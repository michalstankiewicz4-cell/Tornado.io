/* LifeKit — ruch gadów i płazów (js/models/life/move/herp.js). Opisy i źródła: docs/labs/{sand-lizard,slow-worm,common-frog,
   tree-frog,chameleon}.md. Sposób ruchu wybiera pose.mode:
   - 'sprawl' — jaszczurka: kłus na nogach w bok, tułów wygina się falą stojącą z węzłami przy obręczach barkowej i miednicznej,
     ogon falą biegnącą; częstość kroku i udział podparcia z pomiarów (pose.gait);
   - 'snake' — padalec: całe ciało przechodzi po tym samym torze (bez ślizgu w bok); po zatrzymaniu kształt zostaje;
   - 'hop' — żaba: skok z mechaniki — odbicie ze stałym przyspieszeniem na drodze wyprostu nóg, lot po paraboli, lądowanie
     na przednich nogach; prędkość startu wynika z długości skoku;
   - 'branch' — kameleon: powolny chód po gałęzi z kołysaniem, oczy patrzą niezależnie, ogon zwija się w spoczynku.
   Nogi: kinematyka odwrotna w 3D (kolano w stronę pole). Stan: { act, speed, curv }; w c.q: v, h, gait, G. */
import { THREE } from '../../../core/three-global.js';
import '../lifekit.js';
(function () {
"use strict";
const LK = window.LifeKit, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G9 = 9.81, _h = V(), _t = V(), _k = V(), _d = V(), _p = V(), _a = V(), _x = V(), _z = V(), _y = V(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion();

// obrót kości w układzie zwierzęcia (group), dziecko od rodzica
function qOf(c, b, out) { b.getWorldQuaternion(out); return out.premultiply(_qi.copy(c.group.getWorldQuaternion(new THREE.Quaternion())).invert()); }
const _rest = V(), _qp = new THREE.Quaternion(), _qw = new THREE.Quaternion();
function aim(c, bone, sg, dir) { qOf(c, bone.parent, _qp).invert(); _d.copy(dir).applyQuaternion(_qp).normalize(); bone.quaternion.setFromUnitVectors(_rest.set(sg, 0, 0), _d); bone.updateMatrixWorld(true); }
// noga: T — miejsce palców, H — kierunek od palców do stawu skokowego, yaw — obrót stopy, pitch — zgięcie palców
function leg(c, g, T, heel, yaw, pitch) {
  g.hip.getWorldPosition(_h); c.group.worldToLocal(_h); _a.copy(heel).normalize().multiplyScalar(g.c).add(T);
  _d.subVectors(_a, _h); let d = _d.length(); const max = (g.a + g.b) * 0.998, min = Math.abs(g.a - g.b) + 1e-5, D = clamp(d, min, max); _d.multiplyScalar(1 / Math.max(1e-6, d)); if (D !== d) _a.copy(_h).addScaledVector(_d, D);
  const ca = clamp((g.a * g.a + D * D - g.b * g.b) / (2 * g.a * D), -1, 1), sa = Math.sqrt(1 - ca * ca); _p.set(g.pole[0] * g.sg, g.pole[1], g.pole[2]).addScaledVector(_d, -_p.dot(_d)); _p.addScaledVector(_d, -_p.dot(_d)).normalize();
  _k.copy(_h).addScaledVector(_d, g.a * ca).addScaledVector(_p, g.a * sa);
  aim(c, g.hip, g.sg, _x.subVectors(_k, _h)); aim(c, g.knee, g.sg, _x.subVectors(_a, _k)); aim(c, g.foot, g.sg, _x.subVectors(T, _a));
  // stopa: przód (Z zwierzęcia, obrócony o yaw i pitch) leży w spoczynku wzdłuż ±X
  _z.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); _x.copy(_z).multiplyScalar(g.sg); const up = _t.set(Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch)); _p.crossVectors(_x, up); _m.makeBasis(_x, up, _p); _q.setFromRotationMatrix(_m); g.toe.quaternion.copy(qOf(c, g.toe.parent, _qw).invert().multiply(_q));
}
const eyeAim = (S, r, O, t, dt, k) => { S.eye = S.eye || r.eyes.map((e, i) => ({ y: 0, p: 0, ty: 0, tp: 0, t: 0.3 + i * 0.4 })); r.eyes.forEach((e, i) => { const q = S.eye[i], R = e.userData.rest; q.t -= dt; if (q.t < 0) { const a = Math.abs(Math.sin(t * 91.7 + i * 5.3)), b = Math.abs(Math.sin(t * 57.1 + i * 2.9)); q.t = 0.5 + 1.7 * a; q.ty = (b * 2 - 1) * O.eyeYaw; q.tp = (Math.abs(Math.sin(t * 33.3 + i)) * 2 - 1) * O.eyePitch; } const w = 1 - Math.exp(-dt * k); q.y += (q.ty - q.y) * w; q.p += (q.tp - q.p) * w; e.rotation.set(-(R[0] + q.p), R[1] + q.y, 0); }); };

const T3 = V(), H3 = V();
// ---------- jaszczurka i kameleon: chód ----------
function walk(c, t, dt, st, S, O, r, branch) {
  S.rock = S.rock || 0; const ease = (k) => 1 - Math.exp(-dt * k), want = st.act === "walk" || st.act === "run" ? st.speed : 0; let v = want;
  if (branch && want) v = want * (1 + 0.75 * Math.sin(TAU * S.rock)); S.rock = (S.rock + dt * (O.rockHz || 0)) % 1;   // kameleon: krok z kołysaniem przód–tył
  S.v += clamp(v - S.v, -O.acc * dt, O.acc * dt); if (S.v < 1e-5) S.v = 0; S.m += ((want ? 1 : 0) - S.m) * ease(branch ? 3 : 10); S.curv = st.curv || 0;
  const G = O.gait(Math.max(O.vMin, branch ? want || O.vMin : S.v)); G.duty = Math.min(G.duty, O.reach * c.dims.s / G.len); S.G = G; S.phase = (S.phase + dt * S.v / G.len) % 1;
  const p = S.phase, m = S.m, run = clamp(S.v / O.vRef, 0, 1), A = O.bend * m * (0.55 + 0.45 * run), w = -Math.cos(TAU * p), rest = r.root.userData.rest, k = c.dims.s, br = Math.sin(TAU * (S.breath = (S.breath + dt * O.breath / 60) % 1));
  // miednica i barki skręcają się przeciwnie; suma skrętów tułowia oddaje różnicę
  const nS = r.spine.length - 1, trunk = O.trunk; r.root.position.copy(rest); r.root.position.y += k * (O.rise * m + 0.02 * O.rise * w - (O.low || 0) * (1 - m)); if (branch) r.root.position.x = k * 0.002 * Math.sin(TAU * p) * m; r.root.rotation.set(O.pitch || 0, A * w, (branch ? 0.05 : 0.03) * w * m);
  for (let i = 1; i <= nS; i++) { const b = r.spine[i], isT = i <= trunk; b.rotation.set(i === 1 ? -(O.pitch || 0) * 0.6 : 0, isT ? -2 * A * w / trunk + S.curv * 0.02 * m : 0, 0); }
  const look = (1 - m) * 0.35 * Math.sin(t * 0.37) * sm(0.2, 0.7, Math.sin(t * 0.23 + 1) * 0.5 + 0.5);
  r.head.rotation.y = A * w * 0.95 + look; r.head.rotation.x = (O.headUp || 0) * (1 - 0.6 * m) + 0.04 * Math.sin(t * 0.5) * (1 - m); if (nS > trunk + 1) r.spine[nS - 1].rotation.x = -(O.pitch || 0) * 0.3;
  if (branch) { S.coil += ((want ? 0.25 : 1) - S.coil) * ease(0.9); const n = r.tail.length; r.tail.forEach((b, i) => { const f = i / (n - 1); b.rotation.set(-(O.coil0 + S.coil * lerp(0.05, O.coil1, Math.pow(f, 0.9))) + 0.02 * Math.sin(t * 0.8 - i * 0.5), 0.03 * Math.sin(TAU * p - i * 0.4) * m, 0); }); }
  else r.tail.forEach((b, i) => b.rotation.set(i === 0 ? O.tailDrop || 0 : 0, -A * O.tailAmp * Math.sin(TAU * p - 0.7 - i * O.tailLag) + 0.03 * (1 - m) * Math.sin(t * 0.3 - i * 0.5), 0));
  if (r.throat) r.throat.position.copy(r.throat.userData.rest).y -= k * O.throatAmp * (0.5 + 0.5 * Math.sin(t * TAU * O.throatHz));
  c.group.updateMatrixWorld(true);
  const contact = G.duty * G.len;
  r.legs.forEach((g, i) => {
    const q = (p + O.off[i]) % 1; let d, y = 0, pit = 0;
    if (q < G.duty) { const u = q / G.duty; d = contact * (0.5 - u); pit = O.peel * sm(0.6, 1, u); } else { const u = (q - G.duty) / (1 - G.duty); d = contact * (sm(0, 1, u) - 0.5); y = k * O.lift * Math.sin(Math.PI * u); pit = O.peel * (1 - sm(0, 0.6, u)); }
    d *= m; y *= m; pit *= m; let x = g.xN, z = g.zN + d; if (Math.abs(S.curv) > 1e-4 && m > 0) { const R = 1 / S.curv, a = d / R, x0 = g.xN - R, z0 = g.zN; x = R + x0 * Math.cos(a) + z0 * Math.sin(a); z = z0 * Math.cos(a) - x0 * Math.sin(a); }
    T3.set(x + g.sg * y * O.out, g.yN + y, z); H3.set(g.heel[0] * g.sg, g.heel[1] + pit * 0.8, g.heel[2]); leg(c, g, T3, H3, g.turn * g.sg, pit * (branch ? 0.3 : 0.9));
  });
  S.gait = m > 0.5 ? (!branch && S.v > O.vRef * 0.6 ? "run" : "walk") : "stand"; eyeAim(S, r, O, t, dt, branch ? 14 : 20);
}
// ---------- padalec: tor x(s), z(s) z kąta θ(s) = θm · sin(2πs / Λ) ----------
function snake(c, t, dt, st, S, O, r) {
  const L = O.wave * c.dims.L, N = 256; if (!S.tab) { S.tab = [[0, 0]]; let x = 0, z = 0; for (let i = 0; i < N; i++) { const th = O.theta * Math.sin(TAU * (i + 0.5) / N); x += Math.sin(th) * L / N; z += Math.cos(th) * L / N; S.tab.push([x, z]); } S.eff = z / L; S.s = 0; }
  const at = (s) => { const n = Math.floor(s / L), f = (s / L - n) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, a = S.tab[i], b = S.tab[i + 1]; return [lerp(a[0], b[0], u), n * S.tab[N][1] + lerp(a[1], b[1], u)]; }, th = (s) => O.theta * Math.sin(TAU * s / L);
  const want = st.act === "walk" ? st.speed : 0; S.v += clamp(want - S.v, -0.5 * dt, 0.35 * dt); if (S.v < 1e-5) S.v = 0; S.s += dt * S.v / S.eff; S.curv = (st.curv || 0) * (S.v > 0 ? 1 : 0); S.m = S.v > 0.003 ? 1 : 0;
  // każda kość leży na torze w miejscu odpowiadającym jej odległości wzdłuż ciała; kąt z cięciwy między stawami
  const rest = r.root.userData.rest, z0 = S.s * S.eff, k0 = st.curv || 0, pt = (o) => { const [x, z] = at(S.s + o), dz = z - z0; return [x + k0 * dz * dz / 2, dz]; }, P = pt(rest.z); r.root.position.set(P[0], rest.y, P[1]);
  const lens = c.skeleton.abs; let yaw = 0; const F = r.spine; let prev = rest.z;
  F.forEach((b, i) => { const zA = lens[b.name].z, zB = i < F.length - 1 ? lens[F[i + 1].name].z : zA + (zA - lens[F[i - 1].name].z), a = pt(zA), e = pt(zB), y = Math.atan2(e[0] - a[0], e[1] - a[1]); b.rotation.set(i === F.length - 1 ? -0.10 - 0.05 * Math.sin(t * 0.9) : 0, y - yaw, 0); if (i === 0) S.y0 = y; yaw = y; });
  yaw = S.y0; r.tail.forEach((b, i) => { const zA = lens[b.name].z, zB = i < r.tail.length - 1 ? lens[r.tail[i + 1].name].z : zA - (lens[r.tail[i - 1].name].z - zA), a = pt(zA), e = pt(zB), y = Math.atan2(a[0] - e[0], a[1] - e[1]); b.rotation.set(0, y - yaw, 0); yaw = y; });
  S.G = { len: L * S.eff, f: S.v / (L * S.eff) }; S.gait = S.m ? "crawl" : "stand"; eyeAim(S, r, O, t, dt, 20);
}
// ---------- żaba: skok ----------
function hop(c, t, dt, st, S, O, r) {
  const k = c.dims.s, ease = (q) => 1 - Math.exp(-dt * q), rest = r.root.userData.rest, on = st.act === "hop", D = Math.max(0.02, st.speed || O.jump);
  if (S.ph === undefined) { S.ph = "sit"; S.tp = 0; S.plant = [0, 0, 0, 0]; S.pit = 0; S.v = 0; S.h = 0; S.ext = 0; S.fly = 0; S.rec = 1; S.vy = 0; S.n = 0; }
  S.tp += dt; const vx0 = () => S.v0 * Math.cos(O.angle), vy0 = () => S.v0 * Math.sin(O.angle);
  if (S.ph === "sit") { S.v = 0; S.h = 0; if (on && S.tp > O.rest) { S.ph = "push"; S.tp = 0; const e = O.push * k; S.v0 = Math.sqrt(G9 * (D - 2 * e * Math.cos(O.angle) * 0.5) / Math.sin(2 * O.angle)); S.T = 2 * e / S.v0; S.back = 0; } }
  if (S.ph === "push") { const u = clamp(S.tp / S.T, 0, 1); S.v = vx0() * u; S.h += vy0() * u * dt; S.back += S.v * dt; if (u >= 1) { S.ph = "fly"; S.tp = 0; S.vy = vy0(); S.air = 2 * vy0() / G9; S.top = S.h; } }
  else if (S.ph === "fly") { S.v = vx0(); S.vy -= G9 * dt; S.h += S.vy * dt; S.back += S.v * dt; if (S.h <= 0.0 && S.vy < 0) { S.h = 0; S.ph = "land"; S.tp = 0; S.n++; S.front = 0; } }
  else if (S.ph === "land") { const u = clamp(S.tp / O.landT, 0, 1); S.v = vx0() * 0.35 * (1 - u) * (1 - u); S.h = 0; S.front += S.v * dt; if (u >= 1) { S.ph = "sit"; S.tp = 0; } }
  S.pole = lerp(S.pole ?? 1, S.ph === "sit" ? 1 : 0, ease(18)); r.legs.forEach((g) => { if (!g.front) g.pole = [0.8, lerp(-0.45, 0.10, S.pole), 0.75]; });   // kolana w locie nisko przy bokach
  const u = S.ph === "fly" ? clamp(S.tp / S.air, 0, 1) : 0, L = S.ph === "land" ? clamp(S.tp / O.landT, 0, 1) : 0, P = S.ph === "push" ? clamp(S.tp / S.T, 0, 1) : 0;
  // pochylenie ciała: przy odbiciu w górę, w locie za torem, przy lądowaniu przodem w dół
  const sit = O.sit || 0, want = S.ph === "push" ? -sit - 0.30 * P : S.ph === "fly" ? lerp(-0.42, 0.04, sm(0, 1, u)) : S.ph === "land" ? lerp(0.04, -sit, sm(0.2, 1, L)) : -sit; S.pit += (want - S.pit) * ease(S.ph === "sit" ? 12 : 40);
  r.root.position.copy(rest); r.root.rotation.set(S.pit, 0, 0); r.root.position.y -= k * (O.low || 0) * (S.ph === "sit" ? 1 : S.ph === "land" ? L : S.ph === "push" ? 1 - P : 0); r.root.position.y += k * (S.ph === "land" ? O.bounce * Math.sin(Math.PI * L) : 0); S.breath = (S.breath + dt) % 100;
  r.spine.forEach((b, i) => { if (i) b.rotation.set(-S.pit * 0.12, 0, 0); }); if (r.throat) r.throat.position.copy(r.throat.userData.rest).y -= k * O.throatAmp * (0.5 + 0.5 * Math.sin(t * TAU * O.throatHz)) * (S.ph === "sit" ? 1 : 0.2);
  c.group.updateMatrixWorld(true);
  r.legs.forEach((g, i) => {
    let yaw = g.turn * g.sg, pit = 0; T3.set(g.xN, g.yN, g.zN); H3.set(g.heel[0] * g.sg, g.heel[1], g.heel[2]);
    if (g.front) {
      if (S.ph === "push") { T3.z -= S.back; T3.y -= S.h; const q = sm(0.25, 0.8, P); T3.lerp(_t.set(g.xN * 0.85, rest.y - k * 0.004, g.zN - k * O.tuck), q); pit = 1.2 * q; }
      else if (S.ph === "fly") { const f = sm(0.45, 0.9, u); T3.set(g.xN * lerp(0.85, 0.95, f), lerp(rest.y - k * 0.004, g.yN - S.h * 0 + k * 0.001, f), g.zN + lerp(-k * O.tuck, k * O.reachF, f)); if (f > 0) T3.y = Math.max(T3.y, g.yN - S.h); pit = lerp(1.2, 0, f); }
      else if (S.ph === "land") { T3.z += k * O.reachF - S.front; T3.lerp(_t.set(g.xN, g.yN, g.zN), sm(0.55, 1, L)); T3.y += k * 0.003 * Math.sin(Math.PI * sm(0.55, 1, L)); }
    } else {
      if (S.ph === "push") { T3.z -= S.back; T3.y -= S.h; const q = sm(0.15, 1, P); H3.lerp(_t.set(-0.05 * g.sg, 0.85, 0.5), q); pit = 1.5 * q * q; }
      else if (S.ph === "fly") { // nogi ciągną się wyprostowane, potem składają się do przodu
        const f = sm(0.35, 1, u), len = (g.a + g.b) * 0.96; _t.set(g.xN * 0.55, rest.y - len * 0.42, rest.z - len * 0.86 - g.c * 0.9); T3.set(lerp(_t.x, g.xN, f), lerp(_t.y, g.yN + k * 0.004, f), lerp(_t.z, g.zN, f)); H3.lerp(_h.set(0, 0.35, 0.94), 1 - f); pit = lerp(2.3, 0.1, f); if (T3.y < -S.h + g.yN) T3.y = -S.h + g.yN; }
      else if (S.ph === "land") { T3.y += k * 0.004 * (1 - sm(0, 0.5, L)); pit = 0.1 * (1 - L); }
    }
    leg(c, g, T3, H3, yaw, pit);
  });
  S.G = { len: D, f: S.ph === "sit" && !on ? 0 : 1, v0: S.v0 || 0, top: 0 }; S.m = on ? 1 : 0; S.curv = S.ph === "sit" ? 0 : st.curv || 0; S.gait = S.ph === "sit" ? "sit" : S.ph; eyeAim(S, r, O, t, dt, 20);
}
function animate(c, t, dt, st) {
  const S = c.q || (c.q = { v: 0, h: 0, m: 0, phase: 0, curv: 0, breath: 0, coil: 1, air: 0 }), O = c.dims.pose;
  if (O.mode === "snake") snake(c, t, dt, st, S, O, c.rig); else if (O.mode === "hop") hop(c, t, dt, st, S, O, c.rig); else walk(c, t, dt, st, S, O, c.rig, O.mode === "branch");
  return S;
}
LK.registerMove("herp", { medium: "land", animate });
})();
