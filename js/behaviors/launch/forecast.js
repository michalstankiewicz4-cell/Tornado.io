// Prognoza lotu dużej rakiety: ta sama fizyka co na ekranie, bez obrazu. Zwraca same liczby (da się przesłać z wątku).
import { createLaunch, flyAll } from './flight.js';
import { G0 } from './earth.js';
export function forecast({ kind, D }) {
  const A = createLaunch(kind, D), V = A.V, S = flyAll(kind, D, kind === 'orbital' ? 7000 : 2500), ev = S.events.map((e) => ({ id: e.id, t: e.t, h: e.h, v: e.v, u: e.u, d: e.d })), sat = S.events.find((e) => e.id === 'orbit' || e.id === 'subOrb'), hit = S.events.find((e) => e.id === 'hit' && e.main), s2 = S.bodies.flatMap((b) => b.units).find((u) => u.id === 's2');
  let m = V.m0, dv = 0; if (kind === 'orbital') for (const id of ['s1', 's2', 'kick']) { const u = V.units.find((q) => q.id === id); dv += u.eng.isp * G0 * Math.log(m / (m - u.p0)); m -= u.dry + u.p0; if (id === 's1') { const f = V.units.find((q) => q.id === 'fair'); if (f) m -= f.dry; } }
  return { m0: V.m0, L: V.L, margin: kind === 'sounding' ? A.margin() : null, railV: S.railV, max: S.max, ug: S.ug || 0, events: ev, failed: !!S.failed || S.events.some((e) => e.id === 'fin' || e.id === 'torn'), orbit: sat && sat.o ? { pe: sat.o.pe, ap: sat.o.ap, inc: sat.o.inc, T: sat.o.T } : null, hit: hit ? { v: hit.v, d: hit.d, t: hit.t } : null, left: s2 ? s2.prop : 0, dv, tw: kind === 'orbital' ? V.units[0].eng.Fv / V.m0 / G0 : 0, track: S.track.map((q) => [q[0], q[1], q[3], q[4]]) };
}
