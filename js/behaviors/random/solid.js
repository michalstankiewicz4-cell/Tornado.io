// Bryła wypukła z płaszczyzn (kostka po ścięciach; docs/labs/randomness.md): wielokąty ścian, objętość, środek ciężkości i tensor
// bezwładności. Bez Three.js. Płaszczyzna: { n: [x, y, z], d, id } — punkty bryły spełniają n·p ≤ d.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** ściany: [{ id, n, poly: [[x, y, z], …] przeciwnie do ruchu wskazówek zegara, gdy patrzeć z zewnątrz }]; null, gdy nic nie zostało */
export function faces(planes, big = 1) {
  const out = []; for (const p of planes) {
    const u0 = Math.abs(p.n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], u = cross(p.n, u0), l = Math.sqrt(dot(u, u)), U = u.map((v) => v / l), W = cross(p.n, U); let poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [0, 1, 2].map((k) => p.n[k] * p.d + (U[k] * a + W[k] * b) * big));
    for (const q of planes) { if (q === p || !poly.length) continue; if (dot(q.n, p.n) > 1 - 1e-12) { if (q.d < p.d - 1e-12 || (Math.abs(q.d - p.d) <= 1e-12 && planes.indexOf(q) < planes.indexOf(p))) poly = []; continue; } const nx = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = dot(q.n, a) - q.d, db = dot(q.n, b) - q.d; if (da <= 0) nx.push(a); if (da * db < 0) { const t = da / (da - db); nx.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t)); } } poly = nx; }
    const cl = poly.filter((v, i) => { const w = sub(v, poly[(i + 1) % poly.length]); return dot(w, w) > 1e-16; }); if (cl.length >= 3) out.push({ id: p.id, n: p.n, d: p.d, poly: cl }); }
  return out.length >= 4 ? out : null;
}
/** objętość V, środek ciężkości c i tensor bezwładności J względem c dla gęstości 1 (macierz 3×3 wierszami) */
export function massOf(F) {
  let V = 0; const c = [0, 0, 0], C = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const { poly } of F) for (let i = 1; i < poly.length - 1; i++) { const t = [poly[0], poly[i], poly[i + 1]], v = dot(t[0], cross(t[1], t[2])) / 6; V += v; const s = [0, 1, 2].map((k) => t[0][k] + t[1][k] + t[2][k]); for (let k = 0; k < 3; k++) { c[k] += v * s[k] / 4; for (let m = 0; m < 3; m++) C[k * 3 + m] += v / 20 * (s[k] * s[m] + t[0][k] * t[0][m] + t[1][k] * t[1][m] + t[2][k] * t[2][m]); } }
  for (let k = 0; k < 3; k++) c[k] /= V; for (let k = 0; k < 3; k++) for (let m = 0; m < 3; m++) C[k * 3 + m] -= V * c[k] * c[m]; const tr = C[0] + C[4] + C[8]; return { V, c, J: C.map((v, i) => (i % 4 === 0 ? tr : 0) - v) };
}
/** wierzchołki bez powtórzeń */
export function vertices(F) { const o = []; for (const { poly } of F) for (const v of poly) if (!o.some((w) => { const d = sub(v, w); return dot(d, d) < 1e-14; })) o.push(v); return o; }
export function inv3(m) { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C); return [A * D, (c * h - b * i) * D, (b * f - c * e) * D, B * D, (a * i - c * g) * D, (c * d - a * f) * D, C * D, (b * g - a * h) * D, (a * e - b * d) * D]; }
