/* ============================================================
   FALE: powierzchnia morza z widma, liczona na karcie szybką transformatą Fouriera (Tessendorf 2001)
   Widmo JONSWAP o zadanej wysokości znaczącej i okresie (Goda), rozkład kierunków Mitsuyasu; osobno fala wiatrowa i rozkołys.
   Trzy siatki 256 x 256: 1531 m (fale od 39 m), 233 m (od 5 m) i 31 m (od 25 cm)
   ============================================================ */
import { Fn, vec2, vec3, vec4, ivec2, uvec2, float, int, uint, instanceIndex, instancedArray, uniform, storageTexture, sqrt, exp, pow, max, min, abs, cos, sin, atan, select, smoothstep, log, If, texture, tanh } from 'three/tsl';
import { THREE, M, uMg0, uMg1, uMk0 } from './dane.js';
export const N = 256, KASK = [1531, 233, 31], GR = [0, 2 * Math.PI / 39, 2 * Math.PI / 5.2, 1e9]; const G = 9.81, PI = Math.PI;
let R, A, B, Z, F, kern = null, krok = null; const uT = uniform(0), uDt = uniform(0);

/* losowe fazy i wysokości: stałe ziarno, więc morze w tych samych warunkach wygląda tak samo */
function losowe() { let s = 20261; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, a = new Float32Array(N * N * 3 * 2); for (let i = 0; i < a.length; i += 2) { const r = Math.sqrt(-2 * Math.log(u() + 1e-12)), t = 2 * PI * u(); a[i] = r * Math.cos(t); a[i + 1] = r * Math.sin(t); } return a; }

/* gęstość widma w przestrzeni liczb falowych; q = (Hs, Tp, kierunek x, kierunek y), sm = skupienie kierunków, g = stromość szczytu */
const widmo = Fn(([k, q, sm, g]) => {
	const l = max(k.length(), 1e-5).toVar(), f = sqrt(l.mul(G)).div(2 * PI).toVar(), x = f.mul(q.y).toVar(), be = float(.0624).div(float(.230).add(g.mul(.0336)).sub(float(.185).div(g.add(1.9)))).mul(float(1.094).sub(log(g).mul(.01915)));
	const sg = select(x.lessThan(1), float(.07), float(.09)), S = be.mul(q.x.mul(q.x)).mul(pow(q.y, -4)).mul(pow(f, -5)).mul(exp(pow(max(x, .2), -4).mul(-1.25))).mul(pow(g, exp(x.sub(1).mul(x.sub(1)).div(sg.mul(sg).mul(-2))))).toVar();
	const s = max(sm.mul(select(x.lessThan(1), pow(x, 5), pow(max(x, 1), -2.5))), .8).toVar(), c = k.dot(q.zw).div(l).toVar(), D = sqrt(s.add(.25)).div(2 * Math.sqrt(PI)).mul(pow(max(c.mul(.5).add(.5), 1e-5), s));
	return S.div(2 * PI).mul(D).mul(float(G).div(sqrt(l.mul(G)).mul(2))).div(l).mul(smoothstep(.2, .45, x)); });

const zesp = (a, b) => vec2(a.x.mul(b.x).sub(a.y.mul(b.y)), a.x.mul(b.y).add(a.y.mul(b.x)));

export function init(r) {
	R = r; const n3 = N * N * 3; A = instancedArray(n3 * 2, 'vec4'); B = instancedArray(n3 * 2, 'vec4'); Z = instancedArray(losowe(), 'vec2'); F = instancedArray(N * N * 2, 'float');
	const i = int(instanceIndex), wsp = () => { const w = i.div(N * N).toVar(), r_ = i.mod(N * N).toVar(); return [w, r_.mod(N).toVar(), r_.div(N).toVar()]; };
	const wyb = (w, t) => select(w.equal(0), float(t[0]), select(w.equal(1), float(t[1]), float(t[2])));
	/* widmo w chwili t: amplitudy fal biegnących w obie strony, z nich wysokość, przesunięcia i pochodne (dwie rzeczywiste na jedną zespoloną) */
	const start = Fn(() => { const [w, x, y] = wsp(), L = wyb(w, KASK).toVar(), kf = (a) => select(a.lessThan(N / 2), a, a.sub(N)), k = vec2(float(kf(x)), float(kf(y))).mul(2 * PI).div(L).toVar(), l = k.length().toVar(), h = vec2(0).toVar();
		If(l.greaterThan(max(wyb(w, GR), 1e-4)).and(l.lessThanEqual(wyb(w, GR.slice(1)))).and(x.notEqual(N / 2)).and(y.notEqual(N / 2)), () => {
			const gest = (q) => sqrt(widmo(q, uMg0, float(9), float(3.3)).add(widmo(q, uMg1, float(70), float(5)))).mul(2 * PI / 2).div(L);
			const a = Z.element(i).mul(gest(k)).toVar(), b = Z.element(w.mul(N * N).add(int(N).sub(y).mod(N).mul(N)).add(int(N).sub(x).mod(N))).mul(gest(k.negate())).toVar(), o = sqrt(l.mul(G)).mul(uT).toVar(), c = cos(o), s = sin(o);
			h.assign(zesp(a, vec2(c, s.negate())).add(zesp(vec2(b.x, b.y.negate()), vec2(c, s)))); });
		const u = k.div(max(l, 1e-5)).toVar(), ih = vec2(h.y.negate(), h.x).toVar(); // ih = i·h
		const Dx = ih.mul(u.x), Dy = ih.mul(u.y).toVar(), hx = ih.mul(k.x).toVar(), hy = ih.mul(k.y), xx = h.mul(k.x.mul(u.x).negate()).toVar(), yy = h.mul(k.y.mul(u.y).negate()), xy = h.mul(k.x.mul(u.y).negate()).toVar(), I = (v) => vec2(v.y.negate(), v.x);
		A.element(i).assign(vec4(h.add(I(Dx.toVar())), Dy.add(I(hx)))); A.element(i.add(n3)).assign(vec4(hy.add(I(xx)), yy.add(I(xy)))); })().compute(n3);
	/* transformata: 8 kroków po wierszach i 8 po kolumnach, na przemian między buforami */
	const kroki = []; for (let os = 0; os < 2; os++) for (let s = 0; s < 8; s++) { const [P, Q] = (os * 8 + s) & 1 ? [B, A] : [A, B], n = 1 << s; kroki.push(Fn(() => { const j = i.mod(N / 2).toVar(), rz = i.div(N / 2).toVar(), wa = rz.div(N).toVar(), v = rz.mod(N).toVar(), ad = (e) => os ? wa.mul(N * N).add(e.mul(N)).add(v) : wa.mul(N * N).add(v.mul(N)).add(e);
		const k = j.mod(n).toVar(), an = float(k).mul(PI / n).toVar(), t = vec2(cos(an), sin(an)).toVar(), a = P.element(ad(j)).toVar(), b0 = P.element(ad(j.add(N / 2))).toVar(), b = vec4(zesp(b0.xy, t), zesp(b0.zw, t)).toVar(), o = j.div(n).mul(n * 2).add(k).toVar(); Q.element(ad(o)).assign(a.add(b)); Q.element(ad(o.add(n))).assign(a.sub(b)); })().compute(n3 * 2 / 2)); }
	/* zapis do tekstur; piana powstaje, gdy powierzchnia się zawija (wyznacznik przesunięcia maleje), i gaśnie z czasem */
	const zapis = Fn(() => { const [w, x, y] = wsp(), a = A.element(i).toVar(), b = A.element(i.add(n3)).toVar(), la = uMk0.x, jx = a.w, h = a.x, xx = b.y.mul(la).toVar(), yy = b.z.mul(la).toVar(), xy = b.w.mul(la).toVar(), J = xx.add(1).mul(yy.add(1)).sub(xy.mul(xy)).toVar(), sl = vec2(jx.div(max(xx.add(1), .3)), b.x.div(max(yy.add(1), .3))).toVar(), pi = float(0).toVar();
		If(w.lessThan(2), () => { const p = F.element(i), pr = select(w.equal(0), uMk0.y, uMk0.z); pi.assign(max(p.mul(exp(uDt.div(select(w.equal(0), float(-5), float(-2.2))))), smoothstep(pr, pr.sub(.13), J))); p.assign(pi); });
		const c = uvec2(uint(x), uint(y)); storageTexture(M.Fd, c, vec4(a.y.mul(la), a.z.mul(la), h, sl.dot(sl))).depth(w).toStack(); storageTexture(M.Fs, c, vec4(sl, J, pi)).depth(w).toStack(); })().compute(n3);
	kern = [start, ...kroki, zapis]; }

/* nowe miejsce: bez piany z poprzedniego */ let czysto = true; export const zeruj = () => { czysto = true; };
export function licz(t, dt) { if (czysto) { czysto = false; dt = 1e4; } if (!kern) return; uT.value = t; uDt.value = dt; for (const k of kern) R.compute(k); R.backend.generateMipmaps(M.Fd); R.backend.generateMipmaps(M.Fs); }

/* wysokość wody pod kamerą, odczytywana z karty z opóźnieniem kilku klatek */
let pk = null, bw = null, czeka = false; export const woda = { z: null };
export function pytajOWysokosc(f) { if (czeka || !R) return; if (!pk) { bw = instancedArray(4, 'float'); pk = Fn(() => { bw.element(instanceIndex).assign(f(int(instanceIndex))); })().compute(4); } czeka = true; R.compute(pk); R.getArrayBufferAsync(bw.value).then((b) => { const a = new Float32Array(b); woda.z = Math.max(a[0], a[1], a[2], a[3]); czeka = false; }, (e) => { console.warn("wysokość fali", e); czeka = false; }); }
/* do sprawdzania w narzędziach: wysokość znacząca, nachylenie i wyznacznik każdej siatki */
export async function zbadaj(la) { const a = new Float32Array(await R.getArrayBufferAsync(A.value)), n3 = N * N * 3, o = []; for (let w = 0; w < 3; w++) { let h = 0, s = 0, mx = 0; const J = []; for (let i = w * N * N; i < (w + 1) * N * N; i++) { const q = i * 4, r = (i + n3) * 4; h += a[q] ** 2; mx = Math.max(mx, a[q]); s += a[q + 3] ** 2 + a[r] ** 2; J.push((1 + la * a[r + 1]) * (1 + la * a[r + 2]) - (la * a[r + 3]) ** 2); } J.sort((x, y) => x - y); o.push({ Hs: 4 * Math.sqrt(h / N / N), najw: mx, mss: s / N / N, J: [.01, .05, .1, .3, .5].map((p) => J[Math.floor(p * J.length)]) }); } return o; }
