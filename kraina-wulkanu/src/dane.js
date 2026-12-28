/* ============================================================
   DANE: tekstury, jednorodne i próbkowanie wspólne dla wszystkich materiałów
   Układ: metry, X na wschód, Y na północ, Z w górę
   ============================================================ */
import * as THREE from 'three/webgpu';
import { uniform, texture, texture3D, Fn, vec2, vec4, ivec2, ivec3, int, float, floor, fract, mix, clamp, max, min, pow, instancedArray, storage, If } from 'three/tsl';

export const RE = 6371000, SIZE = 49152, WORLD = 245760, VOL = [10000, 9000], VENT = 3150, WIND = .35;

/* ---------- jednorodne ---------- */
export const uO = uniform(new THREE.Vector3()), uCz = uniform(0), uSun = uniform(new THREE.Vector3(0, 0, 1)), uVP = uniform(new THREE.Matrix4()), uPV = uniform(new THREE.Matrix4()), uPo = uniform(new THREE.Vector3()), uBs = uniform(new THREE.Matrix3()), uTan = uniform(new THREE.Vector2(1, 1)), uRes = uniform(new THREE.Vector2(1, 1)), uVs = uniform(new THREE.Vector2(1, 1)), uPix = uniform(.001), uRg = uniform(5), uProj = uniform(new THREE.Vector2(0, 1));
export const uTm = uniform(0), uTs = uniform(0), uLt = uniform(1.02), uLk = uniform(1), uPl = uniform(1), uLf = uniform(0), uKt = uniform(0), uJt = uniform(0), uHi = uniform(0), uSt = uniform(46), uBo = uniform(new THREE.Vector4()), uSzybko = uniform(0);
/* pogoda i pory roku */
const v3 = (...a) => uniform(new THREE.Vector3(...a)), v4 = (...a) => uniform(new THREE.Vector4(...a)), v2 = (...a) => uniform(new THREE.Vector2(...a));
export const uKs = v3(0, 0, 1), uKc = v3(1, 1, 1), uMo = v3(), uMd = v3(0, 0, -1), uGw = uniform(new THREE.Matrix3()); // światło kluczowe (Słońce lub Księżyc), Księżyc, obrót nieba
export const uCh = v4(0, 1, 3000, 4500), uWv = v2(), uWd = v2(), uCi = uniform(1), uOv = uniform(0), uOd = uniform(1); // chmury: pokrycie, gęstość, spód, wierzch; wiatr; pierzaste; zachmurzenie i jego jasność
export const uMg = v4(0, 1000, 0, 0), uFr = v4(1, 0, 0, 0), uHz = v4(1, 1, 1, 0), uHh = uniform(1500); // mgła i pył przy gruncie, czoło burzy piaskowej, zamglenie
export const uRo = v4(1, 1, 1, 0), uRp = v4(.4, 0, 0, 0), uRq = uniform(0); // bagno: nowe pędy, zieleń starych i nowych, kwitnienie; liście zimą, grzybienie, ich kwiaty, rzęsa; droga podmuchów
export const uZs = v2(); // zaspy: jak daleko urosły (0–1), ile metrów stopniało
export const uSg = uniform(0); // grubość świeżego śniegu na równinie [m]
export const uKl = uniform(0); // woda stojąca w kałużach po deszczu, 0–1
export const uNa = v4(), uNs = v2(); // zamieć: siła, -, wiatr m/s; kamera w układzie wiatru
export const uOp = v2(), uOt = v2(), uTe = uniform(0), uEj = uniform(1), uMk = uniform(0), uSn = uniform(0), uSw = uniform(0), uLo = uniform(0), uPn = uniform(1), uPt = uniform(1), uWi = uniform(1); // deszcz i śnieg, przechył, tęcza, mokro, linia śniegu, świeży śnieg, lód, solnisko, potoki, wiatr na wodzie
/* osobliwości: jaskinia blisko kamery (pole odległości, początek, rozmiar) i latarka */
export const uJk = uniform(0), uJo = v3(), uJw = v3(1, 1, 1), uJq = v3(1, 1, 1), uLa = v4();
/* zamarzanie i ślady: temperatura nad jeziorem, szron, szklista powłoka, lód kałuż; średnia z doby i sople; wysychanie, grad na ziemi, zacieki, ślady deszczu na piasku; promienie (siła, gęstość), padający grad, promienie w jaskini; halo */
export const uZi = v4(9), uZm = v2(9), uSl = v4(1), uGr = v4(), uHl = uniform(0);
/* wiry: trzy naraz (opis pól w narzedzia/wiry.mjs), liczba; cyklon: środek, kąt obrotu, siła */
export const uWn = v2(), [uWa0, uWa1, uWa2, uWb0, uWb1, uWb2, uWc0, uWc1, uWc2, uWe0, uWe1, uWe2] = Array.from({ length: 12 }, () => v4(0, 0, 0, 1)), uCy = v4();
/* rodzaje chmur (narzedzia/chmury.mjs): kłębiaste — spód, wierzch, pokrycie, siła wypiętrzonych; siła baranków, kłębiasto-warstwowych, soczewkowatych i kowadła; środek chmury burzowej */
export const uCq = v4(3000, 4500, 0, 0), uCg = v4(), uCb = v4();
/* niebo: część Słońca niezasłonięta w zaćmieniu, promień tarczy Księżyca, noc (gwiazdy), zorza (siła, czerwień), meteor (głowa i jasność, ogon) */
export const uEc = uniform(1), uMr = uniform(.00452), uNb = uniform(0), uZo = v2(), uMe0 = v4(), uMe1 = v4();
/* morze: poziom teraz, poziom średni, dobieg na plaży, wysokość fali przy brzegu; cykl fali przyboju, okres, wysokość znacząca, wiatr; fala wiatrowa i rozkołys (Hs, Tp, kierunek); przesunięcie poziome, progi piany, smugi */
export const uMz = v4(722, 722, .5, 1), uMs = v4(0, 11, 1, 4), uMw = v4(50, 722, 0, 0), uMg0 = v4(.4, 3, 1, 0), uMg1 = v4(1, 11, 0, 1), uMk0 = v4(1, .2, .2, 0);
/* ekspozycja liczona i trzymana na karcie */
export const bufEx = instancedArray(1, 'float'), uEx = storage(bufEx.value, 'float', 1).toReadOnly().element(0);

/* ---------- tekstury liczone na karcie ---------- */
const N = THREE.NearestFilter, L = THREE.LinearFilter, LL = THREE.LinearMipmapLinearFilter;
export function mapa(w, h, { fmt = THREE.RGBAFormat, typ = THREE.UnsignedByteType, mip = false, rep = false, d = 0, v3 = false } = {}) {
	const t = v3 ? new THREE.Storage3DTexture(w, h, d) : d ? new THREE.StorageArrayTexture(w, h, d) : new THREE.StorageTexture(w, h);
	t.format = fmt; t.type = typ; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; const f32 = typ === THREE.FloatType;
	t.magFilter = f32 ? N : L; t.minFilter = f32 ? N : mip ? LL : L; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (v3) t.wrapR = t.wrapS; if (mip && !v3) t.anisotropy = 8; return t;
}
const R32 = { fmt: THREE.RedFormat, typ: THREE.FloatType }, F16 = { typ: THREE.HalfFloatType };
export const M = {
	H: mapa(4096, 8192, R32), Ha: mapa(3072, 5120, R32), Hw: mapa(2048, 2048, R32), W: mapa(1024, 2048, R32),
	N: mapa(4096, 8192, { mip: true }), Nw: mapa(2048, 2048, { mip: true }), K: mapa(2048, 4096, { mip: true }), Bi: mapa(2048, 2048, { mip: true, d: 5 }), D: mapa(512, 512, { mip: true, rep: true, d: 8 }),
	S0: mapa(2048, 4096, R32), S1: mapa(2048, 4096, R32), Sw0: mapa(2048, 2048, R32), Sw1: mapa(2048, 2048, R32), S2: mapa(2048, 4096, R32), Sw2: mapa(2048, 2048, R32), Ln: mapa(1024, 1024, { ...F16, mip: true }),
	Fd: mapa(256, 256, { ...F16, mip: true, rep: true, d: 3 }), Fs: mapa(256, 256, { ...F16, mip: true, rep: true, d: 3 }), Br: mapa(2048, 608, R32),
	Tr: mapa(256, 64, F16), Ms: mapa(32, 32, F16), Ir: mapa(256, 2, F16), At: mapa(256, 68, F16),
	V: mapa(192, 112, { d: 160, v3: true }), Q: mapa(48, 28, { d: 40, v3: true }), L: mapa(96, 56, { d: 80, v3: true }), Nz: mapa(96, 96, { d: 96, v3: true, rep: true }),
};
/* z plików i z przebiegów ekranu (podmieniane przez .value) */
const pusta = (f16) => { const t = new THREE.DataTexture(f16 ? new Uint16Array(4) : new Uint8Array(4), 1, 1, THREE.RGBAFormat, f16 ? THREE.HalfFloatType : THREE.UnsignedByteType); t.minFilter = t.magFilter = L; t.needsUpdate = true; return t; };
export const uT = texture(M.At), uM = texture(M.Ms), uN = texture(M.N), uNw = texture(M.Nw), uK = texture(M.K), uD = texture(M.D), uBi = texture(M.Bi), uLn = texture(M.Ln), uLv = texture(pusta()), uNu = texture(pusta()), uOr = texture(pusta());
export const uH = texture(M.H), uHa = texture(M.Ha), uHw = texture(M.Hw), uW = texture(M.W), uS = texture(M.S2), uSs = texture(M.Sw2);
export const uFd = texture(M.Fd), uFs = texture(M.Fs), uBr = texture(M.Br);
export const uV = texture3D(M.V), uQ = texture3D(M.Q), uL = texture3D(M.L), uNz = texture3D(M.Nz);
/* jedna tekstura na obie jaskinie, dane wpisywane w miejsce (podmiana całej tekstury 3D nie dociera do gotowych materiałów) */
export const POLE = [256, 128, 88], pole = new Uint8Array(POLE[0] * POLE[1] * POLE[2]).fill(255), poleT = new THREE.Data3DTexture(pole, ...POLE); poleT.format = THREE.RedFormat; poleT.type = THREE.UnsignedByteType; poleT.colorSpace = THREE.NoColorSpace; poleT.minFilter = poleT.magFilter = L; poleT.unpackAlignment = 1; poleT.needsUpdate = true; export const uJs = texture3D(poleT);
export const uSc = texture(pusta(true)), uDe = texture(new THREE.DepthTexture(1, 1)), uVo = texture(pusta(true)), uVd = texture(pusta(true)), uPr = texture(pusta(true)), uPd = texture(pusta(true)), uCo = texture(pusta(true)), uCd = texture(pusta(true)), uCr = texture(pusta(true)), uCp = texture(pusta(true)), uX = texture(pusta()), uFx = texture(pusta()), uBl = texture(pusta(true));

const s_ = (t) => (u) => t.sample(u), l_ = (t) => (u, l) => t.sample(u).level(l), f_ = (t) => (c, l) => t.load(c).level(int(l === undefined ? 0 : l));
/* przepuszczalność i światło nieba w jednej teksturze (limit 16 tekstur na materiał) */
export const uT_s = (u) => { const q = vec2(u).toVar(); return uT.sample(vec2(q.x, clamp(q.y.mul(64), .5, 63.5).div(68))).level(0); }, uM_s = (u) => uM.sample(u).level(0), uI_s = (u) => { const q = vec2(u).toVar(); return uT.sample(vec2(q.x, q.y.greaterThan(.5).select(float(67.5), float(66.5)).div(68))).level(0); };
export const uN_s = s_(uN), uN_l = l_(uN), uNw_s = s_(uNw), uK_s = s_(uK), uK_l = l_(uK), uNu_s = s_(uNu), uOr_s = (u) => uOr.sample(u).level(0), uOr_l = l_(uOr), uLn_l = l_(uLn), uLv_s = (u) => uLv.sample(u).level(0), uSc_s = (u) => uSc.sample(u).level(0), uVo_s = (u) => uVo.sample(u).level(0), uPr_s = (u) => uPr.sample(u).level(0), uPd_s = (u) => uPd.sample(u).level(0).mul(32), uCr_s = (u) => uCr.sample(u).level(0), uCp_s = (u) => uCp.sample(u).level(0).mul(32), uX_s = (u) => uX.sample(u).level(0), uFx_s = (u) => uFx.sample(u).level(0), uBl_s = (u) => uBl.sample(u).level(0);
export const uD_s = (u, k) => uD.sample(u).depth(int(k)), uD_l = (u, k, l) => uD.sample(u).depth(int(k)).level(l), uD_g = (u, k, x, y) => uD.sample(u).depth(int(k)).grad(x, y), uBi_s = (u, k) => uBi.sample(u).depth(int(k)), uBi_l = (u, k, l) => uBi.sample(u).depth(int(k)).level(l);
export const uV_l = (u) => uV.sample(u).level(0), uQ_l = (u) => uQ.sample(u).level(0), uL_l = (u) => uL.sample(u).level(0), uNz_l = (u) => uNz.sample(u).level(0), uJs_l = (u) => uJs.sample(u).level(0);
export const uH_f = (c) => uH.load(c).r, uDe_f = (c) => uDe.load(c), uSc_f = f_(uSc), uVo_f = f_(uVo), uVd_f = (c) => uVd.load(c).mul(32), uCo_f = f_(uCo), uCd_f = (c) => uCd.load(c).mul(32);

/* głębia odwrócona (bliskie = 1, niebo = 0) -> odległość wzdłuż osi patrzenia */
export const lind = Fn(([d]) => uProj.y.div(d.add(uProj.x)), { d: 'float', return: 'float' });

/* ręczne filtrowanie map wysokości: działa też na kartach bez filtrowania float32 */
const dwu = (t, w, h, nazwa) => Fn(([uv]) => {
	const q = uv.mul(vec2(w, h)).sub(.5).toVar(), a = ivec2(floor(q)).toVar(), f = fract(q).toVar(), hi = ivec2(w - 1, h - 1), g = (x, y) => t.load(clamp(a.add(ivec2(x, y)), ivec2(0, 0), hi)).r;
	return mix(mix(g(0, 0), g(1, 0), f.x), mix(g(0, 1), g(1, 1), f.x), f.y);
}).setLayout({ name: nazwa, type: 'float', inputs: [{ name: 'uv', type: 'vec2' }] });
export const hL = dwu(uW, 1024, 2048, 'hL'), hS = dwu(uS, 2048, 4096, 'hS'), hSw = dwu(uSs, 2048, 2048, 'hSw'), hW0 = dwu(uHw, 2048, 2048, 'hW0');
const hBr = dwu(uBr, 2048, 608, 'hBr'); export const uBr_l = (u) => hBr(u), uFd_l = (u, k, l) => uFd.sample(u).depth(int(k)).level(l), uFd_g = (u, k, x, y) => uFd.sample(u).depth(int(k)).grad(x, y), uFs_l = (u, k, l) => uFs.sample(u).depth(int(k)).level(l), uFs_g = (u, k, x, y) => uFs.sample(u).depth(int(k)).grad(x, y);
/* rzeki: siatka z blokami 192 m i tablica wzdłuż nurtu, wypełnia je rzeki.js */
export const rzB = { idx: null, wez: null, tab: null };
/* three zapamiętuje kod węzła bufora przy generate(builder) z jednym argumentem i wtedy nie wie, że funkcja używa bufora — ta sama funkcja w drugim materiale dostaje cudzą nazwę; dwa argumenty wyłączają tę pamięć */
export const bufor = (a, typ) => { const n = instancedArray(a, typ).toReadOnly(), g = n.generate; n.generate = function (b, o) { return g.call(this, b, o); }; return n; };
export const uRn_l = (p) => _rn(p), uRt_l = (u) => _rt(u); const _rn = Fn(([p]) => { const a = p.add(SIZE / 2).div(192).toVar(), b = a.floor().toVar(), o = vec4(999, 0, 999, 0).toVar(), k = int(b.y).mul(256).add(int(b.x)).toVar(); If(b.x.greaterThanEqual(0).and(b.y.greaterThanEqual(0)).and(b.x.lessThan(256)).and(b.y.lessThan(512)), () => { const e = int(rzB.idx.element(k)).toVar(); If(e.greaterThan(0), () => { const u = a.sub(b).mul(16).toVar(), c = u.floor().min(15).toVar(), f = u.sub(c).toVar(), q = e.sub(1).mul(289).add(int(c.y).mul(17)).add(int(c.x)).toVar(); o.assign(mix(mix(rzB.wez.element(q), rzB.wez.element(q.add(1)), f.x), mix(rzB.wez.element(q.add(17)), rzB.wez.element(q.add(18)), f.x), f.y)); }); }); return o; });
const _rt = Fn(([u]) => { const s = u.x.max(0).toVar(), i = int(s.floor()).toVar(); return mix(rzB.tab.element(i), rzB.tab.element(i.add(1)), s.fract()); });
/* pole geotermalne i ruchy masowe: obszary (x, y, bok, czas), pole zmian wysokości i stałe mapy; wypełnia je zbocza.js */
export const uGj = v2(1e6, 1e6), uTg = uniform(15), uRu0 = v4(0, 0, 1, 0), uRu1 = v4(0, 0, 1, 0), uRu2 = v4(0, 0, 1, 0), uRu3 = v4(0, 0, 1, 0), uRw = v4(0, 0, 1, 0), uRc = v4(-1, 0, 0, 0), uRz = v2(0, 1);
export const zbB = { sta: null, dyn: null }; const zN = 256;
/* zmiana wysokości, grubość i spadek (na komórkę): krzywa B-spline drugiego stopnia z 9 punktów */
export const uRa_l = (v) => _ra(v), uRs_l = (v) => _rs(v); const _ra = Fn(([v]) => { const g = v.xy.mul(zN).toVar(), c = g.floor().toVar(), f = g.sub(c).toVar(), o = vec4(0).toVar(), q = float(1).sub(f).toVar(), k = int(v.z).mul(zN * zN).toVar(); const X = [q.x.mul(q.x).mul(.5), f.x.mul(q.x).add(.5), f.x.mul(f.x).mul(.5)].map((a) => a.toVar()), Y = [q.y.mul(q.y).mul(.5), f.y.mul(q.y).add(.5), f.y.mul(f.y).mul(.5)].map((a) => a.toVar()), dX = [q.x.negate(), q.x.sub(f.x), f.x], dY = [q.y.negate(), q.y.sub(f.y), f.y]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const e = zbB.dyn.element(k.add(int(c.y).add(j - 1).clamp(0, zN - 1).mul(zN)).add(int(c.x).add(i - 1).clamp(0, zN - 1))).toVar(); o.addAssign(vec4(e.mul(X[i]).mul(Y[j]), e.x.mul(dX[i]).mul(Y[j]), e.x.mul(X[i]).mul(dY[j]))); } return o; });
const _rs = Fn(([v]) => { const g = v.xy.mul(zN).sub(.5).clamp(0, zN - 1.01).toVar(), c = g.floor().toVar(), f = g.sub(c).toVar(), k = int(v.z).mul(zN * zN).add(int(c.y).mul(zN)).add(int(c.x)).toVar(), e = (i) => zbB.sta.element(k.add(i)); return mix(mix(e(0), e(1), f.x), mix(e(zN), e(zN + 1), f.x), f.y); });
/* poziomy 1.. leżą obok siebie w jednym atlasie */
const poziom = (t, W, H, ox, base, dol, nazwa) => Fn(([uv, l]) => {
	const s = pow(.5, l).toVar(), sz = vec2(W, H).mul(s).toVar(), o = vec2(l.greaterThan(1.5).select(float(ox), 0), l.greaterThan(1.5).select(float(base).sub(float(base * 4).mul(s)), 0).add(dol)).toVar(), q = uv.mul(sz).sub(.5).toVar(), a = floor(q).toVar(), f = fract(q).toVar(), g = (x, y) => t.load(ivec2(clamp(a.add(vec2(x, y)), vec2(0), sz.sub(1)).add(o))).r;
	return mix(mix(g(0, 0), g(1, 0), f.x), mix(g(0, 1), g(1, 1), f.x), f.y);
}).setLayout({ name: nazwa, type: 'float', inputs: [{ name: 'uv', type: 'vec2' }, { name: 'l', type: 'float' }] });
const pH = poziom(uHa, 4096, 8192, 2048, 4096, 0, 'pH'), pW = poziom(uHa, 2048, 2048, 1024, 1024, 4096, 'pW');
export const hH = Fn(([uv, l_i]) => { const l = clamp(l_i, 1, 8).toVar(), i = floor(l).toVar(), f = l.sub(i).toVar(), a = pH(uv, i).toVar(); return mix(a, pH(uv, min(i.add(1), 8)), f); }).setLayout({ name: 'hH', type: 'float', inputs: [{ name: 'uv', type: 'vec2' }, { name: 'l_i', type: 'float' }] });
export const hW = Fn(([uv, l_i]) => { const l = clamp(l_i, 0, 7).toVar(), a = hW0(uv).toVar(), b = pW(uv, max(floor(l), 1)).toVar(), c = pW(uv, min(floor(l).add(1), 7)).toVar(); return l.lessThan(1).select(mix(a, c, l), mix(b, c, fract(l))); }).setLayout({ name: 'hW', type: 'float', inputs: [{ name: 'uv', type: 'vec2' }, { name: 'l_i', type: 'float' }] });
/* maska płaskowyżu kanionu poza mapą (120 m): leży w wolnym rogu atlasu wysokości, żeby nie zajmować osobnej tekstury */
export const uCa_l = Fn(([p]) => { const q = p.add(WORLD / 2).div(120).sub(vec2(1213.5, 1232.5)).clamp(vec2(0), vec2(126.99, 190.99)).toVar(), c = floor(q).toVar(), f = q.sub(c).toVar(), g = (x, y) => uHa.load(ivec2(c.add(vec2(2048 + x, 4096 + y)))).r; return mix(mix(g(0, 0), g(1, 0), f.x), mix(g(0, 1), g(1, 1), f.x), f.y); }).setLayout({ name: 'uCa_l', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export { THREE };
