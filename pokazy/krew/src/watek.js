/* wątek: dostaje czas i miejsce kamery, oddaje stan krwinek */
import { ruch } from './ruch.js';
const S = ruch(); postMessage({ gotowe: 1, s: S.stan() });
onmessage = (e) => { const { t, k } = e.data; Object.assign(S.kam, k); if (t > 0) S.dalej(t); const s = S.stan(); postMessage({ s, t }, [s.q.buffer, s.p.buffer, s.b.buffer, s.g.buffer]); };
