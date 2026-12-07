// Pascaline w ruchu: bryły, sworznie, sprężyny i pary styku z modelu (js/models/mech/pascaline/pascaline.js)
// w świecie brył sztywnych XPBD (js/behaviors/mech/rigid.js). Jedyne, co porusza maszynę, to rysik trzymany „ręką”
// (podatny uchwyt — siła rośnie z odległością rysika od kursora) — reszta to styk kapsuł: rysik pcha szprychę, kołki
// wieńca odpychają rolki zapadek, czop przeniesienia kopie dźwignię, zapadka przeniesienia pcha kołek wyższej kolumny.
//
// createPascaline({ model, substeps }) → { world, byKey, step(dt), stylus: { set(p), lift() }, digits(), value(), hand }
// hand — ręka skryptowa (zerowanie, testy): dial(c, n) wkłada rysik w szczelinę n kolumny c i prowadzi go do ogranicznika.
import { createRigid } from './rigid.js';
import { STEP, DIM } from '../../models/mech/pascaline/pascaline.js';

export function createPascaline({ model, substeps = 40 }) {
  const world = createRigid({ substeps, gravity: 9.81 });
  const byKey = {};
  for (const p of model.parts) {
    const loc = (w) => [w[0] - p.x[0], w[1] - p.x[1], w[2] - p.x[2]];
    const b = world.addBody({ m: p.m, I: p.I, x: p.x, shapes: (p.shapes || []).map((s) => ({ a: loc(s.a), b: loc(s.b), r: s.r })), name: p.key });
    b.part = p; byKey[p.key] = b;
  }
  const pinObjs = model.pins.map((pn) => world.addPin(byKey[pn.a], byKey[pn.b], null, [0, 1, 0], { points: pn.points, damping: pn.damping }));
  for (const sp of model.springs) world.addSpring(pinObjs[sp.pin], { k: sp.k, rest: sp.rest, damping: sp.damping || 0 });
  for (const ct of model.contacts) world.addContact(byKey[ct.a], byKey[ct.b], { mu: ct.mu });
  const cols = model.parts.filter((p) => p.kind === 'column').map((p) => byKey[p.key]);
  const colPins = cols.map((b) => pinObjs[model.pins.findIndex((pn) => pn.b === b.name)]);

  // rysik w ręce: punkt środka rysika ciągnięty do celu; podatność 10⁻³ m/N — 1 mm odchyłki ≈ 1 N
  const sb = byKey.stylus, hold = world.addTarget(sb, [0, 0, 0], { compliance: 1e-3 });
  const UP = DIM.stylusY + 0.045;   // rysik podniesiony nad koła
  // ręka nie ucieka do przodu przed rysikiem: cel najwyżej LEAD od rysika (w poziomie) — nacisk do ok. LEAD / podatność
  // (8 N — zdecydowany nacisk rysikiem); przy oporze ręka naciska mocniej, ale nie napina się jak sprężyna, która potem rozpędziłaby koło
  const LEAD = 0.008, want = [sb.x[0], UP, sb.x[2]];
  hold.p = want.slice();
  const stylus = {
    // (x, z) — punkt na płaszczyźnie kół; down — rysik włożony między szprychy (inaczej uniesiony)
    set(x, z, down) { want[0] = x; want[2] = z; want[1] = down ? DIM.stylusY : UP; },
    get down() { return want[1] < UP - 0.01; },
    get force() { return hold.F; },
    body: sb, hold, want,
  };
  function leadHand() {
    const dx = want[0] - sb.x[0], dz = want[2] - sb.x[2], d = Math.hypot(dx, dz), up = sb.x[1] > DIM.stylusY + 0.02;
    const k = up || d <= LEAD ? 1 : LEAD / d;   // w powietrzu rysik idzie swobodnie
    hold.p[0] = sb.x[0] + dx * k; hold.p[2] = sb.x[2] + dz * k; hold.p[1] = want[1];
  }

  // kąt kolumny (wokół +y, od złożenia przy cyfrze 0) i cyfra: dodawanie obraca w stronę ujemnych kątów
  const angle = (c) => world.pinAngle(colPins[c]);
  const digit = (c) => { const k = Math.round(-angle(c) / STEP); return ((k % 10) + 10) % 10; };
  const digits = () => cols.map((_, c) => digit(c));
  const value = () => digits().reduce((a, d, c) => a + d * 10 ** c, 0);
  // jak daleko od pozycji cyfry (rad): zapadka trzyma koło w okolicy zera
  const offset = (c) => { const a = -angle(c) / STEP; return (a - Math.round(a)) * STEP; };

  // ręka skryptowa: kolejka ruchów rysika — włóż w szczelinę cyfry n, prowadź po łuku zgodnie ze wskazówkami do ogranicznika
  const queue = []; let cur = null;
  const R_ST = 0.024;   // promień, na którym rysik idzie między szprychami
  const Xc = model.info.Xc;
  // szczelina n przy zatrzymanym kole: środek w 108° + n·36° (płaszczyzna x, −z) — tak jak cyfry na tarczy
  const gapAngle = (n) => (108 + 36 * n) * Math.PI / 180;
  const at = (c, a) => [Xc[c] + R_ST * Math.cos(a), -R_ST * Math.sin(a)];
  const hand = {
    dial(c, n) { if (n > 0) queue.push({ c, n }); return this; },
    number(v) { for (let c = 0; c < cols.length; c++) this.dial(c, Math.floor(v / 10 ** c) % 10); return this; },
    // zerowanie jak u Pascala: każdą kolumnę dokręcić do 9, potem dodać 1 w jednostkach — przeniesienia dają 000
    zero() { queue.push({ zero: true }); return this; },
    get busy() { return !!cur || queue.length > 0; },
    clear() { queue.length = 0; cur = null; stylus.set(want[0], want[2], false); },
  };
  function handStep(dt) {
    if (!cur) {
      if (!queue.length) return;
      const q = queue.shift();
      if (q.zero) { const d = digits(); const moves = []; for (let c = 0; c < cols.length; c++) if (d[c] !== 9) moves.push({ c, n: 9 - d[c] }); moves.push({ c: 0, n: 1 }); queue.unshift(...moves); return; }
      cur = { ...q, phase: 'lift', t: 0, a0: gapAngle(q.n) };
    }
    const k = cur; k.t += dt;
    const [ax, az] = at(k.c, k.a0);
    if (k.phase === 'lift') { stylus.set(ax, az, false); if (k.t > 0.25) { k.phase = 'down'; k.t = 0; } }
    else if (k.phase === 'down') { stylus.set(ax, az, true); if (k.t > 0.2) { k.phase = 'turn'; k.t = 0; k.a = k.a0; } }
    else if (k.phase === 'turn') {
      // prowadzi cel rysika po łuku 1,6 rad/s; za ogranicznikiem cel idzie dalej, a rysik stoi oparty — ręka czuje opór
      const sa = Math.atan2(-sb.x[2], sb.x[0] - Xc[k.c]);   // kąt rysika wokół osi kolumny
      let lag = sa - k.a; lag = Math.atan2(Math.sin(lag), Math.cos(lag));
      if (lag < LEAD / R_ST) k.a -= 1.6 * dt;                // przy oporze ręka czeka (naciska), nie ucieka do przodu
      const [x, z] = at(k.c, k.a); stylus.set(x, z, true);
      if (k.a0 - k.a > k.n * STEP + 0.30 || k.t > 3 + k.n) { k.phase = 'up'; k.t = 0; }
    } else if (k.phase === 'up') { stylus.set(want[0], want[2], false); if (k.t > 0.2) cur = null; }
  }

  function step(dt) { handStep(dt); leadHand(); world.step(dt); }
  return { world, byKey, step, stylus, hand, digits, value, angle, offset, cols, gapAngle };
}
