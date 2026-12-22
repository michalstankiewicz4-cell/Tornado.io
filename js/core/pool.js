// Pula wątków: makePool({ url, work }) → { size, stop(), run(zadania, poCzęści) → Promise<bool> (false — przerwane przez stop()) }.
// url — moduł wątku (odpowiada { id, … } na { id, … }), work — ta sama funkcja na stronie, gdy wątków nie ma.
export function makePool({ url, work }) {
  const n = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1)), W = []; let gen = 0, next = 1; const wait = new Map();
  try { for (let i = 0; i < n; i++) { const w = new Worker(url, { type: 'module' }); w.onmessage = (m) => { const f = wait.get(m.data.id); wait.delete(m.data.id); if (f) f(m.data); }; w.onerror = () => { w.dead = true; for (const [id, f] of wait) if (f.w === w) { wait.delete(id); f(null); } }; W.push(w); } } catch { W.length = 0; }
  const ask = (w, t) => new Promise((ok) => { if (!w || w.dead) { setTimeout(() => ok(work(t)), 0); return; } const id = next++, f = (r) => ok(r || work(t)); f.w = w; wait.set(id, f); w.postMessage({ ...t, id }); });
  return { size: n, stop() { gen++; }, async run(tasks, part) { const g = ++gen; let i = 0; const lane = async (w) => { while (i < tasks.length && g === gen) { const t = tasks[i++], r = await ask(w, t); if (g !== gen) return; part(r, t); } }; await Promise.all((W.length ? W : [null]).map(lane)); return g === gen; } };
}
