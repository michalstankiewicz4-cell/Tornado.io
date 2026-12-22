/* Bryły części silnika (js/models/engine/solids.js): wymiary w milimetrach, wynik w metrach. Każda bryła jest zamknięta i ma ścianki na
   zewnątrz (sprawdza to znak objętości) — inaczej przekrój pokazałby dziury. Normalne: gładkie na krzywiznach, ostre na krawędziach. */
import * as THREE from '../../../vendor/three/three.module.js';
import { hexGeometry, threadGeometry, METRIC } from '../mech/fasteners.js';
export const V = (x, y) => new THREE.Vector2(x, y), TAU = Math.PI * 2;
/* ---- zarysy ---- */
// obieg: zarys przeciwnie do zegara, otwory z zegarem — inaczej ExtrudeGeometry zaślepia otwory
export const poly = (pts, holes = []) => { const P = pts.map(([x, y]) => V(x, y)); if (THREE.ShapeUtils.isClockWise(P)) P.reverse(); const s = new THREE.Shape(P); for (const h of holes) { const q = h.getPoints(); if (!THREE.ShapeUtils.isClockWise(q)) q.reverse(); s.holes.push(new THREE.Path(q)); } return s; };
export const hole = (x, y, r, n = Math.max(20, Math.min(96, Math.round(r * 5)))) => new THREE.Path(Array.from({ length: n }, (_, i) => V(x + r * Math.cos(i / n * TAU + 0.013), y - r * Math.sin(i / n * TAU + 0.013))));
export const holePoly = (pts) => new THREE.Path(pts.map(([x, y]) => V(x, y)));
/** zaokrąglenie narożników wielokąta promieniem r (albo r[i]) */
export function round(pts, r, n = 6) { const o = [], N = pts.length; pts.forEach((p, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ua = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], ang = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))), R = Array.isArray(r) ? r[i] : r; if (!R || ang > 3.1) { o.push(p); return; } const d = Math.min(R / Math.tan(ang / 2), la * 0.49, lb * 0.49), rr = d * Math.tan(ang / 2), h = rr / Math.sin(ang / 2), ux = ua[0] + ub[0], uy = ua[1] + ub[1], ul = Math.hypot(ux, uy), c = [p[0] + ux / ul * h, p[1] + uy / ul * h], s = Math.atan2(p[1] + ua[1] * d - c[1], p[0] + ua[0] * d - c[0]), e = Math.atan2(p[1] + ub[1] * d - c[1], p[0] + ub[0] * d - c[0]); let da = e - s; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; for (let k = 0; k <= n; k++) o.push([c[0] + rr * Math.cos(s + da * k / n), c[1] + rr * Math.sin(s + da * k / n)]); }); return o; }
export const rect = (x0, y0, x1, y1, r = 0) => { const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; return r ? round(p, r) : p; };
/** odsunięcie wielokąta o d do środka (d > 0; obieg przeciwnie do zegara) */
export function inset(pts, d) { const N = pts.length, area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % N]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1; return pts.map((p, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], n = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [-(v[1] - u[1]) / l * sg, (v[0] - u[0]) / l * sg]; }, n1 = n(a, p), n2 = n(p, b), k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return [p[0] + (n1[0] + n2[0]) / k * d, p[1] + (n1[1] + n2[1]) / k * d]; }); }
export function hull(pts) { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
export const arc = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a0 + (a1 - a0) * i / n), cy + r * Math.sin(a0 + (a1 - a0) * i / n)]);
/** część wielokąta wypukłego lub nie po stronie a·x + b·y ≤ c */
export function clip(pts, a, b, c) { const o = [], f = (p) => a * p[0] + b * p[1] - c; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], u = f(p), v = f(q); if (u <= 0) o.push(p); if (u * v < 0) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; }

/* ---- bryły ---- */
const ext = (shape, a, b, bev, seg, steps = 1) => { const h = b - a, q = Math.min(bev, h / 3); const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * q, bevelEnabled: q > 0, bevelThickness: q, bevelSize: q, bevelOffset: -q, bevelSegments: 1, curveSegments: seg, steps }); return g.translate(0, 0, a + q); };
/** wyciągnięcie zarysu (x, y) wzdłuż z; (x, z) wzdłuż y; (y, z) wzdłuż x */
export const exZ = (s, a, b, bev = 0.4, seg = 28) => ext(s, a, b, bev, seg);
export const exY = (s, a, b, bev = 0.4, seg = 28, steps = 1) => { const g = ext(s, a, b, bev, seg, steps), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getZ(i), p.getY(i)); return g; };
export const exX = (s, a, b, bev = 0.4, seg = 28) => { const g = ext(s, a, b, bev, seg), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getZ(i), p.getX(i), p.getY(i)); return g; };
const lathe = (prof0, seg) => { const a = prof0[0], b = prof0[prof0.length - 1], prof = (a[0] > 1e-3 || b[0] > 1e-3) && (a[0] !== b[0] || a[1] !== b[1]) ? [...prof0, a] : prof0; return new THREE.LatheGeometry(prof.map(([r, h]) => V(Math.max(r, 1e-4), h)), seg); };
export const ly = (prof, seg = 64) => lathe(prof, seg);
export const lz = (prof, seg = 64) => lathe(prof, seg).rotateX(Math.PI / 2);
export const lx = (prof, seg = 64) => lathe(prof, seg).rotateZ(-Math.PI / 2);
export const tube = (ri, ro, a, b, c = 0.4) => [[ri + c, a], [ro - c, a], [ro, a + c], [ro, b - c], [ro - c, b], [ri + c, b], [ri, b - c], [ri, a + c], [ri + c, a]];
export const rod = (r, a, b, c = 0.4) => [[0, a], [r - c, a], [r, a + c], [r, b - c], [r - c, b], [0, b]];
export const box = (x0, y0, z0, x1, y1, z1, r = 1, bev = 0.5) => exZ(poly(rect(x0, y0, x1, y1, Math.min(r, (x1 - x0) * 0.45, (y1 - y0) * 0.45))), z0, z1, bev);
/** rura po krzywej: ro — promień zewnętrzny, ri — wewnętrzny (0 — pręt); zamknięta na końcach */
export function pipe(curve, ro, ri = 0, seg = 40, n = 20) {
  const F = curve.computeFrenetFrames(seg, false), pos = [], idx = [], s = [], L = curve.getLength(), ring = (i, r) => { const c = curve.getPointAt(i / seg); for (let k = 0; k < n; k++) { const a = k / n * TAU, N = F.normals[i], B = F.binormals[i], x = Math.cos(a) * r, y = Math.sin(a) * r; pos.push(c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y); s.push(i / seg * L); } };
  const wall = (o, flip) => { for (let i = 0; i < seg; i++) for (let k = 0; k < n; k++) { const a = o + i * n + k, b = o + i * n + (k + 1) % n, c = a + n, d = b + n; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); } };
  for (let i = 0; i <= seg; i++) ring(i, ro); wall(0, false); const M = (seg + 1) * n;
  if (ri > 0) { for (let i = 0; i <= seg; i++) ring(i, ri); wall(M, true); for (const [e, f] of [[0, true], [seg * n, false]]) for (let k = 0; k < n; k++) { const a = e + k, b = e + (k + 1) % n, c = M + a, d = M + b; if (f) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); } }
  else for (const [i, f] of [[0, true], [seg, false]]) { const c = curve.getPointAt(i / seg), m = pos.length / 3; pos.push(c.x, c.y, c.z); s.push(i / seg * L); for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; if (f) idx.push(m, b, a); else idx.push(m, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('heatS', new THREE.Float32BufferAttribute(s.map((q) => q * 1e-3), 1)); g.setIndex(idx); return g;
}
export const spline = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
// gwint z MechKit to otwarta powierzchnia — zamknięta denkami z obu stron (zaślepki przekroju liczą tylko bryły zamknięte)
function closeEnds(g, seg, y0, y1) { const p = Array.from(g.attributes.position.array), idx = Array.from(g.index.array), n = p.length / 3, last = n - seg - 1; p.push(0, y0, 0, 0, y1, 0); for (let i = 0; i < seg; i++) idx.push(n, i + 1, i, n + 1, last + i, last + i + 1); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(idx); return o; }
/** śruba z łbem sześciokątnym: łeb od płaszczyzny 0 w górę osi y, trzpień w dół; gwint na długości b */
export function boltGeos(d, len, { flange = false, b = null } = {}) { const D = METRIC[d] || METRIC[6], k = 1e3, tl = Math.min(len - 1, b ?? 2 * d + 6), h = (d - D.d3 * k) / 2, out = [hexGeometry({ s: D.s * k, h: D.k * k + (flange ? 1 : 0), cBot: false, per: 6 }), ly(rod(d / 2 - h + 0.03, -len - 0.02, 0.2, 0.05), 20), closeEnds(threadGeometry({ R: d / 2, h, P: D.P * k, y0: -len, y1: -len + tl, chamfer: 1, seg: 20, perP: 6 }), 20, -len, -len + tl)]; if (len - tl > 0.5) out.push(ly(rod(d / 2, -len + tl, 0.1, 0.05), 24)); if (flange) out.push(ly([[0, 0], [D.s * k * 0.72, 0], [D.s * k * 0.72, 0.8], [D.s * k * 0.56, 2], [0, 2]], 32)); return out; }
export const place = (g, x, y, z, dir = 'y') => { if (dir === 'z') g.rotateX(Math.PI / 2); else if (dir === '-z') g.rotateX(-Math.PI / 2); else if (dir === 'x') g.rotateZ(-Math.PI / 2); else if (dir === '-y') g.rotateX(Math.PI); return g.translate(x, y, z); };

/* ---- składanie w siatki: bryły zbierane po materiałach ---- */
function solidify(g, deg) {
  const G = g.index ? g.toNonIndexed() : g, p = G.attributes.position.array, n = p.length / 9; let vol = 0;
  for (let i = 0; i < p.length; i += 9) vol += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  const hs = G.attributes.heatS ? G.attributes.heatS.array : null, flip = vol < 0, P = new Float32Array(p.length), N = new Float32Array(p.length), H = new Float32Array(p.length / 3), fn = new Float32Array(n * 3), fa = new Float32Array(n), map = new Map(); let m = 0;
  for (let i = 0; i < n; i++) { const o = [0, flip ? 2 : 1, flip ? 1 : 2], q = o.map((k) => i * 9 + k * 3), e1 = [0, 1, 2].map((c) => p[q[1] + c] - p[q[0] + c]), e2 = [0, 1, 2].map((c) => p[q[2] + c] - p[q[0] + c]), x = e1[1] * e2[2] - e1[2] * e2[1], y = e1[2] * e2[0] - e1[0] * e2[2], z = e1[0] * e2[1] - e1[1] * e2[0], l = Math.hypot(x, y, z); if (l < 1e-7) continue; fn[m * 3] = x / l; fn[m * 3 + 1] = y / l; fn[m * 3 + 2] = z / l; fa[m] = l; for (let k = 0; k < 3; k++) { for (let c = 0; c < 3; c++) P[m * 9 + k * 3 + c] = p[q[k] + c]; if (hs) H[m * 3 + k] = hs[q[k] / 3]; const key = `${Math.round(p[q[k]] * 2e2)},${Math.round(p[q[k] + 1] * 2e2)},${Math.round(p[q[k] + 2] * 2e2)}`; let a = map.get(key); if (!a) map.set(key, a = []); a.push(m); } m++; }
  const cs = Math.cos(deg * Math.PI / 180);
  for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { const j = i * 9 + k * 3, key = `${Math.round(P[j] * 2e2)},${Math.round(P[j + 1] * 2e2)},${Math.round(P[j + 2] * 2e2)}`; let x = 0, y = 0, z = 0; for (const f of map.get(key)) if (fn[f * 3] * fn[i * 3] + fn[f * 3 + 1] * fn[i * 3 + 1] + fn[f * 3 + 2] * fn[i * 3 + 2] > cs) { x += fn[f * 3] * fa[f]; y += fn[f * 3 + 1] * fa[f]; z += fn[f * 3 + 2] * fa[f]; } const l = Math.hypot(x, y, z) || 1; N[j] = x / l; N[j + 1] = y / l; N[j + 2] = z / l; }
  return { P: P.subarray(0, m * 9), N: N.subarray(0, m * 9), H: H.subarray(0, m * 3), vol: Math.abs(vol) / 6 };
}
/** zbieracz: add(material, ...bryły w mm) → mesh() na grupie; volumes — objętości [mm³] wg materiału (do mas i bezwładności) */
export function collect(name) {
  const by = new Map(), group = new THREE.Group(); group.name = name;
  return { group, add(mat, ...gs) { let a = by.get(mat); if (!a) by.set(mat, a = []); for (const g of gs.flat()) a.push(solidify(g, 33)); return this; },
    done() { for (const [mat, list] of by) { const n = list.reduce((s, q) => s + q.P.length, 0), P = new Float32Array(n), N = new Float32Array(n), H = new Float32Array(n / 3); let o = 0, vol = 0; for (const q of list) { for (let i = 0; i < q.P.length; i++) P[o + i] = q.P[i] * 1e-3; N.set(q.N, o); H.set(q.H, o / 3); o += q.P.length; vol += q.vol; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (mat.userData.heat) g.setAttribute('heatS', new THREE.BufferAttribute(H, 1)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = `${name}:${mat.name || ''}`; m.userData.vol = vol * 1e-9; group.add(m); } return group; } };
}
/** masa i moment bezwładności wokół osi z części [kg, kg·m²] przy gęstościach materiałów (userData.rho) */
export function inertiaZ(group) { let M = 0, J = 0; group.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position.array, rho = o.material.userData.rho || 7800; for (let i = 0; i < p.length; i += 9) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray(i, i + 9), v = (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6; M += rho * v; J += rho * v / 10 * (ax * ax + bx * bx + cx * cx + ax * bx + bx * cx + cx * ax + ay * ay + by * by + cy * cy + ay * by + by * cy + cy * ay); } }); return { M, J }; }
