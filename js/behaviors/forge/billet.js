// ForgeKit — kęs (pakiet warstw stali): siatka węzłów materiału (opis Lagrange'a), ciepło, kucie młotem, zgrzewanie,
// cięcie i składanie, skręcanie, szlif, hartowanie, odpuszczanie. Bez Three.js i bez DOM.
//
// Siatka NX × NY × NZ węzłów; węzeł (i, j, k): x — wzdłuż kęsa, y — szerokość, z — grubość (układ kęsa). Każdy węzeł
// niesie położenie i współrzędną materiału w ∈ [0, 1) — miejsce w stosie warstw (po złożeniach: zob. decodeW). Wzór
// damastu to warstwice w: kucie, skręcanie i szlif zmieniają tylko położenia, nie w.
// Ciepło i struktura — na kolumnę (i, j) przez grubość (liczba Biota mała: Bi = h·g/2/k ≈ 0,1 w ogniu i na powietrzu).
//
//   createBillet({ steels, stack, L, W, NX, NY, NZ, T0 }) → billet
//     steels — [{ comp, name }], stack — [{ s: indeks stali, t: grubość [m] }] od dołu
//   billet.step(dt, env)  — env(col) → { Tg, h, Trad, contact } (gaz, współczynnik przejmowania, temperatura promieniowania,
//                            styk spodu z kowadłem [W/(m²K)])
//   billet.blow(hit)       — uderzenie młotem (zob. niżej) → raport
//   billet.stackCut(k)     — przetnij na k części i złóż jedna na drugiej
//   billet.twist(x0, x1, turns), billet.grind(t), billet.etch(minutes), billet.flux()
//   billet.stats()         — wymiary, masa, temperatury, struktura, twardość
import { critical, flowStress, cpSteel, kSteel, EMISSIVITY, SIGMA, RHO, austeniteEq, martensiteShare, kmFraction, hrcMartensite, hvPearlite, HV_AUSTENITE,
  hrc2hv, hv2hrc, temperDropP, hjParam, hjHours, kpScale, steelLoss, scaleThick, filmGrowth, fullComp, ALLOY } from './steel.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

// Odczyt miejsca w pierwotnym stosie: każde złożenie z k części zapisuje w_new = (część + w_old)/k, więc od ostatniego
// złożenia wstecz: część = floor(w·k), w_old = w·k − część. To samo robi shader (js/render/forge/billet-mesh.js).
export function decodeW(w, ops) {
  let s = clamp(w, 0, 0.999999);
  for (let o = ops.length - 1; o >= 1; o--) { const k = ops[o].k; const p = Math.floor(s * k); s = s * k - p; }
  return s;
}

export function createBillet({ steels, stack, L = 0.1, W = 0.038, NX = 96, NY = 9, NZ = 7, T0 = 20 } = {}) {
  // --- stos warstw: granice w, skład średni (węgiel wyrównuje się dyfuzją w sekundy w temperaturze zgrzewania —
  //     Verhoeven i Clark 1998; nikiel, mangan, chrom zostają w swoich warstwach: z nich kontrast po trawieniu) ---
  const H0 = stack.reduce((s, l) => s + l.t, 0);
  const bounds = []; { let a = 0; for (const l of stack) { bounds.push({ s: l.s, w0: a / H0, w1: (a + l.t) / H0 }); a += l.t; } }
  const share = steels.map((_, si) => stack.filter((l) => l.s === si).reduce((s, l) => s + l.t, 0) / H0);
  const comp = {}; for (const k of ALLOY) comp[k] = steels.reduce((s, st, si) => s + share[si] * (fullComp(st.comp)[k] || 0), 0);
  const cr = critical(comp);
  const N = NX * NY * NZ, NC = NX * NY;
  const P = new Float64Array(N * 3), Wm = new Float32Array(N);
  const id = (i, j, k) => (k * NY + j) * NX + i, cid = (i, j) => j * NX + i;
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const n = id(i, j, k); P[n * 3] = (i / (NX - 1) - 0.5) * L; P[n * 3 + 1] = (j / (NY - 1) - 0.5) * W; P[n * 3 + 2] = k / (NZ - 1) * H0; Wm[n] = k / (NZ - 1) * 0.999999;
  }
  // stan kolumn
  const col = {
    T: new Float64Array(NC).fill(T0),
    a: new Float32Array(NC), m: new Float32Array(NC), p: new Float32Array(NC).fill(1),   // austenit, martenzyt, perlit (z ferrytem lub cementytem)
    aM: new Float32Array(NC),          // część austenitu, która po przejściu przez 700→500 °C jest „za szybka” na perlit (zostanie martenzytem poniżej Ms)
    t700: new Float64Array(NC).fill(-1), rateP: new Float32Array(NC).fill(0.05), rateQ: new Float32Array(NC),
    Tmin: new Float32Array(NC).fill(1e9), P: new Float32Array(NC),   // najniższa temperatura od przejścia przez Ms; parametr odpuszczania martenzytu
    mO: new Float32Array(NC).fill(1e-5),   // zgorzelina: tlen [g/cm²]
    loss: new Float32Array(NC),          // ubytek stali na zgorzelinę [m grubości, obie strony]
    film: new Float32Array(NC),          // barwa nalotowa: grubość tlenku [nm] (na szlifie)
    weld: new Float32Array(NC),          // zgrzanie najnowszych styków warstw 0…1
    crack: new Float32Array(NC), burnt: new Float32Array(NC), ground: new Uint8Array(NC),
    eps: new Float32Array(NC),           // odkształcenie od ostatniego wyżarzenia (do krzywej umocnienia w Shidzie)
    mPool: new Float32Array(NC),         // martenzyt już powstały w tym hartowaniu (do Koistinena–Marburgera)
  };
  const B = {
    NX, NY, NZ, N, NC, P, W: Wm, col, comp, cr, steels, stack, bounds, ops: [{ k: 1, weld: 0 }], fluxOn: false, time: 0, etchMin: 0, rev: 0, layers: stack.length,
    id, cid, events: [],
  };

  /* ---------------- geometria kolumn ---------------- */
  const geo = { cx: new Float64Array(NC), cy: new Float64Array(NC), cz: new Float64Array(NC), zb: new Float64Array(NC), zt: new Float64Array(NC), H: new Float64Array(NC),
    dx: new Float64Array(NC), dy: new Float64Array(NC), A: new Float64Array(NC), V: new Float64Array(NC), As: new Float64Array(NC),
    sc: new Float64Array(NX * 3), st: new Float64Array(NX * 3) };   // środki i styczne przekrojów
  const pt = (n, a) => P[n * 3 + a];
  function measure() {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const c = cid(i, j); let H = 0, sx = 0, sy = 0, sz = 0;
      for (let k = 0; k < NZ; k++) { const n = id(i, j, k); sx += pt(n, 0); sy += pt(n, 1); sz += pt(n, 2); if (k) { const q = id(i, j, k - 1); H += Math.hypot(pt(n, 0) - pt(q, 0), pt(n, 1) - pt(q, 1), pt(n, 2) - pt(q, 2)); } }
      geo.cx[c] = sx / NZ; geo.cy[c] = sy / NZ; geo.cz[c] = sz / NZ; geo.H[c] = Math.max(1e-4, H);
      geo.zb[c] = pt(id(i, j, 0), 2); geo.zt[c] = pt(id(i, j, NZ - 1), 2);
    }
    // szerokości komórek dualnych (połowa odległości do sąsiadów)
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const c = cid(i, j), d = (a, b) => Math.hypot(geo.cx[a] - geo.cx[b], geo.cy[a] - geo.cy[b], geo.cz[a] - geo.cz[b]);
      geo.dx[c] = ((i > 0 ? d(c, cid(i - 1, j)) : 0) + (i < NX - 1 ? d(c, cid(i + 1, j)) : 0)) / 2;
      geo.dy[c] = ((j > 0 ? d(c, cid(i, j - 1)) : 0) + (j < NY - 1 ? d(c, cid(i, j + 1)) : 0)) / 2;
      geo.A[c] = geo.dx[c] * geo.dy[c];
    }
    // objętość kolumny: pole jej części przekroju razy połowa odległości do sąsiednich przekrojów. Przekrój i: środek
    // (średnia węzłów), styczna (kierunek od przekroju i − 1 do i + 1); pole czworokąta siatki przekroju — rzut jego
    // wektora pola (½·przekątna × przekątna) na styczną. Poprawne dla kęsa prostego, skręconego (romb), po szlifie
    // i zgiętego (przekroje obrócone na łuku).
    // As — pole przekroju przypadające na kolumnę (rzut na styczną). Środek przekroju: środek ciężkości jego pola (nie średnia węzłów — ta zależy od rozkładu węzłów, który po przebudowie
    // przekroju jest w każdym przekroju inny, i oś kęsa zygzakowała). Dwa przebiegi: styczna ze średnich węzłów, pola
    // i ich środki, potem styczna ze środków pól.
    const sc = geo.sc, st = geo.st;
    for (let i = 0; i < NX; i++) { let x = 0, y = 0, z = 0; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k); x += pt(n, 0); y += pt(n, 1); z += pt(n, 2); } const q = NY * NZ; sc[i * 3] = x / q; sc[i * 3 + 1] = y / q; sc[i * 3 + 2] = z / q; }
    const tangents = () => {
      for (let i = 0; i < NX; i++) {
        const a = Math.max(0, i - 1), b = Math.min(NX - 1, i + 1);
        let tx = sc[b * 3] - sc[a * 3], ty = sc[b * 3 + 1] - sc[a * 3 + 1], tz = sc[b * 3 + 2] - sc[a * 3 + 2]; const tl = Math.hypot(tx, ty, tz) || 1;
        st[i * 3] = tx / tl; st[i * 3 + 1] = ty / tl; st[i * 3 + 2] = tz / tl;
      }
    };
    // pola czworokątów przekroju (rzut wektora pola na styczną) → As kolumn; środek ciężkości pola przekroju
    const areas = (setCentroid) => {
      for (let i = 0; i < NX; i++) {
        const tx = st[i * 3], ty = st[i * 3 + 1], tz = st[i * 3 + 2]; let A = 0, cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < NY; j++) geo.As[cid(i, j)] = 0;
        for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
          const n0 = id(i, j, k), n1 = id(i, j + 1, k), n2 = id(i, j + 1, k + 1), n3 = id(i, j, k + 1);
          const p = [pt(n2, 0) - pt(n0, 0), pt(n2, 1) - pt(n0, 1), pt(n2, 2) - pt(n0, 2)], q = [pt(n3, 0) - pt(n1, 0), pt(n3, 1) - pt(n1, 1), pt(n3, 2) - pt(n1, 2)];
          const ar = Math.abs((p[1] * q[2] - p[2] * q[1]) * tx + (p[2] * q[0] - p[0] * q[2]) * ty + (p[0] * q[1] - p[1] * q[0]) * tz) / 2;
          geo.As[cid(i, j)] += ar / 2; geo.As[cid(i, j + 1)] += ar / 2;
          A += ar; for (const n of [n0, n1, n2, n3]) { cx += ar / 4 * pt(n, 0); cy += ar / 4 * pt(n, 1); cz += ar / 4 * pt(n, 2); }
        }
        if (setCentroid && A > 0) { sc[i * 3] = cx / A; sc[i * 3 + 1] = cy / A; sc[i * 3 + 2] = cz / A; }
      }
    };
    tangents(); areas(true); tangents(); areas(false);
    // objętość kolumn wprost z komórek siatki: każdy sześcian siatki na 6 czworościanów wokół przekątnej (0,0,0)–(1,1,1),
    // po ćwierci do czterech kolumn, które go dotykają — dokładne dla każdego kształtu (prosty, skręcony, zgięty, złożony)
    geo.V.fill(0);
    const OFF = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
    const TETS = [[1, 2], [2, 3], [3, 7], [7, 4], [4, 5], [5, 1]];
    const c8 = new Array(8);
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY - 1; j++) {
      let Vij = 0;
      for (let k = 0; k < NZ - 1; k++) {
        for (let q = 0; q < 8; q++) c8[q] = id(i + OFF[q][0], j + OFF[q][1], k + OFF[q][2]);
        const a = c8[0], d = c8[6], ax = pt(a, 0), ay = pt(a, 1), az = pt(a, 2), dx = pt(d, 0) - ax, dy = pt(d, 1) - ay, dz = pt(d, 2) - az;
        for (const [m, n] of TETS) {
          const bx = pt(c8[m], 0) - ax, by = pt(c8[m], 1) - ay, bz = pt(c8[m], 2) - az, cx = pt(c8[n], 0) - ax, cy = pt(c8[n], 1) - ay, cz = pt(c8[n], 2) - az;
          Vij += (bx * (cy * dz - cz * dy) - by * (cx * dz - cz * dx) + bz * (cx * dy - cy * dx)) / 6;
        }
      }
      const v = Math.abs(Vij) / 4;
      geo.V[cid(i, j)] += v; geo.V[cid(i + 1, j)] += v; geo.V[cid(i, j + 1)] += v; geo.V[cid(i + 1, j + 1)] += v;
    }
  }
  measure();
  B.geo = geo; B.measure = measure;

  /* ---------------- ciepło i struktura ---------------- */
  const Tn = new Float64Array(NC);
  B.step = function (dt, env) {
    if (!(dt > 0)) return;
    const T = col.T;
    // współczynniki: pojemność, wymiana z otoczeniem (promieniowanie zlinearyzowane wokół bieżącej temperatury)
    const Cc = new Float64Array(NC), Ah = new Float64Array(NC), AhT = new Float64Array(NC);
    for (let c = 0; c < NC; c++) {
      const e = env(c, geo), i = c % NX, j = (c / NX) | 0, Tk = T[c] + 273.15, Tr = e.Trad + 273.15;
      Cc[c] = RHO * geo.V[c] * cpSteel(T[c]);
      let side = 0; if (j === 0 || j === NY - 1) side += geo.dx[c] * geo.H[c]; if (i === 0 || i === NX - 1) side += geo.dy[c] * geo.H[c];
      const Aout = geo.A[c] * 2 + side, hr = EMISSIVITY * SIGMA * (Tr * Tr + Tk * Tk) * (Tr + Tk);
      Ah[c] = Aout * (hr + e.h); AhT[c] = Aout * (hr * e.Trad + e.h * e.Tg);
      if (e.contact) { Ah[c] += geo.A[c] * e.contact; AhT[c] += geo.A[c] * e.contact * (e.Tc ?? 20); }
    }
    // przewodzenie między sąsiednimi kolumnami: G = k·(H·krawędź)/odległość. Schemat niejawny (Euler wstecz) — układ
    // symetryczny dodatnio określony, rozwiązywany gradientami sprzężonymi z warunkiem wstępnym Jacobiego (przewodzenie
    // jest „sztywne”: stała czasowa między kolumnami ~0,1 s, a krok bywa sekundami)
    const Gx = new Float64Array(NC), Gy = new Float64Array(NC), Dg = new Float64Array(NC), rhs = new Float64Array(NC);
    const gg = (c, q, edge) => { const dd = Math.hypot(geo.cx[c] - geo.cx[q], geo.cy[c] - geo.cy[q], geo.cz[c] - geo.cz[q]) || 1e-4; return kSteel((T[c] + T[q]) / 2) * (geo.H[c] + geo.H[q]) / 2 * edge / dd; };
    for (let c = 0; c < NC; c++) { const i = c % NX, j = (c / NX) | 0; if (i < NX - 1) Gx[c] = gg(c, c + 1, (geo.dy[c] + geo.dy[c + 1]) / 2); if (j < NY - 1) Gy[c] = gg(c, c + NX, (geo.dx[c] + geo.dx[c + NX]) / 2); }
    for (let c = 0; c < NC; c++) { const i = c % NX, j = (c / NX) | 0; Dg[c] = Cc[c] / dt + Ah[c] + Gx[c] + Gy[c] + (i > 0 ? Gx[c - 1] : 0) + (j > 0 ? Gy[c - NX] : 0); rhs[c] = Cc[c] / dt * T[c] + AhT[c]; }
    const mulA = (x, out) => { for (let c = 0; c < NC; c++) { const i = c % NX, j = (c / NX) | 0; let v = Dg[c] * x[c]; if (i < NX - 1) v -= Gx[c] * x[c + 1]; if (i > 0) v -= Gx[c - 1] * x[c - 1]; if (j < NY - 1) v -= Gy[c] * x[c + NX]; if (j > 0) v -= Gy[c - NX] * x[c - NX]; out[c] = v; } };
    Tn.set(T);
    const r = new Float64Array(NC), z = new Float64Array(NC), pp = new Float64Array(NC), Ap = new Float64Array(NC);
    mulA(Tn, Ap); let rz = 0, r0 = 0;
    for (let c = 0; c < NC; c++) { r[c] = rhs[c] - Ap[c]; z[c] = r[c] / Dg[c]; pp[c] = z[c]; rz += r[c] * z[c]; r0 += rhs[c] * rhs[c] / (Dg[c] * Dg[c]); }
    for (let it = 0; it < 300 && rz > 1e-16 * r0; it++) {
      mulA(pp, Ap); let pAp = 0; for (let c = 0; c < NC; c++) pAp += pp[c] * Ap[c];
      const al = rz / pAp; let rz2 = 0;
      for (let c = 0; c < NC; c++) { Tn[c] += al * pp[c]; r[c] -= al * Ap[c]; z[c] = r[c] / Dg[c]; rz2 += r[c] * z[c]; }
      const be = rz2 / rz; rz = rz2; for (let c = 0; c < NC; c++) pp[c] = z[c] + be * pp[c];
    }
    const t0 = B.time; B.time += dt;
    for (let c = 0; c < NC; c++) structure(c, T[c], Tn[c], t0, dt);
    T.set(Tn);
  };

  // przemiany w kolumnie przy zmianie temperatury Ta → Tb w czasie dt
  function structure(c, Ta, Tb, t0, dt) {
    const Tm = (Ta + Tb) / 2;
    // austenityzacja: osnowa przechodzi w austenit powyżej Ac1 (τ = 3 s — założenie: drobny perlit rozpuszcza się szybko)
    if (Tb > cr.Ac1) {
      const eq = austeniteEq(cr, Tb), a = col.a[c];
      if (eq > a) { const da = (eq - a) * (1 - Math.exp(-dt / 3)), from = col.p[c] + col.m[c]; if (from > 0) { const f = da / from; col.p[c] -= col.p[c] * Math.min(1, f); col.m[c] -= col.m[c] * Math.min(1, f); } col.a[c] += da; }
      if (col.a[c] > 0.98) { col.P[c] = 0; col.aM[c] = 0; col.Tmin[c] = 1e9; col.rateQ[c] = 0; col.eps[c] *= Math.exp(-dt / 5); }   // rekrystalizacja: umocnienie znika
    }
    const free = col.a[c] - col.aM[c];   // austenit, który jeszcze może przejść w perlit
    // chłodzenie przez 700 → 500 °C: szybkość decyduje, ile austenitu przejdzie w perlit, a ile zostanie do Ms (Ueno–Itoh)
    if (free > 1e-4) {
      if (Ta >= 700 && Tb < 700) col.t700[c] = t0 + dt * (Ta - 700) / Math.max(1e-6, Ta - Tb);
      if (Tb > 700) col.t700[c] = -1;
      if (Ta >= 500 && Tb < 500) {
        const tc = t0 + dt * (Ta - 500) / Math.max(1e-6, Ta - Tb), t7 = col.t700[c] >= 0 ? col.t700[c] : tc - 1e-3;
        const rate = 200 / Math.max(1e-3, tc - t7), fm = martensiteShare(rate, cr);
        col.p[c] += free * (1 - fm); col.aM[c] += free * fm; col.a[c] -= free * (1 - fm);
        col.rateP[c] = rate; col.rateQ[c] = rate; col.t700[c] = -1;
      } else if (Tb < 500 && col.t700[c] < 0 && Ta < 500) {
        // austenit poniżej 500 °C bez zapisu przejścia (np. stan początkowy) — traktowany jak bardzo szybkie chłodzenie
        col.aM[c] += free;
      }
    }
    // poniżej Ms: martenzyt z austenitu „za szybkiego” (Koistinen–Marburger od najniższej osiągniętej temperatury)
    if (col.aM[c] > 1e-4 && Tb < cr.Ms) {
      const Tmin = Math.min(col.Tmin[c], Tb); col.Tmin[c] = Tmin;
      // pula tego hartowania = już przemienione (mPool) + jeszcze czekające (aM); przemienia się jej część KM(Tmin)
      const formed = col.mPool[c], target = (formed + col.aM[c]) * kmFraction(cr.Ms, Tmin);
      if (target > formed) { const d = Math.min(col.aM[c], target - formed); col.aM[c] -= d; col.a[c] -= d; col.m[c] += d; col.mPool[c] = formed + d; }
    }
    if (Tb > cr.Ac1) col.mPool[c] = 0;
    // odpuszczanie martenzytu (Hollomon–Jaffe): tylko gdy temperatura daje parametr większy niż dotychczasowy
    if (col.m[c] > 1e-3 && Tm > 100 && Tm < cr.Ac1) {
      const C = comp.C, Pp = col.P[c], th = (Pp > 0 ? hjHours(C, Tm, Pp) : 0) + dt / 3600, Pn = hjParam(C, Tm, th);
      if (Pn > Pp) col.P[c] = Pn;
    }
    // zgorzelina (paraboliczna) i jej ubytek stali
    const kp = kpScale(Tm);
    if (kp > 0) { const m0 = col.mO[c], m1 = Math.sqrt(m0 * m0 + kp * dt); col.loss[c] += steelLoss(m1 - m0) * 2; col.mO[c] = m1; col.film[c] = 0; }
    // barwy nalotowe na szlifie (cienka warstwa, gdy zgorzeliny jeszcze nie ma)
    if (col.ground[c] && Tm > 150 && Tm < 570 && col.mO[c] < 2e-5) col.film[c] = filmGrowth(col.film[c], Tm, dt);
    // przepalenie: powyżej temperatury przepalenia granice ziaren topią się i utleniają (iskry); nieodwracalne
    if (Tm > cr.burn) { col.burnt[c] = Math.min(1, col.burnt[c] + dt * (Tm - cr.burn) / 200); B.events.push({ type: 'spark', c }); }
  }

  /* ---------------- uderzenie młotem ---------------- */
  // hit: { x, l, up: 0…3 (obrót kęsa o 90° wokół osi x: 0 — +z do góry, 1 — +y, 2 — −z, 3 — −y), face: 'flat' | 'peen' | 'peenAlong',
  //        v [m/s], m [kg], R (promień obucha), anvilM [kg] }
  // Energia uderzenia ½mv² trafia w pracę odkształcenia: η = M/(m + M)·(1 − e²) (zderzenie z kowadłem o masie M;
  // współczynnik odbicia e = 0,3 dla gorącej stali — założenie). Praca w kolumnie pod obuchem: W = Q·σ̄·V·ln(H₀/H₁)
  // (Q = 1,15 — stan płaskiego odkształcenia), σ̄ ze Shidy dla temperatury kolumny i ε̇ ≈ v/(2H). Płaski obuch: kolumny
  // wyższe od położenia obucha zostają ściśnięte do niego, położenie obucha — takie, żeby suma prac = ηE (bisekcja).
  // Płynięcie na boki: objętość stała; materiał płynie bardziej w kierunku krótszego wymiaru styku (obuch płaski),
  // pod klinem (peen) — poprzecznie do klina (85 %, założenie).
  // Pole przemieszczeń liczone w przegródkach przestrzeni (x wzdłuż kęsa × l w poprzek), nie w kolumnach siatki: działa
  // tak samo dla kęsa prostego, obróconego na krawędź i skręconego (siatka materiału ma wtedy pochylone kolumny).
  // Przegródka: najwyższy i najniższy węzeł, temperatura i umocnienie kolumn, z których są węzły. Węzeł ściskany jest
  // do kowadła o ściśnięcie swojej przegródki; poszerzenie i wydłużenie — przemieszczenia narastające od miejsca
  // uderzenia (odwzorowanie monotoniczne — materiał się nie przenika).
  // Róg kowadła (hit.support = { h, x, R }): kęs leży w poprzek rogu; spód ściskany jest do walca rogu o promieniu R
  // (oś rogu poprzecznie do kęsa, szczyt w miejscu x na wysokości h w układzie uderzenia). Kolumna pod obuchem: wierzch
  // do obucha, spód — tam, gdzie jest róg (B' = max(róg, wierzch − wysokość)): gdzie róg jest pod spodem, kolumna jest
  // ściskana między obuchem a rogiem, gdzie róg opada — kolumna jest tylko dociskana w dół (owija się wokół rogu).
  // Styk wzdłuż kęsa jest krótki, więc materiał płynie głównie wzdłuż (ta sama reguła krótszego wymiaru styku).
  B.blow = function (hit) {
    const sup = hit.support && hit.support.R > 0 && Number.isFinite(hit.support.R) ? { ...hit.support } : null;
    const up = hit.up | 0, v = hit.v || 5, mh = hit.m || 1, R = hit.R || 0.019, M = hit.anvilM || 50;
    const eta = M / (M + mh) * (1 - 0.3 * 0.3), E = 0.5 * mh * v * v * eta;
    // osie: U — do góry (w układzie kęsa), Lt — druga oś pozioma (poprzeczna)
    const U = [[0, 0, 1], [0, 1, 0], [0, 0, -1], [0, -1, 0]][up], Lt = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]][up];
    const hOf = (n) => P[n * 3] * U[0] + P[n * 3 + 1] * U[1] + P[n * 3 + 2] * U[2], lOf = (n) => P[n * 3] * Lt[0] + P[n * 3 + 1] * Lt[1] + P[n * 3 + 2] * Lt[2];
    const colOf = (n) => n % NC;   // id = (k·NY + j)·NX + i → kolumna cieplna (i, j)
    const reach = R + 0.03, x0 = hit.x - reach;
    // przegródki: rozstaw jak rozstaw węzłów (wzdłuż i w poprzek)
    let xmin = Infinity, xmax = -Infinity; for (let i = 0; i < NX; i++) { const x = P[id(i, 0, 0) * 3]; xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); }
    const reg = []; let lmin = Infinity, lmax = -Infinity, anvil = Infinity;
    for (let n = 0; n < N; n++) { const x = P[n * 3]; if (Math.abs(x - hit.x) > reach) continue; reg.push(n); const l = lOf(n), h = hOf(n); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); anvil = Math.min(anvil, h); }
    if (!reg.length) return { ok: false, why: 'miss' };
    // szczyt rogu bez podanej wysokości: spód kęsa w miejscu styku (kęs leży na rogu)
    if (sup && !Number.isFinite(sup.h)) { let m = Infinity; for (const n of reg) if (Math.abs(P[n * 3] - sup.x) < 0.003) m = Math.min(m, hOf(n)); sup.h = Number.isFinite(m) ? m : anvil; }
    const xb = Math.max(5e-4, (xmax - xmin) / (NX - 1)), lb = Math.max(1e-3, (lmax - lmin) / ((up % 2 === 0 ? NY : NZ) - 1));
    const NXB = Math.ceil(2 * reach / xb) + 1, NLB = Math.max(1, Math.ceil((lmax - lmin) / lb) + 1), l0 = lmin - lb / 2;
    const NB = NXB * NLB, top = new Float64Array(NB).fill(-Infinity), bot = new Float64Array(NB).fill(Infinity), Ts = new Float64Array(NB), Es = new Float64Array(NB), cnt = new Int32Array(NB);
    const binOf = new Int32Array(reg.length);
    reg.forEach((n, q) => {
      const bx = clamp(Math.floor((P[n * 3] - x0) / xb), 0, NXB - 1), bl = clamp(Math.floor((lOf(n) - l0) / lb), 0, NLB - 1), b = bx * NLB + bl, h = hOf(n), c = colOf(n);
      binOf[q] = b; top[b] = Math.max(top[b], h); bot[b] = Math.min(bot[b], h); Ts[b] += col.T[c]; Es[b] += col.eps[c]; cnt[b]++;
    });
    let V0 = 0; for (let c = 0; c < NC; c++) V0 += geo.V[c];
    const C = comp.C, span = Math.min(hit.face === 'flat' ? 2 * R * 0.6 : 0.006, sup ? sup.R : 1);   // wymiar styku w kierunku płynięcia (obuch wypukły: część średnicy; na rogu nie więcej niż promień rogu — szacunek)
    const cand = [];
    for (let b = 0; b < NB; b++) {
      if (!cnt[b]) continue;
      const bx = (b / NLB) | 0, bl = b % NLB, xc = x0 + (bx + 0.5) * xb, lc = l0 + (bl + 0.5) * lb, dx = xc - hit.x, dl = lc - hit.l;
      let wt;
      if (hit.face === 'peen') wt = (1 - smooth(0.003, 0.0045, Math.abs(dx))) * (1 - smooth(0.025, 0.03, Math.abs(dl)));
      else if (hit.face === 'peenAlong') wt = (1 - smooth(0.025, 0.03, Math.abs(dx))) * (1 - smooth(0.003, 0.0045, Math.abs(dl)));
      else wt = 1 - smooth(R - 0.002, R + 0.001, Math.hypot(dx, dl));
      // obuch lekko wypukły (promień krzywizny ok. 12 cm — założenie: obuch jest zaokrąglony, żeby nie zostawiał krawędzi),
      // klin (peen) zaokrąglony promieniem ok. 4 mm: miejsce dalej od środka styka się później
      const off = hit.face === 'peen' ? dx * dx / 0.008 : hit.face === 'peenAlong' ? dl * dl / 0.008 : (dx * dx + dl * dl) / 0.24;
      let Bd = -Infinity; if (sup) { const d = xc - sup.x; if (Math.abs(d) < sup.R) Bd = sup.h - (sup.R - Math.sqrt(sup.R * sup.R - d * d)); }
      if (wt > 0.01) cand.push({ b, wt, off, top: top[b], H: top[b] - anvil, Hm: Math.max(1e-4, top[b] - bot[b]), T: Ts[b] / cnt[b], eps0: Es[b] / cnt[b], Bd, B: bot[b] });
    }
    if (!cand.length) return { ok: false, why: 'miss' };
    // praca: nacisk = Q·σ — 1,15 (płaski stan odkształcenia) × (1 + μ·b/2H) (tarcie, model warstwowy Sachsa, μ = 0,3 —
    // gorąca stal ze zgorzeliną, szacunek); σ ze Shidy dla temperatury przegródki i ε̇ ≈ v/2H
    const work = (hf, apply) => {
      let Wsum = 0;
      if (sup) {
        for (const q of cand) {
          const Td = hf + q.off; if (apply) { q.e = 0; q.sh = 0; }
          if (q.top <= Td) continue;
          const B1 = Math.max(q.Bd, Td - q.Hm), H1 = Math.max(2e-4, Td - B1);
          if (apply) q.sh = (B1 - q.B) * q.wt;
          if (H1 >= q.Hm) continue;
          const e = Math.log(q.Hm / H1) * q.wt, rate = v / (2 * q.Hm), Qf = 1.15 * (1 + 0.3 * span / (2 * H1)), sg = Qf * flowStress(C, q.T, q.eps0 + e / 2, rate);
          Wsum += sg * 1e6 * xb * lb * q.Hm * e; if (apply) { q.e = e; q.s = sg; }
        }
        return Wsum;
      }
      for (const q of cand) {
        const H1 = Math.max(2e-4, hf + q.off - anvil); if (q.H <= H1) { if (apply) q.e = 0; continue; }
        const e = Math.log(q.H / H1) * q.wt, rate = v / (2 * q.H), Qf = 1.15 * (1 + 0.3 * span / (2 * H1)), sg = Qf * flowStress(C, q.T, q.eps0 + e / 2, rate);
        Wsum += sg * 1e6 * xb * lb * q.Hm * e; if (apply) { q.e = e; q.s = sg; }
      }
      return Wsum;
    };
    let lo = sup ? Math.min(...cand.map((q) => (Number.isFinite(q.Bd) ? q.Bd : q.B) - q.off)) + 2e-4 : anvil + 2e-4, hi = Math.max(...cand.map((q) => q.top - q.off));
    if (work(lo) < E) hi = lo; else for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (work(mid) > E) lo = mid; else hi = mid; }
    const hf = hi, Wdone = work(hf, true);
    const used = cand.filter((q) => q.e > 1e-5);
    if (!used.length) return { ok: true, E, W: 0, eps: 0, sigma: flowStress(C, cand[0].T, 0.2, v / 0.04), T: cand[0].T, hFace: hf - anvil, warn: [], cols: 0 };
    // podział płynięcia: obuch — w kierunku krótszego wymiaru styku; klin — 85 % w poprzek klina (założenie)
    const a1 = (() => {
      if (hit.face === 'peen') return 0.85; if (hit.face === 'peenAlong') return 0.15;
      const bxs = used.map((q) => (q.b / NLB) | 0), bls = used.map((q) => q.b % NLB);
      const ax = (Math.max(...bxs) - Math.min(...bxs) + 1) * xb, bl = (Math.max(...bls) - Math.min(...bls) + 1) * lb;
      return bl / (ax + bl);
    })(), a2 = 1 - a1;
    const eB = new Float64Array(NB), shB = new Float64Array(NB); for (const q of used) eB[q.b] = q.e; if (sup) for (const q of cand) shB[q.b] = q.sh || 0;
    // poszerzenie w każdym rzędzie x: przemieszczenie w poprzek narasta od środka materiału w rzędzie
    const Dl = new Float64Array(NB);
    for (let bx = 0; bx < NXB; bx++) {
      let lsum = 0, nn = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (cnt[b]) { lsum += bl * cnt[b]; nn += cnt[b]; } }
      if (!nn) continue;
      const bc = Math.round(lsum / nn), g = (bl) => (Math.exp(a2 * eB[bx * NLB + bl]) - 1) * lb;
      for (let bl = bc + 1; bl < NLB; bl++) Dl[bx * NLB + bl] = Dl[bx * NLB + bl - 1] + (g(bl - 1) + g(bl)) / 2;
      for (let bl = bc - 1; bl >= 0; bl--) Dl[bx * NLB + bl] = Dl[bx * NLB + bl + 1] - (g(bl + 1) + g(bl)) / 2;
    }
    // wydłużenie: przyrost długości rzędu = średnie (po polu przekroju, także nieuderzonym) wydłużenie a1·e
    const Gx = new Float64Array(NXB);
    for (let bx = 0; bx < NXB; bx++) { let A = 0, Ae = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (!cnt[b]) continue; const Hm = Math.max(1e-4, top[b] - bot[b]); A += Hm; Ae += Hm * a1 * eB[b]; } Gx[bx] = A > 0 ? (Math.exp(Ae / A) - 1) * xb : 0; }
    const bc = clamp(Math.floor((hit.x - x0) / xb), 0, NXB - 1), Dx = new Float64Array(NXB);
    for (let bx = bc + 1; bx < NXB; bx++) Dx[bx] = Dx[bx - 1] + (Gx[bx - 1] + Gx[bx]) / 2;
    for (let bx = bc - 1; bx >= 0; bx--) Dx[bx] = Dx[bx + 1] - (Gx[bx + 1] + Gx[bx]) / 2;
    const dxAt = (x) => { const u = (x - x0) / xb - 0.5; if (u <= 0) return Dx[0]; if (u >= NXB - 1) return Dx[NXB - 1]; const i0 = Math.floor(u), t = u - i0; return Dx[i0] * (1 - t) + Dx[i0 + 1] * t; };
    // Wygięcie z nierównego wydłużenia (właściciel, 2026-12-21: łuk z kucia ostrza). Teoria belek z odkształceniem
    // własnym: przekrój zostaje płaski, więc wydłużenie a1·e, różne w poprzek (l), dzieli się na średnie (Gx) i krzywiznę
    // κ = Σ A·ε·(l − l̄) / Σ A·(l − l̄)² (A — wysokość materiału w przegródce, l̄ — środek pola rzędu). Strona wydłużona
    // bardziej staje się wypukła (kucie skosu przy krawędzi wygina głownię w stronę grzbietu). Ugięcie osi v (w kierunku
    // l): v'' = −κ, od miejsca uderzenia na zewnątrz; przekrój obraca się: Δx = −(l − l̄)·v'. Za strefą uderzenia
    // kęs obraca się w całości (v liniowo). Małe kąty — przyrost na jedno uderzenie jest mały.
    const Kx = new Float64Array(NXB), lbar = new Float64Array(NXB);
    for (let bx = 0; bx < NXB; bx++) {
      let A = 0, Al = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (!cnt[b]) continue; const Hm = Math.max(1e-4, top[b] - bot[b]), l = l0 + (bl + 0.5) * lb; A += Hm; Al += Hm * l; }
      if (!(A > 0)) continue; const lm = Al / A; lbar[bx] = lm;
      let num = 0, den = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (!cnt[b]) continue; const Hm = Math.max(1e-4, top[b] - bot[b]), d = l0 + (bl + 0.5) * lb - lm; num += Hm * a1 * eB[b] * d; den += Hm * d * d; }
      Kx[bx] = den > 0 ? num / den : 0;
    }
    const Ph = new Float64Array(NXB), Vv = new Float64Array(NXB);
    for (let bx = bc + 1; bx < NXB; bx++) { Ph[bx] = Ph[bx - 1] - (Kx[bx - 1] + Kx[bx]) / 2 * xb; Vv[bx] = Vv[bx - 1] + (Ph[bx - 1] + Ph[bx]) / 2 * xb; }
    for (let bx = bc - 1; bx >= 0; bx--) { Ph[bx] = Ph[bx + 1] + (Kx[bx + 1] + Kx[bx]) / 2 * xb; Vv[bx] = Vv[bx + 1] - (Ph[bx + 1] + Ph[bx]) / 2 * xb; }
    const lin = (arr, x) => { const u = (x - x0) / xb - 0.5; if (u <= 0) return arr[0]; if (u >= NXB - 1) return arr[NXB - 1]; const i0 = Math.floor(u), t = u - i0; return arr[i0] * (1 - t) + arr[i0 + 1] * t; };
    const xE = x0 + (NXB - 0.5) * xb, xB = x0 + 0.5 * xb;
    let lAll = 0, nA = 0; for (let bx = 0; bx < NXB; bx++) if (lbar[bx]) { lAll += lbar[bx]; nA++; } lAll = nA ? lAll / nA : 0;
    const bendAt = (x, l) => {   // [Δl, Δx] z wygięcia
      if (x > xE) { const ph = Ph[NXB - 1]; return [Vv[NXB - 1] + ph * (x - xE), -(l - lAll) * ph]; }
      if (x < xB) { const ph = Ph[0]; return [Vv[0] + ph * (x - xB), -(l - lAll) * ph]; }
      const ph = lin(Ph, x); return [lin(Vv, x), -(l - (lin(lbar, x) || lAll)) * ph];
    };
    const dlAt = (bx, l) => { const u = (l - l0) / lb - 0.5, row = bx * NLB; if (u <= 0) return Dl[row]; if (u >= NLB - 1) return Dl[row + NLB - 1]; const i0 = Math.floor(u), t = u - i0; return Dl[row + i0] * (1 - t) + Dl[row + i0 + 1] * t; };
    // węzły: ściskanie (przegródka węzła), poszerzenie, wydłużenie; reszta kęsa przesuwa się o wydłużenie na końcu
    const eCol = new Float64Array(NC), inReg = new Uint8Array(N);
    reg.forEach((n, q) => {
      inReg[n] = 1;
      const b = binOf[q], bx = (b / NLB) | 0, e = eB[b], h = hOf(n), x = P[n * 3];
      const dh = sup ? (bot[b] + shB[b]) + (h - bot[b]) * Math.exp(-e) - h : e > 0 ? (anvil + (h - anvil) * Math.exp(-e)) - h : 0;
      const ux = (x - x0) / xb - 0.5, t = clamp(ux - Math.floor(ux), 0, 1), bx0 = clamp(Math.floor(ux), 0, NXB - 1), bx1 = clamp(bx0 + 1, 0, NXB - 1);
      const dl = dlAt(bx0, lOf(n)) * (1 - t) + dlAt(bx1, lOf(n)) * t; void bx;
      const ddx = dxAt(x), bd = bendAt(x, lOf(n));
      for (let ax = 0; ax < 3; ax++) P[n * 3 + ax] += U[ax] * dh + Lt[ax] * (dl + bd[0]);
      P[n * 3] += ddx + bd[1];
      const c = colOf(n); if (e > eCol[c]) eCol[c] = e;
    });
    const dEnd = Dx[NXB - 1], dBeg = Dx[0];
    for (let n = 0; n < N; n++) if (!inReg[n]) { const bd = bendAt(P[n * 3], lOf(n)); for (let ax = 0; ax < 3; ax++) P[n * 3 + ax] += Lt[ax] * bd[0]; P[n * 3] += (P[n * 3] > hit.x ? dEnd : dBeg) + bd[1]; }
    // stan kolumn: ciepło z pracy (adiabatycznie), umocnienie, zgorzelina odpada, zgrzewanie, pęknięcia
    const sAvg = used.reduce((s2, q) => s2 + q.s, 0) / used.length, Tavg = used.reduce((s2, q) => s2 + q.T, 0) / used.length;
    for (let c = 0; c < NC; c++) {
      const e = eCol[c]; if (!(e > 1e-5)) continue;
      col.T[c] += sAvg * 1e6 * e / (RHO * cpSteel(col.T[c]));
      col.eps[c] += e;
      if (col.T[c] > 600) col.mO[c] = Math.max(1e-5, col.mO[c] * 0.25);
      // zgrzewanie styków: w oknie zgrzewania, przy ok. 20 % zgniotu (praktyka: „osadzić zgrzeinę lekkimi uderzeniami,
      // potem zgnieść o 20–30 %”); bez topnika (boraks) zgorzelina na stykach — 4 razy wolniej
      if (col.T[c] >= cr.weld[0] && col.T[c] <= cr.weld[1] + 30) col.weld[c] = Math.min(1, col.weld[c] + e / 0.2 * (B.fluxOn ? 1 : 0.25));
      // kucie za zimno: stal wysokowęglowa poniżej Ac1 − 50 °C (albo każda poniżej 600 °C) pęka
      if (col.T[c] < 600 || (C >= 0.5 && col.T[c] < cr.Ac1 - 50)) col.crack[c] = Math.min(1, col.crack[c] + e / 0.15);
    }
    measure();
    // przegródki przybliżają pole przekroju — resztę różnicy objętości (ułamki promila na uderzenie) oddaje długość
    let V1 = 0; for (let c = 0; c < NC; c++) V1 += geo.V[c];
    if (V1 > 0 && Math.abs(V1 / V0 - 1) > 1e-7) { const k = V0 / V1; for (let n = 0; n < N; n++) P[n * 3] = hit.x + (P[n * 3] - hit.x) * k; measure(); }
    B.rev++;
    const eMax = Math.max(...used.map((q) => q.e)), warn = [];
    if (Tavg < 600 || (C >= 0.5 && Tavg < cr.Ac1 - 50)) warn.push('cold');
    if (Tavg >= cr.weld[0] && col.weld.some((w, c) => eCol[c] > 0 && w < 1)) warn.push('welding');
    if (Tavg > cr.burn) warn.push('burn');
    return { ok: true, E, W: Wdone, eps: eMax, sigma: sAvg, T: Tavg, hFace: hf - anvil, warn, cols: used.length };
  };

  /* ---------------- gięcie na rogu ---------------- */
  // hit: { x — miejsce uderzenia (oś kęsa), xc — przekrój leżący na szczycie rogu, R — promień rogu w tym miejscu,
  //        p, cp — te miejsca jako punkty [x, y, z] układu kęsa (dla kęsa już zgiętego), axis — oś rogu w układzie kęsa,
  //        up — jak w blow, v, m, anvilM }
  // Uderzenie w część wystającą poza róg zgina ją wokół rogu. Przegub plastyczny (teoria nośności granicznej, przekrój
  // prostokątny): moment Mp = σ·b·h²/4, praca zgięcia o kąt Δθ: W = Mp·Δθ; Δθ = ηE/Mp (η jak w blow). σ ze Shidy dla
  // temperatury przekroju, ε̇ ≈ v/2h (jak w blow — szacunek). Zgięcie owija materiał wokół rogu: oś obojętna (środek
  // grubości) na łuku o promieniu ρ = R + h/2 (nie ciaśniej niż róg), długość łuku ℓ = ρ·Δθ; włókna oddalone o z od osi
  // obojętnej — na promieniu ρ + z (przekroje płaskie zostają płaskie). Długość osi obojętnej się nie zmienia, więc
  // objętość też (reguła Pappusa). Część za łukiem obraca się w całości. Kęs na płask — zgięcie w grubości (hak),
  // na krawędzi (obrót R) — zgięcie w płaszczyźnie głowni (łuk maczety).
  B.bend = function (hit) {
    const up = hit.up | 0, v = hit.v || 5, mh = hit.m || 1, M = hit.anvilM || 50, R = Math.max(0.002, hit.R || 0.02);
    const eta = M / (M + mh) * (1 - 0.3 * 0.3), E = 0.5 * mh * v * v * eta;
    const U = [[0, 0, 1], [0, 1, 0], [0, 0, -1], [0, -1, 0]][up], Lt = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]][up];
    // przekrój na rogu i przekrój uderzony: najbliższe środkiem (punkty w układzie kęsa: hit.cp, hit.p; bez nich — po x)
    const near = (p3, x) => { let ib = 0, bd = Infinity; for (let i = 0; i < NX; i++) { const d = p3 ? Math.hypot(geo.sc[i * 3] - p3[0], geo.sc[i * 3 + 1] - p3[1], geo.sc[i * 3 + 2] - p3[2]) : Math.abs(geo.sc[i * 3] - x); if (d < bd) { bd = d; ib = i; } } return ib; };
    const ic = near(hit.cp, hit.xc), ih = near(hit.p, hit.x), s = Math.sign(ih - ic) || Math.sign(hit.x - hit.xc) || 1;
    const C3 = (i) => [geo.sc[i * 3], geo.sc[i * 3 + 1], geo.sc[i * 3 + 2]];
    const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], len = (p) => Math.hypot(p[0], p[1], p[2]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    // przekroje od rogu na zewnątrz (po indeksie — kolejność w materiale, nie po położeniu)
    const idx = []; for (let i = ic; i >= 0 && i < NX; i += s) idx.push(i);
    if (idx.length < 3) return { ok: false, why: 'end' };
    // oś gięcia: oś rogu (hit.axis w układzie kęsa; bez niej — poprzeczna Lt), zwrot taki, żeby część wystająca szła w dół
    const t0 = sub(C3(idx[1]), C3(idx[0])); let ax = hit.axis ? hit.axis.slice() : Lt.slice(); { const al = len(ax) || 1; ax = ax.map((v2) => v2 / al); }
    { const sgx = Math.sign(dot(cross(t0, [-U[0], -U[1], -U[2]]), ax)) || 1; ax = ax.map((v2) => v2 * sgx); }
    // wymiary przekroju na rogu w jego własnym układzie: h — w płaszczyźnie gięcia (prostopadle do stycznej i osi),
    // b — wzdłuż osi gięcia
    const tl = len(t0) || 1, tt = t0.map((v2) => v2 / tl), nn = cross(ax, tt);
    let hmin = Infinity, hmax = -Infinity, lmin = Infinity, lmax = -Infinity, Tsum = 0, esum = 0;
    for (let j = 0; j < NY; j++) { for (let k = 0; k < NZ; k++) { const n = id(ic, j, k), q = [P[n * 3], P[n * 3 + 1], P[n * 3 + 2]], hh = dot(q, nn), l = dot(q, ax); hmin = Math.min(hmin, hh); hmax = Math.max(hmax, hh); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); } Tsum += col.T[cid(ic, j)]; esum += col.eps[cid(ic, j)]; }
    const h = Math.max(2e-4, hmax - hmin), b = Math.max(2e-4, lmax - lmin), Tc = Tsum / NY, C = comp.C;
    const sigma = flowStress(C, Tc, esum / NY + 0.05, v / (2 * h)), Mp = sigma * 1e6 * b * h * h / 4;
    const dth = Math.min(0.5, E / Mp);   // najwyżej ok. 30° na uderzenie (resztę energii przejmuje ręka z kleszczami — założenie)
    const rho = R + h / 2;
    const zone = new Uint8Array(NC); let bent = 0;
    {
      // dotychczasowe zgięcie (w dół) w każdym przegubie: krzywizna κ = kąt między odcinkami / średni odcinek
      const kap = new Float64Array(idx.length), sgl = new Float64Array(idx.length);
      for (let q = 1; q < idx.length - 1; q++) {
        const A = sub(C3(idx[q]), C3(idx[q - 1])), Bv = sub(C3(idx[q + 1]), C3(idx[q])), la = len(A), lb = len(Bv);
        kap[q] = Math.atan2(dot(cross(A, Bv), ax) / (la * lb), dot(A, Bv) / (la * lb)) / ((la + lb) / 2); sgl[q] = (la + lb) / 2;
      }
      // przegub plastyczny ma długość ok. wysokości przekroju lp ≈ h (założenie — typowe przybliżenie długości przegubu
      // 0,5–1·h), zgięcie Δθ rozkłada się na lp: przyrost krzywizny Δκ = Δθ/max(lp, ρΔθ). Krzywizna nie przekracza 1/ρ
      // (materiał leży wtedy na rogu) — reszta zgięcia przechodzi na następne przekroje (kęs odchodzi od rogu dalej).
      // Kolejne uderzenia w to samo miejsce zginają coraz mocniej; przesuwając kęs, kowal rozkłada łuk.
      let left = dth; const dk = dth / Math.max(h, rho * dth);
      const rot = (q, ang) => {
        const c = C3(idx[q]), cs = Math.cos(ang), sn = Math.sin(ang);
        for (let r = q + 1; r < idx.length; r++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
          const n = id(idx[r], j, k), v0 = [P[n * 3] - c[0], P[n * 3 + 1] - c[1], P[n * 3 + 2] - c[2]], kd = dot(ax, v0), kx = cross(ax, v0);
          for (let a2 = 0; a2 < 3; a2++) P[n * 3 + a2] = c[a2] + v0[a2] * cs + kx[a2] * sn + ax[a2] * kd * (1 - cs);
        }
        // środki przekrojów za przegubem (do następnych przegubów) — obrót tych samych punktów
        for (let r = q + 1; r < idx.length; r++) { const i = idx[r], v0 = [geo.sc[i * 3] - c[0], geo.sc[i * 3 + 1] - c[1], geo.sc[i * 3 + 2] - c[2]], kd = dot(ax, v0), kx = cross(ax, v0); for (let a2 = 0; a2 < 3; a2++) geo.sc[i * 3 + a2] = c[a2] + v0[a2] * cs + kx[a2] * sn + ax[a2] * kd * (1 - cs); }
      };
      for (let q = 1; q < idx.length - 1 && left > 1e-9; q++) {
        const room = Math.max(0, 1 / rho - kap[q]) * sgl[q], d = Math.min(left, dk * sgl[q], room);
        if (d <= 1e-12) continue;
        rot(q, d); left -= d; for (let j = 0; j < NY; j++) zone[cid(idx[q], j)] = 1;
      }
      bent = dth - left;
    }
    // stan w strefie zgięcia: odkształcenie włókien skrajnych (h/2)/ρ, ciepło z pracy Mp·Δθ, pęknięcia na zimno
    const epsF = h / 2 * Math.min(1 / rho, dth / Math.max(h, rho * dth)); let Vz = 0; for (let c = 0; c < NC; c++) if (zone[c]) Vz += geo.V[c];
    const warn = [], cold = Tc < 600 || (C >= 0.5 && Tc < cr.Ac1 - 50);
    for (let c = 0; c < NC; c++) {
      if (!zone[c]) continue;
      if (Vz > 0) col.T[c] += Mp * bent / (RHO * Vz * cpSteel(col.T[c]));
      col.eps[c] += epsF;
      if (cold) col.crack[c] = Math.min(1, col.crack[c] + epsF / 0.15);
    }
    if (cold) warn.push('cold');
    measure(); B.rev++;
    return { ok: true, type: 'bend', E, Mp, sigma, T: Tc, angle: bent * 180 / Math.PI, rho, h, b, eps: epsF, warn };
  };

  /* ---------------- przekroje: przebudowa siatki (po skręceniu i przy szlifie) ---------------- */
  // Każdy przekrój i dostaje nową siatkę NY × NZ w swoim układzie: v — wysokość (z kęsa, kęs leży na płask), u — w poprzek
  // (poziomo, prostopadle do stycznej przekroju), t — wzdłuż stycznej. Brzeg przekroju (wielokąt w u, v) przycinany jest
  // półpłaszczyznami a·u + b·v ≤ c (płaszczyzny szlifu — clip(info, i) daje ich listę dla przekroju). Nowa siatka
  // zachowuje cały brzeg przyciętego wielokąta: jego cztery boki (narożniki — punkty najdalej w kierunkach przekątnych)
  // stają się bokami siatki, węzły rozłożone po długości boku, ostre załamania (krawędź skosu, czubek ostrza) dostają
  // własny węzeł; środek — płat Coonsa z czterech boków. Płaszczyzny szlifu są więc odwzorowane dokładnie, a nieszlifowane
  // ściany (ślady młota, wgłębienia) zostają. cols: true — pionowe kolumny (przed złożeniem skręconego kęsa: części
  // układa się kolumnami w z); rows: true — wiersze poziome.
  // w i przesunięcie wzdłuż stycznej — z odwróconej interpolacji dwuliniowej w starym przekroju (to samo miejsce materiału).
  // Węzły brzegu, które leżą na płaszczyźnie szlifu, oznaczają swoją ścianę kolumny jako szlif (bity w col.ground:
  // 1 wierzch, 2 spód, 4 bok j = 0, 8 bok j = NY − 1, 16 koniec i = 0, 32 koniec i = NX − 1).
  const GB = { top: 1, bottom: 2, side0: 4, side1: 8, end0: 16, end1: 32 };
  B.GB = GB;
  function frame(i) {
    let tx = geo.st[i * 3], ty = geo.st[i * 3 + 1]; const tl = Math.hypot(tx, ty); if (tl < 1e-9) { tx = 1; ty = 0; } else { tx /= tl; ty /= tl; }
    return { cx: geo.sc[i * 3], cy: geo.sc[i * 3 + 1], tx, ty, ux: -ty, uy: tx };
  }
  B.frame = frame; B._regrid = (o) => regrid(null, o);   // przebudowa bez szlifu (testy w node)
  function clipPoly(poly, hp) {
    let out = poly;
    for (const [a, b, c] of hp) {
      const inp = out; out = []; if (!inp.length) break;
      for (let q = 0; q < inp.length; q++) {
        const A = inp[q], Bp = inp[(q + 1) % inp.length], fa = a * A[0] + b * A[1] - c, fb = a * Bp[0] + b * Bp[1] - c;
        if (fa <= 0) out.push(A);
        if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t]); }
      }
    }
    return out;
  }
  const polyArea = (p) => { let a = 0; for (let q = 0; q < p.length; q++) { const A = p[q], Bp = p[(q + 1) % p.length]; a += A[0] * Bp[1] - Bp[0] * A[1]; } return Math.abs(a) / 2; };
  // stary przekrój i w układzie przekroju: u, v, t każdego węzła (j, k)
  function sectionLocal(i, F) {
    const Uu = new Float64Array(NY * NZ), Vv = new Float64Array(NY * NZ), Tt = new Float64Array(NY * NZ), Ww = new Float64Array(NY * NZ);
    for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
      const n = id(i, j, k), dx = pt(n, 0) - F.cx, dy = pt(n, 1) - F.cy, q = k * NY + j;
      Uu[q] = dx * F.ux + dy * F.uy; Vv[q] = pt(n, 2); Tt[q] = dx * F.tx + dy * F.ty; Ww[q] = Wm[n];
    }
    return { Uu, Vv, Tt, W: Ww };
  }
  // boki wielokąta (przeciwnie do wskazówek zegara, od dołu): narożniki najdalej w kierunkach przekątnych (u/W ± v/H)
  function polySides(cp0) {
    let sa = 0; for (let q = 0; q < cp0.length; q++) { const A = cp0[q], Bp = cp0[(q + 1) % cp0.length]; sa += A[0] * Bp[1] - Bp[0] * A[1]; }
    const cp = sa < 0 ? cp0.slice().reverse() : cp0;   // przeciwnie do wskazówek zegara
    let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
    for (const [u, v] of cp) { umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v); }
    const W = Math.max(1e-9, umax - umin), H = Math.max(1e-9, vmax - vmin);
    const arg = (fu, fv) => { let b = 0, bs = -Infinity; cp.forEach(([u, v], q) => { const sc = fu * (u - umin) / W + fv * (v - vmin) / H; if (sc > bs + 1e-12) { bs = sc; b = q; } }); return b; };
    const c00 = arg(-1, -1), c10 = arg(1, -1), c11 = arg(1, 1), c01 = arg(-1, 1), n = cp.length;
    const walk = (a, b) => { const out = [cp[a]]; for (let q = a; q !== b;) { q = (q + 1) % n; out.push(cp[q]); } return out; };
    const d = (a, b) => (b - a + n) % n;
    // kolejność narożników wokół wielokąta musi być 00 → 10 → 11 → 01
    if (new Set([c00, c10, c11, c01]).size < 4 || d(c00, c10) + d(c10, c11) + d(c11, c01) + d(c01, c00) !== n) return null;
    return { b: walk(c00, c10), r: walk(c10, c11), t: walk(c11, c01).reverse(), l: walk(c01, c00).reverse() };
  }
  // n punktów na łamanej: równo po długości, ostre załamania (> 8°) — na węzłach
  function distribute(pl, n) {
    const S = [0]; for (let q = 1; q < pl.length; q++) S.push(S[q - 1] + Math.hypot(pl[q][0] - pl[q - 1][0], pl[q][1] - pl[q - 1][1]));
    const L = S[S.length - 1], s = []; for (let m = 0; m < n; m++) s.push(L * m / (n - 1));
    if (L > 0) {
      const sharp = [];
      for (let q = 1; q < pl.length - 1; q++) {
        const ax = pl[q][0] - pl[q - 1][0], ay = pl[q][1] - pl[q - 1][1], bx = pl[q + 1][0] - pl[q][0], by = pl[q + 1][1] - pl[q][1];
        const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); if (la < 1e-9 || lb < 1e-9) continue;
        const ang = Math.acos(clamp((ax * bx + ay * by) / (la * lb), -1, 1)); if (ang > 8 * Math.PI / 180) sharp.push({ s: S[q], ang });
      }
      sharp.sort((p, q) => q.ang - p.ang);
      const fixed = new Uint8Array(n); fixed[0] = fixed[n - 1] = 1;
      for (const v of sharp) {
        let best = -1, bd = Infinity; for (let m = 1; m < n - 1; m++) { if (fixed[m]) continue; const d = Math.abs(s[m] - v.s); if (d < bd) { bd = d; best = m; } }
        if (best < 0) break;
        // kolejność: między sąsiednimi stałymi węzłami
        let lo = best - 1; while (!fixed[lo]) lo--; let hi = best + 1; while (!fixed[hi]) hi++;
        if (!(v.s > s[lo] && v.s < s[hi])) continue;
        s[best] = v.s; fixed[best] = 1;
        for (const [a, b] of [[lo, best], [best, hi]]) for (let m = a + 1; m < b; m++) s[m] = s[a] + (s[b] - s[a]) * (m - a) / (b - a);
      }
    }
    return s.map((x) => { let q = 1; while (q < pl.length - 1 && S[q] < x) q++; const t = clamp((x - S[q - 1]) / Math.max(1e-15, S[q] - S[q - 1]), 0, 1); return [pl[q - 1][0] + (pl[q][0] - pl[q - 1][0]) * t, pl[q - 1][1] + (pl[q][1] - pl[q - 1][1]) * t]; });
  }
  // płat Coonsa: siatka NY × NZ z czterech boków (b, t — po j; l, r — po k)
  function coons(sd) {
    const B2 = distribute(sd.b, NY), T2 = distribute(sd.t, NY), L2 = distribute(sd.l, NZ), R2 = distribute(sd.r, NZ), g = [];
    const P00 = B2[0], P10 = B2[NY - 1], P01 = T2[0], P11 = T2[NY - 1];
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) {
      const a = j / (NY - 1), b = k / (NZ - 1), q = [0, 0];
      if (k === 0) { g.push(B2[j]); continue; } if (k === NZ - 1) { g.push(T2[j]); continue; } if (j === 0) { g.push(L2[k]); continue; } if (j === NY - 1) { g.push(R2[k]); continue; }
      for (let c = 0; c < 2; c++) q[c] = (1 - b) * B2[j][c] + b * T2[j][c] + (1 - a) * L2[k][c] + a * R2[k][c] - ((1 - a) * (1 - b) * P00[c] + a * (1 - b) * P10[c] + (1 - a) * b * P01[c] + a * b * P11[c]);
      g.push(q);
    }
    return g;   // indeks k·NY + j
  }
  function regrid(clip, { rows = false, cols = false } = {}) {
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), map = new Int32Array(NC), gnd = new Uint8Array(NC);
    let kept = 0;
    for (let i = 0; i < NX; i++) {
      const F = frame(i), L = sectionLocal(i, F), at = (j, k) => k * NY + j;
      // wielokąt brzegu przekroju (u, v)
      const poly = [];
      for (let j = 0; j < NY; j++) poly.push([L.Uu[at(j, 0)], L.Vv[at(j, 0)]]);
      for (let k = 1; k < NZ; k++) poly.push([L.Uu[at(NY - 1, k)], L.Vv[at(NY - 1, k)]]);
      for (let j = NY - 2; j >= 0; j--) poly.push([L.Uu[at(j, NZ - 1)], L.Vv[at(j, NZ - 1)]]);
      for (let k = NZ - 2; k >= 1; k--) poly.push([L.Uu[at(0, k)], L.Vv[at(0, k)]]);
      let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
      for (const [u, v] of poly) { umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v); }
      const hp = clip ? clip({ umin, umax, vmin, vmax }, i) : [];
      let cp = hp.length ? clipPoly(poly, hp) : poly;
      if (cp.length < 3 || polyArea(cp) < 2e-8) { cp = poly; kept++; }   // płaszczyzna zabrałaby cały przekrój — przekrój zostaje (szlif go omija)
      const usedHp = cp === poly ? [] : hp;
      let z0 = Infinity, z1 = -Infinity; for (const [, v] of cp) { z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
      const span = (z) => {   // przecięcie poziomej prostej z wielokątem: najmniejsze i największe u
        let a = Infinity, b = -Infinity;
        for (let q = 0; q < cp.length; q++) {
          const A = cp[q], Bp = cp[(q + 1) % cp.length], za = A[1], zb = Bp[1];
          if (za === zb) { if (Math.abs(z - za) < 1e-12) { a = Math.min(a, A[0], Bp[0]); b = Math.max(b, A[0], Bp[0]); } continue; }
          if ((z - za) * (z - zb) > 0) continue;
          const u = A[0] + (Bp[0] - A[0]) * (z - za) / (zb - za); a = Math.min(a, u); b = Math.max(b, u);
        }
        return a <= b ? [a, b] : null;
      };
      // nowa siatka przekroju: płat Coonsa z boków przyciętego wielokąta albo (rows, albo gdy boków nie da się wyznaczyć)
      // wiersze poziome
      let grid = null;
      if (cols) {
        // pionowe kolumny: j równo w u między brzegami wielokąta, w kolumnie k równo między dołem a górą wielokąta
        let ua = Infinity, ub = -Infinity; for (const [u] of cp) { ua = Math.min(ua, u); ub = Math.max(ub, u); }
        const vspan = (u) => {
          let a = Infinity, b = -Infinity;
          for (let q = 0; q < cp.length; q++) {
            const A = cp[q], Bp = cp[(q + 1) % cp.length], xa = A[0], xb = Bp[0];
            if (xa === xb) { if (Math.abs(u - xa) < 1e-12) { a = Math.min(a, A[1], Bp[1]); b = Math.max(b, A[1], Bp[1]); } continue; }
            if ((u - xa) * (u - xb) > 0) continue;
            const v = A[1] + (Bp[1] - A[1]) * (u - xa) / (xb - xa); a = Math.min(a, v); b = Math.max(b, v);
          }
          return a <= b ? [a, b] : null;
        };
        // skrajne kolumny odsunięte od ostrych wierzchołków przekroju (obrócony prostokąt): kolumna ma co najmniej 20 %
        // największej wysokości — kolumny bez wysokości zapadały się w punkt i boki kęsa po złożeniu wywijały się do środka;
        // ścięte drzazgi wierzchołków wracają w objętości (skalowanie wysokości po przebudowie)
        { const hs = []; let hmax = 0; for (let q = 0; q <= 60; q++) { const u = ua + (ub - ua) * q / 60, sp = vspan(u); const h = sp ? sp[1] - sp[0] : 0; hs.push(h); hmax = Math.max(hmax, h); }
          let qa = 0; while (qa < 60 && hs[qa] < 0.2 * hmax) qa++; let qb = 60; while (qb > 0 && hs[qb] < 0.2 * hmax) qb--;
          if (qb > qa) { const a0 = ua + (ub - ua) * qa / 60, b0 = ua + (ub - ua) * qb / 60; ua = a0; ub = b0; } }
        // położenia kolumn: równo, ostre narożniki wielokąta (> 8°) — na kolumnach (inaczej cięciwy ścinają narożniki)
        const us = []; for (let j = 0; j < NY; j++) us.push(ua + (ub - ua) * j / (NY - 1));
        const fixed = new Uint8Array(NY); fixed[0] = fixed[NY - 1] = 1;
        const sharp = [];
        for (let q = 0; q < cp.length; q++) {
          const A = cp[(q - 1 + cp.length) % cp.length], Bq = cp[q], Cq = cp[(q + 1) % cp.length];
          const ax = Bq[0] - A[0], ay = Bq[1] - A[1], bx = Cq[0] - Bq[0], by = Cq[1] - Bq[1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
          if (la < 1e-9 || lb < 1e-9) continue;
          const ang = Math.acos(clamp((ax * bx + ay * by) / (la * lb), -1, 1)); if (ang > 8 * Math.PI / 180 && Bq[0] > ua + 1e-7 && Bq[0] < ub - 1e-7) sharp.push({ u: Bq[0], ang });
        }
        sharp.sort((p1, p2) => p2.ang - p1.ang);
        for (const v of sharp) {
          let best = -1, bd = Infinity; for (let j = 1; j < NY - 1; j++) { if (fixed[j]) continue; const d = Math.abs(us[j] - v.u); if (d < bd) { bd = d; best = j; } }
          if (best < 0) break;
          let lo = best - 1; while (!fixed[lo]) lo--; let hi = best + 1; while (!fixed[hi]) hi++;
          if (!(v.u > us[lo] && v.u < us[hi])) continue;
          us[best] = v.u; fixed[best] = 1;
          for (const [a, b] of [[lo, best], [best, hi]]) for (let m = a + 1; m < b; m++) us[m] = us[a] + (us[b] - us[a]) * (m - a) / (b - a);
        }
        grid = new Array(NY * NZ);
        for (let j = 0; j < NY; j++) {
          const u = clamp(us[j], ua + (ub - ua) * 1e-6, ub - (ub - ua) * 1e-6), sp = vspan(u) || vspan((ua + ub) / 2) || [z0, z1];
          for (let k = 0; k < NZ; k++) grid[k * NY + j] = [u, sp[0] + (sp[1] - sp[0]) * k / (NZ - 1)];
        }
      }
      if (!grid && !rows) { const sd = polySides(cp); if (sd && sd.b.length > 1 && sd.t.length > 1 && sd.l.length > 1 && sd.r.length > 1) grid = coons(sd); }
      if (!grid) {
        grid = [];
        for (let k = 0; k < NZ; k++) {
          const z = z0 + (z1 - z0) * k / (NZ - 1) * (1 - 2e-6) + (z1 - z0) * 1e-6, sp = span(z) || span((z0 + z1) / 2) || [-0.001, 0.001];
          for (let j = 0; j < NY; j++) grid.push([sp[0] + (sp[1] - sp[0]) * j / (NY - 1), z]);
        }
      }
      for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) {
        const [u, z] = grid[k * NY + j], n = id(i, j, k);
        const inv = invSection(L, u, z);
        P2[n * 3] = F.cx + F.ux * u + F.tx * inv.t; P2[n * 3 + 1] = F.cy + F.uy * u + F.ty * inv.t; P2[n * 3 + 2] = z; W2[n] = inv.w;
        if (k === ((NZ / 2) | 0)) map[cid(i, j)] = cid(i, inv.j);
        // ściana na płaszczyźnie szlifu
        const edge = k === 0 || k === NZ - 1 || j === 0 || j === NY - 1;
        if (edge && usedHp.length && usedHp.some(([a, b, c]) => Math.abs(a * u + b * z - c) < 2e-6 * Math.hypot(a, b))) {
          const c = cid(i, j); if (k === NZ - 1) gnd[c] |= GB.top; if (k === 0) gnd[c] |= GB.bottom; if (j === 0) gnd[c] |= GB.side0; if (j === NY - 1) gnd[c] |= GB.side1;
        }
      }
    }
    // stan kolumn z najbliższej starej kolumny
    const remap = (arr) => { const o = arr.slice(); for (let c = 0; c < NC; c++) arr[c] = o[map[c]]; };
    for (const k of Object.keys(col)) remap(col[k]);
    for (let c = 0; c < NC; c++) if (gnd[c]) { col.ground[c] |= gnd[c]; col.mO[c] = 1e-5; col.film[c] = 0; }
    let Vb = 0; if (!clip) for (let c = 0; c < NC; c++) Vb += geo.V[c];
    P.set(P2); Wm.set(W2); measure();
    // bez szlifu (tylko przebudowa siatki) objętość zostaje: wysokości skalowane względem spodu jednym czynnikiem
    if (!clip) { let Va = 0, zb = Infinity; for (let c = 0; c < NC; c++) Va += geo.V[c]; for (let n = 0; n < N; n++) zb = Math.min(zb, P[n * 3 + 2]); if (Va > 0 && Math.abs(Vb / Va - 1) > 1e-6) { const f = Vb / Va; for (let n = 0; n < N; n++) P[n * 3 + 2] = zb + (P[n * 3 + 2] - zb) * f; measure(); } }
    B.rev++;
    return { kept, ground: gnd };
  }
  // odwrócona interpolacja dwuliniowa w przekroju (układ przekroju L): punkt (u, v) → w, przesunięcie t i najbliższe j
  function invSection(L, y, z) {
    const { Uu, Vv, Tt } = L, at = (j, k) => k * NY + j;
    let best = null, bd = Infinity;
    for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
      const q00 = at(j, k), q10 = at(j + 1, k), q01 = at(j, k + 1), q11 = at(j + 1, k + 1);
      // Newton dla (u, v) w komórce
      let u = 0.5, v = 0.5;
      for (let it = 0; it < 8; it++) {
        const py = (1 - u) * (1 - v) * Uu[q00] + u * (1 - v) * Uu[q10] + (1 - u) * v * Uu[q01] + u * v * Uu[q11];
        const pz = (1 - u) * (1 - v) * Vv[q00] + u * (1 - v) * Vv[q10] + (1 - u) * v * Vv[q01] + u * v * Vv[q11];
        const dyu = (1 - v) * (Uu[q10] - Uu[q00]) + v * (Uu[q11] - Uu[q01]), dyv = (1 - u) * (Uu[q01] - Uu[q00]) + u * (Uu[q11] - Uu[q10]);
        const dzu = (1 - v) * (Vv[q10] - Vv[q00]) + v * (Vv[q11] - Vv[q01]), dzv = (1 - u) * (Vv[q01] - Vv[q00]) + u * (Vv[q11] - Vv[q10]);
        const det = dyu * dzv - dyv * dzu; if (Math.abs(det) < 1e-14) break;
        const ey = y - py, ez = z - pz; u += (ey * dzv - ez * dyv) / det; v += (dyu * ez - dzu * ey) / det;
      }
      const d = Math.max(0, -u, u - 1) + Math.max(0, -v, v - 1);
      if (d < bd) { bd = d; best = { j: u < 0.5 ? j : j + 1, uu: clamp(u, 0, 1), vv: clamp(v, 0, 1), q: [q00, q10, q01, q11] }; }
      if (d === 0) break;
    }
    const [q00, q10, q01, q11] = best.q, u = best.uu, v = best.vv, w4 = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    best.t = w4[0] * Tt[q00] + w4[1] * Tt[q10] + w4[2] * Tt[q01] + w4[3] * Tt[q11];
    best.w = clamp(w4[0] * L.W[q00] + w4[1] * L.W[q10] + w4[2] * L.W[q01] + w4[3] * L.W[q11], 0, 0.999999);
    return best;
  }

  /* ---------------- skręcanie ---------------- */
  // Odcinek od x0 do x1 skręcony o turns obrotów (kąt rośnie liniowo z x), dalej kęs obraca się w całości. Stal musi być
  // gorąca: poniżej 850 °C (założenie) stal wysokowęglowa pęka na krawędziach.
  // Odcinek musi mieć dodatnią długość (inaczej cały skręt szedłby skokowo między dwoma przekrojami). Skręt ponad granice
  // (niżej) jest zmniejszony do granicy (res.turns, res.limited).
  B.twist = function (x0, x1, turns) {
    const res = { cold: 0, turns, limited: false };
    if (!(x1 - x0 > 1e-3)) return { ...res, ok: false, why: 'short', turns: 0 };
    let dxs = Infinity, rmax = 0;
    for (let i = 1; i < NX; i++) dxs = Math.min(dxs, Math.abs(geo.sc[i * 3] - geo.sc[i * 3 - 3]) || dxs);
    for (let i = 0; i < NX; i++) { if (geo.sc[i * 3] < x0 || geo.sc[i * 3] > x1) continue; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k); rmax = Math.max(rmax, Math.hypot(pt(n, 1) - geo.sc[i * 3 + 1], pt(n, 2) - geo.sc[i * 3 + 2])); } }
    // granice: ≤ 30° między sąsiednimi przekrojami (siatka) i ścinanie na powierzchni γ = r·dθ/dx ≤ 10 (założenie: rząd
    // odkształceń do zerwania przy skręcaniu na gorąco; ciaśniej skręcony krótki, wysoki blok — po złożeniu bez
    // wyciągania — w rzeczywistości się rwie, a siatka wywija się do środka)
    const tmax = Math.min((x1 - x0) / Math.max(1e-6, dxs) * (30 / 360), 10 * (x1 - x0) / (2 * Math.PI * Math.max(1e-4, rmax)));
    if (Math.abs(turns) > tmax) { turns = Math.sign(turns) * Math.floor(tmax * 2) / 2; res.turns = turns; res.limited = true; }
    if (!turns) return { ...res, ok: false, why: 'tight' };
    for (let i = 0; i < NX; i++) {
      // oś obrotu przekroju: środek ciężkości jego pola (measure) — nie średnia węzłów, zależna od rozkładu węzłów
      const x = geo.sc[i * 3], cy = geo.sc[i * 3 + 1], cz = geo.sc[i * 3 + 2];
      const th = 2 * Math.PI * turns * clamp((x - x0) / Math.max(1e-6, x1 - x0), 0, 1); if (!th) continue;
      const cs = Math.cos(th), sn = Math.sin(th);
      for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k), y = pt(n, 1) - cy, z = pt(n, 2) - cz; P[n * 3 + 1] = cy + y * cs - z * sn; P[n * 3 + 2] = cz + y * sn + z * cs; }
      if (x > x0 && x < x1) for (let j = 0; j < NY; j++) { const c = cid(i, j); if (col.T[c] < 850) { col.crack[c] = Math.min(1, col.crack[c] + Math.abs(turns) * 0.5); res.cold++; } }
    }
    // siatka zostaje skręcona razem z materiałem (opis Lagrange'a: dokładnie); spód kęsa na z = 0
    let zmin = Infinity; for (let n = 0; n < N; n++) zmin = Math.min(zmin, pt(n, 2)); for (let n = 0; n < N; n++) P[n * 3 + 2] -= zmin;
    B.twisted = true; measure(); B.rev++;
    return { ...res, ok: true };
  };

  /* ---------------- przetnij i złóż ---------------- */
  // k części równej długości, każda przeskalowana na siatkę NX, ułożone jedna na drugiej (dół następnej na górze
  // poprzedniej w każdej kolumnie), kolumna k·NZ węzłów przepróbkowana do NZ. w_new = (część + w)/k. Nowe styki
  // niezgrzane; stan kolumn — średnia z części (temperatura ważona pojemnością).
  B.stackCut = function (kk) {
    kk = clamp(kk | 0, 2, NZ - 1);   // każda część musi mieć w kolumnie co najmniej jeden przedział wierszy
    // części dłuższe niż połowa wysokości stosu (założenie: krótszych nie da się równo ułożyć i zgrzać — kęs najpierw się
    // wyciąga; bez tej granicy złożony wielokrotnie kęs był blokiem kilka razy wyższym niż długim i siatka się wywijała)
    { let L = 0, zmin = Infinity, zmax = -Infinity; for (let i = 1; i < NX; i++) L += Math.abs(geo.sc[i * 3] - geo.sc[i * 3 - 3]); for (let n = 0; n < N; n++) { zmin = Math.min(zmin, pt(n, 2)); zmax = Math.max(zmax, pt(n, 2)); }
      if (L / kk < 0.5 * kk * (zmax - zmin)) return { ok: false, why: 'short', layers: B.layers }; }
    // części układa się kolumnami w z — skręconą siatkę najpierw przebudować w pionowe kolumny (w wierszach kolumny szły
    // skosem po obrysie przekroju i po nałożeniu części krzyżowały się — ściany wywijały się do środka)
    if (B.twisted) { regrid(null, { cols: true }); B.twisted = false; }
    const xs = new Float64Array(NX); for (let i = 0; i < NX; i++) xs[i] = P[id(i, 0, 0) * 3];
    const x0 = xs[0], Lx = xs[NX - 1] - x0;
    // indeks ułamkowy dla zadanego x
    const fi = (x) => { let i = 0; while (i < NX - 2 && xs[i + 1] < x) i++; return i + clamp((x - xs[i]) / Math.max(1e-9, xs[i + 1] - xs[i]), 0, 1); };
    const at = (f, j, k, a) => { const i0 = Math.min(NX - 2, Math.floor(f)), t = f - i0; return pt(id(i0, j, k), a) * (1 - t) + pt(id(i0 + 1, j, k), a) * t; };
    const wAt = (f, j, k) => { const i0 = Math.min(NX - 2, Math.floor(f)), t = f - i0; return Wm[id(i0, j, k)] * (1 - t) + Wm[id(i0 + 1, j, k)] * t; };
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), cols2 = {}; for (const key of Object.keys(col)) cols2[key] = new Float64Array(NC);
    const Lp = Lx / kk;
    // kowal układa części równo: środek szerokości każdej części (w miejscu f) na środku części najniższej — części ze
    // skręconego kęsa (obrócone przekroje) inaczej leżałyby przesunięte w bok
    const ymidAt = (f) => { let a = Infinity, b = -Infinity; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const y = at(f, j, k, 1); a = Math.min(a, y); b = Math.max(b, y); } return (a + b) / 2; };
    const ymid = new Float64Array(NX); for (let i = 0; i < NX; i++) ymid[i] = ymidAt(fi(x0 + Lp * i / (NX - 1)));
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      // kolumna złożona z kk części; każda część ma w kolumnie ten sam przedział wierszy k (granice K_p równo), więc
      // wiersz k leży w tej samej części we wszystkich kolumnach — kolumny nie krzyżują się na stykach części
      const parts = [], caps = [];
      let ztop = null;
      for (let p = 0; p < kk; p++) {
        const f = fi(x0 + Lp * p + Lp * i / (NX - 1));
        const zoff = ztop === null ? 0 : ztop - at(f, j, 0, 2), yoff = ymid[i] - ymidAt(f), pl = [], wl = [];
        for (let k = 0; k < NZ; k++) { pl.push([x0 + Lp * i / (NX - 1), at(f, j, k, 1) + yoff, at(f, j, k, 2) + zoff]); wl.push((p + clamp(wAt(f, j, k), 0, 0.999999)) / kk); }
        if (ztop !== null) pl[0] = parts[p - 1].pl[NZ - 1].slice();   // dół części na górze poprzedniej — wspólny punkt
        ztop = pl[NZ - 1][2]; parts.push({ pl, wl });
        const cc = cid(Math.min(NX - 1, Math.round(f)), j);
        caps.push({ c: cc, C: geo.V[cc] * cpSteel(col.T[cc]) });
      }
      const K = (p) => Math.round(p * (NZ - 1) / kk);
      for (let p = 0; p < kk; p++) {
        // węzły części równo po wysokości (z) — boczny przeskok na styku części (inna szerokość przekroju części) nie
        // dostaje węzłów; kolumna bez wysokości (wierzchołek przekroju) — wszystkie węzły w punkcie styku
        const { pl, wl } = parts[p], ka = K(p), kb = K(p + 1), za = pl[0][2], zb = pl[pl.length - 1][2], flat = zb - za < 2e-4;
        const len = [0]; for (let q = 1; q < pl.length; q++) len.push(len[q - 1] + Math.max(0, pl[q][2] - pl[q - 1][2]));
        const Lc = len[len.length - 1];
        for (let k = ka; k <= kb; k++) {
          if (k === ka && p > 0) continue;   // wspólny węzeł już ustawiony przez część niżej
          const sl = kb > ka ? Lc * (k - ka) / (kb - ka) : 0; let q = 1; while (q < pl.length - 1 && len[q] < sl) q++;
          const t = clamp((sl - len[q - 1]) / Math.max(1e-12, len[q] - len[q - 1]), 0, 1), n = id(i, j, k);
          if (flat) { for (let a = 0; a < 3; a++) P2[n * 3 + a] = pl[0][a]; W2[n] = wl[0]; continue; }   // kolumna bez wysokości — w jednym punkcie (styku)
          for (let a = 0; a < 3; a++) P2[n * 3 + a] = pl[q - 1][a] + (pl[q][a] - pl[q - 1][a]) * t;
          W2[n] = wl[q - 1] + (wl[q] - wl[q - 1]) * t;
        }
      }
      // stan kolumny: średnia z części
      const c = cid(i, j), Csum = caps.reduce((s, q) => s + q.C, 0) || 1;
      for (const key of Object.keys(col)) {
        if (key === 'T') cols2.T[c] = caps.reduce((s, q) => s + q.C * col.T[q.c], 0) / Csum;
        else cols2[key][c] = caps.reduce((s, q) => s + col[key][q.c], 0) / caps.length;
      }
      cols2.weld[c] = 0; cols2.ground[c] = 0; cols2.film[c] = 0;
    }
    let Vbefore = 0; for (let c = 0; c < NC; c++) Vbefore += geo.V[c];
    // zgrzanie poprzednich styków zamrożone jako średnia
    const last = B.ops[B.ops.length - 1]; last.weld = col.weld.reduce((s, v) => s + v, 0) / NC;
    B.ops.push({ k: kk, weld: 0 });
    P.set(P2); Wm.set(W2); for (const key of Object.keys(col)) col[key].set(cols2[key]);
    // kęs od x = −L/2 do L/2 i spód na z = 0
    let xmin = Infinity, xmax = -Infinity, zmin = Infinity; for (let n = 0; n < N; n++) { xmin = Math.min(xmin, pt(n, 0)); xmax = Math.max(xmax, pt(n, 0)); zmin = Math.min(zmin, pt(n, 2)); }
    for (let n = 0; n < N; n++) { P[n * 3] -= (xmin + xmax) / 2; P[n * 3 + 2] -= zmin; }
    B.fluxOn = false; B.layers *= kk; measure();
    // objętość zostaje: na styku części kolumny o różnym rozstawie (części skręcone) dzielą węzeł, więc siatka zmienia
    // objętość przejścia — wysokości skalowane względem spodu (całość, jednym czynnikiem)
    let Vafter = 0; for (let c = 0; c < NC; c++) Vafter += geo.V[c];
    if (Vafter > 0 && Math.abs(Vbefore / Vafter - 1) > 1e-6) { const f = Vbefore / Vafter; for (let n = 0; n < N; n++) P[n * 3 + 2] *= f; measure(); }
    B.rev++;
    return { ok: true, layers: B.layers };
  };

  /* ---------------- szlif, trawienie, topnik ---------------- */
  // Szlifierka taśmowa: płaska podpora (platen) albo kółko kontaktowe, kęs zimny. Każdy szlif to płaszczyzna (albo kilka)
  // w układzie przekroju: materiał po drugiej stronie znika, siatka przekrojów przebudowana (regrid). Zgorzelina i barwy
  // nalotowe znikają tylko na szlifowanych ścianach.
  const median = (arr) => { const a = arr.slice().sort((p, q) => p - q); return a[a.length >> 1]; };
  const secV = () => { const top = [], bot = []; for (let i = 0; i < NX; i++) { let a = -Infinity, b = Infinity; for (let j = 0; j < NY; j++) { a = Math.max(a, pt(id(i, j, NZ - 1), 2)); b = Math.min(b, pt(id(i, j, 0), 2)); } top.push(a); bot.push(b); } return { top, bot }; };
  const after = (r) => { B.twisted = false; B.etchMin = 0; return r; };
  // obie strony płasko do grubości t; środek pasa: mediana środków kolumn (grube, nieprzekute końce nie przesuwają go)
  B.grind = function (t) {
    const mids = [], hs = []; for (let c = 0; c < NC; c++) { mids.push((geo.zb[c] + geo.zt[c]) / 2); hs.push(geo.H[c]); }
    const zc = median(mids), tt = Math.max(5e-4, Math.min(t, Math.max(...hs)));
    const r = regrid(() => [[0, 1, zc + tt / 2], [0, -1, -(zc - tt / 2)]]);
    let z0 = Infinity; for (let n = 0; n < N; n++) z0 = Math.min(z0, pt(n, 2)); for (let n = 0; n < N; n++) P[n * 3 + 2] -= z0;
    measure(); B.rev++;
    return after({ t: tt, kept: r.kept });
  };
  // jedna strona płasko: zdejmij d z wierzchu albo spodu. Płaszczyzna podpory równoległa do głowni, d od typowego
  // poziomu ściany (mediana przekrojów — szacunek: kęs dociśnięty do podpory całą głownią); wyższe miejsca szlifują się
  // bardziej, wgłębienia mniej albo wcale.
  B.grindFace = function (side, d) {
    const v = secV(), r = side === 'bottom' ? regrid(() => [[0, -1, -(median(v.bot) + d)]]) : regrid(() => [[0, 1, median(v.top) - d]]);
    return after({ d, kept: r.kept });
  };
  // bok (krawędź głowni): zdejmij d z boku +u (side > 0, ściana j = NY − 1) albo −u; na kółku kontaktowym — szlif idzie
  // po łuku profilu (płaszczyzna liczona w każdym przekroju od jego krawędzi)
  B.grindSide = function (side, d) {
    const r = regrid((s) => (side > 0 ? [[1, 0, s.umax - d]] : [[-1, 0, -(s.umin + d)]]));
    return after({ d, kept: r.kept });
  };
  // ostrze (skos) w przyrządzie kątowym: kąt α na stronę względem płaszczyzny środkowej głowni, grubość krawędzi te.
  // W każdym przekroju: wierzch v − vc ≤ te/2 + (uE − u)·tg α, spód vc − v ≤ te/2 + (uE − u)·tg α (u liczone w stronę
  // krawędzi side), vc — środek grubości przekroju, uE — krawędź przekroju. Wysokość skosu wynika z grubości:
  // (g − te)/(2·tg α); kąt zawarty 2α. faces: 'both' | 'top' | 'bottom' (szlif jednostronny).
  B.grindBevel = function ({ side = 1, angle = 20, te = 5e-4, faces = 'both' } = {}) {
    const ta = Math.tan(clamp(angle, 3, 45) * Math.PI / 180), sg = side > 0 ? 1 : -1; let hsum = 0, nh = 0;
    const r = regrid((s) => {
      const uE = sg > 0 ? s.umax : -s.umin, vc = (s.vmin + s.vmax) / 2, hp = [];
      if (faces !== 'bottom') hp.push([sg * ta, 1, vc + te / 2 + uE * ta]);
      if (faces !== 'top') hp.push([sg * ta, -1, -vc + te / 2 + uE * ta]);
      const g = faces === 'both' ? (s.vmax - s.vmin - te) / 2 : (s.vmax - s.vmin - te); hsum += Math.min(s.umax - s.umin, Math.max(0, g) / ta); nh++;
      return hp;
    });
    return after({ angle, te, faces, height: nh ? hsum / nh : 0, kept: r.kept });
  };
  // koniec: zdejmij d z końca (end > 0 — koniec i = NX − 1, czyli sztych; end < 0 — koniec przy kleszczach) prostopadle
  // do osi; przekroje rozłożone na nowo równo po długości osi (środki przekrojów)
  B.grindEnd = function (end, d) {
    const S = [0]; for (let i = 1; i < NX; i++) S.push(S[i - 1] + Math.hypot(geo.sc[i * 3] - geo.sc[i * 3 - 3], geo.sc[i * 3 + 1] - geo.sc[i * 3 - 2], geo.sc[i * 3 + 2] - geo.sc[i * 3 - 1]));
    const Lt = S[NX - 1], dd = clamp(d, 0, Lt - 0.02), a = end > 0 ? 0 : dd, b = end > 0 ? Lt - dd : Lt;
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), near = new Int32Array(NX);
    for (let i = 0; i < NX; i++) {
      const sx = a + (b - a) * i / (NX - 1); let q = 0; while (q < NX - 2 && S[q + 1] < sx) q++;
      const f = clamp((sx - S[q]) / Math.max(1e-12, S[q + 1] - S[q]), 0, 1); near[i] = f < 0.5 ? q : q + 1;
      for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
        const n = id(i, j, k), n0 = id(q, j, k), n1 = id(q + 1, j, k);
        for (let ax = 0; ax < 3; ax++) P2[n * 3 + ax] = pt(n0, ax) * (1 - f) + pt(n1, ax) * f;
        W2[n] = Wm[n0] * (1 - f) + Wm[n1] * f;
      }
    }
    for (const k of Object.keys(col)) { const o = col[k].slice(); for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) col[k][cid(i, j)] = o[cid(near[i], j)]; }
    const ie = end > 0 ? NX - 1 : 0; for (let j = 0; j < NY; j++) { const c = cid(ie, j); col.ground[c] |= end > 0 ? GB.end1 : GB.end0; col.mO[c] = 1e-5; col.film[c] = 0; }
    P.set(P2); Wm.set(W2); measure(); B.rev++;
    return after({ d: dd });
  };
  /* ---------------- ocena wyrobu ---------------- */
  // Pomiary z geometrii siatki (głownia leży na płask: grubość w z kęsa). Progi oceny są w forge.js (jawne założenia,
  // opis w docs/labs/forge.md) — tu tylko liczby.
  //   outline — obrys w rzucie: grzbiet i krawędź podzielone na proste i łuki, odchyłki od nich, ząbki (outlineSide)
  //   flat  — płaskość: płaszczyzna dopasowana do środków przekrojów, największa odchyłka; skręt — rozrzut pochylenia
  //           przekroju (od grzbietu do krawędzi) wzdłuż głowni
  //   dents — miejscowe wgłębienia na obu stronach: powierzchnia kwadratowa dopasowana do sąsiadów w promieniu 8 mm
  //   blade — ostrze: kąt skosu każdej strony (brzeg przekroju od czubka, dopóki kierunek nie odchyli się o 2°), grubość
  //           krawędzi (odstęp obu prostych skosu w miejscu czubka), wzdłuż głowni bez 5 mm przy końcach
  function lsq(rows, nP) {   // rozwiązanie normalnych równań (Gauss z wyborem elementu)
    const A = Array.from({ length: nP }, () => new Float64Array(nP + 1));
    for (const [f, y] of rows) for (let a = 0; a < nP; a++) { for (let b = 0; b < nP; b++) A[a][b] += f[a] * f[b]; A[a][nP] += f[a] * y; }
    for (let c = 0; c < nP; c++) {
      let p = c; for (let r = c + 1; r < nP; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; if (Math.abs(A[c][c]) < 1e-30) return null;
      for (let r = 0; r < nP; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let q = c; q <= nP; q++) A[r][q] -= k * A[c][q]; }
    }
    return A.map((r, c) => r[nP] / r[c]);
  }
  // Obrys w rzucie (właściciel, 2026-12-21: „obrys broni, potem odstępstwa od prostych i łuków”): linia boku (grzbiet albo
  // krawędź) dzielona na odcinki proste i łuki, każdy dopasowany (prosta — główna oś punktów, okrąg — metoda Kåsy),
  // nierówności = odległości punktów od dopasowanego odcinka. Współrzędna wzdłuż głowni: długość linii środkowej
  // (między grzbietem a krawędzią) — strome ścianki wcięć jej nie wydłużają. other — drugi bok (kierunek „w materiał”).
  //   podział: linia wygładzona (średnia ważona trójkątnie ±15 mm), kierunek θ z cięciwy ±5 mm co 5 mm, krzywizna
  //   κ = dθ/ds; próbka łukowa, gdy |κ| > 0,5 1/m (promień poniżej 2 m); ciągi krótsze niż 20 mm dołączone do sąsiada,
  //   łuki o kącie poniżej 5° — proste (pojedyncze wgniecenie zostaje nierównością prostej, nie staje się łukiem)
  //   łuk o zmiennej krzywiźnie (łuk maczety) — dzielony na kawałki co najmniej 30 mm, każdy z własnym okręgiem, dopóki
  //   odchyłka przekracza 0,1 mm; proste nie są dzielone
  //   ząbki: wcięcia w materiał względem linii wygładzonej ±15 mm głębsze niż 0,3 mm, co najmniej 3; głębokość — ubytek
  //   szerokości głowni względem największej w oknie ±15 mm
  // Progi — założenia (docs).
  function fitLine(P2) {
    let cx = 0, cy = 0; for (const p of P2) { cx += p[0]; cy += p[1]; } cx /= P2.length; cy /= P2.length;
    let sxx = 0, sxy = 0, syy = 0; for (const p of P2) { const x = p[0] - cx, y = p[1] - cy; sxx += x * x; sxy += x * y; syy += y * y; }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), nx = -Math.sin(ang), ny = Math.cos(ang);
    return (p) => Math.abs((p[0] - cx) * nx + (p[1] - cy) * ny);
  }
  function fitCircle(P2) {
    let cx = 0, cy = 0; for (const p of P2) { cx += p[0]; cy += p[1]; } cx /= P2.length; cy /= P2.length;
    const c = lsq(P2.map((p) => { const x = p[0] - cx, y = p[1] - cy; return [[x, y, 1], -(x * x + y * y)]; }), 3);
    if (!c) return null;
    const ox = -c[0] / 2, oy = -c[1] / 2, R = Math.sqrt(Math.max(0, ox * ox + oy * oy - c[2]));
    return { R, dist: (p) => Math.abs(Math.hypot(p[0] - cx - ox, p[1] - cy - oy) - R) };
  }
  function outlineSide(pts, other) {
    const mid = pts.map((p, q) => [(p[0] + other[q][0]) / 2, (p[1] + other[q][1]) / 2]);
    const S = [0]; for (let q = 1; q < mid.length; q++) S.push(S[q - 1] + Math.hypot(mid[q][0] - mid[q - 1][0], mid[q][1] - mid[q - 1][1]));
    const L = S[S.length - 1], fromTip = (x) => L - x;
    const smooth = (w) => pts.map((_, q) => { let sx = 0, sy = 0, sw = 0; for (let r = 0; r < pts.length; r++) { const d = Math.abs(S[r] - S[q]); if (d > w) continue; const t = 1 - d / w; sx += pts[r][0] * t; sy += pts[r][1] * t; sw += t; } return [sx / sw, sy / sw]; });
    // ząbki
    const base = smooth(0.015), dev = pts.map((p, q) => { const nx = other[q][0] - p[0], ny = other[q][1] - p[1], nl = Math.hypot(nx, ny) || 1; return ((p[0] - base[q][0]) * nx + (p[1] - base[q][1]) * ny) / nl; });
    let teeth = 0, inRun = false;
    for (let q = 0; q < pts.length; q++) { if (dev[q] > 3e-4) { if (!inRun) teeth++; inRun = true; } else if (dev[q] < 1e-4) inRun = false; }
    if (teeth < 3) teeth = 0;
    const wid = pts.map((p, q) => Math.hypot(other[q][0] - p[0], other[q][1] - p[1]));
    let toothDepth = 0; if (teeth) for (let q = 0; q < pts.length; q++) { let m = wid[q]; for (let r = 0; r < pts.length; r++) if (Math.abs(S[r] - S[q]) <= 0.015) m = Math.max(m, wid[r]); toothDepth = Math.max(toothDepth, m - wid[q]); }
    // podział na proste i łuki
    const sm = smooth(0.015), at = (x) => { x = clamp(x, 0, L); let q = 1; while (q < sm.length - 1 && S[q] < x) q++; const t = (x - S[q - 1]) / Math.max(1e-12, S[q] - S[q - 1]); return [sm[q - 1][0] + (sm[q][0] - sm[q - 1][0]) * t, sm[q - 1][1] + (sm[q][1] - sm[q - 1][1]) * t]; };
    const step = 0.005, half = 0.005, th = [], xs = [];
    for (let x = half; x <= L - half + 1e-9; x += step) { const p0 = at(x - half), p1 = at(x + half); let t = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); if (th.length) { while (t - th[th.length - 1] > Math.PI) t -= 2 * Math.PI; while (t - th[th.length - 1] < -Math.PI) t += 2 * Math.PI; } th.push(t); xs.push(x); }
    let runs = [];
    for (let k = 0; k < th.length; k++) {
      const kap = k > 0 && k < th.length - 1 ? (th[k + 1] - th[k - 1]) / (2 * step) : 0, c = Math.abs(kap) > 0.5 ? Math.sign(kap) : 0;
      const last = runs[runs.length - 1];
      if (last && last.c === c) { last.k1 = k; last.turn += kap * step; } else runs.push({ c, k0: k, k1: k, turn: kap * step });
    }
    const merge = () => { const o = []; for (const r of runs) { const l = o[o.length - 1]; if (l && l.c === r.c) { l.k1 = r.k1; l.turn += r.turn; } else o.push({ ...r }); } runs = o; };
    // krótkie ciągi do dłuższego sąsiada, łuki poniżej 3° — proste
    for (let it = 0; it < 4; it++) {
      for (let q = 0; q < runs.length; q++) {
        const r = runs[q]; if ((r.k1 - r.k0 + 1) * step >= 0.02 || runs.length < 2) continue;
        const nb = q === 0 ? runs[1] : q === runs.length - 1 ? runs[q - 1] : (runs[q - 1].k1 - runs[q - 1].k0 > runs[q + 1].k1 - runs[q + 1].k0 ? runs[q - 1] : runs[q + 1]);
        r.c = nb.c;
      }
      merge();
      for (const r of runs) if (r.c && Math.abs(r.turn) < 5 * Math.PI / 180) r.c = 0;
      merge();
    }
    const segs = runs.map((r, q) => {
      const from = q === 0 ? 0 : (xs[r.k0] + xs[runs[q - 1].k1]) / 2, to = q === runs.length - 1 ? L : (xs[r.k1] + xs[runs[q + 1].k0]) / 2;
      const idx = []; for (let n = 0; n < pts.length; n++) if (S[n] >= from - 1e-9 && S[n] <= to + 1e-9) idx.push(n);
      // dopasowanie: prosta albo okrąg; łuk — dzielony w połowie, dopóki odchyłka > 0,1 mm i kawałki mają ≥ 30 mm
      const fit = (ids, arc) => {
        const P2 = ids.map((n) => pts[n]); let dist = null, R = Infinity;
        if (P2.length >= 3) { if (arc) { const f = fitCircle(P2); if (f) { dist = f.dist; R = f.R; } } if (!dist) dist = fitLine(P2); }
        let d = 0, dAt = 0; if (dist) ids.forEach((n) => { const v = dist(pts[n]); if (v > d) { d = v; dAt = fromTip(S[n]); } });
        const len = ids.length ? S[ids[ids.length - 1]] - S[ids[0]] : 0;
        if (arc && d > 1e-4 && len >= 0.06) { const m = ids.length >> 1, A = fit(ids.slice(0, m + 1), arc), Bf = fit(ids.slice(m), arc); return { d: Math.max(A.d, Bf.d), dAt: A.d >= Bf.d ? A.dAt : Bf.dAt, R: Math.min(A.R, Bf.R), pieces: A.pieces + Bf.pieces }; }
        return { d, dAt, R, pieces: 1 };
      };
      const ft = fit(idx, !!r.c), d = ft.d, dAt = ft.dAt, R = r.c ? (to - from) / Math.max(1e-9, Math.abs(r.turn)) : Infinity;
      return { type: r.c ? 'arc' : 'line', sign: r.c, len: to - from, turn: Math.abs(r.turn) * 180 / Math.PI, R, Rmin: ft.R, pieces: ft.pieces, dev: d, devAt: dAt, from: fromTip(to), to: fromTip(from) };
    });
    let devMax = 0, devAt = 0; if (!teeth) for (const g of segs) if (g.dev > devMax) { devMax = g.dev; devAt = g.devAt; }
    const arcs = teeth ? [] : segs.filter((g) => g.type === 'arc');
    const kind = teeth ? 'teeth' : arcs.length === 0 ? 'straight' : arcs.length === 1 ? 'arc' : arcs.length === 2 ? 'arcs2' : 'arcsN';
    return { kind, segs: teeth ? [] : segs, arcs, teeth, toothDepth, dev: devMax, devAt, length: L };
  }
  B.inspect = function () {
    measure();
    const km = NZ >> 1;
    // która strona jest krawędzią: cieńsza (średnia grubość skrajnych kolumn)
    let h0 = 0, h1 = 0; for (let i = 0; i < NX; i++) { h0 += geo.zt[cid(i, 0)] - geo.zb[cid(i, 0)]; h1 += geo.zt[cid(i, NY - 1)] - geo.zb[cid(i, NY - 1)]; }
    const edgeJ = h1 <= h0 ? NY - 1 : 0, spineJ = NY - 1 - edgeJ;
    const line = (j) => { const p = []; for (let i = 0; i < NX; i++) { const n = id(i, j, km); p.push([pt(n, 0), pt(n, 1)]); } return p; };
    // od sztychu (koniec i = NX − 1): odległość w mm po łuku
    const outline = { spine: outlineSide(line(spineJ), line(edgeJ)), edge: outlineSide(line(edgeJ), line(spineJ)) };
    // płaskość
    const rows = []; for (let i = 0; i < NX; i++) rows.push([[1, geo.sc[i * 3], geo.sc[i * 3 + 1]], geo.sc[i * 3 + 2]]);
    const pl = lsq(rows, 3) || [0, 0, 0]; let bow = 0, bowAt = 0, tmin = Infinity, tmax = -Infinity;
    for (let i = 0; i < NX; i++) {
      const d = Math.abs(geo.sc[i * 3 + 2] - (pl[0] + pl[1] * geo.sc[i * 3] + pl[2] * geo.sc[i * 3 + 1])); if (d > bow) { bow = d; bowAt = i; }
      const a = id(i, 0, km), b = id(i, NY - 1, km), tilt = Math.atan2(pt(b, 2) - pt(a, 2), Math.hypot(pt(b, 0) - pt(a, 0), pt(b, 1) - pt(a, 1))) * 180 / Math.PI;
      if (i > 3 && i < NX - 4) { tmin = Math.min(tmin, tilt); tmax = Math.max(tmax, tilt); }
    }
    const Sx = []; { let s = 0; Sx.push(0); for (let i = 1; i < NX; i++) { s += Math.hypot(geo.sc[i * 3] - geo.sc[i * 3 - 3], geo.sc[i * 3 + 1] - geo.sc[i * 3 - 2]); Sx.push(s); } }
    const fromTip = (i) => Sx[NX - 1] - Sx[i];
    // wgłębienia
    let dent = 0, dentAt = 0, dentFace = 'top';
    for (const [k, sgn, face] of [[NZ - 1, 1, 'top'], [0, -1, 'bottom']]) {
      const ns = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) ns.push([id(i, j, k), i]);
      for (const [n, i] of ns) {
        if (i < 2 || i > NX - 3) continue;
        const r6 = [];
        for (const [m] of ns) { if (m === n) continue; const dx = pt(m, 0) - pt(n, 0), dy = pt(m, 1) - pt(n, 1); if (dx * dx + dy * dy > 0.008 * 0.008) continue; r6.push([[1, dx, dy, dx * dx, dx * dy, dy * dy], pt(m, 2)]); }
        if (r6.length < 9) continue;
        const c = lsq(r6, 6); if (!c) continue;
        const d = (c[0] - pt(n, 2)) * sgn;   // dodatnie = materiał poniżej gładkiej powierzchni (wgłębienie)
        if (d > dent) { dent = d; dentAt = fromTip(i); dentFace = face; }
      }
    }
    // ostrze
    const aT = [], aB = [], te = []; let crack = 0, hv = 0, nh = 0;
    const s0 = Math.max(2, Math.round(0.005 / Math.max(1e-4, Sx[NX - 1] / (NX - 1))));
    for (let i = s0; i < NX - s0; i++) {
      // brzeg przekroju (u w stronę krawędzi, v); od czubka (największe u) w obie strony wzdłuż płaszczyzny skosu: punkty,
      // dopóki kierunek brzegu nie odchyli się o więcej niż 2° (koniec skosu); płaski czubek (grubość krawędzi) pominięty
      const F = frame(i), sg = edgeJ === NY - 1 ? 1 : -1, poly = [];
      const add = (j, k) => { const n = id(i, j, k), dx = pt(n, 0) - F.cx, dy = pt(n, 1) - F.cy; poly.push([sg * (dx * F.ux + dy * F.uy), pt(n, 2)]); };
      for (let j = 0; j < NY; j++) add(j, 0); for (let k = 1; k < NZ; k++) add(NY - 1, k); for (let j = NY - 2; j >= 0; j--) add(j, NZ - 1); for (let k = NZ - 2; k >= 1; k--) add(0, k);
      const np = poly.length; let ia = 0; for (let q = 1; q < np; q++) if (poly[q][0] > poly[ia][0] + 1e-9) ia = q;
      const umax = poly[ia][0], vmid = (Math.min(...poly.map((q) => q[1])) + Math.max(...poly.map((q) => q[1]))) / 2;
      const facet = (dir) => {
        const pts = []; let prev = null, sl0 = null;
        for (let st = 0; st < np; st++) {
          const P = poly[(ia + dir * st + np * 4) % np];
          if (umax - P[0] < 5e-5) { prev = P; continue; }   // płaski czubek
          if (!prev) { prev = P; continue; }
          const sl = Math.atan2(P[1] - prev[1], P[0] - prev[0]);
          if (sl0 === null) { sl0 = sl; pts.push(prev, P); prev = P; continue; }
          let dd = Math.abs(sl - sl0); if (dd > Math.PI) dd = 2 * Math.PI - dd; if (dd > 2 * Math.PI / 180) break;
          pts.push(P); prev = P;
        }
        return pts.length >= 2 ? pts : null;
      };
      const f1 = facet(1), f2 = facet(-1); if (!f1 || !f2) continue;
      // która ściana skosu jest górna
      const mv = (f) => f.reduce((p, q) => p + q[1], 0) / f.length, [ft, fb] = mv(f1) >= mv(f2) ? [f1, f2] : [f2, f1]; void vmid;
      const line = (f) => { const A = f[0], Bq = f[f.length - 1], du = A[0] - Bq[0], dv = A[1] - Bq[1]; return { ang: Math.atan2(Math.abs(dv), Math.abs(du)) * 180 / Math.PI, at: (u) => A[1] + (Math.abs(du) > 1e-12 ? dv / du * (u - A[0]) : 0) }; };
      const lt = line(ft), lb = line(fb);
      aT.push(lt.ang); aB.push(lb.ang); te.push(Math.abs(lt.at(umax) - lb.at(umax)));
      const c = cid(i, edgeJ); crack = Math.max(crack, col.crack[c]); hv += B.hardness(c); nh++;
    }
    const st3 = (a) => (a.length ? { mean: a.reduce((p, q) => p + q, 0) / a.length, min: Math.min(...a), max: Math.max(...a) } : null);
    return {
      length: Sx[NX - 1], edgeSide: edgeJ === NY - 1 ? 1 : -1,
      outline,
      flat: { bow, at: fromTip(bowAt), twist: tmax > tmin ? tmax - tmin : 0 },
      dents: { depth: dent, at: dentAt, face: dentFace },
      blade: { top: st3(aT), bottom: st3(aB), te: st3(te), crack, hrc: nh ? hv2hrc(hv / nh) : null, hv: nh ? hv / nh : null, thick: median(Array.from({ length: NC }, (_, c) => geo.H[c])) },
    };
  };
  B.etch = function (minutes) { B.etchMin += minutes; B.rev++; };
  B.flux = function () { B.fluxOn = true; };

  /* ---------------- statystyki ---------------- */
  B.hardness = function (c) {
    const hvM = hrc2hv(hrcMartensite(comp.C) - temperDropP(comp.C, col.P[c]));
    const hvP = hvPearlite(comp, col.rateP[c] || 0.05);
    // austenit szczątkowy po hartowaniu (poniżej Ms) liczy się razem z martenzytem: pułap 66 HRC już go uwzględnia
    const ra = col.Tmin[c] < cr.Ms ? col.aM[c] : 0, mEff = col.m[c] + ra, aSoft = col.a[c] - ra;
    const sum = mEff + col.p[c] + aSoft || 1;
    return (mEff * hvM + col.p[c] * hvP + aSoft * HV_AUSTENITE) / sum;
  };
  B.stats = function () {
    let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity, zmin = Infinity, zmax = -Infinity;
    for (let n = 0; n < N; n++) { const x = pt(n, 0), y = pt(n, 1), z = pt(n, 2); if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y; if (z < zmin) zmin = z; if (z > zmax) zmax = z; }
    let V = 0, Tmin = Infinity, Tmax = -Infinity, Tsum = 0, a = 0, m = 0, p = 0, w = 0, crack = 0, burnt = 0, loss = 0, hv = 0, hvMin = Infinity, hvMax = 0, mO = 0;
    for (let c = 0; c < NC; c++) {
      const v = geo.V[c]; V += v; Tsum += col.T[c] * v; Tmin = Math.min(Tmin, col.T[c]); Tmax = Math.max(Tmax, col.T[c]);
      a += col.a[c] * v; m += col.m[c] * v; p += col.p[c] * v; w += col.weld[c] * v; crack = Math.max(crack, col.crack[c]); burnt = Math.max(burnt, col.burnt[c]); loss += col.loss[c] * geo.A[c] * RHO; mO += col.mO[c] * v;
      const h = B.hardness(c); hv += h * v; hvMin = Math.min(hvMin, h); hvMax = Math.max(hvMax, h);
    }
    const mass = V * RHO;
    const hs = []; for (let c = 0; c < NC; c++) hs.push(geo.H[c]); hs.sort((a, b) => a - b);   // długość kolumny (dodatnia także dla kęsa skręconego o pół obrotu)
    return { L: xmax - xmin, W: ymax - ymin, H: zmax - zmin, Hmed: hs[hs.length >> 1], V, mass, loss, Tavg: Tsum / V, Tmin, Tmax, a: a / V, m: m / V, p: p / V, weld: w / V, crack, burnt, layers: B.layers,
      hv: hv / V, hvMin, hvMax, hrc: hv2hrc(hv / V), hrcMax: hv2hrc(hvMax), hrcMin: hv2hrc(hvMin), scale: scaleThick(mO / V), ops: B.ops.map((o) => o.k), weldOld: B.ops.slice(0, -1).map((o) => o.weld) };
  };
  return B;
}
