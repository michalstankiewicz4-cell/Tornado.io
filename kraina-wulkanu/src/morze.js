/* ============================================================
   MORZE: stan morza z wiatru, rozkołys, pływy
   Wysokość i okres fali wiatrowej: wzory JONSWAP dla rozbiegu 300 km, nie więcej niż fala w pełni rozwinięta (Pierson i Moskowitz)
   ============================================================ */
import * as K from './dane.js'; import * as NB from './niebo.js';
const G = 9.81, ROZBIEG = 3e5, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const POZIOM = 722;
/* stany do wyboru: wiatr nad wodą [m/s] i wysokość rozkołysu [m]; null = wiatr z pogody */
export const STANY = { wiatr: ['Morze: według pogody', null, 1.1], cisza: ['Cisza', .8, .22], lekka: ['Lekka fala', 6, .8], wzburzone: ['Morze wzburzone', 13, 1.6], sztorm: ['Sztorm', 25, 3], orkan: ['Orkan', 50, 7] };
export const falaWiatru = (U) => { U = Math.max(U, .3); const X = G * ROZBIEG / (U * U), Hf = .0016 * Math.sqrt(X) * U * U / G, Hp = .0246 * U * U, fp = 3.5 * G / U * X ** -.33; return [Math.min(Hf, Hp), Math.max(Math.min(1 / fp, .729 * U), .8)]; };
export const S = { stan: 'wiatr', U: 4, H: .4, T: 3, Hr: 1.1, Tr: 11, cyk: 0, poziom: 0, brzeg: 1.2, mokro: 0, czas: null };
const dobieg = () => clamp(.34 * Math.sqrt(S.brzeg) + .10 * S.brzeg, .12, 2.1);
/* skala Beauforta */
const BFT = [.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7]; export const beaufort = (U) => BFT.filter((v) => U >= v).length;
/* pływ z położenia Księżyca i Słońca (fala równowagowa, wzmocniona jak przy otwartym brzegu), opóźniony o 2 h */
export function plyw(dzien, h) { let d = dzien, g = h - 2; if (g < 0) { g += 24; d--; } const p = NB.pozycje(d, g); return 1.9 * (p.moon[2] ** 2 - .36) + .87 * (p.sun[2] ** 2 - .36); }
const cel = (U) => { const q = STANY[S.stan]; return [q[1] ?? U, q[2] + (q[1] === null ? .05 * Math.max(U - 6, 0) : 0)]; };
/* dt = 0 ustawia stan od razu */
export function krok(dt, U0, dzien, h, od_razu) {
	const [U, Hr] = cel(U0), k = od_razu ? 1 : 1 - Math.exp(-dt / 6), k2 = od_razu ? 1 : 1 - Math.exp(-dt / 11); S.U += (U - S.U) * k; const [H, T] = falaWiatru(S.U); S.H += (H - S.H) * k2; S.T += (T - S.T) * k2; S.Hr += (Hr - S.Hr) * k2; const Tr = 9.5 + 1.5 * Math.min(S.Hr, 3) ** .7; S.Tr += (Tr - S.Tr) * k2 * .5;
	S.poziom = plyw(dzien, h); S.brzeg = Math.min(Math.sqrt(S.H * S.H * .75 + S.Hr * S.Hr), 9); S.cyk = (S.cyk + dt / S.Tr) % 4096;
	/* wilgotny piasek po przypływie: granica opada wolniej niż woda, w słońcu szybciej [m na godzinę] */
	const t = dzien * 24 + h, tempo = .10 + .22 * Math.max(0, K.uSun.value.z); if (od_razu || S.czas === null || t < S.czas || t - S.czas > 6) { S.mokro = -9; for (let k = 0; k <= 6; k += .25) S.mokro = Math.max(S.mokro, plyw(h < k ? dzien - 1 : dzien, h < k ? h - k + 24 : h - k) + dobieg() * 1.1 - tempo * k); } else S.mokro = Math.max(S.mokro - (t - S.czas) * tempo, S.poziom + dobieg() * 1.1); S.czas = t; }
export const Hs = () => Math.hypot(S.H, S.Hr);
export function wpisz() {
	const a = K.WIND + .44, b = Math.PI / 2 - .30; /* fala wiatrowa skręca ku dłuższemu rozbiegowi, rozkołys idzie z południa */ K.uMg0.value.set(Math.max(S.H, .02), S.T, Math.cos(a), Math.sin(a)); K.uMg1.value.set(Math.max(S.Hr, .02), S.Tr, Math.cos(b), Math.sin(b));
	K.uMz.value.set(POZIOM + S.poziom, POZIOM, dobieg(), S.brzeg); K.uMw.value.set((95 - 55 * clamp(K.uSun.value.z * 1.3)) / (1 + .03 * S.U), POZIOM + S.mokro, 0, 0); K.uMs.value.set(S.cyk, S.Tr, Hs(), S.U);
	K.uMk0.value.set(1.2, .735 + .0036 * S.U, .74 + .0046 * S.U, ss(15, 38, S.U)); }
