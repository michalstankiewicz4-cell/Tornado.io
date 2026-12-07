// Metale w naczyniach laboratorium chemicznego: lit, sód, potas (litowce), rtęć i gal. Dane pierwiastków (masa molowa,
// gęstość ciała stałego, temperatury topnienia i wrzenia) z AtomKit (js/models/atoms/), reszta — z tablic
// (gęstość cieczy, ciepło właściwe, ciepło topnienia, entalpie reakcji).
// Kawałek metalu ma masę, temperaturę i udział fazy ciekłej (ciepło topnienia pochłaniane i oddawane w temperaturze
// topnienia; gal przechładza się — zestala dopiero po zarodkowaniu, a wtedy oddaje ciepło i temperatura skacze do 29,8 °C).
// - Pływa albo tonie: gęstość kawałka (z przyczepionymi pęcherzykami wodoru) względem gęstości cieczy (woda 0,998,
//   etanol 0,789 g/cm³ — mieszanina z udziałów objętościowych): sód i potas pływają po wodzie i toną w etanolu, lit
//   pływa po obu; pęcherzyki potrafią unieść tonący kawałek do powierzchni, gdzie się odrywają — kawałek opada.
// - Reakcja 2 M + 2 H₂O → 2 M⁺ + 2 OH⁻ + H₂↑ (albo z etanolem: 2 M + 2 C₂H₅OH → 2 C₂H₅ONa + H₂↑, wolniej) biegnie
//   z powierzchni zwilżonej cieczą: szybkość = k · powierzchnia, k z temperatury cieczy (Arrhenius, Ea ≈ 20 kJ/mol),
//   stopiony metal (świeża powierzchnia) reaguje szybciej. Wodór idzie do naczynia (bąble, gaz nad cieczą, łuczywko),
//   kationy do roztworu (pH z bilansu ładunków — fenoloftaleina różowieje).
// - Ciepło reakcji: część zostaje w kawałku, reszta idzie do cieczy; kawałek oddaje ciepło cieczy (mniejszy kawałek
//   chłodzi się lepiej, przyciśnięty do ścianki — gorzej). Sód topi się w kulkę i krąży po wodzie pchany wodorem;
//   potas nagrzewa się do zapłonu par i wodoru (fioletowy płomień; prężność par K ok. 100 Pa już w 330 °C); lit reaguje spokojnie i się nie topi. Za duży
//   płonący kawałek wybucha (rozprysk).
// - Na sucho: ciepło od naczynia (palnik). Litowce topią się, potem zapalają w powietrzu (Na ok. 125 °C, K ok. 70 °C,
//   Li ok. 190 °C) — spalanie zużywa tlen z gazu nad metalem (w probówce szybko go brakuje, płomień przygasa)
//   i zostawia tlenki: Na₂O₂ (jasnożółty), KO₂ (żółtopomarańczowy), Li₂O (biały); z wodą dają wodorotlenek (Na₂O₂ i KO₂
//   także nadtlenek wodoru, KO₂ — tlen).
// - Rtęć i gal z wodą i etanolem nie reagują. Rtęć paruje (prężność par z Clausiusa–Clapeyrona: 0,17 Pa w 20 °C, wrze
//   w 356,7 °C) — opary są trujące, pod wodą nie paruje. Gal topi się w 29,8 °C i rozszerza przy krzepnięciu (stały
//   5,91 g/cm³, ciekły 6,095 g/cm³).
// piece(sym, kg, T) → kawałek; stepMetals(S, dt) → zdarzenia; METALS — dane.
import { bySymbol } from '../../models/atoms/elements.js';
import { FLAME_SALTS } from './chem.js';

const RG = 8.314, G = 9.81;
const fromAtoms = (sym, o) => {
  const e = bySymbol(sym);
  return { sym, Z: e.Z, name: e.namePl, nameEn: e.name, M: e.mass / 1000, rhoS: e.density * 1000, mp: e.melt - 273.15, bp: e.boil - 273.15, ...o };
};
// kw, ke — szybkość reakcji z wodą i etanolem w 20 °C (mol/(m²·s) zwilżonej powierzchni); dHw, dHe — ciepło (J/mol metalu);
// ignW — zapłon nad wodą: kawałek tak gorący, że prężność par metalu sięga ok. 100 Pa (pary i wodór zapalają się, °C);
// ignAir — zapłon stopionego metalu w powietrzu (°C); burnT — temperatura płonącego metalu; kb — spalanie (mol/(m²·s)
// w powietrzu); ox — tlenek ze spalania (o2: mol O₂ na mol metalu, dH: J/mol metalu, hyd: ciepło z wodą, h2o2 i o2out:
// produkty z wodą na mol metalu); boom — masa kawałka (wrzuconego), od której płonący wybucha na wodzie (kg); puddle — grubość
// kałuży stopionego metalu (m, z napięcia powierzchniowego i kąta zwilżania)
export const METALS = {
  Li: fromAtoms('Li', { alkali: true, rhoL: 512, cp: 3582, Lf: 432e3, ion: 'Li+', kw: 8.5, ke: 0.2, dHw: 222.6e3, dHe: 150e3, ignW: 640, ignAir: 190, burnT: 1300, kb: 8,
    ox: { f: 'Li₂O', o2: 0.25, dH: 299e3, col: [0.95, 0.95, 0.94], hyd: 66e3, h2o2: 0, o2out: 0 }, flame: FLAME_SALTS.LiCl.col, col: [0.8, 0.8, 0.78], tarnish: [0.16, 0.16, 0.17], tauOx: 900, puddle: 0.006, boom: Infinity, store: 'oil', stock: 10 }),
  Na: fromAtoms('Na', { alkali: true, rhoL: 927, cp: 1228, Lf: 113e3, ion: 'Na+', kw: 25, ke: 0.34, dHw: 184e3, dHe: 135e3, ignW: 440, ignAir: 125, burnT: 900, kb: 12,
    ox: { f: 'Na₂O₂', o2: 0.5, dH: 255.5e3, col: [0.97, 0.92, 0.66], hyd: 24.5e3, h2o2: 0.5, o2out: 0 }, flame: FLAME_SALTS.NaCl.col, col: [0.86, 0.86, 0.84], tarnish: [0.78, 0.77, 0.73], tauOx: 90, puddle: 0.006, boom: 1.0e-3, store: 'oil', stock: 25 }),
  K: fromAtoms('K', { alkali: true, rhoL: 828, cp: 757, Lf: 59.6e3, ion: 'K+', kw: 40, ke: 1.1, dHw: 196.5e3, dHe: 140e3, ignW: 330, ignAir: 70, burnT: 850, kb: 15,
    ox: { f: 'KO₂', o2: 1, dH: 284.9e3, col: [1.0, 0.76, 0.28], hyd: 7.3e3, h2o2: 0.5, o2out: 0.5 }, flame: FLAME_SALTS.KCl.col, col: [0.83, 0.84, 0.85], tarnish: [0.42, 0.44, 0.58], tauOx: 15, puddle: 0.006, boom: 0.5e-3, store: 'oil', stock: 10 }),
  Ga: fromAtoms('Ga', { rhoL: 6095, cp: 371, Lf: 80.1e3, super: true, col: [0.78, 0.8, 0.86], puddle: 0.005, store: 'jar', stock: 25 }),
  Hg: fromAtoms('Hg', { rhoS: 14184, rhoL: 13534, cp: 140, Lf: 11.4e3, Lv: 59.1e3, col: [0.88, 0.89, 0.9], puddle: 0.0036, store: 'vial', stock: 100 }),
};
export const ALKALI = ['Li', 'Na', 'K'];
// równania do panelu reakcji
export const METAL_EQ = {
  Li_w: { eq: '2 Li + 2 H₂O → 2 LiOH + H₂↑', name: 'lit z wodą — spokojnie musuje', nameEn: 'lithium with water — fizzes calmly', dH: -222.6 },
  Na_w: { eq: '2 Na + 2 H₂O → 2 NaOH + H₂↑', name: 'sód z wodą — topi się w kulkę i krąży', nameEn: 'sodium with water — melts into a ball and skates', dH: -184 },
  K_w: { eq: '2 K + 2 H₂O → 2 KOH + H₂↑', name: 'potas z wodą — zapala się (fioletowy płomień)', nameEn: 'potassium with water — ignites (lilac flame)', dH: -196.5 },
  Li_e: { eq: '2 Li + 2 C₂H₅OH → 2 C₂H₅OLi + H₂↑', name: 'lit z etanolem (etanolan litu)', nameEn: 'lithium with ethanol (lithium ethoxide)', dH: -150 },
  Na_e: { eq: '2 Na + 2 C₂H₅OH → 2 C₂H₅ONa + H₂↑', name: 'sód z etanolem (etanolan sodu) — wolno', nameEn: 'sodium with ethanol (sodium ethoxide) — slowly', dH: -135 },
  K_e: { eq: '2 K + 2 C₂H₅OH → 2 C₂H₅OK + H₂↑', name: 'potas z etanolem (etanolan potasu)', nameEn: 'potassium with ethanol (potassium ethoxide)', dH: -140 },
  Li_air: { eq: '4 Li + O₂ → 2 Li₂O', name: 'spalanie litu (karminowy płomień)', nameEn: 'lithium burning (crimson flame)', dH: -299 },
  Na_air: { eq: '2 Na + O₂ → Na₂O₂', name: 'spalanie sodu (żółty płomień)', nameEn: 'sodium burning (yellow flame)', dH: -255.5 },
  K_air: { eq: 'K + O₂ → KO₂', name: 'spalanie potasu (fioletowy płomień)', nameEn: 'potassium burning (lilac flame)', dH: -284.9 },
  Li_ash: { eq: 'Li₂O + H₂O → 2 LiOH', name: 'tlenek litu z wodą', nameEn: 'lithium oxide with water', dH: -133 },
  Na_ash: { eq: 'Na₂O₂ + 2 H₂O → 2 NaOH + H₂O₂', name: 'nadtlenek sodu z wodą', nameEn: 'sodium peroxide with water', dH: -49 },
  K_ash: { eq: '2 KO₂ + 2 H₂O → 2 KOH + H₂O₂ + O₂↑', name: 'ponadtlenek potasu z wodą', nameEn: 'potassium superoxide with water', dH: -14.6 },
};

let NID = 1;
export function piece(sym, kg, T = 20) {
  const D = METALS[sym], liq = T > D.mp ? 1 : 0;
  return { id: NID++, sym, m: kg, mi: kg, T, liq, nuc: !D.super || liq === 0, ox: 0, x: 0, y: -1, z: 0, vx: 0, vz: 0, dir: Math.random() * 6.283, rot: Math.random() * 6.283, burn: false, state: 'new', gas: 0, pinned: 0 };
}
export const restorePiece = (o) => { const p = { ...piece(o.sym, o.m, o.T), ...o, id: NID++ }; return p; };
export const volOf = (p) => { const D = METALS[p.sym]; return p.m * (p.liq / D.rhoL + (1 - p.liq) / D.rhoS); };
export const radOf = (p) => Math.cbrt(3 * volOf(p) / (4 * Math.PI));
export const rhoOf = (p) => p.m / volOf(p);

// ciepło do kawałka (J): topnienie w temperaturze topnienia, przechłodzony gal (bez zarodka) nie krzepnie
function heat(p, Q) {
  const D = METALS[p.sym], C = p.m * D.cp, L = p.m * D.Lf;
  if (C <= 0) return;
  if (Q >= 0) {
    if (p.T < D.mp && p.liq < 1) { const need = (D.mp - p.T) * C; if (Q < need) { p.T += Q / C; return; } Q -= need; p.T = D.mp; }
    if (p.T >= D.mp - 1e-9 && p.liq < 1) { const need = (1 - p.liq) * L; if (Q < need) { p.liq += Q / L; return; } Q -= need; p.liq = 1; p.nuc = !D.super; }
    p.T += Q / C; return;
  }
  if (p.liq <= 0) { p.T += Q / C; return; }
  if (p.T > D.mp) { const room = (p.T - D.mp) * C; if (-Q < room) { p.T += Q / C; return; } Q += room; p.T = D.mp; }
  if (D.super && !p.nuc) { p.T += Q / C; return; }
  const have = p.liq * L; if (-Q < have) { p.liq += Q / L; return; } Q += have; p.liq = 0; p.T += Q / C;
}
// zarodkowanie przechłodzonego galu: zestala się część, oddane ciepło topnienia podnosi temperaturę do 29,8 °C
function nucleate(p) { const D = METALS[p.sym]; p.nuc = true; if (p.T < D.mp && p.liq > 0) { const C = p.m * D.cp, L = p.m * D.Lf, dl = Math.min(p.liq, (D.mp - p.T) * C / L); p.liq -= dl; p.T += dl * L / C; } }
// prężność par rtęci (Pa): log₁₀ p = 10,122 − 3190 / T
const psHg = (T) => 10 ** (10.122 - 3190 / (T + 273.15));

// S = { pieces, ash, mix, geo: { rAt(y), d (wysokość lustra nad dnem wnętrza, 0 — sucho), rim (promień otworu) },
//   head: { O2 … } (ułamki gazu nad cieczą), Vh (m³ gazu nad cieczą), open (bez korka), gasVolume(mol, T) }
// zwraca: H2, O2 (mol/s wydzielone), O2used (mol zużyte ze spalania), hg (mol par rtęci), react {klucz: mol/s},
//   boom (kawałek, który wybuchł) i komunikaty
export function stepMetals(S, dt) {
  const out = { H2: 0, O2: 0, O2used: 0, hg: 0, react: {}, boom: null, msg: null };
  const { pieces, mix, geo } = S; if (dt <= 0) return out;
  const rxn = (k, n) => { out.react[k] = (out.react[k] || 0) + n / dt; };
  const sv = mix.solvent(), wet = sv.V > 2e-6 && geo.d > 0.0008, rhoL = sv.rho * 1000, fw = sv.V > 0 ? sv.Vw / sv.V : 0;
  // tlenki ze spalania z wodą: rozpuszczają się w kilka sekund
  if (wet && fw > 0.02) for (const sym in S.ash) {
    const n = S.ash[sym], D = METALS[sym]; if (n <= 1e-9) { delete S.ash[sym]; continue; }
    const d = n * Math.min(1, dt * fw / 3); S.ash[sym] -= d;
    mix.addSpecies({ [D.ion]: d, ...(D.ox.h2o2 ? { H2O2: d * D.ox.h2o2 } : {}) }); mix.heatJ(d * D.ox.hyd); rxn(sym + '_ash', d);
    if (D.ox.o2out) out.O2 += d * D.ox.o2out / dt;
  }
  let O2mol = S.head && S.Vh ? S.head.O2 * S.Vh / S.gasVolume(1, mix.T) : 0;
  const nsub = Math.min(400, Math.max(1, Math.ceil(dt / 0.02))), h = dt / nsub;
  for (const p of pieces) {
    const D = METALS[p.sym];
    if (p.m <= 0) continue;
    if (D.super && p.liq > 0 && !p.nuc && p.T < D.mp && Math.random() < 1e-4 * Math.exp((D.mp - p.T) / 6) * dt) nucleate(p);
    const g0 = p.gas; p.gas = 0;
    for (let i = 0; i < nsub && p.m > 0; i++) {
      const rad = radOf(p), As = 4 * Math.PI * rad * rad, rhoP = rhoOf(p), Tl = mix.T;
      // położenie w pionie: dno, pływanie albo unoszenie przez pęcherzyki
      let sub = 1;
      if (wet) {
        const Vp = volOf(p), Vb = g0 * S.gasVolume(1, Tl) * (p.state === 'float' ? 0.005 : 0.3), rEff = p.m / (Vp + Vb), up = rEff < rhoL;
        const yF = geo.d - rad * (2 * Math.min(1, rhoP / rhoL) - 1), yB = rad, target = up ? Math.max(yB, yF) : yB;
        if (p.y < 0) p.y = Math.max(yB, Math.min(geo.d + rad, target));
        const sp = Math.min(0.12, 1.2 * Math.abs(rhoL - rEff) / rhoL + 0.01) * h;
        p.y += Math.sign(target - p.y) * Math.min(Math.abs(target - p.y), sp);
        p.state = up && p.y >= yF - 2e-4 ? 'float' : p.y <= yB + 2e-4 ? 'sunk' : 'swim';
        if (p.state === 'float') sub = Math.min(1, Math.max(0.05, rhoP / rhoL));
      } else { p.state = 'dry'; p.y = p.liq < 0.5 ? rad : Math.min(rad, D.puddle / 2); }
      // reakcja litowców z cieczą
      if (wet && D.alkali) {
        const film = p.state === 'float' && fw > 0.3 ? 0.5 : 1, Ac = As * sub * film, arr = Math.exp(-20000 / RG * (1 / (Tl + 273.15) - 1 / 293.15));
        const kW = D.kw * fw * fw, kE = D.ke * (1 - fw), k = (kW + kE) * arr * (p.liq > 0.5 ? 2 : 1);
        let dn = Math.min(k * Ac * h, p.m / D.M, sv.nW * 0.4 + sv.nE * 0.4);
        if (dn > 0) {
          const sw = kW / (kW + kE || 1); p.m -= dn * D.M;
          if (sw > 0) mix.removeWater(dn * sw * 0.018015);
          if (sw < 1) mix.removeEtOH(dn * (1 - sw));
          mix.addSpecies({ [D.ion]: dn });
          const P = dn * (sw * D.dHw + (1 - sw) * D.dHe), fp = p.state === 'float' ? 0.15 : 0.08;
          heat(p, fp * P); mix.heatJ((1 - fp) * P);
          out.H2 += dn / 2 / dt; p.gas += dn / 2 / h / nsub;
          if (sw > 0) rxn(p.sym + '_w', dn * sw); if (sw < 1) rxn(p.sym + '_e', dn * (1 - sw));
        }
        // chłodzenie przez ciecz (przez parę i wodór przy dużym wydzielaniu — gorzej); małe kawałki chłodzą się lepiej
        const hh = (p.state === 'float' ? 2500 : 4000) * Math.sqrt(0.003 / Math.max(5e-4, rad)) * (p.pinned > 0.3 ? 0.45 : 1), C = p.m * D.cp;
        const Al = p.state === 'float' ? As * sub : As, q = hh * Al * (p.T - Tl) * h, qq = Math.sign(q) * Math.min(Math.abs(q), Math.abs(p.T - Tl) * C * 0.9);
        heat(p, -qq); mix.heatJ(qq);
        // zapłon par metalu i wodoru nad bardzo gorącym kawałkiem na powierzchni
        if (p.state === 'float' && p.T > D.ignW) p.burn = true; else if (p.burn && (p.T < D.ignW - 150 || p.state !== 'float')) p.burn = false;
        if (p.burn && p.liq > 0.5 && (p.mi || p.m) > D.boom && p.m > 0.3 * (p.mi || p.m)) { out.boom = p; break; }
        p.ox = Math.max(0, p.ox - h * 2);
      } else if (wet) {
        // rtęć i gal w cieczy: tylko wymiana ciepła
        const hh = 600, A = p.liq > 0.5 && p.state === 'sunk' ? Math.PI * Math.min(geo.rAt(rad), Math.sqrt(volOf(p) / (Math.PI * D.puddle))) ** 2 * 2 : As, C = p.m * D.cp, q = hh * A * (p.T - Tl) * h, qq = Math.sign(q) * Math.min(Math.abs(q), Math.abs(p.T - Tl) * C * 0.9);
        heat(p, -qq); mix.heatJ(qq); p.burn = false;
      } else {
        // na sucho: ciepło od szkła (styk z dnem i powietrze w naczyniu)
        const C = p.m * D.cp, A = D.alkali && p.liq < 0.5 ? As * 0.5 : Math.PI * Math.min(geo.rAt(D.puddle), Math.sqrt(volOf(p) / (Math.PI * D.puddle))) ** 2, q = (D.alkali && p.liq < 0.5 ? 200 : 400) * A * (p.T - Tl) * h, qq = Math.sign(q) * Math.min(Math.abs(q), Math.abs(p.T - Tl) * C * 0.9);
        heat(p, -qq); mix.heatJ(qq);
        if (D.alkali) {
          const xO2 = S.head ? S.head.O2 : 0.21;
          if (!p.burn && p.liq > 0.5 && p.T >= D.ignAir && xO2 > 0.08) p.burn = true;
          if (p.burn) {
            if (xO2 < 0.05 || O2mol <= 1e-9) p.burn = false;
            else {
              const dn = Math.min(D.kb * As * 0.6 * xO2 / 0.21 * h, p.m / D.M, O2mol / D.ox.o2);
              p.m -= dn * D.M; S.ash[p.sym] = (S.ash[p.sym] || 0) + dn; O2mol -= dn * D.ox.o2; out.O2used += dn * D.ox.o2; rxn(p.sym + '_air', dn);
              mix.heatJ(dn * D.ox.dH * 0.25);
              p.T += (D.burnT - p.T) * Math.min(1, h / 1.5); if (p.T > D.mp) p.liq = 1;
            }
          } else if (p.T < D.mp + 400) p.ox = Math.min(1, p.ox + h / D.tauOx * (p.liq > 0.5 ? 3 : 1));
        }
        if (p.sym === 'Hg') {
          // parowanie rtęci: dyfuzja par z powierzchni (D/δ ≈ 2,8·10⁻³ m/s); wrzenie powyżej 356,7 °C
          const A2 = Math.PI * Math.min(geo.rAt(D.puddle), Math.sqrt(volOf(p) / (Math.PI * D.puddle))) ** 2, J = 2.8e-3 * psHg(p.T) / (RG * (p.T + 273.15)) * A2 * (S.open ? 1 : 0.02);
          let dn = Math.min(J * h, p.m / D.M); if (p.T > D.bp) { dn += (p.T - D.bp) * p.m * D.cp / D.Lv; p.T = D.bp; }
          dn = Math.min(dn, p.m / D.M); p.m -= dn * D.M; heat(p, -dn * D.Lv * (p.T < D.bp ? 1 : 0)); out.hg += dn;
        }
      }
    }
    if (out.boom) break;
    // ruch po powierzchni: wodór wypychany z jednej strony pcha kawałek; odbicia od ścianki
    const rad = radOf(p), lim = Math.max(0, geo.rAt(Math.max(rad, p.y)) - rad);
    if (p.state === 'float' && p.gas > 0) {
      p.dir += (Math.random() - 0.5) * 8 * Math.min(dt, 0.1); const v = Math.min(0.16, p.gas * 60);
      p.vx += (Math.cos(p.dir) * v - p.vx) * Math.min(1, dt / 0.25); p.vz += (Math.sin(p.dir) * v - p.vz) * Math.min(1, dt / 0.25);
    } else { p.vx *= Math.exp(-dt * 6); p.vz *= Math.exp(-dt * 6); }
    p.x += p.vx * Math.min(dt, 0.1); p.z += p.vz * Math.min(dt, 0.1);
    const r = Math.hypot(p.x, p.z);
    if (r > lim) { const nx = r > 0 ? p.x / r : 1, nz = r > 0 ? p.z / r : 0, vn = p.vx * nx + p.vz * nz; p.x = nx * lim; p.z = nz * lim; if (vn > 0) { p.vx -= 2 * vn * nx; p.vz -= 2 * vn * nz; p.dir = Math.atan2(p.vz, p.vx); } }
    // przyciśnięty do ścianki (wąskie naczynie): krąży słabo i gorzej się chłodzi
    p.pinned += ((lim < rad * 0.6 ? 1 : 0) - p.pinned) * Math.min(1, dt / 0.5);
    p.rot += (Math.hypot(p.vx, p.vz) * 120 + (p.gas > 0 ? 2 : 0)) * Math.min(dt, 0.1);
  }
  if (out.boom) {
    // wybuch: cały metal reaguje naraz, ciecz się rozpryskuje
    const p = out.boom, D = METALS[p.sym], n = p.m / D.M; p.m0 = p.m; p.m = 0;
    mix.addSpecies({ [D.ion]: n }); mix.removeWater(Math.min(n * 0.018015, mix.solvent().Vw * 0.5)); mix.heatJ(n * D.dHw * 0.6); out.H2 += n / 2 / dt; rxn(p.sym + '_w', n);
    const spill = mix.take(mix.V * 0.25); void spill;
  }
  // stopiony metal tego samego pierwiastka na dnie (albo na sucho) zlewa się w jedną kałużę; stały gal w przechłodzonym
  // galu wywołuje krzepnięcie
  for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i].m <= 1e-9) pieces.splice(i, 1);
  for (let i = 0; i < pieces.length; i++) for (let j = pieces.length - 1; j > i; j--) {
    const a = pieces[i], b = pieces[j]; if (a.sym !== b.sym) continue;
    const bottom = (p) => p.state === 'sunk' || p.state === 'dry';
    if (!bottom(a) || !bottom(b)) continue;
    if (METALS[a.sym].super && (a.liq > 0 && !a.nuc && b.liq < 1 || b.liq > 0 && !b.nuc && a.liq < 1)) { nucleate(a); nucleate(b); }
    if (a.liq > 0.5 && b.liq > 0.5 && !METALS[a.sym].alkali || a.liq > 0.5 && b.liq > 0.5 && a.state === 'dry') {
      const D = METALS[a.sym], m = a.m + b.m, Ta = a.T, Tb = b.T; a.T = (Ta * a.m + Tb * b.m) / m; a.liq = (a.liq * a.m + b.liq * b.m) / m; a.ox = Math.min(a.ox, b.ox); a.burn = a.burn || b.burn; a.m = m; a.nuc = a.nuc && b.nuc; pieces.splice(j, 1); void D;
    }
  }
  return out;
}
