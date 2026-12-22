/* LifeKit — zachowania zwierzęcia z DNA (js/models/life/move/gene-acts.js). Właściciel, 2026-12-22: „spróbuj poza
   podstawowymi, automatyczne animacje pod wylosowany model”. Opis i założenia: docs/labs/animal-genetics.md → „Zachowania”.

   Zachowanie nie jest nagraną animacją ani cechą gatunku: to zadanie, które ciało rozwiązuje swoimi wymiarami.
   can(c) sprawdza, czy ciało da radę (czy stopa sięga karku, czy łapy sięgają pyska, czy środek masy da się postawić nad
   stopami), i zwraca wyliczoną pozę albo null — wtedy tego zachowania zwierzę nie ma. apply(c, p, u, t) daje na chwilę u
   (0..1) poprawki do ruchu z gene.js: f — pochylenie tułowia, head — pochylenie głowy (dodatnie w dół), yaw, roll,
   low — ugięcie nóg (ułamek ich długości), jump — wysokość (m), leg(noga, biodro) → { T, pitch }, tail(i, n) → [góra, bok],
   wing, fan, sway — przesunięcie na bok. dur(c) — czas w sekundach. */
import '../lifekit.js';
(function () {
"use strict";
const LK = window.LifeKit, TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pick = (c, front) => c.rig.legs.find((g) => g.front === front), slow = (c) => Math.sqrt(clamp(c.trunkLen * c.scale / 0.1, 0.1, 4));   // czasy × √wielkość (0,1 m tułowia — jednostka)
const yOf = (c, p, f) => c.R0.y + (p.y - c.R0.y) * Math.cos(f) + (p.z - c.R0.z) * Math.sin(f), zOf = (c, p, f) => c.R0.z + (p.z - c.R0.z) * Math.cos(f) - (p.y - c.R0.y) * Math.sin(f);

// pysk przy pochyleniu tułowia f i głowy hp (suma obrotu szyi i głowy względem poziomu, rozłożona po równo na stawy)
function snout(c, f, hp) {
  const abs = c.skeleton.abs, J = [...c.rig.neck.map((b) => abs[b.name]), abs.head], tip = { z: abs.head.z + c.tips[0][3], y: abs.head.y + c.tips[0][2] }, H = pick(c, false), Y = H ? c.st[0].Y + (yOf(c, H.at, c.st[0].f) - yOf(c, H.at, f)) : c.st[0].Y; let z = zOf(c, J[0], f), y = yOf(c, J[0], f) + Y - c.R0.y, a = -f; const add = (hp + f) / J.length;
  J.forEach((j, i) => { a += add; const n = J[i + 1] || tip, dz = n.z - j.z, dy = n.y - j.y; z += dz * Math.cos(a) + dy * Math.sin(a); y += dy * Math.cos(a) - dz * Math.sin(a); }); return { z, y };
}
// wysokość nasady szyi (szyja ptaka sięga ziemi łukiem — liczy się jej długość)
const neckY = (c, f) => { const H = pick(c, false), n = c.skeleton.abs[c.rig.neck[0].name]; return yOf(c, n, f) - c.R0.y + (H ? c.st[0].Y + yOf(c, H.at, c.st[0].f) - yOf(c, H.at, f) : c.st[0].Y); };
// punkt na boku ciała w spoczynku, w przestrzeni stojącego zwierzęcia
const atSide = (c, q) => { const f = c.st[0].f; return { x: q.rx, y: yOf(c, q, f) + c.st[0].Y - c.R0.y, z: zOf(c, q, f) }; };
const reachOf = (g) => 0.97 * (g.a + g.b + (g.type === 'm' ? 0.6 * g.ball : 0.6 * g.c));

const ACTS = [
  { id: 'peck', name: ['sięga do ziemi', 'reaches down'], dur: (c) => 2.2 * slow(c),
    can(c) { if (c.legless) return null; const f0 = c.st[0].f, goal = 0.03 * c.trunkLen, bird = c.donors.F.kit === 'bird'; for (let k = 0; k <= 24; k++) { const u = k / 24, f = lerp(f0, Math.min(f0, -0.75), sm(0.25, 1, u)), hp = 1.35 * sm(0, 0.6, u); if (bird ? neckY(c, f) <= 0.93 * (c.nk.a + c.nk.b) + 1.6 * c.headR : snout(c, f, hp).y <= goal) return { f, hp }; } return null; },
    apply: (c, p, u) => { const w = sm(0, 0.22, u) * (1 - sm(0.8, 1, u)), b = 0.86 + 0.14 * Math.cos(TAU * 4 * sm(0.2, 0.8, u)); return { f: lerp(c.st[0].f, p.f, w * b), head: p.hp * w * b, ground: w * b }; } },
  { id: 'rear', name: ['staje słupka', 'stands up'], dur: (c) => 4 * slow(c),
    can(c) { const F = pick(c, true), H = pick(c, false); if (!F || !H) return null; const f0 = c.st[0].f, foot = H.off[0] + 0.12 * H.len; for (let f = f0 + 0.2; f < 1.4; f += 0.02) if (zOf(c, c.com, f) - zOf(c, H.at, f) <= foot) return { f }; return null; },
    apply(c, p, u, t) { const w = sm(0, 0.22, u) * (1 - sm(0.8, 1, u)); return { f: lerp(c.st[0].f, p.f, w), head: -0.1 * w, yaw: 0.7 * w * Math.sin(t * 1.7 / slow(c)), leg: (g, hip) => (g.front && w > 0.02 ? { T: { x: hip.x * 0.75, y: hip.y - 0.62 * g.len, z: hip.z + 0.28 * g.len }, pitch: 1.1, w: sm(0.02, 0.5, w) } : null) }; } },
  { id: 'wash', name: ['myje pysk', 'washes'], dur: (c) => 4.5 * slow(c),
    can(c) { const F = pick(c, true), r = LIST.rear.can(c); if (!F || !r) return null; for (const hp of [0.6, 0.9, 1.2, 1.5]) { const s = snout(c, r.f, hp), H = pick(c, false), Y = c.st[0].Y + yOf(c, H.at, c.st[0].f) - yOf(c, H.at, r.f) - c.R0.y, sh = { y: yOf(c, F.at, r.f) + Y, z: zOf(c, F.at, r.f) }; if (Math.hypot(s.z - sh.z, s.y - sh.y, F.at.x * 0.6) < reachOf(F)) return { f: r.f, hp }; } return null; },
    apply(c, p, u, t) { const w = sm(0, 0.2, u) * (1 - sm(0.82, 1, u)), q = TAU * t * 2.4 / slow(c), m = c.snout; return { f: lerp(c.st[0].f, p.f, w), head: p.hp * w + 0.12 * w * Math.sin(q), leg: (g) => { if (!g.front || w < 0.02 || !m) return null; const s = 0.5 + 0.5 * Math.sin(q); return { T: { x: g.sg * c.headR * lerp(0.35, 0.8, s), y: m.y + c.headR * lerp(-0.1, 0.55, s), z: m.z - c.headR * lerp(0.1, 1.1, s) }, pitch: 0.2, w: sm(0.1, 0.9, w) }; } }; } },
  { id: 'scratch', name: ['drapie się', 'scratches'], dur: (c) => 3 * slow(c),
    can(c) { const H = pick(c, false); if (!H) return null; const f = c.st[0].f, hip = { y: yOf(c, H.at, f) + c.st[0].Y - c.R0.y, z: zOf(c, H.at, f) }, R = reachOf(H); let best = null;   // najdalej z przodu, dokąd sięga stopa
      for (const q of c.side) { const p = atSide(c, q); if (p.z < hip.z + 0.3 * c.trunkLen) continue; if (Math.hypot(p.x - H.at.x, p.y - hip.y, p.z - hip.z) < R && (!best || p.z > best.z)) best = { ...p, s: q.s }; } return best; },
    apply(c, p, u, t) { const w = sm(0, 0.2, u) * (1 - sm(0.82, 1, u)), q = Math.sin(TAU * t * 7 / slow(c)), nk = p.s > 0.58 ? 1 : 0.4; return { yaw: 0.45 * w * nk, headRoll: -0.35 * w * nk, roll: -0.10 * w, sway: -0.6 * w, leg: (g) => (!g.front && g.sg > 0 && w > 0.02 ? { out: true, T: { x: p.x * 1.18 + 0.06 * g.len, y: p.y + 0.10 * g.len * q, z: p.z + 0.03 * g.len * q }, pitch: 0.5 + 0.3 * q, w: sm(0.02, 0.8, w) } : null) }; } },
  { id: 'wings', name: ['trzepocze', 'flaps wings'], dur: (c) => 3 * slow(c), can: (c) => (c.rig.wing ? {} : null),
    apply(c, p, u, t) { const w = sm(0, 0.18, u) * (1 - sm(0.8, 1, u)), b = sm(0.35, 0.45, u) * (1 - sm(0.72, 0.8, u)), q = TAU * t * 5 / slow(c); return { low: -0.05 * w, wing: { open: w, flap: lerp(25, 25 + 38 * Math.sin(q), b), fold: 0.15 * b * (0.5 - 0.5 * Math.cos(q)) } }; } },
  { id: 'tail', name: ['rusza ogonem', 'moves tail'], dur: (c) => 2.6 * slow(c), can: (c) => (c.legless ? null : c.rig.fan ? {} : c.tailLen > 0.25 * c.trunkLen ? { n: c.rig.tail.length } : null),
    apply(c, p, u, t) { const w = sm(0, 0.2, u) * (1 - sm(0.8, 1, u)), q = TAU * t * 1.6 / slow(c); if (c.rig.fan) return { fan: w * (0.75 + 0.25 * Math.sin(q)), tail: () => [0.45 * w, 0.18 * w * Math.sin(q)] }; return { tail: (i, n) => [w * 0.9 / n * (1 + 0.6 * Math.sin(q - i * 5 / n)), w * 2.4 / n * Math.sin(q - i * 5 / n)] }; } },
  // częstość ∝ masa^−0,22 (Dickerson i in. 2012), 4,3 Hz u labradora (masa 30 kg — założenie)
  { id: 'shake', name: ['otrząsa się', 'shakes'], dur: (c) => Math.max(0.7, 14 / shakeHz(c)), can: (c) => (c.legless ? null : { hz: shakeHz(c) }),
    apply(c, p, u, t) { const w = sm(0, 0.15, u) * (1 - sm(0.75, 1, u)), q = TAU * t * p.hz; return { low: 0.08 * w, roll: 0.30 * w * Math.sin(q), headRoll: 0.35 * w * Math.sin(q + 1.2), tail: (i, n) => [0, w * 1.2 / n * Math.sin(q - 1 - i * 4 / n)] }; } },
  // podskok: odbicie na drodze ugięcia nóg; wysokość — długość tylnej nogi (założenie), czas z grawitacji
  { id: 'jump', name: ['podskakuje', 'jumps'], can(c) { const H = pick(c, false); if (!H) return null; const h = H.len * c.scale, v = Math.sqrt(2 * 9.81 * h), T0 = 0.35 * slow(c), T1 = 2 * v / 9.81, T2 = 0.3 * slow(c); return { v, T0, T1, T2, T: T0 + T1 + T2 }; }, dur: (c) => LIST.jump.can(c).T,
    apply(c, p, u) { const s = u * p.T; if (s < p.T0) return { low: 0.24 * Math.sin(Math.PI / 2 * sm(0, 0.75, s / p.T0)) * (1 - sm(0.8, 1, s / p.T0)) }; const a = s - p.T0; if (a < p.T1) { const h = p.v * a - 4.905 * a * a; return { jump: h, wing: c.rig.wing ? { open: sm(0, 0.3, a / p.T1) * (1 - sm(0.7, 1, a / p.T1)), flap: 20 - 40 * Math.sin(TAU * a / p.T1), fold: 0 } : null, leg: (g, hip) => ({ T: { x: g.at.x + g.dx * g.sg, y: Math.max(hip.y - 0.86 * (g.a + g.b + 0.5 * g.c), (g.type === 'b' ? g.mh : g.yN) - h / c.scale), z: hip.z + g.off[0] * 0.6 }, pitch: 0.5 * Math.sin(Math.PI * a / p.T1), w: sm(0, 0.25, a / p.T1) * (1 - sm(0.8, 1, a / p.T1)) }) }; } return { low: 0.2 * Math.sin(Math.PI * (a - p.T1) / p.T2) }; } },
  { id: 'raise', name: ['unosi przód', 'raises its front'], dur: (c) => 5 * slow(c), can: (c) => (c.legless && c.rig.back.length > 1 ? {} : null), apply: (c, p, u, t) => { const w = sm(0, 0.25, u) * (1 - sm(0.8, 1, u)); return { raise: 0.95 * w, yaw: 0.5 * w * Math.sin(t * 1.4) }; } },
];
const LIST = Object.fromEntries(ACTS.map((a) => [a.id, a]));
function shakeHz(c) { return 4.3 * Math.pow(Math.max(1e-3, c.info.mass) / 30, -0.22); }
/** co to ciało potrafi: [{ id, name, p }] */
function repertoire(c) { return ACTS.map((a) => ({ id: a.id, name: a.name, p: a.can(c) })).filter((a) => a.p); }
/** zacznij zachowanie (null — koniec) */
function play(c, id) { const S = c.q; if (!S) return false; const a = LIST[id], p = a && a.can(c); S.beh = p ? { id, a, p, t: 0, T: a.dur(c) } : null; return !!p; }
/** chwila zachowania: poprawki do ruchu */
function step(c, S, t, dt) { const b = S.beh; if (!b) return null; b.t += dt; if (b.t >= b.T) { S.beh = null; return null; } return b.a.apply(c, b.p, b.t / b.T, t); }
/** tryb „Sam”: na zmianę zachowania z repertuaru, chwile stania, chodzenie, a ze skrzydłami także lot */
function plan(c, S, dt, rnd) {
  const Q = S.plan || (S.plan = { left: 0.8, act: 'stand', last: '' }); if (S.beh) return 'stand'; Q.left -= dt; if (Q.left > 0) return Q.act;
  const L = repertoire(c).filter((a) => a.id !== Q.last), x = rnd(); if (Q.act !== 'stand') { Q.act = 'stand'; Q.left = 0.7 + 0.8 * rnd() + (Q.flew ? 1.5 : 0); Q.flew = false; return Q.act; }   // po ruchu najpierw staje
  if (x < 0.62 && L.length && S.v < 1e-3 && !S.h) { const a = L[Math.floor(rnd() * L.length) % L.length]; Q.last = a.id; Q.left = 0.5 + 0.6 * rnd(); play(c, a.id); return 'stand'; }
  if (x > 0.9 && c.rig.wing) { Q.act = 'fly'; Q.left = 5; Q.flew = true; } else { Q.act = 'go'; Q.left = 1.5 + 2.5 * rnd(); } return Q.act;
}
LK.GENE_ACTS = { ACTS, repertoire, play, step, plan };
})();
export const GeneActs = window.LifeKit.GENE_ACTS;
