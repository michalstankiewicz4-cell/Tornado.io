/* ============================================================
   OSOBLIWOŚCI: wysokość gruntu przy kraterze, jeziorkach i błocie dla procesora (te same wzory co w shaderze),
   wczytywanie jaskiń i ruch kamery pod ziemią
   ============================================================ */
import { MIEJSCA as M } from './osobliwosci-dane.js'; import * as K from './dane.js';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, fr = (x) => x - Math.floor(x);
const h2 = (x, y) => { let a = fr(x * .1031), b = fr(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); x -= i; y -= j; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); return mix(mix(h2(i, j), h2(i + 1, j), x), mix(h2(i, j + 1), h2(i + 1, j + 1), x), y); };
/* wycinek mapy 12 m, krzywa B-spline jak w bs() */
const baza = (m, dx, dy) => { let a = dx / 12 + 16, b = dy / 12 + 16; const i = Math.floor(a), j = Math.floor(b); a -= i + .5; b -= j + .5; const w = (t) => [.5 * (.5 - t) ** 2, .75 - t * t, .5 * (.5 + t) ** 2], X = w(a), Y = w(b); let s = 0; for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) s += X[p] * Y[q] * m.h[clamp(j + q - 1, 0, 31) * 32 + clamp(i + p - 1, 0, 31)]; return s; };
const jez = (L, dx, dy, f) => { let o = [1e3, 1, 0]; for (const [x, y, R, z] of L) { const a = f(Math.hypot(dx - x, dy - y)); if (a - R < o[0] - o[1]) o = [a, R, z]; } return o; };
const FN = {
	gaz: (x, y, z) => { if (x * x + y * y >= 2500) return z; const r = Math.hypot(x, y) + 3.2 * (vn(x * .10 + 1, y * .10 + 1) - .5) + 1.7 * (vn(x * .38 + 8, y * .38 + 8) - .5) + .5 * (vn(x * 1.4, y * 1.4) - .5); let h = -29 + 15 * clamp((r - 9) / 22) ** 1.25; h = mix(h, 0, ss(30.4, 34.6, r)); return z + h - .7 * ss(39, 34.6, r) * ss(33, 34.6, r) + ((vn(x * .33 + 4, y * .33 + 4) - .5) * 1.7 + (vn(x * 1.1, y * 1.1) - .5) * .7) * ss(33, 29, r); },
	lawa: (x, y, z) => { if (x * x + y * y >= 40000) return z; const w = 7 * (vn(x * .055, y * .055) - .5) + 3.4 * (vn(x * .19 + 9, y * .19 + 9) - .5) + 1.3 * (vn(x * .6 + 3, y * .6 + 3) - .5), j = jez(M.lawa.j, x, y, (a) => a + w), e = j[0] - j[1]; let h = mix(z + 1.5 * ss(26, 7, e) * ss(2, 7, e), j[2] + .6 * ss(-1.5, 1, e), ss(7, 0, e)); if (e > 0 && e < 9) h += (vn(x * .45, y * .45) - .5) * 2.6 * ss(0, 2, e) * ss(9, 5, e); return h; },
	ropa: (x, y, z) => { if (x * x + y * y >= 26000) return z; const w = 1 + .55 * (vn(x * .045, y * .045) - .5) + .34 * (vn(x * .13 + 5, y * .13 + 5) - .5) + .10 * (vn(x * .5 + 2, y * .5 + 2) - .5), j = jez(M.ropa.j, x, y, (a) => a * w), e = j[0] - j[1]; const h = mix(z, j[2] - 1.1, ss(7, -5, e)) + (vn(x * .7, y * .7) - .5) * .35 * ss(12, 4, e); return e < 6 ? Math.max(h, j[2]) : h; },
	bloto: (x, y, z) => { if (x * x + y * y >= 48400) return z; const b = ss(150, 85, Math.hypot(x, y) + 34 * (vn(x * .022 + 3, y * .022 + 3) - .5)); if (b <= 0) return z; const g = .95 * (vn(x * .03 + 7, y * .03 + 7) - .47) + .42 * (vn(x * .105 + 2, y * .105 + 2) - .5) + .15 * (vn(x * .37, y * .37) - .5) + .045 * (vn(x * 1.3, y * 1.3) - .5); return z + Math.max(g, b >= .35 ? -.10 + .11 * K.uMk.value : -3) * b; } };
/* wysokość gruntu blisko osobliwości; null = zwykła mapa */
export function wys(x, y) { for (const k in M) { const m = M[k], a = x - m.p[0], b = y - m.p[1]; if (Math.abs(a) < 165 && Math.abs(b) < 165) { const z = baza(m, a, b); return FN[k] ? FN[k](a, b, z) : z; } } return null; }
export const blisko = (x, y, s) => { for (const k in M) { const [a, b] = M[k].p; if (a > x - 210 && a < x + s + 210 && b > y - 210 && b < y + s + 210) return true; } return false; };
export const ODN = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, [...m.p, m.z]]));

/* ---------- jaskinie ---------- */
const stan = {}; let cel = null; export let aktywna = null;
async function wczytaj(k) { const r = await fetch(`dane/jaskinie/${k}.bin.gz`); if (!r.ok) throw new Error(`${k} ${r.status}`); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h = new Float32Array(b, 0, 16), u = new Uint8Array(b), nv = h[6], ni = h[7], Z = [h[8], h[9], h[10]]; let o = 64;
	const P = new Uint16Array(nv * 4); for (let e = 0; e < 4; e++) { let w = 0; for (let i = 0; i < nv; i++) { const z = u[o + i] | u[o + nv + i] << 8; w = (w + ((z >>> 1) ^ -(z & 1))) & 65535; P[i * 4 + e] = w; } o += nv * 2; }
	const Q = new Uint8Array(nv * 4); for (let e = 0; e < 4; e++) for (let i = 0; i < nv; i++) Q[i * 4 + e] = u[o++]; const I = new Uint32Array(ni); { let w = 0; for (let i = 0; i < ni; i++) { const z = (u[o + i] | u[o + ni + i] << 8 | u[o + 2 * ni + i] << 16 | u[o + 3 * ni + i] << 24) >>> 0; w += (z >>> 1) ^ -(z & 1); I[i] = w; } o += ni * 4; }
	const [x, y] = M[k].p, z = h[12]; return { k, P, Q, I, Z, c: h[11], pole: u.slice(o, o + Z[0] * Z[1] * Z[2]), o: [x + h[0], y + h[1], z + h[2]], w: [h[3], h[4], h[5]], stal: h[13] }; }
export const daj = (k) => { const e = stan[k] ||= {}; e.p ||= wczytaj(k).then((j) => { e.j = j; return j; }, (b) => { console.error(b); e.p = null; }); return e.p; };
/* wybiera jaskinię blisko kamery; zwraca ją, gdy się zmieniła */
export function wybierz(p) { let m = null, d = 4200; for (const k of ['gora', 'lej']) { const [x, y] = M[k].p, q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; m = k; } } cel = m; if (m) daj(m); const j = m && stan[m] ? stan[m].j || null : null; if (j === aktywna) return undefined; aktywna = j; return j; }
/* odległość od skały w metrach (dodatnia w powietrzu); null poza jaskinią */
export function wolne(p) { const j = aktywna; if (!j) return null; const g = []; for (let i = 0; i < 3; i++) { const a = (p[i] - j.o[i]) / j.c; if (a < 0 || a > j.Z[i] - 1.001) return null; g.push(a); } const [X, Y, Z] = g.map(Math.floor), [a, b, c] = g.map(fr), n = j.Z[0], m = n * j.Z[1], q = (i, k, l) => j.pole[(Z + l) * m + (Y + k) * n + X + i], w = mix(mix(mix(q(0, 0, 0), q(1, 0, 0), a), mix(q(0, 1, 0), q(1, 1, 0), a), b), mix(mix(q(0, 0, 1), q(1, 0, 1), a), mix(q(0, 1, 1), q(1, 1, 1), a), b), c); return (127.5 - w) / 255 * 12; }
/* wypycha kamerę ze ściany; zwraca false, gdy punkt jest poza jaskinią */
export function wypchnij(p, r = 1) { let s = wolne(p); if (s === null) return false; for (let i = 0; i < 12 && s < r; i++) { const g = [0, 1, 2].map((e) => { const a = [...p], b = [...p]; a[e] += .8; b[e] -= .8; return (wolne(a) ?? s) - (wolne(b) ?? s); }), l = Math.hypot(...g) || 1, k = clamp(r - s, .1, 1.5); for (let e = 0; e < 3; e++) p[e] += g[e] / l * k; const t = wolne(p); if (t === null) break; s = t; } return true; }
