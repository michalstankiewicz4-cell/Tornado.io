/* Silnik spalinowy — praca (js/behaviors/engine/engine.js; bez Three.js). Opis, źródła, założenia: docs/labs/engine.md.
   Mechanika: wał, korbowód i tłok to osobne bryły w płaszczyźnie cylindra; łożysko korbowe i sworzeń to więzy (mnożniki Lagrange'a —
   od razu dają obciążenia łożysk), tłok ma prawdziwy luz w cylindrze i może się w nim przechylać. Zawory mają masę i sprężynę i mogą
   oderwać się od krzywki. Gaz: jedna strefa, bilans masy i energii, przepływy przez zawory, spalanie Wiebego, ciepło Woschniego.
   createEngine({ mass, has }) → en: { set, step(dt), pull(), state, th, … } */
import { E, camLift } from './data.js';
const R = 287, TAU = Math.PI * 2, P0 = 101325, D2R = Math.PI / 180;
export const gammaOf = (T) => Math.max(1.24, 1.405 - 6.5e-5 * T);
// przepływ przez otwór (sprężysty, z dławieniem): kg/s od p1 do p2
function orifice(CdA, p1, T1, p2, g) { if (p2 >= p1) return 0; const pr = Math.max(p2 / p1, (2 / (g + 1)) ** (g / (g - 1))); return CdA * p1 / Math.sqrt(R * T1) * Math.sqrt(Math.max(0, 2 * g / (g - 1) * (pr ** (2 / g) - pr ** ((g + 1) / g)))); }

export const MASS = { piston: 0.195, pistonJ: 9e-5, rod: 0.140, rodA: 0.026, rodJ: 1.9e-4, crankJ: 0.0142, valve: 0.074 };
/* Zużycie: starcie = współczynnik × nacisk × droga × udział styku bez filmu olejowego (prawo Archarda).
   d — tłok [m]: płaszcz −x góra, −x dół, +x góra, +x dół, boki głowicy −x, +x; crown — trwałe ugięcie denka [m]; bore — ściana cylindra w BINS pasach od dołu do góry: [strona −x, strona +x, wokół
   (pierścienie)]; scuff — zatarcia 0…1; h — przepracowane godziny */
export const BINS = 40, BORE0 = 56e-3, BORE1 = E.deck, WEAR = { skirt: 7e-14, bore: 3e-14, ring: 4e-14, scuff: 1e-9, maxSkirt: 1.1e-3, maxBore: 1.5e-3, yieldSkirt: 3e5, yieldBore: 6e5, crownYield: 130e6, maxCrown: 5e-3 };   // yield — siła, od której styk (ok. 3 cm²) wgniata się trwale: twardość 100 i 200 HB
export const newWear = () => ({ d: [0, 0, 0, 0, 0, 0], crown: 0, bore: new Float64Array(BINS * 3), scuff: 0, h: 0 });
export const binOf = (y) => Math.max(0, Math.min(BINS - 1, Math.floor((y - BORE0) / (BORE1 - BORE0) * BINS)));
export function createEngine({ mass = {}, wear = newWear() } = {}) {
  const M = { ...MASS, ...mass }, r = E.r, L = E.rod, a = M.rodA, b = L - a, A = E.A;
  const C = { throttle: 1, rpmSet: E.rated, governor: true, load: 0, spark: E.spark, gapIn: E.valve.in.gap, gapEx: E.valve.ex.gap, ignition: true, T0: 293, clear: E.clearance, wear: false, wearX: 1, softP: 1, softB: 1,   // clear — luz tłoka na średnicy, na zimno [m]; wear — licz ścieranie, wearX — ile razy szybciej; softP, softB — ile razy bardziej miękki tłok i cylinder
     has: { rings: true, gasket: true, plug: true, muffler: true, filter: true, fan: true, carb: true } };
  const S = { t: 0, th: 8 * D2R, w: 0, cyc: 8 * D2R, cycAbs: 8 * D2R, prevDeg: 8, steps: 0 };   // cyc — kąt w cyklu 0…4π (0 = GMP suwu pracy); th = cyc modulo obrót
  const phi0 = (th) => Math.asin(r * Math.sin(th) / L);
  const rod = { x: 0, y: 0, p: 0, vx: 0, vy: 0, w: 0 }, pis = { x: 0, y: 0, p: 0, vx: 0, vy: 0, w: 0 };
  function place() { const s = Math.sin(S.th), c = Math.cos(S.th), f = phi0(S.th); rod.p = f; rod.x = r * s - a * Math.sin(f); rod.y = r * c + a * Math.cos(f); pis.x = 0; pis.y = r * c + L * Math.cos(f); pis.p = 0; for (const q of [rod, pis]) q.vx = q.vy = q.w = 0; }
  place();
  const vol = () => E.Vc + A * (r + L - pis.y) + (C.wear ? Math.PI * E.crownR ** 2 * wear.crown / 3 : 0);   // ugięte denko powiększa komorę
  const G = { m: 0, T: 320, fresh: 0, p: P0, burn: null, q: 0, x: 0 }, I = { m: 0, T: 298, p: P0, fresh: 1 }, X = { m: 0, T: 600, p: P0 };
  G.m = P0 * vol() / (R * G.T); I.m = P0 * E.vPlenum / (R * I.T); X.m = P0 * E.vMuffler / (R * X.T); G.fresh = 0;
  const valves = { in: { s: 0, v: 0, lift: 0 }, ex: { s: 0, v: 0, lift: 0 } }, T = { head: 293, cyl: 293, oil: 293, ex: 293, pis: 293 };
  const F = { side: 0, crank: 0, pin: 0, main: 0, torque: 0, fric: 0, ring: 0, seize: 0, clear: E.clearance }, ST = { rope: 0, on: false }, stat = { rpm: 0, torque: 0, power: 0, imep: 0, pmax: 0, brake: 0, fuel: 0, slap: 0, tilt: 0, thr: 1, cycles: 0, misfire: 0, ve: 0, float: 0 };
  let acc = { wi: 0, wb: 0, pmax: 0, fuel: 0, air: 0, slap: 0, tilt: 0, t: 0 }, gov = 1, rnd = 12345; const rand = () => { rnd = (Math.imul(rnd, 1664525) + 1013904223) >>> 0; return rnd / 4294967296; };
  const trace = { p: new Float32Array(720), v: new Float32Array(720), last: -1 };

  // zawór: masa zredukowana na zaworze, sprężyna, dźwigienka o sztywności styku; krzywka tylko pcha
  function valveStep(V, which, dt, decomp) {
    const gap = which === 'in' ? C.gapIn : C.gapEx, [l] = camLift(which, S.cyc / D2R); const k = 2.2e6, c = 140; let up = l * E.cam.ratio - gap; if (decomp) up = Math.max(up, decomp);
    const spring = 49 + 5000 * V.s, N = Math.max(0, k * (up - V.s) + c * (V.cam === undefined ? 0 : ((up - V.cam) / dt - V.v))); V.cam = up; V.tappet = Math.max(l, (up + gap) / E.cam.ratio); let f = (up > V.s ? N : 0) - spring; if (V.s <= 0) f += Math.max(0, -V.s * 6e6 - V.v * 220);
    V.N = up > V.s ? N : 0; V.v += f / M.valve * dt; V.s += V.v * dt; V.lift = Math.max(0, V.s); V.float = V.s > Math.max(0, up) + 0.15e-3 && V.s > 0.4e-3;
  }
  const area = (v, s) => Math.min(Math.PI * v.d * 0.86 * s * 0.74, Math.PI / 4 * (v.d * 0.80) ** 2 - Math.PI / 4 * v.stem ** 2);

  function gas(dt, dV) {
    const V = vol(), g = gammaOf(G.T), cv = R / (g - 1), deg = S.cyc / D2R, rpm = S.w * 60 / TAU; G.V = V; G.p = G.m * R * G.T / V; let dU = -G.p * dV, dm = 0, dF = 0; const w = Math.abs(S.w);
    const ff = G.fresh / G.m;
    // dopływ: gaźnik → kolektor → zawór ssący (przepływ w obie strony)
    const thr = C.governor ? gov : C.throttle; stat.thr = thr; const At = (0.006 + 0.994 * thr ** 1.5) * Math.PI / 4 * E.vThrottle ** 2 * 0.78 * (C.has.filter ? 0.93 : 1); I.p = I.m * R * I.T / E.vPlenum; let mi = orifice(At, P0, C.T0, I.p, 1.4); if (I.p > P0) mi = -orifice(At, I.p, I.T, P0, 1.4);
    const Ai = area(E.valve.in, valves.in.lift) * 0.62; let fi = orifice(Ai, I.p, I.T, G.p, 1.4); if (G.p > I.p) fi = -orifice(Ai, G.p, G.T, I.p, g);
    const Ae = area(E.valve.ex, valves.ex.lift) * 0.66; X.p = C.has.muffler ? X.m * R * X.T / E.vMuffler : P0; let fe = orifice(Ae, G.p, G.T, X.p, g); if (X.p > G.p) fe = -orifice(Ae, X.p, X.T, G.p, 1.35);
    // nieszczelności: zamki pierścieni, brak pierścieni, brak uszczelki, otwór świecy
    // tłok przechylony w luzie odchyla pierścienie od ścianki — szczelina = średnica × wysokość pierścienia × kąt
    const gapA = Math.max(0, F.clear) / 2, leak = (C.has.rings ? 0.35e-6 + (E.ringGap + (C.wear ? 2 * Math.PI * wear.bore[binOf(pis.y + 24.7e-3) * 3 + 2] : 0)) * gapA + E.bore * E.rings[0] * Math.abs(pis.p) : 6e-6 + Math.PI * E.bore * gapA) + (C.has.gasket ? 0 : 38e-6) + (C.has.plug ? 0 : 95e-6); let fl = orifice(leak * 0.7, G.p, G.T, P0, g); if (G.p < P0) fl = -orifice(leak * 0.7, P0, C.T0, G.p, 1.4);
    const cp = (Tq) => { const q = gammaOf(Tq); return R * q / (q - 1); };
    dm = (fi - fe - fl) * dt; dU += ((fi > 0 ? fi * cp(I.T) * I.T : fi * cp(G.T) * G.T) - (fe > 0 ? fe * cp(G.T) * G.T : fe * cp(X.T) * X.T) - (fl > 0 ? fl * cp(G.T) * G.T : fl * cp(C.T0) * C.T0)) * dt;
    dF = ((fi > 0 ? fi * I.fresh : fi * ff) - Math.max(0, fe) * ff - Math.max(0, fl) * ff) * dt;
    { const inT = mi > 0 ? C.T0 : I.T, d = (mi - fi) * dt, cvi = 718, wall = 14 * 0.006 * (Math.min(360, T.head) - I.T); I.T += ((mi > 0 ? mi * 1005 * inT : mi * 1005 * I.T) - (fi > 0 ? fi * 1005 * I.T : fi * 1005 * G.T) + wall - cvi * I.T * (mi - fi)) * dt / (I.m * cvi); const fr = I.fresh * I.m + (Math.max(0, mi) * (C.has.carb ? 1 : 0) + Math.min(0, mi) * I.fresh - Math.max(0, fi) * I.fresh - Math.min(0, fi) * ff) * dt; I.m = Math.max(1e-6, I.m + d); I.fresh = Math.min(1, Math.max(0, fr / I.m)); }
    if (C.has.muffler) { let mo = orifice(E.aMuffler * 0.7, X.p, X.T, P0, 1.35); if (X.p < P0) mo = -orifice(E.aMuffler * 0.7, P0, 500, X.p, 1.35); const cvx = 850, cpx = 1137; X.T += ((fe > 0 ? fe * cpx * G.T : fe * cpx * X.T) - (mo > 0 ? mo * cpx * X.T : mo * cpx * 500) - 9 * (X.T - T.ex) * 0.12 - cvx * X.T * (fe - mo)) * dt / (X.m * cvx); X.T = Math.min(1600, Math.max(280, X.T)); X.m = Math.max(1e-6, X.m + (fe - mo) * dt); } else { X.T = G.T; }
    T.ex += dt * (fe > 0 ? fe * 1137 * (G.T - T.ex) * 0.25 : 0) / 380 - dt * 1.1 * (T.ex - C.T0) / 380 * (1 + w * 0.004);
    // zapłon i spalanie (Wiebe a = 5, m = 2)
    const sp = 720 - C.spark, near = deg >= sp && S.prevDeg < sp && deg - S.prevDeg < 90; if (near) { G.burn = null; const ok = C.ignition && C.has.plug && S.w > 8 && ff > 0.45 && G.p > 1.6e5; if (ok) { const res = 1 - ff; G.burn = { from: S.cycAbs, dur: (44 + 5 * Math.sqrt(Math.max(0, rpm) / 1000) + 85 * res ** 1.5) * (0.94 + 0.12 * rand()), m0: G.fresh, x: 0, delay: 5 + 3 * rand() + 14 * res }; stat.miss = 0; } else if (S.w > 20) stat.misfire++; }
    G.q = 0; if (G.burn) { const B = G.burn, x = ((S.cycAbs - B.from) / D2R - B.delay) / B.dur; if (x > 0) { const y = x >= 1.25 ? 1 : 1 - Math.exp(-5 * x ** 3), d = Math.max(0, y - B.x); B.x = y; const burnt = Math.min(G.fresh, B.m0 * d); G.fresh -= burnt; G.q = burnt * 2.72e6 * 0.94; dU += G.q; acc.fuel += burnt / 13.8; if (x >= 1.25) G.burn = null; } }
    // ciepło do ścianek: Woschni, h = 3,26 B^−0,2 p^0,8 T^−0,55 w^0,8 (p w kPa)
    const Sp = 2 * E.stroke * w / TAU, wg = 2.28 * Sp + (G.x || G.burn ? 3.24e-3 * E.Vd * 330 / (P0 * 1.0 * (E.Vd + E.Vc)) * Math.max(0, G.p - P0 * ((E.Vd + E.Vc) / V) ** 1.3) : 0) + 0.3, h = 3.26 * E.bore ** -0.2 * (G.p / 1000) ** 0.8 * G.T ** -0.55 * wg ** 0.8, Ah = 2 * A * 1.12, Ac = Math.PI * E.bore * Math.max(0, r + L - pis.y), Qh = h * Ah * (G.T - T.head), Qc = h * Ac * (G.T - T.cyl); dU -= (Qh + Qc) * dt;
    const cool = (C.has.fan ? 1.3 + 0.019 * w : 1.8); T.head += dt * (Qh - cool * (T.head - C.T0) - 5 * (T.head - T.cyl)) / 900; T.cyl += dt * (Qc + 5 * (T.head - T.cyl) - cool * 0.8 * (T.cyl - C.T0) + Math.abs(F.ring * pis.vy)) / 1500; { const hot = 0.3 * Qh / 2.24, rub = F.seize * Math.abs(pis.vy); T.pis += dt * (hot + 0.5 * rub - 12 * (T.pis - T.cyl)) / 60; }   // płaszcz tłoka: ciepło z denka i tarcia, oddawane ściance
    T.oil += dt * (3 * (T.cyl - T.oil) - 1.6 * (T.oil - C.T0)) / 1100;
    const U = G.m * cv * G.T + dU; G.m = Math.max(1e-7, G.m + dm); G.fresh = Math.min(G.m, Math.max(0, G.fresh + dF)); G.T = Math.min(3200, Math.max(200, U / (G.m * cv))); G.p = G.m * R * G.T / V; if (fi > 0) acc.air += fi * dt;
  }

  const Mx = Array.from({ length: 4 }, () => new Float64Array(5));
  function solve4() { for (let i = 0; i < 4; i++) { let p = i; for (let k = i + 1; k < 4; k++) if (Math.abs(Mx[k][i]) > Math.abs(Mx[p][i])) p = k; if (p !== i) { const t = Mx[i]; Mx[i] = Mx[p]; Mx[p] = t; } for (let k = i + 1; k < 4; k++) { const f = Mx[k][i] / Mx[i][i]; for (let j = i; j < 5; j++) Mx[k][j] -= f * Mx[i][j]; } } const o = [0, 0, 0, 0]; for (let i = 3; i >= 0; i--) { let s = Mx[i][4]; for (let j = i + 1; j < 4; j++) s -= Mx[i][j] * o[j]; o[i] = s / Mx[i][i]; } return o; }
  const mr = 1 / M.rod, Jr = 1 / M.rodJ, mp = 1 / M.piston;
  function step(dt) {
    S.t += dt; S.steps++; const s = Math.sin(S.th), c = Math.cos(S.th), sf = Math.sin(rod.p), cf = Math.cos(rod.p), w = S.w, rpm = w * 60 / TAU, Jc = 1 / M.crankJ;
    // regulator odśrodkowy: ciężarki kontra sprężyna — obroty spadają o ok. 10 % od biegu luzem do pełnego otwarcia
    if (C.governor) { const want = Math.max(0, Math.min(1, (1.07 - rpm / C.rpmSet) / 0.1)); gov += (want - gov) * Math.min(1, dt / 0.03); }
    // odprężnik na wałku rozrządu: przy małych obrotach garb uchyla zawór wydechowy na początku sprężania; ciężarek chowa go po rozruchu
    const bump = Math.max(0, 1 - ((S.cyc / D2R - 625) / 45) ** 2), hold = Math.max(0, Math.min(1, (700 - rpm) / 150));
    valveStep(valves.in, 'in', dt); valveStep(valves.ex, 'ex', dt, C.has.decomp !== false ? 0.8e-3 * bump * bump * hold : 0);
    const dV = -A * pis.vy * dt; gas(dt, dV);
    /* siły: gaz, pierścienie, styk płaszcza tłoka ze ścianką (u góry i u dołu), łożyska, wentylator, hamulec, linka */
    let fy = -(G.p - P0) * A, fx = 0, tp = 0; const v = pis.vy, sv = Math.tanh(v / 0.05), visc = 1 + 2.2 * Math.exp(-(T.oil - 293) / 35), ringN = C.has.rings ? 62 + Math.max(0, G.p - P0) * Math.PI * E.bore * E.rings[0] * 0.55 : 0, muR = 0.05 + 0.07 * Math.exp(-Math.abs(v) / 0.6); F.ring = -sv * ringN * muR - 5.5 * visc * v; fy += F.ring; F.side = 0;
    // luz na gorąco: tłok i cylinder z aluminium rozszerzają się tak samo, ale tłok jest cieplejszy; luz ujemny — zatarcie
    F.clear = C.clear - 17.5e-6 * E.bore * (T.pis - T.cyl); F.seize = F.clear < 0 ? -F.clear * 2.4e8 * 0.13 : 0; fy -= Math.tanh(v / 0.03) * F.seize;
    const Wx = C.wear ? C.wearX * dt : 0, av = Math.abs(v), dry = 0.12 + 0.88 * Math.exp(-av / 0.7);   // przy zwrotach tłoka film olejowy znika
    for (let e = 0; e < 3; e++) { const yk = e === 0 ? E.skirtT : e === 1 ? E.skirtB : E.land, x = pis.x - yk * pis.p, vx = pis.vx - yk * pis.w, sd = x < 0 ? 0 : 1, q = e < 2 ? sd * 2 + e : 4 + sd, bn = binOf(pis.y + yk) * 3, g = Math.max(0, F.clear) / 2 + (e === 2 ? E.landGap : 0) + (C.wear ? wear.d[q] + wear.bore[bn + sd] + wear.bore[bn + 2] : 0), pen = Math.abs(x) - g;
      if (pen > 0) { const sg = Math.sign(x), Np = WEAR.yieldSkirt / C.softP, Nb = WEAR.yieldBore / C.softB; let N = Math.max(0, 6e7 * pen + 900 * vx * sg);
        // nacisk ponad twardość: materiał płynie — nadmiar wgłębienia zostaje na stałe w miększej części
        if (C.wear && N > Math.min(Np, Nb)) { const lim = Math.min(Np, Nb), dd = Math.min(pen, (N - lim) / 6e7); if (Np <= Nb) wear.d[q] = Math.min(WEAR.maxSkirt, wear.d[q] + dd); else for (let j = -3; j <= 3; j++) { const b = bn / 3 + j; if (b >= 0 && b < BINS) wear.bore[b * 3 + sd] = Math.min(WEAR.maxBore, wear.bore[b * 3 + sd] + dd * (1 - j * j / 12)); } if ((Np <= Nb ? wear.d[q] < WEAR.maxSkirt : wear.bore[bn + sd] < WEAR.maxBore)) N = lim; }
        fx -= sg * N; tp += sg * N * yk; const fr = -sv * N * (0.03 + 0.05 * Math.exp(-av / 0.4)); fy += fr; F.side += sg * N; if (vx * sg > 0.02) acc.slap = Math.max(acc.slap, vx * sg);
        if (Wx) { const J = N * av * dry * Wx; wear.d[q] = Math.min(WEAR.maxSkirt, wear.d[q] + WEAR.skirt * C.softP * J); wear.bore[bn + sd] = Math.min(WEAR.maxBore, wear.bore[bn + sd] + WEAR.bore * C.softB * J * BINS / 14); } } }
    acc.tilt = Math.max(acc.tilt, Math.abs(pis.p));
    // denko: płyta utwierdzona na obwodzie; powyżej nośności granicznej p = 2,81 σ (t/R)² płynie, a ugięta coraz bardziej usztywnia się jak błona
    if (C.wear && wear.crown < WEAR.maxCrown) { const pl = 2.81 * WEAR.crownYield / C.softP * (E.crownT / E.crownR) ** 2 * (1 + 2 * wear.crown / E.crownT), over = (G.p - P0) / pl - 1; if (over > 0) wear.crown = Math.min(WEAR.maxCrown, wear.crown + Math.min(3, over) * 0.05 * dt); }
    if (Wx) { wear.h += Wx / 3600; if (C.has.rings) { const bn = binOf(pis.y + 24.7e-3) * 3 + 2; wear.bore[bn] = Math.min(WEAR.maxBore, wear.bore[bn] + WEAR.ring * C.softB * ringN * av * dry * Wx * BINS / 14); }
      if (F.seize) { const J = F.seize * av * dt; wear.scuff = Math.min(1, wear.scuff + J * 1.2e-4); for (let e = 0; e < 4; e++) wear.d[e] = Math.min(WEAR.maxSkirt, wear.d[e] + WEAR.scuff * J); } }   // zacieranie: w czasie rzeczywistym, bez przyspieszenia
    const wS = Math.tanh(w / 2), Tf = wS * (0.22 + 0.003 * F.main * E.journal / 2) + 0.0009 * visc * w + (C.has.fan ? 2.6e-6 * w * w * wS : 0);   // uszczelniacze i rozrząd, łożyska, olej, wentylator
    let Ts = 0; if (ST.on) { const rs = 0.055; if (ST.rope < 1.15) { const vr = w * rs; Ts = Math.max(0, 260 * (1 - vr / 4.6)) * rs; ST.rope += Math.max(0, vr) * dt; ST.force = Ts / rs; } else { ST.on = false; } }
    const cl = Math.max(0, Math.min(1, (rpm - 1000) / 300)), brake = C.load * cl * cl * (3 - 2 * cl);   // obciążenie przez sprzęgło odśrodkowe: 1000–1300 obr/min
    stat.brake = brake; const tc = Ts - Tf - brake;
    F.fric = Tf;
    // więzy: przyspieszenia C1–C2 (czop korbowy), C3–C4 (sworzeń); lambda = siły w łożyskach
    const J1 = a * cf, J2 = a * sf, K1 = -b * cf, K2 = -b * sf, c1 = -r * c, c2 = r * s, ft = 0, gx = 0, gy = -9.81;
    const kb = 0.12 / dt, C1 = rod.x + a * sf - r * s, C2 = rod.y - a * cf - r * c, C3 = rod.x - b * sf - pis.x, C4 = rod.y + b * cf - pis.y;
    const V1 = rod.vx + J1 * rod.w + c1 * w, V2 = rod.vy + J2 * rod.w + c2 * w, V3 = rod.vx + K1 * rod.w - pis.vx, V4 = rod.vy + K2 * rod.w - pis.vy, w2 = rod.w * rod.w;
    const g1 = -a * sf * w2 + r * s * w * w, g2 = a * cf * w2 + r * c * w * w, g3 = b * sf * w2, g4 = -b * cf * w2, apx = fx * mp + gx, apy = fy * mp + gy, al = tc * Jc;
    const J = [[1, 0, J1, 0, 0, c1], [0, 1, J2, 0, 0, c2], [1, 0, K1, -1, 0, 0], [0, 1, K2, 0, -1, 0]], W = [mr, mr, Jr, mp, mp, Jc], a0 = [gx, gy, ft, apx, apy, al], gd = [g1 + 2 * kb * V1 + kb * kb * C1, g2 + 2 * kb * V2 + kb * kb * C2, g3 + 2 * kb * V3 + kb * kb * C3, g4 + 2 * kb * V4 + kb * kb * C4];
    for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) { let q = 0; for (let k = 0; k < 6; k++) q += J[i][k] * W[k] * J[j][k]; Mx[i][j] = q; } let q = gd[i]; for (let k = 0; k < 6; k++) q += J[i][k] * a0[k]; Mx[i][4] = -q; }
    const l = solve4(), q = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < 6; k++) { let f = 0; for (let i = 0; i < 4; i++) f += J[i][k] * l[i]; q[k] = a0[k] + W[k] * f; }
    rod.vx += q[0] * dt; rod.vy += q[1] * dt; rod.w += q[2] * dt; pis.vx += q[3] * dt; pis.vy += q[4] * dt; S.w += q[5] * dt; pis.w += tp / M.pistonJ * dt - pis.w * 60 * dt;
    rod.x += rod.vx * dt; rod.y += rod.vy * dt; rod.p += rod.w * dt; pis.x += pis.vx * dt; pis.y += pis.vy * dt; pis.p += pis.w * dt; S.prevDeg = S.cyc / D2R; S.th += S.w * dt; S.cyc += S.w * dt; S.cycAbs += S.w * dt;
    F.crank = Math.hypot(l[0], l[1]); F.pin = Math.hypot(l[2], l[3]); F.main += (F.crank - F.main) * Math.min(1, dt * 2000); F.lx = l[0]; F.ly = l[1]; F.torque = (l[0] * c1 + l[1] * c2);
    acc.wi += (G.p - P0) * dV; acc.wb += brake * S.w * dt; acc.pmax = Math.max(acc.pmax, G.p); acc.t += dt; stat.float = Math.max(stat.float * (1 - dt * 5), valves.in.float || valves.ex.float ? 1 : 0);
    if (S.w >= 0) { const d0 = Math.floor(S.cyc / D2R); if (d0 !== trace.last) { trace.last = d0; const i = ((d0 % 720) + 720) % 720; trace.p[i] = G.p; trace.v[i] = G.V; } }
    if (S.cyc >= 4 * Math.PI) { S.cyc -= 4 * Math.PI; stat.cycles++; stat.imep = acc.wi / E.Vd; stat.pmax = acc.pmax; stat.torque = acc.wi / (4 * Math.PI) ; stat.brakeW = acc.wb / acc.t; stat.power = acc.wb / acc.t; stat.fuel = acc.fuel / acc.t; stat.ve = acc.air / (1.204 * E.Vd); stat.slap = acc.slap; stat.tilt = acc.tilt; acc = { wi: 0, wb: 0, pmax: 0, fuel: 0, air: 0, slap: 0, tilt: 0, t: 0 }; }
    if (S.cyc < 0) { S.cyc += 4 * Math.PI; S.prevDeg = 720; }
    stat.rpm += (rpm - stat.rpm) * Math.min(1, dt * 12); return S;
  }
  return { S, C, wear, G, I, X, T, F, ST, stat, valves, rod, pis, trace, M, vol, step, place, pull() { ST.on = true; ST.rope = 0; }, gapOf: () => Math.max(Math.abs(rod.x + a * Math.sin(rod.p) - r * Math.sin(S.th)), Math.abs(rod.y + b * Math.cos(rod.p) - pis.y)),
    // przesuwa czas o dt krokami: najwyżej 0,3° wału i 14 µs
    advance(dt, max = 6000) { let n = 0; while (dt > 1e-9 && n++ < max) { const h = Math.min(dt, 14e-6, 0.3 * D2R / Math.max(1, Math.abs(S.w))); step(h); dt -= h; } return n; } };
}
