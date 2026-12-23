/* Kreator fajerwerków — projekt jako dane (js/behaviors/fireworks/design.js; bez Three.js). To zabawa układem i barwą: projekt mówi tylko,
   gdzie w umownej kuli o promieniu 1 leżą gwiazdki i jak świecą. Nie opisuje prawdziwej budowy ani składów i tak ma zostać.
   Projekt: { name, items: [{ id, shape, p: [x, y, z], r, n, rx, ry, a, b, fx, pts }] } — x w prawo, y w górę, z do widza.
     shape: dot (jedna gwiazdka) | ring | sphere | heart | pour (wsypana garść, pts — miejsca względem p)
   normalizeDesign(o) — tylko poprawne wartości; itemPoints(it) — miejsca gwiazdek; toFirework(d) — wzór dla show.js; snap(…) — magnes */
import { COL } from './catalog.js';
const TAU = Math.PI * 2, D2R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fin = (v, d) => (Number.isFinite(+v) ? +v : d);
export const MAX_STARS = 600, SHAPES = { dot: ['Gwiazdka', 'Star'], ring: ['Pierścień', 'Ring'], sphere: ['Kula', 'Ball'], heart: ['Serce', 'Heart'], pour: ['Garść', 'Handful'] };
export const COUNT = { ring: [6, 90, 1], sphere: [12, 240, 1], heart: [12, 100, 1] };
export const FX = {   // efekt → pola warstwy z catalog.js
  plain: { name: ['Zwykła', 'Plain'], life: 2.4, k: 1.5, trail: 0.1, size: 0.6, tc: 0.5 },
  tail: { name: ['Ze smugą iskier', 'Trailing sparks'], life: 2.7, k: 1.35, trail: 0.42, size: 0.52, tc: 0.55, spark: { rate: 34, life: 0.9, col: 'fe', size: 0.13, spread: 0.7 } },
  glitter: { name: ['Migocący ogon', 'Glitter tail'], life: 3.8, k: 1.2, trail: 0.5, size: 0.42, tc: 0.65, spark: { rate: 34, life: 1.7, col: 'ti', size: 0.17, spread: 0.8, twinkle: 1 } },
  willow: { name: ['Opadająca jak wierzba', 'Drooping willow'], life: 5.2, k: 0.95, trail: 0.9, size: 0.34, tc: 0.6, dim: 0.6, spark: { rate: 40, life: 2.2, col: 'fe', size: 0.15, spread: 0.45 } },
  strobe: { name: ['Mrugająca', 'Strobe'], life: 4.6, k: 1.7, trail: 0.03, size: 0.85, tc: 0.5, strobe: 7 },
  crackle: { name: ['Trzaskająca na końcu', 'Crackling end'], life: 2.2, k: 1.45, trail: 0.12, size: 0.5, tc: 0.75, end: 'crackle' },
  split: { name: ['Pękająca na cztery', 'Splitting in four'], life: 1.3, k: 1.0, trail: 0.6, size: 0.7, tc: 2, end: 'split' },
};
export const inBall = (p, m = 1) => { const l = Math.hypot(...p); return l > m ? p.map((v) => v / l * m) : p; };
let nextId = 1; export const newId = () => `e${nextId++}`;
export function normalizeItem(o = {}) {
  if (!o || typeof o !== 'object' || !Object.hasOwn(SHAPES, o.shape)) return null; const s = o.shape, C = COUNT[s], p = inBall([0, 1, 2].map((i) => fin(o.p && o.p[i], 0))), it = { id: newId(), shape: s, p, a: Object.hasOwn(COL, o.a) ? o.a : 'sr', fx: Object.hasOwn(FX, o.fx) ? o.fx : 'plain' }; it.b = Object.hasOwn(COL, o.b) ? o.b : it.a;
  if (C) { it.r = clamp(fin(o.r, 0.5), 0.04, 1); it.n = Math.round(clamp(fin(o.n, 40), C[0], C[1])); it.rx = clamp(fin(o.rx, 0), -180, 180); it.ry = clamp(fin(o.ry, 0), -180, 180); }
  if (s === 'pour') { it.pts = (Array.isArray(o.pts) ? o.pts : []).filter((q) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)).slice(0, MAX_STARS).map((q) => q.map((v) => Math.round(clamp(v, -2, 2) * 1000) / 1000)); if (!it.pts.length) return null; } return it;
}
export function normalizeDesign(o = {}) { const items = []; let n = 0; for (const q of Array.isArray(o && o.items) ? o.items.slice(0, 200) : []) { const it = normalizeItem(q); if (!it) continue; const c = starsIn(it); if (n + c > MAX_STARS) continue; n += c; items.push(it); } return { name: String((o && o.name) || '').slice(0, 40), items }; }
export const starsIn = (it) => (it.shape === 'dot' ? 1 : it.shape === 'pour' ? it.pts.length : it.n), count = (d) => d.items.reduce((s, it) => s + starsIn(it), 0);
/** miejsca gwiazdek elementu w kuli (nic nie wystaje poza promień 1) */
export function itemPoints(it) {
  if (it.shape === 'dot') return [it.p.slice()]; if (it.shape === 'pour') return it.pts.map((q) => inBall(q.map((v, i) => v + it.p[i]))); const L = [], { n, r } = it; for (let i = 0; i < n; i++) { const a = i / n * TAU; if (it.shape === 'ring') L.push([Math.cos(a) * r, Math.sin(a) * r, 0]); else if (it.shape === 'heart') L.push([Math.sin(a) ** 3 * r, ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + 0.12) * r, 0]); else { const y = 1 - (i + 0.5) / n * 2, q = Math.sqrt(1 - y * y), b = i * 2.399963; L.push([Math.cos(b) * q * r, y * r, Math.sin(b) * q * r]); } }
  const cx = Math.cos(it.rx * D2R), sx = Math.sin(it.rx * D2R), cy = Math.cos(it.ry * D2R), sy = Math.sin(it.ry * D2R); return L.map(([x, y, z]) => { const y1 = y * cx - z * sx, z1 = y * sx + z * cx; return inBall([x * cy + z1 * sy + it.p[0], y1 + it.p[1], -x * sy + z1 * cy + it.p[2]]); });
}
/** projekt → wzór z warstwami: gwiazdki o tej samej barwie i efekcie razem */
export function toFirework(d) {
  const G = new Map(), N = Math.max(1, count(d)); for (const it of d.items) { const k = `${it.a}|${it.b}|${it.fx}`; if (!G.has(k)) G.set(k, { it, pts: [] }); G.get(k).pts.push(...itemPoints(it)); }
  const layers = [...G.values()].map(({ it, pts }) => { const { name, ...F } = FX[it.fx], L = { ...F, shape: 'points', pts, n: pts.length, r: 1, a: it.a, b: it.b }; void name; if (L.spark) L.spark = { ...L.spark, rate: Math.min(L.spark.rate, 30000 / N / L.life) }; if (L.end === 'split') { L.b = it.a; L.split = { n: N > 160 ? 2 : 4, r: 0.36, life: 1.6, a: it.a, b: it.b, tc: 0.45, trail: 0.4, k: 1.5, size: 0.5 }; } return L; });
  return { id: 'mine', kind: 'shell', name: d.name ? [d.name, d.name] : ['Mój fajerwerk', 'My firework'], note: ['Twój projekt z kreatora.', 'Your design from the creator.'], a: 'sr', b: 'cu', layers };
}
/* ---------- magnes ---------- */
export const PLANES = { front: { name: ['Przód', 'Front'], u: 0, v: 1, w: 2, su: 1, sv: 1 }, top: { name: ['Z góry', 'Top'], u: 0, v: 2, w: 1, su: 1, sv: -1 }, side: { name: ['Bok', 'Side'], u: 2, v: 1, w: 0, su: -1, sv: 1 } };
export const GRID_R = 5, GRID_A = 24, PULL = { soft: 0.036, strong: 9, off: 0 };
/** p — miejsce, plane — płaszczyzna pracy, others — miejsca innych elementów; zwraca { p, hit: null | 'grid' | 'item' | 'line' } */
export function snap(p, plane, others = [], mode = 'soft') {
  const D = PULL[mode] ?? 0, P = PLANES[plane], q = p.slice(); if (!D) return { p: q, hit: null }; const u = p[P.u], v = p[P.v]; let best = mode === 'strong' ? 9 : D, hit = null, U = u, V = v; const tryAt = (a, b, h, lim = best) => { const d = Math.hypot(a - u, b - v); if (d < lim && d <= best) { best = d; U = a; V = b; hit = h; } };
  for (const o of others) tryAt(o[P.u], o[P.v], 'item', Math.min(best, 0.06)); const itemHit = hit; if (!itemHit) { tryAt(0, 0, 'grid'); const r = Math.max(1, Math.min(GRID_R, Math.round(Math.hypot(u, v) * GRID_R))) / GRID_R, a = Math.round(Math.atan2(v, u) / TAU * GRID_A) / GRID_A * TAU; tryAt(Math.cos(a) * r, Math.sin(a) * r, 'grid'); }
  if (!hit) { for (const o of [[0, 0, 0], ...others]) { if (Math.abs(o[P.u] - u) < D * 0.7) { U = o[P.u]; hit = 'line'; } if (Math.abs(o[P.v] - v) < D * 0.7) { V = o[P.v]; hit = 'line'; } } } q[P.u] = U; q[P.v] = V; return { p: inBall(q), hit };
}
export const EXAMPLE = { name: '', items: [{ shape: 'sphere', p: [0, 0, 0], r: 1, n: 150, a: 'cu', b: 'ti', fx: 'plain' }, { shape: 'heart', p: [0, 0, 0], r: 0.6, n: 48, a: 'sr', b: 'sr', fx: 'plain' }] };
