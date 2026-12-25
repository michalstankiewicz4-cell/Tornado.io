// Losowość, szumy i drobna matematyka wspólna dla wszystkich modułów.
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}

const P = new Float32Array(65536);
{ const r = rng(911); for (let i = 0; i < P.length; i++) P[i] = r(); }
const h2 = (x, y) => P[((x * 374761 + y * 668265 + ((x * y) << 3)) ^ (x << 7)) & 65535];

// szum wartości; perX / perY > 0 dają powtarzalność (tekstury kafelkowe)
export function noise(x, y, perX = 0, perY = 0) {
  let xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  let x1 = xi + 1, y1 = yi + 1;
  if (perX) { xi = ((xi % perX) + perX) % perX; x1 = ((x1 % perX) + perX) % perX; }
  if (perY) { yi = ((yi % perY) + perY) % perY; y1 = ((y1 % perY) + perY) % perY; }
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi), b = h2(x1, yi), c = h2(xi, y1), d = h2(x1, y1);
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}
export function fbm(x, y, oct = 4, perX = 0, perY = 0) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise(x + i * 17 * (perX ? 0 : 1), y, perX, perY); n += a;
    x *= 2; y *= 2; perX *= 2; perY *= 2; a *= 0.5;
  }
  return s / n;
}
// komórki Voronoi: zwraca [F1, F2, id]
export function cells(x, y, perX, perY) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = xi + i, cy = yi + j;
    const px = ((cx % perX) + perX) % perX, py = ((cy % perY) + perY) % perY;
    const a = h2(px + 31, py + 7), b = h2(px + 5, py + 91);
    const dx = cx + a - x, dy = cy + b - y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; id = a; } else if (d < f2) f2 = d;
  }
  return [f1, f2, id];
}
export const tick = () => new Promise(r => setTimeout(r, 0));
