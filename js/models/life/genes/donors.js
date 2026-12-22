/* LifeKit — dawcy genów (js/models/life/genes/donors.js): dane dziesięciu gatunków z trzech zestawów (MammalKit, BirdKit,
   HerpKit) w jednym układzie, żeby część jednego gatunku dało się przyłożyć do ciała innego. Nic tu nie jest nowe: liczby
   są przeliczane z creatures/*.js. Metry w wielkości dawcy; z w przód, y w górę.

   donor(k) → { id, D, kit 'mammal' | 'bird' | 'herp', u (metry na jednostkę danych), L — miara wielkości: pierwiastek
     sześcienny z objętości tułowia, density,
     form: { rings: [{ z, y, rx, vt, vb }] od zadu do głowy, joints: [{ z, y }] od miednicy (bez głowy), neck — od którego
             stawu zaczyna się szyja, head: { z, y }, hip, sh: miejsca bioder i barków { z, px, py } (ułamki przekroju) },
     head: [{ z, y, rx, vt, vb }] od stawu głowy,
     tail: { kind 'chain' | 'fan' | 'none', rings od nasady, joints od nasady },
     fore, hind: noga { type 'm' | 'b' | 'h' | 'wing', a, b, c, … } albo null,
     point(s, a) — miejsce na skórze dawcy: s wzdłuż ciała (0 koniec ogona, 0,3 nasada, 0,6 barki, 0,7 głowa, 1 pysk),
             a — kąt wokół (0 bok, π/2 grzbiet) → { x, y, z, n, kind } } */
import { THREE } from '../../../core/three-global.js';
import '../creatures/hamster.js';
import { HAMSTER } from '../creatures/hamster.js';
import { SQUIRREL } from '../creatures/squirrel.js';
import { PIGEON } from '../creatures/pigeon.js';
import { HEN } from '../creatures/hen.js';
import { MALLARD } from '../creatures/mallard.js';
import { SAND_LIZARD } from '../creatures/sand-lizard.js';
import { SLOW_WORM } from '../creatures/slow-worm.js';
import { COMMON_FROG } from '../creatures/common-frog.js';
import { TREE_FROG } from '../creatures/tree-frog.js';
import { CHAMELEON } from '../creatures/chameleon.js';

const DATA = { hamster: HAMSTER, squirrel: SQUIRREL, pigeon: PIGEON, hen: HEN, mallard: MALLARD, 'sand-lizard': SAND_LIZARD, 'slow-worm': SLOW_WORM, 'common-frog': COMMON_FROG, 'tree-frog': TREE_FROG, chameleon: CHAMELEON };
export const S_TAIL = 0.3, S_NECK = 0.6, S_HEAD = 0.7;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const crv = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const FK = ['z', 'y', 'rx', 'vt', 'vb'];

/** przekroje gęściej (Catmull–Rom); pola liczbowe keys */
export function dense(K, sub, keys = FK) {
  const out = []; for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < sub; j++) { const q = [i - 1, i, i + 1, i + 2].map((k) => K[clamp(k, 0, K.length - 1)]), o = {}; for (const k of keys) o[k] = crv(q[0][k], q[1][k], q[2][k], q[3][k], j / sub); for (const k of ['rx', 'vt', 'vb']) o[k] = Math.max(1e-5, o[k]); out.push(o); }
  out.push({ ...K[K.length - 1] }); return out;
}
/** długości łuku kolejnych przekrojów */
export function arcs(R) { const a = [0]; for (let i = 1; i < R.length; i++) a.push(a[i - 1] + Math.hypot(R[i].z - R[i - 1].z, R[i].y - R[i - 1].y)); return a; }
/** miejsce na łuku najbliższe punktowi (z, y) */
export function nearest(R, A, p) { let best = 0, e = 1e9; for (let i = 1; i < R.length; i++) { const dz = R[i].z - R[i - 1].z, dy = R[i].y - R[i - 1].y, l2 = dz * dz + dy * dy || 1e-12, t = clamp(((p.z - R[i - 1].z) * dz + (p.y - R[i - 1].y) * dy) / l2, 0, 1), d = Math.hypot(R[i - 1].z + dz * t - p.z, R[i - 1].y + dy * t - p.y); if (d < e) { e = d; best = lerp(A[i - 1], A[i], t); } } return best; }
/** przekrój w miejscu s łuku */
export function sample(R, A, s) { let i = 1; while (i < R.length - 1 && A[i] < s) i++; const t = clamp((s - A[i - 1]) / Math.max(1e-9, A[i] - A[i - 1]), 0, 1), o = {}; for (const k of FK) o[k] = lerp(R[i - 1][k], R[i][k], t); return o; }
export function volume(R) { const A = arcs(R); let v = 0; for (let i = 1; i < R.length; i++) v += Math.PI / 4 * (R[i].rx * (R[i].vt + R[i].vb) + R[i - 1].rx * (R[i - 1].vt + R[i - 1].vb)) * (A[i] - A[i - 1]); return v; }

const cache = {};
export function donor(k) {
  if (cache[k]) return cache[k];
  const D = DATA[k], kit = D.hip != null ? 'bird' : D.vent != null ? 'herp' : 'mammal', u = D.u || 1, d = { id: k, D, kit, u, density: D.density || 1050 }; let rings, headR, joints, neck, head, tail, hipAt, shAt, fore = null, hind = null;
  const J = ([y, z]) => ({ z, y });
  if (kit === 'mammal') {
    const R = D.body.map(([z, y, h, rx]) => ({ z, y, rx, vt: h, vb: h })), P = D.spine; head = J(P.head); joints = [P.root, P.spine, P.chest, P.neck1, P.neck2].map(J); neck = 3;
    rings = R.filter((q) => q.z < head.z - 1e-5); headR = R.filter((q) => q.z >= head.z - 1e-5);
    const TB = D.tail.bones, n = TB.length; tail = { kind: 'chain', rings: [...TB.map(([y, z], i) => ({ z, y, rx: D.tail.r[i], vt: D.tail.r[i], vb: D.tail.r[i] })), { z: D.tail.tip[1], y: D.tail.tip[0], rx: D.tail.r[n], vt: D.tail.r[n], vb: D.tail.r[n] }], joints: TB.map(J) };
    const leg = (G, front) => ({ type: 'm', a: G.a, b: G.b, c: Math.hypot(G.ball, G.ank), ball: G.ball, ank: G.ank, foot: G.foot, r: [[0, G.r[0]], [0.5 * G.a, G.r[1]], [G.a, G.r[2]], [G.a + 0.5 * G.b, G.r[3]], [G.a + G.b, G.r[4]]], h: G.y - (D.drop || 0), dz: G.zN - G.z, dx: G.xN - G.x, pole: [0.12, 0, front ? -1 : 1], turn: 0 });
    fore = leg(D.fore, true); hind = leg(D.hind, false); hipAt = D.hind; shAt = D.fore;
  } else if (kit === 'bird') {
    rings = D.body.slice(0, -1).map(([z, y, rx, ry]) => ({ z: z * u, y: (y + D.hip) * u, rx: rx * u, vt: ry * u, vb: ry * u })); const at = ([y, z]) => ({ z: z * u, y: (y + D.hip) * u }); joints = [{ z: 0, y: D.hip * u }, at(D.nb), at(D.nk)]; neck = 1; head = at(D.nh);
    headR = D.head.map(([z, y, rx, ry]) => ({ z: head.z + z * u, y: head.y + y * u, rx: rx * u, vt: ry * u, vb: ry * u })); tail = { kind: 'fan', rings: [], joints: [] };
    const G = D.leg, t = D.thigh; hind = { type: 'b', a: G.a * u, b: G.b * u, c: G.c * u, mh: G.mh * u, r: [[0, t[0]], [0.5 * G.a, (t[0] + t[1]) / 2], [G.a, t[1]], [G.a + 0.35 * G.b, t[2]], [G.a + 0.72 * G.b, t[3]], [G.a + 0.97 * G.b, t[4]]].map((q) => q.map((v) => v * u)), h: D.hip * u, dz: (D.pose && D.pose.footZ != null ? D.pose.footZ : 0.012) * u, dx: (G.xN - G.hx) * u, pole: [0.05, 0, 1], turn: 0, psi: (D.pose && D.pose.tarsus) || [-0.42, -0.62, 0.30] };
    fore = { type: 'wing' }; hipAt = { x: G.hx * u, y: D.hip * u, z: 0 }; shAt = { x: D.SH[0] * u, y: (D.hip + D.SH[1]) * u, z: D.SH[2] * u };
  } else {
    const R = D.body.map(([z, y, rx, vt, vb]) => ({ z, y, rx, vt, vb })), SP = D.spine, frog = D.pose.mode === 'hop'; head = { z: SP[SP.length - 1][2], y: SP[SP.length - 1][1] }; joints = SP.slice(0, -1).map(([, y, z]) => ({ z, y })); neck = SP.findIndex((q) => q[0] === 'neck'); if (neck < 0) neck = joints.length - 1;
    const Dn = dense(R, 6), An = arcs(Dn), cutAt = nearest(Dn, An, { z: D.vent, y: Dn.find((q) => q.z >= D.vent).y }), v0 = sample(Dn, An, cutAt);
    rings = [v0, ...R.filter((q) => q.z > D.vent + 0.0015 && q.z < head.z - 1e-5)]; headR = R.filter((q) => q.z >= head.z - 1e-5);
    if (k === 'slow-worm') { const h0 = sample(Dn, An, nearest(Dn, An, head)); headR = [h0, ...headR]; }
    tail = frog ? { kind: 'none', rings: [], joints: [] } : { kind: 'chain', rings: R.filter((q) => q.z < D.vent - 0.001).reverse(), joints: D.tail.map(J), base: v0 };
    if (D.fore) {
      const root = joints[0], P = D.pose, low = P.low || 0, sit = P.sit || 0;
      const leg = (G) => { const q = G.r, a = G.a, b = G.b, c = G.c; return { type: 'h', a, b, c, r: [[0, q[0]], [0.45 * a, q[1]], [0.85 * a, q[2]], [a + 0.12 * b, q[2]], [a + 0.45 * b, q[3]], [a + 0.88 * b, q[4]], [a + b + 0.15 * c, q[4]], [a + b + 0.6 * c, q[5]], [a + b + c, q[5]]],
        h: G.at[1] - low + Math.sin(sit) * (G.at[2] - root.z), dz: G.zN - (root.z + (G.at[2] - root.z) * Math.cos(sit)), dx: G.xN - G.at[0], yN: G.yN ?? G.foot.r * 0.9, pole: G.pole, heel: G.heel, turn: G.turn || 0, foot: G.foot, G, grip: !!G.foot.grip }; };
      fore = leg(D.fore); hind = leg(D.hind); hipAt = { x: D.hind.at[0], y: D.hind.at[1], z: D.hind.at[2] }; shAt = { x: D.fore.at[0], y: D.fore.at[1], z: D.fore.at[2] };
    }
  }
  const body = dense(rings, 6), A = arcs(body), sN = nearest(body, A, joints[neck]);
  const place = (q, dflt) => { if (!q) return { t: dflt, px: 0.6, py: -0.2 }; const s = nearest(body, A, q), g = sample(body, A, s); return { t: s / A[A.length - 1], px: clamp(q.x / g.rx, 0.25, 0.95), py: clamp((q.y - g.y) / (q.y > g.y ? g.vt : g.vb), -0.8, 0.8) }; };
  // padalec nie ma kończyn: gdyby je dostał, biodra tuż przed kloaką, barki tuż za szyją (założenie)
  d.form = { rings, joints, neck, head, hip: place(hipAt, 0.05), sh: place(shAt, 0.93), perp: kit === 'bird' };
  d.head = headR.map((q) => ({ ...q, z: q.z - head.z, y: q.y - head.y })); d.tail = tail; d.fore = fore; d.hind = hind;
  d.L = Math.cbrt(volume(body.filter((q, i) => A[i] <= sN))); d.trunk = sN;

  // ---------- skóra dawcy jako mapa (s, a) ----------
  const T = tail.kind === 'chain' ? dense([tail.base || tail.rings[0], ...(tail.base ? tail.rings : tail.rings.slice(1))].reverse(), 6) : null, TA = T && arcs(T), TL = T && TA[TA.length - 1];
  // szyja sięga do pierwszego przekroju głowy; s1 — gdzie na tej mapie kończą się przekroje pokroju
  const skinB = kit === 'bird' ? body : dense([...rings, headR[0]], 6), SA = kit === 'bird' ? A : arcs(skinB), HR = dense(headR, 6), HA = arcs(HR), HL = HA[HA.length - 1], BL = SA[SA.length - 1], nv = new THREE.Vector3();
  d.form.s1 = S_NECK + (S_HEAD - S_NECK) * clamp((A[A.length - 1] - sN) / (BL - sN), 0, 1);
  const on = (R, AR, s, a, kind) => { const g = sample(R, AR, s), e = Math.max(1e-6, AR[AR.length - 1] * 0.01), p0 = sample(R, AR, Math.max(0, s - e)), p1 = sample(R, AR, Math.min(AR[AR.length - 1], s + e)), dl = Math.hypot(p1.z - p0.z, p1.y - p0.y) || 1e-6, tz = kit === 'bird' && kind === 'body' ? (p1.z - p0.z) / dl : 1, ty = kit === 'bird' && kind === 'body' ? (p1.y - p0.y) / dl : 0;
    const c = Math.cos(a), q = Math.sin(a), rv = q > 0 ? g.vt : g.vb, slope = (p1.rx - p0.rx) / dl; nv.set(c / g.rx, q / rv, 0).normalize(); const nx = nv.x, nr = nv.y;
    nv.set(nx, nr * tz - slope * ty, -nr * ty - slope * tz).normalize(); return { x: c * g.rx, y: g.y + q * rv * tz, z: g.z - q * rv * ty, n: nv, kind }; };
  d.point = (s, a) => (s < S_TAIL && T ? on(T, TA, TL * s / S_TAIL, a, 'tail') : s >= S_HEAD ? on(HR, HA, HL * (s - S_HEAD) / (1 - S_HEAD), a, 'head')
    : on(skinB, SA, s < S_NECK ? sN * clamp((s - S_TAIL) / (S_NECK - S_TAIL), 0, 1) : sN + (BL - sN) * (s - S_NECK) / (S_HEAD - S_NECK), a, 'body'));
  d.radius = (s) => { const p = d.point(s, 0); return p.x; };
  return (cache[k] = d);
}
