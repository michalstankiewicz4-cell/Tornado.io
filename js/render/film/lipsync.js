// LipsyncKit — usta z planu wypowiedzi (VoiceKit planBabble): każda samogłoska ma swój kształt ust (otwarcie
// szczęki, zaokrąglenie warg, rozciągnięcie kącików — jak wizemy), zwarcia p, b i nosówka m zamykają usta, f i w
// przykładają wargę do zębów, przerwy domykają. Między kształtami przejście 0,06 s (ruch szczęki ma bezwładność).
// Funkcja czasu, bez pamięci — każda podklatka dostaje usta w swojej chwili.
// mouthAt(plan, t) → { jawOpen, mouthPucker, mouthSmile } (0…1; t — s od początku wypowiedzi)
const VIS = {   // samogłoska → [otwarcie szczęki, zaokrąglenie, rozciągnięcie]
  a: [0.55, 0, 0.05], o: [0.38, 0.5, 0], ó: [0.2, 0.85, 0], u: [0.2, 0.85, 0], e: [0.33, 0, 0.25], i: [0.16, 0, 0.45], y: [0.24, 0, 0.2], ą: [0.36, 0.45, 0], ę: [0.32, 0, 0.2],
};
const REST = [0.02, 0, 0];
const SHAPE = (e) => {
  if (e.k === 'v') return VIS[e.v] || VIS.a;
  if (e.k === 'plos') return 'pb'.includes(e.c) ? [0, 0.1, 0] : [0.12, 0, 0.05];
  if (e.k === 'nas') return e.c === 'm' ? [0, 0.05, 0] : e.c === 'w' ? [0.08, 0.35, 0] : [0.1, 0, 0.05];
  if (e.k === 'fric') return 'fw'.includes(e.c) ? [0.07, 0, 0.1] : 'szcżś'.includes(e.c) ? [0.1, 0.25, 0.1] : [0.12, 0, 0.1];
  return REST;   // przerwa
};
const RAMP = 0.06;
export function mouthAt(plan, t) {
  const ev = plan.ev;
  if (!ev.length || t < -RAMP || t > plan.end + RAMP * 2) return { jawOpen: REST[0], mouthPucker: 0, mouthSmile: 0 };
  // bieżący kształt i poprzedni (przejście RAMP od początku bieżącego)
  let i = -1; for (let k = 0; k < ev.length; k++) { if (ev[k].t <= t) i = k; else break; }
  const after = t > plan.end;
  const cur = after ? REST : i < 0 ? REST : SHAPE(ev[i]), prev = after ? (ev.length ? SHAPE(ev[ev.length - 1]) : REST) : i <= 0 ? REST : SHAPE(ev[i - 1]);
  const t0 = after ? plan.end : i < 0 ? 0 : ev[i].t, u = Math.min(1, Math.max(0, (t - t0) / RAMP)), s = u * u * (3 - 2 * u);
  const m = [0, 1, 2].map((k) => prev[k] + (cur[k] - prev[k]) * s);
  return { jawOpen: m[0], mouthPucker: m[1], mouthSmile: m[2] };
}
