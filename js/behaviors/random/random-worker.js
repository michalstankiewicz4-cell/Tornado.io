// Wątek laboratorium losowości: serie rzutów, mapa wyników i garście wykałaczek (te same funkcje co na stronie — te same wyniki).
// Zadanie { id, kind, … } → { id, … }: throws (rzuty z ręką o niedokładności k), grid (rzuty bez drżenia dla siatki dwóch wielkości), picks.
import { throwDie, hand } from './die.js';
import { dropPick, settle, ends, crossings } from './buffon.js';
import { mulberry32 } from '../../core/rng.js';
export function work(q) {
  if (q.kind === 'throws') { const r = mulberry32(q.seed), out = new Float32Array(q.N * 3); for (let i = 0; i < q.N; i++) { const t = throwDie(hand(q.p, q.k, r)); out[i * 3] = t.face; out[i * 3 + 1] = t.x; out[i * 3 + 2] = t.z; } return { out }; }
  if (q.kind === 'grid') { const out = new Uint8Array(q.xs.length * q.ys.length); q.ys.forEach((y, j) => q.xs.forEach((x, i) => { out[j * q.xs.length + i] = throwDie({ ...q.p, [q.kx]: x, [q.ky]: y }).face; })); return { out }; }
  if (q.kind === 'picks') { const r = mulberry32(q.seed), out = new Float32Array(q.N * 4); let k = 0; for (let i = 0; i < q.N; i++) { const e = ends(settle(dropPick(q, r)), q.L); k += crossings(e, q.d); out.set(e, i * 4); } return { out, k }; }
  return {};
}
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = (m) => { const a = work(m.data); self.postMessage({ id: m.data.id, ...a }, a.out ? [a.out.buffer] : []); };
