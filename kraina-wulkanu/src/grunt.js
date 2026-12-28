/* ============================================================
   GRUNT POD KAMERĄ: dokładna wysokość terenu, policzona na karcie tym samym wzorem co siatka (grZ w narzedzia/zaspy.mjs)
   Procesor zna teren tylko co 48 m, więc na stromych zboczach mylił się o metry. Wynik wraca z opóźnieniem kilku klatek
   ============================================================ */
import { Fn, instanceIndex, instancedArray, uniformArray } from 'three/tsl'; import { THREE } from './dane.js'; import { grZ } from './tsl/zaspy.js';
/* punkty: środek, cztery wokół (nachylenie) i trzy przed kamerą, tam, dokąd leci */
const N = 8, E = 1.2, P = Array.from({ length: N }, () => new THREE.Vector2()); let R = null, pyt = null, wyn = null, czeka = false; const G = { ok: false, x: 0, y: 0, h: 0, gx: 0, gy: 0, mx: 0, p: [] };
export const init = (r) => { R = r; const u = uniformArray(P, 'vec2'); wyn = instancedArray(N, 'float'); pyt = Fn(() => { wyn.element(instanceIndex).assign(grZ(u.element(instanceIndex))); })().compute(N); };
/* v: prędkość kamery [m/s] */
export function pytaj(x, y, v) { if (!R || czeka) return; const s = Math.hypot(v[0], v[1]), k = Math.min(s * .3, 60) / Math.max(s, 1e-6); [[0, 0], [E, 0], [-E, 0], [0, E], [0, -E], ...[.33, .66, 1].map((t) => [v[0] * k * t, v[1] * k * t])].forEach(([a, b], i) => P[i].set(x + a, y + b)); const miejsca = P.map((q) => [q.x, q.y]); czeka = true; R.compute(pyt); R.getArrayBufferAsync(wyn.value).then((b) => { const a = new Float32Array(b); czeka = false; if (![...a].every(Number.isFinite)) return; Object.assign(G, { ok: true, x, y, h: a[0], gx: (a[1] - a[2]) / (2 * E), gy: (a[3] - a[4]) / (2 * E), mx: Math.max(...a.subarray(0, 5)) - a[0], p: miejsca.map((q, i) => [...q, a[i]]) }); }, (e) => { console.warn("wysokość gruntu", e); czeka = false; }); }
/* wysokość w punkcie albo null, gdy ostatni pomiar jest za daleko; bliżej punktów na trasie liczy się pomiar z trasy */
export function wys(x, y) { if (!G.ok) return null; let d = Math.hypot(x - G.x, y - G.y), h = G.h; for (const q of G.p) { const e = Math.hypot(x - q[0], y - q[1]); if (e < d) { d = e; h = q[2] - (q[0] - G.x) * G.gx - (q[1] - G.y) * G.gy; } } return d > 14 ? null : h + (x - G.x) * G.gx + (y - G.y) * G.gy; }
/* najniżej, jak może zejść coś o promieniu ok. metra: nierówności tuż obok i zapas za odległość od pomiaru */
export function dno(x, y) { const h = wys(x, y); return h === null ? null : h + clamp(G.mx - E * Math.hypot(G.gx, G.gy) * .5, 0, 1.5) + Math.min(1, Math.hypot(x - G.x, y - G.y) * .06); }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v; export const zapomnij = () => { G.ok = false; };
