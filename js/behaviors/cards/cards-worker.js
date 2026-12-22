// Wątek blackjacka: tysiące rozdań według planu z odds.js. Dwóch graczy w tych samych kartach: jeden stawia zawsze 1, drugi według liczby.
// Zadanie { R, decks, pen, shuffle, N (rozdań), seed, max } → out Float64: dla liczby −10…10 [n, Σwynik, Σwynik²] × 21, dalej sumy obu graczy
// [n, stały, stały², liczący, liczący², postawione przez liczącego]; curve — wynik obu po kolejnych rozdaniach (do wykresu).
import { SHUFFLES, val, hilo } from './cards.js';
import { addCard, plan, shoe } from './odds.js';
import { mulberry32 } from '../../core/rng.js';
/** stawka z prawdziwej liczby: 1 do +1, potem 2 za każdy stopień powyżej 1 */
export const betFor = (tc, max = 8) => Math.max(1, Math.min(max, 2 * (Math.floor(tc) - 1)));
const plans = new Map(), planFor = (d, R) => { const k = `${d},${R.s17},${R.pay}`; if (!plans.has(k)) plans.set(k, plan(shoe(d), R)); return plans.get(k); };
export function work(q) {
  const r = mulberry32(q.seed), P = planFor(q.decks, q.R), out = new Float64Array(69), curve = [], step = Math.max(1, Math.floor(q.N / 40)); let S = null, pos = 0, rc = 0, cut = 0, A = 0, B = 0; const next = () => { const c = S[pos++]; rc += hilo(c); return val(c); };
  const playHand = (a, b, up, split, depth) => {   // → lista [suma, stawka]
    let [t, s] = addCard(...addCard(0, 0, a), b); if (split && a === 1) return [[t, 1]]; let first = true;
    for (;;) { if (t >= 21) return [[t, 1]]; const m = P.play(t, s, first && a === b ? a : 0, up, { double: first, split: depth.n < 4 }); if (m === 'stand') return [[t, 1]]; if (m === 'split') { depth.n++; const x = next(), H = playHand(a, x, up, true, depth), y = next(); return H.concat(playHand(a, y, up, true, depth)); } [t, s] = addCard(t, s, next()); if (m === 'double') return [[t, 2]]; first = false; }
  };
  for (let i = 0; i < q.N; i++) {
    if (!S || pos >= cut || S.length - pos < 24) { S = SHUFFLES[q.shuffle].make(q.decks, r); pos = rc = 0; cut = Math.round(S.length * q.pen); }
    const tc = rc / Math.max(0.25, (S.length - pos) / 52), bet = betFor(tc, q.max); const a = next(), up = next(), b = next(), hid = S[pos++], h = val(hid), nat = (a === 1 && b === 10) || (a === 10 && b === 1), dn = (up === 1 && h === 10) || (up === 10 && h === 1); let w = 0;
    if (nat || dn) { rc += hilo(hid); w = nat && dn ? 0 : nat ? q.R.pay : -1; } else { const H = playHand(a, b, up, false, { n: 1 }); rc += hilo(hid); let [t, s] = addCard(...addCard(0, 0, up), h); if (H.some((x) => x[0] <= 21)) while (t < 17 || (t === 17 && s && !q.R.s17)) [t, s] = addCard(t, s, next()); for (const [x, k] of H) w += x > 21 ? -k : t > 21 || x > t ? k : x < t ? -k : 0; }
    const j = Math.max(0, Math.min(20, Math.round(tc) + 10)) * 3; out[j]++; out[j + 1] += w; out[j + 2] += w * w; out[63]++; out[64] += w; out[65] += w * w; out[66] += w * bet; out[67] += w * w * bet * bet; out[68] += bet; A += w; B += w * bet; if ((i + 1) % step === 0) curve.push(A, B);
  }
  return { out, curve };
}
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = (m) => { const a = work(m.data); self.postMessage({ id: m.data.id, ...a }, [a.out.buffer]); };
