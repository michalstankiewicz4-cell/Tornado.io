// Dąb z symulacji, liczony w osobnym wątku: GrowKit (js/models/plants/growkit/grow.js — ta sama symulacja co
// w laboratorium biologicznym, te same dane gatunku OAK) i pakowanie drzewa do tablic dla karty.
//   { type: 'grow', years, seed } → { type: 'progress', year, years, nodes }…, na końcu { type: 'tree', … }
//   { type: 'leaves', y }         → { type: 'leaves', y, n, A, Q, C, B } — wszystkie liście roku y (każdy osobno)
//   { type: 'index', a, b, cap }  → { type: 'index', a, b, idx } — trójkąty gałęzi, które stoją w latach a…b
// Drzewo ma ok. 440 tys. metamerów (także martwych), więc na kartę idą tylko indeksy tych, które akurat stoją.
import { growTree } from '../../models/plants/growkit/grow.js';
import { SPECIES } from '../../models/plants/growkit/species.js';
import { lcg } from '../../core/rng.js';
import { height } from './terrain.js';

const UM = 3;                       // jednostek na metr (skala sceny)
const RW = 2048;                    // szerokość tekstury promieni
const SP = SPECIES.oak;
const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
const half = (v) => {               // liczba nieujemna, mała → half float
  if (v < 6.2e-5) return Math.round(v / 5.960464e-8);
  f32[0] = v; const x = u32[0], e = ((x >> 23) & 255) - 112; return (e << 10) + ((x & 0x7fffff) + 0x1000 >> 13);
};
let T = null;                       // spakowane drzewo (zostaje w wątku)

function grow(years, seed) {
  const tree = growTree(SP, { years, seed, maxNodes: 700000, onYear: (year, n, nodes) => { if (year % 3 === 0) self.postMessage({ type: 'progress', year, years: n, nodes }); } });
  const nodes = tree.nodes, N = nodes.length, YRS = tree.years, ph = SP.phen, r0 = SP.r0;
  const par = new Int32Array(N), main = new Int32Array(N), sb = new Int32Array(N), Y = new Uint8Array(N), dead = new Uint8Array(N), k = new Uint8Array(N), side = new Uint8Array(N);
  const D = new Float32Array(N * 3), az = new Float32Array(N), fb = new Float32Array(N), fs = new Float32Array(N), seedL = new Uint32Array(N), rmax = new Float32Array(N);
  const X = new Float32Array((N + 1) * 3);  // końce metamerów; [N] — początek pnia
  X[N * 3 + 1] = -.05 * UM;
  const rnd = lcg(seed * 31 + 5);            // ten sam los co w widoku GrowKit (mesh.js) — ten sam rozkład pąków i liści
  for (const n of nodes) {
    const i = n.i; par[i] = n.parent < 0 ? N : n.parent; main[i] = n.main; Y[i] = n.y; dead[i] = n.dead === Infinity ? 255 : n.dead; k[i] = n.k; az[i] = n.bud.az || 0;
    D[i * 3] = n.d[0]; D[i * 3 + 1] = n.d[1]; D[i * 3 + 2] = n.d[2];
    X[i * 3] = n.p1[0] * UM; X[i * 3 + 1] = n.p1[1] * UM; X[i * 3 + 2] = n.p1[2] * UM;
    fb[i] = n.spring ? ph.burst + .008 * n.k + rnd() * .012 : ph.lammas + .008 * (n.k - SP.firstFlush) + rnd() * .01;
    seedL[i] = (rnd() * 4294967295) >>> 0;
    side[i] = n.lats.length ? 1 : 0;
    // przyrost (wiosenny albo świętojański) wydłuża się jako całość od swojej nasady
    const first = n.k === 0 || n.k === SP.firstFlush; sb[i] = first ? par[i] : sb[n.parent]; fs[i] = first ? fb[i] : fs[n.parent];
    let m = 0; for (let j = 0, e = YRS - n.y; j < e; j++) if (n.r[j] > m) m = n.r[j]; rmax[i] = m;
  }
  // do rysowania gałąź idzie dalej najgrubszym odgałęzieniem (jak w pokazie), nie zawsze osią z symulacji: gdy boczna przerosła
  // przewodnik, rura nie urywa się grubym kikutem. Same promienie i miejsca się nie zmieniają.
  const next = main.slice(); for (let i = 0; i < N; i++) { const a = par[i]; if (a !== N && (next[a] < 0 || rmax[i] > rmax[next[a]] * 1.0001)) next[a] = i; }
  // wygładzenie osi do rysowania (jak w pokazie): dwa lekkie przejścia, a grube odcinki mocniej — pień nie ma ostrych załamań
  for (let it = 0; it < 2; it++) { const Z = X.slice(); for (let i = 1; i < N; i++) { const a = par[i], b = next[i]; if (b < 0 || a === N) continue; for (let c = 0; c < 3; c++) X[i * 3 + c] = .5 * Z[i * 3 + c] + .25 * Z[a * 3 + c] + .25 * Z[b * 3 + c]; } }
  {
    const L = []; for (let i = 1; i < N; i++) { const a = par[i], b = next[i]; if (b < 0 || a === N) continue; const w = Math.min(.5, Math.max(0, rmax[i] / SP.metamer * .35 - .12)); if (w > .01) L.push([i, a, b, w, 90 * Math.min(1, Math.max(.1, w * 2.4))]); }
    for (let it = 0; it < 90; it++) for (const [i, a, b, w, m] of L) if (it < m) for (let c = 0; c < 3; c++) X[i * 3 + c] += ((X[a * 3 + c] + X[b * 3 + c]) * .5 - X[i * 3 + c]) * w;
  }
  // korzenie wychodzące z ziemi — z pokazu (wygląd, nie dane): grubieją razem z pniem
  const q = lcg(20261223), Rr = (a, b) => a + q() * (b - a), roots = [];
  for (let r = 0; r < 9; r++) {
    let a = r / 9 * 6.283 + Rr(-.25, .25), x = 0, z = 0; const len = Rr(1.8, 3.6), n = 15, ch = [];
    for (let j = 1; j <= n; j++) { a += Rr(-.34, .34); x += Math.cos(a) * len / n; z += Math.sin(a) * len / n; ch.push({ p: [x * UM, height(x * UM, z * UM) + Rr(-.036, .03), z * UM], born: 14 + j * 4 + r, s: j / n }); }
    roots.push(ch);
  }
  // promienie: wiersz y + 1 = koniec roku y (wiersz 0 — zero); osobno tylko metamery grubsze od pędu tegorocznego
  const id = new Int32Array(N).fill(-1); let nr = 0; for (let i = 0; i < N; i++) if (rmax[i] > r0 * 1.15) id[i] = nr++;
  for (const ch of roots) for (const o of ch) o.id = nr++;
  const RH = Math.ceil(nr / RW), KF = YRS + 1, tex = new Uint16Array(RW * RH * KF), trunk = new Float32Array(KF);
  for (let y = 0; y < YRS; y++) trunk[y + 1] = nodes[0].r[y];   // nasada pnia
  for (const n of nodes) { const j = id[n.i]; if (j < 0) continue; for (let y = n.y; y < YRS; y++) tex[(y + 1) * RW * RH + j] = half(n.r[y - n.y] * UM); }
  for (const ch of roots) for (const o of ch) for (let y = 1; y <= YRS; y++) tex[y * RW * RH + o.id] = half(trunk[y] * UM * .34 * Math.pow(1 - o.s, 1.1) * sst(o.born, o.born + 90, y));

  // ---------- siatka gałęzi: pierścień na końcu każdego metameru ----------
  const chains = []; for (let i = 0; i < N; i++) if (par[i] === N || next[par[i]] !== i) chains.push(i);
  // cienki pęd bez odgałęzień w środku przyrostu: dwa metamery jako jeden odcinek (ten sam przebieg, mniej trójkątów)
  const skip = new Uint8Array(N); for (let i = 0; i < N; i++) { const m = main[i]; if (m >= 0 && next[i] === m && !side[i] && rmax[i] < .006 && Y[m] === Y[i] && k[m] !== SP.firstFlush && k[i] !== 0 && !skip[par[i] === N ? i : par[i]]) skip[i] = 1; }
  const segOf = (r) => (r > .28 ? 44 : r > .10 ? 20 : r > .035 ? 12 : r > .013 ? 6 : 3), vOf = (s) => (s === 3 ? 3 : s + 1);   // najcieńsze: 3 boki bez szwu
  let nv = 0; for (const c of chains) { const s = vOf(segOf(rmax[c])); nv += s; for (let i = c; i >= 0; i = next[i]) if (!skip[i]) nv += s; }
  for (const ch of roots) nv += ch.length * 6;
  // wierzchołek (36 B): P miejsce · O skąd rośnie (nasada przyrostu − miejsce, × 3) i znacznik końca osi · Nn kierunek ·
  // W promień (numer w teksturze, −1 — pęd tegoroczny) i długość wzdłuż osi · B rok, rok śmierci, listwy kory, ziarno kory · E chwila w roku, kąt
  const P = new Float32Array(nv * 3), O = new Int8Array(nv * 4), Nn = new Int8Array(nv * 4), W = new Float32Array(nv * 2), B = new Uint8Array(nv * 4), E = new Uint16Array(nv * 2);
  const vFirst = new Uint32Array(N), seg = new Uint8Array(N), rootIdx = [];
  let v = 0;
  const t = [0, 0, 0], n = [0, 0, 0], b = [0, 0, 0], t0 = [0, 0, 0];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; };
  // rura wzdłuż punktów: pts [x, y, z], rr — promień (jedn.) do wygładzenia kierunku, put(ring, j, kąt)
  function tube(pts, s, rr, rid, sd, trunkLike, info) {
    const V = vOf(s); let len = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]; if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      const R = rr[i] * .9, dist = (o) => Math.hypot(pts[o][0] - p[0], pts[o][1] - p[1], pts[o][2] - p[2]);
      let u = Math.min(i + 1, pts.length - 1), w = Math.max(i - 1, 0); while (u < pts.length - 1 && dist(u) < R) u++; while (w > 0 && dist(w) < R) w--;
      for (let c = 0; c < 3; c++) t[c] = pts[u][c] - pts[w][c]; unit(t);
      if (trunkLike && p[1] < R) { const m = Math.min(1, 1 - p[1] / R); t[0] *= 1 - m; t[1] = t[1] * (1 - m) + m; t[2] *= 1 - m; unit(t); }
      if (!i) { n[0] = 1; n[1] = n[2] = 0; if (Math.abs(t[0]) > .9) { n[0] = 0; n[2] = 1; } }
      else {   // przeniesienie ramki: obrót t0 → t
        const cx = t0[1] * t[2] - t0[2] * t[1], cy = t0[2] * t[0] - t0[0] * t[2], cz = t0[0] * t[1] - t0[1] * t[0], d = t0[0] * t[0] + t0[1] * t[1] + t0[2] * t[2];
        if (d > -.999) { const g = 1 / (1 + d), dt = cx * n[0] + cy * n[1] + cz * n[2], nx = n[0] * d + (cy * n[2] - cz * n[1]) + cx * dt * g, ny = n[1] * d + (cz * n[0] - cx * n[2]) + cy * dt * g, nz = n[2] * d + (cx * n[1] - cy * n[0]) + cz * dt * g; n[0] = nx; n[1] = ny; n[2] = nz; }
      }
      { const d = n[0] * t[0] + n[1] * t[1] + n[2] * t[2]; for (let c = 0; c < 3; c++) n[c] -= t[c] * d; unit(n); }
      b[0] = t[1] * n[2] - t[2] * n[1]; b[1] = t[2] * n[0] - t[0] * n[2]; b[2] = t[0] * n[1] - t[1] * n[0]; t0[0] = t[0]; t0[1] = t[1]; t0[2] = t[2];
      const I = info(i);
      for (let j = 0; j < V; j++, v++) {
        const a = j / s * 6.28318, cs = Math.cos(a), sn = Math.sin(a);
        P[v * 3] = p[0]; P[v * 3 + 1] = p[1]; P[v * 3 + 2] = p[2];
        for (let c = 0; c < 3; c++) { Nn[v * 4 + c] = Math.round((n[c] * cs + b[c] * sn) * 127); O[v * 4 + c] = Math.round(Math.max(-1, Math.min(1, (I.o[c] - p[c]) / 3)) * 127); }
        O[v * 4 + 3] = I.end * 127; W[v * 2] = I.id; W[v * 2 + 1] = len;
        B[v * 4] = I.y; B[v * 4 + 1] = I.dead; B[v * 4 + 2] = rid; B[v * 4 + 3] = sd; E[v * 2] = Math.round(I.f * 65535); E[v * 2 + 1] = Math.round(j / s * 65535);
      }
    }
  }
  const at = (i) => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]];
  for (const c of chains) {
    const ids = [c]; for (let i = c; i >= 0; i = next[i]) if (!skip[i]) ids.push(i);
    const s = segOf(rmax[c]), pts = ids.map((i, j) => (j ? at(i) : at(par[c]))), rr = ids.map((i) => rmax[i] * UM), v0 = v;
    const rid = Math.max(3, Math.min(46, Math.round(6.283 * rmax[c] / .075))), sd = par[c] === N ? 0 : 1 + c * 37 % 91;
    tube(pts, s, rr, rid, sd, par[c] === N, (j) => { const i = ids[j]; return { id: id[i], o: j ? at(sb[i]) : pts[0], y: Y[i], f: fs[i], dead: dead[i], end: j === ids.length - 1 ? 1 : 0 }; });
    for (let j = 1; j < ids.length; j++) { vFirst[ids[j]] = v0 + j * vOf(s); seg[ids[j]] = s; }
  }
  for (const [r, ch] of roots.entries()) {
    const v0 = v; tube(ch.map((o) => o.p), 5, ch.map((o) => trunk[YRS] * UM * .34 * (1 - o.s)), 8, 240 + r, false, (j) => ({ id: ch[j].id, o: ch[j].p, y: Math.min(ch[j].born, 250), f: 0, dead: 255, end: 0 }));
    for (let j = 1; j < ch.length; j++) quads(rootIdx, v0 + j * 6, 5);
  }
  // początki lat (metamery i krótkopędy są w kolejności lat)
  const yN = new Uint32Array(YRS + 1).fill(N); for (let i = N - 1; i >= 0; i--) yN[Y[i]] = i; for (let y = YRS - 1; y >= 0; y--) if (yN[y] > yN[y + 1]) yN[y] = yN[y + 1];
  const S = tree.short, sN = new Uint32Array(S.length), sY = new Uint8Array(S.length), sK = new Uint32Array(S.length), sR = new Float32Array(S.length); S.forEach((s, i) => { sN[i] = s.n; sY[i] = s.y; sK[i] = s.k; sR[i] = nodes[s.n].r[s.y - nodes[s.n].y] || r0; });
  const yS = new Uint32Array(YRS + 1).fill(S.length); for (let i = S.length - 1; i >= 0; i--) yS[sY[i]] = i; for (let y = YRS - 1; y >= 0; y--) if (yS[y] > yS[y + 1]) yS[y] = yS[y + 1];
  T = { N, YRS, par, main, sb, Y, dead, D, az, fs, seedL, X, skip, vFirst, seg, rootIdx: Uint32Array.from(rootIdx), yN, yS, sN, sY, sK, sR };
  // największa liczba trójkątów w jednym roku i liści w roku — rozmiar buforów
  let cap = 0, leafCap = 0; for (let y = 0; y < YRS; y++) cap = Math.max(cap, count(y, y + 1)); for (let y = 0; y < YRS; y++) leafCap = Math.max(leafCap, leafCount(y));
  const stats = tree.stats.map((s) => ({ height: s.height, dbh: s.dbh, crown: s.crown, crownBase: s.crownBase, leaves: s.leaves, nodes: s.nodes }));
  const msg = { type: 'tree', N, nv, years: YRS, limit: tree.limit, stats, trunk, tex, RW, RH, KF, P, O, Nn, W, E, B, cap: Math.ceil(cap * 1.15), leafCap };
  self.postMessage(msg, [tex.buffer, P.buffer, O.buffer, Nn.buffer, W.buffer, E.buffer, B.buffer, trunk.buffer]);
}
function quads(out, a, s) { const V = s === 3 ? 3 : s + 1, z = a - V; for (let j = 0; j < s; j++) { const j1 = s === 3 ? (j + 1) % 3 : j + 1; out.push(z + j, z + j1, a + j, a + j, z + j1, a + j1); } }
// metamer stoi w latach a…b: wyrósł najpóźniej w b, a martwy nie odpadł przed a (stoi jeszcze deadStays lat)
const stands = (i, a) => T.dead[i] === 255 || T.dead[i] + SP.deadStays >= a;
function count(a, b) { let c = T.rootIdx.length; const e = T.yN[Math.min(T.YRS, b + 1)]; for (let i = 0; i < e; i++) if (!T.skip[i] && stands(i, a)) c += T.seg[i] * 6; return c; }
function index(a, b, cap) {
  b = Math.min(b, T.YRS - 1); let n = count(a, b); while (n > cap && b > a) { b = Math.floor((a + b) / 2); n = count(a, b); }
  const I = new Uint32Array(n); I.set(T.rootIdx); let o = T.rootIdx.length; const e = T.yN[Math.min(T.YRS, b + 1)];
  for (let i = 0; i < e; i++) if (!T.skip[i] && stands(i, a)) {
    const s = T.seg[i], V = s === 3 ? 3 : s + 1, u = T.vFirst[i], z = u - V;
    for (let j = 0; j < s; j++) { const j1 = s === 3 ? (j + 1) % 3 : j + 1; I[o++] = z + j; I[o++] = z + j1; I[o++] = u + j; I[o++] = u + j; I[o++] = z + j1; I[o++] = u + j1; }
  }
  self.postMessage({ type: 'index', a, b, idx: I }, [I.buffer]);
}
const endOf = (i) => T.main[i] < 0 || T.Y[T.main[i]] !== T.Y[i];
function leafCount(y) {
  let n = 0; for (let i = T.yN[y]; i < T.yN[y + 1]; i++) n += SP.leaves + (endOf(i) ? SP.rosette : 0);
  for (let s = T.yS[y]; s < T.yS[y + 1]; s++) if (T.dead[T.sN[s]] > y) n += SP.shortLeaves; return n;
}
// Liście roku y: na każdym metamerze tegorocznego pędu (skręt 144°), rozeta na końcu pędu i na krótkopędach — te same
// miejsca, kierunki i losy co w widoku GrowKit (mesh.js). Zwisanie suchego liścia i barwę liczy shader.
function leaves(y) {
  const n = leafCount(y), A = new Float32Array(n * 4), Q = new Int16Array(n * 4), C = new Int16Array(n * 4), B = new Uint16Array(n * 4), { X, D } = T, ph = SP.phen, I16 = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767);
  // kolejność przemieszana (krok względnie pierwszy z n): karta słabsza rysuje pierwszą część liści, równo z całej korony
  let step = Math.max(1, Math.round(n * .618)), c = 0, o = 0; const gcd = (a, b) => (b ? gcd(b, a % b) : a); while (gcd(step, n) !== 1) step++;
  const put = (i, s) => {
    const sh = s >= 0, r = lcg(sh ? (T.seedL[i] ^ Math.imul(T.sK[s] + 1, 2654435761)) >>> 0 : T.seedL[i]), cnt = sh ? SP.shortLeaves : SP.leaves + (endOf(i) ? SP.rosette : 0);
    const dx = D[i * 3], dy = D[i * 3 + 1], dz = D[i * 3 + 2], a = T.par[i] * 3, e = i * 3, up = Math.abs(dy) <= .9;
    // oś odniesienia: d × (góra albo x)
    let ax = up ? -dz : 0, ay = up ? 0 : dz, az = up ? dx : -dy; { const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; }
    const bx = dy * az - dz * ay, by = dz * ax - dx * az, bz = dx * ay - dy * ax, off = Math.max(.008, sh ? T.sR[s] + .004 : 0) * UM, z = T.sb[i] * 3;
    for (let j = 0; j < cnt; j++) {
      const rr = r(), w = T.az[i] + j * SP.divergence * Math.PI / 180, q = sh ? .97 : j < SP.leaves ? (j + .6) / SP.leaves : .92 + .08 * r(), cs = Math.cos(w), sn = Math.sin(w);
      const px = ax * cs + bx * sn, py = ay * cs + by * sn, pz = az * cs + bz * sn, lift = .35 + r() * .3, roll = (r() - .5) * .7;
      const x = X[a] + (X[e] - X[a]) * q + px * off, yy = X[a + 1] + (X[e + 1] - X[a + 1]) * q + py * off, zz = X[a + 2] + (X[e + 2] - X[a + 2]) * q + pz * off;
      A[o * 4] = x; A[o * 4 + 1] = yy; A[o * 4 + 2] = zz; A[o * 4 + 3] = SP.leaf[0] * (.8 + .4 * rr) * UM;
      if (!sh) { Q[o * 4] = I16((X[z] - x) / 3); Q[o * 4 + 1] = I16((X[z + 1] - yy) / 3); Q[o * 4 + 2] = I16((X[z + 2] - zz) / 3); } Q[o * 4 + 3] = I16(roll);
      C[o * 4] = I16((px * .8 + dx * .45) / 2); C[o * 4 + 1] = I16((py * .8 + dy * .45 + lift) / 2); C[o * 4 + 2] = I16((pz * .8 + dz * .45) / 2); C[o * 4 + 3] = I16(rr);
      const f = sh ? ph.burst + .01 : T.fs[i]; B[o * 4] = Math.round(f * 65535); B[o * 4 + 1] = sh || f < ph.lammas - .02 ? 0 : 65535; B[o * 4 + 2] = Math.round(((rr * 7919.37 + j * .618) % 1) * 65535); c++; o = c * step % n;
    }
  };
  for (let i = T.yN[y]; i < T.yN[y + 1]; i++) put(i, -1);
  for (let s = T.yS[y]; s < T.yS[y + 1]; s++) if (T.dead[T.sN[s]] > y) put(T.sN[s], s);
  self.postMessage({ type: 'leaves', y, n, A, Q, C, B }, [A.buffer, Q.buffer, C.buffer, B.buffer]);
}
self.onmessage = (e) => {
  const m = e.data;
  try { if (m.type === 'grow') grow(m.years, m.seed); else if (m.type === 'leaves') leaves(m.y); else if (m.type === 'index') index(m.a, m.b, m.cap); } catch (err) { self.postMessage({ type: 'error', error: String(err && err.message || err) }); }
};
