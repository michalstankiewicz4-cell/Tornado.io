// Pole widzenia mikroskopu: cząstki kropli w układzie kropli (µm od jej środka), z której okular ogląda wycinek.
// Struktury wynikają z procesów, nie są rysowane gotowe:
//  1. zlepianie (koagulacja): osady koloidalne (kłaczki, galarety, drobne ziarna) składają się z jednostek prim; przy
//     zetknięciu w ruchach Browna sklejają się w skupiska (rosnące, rozgałęzione — DLCA). Skupiska z czasu, który
//     upłynął do obejrzenia, z teorii Smoluchowskiego: średnio 1 + ½·k·N₀·t jednostek (k = 8kT/3η);
//  2. pierścień na brzegu (plama po kawie): w odkrytej, wysychającej kropli przepływ znosi zawieszone cząstki ku linii
//     zwilżania — część osadzona na brzegu f = 0,8·(1 − V/V₀) (pod szkiełkiem nakrywkowym nie ma pierścienia);
//  3. kryształy szkieletowe i dendrytyczne: pokrój zależy od szybkości wzrostu — przy wolnym odparowaniu (względna
//     szybkość ubywania wody < 1/600 s⁻¹) ściany płaskie, szybciej — szkieletowe (schodkowe), bardzo szybko
//     (> 1/120 s⁻¹) — dendryty i wachlarze igieł (progi — szacunki);
//  4. zrosty i druzy: nowe zarodki powstają w ok. 60 % przy kryształach już istniejących (zarodkowanie wtórne na
//     ich powierzchni, odchylone o kilkadziesiąt stopni) — rosnąc, nachodzą na siebie w skupiska zrośniętych kryształów;
//  5. front krystalizacji: w wysychającej kropli zarodki powstają przy brzegu cieczy, który cofa się do środka
//     (promień frontu R·√(V/V₀)) — kryształy układają się w pierścienie, dendryty rosną ku środkowi.
// Jednostki: µm, µm/s; czas — czas symulacji (z przyspieszeniem).
import { HABIT, brownD, kCoag } from '../../behaviors/chem/crystals.js';

const SHAPE_V = { cube: 1, hexplate: 0.35, needle: 0.03, rhomb: 0.8, prism: 0.4, plate: 0.2, floc: 0.15, gel: 0.1, grain: 0.5, cell: 0.4, dendrite: 0.05, blob: 0.5 };
const MAX_TILE = 250, MAX_CRYST = 2500;
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const habit = (k) => HABIT[k] || { shape: 'grain', size: [2, 10] };

export function createField(SOLIDS) {
  let F = null;   // stan kropli: { V0, R, covered, fRing, tiles: Map(obj → Map(key → parts)), cryst: { k: { list, mass } }, kinds }
  let nextId = 1;
  const parent = new Map();   // skupiska: union-find po id cząstek
  const find = (a) => { let r = a; while (parent.get(r) !== r) r = parent.get(r); let x = a; while (parent.get(x) !== r) { const n = parent.get(x); parent.set(x, r); x = n; } return r; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(rb, ra); };
  function reset() { F = null; parent.clear(); }
  const newPart = (o) => { const p = { id: nextId++, ...o }; parent.set(p.id, p.id); return p; };

  // ilości stałych w kropli (mol) z podziałem na zawieszone i osadzone
  function inventory(s) {
    const q = {}; if (!s) return q;
    for (const z of s.zones) for (const src of ['s', 'sed']) for (const k in z[src]) { const n = z[src][k]; if (n > 1e-16) { const o = q[k] || (q[k] = { s: 0, sed: 0 }); o[src] += n; } }
    return q;
  }

  // gęstość powierzchniowa (1/µm²) cząstek rodzaju k w odległości r od środka: równomierna + pierścień na brzegu
  function density(k, r, inv, g) {
    const D = SOLIDS[k], H = habit(k), unit = H.prim || Math.sqrt(H.size[0] * H.size[1]), vP = (SHAPE_V[H.shape] || 0.5) * unit ** 3;
    const mol = inv[k].s + inv[k].sed, N = mol * D.M / 1000 / D.rho * 1e18 / vP, A = g.covered ? (g.R * 2) ** 2 : Math.PI * g.R * g.R;
    if (r > g.R) return 0;
    const ring = g.covered ? 0 : F.fRing, band = Math.max(20, g.R * 0.04);
    const uni = (1 - ring) * N / A, rim = r > g.R - band ? ring * N / (2 * Math.PI * g.R * band) : 0;
    return uni + rim;
  }
  // wycinek pola (kafel) o boku cell: cząstki niekrystalizujących osadów; skupiska koloidów od razu „postarzone”
  function makeTile(obj, i, j, cell, inv, g, s) {
    const parts = []; let seed = (i * 73856093) ^ (j * 19349663) ^ (obj * 83492791) ^ 0x5bd1e995; const R = () => ((seed = (seed * 16807 + 11) % 2147483647) / 2147483647);
    const x0 = i * cell, y0 = j * cell, age = F.age, Tc = s.T;
    for (const k in inv) {
      const D = SOLIDS[k], H = habit(k); if (D.sol) continue;   // kryształy z roztworu — osobno (zarodki, front)
      const rc = Math.hypot(x0 + cell / 2, y0 + cell / 2), dens = density(k, rc, inv, g); let n = dens * cell * cell;
      const fsed = inv[k].sed / Math.max(1e-30, inv[k].s + inv[k].sed);
      if (n > MAX_TILE) { F.haze = Math.max(F.haze || 0, Math.min(0.8, 0.2 * Math.log10(n / MAX_TILE))); n = MAX_TILE; } n = Math.floor(n) + (R() < n % 1 ? 1 : 0);
      if (!n) continue;
      if (H.prim) {
        // koagulacja do chwili obejrzenia: N₀ — jednostki na m³ w kropli, średnia wielkość skupiska 1 + ½kN₀t
        const N0 = dens * 1e12 / Math.max(1e-6, g.h * 1e-6), nbar = Math.min(80, 1 + 0.5 * kCoag(Tc) * N0 * age);
        let left = n;
        while (left > 0) {
          const m = Math.max(1, Math.min(left, Math.round(-Math.log(1 - R() * 0.999) * nbar)));
          const cx = x0 + R() * cell, cy = y0 + R() * cell, cz = R() < fsed ? R() * 2 : R() * g.h, mem = [];
          for (let a = 0; a < m; a++) {
            const sz = H.prim * (0.7 + R() * 0.6); let x = cx, y = cy, z = cz;
            if (mem.length) { const b = mem[Math.floor(R() * mem.length)], ang = R() * 6.283, d = (b.size + sz) * 0.45; x = b.x + Math.cos(ang) * d; y = b.y + Math.sin(ang) * d; z = b.z + (R() - 0.5) * sz * 0.5; }
            const p = newPart({ k, shape: H.shape === 'gel' ? 'gel' : H.shape === 'floc' ? 'floc' : 'grain', size: sz, x, y, z: Math.max(0, z), rot: R() * 6.283, seed: Math.floor(R() * 1e6), col: D.col, settle: D.settle || 0.02, sticky: true });
            if (mem.length) union(mem[0].id, p.id); mem.push(p); parts.push(p);
          }
          left -= m;
        }
      } else for (let a = 0; a < n; a++) {
        const size = H.size[0] * (H.size[1] / H.size[0]) ** R();
        parts.push(newPart({ k, shape: H.shape, size, x: x0 + R() * cell, y: y0 + R() * cell, z: R() < fsed ? R() * Math.min(3, size) : R() * g.h, rot: R() * 6.283, seed: Math.floor(R() * 1e6), col: D.col, settle: D.settle || 0.02 }));
      }
    }
    return parts.filter((p) => (g.covered ? Math.max(Math.abs(p.x), Math.abs(p.y)) <= g.R : Math.hypot(p.x, p.y) <= g.R));
  }

  // kryształy z roztworu (sole o rozpuszczalności z tablic): zarodki w kropli, wzrost z masy, pokrój z szybkości
  function crystals(inv, g, s, cdt, evapRate) {
    for (const k in inv) {
      const D = SOLIDS[k]; if (!D.sol) continue;
      const H = habit(k), mass = (inv[k].s + inv[k].sed) * D.M / 1000, C = F.cryst[k] || (F.cryst[k] = { list: [], mass: 0 });
      const front = !g.covered && F.V > 0 && F.V < F.V0 * 0.999 ? g.R * Math.sqrt(Math.max(0, F.V / F.V0)) : null;
      const morph = evapRate > 1 / 120 ? 'dendritic' : evapRate > 1 / 600 ? 'hopper' : 'flat';
      let add = 0;
      if (!C.list.length && mass > 0) add = Math.max(6, Math.round(Math.PI * (g.R / 1000) ** 2 * 0.6));   // pierwsze zarodki (ok. 0,6 na mm² — szacunek)
      else if (mass > C.mass && C.list.length < MAX_CRYST) { C.acc = (C.acc || 0) + C.list.length * 0.25 * (mass - C.mass) / Math.max(1e-30, C.mass); add = Math.floor(C.acc); C.acc -= add; }   // nowe zarodki ∝ przyrost masy (ułamki się sumują)
      for (let a = 0; a < add && C.list.length < MAX_CRYST; a++) {
        let x, y, rot = Math.random() * 6.283, z = 0;
        if (C.list.length && Math.random() < 0.6) { const b = C.list[Math.floor(Math.random() * C.list.length)], ang = Math.random() * 6.283, d = b.size * 0.5; x = b.x + Math.cos(ang) * d; y = b.y + Math.sin(ang) * d; rot = b.rot + (Math.random() - 0.5) * 1.2; z = b.z; }   // zarodek wtórny — druza
        else if (front) { const r = front * (0.9 + 0.1 * Math.random()), ang = Math.random() * 6.283; x = Math.cos(ang) * r; y = Math.sin(ang) * r; rot = ang + Math.PI; }   // front: przy brzegu cieczy, ku środkowi
        else { const r = g.R * Math.sqrt(Math.random()), ang = Math.random() * 6.283; x = Math.cos(ang) * r; y = Math.sin(ang) * r; z = Math.random() * g.h; }
        const p = newPart({ k, shape: H.shape, morph, size: 1, x, y, z, rot, born: F.t, seed: Math.floor(Math.random() * 1e6), col: D.col, cryst: true, settle: D.settle || 0.02 });
        C.list.push(p);
      }
      if (mass < C.mass * 0.5 && C.list.length) C.list.length = Math.max(0, Math.round(C.list.length * mass / C.mass));   // rozpuszczanie
      C.mass = mass;
      // rozmiary: starsze większe (√wiek), suma objętości = objętość kryształów
      if (C.list.length) {
        const vf = SHAPE_V[H.shape] || 0.5; let sw = 0; for (const p of C.list) { p.w = Math.sqrt(F.t - p.born + 5); sw += vf * p.w ** 3; }
        const c = Math.cbrt(mass / D.rho * 1e18 / Math.max(1e-30, sw)); for (const p of C.list) p.size = Math.max(0.5, c * p.w);
      }
    }
    for (const k in F.cryst) if (!inv[k]) delete F.cryst[k];
  }

  // krok: kropla (geometria, ubywanie), dryf do brzegu, opadanie, ruchy Browna skupisk, zlepianie, zrastanie
  // stan kropli w każdym kroku (także przy zamkniętym okularze): ubywanie, pierścień, zarodki i wzrost kryształów
  function tick(s, g, cdt) {
    if (!s) { reset(); return; }
    if (!F || F.covered !== g.covered) { F = { V0: s.V, V: s.V, R: g.R, covered: g.covered, fRing: 0, df: 0, tiles: new Map(), cryst: {}, t: 0, age: 30, evap: 0 }; parent.clear(); }
    const V = s.V, dV = Math.max(0, F.V - V);
    if (cdt > 0) { const r = dV / Math.max(1e-12, F.V) / cdt; F.evap += (r - F.evap) * Math.min(1, cdt / 5); }   // względna szybkość ubywania (wygładzona)
    if (V > F.V0) F.V0 = V;   // dolana kropla
    F.V = V; F.R = g.R; F.t += cdt; F.age += cdt;
    const f1 = g.covered ? 0 : 0.8 * (1 - Math.min(1, V / F.V0)); F.df += Math.max(0, f1 - F.fRing); F.fRing = Math.max(F.fRing, f1);
    crystals(inventory(s), g, s, cdt, F.evap);
  }
  function update(s, g, cdt, view) {
    if (!s || !F) return { parts: [], cryst: [], fRing: 0, front: null, clusters: 0 };
    const inv = inventory(s), V = s.V, df = F.df; F.df = 0;
    // kafle widoku (pole obiektywu) — tworzone na żądanie, stare zapominane
    const tiles = F.tiles.get(view.obj) || new Map(); F.tiles.set(view.obj, tiles);
    const cell = view.fov, i0 = Math.floor((view.x - view.fov / 2) / cell), i1 = Math.floor((view.x + view.fov / 2) / cell), j0 = Math.floor((view.y - view.fov / 2) / cell), j1 = Math.floor((view.y + view.fov / 2) / cell);   // kafle nachodzące na pole (najwyżej 2 × 2)
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const key = `${i},${j}`; if (!tiles.has(key)) tiles.set(key, makeTile(view.obj, i, j, cell, inv, g, s)); }
    if (tiles.size > 30) for (const key of [...tiles.keys()].slice(0, tiles.size - 30)) tiles.delete(key);
    // ruch: skupisko porusza się jako całość (D z promienia skupiska r·n^(1/1,8) — wymiar fraktalny DLCA); liczą się
    // tylko kafle wokół widoku (dalsze czekają zamrożone)
    const parts = []; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const p of tiles.get(`${i},${j}`)) parts.push(p);
    const cl = new Map(); for (const p of parts) { const r = find(p.id); let c = cl.get(r); if (!c) cl.set(r, (c = { n: 0, size: 0, zmin: 1e9, members: [] })); c.n++; c.size = Math.max(c.size, p.size); c.zmin = Math.min(c.zmin, p.z); c.members.push(p); }
    const Tc = s.T, wet = V > 1e-10, h = g.h;
    for (const c of cl.values()) {
      const rEff = c.size * c.n ** (1 / 1.8), stuck = !wet || c.zmin < 0.3;
      let dx = 0, dy = 0, dz = 0;
      if (!stuck) { const Dm = brownD(rEff, Tc), sd = Math.sqrt(2 * Dm * cdt); dx = gauss() * sd; dy = gauss() * sd; dz = gauss() * sd - Math.min(50, (c.members[0].settle || 0.02) * 1e6 * 0.002 * (rEff / 10) ** 2) * cdt; }
      // dryf ku brzegowi przy wysychaniu (przesunięcie tak, by ułamek przy brzegu rósł jak f)
      if (df > 0 && !stuck) { const p0 = c.members[0], r = Math.hypot(p0.x, p0.y) || 1, dr = (g.R - r) * df / Math.max(0.05, 1 - F.fRing + df); dx += p0.x / r * dr; dy += p0.y / r * dr; }
      if (dx || dy || dz) for (const p of c.members) { p.x += dx; p.y += dy; p.z = Math.max(0, Math.min(h, p.z + dz)); }
    }
    // zlepianie i zrastanie: siatka przestrzenna, styk w płaszczyźnie i w głębokości
    const cellG = 6, grid = new Map();
    for (const p of parts) { if (!(p.sticky || p.cryst)) continue; const key = `${Math.floor(p.x / cellG)},${Math.floor(p.y / cellG)}`; let a = grid.get(key); if (!a) grid.set(key, (a = [])); a.push(p); }
    for (const p of parts) {
      if (!p.sticky) continue; const gx = Math.floor(p.x / cellG), gy = Math.floor(p.y / cellG);
      for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { const a = grid.get(`${gx + u},${gy + w}`); if (!a) continue; for (const q of a) { if (q === p || !q.sticky) continue; const d = (p.size + q.size) * 0.5; if (Math.abs(p.x - q.x) < d && Math.abs(p.y - q.y) < d && Math.abs(p.z - q.z) < d && Math.hypot(p.x - q.x, p.y - q.y) < d) union(p.id, q.id); } }
    }
    return { parts, haze: F.haze || 0, cryst: Object.values(F.cryst).flatMap((C) => C.list), fRing: F.fRing, front: !g.covered && F.V < F.V0 * 0.999 ? g.R * Math.sqrt(Math.max(0, F.V / F.V0)) : null, clusters: cl.size, inv };
  }
  return { tick, update, reset, get state() { return F; } };
}
