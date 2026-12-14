// AnimKit — klatki kluczowe: ścieżka wartości liczbowej w czasie { keys: [{ t, v }], ease }. Między kluczami:
// linear — prosto, smooth — łagodny start i koniec (każdy klucz to przystanek), spline — krzywa przez klucze
// (Catmulla–Roma: ruch płynny przez klucze bez zatrzymań), step — skok w kluczu. Przed pierwszym i po ostatnim
// kluczu — ich wartość. Całka (np. droga z prędkości) liczona tablicą (Simpson co 1/120 s), z czasu — bez pamięci
// między klatkami, więc każda podklatka ma dokładną wartość.
// normalizeTrack(tr, lo, hi) → ścieżka z poprawnymi kluczami albo null; sample(tr, t); setKey(tr, t, v); integral(tr, scale)
export const EASES = { smooth: 'Łagodnie (przystanki)', spline: 'Płynnie przez klucze', linear: 'Liniowo', step: 'Skokowo' };

export function normalizeTrack(tr, lo = -Infinity, hi = Infinity) {
  if (!tr || typeof tr !== 'object' || !Array.isArray(tr.keys)) return null;
  const keys = tr.keys.filter((k) => k && Number.isFinite(k.t) && k.t >= 0 && k.t <= 36000 && Number.isFinite(k.v))
    .map((k) => ({ t: Math.round(k.t * 1000) / 1000, v: Math.max(lo, Math.min(hi, k.v)) })).sort((a, b) => a.t - b.t).slice(0, 500);
  // dwa klucze w tej samej chwili — zostaje późniejszy
  const out = []; for (const k of keys) { if (out.length && Math.abs(out[out.length - 1].t - k.t) < 1e-3) out[out.length - 1] = k; else out.push(k); }
  if (!out.length) return null;
  return { keys: out, ease: typeof tr.ease === 'string' && Object.hasOwn(EASES, tr.ease) ? tr.ease : 'smooth' };
}
export function sample(tr, t) {
  const K = tr.keys, n = K.length;
  if (t <= K[0].t || n === 1) return K[0].v;
  if (t >= K[n - 1].t) return K[n - 1].v;
  let i = 0; while (i < n - 2 && t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], u = (t - a.t) / (b.t - a.t);
  switch (tr.ease) {
    case 'step': return a.v;
    case 'linear': return a.v + (b.v - a.v) * u;
    case 'spline': {   // Hermite z nachyleniami Catmulla–Roma (na końcach — nachylenie odcinka)
      const p = K[i - 1] || a, q = K[i + 2] || b, h = b.t - a.t;
      const m0 = p === a ? (b.v - a.v) : (b.v - p.v) / (b.t - p.t) * h, m1 = q === b ? (b.v - a.v) : (q.v - a.v) / (q.t - a.t) * h;
      const u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * a.v + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b.v + (u3 - u2) * m1;
    }
    default: { const s = u * u * (3 - 2 * u); return a.v + (b.v - a.v) * s; }
  }
}
// klucz w chwili t (zastępuje klucz w tej samej chwili); zwraca nową ścieżkę
export function setKey(tr, t, v) {
  const keys = tr ? tr.keys.filter((k) => Math.abs(k.t - t) > 1e-3) : [];
  keys.push({ t, v }); keys.sort((a, b) => a.t - b.t);
  return { keys, ease: tr ? tr.ease : 'smooth' };
}
export const keyAt = (tr, t) => (tr ? tr.keys.findIndex((k) => Math.abs(k.t - t) < 1e-3) : -1);
// całka wartości ścieżki od 0 do t (razy scale), tablica co h, dopisywana w miarę potrzeby
export function integral(tr, scale = 1, h = 1 / 120) {
  const cum = [0];
  const f = (t) => sample(tr, t) * scale;
  return (t) => {
    if (t <= 0) return t * f(0);
    const need = Math.ceil(t / h);
    for (let i = cum.length; i <= need && i < 36000 * 120; i++) { const a = (i - 1) * h; cum.push(cum[i - 1] + h / 6 * (f(a) + 4 * f(a + h / 2) + f(a + h))); }
    const i = Math.min(cum.length - 1, Math.floor(t / h)), a = i * h, d = t - a;
    return cum[i] + d / 6 * (f(a) + 4 * f(a + d / 2) + f(a + d));
  };
}
