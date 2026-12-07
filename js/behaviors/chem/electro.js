// Elektrochemia (laboratorium chemiczne): ogniwo galwaniczne i elektroliza z potencjałów standardowych (tablica
// pierwiastków, elements-chem), równania Nernsta, nadnapięć i przewodnictwa roztworu.
// - Potencjał elektrody: metal w roztworze swoich jonów E = E° + (0,0592/n)·log c; grafit — najwyższy potencjał par,
//   które mogą się na nim redukować (jony metali, Fe³⁺/Fe²⁺, I₃⁻/I⁻, H⁺/H₂ = −0,0592·pH).
// - Pod prądem na katodzie redukuje się to, co ma najwyższy potencjał po odjęciu nadnapięcia (jony metali szlachetniejszych,
//   potem wodór — nadnapięcie wodoru zależy od materiału katody), na anodzie utlenia się to, co ma najniższy potencjał
//   po dodaniu nadnapięcia (sam metal anody; na graficie: I⁻, Fe²⁺, Cl⁻ → Cl₂, woda → O₂ — tlen ma duże nadnapięcie
//   na graficie (ok. 1,2 V), więc z chlorku wydziela się chlor).
// - Ogniwo: SEM = E(katody) − E(anody); po zamknięciu obwodu przez opornik I = SEM / (R + R_wewn), R_wewn — roztwory
//   i klucz elektrolityczny. Elektroliza: napięcie rozkładu U_r = E_a + η_a − (E_k − η_k), I = (U − U_r) / R_roztworu.
// - Przewodnictwo roztworu κ = Σ c·λ (molowe przewodnictwa jonów, poprawka na stężenie); woda destylowana prawie nie
//   przewodzi.
// - Prawo Faradaya: n = I·t / (z·F) — masa osadu na katodzie, ubytek anody, objętości gazów (H₂ : O₂ = 2 : 1).
//   Protony i jony OH⁻ wynikają z bilansu ładunków (elektroliza NaCl daje zasadowy roztwór, CuSO₄ — kwaśny).
// stepCell(cell, dt, env) — env: { vessel(id) → { mix, … }, gasVolume }
import { METALS } from './metals.js';
import { SPECIES } from './chem.js';

const F = 96485, N = 0.0592;
export const ELECTRODES = ['Zn', 'Cu', 'Fe', 'Mg', 'Al', 'C'];
// molowe przewodnictwa jonów w 25 °C (S·cm²/mol)
const LAMBDA = { 'H+': 350, 'OH-': 199, 'Na+': 50, 'K+': 74, 'Li+': 39, 'Cl-': 76, 'NO3-': 71, 'SO42-': 160, 'Cu2+': 107, 'Zn2+': 106, 'Fe2+': 108, 'Fe3+': 204, 'Ag+': 62, 'Mg2+': 106, 'Ca2+': 119, 'Pb2+': 142, 'I-': 77, 'Al3+': 189, 'Mn2+': 107, 'MnO4-': 61 };
export function conductivity(mix) {
  const z = mix.main, V = mix.V; if (V <= 1e-7) return 0;
  mix.pH(); const t = mix.totals().n; let k = 0, I = 0;
  for (const s in t) { const sp = SPECIES[s]; if (!sp || !sp.z) continue; const c = t[s] / V; k += c * (LAMBDA[s] || 60 * Math.abs(sp.z)); I += 0.5 * c * sp.z * sp.z; }
  k += (z.h || 0) * LAMBDA['H+'] + (z.oh || 0) * LAMBDA['OH-']; I += 0.5 * ((z.h || 0) + (z.oh || 0));
  return Math.max(5.5e-6, k * 0.1 / (1 + 0.6 * Math.sqrt(I)));   // S/m (woda destylowana ok. 5,5 µS/m)
}
const conc = (mix, k) => { const V = mix.V; return V > 1e-7 ? (mix.totals().n[k] || 0) / V : 0; };
// pary, które mogą się redukować na katodzie (w danym roztworze): { id, E, eta, apply(mix, e, el) }
function reductions(mix, mat) {
  const out = [], pH = mix.main.pH ?? 7, c = (k) => conc(mix, k);
  for (const sym of ['Ag', 'Cu', 'Pb', 'Fe', 'Zn']) {
    const D = METALS[sym] || { E: { Ag: 0.80, Pb: -0.13 }[sym], n: { Ag: 1, Pb: 2 }[sym], ion: { Ag: 'Ag+', Pb: 'Pb2+' }[sym] }, ci = c(D.ion);
    if (ci > 1e-6) out.push({ id: sym, label: `${SPECIES[D.ion].f} + ${D.n}e⁻ → ${sym}`, E: D.E + N / D.n * Math.log10(ci), eta: 0.05, n: D.n, ion: D.ion, deposit: sym });
  }
  // utleniacze rozpuszczone w niewielkiej ilości (I₃⁻, Fe³⁺ z drugiej elektrody) — dopiero gdy jest ich sporo
  if (c('Fe3+') > 5e-3) out.push({ id: 'Fe3', label: 'Fe³⁺ + e⁻ → Fe²⁺', E: 0.77 + N * Math.log10(c('Fe3+') / Math.max(1e-6, c('Fe2+'))), eta: 0.05, n: 1, ion: 'Fe3+', to: 'Fe2+' });
  if (c('I3-') > 5e-3) out.push({ id: 'I3', label: 'I₃⁻ + 2e⁻ → 3 I⁻', E: 0.536, eta: 0.05, n: 2, ion: 'I3-', to: 'I-', toN: 3 });
  const etaH = mat === 'C' ? 0.4 : (METALS[mat] && METALS[mat].eta != null ? METALS[mat].eta + 0.1 : 0.4);
  out.push({ id: 'H2', label: pH < 7 ? '2 H⁺ + 2e⁻ → H₂↑' : '2 H₂O + 2e⁻ → H₂↑ + 2 OH⁻', E: -N * pH, eta: etaH, n: 2, gas: 'H2' });
  return out;
}
// pary, które mogą się utleniać na anodzie
function oxidations(mix, mat) {
  const out = [], pH = mix.main.pH ?? 7, c = (k) => conc(mix, k);
  if (mat !== 'C' && METALS[mat]) { const D = METALS[mat]; out.push({ id: mat, label: `${mat} → ${SPECIES[D.ion].f} + ${D.n}e⁻`, E: D.E + N / D.n * Math.log10(Math.max(1e-6, c(D.ion))), eta: 0.05, n: D.n, metal: mat, ion: D.ion }); }
  if (c('I-') > 1e-5) out.push({ id: 'I', label: '3 I⁻ → I₃⁻ + 2e⁻', E: 0.536, eta: 0.05, n: 2, from: 'I-', fromN: 3, to: 'I3-' });
  if (c('Fe2+') > 1e-5) out.push({ id: 'Fe2', label: 'Fe²⁺ → Fe³⁺ + e⁻', E: 0.77 + N * Math.log10(Math.max(1e-6, c('Fe3+')) / c('Fe2+')), eta: 0.05, n: 1, from: 'Fe2+', fromN: 1, to: 'Fe3+' });
  if (c('Cl-') > 1e-4) out.push({ id: 'Cl2', label: '2 Cl⁻ → Cl₂↑ + 2e⁻', E: 1.36 - N * Math.log10(c('Cl-')), eta: mat === 'C' ? 0.15 : 0.3, n: 2, from: 'Cl-', fromN: 2, gas: 'Cl2' });
  out.push({ id: 'O2', label: pH > 7 ? '4 OH⁻ → O₂↑ + 2 H₂O + 4e⁻' : '2 H₂O → O₂↑ + 4 H⁺ + 4e⁻', E: 1.229 - N * pH, eta: mat === 'C' ? 1.2 : 0.6, n: 4, gas: 'O2' });
  return out;
}
const best = (list, sign) => list.reduce((a, b) => (!a || sign * (b.E - sign * b.eta) > sign * (a.E - sign * a.eta) ? b : a), null);
// potencjał elektrody bez prądu: metal — swoja para; grafit — najwyższa para redukowalna (bez nadnapięcia)
export function restPotential(mix, mat) {
  if (mat !== 'C' && METALS[mat]) { const D = METALS[mat]; return D.E + N / D.n * Math.log10(Math.max(1e-6, conc(mix, D.ion))); }
  const r = reductions(mix, 'C').filter((x) => x.id !== 'H2'), h = -N * (mix.main.pH ?? 7);
  return r.length ? Math.max(h, ...r.map((x) => x.E)) : h;
}
function applyCathode(mix, R, e, el, out) {
  const x = e / R.n;
  if (R.deposit) { mix.addSpecies({ [R.ion]: -x }); el.deposit = el.deposit || {}; el.deposit[R.deposit] = (el.deposit[R.deposit] || 0) + x; }
  else if (R.to) mix.addSpecies({ [R.ion]: -x, [R.to]: x * (R.toN || 1) });
  else if (R.gas) { out.gas[R.gas] = (out.gas[R.gas] || 0) + e / 2; out.bub.push([el, e / 2]); }
}
function applyAnode(mix, O, e, el, out) {
  const x = e / O.n;
  if (O.metal) { mix.addSpecies({ [O.ion]: x }); el.mass = Math.max(0, el.mass - x * METALS[O.metal].M); }
  else if (O.gas === 'O2') { out.gas.O2 = (out.gas.O2 || 0) + e / 4; out.bub.push([el, e / 4]); }
  else if (O.gas === 'Cl2') { mix.addSpecies({ 'Cl-': -e }); out.gas.Cl2 = (out.gas.Cl2 || 0) + e / 2; out.bub.push([el, e / 2]); }
  else mix.addSpecies({ [O.from]: -x * O.fromN, [O.to]: x });
}
// opór roztworu między elektrodami (Ω): odległość d, zanurzona powierzchnia elektrody A
const rSol = (mix, d, A) => d / (Math.max(1e-6, A) * conductivity(mix));

// cell: { mode: 'galvanic' | 'electrolysis', cat: elektroda (−), an: elektroda (+) w trybie elektrolizy; w ogniwie a, b;
//   U — napięcie zasilacza, R — opornik obwodu (Infinity — otwarty), Q — ładunek (C) }
// elektroda: { kind ('Zn' … 'C'), vid, mass (kg), mass0, deposit {sym: mol}, area (m², zanurzone) }
export function stepCell(cell, dt, env) {
  const out = { gas: {}, bub: [], heat: new Map(), I: 0, U: 0, cath: null, anode: null, emf: 0 };
  if (cell.mode === 'galvanic') {
    const va = env.vessel(cell.a.vid), vb = env.vessel(cell.b.vid); if (!va || !vb || va.mix.V < 2e-6 || vb.mix.V < 2e-6) { cell.I = 0; cell.U = 0; return out; }
    const Ea = restPotential(va.mix, cell.a.kind), Eb = restPotential(vb.mix, cell.b.kind), [C, A, vC, vA] = Ea >= Eb ? [cell.a, cell.b, va, vb] : [cell.b, cell.a, vb, va];
    const emf = Math.abs(Ea - Eb), Rint = rSol(vC.mix, 0.02, C.area) + rSol(vA.mix, 0.02, A.area) + 200, I = Number.isFinite(cell.R) ? emf / (cell.R + Rint) : 0;
    out.emf = emf; out.I = I; out.U = emf - I * Rint;
    const Rc = best(reductions(vC.mix, C.kind), 1), Oa = best(oxidations(vA.mix, A.kind), -1);
    out.cath = { el: C, r: Rc }; out.anode = { el: A, r: Oa };
    if (I > 0 && Rc && Oa) { const e = I * dt / F; applyCathode(vC.mix, Rc, e, C, out); applyAnode(vA.mix, Oa, e, A, out); vC.mix.heatJ(I * I * (Rint - 200) * dt / 2); vA.mix.heatJ(I * I * (Rint - 200) * dt / 2); }
  } else {
    const v = env.vessel(cell.cat.vid); if (!v || v.mix.V < 2e-6) { cell.I = 0; cell.U = 0; return out; }
    const Rc = best(reductions(v.mix, cell.cat.kind), 1), Oa = best(oxidations(v.mix, cell.an.kind), -1);
    const Ud = (Oa.E + Oa.eta) - (Rc.E - Rc.eta), R = rSol(v.mix, 0.03, Math.min(cell.cat.area, cell.an.area)) + 0.5, I = Math.max(0, (cell.U - Ud) / R);
    out.I = I; out.U = cell.U; out.emf = Ud; out.cath = { el: cell.cat, r: Rc }; out.anode = { el: cell.an, r: Oa };
    if (I > 0) { const e = I * dt / F; applyCathode(v.mix, Rc, e, cell.cat, out); applyAnode(v.mix, Oa, e, cell.an, out); v.mix.heatJ((I * I * R + I * (Rc.eta + Oa.eta)) * dt); }
  }
  cell.I = out.I; cell.U = out.U; cell.Q = (cell.Q || 0) + out.I * dt;
  return out;
}
export const electrodeMass0 = (kind) => (kind === 'C' ? 2250 * Math.PI * 0.003 ** 2 * 0.1 : METALS[kind].rhoS * 0.012 * 0.09 * 0.001);
