
'use strict';
/* ============================================================
   1. ŻYWE KOMÓRKI (jednostka świata: 1 mikrometr)
   Komórka to jeden węzeł albo łańcuch węzłów. Dwa węzły z przewężeniem = podział.
   ============================================================ */
const TAU = Math.PI * 2, PI = Math.PI, $ = (i) => document.getElementById(i);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const angd = (a, b) => { const d = (a - b) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };
const MAXC = 1024, EPI = 0, MYO = 1, NEU = 2, AST = 3, CHO = 4, ADI = 5, BLA = 6, ICM = 7, TRO = 8, NSC = 9;
let cells = [], free = [], T = 0, sc = null, st = {}, mitoses = 0, dom = { w: 200, h: 140 }, aspect = 1.7;
const cam = { x: 0, y: 0, h: 200, tx: 0, ty: 0, th: 200, auto: true };

function mk(ty, x, y, r, o = {}) {
  if (!free.length) return null; const c = { ty, n: [{ x, y, r, fx: 0, fy: 0 }], r, rt: r, seed: Math.random(), ang: rnd(TAU), pa: rnd(TAU), cyc: rnd(.8), mit: -1, ax: 0, diff: 0, spread: 0, cn: 1, L: 0, nk: .46, age: 0, cp: 0, nb: 0, ox: 0, oy: 0, pro: true, act: 99, clone: Math.random(), slot: free.pop(), D: 0, pin: 0, dead: 0, tw: rnd(TAU), ...o };
  c.nuc = o.nuc || [{ u: 0, v: 0, s: Math.random(), k: rnd(.92, 1.08), e: rnd(.78, .98), a: rnd(TAU) }];
  c.mt = Array.from({ length: sc.mito ?? 9 }, () => ({ a: rnd(TAU), d: Math.sqrt(rnd(.22, .80)), u: Math.random(), v: rnd(-.6, .6), w: rnd(TAU), l: rnd(.7, 1.5), b: rnd(-.16, .16), p: rnd(TAU) }));
  cells.push(c); return c;
}
const kill = (c) => { const i = cells.indexOf(c); if (i >= 0) { cells.splice(i, 1); free.push(c.slot); } };
const mid = (c) => { let x = 0, y = 0; for (const p of c.n) { x += p.x; y += p.y; } return [x / c.n.length, y / c.n.length]; };
const nuclei = () => { let k = 0; for (const c of cells) k += c.nuc.length; return k; };
/* punkt na łańcuchu: u w indeksach węzłów, v w bok w promieniach */
function along(c, u, v = 0) {
  const n = c.n, m = n.length - 1; if (m < 1) return [n[0].x + Math.cos(c.ang) * u * n[0].r - Math.sin(c.ang) * v * n[0].r, n[0].y + Math.sin(c.ang) * u * n[0].r + Math.cos(c.ang) * v * n[0].r, c.ang, n[0].r];
  const i = clamp(Math.floor(u), 0, m - 1), k = clamp(u - i), a = n[i], b = n[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), g = l > .2 ? Math.atan2(dy, dx) : c.ang, r = lerp(a.r, b.r, k); return [a.x + dx * k - Math.sin(g) * v * r, a.y + dy * k + Math.cos(g) * v * r, g, r];
}

/* ---------- podział ---------- */
const PH = [[.14, 'Profaza', 'chromatyna zwija się w chromosomy'], [.26, 'Prometafaza', 'otoczka jądra znika, wrzeciono chwyta chromosomy'], [.50, 'Metafaza', 'chromosomy stoją w płaszczyźnie równikowej'], [.70, 'Anafaza', 'chromatydy jadą do biegunów'], [.86, 'Telofaza', 'powstają dwa jądra'], [1.1, 'Cytokineza', 'komórka przewęża się i rozdziela']];
const phase = (m) => PH.find((p) => m < p[0]);
function startMit(c) {
  c.mit = 0; c.cyc = 0; c.an = false; c.r0 = c.r; c.ax = sc.axis ? sc.axis(c) : Math.atan2(c.ox, -c.oy) + rnd(-.5, .5); if (!isFinite(c.ax)) c.ax = rnd(TAU);
  c.ch = Array.from({ length: c.r0 > 16 ? 22 : 13 }, (_, i, N = c.r0 > 16 ? 22 : 13) => ({ a: rnd(TAU), d: Math.sqrt(Math.random()) * .85, o: (i + .5) / N * 2 - 1, j: rnd(-1, 1), w: rnd(TAU), l: rnd(.8, 1.2), p: rnd(TAU) }));
}
function mitStep(c, dt) {
  const R = c.r0 * (c.cn > 1 ? 1 : 1.08), rd = R * (sc.halve ?? .80); c.mit += dt / sc.Tm; const m = c.mit;
  if (c.cn > 1 && !c.an) { c.spread = Math.max(0, c.spread - dt * 1.6); if (m > .3 && c.spread > .02) c.mit = .3; }
  c.r += ((c.an ? rd : R) - c.r) * Math.min(1, dt * 3);
  if (m > .5 && !c.an) { c.an = true; const [x, y] = mid(c); c.n = [{ x, y, r: R, fx: 0, fy: 0 }, { x, y, r: R, fx: 0, fy: 0 }]; c.ang = c.ax; mitoses++; }
  if (c.an) {
    const k = ss(.5, .94, m); c.D = 2 * rd * .97 * k; c.pin = ss(.62, .97, m) * .97; for (const p of c.n) p.r = lerp(R, rd, k);
    if (m >= 1) { const [a, b] = c.n; kill(c); for (const [p, s] of [[a, PI], [b, 0]]) { const d = mk(c.ty, p.x, p.y, rd, { rt: c.rt * (sc.shrink || 1), cyc: rnd(-.08, .22), clone: c.clone, cn: c.cn, L: c.L, nk: c.nk, ang: c.ax + s, pa: c.ax + s, pro: c.pro, gen: (c.gen || 0) + 1, icm: c.icm, w0: c.w0, tw: c.tw }); if (d) sc.born?.(d, c); } }
  }
}

/* ---------- mechanika: odpychanie, przyleganie, ruch ---------- */
const GN = 4096, head = new Int32Array(GN), next = new Int32Array(9000); let nodes = [];
function physics(dt) {
  nodes.length = 0; for (const c of cells) { c.cpn = 0; c.nbn = 0; c.oxn = 0; c.oyn = 0; for (const p of c.n) { p.c = c; p.fx = p.fy = 0; nodes.push(p); } }
  const gs = sc.grid || 26, hs = (i, j) => ((i * 73856093) ^ (j * 19349663)) & (GN - 1); head.fill(-1);
  for (let i = 0; i < nodes.length && i < 9000; i++) { const p = nodes[i], h = hs(Math.floor(p.x / gs), Math.floor(p.y / gs)); p.gi = Math.floor(p.x / gs); p.gj = Math.floor(p.y / gs); next[i] = head[h]; head[h] = i; }
  const pk = sc.pack ?? .9, adh = sc.adh ?? 3, ka = sc.ka ?? 1.2, kr = sc.kr ?? 7;
  for (let i = 0; i < nodes.length; i++) { const p = nodes[i], a = p.c; for (let gx = -1; gx < 2; gx++) for (let gy = -1; gy < 2; gy++) for (let j = head[hs(p.gi + gx, p.gj + gy)]; j >= 0; j = next[j]) { if (j <= i) continue; const q = nodes[j], b = q.c; if (a === b || q.gi !== p.gi + gx || q.gj !== p.gj + gy) continue;
    const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy, R = (p.r + q.r) * pk + (sc.gap ? sc.gap(a, b) : 0); if (d2 > (R + adh) * (R + adh)) continue; const d = Math.sqrt(d2) || .01, ux = dx / d, uy = dy / d; let f; if (d < R) { f = (R - d) * kr; a.cpn += (R - d) / p.r; b.cpn += (R - d) / q.r; } else f = -Math.min(d - R, adh - d + R) * ka;
    p.fx -= ux * f; p.fy -= uy * f; q.fx += ux * f; q.fy += uy * f; a.nbn++; b.nbn++; a.oxn -= ux; a.oyn -= uy; b.oxn += ux; b.oyn += uy; } }
  for (const c of cells) {
    const n = c.n, m = n.length - 1; c.cp += (c.cpn / n.length - c.cp) * Math.min(1, dt * 4); c.nb = c.nbn; c.ox += (c.oxn - c.ox) * Math.min(1, dt * 3); c.oy += (c.oyn - c.oy) * Math.min(1, dt * 3);
    if (m > 0 && !c.an) { const L = Math.max(c.L * c.spread * (1 - .10 * (c.tense || 0)), .05); for (let i = 0; i < m; i++) { const a = n[i], b = n[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, f = (d - L) * 9, ux = d > .05 ? dx / d : Math.cos(c.ang), uy = d > .05 ? dy / d : Math.sin(c.ang); a.fx += ux * f; a.fy += uy * f; b.fx -= ux * f; b.fy -= uy * f; } for (let i = 1; i < m; i++) { const a = n[i - 1], b = n[i], e = n[i + 1], bx = (a.x + e.x) / 2 - b.x, by = (a.y + e.y) / 2 - b.y, k = 5; b.fx += bx * k; b.fy += by * k; a.fx -= bx * k / 2; a.fy -= by * k / 2; e.fx -= bx * k / 2; e.fy -= by * k / 2; } c.ang = Math.atan2(n[m].y - n[0].y, n[m].x - n[0].x); }
    const sp = (c.mit < 0 ? c.speed ?? sc.speed ?? 0 : 0) * Math.max(.06, 1 - c.cp * 2), fr = Math.hypot(c.ox, c.oy); if (sp) { c.pa += rnd(-1, 1) * dt * 3.2; if (fr > .5) c.pa += angd(Math.atan2(c.oy, c.ox), c.pa) * dt * 1.6; if (m > 0) { const e = Math.cos(angd(c.pa, c.ang)) > 0 ? c.ang : c.ang + PI; c.pa += angd(e, c.pa) * dt * 2; } const e = m > 0 ? (Math.cos(c.pa - c.ang) > 0 ? n[m] : n[0]) : n[0], w = m > 0 ? n.length : 1; e.fx += Math.cos(c.pa) * sp * w; e.fy += Math.sin(c.pa) * sp * w; }
    sc.force?.(c, dt); const V = 60; for (const p of n) { if (!sc.zona) { const ex = Math.abs(p.x) - dom.w, ey = Math.abs(p.y) - dom.h; if (ex > 0) p.fx -= Math.sign(p.x) * ex * 4; if (ey > 0) p.fy -= Math.sign(p.y) * ey * 4; } const k = c.anchor ?? 1; p.x += clamp(p.fx * k, -V, V) * dt; p.y += clamp(p.fy * k, -V, V) * dt; }
    if (c.an) { const [a, b] = n, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; c.ax += angd(Math.atan2(b.y - a.y, b.x - a.x), c.ax) * (c.D > 4 ? .25 : 0); c.ang = c.ax; const hx = Math.cos(c.ax) * c.D / 2, hy = Math.sin(c.ax) * c.D / 2; a.x = mx - hx; a.y = my - hy; b.x = mx + hx; b.y = my + hy; }
  }
}
const prof = (c, i) => { const m = c.n.length - 1; if (m < 1) return 1; const t = i / m; return c.tube ? lerp(1, .62, Math.pow(Math.abs(2 * t - 1), 8)) : lerp(.30, 1, Math.pow(Math.sin(PI * clamp(t, .0, 1)), .7)); };
function step(dt) {
  T += dt; st.t += dt; physics(dt);
  for (const c of [...cells]) {
    c.age += dt; c.act += dt; if (c.dead) { c.dead += dt; c.r *= Math.exp(-dt * .9); c.n[0].r = c.r; if (c.dead > 3.4) kill(c); continue; }
    if (c.mit >= 0) { mitStep(c, dt); if (!c.an) for (let i = 0; i < c.n.length; i++) c.n[i].r = lerp(c.r, prof(c, i) * (c.w0 || 0), c.spread); continue; }
    c.r += (c.rt - c.r) * Math.min(1, dt * .45); const need = c.pro && (!sc.need || sc.need(c)); if (need) c.cyc += dt / sc.Tc * clamp(1.15 - c.cp * (sc.inhib ?? 2.2), 0, 1); if (c.cyc >= 1 && need && c.age > 1) startMit(c);
    if (c.cn > 1) { if (c.n.length === 1) { const p = c.n[0]; c.n = Array.from({ length: c.cn }, (_, i) => ({ x: p.x + Math.cos(c.ang) * (i - c.cn / 2) * .05, y: p.y + Math.sin(c.ang) * (i - c.cn / 2) * .05, r: c.r, fx: 0, fy: 0 })); c.spread = 0; } c.spread += (1 - c.spread) * Math.min(1, dt * 1.1); for (let i = 0; i < c.n.length; i++) c.n[i].r = lerp(c.r, prof(c, i) * c.w0, c.spread); } else { c.ang += Math.sin(c.age * .3 + c.seed * 9) * .05 * dt; if (!c.tr) c.n[0].r = c.r; }
    sc.cell?.(c, dt);
  }
  sc.tick?.(dt);
}
const place = (n, w, h, d, f) => { const P = []; for (let i = 0, g = 0; i < n && g < 4000; g++) { const x = rnd(-w, w), y = rnd(-h, h); if (P.every((p) => Math.hypot(p[0] - x, p[1] - y) > d)) { P.push([x, y]); f(x, y, i++); } } };
const area = () => 4 * dom.w * dom.h;

/* ============================================================
   2. TKANKI
   ============================================================ */
/* drzewo wypustek neuronu i astrocytu */
const branch = (c, x, y, dir, max, r, s0, o = {}) => { const b = { p: [[x, y]], dir, max, r, s0, len: 0, grow: true, kids: 0, w: rnd(TAU), ...o }; b.p.push([x + Math.cos(dir) * .1, y + Math.sin(dir) * .1]); c.tr.push(b); return b; };
function growTree(c, dt, v) {
  for (const b of c.tr) { if (!b.grow) continue; const n = b.p.length, a = b.p[n - 2], e = b.p[n - 1]; b.w += dt * 2.3; b.dir += (Math.sin(b.w * 1.7) * .7 + rnd(-1, 1) * 1.3) * dt * 1.6;
    if (b.tgt) { const [tx, ty] = mid(b.tgt), d = Math.hypot(tx - e[0], ty - e[1]); b.dir += angd(Math.atan2(ty - e[1], tx - e[0]), b.dir) * dt * (d < 60 ? 3 : 1.1); if (d < b.tgt.r + 1.2) { b.grow = false; b.syn = b.tgt; st.syn = (st.syn || 0) + 1; continue; } if (!cells.includes(b.tgt)) b.tgt = null; } else { const [x, y] = mid(c); b.dir += angd(Math.atan2(e[1] - y, e[0] - x), b.dir) * dt * .8; }
    const l = v * dt * (b.ax ? 1.7 : 1) * (.6 + .4 * Math.sin(b.w)); b.len += l; e[0] += Math.cos(b.dir) * l; e[1] += Math.sin(b.dir) * l; if (Math.hypot(e[0] - a[0], e[1] - a[1]) > 4.5) b.p.push([e[0], e[1]]);
    if (b.kids < (b.ax ? 2 : 2) && b.len > b.max * (b.ax ? .55 : .3) * (b.kids + 1) && b.r > .55 && c.tr.length < 26) { b.kids++; branch(c, e[0], e[1], b.dir + pick([-1, 1]) * rnd(.4, .85), b.max * rnd(.4, .65), b.r * .68, b.s0 + b.len, { ax: b.ax, tgt: b.ax ? pick(cells.filter((q) => q.ty === NEU && q !== c)) : null, par: b }); }
    if (b.len > b.max) b.grow = false; if (Math.abs(e[0]) > dom.w * 1.12 || Math.abs(e[1]) > dom.h * 1.12) b.grow = false; }
}
const fire = (c) => { if (c.act > 1.4) { c.act = 0; for (const b of c.tr || []) if (b.syn) { const q = b.syn, d = (b.s0 + b.len) / 150; st.q.push([T + d, q]); } } };

const SC = {
  zarodek: { name: 'Zarodek', dur: 58, view: [150, 186], Tc: 2.6, Tm: 5.2, halve: .775, shrink: .775, pack: .93, kr: 6, ka: 2.2, adh: 5, grid: 100, inhib: 0, mito: 16, zona: true, stain: [[0, 'dic'], [.52, 'flu'], [.90, 'dic']], colors: 0,
    init() { st.R = 55; st.cav = 0; const c = mk(BLA, 0, 0, 44, { nk: .25, cyc: .1, rt: 44 }); c.first = 1; mk(BLA, 47, 17, 5, { pro: false, nk: .4, pol: 1 }); },
    axis: () => rnd(TAU), need: (c) => !c.pol && (c.gen || 0) < 5 && !st.bl,
    born(d) { d.cyc = rnd(-.05, .12) - (d.gen > 2 ? rnd(.25) : 0); d.nk = Math.min(.46, .25 + d.gen * .05); d.r = d.r; },
    force(c) { const R = st.R; for (const p of c.n) { const d = Math.hypot(p.x, p.y) || .01, o = d + p.r * .98 - R + .5; if (o > 0) { p.fx -= p.x / d * o * 16; p.fy -= p.y / d * o * 16; } if (!c.pol && !st.bl) { p.fx -= p.x * .35; p.fy -= p.y * .35; } }
      if (st.bl && !c.pol) { const cx = st.cx, cy = st.cy, Rc = st.cav; if (c.te) c.n.forEach((p, i) => { const a = c.ta + (i / (c.n.length - 1) - .5) * c.tw2 * c.spread, r = R - 5.5; p.fx += (Math.cos(a) * r - p.x) * 5; p.fy += (Math.sin(a) * r - p.y) * 5; }); else for (const p of c.n) { const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || .01, o = Rc + p.r * .8 - d; if (o > 0) { p.fx += dx / d * o * 8; p.fy += dy / d * o * 8; } p.fx += (Math.cos(st.th) * (R - 20) - p.x) * 1.1; p.fy += (Math.sin(st.th) * (R - 20) - p.y) * 1.1; } } },
    tick(dt) { const L = cells.filter((c) => !c.pol); if (!st.bl && L.length >= 32 && L.every((c) => c.mit < 0)) { st.hold = (st.hold || 0) + dt; if (st.hold > 2.5) { st.bl = true; st.t0 = st.t; st.th = 2.5; const f = (c) => { const [x, y] = mid(c), d = Math.hypot(x, y); return d * .5 - (x * Math.cos(st.th) + y * Math.sin(st.th)); }; L.sort((a, b) => f(a) - f(b)); const I = L.slice(0, 12), E = L.slice(12); I.forEach((c) => { c.ty = ICM; c.rt = 8.6; }); E.sort((a, b) => Math.atan2(mid(a)[1], mid(a)[0]) - Math.atan2(mid(b)[1], mid(b)[0])); const a0 = Math.atan2(mid(E[0])[1], mid(E[0])[0]); E.forEach((c, i) => { c.ty = TRO; c.te = 1; c.ta = a0 + i / E.length * TAU; c.tw2 = TAU / E.length * .86; c.cn = 5; c.L = 4.4; c.w0 = 5; c.rt = 6; c.n = Array.from({ length: 5 }, () => ({ ...c.n[0] })); c.spread = 0; }); } }
      if (st.bl) { const k = ss(0, 13, st.t - st.t0); st.R = lerp(55, 76, k); st.cav = 46 * k; st.cx = -Math.cos(st.th) * 17 * k; st.cy = -Math.sin(st.th) * 17 * k; for (const c of cells) if (c.te) c.w0 = lerp(6, 4.4, k); } },
    cap() { const n = cells.filter((c) => !c.pol).length; return st.bl ? ['Blastocysta', 'Zewnętrzne komórki tworzą trofoblast (przyszłe łożysko), skupione wewnątrz dadzą całe ciało'] : n > 15 ? ['Morula', `${n} komórek przylega coraz ciaśniej`] : n > 1 ? ['Bruzdkowanie', `${n} komórki: dzielą się bez wzrostu, więc są coraz mniejsze`] : ['Zygota', 'Jedna zapłodniona komórka w przejrzystej osłonce']; } },

  nablonek: { name: 'Nabłonek', dur: 56, view: [120, 215], Tc: 7.2, Tm: 5, pack: .84, kr: 8, ka: 2.4, adh: 4, speed: 9, inhib: 2.6, mito: 10, stain: [[0, 'dic'], [.26, 'flu'], [.80, 'he']], colors: 1,
    init() { st.max = Math.min(820, area() / 190); place(Math.round(st.max / 17) + 3, dom.w * .92, dom.h * .92, 25, (x, y) => mk(EPI, x, y, 8.8 * rnd(.93, 1.07))); mk(EPI, 0, 0, 9, { cyc: .97 }); }, need: () => cells.length < st.max || Math.random() < .02,
    cell(c, dt) { if (c.cp > .62 && c.age > 8 && Math.random() < dt * .02) c.dead = .01; },
    cap() { const k = cells.length / st.max; return k < .22 ? ['Pojedyncze komórki', 'Osiadają, pełzną i dzielą się'] : k < .8 ? ['Wyspy rosną i zlewają się', 'Komórki łączą się ścisłymi złączami'] : ['Szczelny nabłonek', 'Stłoczone komórki prawie przestają się dzielić: to hamowanie kontaktowe']; } },

  miesien: { name: 'Mięsień', dur: 62, view: [150, 215], Tc: 4.2, Tm: 4.8, pack: .86, kr: 7, ka: 1.1, adh: 3, speed: 13, inhib: 1.6, mito: 8, stain: [[0, 'dic'], [.30, 'flu'], [.86, 'he']], colors: 2,
    init() { st.max = Math.min(560, area() / 235); st.dir = .16; place(Math.round(st.max / 7), dom.w * .97, dom.h * .97, 19, (x, y) => mk(MYO, x, y, 7.6, { cn: 4, L: 10.5, w0: 4.2, nk: .56, ang: rnd(TAU) })); st.f = 0; },
    axis: (c) => c.ang + rnd(-.3, .3), fib: () => .1 + .9 * ss(20, 52, st.t), need: () => nuclei() < st.max && !st.go,
    force(c) { if (!st.go || c.n.length < 2 || c.an) return; const n = c.n, m = n.length - 1, [x, y] = mid(c), s = Math.cos(c.ang - st.dir) > 0 ? 1 : -1, k = (c.tube ? 1.6 : 2.4) * c.diff; for (let i = 0; i <= m; i++) { const u = (i - m / 2) * c.L * s; n[i].fx += (x + Math.cos(st.dir) * u - n[i].x) * k; n[i].fy += (y + Math.sin(st.dir) * u - n[i].y) * k; } },
    cell(c, dt) { if (st.go) { c.pro = false; c.diff = Math.min(1, c.diff + dt * .09 * (c.tube ? 1.2 : 1)); c.speed = lerp(13, 1.5, clamp(c.diff * 2)); if (c.tube) { c.w0 += (Math.min(7.4, 4.4 + c.nuc.length * .42) + (c.gr || 0) - c.w0) * dt * .5; c.gr = clamp((c.gr || 0) + (c.cp < .10 ? 1 : -1.5) * dt * .16, 0, 2.6); } } if (c.diff > .85 && c.tube) { c.tw += dt; const w = Math.sin(T * 1.55 - mid(c)[0] * .012 + c.seed * .7); c.tense = ss(.55, .95, w); } else c.tense = 0; },
    tick(dt) { if (!st.go && (nuclei() >= st.max * .97 || st.t > 27)) st.go = true; st.f -= dt; if (st.go && st.f < 0) { st.f = .22; this.fuse(); } },
    fuse() { const A = cells.filter((c) => c.mit < 0 && c.n.length > 1 && c.diff > .12); for (const a of A) for (const b of A) { if (a === b || a.gone || b.gone || a.n.length + b.n.length > 25) continue; const e = a.n[a.n.length - 1], B = Math.cos(a.ang - b.ang) > 0 ? b.n[0] : b.n[b.n.length - 1], dx = B.x - e.x, dy = B.y - e.y, d = Math.hypot(dx, dy);
        if (d < 15 && Math.abs(Math.cos(a.ang - b.ang)) > .94 && (d < 5 || (dx * Math.cos(a.ang) + dy * Math.sin(a.ang)) / d > .1)) { const k = a.n.length, rev = B !== b.n[0], N = rev ? [...b.n].reverse() : b.n; for (const q of b.nuc) a.nuc.push({ ...q, u: k + (rev ? b.n.length - 1 - q.u : q.u), v: pick([-1, 1]) * rnd(.35, .62) }); a.n.push(...N); a.tube = true; a.diff = Math.min(a.diff, b.diff); a.spread = Math.min(a.spread, b.spread); b.gone = true; kill(b); st.fus = (st.fus || 0) + 1; continue; }
        if (a.tube && !b.tube && b.age > 6 && a.nuc.length < 22) { const [x, y] = mid(b); let best = 1e9, bi = 0; a.n.forEach((p, i) => { const q = Math.hypot(p.x - x, p.y - y) - p.r; if (q < best) { best = q; bi = i; } }); if (best < 6 && Math.random() < .10) { a.nuc.push({ ...b.nuc[0], u: clamp(bi + rnd(-.4, .4), .3, a.n.length - 1.3), v: pick([-1, 1]) * .55 }); b.gone = true; kill(b); st.fus = (st.fus || 0) + 1; } } } },
    cap() { const t = cells.filter((c) => c.tube).length; return !st.go ? ['Mioblasty', 'Wrzecionowate komórki macierzyste mięśnia mnożą się'] : cells.some((c) => c.tense > .3) ? ['Włókna kurczą się', 'Prążki to sarkomery: skracają się wszystkie naraz'] : t > 3 ? ['Fuzja', 'Mioblasty zlewają się w długie włókna z wieloma jądrami'] : ['Ustawianie się', 'Komórki przestają się dzielić i układają w jednym kierunku']; } },

  nerwy: { name: 'Tkanka nerwowa', dur: 60, view: [130, 235], Tc: 3.6, Tm: 4.6, pack: .95, kr: 5, ka: 1, adh: 3, speed: 10, inhib: .5, mito: 7, grid: 62, stain: [[0, 'dic'], [.24, 'flu']], colors: 3,
    gap: (a, b) => st.go ? (a.ty === NSC || b.ty === NSC ? 4 : 27) : 0,
    init() { st.max = clamp(Math.round(area() / 2700), 24, 86); st.q = []; place(15, dom.w * .93, dom.h * .93, 40, (x, y) => mk(NSC, x, y, 6.4, { nk: .62 })); }, need: () => cells.length < st.max && !st.go,
    cell(c, dt) { if (!st.go || c.mit >= 0) return; if (c.ty === NSC && c.age > c.seed * 3) { c.ty = c.seed < .30 ? AST : NEU; c.rt = c.ty === NEU ? 7.6 : 5.4; c.pro = false; c.tr = []; c.t1 = T; } if (c.ty === NSC) return; c.speed = 0; c.diff = Math.min(1, c.diff + dt * .12); const g = T - c.t1; c.anchor = Math.max(.05, 1 - g * .22);
      if (g > 3.2 && !c.on) { c.on = 1; const [x, y] = mid(c), k = c.ty === NEU ? 5 : 9, a0 = rnd(TAU); for (let i = 0; i < k; i++) branch(c, x, y, a0 + i / k * TAU + rnd(-.3, .3), c.ty === NEU ? rnd(28, 52) : rnd(16, 30), c.ty === NEU ? 1.05 : .75, 0); if (c.ty === NEU) { const O = cells.filter((q) => q !== c && q.rt > 6).sort((p, q) => Math.hypot(mid(p)[0] - x, mid(p)[1] - y) - Math.hypot(mid(q)[0] - x, mid(q)[1] - y)); const t = O[Math.floor(rnd(1, Math.min(7, O.length)))]; branch(c, x, y, t ? Math.atan2(mid(t)[1] - y, mid(t)[0] - x) : rnd(TAU), 230, .85, 0, { ax: true, tgt: t }); } }
      if (c.on) { for (const b of c.tr) if (!b.par) { b.p[0][0] = c.n[0].x; b.p[0][1] = c.n[0].y; } growTree(c, dt, c.ty === NEU ? 8.5 : 5); } c.n[0].r = c.r;
      if (c.ty === NEU && g > 11 && Math.random() < dt * .055) fire(c); },
    tick() { if (!st.go && (cells.length >= st.max || st.t > 24) && cells.every((c) => c.mit < 0)) st.go = true; st.q = st.q.filter(([t, c]) => { if (t > T) return true; if (Math.random() < .62 && cells.includes(c)) fire(c); return false; }); },
    cap() { return !st.go ? ['Komórki macierzyste', 'Dzielą się, zanim wybiorą swój los'] : (st.syn || 0) > 6 ? ['Sieć działa', `${st.syn} połączeń: błysk to impuls biegnący aksonem do następnej komórki`] : ['Różnicowanie', 'Neurony wysuwają aksony w stronę sąsiadów, astrocyty tworzą gwiazdy']; } },

  chrzastka: { name: 'Chrząstka', dur: 50, view: [120, 195], Tc: 5.2, Tm: 5, pack: .95, kr: 3.2, ka: 0, adh: .1, speed: 0, inhib: .35, mito: 7, grid: 40, stain: [[0, 'dic'], [.30, 'flu'], [.72, 'he']], colors: 4, mat: () => ss(2, 30, st.t),
    gap: (a, b) => a.clone === b.clone ? 1.1 + 2.4 * ss(0, 10, Math.min(a.age, b.age)) : 13 * ss(0, 14, st.t),
    init() { st.max = Math.min(330, area() / 480); place(Math.round(st.max / 4), dom.w * .97, dom.h * .97, 24, (x, y) => mk(CHO, x, y, 6.8, { nk: .50, cap: pick([1, 2, 2, 3]) })); }, need: (c) => (c.gen || 0) < (c.cap ?? 2), born(d, c) { d.cap = Math.random() < .25 ? c.cap - 1 : c.cap; },
    axis: (c) => c.gen ? c.ang + PI / 2 + rnd(-.3, .3) : rnd(TAU),
    cap() { return st.t < 10 ? ['Chondroblasty', 'Każda komórka otacza się wydzieloną przez siebie macierzą'] : st.t < 30 ? ['Grupy izogeniczne', 'Komórki dzielą się uwięzione w macierzy, więc potomne zostają razem'] : ['Chrząstka szklista', 'Macierz rozsuwa komórki. Nie ma tu naczyń krwionośnych']; } },

  tluszcz: { name: 'Tkanka tłuszczowa', dur: 56, view: [150, 235], Tc: 4, Tm: 4.8, pack: .90, kr: 5, ka: 1, adh: 3, speed: 10, inhib: 1.2, mito: 8, grid: 50, stain: [[0, 'dic'], [.30, 'flu'], [.80, 'he']], colors: 5,
    init() { st.max = Math.min(260, area() / 960); place(Math.max(12, Math.round(st.max / 4.5)), dom.w * .95, dom.h * .95, 28, (x, y) => mk(ADI, x, y, 7.4, { cn: 3, L: 14, w0: 4.6, nk: .60 })); }, axis: (c) => c.ang, fib: () => .15 + .85 * ss(12, 45, st.t), need: () => cells.length < st.max && !st.go,
    cell(c, dt) { if (!st.go) return; if (!c.lp) { c.pro = false; c.wait = (c.wait ?? rnd(5)) - dt; if (c.wait > 0) return; c.speed = 1; c.cn = 1; c.spread = 0; c.rnd = (c.rnd || 0) + dt; if (c.n.length > 1) { for (const p of c.n) p.r += (c.r - p.r) * Math.min(1, dt * 2); const [x, y] = mid(c); for (const p of c.n) { p.x += (x - p.x) * dt * 2.2; p.y += (y - p.y) * dt * 2.2; } if (c.rnd < 1.8) return; c.n = [{ x, y, r: c.r, fx: 0, fy: 0 }]; } c.R1 = rnd(17, 24); c.lp = Array.from({ length: 16 }, (_, i) => ({ a: rnd(TAU), d: Math.sqrt(rnd(.30, .66)), r: 0, g: i ? rnd(.5, 1) : 1.25, b: i === 0 })); }
      c.diff = Math.min(1, c.diff + dt * .055); const k = c.diff; if (k >= 1 && c.cp < .16 && c.R1 < 31) c.R1 += dt * .8; c.rt = lerp(7.4, c.R1, ss(.05, 1, k)); c.nv = ss(.25, .75, k); const big = c.lp[0]; for (const l of c.lp) { if (l.b) { l.r += (lerp(.9, c.r * .87, ss(.22, .95, k)) - l.r) * dt * 1.6; l.d *= Math.exp(-dt * .5 * k); } else if (!l.x) { l.r += (l.g * lerp(.6, 3.6, ss(0, .5, k)) - l.r) * dt * 1.4; const D = Math.hypot(Math.cos(l.a) * l.d - Math.cos(big.a) * big.d, Math.sin(l.a) * l.d - Math.sin(big.a) * big.d) * c.r; if (k > .3 && D < big.r + l.r * .35) l.x = 1; } else l.r *= Math.exp(-dt * 5); } },
    tick() { if (!st.go && (cells.length >= st.max || st.t > 26)) st.go = true; },
    cap() { const k = cells.reduce((s, c) => s + c.diff, 0) / cells.length; return !st.go ? ['Preadipocyty', 'Wydłużone komórki mnożą się, jeszcze bez tłuszczu'] : k < .45 ? ['Krople tłuszczu', 'Komórki zaokrąglają się i zbierają drobne krople'] : ['Dojrzałe adipocyty', 'Krople zlały się w jedną, a jądro zostało zepchnięte pod błonę']; } },
};
const ORDER = ['zarodek', 'nablonek', 'miesien', 'nerwy', 'chrzastka', 'tluszcz'];
function load(key) { sc = SC[key]; sc.key = key; cells = []; free = Array.from({ length: MAXC }, (_, i) => MAXC - 1 - i); st = { t: 0, q: [] }; mitoses = 0; const a = clamp(aspect, .5, 2.4), h = sc.view[1] * (a < 1 ? 1.25 : 1) * .55; dom = { h: h, w: h * a }; sc.init(); cam.x = cam.tx = cam.y = cam.ty = 0; cam.h = cam.th = sc.view[0] * (a < 1 && sc.zona ? 1 / a * .95 : 1); cam.auto = true; }
/* rana: usuwa pas komórek, a wolne miejsce zasiedlają nowe */
function wound() { const w = Math.min(cam.h * .17, 38), s = rnd(-.25, .25); let k = 0; for (const c of [...cells]) { if (c.n.some((p) => Math.abs(p.x - cam.x - (p.y - cam.y) * s) < w)) { kill(c); k++; } } for (const c of cells) if (c.tr) for (const b of c.tr) if (b.syn && !cells.includes(b.syn)) b.syn = null;
  const P = { miesien: [MYO, 7.6, { cn: 4, L: 10.5, w0: 4.2, nk: .56 }], nerwy: [NSC, 6.4, { nk: .62 }], chrzastka: [CHO, 6.8, { nk: .5, cap: 2 }], tluszcz: [ADI, 7.4, { cn: 3, L: 14, w0: 4.6, nk: .6 }] }[sc.key]; if (P) for (let i = 0; i < Math.max(4, k * (sc.key === 'miesien' ? 1.6 : .4)); i++) { const y = cam.y + rnd(-.5, .5) * cam.h; mk(P[0], cam.x + (y - cam.y) * s + rnd(-w, w) * .7, y, P[1], { ...P[2], cyc: rnd(.4, 1) }); } if (sc.key !== 'nablonek' && st.go) { st.go = false; st.t = Math.min(st.t, 14); } return k; }

export const setAspect = (v) => (aspect = v); // zapis z innych plików
export { $, ADI, AST, BLA, CHO, EPI, ICM, MAXC, MYO, NEU, NSC, ORDER, PI, SC, T, TRO, along, aspect, cam, cells, clamp, dom, lerp, load, mid, mitoses, nuclei, phase, sc, ss, st, startMit, step, wound };
