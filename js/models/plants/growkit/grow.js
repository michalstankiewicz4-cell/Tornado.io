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
// Wynik: węzły (metamery) z rokiem narodzin, kierunkiem, długością, rokiem śmierci i promieniem w każdym roku.
// Deterministyczne: to samo ziarno — to samo drzewo. Bez THREE (liczy się też w Node).
import { lcg } from '../../../core/rng.js';

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// obrót wektora v wokół osi k (jednostkowej) o kąt a (Rodrigues)
function rot(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
}
// dowolny wektor prostopadły do d (stały kierunek odniesienia dla filotaksji na osi)
function perp(d) { const a = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; return norm(cross(d, a)); }

/** growTree(sp, { seed, years, apical, alpha, leonardo, shed, light, gravity, angle }) →
 *  { nodes, years, stats: [{ year, height, dbh, nodes, leaves, crown, light }], sp }
 *  nodes[i]: { parent, order, y (rok narodzin), spring (true — wiosną, false — pęd świętojański), k (miejsce w pędzie),
 *    p0, d, len, leaves, dead (rok śmierci albo Infinity), r: Float32Array (promień na koniec roku y+j), main, lats } */
export function growTree(sp, o = {}) {
  const P = { years: 60, seed: 1, apical: sp.apical, alpha: sp.alpha, leonardo: sp.leonardo, shed: sp.shed, light: 1, gravity: 1, angle: sp.angle, ...o };
  const rnd = lcg(P.seed * 7919 + 13), YRS = Math.max(1, Math.min(150, P.years | 0));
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
      leaves: sp.leaves, dead: Infinity, main: -1, lats: [], tip: true, tipIdle: 0, bud: { alive: true, active: false, az, idle: 0 },
      r: null, Q: 0, Qb: 0, Qt: 0, n: 0, v: 0,
    };
    nodes.push(n);
    return n;
  }

  // shoot: pęd z pąka; dir0 — kierunek pierwszego metameru; n metamerów; z węzła parent (−1 — siewka)
  function shoot(parent, dir0, n, year, order, age) {
    let d = dir0.slice(), prev = parent, az = rnd() * Math.PI * 2;
    const g = order === 0 ? sp.tropism[1] : sp.tropism[2], first = [];
    const lammas = age < sp.lammasAge;
    const nn = lammas ? n : Math.min(n, sp.firstFlush);
    for (let k = 0; k < nn; k++) {
      if (k > 0) {
        // kierunek: poprzedni (prosto) + do światła + w górę + drobny los
        const opt = lightDir(nodes[prev].p1);
        d = norm([
          d[0] * sp.straight + opt[0] * sp.tropism[0] * P.light + (rnd() - 0.5) * sp.wobble * 2,
          d[1] * sp.straight + opt[1] * sp.tropism[0] * P.light + g * P.gravity + (rnd() - 0.5) * sp.wobble * 2,
          d[2] * sp.straight + opt[2] * sp.tropism[0] * P.light + (rnd() - 0.5) * sp.wobble * 2,
        ]);
      }
      az += sp.divergence * Math.PI / 180;
      const m = addNode(prev, d.slice(), year, k < sp.firstFlush, k, order, az);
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
      const c = (n.tip ? 1 : 0) + (n.bud.alive && n.bud.active ? 1 : 0); if (!c) continue;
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
    for (const n of nodes) if (n.order === 0 && n.p0[1] <= 1.3 && n.p1[1] > 1.3) { dbh = 2 * n.r[year - n.y]; break; }
    // podstawa korony: 5 % najniższych liści
    const ys = []; for (const n of nodes) if (n.y === year && n.dead > year) ys.push(n.p1[1]);
    ys.sort((a, b) => a - b);
    stats.push({ year, height: h, dbh, nodes: alive, leaves: lv, crown: 2 * cr, crownBase: ys.length ? ys[Math.floor(ys.length * 0.05)] : 0, light: nodes[0] ? nodes[0].Q : 0 });
  }

  // rok 0: siewka z żołędzia — pęd 2 metamerów prosto w górę
  shoot(-1, [0, 1, 0], 2, 0, 0, 0);
  radii(0); record(0);

  for (let year = 1; year < YRS; year++) {
    shadows(year);
    // światło pąków i suma w stronę korzenia
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      n.Qt = n.Qb = 0; n.Q = 0; n.n = 0;
      if (n.dead <= year) continue;
      const own = S.a * (S.self ?? 0.35);
      if (n.tip) n.Qt = budLight(n.p1, own);
      if (n.bud.alive && n.bud.active) n.Qb = budLight(n.p1, own) * 0.9;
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
    // przydział zasobu od korzenia (Borchert–Honda)
    const lam = P.apical[0] + (P.apical[1] - P.apical[0]) * Math.min(1, year / sp.apicalAge);
    nodes[0].v = P.alpha * nodes[0].Q;
    const grows = [];
    for (const n of nodes) {
      if (n.dead <= year) continue;
      const v = n.v;
      const mQ = n.main >= 0 && nodes[n.main].dead > year ? nodes[n.main].Q : n.Qt;
      let lQ = n.Qb; for (const c of n.lats) if (nodes[c].dead > year) lQ += nodes[c].Q;
      const den = lam * mQ + (1 - lam) * lQ || 1, vm = v * lam * mQ / den, vl = v * (1 - lam) * lQ / den;
      if (n.main >= 0) nodes[n.main].v = vm; else if (n.tip) grows.push([n, true, vm]);
      const lt = lQ || 1;
      for (const c of n.lats) if (nodes[c].dead > year) nodes[c].v = vl * nodes[c].Q / lt;
      if (n.bud.alive && n.bud.active) grows.push([n, false, vl * n.Qb / lt]);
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
      shoot(n.i, dir, m, year, terminal ? n.order : n.order + 1, year);
    }
    // pąki boczne starsze niż 3 lata (śpiące) zasychają
    for (const n of nodes) if (n.bud.alive && year - n.y > 3) n.bud.alive = false;
    radii(year); record(year);
  }
  function kill(i, year) {
    const st = [i];
    while (st.length) { const n = nodes[st.pop()]; if (n.dead <= year) continue; n.dead = year; n.tip = false; n.bud.alive = false; if (n.main >= 0) st.push(n.main); st.push(...n.lats); }
  }
  return { nodes, short, years: YRS, stats, sp, params: P };
}

/** Promień węzła w chwili t (lata, ułamek — pora roku): przyrost kambium od pękania pąków do końca lata. */
export function radiusAt(n, t) {
  const y = Math.floor(t), f = t - y, j = y - n.y;
  if (!n.r || j < 0) return 0;
  const a = n.r[Math.min(j, n.r.length - 1)], prev = j > 0 ? n.r[Math.min(j - 1, n.r.length - 1)] : 0;
  const c = Math.min(1, Math.max(0, (f - 0.33) / 0.4));
  return prev + (a - prev) * c * c * (3 - 2 * c);
}
