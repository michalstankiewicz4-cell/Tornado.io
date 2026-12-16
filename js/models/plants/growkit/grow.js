// GrowKit — wzrost drzewa rok po roku: model samoorganizującego się drzewa (Pałubicki, Horel, Longay, Runions, Lane,
// Měch, Prusinkiewicz 2009) z przydziałem zasobu Borcherta–Hondy (1984) i promieniami z reguły Leonarda (model rurek
// Shinozakiego 1964). Każdy rok:
//   1. cień: każdy żywy pąk (tam będą liście) rzuca cień w siatce wokseli — piramida w dół (a · b^−q na q-tej warstwie)
//   2. światło pąka: Q = 1 / (1 + k · cień w jego wokselu, bez jego własnego)
//   3. w stronę korzenia: Q gałęzi = suma Q pąków nad nią
//   4. samooczyszczanie: gałąź boczna, która zbiera za mało światła na metamer przez kilka lat, obumiera
//   5. od korzenia: zasób v = α · Q pnia dzielony na każdym rozgałęzieniu: oś główna λ·Q_g, boczna (1−λ)·Q_b
//   6. pąki z v ≥ 1 wypuszczają pęd z ⌊v⌋ metamerów (część wiosenna zawiązana w pąku, nadwyżka latem — pęd
//      świętojański); kierunek: poprzedni + do światła (gradient cienia) + grawitropizm + drobny los; słabsze pąki
//      (v ≥ shortMin) — krótkopęd: rozeta liści bez wydłużenia (pąk żyje dalej)
//   7. promienie: d^Δ = Σ d_i^Δ od końców (pędy tegoroczne r0) do pnia; drewno nie maleje (max z lat poprzednich)
//   8. cięcia (o.cuts, docs/labs/biology.md „Przycinanie”): skrócenie zabiera wierzchołek — pąki tuż pod cięciem
//      tracą hamowanie (dominacja wierzchołkowa) i ruszają, także śpiące na starszym drewnie; górny prowadzi dalej oś;
//      skrócenie do bocznej gałęzi ≥ 1/3 grubości (redukcja) przekazuje jej prowadzenie bez budzenia pąków; usunięcie
//      całej gałęzi przy obrączce nie budzi pąków. Zasób, który szedł do usuniętej części, przez 3 lata wraca w miejsce
//      cięcia (korzenie i zapasy zostały — równowaga korzeń–pęd), mniej po cięciu w sezonie wegetacji.
// Wynik: węzły (metamery) z rokiem narodzin, kierunkiem, długością, rokiem śmierci i promieniem w każdym roku.
// Deterministyczne: to samo ziarno — to samo drzewo. Bez THREE (liczy się też w Node).
import { lcg } from '../../../core/rng.js';
import { growHerb } from './herb.js';

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// obrót wektora v wokół osi k (jednostkowej) o kąt a (Rodrigues)
function rot(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
}
// dowolny wektor prostopadły do d (stały kierunek odniesienia dla filotaksji na osi)
function perp(d) { const a = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; return norm(cross(d, a)); }

/** growTree(sp, { seed, years, apical, alpha, leonardo, shed, light, gravity, angle, cuts, maxNodes, onYear(year, years, nodes) }) →
 *  { nodes, years, stats: [{ year, height, dbh, nodes, leaves, crown, light }], sp, limit (null albo { year, nodes, max, asked }) }
 *  nodes[i]: { parent, order, y (rok narodzin), spring (true — wiosną, false — pęd świętojański), k (miejsce w pędzie),
 *    p0, d, len, leaves, dead (rok śmierci albo Infinity), r: Float32Array (promień na koniec roku y+j), main, lats } */
export function growTree(sp, o = {}) {
  if (sp.herb) return growHerb(sp, o);   // roślina zielna — rozwój w sezonie (herb.js)
  const P = { years: 60, seed: 1, apical: sp.apical, alpha: sp.alpha, leonardo: sp.leonardo, shed: sp.shed, light: 1, gravity: 1, angle: sp.angle, cuts: [], maxNodes: Infinity, onYear: null, ...o };
  const rnd = lcg(P.seed * 7919 + 13);
  let YRS = Math.max(1, Math.min(150, P.years | 0)), limit = null;
  const S = sp.shadow, cell = S.cell;
  // siatka cienia: x, z ∈ ±24 m, y ∈ −0,5…40 m
  const NX = Math.round(48 / cell), NY = Math.round(40 / cell) + 2, NZ = NX, OX = NX / 2, OZ = NZ / 2;
  const grid = new Float32Array(NX * NY * NZ), wood = new Uint16Array(NX * NY * NZ), occ = new Map();
  const cIdx = (p) => {
    const ix = Math.floor(p[0] / cell + OX), iy = Math.floor(p[1] / cell) + 2, iz = Math.floor(p[2] / cell + OZ);
    return ix < 1 || iy < 1 || iz < 1 || ix >= NX - 1 || iy >= NY - 1 || iz >= NZ - 1 ? -1 : (iy * NZ + iz) * NX + ix;
  };
  const layer = []; for (let q = 0; q <= S.q; q++) layer.push(q === 0 ? S.a * (S.self ?? 0.35) : S.a * Math.pow(S.b, -q));

  const nodes = [], short = [];   // short: krótkopędy { n: węzeł, y: rok } — rozety liści
  // pąki: terminalny — na końcu osi (node.tip), boczny — w kącie liścia (node.bud)
  function addNode(parent, d, y, spring, k, order, az) {
    const par = parent >= 0 ? nodes[parent] : null, p0 = par ? par.p1 : [0, 0, 0], len = sp.metamer;
    const n = {
      i: nodes.length, parent, order, y, spring, k, p0, d, len, p1: [p0[0] + d[0] * len, p0[1] + d[1] * len, p0[2] + d[2] * len],
      leaves: sp.leaves, dead: Infinity, removed: Infinity, main: -1, lats: [], tip: true, tipIdle: 0, bud: { alive: true, active: false, az, idle: 0 },
      r: null, Q: 0, Qb: 0, Qt: 0, n: 0, v: 0,
      regrow: par ? par.regrow : 0,   // odrost po cięciu: rok, w którym wyrósł z pąka obudzonego cięciem (dziedziczy cała gałąź)
    };
    nodes.push(n);
    return n;
  }

  // shoot: pęd z pąka; dir0 — kierunek pierwszego metameru; n metamerów; z węzła parent (−1 — siewka)
  function shoot(parent, dir0, n, year, order, age, upright = false, mark = 0) {
    let d = dir0.slice(), prev = parent, az = rnd() * Math.PI * 2;
    const g0 = order === 0 || upright ? sp.tropism[1] : sp.tropism[2], first = [];
    const lammas = age < sp.lammasAge;
    const nn = lammas ? n : Math.min(n, sp.firstFlush);
    // pędy zwisające (wierzba płacząca) albo łukowate (róża: weep.from metamerów w górę, potem wygięcie; upright —
    // także pędy od nasady)
    const W = sp.weep && (!upright || sp.weep.upright) && order >= sp.weep.order ? sp.weep : null, wf = W ? W.from || 0 : 0;
    // pęd łukowaty (weep.from): wygięcie liczone od nasady osi przez wszystkie lata, nie od nowa w każdym roku
    // (ax — numer metameru w osi); przedłużenie zeszłorocznego pędu idzie dalej łukiem
    const par0 = parent >= 0 ? nodes[parent] : null, ax0 = par0 && par0.order === order && par0.tip ? (par0.ax || 0) + 1 : 0;
    for (let k = 0; k < nn; k++) {
      // pęd zwisający: grawitropizm przechodzi wzdłuż pędu od g gatunku do weep.g (ujemny — pęd wygina się i zwisa)
      // w weep.k metamerach; zgina się już pierwszy metamer (u wierzby zwisają też krótkie pędy)
      if (W && k === 0 && !wf) d = norm([d[0] * sp.straight, d[1] * sp.straight + (g0 + (W.g - g0) / W.k) * P.gravity, d[2] * sp.straight]);
      if (k > 0) {
        // kierunek: poprzedni (prosto) + do światła + w górę + drobny los
        const kk = wf ? ax0 + k : k, g = W && kk >= wf ? g0 + (W.g - g0) * Math.min(1, (kk - wf + 1) / W.k) : g0;
        const opt = lightDir(nodes[prev].p1);
        d = norm([
          d[0] * sp.straight + opt[0] * sp.tropism[0] * P.light + (rnd() - 0.5) * sp.wobble * 2,
          d[1] * sp.straight + opt[1] * sp.tropism[0] * P.light + g * P.gravity + (rnd() - 0.5) * sp.wobble * 2,
          d[2] * sp.straight + opt[2] * sp.tropism[0] * P.light + (rnd() - 0.5) * sp.wobble * 2,
        ]);
      }
      az += sp.divergence * Math.PI / 180;
      const m = addNode(prev, d.slice(), year, k < sp.firstFlush, k, order, az);
      if (wf) m.ax = ax0 + k;
      if (mark) m.regrow = mark;
      if (prev >= 0) {
        const pp = nodes[prev];
        if (k === 0 && order === pp.order && pp.tip) { pp.main = m.i; pp.tip = false; }
        else if (k === 0) pp.lats.push(m.i);
        else { pp.main = m.i; pp.tip = false; }
      }
      // pąki boczne: wyrosnąć mogą tylko te przy końcu pędu (dąb: pąki skupione przy szczycie)
      m.bud.active = k >= nn - sp.activeBuds;
      first.push(m.i); prev = m.i;
    }
    // kwiatostan szczytowy (species.js → flower): dość długi pęd w dobrym świetle kończy się wiechą — oś nie rośnie
    // dalej, następny przyrost daje para pąków pod wiechą (wzrost sympodialny)
    const F = sp.flower;
    if (F && nn >= F.minLen && prev >= 0) { const L = nodes[prev]; if (budLight(L.p1, S.a * (S.self ?? 0.35)) >= F.light) { L.flower = year; L.tip = false; } }
    return first;
  }

  // gradient cienia — kierunek do światła w otoczeniu punktu
  function lightDir(p) {
    const i = cIdx(p);
    if (i < 0) return [0, 1, 0];
    const sx = grid[i - 1] - grid[i + 1], sz = grid[i - NX] - grid[i + NX], sy = grid[i - NX * NZ] - grid[i + NX * NZ];
    const v = [sx, Math.max(0, sy) + (S.up ?? 0.35), sz];
    return norm(v);
  }
  // światło pąka; w zatłoczonym wokselu (więcej żywych metamerów niż S.room) — mniej (konkurencja o przestrzeń)
  function budLight(p, own) {
    if (p[1] < 0) return 0;   // pod ziemią nie ma światła (wcześniej: poza siatką = pełne światło i wzrost bez końca)
    const i = cIdx(p);
    if (i < 0) return 1;
    const crowd = S.room ? 1 / (1 + 0.5 * Math.max(0, wood[i] - S.room)) : 1;
    return crowd / (1 + S.k * Math.max(0, grid[i] - own));
  }
  function shadows(year) {
    grid.fill(0); occ.clear(); wood.fill(0);
    for (const n of nodes) if (n.dead > year) { const i = cIdx(n.p1); if (i >= 0 && wood[i] < 65535) wood[i]++; }
    for (const n of nodes) {   // cień rzucają żywe pąki (tam w tym roku będą liście) — każdy po a
      if (n.dead <= year) continue;
      const c = (n.tip ? 1 : 0) + (n.bud.alive && n.bud.active ? (sp.opposite ? 2 : 1) : 0); if (!c) continue;   // para pąków naprzeciwległych — dwa
      const i = cIdx(n.p1); if (i < 0) continue;
      occ.set(i, (occ.get(i) || 0) + c);
    }
    for (const [i, c] of occ) {
      const ix = i % NX, iz = Math.floor(i / NX) % NZ, iy = Math.floor(i / (NX * NZ));
      for (let q = 0; q <= S.q && iy - q >= 0; q++) {
        const w = c * layer[q], base = (iy - q) * NX * NZ;
        const pq = Math.floor(q * (S.spread ?? 1));   // szerokość piramidy na warstwie q (spread 1 — 45°)
        for (let dz = -pq; dz <= pq; dz++) {
          const z = iz + dz; if (z < 0 || z >= NZ) continue;
          for (let dx = -pq; dx <= pq; dx++) { const x = ix + dx; if (x >= 0 && x < NX) grid[base + z * NX + x] += w; }
        }
      }
    }
  }

  // ---------- cięcia ----------
  // c: { t (lata, ułamek — pora roku), node, pos (0…1 wzdłuż metameru), kind: 'bud' | 'stub' | 'collar' | 'flush' }
  // Cięcie w spoczynku (przed pękaniem pąków) działa jeszcze w tym roku; w sezonie i po nim — od następnej wiosny.
  // Liczby reakcji na cięcie — [badania] z badań (źródło w docs/labs/biology.md), [przyjęta] do sprawdzenia:
  const PR = {
    zoneUp: 2,         // [badania] pęd pionowy: silne pędy 15–20 cm pod cięciem (UGA B949) — 2 metamery po 0,1 m
    zoneFlat: 6,       // [przyjęta] pęd poziomy: „dalej od cięcia” (UGA B949), ile dalej — bez liczby
    dormantP: 0.3,     // [badania] pąki śpiące: 2–4 pędy > 4 cm na metr starszych gałęzi (van Sambeek i in. 2003) → 0,3 na metamer
    dormantLife: 40,   // [badania] pąki śpiące dębu żyją co najmniej 40 lat (Fontaine i in. 1999); potem [przyjęta] zanikają (20 lat)
    reserve: 1.6,      // [przyjęta] zapas po skróceniu = 1,6 × zasób usuniętej części (kierunek z badań: mocniej tnie — silniej odrasta)
    reserveYears: 3,   // [przyjęta] zapas działa 3 lata, co rok o połowę
    collarShare: 0.6,  // [przyjęta] po usunięciu gałęzi 0,6 jej zasobu wraca do węzła na pniu
    summer: 0.5,       // [przyjęta] cięcie w środku sezonu: zapas × 0,5 (kierunek i okno z badań — Kays i Canham 1991)
    dose: 0.25,        // [badania] dawka — ułamek liści usunięty w roku: zalecenie ≤ 25 % (ANSI A300); wzrost pnia po 5 latach
                       //   największy przy 25 % (Gilman 2015)
    doseFall: 2,       // [przyjęta] ponad 25 %: zapas maleje o 2 × nadwyżkę (najmniej 0,6)
    doseSlow: 1,       // [przyjęta] ponad 25 %: przez 2 lata całe drzewo rośnie wolniej o nadwyżkę (najwyżej o połowę)
    sproutFlat: 0.5,   // [badania] wilki: na konarach poziomych dominacja wierzchołkowa znika (UGA B949), wilki na wierzchu
                       //   (UGA B949); poziomy — d.y ≤ 0,5 (≥ 60° od pionu) [przyjęta]
    sproutLight: 1,    // [przyjęta] szansa wilka × światło pąka (0 — bez światła)
    sproutShare: 0.3,  // [przyjęta] udział wilka w zapasie po cięciu (pąk tuż pod cięciem — 1)
    sproutP: 0.02,     // [przyjęta] szansa wilka na metamer na rok w 3 lata po cięciu, × światło, × (1 + 4 · dawka)
                       //   (kierunek z badań: silniejsze cięcie — więcej wilków, Bussi i in. 2011)
  };
  Object.assign(PR, sp.prune || {});   // gatunek może mieć inne liczby (species.js → prune)
  const burst = sp.phen ? sp.phen.burst : 0.33, flushEnd = burst + (sp.phen ? sp.phen.flush : 0.075), lateSummer = 0.75;
  const cuts = (P.cuts || []).filter((c) => c && Number.isFinite(c.t) && Number.isInteger(c.node) && c.node >= 0).map((c) => {
    // zapasy w korzeniach najniższe od końca przyrostu pędów do późnego lata (Kays i Canham 1991)
    const f = c.t - Math.floor(c.t), low = f > flushEnd && f < lateSummer;
    return { ...c, Y: f < burst ? Math.floor(c.t) : Math.floor(c.t) + 1, season: low ? PR.summer : 1, applied: false };
  }).sort((a, b) => a.t - b.t);
  // dawka cięcia w roku: ułamek liści (metamerów z zeszłego roku) usuniętych wszystkimi cięciami tego roku
  const dose = new Map(), leafBase = new Map();
  const leavesOf = (i, year) => { let c = 0; const st = [i]; while (st.length) { const n = nodes[st.pop()]; if (n.dead <= year - 1) continue; if (n.y === year - 1) c++; if (n.main >= 0) st.push(n.main); st.push(...n.lats); } return c; };
  const addDose = (i, year) => {
    if (!leafBase.has(year)) { let c = 0; for (const n of nodes) if (n.dead > year - 1 && n.y === year - 1) c++; leafBase.set(year, Math.max(1, c)); }
    dose.set(year, (dose.get(year) || 0) + leavesOf(i, year) / leafBase.get(year));
  };
  const reserveK = (year) => { const d = dose.get(year) || 0; return d <= PR.dose ? PR.reserve : Math.max(0.6, PR.reserve - PR.doseFall * (d - PR.dose)); };
  const slowAt = (year) => { let k = 1; for (const [y, d] of dose) if (d > PR.dose && year >= y && year < y + 2) k = Math.min(k, Math.max(0.5, 1 - PR.doseSlow * (d - PR.dose))); return k; };
  // wilki: niezależny los (hasz węzła i roku), żeby drzewo bez cięć było takie samo jak przedtem
  const hrnd = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
  function waterSprouts(year) {
    let d = 0, on = false;
    let cutK = PR.sproutCut ? 0 : 1;   // sproutCut [d0, d1]: odrosty rosną ze średnicą cięcia — od 0 przy d0 do pełnych przy d1
    for (const c of cuts) if (c.applied && year >= c.Y && year < c.Y + 3) {
      on = true; d = Math.max(d, dose.get(c.Y) || 0);
      if (PR.sproutCut) cutK = Math.max(cutK, Math.min(1, Math.max(0, ((c.diam || 0) - PR.sproutCut[0]) / (PR.sproutCut[1] - PR.sproutCut[0]))));
    }
    if (!on || cutK <= 0) return;
    for (const n of nodes) {
      if (n.dead <= year || year - n.y < 3 || n.d[1] > PR.sproutFlat || n.bud.alive || n.bud.ws) continue;
      const ax = rot(perp(n.d), n.d, n.bud.az || 0);
      if (PR.sproutFlat < 1 && ax[1] < 0.4) continue;              // pąk na wierzchu konaru (gatunek z sproutFlat 1 — z każdej strony pnia)
      const p = PR.sproutP * (PR.sproutLight ? budLight(n.p1, 0) : 1) * (1 + 4 * d) * cutK;
      if (hrnd(n.i, year) < p) {
        n.bud.alive = true; n.bud.active = true; n.bud.idle = 0; n.bud.rel = year; n.bud.ws = year;
        // wilk korzysta z zapasu po cięciu jak pąki obudzone pod cięciem (budsFor) — z wagą sproutShare
        for (let b = boosts.length - 1; b >= 0; b--) if (boosts[b].buds && year >= boosts[b].y0 && year < boosts[b].y0 + 3) { boosts[b].buds.push([n.i, PR.sproutShare]); break; }
      }
    }
  }
  // odrosty od nasady (gatunki wielopniowe — species.js → basal): pąk przy ziemi budzi się co rok z szansą p;
  // wyrasta prosto w górę, odchylony od pnia (lean), z grawitropizmem pnia; w cieniu obumiera jak każda gałąź
  function basalSprouts(year) {
    const B = sp.basal;
    for (const n of nodes) {
      if (n.dead <= year || n.p0[1] > B.h || n.bud.alive || year - n.y < 1) continue;
      if (hrnd(n.i * 3 + 1, year) < B.p) { n.bud.alive = true; n.bud.active = true; n.bud.idle = 0; n.bud.rel = year; n.bud.ws = year; n.bud.basal = true; }
    }
  }
  const boosts = [];
  // zasób z korzeni i zapasów po cięciu: przez 3 lata (połowa co rok) — do węzła (usunięcie gałęzi) albo prosto do
  // pąków obudzonych pod skróceniem, najwięcej górny (budsFor)
  function boostsFor(year) {
    const m = new Map();
    for (const b of boosts) { const k = year - b.y0; if (!b.buds && k >= 0 && k < 3) m.set(b.node, (m.get(b.node) || 0) + b.v * Math.pow(0.5, k)); }
    return m;
  }
  function budsFor(year) {
    const m = new Map();
    for (const b of boosts) {
      const k = year - b.y0; if (!b.buds || k < 0 || k >= 3) continue;
      const live = b.buds.filter(([i]) => nodes[i].bud.alive && nodes[i].dead > year), W = live.reduce((a, [, w]) => a + w, 0) || 1;
      for (const [i, w] of live) m.set(i, (m.get(i) || 0) + b.v * reserveK(b.y0) * Math.pow(0.5, k) * w / W);
    }
    return m;
  }
  const rmTree = (i, t, year) => {   // usunięcie części drzewa: znika w chwili cięcia, w symulacji martwa od tego roku
    const st = [i];
    while (st.length) { const n = nodes[st.pop()]; n.removed = Math.min(n.removed, t); if (n.dead > year) n.dead = year; n.tip = false; n.bud.alive = false; if (n.main >= 0) st.push(n.main); st.push(...n.lats); }
  };
  const axisStart = (i) => { let a = nodes[i]; while (a.parent >= 0 && nodes[a.parent].main === a.i) a = nodes[a.parent]; return a; };
  function applyCut(c, year) {
    const n = nodes[c.node];
    if (!n || n.dead <= year - 1 || n.removed <= c.t) return;
    c.applied = true;
    const vWas = Math.max(0, n.v || 0);
    if (c.kind === 'collar' || c.kind === 'flush') {          // cała gałąź od miejsca wyrastania
      const a0 = axisStart(n.i);
      if (a0.parent < 0) return;                             // pnia się tak nie usuwa
      c.junction = a0.parent; c.base = a0.i;
      addDose(a0.i, year); c.diam = 2 * (a0.r ? a0.r[Math.max(0, Math.min(a0.r.length - 1, year - 1 - a0.y))] || sp.r0 : sp.r0);
      boosts.push({ node: a0.parent, v: Math.max(0, a0.v || 0) * PR.collarShare * c.season, y0: year });
      rmTree(a0.i, c.t, year);
      return;
    }
    // skrócenie: znika wszystko nad cięciem; metamer cięty zostaje kikutem długości pos · len (zamiera do pąka)
    addDose(n.i, year);
    if (n.main >= 0) rmTree(n.main, c.t, year);
    for (const l of n.lats) rmTree(l, c.t, year);
    // pierwszy metamer gałęzi bocznej zaczyna się w osi macierzystej: jego początek jest w drewnie macierzystym.
    // Cięcie (i kikut) liczy się od kory: powierzchnia cięcia (koło o promieniu gałęzi) musi wyjść całe poza korę
    // macierzystą — s = (R_mac + r · |cos θ|) / sin θ wzdłuż gałęzi (θ — kąt do osi macierzystej)
    let stubIn = 0;
    const Pn = n.parent >= 0 ? nodes[n.parent] : null;
    if (Pn && Pn.main !== n.i && Pn.r) {
      const rP = Pn.r[Math.max(0, Math.min(Pn.r.length - 1, year - 1 - Pn.y))] || sp.r0, rN = n.r ? n.r[Math.max(0, Math.min(n.r.length - 1, year - 1 - n.y))] || sp.r0 : sp.r0;
      const cs = Math.abs(n.d[0] * Pn.d[0] + n.d[1] * Pn.d[1] + n.d[2] * Pn.d[2]), sn = Math.max(0.2, Math.sqrt(Math.max(0, 1 - cs * cs)));
      stubIn = Math.min(n.len, (rP + rN * cs) / sn);
    }
    n.stubIn = stubIn;
    // nad pąkiem: 1 cm (pos) ponad korę; z kikutem: miejsce wskazane na korze, ale nie w drewnie macierzystym
    const at = Math.max(0.005, (c.pos || 0) * n.len);
    n.stub = Math.min(n.len, c.kind === 'stub' ? Math.max(at, stubIn + 0.005) : stubIn + at);
    n.cutT = c.t; n.dead = year; n.tip = false; n.bud.alive = false;
    const P0 = n.parent >= 0 ? nodes[n.parent] : null;
    if (!P0) return;
    c.below = P0.i;
    // redukcja: tuż pod cięciem żywa gałąź boczna ≥ 1/3 grubości ciętej (ANSI A300) — przejmuje prowadzenie, pąki nie ruszają
    const rC = n.r ? n.r[Math.min(n.r.length - 1, year - 1 - n.y)] || sp.r0 : sp.r0;
    c.diam = 2 * rC;
    let lead = null;
    for (const l of P0.lats) { const L = nodes[l]; if (L.dead > year && L.removed > c.t && L.r) { const rl = L.r[Math.min(L.r.length - 1, year - 1 - L.y)] || 0; if (rl >= rC / 3 && (!lead || rl > lead.r)) lead = { i: l, r: rl }; } }
    if (lead && year - n.y >= 3) {   // redukcja dotyczy starszego drewna (cięcie do bocznej, nie do pąka)
      c.reduction = true;
      for (let i = lead.i; i >= 0; i = nodes[i].main) nodes[i].order = n.order;   // gałąź przejmuje rząd osi (grawitropizm)
      return;
    }
    // pąki pod cięciem: na pędzie pionowym tuż pod cięciem, na pochylonym dalej w dół
    const incl = 1 - Math.max(0, n.d[1]), R = Math.round(PR.zoneUp + (PR.zoneFlat - PR.zoneUp) * incl), rel = [];
    let m = P0, k = 0;
    while (m && k < R) {
      const age = year - m.y, p = age <= 3 ? 1 : PR.dormantP * (age <= PR.dormantLife ? 1 : Math.exp(-(age - PR.dormantLife) / 20));   // śpiące pąki na starszym drewnie
      if (m.dead > year && rnd() < p * (1 - 0.12 * k)) { m.bud.alive = true; m.bud.active = true; m.bud.idle = 0; m.bud.rel = year; if (!rel.length) m.bud.lead = true; rel.push([m.i, Math.pow(0.6, k)]); }
      if (m.parent < 0 || nodes[m.parent].main !== m.i) break;
      m = nodes[m.parent]; k++;
    }
    // ostrzejsze cięcie — silniejsze odrastanie (drzewo odbudowuje równowagę korzeń–pęd)
    if (rel.length) boosts.push({ node: P0.i, v: vWas * c.season, k: true, y0: year, buds: rel });
  }

  const stats = [];
  function radii(year) {   // reguła Leonarda od końców do pnia; drewno nie maleje
    const D = P.leonardo, r0D = Math.pow(sp.r0, D);
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i], j = year - n.y;
      if (!n.r) n.r = new Float32Array(YRS + 1 - n.y);
      const prev = j > 0 ? n.r[j - 1] : 0;
      if (n.dead <= year) { n.r[j] = prev; n.sum = 0; continue; }
      let s = n.main < 0 ? r0D : 0;
      if (n.main >= 0 && nodes[n.main].dead > year) s += nodes[n.main].sum;
      for (const c of n.lats) if (nodes[c].dead > year) s += nodes[c].sum;
      n.sum = s;
      n.r[j] = Math.max(prev, Math.pow(s, 1 / D));
    }
  }
  function record(year) {
    let h = 0, lv = 0, cr = 0, alive = 0;
    for (const n of nodes) {
      if (n.dead <= year) continue;
      alive++;
      if (n.p1[1] > h) h = n.p1[1];
      if (n.y === year) { lv += n.leaves + (n.main < 0 || nodes[n.main].y !== n.y ? sp.rosette || 0 : 0); cr = Math.max(cr, Math.hypot(n.p1[0], n.p1[2])); }
    }
    for (const r of short) if (r.y === year && nodes[r.n].dead > year) lv += sp.shortLeaves;
    // pierśnica: pień (oś zerowa) na wysokości 1,3 m
    let dbh = 0;
    // jeden pień (dąb): oś zerowa; wiele pni albo osie kończone kwiatostanem (species.js → basal, flower) — najgrubszy
    // żywy pęd na tej wysokości
    const multi = sp.basal || sp.flower;
    if (!multi) for (const n of nodes) if (n.order === 0 && n.p0[1] <= 1.3 && n.p1[1] > 1.3) { dbh = 2 * n.r[year - n.y]; break; }
    if (!dbh) for (const n of nodes) if (n.dead > year && n.p0[1] <= 1.3 && n.p1[1] > 1.3) dbh = Math.max(dbh, 2 * n.r[year - n.y]);
    // podstawa korony: 5 % najniższych liści
    const ys = []; for (const n of nodes) if (n.y === year && n.dead > year) ys.push(n.p1[1]);
    ys.sort((a, b) => a - b);
    stats.push({ year, height: h, dbh, nodes: alive, leaves: lv, crown: 2 * cr, crownBase: ys.length ? ys[Math.floor(ys.length * 0.05)] : 0, light: nodes[0] ? nodes[0].Q : 0 });
  }

  // rok 0: siewka z żołędzia — pęd 2 metamerów prosto w górę
  shoot(-1, [0, 1, 0], 2, 0, 0, 0);
  radii(0); record(0);

  for (let year = 1; year < YRS; year++) {
    for (const c of cuts) if (c.Y === year) applyCut(c, year);
    shadows(year);
    // światło pąków i suma w stronę korzenia
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      n.Qt = n.Qb = 0; n.Q = 0; n.n = 0;
      if (n.dead <= year) continue;
      const own = S.a * (S.self ?? 0.35);
      if (n.tip) n.Qt = budLight(n.p1, own);
      if (n.bud.alive && n.bud.active) n.Qb = budLight(n.p1, own) * 0.9 * (sp.opposite ? 2 : 1);
      // pąk od nasady krzewu (species.js → basal.q): rośnie z zapasów korzeni, nie tylko ze światła przy ziemi
      if (n.bud.basal && sp.basal.q) n.Qb = Math.max(n.Qb, sp.basal.q);
      let Q = n.Qt + n.Qb, cnt = 1;
      if (n.main >= 0 && nodes[n.main].dead > year) { Q += nodes[n.main].Q; cnt += nodes[n.main].n; }
      for (const c of n.lats) if (nodes[c].dead > year) { Q += nodes[c].Q; cnt += nodes[c].n; }
      n.Q = Q; n.n = cnt;
    }
    // samooczyszczanie: gałąź boczna z małym światłem na metamer obumiera (po shedYears takich lat)
    for (const n of nodes) {
      if (n.dead <= year || n.parent < 0 || n.k !== 0 || nodes[n.parent].main === n.i || year - n.y < 2) continue;
      if (n.Q / n.n < P.shed) n.low = (n.low || 0) + 1; else n.low = 0;
      if (n.low >= sp.shedYears) kill(n.i, year);
    }
    // krzew (species.js → basal.life): pęd od nasady żyje life lat — potem obumiera nad strefą nasady, a strefa
    // z pąkami zostaje i wypuszcza nowe pędy (odnawianie krzewu od dołu)
    if (sp.basal && sp.basal.life) {
      const B = sp.basal;
      for (const n of nodes) {
        if (n.dead <= year || n.k !== 0 || n.p0[1] > B.h || (n.parent >= 0 && nodes[n.parent].main === n.i) || year - n.y < B.life * (1 - (B.lifeVar || 0) + 2 * (B.lifeVar || 0) * hrnd(n.i * 5 + 3, 0))) continue;   // lifeVar — rozrzut długości życia pędów
        let a = n; while (a.p0[1] <= B.h && a.main >= 0) a = nodes[a.main];
        if (a.p0[1] > B.h && a.dead > year) kill(a.i, year);
      }
    }
    // przydział zasobu od korzenia (Borchert–Honda)
    const lam = P.apical[0] + (P.apical[1] - P.apical[0]) * Math.min(1, year / sp.apicalAge);
    if (cuts.length) waterSprouts(year);
    if (sp.basal) basalSprouts(year);
    nodes[0].v = P.alpha * nodes[0].Q * (cuts.length ? slowAt(year) : 1);
    const grows = [], boostAt = boostsFor(year), budAt = budsFor(year);
    for (const n of nodes) {
      if (n.dead <= year) continue;
      const v = n.v + (boostAt.get(n.i) || 0);
      const mQ = n.main >= 0 && nodes[n.main].dead > year ? nodes[n.main].Q : n.Qt;
      let lQ = n.Qb; for (const c of n.lats) if (nodes[c].dead > year) lQ += nodes[c].Q;
      // basitonia (species.js → basal.lam): przy nasadzie kontrola wierzchołkowa słaba — pędy od nasady dostają więcej
      const L = sp.basal && sp.basal.lam != null && n.p1[1] <= sp.basal.h ? sp.basal.lam : lam;
      const den = L * mQ + (1 - L) * lQ || 1, vm = v * L * mQ / den, vl = v * (1 - L) * lQ / den;
      if (n.main >= 0) nodes[n.main].v = vm; else if (n.tip) grows.push([n, true, vm]);
      const lt = lQ || 1;
      for (const c of n.lats) if (nodes[c].dead > year) nodes[c].v = vl * nodes[c].Q / lt;
      if (n.bud.alive && n.bud.active) grows.push([n, false, vl * n.Qb / lt + (budAt.get(n.i) || 0)]);
    }
    // los pąków: ⌊v⌋ metamerów
    for (const [n, terminal, v] of grows) {
      const m = Math.min(sp.maxShoot, Math.floor(v + rnd() * 0.5));
      if (m < 1) {
        // słaby pąk: krótkopęd — rozeta liści bez wydłużenia (u dębu wewnątrz korony), pąk żyje dalej
        if (v >= sp.shortMin) { short.push({ n: n.i, y: year, k: short.length }); if (terminal) n.tipIdle = 0; else n.bud.idle = 0; continue; }
        if (terminal) { if (++n.tipIdle > 3) n.tip = false; } else if (++n.bud.idle > 3) n.bud.alive = false;
        continue;
      }
      let dir;
      if (terminal) dir = n.d.slice();
      else {
        // pąk boczny: od osi o kąt angle, w stronę liścia (filotaksja 2/5)
        const ax = rot(perp(n.d), n.d, n.bud.az), side = norm(cross(n.d, ax));
        dir = norm(rot(n.d, side, P.angle * Math.PI / 180));
        n.bud.alive = false;
      }
      if (!terminal && n.bud.ws) {   // wilk: prosto w górę, z grawitropizmem osi głównej
        n.bud.alive = false;
        // odrost od nasady albo z pnia (sproutFlat 1): odchylony od pnia w stronę pąka, żeby nie wyrósł w pniu
        const lean = n.bud.basal ? sp.basal.lean : PR.sproutFlat >= 1 ? 0.35 : 0, ax = lean ? rot(perp(n.d), n.d, n.bud.az || 0) : null;
        n.bud.basal = false;
        shoot(n.i, lean ? norm([ax[0] * lean + n.d[0] * 0.15, 1, ax[2] * lean + n.d[2] * 0.15]) : norm([n.d[0] * 0.15, 1, n.d[2] * 0.15]), m, year, n.order + 1, year, true, year); continue;
      }
      // pąki naprzeciwległe (species.js → opposite): para pędów po obu stronach węzła, zasób po połowie
      // (przy jednym metamerze rośnie tylko jeden — ulistnienie bywa podnaprzeciwległe)
      const pair = !terminal && sp.opposite, m2 = pair ? Math.floor(m / 2) : 0, m1 = m - m2;
      const dir2 = pair && m2 >= 1 ? (() => { const ax = rot(perp(n.d), n.d, (n.bud.az || 0) + Math.PI), side = norm(cross(n.d, ax)); return norm(rot(n.d, side, P.angle * Math.PI / 180)); })() : null;
      const mark = !terminal && n.bud.rel != null ? year : 0;
      if (!terminal && n.bud.lead) {   // pąk tuż pod skróceniem przejmuje oś: kierunek bliżej osi, rząd osi
        dir = norm([dir[0] + n.d[0] * 1.5, dir[1] + n.d[1] * 1.5, dir[2] + n.d[2] * 1.5]);
        shoot(n.i, dir, m1, year, n.order, year, false, year);
        if (dir2) shoot(n.i, dir2, m2, year, n.order + 1, year, false, year);
        continue;
      }
      // pod wiechą (wzrost sympodialny): para pąków przejmuje oś — pędy mają rząd osi (grawitropizm osi)
      const relay = !terminal && n.flower != null, ord = terminal || relay ? n.order : n.order + 1;
      shoot(n.i, dir, m1, year, ord, year, false, mark);
      if (dir2) shoot(n.i, dir2, m2, year, relay ? n.order : n.order + 1, year, false, mark);
    }
    // pąki boczne starsze niż 3 lata (śpiące) zasychają
    for (const n of nodes) if (n.bud.alive && year - n.y > 3 && !(n.bud.rel >= year - 1)) n.bud.alive = false;
    radii(year); record(year);
    if (P.onYear) P.onYear(year, YRS, nodes.length);
    // limit metamerów (ochrona pamięci przy skrajnych parametrach): symulacja kończy się na tym roku — jawnie (limit)
    if (nodes.length > P.maxNodes && year < YRS - 1) { limit = { year: year + 1, nodes: nodes.length, max: P.maxNodes, asked: YRS }; YRS = year + 1; break; }
  }
  function kill(i, year) {
    const st = [i];
    while (st.length) { const n = nodes[st.pop()]; if (n.dead <= year) continue; n.dead = year; n.tip = false; n.bud.alive = false; if (n.main >= 0) st.push(n.main); st.push(...n.lats); }
  }
  const { onYear, ...params } = P;   // bez funkcji — wynik da się przesłać z wątku (grow-worker.js)
  return { nodes, short, years: YRS, stats, sp, params, cuts, limit };
}

/** Promień węzła w chwili t (lata, ułamek — pora roku): przyrost kambium od pękania pąków do końca lata. */
export function radiusAt(n, t) {
  const y = Math.floor(t), f = t - y, j = y - n.y;
  if (!n.r || j < 0) return 0;
  const a = n.r[Math.min(j, n.r.length - 1)], prev = j > 0 ? n.r[Math.min(j - 1, n.r.length - 1)] : 0;
  const c = Math.min(1, Math.max(0, (f - 0.33) / 0.4));
  return prev + (a - prev) * c * c * (3 - 2 * c);
}

/** Rana po cięciu c (z tree.cuts, po symulacji) i kąt cięcia (° od prostopadłego): szerokość, długość, pole, kiedy
 *  zarośnie. Szerokość rany maleje o 2,6 mm na każdy 1 mm przyrostu na grubość pędu, na którym jest rana
 *  (Neely 1970; kształt rany mało ważny); cięcie przy
 *  obrączce: rana ~5 % szersza od gałęzi, na równo z pniem ~40 % (Neely 1988: 4–6 % i 32–51 %); kikut zamiera do pąka
 *  i rana zaczyna zarastać dopiero po nim. openAt(t) — ułamek szerokości jeszcze otwartej. */
export function cutWound(tree, c, angle = 0) {
  const nodes = tree.nodes, n = nodes[c.node];
  if (!n) return null;
  const Y0 = Math.floor(c.t), at = (m, y) => (m && m.r ? m.r[Math.max(0, Math.min(m.r.length - 1, y - m.y))] || 0 : 0);
  const removal = c.kind === 'collar' || c.kind === 'flush';
  const cutNode = removal ? nodes[c.base ?? c.node] : n, host = removal ? nodes[c.junction ?? cutNode.parent] : nodes[n.parent] || n;
  const r = Math.max(tree.sp.r0, at(cutNode, Y0)), widen = c.kind === 'flush' ? 1.4 : c.kind === 'collar' ? 1.05 : 1;
  const width = 2 * r * widen, length = width / Math.cos(Math.min(75, Math.abs(angle)) * Math.PI / 180), area = Math.PI / 4 * width * length;
  const stubLen = c.kind === 'stub' ? Math.max(0, (n.stub || 0) - (n.stubIn || 0)) : 0, delay = stubLen > 0.02 ? 1 + Math.min(3, stubLen / 0.05) : 0;
  // narastanie od brzegu: adv[j] — na koniec roku (start − 1 + j); pierwszy sezon to rok, w którym cięcie zadziałało
  // (cięcie w spoczynku przed pękaniem pąków — jeszcze ten sam rok)
  const start = Number.isInteger(c.Y) ? c.Y : Y0 + 1, adv = [0];
  let closed = null;
  for (let y = start, a = 0; y < tree.years; y++) {
    if (y - start + 1 > delay) a += 1.3 * Math.max(0, at(host, y) - at(host, y - 1));   // szerokość −2,6 mm na 1 mm przyrostu (Neely 1970)
    adv.push(a);
    if (closed === null && 2 * a >= width) closed = y;
  }
  const g = (f) => Math.min(1, Math.max(0, (f - 0.33) / 0.4));   // przyrost od pękania pąków do końca lata
  return {
    r, width, length, area, closed, stub: stubLen, delay,
    openAt(t) {
      if (t < c.t) return 1;
      const j = Math.floor(t) - (start - 1);
      if (j < 1) return 1;
      const a0 = adv[Math.min(adv.length - 1, j - 1)] || 0, a1 = adv[Math.min(adv.length - 1, j)] || 0;
      return Math.max(0, 1 - 2 * (a0 + (a1 - a0) * g(t - Math.floor(t))) / width);
    },
  };
}
