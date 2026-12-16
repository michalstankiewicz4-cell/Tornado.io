// GrowKit — rośliny zielne: rozwój w ciągu sezonu z reguł gatunku (species.js → herb). Wynik w tym samym układzie co
// growTree (węzły-metamery, stats), więc ten sam widok (mesh.js) go rysuje. Drzewo rośnie latami z konkurencji
// o światło; roślina zielna — według kalendarza rozwoju: kolejne węzły co phyllo (lata), międzywęźla rosną według
// profilu, na szczycie pędu kwiatostan, potem dojrzewanie i zasychanie. Czasy w węzłach są bezwzględne (lata od 0):
//   born — pojawienie się metameru, grow — czas wydłużania, rf — promień łodygi, nLeaves / leafL — liście,
//   senesce — liście żółkną, leafOff — liście znikają, dryStem — łodyga zasycha, gone — część znika (zbiór, rozpad),
//   flower = rok i fl = { type, open, close, end } — kwiatostan.
// Typy cyklu: annual (jeden sezon), biennial (1. rok rozeta, 2. kwitnie i obumiera), perennial (co rok od nowa z cebuli
// albo kępy; liczba pędów może rosnąć z latami).
import { lcg } from '../../../core/rng.js';

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const lerp = (a, b, x) => a + (b - a) * x;
// profil: tablica wartości wzdłuż pędu (u ∈ [0, 1]) — liniowo między punktami
const prof = (P, u) => { if (!Array.isArray(P)) return P; if (P.length === 1) return P[0]; const x = Math.min(0.9999, Math.max(0, u)) * (P.length - 1), i = Math.floor(x); return lerp(P[i], P[i + 1], x - i); };

export function growHerb(sp, o = {}) {
  const H = sp.herb, YRS = Math.max(1, Math.min(150, (o.years ?? sp.years ?? 1) | 0)), rnd = lcg((o.seed || 1) * 7919 + 101);
  const nodes = [], stats = [];
  const add = (parent, d, len, year, k, order, extra) => {
    const par = parent >= 0 ? nodes[parent] : null, p0 = par ? par.p1 : [0, 0, 0];
    const n = {
      i: nodes.length, parent, order, y: year, spring: true, k, p0, d, len, p1: [p0[0] + d[0] * len, p0[1] + d[1] * len, p0[2] + d[2] * len],
      leaves: 0, dead: Infinity, removed: Infinity, main: -1, lats: [], tip: false, tipIdle: 0, bud: { alive: false, active: false, az: 0, idle: 0 },
      r: null, regrow: 0, ...extra,
    };
    n.r = new Float32Array(YRS + 1 - year).fill(n.rf || 0.002);
    if (par) { if (par.main < 0 && extra.cont) par.main = n.i; else par.lats.push(n.i); }
    nodes.push(n);
    return n;
  };
  // jeden pęd: węzły od podstawy; S — opis pędu (species.js → herb.stem / herb.rosette / herb.branch)
  // ctx: { year, t0 (pojawienie się), dir0, az0, flower (czy kończy się kwiatostanem), scale, senesce, leafOff, dryStem, gone }
  function shoot(parentIdx, S, ctx, order) {
    const N = Math.max(1, Math.round(S.nodes * (ctx.scale ?? 1)));
    let d = ctx.dir0.slice(), prev = parentIdx, az = ctx.az0;
    const ids = [];
    for (let k = 0; k < N; k++) {
      const u = N > 1 ? k / (N - 1) : 1, born = ctx.t0 + k * S.phyllo;
      // kierunek: poprzedni + w górę (grawitropizm łodygi) + drobny los
      if (k > 0) d = norm([d[0] * (S.straight ?? 4) + (rnd() - 0.5) * (S.wobble ?? 0.15), d[1] * (S.straight ?? 4) + (S.up ?? 1), d[2] * (S.straight ?? 4) + (rnd() - 0.5) * (S.wobble ?? 0.15)]);
      az += (S.divergence ?? 137.5) * Math.PI / 180;
      const len = Math.max(0.002, prof(S.internode, u) * (ctx.scale ?? 1) * (0.9 + 0.2 * rnd()));
      const n = add(prev, d.slice(), len, ctx.year, k, order, {
        born, grow: S.grow ?? 0.03, rf: prof(S.radius, u), cont: k > 0,
        nLeaves: S.leavesPerNode ? (typeof S.leavesPerNode === 'function' ? S.leavesPerNode(k) : S.leavesPerNode) : 0,
        leafL: prof(S.leafLen, u) * (ctx.leafScale ?? 1) * (0.9 + 0.2 * rnd()),
        senesce: ctx.senesce != null ? ctx.senesce + (S.senesceUp ?? 0) * u : null, leafOff: ctx.leafOff ?? Infinity,
        dryStem: ctx.dryStem ?? null, gone: ctx.gone ?? Infinity, leafUp: S.leafUp ?? null,
      });
      n.bud.az = az;
      ids.push(n.i); prev = n.i;
    }
    const top = nodes[ids[ids.length - 1]];
    if (ctx.flower && sp.flower) {   // bez sp.flower (DNA bez kwiatu) — pęd kończy się bez kwiatostanu
      const F = sp.flower, jit = (rnd() - 0.5) * (F.jitter ?? 0.01);
      top.flower = ctx.year;
      top.fl = { type: F.type, open: ctx.year + F.open + jit + (ctx.flDelay ?? 0), close: ctx.year + F.close + jit + (ctx.flDelay ?? 0), end: ctx.gone ?? ctx.year + (F.end ?? 1), size: F.size * (ctx.flScale ?? 1) * (0.9 + 0.2 * rnd()) };
    }
    return ids;
  }
  const ROOT = add(-1, [0, 1, 0], 0.001, 0, 0, 0, { born: 0, rf: 0.001, gone: Infinity, nLeaves: 0, leafL: 0 });
  const lean = (deg, a) => { const r = deg * Math.PI / 180; return norm([Math.sin(r) * Math.cos(a), Math.cos(r), Math.sin(r) * Math.sin(a)]); };
  for (let y = 0; y < YRS; y++) {
    const life = H.life;
    if (life === 'annual' && y > 0) break;
    if (life === 'biennial' && y > 1) break;
    const flowering = life === 'annual' || life === 'perennial' || (life === 'biennial' && y === 1);
    const C = flowering ? H.cycle : H.rosetteYear;   // kalendarz roku: emerge, senesce, leafOff, dryStem, gone
    // rozeta (liście przy ziemi): roślina dwuletnia w 1. roku i zimą; byliny z liśćmi od nasady
    if (H.rosette && (!flowering || H.rosette.always)) {
      const R = H.rosette, t0 = life === 'biennial' && y === 1 ? y : y + C.emerge;
      shoot(ROOT.i, R, { year: y, t0, dir0: [0, 1, 0], az0: rnd() * 6.28, senesce: y + (flowering ? C.senesce : (R.senesce ?? 1.5)), leafOff: y + (flowering ? C.leafOff : 2), gone: y + (flowering ? C.gone : 2), dryStem: null }, 1);
    }
    if (!flowering) continue;
    // pędy kwiatowe (łodygi, źdźbła, głąbik): liczba może rosnąć z latami (kępa)
    const nS = Math.max(1, Math.round(typeof H.shoots === 'function' ? H.shoots(y) : H.shoots || 1));
    for (let s = 0; s < nS; s++) {
      const a = rnd() * Math.PI * 2, main = s === 0;
      const flowerThis = H.flowerShare == null || s === 0 || rnd() < H.flowerShare, St = flowerThis ? H.stem : (H.tiller || H.stem);
      const ctx = {
        year: y, t0: y + C.emerge + (main ? 0 : (H.tillerDelay ?? 0.02) * (1 + rnd())), dir0: lean(main ? (H.lean0 ?? 2) : (H.spread ?? 15) * (0.5 + rnd()), a), az0: rnd() * 6.28,
        flower: flowerThis && St.flower !== false, scale: main ? 1 : (H.tillerScale ?? 0.9) * (0.85 + 0.3 * rnd()),
        senesce: y + C.senesce, leafOff: y + C.leafOff, dryStem: y + C.dryStem, gone: y + C.gone, flDelay: main ? 0 : (H.tillerFlDelay ?? 0.005),
      };
      if (!flowerThis && !H.tiller) { ctx.scale *= H.vegScale ?? 0.5; }
      const ids = shoot(ROOT.i, St, ctx, 0);
      // gałęzie w górnej części (oset): z węzłów od branchFrom, krótkie pędy zakończone koszyczkiem
      if (H.branch && flowerThis) {
        const B = H.branch;
        for (let j = Math.floor(ids.length * B.from); j < ids.length - 1; j++) {
          if (rnd() > B.p) continue;
          const n = nodes[ids[j]], a2 = rnd() * Math.PI * 2;
          shoot(n.i, B, { ...ctx, t0: n.born + (B.delay ?? 0.02), dir0: norm([n.d[0] + Math.cos(a2) * B.out, n.d[1] + 0.4, n.d[2] + Math.sin(a2) * B.out]), flower: true, scale: 1, flDelay: (B.flDelay ?? 0.015) * (1 + rnd()), flScale: B.flScale ?? 0.85 }, 1);
        }
      }
    }
  }
  // statystyki roku: najwyższy punkt, liście i węzły w środku sezonu (pędy, które w tym roku żyją)
  for (let y = 0; y < YRS; y++) {
    let h = 0, lv = 0, alive = 0, cr = 0;
    for (const n of nodes) {
      if (n.y !== y || n === ROOT) continue;
      alive++; h = Math.max(h, n.p1[1]); lv += n.nLeaves || 0; cr = Math.max(cr, Math.hypot(n.p1[0], n.p1[2]));
    }
    stats.push({ year: y, height: h, dbh: 0, nodes: alive, leaves: lv, crown: 2 * cr, crownBase: 0, light: 1 });
  }
  return { nodes, short: [], years: YRS, stats, sp, params: { years: YRS, seed: o.seed || 1 }, cuts: [], limit: null };
}
