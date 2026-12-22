/* Rakieta modelarska — lot (js/behaviors/rocket/flight.js; bez Three.js): bryły sztywne w 3D, siły liczone osobno dla
   głowicy, pasków korpusu i każdego statecznika, prowadnica, wiatr z turbulencją, spadochron na linkach, zderzenie z ziemią;
   wytrzymałość (ściskanie i zginanie korpusu, zginanie i klejenie stateczników, trzepotanie), ciepło i rozszerzalność.
   Opis, źródła i założenia: docs/labs/rocket.md.

   createFlight(design) → sim: { t, phase, bodies, chute, links, events, load, heat, max, step(dt), run(sek) }
   Bryła: { x środek masy, v, q [x,y,z,w] (oś rakiety = lokalne +y), L moment pędu, ids zbiór części, y0…y1 odcinek korpusu, rev } */
import { geometry, massOf, thrust, warm, T0, MATS } from './parts.js';
import { atmosphere, finCNa, dragParts, flutterSpeed } from './aero.js';

export const GRAV = 9.80665;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export function rot(q, v) { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; }
function rng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NS = 24, SOIL = 6000;   // stacji wzdłuż korpusu; sztywność murawy pod stopą rakiety (N/m)

export function createFlight(design, opts = {}) {
  const G = geometry(design), D = G.D, r = rng(D.seed * 7919 + 13), gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
  const Tg = D.temp + 273.15, pg = D.press * 100, F = G.fin, absorb = opts.absorb ?? 0.4, sunW = opts.sun ?? 500;
  const tilt = D.tilt * Math.PI / 180, rodDir = [-Math.sin(tilt), Math.cos(tilt), 0];   // prowadnica pochylona pod wiatr (wiatr wieje w +x)
  const q0 = [0, 0, Math.sin(tilt / 2), Math.cos(tilt / 2)], BASE = 0.12;
  const S = { G, D, t: 0, phase: 'pad', bodies: [], links: [], chute: null, events: [], fins: Array.from({ length: F.n }, (_, i) => ({ on: true, amp: 0, ph: r() * 6, load: 0 })), rodDir, base: BASE,
    burned: 0, thrust: 0, lit: false, tIgn: 0, ejected: false, noseOff: false, wind: [0, 0, 0], g: [0, 0, 0], rodV: 0, impact: 0, landed: false,
    load: { util: 0, where: '', axial: 0, moment: 0, st: new Float32Array(NS), defl: 0, dir: [1, 0, 0], fin: 0, flutter: 0, vf: 0, cord: 0 }, max: { h: 0, v: 0, a: 0, q: 0, util: 0, tubeU: 0, finU: 0, flut: 0, aoa: 0, cord: 0, T: 0, apT: 0, vEj: 0 }, crush: 0, aoa: 0, acc: 0, V: 0, M: 0 };
  const say = (id, data = {}) => { S.events.push({ t: S.lit ? S.t - S.tIgn : 0, id, ...data }); };

  /* ---------- ciepło: węzły cienkie (powłoka) + ścianka silnika w 1D ---------- */
  const at0 = atmosphere(0, Tg, pg), hPad = 8 + 4 * D.wind, eq = Tg + absorb * sunW / Math.PI / hPad;   // na wyrzutni: słońce i wiatr w równowadze
  const H = (S.heat = { nose: eq, tube: eq, aft: eq, fin: Tg + 0.6 * (eq - Tg), mount: Tg, wall: new Float64Array(8).fill(Tg), motor: Tg, chute: Tg, fit: 0, dL: 0, dD: 0 });
  const wallL = 0.0028, dx = wallL / 8;   // papierowa ścianka silnika
  function heat(dt, V, at) {
    const Tr = at.T * (1 + 0.17 * (V / at.a) ** 2), conv = (x) => { const Re = at.rho * Math.max(V, 1.5) * x / at.mu; return Math.max(6, (Re > 2e5 ? 0.0296 * Re ** 0.8 : 0.332 * Math.sqrt(Re)) * 0.89 * at.k / x); }, sun = absorb * sunW / Math.PI;
    const lump = (T, h, M, th, q = 0) => T + dt * (h * (Tr - T) + sun + q) / (M.rho * M.c * th);
    H.nose = lump(H.nose, conv(0.04), G.MN, 0.0012); H.tube = lump(H.tube, conv(G.total * 0.6), G.MT, G.w); H.fin = lump(H.fin, 2 * conv(F.mac * 0.5), G.MF, F.t);
    // silnik: gorące gazy przy ściance tylko tam, gdzie paliwo się wypaliło (front idzie od dyszy), potem stygnięcie
    const W = H.wall, a = 0.12 / (800 * 1400), kq = 0.12, burn = S.lit && S.t - S.tIgn < G.M.tb, inner = burn ? 450 * (1500 - W[0]) * (0.2 + 0.8 * S.burned) : -12 * (W[0] - Tg);
    const n = Math.max(1, Math.ceil(dt * a / (dx * dx) / 0.4)), h = dt / n; for (let k = 0; k < n; k++) { let f = inner; for (let i = 0; i < 8; i++) { const g = i < 7 ? kq * (W[i] - W[i + 1]) / dx : 25 * (W[7] - H.mount); W[i] = Math.min(1500, W[i] + h * (f - g) / (800 * 1400 * dx)); f = g; } }
    H.motor = W[7]; H.mount += dt * (25 * (W[7] - H.mount) - 12 * (H.mount - H.aft)) / (935 * 1400 * 0.00045); H.aft = lump(H.aft, conv(G.total), G.MT, G.w, 12 * (H.mount - H.aft));
    // wymiary: wydłużenie korpusu i luz głowicy (kołnierz i rura rozszerzają się różnie)
    H.dL = G.MT.al * G.L * (H.tube - T0); H.dD = G.MF.al * F.s * (H.fin - T0); H.fit = D.fit * 1e-3 + 2 * G.Ri * (G.MT.al * (H.tube - T0) - G.MN.al * (H.nose - T0)); S.max.T = Math.max(S.max.T, H.motor);
  }
  // siła potrzebna do zsunięcia głowicy: tarcie z wcisku (ujemny luz) albo z lekkiego przylegania
  S.fitForce = () => { const g = H.fit, light = 1.2 * Math.max(0, 1 - g / 0.0002); if (g >= 0) return light; const p = Math.min(2e6, -g / (2 * G.Ri) / (G.Ri / (G.MT.E * warm(G.MT, H.tube) * G.w) + (D.noseMat === 'styrene' ? G.Ri / (G.MN.E * 0.0012) : 1 / 0.15e9))); return light + 0.35 * p * 2 * Math.PI * G.Ri * G.sh; };

  /* ---------- bryły ---------- */
  function refresh(b) { const m = massOf(G, b.ids, S.burned); if (b.cg !== undefined && b.q) b.x = add(b.x, rot(b.q, [0, 1, 0]), m.cg - b.cg); Object.assign(b, m); return b; }
  const mk = (ids, y0, y1, q) => { const b = { ids: new Set(ids), y0, y1, q: q.slice(), v: [0, 0, 0], L: [0, 0, 0], x: [0, 0, 0], rev: 1, crush: 0, F: [0, 0, 0], Tq: [0, 0, 0] }; Object.assign(b, massOf(G, b.ids, S.burned)); return b; };
  const omega = (b) => { const a = rot(b.q, [0, 1, 0]), l = dot(a, b.L); return add(mul(b.L, 1 / b.It), a, l * (1 / b.Ir - 1 / b.It)); };
  const point = (b, y, o = [0, 0, 0]) => add(b.x, rot(b.q, [o[0], y - b.cg, o[2]])), velAt = (b, p) => add(b.v, cross(b.w, add(p, b.x, -1)));
  const push = (b, p, f) => { b.F = add(b.F, f); b.Tq = add(b.Tq, cross(add(p, b.x, -1), f)); };
  const all = [...G.list.map((q) => q.id), 'motor'], main = mk(all, 0, G.L, q0); main.x = add([0, BASE, 0], rodDir, main.cg); S.bodies.push(main); S.main = main; main.w = [0, 0, 0];
  S.point = point; S.finAng = (i) => i / F.n * 2 * Math.PI;

  /* ---------- wiatr: profil potęgowy (na 10 m — z suwaka) i turbulencja z pamięcią ---------- */
  const gu = [0, 0, 0]; function windAt(h) { const k = (Math.max(0.3, h) / 10) ** 0.16; return [D.wind * k + gu[0], gu[1], gu[2]]; }
  function gust(dt, V) { const L = 40, tau = L / Math.max(2, V + D.wind), a = Math.exp(-dt / tau), s = D.turb * D.wind * Math.sqrt(1 - a * a); gu[0] = gu[0] * a + s * gauss(); gu[1] = gu[1] * a + s * 0.5 * gauss(); gu[2] = gu[2] * a + s * 0.8 * gauss(); }

  /* ---------- siły powietrza na bryłę ---------- */
  function aero(b, at, burning, log) {
    const ax = rot(b.q, [0, 1, 0]), u0 = add(b.v, S.wind, -1), V = len(u0); if (V < 0.05) return; const dp = dragParts(G, V, at, burning), q = 0.5 * at.rho * G.A, ua = dot(u0, ax), whole = b.y1 > b.y0;
    const axial = (cd, p) => push(b, p, mul(ax, -q * cd * ua * Math.abs(ua)));
    const normal = (y, cna, id) => { const p = point(b, y), u = add(velAt(b, p), S.wind, -1), a = dot(u, ax), n = add(u, ax, -a), v = len(u); const f = mul(n, -0.5 * at.rho * G.A * cna * Math.abs(a) / Math.max(1, 1)); push(b, p, f); if (log) log.push([y, f]); };
    const frac = whole ? (b.y1 - b.y0) / G.L : 0;
    if (b.ids.has('nose')) { normal(G.yN, 2); axial((ua > 0 ? dp.nose : 0.6) + dp.body * G.wetN / (G.wetN + 2 * Math.PI * G.R * G.L), point(b, G.yN)); if (!whole) axial(0.35, point(b, G.yN)); }
    if (whole) {
      axial(dp.body * (1 - G.wetN / (G.wetN + 2 * Math.PI * G.R * G.L)) * frac + (b.y0 < 0.001 ? (ua > 0 ? dp.base : 0.85) : 0.12) + (b.ids.has('nose') ? 0 : ua > 0 ? 0.85 : 0.12) + dp.lug * frac, point(b, (b.y0 + b.y1) / 2));
      // opór poprzeczny walca (Cd 1,1) w pięciu paskach — daje też siłę nośną korpusu przy dużym kącie i tłumienie
      const nS = 5, l = (b.y1 - b.y0) / nS; for (let i = 0; i < nS; i++) { const y = b.y0 + (i + 0.5) * l, p = point(b, y), u = add(velAt(b, p), S.wind, -1), n = add(u, ax, -dot(u, ax)), f = mul(n, -0.5 * at.rho * 1.1 * 2 * G.R * l * len(n)); push(b, p, f); if (log) log.push([y, f]); }
    }
    const c1 = finCNa(G, Math.min(0.9, dp.M));
    for (let i = 0; i < F.n; i++) if (b.ids.has('fin' + i)) {
      const an = S.finAng(i), e = [Math.cos(an), 0, Math.sin(an)], rr = G.R + F.yb, p = point(b, F.yq, [e[0] * rr, 0, e[2] * rr]), n = rot(b.q, [-e[2], 0, e[0]]), u = add(velAt(b, p), S.wind, -1), un = dot(u, n), a = dot(u, ax), v = len(u) + 1e-9;
      // mały kąt: Barrowman; duży kąt: płaska płytka (oderwanie ok. 15–20°)
      const sa = Math.abs(un) / v, st = Math.max(0, 1 - Math.max(0, sa - 0.27) / 0.25), N = -0.5 * at.rho * (G.A * c1 * st * Math.abs(a) * un + 1.2 * F.S * (1 - st) * v * un); S.fins[i].load = N;
      push(b, p, mul(n, N)); axial(dp.fin, p); if (log) log.push([F.yq, mul(n, N)]);
    }
    return { V, ua, dp };
  }

  /* ---------- wytrzymałość korpusu i stateczników (co krok 2 ms) ---------- */
  function structure(b, log, acc, aa, at, dt, V) {
    const Ld = S.load; Ld.util = 0; Ld.where = '';
    if (b.y1 > b.y0 && !S.ejected) {
      const ax = rot(b.q, [0, 1, 0]), e1 = rot(b.q, [1, 0, 0]), e2 = rot(b.q, [0, 0, 1]), dp = dragParts(G, V, at, S.thrust > 0), Dn = 0.5 * at.rho * G.A * V * V * (dp.nose + dp.body * 0.35);
      const E = G.MT.E * warm(G.MT, H.tube), I = Math.PI / 4 * (G.R ** 4 - G.Ri ** 4), Z = I / G.R, rt = G.R / G.w, kd = 1 - 0.901 * (1 - Math.exp(-Math.sqrt(rt) / 16));
      const sigL = 0.6 * kd * E * G.w / G.R;   // miejscowe wyboczenie ścianki (NASA SP-8007)
      const item = []; for (const q of b.it) { if (q.h > 0.12) { const k = 8; for (let i = 0; i < k; i++) item.push([q.y + ((i + 0.5) / k - 0.5) * q.h, q.m / k]); } else item.push([q.y, q.m]); }
      let mm = 0, best = 0, defl = 0, dir = [1, 0, 0], maxAx = 0; const Mx = new Float32Array(NS), Mz = new Float32Array(NS);
      for (let i = 0; i < NS; i++) {
        const y = b.y0 + (i + 0.5) / NS * (b.y1 - b.y0); let N = b.ids.has('nose') ? Dn : 0, m1 = 0, m2 = 0;
        for (const [yi, m] of item) if (yi > y) { const a = add(add(acc, cross(aa, mul(ax, yi - b.cg))), [0, GRAV, 0]); N += m * dot(a, ax); m1 -= m * dot(a, e1) * (yi - y); m2 -= m * dot(a, e2) * (yi - y); }
        for (const [yi, f] of log) if (yi > y) { m1 += dot(f, e1) * (yi - y); m2 += dot(f, e2) * (yi - y); }
        const Tt = y < G.Lm ? Math.max(H.aft, H.tube) : H.tube, soft = warm(G.MT, Tt), M = Math.hypot(m1, m2), s = Math.max(0, N) / G.At + M / Z, u = Math.max(s / Math.min(G.MT.sc * soft, sigL * soft), (M / Z - N / G.At) / (G.MT.st * soft));
        Mx[i] = m1; Mz[i] = m2; Ld.st[i] = u; if (u > best) { best = u; S.worst = y; } if (M > mm) mm = M; maxAx = Math.max(maxAx, N);
      }
      // ugięcie końca (belka od środka masy) — do obrazu
      let k1 = 0, k2 = 0; for (let i = 0; i < NS; i++) { const y = (i + 0.5) / NS * (b.y1 - b.y0); k1 += Mx[i] * Math.abs(y - (b.y1 - b.y0) / 2); k2 += Mz[i] * Math.abs(y - (b.y1 - b.y0) / 2); } const dy = (b.y1 - b.y0) / NS; defl = Math.hypot(k1, k2) * dy / (E * I) * 0.5; dir = defl > 1e-12 ? [k1, 0, k2] : dir; const dl = Math.hypot(dir[0], dir[2]) || 1;
      Ld.axial = maxAx; Ld.moment = mm; Ld.defl += (defl - Ld.defl) * Math.min(1, dt * 60); Ld.dir = [dir[0] / dl, 0, dir[2] / dl]; Ld.util = best; Ld.where = 'tube'; S.max.tubeU = Math.max(S.max.tubeU, best);
      if (best > 1 && !b.kink) { b.kink = S.worst; }
    }
    const softF = warm(G.MF, H.fin), Zf = F.cr * F.t * F.t / 6, vf = flutterSpeed(G, at, softF), glue = 2.2e6 * (F.t * 0.5 + F.wf * 2) * F.cr * (F.t + F.wf); Ld.vf = vf; Ld.fin = 0; Ld.flutter = 0;
    // drgania skrętne: częstość własna, a powyżej prędkości granicznej amplituda rośnie wykładniczo
    const Kt = G.MF.G * softF * F.cr * F.t ** 3 / (3 * F.s), It = G.MF.rho * F.S * F.t * F.mac ** 2 / 12, w = Math.sqrt(Kt / It) * 1.8; S.finHz = w / 6.283;
    S.fins.forEach((f, i) => { if (!f.on || !b.ids.has('fin' + i)) return; const x = V / vf; f.amp = Math.min(0.6, Math.max(0.0008, f.amp * Math.exp(dt * w * 0.10 * (x * x - 1)) + 0.0002 * dt * V)); f.ph += w * dt;
      const Mr = (Math.abs(f.load) + 0.5 * at.rho * V * V * G.A * finCNa(G, 0.3) * f.amp) * F.yb, tw = G.MF.G * softF * f.amp * F.t / F.s, u = Math.max(Mr / Zf / (G.MF.st * softF), Mr / glue) + tw / (G.MF.tau * softF); f.u = u; if (u > Ld.fin) Ld.fin = u; Ld.flutter = Math.max(Ld.flutter, f.amp);
      if (u > 1) { f.on = false; loseFin(b, i, x > 1 ? 'flutter' : Mr / glue > Mr / Zf / (G.MF.st * softF) ? 'glue' : 'fin'); } });
    S.max.finU = Math.max(S.max.finU, Ld.fin); S.max.flut = Math.max(S.max.flut, V / vf); if (Ld.fin > Ld.util) { Ld.util = Ld.fin; Ld.where = 'fin'; } S.max.util = Math.max(S.max.util, Ld.util);
  }
  function split(b, ids, y0, y1) { const n = mk(ids, y0, y1, b.q); n.x = point(b, n.cg); for (const id of ids) b.ids.delete(id); b.w = omega(b); n.v = velAt(b, n.x); const w = b.w; const setL = (c) => { const a = rot(c.q, [0, 1, 0]), l = dot(a, w); c.L = add(mul(w, c.It), a, l * (c.Ir - c.It)); c.w = w.slice(); }; refresh(b); setL(b); setL(n); n.rev = 1; b.rev++; S.bodies.push(n); return n; }
  function loseFin(b, i, why) { say('fin', { why, n: i + 1, v: S.V }); const y = b.y0, n = split(b, ['fin' + i], 0, 0); n.v = add(n.v, rot(b.q, [Math.cos(S.finAng(i)) * 2, 0, Math.sin(S.finAng(i)) * 2])); n.finPiece = i; b.y0 = y; }
  // załamanie korpusu: dwie części trzymają się jeszcze na papierze (krótka linka, która może się zerwać)
  function breakTube(b) { const y = b.kink; say('tube', { at: y, v: S.V }); const up = [...b.ids].filter((id) => { const q = G.list.find((p) => p.id === id); return q && !['tube', 'paint'].includes(id) && !id.startsWith('fin') && id !== 'mount' && q.y > y; });
    const top = split(b, up, y, b.y1); b.y1 = y; b.cut = (b.cut || 0) + 1; for (const [c, a, z] of [[top, y, top.y1], [b, b.y0, y]]) c.seg = [a, z]; segMass(b); segMass(top); S.links.push({ a: b, ya: y, b: top, yb: y, L0: 0.004, k: 900, c: 0.8, Fmax: 2 * G.R * G.w * G.MT.st * 0.35, kind: 'paper' }); top.kink = b.kink = undefined; top.broken = b.broken = true; }
  // masa kawałka rury po załamaniu
  function segMass(b) { const T = G.list.find((q) => q.id === 'tube'), P = G.list.find((q) => q.id === 'paint'), k = (b.y1 - b.y0) / G.L, m = (T.m + P.m) * k, y = (b.y0 + b.y1) / 2, extra = { id: 'seg', m, y, h: b.y1 - b.y0, r: G.R }; b.ids.delete('tube'); b.ids.delete('paint'); b.extra = extra; remass(b); }
  function remass(b) { const old = b.cg, m = massOf(G, b.ids, S.burned), it = b.extra ? [...m.it, b.extra] : m.it; let M = 0, my = 0; for (const q of it) { M += q.m; my += q.m * q.y; } const cg = my / M; let It = 0, Ir = 0; for (const q of it) { It += q.m * ((q.y - cg) ** 2 + q.h * q.h / 12 + q.r * q.r / 2); Ir += q.m * q.r * q.r; } b.x = add(b.x, rot(b.q, [0, 1, 0]), cg - old); Object.assign(b, { m: M, cg, It, Ir, it }); }

  /* ---------- wyrzut głowicy i spadochron ---------- */
  function eject() {
    S.ejected = true; const b = S.main, holder = S.bodies.find((c) => c.ids.has('nose')), free = Math.max(0.03, (b.y1 - G.Lm - (b.ids.has('nose') ? G.sh : 0))), Vol = Math.PI * G.Ri ** 2 * free, P = Math.min(6e5, 40 * (G.M.d / 18) ** 2 / Vol), hoop = P * G.Ri / G.w; S.max.vEj = S.V;
    const need = S.fitForce(); if (S.noseOff || b.broken || !b.ids.has('nose')) { say('ejectOpen'); return deploy(b, holder, 0); }
    if (P * Math.PI * G.Ri ** 2 < need) { if (hoop > G.MT.st * warm(G.MT, H.tube)) { say('burst', { F: need, P }); b.kink = G.Lm + 0.02; S.stuck = true; breakTube(b); } else { say('stuck', { F: need, P }); S.stuck = true; } return; }
    const ids = ['nose', 'ballast', 'chute'], n = split(b, ids.filter((i) => b.ids.has(i)), 0, 0), ax = rot(b.q, [0, 1, 0]), mu = n.m * b.m / (n.m + b.m), J = Math.sqrt(2 * mu * 2.0); n.v = add(n.v, ax, J / n.m); b.v = add(b.v, ax, -J / b.m); S.noseOff = true; say('eject', { v: S.V }); deploy(b, n, J);
  }
  function loseNose(why) { const b = S.main, n = split(b, ['nose', 'ballast'], 0, 0); S.noseOff = true; say('nose', { why, F: S.fitForce(), v: S.V }); S.links.push({ a: b, ya: b.y1, b: n, yb: G.L, L0: D.cord * 1e-3, k: 60 / (D.cord * 1e-3), c: 0.15, Fmax: 70, kind: 'cord' }); }
  function deploy(b, n, J) {
    if (n && !S.links.some((l) => l.kind === 'cord')) S.links.push({ a: b, ya: b.y1, b: n, yb: G.L, L0: D.cord * 1e-3, k: 60 / (D.cord * 1e-3), c: 0.15, Fmax: 70, kind: 'cord' });
    if (!n || n === b) n = b; const melt = !D.wadding && D.chuteMat === 'plastic', scorch = !D.wadding && D.chuteMat !== 'plastic'; H.chute = D.wadding ? 330 : 560; if (melt) say('melt'); else if (scorch) say('scorch');
    const x = point(n, n === b ? b.y1 : G.L), d = D.chute * 1e-3; S.chute = { x: add(x, [0.02, 0.03, 0]), v: n.v.slice(), m: 0.004 + d * d * 0.03, d, open: 0, area: 0, melt: melt ? 0.06 : scorch ? 0.8 : 1, torn: false, F: 0, body: n, y: n === b ? b.y1 : G.L, L0: d * 0.9, tOpen: 0, n: [0, 1, 0] };
  }
  function chuteStep(dt, at) {
    const C = S.chute; if (!C) return; const A = Math.PI * C.d * C.d / 4, p = point(C.body, C.y), pv = velAt(C.body, p), e = add(C.x, p, -1), l = len(e) || 1e-6, n = mul(e, 1 / l); C.n = n;
    // linki czaszy: tylko rozciąganie
    let T = 0; if (l > C.L0) { T = Math.max(0, 900 * (l - C.L0) + 1.2 * dot(add(C.v, pv, -1), n)); push(C.body, p, mul(n, T)); } C.F = T;
    const u = add(C.v, S.wind, -1), V = len(u); if (l > C.L0 * 0.9 && !C.torn) C.open = Math.min(1, C.open + dt * Math.max(1.5, V) / (6 * C.d)); C.area = A * (0.02 + 0.98 * C.open ** 2) * C.melt;   // czas otwarcia ~ 6 średnic drogi
    const k = 0.5 * at.rho * (C.torn ? 0.05 * A : 0.8 * C.area) * V, ma = C.m + 0.5 * at.rho * (Math.PI / 12) * C.d ** 3 * C.open * (C.torn ? 0 : 1); C.v = mul(add(C.v, add(mul(n, -T / ma), [0, -GRAV * C.m / ma, 0]), dt), 1); C.v = add(mul(add(C.v, S.wind, -1), 1 / (1 + dt * k / ma)), S.wind); C.x = add(C.x, C.v, dt); if (S.main.down) C.open *= Math.exp(-dt * 1.5); if (C.x[1] < 0.02) { C.x[1] = 0.02; C.v = [C.v[0] * 0.9, 0, C.v[2] * 0.9]; }
    const lim = D.chuteMat === 'nylon' ? 260 : 55; S.load.cord = T / lim; S.max.cord = Math.max(S.max.cord, T); if (T > lim && !C.torn) { C.torn = true; say('chuteTorn', { F: T, v: V }); }
    if (C.open >= 1 && !C.said) { C.said = true; if (C.melt > 0.5) say('chute', { v: V }); }
  }
  function linkStep(L) { if (L.dead) return; const pa = point(L.a, L.ya), pb = point(L.b, L.yb), e = add(pb, pa, -1), l = len(e); L.pa = pa; L.pb = pb; L.T = 0; if (l < L.L0) return; const n = mul(e, 1 / l), T = Math.max(0, L.k * (l - L.L0) + L.c * dot(add(velAt(L.b, pb), velAt(L.a, pa), -1), n)); L.T = T; push(L.a, pa, mul(n, T)); push(L.b, pb, mul(n, -T)); if (T > L.Fmax) { L.dead = true; say(L.kind === 'cord' ? 'cordBreak' : 'apart', { F: T }); } }

  /* ---------- ziemia ---------- */
  function contacts(b) { const P = []; if (b.ids.has('nose')) P.push([G.total - b.crush, [0, 0, 0], 'nose']); if (b.y1 > b.y0) for (const [y, k] of [[b.y0, 'tail'], [b.y1, 'front']]) { if (k === 'front' && b.ids.has('nose')) continue; for (let i = 0; i < 4; i++) P.push([y, [Math.cos(i * 1.571) * G.R, 0, Math.sin(i * 1.571) * G.R], k]); } if (b.ids.has('nose')) { const y = G.L - b.crush; P.push([y, [G.R, 0, 0], 'side'], [y, [-G.R, 0, 0], 'side'], [y, [0, 0, G.R], 'side'], [y, [0, 0, -G.R], 'side']); }
    for (let i = 0; i < F.n; i++) if (b.ids.has('fin' + i)) { const a = S.finAng(i), rr = G.R + F.s; P.push([F.y0 + F.cr - F.sw - F.ct, [Math.cos(a) * rr, 0, Math.sin(a) * rr], 'fin', i], [F.y0 + F.cr - F.sw, [Math.cos(a) * rr, 0, Math.sin(a) * rr], 'fin', i]); } return P; }
  function ground(b, dt) {
    if (b.x[1] > 1.6 * G.total + 0.3) return; let hit = 0; const ks = Math.min(SOIL, b.m * 4e4), cs = 2 * 0.45 * Math.sqrt(ks * b.m);
    for (const [y, o, kind, i] of contacts(b)) { const p = point(b, y, o); if (p[1] >= 0) continue; const v = velAt(b, p), N = Math.min(b.m * 6000, Math.max(0, -p[1] * ks - v[1] * cs)), vt = [v[0], 0, v[2]], s = len(vt), f = Math.min(0.7 * N, s * b.m * 60); hit++; push(b, p, [-vt[0] / (s || 1) * f, N, -vt[2] / (s || 1) * f]);
      const vn = -v[1]; if (vn > 1.5 && !(b.hits || (b.hits = new Set())).has(kind + (i ?? ''))) { b.hits.add(kind + (i ?? '')); damage(b, kind, i, vn); } }
    if (hit && !b.down) { b.down = true; if (b === S.main) { S.impact = len(b.v); say('land', { v: S.impact }); } } if (hit) { b.L = mul(b.L, Math.exp(-dt * 6)); if (len(b.v) < 0.3) b.v = mul(b.v, Math.exp(-dt * 8)); }
  }
  function damage(b, kind, i, vn) {
    const Fp = vn * Math.sqrt(SOIL * b.m), ax = rot(b.q, [0, 1, 0]);
    if (kind === 'fin' && b.y1 > b.y0) { const a = S.finAng(i), n = rot(b.q, [-Math.sin(a), 0, Math.cos(a)]), Ff = vn * Math.sqrt(SOIL * b.m * 0.35), M = Ff * (Math.abs(n[1]) + 0.08) * F.s * 0.8, soft = warm(G.MF, H.fin); if (M > Math.min(G.MF.st * soft * F.cr * F.t ** 2 / 6, 2.2e6 * (F.t * 0.5 + F.wf * 2) * F.cr * (F.t + F.wf))) { S.fins[i].on = false; loseFin(b, i, 'ground'); } }
    if ((kind === 'nose' || kind === 'front' || kind === 'tail') && b.y1 > b.y0 && Math.abs(ax[1]) > 0.5) { const E = G.MT.E, rt = G.R / G.w, kd = 1 - 0.901 * (1 - Math.exp(-Math.sqrt(rt) / 16)), Pc = G.At * Math.min(G.MT.sc, 0.6 * kd * E * G.w / G.R); if (Fp > Pc) { const Pm = 6 * G.MT.sc * G.w ** 1.5 * Math.sqrt(2 * G.R), dl = Math.min((b.y1 - b.y0) * 0.7, 0.5 * 0.5 * b.m * vn * vn / Pm); if (dl > 0.002) { b.crush = Math.max(b.crush, dl); b.crushEnd = kind === 'tail' ? 0 : 1; b.rev++; S.crush = Math.max(S.crush, dl); say('crush', { mm: dl * 1000, F: Fp, v: vn }); } } }
  }

  /* ---------- krok ---------- */
  let sub = 0; S.ignite = () => { if (S.phase === 'pad') { S.phase = 'burn'; S.lit = true; S.tIgn = S.t; say('ignite'); } };
  S.step = (dt) => {
    S.t += dt; const m = S.main, at = atmosphere(Math.max(0, m.x[1]), Tg, pg), tm = S.lit ? S.t - S.tIgn : -1; gust(dt, S.V); S.wind = windAt(m.x[1]);
    let Th = 0; if (S.lit) { const [f, b] = thrust(G.M, tm); Th = f; S.burned = b; if (b < 1 || !S.dry) { m.extra ? remass(m) : refresh(m); if (b >= 1) { S.dry = true; } } } if (S.thrust > 0 && Th === 0 && tm > 0.2) { say('burnout', { v: S.V, h: m.x[1] }); if (S.phase === 'burn') S.phase = 'coast'; } S.thrust = Th;
    for (const b of S.bodies) { b.w = omega(b); b.F = [0, -b.m * GRAV, 0]; b.Tq = [0, 0, 0]; }
    const ax = rot(m.q, [0, 1, 0]);
    if (S.phase === 'pad') { S.V = 0; if (++sub % 8 === 0) heat(dt * 8, 0, at); return S; }
    if (!S.free) { // prowadnica: ruch tylko wzdłuż niej, aż przelotka zejdzie z końca
      S.wind = [0, 0, 0]; const s = dot(add(m.x, [0, BASE, 0], -1), rodDir) - m.cg, v = dot(m.v, rodDir), dp = dragParts(G, Math.abs(v), at, Th > 0), cd = dp.nose + dp.body + dp.base + dp.fin * F.n + dp.lug, a = (Th - 0.5 * at.rho * G.A * cd * v * Math.abs(v)) / m.m - GRAV * rodDir[1] - Math.sign(v) * 0.05 * GRAV, v1 = Math.max(s <= 0 ? 0 : -9, v + a * dt); m.v = mul(rodDir, v1); m.x = add(m.x, rodDir, v1 * dt); S.V = Math.abs(v1); S.acc = (v1 - v) / dt; S.max.a = Math.max(S.max.a, S.acc); S.max.v = Math.max(S.max.v, S.V);
      if (++sub % 2 === 0) { structure(m, [], mul(rodDir, S.acc), [0, 0, 0], at, dt * 2, S.V); if (sub % 8 === 0) heat(dt * 8, S.V, at); } if (s + G.L * 0.45 > D.rod * 1e-3) { S.free = true; S.rodV = v1; say('rod', { v: v1 }); } return S;
    }
    const log = [], A = aero(m, at, Th > 0, log); if (Th) push(m, point(m, 0), mul(ax, Th)); for (const b of S.bodies) if (b !== m) aero(b, at, false);
    for (const l of S.links) linkStep(l); chuteStep(dt, at); for (const b of S.bodies.slice()) ground(b, dt);
    const vOld = S.V; S.V = len(m.v); const acc = mul(m.F, 1 / m.m);
    if (++sub % 2 === 0) { if (!S.landed && !m.down) structure(m, log, acc, mul(m.Tq, 1 / m.It), at, dt * 2, A ? A.V : 0); if (sub % 8 === 0) heat(dt * 8, S.V, at); }
    // głowica: po wypaleniu silnika korpus hamuje mocniej niż ciężka głowica — zsuwa ją bezwładność
    if (!S.noseOff && m.ids.has('nose') && !m.down && A) { const mn = m.it.filter((q) => q.id === 'nose' || q.id === 'ballast').reduce((s, q) => s + q.m, 0), pull = -mn * (dot(acc, ax) + GRAV * ax[1]) - 0.5 * at.rho * G.A * A.ua * Math.abs(A.ua) * A.dp.nose; if (pull > S.fitForce()) loseNose('drag'); }
    for (const b of S.bodies) { b.v = add(b.v, b.F, dt / b.m); b.L = add(b.L, b.Tq, dt); b.w = omega(b); const wl = len(b.w); if (wl > 400) { b.L = mul(b.L, 400 / wl); b.w = mul(b.w, 400 / wl); } b.x = add(b.x, b.v, dt); const [x, y, z, w] = b.q, [a, c, d] = mul(b.w, dt / 2); const q = [x + a * w + c * z - d * y, y + c * w + d * x - a * z, z + d * w + a * y - c * x, w - a * x - c * y - d * z], n = Math.hypot(...q); b.q = q.map((k) => k / n); }
    if (m.kink !== undefined && m.kink > m.y0 + 0.01 && m.kink < m.y1 - 0.01 && !m.broken) breakTube(m);
    const X = S.max, h = m.x[1]; if (h > X.h) { X.h = h; X.apT = tm; } X.v = Math.max(X.v, S.V); S.acc = len(add(acc, [0, GRAV, 0])); if (!m.down && !S.ejected) X.a = Math.max(X.a, len(acc)); X.q = Math.max(X.q, 0.5 * at.rho * S.V * S.V); S.M = S.V / at.a;
    if (A && A.V > 5) { S.aoa = Math.acos(Math.max(-1, Math.min(1, A.ua / A.V))) * 57.2958; if (m.v[1] > 8) X.aoa = Math.max(X.aoa, S.aoa); }
    if (!S.apogee && m.v[1] < 0 && tm > 0.4) { S.apogee = true; say('apogee', { h: X.h, v: S.V }); } if (!S.ejected && tm > G.M.tb + D.delay) eject();
    if (!S.landed && m.down && len(m.v) < 0.25 && S.bodies.every((b) => b.x[1] < 1.2 || b.x[1] < 3 && len(b.v) < 0.3)) { S.landed = true; S.phase = 'landed'; say('rest', { d: Math.hypot(m.x[0], m.x[2]) }); } return S;
  };
  S.run = (sec, dt = 0.001) => { for (let i = 0, n = Math.round(sec / dt); i < n && !S.landed; i++) S.step(dt); return S; };
  heat(0, 0, at0); return S;
}
// prognoza w hangarze: lot w spokojnym powietrzu do szczytu
export function forecast(design, opts) { const s = createFlight({ ...design, turb: 0 }, opts); s.ignite(); let i = 0; while (!s.apogee && !s.main.broken && i++ < 30000) s.step(0.001); return s; }
