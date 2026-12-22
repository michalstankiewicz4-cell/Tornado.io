/* Silnik spalinowy — dane (js/behaviors/engine/data.js; bez Three.js). Jednocylindrowy czterosuw z zaworami w głowicy, wymiary
   wzorowane na Hondzie GX160 T2 (średnica 68 × skok 45 mm). Źródła i założenia: docs/labs/engine.md. SI.
   Układ silnika: z wzdłuż wału (+z — wyjście napędu, −z — koło zamachowe), y wzdłuż cylindra, środek wału w (0, 0). */
export const mm = 1e-3;
export const E = {
  bore: 68 * mm, stroke: 45 * mm, r: 22.5 * mm, rod: 84 * mm, cr: 9.0,
  pinY: 30 * mm,               // sworzeń tłokowy pod denkiem
  deck: 136.5 * mm,            // płaszczyzna głowicy
  clearance: 0.0325 * mm,      // luz tłoka na średnicy (0,015–0,050)
  skirtT: 6 * mm, skirtB: -19 * mm, land: 28 * mm, landGap: 0.1 * mm,   // bok głowicy tłoka (nad pierścieniami): o 0,1 mm na promieniu węższy niż płaszcz
  crownR: 31 * mm, crownT: 7 * mm,
  rings: [1.5 * mm, 1.5 * mm, 2.5 * mm], ringGap: 0.3 * mm,
  crankPin: 30 * mm, pistonPin: 18 * mm, journal: 25 * mm,
  valve: { in: { d: 25 * mm, stem: 5.48 * mm, z: -14.5 * mm, x: -2 * mm, gap: 0.15 * mm }, ex: { d: 24 * mm, stem: 5.44 * mm, z: 14.5 * mm, x: -2 * mm, gap: 0.20 * mm } },
  // krzywki z instrukcji: wznios garbu 0,227 i 0,229 cala, wysokość krzywki 27,7 mm (stąd promień podstawowy 11 mm); lobe — [środek
  // ° wału od GMP suwu pracy, wznios, pół szerokości przy 2,54 mm i przy 1,27 mm]: ssanie 24,5–194° i 6–212° po GMP, wydech 193–23,5° i 210–6,5° przed GMP
  cam: { in: [469, 5.77 * mm, 84.75, 103], ex: [251.75, 5.82 * mm, 84.75, 101.75], base: 10.97 * mm, x: 50 * mm, y: Math.sqrt(66 * 66 - 50 * 50) * mm, ratio: 1.05 },
  gear: { m: 2 * mm, z1: 22, z2: 44 },
  spark: 20, idle: 1400, rated: 3600,
  vThrottle: 17 * mm, vPlenum: 70e-6, vMuffler: 650e-6, aMuffler: 1.5e-4,
};
E.A = Math.PI / 4 * E.bore ** 2; E.Vd = E.A * E.stroke; E.Vc = E.Vd / (E.cr - 1);
// zarys garbu: wokół wierzchołka L = Lm − Aφ² + Bφ⁴ (A i B z dwóch punktów instrukcji), dalej zejście do zera (sześcian) — takie, że przy
// płaskim popychaczu i promieniu 11 mm krzywka jest wypukła; φ — kąt wałka rozrządu
const D = Math.PI / 180, LOBE = {};
for (const k of ['in', 'ex']) {
  const [, Lm, h1, h2] = E.cam[k], p1 = h1 / 2 * D, p2 = h2 / 2 * D, y1 = Lm - 2.54 * mm, y2 = Lm - 1.27 * mm, B = (y1 * p2 * p2 - y2 * p1 * p1) / (p1 * p1 * p2 * p2 * (p2 * p2 - p1 * p1)), A = y1 / (p1 * p1) + B * p1 * p1;
  LOBE[k] = { Lm, A, B, p2, L2: 1.27 * mm, tail: 3 * 1.27 * mm / (2 * A * p2 - 4 * B * p2 ** 3) };
}
export const lobeEnd = (k) => LOBE[k].p2 + LOBE[k].tail;
/** wznios krzywki [m] i pochodna [m/rad] w kącie φ wałka od wierzchołka garbu */
export function lobe(k, phi) {
  const q = LOBE[k], f = Math.abs(phi), s = Math.sign(phi); if (f <= q.p2) return [q.Lm - q.A * f * f + q.B * f ** 4, s * (-2 * q.A * f + 4 * q.B * f ** 3)];
  const u = 1 - (f - q.p2) / q.tail; return u <= 0 ? [0, 0] : [q.L2 * u ** 3, -s * 3 * q.L2 * u * u / q.tail];
}
/** to samo dla kąta cyklu [° wału, 0…720] */
export function camLift(k, deg) { const d = ((deg - E.cam[k][0]) % 720 + 1080) % 720 - 360; return lobe(k, d / 2 * D); }
