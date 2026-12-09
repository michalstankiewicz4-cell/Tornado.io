// Kolumna do destylacji frakcyjnej (Vigreux) — półki teoretyczne w równowadze ciecz–para (woda–etanol, van Laar
// z chem.js). Para z kolby wchodzi od dołu; na każdej półce skrapla się w zatrzymanej cieczy, a półka paruje dalej parą
// w równowadze ze swoją cieczą (bogatszą w etanol). Kolumna traci ciepło do otoczenia — ta część pary skrapla się
// i spływa w dół (orosienie); nadmiar cieczy ponad zatrzymanie spływa na półkę niżej, z najniższej do kolby. Z górnej
// półki para idzie do chłodnicy; temperatura par na górze to temperatura wrzenia cieczy górnej półki (termometr
// w nasadce). Destylat dąży do składu azeotropu (ok. 89 % mol, 95,6 % mas. etanolu) — tego destylacją nie da się przekroczyć.
// createColumn({ N, hold, area }) → { plates, step(dt, feed { nW, nE }, Tair) → { top, reflux, Ttop } }
import { bubble } from './chem.js';

const LW = 40700, LE = 38600;   // J/mol — ciepła parowania wody i etanolu
export const VIGREUX = { N: 4, L: 0.25, D: 0.022, hold: 0.0012, U: 12 };   // 25 cm ≈ 4 półki teoretyczne (HETP ok. 6 cm), zatrzymanie ok. 1,2 ml/półkę, U — W/(m²·K): konwekcja swobodna i promieniowanie szkła

export function createColumn({ N = VIGREUX.N, hold = VIGREUX.hold, area = Math.PI * VIGREUX.D * VIGREUX.L, U = VIGREUX.U, glassKg = 0.09 } = {}) {
  const plates = Array.from({ length: N }, () => ({ nW: 0, nE: 0, T: 20, Tg: 20 }));
  const holdV = (p) => p.nW * 0.018015 / 0.998 + p.nE * 0.05843;   // objętość cieczy na półce (L)
  // rozdzielenie w równowadze: z — skład (ułamek molowy etanolu), β — ułamek, który odparował; ciecz x i para y(x)
  // spełniają z = β·y + (1 − β)·x (bisekcja — lewa strona rośnie z x)
  function flash(z, beta) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const x = (lo + hi) / 2, f = beta * bubble(x, 0).ye + (1 - beta) * x - z; if (f > 0) hi = x; else lo = x; }
    const x = (lo + hi) / 2, b = bubble(x, 0); return { x, y: b.ye, T: b.T };
  }
  function step(dt, feed, Tair = 20) {
    let vW = feed.nW, vE = feed.nE;   // para wchodząca na półkę (mol w kroku)
    const Ag = area / N, Cg = glassKg * 840 / N;
    for (let i = 0; i < N; i++) {
      const p = plates[i], n0 = p.nW + p.nE, nin = vW + vE;
      if (nin <= 1e-15) { vW = vE = 0; p.Tg += (Tair - p.Tg) * Math.min(1, dt * U * Ag / Cg); continue; }
      const n = n0 + nin, z = (p.nE + vE) / n;
      // ciepło: para oddaje ciepło parowania; część idzie na ogrzanie szkła półki i straty — tyle pary się skrapla
      const Lin = vW * LW + vE * LE, q = U * Ag * Math.max(0, p.Tg - Tair) * dt + Math.max(0, Cg * (p.T - p.Tg) * Math.min(1, dt / 4));
      p.Tg += Math.max(0, Cg * (p.T - p.Tg) * Math.min(1, dt / 4)) / Cg - U * Ag * Math.max(0, p.Tg - Tair) * dt / Cg;
      const Lmix = z * LE + (1 - z) * LW, nv = Math.max(0, Math.min(n, (Lin - q) / Lmix)), f = flash(z, nv / n);
      p.T = f.T; vE = nv * f.y; vW = nv - vE; p.nE = Math.max(0, n * z - vE); p.nW = Math.max(0, n * (1 - z) - vW);
    }
    // orosienie: nadmiar cieczy ponad zatrzymanie spływa z góry w dół, z najniższej półki do kolby
    let dW = 0, dE = 0;
    for (let i = N - 1; i >= 0; i--) {
      const p = plates[i]; p.nW += dW; p.nE += dE; dW = dE = 0;
      const V = holdV(p); if (V > hold) { const k = (V - hold) / V; dW = p.nW * k; dE = p.nE * k; p.nW -= dW; p.nE -= dE; }
    }
    return { top: { nW: vW, nE: vE }, reflux: { nW: dW, nE: dE }, Ttop: vW + vE > 1e-12 ? plates[N - 1].T : null };
  }
  function drain() { let nW = 0, nE = 0; for (const p of plates) { nW += p.nW; nE += p.nE; p.nW = p.nE = 0; } return { nW, nE }; }
  return { plates, step, drain };
}
