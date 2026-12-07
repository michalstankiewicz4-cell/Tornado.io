// Strandbeest — maszyna krocząca Theo Jansena w skali plażowej (dane modelu, bez Three.js).
//
// Noga: 11 prętów o „świętych liczbach” Jansena (cm): a = 38, b = 41,5, c = 39,3, d = 40,1, e = 55,8, f = 39,4, g = 36,7,
// h = 65,7, i = 49, j = 50, k = 61,9, l = 7,8, m = 15. Punkty: A — oś wału korbowego, B — stały punkt ramy (a w bok,
// l w dół od A), C — czop korby (m od A). Pręt j łączy C z D, pręt k — C z F. Trójkąt górny B–D–E (b, e, d),
// pręt c — B z F, pręt f — E z G, trójkąt dolny F–G–H (g, h, i) ze stopą w H.
// Każda noga to 6 brył: j, k, trójkąt górny, c, f, trójkąt dolny; połączenia: sworznie w B, C, D, E, F, G.
//
// Maszyna: wał korbowy wzdłuż osi z z 6 wykorbieniami (fazy co 60°), przy każdym para nóg — przednia (B po stronie −x)
// i tylna (lustrzana, B po stronie +x) — razem 12 nóg; rama z rur stalowych; na obu końcach wału wirnik Savoniusa
// (dwie łopaty półwalcowe z blachy aluminiowej) — wiatr obraca wał, wał porusza nogi. Rury PCV Ø 32 mm jak u Jansena.
//
// buildStrandbeest({ scale, ground }) → { parts: [{ key, kind, leg, m, I, x, q, colliders, pts (punkty w układzie
//   bryły do rysowania), tubes, … }], pins: [{ a, b, p, axis, half }], rotors: [{ part, buckets }], info }
// Liczby w metrach i kilogramach; współrzędne: x — wzdłuż marszu, y — w górę, z — w bok (oś wału). Nogi „przednie”
// mają B po stronie −x, „tylne” po +x; dokąd maszyna idzie, decyduje kierunek obrotu wału (wirnik Savoniusa sam kręci się
// zawsze w tę samą stronę — ku marszowi w +x; parcie wiatru na maszynę może go przemóc i obrócić wał wstecz).

export const JANSEN = { a: 38, b: 41.5, c: 39.3, d: 40.1, e: 55.8, f: 39.4, g: 36.7, h: 65.7, i: 49, j: 50, k: 61.9, l: 7.8, m: 15 };

// przecięcie okręgów (p, r1) i (q, r2); side wybiera jedno z dwóch rozwiązań
function circles(p, r1, q, r2, pick) {
  const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const mx = p[0] + a * dx / d, my = p[1] + a * dy / d, A = [mx - h * dy / d, my + h * dx / d], B = [mx + h * dy / d, my - h * dx / d];
  return pick(A, B) ? A : B;
}
// położenia przegubów nogi (2D, cm, względem A) dla kąta czopu th — tylko do złożenia maszyny przed startem fizyki
export function legPose(th, L = JANSEN) {
  const B = [-L.a, -L.l], C = [L.m * Math.cos(th), L.m * Math.sin(th)];
  const D = circles(B, L.b, C, L.j, (p, q) => p[1] > q[1]);
  const E = circles(B, L.d, D, L.e, (p, q) => p[0] < q[0]);
  const F = circles(B, L.c, C, L.k, (p, q) => p[1] < q[1]);
  const G = circles(E, L.f, F, L.g, (p, q) => p[0] < q[0]);
  const H = circles(G, L.h, F, L.i, (p, q) => p[1] < q[1]);
  return { A: [0, 0], B, C, D, E, F, G, H };
}

// materiały i przekroje
const PVC = { rho: 1400, D: 0.032, t: 0.0024 };          // rura elektroinstalacyjna PCV Ø 32 × 2,4 mm
const FRAME = { rho: 1400, D: 0.05, t: 0.0037 };         // rama: rura PCV Ø 50 × 3,7 mm (PN10)
const SHAFT = { rho: 7850, D: 0.025, t: 0.002 };         // wał korbowy i czopy: rura stalowa Ø 25 × 2 mm
const tubeMass = (len, s = PVC) => s.rho * Math.PI * (s.D - s.t) * s.t * len;
export const FOOT = { r: 0.06, mu: 0.7 };                 // stopa: gumowa nakładka Ø 120 mm; piasek μ ≈ 0,7
export const TUBE_R = PVC.D / 2;
// warstwy nogi wzdłuż z od płaszczyzny czopu (rura Ø 32 + podkładka 4 mm): j (0) i k (1) na czopie korbowym, za nimi
// ramię korby (WEB od środka wykorbienia), dalej trójkąty (2) i pręty c, f (3); odstęp 2–1 robi miejsce na ramię
export const LAYER_Z = [0, 0.036, 0.100, 0.136], WEB = 0.1025;

// bryła z rur: odcinki [p, q] (świat, m) → masa, środek, tensor (główne osie przybliżone osiami świata — rury leżą
// w płaszczyźnach x-y i wzdłuż z, więc tensor jest prawie diagonalny)
function tubesBody(segs, extra = []) {
  const items = segs.map(([p, q, s]) => ({ p, q, m: tubeMass(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), s || PVC) })).concat(extra);
  const m = items.reduce((a, it) => a + it.m, 0), c = [0, 0, 0];
  for (const it of items) for (let k = 0; k < 3; k++) c[k] += it.m * (it.p[k] + it.q[k]) / 2 / m;
  const I = [0, 0, 0];
  for (const it of items) {   // pręt cienki: ∫ ρ (r⊥²) wzdłuż odcinka — całkowane w 8 punktach
    for (let s = 0; s < 8; s++) {
      const u = (s + 0.5) / 8, x = it.p[0] + (it.q[0] - it.p[0]) * u - c[0], y = it.p[1] + (it.q[1] - it.p[1]) * u - c[1], z = it.p[2] + (it.q[2] - it.p[2]) * u - c[2], dm = it.m / 8;
      I[0] += dm * (y * y + z * z); I[1] += dm * (x * x + z * z); I[2] += dm * (x * x + y * y);
    }
  }
  // dolna granica bezwładności: rura wokół własnej osi (m·r² z zapasem na tulejki)
  const floor = m * 0.025 * 0.025; return { m, c, I: I.map((v) => Math.max(v, floor)) };
}

export function buildStrandbeest({ scale = 1.5, ground = () => 0, x0 = 0, z0 = 0 } = {}) {
  const k = scale / 100, L = JANSEN;
  const P = (pt, side) => [x0 + side * pt[0] * k, pt[1] * k, 0];   // side = +1 noga „przednia” (B w −x), −1 „tylna” (lustro)
  // wysokość osi: stopa najniżej przy dnie śladu (kąt 0 → H na dnie) + promień stopy; grunt pod środkiem
  const foot = -legPose(0).H[1] * k, axisY = ground(x0, z0) + foot + FOOT.r + 0.01;
  const N = 6, pitch = 0.42 * scale / 1.5, zs = Array.from({ length: N }, (_, i) => z0 + (i - (N - 1) / 2) * pitch);
  const phases = [0, 120, 240, 60, 180, 300].map((d) => d * Math.PI / 180);
  const parts = [], pins = [], Z = (z) => z;
  const W = (pt2, side, z) => { const p = P(pt2, side); return [p[0], p[1] + axisY, z]; };

  // --- wał korbowy z wirnikami (jedna bryła) ---
  const shaftHalf = (zs[N - 1] - zs[0]) / 2 + 0.55, rotorW = 0.9 * scale / 1.5, rotorR = 0.62 * scale / 1.5;
  // wał korbowy jak w silniku: czopy główne tylko między wykorbieniami (w płaszczyznach prętów j i k nie ma wału — pręty
  // przechodzą tam przez oś A), ramiona korby w ±WEB od środka wykorbienia, czop korbowy między ramionami
  const crankSegs = [], crankPts = [], webZ = (z) => [z - WEB, z + WEB], ends = [z0 - shaftHalf - rotorW, z0 + shaftHalf + rotorW];
  const journal = (za, zb) => crankSegs.push([[x0, axisY, za], [x0, axisY, zb], SHAFT]);
  journal(ends[0], zs[0] - WEB);
  zs.forEach((z, i) => {
    const C2 = [L.m * Math.cos(phases[i]), L.m * Math.sin(phases[i])], Cw = W(C2, 1, z);
    for (const zw of webZ(z)) crankSegs.push([[x0, axisY, zw], [Cw[0], Cw[1], zw], SHAFT, 'web']);
    crankSegs.push([[Cw[0], Cw[1], z - WEB], [Cw[0], Cw[1], z + WEB], SHAFT, 'pin']);
    crankPts.push(Cw);
    journal(z + WEB, i < N - 1 ? zs[i + 1] - WEB : ends[1]);
  });
  // wirnik Savoniusa: 2 łopaty półwalcowe z blachy Al 0,8 mm, tarcze czołowe ze sklejki 6 mm
  const buckets = [], rotorParts = [];
  for (const sgn of [-1, 1]) {
    const zc = z0 + sgn * (shaftHalf + rotorW / 2);
    for (const b of [0, 1]) {   // łopata b: półokrąg o promieniu R/2, środek przesunięty o ±R/4 (zachodzenie 0,5·R/2 — klasyczny Savonius)
      const rb = rotorR / 2, cx = (b ? 1 : -1) * (rb - 0.08 * rotorR), K = 10, segs = [];
      for (let s = 0; s < K; s++) {
        const a0 = Math.PI * s / K + (b ? Math.PI : 0), a1 = Math.PI * (s + 1) / K + (b ? Math.PI : 0);
        segs.push({ a0, a1 });
      }
      buckets.push({ zc, w: rotorW, rb, cx, segs, side: b });
      const mAl = 2700 * 0.0008 * Math.PI * rb * rotorW;   // masa blachy łopaty
      rotorParts.push({ p: [x0 + cx, axisY, zc - rotorW / 2], q: [x0 + cx, axisY, zc + rotorW / 2], m: mAl });
    }
    rotorParts.push({ p: [x0 - rotorR, axisY, zc - sgn * rotorW / 2], q: [x0 + rotorR, axisY, zc - sgn * rotorW / 2], m: 600 * 0.006 * Math.PI * rotorR * rotorR / 2 });   // tarcze czołowe (2 × pół masy na krzyż)
    rotorParts.push({ p: [x0, axisY - rotorR, zc + rotorW / 2], q: [x0, axisY + rotorR, zc + rotorW / 2], m: 600 * 0.006 * Math.PI * rotorR * rotorR / 2 });
  }
  const cb = tubesBody(crankSegs, rotorParts);
  const crank = { key: 'crank', kind: 'crank', axisPt: [x0, axisY, z0], m: cb.m, I: cb.I, x: cb.c, segs: crankSegs, buckets, rotorR, rotorW,
    colliders: [...crankPts.map((p) => ({ p, r: 0.035, mu: 0.5 })), ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((q) => ({ p: [x0 + rotorR * Math.cos(q * Math.PI / 2), axisY + rotorR * Math.sin(q * Math.PI / 2), z0 + s * (shaftHalf + rotorW / 2)], r: 0.03, mu: 0.4 })))] };
  parts.push(crank);

  // --- rama: dwie stalowe osie B wzdłuż z (na nich obracają się trójkąty górne i pręty c), ramy czołowe z rur PCV
  //     na końcach (trójkąt B przód – łożysko A – B tył); między nogami i nad wałem nic nie biegnie — tam chodzą nogi
  const Bf = (z) => W([-L.a, -L.l], 1, z), Bb = (z) => W([-L.a, -L.l], -1, z), zE = shaftHalf - 0.05, Az = (z) => [x0, axisY, z];
  const toward = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, a[2] + (b[2] - a[2]) * d / l]; };
  const frameSegs = [
    [Bf(z0 - zE), Bf(z0 + zE), SHAFT], [Bb(z0 - zE), Bb(z0 + zE), SHAFT],
    // rury ram czołowych kończą się na oprawie łożyska (5 cm przed osią), nie wchodzą w wał
    ...[z0 - zE, z0 + zE].flatMap((z) => [[Bf(z), toward(Az(z), Bf(z), 0.05), FRAME], [Bb(z), toward(Az(z), Bb(z), 0.05), FRAME], [Bf(z), Bb(z), FRAME]]),
  ];
  const fb = tubesBody(frameSegs, [0, 1].map((i) => ({ p: Az(z0 + (i ? zE : -zE)), q: Az(z0 + (i ? zE : -zE)), m: 2.5 })));   // oprawy łożysk UCP z osprzętem
  const frame = { key: 'frame', kind: 'frame', m: fb.m, I: fb.I, x: fb.c, segs: frameSegs, zE, bearings: [z0 - zE, z0 + zE], axisPt: [x0, axisY, z0],
    colliders: [Bf(z0 - zE), Bf(z0 + zE), Bb(z0 - zE), Bb(z0 + zE)].map((p) => ({ p, r: 0.03, mu: 0.6 })) };
  parts.push(frame);
  // łożyska wału: sworznie w oprawach na ramach czołowych
  for (const z of [z0 - zE, z0 + zE]) pins.push({ a: 'frame', b: 'crank', p: Az(z), axis: [0, 0, 1], half: 0.03, damping: 0.8 });

  // --- nogi ---
  let li = 0;
  zs.forEach((z, i) => {
    for (const side of [1, -1]) {
      const th = side === 1 ? phases[i] : Math.PI - phases[i];   // lustro: czop w tym samym miejscu świata
      const pose = legPose(th), w = (n) => W(pose[n], side, z), zp = z + side * 0.035;   // płaszczyzna nogi (przednia z jednej strony czopu)
      const at = (n, lay) => { const p = w(n); return [p[0], p[1], zp + side * LAYER_Z[lay]]; };
      const key = (n) => `leg${li}.${n}`;
      // warstwy: j, k przy czopie (0); trójkąt górny i c (1, 2); f (3); trójkąt dolny (2)
      const defs = [
        { n: 'j', pts: ['C', 'D'], lay: 0 }, { n: 'k', pts: ['C', 'F'], lay: 1 },
        { n: 'up', pts: ['B', 'D', 'E'], lay: 2, tri: true }, { n: 'c', pts: ['B', 'F'], lay: 3 },
        { n: 'f', pts: ['E', 'G'], lay: 3 }, { n: 'low', pts: ['F', 'G', 'H'], lay: 2, tri: true },
      ];
      for (const d of defs) {
        const pts = d.pts.map((n) => at(n, d.lay)), segs = [];
        for (let s = 0; s < pts.length - (d.tri ? 0 : 1); s++) segs.push([pts[s], pts[(s + 1) % pts.length]]);
        const extra = d.n === 'low' ? [{ p: pts[2], q: pts[2], m: 0.6 }] : [];   // stopa: guma z opaską
        const tb = tubesBody(segs, extra);
        const col = pts.map((p, q) => (d.n === 'low' && q === 2 ? { p, r: FOOT.r, mu: FOOT.mu, foot: true } : { p, r: 0.025, mu: 0.6 }));
        parts.push({ key: key(d.n), kind: 'leg', leg: li, n: d.n, m: tb.m, I: tb.I, x: tb.c, segs, joints: d.pts, jointPts: pts, colliders: col });
      }
      // sworzeń styka się z bryłami w ich tulejkach: punkty styku na osi w warstwach obu brył (rama i wał — w tulejce nogi
      // ±15 mm); punkty z dala od pręta dawałyby więzom długie ramię i rozkręcały lekkie pręty wokół własnej osi
      const LAYOF = { j: 0, k: 1, up: 2, c: 3, f: 3, low: 2 }, EYE_H = 0.015;
      const pin = (a, b, n) => {
        const P0 = w(n), zb = zp + side * LAYER_Z[LAYOF[b]], fixed = a === 'frame' || a === 'crank';
        const points = fixed ? [[P0[0], P0[1], zb - EYE_H], [P0[0], P0[1], zb + EYE_H]] : [[P0[0], P0[1], zp + side * LAYER_Z[LAYOF[a]]], [P0[0], P0[1], zb]];
        pins.push({ a: fixed ? a : key(a), b: key(b), p: [P0[0], P0[1], zp], axis: [0, 0, 1], points, damping: 0.15 });
      };
      pin('crank', 'j', 'C'); pin('crank', 'k', 'C'); pin('j', 'up', 'D'); pin('frame', 'up', 'B'); pin('frame', 'c', 'B');
      pin('k', 'c', 'F'); pin('c', 'low', 'F'); pin('up', 'f', 'E'); pin('f', 'low', 'G');
      li++;
    }
  });
  // na nierównym gruncie: podnieś całość tak, żeby żaden hitbox nie wchodził w grunt (najniższa stopa 1 cm nad piaskiem)
  let lift = -Infinity;
  for (const p of parts) for (const c of p.colliders) lift = Math.max(lift, ground(c.p[0], c.p[2]) + c.r + 0.01 - c.p[1]);
  const seen = new Set(), shift = (v) => { if (seen.has(v)) return; seen.add(v); v[1] += lift; };   // punkty bywają wspólne (stawy, hitboksy, rury)
  for (const p of parts) {
    shift(p.x); if (p.axisPt) shift(p.axisPt); for (const c of p.colliders) shift(c.p);
    for (const sg of p.segs || []) { shift(sg[0]); shift(sg[1]); }
    for (const q of p.jointPts || []) shift(q);
  }
  for (const pn of pins) { shift(pn.p); for (const q of pn.points || []) shift(q); }
  const mass = parts.reduce((a, p) => a + p.m, 0);
  return { parts, pins, info: { legs: li, mass, axisY: axisY + lift, foot, scale, stride: 0.68 * scale, duty: 0.4, phases, zs, shaftHalf, rotorR, rotorW } };
}
