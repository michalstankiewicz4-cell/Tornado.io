// Fluorescencja pod lampą UV: co świeci, jak jasno i jakim kolorem — z danych fotofizycznych (współczynnik absorpcji
// przy długości fali lampy, wydajność kwantowa form kwasowo-zasadowych, wygaszanie jonami, rozpuszczalnik).
//   fluoOf(mix, lam) → { aq, top, bot } — dla wody i warstw organicznych: null albo { rgb: [r, g, b] (liniowe, już
//     z jasnością), B (fotony wysłane na fotony padające, część widzialna), parts: [{ k, B }] }
//   UV_LAMPS — lampy: 365 nm (UV-A, latarka) i 254 nm (UV-C, lampa laboratoryjna); glass — przepuszczalność ścianki
//     szkła borokrzemowego 1–2 mm (365 nm ok. 0,9; 254 nm praktycznie zero — UV-C dochodzi tylko przez otwór naczynia)
//   wlRGB(nm) → [r, g, b] — barwa światła o danej długości fali (liniowa, przybliżenie); bandRGB(em) — barwa pasma emisji
//
// Jasność: część światła pochłonięta na drodze L (cm) przez wszystkie fluorofory: 1 − 10^(−A), A = Σ ε·c·L; udział
// fluoroforu ∝ jego A; wysłane = pochłonięte × wydajność kwantowa (Φ) / (1 + Σ K_SV·[Q]) (Sterna–Volmera).
// Fluorofory są w śladowych ilościach — jak wskaźniki: nie wchodzą do bilansu ładunków, formy z pH roztworu.

import { ORG } from './chem.js';

export const UV_LAMPS = {
  365: { name: 'UV-A 365 nm (latarka)', nameEn: 'UV-A 365 nm (torch)', glass: 0.9, col: [0.42, 0.12, 1.0], I: 2.6 },
  // świetlówka rtęciowa z filtrem: przez filtr przechodzi trochę fioletu linii 405 nm — słaba widoczna poświata
  254: { name: 'UV-C 254 nm (lampa laboratoryjna)', nameEn: 'UV-C 254 nm (lab lamp)', glass: 0.0, col: [0.35, 0.3, 1.0], I: 0.25 },
};

// fluorofory w wodzie (klucze gatunków w chem.js); eps: ε (M⁻¹cm⁻¹) przy 365 i 254 nm
export const FLUO = {
  // fluoresceina: pKa 2,08 / 4,31 / 6,43, Φ kation 0,18, obojętna 0,30, anion 0,37, dianion 0,93 (Sjöback, Nygren,
  // Kubista 1995); emisja 515 nm; ε w UV — dianion w zasadowym etanolu (PhotochemCAD 2: 2018 przy 365, 16 316 przy
  // 254 nm), ten sam dla wszystkich form (przybliżenie — w UV pasma form mało się różnią)
  Flu: { em: 515, eps: { 365: 2018, 254: 16316 }, pKa: [2.08, 4.31, 6.43], qy: [0.18, 0.30, 0.37, 0.93] },
  // chinina: świeci dikation (Φ 0,546 w 0,5 M H₂SO₄ — wzorzec wydajności), pKa 4,13 (azot chinoliny) i 8,52;
  // emisja 450–461 nm; ε 3652 przy 365 nm, 14 407 przy 256 nm (najbliżej 254 nm w danych; PhotochemCAD, skala
  // 5700 przy 349 nm); wygaszanie Cl⁻: K_SV 75 M⁻¹ (Pant i in. 1990, składowa długożyciowa 19 ns); I⁻ — szacunek
  // z dyfuzji (k_q ≈ 7·10⁹ M⁻¹s⁻¹ × 19 ns ≈ 136 M⁻¹; jodek gasi najmocniej z halogenków)
  Qn: { em: 452, eps: { 365: 3652, 254: 14407 }, pKa: [4.13, 8.52], qy: [0.546, 0, 0], quench: { 'Cl-': 75, 'I-': 136 } },
  // rodamina B: Φ 0,31 w wodzie, 0,70 w etanolu (pośrednie — liniowo z udziałem etanolu); emisja ok. 576 nm w wodzie,
  // 568 w etanolu; ε 5161 przy 365 nm, 26 003 przy 254 nm (PhotochemCAD, etanol)
  RhB: { em: [576, 568], eps: { 365: 5161, 254: 26003 }, qyW: 0.31, qyE: 0.70 },
  // rozjaśniacz optyczny w płynie do naczyń — pochodna distyrylobifenylu (typu Tinopal CBS-X): E1% 1105–1181 przy
  // 349 nm, M 562,6 → ε ≈ 6,4·10⁴ (pasmo 340–370 nm, przy 365 przyjęte to samo); emisja niebieska 420–470 nm;
  // ε przy 254 nm i Φ — szacunki (brak danych producenta)
  OBA: { em: 440, eps: { 365: 64300, 254: 20000 }, qy: [0.8] },
};

// warstwy organiczne (klucze ORG w chem.js) — mieszaniny, więc „efektywne” wartości (szacunki): a — absorbancja na
// 1 cm czystej cieczy, qy — wydajność, vis — część emisji w świetle widzialnym (przy 254 nm węglowodory
// aromatyczne nafty świecą głównie w UV, ok. 330 nm), em — barwa (nm)
export const FLUO_ORG = {
  C12H26: { em: 425, 365: { a: 0.3, qy: 0.05, vis: 1 }, 254: { a: 50, qy: 0.05, vis: 0.15 } },
  TG: { em: 455, 365: { a: 0.5, qy: 0.02, vis: 1 }, 254: { a: 20, qy: 0.02, vis: 0.5 } },
};

// barwa światła o długości fali nm (przybliżenie Brutona; wynik liniowy, jasność względna oka w krańcach widma)
export function wlRGB(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else if (nm <= 780) r = 1;
  const f = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (780 - nm) / 80 : 1;
  return [r, g, b].map((x) => Math.max(0, x * f) ** 2.2);
}

// barwa pasma emisji: widma fluorescencji są szerokie i wydłużone ku czerwieni (szerokość połówkowa ok. 50–80 nm) —
// pasmo z maksimum em, szerokość 25 nm po stronie krótszych fal i 40 nm po stronie dłuższych, jasność względna 1
const BAND = new Map();
export function bandRGB(em) {
  const key = Math.round(em); if (BAND.has(key)) return BAND.get(key);
  const c = [0, 0, 0]; let w = 0;
  for (let l = em - 60; l <= em + 110; l += 2) { const x = (l - em) / (l < em ? 25 : 40), k = Math.exp(-x * x), q = wlRGB(l); for (let i = 0; i < 3; i++) c[i] += q[i] * k; w += k; }
  const m = Math.max(c[0], c[1], c[2], 1e-9), out = c.map((x) => x / m * Math.min(1, m / w * 1.6));
  BAND.set(key, out); return out;
}
// ułamki form kwasowo-zasadowych (od najbardziej uprotonowanej) przy danym pH
function forms(pKa, pH) {
  const h = 10 ** -pH, w = [1]; for (let k = 0; k < pKa.length; k++) w.push(w[k] * 10 ** -pKa[k] / h);
  const s = w.reduce((a, b) => a + b, 0); return w.map((x) => x / s);
}

// woda (strefy mieszaniny): jasność z sumy fluoroforów
function aqueous(mix, lam, L) {
  const V = mix.V; if (!(V > 1e-7)) return null;
  const phiE = mix.solvent().phiE, parts = {}; let Btot = 0;
  for (const z of mix.zones) {
    if (!(z.V > 1e-9)) continue;
    const list = []; let A = 0;
    for (const k in FLUO) {
      const n = z.n[k]; if (!(n > 0)) continue;
      const F = FLUO[k], c = n / z.V, a = F.eps[lam] * c * L; if (!(a > 0)) continue;
      let qy;
      if (F.pKa) { const f = forms(F.pKa, z.pH); qy = f.reduce((s, x, i) => s + x * F.qy[i], 0); }
      else if (F.qyW != null) qy = F.qyW + (F.qyE - F.qyW) * phiE;
      else qy = F.qy[0];
      if (F.quench) { let q = 1; for (const ion in F.quench) q += F.quench[ion] * (z.n[ion] || 0) / z.V; qy /= q; }
      list.push({ k, a, qy }); A += a;
    }
    if (!list.length) continue;
    const abs = 1 - 10 ** -Math.min(A, 12), w = z.V / V;
    for (const p of list) { const b = abs * (p.a / A) * p.qy * w; parts[p.k] = (parts[p.k] || 0) + b; Btot += b; }
  }
  if (!(Btot > 1e-5)) return null;
  const rgb = [0, 0, 0];
  for (const k in parts) { const F = FLUO[k], em = Array.isArray(F.em) ? F.em[0] + (F.em[1] - F.em[0]) * phiE : F.em, c = bandRGB(em); for (let i = 0; i < 3; i++) rgb[i] += c[i] * parts[k]; }
  return { rgb, B: Btot, parts: Object.entries(parts).map(([k, B]) => ({ k, B })) };
}

function organic(b, lam, L) {
  if (!b || !(b.V > 1e-9)) return null;
  const parts = [], rgb = [0, 0, 0]; let Btot = 0;
  for (const k in b.n) {
    const F = FLUO_ORG[k]; if (!F || !(b.n[k] > 0)) continue;
    const P = F[lam], phi = Math.min(1, b.n[k] / ORG[k].molL / b.V), B = (1 - 10 ** -Math.min(12, P.a * phi * L)) * P.qy * P.vis;
    const c = bandRGB(F.em); for (let i = 0; i < 3; i++) rgb[i] += c[i] * B; parts.push({ k, B }); Btot += B;
  }
  return Btot > 1e-5 ? { rgb, B: Btot, parts } : null;
}

export function fluoOf(mix, lam) {
  const L = mix.path || 5, Ly = mix.layers();
  return { aq: aqueous(mix, lam, L), top: organic(Ly.top, lam, L), bot: organic(Ly.bot, lam, L) };
}
