/* ============================================================
   NIEBO: gwiazdy i gwiazdozbiory z katalogu, meteory, położenie Słońca i Księżyca, zaćmienia
   ============================================================ */
import * as K from './dane.js';
const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, LA = 34 * RAD, ROK = 365.24, EPS = 23.44 * RAD, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mod = (a, b) => ((a % b) + b) % b;
/* kierunek (X wschód, Y północ, Z zenit) z deklinacji i kąta godzinnego */
export const kier = (de, H) => [-Math.cos(de) * Math.sin(H), Math.sin(de) * Math.cos(LA) - Math.cos(de) * Math.sin(LA) * Math.cos(H), Math.sin(de) * Math.sin(LA) + Math.cos(de) * Math.cos(LA) * Math.cos(H)];
/* ekliptyka -> rektascensja i deklinacja */
const rown = (l, b) => [Math.atan2(Math.sin(l) * Math.cos(EPS) - Math.tan(b) * Math.sin(EPS), Math.cos(l)), Math.asin(Math.sin(b) * Math.cos(EPS) + Math.cos(b) * Math.sin(EPS) * Math.sin(l))];
/* orbita Księżyca jest nachylona o 5,145°, dlatego zaćmienia są rzadkie; węzeł cofa się o 19,34° rocznie.
   Węzeł w dniu 267 dobrany tak, żeby tego dnia było zaćmienie Słońca */
const NACH = 5.145 * RAD, WEZ0_ = 184.72; export const WEZ0 = WEZ0_, WEZ = { v: WEZ0_ };
export const faza = (d) => mod((d - 105) / 29.53 + .5, 1);
export function pozycje(dzien, h) { const T = Math.floor(dzien) + h / 24, ls = TAU * (T - 80) / ROK, f = faza(T), lm = ls + f * TAU, om = (WEZ.v - (T - 267.4) * 19.34 / 365.25) * RAD, be = Math.asin(Math.sin(NACH) * Math.sin(lm - om)); const [as, ds] = rown(ls, 0), [am, dm] = rown(lm, be), H = (h - 12) * 15 * RAD; return { sun: kier(ds, H), moon: kier(dm, H - (am - as)), f, H, as, t: H + as }; }
/* chwila najbliższego nowiu (0) albo pełni (.5) koło dnia d */
export const chwila = (d, cel) => { const x = 105 + 29.53 * (Math.round((d - 105) / 29.53 - (cel - .5)) + (cel - .5)); return x; };
/* węzeł, przy którym pełnia w chwili T wypada na ekliptyce (miejsce „Zaćmienie Księżyca”) */
export const wezelKsiezyca = (T) => { const l = 360 * (T - 80) / ROK + 180; return l + (T - 267.4) * 19.34 / 365.25 + 2.5; };
/* widoczna część tarczy Słońca */
const RS = .00465, RK = .00452, RZ = .00486; export function zacmienie(sun, moon) { const a = Math.hypot(sun[0] - moon[0], sun[1] - moon[1], sun[2] - moon[2]); const r = a < .03 ? RZ : RK; K.uMr.value = r; if (a >= RS + r) return 1; if (a <= r - RS) return 0; const d1 = (a * a + RS * RS - r * r) / (2 * a), d2 = a - d1, w = RS * RS * Math.acos(clamp(d1 / RS, -1, 1)) - d1 * Math.sqrt(Math.max(RS * RS - d1 * d1, 0)) + r * r * Math.acos(clamp(d2 / r, -1, 1)) - d2 * Math.sqrt(Math.max(r * r - d2 * d2, 0)); return clamp(1 - w / (PI * RS * RS)); }
/* jaka część światła Słońca dociera do Księżyca (cień Ziemi) */
export const cienZiemi = (sun, moon) => { const a = Math.hypot(sun[0] + moon[0], sun[1] + moon[1], sun[2] + moon[2]); return lerp(.012, 1, ss(.0085, .0205, a)); };

/* ---------- gwiazdy ---------- */
export let dane = null; let prosba = null;
const barwa = (bv) => { const t = 4600 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62)), x = t / 100, r = x <= 66 ? 1 : clamp(1.29 * (x - 60) ** -.1332), g = x <= 66 ? clamp(.39 * Math.log(x) - .632) : clamp(1.13 * (x - 60) ** -.0755), b = x >= 66 ? 1 : x <= 19 ? 0 : clamp(.543 * Math.log(x - 10) - 1.196); return [r ** 1.6, g ** 1.6, b ** 1.6]; };
export const kr = (ra, de) => { const a = ra / 100 * RAD, d = de / 100 * RAD; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
export const wczytaj = () => prosba ||= fetch('dane/niebo/gwiazdy.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => { const n = j.g.length / 4, A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const m = j.g[i * 4 + 2] / 20 - 2; A.set([...kr(j.g[i * 4], j.g[i * 4 + 1]), 10 ** (-.4 * m)], i * 4); B.set([...barwa(j.g[i * 4 + 3] / 50), (i * .61803) % 1], i * 4); } for (const k in j.l) j.l[k] = j.l[k].map((s) => { const o = []; for (let i = 0; i < s.length; i += 2) o.push(kr(s[i], s[i + 1])); return o; }); for (const k in j.n) j.n[k] = [j.n[k][0], kr(j.n[k][1], j.n[k][2]), 0, j.n[k][3]]; dane = { ...j, A, B, ile: n }; return dane; }).catch((e) => { console.error('gwiazdy', e); prosba = null; return null; });
/* z układu gwiazd na niebo w tej chwili */
export const naNiebo = (v) => { const m = K.uGw.value.elements; return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; };

/* ---------- meteory: w sierpniu Perseidy, w grudniu Geminidy; częściej niż w naturze ---------- */
let M = null; export const licznik = { n: 0 };
export function meteory(dt, dzien, tempo = 1) { const d = mod(dzien, 365), pe = Math.exp(-(((d - 224) / 5) ** 2)), ge = Math.exp(-(((d - 348) / 4) ** 2)); if (M) { M.t += dt; if (M.t > M.T) M = null; } else if (K.uNb.value > .4 && Math.random() < dt * tempo * (.035 + .28 * Math.max(pe, ge))) {
	const u = Math.random() * TAU, z = lerp(.18, .92, Math.random()), a = [Math.sqrt(1 - z * z) * Math.sin(u), Math.sqrt(1 - z * z) * Math.cos(u), z]; let k = [Math.random() - .5, Math.random() - .5, -.25 - Math.random() * .3]; if (Math.max(pe, ge) > .2 && Math.random() < .8) { const r = naNiebo(pe > ge ? kr(4800, 5800) : kr(11200, 3300)); if (r[2] > -.2) k = a.map((v, i) => v - r[i]); } /* rozchodzą się z radiantu */
	const q = a[0] * k[0] + a[1] * k[1] + a[2] * k[2]; k = k.map((v, i) => v - a[i] * q); const l = Math.hypot(...k) || 1; const j = Math.random() ** 3; M = { a, k: k.map((v) => v / l), t: 0, T: .35 + .55 * Math.random(), v: .35 + .4 * Math.random(), j: .06 + .9 * j, o: .05 + .11 * Math.random() }; licznik.n++; }
	if (!M) { K.uMe0.value.w = 0; return; } const g = (s) => { const v = M.a.map((x, i) => x + M.k[i] * s), l = Math.hypot(...v); return v.map((x) => x / l); }, s = M.v * M.t, h = g(s), o = g(Math.max(0, s - M.o)); K.uMe0.value.set(...h, M.j * ss(0, .12, M.t / M.T) * ss(1, .72, M.t / M.T)); K.uMe1.value.set(...o, 0); }
