/* ============================================================
   WIRY: wiry pyłowe, trąba powietrzna, tornado i cyklon — ruch, życie i wpisanie do shaderów
   Rozmiary i prędkości w metrach i sekundach; obrót przeciwny do ruchu wskazówek zegara (półkula północna)
   ============================================================ */
import * as K from './dane.js';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, los = (a, b) => a + (b - a) * Math.random();
export const NAZWY = { 1: 'Wir pyłowy', 2: 'Trąba powietrzna', 3: 'Tornado' };
export const L = [null, null, null], CY = { x: 0, y: 0, kat: 0, sila: 0, vx: 0, vy: 0, stoi: false };
const RODZ = {
	/* promień u dołu, u góry, wysokość, prędkość wiatru, przesuwania, czas życia */
	1: () => ({ r0: los(3.5, 8), r1: 0, H: los(180, 520), v: los(9, 16), u: los(2, 5), T: los(70, 150), wg: los(4, 12) }),
	2: () => ({ r0: los(14, 24), r1: los(60, 85), H: 0, v: los(38, 55), u: los(6, 9), T: 260, wg: los(60, 110) }),
	3: () => ({ r0: los(120, 170), r1: los(330, 430), H: 0, v: los(75, 95), u: los(11, 15), T: 420, wg: los(40, 90) }) };
/* nowy wir w miejscu (x, y), idzie w kierunku kier */
export function dodaj(i, rodz, x, y, kier, wys) { const q = RODZ[rodz](); if (rodz === 1) { q.r1 = q.r0 * 1.65; q.dir = Math.random() < .5 ? 1 : -1; } else { q.H = wys; q.dir = 1; } L[i] = { ...q, rodz, x, y, kier, t: 0, kat: Math.random() * TAU, z: los(0, 9), g: null, woda: 0, sk: los(0, TAU), sila: 0 }; return L[i]; }
export const czysc = (szybko) => { for (let i = 0; i < 3; i++) if (L[i]) { if (szybko) L[i] = null; else L[i].t = Math.max(L[i].t, L[i].T - 12); } };
/* wiry dla stanu pogody; miejsce przed kamerą, jeśli nie podano */
export function rozstaw(stan, cam, yaw, hAt, zb) { const p = (d, b) => [cam[0] + Math.sin(yaw + b) * d, cam[1] + Math.cos(yaw + b) * d]; czysc(true);
	if (stan === 'wiry') for (let i = 0; i < 3; i++) { const [x, y] = p([210, 420, 760][i], [-.12, .30, -.42][i]); dodaj(i, 1, x, y, los(0, TAU)); }
	if (stan === 'traba') { const [x, y] = p(1500, -.30); dodaj(0, 2, x, y, yaw + 1.35, zb - hAt(x, y)); }
	if (stan === 'tornado') { const [x, y] = p(3300, -.34); dodaj(0, 3, x, y, yaw + 1.9, zb - hAt(x, y)); } }
export function rozstawCyklon(x, y, stoi) { CY.x = x; CY.y = y; CY.stoi = !!stoi; CY.vx = 260; CY.vy = 90; }

export function krok(dt, stan, cam, yaw, hAt, WLV, zb) { /* zb: prawdziwy spód chmury, z obniżeniem */
	for (let i = 0; i < 3; i++) { const q = L[i]; if (!q) { if (stan === 'wiry' && Math.random() < dt * .12) { const a = yaw + los(-.7, .7), d = los(160, 900); dodaj(i, 1, cam[0] + Math.sin(a) * d, cam[1] + Math.cos(a) * d, los(0, TAU)); } continue; }
		q.t += dt; if (q.t > q.T) { L[i] = null; if (stan === 'tornado' && q.rodz === 3 || stan === 'traba' && q.rodz === 2) { const a = yaw + los(-.4, .4), d = q.rodz === 3 ? 3600 : 1600, x = cam[0] + Math.sin(a) * d, y = cam[1] + Math.cos(a) * d; dodaj(i, q.rodz, x, y, yaw + 1.6, zb - hAt(x, y)); } continue; }
		q.kier += dt * .05 * Math.sin(q.t * .11 + q.z); q.x += Math.sin(q.kier) * q.u * dt; q.y += Math.cos(q.kier) * q.u * dt; q.kat += q.dir * dt * q.v / (q.r0 * 1.4); if (q.rodz === 1 && Math.random() < dt * .15) q.kier += los(-.5, .5);
		const w = WLV(q.x, q.y), g = Math.max(hAt(q.x, q.y), w); q.g = q.g === null ? g : lerp(q.g, g, 1 - Math.exp(-dt * 1.5)); q.woda += ((w > hAt(q.x, q.y) ? 1 : 0) - q.woda) * (1 - Math.exp(-dt * .8)); if (q.rodz > 1) q.H = Math.max(300, zb - q.g);
		q.sila = ss(0, q.rodz === 1 ? 9 : 16, q.t) * ss(q.T, q.T - (q.rodz === 1 ? 14 : 30), q.t); }
	CY.sila = clamp(CY.sila + (stan === 'cyklon' ? dt / 5 : -dt / 4)); if (CY.sila > 0) { CY.kat += dt * .0105; if (!CY.stoi) { CY.x += CY.vx * dt; CY.y += CY.vy * dt; if (Math.hypot(CY.x - cam[0], CY.y - cam[1]) > 330000) { CY.x = cam[0] - 150000; CY.y = cam[1] - 52000; } } } }

export function wpisz(czas) { let n = 0; for (let i = 0; i < 3; i++) { const q = L[i], a = K['uWa' + i].value, b = K['uWb' + i].value, c = K['uWc' + i].value, e = K['uWe' + i].value; if (!q || q.sila <= 0 || q.g === null) { e.set(0, 0, 0, 1); continue; } n++; const kon = q.rodz === 1 ? 1 : lerp(.55, 1, ss(q.T, q.T - 70, q.t)), nach = q.H * (q.rodz === 1 ? .16 : q.rodz === 2 ? .24 : .10) * (1 + (1 - kon)), l = [-Math.sin(q.kier) * nach * .6 + Math.sin(q.sk) * nach * .5, -Math.cos(q.kier) * nach * .6 + Math.cos(q.sk) * nach * .5];
		a.set(q.x, q.y, q.g, q.H); b.set(q.r0 * kon * (q.rodz === 1 ? .6 + .4 * q.sila : 1), q.r1 * kon, q.rodz, q.z); c.set(l[0], l[1], q.wg * (2 - kon), czas); e.set(q.sila, q.kat, q.woda, q.rodz === 3 ? 1750 : Math.hypot(...l) * .62 + q.wg * 2.6 + (q.rodz === 1 ? q.r0 * 4 + 6 : q.r1 * 2.2 + 90)); }
	K.uWn.value.set(n, 0); K.uCy.value.set(CY.x, CY.y, CY.kat, CY.sila); return n; }

/* pogoda pod cyklonem zależy od odległości od środka: pasma, ściana oka, cisza w oku */
export function cyklon(w, cam) { const s = CY.sila; if (s < .01) return w; const r = Math.hypot(cam[0] - CY.x, cam[1] - CY.y) / 1000, oko = ss(21, 14.5, r), a = Math.atan2(cam[1] - CY.y, cam[0] - CY.x) - CY.kat + 2.55 * Math.log(Math.max(r, 5) / 20), pas = lerp(1, ss(.25, .8, .5 + .5 * Math.cos(2 * a)), ss(38, 120, r)) * (1 - ss(290, 390, r)), wys = 1 - ss(9000, 16500, cam[2]);
	const p = pas * (1 - oko), wiatr = oko > .5 ? .5 : 5.2 * Math.min(1, (24 / Math.max(r, 24)) ** .55); return { ...w, ov: lerp(w.ov, (.10 + .90 * p) * wys, s), od: lerp(w.od, lerp(.95, .42, p), s), pr: lerp(w.pr, p * wys, s), sn: 0, hz: lerp(w.hz, lerp(1 / 60000, 1 / 5200, p) * lerp(.15, 1, wys), s), wi: lerp(w.wi, lerp(.7, wiatr, wys), s), gr: w.gr * p, ci: 0, r, oko }; }
export const wiatrKmh = (r) => Math.round((r < 15 ? 20 + r * 3 : 235 * Math.min(1, (24 / Math.max(r, 24)) ** .55)) / 5) * 5;
/* najbliższy wir i jego odległość */
export function najblizszy(cam) { let m = null; for (const q of L) if (q && q.sila > .15) { const d = Math.hypot(q.x - cam[0], q.y - cam[1]); if (!m || d < m.d) m = { q, d }; } return m; }
