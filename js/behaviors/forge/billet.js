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
    dx: new Float64Array(NC), dy: new Float64Array(NC), A: new Float64Array(NC), V: new Float64Array(NC), As: new Float64Array(NC) };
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
    // objętość kolumny: pole jej części przekroju (połówki czworokątów siatki przekroju po obu stronach, wzór Gaussa)
    // razy połowa odległości do sąsiednich przekrojów — poprawne też dla przekroju skręconego (romb) i po szlifie
    const xs = new Float64Array(NX); for (let i = 0; i < NX; i++) { let sx = 0; for (let j = 0; j < NY; j++) sx += geo.cx[cid(i, j)]; xs[i] = sx / NY; }
    for (let i = 0; i < NX; i++) {
      const dxs = ((i > 0 ? xs[i] - xs[i - 1] : 0) + (i < NX - 1 ? xs[i + 1] - xs[i] : 0)) / 2;
      for (let j = 0; j < NY; j++) geo.As[cid(i, j)] = 0;
      for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
        const a = id(i, j, k), b = id(i, j + 1, k), c2 = id(i, j + 1, k + 1), d = id(i, j, k + 1);
        const q = [a, b, c2, d]; let ar = 0; for (let t = 0; t < 4; t++) { const u = q[t], v = q[(t + 1) % 4]; ar += pt(u, 1) * pt(v, 2) - pt(v, 1) * pt(u, 2); }
        ar = Math.abs(ar) / 2; geo.As[cid(i, j)] += ar / 2; geo.As[cid(i, j + 1)] += ar / 2;
      }
      for (let j = 0; j < NY; j++) { const c = cid(i, j); geo.V[c] = geo.As[c] * Math.abs(dxs); }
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
  B.blow = function (hit) {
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
    const xb = Math.max(5e-4, (xmax - xmin) / (NX - 1)), lb = Math.max(1e-3, (lmax - lmin) / ((up % 2 === 0 ? NY : NZ) - 1));
    const NXB = Math.ceil(2 * reach / xb) + 1, NLB = Math.max(1, Math.ceil((lmax - lmin) / lb) + 1), l0 = lmin - lb / 2;
    const NB = NXB * NLB, top = new Float64Array(NB).fill(-Infinity), bot = new Float64Array(NB).fill(Infinity), Ts = new Float64Array(NB), Es = new Float64Array(NB), cnt = new Int32Array(NB);
    const binOf = new Int32Array(reg.length);
    reg.forEach((n, q) => {
      const bx = clamp(Math.floor((P[n * 3] - x0) / xb), 0, NXB - 1), bl = clamp(Math.floor((lOf(n) - l0) / lb), 0, NLB - 1), b = bx * NLB + bl, h = hOf(n), c = colOf(n);
      binOf[q] = b; top[b] = Math.max(top[b], h); bot[b] = Math.min(bot[b], h); Ts[b] += col.T[c]; Es[b] += col.eps[c]; cnt[b]++;
    });
    let V0 = 0; for (let c = 0; c < NC; c++) V0 += geo.V[c];
    const C = comp.C, span = hit.face === 'flat' ? 2 * R * 0.6 : 0.006;   // wymiar styku w kierunku płynięcia (obuch wypukły: część średnicy)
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
      if (wt > 0.01) cand.push({ b, wt, off, top: top[b], H: top[b] - anvil, Hm: Math.max(1e-4, top[b] - bot[b]), T: Ts[b] / cnt[b], eps0: Es[b] / cnt[b] });
    }
    if (!cand.length) return { ok: false, why: 'miss' };
    // praca: nacisk = Q·σ — 1,15 (płaski stan odkształcenia) × (1 + μ·b/2H) (tarcie, model warstwowy Sachsa, μ = 0,3 —
    // gorąca stal ze zgorzeliną, szacunek); σ ze Shidy dla temperatury przegródki i ε̇ ≈ v/2H
    const work = (hf, apply) => {
      let Wsum = 0;
      for (const q of cand) {
        const H1 = Math.max(2e-4, hf + q.off - anvil); if (q.H <= H1) { if (apply) q.e = 0; continue; }
        const e = Math.log(q.H / H1) * q.wt, rate = v / (2 * q.H), Qf = 1.15 * (1 + 0.3 * span / (2 * H1)), sg = Qf * flowStress(C, q.T, q.eps0 + e / 2, rate);
        Wsum += sg * 1e6 * xb * lb * q.Hm * e; if (apply) { q.e = e; q.s = sg; }
      }
      return Wsum;
    };
    let lo = anvil + 2e-4, hi = Math.max(...cand.map((q) => q.top - q.off));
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
    const eB = new Float64Array(NB); for (const q of used) eB[q.b] = q.e;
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
    const dlAt = (bx, l) => { const u = (l - l0) / lb - 0.5, row = bx * NLB; if (u <= 0) return Dl[row]; if (u >= NLB - 1) return Dl[row + NLB - 1]; const i0 = Math.floor(u), t = u - i0; return Dl[row + i0] * (1 - t) + Dl[row + i0 + 1] * t; };
    // węzły: ściskanie (przegródka węzła), poszerzenie, wydłużenie; reszta kęsa przesuwa się o wydłużenie na końcu
    const eCol = new Float64Array(NC), inReg = new Uint8Array(N);
    reg.forEach((n, q) => {
      inReg[n] = 1;
      const b = binOf[q], bx = (b / NLB) | 0, e = eB[b], h = hOf(n), dh = e > 0 ? (anvil + (h - anvil) * Math.exp(-e)) - h : 0, x = P[n * 3];
      const ux = (x - x0) / xb - 0.5, t = clamp(ux - Math.floor(ux), 0, 1), bx0 = clamp(Math.floor(ux), 0, NXB - 1), bx1 = clamp(bx0 + 1, 0, NXB - 1);
      const dl = dlAt(bx0, lOf(n)) * (1 - t) + dlAt(bx1, lOf(n)) * t; void bx;
      const ddx = dxAt(x);
      for (let ax = 0; ax < 3; ax++) P[n * 3 + ax] += U[ax] * dh + Lt[ax] * dl;
      P[n * 3] += ddx;
      const c = colOf(n); if (e > eCol[c]) eCol[c] = e;
    });
    const dEnd = Dx[NXB - 1], dBeg = Dx[0];
    for (let n = 0; n < N; n++) if (!inReg[n]) P[n * 3] += P[n * 3] > hit.x ? dEnd : dBeg;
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

  /* ---------------- przekroje: przebudowa siatki (po skręceniu i przy szlifie) ---------------- */
  // Każdy przekrój i dostaje nową siatkę NY × NZ: wiersze k równo w grubości (z) między dolną i górną krawędzią
  // przekroju (albo płaszczyznami szlifu), w wierszu węzły równo między lewą i prawą krawędzią; w — z odwróconej
  // interpolacji dwuliniowej w starym przekroju (to samo miejsce materiału). Wzór damastu zostaje w materiale.
  function regrid(band) {
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), map = new Int32Array(NC);
    for (let i = 0; i < NX; i++) {
      // wielokąt brzegu przekroju (y, z)
      const poly = [];
      for (let j = 0; j < NY; j++) poly.push(id(i, j, 0));
      for (let k = 1; k < NZ; k++) poly.push(id(i, NY - 1, k));
      for (let j = NY - 2; j >= 0; j--) poly.push(id(i, j, NZ - 1));
      for (let k = NZ - 2; k >= 1; k--) poly.push(id(i, 0, k));
      let zmin = Infinity, zmax = -Infinity, xsum = 0;
      for (const n of poly) { zmin = Math.min(zmin, pt(n, 2)); zmax = Math.max(zmax, pt(n, 2)); xsum += pt(n, 0); }
      const xi = xsum / poly.length;
      let z0 = zmin, z1 = zmax; if (band) { z0 = Math.max(zmin, band[0]); z1 = Math.min(zmax, band[1]); if (z1 - z0 < 3e-4) { const zc = (z0 + z1) / 2; z0 = zc - 1.5e-4; z1 = zc + 1.5e-4; } }
      const span = (z) => {   // przecięcie poziomej prostej z wielokątem: najmniejsze i największe y
        let a = Infinity, b = -Infinity;
        for (let q = 0; q < poly.length; q++) {
          const n0 = poly[q], n1 = poly[(q + 1) % poly.length], za = pt(n0, 2), zb = pt(n1, 2);
          if ((z - za) * (z - zb) > 0 || za === zb) { if (za === zb && Math.abs(z - za) < 1e-9) { a = Math.min(a, pt(n0, 1), pt(n1, 1)); b = Math.max(b, pt(n0, 1), pt(n1, 1)); } continue; }
          const y = pt(n0, 1) + (pt(n1, 1) - pt(n0, 1)) * (z - za) / (zb - za); a = Math.min(a, y); b = Math.max(b, y);
        }
        return a <= b ? [a, b] : null;
      };
      for (let k = 0; k < NZ; k++) {
        const z = z0 + (z1 - z0) * k / (NZ - 1) * (1 - 2e-6) + (z1 - z0) * 1e-6, s = span(z) || span((z0 + z1) / 2) || [-0.001, 0.001];
        for (let j = 0; j < NY; j++) {
          const y = s[0] + (s[1] - s[0]) * j / (NY - 1), n = id(i, j, k);
          const inv = invSection(i, y, z);
          P2[n * 3] = xi; P2[n * 3 + 1] = y; P2[n * 3 + 2] = z; W2[n] = inv.w;
          if (k === ((NZ / 2) | 0)) map[cid(i, j)] = cid(i, inv.j);
        }
      }
    }
    // stan kolumn z najbliższej starej kolumny
    const remap = (arr) => { const o = arr.slice(); for (let c = 0; c < NC; c++) arr[c] = o[map[c]]; };
    for (const k of Object.keys(col)) remap(col[k]);
    P.set(P2); Wm.set(W2); measure(); B.rev++;
  }
  // odwrócona interpolacja dwuliniowa w przekroju i: punkt (y, z) → w i najbliższe j
  function invSection(i, y, z) {
    let best = null, bd = Infinity;
    for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
      const n00 = id(i, j, k), n10 = id(i, j + 1, k), n01 = id(i, j, k + 1), n11 = id(i, j + 1, k + 1);
      // Newton dla (u, v) w komórce
      let u = 0.5, v = 0.5;
      for (let it = 0; it < 8; it++) {
        const py = (1 - u) * (1 - v) * pt(n00, 1) + u * (1 - v) * pt(n10, 1) + (1 - u) * v * pt(n01, 1) + u * v * pt(n11, 1);
        const pz = (1 - u) * (1 - v) * pt(n00, 2) + u * (1 - v) * pt(n10, 2) + (1 - u) * v * pt(n01, 2) + u * v * pt(n11, 2);
        const dyu = (1 - v) * (pt(n10, 1) - pt(n00, 1)) + v * (pt(n11, 1) - pt(n01, 1)), dyv = (1 - u) * (pt(n01, 1) - pt(n00, 1)) + u * (pt(n11, 1) - pt(n10, 1));
        const dzu = (1 - v) * (pt(n10, 2) - pt(n00, 2)) + v * (pt(n11, 2) - pt(n01, 2)), dzv = (1 - u) * (pt(n01, 2) - pt(n00, 2)) + u * (pt(n11, 2) - pt(n10, 2));
        const det = dyu * dzv - dyv * dzu; if (Math.abs(det) < 1e-14) break;
        const ey = y - py, ez = z - pz; u += (ey * dzv - ez * dyv) / det; v += (dyu * ez - dzu * ey) / det;
      }
      const d = Math.max(0, -u, u - 1) + Math.max(0, -v, v - 1);
      if (d < bd) { bd = d; best = { j: u < 0.5 ? j : j + 1, w: (1 - u) * (1 - v) * Wm[n00] + u * (1 - v) * Wm[n10] + (1 - u) * v * Wm[n01] + u * v * Wm[n11], uu: clamp(u, 0, 1), vv: clamp(v, 0, 1), n: [n00, n10, n01, n11] }; }
      if (d === 0) break;
    }
    if (bd > 0) { const [n00, n10, n01, n11] = best.n, u = best.uu, v = best.vv; best.w = (1 - u) * (1 - v) * Wm[n00] + u * (1 - v) * Wm[n10] + (1 - u) * v * Wm[n01] + u * v * Wm[n11]; }
    best.w = clamp(best.w, 0, 0.999999);
    return best;
  }

  /* ---------------- skręcanie ---------------- */
  // Odcinek od x0 do x1 skręcony o turns obrotów (kąt rośnie liniowo z x), dalej kęs obraca się w całości. Stal musi być
  // gorąca: poniżej 850 °C (założenie) stal wysokowęglowa pęka na krawędziach.
  B.twist = function (x0, x1, turns) {
    const res = { cold: 0 };
    for (let i = 0; i < NX; i++) {
      let cy = 0, cz = 0, x = 0; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k); cy += pt(n, 1); cz += pt(n, 2); x += pt(n, 0); }
      cy /= NY * NZ; cz /= NY * NZ; x /= NY * NZ;
      const th = 2 * Math.PI * turns * clamp((x - x0) / Math.max(1e-6, x1 - x0), 0, 1); if (!th) continue;
      const cs = Math.cos(th), sn = Math.sin(th);
      for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k), y = pt(n, 1) - cy, z = pt(n, 2) - cz; P[n * 3 + 1] = cy + y * cs - z * sn; P[n * 3 + 2] = cz + y * sn + z * cs; }
      if (x > x0 && x < x1) for (let j = 0; j < NY; j++) { const c = cid(i, j); if (col.T[c] < 850) { col.crack[c] = Math.min(1, col.crack[c] + Math.abs(turns) * 0.5); res.cold++; } }
    }
    // siatka zostaje skręcona razem z materiałem (opis Lagrange'a: dokładnie); spód kęsa na z = 0
    let zmin = Infinity; for (let n = 0; n < N; n++) zmin = Math.min(zmin, pt(n, 2)); for (let n = 0; n < N; n++) P[n * 3 + 2] -= zmin;
    B.twisted = true; measure(); B.rev++;
    return res;
  };

  /* ---------------- przetnij i złóż ---------------- */
  // k części równej długości, każda przeskalowana na siatkę NX, ułożone jedna na drugiej (dół następnej na górze
  // poprzedniej w każdej kolumnie), kolumna k·NZ węzłów przepróbkowana do NZ. w_new = (część + w)/k. Nowe styki
  // niezgrzane; stan kolumn — średnia z części (temperatura ważona pojemnością).
  B.stackCut = function (kk) {
    kk = Math.max(2, kk | 0);
    if (B.twisted) { regrid(null); B.twisted = false; }   // części układa się warstwami w z — najpierw siatka znów w wierszach z
    const xs = new Float64Array(NX); for (let i = 0; i < NX; i++) xs[i] = P[id(i, 0, 0) * 3];
    const x0 = xs[0], Lx = xs[NX - 1] - x0;
    // indeks ułamkowy dla zadanego x
    const fi = (x) => { let i = 0; while (i < NX - 2 && xs[i + 1] < x) i++; return i + clamp((x - xs[i]) / Math.max(1e-9, xs[i + 1] - xs[i]), 0, 1); };
    const at = (f, j, k, a) => { const i0 = Math.min(NX - 2, Math.floor(f)), t = f - i0; return pt(id(i0, j, k), a) * (1 - t) + pt(id(i0 + 1, j, k), a) * t; };
    const wAt = (f, j, k) => { const i0 = Math.min(NX - 2, Math.floor(f)), t = f - i0; return Wm[id(i0, j, k)] * (1 - t) + Wm[id(i0 + 1, j, k)] * t; };
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), cols2 = {}; for (const key of Object.keys(col)) cols2[key] = new Float64Array(NC);
    const Lp = Lx / kk;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      // kolumna złożona z kk części
      const pts = [], ws = [], caps = [];
      let zoff = 0;
      for (let p = 0; p < kk; p++) {
        const f = fi(x0 + Lp * p + Lp * i / (NX - 1));
        const zb = at(f, j, 0, 2); if (p > 0) zoff = pts[pts.length - 1][2] - zb;
        for (let k = 0; k < NZ; k++) {
          if (p > 0 && k === 0) continue;   // dół części na górze poprzedniej — wspólny punkt
          pts.push([x0 + Lp * i / (NX - 1), at(f, j, k, 1), at(f, j, k, 2) + zoff]);
          ws.push((p + clamp(wAt(f, j, k), 0, 0.999999)) / kk);
        }
        const cc = cid(Math.min(NX - 1, Math.round(f)), j);
        caps.push({ c: cc, C: geo.V[cc] * cpSteel(col.T[cc]) });
      }
      // przepróbkowanie kolumny do NZ węzłów równo po długości
      const len = [0]; for (let q = 1; q < pts.length; q++) len.push(len[q - 1] + Math.hypot(pts[q][1] - pts[q - 1][1], pts[q][2] - pts[q - 1][2]));
      const Lc = len[len.length - 1];
      for (let k = 0; k < NZ; k++) {
        const s = Lc * k / (NZ - 1); let q = 1; while (q < pts.length - 1 && len[q] < s) q++;
        const t = clamp((s - len[q - 1]) / Math.max(1e-12, len[q] - len[q - 1]), 0, 1), n = id(i, j, k);
        for (let a = 0; a < 3; a++) P2[n * 3 + a] = pts[q - 1][a] + (pts[q][a] - pts[q - 1][a]) * t;
        W2[n] = ws[q - 1] + (ws[q] - ws[q - 1]) * t;
      }
      // stan kolumny: średnia z części
      const c = cid(i, j), Csum = caps.reduce((s, q) => s + q.C, 0) || 1;
      for (const key of Object.keys(col)) {
        if (key === 'T') cols2.T[c] = caps.reduce((s, q) => s + q.C * col.T[q.c], 0) / Csum;
        else cols2[key][c] = caps.reduce((s, q) => s + col[key][q.c], 0) / caps.length;
      }
      cols2.weld[c] = 0; cols2.ground[c] = 0; cols2.film[c] = 0;
    }
    // zgrzanie poprzednich styków zamrożone jako średnia
    const last = B.ops[B.ops.length - 1]; last.weld = col.weld.reduce((s, v) => s + v, 0) / NC;
    B.ops.push({ k: kk, weld: 0 });
    P.set(P2); Wm.set(W2); for (const key of Object.keys(col)) col[key].set(cols2[key]);
    // kęs od x = −L/2 do L/2 i spód na z = 0
    let xmin = Infinity, xmax = -Infinity, zmin = Infinity; for (let n = 0; n < N; n++) { xmin = Math.min(xmin, pt(n, 0)); xmax = Math.max(xmax, pt(n, 0)); zmin = Math.min(zmin, pt(n, 2)); }
    for (let n = 0; n < N; n++) { P[n * 3] -= (xmin + xmax) / 2; P[n * 3 + 2] -= zmin; }
    B.fluxOn = false; B.layers *= kk; measure(); B.rev++;
    return { layers: B.layers };
  };

  /* ---------------- szlif, trawienie, topnik ---------------- */
  // Szlif płaski obu stron do grubości t (wokół środka grubości kęsa): materiał poza pasem usunięty, siatka przekrojów
  // przebudowana (w — z miejsca materiału). Zgorzelina i barwy nalotowe znikają, szlifowane strony są gładkie.
  // Środek pasa: mediana środków kolumn (grube, nieprzekute końce nie przesuwają go), szlif obu stron równolegle.
  B.grind = function (t) {
    const mids = [], hs = []; for (let c = 0; c < NC; c++) { mids.push((geo.zb[c] + geo.zt[c]) / 2); hs.push(geo.zt[c] - geo.zb[c]); }
    mids.sort((a, b) => a - b); hs.sort((a, b) => a - b);
    const zc = mids[mids.length >> 1], tt = Math.max(5e-4, Math.min(t, hs[hs.length - 1]));
    regrid([zc - tt / 2, zc + tt / 2]); B.twisted = false;
    let z0 = Infinity; for (let n = 0; n < N; n++) z0 = Math.min(z0, pt(n, 2)); for (let n = 0; n < N; n++) P[n * 3 + 2] -= z0;
    col.mO.fill(1e-5); col.film.fill(0); col.ground.fill(1); B.etchMin = 0; measure(); B.rev++;
    return { t: tt };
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
    const hs = []; for (let c = 0; c < NC; c++) hs.push(geo.zt[c] - geo.zb[c]); hs.sort((a, b) => a - b);
    return { L: xmax - xmin, W: ymax - ymin, H: zmax - zmin, Hmed: hs[hs.length >> 1], V, mass, loss, Tavg: Tsum / V, Tmin, Tmax, a: a / V, m: m / V, p: p / V, weld: w / V, crack, burnt, layers: B.layers,
      hv: hv / V, hvMin, hvMax, hrc: hv2hrc(hv / V), hrcMax: hv2hrc(hvMax), hrcMin: hv2hrc(hvMin), scale: scaleThick(mO / V), ops: B.ops.map((o) => o.k), weldOld: B.ops.slice(0, -1).map((o) => o.weld) };
  };
  return B;
}
