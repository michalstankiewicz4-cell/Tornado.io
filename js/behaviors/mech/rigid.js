// Bryły sztywne z przegubami i kontaktem (środowisko ląd) — metoda XPBD dla brył (Müller i in. 2020, „Detailed Rigid
// Body Simulation with Extended Position Based Dynamics”). Bez Three.js: same tablice liczb (test w Node).
//
// Nic tu nie jest „wyliczonym ruchem”: każda część to bryła z masą i tensorem bezwładności, połączona z sąsiadami
// sworzniami. Sworzeń to dwa punkty styku na osi otworu (na obu końcach tulei): punkt na jednej bryle musi pokrywać
// się z punktem na drugiej — jak trzpień w otworze, który pozwala tylko na obrót wokół swojej osi. Hitboksy (kule
// w układzie bryły) dotykają gruntu: nacisk wypycha je z ziemi, tarcie statyczne trzyma stopę w miejscu, a przy
// poślizgu działa tarcie kinetyczne. Siły zewnętrzne (ciężar, wiatr) działają w punktach brył. Ruch mechanizmu
// wynika wyłącznie z tego, że więzy sworzni i styk z gruntem nie pozwalają częściom się rozjechać.
//
// createRigid({ gravity, substeps, ground }) → świat:
//   addBody({ m, I: [Ixx, Iyy, Izz] (w układzie bryły), x, q, colliders: [{ p, r, mu }] (p w układzie bryły), name })
//   addPin(a, b, worldPoint, worldAxis, { half, damping, points }) — sworzeń: 2 punkty styku na osi (±half albo podane)
//   addForce(body, worldPoint, F) — siła na ten krok (zerowana po kroku)
//   addBody({ …, shapes: [{ a, b, r }] }) — kapsuły (odcinek a–b w układzie bryły, promień r) do styku bryła–bryła;
//   addContact(A, B, { mu }) — te dwie bryły stykają się swoimi kapsułami (nacisk, tarcie statyczne i kinetyczne)
//   addSpring(pin, { k, rest, damping }) — sprężyna skrętna w sworzniu: moment −k·(φ − φ0 − rest) − c·Δω (φ — kąt
//     względny wokół osi sworznia, φ0 — kąt przy złożeniu)
//   addTarget(body, localPoint, { compliance }) → { p: [x, y, z], on } — miękkie przyciąganie punktu bryły do celu
//     (ręka trzymająca narzędzie: siła ≈ przesunięcie / podatność)
//   step(dt) — dt dzielone na podkroki; stats: { contacts, gap (największy rozjazd sworznia, m), fn (suma nacisku, N) }
// ground (opcjonalnie): { height(x, z) → y, normal(x, z, out) — wektor jednostkowy }
// Bryła o m = 0 jest nieruchoma (np. podpora).

const v3 = () => [0, 0, 0];
const V_MAX = 100, W_MAX = 200;
const MU_K = 0.85;   // tarcie kinetyczne = 0,85 statycznego (piasek, guma)
// q = [x, y, z, w]
function rot(q, v, o) {   // o = q v q⁻¹
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  o[0] = v[0] + w * tx + (y * tz - z * ty); o[1] = v[1] + w * ty + (z * tx - x * tz); o[2] = v[2] + w * tz + (x * ty - y * tx); return o;
}
function rotInv(q, v, o) { const c = [-q[0], -q[1], -q[2], q[3]]; return rot(c, v, o); }
const cross = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function createRigid({ gravity = 9.81, substeps = 30, ground }) {
  const bodies = [], pins = [], contacts = [], springs = [], targets = [];
  const stats = { contacts: 0, gap: 0, fn: 0, t: 0, clamped: 0 };
  const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _e = v3(), _n = v3(), _r = v3(), _t = v3();

  function addBody({ m, I, x, q = [0, 0, 0, 1], colliders = [], shapes = [], name = '' }) {
    const b = { m, invM: m > 0 ? 1 / m : 0, I: I.slice(), invI: I.map((i) => (m > 0 && i > 0 ? 1 / i : 0)), x: x.slice(), q: q.slice(),
      v: v3(), w: v3(), px: x.slice(), pq: q.slice(), F: v3(), T: v3(), colliders: colliders.map((c) => ({ ...c, lam: 0, n: v3(), on: false, wp: v3(), wpp: v3() })),
      shapes: shapes.map((c) => ({ a: c.a.slice(), b: c.b.slice(), r: c.r, wa: v3(), wb: v3() })), name, id: bodies.length };
    bodies.push(b); return b;
  }
  // punkt świata → układ bryły
  function local(b, p) { return rotInv(b.q, [p[0] - b.x[0], p[1] - b.x[1], p[2] - b.x[2]], v3()); }
  // points — punkty styku na osi (świat), np. środki tulejek obu brył; bez nich: ±half wzdłuż osi od p
  function addPin(a, b, p, axis, { half = 0.04, damping = 0, points = null } = {}) {
    const pin = { a, b, pts: [], axisA: rotInv(a.q, axis, v3()), damping, lam: 0 };
    const pts = points || [-half, half].map((s) => [p[0] + axis[0] * s, p[1] + axis[1] * s, p[2] + axis[2] * s]);
    for (const w of pts) pin.pts.push({ ra: local(a, w), rb: local(b, w) });
    pins.push(pin); return pin;
  }
  function addForce(b, p, F) {
    b.F[0] += F[0]; b.F[1] += F[1]; b.F[2] += F[2];
    const r = [p[0] - b.x[0], p[1] - b.x[1], p[2] - b.x[2]]; cross(r, F, _t); b.T[0] += _t[0]; b.T[1] += _t[1]; b.T[2] += _t[2];
  }
  function addContact(A, B, { mu = 0.2 } = {}) { const c = { A, B, mu, hits: [] }; contacts.push(c); return c; }
  // kąt względny bryły B wzgl. A wokół osi sworznia (w układzie A)
  function pinAngle(pin) {
    const a = pin.a.q, b = pin.b.q, ax = pin.axisA;   // q = a⁻¹ · b
    const x = a[3] * b[0] - a[0] * b[3] - a[1] * b[2] + a[2] * b[1], y = a[3] * b[1] + a[0] * b[2] - a[1] * b[3] - a[2] * b[0];
    const z = a[3] * b[2] - a[0] * b[1] + a[1] * b[0] - a[2] * b[3], w = a[3] * b[3] + a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return 2 * Math.atan2(x * ax[0] + y * ax[1] + z * ax[2], w);
  }
  function addSpring(pin, { k, rest = 0, damping = 0 }) { const sp = { pin, k, rest, damping, phi0: pinAngle(pin), phi: 0 }; springs.push(sp); return sp; }
  function addTarget(body, p, { compliance = 1e-3 } = {}) { const t = { body, r: p.slice(), p: toWorld(body, p), on: true, compliance, F: 0 }; targets.push(t); return t; }
  // I⁻¹ v w układzie świata
  function invIw(b, v, o) { rotInv(b.q, v, o); o[0] *= b.invI[0]; o[1] *= b.invI[1]; o[2] *= b.invI[2]; return rot(b.q, o, o); }
  // uogólniona odwrotność masy dla punktu r (świat, względem środka) i kierunku n
  function wGen(b, r, n) { if (!b.invM) return 0; cross(r, n, _a); rotInv(b.q, _a, _b); return b.invM + _b[0] * _b[0] * b.invI[0] + _b[1] * _b[1] * b.invI[1] + _b[2] * _b[2] * b.invI[2]; }
  // przesunięcie pozycyjne: impuls P (świat) w punkcie r, znak s
  function applyPos(b, r, P, s) {
    if (!b.invM) return;
    b.x[0] += s * P[0] * b.invM; b.x[1] += s * P[1] * b.invM; b.x[2] += s * P[2] * b.invM;
    cross(r, P, _c); invIw(b, _c, _d); const wx = s * _d[0], wy = s * _d[1], wz = s * _d[2], q = b.q;
    q[0] += 0.5 * (wx * q[3] + wy * q[2] - wz * q[1]); q[1] += 0.5 * (-wx * q[2] + wy * q[3] + wz * q[0]);
    q[2] += 0.5 * (wx * q[1] - wy * q[0] + wz * q[3]); q[3] += 0.5 * (-wx * q[0] - wy * q[1] - wz * q[2]);
    const l = Math.hypot(q[0], q[1], q[2], q[3]); q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l;
  }
  function applyVel(b, r, P, s) {
    if (!b.invM) return;
    b.v[0] += s * P[0] * b.invM; b.v[1] += s * P[1] * b.invM; b.v[2] += s * P[2] * b.invM;
    cross(r, P, _c); invIw(b, _c, _d); b.w[0] += s * _d[0]; b.w[1] += s * _d[1]; b.w[2] += s * _d[2];
  }
  const pa = v3(), pb = v3(), ra = v3(), rb = v3();

  function solvePins() {
    let gap = 0;
    for (const pin of pins) {
      const A = pin.a, B = pin.b;
      for (const pt of pin.pts) {
        rot(A.q, pt.ra, ra); rot(B.q, pt.rb, rb);
        pa[0] = A.x[0] + ra[0]; pa[1] = A.x[1] + ra[1]; pa[2] = A.x[2] + ra[2];
        pb[0] = B.x[0] + rb[0]; pb[1] = B.x[1] + rb[1]; pb[2] = B.x[2] + rb[2];
        _n[0] = pa[0] - pb[0]; _n[1] = pa[1] - pb[1]; _n[2] = pa[2] - pb[2];
        const C = Math.hypot(_n[0], _n[1], _n[2]); if (C < 1e-9) continue; if (C > gap) gap = C;
        _n[0] /= C; _n[1] /= C; _n[2] /= C;
        const w = wGen(A, ra, _n) + wGen(B, rb, _n); if (!w) continue;
        const lam = C / w; _e[0] = _n[0] * lam; _e[1] = _n[1] * lam; _e[2] = _n[2] * lam;
        applyPos(A, ra, _e, -1); applyPos(B, rb, _e, 1);
      }
    }
    return gap;
  }

  // sprężyny skrętne: moment wokół osi sworznia jako zmiana prędkości kątowej obu brył (przeciwnie)
  function applySprings(h) {
    for (const sp of springs) {
      const A = sp.pin.a, B = sp.pin.b; rot(A.q, sp.pin.axisA, _n);
      let d = pinAngle(sp.pin) - sp.phi0 - sp.rest; d = Math.atan2(Math.sin(d), Math.cos(d)); sp.phi = d + sp.rest;
      const rel = dot(B.w, _n) - dot(A.w, _n), tau = -sp.k * d - sp.damping * rel;
      invIw(A, _n, _a); invIw(B, _n, _b);
      A.w[0] -= h * tau * _a[0]; A.w[1] -= h * tau * _a[1]; A.w[2] -= h * tau * _a[2];
      B.w[0] += h * tau * _b[0]; B.w[1] += h * tau * _b[1]; B.w[2] += h * tau * _b[2];
    }
  }
  // najbliższe punkty dwóch odcinków (Ericson, „Real-Time Collision Detection” 5.1.9) → s, t
  function closestSegSeg(p1, q1, p2, q2) {
    const d1x = q1[0] - p1[0], d1y = q1[1] - p1[1], d1z = q1[2] - p1[2], d2x = q2[0] - p2[0], d2y = q2[1] - p2[1], d2z = q2[2] - p2[2];
    const rx = p1[0] - p2[0], ry = p1[1] - p2[1], rz = p1[2] - p2[2];
    const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
    let s0 = 0, t0 = 0;
    if (a < 1e-14 && e < 1e-14) return [0, 0];
    if (a < 1e-14) { t0 = Math.min(1, Math.max(0, f / e)); return [0, t0]; }
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e < 1e-14) { s0 = Math.min(1, Math.max(0, -c / a)); return [s0, 0]; }
    const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
    s0 = den > 1e-14 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
    t0 = (b * s0 + f) / e;
    if (t0 < 0) { t0 = 0; s0 = Math.min(1, Math.max(0, -c / a)); } else if (t0 > 1) { t0 = 1; s0 = Math.min(1, Math.max(0, (b - c) / a)); }
    return [s0, t0];
  }
  const cpA = v3(), cpB = v3(), rA = v3(), rB = v3(), rAp = v3(), rBp = v3();
  // styk kapsuł dwóch brył: nacisk (wypchnięcie z przenikania) i tarcie statyczne; zapamiętuje styki do tarcia kinetycznego
  function solveContacts(h) {
    let n = 0;
    for (const c of contacts) {
      const A = c.A, B = c.B; c.hits.length = 0;
      for (const sa of A.shapes) { toWorld(A, sa.a, sa.wa); toWorld(A, sa.b, sa.wb); }
      for (const sb of B.shapes) { toWorld(B, sb.a, sb.wa); toWorld(B, sb.b, sb.wb); }
      for (const sa of A.shapes) for (const sb of B.shapes) {
        const [s0, t0] = closestSegSeg(sa.wa, sa.wb, sb.wa, sb.wb);
        for (let k = 0; k < 3; k++) { cpA[k] = sa.wa[k] + (sa.wb[k] - sa.wa[k]) * s0; cpB[k] = sb.wa[k] + (sb.wb[k] - sb.wa[k]) * t0; }
        let nx = cpA[0] - cpB[0], ny = cpA[1] - cpB[1], nz = cpA[2] - cpB[2]; const d = Math.hypot(nx, ny, nz), pen = sa.r + sb.r - d;
        if (pen <= 0 || d < 1e-12) continue;
        nx /= d; ny /= d; nz /= d; _n[0] = nx; _n[1] = ny; _n[2] = nz;   // normalna od B do A
        // punkty styku na powierzchniach, względem środków brył
        for (let k = 0; k < 3; k++) { rA[k] = cpA[k] - _n[k] * sa.r - A.x[k]; rB[k] = cpB[k] + _n[k] * sb.r - B.x[k]; }
        const w = wGen(A, rA, _n) + wGen(B, rB, _n); if (!w) continue;
        const lam = pen / w; _e[0] = nx * lam; _e[1] = ny * lam; _e[2] = nz * lam;
        applyPos(A, rA, _e, 1); applyPos(B, rB, _e, -1);
        // tarcie statyczne: względne przesunięcie punktów styku w tym podkroku (w lokalnych układach brył)
        rotInv(A.q, rA, rAp); rotInv(B.q, rB, rBp);
        rot(A.q, rAp, rA); rot(B.q, rBp, rB); rot(A.pq, rAp, _a); rot(B.pq, rBp, _b);
        const dx = (A.x[0] + rA[0] - A.px[0] - _a[0]) - (B.x[0] + rB[0] - B.px[0] - _b[0]);
        const dy = (A.x[1] + rA[1] - A.px[1] - _a[1]) - (B.x[1] + rB[1] - B.px[1] - _b[1]);
        const dz = (A.x[2] + rA[2] - A.px[2] - _a[2]) - (B.x[2] + rB[2] - B.px[2] - _b[2]);
        const dn = dx * nx + dy * ny + dz * nz, tx = dx - dn * nx, ty = dy - dn * ny, tz = dz - dn * nz, tl = Math.hypot(tx, ty, tz);
        if (tl > 1e-12) {
          _t[0] = tx / tl; _t[1] = ty / tl; _t[2] = tz / tl;
          const wt = wGen(A, rA, _t) + wGen(B, rB, _t), lt = tl / wt;
          if (lt < c.mu * lam) { _e[0] = _t[0] * lt; _e[1] = _t[1] * lt; _e[2] = _t[2] * lt; applyPos(A, rA, _e, -1); applyPos(B, rB, _e, 1); }
        }
        c.hits.push({ rA: rAp.slice(), rB: rBp.slice(), n: [nx, ny, nz], lam }); n++;
      }
    }
    return n;
  }
  // ręka: punkt bryły ciągnięty do celu przez podatny więz (XPBD z podatnością α: Δλ = C / (w + α/h²))
  function solveTargets(h) {
    for (const t of targets) {
      if (!t.on) { t.F = 0; continue; }
      const b = t.body; rot(b.q, t.r, _r);
      _n[0] = t.p[0] - b.x[0] - _r[0]; _n[1] = t.p[1] - b.x[1] - _r[1]; _n[2] = t.p[2] - b.x[2] - _r[2];
      const C = Math.hypot(_n[0], _n[1], _n[2]); if (C < 1e-12) { t.F = 0; continue; }
      _n[0] /= C; _n[1] /= C; _n[2] /= C;
      const w = wGen(b, _r, _n), lam = C / (w + t.compliance / (h * h)); t.F = lam / (h * h);
      _e[0] = _n[0] * lam; _e[1] = _n[1] * lam; _e[2] = _n[2] * lam; applyPos(b, _r, _e, 1);
    }
  }

  function substep(h) {
    applySprings(h);
    // 1. całkowanie: siły, ruch, zapamiętanie poprzedniej pozycji
    for (const b of bodies) {
      if (!b.invM) continue;
      b.v[0] += h * b.F[0] * b.invM; b.v[1] += h * (b.F[1] * b.invM - gravity); b.v[2] += h * b.F[2] * b.invM;
      b.px[0] = b.x[0]; b.px[1] = b.x[1]; b.px[2] = b.x[2]; b.pq[0] = b.q[0]; b.pq[1] = b.q[1]; b.pq[2] = b.q[2]; b.pq[3] = b.q[3];
      b.x[0] += h * b.v[0]; b.x[1] += h * b.v[1]; b.x[2] += h * b.v[2];
      // ω += h I⁻¹ τ (moment żyroskopowy ω × Iω pominięty: liczony jawnie rozpędzał cienkie pręty o bardzo różnych
      // momentach bezwładności, a przy obrotach części tej maszyny — kilka rad/s — jest pomijalny)
      invIw(b, b.T, _a); b.w[0] += h * _a[0]; b.w[1] += h * _a[1]; b.w[2] += h * _a[2];
      const q = b.q, wx = b.w[0], wy = b.w[1], wz = b.w[2], k = 0.5 * h;
      const nx = q[0] + k * (wx * q[3] + wy * q[2] - wz * q[1]), ny = q[1] + k * (-wx * q[2] + wy * q[3] + wz * q[0]);
      const nz = q[2] + k * (wx * q[1] - wy * q[0] + wz * q[3]), nw = q[3] + k * (-wx * q[0] - wy * q[1] - wz * q[2]), l = Math.hypot(nx, ny, nz, nw);
      q[0] = nx / l; q[1] = ny / l; q[2] = nz / l; q[3] = nw / l;
    }
    // 2. więzy sworzni (przed i po styku z gruntem — styk potrafi mocno pchnąć lekką stopę, sworznie dociągają resztę)
    let gap = solvePins();
    solveTargets(h);
    const nhits = contacts.length ? solveContacts(h) : 0;
    // 3. styk hitboksów z gruntem: nacisk wzdłuż normalnej, tarcie statyczne (stopa nie przesuwa się względem piasku)
    let nc = 0, fn = 0;
    for (const b of bodies) {
      if (!b.invM || !ground) continue;
      for (const c of b.colliders) {
        rot(b.q, c.p, _r); const cx = b.x[0] + _r[0], cy = b.x[1] + _r[1], cz = b.x[2] + _r[2];
        const gy = ground.height(cx, cz); ground.normal(cx, cz, c.n);
        const depth = c.r - ((cx - cx) * c.n[0] + (cy - gy) * c.n[1] + (cz - cz) * c.n[2]);
        c.on = false; c.lam = 0;
        if (depth <= 0) continue;
        // punkt styku na bryle (najniższy punkt kuli wzdłuż normalnej)
        _r[0] -= c.n[0] * c.r; _r[1] -= c.n[1] * c.r; _r[2] -= c.n[2] * c.r;
        const w = wGen(b, _r, c.n), lam = depth / w;
        _e[0] = c.n[0] * lam; _e[1] = c.n[1] * lam; _e[2] = c.n[2] * lam; applyPos(b, _r, _e, 1);
        c.lam = lam; c.on = true; nc++; fn += lam / (h * h);
        // tarcie statyczne: przesunięcie punktu styku w tym podkroku (teraz − poprzednia poza bryły), część styczna
        rot(b.q, c.p, _r); _r[0] -= c.n[0] * c.r; _r[1] -= c.n[1] * c.r; _r[2] -= c.n[2] * c.r;
        rot(b.pq, c.p, _a); _a[0] -= c.n[0] * c.r; _a[1] -= c.n[1] * c.r; _a[2] -= c.n[2] * c.r;
        const dx = (b.x[0] + _r[0]) - (b.px[0] + _a[0]), dy = (b.x[1] + _r[1]) - (b.px[1] + _a[1]), dz = (b.x[2] + _r[2]) - (b.px[2] + _a[2]);
        const dn = dx * c.n[0] + dy * c.n[1] + dz * c.n[2], tx = dx - dn * c.n[0], ty = dy - dn * c.n[1], tz = dz - dn * c.n[2], tl = Math.hypot(tx, ty, tz);
        if (tl > 1e-9) {
          _t[0] = tx / tl; _t[1] = ty / tl; _t[2] = tz / tl;
          const wt = wGen(b, _r, _t), lt = tl / wt;
          if (lt < c.mu * lam) { _e[0] = _t[0] * lt; _e[1] = _t[1] * lt; _e[2] = _t[2] * lt; applyPos(b, _r, _e, -1); }
        }
      }
    }
    solvePins();
    // 4. prędkości z pozycji
    for (const b of bodies) {
      if (!b.invM) continue;
      b.v[0] = (b.x[0] - b.px[0]) / h; b.v[1] = (b.x[1] - b.px[1]) / h; b.v[2] = (b.x[2] - b.px[2]) / h;
      const q = b.q, p = b.pq;   // dq = q · p⁻¹
      const dx = q[3] * -p[0] + q[0] * p[3] + q[1] * -p[2] - q[2] * -p[1];
      const dy = q[3] * -p[1] - q[0] * -p[2] + q[1] * p[3] + q[2] * -p[0];
      const dz = q[3] * -p[2] + q[0] * -p[1] - q[1] * -p[0] + q[2] * p[3];
      const dw = q[3] * p[3] - q[0] * -p[0] - q[1] * -p[1] - q[2] * -p[2], s = dw < 0 ? -2 / h : 2 / h;
      b.w[0] = dx * s; b.w[1] = dy * s; b.w[2] = dz * s;
      // bezpiecznik: prędkości ponad to, co ta skala zdarzeń może dać (100 m/s, 200 rad/s), to błąd numeryczny — przycięte
      const vl = Math.hypot(b.v[0], b.v[1], b.v[2]), wl = Math.hypot(b.w[0], b.w[1], b.w[2]);
      if (vl > V_MAX) { const k = V_MAX / vl; b.v[0] *= k; b.v[1] *= k; b.v[2] *= k; stats.clamped++; }
      if (wl > W_MAX) { const k = W_MAX / wl; b.w[0] *= k; b.w[1] *= k; b.w[2] *= k; stats.clamped++; }
    }
    // 5. prędkościowo: tarcie kinetyczne i niesprężysty styk z gruntem, opory w sworzniach
    for (const b of bodies) {
      if (!b.invM) continue;
      for (const c of b.colliders) {
        if (!c.on) continue;
        rot(b.q, c.p, _r); _r[0] -= c.n[0] * c.r; _r[1] -= c.n[1] * c.r; _r[2] -= c.n[2] * c.r;
        cross(b.w, _r, _a); const vx = b.v[0] + _a[0], vy = b.v[1] + _a[1], vz = b.v[2] + _a[2];
        const vn = vx * c.n[0] + vy * c.n[1] + vz * c.n[2], tx = vx - vn * c.n[0], ty = vy - vn * c.n[1], tz = vz - vn * c.n[2], vt = Math.hypot(tx, ty, tz);
        if (vt > 1e-6) {   // tarcie kinetyczne: impuls najwyżej μk·N·h → Δv = −v̂t · min(μk·N·h·w, |vt|), w — odwrotność masy punktu
          _t[0] = -tx / vt; _t[1] = -ty / vt; _t[2] = -tz / vt;
          const wt = wGen(b, _r, _t), fnc = c.lam / (h * h), dv = Math.min(h * c.mu * MU_K * fnc * wt, vt), P = dv / wt;
          _e[0] = _t[0] * P; _e[1] = _t[1] * P; _e[2] = _t[2] * P; applyVel(b, _r, _e, 1);
        }
        if (vn < 0) { const P = -vn / wGen(b, _r, c.n); _e[0] = c.n[0] * P; _e[1] = c.n[1] * P; _e[2] = c.n[2] * P; applyVel(b, _r, _e, 1); }   // piasek — bez odbicia
      }
    }
    for (const c of contacts) for (const hit of c.hits) {   // kapsuły: tarcie kinetyczne i styk bez odbicia
      const A = c.A, B = c.B; rot(A.q, hit.rA, rA); rot(B.q, hit.rB, rB);
      cross(A.w, rA, _a); cross(B.w, rB, _b);
      const vx = A.v[0] + _a[0] - B.v[0] - _b[0], vy = A.v[1] + _a[1] - B.v[1] - _b[1], vz = A.v[2] + _a[2] - B.v[2] - _b[2], n = hit.n;
      const vn = vx * n[0] + vy * n[1] + vz * n[2], tx = vx - vn * n[0], ty = vy - vn * n[1], tz = vz - vn * n[2], vt = Math.hypot(tx, ty, tz);
      if (vt > 1e-7) {
        _t[0] = -tx / vt; _t[1] = -ty / vt; _t[2] = -tz / vt;
        const wt = wGen(A, rA, _t) + wGen(B, rB, _t), dv = Math.min(h * c.mu * MU_K * (hit.lam / (h * h)) * wt, vt), P = dv / wt;
        _e[0] = _t[0] * P; _e[1] = _t[1] * P; _e[2] = _t[2] * P; applyVel(A, rA, _e, 1); applyVel(B, rB, _e, -1);
      }
      if (vn < 0) { const P = -vn / (wGen(A, rA, n) + wGen(B, rB, n)); _e[0] = n[0] * P; _e[1] = n[1] * P; _e[2] = n[2] * P; applyVel(A, rA, _e, 1); applyVel(B, rB, _e, -1); }
    }
    for (const pin of pins) {
      if (!pin.damping) continue;   // opór obrotu sworznia w tulei: moment −c·Δω wokół osi
      const A = pin.a, B = pin.b; rot(A.q, pin.axisA, _n);
      const rel = dot(B.w, _n) - dot(A.w, _n);
      invIw(A, _n, _a); invIw(B, _n, _b); const wsum = dot(_n, _a) + dot(_n, _b); if (!wsum) continue;
      const L = -rel / wsum * Math.min(1, pin.damping * h * wsum);
      A.w[0] -= _a[0] * L; A.w[1] -= _a[1] * L; A.w[2] -= _a[2] * L; B.w[0] += _b[0] * L; B.w[1] += _b[1] * L; B.w[2] += _b[2] * L;
    }
    stats.gap = Math.max(stats.gap, gap); stats.contacts = nc; stats.fn = fn; stats.hits = nhits;
  }

  function step(dt) {
    const h = dt / substeps; stats.gap = 0;
    for (let i = 0; i < substeps; i++) substep(h);
    for (const b of bodies) { b.F[0] = b.F[1] = b.F[2] = 0; b.T[0] = b.T[1] = b.T[2] = 0; }
    stats.t += dt;
  }
  // prędkość punktu bryły (świat)
  function pointVel(b, p, o = v3()) { const r = [p[0] - b.x[0], p[1] - b.x[1], p[2] - b.x[2]]; cross(b.w, r, o); o[0] += b.v[0]; o[1] += b.v[1]; o[2] += b.v[2]; return o; }
  function toWorld(b, p, o = v3()) { rot(b.q, p, o); o[0] += b.x[0]; o[1] += b.x[1]; o[2] += b.x[2]; return o; }
  function dirToWorld(b, d, o = v3()) { return rot(b.q, d, o); }
  return { bodies, pins, contacts, springs, targets, addBody, addPin, addForce, addContact, addSpring, addTarget, pinAngle, step, stats, pointVel, toWorld, dirToWorld, local };
}
