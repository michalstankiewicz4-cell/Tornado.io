/* Duże rakiety — lot (js/behaviors/launch/flight.js; bez Three.js). Bryły sztywne nad kulistą, obracającą się Ziemią: ciąg zależny od
   ciśnienia, siły powietrza osobno na czubek, pasy kadłuba i każdy statecznik, wychylane dysze, człony, spadochrony, ciepło, naprężenia.
   createLaunch(kind, projekt) → S: { t, tm (od zapłonu), phase, bodies, main, events, heat, load, max, ignite(), step(), advance(s) }
   Bryła: { x środek masy, v, q (oś = lokalne +y), L kręt, units, y0, y1, cg, m, It, Ir }. Opis i założenia: docs/labs/launch.md. */
import { RE, MU, G0, OMEGA, add, mul, dot, cross, len, unit, rot, aim, air, up, alt, site, gravity, orbit, windProfile } from './earth.js';
import { vehicle } from './vehicles.js';
const D2R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), NS = 14;
const beta = (M) => Math.sqrt(Math.max(0.12, Math.abs(M * M - 1)));

export function createLaunch(kind, design) {
  const V = vehicle(kind, design), D = V.D, Si = site(V.site.lat, V.site.lon), wind = windProfile(D), Aref = Math.PI * V.r * V.r;
  // azymut: sondażowa — z wyrzutni, orbitalna — z nachylenia orbity i obrotu Ziemi
  let az = V.site.az * D2R; if (kind === 'orbital') { const ci = Math.cos(D.inc * D2R), cf = Math.cos(V.site.lat * D2R), vi = Math.sqrt(MU / (RE + 185e3)), s = clamp(ci / cf, -1, 1), a = Math.asin(s), south = V.site.lat < 0 || D.site === 'canaveral' ? D.site === 'mahia' : false, vE = vi * s - OMEGA * RE * cf, vN = vi * Math.cos(a) * (south ? -1 : 1); az = Math.atan2(vE, vN); }
  const dir = [Math.sin(az), 0, -Math.cos(az)], el = (V.guided ? 90 : D.elev) * D2R, rail = add(mul(dir, Math.cos(el)), [0, 1, 0], Math.sin(el));
  const S = { V, D, kind, site: Si, az, dir, rail, t: 0, tm: -1, phase: 'pad', bodies: [], events: [], T: 0, q: 0, M: 0, h: 0, aoa: 0, acc: 0, thr: 1, rates: [0, 0], chutes: [], trackT: 0, track: [], mode: '',
    heat: { tip: 288, nose: 288, body: 288, fin: 288, edge: 288 }, load: { util: 0, N: 0, Mb: 0, st: new Float32Array(NS), fin: 0 }, max: { h: 0, v: 0, M: 0, q: 0, a: 0, util: 0, fin: 0, tip: 0, body: 0, edge: 0, flut: 0, range: 0 } };
  const say = (id, d = {}) => { S.events.push({ t: Math.max(0, S.tm), id, h: S.h, ...d }); };

  /* ---------- masa i bezwładność ---------- */
  for (const u of V.units) { u.p0 = u.prop; u.on = false; u.burn = 0; }
  function mass(b) {
    let m = 0, my = 0; const it = []; for (const u of b.units) { const c = (u.y0 + u.y1) / 2, h = u.y1 - u.y0; it.push([u.dry, c, h, u.r, u]); if (u.prop > 0) { const [a, z] = u.tank, k = u.liquid ? u.prop / u.p0 : 1; it.push([u.prop, a + (z - a) * k / 2, (z - a) * k, u.r * 0.8, u]); } }
    for (const [w, y] of it) { m += w; my += w * y; } const cg = my / m; let It = 0, Ir = 0; for (const [w, y, h, r, u] of it) { const o = u.off ? u.off[0] ** 2 + u.off[1] ** 2 : 0; It += w * ((y - cg) ** 2 + h * h / 12 + r * r / 2 + o / 2); Ir += w * (r * r * 0.75 + o); }
    if (b.x) b.x = add(b.x, rot(b.q, [0, 1, 0]), cg - b.cg); b.m = m; b.cg = cg; b.It = It; b.Ir = Ir; b.items = it; return b;
  }
  function body(units, q) { const b = { units, q: q.slice(), v: [0, 0, 0], L: [0, 0, 0], w: [0, 0, 0], F: [0, 0, 0], Tq: [0, 0, 0], gr: [0, 0, 0], rev: 1, hot: 288 }; b.cg = 0; mass(b); limits(b); return b; }
  function limits(b) { b.y0 = Math.min(...b.units.map((u) => u.y0)); b.y1 = Math.max(...b.units.map((u) => u.y1)); b.r = Math.max(...b.units.filter((u) => !u.off).map((u) => u.r), b.units[0].r); b.core = b.units.filter((u) => !u.booster); b.nose = b.units.find((u) => u.nose && !u.booster) || (b.core.length ? null : b.units[0]); b.fin = b.units.find((u) => u.fins); b.off = b.core.length ? [0, 0] : b.units[0].off; b.rev++; }
  const omega = (b) => { const a = rot(b.q, [0, 1, 0]), l = dot(a, b.L); return add(mul(b.L, 1 / b.It), a, l * (1 / b.Ir - 1 / b.It)); }, setW = (b, w) => { const a = rot(b.q, [0, 1, 0]), l = dot(a, w); b.L = add(mul(w, b.It), a, l * (b.Ir - b.It)); b.w = w; };
  const point = (b, y, o) => add(b.x, rot(b.q, [o ? o[0] : 0, y - b.cg, o ? o[1] : 0])), velAt = (b, p) => add(b.v, cross(b.w, add(p, b.x, -1))), push = (b, p, f) => { b.F = add(b.F, f); b.Tq = add(b.Tq, cross(add(p, b.x, -1), f)); };
  const main = body(V.units.slice(), aim(rail)); main.x = add([0, V.guided ? 1.2 : 1.0, 0], rail, main.cg); main.pad0 = main.x.slice(); S.main = main; S.bodies.push(main); S.point = point;

  /* ---------- powietrze ---------- */
  function drag(b, at, V0, M, burning) {   // pole oporu osiowego (Cd · A), wzory z dokumentacji OpenRocket
    const L = b.y1 - b.y0, Re = Math.max(1e4, at.rho * V0 * L / at.mu), cf = Math.max(1 / (1.5 * Math.log(Re) - 5.6) ** 2, 0.032 * (3e-5 / L) ** 0.2) / (1 + 0.15 * Math.min(M, 8) ** 2) ** 0.58, base = M < 1 ? 0.12 + 0.13 * M * M : 0.25 / M; let c = 0;
    for (const u of b.units) { const A = Math.PI * u.r * u.r; c += cf * 2 * Math.PI * u.r * (u.y1 - u.y0) * 1.1; if (u.nose && (!u.shell || true)) { const e = Math.atan(u.r / u.nose), s = Math.sin(e); let w = 0.8 * s * s; if (M > 1.3) w = 2.1 * s * s + 0.5 * s / Math.sqrt(M * M - 1); else if (M > 0.8) w = 0.8 * s * s + (2.1 * s * s + 0.5 * s / 0.831 - 0.8 * s * s) * (M - 0.8) / 0.5; c += w * A; } if (u.booster) c += base * A * (burning && u.on ? 0.35 : 1) + 0.02 * A; }
    if (b.core.length) { const A = Math.PI * b.r * b.r, k = burning ? 0.3 : 1; c += base * A * k; if (!b.nose) c += 0.9 * A * (M > 1 ? 1.4 : 1); } if (b.fin) { const F = b.fin.fins; c += F.n * (2 * cf * F.S * 1.1 + F.t * F.s * (M < 0.9 ? 0.05 : M < 1.2 ? 0.05 + 1.2 * (M - 0.9) : 0.41 / Math.sqrt(M)) + (M > 1.1 ? 4 * (F.t / F.cr) ** 2 / Math.sqrt(M * M - 1) * F.S : 0)); }
    return c;
  }
  const finCNa = (F, r, M) => { const d = 2 * r, lm = Math.hypot(F.s, F.sw + F.ct / 2 - F.cr / 2), b = beta(M); return (1 + r / (F.s + r)) * 8 * (F.s / d) ** 2 / (1 + Math.sqrt(1 + (2 * lm / (F.cr + F.ct)) ** 2 * b * b)); };
  function aero(b, h, main) {
    const at = air(h); if (at.rho < 1e-12) return at; const ax = rot(b.q, [0, 1, 0]), wn = wind(h), u0 = add(b.v, wn, -1), V0 = len(u0), M = V0 / at.a; if (V0 < 0.5) return at; const ua = dot(u0, ax), Q = 0.5 * at.rho, log = main ? [] : null, burning = b.units.some((u) => u.on);
    const cda = ua > 0 ? drag(b, at, V0, M, burning) : Math.PI * b.r * b.r * (M > 1 ? 1.5 : 0.95) + 0.01 * (b.y1 - b.y0) * b.r * 2; push(b, point(b, b.cg), mul(ax, -Q * cda * ua * Math.abs(ua)));
    const lat = (y, o, k, quad) => { const p = point(b, y, o), u = add(velAt(b, p), wn, -1), a = dot(u, ax), n = add(u, ax, -a), f = mul(n, -Q * (k * Math.abs(a) + quad * len(n))); push(b, p, f); if (log) log.push([y, f]); };
    for (const u of b.units) if (u.nose) lat(u.y1 - u.nose * 0.6, u.off, 2 * Math.PI * u.r * u.r * (ua > 0 ? 1 : 0.3), 0);
    const cc = M > 0.9 ? 1.35 : 1.1, n = 6, L = (b.y1 - b.y0) / n; for (let i = 0; i < n; i++) lat(b.y0 + (i + 0.5) * L, b.off, 0, cc * 2 * b.r * L * (b.units.length > 1 && b.units.some((q) => q.booster) ? 1.4 : 1));
    if (b.fin) { const F = b.fin.fins, r = b.r, c1 = finCNa(F, r, M) * Math.PI * r * r, y = F.y + F.sw * 0.45 + F.cr * (M > 1 ? 0.42 : 0.27), rr = r + F.s * 0.42; let big = 0; for (let i = 0; i < F.n; i++) { if (F.lost && F.lost[i]) continue; const an = i / F.n * 2 * Math.PI, e = [Math.cos(an) * rr, Math.sin(an) * rr], p = point(b, y, e), nn = rot(b.q, [-Math.sin(an), 0, Math.cos(an)]), u = add(velAt(b, p), wn, -1), a = dot(u, ax), un = dot(u, nn) - Math.abs(a) * F.cant, v = Math.hypot(a, un) + 1e-9, sa = Math.abs(un) / v, st = Math.max(0, 1 - Math.max(0, sa - 0.27) / 0.25), N = -Q * (c1 * st * Math.abs(a) * un + 1.2 * F.S * (1 - st) * v * un); push(b, p, mul(nn, N)); if (log) log.push([y, mul(nn, N)]); big = Math.max(big, Math.abs(N)); } if (main) S.finN = big; }
    if (main) { S.M = M; S.q = Q * V0 * V0; S.vAir = V0; S.aoa = V0 > 5 ? Math.acos(clamp(ua / V0, -1, 1)) / D2R : 0; S.log = log; } b.M = M; b.q0 = Q * V0 * V0; b.vA = V0; return at;
  }

  /** zapas stateczności na wyrzutni: (środek masy − środek parcia) / średnica, małe kąty, M 0,3 */
  S.margin = () => { const b = S.main, d = 2 * V.r; let s = 0, m = 0; for (const u of b.units) if (u.nose) { const c = 2 * (u.r / V.r) ** 2; s += c; m += c * (u.y1 - u.nose * 0.6); } if (b.fin) { const F = b.fin.fins, c = F.n / 2 * finCNa(F, b.r, 0.3); s += c; m += c * (F.y + F.sw * 0.45 + F.cr * 0.27); } return s ? { cp: m / s, cg: b.cg, cal: (b.cg - m / s) / d } : null; };

  /* ---------- ciepło: cienka powłoka, wymiana z warstwą przyścienną, promieniowanie ---------- */
  function heatStep(dt, at, h) {
    const H = S.heat, M = S.M, V0 = S.vAir || 0, Tr = at.T * (1 + 0.178 * M * M), Ts = at.T * (1 + 0.2 * M * M), nose = S.main.nose || null, sb = 5.67e-8, sky = h < 3e4 ? at.T : 230;
    const plate = (x) => { const Te = at.T * (1 + 0.032 * M * M), Tw = H.body, Tq = Te + 0.58 * (Tw - at.T), rq = at.rho * at.T / Tq, mq = 1.458e-6 * Tq ** 1.5 / (Tq + 110.4), Re = rq * V0 * x / mq; return Re < 50 ? 0 : (Re > 5e5 ? 0.0296 * Re ** -0.2 : 0.332 / Math.sqrt(Re)) * rq * V0 * 1005 / 0.8; };   // metoda temperatury odniesienia Eckerta
    const lump = (T, a, Taw, m, th, eps) => T + dt * (a * (Taw - T) + eps * sb * (sky ** 4 - T ** 4)) / (m.rho * m.c * th), sub = (T, a, Taw, m, th, eps) => { const n = Math.min(40, Math.ceil(dt * a / (m.rho * m.c * th) / 0.3) || 1); for (let i = 0; i < n; i++) T += (lump(T, a, Taw, m, th, eps) - T) / n; return T; };
    const core = S.main.core.find((u) => u.id === 'payload' || u.id === 's2' || u.id === 'core') || S.main.units[0]; if (nose) { const m = nose.M, cork = m.cork ? 0.12 : 1, qs = 1.7415e-4 * Math.sqrt(at.rho / nose.rn) * V0 ** 3, dT = Math.max(1, Ts - at.T); H.tip = sub(H.tip, qs / dT * cork, Ts, m, nose.rn * 0.8, m.eps); H.nose = sub(H.nose, plate(0.35) * 1.15 * cork, Tr, m, nose.skin, m.eps); }
    H.body = sub(H.body, plate(1.8), Tr, core.M, core.skin, core.M.eps); if (S.main.fin) { const F = S.main.fin.fins, m = F.mat; H.fin = sub(H.fin, 2 * plate(F.cr * 0.5), Tr, m, F.t * 0.55, 2 * m.eps); H.edge = sub(H.edge, 1.7415e-4 * Math.sqrt(at.rho / (F.t / 2)) * V0 ** 3 * 0.7 / Math.max(1, Ts - at.T) * 0.7, Ts, m, F.t, m.eps); }
    for (const k of ['tip', 'body', 'edge']) S.max[k] = Math.max(S.max[k], H[k]); S.dL = core.M.al * (H.body - 288) * (S.main.y1 - S.main.y0);
    if (nose && nose.M && H.tip > nose.M.melt && !nose.burnt) { nose.burnt = true; nose.rn = Math.min(0.08, nose.rn * 3); say('melt', { T: H.tip }); }
  }
  const soft = (m, T) => clamp(1 - 0.5 * ((T - 293) / (m.soft - 293)) ** 2 * (T > 293 ? 1 : 0), 0.02, 1);

  /* ---------- naprężenia: ściskanie i zginanie rury, wyboczenie miejscowe, trzepotanie stateczników ---------- */
  function structure(b, T) {
    const ax = rot(b.q, [0, 1, 0]), e1 = rot(b.q, [1, 0, 0]), e2 = rot(b.q, [0, 0, 1]), acc = mul(add(b.F, mul(b.gr, b.m), -1), 1 / b.m), aa = mul(b.Tq, 1 / b.It), Ld = S.load; let best = 0, Nm = 0, Mm = 0; const at = air(S.h), Dn = b.nose ? S.q * Math.PI * b.r * b.r * 0.12 : 0;
    for (let i = 0; i < NS; i++) { const y = b.y0 + (i + 0.5) / NS * (b.y1 - b.y0), u = b.core.find((k) => y >= k.y0 && y < k.y1) || b.core[0]; if (!u) return; let N = Dn, m1 = 0, m2 = 0; for (const [w, yc, hh, , uu] of b.items) { if (uu.booster) continue; const a0 = yc - hh / 2, f = clamp((yc + hh / 2 - y) / Math.max(1e-6, hh), 0, 1); if (f <= 0) continue; const ym = Math.max(y, a0) + (yc + hh / 2 - Math.max(y, a0)) / 2, m = w * f, a = add(acc, cross(aa, mul(ax, ym - b.cg))); N += m * dot(a, ax); m1 -= m * dot(a, e1) * (ym - y); m2 -= m * dot(a, e2) * (ym - y); } for (const [yf, f] of S.log || []) if (yf > y) { m1 += dot(f, e1) * (yf - y); m2 += dot(f, e2) * (yf - y); }
      const r = u.r, t = u.skin, M = Math.hypot(m1, m2), k = soft(u.M, S.heat.body), rt = r / t, kd = 1 - 0.901 * (1 - Math.exp(-Math.sqrt(rt) / 16)), pin = u.liquid ? 0.3e6 : 0, cr = Math.min(u.M.st, 0.6 * kd * u.M.E * t / r) * k, sN = N / (2 * Math.PI * r * t), sM = M / (Math.PI * r * r * t), sp = pin * r / 2 / t, v = Math.max((sN + sM - sp) / cr, (sM - sN + sp) / (u.M.st * k)); Ld.st[i] = v; if (v > best) { best = v; S.weak = y; } Nm = Math.max(Nm, N); Mm = Math.max(Mm, M); }
    Ld.util = best; Ld.N = Nm; Ld.Mb = Mm; S.max.util = Math.max(S.max.util, best);
    if (b.fin) { const F = b.fin.fins, k = soft(F.mat, S.heat.fin), AR = F.s * F.s / F.S, vf = at.a * Math.sqrt(F.mat.E * 0.385 * k * 2 * (AR + 2) * (F.t / F.cr) ** 3 / (1.337 * AR ** 3 * Math.max(1, at.p) * (F.ct / F.cr + 1))), sig = (S.finN || 0) * F.s * 0.42 / (F.cr * F.t * F.t / 6) / (F.mat.st * k); Ld.vf = vf; Ld.fin = Math.max(sig, 0); S.max.fin = Math.max(S.max.fin, sig); S.max.flut = Math.max(S.max.flut, (S.vAir || 0) / vf); F.flut = clamp((F.flut || 0) + ((S.vAir || 0) > vf ? 0.02 : -0.05), 0, 1);
      if ((sig > 1 || F.flut >= 1) && !(F.lost && F.lost.filter(Boolean).length >= 2)) { F.lost = F.lost || Array(F.n).fill(false); const i = F.lost.indexOf(false); F.lost[i] = true; b.rev++; F.flut = 0; say('fin', { n: i + 1, why: sig > 1 ? 'load' : 'flutter' }); } }
    if (best > 1 && !b.broken) breakUp(b);
  }
  function breakUp(b) { b.broken = true; say('break', { y: S.weak, u: S.load.util }); const low = b.core[0], y = Math.max(S.weak, (low.y0 + low.y1) / 2 + 0.01), hi = b.units.filter((u) => (u.y0 + u.y1) / 2 > y && !u.booster), lo = b.units.filter((u) => !hi.includes(u)); for (const u of b.units) u.on = false; if (hi.length && lo.length) { const n = part(b, hi); n.broken = true; setW(n, add(n.w, [0.31, 0, -0.42], 4)); setW(b, add(b.w, [-0.27, 0, 0.36], 2)); } S.failed = true; S.phase = 'fail'; }

  /* ---------- rozdzielanie: units odchodzą od bryły b jako nowa bryła ---------- */
  function part(b, units, dv = 0, side = null) { const w = b.w, x0 = b.x, q = b.q, n = body(units, q), ycg = b.cg; n.x = add(x0, rot(q, [0, 1, 0]), n.cg - ycg); if (units[0].off && units.every((u) => u.booster)) n.x = add(n.x, rot(q, [units[0].off[0], 0, units[0].off[1]])); n.v = add(b.v, cross(w, add(n.x, x0, -1))); b.units = b.units.filter((u) => !units.includes(u)); mass(b); limits(b); setW(b, w); setW(n, w.slice()); const d = side ? rot(q, side) : rot(q, [0, 1, 0]), mt = n.m + b.m; n.v = add(n.v, d, dv * b.m / mt); b.v = add(b.v, d, -dv * n.m / mt); n.h = alt(n.x); S.bodies.push(n); return n; }

  /* ---------- sterowanie: orbitalna ---------- */
  const eng = () => S.main.units.find((u) => u.on), G = { stage: 0, kicked: false }; S.guide = G;
  // płaszczyzna orbity: przez rakietę, z zadanym nachyleniem — liczona na bieżąco, więc wystarczy pilnować prędkości w bok
  const planeN = () => { const b = S.main, u = up(b.x), k = Si.axis, p = add(k, u, -dot(k, u)), cf = len(p), e = mul(p, 1 / cf), f = cross(u, e), al = clamp(Math.cos(D.inc * D2R) / cf, -1, 1), be = Math.sqrt(1 - al * al), n1 = add(mul(e, al), f, be), n2 = add(mul(e, al), f, -be); S.nPlane = dot(n1, S.nPlane) > dot(n2, S.nPlane) ? n1 : n2; return S.nPlane; };
  if (V.guided) { const r = [0, RE, 0], vi = Math.sqrt(MU / (RE + 185e3)), tgt = add(mul(dir, 1), [0, 0, 0]), vrot = cross(Si.W, r), vrel = Math.sqrt(vi * vi - 0); let k = vrel; for (let i = 0; i < 20; i++) k += vi - len(add(mul(tgt, k), vrot)); S.nPlane = unit(cross(r, add(mul(tgt, k), vrot))); }
  function want() {   // żądany kierunek osi
    const b = S.main, u = up(b.x), h = S.h, vA = add(b.v, wind(h), -1), n = planeN(), fwd = unit(cross(n, u)); const e = eng();
    if (S.phase === 'ascent1') { if (h < 90 || b.v[1] < 25) return u; if (!G.k0) { G.k0 = S.tm; say('kick'); } const k = D.kick * D2R * Math.min(1, (S.tm - G.k0) / 7), g = Math.acos(clamp(dot(unit(b.v), u), -1, 1)); if (!G.turn && (g > D.kick * D2R * 0.92 || S.tm - G.k0 > 26)) G.turn = true; if (!G.turn) return unit(add(mul(u, Math.cos(k)), unit(add(dir, u, -dot(dir, u))), Math.sin(k))); const vd = unit(b.v), side = unit(cross(dir, u)); return unit(add(vd, side, -dot(vd, side))); }
    if (e && (e.id === 's2')) { const O = orbit(b.x, b.v, Si), r = len(O.r), ap = RE + D.alt * 1000, pe = RE + Math.min(185, D.alt) * 1000, vt = Math.sqrt(2 * MU * (1 / pe - 1 / (pe + ap))), ve = e.eng.isp * G0, a = S.T / b.m, vh = dot(O.V, fwd), dv = Math.max(1, vt - vh), tgo = Math.max(2, b.m * ve / S.T * (1 - Math.exp(-dv / ve))); G.tgo = tgo; if (vh >= vt || (O.ap >= D.alt * 1000 && O.pe >= pe - RE - 12000 && vh > vt - 30)) { cut(e, 'seco'); return G.last || fwd; } let ar; if (tgo > 12) { ar = clamp(6 * (pe - r) / tgo ** 2 - 4 * O.vr / tgo, -8, 12); G.ar = ar; } else ar = -O.vr / Math.max(3, tgo); const s = clamp((ar + MU / r / r - vh * vh / r) / a, -0.35, 0.8), out = clamp(-dot(O.V, n) / Math.max(20, tgo) / a * 2.5, -0.3, 0.3); G.last = unit(add(add(mul(fwd, Math.sqrt(1 - s * s)), u, s), n, out)); return G.last; }
    if (S.phase === 'coast' || S.phase === 'kickburn' || S.phase === 'orbit' || S.phase === 'fall') { const O = orbit(b.x, b.v, Si); return unit(add(b.v, cross(Si.W, O.r))); }
    return G.last || unit(b.v);
  }
  function steer(b, dt, Th, e) { const w = want(), ax = rot(b.q, [0, 1, 0]), err = cross(ax, w), s = dot(ax, w), er = s < 0 ? unit(err) : err, arm = Math.max(0.3, b.cg - (e ? e.y0 : b.y0)), wx = add(b.w, ax, -dot(b.w, ax)), wn = e && e.id === 's1' ? 1.6 : 0.8, known = add(b.Tq, ax, -dot(b.Tq, ax)), tq = add(add(mul(er, b.It * wn * wn), wx, -b.It * 2 * 0.8 * wn), known, -0.95);   // moment powietrza znany z czujników — dysze go równoważą
    let lim = Th > 0 ? Th * arm * Math.sin((e.eng.gimbal || 0) * D2R) : 0; lim = Math.max(lim, S.phase === 'ascent1' ? 0 : b.It * 0.02); const m = len(tq), k = m > lim ? lim / m : 1, tt = mul(tq, k); b.Tq = add(b.Tq, tt); S.gimbal = Th > 0 ? Math.asin(clamp(len(tt) / (Th * arm), 0, 1)) / D2R : 0; if (Th > 0) { b.F = add(b.F, cross(tt, ax), 1 / arm); S.gimDir = rot([-b.q[0], -b.q[1], -b.q[2], b.q[3]], mul(cross(tt, ax), 1 / Th / arm)); if (S.log) S.log.push([e.y0, mul(cross(tt, ax), 1 / arm)]); } b.Tq = add(b.Tq, ax, -dot(b.w, ax) * b.Ir * 0.5); void dt; }
  function light(u) { u.on = true; u.t0 = S.tm; u.rev = 1; say('ignite', { u: u.id }); } function cut(u, id) { u.on = false; say(id, { v: len(S.main.v), o: S.kind === 'orbital' ? orbit(S.main.x, S.main.v, Si) : null }); G.tCut = S.tm; }

  /* ---------- przebieg lotu ---------- */
  function sequence() {
    const b = S.main, tm = S.tm, find = (id) => b.units.find((u) => u.id === id);
    if (kind === 'sounding') {
      const bs = b.units.filter((u) => u.booster); if (bs.length && bs.every((u) => !u.on) && tm > 1) { if (!G.tb) { G.tb = tm; say('boostOut', { v: len(b.v) }); } if (tm - G.tb > 0.8 && !S.failed) { for (const u of bs) { const n = part(b, [u], 3.2, [u.off[0] / 0.205, 0, u.off[1] / 0.205]); setW(n, add(n.w, rot(b.q, [-u.off[1], 0, u.off[0]]), 3)); } say('boostSep', { v: len(b.v) }); } }
      const c = find('core'); if (c && !c.on && c.prop <= 0 && !G.out) { G.out = tm; say('burnout', { v: len(b.v) }); S.phase = 'coast'; }
      if (G.out && c && (S.h > D.sepAlt * 1000 || S.vUp < 0) && tm - G.out > 2 && !S.failed) { const lo = part(b, [c], -1.2); setW(lo, add(lo.w, rot(lo.q, [1, 0, 0]), 0.15)); lo.spent = true; say('paySep'); S.phase = 'payload'; }
      if (S.vUp < 0 && !G.apo && tm > 5) { G.apo = true; say('apogee'); } if (G.apo && !G.dr && S.h < D.drogue * 1000) { G.dr = true; chute(b, 1.0, 4500, 'drogue'); } if (G.dr && !G.mn && S.h < D.main * 1000) { G.mn = true; S.chutes = S.chutes.filter((q) => q.kind !== 'drogue'); chute(b, D.chute, 9000, 'main'); }
    } else {
      const s1 = find('s1'), s2 = find('s2'), kk = find('kick'), fr = find('fair'); if (s1 && s1.prop <= 0 && !G.meco) { G.meco = tm; say('meco', { v: len(b.v) }); S.phase = 'sep'; } if (s1 && G.meco && tm - G.meco > 2.4 && !S.failed) { const lo = part(b, [s1], -2.2); lo.spent = true; say('sep1'); G.sep1 = tm; } if (s2 && G.sep1 && !G.ig2 && tm - G.sep1 > 2) { G.ig2 = tm; light(s2); S.phase = 'ascent2'; }
      if (fr && G.ig2 && S.flux < 1135) { const halves = part(b, [fr], 3); fr.half = true; fr.nose = 0; limits(halves); setW(halves, rot(b.q, [1.2, 0, 0])); halves.spent = true; say('fairing', { q: S.flux }); }
      if (s2 && s2.prop <= 0 && !G.seco) { G.seco = tm; if (G.tCut === undefined || s2.on) say('dry2', { v: len(b.v) }); S.phase = 'coast'; } if (s2 && !s2.on && G.ig2 && G.tCut > G.ig2 && !G.seco) { G.seco = tm; S.phase = 'coast'; }
      if (s2 && G.seco && tm - G.seco > 6 && !S.failed) { const lo = part(b, [s2], -1); lo.spent = true; say('sep2'); G.sep2 = tm; }
      if (kk && G.sep2 && !G.done && !S.failed) { const O = orbit(b.x, b.v, Si); if (!G.burnK && kk.prop > 0 && O.pe < D.alt * 1000 - 8000 && O.ap > 120e3) { const vc = Math.sqrt(MU / (RE + O.ap)), va = Math.sqrt(MU * (2 / (RE + O.ap) - 1 / O.a)), dv = Math.max(0, vc - va), tb = b.m * kk.eng.isp * G0 / kk.eng.Fv * (1 - Math.exp(-dv / kk.eng.isp / G0)); G.kdv = dv; const n = Math.sqrt(MU / O.a ** 3), cE = clamp((1 - len(O.r) / O.a) / Math.max(1e-6, O.e), -1, 1), E = O.vr >= 0 ? Math.acos(cE) : 2 * Math.PI - Math.acos(cE), Mn = E - O.e * Math.sin(E), tA = ((Math.PI - Mn + 2 * Math.PI) % (2 * Math.PI)) / n; G.tA = tA; if (tA < tb / 2 && O.vr > -30) { G.burnK = tm; light(kk); S.phase = 'kickburn'; } }
        if (G.burnK && kk.on) { const Q = orbit(b.x, b.v, Si); if (Q.pe > D.alt * 1000 - 6000 || Q.e < 0.0006 || Q.ap - Q.pe > (G.dA ?? 1e12) + 500) { cut(kk, 'kickOut'); G.done = true; S.phase = 'orbit'; } G.dA = Math.min(G.dA ?? 1e12, Q.ap - Q.pe); } else if (G.burnK && kk.prop <= 0) { G.done = true; S.phase = 'orbit'; } else if (!G.burnK && O.pe >= D.alt * 1000 - 8000) { G.done = true; S.phase = 'orbit'; }
        if (G.done && !G.dep) { G.dep = tm; } } if (G.dep && !G.sat && tm - G.dep > 20) { G.sat = true; const O = orbit(b.x, b.v, Si); if (O.pe > 120e3) say('orbit', { o: O }); else { say('subOrb', { o: O }); S.phase = 'fall'; } }
    }
  }
  function chute(b, d, Fmax, kind) { const A = Math.PI * d * d / 4; S.chutes.push({ body: b, kind, d, A, open: 0, F: 0, Fmax, dir: [0, 1, 0] }); say(kind, { v: len(b.v) }); }
  function chuteForce(c, h, dt) { const b = c.body, p = point(b, b.y0), u = add(velAt(b, p), wind(h), -1), v = len(u), at = air(h); c.open = Math.min(1, c.open + dt * Math.max(2, v) / (8 * c.d)); const F = 0.5 * at.rho * v * v * (c.kind === 'drogue' ? 0.55 : 0.8) * c.A * c.open ** 2; c.F = F; c.dir = mul(u, -1 / (v || 1)); if (F > c.Fmax) { c.torn = true; say('torn', { F, v }); return; } push(b, p, mul(c.dir, Math.min(F, b.m * v / dt * 0.5))); b.L = mul(b.L, Math.exp(-dt * 1.2)); }

  /* ---------- krok ---------- */
  S.ignite = () => { if (S.phase !== 'pad') return; S.tm = 0; S.phase = V.guided ? 'ascent1' : 'boost'; for (const u of V.units) if (u.booster || u.id === 'core' || u.id === 's1') light(u); S.events.splice(1); S.events[0].id = 'liftoff'; };
  let cnt = 0;
  function integrate(b, dt) { b.v = add(b.v, b.F, dt / b.m); b.x = add(b.x, b.v, dt); b.L = add(b.L, add(b.Tq, cross(Si.W, b.L), -1), dt); b.w = omega(b); const m = len(b.w); if (m > 200) { b.L = mul(b.L, 200 / m); b.w = mul(b.w, 200 / m); } const [x, y, z, w] = b.q, a = b.w[0] * dt / 2, c = b.w[1] * dt / 2, d = b.w[2] * dt / 2, q = [x + a * w + c * z - d * y, y + c * w + d * x - a * z, z + d * w + a * y - c * x, w - a * x - c * y - d * z], n = Math.hypot(...q); b.q = q.map((k) => k / n); }
  /** jeden krok; zwraca jego długość (krótki w gęstym powietrzu, długi w kosmosie) */
  S.step = (cap = 1) => {
    if (S.phase === 'pad') { S.t += 0.02; return 0.02; } const b = S.main; S.h = alt(b.x); const thick = Math.max(...S.bodies.map((c) => (c.gone ? 0 : c.q0 || 0))), any = b.units.some((u) => u.on), solo = S.h > 120e3 && (S.phase === 'orbit' || S.phase === 'coast' || S.phase === 'fall'); let dt = Math.min(cap, any ? (S.h < 60e3 ? 0.004 : 0.01) : thick > 20 ? 0.004 : thick > 0.05 ? 0.02 : solo && !S.bodies.some((c) => !c.gone && c !== b && alt(c.x) < 150e3) ? 0.5 : 0.05); if (any && S.phase === 'kickburn') dt = Math.min(cap, 0.05); S.t += dt; S.tm += dt; cnt++;
    let Tall = 0, e = null; for (const c of S.bodies) { if (c.gone) continue; c.h = alt(c.x); c.gr = gravity(c.x, c.v, Si); c.w = omega(c); c.F = mul(c.gr, c.m); c.Tq = [0, 0, 0]; }
    const at = air(S.h), ax = rot(b.q, [0, 1, 0]);
    for (const u of b.units) if (u.on) { const E = u.eng, f = 1 - u.prop / u.p0, tb = S.tm - u.t0; let k = Math.min(1, tb / (u.solid ? 0.08 : 0.5)); if (E.fade) k *= 1 + E.fade * (0.5 - f); if (E.throttle) { const g = S.T / b.m / G0; let th = S.q > 20e3 && S.M > 0.75 && S.M < 1.8 ? D.throttle / 100 : 1; if (g > 7 && f > 0.5) th = Math.min(th, 0.8); S.thr += clamp(th - S.thr, -dt * 0.4, dt * 0.4); k *= S.thr; } else if (V.guided && u.id === 's2' && S.T / b.m > 6.5 * G0) k *= 6.5 * G0 * b.m / S.T; const T = Math.max(0, E.Fv * k - at.p * E.ae), md = E.Fv * k / (E.isp * G0); u.T = T; Tall += T; if (!u.booster) e = u; push(b, point(b, u.y0, u.off), mul(ax, T)); const da = b.cg - u.y0; b.Tq = add(b.Tq, add(b.w, ax, -dot(b.w, ax)), -md * da * da * 0.6); u.prop = Math.max(0, u.prop - md * dt); if (u.prop <= 0) { u.on = false; b.rev += 0; } }
    S.T = Tall; if (any) mass(b); S.air = at; S.flux = 0.5 * at.rho * (S.vAir || 0) ** 3;
    if (!S.free) { const vr = dot(b.v, rail), a = dot(b.F, rail) / b.m, s = dot(add(b.x, b.pad0, -1), rail), v1 = Math.max(0, vr + a * dt); b.x = add(b.x, rail, v1 * dt); b.v = mul(rail, v1); S.acc = a / G0; S.vUp = b.v[1]; aero(b, S.h, true); if (s >= V.rail + (V.guided ? 0.5 : -1.5)) { S.free = true; S.railV = v1; say('rail', { v: v1 }); } sequence(); return dt; }
    aero(b, S.h, true); if (V.guided && !S.failed) steer(b, dt, Tall, e); for (const c of S.bodies) if (c !== b && !c.gone) aero(c, c.h, false); for (const c of S.chutes) if (!c.torn && !c.body.gone) chuteForce(c, c.body.h, dt);
    if (cnt % 5 === 0) { if (S.q > 1 || S.heat.tip > 300) heatStep(dt * 5, at, S.h); if ((S.q > 50 || any) && !S.failed) structure(b, Tall); else S.load.util *= 0.9; }
    const sf = add(b.F, b.gr, -b.m); S.acc = len(sf) / b.m / G0; S.accAx = dot(sf, ax) / b.m / G0;
    for (const c of S.bodies) if (!c.gone) { integrate(c, dt); if (c !== b && c.h > 86e3 && c.spent && S.phase === 'orbit' && c.h > 2e6) c.gone = true; if (alt(c.x) <= 0) { c.gone = true; c.vHit = len(c.v); c.x = add(c.x, up(c.x), -alt(c.x)); say('hit', { u: c.units[0].id, v: c.vHit, main: c === b, d: ground(c.x) }); if (c === b) { S.phase = 'landed'; S.done = true; } } }
    S.h = alt(b.x); const u = up(b.x); S.vUp = dot(b.v, u); S.v = len(b.v); const X = S.max; if (S.h > X.h) { X.h = S.h; X.th = S.tm; } X.v = Math.max(X.v, S.v); X.M = Math.max(X.M, S.h < 86e3 ? S.M : 0); if (S.q > X.q) { X.q = S.q; X.qh = S.h; X.qt = S.tm; } if (!G.dr) X.a = Math.max(X.a, S.acc); X.range = Math.max(X.range, ground(b.x)); if (S.acc < 1e-3 * 10 && S.h > 60e3) S.ug = (S.ug || 0) + dt;
    if (S.tm >= S.trackT) { S.trackT = S.tm + (S.tm < 700 ? 1 : 10); S.track.push([S.tm, S.h, S.v, ...Si.geo(b.x), S.q, S.acc, S.M, S.load.util, S.heat.tip, ground(b.x)]); } sequence(); return dt;
  };
  const ground = (x) => Math.atan2(Math.hypot(x[0], x[2]), x[1] + RE) * RE; S.ground = ground; S.orbit = () => orbit(S.main.x, S.main.v, Si);
  S.advance = (sec) => { let left = sec; while (left > 1e-9 && !S.done) left -= S.step(left); return S; }; S.want = want; S.pn = planeN; return S;
}
/** cały lot: do lądowania albo na orbitę (do końca pracy) */
export function flyAll(kind, D, tMax = 9000) { const S = createLaunch(kind, D); S.ignite(); while (!S.done && S.tm < tMax && !(kind === 'orbital' && (S.guide.sat || (S.guide.tCut && !S.guide.sep2 && S.failed)))) S.step(); return S; }
