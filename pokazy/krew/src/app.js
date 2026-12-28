import { obraz } from './obraz.js';
import { R, L, pred } from './ruch.js';
import { t, JEZ, zmien } from './jezyk.js';
const $ = (i) => document.getElementById(i), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const KJ = 'tornado.pokazy.krew.jakosc'; let jz = 'auto'; try { const q = localStorage.getItem(KJ); if (['auto', 'high', 'low'].includes(q)) jz = q; } catch {}

/* rytm serca: 70 uderzeń na minutę w prawdziwym tempie. Fala: szybki wzrost, spadek i mała druga fala po zamknięciu zastawki */
const UD = 70, fala = (f) => .50 + 1.45 * Math.exp(-(((f - .17) / (f < .17 ? .06 : .13)) ** 2)) + .34 * Math.exp(-(((f - .50) / .085) ** 2)); let sr = 0; for (let i = 0; i < 400; i++) sr += fala(i / 400) / 400;
const S = { widok: 'prad', rytm: true, podpisy: true, pauza: false, wol: 40, ty: 0, pi: 0, zo: 1, cel: { ty: 0, pi: 0, zo: 1 }, s: 40, sx: 0, tz: 0, f: 0, st: null, przej: 1, od: null };
let G, W, czeka = false, dlug = 0, kl = 0, sk = 1, sr_ = 16;
const BC = [9 / 70, 5 / 41, 7 / 83, 4 / 47], faz = () => [S.s / 70 % TAU, S.s / 41 % TAU, S.s / 83 % TAU, S.s / 47 % TAU];
const gie = (x, f) => [9 * Math.sin(x / 70 + f[0]) + 5 * Math.sin(x / 41 + f[1]), 7 * Math.sin(x / 83 + f[2]) + 4 * Math.sin(x / 47 + f[3])], gid = (x, f) => [BC[0] * Math.cos(x / 70 + f[0]) + BC[1] * Math.cos(x / 41 + f[1]), BC[2] * Math.cos(x / 83 + f[2]) + BC[3] * Math.cos(x / 47 + f[3])];

/* poza kamery w układzie naczynia: miejsce (dx od osi odniesienia, y, z), kierunek, kąt widzenia, ostrość */
const NE = () => { const b = S.st.b; return { x: b[0], y: b[1], z: b[2], r: b[3], f: Math.atan2(b[2], b[1]) }; };
function poza() {
  const kat = (yaw, pit, up) => { const cp = Math.cos(pit); return up(cp * Math.cos(yaw), cp * Math.sin(yaw), Math.sin(pit)); };
  if (S.widok === 'prad') { const d = kat(.36 + S.ty, -.12 + S.pi, (a, b, c) => [a, c, b]); return { p: [0, 4, -11], d, fov: 70 / S.zo, ostro: 17, ap: .045, kl: 0, sw: 0 }; }
  if (S.widok === 'sciana') { const n = NE(), dl = 23 / S.zo, a = 2.62 + S.ty, e = clamp(.30 + S.pi, .04, 1.25), r = [Math.cos(n.f), Math.sin(n.f)], u = [-r[1], r[0]], cx = Math.cos(a) * Math.cos(e) * dl, cu = Math.sin(a) * Math.cos(e) * dl, cr = Math.sin(e) * dl; let y = n.y - r[0] * cr + u[0] * cu, z = n.z - r[1] * cr + u[1] * cu; const m = Math.hypot(y, z), g = R - 3.4; if (m > g) { y *= g / m; z *= g / m; } const c = [n.y - r[0] * .5, n.z - r[1] * .5], d = norm([-cx, c[0] - y, c[1] - z]); return { p: [cx, y, z], d, fov: 50, ostro: Math.max(6, Math.hypot(cx, c[0] - y, c[1] - z) - n.r * .75), ap: .050, kl: 0, sw: 1.1, przy: n.x }; }
  const dl = 74 / S.zo, a = -1.22 + S.ty, e = clamp(.16 + S.pi, -.6, .8), p = [Math.cos(a) * Math.cos(e) * dl, Math.sin(e) * dl, -Math.sin(a) * Math.cos(e) * dl]; return { p, d: norm(p.map((v) => -v)), fov: 46, ostro: dl - 9, ap: .030, kl: 1.02, sw: 0 };
}
function kadr() {
  let q = poza(); if (S.widok === 'sciana') { let d = q.przy - S.s % L; d -= L * Math.round(d / L); S.s += d; }   /* kamera jedzie z neutrofilem */
  if (S.przej < 1 && S.od) { const k = S.przej * S.przej * (3 - 2 * S.przej), o = S.od; q = { ...q, p: q.p.map((v, i) => mix(o.p[i], v, k)), d: norm(q.d.map((v, i) => mix(o.d[i], v, k))), fov: mix(o.fov, q.fov, k), ostro: mix(o.ostro, q.ostro, k), ap: mix(o.ap, q.ap, k), sw: mix(o.sw, q.sw, k) }; }
  S.q = q; const f = faz(), g = gie(q.p[0], f), b = gid(q.p[0], f), c = [q.p[0], q.p[1] * S.pu + g[0], q.p[2] * S.pu + g[1]], d = norm([q.d[0], q.d[1] + b[0] * q.d[0], q.d[2] + b[1] * q.d[0]]);
  const r = norm(cross(d, [0, 1, 0])), u = cross(r, d), h = Math.tan(q.fov * Math.PI / 360) * Math.max(1, .80 / (innerWidth / innerHeight)), w = h * innerWidth / innerHeight, n = S.widok === 'bok' ? 4 : .6, fa = 420;
  const V = [r[0], u[0], -d[0], 0, r[1], u[1], -d[1], 0, r[2], u[2], -d[2], 0, 0, 0, 0, 1], P = [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -(fa + n) / (fa - n), -1, 0, 0, -2 * fa * n / (fa - n), 0], vp = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) vp[j * 4 + i] += P[k * 4 + i] * V[j * 4 + k];
  const ka = 1.475, sx = ((S.s % L) + L) % L;
  return { vp, c, f, t: S.tz, pu: S.pu, L, sx, sw_: S.s % 9728, dx: S.s % 1.5, bok: q.kl > 0 ? 1 : 0, ciecie: q.kl > 0 ? 7.5 : 0, kl: q.kl > 0 ? [Math.cos(ka), Math.sin(ka), ka, q.kl] : [0, 0, 0, 0], k3: [...r, ...u, ...d.map((v) => -v)], tan: [w, h], sw: norm([.22, .84, .48].map((v, i) => v - q.sw * q.d[i])), ostro: q.ostro, ap: q.ap, jas: q.kl > 0 ? 1.12 : 1.06, bl: jz === 'low' ? .55 : 1, sx2: Math.hypot(1, 1 / w), sy2: Math.hypot(1, 1 / h), gie: (x) => gie(x, f), h };
}

/* podpisy: po jednej komórce każdego rodzaju, najlepiej widocznej; zostaje, dopóki jest w kadrze */
const POD = ['cz', 'bi', 'pl'].map((k) => { const e = document.createElement('div'); e.className = 'lab'; e.innerHTML = '<i></i><span><b></b><em></em></span>'; $('podp').append(e); return { k, e, i: -1, wiek: 0, on: 0 }; });
function podpisy(K, dt) {
  const st = S.st, bi = innerWidth, he = innerHeight, rzut = (x, y, z) => { let d = x - K.sx; d -= L * Math.round(d / L); const g = K.gie(d), X = d - K.c[0], Y = y * K.pu + g[0] - K.c[1], Z = z * K.pu + g[1] - K.c[2], v = K.vp, w = v[3] * X + v[7] * Y + v[11] * Z; return { w, a: (v[0] * X + v[4] * Y + v[8] * Z) / w, b: (v[1] * X + v[5] * Y + v[9] * Z) / w, X, Y, Z }; };
  const DAN = { cz: [st.q, 18, 3.6], bi: [st.b, 9, 6.5], pl: [st.p, 6, 1.4] }; let cie = null; const zas = (p, m, ja) => { if (!cie) { cie = []; for (let i = 0; i < st.q.length; i += 18) { if (K.ciecie && st.q[i + 1] * K.kl[0] + st.q[i + 2] * K.kl[1] > K.ciecie) continue; const q = rzut(st.q[i], st.q[i + 1], st.q[i + 2]); if (q.w > 1 && q.w < 90) cie.push([q.X, q.Y, q.Z, i, q.w]); } } const l = Math.hypot(p.X, p.Y, p.Z), d = [p.X / l, p.Y / l, p.Z / l]; let n = 0; for (const c of cie) { if (c[3] === ja) continue; const s = c[0] * d[0] + c[1] * d[1] + c[2] * d[2]; if (s < 1 || s > l - m) continue; if ((c[0] - d[0] * s) ** 2 + (c[1] - d[1] * s) ** 2 + (c[2] - d[2] * s) ** 2 < 9) n++; } return n; };
  const zaj = []; for (const o of POD) {
    const [A, k, r0] = DAN[o.k]; o.wiek += dt; const oc = (i) => { if (K.ciecie && o.k === 'cz' && A[i + 1] * K.kl[0] + A[i + 2] * K.kl[1] > K.ciecie) return null; const p = rzut(A[i], A[i + 1], A[i + 2]); if (p.w < 5 || p.w > (o.k === 'bi' ? 95 : o.k === 'pl' ? (S.widok === 'bok' ? 75 : 30) : (S.widok === 'bok' ? 74 : 30)) || Math.abs(p.a) > .82 || p.b > .62 || p.b < -.55) return null; return p; };
    let p = o.i >= 0 && o.i < A.length ? oc(o.i) : null; if (p && o.wiek > 1.2) { o.wiek = 0; if (zas(p, r0 + 1, o.k === 'cz' ? o.i : -1) > (o.k === 'bi' ? 3 : 0)) p = null; } if (!p && (o.on <= 0 || o.i < 0)) { let best = null, bw = 1e9; const cx = o.k === 'cz' ? -.30 : o.k === 'pl' ? .32 : .1; for (let i = 0; i < A.length; i += k) { const q = oc(i); if (!q) continue; let w = Math.abs(q.w - S.q.ostro) * (o.k === 'cz' ? .10 : .05) + Math.abs(q.a - cx) + Math.abs(q.b) * .7; for (const z of zaj) if (Math.abs(z[0] - q.a) < .34 && Math.abs(z[1] - q.b) < .26) w += 3; if (w < bw) { const c = o.k === 'cz' ? i : -1; if (w > 2.9 || zas(q, r0 + 1, c) > (o.k === 'bi' ? 3 : 0)) continue; bw = w; best = [i, q]; } } if (best) { o.i = best[0]; p = best[1]; o.wiek = 0; } else o.i = -1; }
    o.on = clamp(o.on + (p && S.podpisy && S.przej >= 1 ? dt * 3 : -dt * 4), 0, 1); o.e.style.opacity = o.on; if (p) { zaj.push([p.a, p.b]); const r = o.k === 'bi' ? A[o.i + 3] : r0, pr = clamp(r / p.w / K.h * he / 2, 9, 260), x = (p.a * .5 + .5) * bi, y = (.5 - p.b * .5) * he; o.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; o.e.style.setProperty('--r', (pr * 2.1).toFixed(0) + 'px'); const ws = (o.sz ||= o.e.lastChild.offsetWidth) + 22, pr_ = x + pr + ws < bi, le = x - pr - ws > 0, l = le && (p.a > .25 || !pr_ || (p.a < 0 && o.k !== 'bi')); o.e.classList.toggle('l', l); o.e.classList.toggle('d', !l && !pr_); o.e.style.setProperty('--d', Math.min(pr * 1.05 + 8, $('ui').offsetTop - y - o.e.lastChild.offsetHeight - 10 - (o.k === 'cz' ? 0 : 74)).toFixed(0) + 'px'); const n = o.k === 'bi' ? (A[o.i + 4] > .5 ? 'l' : 'n') : o.k; if (o.n !== n) { o.n = n; o.e.querySelector('b').textContent = t(n === 'l' ? 'n' : n); o.e.querySelector('em').textContent = t(n + '_'); o.sz = 0; } }
  }
}

let hud = 0; function pasek(K, dt) {
  hud -= dt; if (hud > 0) return; hud = .25; const px = innerHeight / 2 / K.h / K.ostro, um = [1, 2, 5, 10, 20, 50].find((v) => v * px > (innerWidth < 641 ? 34 : 56)) || 50; $('sb').style.width = (um * px).toFixed(0) + 'px'; $('sbt').textContent = um + ' µm'; const pw = px * 264.6, l = pw > 1e4 ? Math.round(pw / 1e3) * 1e3 : Math.round(pw / 100) * 100; $('pow').textContent = t('pow', l.toLocaleString(JEZ === 'pl' ? 'pl-PL' : 'en-US', { useGrouping: 'always' })); $('wol').textContent = t('wolniej', S.wol);
}

function krokCzasu(dt) {
  S.tz += dt; S.f = (S.f + dt * UD / 60) % 1; const v = S.rytm ? fala(S.f) / sr : 1; S.pu = S.rytm ? 1 + .018 * (fala((S.f + .93) % 1) / sr - 1) : 1; $('ser').style.transform = `scale(${S.rytm ? (1 + .20 * Math.max(0, v - .8)).toFixed(3) : 1})`; return S.pauza ? 0 : dt / S.wol * v;
}
const kam = () => { const q = S.q; if (!q || S.widok === 'bok') return { on: 0 }; const x = (((S.s + q.p[0]) % L) + L) % L, w = S.widok === 'prad' ? [15, 4.2, 8.5] : [Math.max(3, q.ostro - 1), 3.6, 6.2]; return { on: 1, x, y: q.p[1], z: q.p[2], r: w[1], r2: w[2], dx: q.d[0] * w[0], dy: q.d[1] * w[0], dz: q.d[2] * w[0] }; };
function przyjmij(s, t0) { s.nowe = true; S.st = s; if (S.widok === 'prad') S.s += pred(Math.hypot(4, 11)) * (t0 || 0); czeka = false; }

addEventListener('resize', () => POD.forEach((o) => { o.sz = 0; }));
let ost = 0, wyst = 0; function klatka(tt) {
  if (!window.__reczne) requestAnimationFrame(klatka); const dt = Math.min((tt - ost) / 1000 || .016, .1); ost = tt; if (!S.st || document.hidden) return; rysujKlatke(dt); const ms = dt * 1000; sr_ += (ms - sr_) * .06; kl++;
  if (jz === 'auto' && kl > 50 && kl % 25 === 0) { if (sr_ > 24 && sk > .45) { sk *= .86; kl = 1; } else if (sr_ < 13 && sk < 1) { sk = Math.min(1, sk * 1.08); kl = 1; } }
}
function rysujKlatke(dt) {
  const k = 1 - Math.exp(-dt * 9); for (const a of ['ty', 'pi', 'zo']) S[a] += (S.cel[a] - S[a]) * k; if (S.przej < 1) S.przej = Math.min(1, S.przej + dt / 1.6); dlug += krokCzasu(dt);
  const dpr = Math.min(devicePixelRatio || 1, jz === 'high' ? 2 : jz === 'low' ? .8 : 1.5) * (jz === 'auto' ? sk : 1); G.rozmiar(Math.max(2, Math.round(innerWidth * dpr)), Math.max(2, Math.round(innerHeight * dpr)));
  const K = kadr(); G.rysuj(K, S.st); podpisy(K, dt); pasek(K, dt); if (!czeka) { czeka = true; const t0 = Math.min(dlug, .0016); dlug = 0; W.dalej(t0, kam()); }
}

function guziki() {
  document.documentElement.lang = JEZ; document.title = t('tyt'); $('tyt').textContent = t('tyt'); $('opis').textContent = t('opis'); $('wid').setAttribute('aria-label', t('widok'));
  for (const w of ['prad', 'sciana', 'bok']) { const b = document.createElement('button'); b.textContent = t(w); b.dataset.w = w; b.onclick = () => widok(w); $('wid').append(b); }
  const prz = (id, k, naz) => { const b = $(id); if (naz) b.querySelector('span').textContent = t(naz); b.setAttribute('aria-pressed', S[k]); b.onclick = () => { S[k] = !S[k]; b.setAttribute('aria-pressed', S[k]); }; }; prz('ryt', 'rytm', 'rytm'); prz('pod', 'podpisy', 'podpisy'); prz('pau', 'pauza', 'pauza'); $('ryt').title = t('ud', UD);
  const te = $('tem'); te.setAttribute('aria-label', t('tempo')); for (const v of [15, 40, 120]) te.append(new Option(t('wolniej', v), v)); te.value = 40; te.onchange = () => { S.wol = +te.value; hud = 0; };
  const ja = $('jak'); ja.setAttribute('aria-label', t('jak')); for (const [v, n] of [['auto', 'auto'], ['high', 'wys'], ['low', 'nis']]) ja.append(new Option(t('jak') + ': ' + t(n), v)); ja.value = jz; ja.onchange = () => { jz = ja.value; sk = 1; kl = 0; try { localStorage.setItem(KJ, jz); } catch {} };
  const j = $('jez'); j.textContent = JEZ === 'pl' ? 'EN' : 'PL'; j.setAttribute('aria-label', JEZ === 'pl' ? 'English' : 'Polski'); j.onclick = () => zmien(JEZ === 'pl' ? 'en' : 'pl'); $('hin').textContent = t('przec'); setTimeout(() => $('hin').classList.add('koniec'), 7000);
  const c = $('c'), P = new Map(); let roz = 0; c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); roz = 0; $('hin').classList.add('koniec'); }; const pu = (e) => { P.delete(e.pointerId); roz = 0; }; c.onpointerup = pu; c.onpointercancel = pu;
  const zoom = (k) => { S.cel.zo = clamp(S.cel.zo * k, S.widok === 'prad' ? .75 : .62, S.widok === 'prad' ? 3 : 2.4); }; c.onpointermove = (e) => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (roz) zoom(d / roz); roz = d; return; } const s = 2.6 / innerHeight / Math.sqrt(S.cel.zo); if (S.widok === 'prad') { S.cel.ty -= dx * s * .8; S.cel.pi = clamp(S.cel.pi + dy * s * .8, -1.2, 1.4); } else { S.cel.ty += (S.widok === 'bok' ? -1 : -1) * dx * s; S.cel.pi = clamp(S.cel.pi + dy * s, -1.3, 1.1); if (S.widok === 'bok') S.cel.ty = clamp(S.cel.ty, -.95, 1.5); } };
  c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
  c.onkeydown = (e) => { const k = { ArrowLeft: ['ty', -.12], ArrowRight: ['ty', .12], ArrowUp: ['pi', .1], ArrowDown: ['pi', -.1] }[e.key]; if (k) { S.cel[k[0]] += k[1]; e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.12); else if (e.key === '-') zoom(1 / 1.12); else if (e.key === ' ') { $('pau').click(); e.preventDefault(); } }; oznacz();
}
const oznacz = () => document.querySelectorAll('#wid button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === S.widok));
function widok(w, od_razu) { if (w === S.widok && !od_razu) return; const n0 = S.s, o = S.q; S.widok = w; Object.assign(S.cel, { ty: 0, pi: 0, zo: 1 }); Object.assign(S, { ty: 0, pi: 0, zo: 1 }); S.przej = od_razu || !o || matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0; let dx = 0; if (w === 'sciana') { let d = NE().x - S.s % L; d -= L * Math.round(d / L); dx = d; S.s += d; } if (w === 'bok') { let d = NE().x + 16 - S.s % L; d -= L * Math.round(d / L); dx = d; S.s += d; } if (o) S.od = { ...o, p: [o.p[0] - dx, o.p[1], o.p[2]] }; for (const p of POD) p.i = -1; hud = 0; oznacz(); }

function watek() { return new Promise((ok, zle) => { const bez = async () => { const { ruch } = await import('./ruch.js'); const m = ruch(); przyjmij(m.stan(), 0); W = { dalej: (x, k) => { Object.assign(m.kam, k); if (x > 0) m.dalej(x); przyjmij(m.stan(), x); } }; ok(); }; let w; try { w = new Worker(new URL('./watek.js', import.meta.url), { type: 'module' }); } catch { bez().catch(zle); return; } let zyje = false; w.onerror = () => { if (!zyje) { w.terminate(); bez().catch(zle); } }; w.onmessage = (e) => { przyjmij(e.data.s, e.data.t); if (!zyje) { zyje = true; W = { dalej: (x, k) => w.postMessage({ t: x, k }) }; ok(); } }; }); }
(async () => {
  guziki(); $('lad').querySelector('p').textContent = t('lad'); S.pu = 1; try { G = obraz($('c')); } catch (e) { console.error(e); $('lad').classList.add('blad'); $('lad').querySelector('p').textContent = e.message === 'webgl2' ? t('brak') : t('blad') + e.message.slice(0, 300); return; }
  await watek(); kadr(); czeka = true; W.dalej(.03, kam()); while (czeka) await new Promise((r) => setTimeout(r, 5)); S.s = 40; $('lad').remove();   /* chwila ruchu, żeby krwinki zrobiły miejsce kamerze */
  window.__krew = { S, widok, rysujKlatke, G, kadr, get czeka() { return czeka; } }; if (!window.__reczne) requestAnimationFrame(klatka);
})().catch((e) => { console.error(e); const l = $('lad'); if (l) { l.classList.add('blad'); l.querySelector('p').textContent = t('blad') + e.message; } });
