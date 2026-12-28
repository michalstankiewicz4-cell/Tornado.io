/* ============================================================
   POGODA I PORY ROKU: Słońce, Księżyc, temperatura, śnieg, lód i stany pogody
   ============================================================ */
import * as K from './dane.js'; import * as WI from './wiry.js'; import * as NB from './niebo.js';
const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, LA = 34 * RAD, ROK = 365.24, MIES = 29.53, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (a, b) => ((a % b) + b) % b;
export const PORY = [['wiosna', 'Wiosna', 105], ['lato', 'Lato', 196], ['jesien', 'Jesień', 284], ['zima', 'Zima', 10]];
const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'], DNI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const data = (d) => { let k = Math.floor(mod(d - 1, 365)); for (let m = 0; m < 12; m++) { if (k < DNI[m]) return `${k + 1} ${MIESIACE[m]}`; k -= DNI[m]; } return ''; };
export const pora = (d) => { const k = mod(d, 365); return k < 80 || k >= 355 ? 3 : k < 172 ? 0 : k < 266 ? 1 : 2; };
/* faza Księżyca: dzień 105 to pełnia; 0,5 = pełnia */
const faza = (d) => mod((d - 105) / MIES + .5, 1);
/* najbliższy taki dzień do przodu; z okolicy wybierany ten z pełnią, żeby noce były jasne */
export function dzienPory(teraz, doy) { let d = teraz + mod(doy - teraz, 365); if (d - teraz < 12) d = teraz < d ? d : teraz; let b = d, m = 9; for (let k = -14; k <= 14; k++) { const q = Math.abs(faza(d + k) - .5); if (q < m && d + k > teraz) { m = q; b = d + k; } } return b; }
/* wartość sezonowa: węzły [dzień, wartość], między nimi gładko */
const sez = (d, w) => { const k = mod(d, 365); for (let i = 0; i < w.length; i++) { const a = w[i], b = i + 1 < w.length ? w[i + 1] : [w[0][0] + 365, w[0][1]]; const q = k < w[0][0] ? k + 365 : k; if (q >= a[0] && q <= b[0]) return lerp(a[1], b[1], ss(a[0], b[0], q)); } return w[0][1]; };

/* ---------- stany pogody ----------
   cx pokrycie, cy gęstość, zb spód, zt wierzch, ov zachmurzenie, od jasność pod chmurami, pr opad, mg mgła, mt wierzch mgły, py pył, hz zamglenie 1/m, hh jego wysokość, wi wiatr, gr grzmoty na sekundę, ci chmury pierzaste, gd grad, ha welon z kryształków lodu, zo zorza,
   ac baranki, sc kłębiasto-warstwowe, so soczewkowate, ko chmura burzowa z kowadłem, wz kłębiaste wypiętrzone (wysokości tych pięciu są stałe: PIETRA) */
const Z = { cx: 0, cy: 1, zb: 3000, zt: 4500, ov: 0, od: 1, pr: 0, sn: 0, mg: 0, mt: 1000, py: 0, hz: 0, hh: 1500, wi: 1, gr: 0, ci: 1, gd: 0, ha: 0, zo: 0, ac: 0, sc: 0, so: 0, ko: 0, wz: 0 };
const PIETRA = { ac: [5150, 5620], sc: [2300, 3150], so: [5700, 8900], ko: [690, 13500], wz: [2350, 8350] };
export const STANY = {
	bezchmurnie: { n: 'Bezchmurnie', ...Z, ci: .25 }, pogodnie: { n: 'Pogodnie', ...Z, cx: .43, zb: 3300, zt: 4900 },
	welon: { n: 'Welon chmur, halo', ...Z, cx: .16, zb: 3400, zt: 4500, ci: .7, ha: 1, wi: .7 },
	pierzaste: { n: 'Chmury pierzaste', ...Z, ci: 1.2 }, baranki: { n: 'Baranki', ...Z, ac: 1, ci: .35, ov: .10, od: .96, wi: .8 },
	soczewki: { n: 'Chmury soczewkowate', ...Z, so: 1, ci: .3, wi: 1.8 }, wieze: { n: 'Chmury wypiętrzone', ...Z, cx: .30, zb: 2350, zt: 3500, wz: 1, ci: .3, ov: .12, od: .95 },
	klebwar: { n: 'Chmury kłębiasto-warstwowe', ...Z, sc: 1, ci: .1, ov: .42, od: .88 }, kowadlo: { n: 'Burza w oddali, kowadło', ...Z, ko: 1, ci: .35, gr: .16, wi: 1.2 },
	pochmurno: { n: 'Pochmurno', ...Z, cx: .96, zb: 2700, zt: 4300, ov: .85, od: .78, hz: 1 / 70000, wi: 1.25, ci: 0 },
	deszcz: { n: 'Deszcz', ...Z, cx: 1.08, cy: 1.35, zb: 2550, zt: 5300, ov: 1, od: .52, pr: .8, hz: 1 / 11000, hh: 1700, wi: 1.35, ci: 0 },
	burza: { n: 'Burza', ...Z, cx: 1.0, cy: 1.7, zb: 2550, zt: 8200, ov: .96, od: .36, pr: 1, hz: 1 / 9500, hh: 1700, wi: 1.9, gr: .3, ci: 0 },
	zorza: { n: 'Zorza polarna', ...Z, ci: 0, zo: 1, wi: .5 },
	tecza: { n: 'Słońce i deszcz, tęcza', ...Z, cx: .60, cy: 1.15, zb: 2700, zt: 5200, ov: .26, od: .8, pr: .62, hz: 1 / 26000, hh: 1800, ci: .2 },
	grad: { n: 'Grad', ...Z, cx: .98, cy: 1.8, zb: 2500, zt: 8600, ov: .94, od: .40, pr: .45, gd: 1, hz: 1 / 12000, hh: 1700, wi: 1.8, gr: .2, ci: 0 },
	wiry: { n: 'Wiry pyłowe', ...Z, cx: .16, zb: 3400, zt: 4700, wi: .7, ci: .35 },
	traba: { n: 'Trąba powietrzna', ...Z, cx: .92, cy: 1.4, zb: 2050, zt: 6200, ov: .80, od: .62, hz: 1 / 42000, wi: 1.5, gr: .05, ci: 0 },
	tornado: { n: 'Tornado', ...Z, cx: .97, cy: 1.8, zb: 1950, zt: 9500, ov: .88, od: .46, hz: 1 / 38000, wi: 2.3, gr: .3, ci: 0 },
	cyklon: { n: 'Cyklon', ...Z, cx: 1, cy: 1.25, zb: 1350, zt: 15500, ov: .9, od: .45, pr: .9, hz: 1 / 8000, hh: 2200, wi: 4, gr: .05, ci: 0 },
	sztorm: { n: 'Sztorm', ...Z, cx: 1.04, cy: 1.5, zb: 1750, zt: 6200, ov: .95, od: .46, pr: .65, hz: 1 / 11000, hh: 1500, wi: 3.14, gr: .04, ci: 0 },
	snieg: { n: 'Śnieżyca', ...Z, cx: 1.1, zb: 2700, zt: 4900, ov: 1, od: .82, pr: 1, sn: 1, hz: 1 / 4200, hh: 1600, wi: 1.6, ci: 0 },
	zamiec: { n: 'Zamieć', ...Z, cx: .55, cy: 1.1, zb: 3000, zt: 4300, ov: .42, od: .92, sn: 1, hz: 1 / 16000, hh: 1500, wi: 2.4, ci: .4 },
	mgla: { n: 'Mgła', ...Z, cx: .18, mg: .0045, mt: 1080, ov: .1, hz: 1 / 45000, wi: .25 },
	piasek: { n: 'Burza piaskowa', ...Z, cx: .2, cy: .7, ov: .42, od: .72, mg: .0024, mt: 2500, py: 1, hz: 1 / 4200, hh: 1000, wi: 2.6, ci: .4 } };
const LOS = [ // szanse w trybie zmiennym: wiosna, lato, jesień, zima
	{ pogodnie: 4, wieze: 1, baranki: 1, klebwar: 1.5, soczewki: .5, bezchmurnie: 1, pochmurno: 2, deszcz: 2.5, burza: 1, mgla: 1, grad: .5, welon: 1, tornado: .4, tecza: 1 }, { pogodnie: 4, wieze: 1.5, baranki: 1, kowadlo: 1, pierzaste: 1, bezchmurnie: 3, grad: .7, welon: .7, wiry: 1.5, traba: .5, tornado: .3, tecza: 1, burza: 2, piasek: 2, pochmurno: 1 }, { pogodnie: 3, klebwar: 2, baranki: 1, soczewki: .7, bezchmurnie: 1, pochmurno: 2, deszcz: 2, mgla: 2.5, piasek: .5, welon: 1, cyklon: .3, sztorm: .7, tecza: 1 }, { pogodnie: 3, klebwar: 1.5, soczewki: 1, pierzaste: 1, bezchmurnie: 1.5, pochmurno: 2, snieg: 3.5, zamiec: 1.5, mgla: 1, welon: 1.5, zorza: .4 } ];

const biel = (g) => 1 - Math.exp(-g / 3.3); /* jaką część równiny zakrywa śnieg o tej grubości [cm] */
export const P = { day: 105, cel: null, od: 105, t: 1, tryb: 'zmienna', stan: 'pogodnie', zmiana: 75, w: { ...STANY.pogodnie }, snieg: 0, grub: 0, mokro: 0, woda: 0, ubyt: 0, zasp: 0, ztop: 0, topi: 0, lezy: null, chlod: 0, cieplo: 0, fr: [1e6, -1e6], wv: [0, 0], temp: 12, deszcz: 0, plat: 0, wido: 1, szron: .3, szklo: 0, kaluze: 0, sople: 0, grad: 0, zacieki: 0, piasek: 0, sucho: 1, gradP: 0, zam: 0, droga: 0, cb: [18000, -54000], yaw: 3 };
const W2 = [Math.cos(K.WIND), Math.sin(K.WIND)], kC = (p) => p[0] * W2[0] + p[1] * W2[1];
export function ustaw(k, cam, od_razu, godz = S0) { if (!STANY[k]) return; const byl = P.stan; P.stan = k; if (k === 'kowadlo' && P.w.ko < .03) { const s = Math.sin(P.yaw || 3) * -W2[1] + Math.cos(P.yaw || 3) * W2[0] < 0 ? -1 : 1; P.cb = [cam[0] - W2[1] * s * 46000 - W2[0] * 4000, cam[1] + W2[0] * s * 46000 - W2[1] * 4000]; } /* 46 km w bok od wiatru, bliżej tej strony, w którą patrzy kamera */ if (k === 'piasek' && byl !== 'piasek') P.fr = [kC(cam) - 24000, -1e6]; else if (byl === 'piasek' && k !== 'piasek') { if (P.fr[1] < -9e5) P.fr[1] = kC(cam) - 9000; } if (od_razu) { P.w = { ...STANY[k] }; P.grub = P.w.sn * 28; P.snieg = biel(P.grub); P.ubyt = 0; P.zasp = k === 'zamiec' ? .3 : 0; P.ztop = 0; P.lezy = null; P.mokro = P.woda = P.w.pr && !P.w.sn ? 1 : 0; P.chlod = P.w.sn; P.cieplo = k === 'deszcz' || k === 'burza' || k === 'tecza' ? 1 : 0; P.grad = P.w.gd * .55; P.zacieki = P.mokro; P.piasek = P.mokro; P.sucho = P.w.pr ? 0 : 1; lod(1e3, 0, godz); P.fr = k === 'piasek' ? [kC(cam) + 60000, -1e6] : [1e6, -1e6]; } }
export function losuj(cam) { const L = LOS[pora(P.day)]; let s = 0; for (const k in L) if (k !== P.stan) s += L[k]; let r = Math.random() * s; for (const k in L) if (k !== P.stan) { r -= L[k]; if (r <= 0) { ustaw(k, cam); break; } } P.zmiana = 60 + Math.random() * 45; }
export const doPory = (i) => { P.cel = dzienPory(P.day, PORY[i][2]); P.od = P.day; P.t = 0; };

/* temperatura powietrza na wysokości z */
export const temp = (h, z) => 14 + 14 * Math.cos(TAU * (P.day - 205) / 365) + (6 - 2.5 * P.w.ov) * Math.cos(TAU * (h - 15) / 24) - 6.5 * z / 1000 + P.cieplo * 7 - P.chlod * Math.max(0, 9 + 14 * Math.cos(TAU * (P.day - 205) / 365));

/* średnia dobowa nad jeziorem i lód drobnych rzeczy: kałuże, szron, szklista powłoka, sople.
   hs — ile godzin minęło; w dobie 10 min to 1 h na 25 s, przy zegarze stojącym tyle samo */
let S0 = 12; export const srednia = () => { let s = 0; for (let h = 1.5; h < 24; h += 3) s += temp(h, 780); return s / 8; };
export function lod(hs, dt, h) { const T = temp(h, 780), Tm = srednia(), w = P.w, sl = Math.max(0, K.uSun.value.z), noc = K.uSun.value.z < .04 ? 1 : 0; if (hs > 100) { const z = clamp(-Tm / 3.5); P.kaluze = z; P.szron = w.pr > .1 ? .15 : Math.max(z, noc || (h > 3 && h < 9) ? .85 : .35) * (1 - .6 * w.ov); P.szklo = clamp(Math.max(z * .65, P.mokro)); P.sople = clamp(-(Tm - 2.5) / 5); return; }
	P.kaluze = clamp(P.kaluze + hs * (clamp(-T / 4) * .35 - clamp(T / 3) * .45)); P.szron = clamp(P.szron + hs * (noc * (1 - w.ov) * (1 - clamp(w.pr * 4)) * .30 - sl * .10 - w.pr * .5)); P.szklo = clamp(Math.max(P.szklo - hs * .035, P.mokro) + hs * .10 * clamp(P.snieg * 2) * clamp(T)); P.sople = clamp(P.sople + hs * (clamp((3.2 - T) / 6) * (.05 + .10 * P.mokro + .05 * P.snieg) - clamp((T - 3.2) / 4) * .22)); }

export function krok(dt, S, cam) {
	S0 = S.hour; { const g = S.doba ? dt * 24 / S.doba : dt * .04; if (P.cel !== null || S.rok) { const a = { ...P }; lod(1e3, dt, S.hour); const e = 1 - Math.exp(-dt / 2.2); for (const q of ['kaluze', 'szron', 'szklo', 'sople']) P[q] = lerp(a[q], P[q], e); } else lod(Math.min(g, .5), dt, S.hour); }
	if (P.cel !== null) { P.t = Math.min(1, P.t + dt / 7); P.day = lerp(P.od, P.cel, ss(0, 1, P.t)); if (P.t >= 1) { P.day = P.cel; P.cel = null; } }
	if (P.tryb === 'zmienna' && P.cel === null && (P.zmiana -= dt) < 0) losuj(cam);
	const c = STANY[P.stan], w = P.w, k = 1 - Math.exp(-dt / 4.5); for (const q in Z) { if (q === 'py' || q === 'mt') continue; w[q] += (c[q] - w[q]) * k; }
	if (P.stan !== 'piasek' || P.fr[1] > -9e5) { if (P.fr[1] < -9e5) { w.py += (0 - w.py) * k; w.mt += (c.mt - w.mt) * k; } } else { w.py = 1; w.mt += (c.mt - w.mt) * k * 2; }
	if (P.fr[0] < 9e5) { P.fr[0] += dt * 1500; if (P.fr[1] > -9e5) { P.fr[1] += dt * 2600; w.py = 1; w.mg = Math.max(w.mg, STANY.piasek.mg * .9); w.mt = STANY.piasek.mt; if (P.fr[1] > kC(cam) + 30000 || P.fr[1] > P.fr[0]) { P.fr = [1e6, -1e6]; w.py = 0; w.mg = 0; w.mt = c.mt; } } }
	P.cieplo += ((P.stan === 'deszcz' || P.stan === 'burza' || P.stan === 'tecza' ? 1 : 0) - P.cieplo) * (1 - Math.exp(-dt / 6)); P.chlod += ((c.sn ? 1 : 0) - P.chlod) * (1 - Math.exp(-dt / 6)); const tz = temp(S.hour, 900), zim = clamp((1.5 - tz) / 2);
	const w_ = P.we || w; /* śnieg narasta w centymetrach: w śnieżycy ok. 7 cm na minutę (w naturze tyle spada w kilka godzin), do 1,2 m; w odwilży topnieje tym szybciej, im cieplej */ const slo = Math.max(0, K.uSun.value.z) * (1 - w_.ov), Tz = temp(S.hour, 780), pada = (w_.pr * w_.ov * .115 + (P.stan === 'zamiec' && P.grub < 6 ? .12 : 0)) * zim;
	/* topnienie: od ciepła powietrza, mocniej w słońcu i w deszczu; śnieg zimowy (bez śnieżycy) też topnieje, a po mrozie i opadach wraca */
	const topi = Math.max(0, tz + 2.5 * slo) * (.016 + .014 * slo + .020 * w_.pr * (1 - zim)); P.grub = clamp(P.grub + dt * (pada - topi), 0, 120); P.snieg = biel(P.grub); P.ubyt = clamp(P.ubyt + dt * (topi / 12 - (tz < 0 ? .004 : 0) - pada * .3));
	/* zaspy: zamieć przenosi śnieg z równiny za przeszkody; pełne po ok. dwóch minutach, topnieją najdłużej, bo jest w nich najwięcej śniegu */
	{ const r = P.zam > .03 ? dt * P.zam / 110 * (1 - P.zasp * .55) : 0; if (r > 0) { P.zasp = Math.min(1, P.zasp + r); P.ztop = Math.max(0, P.ztop - r * 1.2); if (P.grub > 8) P.grub -= r * 9; } if (P.zasp > 0) { P.ztop += dt * topi * .0052; if (P.ztop > P.zasp * 1.05) P.zasp = P.ztop = 0; } }
	/* woda z roztopów: ile centymetrów śniegu ubyło z równiny; najpierw moczy ziemię, potem stoi w kałużach */
	const lezy = grubosc(P.day), z_ = P.lezy === null ? 0 : clamp(P.lezy - lezy, 0, 3); P.lezy = lezy; P.topi += ((dt > 0 ? z_ / dt : 0) - P.topi) * (1 - Math.exp(-dt / 2)); 
	/* schnięcie zależy od temperatury, słońca, wiatru i wilgoci; na mrozie prawie ustaje, bo woda zamarza */
	const susz = Tz < 0 ? .06 : (.35 + Tz / 14) * (.45 + .8 * slo + .22 * Math.min(w_.wi, 3)) * (1 - .55 * w_.ov); P.mokro = clamp(P.mokro + z_ * .42 + dt * (w_.pr * (1 - zim) * .065 - .0105 * susz));
	const pd = w_.pr * (1 - zim); /* najpierw ziemia nasiąka, dopiero potem woda stoi; ubywa jej wolniej, niż schnie ziemia */ P.woda = clamp(P.woda + (z_ * .11 + dt * pd * .026) * ss(.55, .95, P.mokro) - (pd > .1 || Tz < 0 ? 0 : dt * .0036 * susz)); P.sucho += ((w_.pr > .12 ? 0 : 1) - P.sucho) * (1 - Math.exp(-dt / 3)); P.zacieki = clamp(P.zacieki + dt * (pd * .06 - .0055)); P.piasek = clamp(P.piasek + dt * (pd * .09 + w.gd * .05 - .0022 * w.wi ** 2 - (P.stan === 'piasek' ? .08 : 0))); P.grad = clamp(P.grad + dt * (w.gd * w.ov * .045 - .0015 - Math.max(0, Tz) * .00035));
	P.droga = (P.droga + dt * wiatr() * .8) % 4320;
	const v = dt * (38 + 60 * (S.doba ? Math.min(3, 600 / S.doba) : 0)) * w.wi; P.wv[0] += W2[0] * v; P.wv[1] += W2[1] * v; }

export function niebo(h) { const { sun, moon, f, t } = NB.pozycje(P.day, h), ec = NB.zacmienie(sun, moon), cz = NB.cienZiemi(sun, moon); P.slonce = ec; P.cien = cz;
	const ks = sun[2] < -.02, noc = ss(-.03, -.13, sun[2]), jas = Math.pow((1 - Math.cos(f * TAU)) / 2, 1.6) * noc * ss(-.02, .12, moon[2]) * cz; const key = ks ? moon : sun, m = .0085 * jas;
	K.uSun.value.set(...sun); K.uKs.value.set(...key); K.uMd.value.set(...moon); const e = Math.max(ec, .0006), nieb = Math.max(ec ** 1.15, .0011); K.uEc.value = nieb; ks ? K.uKc.value.set(m * .82, m * .93, m * 1.12) : K.uKc.value.set(e, e, e); ks && m > 1e-6 ? K.uMo.value.set(m * .82, m * .93, m * 1.12) : K.uMo.value.set(0, 0, 0);
	K.uNb.value = Math.max(ss(-.02, -.17, sun[2]), .85 * ss(.012, .002, nieb));
	const c = Math.cos(t), s = Math.sin(t), p = [0, Math.cos(LA), Math.sin(LA)], q = [0, -Math.sin(LA), Math.cos(LA)]; // obrót nieba wokół bieguna; t = czas gwiazdowy
	K.uGw.value.set(-s, c * q[1], c * q[2], c, s * q[1], s * q[2], 0, p[1], p[2]); return { sun, moon, key, ks, f, jas }; }

const LINIA = [[10, -1200], [105, 0], [196, 850], [284, 420]], SWIEZY = [[10, .50], [62, .34], [98, 0], [320, 0], [350, .42]]; /* linia śniegu względem 1538 m i świeży śnieg w ciągu roku */
/* zimą na równinie leży trochę śniegu także bez śnieżycy */ const grubosc = (d) => Math.max(P.grub, sez(d, SWIEZY) * 24 * (1 - P.ubyt));
/* przeskok do innej daty: śnieg z poprzedniej nie zostaje, chyba że nowe miejsce ma śnieżną pogodę */
export function skok() { P.ubyt = 0; if (!STANY[P.stan].sn) { P.grub = P.snieg = P.zasp = P.ztop = 0; } }
/* wpisanie stanu do jednorodnych */
export function wpisz(S, cam) { const w = P.we = WI.cyklon(P.w, cam), d = P.day; const noc = K.uSun.value.z; let py = w.py, cz = 1; if (py > .01) { const s = kC(cam); cz = ss(-2000, 5000, P.fr[0] - s) * ss(-6000, 3000, s - P.fr[1]); }
	const wz = P.wymus || {}; { const kl = w.cx < .02 ? 0 : w.cx; let a = 1e9, b = -1e9, c = kl; if (kl) { a = w.zb; b = w.zt; } for (const q in PIETRA) if (w[q] > .01) { a = Math.min(a, PIETRA[q][0]); b = Math.max(b, PIETRA[q][1]); c = Math.max(c, w[q] * { ac: .45, sc: .75, so: .2, ko: .3, wz: .4 }[q]); } if (b < 0) { a = w.zb; b = w.zt; } K.uCh.value.set(c, w.cy, a, b); K.uCq.value.set(w.zb, w.zt, kl, w.wz > .01 ? w.wz : 0); K.uCg.value.set(...['ac', 'sc', 'so', 'ko'].map((q) => w[q] > .01 ? w[q] : 0)); K.uCb.value.set(P.cb[0], P.cb[1], 0, 0); } K.uWd.value.set(P.wv[0] - K.uWv.value.x, P.wv[1] - K.uWv.value.y); K.uWv.value.set(...P.wv); K.uCi.value = w.ci; K.uOv.value = clamp(lerp(w.ov, w.ov * cz, py)); K.uOd.value = w.od; const mg = w.mg < 2e-5 ? 0 : w.mg; K.uMg.value.set(mg, w.mt, 0, py); K.uFr.value.set(W2[0], W2[1], P.fr[0], P.fr[1]); K.uWi.value = w.wi;
	const b = w.hz * lerp(1, cz, py), kol = [lerp(.93, .86, py), lerp(.96, .55, py), lerp(1, .29, py)]; K.uHz.value.set(...kol, b < 1e-7 ? 0 : b); K.uHh.value = w.hh;
	P.temp = temp(S.hour, cam[2]); const zi = clamp((1.4 - P.temp) / 1.2), pod = ss(w.zb + 500, w.zb - 100, cam[2]) * w.pr * ss(.6, .95, w.ov); P.deszcz = pod * (1 - zi); P.plat = pod * zi; K.uOp.value.set(P.deszcz, P.plat); P.gradP = ss(w.zb + 500, w.zb - 100, cam[2]) * w.gd * ss(.6, .92, w.ov); K.uZi.value.set(temp(S.hour, 780), P.szron, P.szklo, P.kaluze); K.uZm.value.set(srednia(), P.sople); K.uSl.value.set(P.sucho, P.grad, P.zacieki, P.piasek); { const s = Math.abs(K.uKs.value.z); K.uGr.value.set(chmuryWidac() && s > .012 ? ss(.012, .06, s) * (1 - .75 * ss(1.0, 1.12, w.cx)) : 0, lerp(1 / 36000, 1 / 14000, clamp(w.hz * 14000 + w.mg * 90)), P.gradP, 0); { const pu = .5 + .5 * Math.sin(S.tm * .021) * Math.sin(S.tm * .0083 + 1); K.uZo.value.set(w.zo * K.uNb.value * lerp(.45, 1.25, pu) * (1 - .97 * w.ov), lerp(.35, 1.2, pu)); } K.uHl.value = clamp(w.ha + .40 * w.ci * (1 - w.ov) * ss(3, -9, temp(S.hour, 780))); } K.uOt.value.set(.10 * w.wi, .16 * w.wi);
	/* zamieć: suchy śnieg rusza z ziemi przy wietrze ok. 6 m/s, a przy 15 m/s jest już gęsto; siła 1 to widzialność ok. 250 m na wysokości oczu */
	{ const le = Math.max(clamp(Math.max(P.snieg * 1.02, sez(d, SWIEZY) * (1 - P.ubyt ** 2.2)) * 2.4), ss(1500, 1900, cam[2] - sez(d, LINIA))); P.zam = le * ss(5.5, 15, wiatr()) * zi * (w.pr > .1 && !w.sn ? 0 : 1); if (P.zam < .012) P.zam = 0; const m = (a) => mod(a, 4320); K.uNa.value.set(P.zam, 0, wiatr(), 0); K.uNs.value.set(m(cam[0] * W2[0] + cam[1] * W2[1] - P.droga), m(cam[1] * W2[0] - cam[0] * W2[1])); }
	K.uTe.value = clamp(w.pr * 1.6) * ss(.92, .45, w.ov) * (1 - zi); K.uMk.value = P.mokro; K.uKl.value = P.woda; K.uEj.value = 1 - .85 * w.ov * Math.max(0, .85 - w.od); K.uSn.value = sez(d, LINIA); K.uSw.value = Math.max(P.snieg * 1.02, sez(d, SWIEZY) * (1 - P.ubyt ** 2.2)); K.uSg.value = grubosc(d) / 100; K.uZs.value.set(P.zasp, P.ztop); K.uLo.value = sez(d, [[10, 1], [55, .9], [92, 0], [318, 0], [358, .95]]); K.uPn.value = sez(d, [[20, .9], [105, 1], [165, .02], [260, 0], [310, .4]]); K.uPt.value = sez(d, [[10, .4], [80, .8], [120, 1.15], [196, .35], [284, .6]]); }
export const wiatr = () => P.stan === 'cyklon' && P.we && P.we.r ? WI.wiatrKmh(P.we.r) / 3.6 : 4 * P.w.wi ** 1.6; /* m/s */
/* zestawienie do okienka informacji */
const FAZY = ['nów', 'przybywający sierp', 'pierwsza kwadra', 'przed pełnią', 'pełnia', 'po pełni', 'ostatnia kwadra', 'ubywający sierp'];
export function info(h) { const de = -23.44 * RAD * Math.cos(TAU * (P.day + 10) / ROK), c = (Math.sin(-.83 * RAD) - Math.sin(LA) * Math.sin(de)) / (Math.cos(LA) * Math.cos(de)), H = Math.acos(clamp(c, -1, 1)) / RAD / 15, f = faza(Math.floor(P.day) + h / 24), g = (x) => { const m = Math.round(x * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
	return { data: data(P.day), pora: PORY[pora(P.day)][1].toLowerCase(), wschod: g(12 - H), zachod: g(12 + H), dzien: 2 * H, ksiezyc: FAZY[Math.round(f * 8) % 8], tarcza: Math.round((1 - Math.cos(f * TAU)) * 50), pogoda: STANY[P.stan].n.toLowerCase(), wiatr: wiatr(), linia: 1538 + K.uSn.value, snieg: K.uSw.value, grub: grubosc(P.day), lod: K.uLo.value, tj: temp(h, 780), halo: K.uHl.value > .3, zacm: P.slonce < .995 && K.uSun.value.z > 0 ? (P.slonce < .0005 ? 'całkowite zaćmienie Słońca' : `zaćmienie Słońca, widać ${Math.round(P.slonce * 100)}% tarczy`) : P.cien < .9 && K.uMd.value.z > 0 ? (P.cien < .05 ? 'Księżyc w cieniu Ziemi' : 'zaćmienie Księżyca') : '', grunt: grunt(h) }; }
function grunt(h) { const T = temp(h, 780), o = []; if (P.zam > .1) { const w = 3.9 / (.0118 * P.zam); o.push(w > 1000 ? `wiatr niesie śnieg, widać na ${String(Math.round(w / 100) / 10).replace('.', ',')} km` : `wiatr niesie śnieg, widać na ${Math.round(w / 10) * 10} m`); } if (P.grad > .08) o.push('leży grad'); if (T < -1.5 && P.mokro > .06) { /* woda w ziemi zamarzła */ } else if (P.mokro > .55) o.push('mokro'); else if (P.mokro > .06) o.push(P.sucho > .5 ? 'schnie' : 'wilgotno'); if (P.topi > .02) o.push('śnieg topnieje'); if (P.zasp > .25 && P.zam > .1) o.push('rosną zaspy'); else if (P.zasp > .25 && P.zasp - P.ztop > .1) o.push('leżą zaspy'); if (P.woda > .12 && P.kaluze < .08) o.push('stoją kałuże'); if (P.kaluze > .75) o.push('kałuże zamarznięte'); else if (P.kaluze > .08) o.push(T < 0 ? 'kałuże zamarzają' : 'lód na kałużach'); if (T < .5 && P.szron > .25) o.push('szron'); if (P.sople > .15) o.push(`sople do ${Math.round(P.sople * 185)} cm`); return o.length ? o.join(', ') : 'sucho'; }
export const chmuryWidac = () => K.uCh.value.x > .01 || K.uMg.value.x > 0 || K.uWn.value.x > 0 || K.uZo.value.x > .002;
