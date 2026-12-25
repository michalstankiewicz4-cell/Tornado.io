// MatKit — kora drzew: generatory warstw kory jako dane (barwa RGBA i wysokość), bez DOM i bez Three.js. Jedno miejsce
// kory dla obu kitów roślin: GrowKit (laboratorium biologiczne — dąb, lagerstremia, brzoza: warstwa młoda, stara i gruba
// u nasady; mapę normalnych liczy kit z wysokości) i PlantKit (laboratorium roślin — kora gatunku z cech BARK_DRAW:
// bruzdy, płyty, łuski, pierścienie, smugi, żebra, romby, przetchlinki), a w MatKit rodzaj „bark” (laboratorium
// materiałów). Przeniesione z kitów bez zmian w liczeniu (właściciel, 2026-12-21: „kora jako powierzchnia, jak metal”) —
// ten sam wynik co do piksela; wspólna kora z parametrami — następny krok.
//   barkLayers('oak' | 'crape' | 'birch') → { old, young, rough? }: { W, H, rgba: Uint8ClampedArray, height: Float32Array, ns }
//     (ns — siła mapy normalnych z wysokości, jak dotąd w kicie); wyniki zapamiętane
//   plantBark(kind) → { W, H, rgba } — kora gatunku PlantKit (BARK_DRAW[kind]); bez wysokości (PlantKit rysuje samą barwą)
//   BARK_DRAW, BARK_STYLES — cechy kory gatunków PlantKit, lista stylów dla laboratorium materiałów
import { lcg } from '../../core/rng.js';

const px = (W, H) => ({ data: new Uint8ClampedArray((W || 0) * (H ?? W) * 4) });   // jak ImageData: data Uint8ClampedArray
// szum wartości powtarzalny na torusie o okresie P komórek (GrowKit). Kafel kory składa się bez szwu tylko wtedy, gdy
// okres szumu równa się liczbie komórek na kafel — szum rozciągnięty (np. u · 6, v · 3) podaje krótszy okres osi:
// PX, PY ≤ P, liczby całkowite (właściciel, 2026-12-22: kora ucięta poziomą linią co powtórzenie tekstury)
function tileNoise(P, seed) {
  const r = lcg(seed), g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y, PX = P, PY = P) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = (i, j) => g[(((j % PY) + PY) % PY) * P + (((i % PX) + PX) % PX)];
    return (a(xi, yi) * (1 - sx) + a(xi + 1, yi) * sx) * (1 - sy) + (a(xi, yi + 1) * (1 - sx) + a(xi + 1, yi + 1) * sx) * sy;
  };
}
const layer = (d, W, H, height, ns) => ({ W, H, rgba: d.data, height, ns });

function oakBarkLayers() {
  // stara kora
  const W = 1024, H = 1024, h = new Float32Array(W * H), d = px(W, H);
  const n1 = tileNoise(16, 11), n2 = tileNoise(64, 12), n3 = tileNoise(8, 13), nl = tileNoise(12, 14), nc = tileNoise(32, 15);
  const RIDGES = 5;   // listew na szerokość kafla
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const warp = (n3(u * 8, v * 8) - 0.5) * 0.9 + (n1(u * 16, v * 16) - 0.5) * 0.25;
    const xr = u * RIDGES + warp, c0 = Math.floor(xr), fr = xr - c0, col = ((c0 % RIDGES) + RIDGES) % RIDGES;   // ta sama listwa po obu stronach kafla
    let tri = 1 - Math.abs(fr - 0.5) * 2;                                  // 0 w bruździe, 1 na grzbiecie
    tri = Math.min(1, Math.max(0, (tri - 0.18) / 0.5)); tri = tri * tri * (3 - 2 * tri);
    // poprzeczne pęknięcia listew (płyty) — inne w każdej listwie
    const cr = ((v * 7 + ((col * 0.618) % 1) + (n1(col * 3.1, v * 16) - 0.5) * 0.25) % 1 + 1) % 1;
    const crack = Math.exp(-Math.pow((cr - 0.5) / 0.035, 2)) * (0.5 + 0.5 * n3(col * 2, v * 8));
    let hh = tri * (1 - crack * 0.8) + (n2(u * 64, v * 64) - 0.5) * 0.12 + (n1(u * 16, v * 32) - 0.5) * 0.15;
    h[y * W + x] = hh;
    // barwa: dno bruzd ciemnobrązowe, grzbiety szare, porosty szarozielone na grzbietach
    const lich = Math.max(0, nl(u * 12, v * 12) - 0.55) * 2.2 * tri, k = Math.max(0, Math.min(1, hh));
    let R = 52 + 118 * k, G = 45 + 108 * k, B = 37 + 92 * k;
    R += (n2(u * 64, v * 64) - 0.5) * 14; G += (n2(u * 64 + 7, v * 64) - 0.5) * 12;
    R = R * (1 - lich) + 160 * lich; G = G * (1 - lich) + 166 * lich; B = B * (1 - lich) + 128 * lich;
    const warm = (nc(u * 32, v * 32) - 0.5) * 0.18; R *= 1 + warm; B *= 1 - warm;
    const o = (y * W + x) * 4; d.data[o] = R; d.data[o + 1] = G; d.data[o + 2] = B; d.data[o + 3] = 255;
  }
  const old = layer(d, W, H, h, 6);
  // młoda kora: gładka, oliwkowoszara, podłużne smugi i jasne poprzeczne przetchlinki
  const w = 512, hy = new Float32Array(w * w), d2 = px(w, w);
  const m1 = tileNoise(32, 21), m2 = tileNoise(8, 22), m3 = tileNoise(64, 23);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w;
    const streak = m1(u * 32, v * 4, 32, 4) - 0.5, len = m3(u * 64, v * 16, 64, 16);
    const lent = len > 0.8 ? (len - 0.8) * 5 : 0;
    const hh = streak * 0.15 + lent * 0.6 + (m2(u * 8, v * 8) - 0.5) * 0.1;
    hy[y * w + x] = hh;
    let R = 124 + streak * 26 + (m2(u * 8, v * 8) - 0.5) * 18, G = 120 + streak * 24, B = 100 + streak * 18;
    R += lent * 70; G += lent * 50; B += lent * 30;
    const o = (y * w + x) * 4; d2.data[o] = R; d2.data[o + 1] = G; d2.data[o + 2] = B; d2.data[o + 3] = 255;
  }
  const young = layer(d2, w, w, hy, 3);
  return { old, young };
}

function crapeBarkLayers() {
  const W = 1024, h = new Float32Array(W * W), d = px(W, W);
  const n1 = tileNoise(6, 31), n2 = tileNoise(12, 32), n3 = tileNoise(48, 33), n4 = tileNoise(4, 34);
  const COLS = [[226, 212, 186], [182, 112, 66], [150, 146, 134], [128, 136, 112], [204, 150, 104]];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    // płaty wydłużone wzdłuż pnia: szum rozciągnięty w pionie, progi dzielą korę na plamy
    const a = n1(u * 6, v * 3 + (n4(u * 4, v * 4) - 0.5) * 0.8, 6, 3), b = n2(u * 12, v * 6, 12, 6);
    const layer = Math.min(4, Math.floor((a * 0.75 + b * 0.25) * 6.2 - 0.6));
    const k = Math.max(0, layer), col = COLS[k], edge = Math.abs(((a * 0.75 + b * 0.25) * 6.2 - 0.6) - Math.round((a * 0.75 + b * 0.25) * 6.2 - 0.6));
    const fine = (n3(u * 48, v * 24, 48, 24) - 0.5);
    h[y * W + x] = k * 0.06 + fine * 0.05 - Math.exp(-edge * 40) * 0.04;
    const shade = 1 + fine * 0.12 - Math.exp(-edge * 30) * 0.18;
    const o = (y * W + x) * 4; d.data[o] = col[0] * shade; d.data[o + 1] = col[1] * shade; d.data[o + 2] = col[2] * shade; d.data[o + 3] = 255;
  }
  const old = layer(d, W, W, h, 3);
  const w = 256, hy = new Float32Array(w * w), d2 = px(w, w), m1 = tileNoise(16, 41), m2 = tileNoise(64, 42);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w, st = m1(u * 16, v * 4, 16, 4) - 0.5, fine = m2(u * 64, v * 64) - 0.5;
    hy[y * w + x] = st * 0.1 + fine * 0.05;
    const o = (y * w + x) * 4; d2.data[o] = 136 + st * 30 + fine * 14; d2.data[o + 1] = 84 + st * 18; d2.data[o + 2] = 62 + st * 12; d2.data[o + 3] = 255;
  }
  const young = layer(d2, w, w, hy, 2);
  return { old, young };
}

function birchBarkLayers() {
  const W = 1024, h = new Float32Array(W * W), d = px(W, W);
  const n1 = tileNoise(8, 51), n2 = tileNoise(32, 52), n3 = tileNoise(64, 53), nl = tileNoise(16, 54);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    // przetchlinki: krótkie poziome kreski (wzdłuż obwodu = u), gęste rzędy
    const row = (v * 26 + (n1(u * 8, v * 8) - 0.5) * 0.6) % 1, lenX = nl(u * 16, Math.floor(v * 26) * 3.7);
    const lent = Math.exp(-Math.pow((row - 0.5) / 0.05, 2)) * (lenX > 0.62 ? 1 : 0);
    const peel = n2(u * 32, v * 8, 32, 8), patch = n1(u * 8, v * 2, 8, 2), crack = Math.max(0, n3(u * 64, v * 16, 64, 16) - 0.8) * 4;
    let R = 232, G = 230, B = 222;
    R -= (1 - peel) * 18; G -= (1 - peel) * 16; B -= (1 - peel) * 10;
    if (patch < 0.3) { R -= 30; G -= 28; B -= 22; }                     // starsza, szarawa kora
    if (peel > 0.82) { R = 214; G = 168; B = 136; }                       // płat odchodzi — pod spodem różowobrązowo
    const k = Math.min(1, lent * 1.2 + crack * 0.5); R = R * (1 - k) + 30 * k; G = G * (1 - k) + 28 * k; B = B * (1 - k) + 26 * k;
    h[y * W + x] = -lent * 0.5 - crack * 0.4 + peel * 0.08;
    const o = (y * W + x) * 4; d.data[o] = R; d.data[o + 1] = G; d.data[o + 2] = B; d.data[o + 3] = 255;
  }
  const old = layer(d, W, W, h, 4);
  const w = 256, hy = new Float32Array(w * w), d2 = px(w, w), m1 = tileNoise(16, 61), m2 = tileNoise(64, 62);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w, wart = m2(u * 64, v * 64) > 0.78 ? 1 : 0, st = m1(u * 16, v * 4, 16, 4) - 0.5;
    hy[y * w + x] = wart * 0.4 + st * 0.05;
    const o = (y * w + x) * 4; d2.data[o] = 118 + st * 20 + wart * 60; d2.data[o + 1] = 70 + st * 12 + wart * 50; d2.data[o + 2] = 52 + st * 8 + wart * 40; d2.data[o + 3] = 255;
  }
  const young = layer(d2, w, w, hy, 3);
  // gruba kora u nasady: czarne, głęboko spękane płyty, między nimi pasma białej
  const W3 = 512, h3 = new Float32Array(W3 * W3), d3 = px(W3, W3), q1 = tileNoise(6, 71), q2 = tileNoise(24, 72);
  for (let y = 0; y < W3; y++) for (let x = 0; x < W3; x++) {
    const u = x / W3, v = y / W3, xr = u * 6 + (q1(u * 6, v * 3, 6, 3) - 0.5) * 1.2, fr = xr - Math.floor(xr), ridge = 1 - Math.abs(fr - 0.5) * 2;
    const white = q2(u * 24, v * 6, 24, 6) > 0.72 ? 1 : 0, k = Math.min(1, Math.max(0, (ridge - 0.2) / 0.6));
    h3[y * W3 + x] = k * 0.6 + (q2(u * 24, v * 24) - 0.5) * 0.1;
    let R = 34 + 40 * k, G = 32 + 36 * k, B = 30 + 32 * k; if (white && k > 0.5) { R = 196; G = 194; B = 186; }
    const o = (y * W3 + x) * 4; d3.data[o] = R; d3.data[o + 1] = G; d3.data[o + 2] = B; d3.data[o + 3] = 255;
  }
  const rough = layer(d3, W3, W3, h3, 6);
  return { old, young, rough };
}

const LAYERS = { oak: oakBarkLayers, crape: crapeBarkLayers, birch: birchBarkLayers }, _layers = {};
// jedna kora z parametrami (barkMaps + BARK_PRESETS) — do porównania na żywo: adres strony z ?bark=new; bez niego dawne
// generatory, dopóki właściciel nie zdecyduje (2026-12-21)
const _q = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search).get('bark') : null;
export const BARK_UNIFIED = _q === 'new';
export function barkLayers(style) {
  if (!Object.hasOwn(LAYERS, style)) throw new Error(`barkLayers: style — one of ${Object.keys(LAYERS).join(', ')}`);
  if (_layers[style]) return _layers[style];
  if (!BARK_UNIFIED) return (_layers[style] = LAYERS[style]());
  const out = {}; for (const l of ['old', 'young', 'rough']) if (Object.hasOwn(BARK_PRESETS, style + '.' + l)) out[l] = barkMaps(BARK_PRESETS[style + '.' + l]);
  return (_layers[style] = out);
}

/* ---------------- kora gatunków PlantKit ---------------- */
export const BARK_DRAW = {
  spruce: { base: [52, 30, 22], plates: true, contrast: 0.45 },
  pine: { base: [70, 52, 40], furrows: true, contrast: 0.55 },
  birch: { base: [222, 220, 210], lenticels: true, contrast: 0.12 },
  oak: { base: [72, 66, 58], furrows: true, contrast: 0.7 },
  palm: { base: [104, 84, 60], diamonds: true, contrast: 0.5 },
  acacia: { base: [70, 58, 48], furrows: true, contrast: 0.45 },
  juniper: { base: [92, 58, 40], shreds: true, contrast: 0.5 },
  hazel: { base: [112, 92, 72], lenticels: true, contrast: 0.2 },
  hawthorn: { base: [96, 88, 78], furrows: true, contrast: 0.45 },
  blackthorn: { base: [44, 36, 34], plates: true, contrast: 0.4 },
  mugo: { base: [78, 72, 66], plates: true, contrast: 0.5 },
  creosote: { base: [112, 106, 96], furrows: true, contrast: 0.3 },
  thornbush: { base: [118, 110, 98], shreds: true, contrast: 0.35 },
  saguaro: { base: [70, 100, 58], ribs: 16, contrast: 0.35 },
  opuntia: { base: [74, 108, 56], contrast: 0.2 },
  larch: { base: [96, 56, 40], furrows: true, plates: true, contrast: 0.55 },
  dwarfbirch: { base: [92, 50, 40], lenticels: true, contrast: 0.25 },
  baobab: { base: [148, 132, 120], furrows: true, contrast: 0.22 },
  coconut: { base: [128, 120, 106], rings: true, contrast: 0.3 },
  banana: { base: [104, 112, 58], streaks: true, contrast: 0.35 },
  treefern: { base: [62, 44, 32], shreds: true, diamonds: true, contrast: 0.5 },
  kapok: { base: [112, 110, 100], furrows: true, contrast: 0.2 },
};

const _plant = {};
export function plantBark(kind) {
  if (BARK_UNIFIED && Object.hasOwn(BARK_PRESETS, 'plant.' + kind)) return _plant[kind] || (_plant[kind] = barkMaps(BARK_PRESETS['plant.' + kind]));
  kind = kind || 'juniper';   // plants without woody stems (ferns, dwarf shrubs, grass): their few stems take juniper bark
  if (_plant[kind]) return _plant[kind];
  const W = 256, H = 512, d = px(W, H), r = lcg(kind.length * 131 + 7), B = BARK_DRAW[kind];
  const N = 64, n1 = Array.from({ length: N * N }, () => r());
  const vn = (x, y, s) => { x = x / s; y = y / s; const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = (i, j) => n1[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (a(xi, yi) * (1 - sx) + a(xi + 1, yi) * sx) * (1 - sy) + (a(xi, yi + 1) * (1 - sx) + a(xi + 1, yi + 1) * sx) * sy; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0.5 + (vn(x, y, 16) - 0.5) * 0.5 + (vn(x, y, 5) - 0.5) * 0.3;
    if (B.furrows) { const f = Math.abs(Math.sin((x + vn(x, y, 40) * 60) / W * Math.PI * 7)); v *= 0.45 + 0.75 * Math.pow(f, 0.6); }
    if (B.plates) { const f = vn(x * 1.4, y * 0.8, 9); v *= 0.6 + 0.6 * f; }
    if (B.shreds) { const f = Math.abs(Math.sin((x + vn(x, y, 60) * 40) / W * Math.PI * 14)); v *= 0.6 + 0.5 * f; }
    if (B.rings) { const f = (y % 26) / 26; v *= 0.72 + 0.35 * Math.min(1, Math.abs(f - 0.5) * 4); }   // coconut: leaf scars ringing the trunk
    if (B.streaks) { const f = vn(x * 3, y * 0.15, 8); v *= 0.6 + 0.6 * f; if (vn(x, y, 30) > 0.68) v *= 0.55; }   // banana: lengthwise streaks, brown blotches
    if (B.ribs) { const f = Math.cos(x / W * Math.PI * 2 * B.ribs); v *= 0.62 + 0.38 * (0.5 + 0.5 * f); if (f > 0.85 && (y % 22) < 3) v = 1.6; }   // ribs, the areoles on their crests
    if (B.diamonds) { const u = ((x / W * 6 + y / H * 4) % 1 + 1) % 1, w = ((x / W * 6 - y / H * 4) % 1 + 1) % 1; v *= 0.45 + 0.9 * Math.min(1, Math.min(u, 1 - u, w, 1 - w) * 5); }
    let [R, G, Bc] = B.base, k = 1 + (v - 0.5) * 2 * B.contrast;
    if (B.lenticels && kind === 'birch') {                              // birch: black horizontal lenticels and dark patches
      const l = vn(x * 0.25, y * 3, 6), p = vn(x, y, 50);
      if (l > 0.72) k *= 0.25; if (p > 0.7) k *= 0.35 + (1 - p) * 1.5;
    } else if (B.lenticels) { if (vn(x * 0.3, y * 2.5, 5) > 0.78) k *= 1.5; }   // hazel: pale lenticels on smooth bark
    const i = (y * W + x) * 4; d.data[i] = Math.min(255, R * k); d.data[i + 1] = Math.min(255, G * k); d.data[i + 2] = Math.min(255, Bc * k); d.data[i + 3] = 255;
  }
  return (_plant[kind] = { W, H, rgba: d.data });
}

// style kory dla rodzaju „bark” MatKit: warstwy GrowKit i kora gatunków PlantKit
export const BARK_STYLES = [
  ...['oak', 'crape', 'birch'].flatMap((s) => ['old', 'young', ...(s === 'birch' ? ['rough'] : [])].map((l) => s + '.' + l)),
  ...Object.keys(BARK_DRAW).map((k) => 'plant.' + k),
];
// mapy stylu: { W, H, rgba, height } (kora PlantKit — wysokość z jasności, bo kit rysuje samą barwą)
export function barkStyle(style) {
  const [a, b] = String(style).split('.');
  if (a === 'plant') {
    if (!Object.hasOwn(BARK_DRAW, b)) throw new Error('barkStyle: unknown plant bark ' + b);
    const p = plantBark(b); if (p.height) return p;
    const h = new Float32Array(p.W * p.H);
    for (let i = 0; i < h.length; i++) h[i] = (p.rgba[i * 4] * 0.3 + p.rgba[i * 4 + 1] * 0.59 + p.rgba[i * 4 + 2] * 0.11) / 255;
    return { W: p.W, H: p.H, rgba: p.rgba, height: h };
  }
  const L = barkLayers(a);
  if (!Object.hasOwn(L, b)) throw new Error('barkStyle: unknown layer ' + style);
  return L[b];
}

/* ---------------- jedna kora z parametrami ---------------- */
// barkMaps(p) → { W, H, rgba, height, ns } — kora z cech (wszystkie wzory powtarzalne na torusie, z ziarnem):
//   base, deep        barwa powierzchni i dna bruzd [0–255]; contrast — zmienność jasności
//   furrows           listwy na szerokość kafla (0 — gładka); warp — krętość listew; sharp — wąskie bruzdy (0–1);
//   depth             głębokość bruzd; plates — poprzeczne pęknięcia listew na długość kafla (płyty)
//   streaks           podłużne smugi (0–1); fine — drobna chropowatość
//   peel              łuszczenie płatami (0–1); peelColors — barwy kolejnych warstw spod spodu; peelScale — wielkość płatów
//   lenticels         przetchlinki: gęstość (0–1); lentRows — rzędy na długość; lentDark — ciemne (1) albo jasne (0);
//                     lentWidth — grubość kreski (ułamek rzędu)
//   lichen            porosty na grzbietach (0–1)
//   warts             wypukłe plamki (przetchlinki młodej kory, brodawki): gęstość (0–1); wartAspect — wydłużenie wzdłuż pnia
//                     (1 — okrągłe), wartColor — ich barwa
//   spots, spotColor  płaty odchodzącej kory z barwą spodu (0–1); patches — ciemniejsze plamy starszej kory (0–1)
//   bands             pasma drugiej barwy (band) na grzbietach — biała kora między czarnymi płytami brzozy (0–1)
//   rings, ribs       pierścienie (blizny liści palm) i żebra (kaktusy) — liczba na kafel; diamonds — romby (nasady liści);
//                     areoles — rzędy areoli z cierniami na grzbietach żeber (na długość kafla)
//   scales            łuski (komórki Woronoja: świerk, kosodrzewina, tarnina) — ile łusek na szerokość kafla
//   ns                siła mapy normalnych; W, H — rozmiar; seed
export const BARK_DEFAULTS = {
  W: 512, H: 512, seed: 1, base: [120, 112, 98], deep: [50, 44, 36], contrast: 0.15,
  furrows: 0, warp: 0.9, sharp: 0.5, depth: 1, plates: 0, streaks: 0, fine: 0.12,
  peel: 0, peelColors: null, peelScale: 6, lenticels: 0, lentRows: 26, lentDark: 1, lentWidth: 0.05,
  lichen: 0, warts: 0, wartAspect: 1, wartColor: [200, 170, 130], spots: 0, spotColor: [214, 168, 136], patches: 0, bands: 0, band: [196, 194, 186], rings: 0, ribs: 0, areoles: 0, diamonds: 0, scales: 0, ns: 4,
};
export function barkMaps(p0 = {}) {
  const p = { ...BARK_DEFAULTS, ...p0 }, W = p.W, H = p.H, S = p.seed * 1000;
  const rgba = new Uint8ClampedArray(W * H * 4), height = new Float32Array(W * H);
  const n1 = tileNoise(16, S + 11), n2 = tileNoise(64, S + 12), n3 = tileNoise(8, S + 13), nl = tileNoise(12, S + 14), nc = tileNoise(32, S + 15);
  const m1 = tileNoise(32, S + 21), ps = Math.max(2, 2 * Math.round(p.peelScale / 2)), pa = tileNoise(ps, S + 31), pb = tileNoise(2 * ps, S + 32), pw = tileNoise(4, S + 34), lx = tileNoise(16, S + 54);
  const cells = p.scales > 0 ? tileCells(Math.round(p.scales), Math.round(p.scales * 2 * H / W), S + 77) : null;
  const PC = p.peelColors || [p.base, p.deep], w1 = tileNoise(64, S + 23), w2 = tileNoise(32, S + 52), nb = tileNoise(24, S + 16);
  const F = Math.round(p.furrows), wy = Math.max(1, Math.round(64 * p.wartAspect));   // całkowite: kafel bez szwu
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, fine = n2(u * 64, v * 64) - 0.5;
    let k = 1, hh = fine * p.fine;                                     // jasność i wysokość powierzchni
    let col = p.base;
    // bruzdy i listwy (płyty z poprzecznych pęknięć)
    if (F > 0) {
      const warp = (n3(u * 8, v * 8) - 0.5) * p.warp + (n1(u * 16, v * 16) - 0.5) * 0.25 * p.warp;
      const xr = u * F + warp, c0 = Math.floor(xr), fr = xr - c0, c = ((c0 % F) + F) % F;
      let tri = 1 - Math.abs(fr - 0.5) * 2; const lo = 0.36 * p.sharp;
      tri = Math.min(1, Math.max(0, (tri - lo) / Math.max(0.05, 1 - 2 * lo))); tri = tri * tri * (3 - 2 * tri);
      let crack = 0;
      if (p.plates > 0) { const cr = ((v * p.plates + ((c * 0.618) % 1) + (n1(c * 3.1, v * 16) - 0.5) * 0.25) % 1 + 1) % 1; crack = Math.exp(-Math.pow((cr - 0.5) / 0.035, 2)) * (0.5 + 0.5 * n3(c * 2, v * 8)); }
      const ridge = tri * (1 - crack * 0.8);
      hh += (ridge - 0.5) * p.depth;
      col = mixC(p.deep, p.base, ridge);
      if (p.lichen > 0) { const li = Math.max(0, nl(u * 12, v * 12) - 0.55) * 2.2 * ridge * p.lichen; col = mixC(col, [160, 166, 128], Math.min(1, li)); }
      if (p.bands > 0 && ridge > 0.5 && nb(u * 24, v * 6, 24, 6) > 1 - 0.28 * p.bands) col = p.band;
    }
    // łuski: krawędzie komórek to szczeliny, środki wypukłe
    if (cells) { const e = cells(u, v), sc = Math.min(1, e / 0.12), dome = Math.min(1, e / 0.5); hh += (sc * 0.6 + dome * 0.4 - 0.5) * p.depth * 0.6; col = mixC(p.deep, col, 0.35 + 0.65 * sc); }
    // podłużne smugi
    if (p.streaks > 0) { const st = m1(u * 32, v * 4, 32, 4) - 0.5; k *= 1 + st * 0.4 * p.streaks; hh += st * 0.15 * p.streaks; }
    // łuszczenie płatami: progi szumu rozciągniętego wzdłuż pnia dzielą korę na warstwy
    if (p.peel > 0) {
      const a = pa(u * ps, v * ps / 2 + (pw(u * 4, v * 4) - 0.5) * 0.8, ps, ps / 2), b = pb(u * ps * 2, v * ps, 2 * ps, ps);
      const t = (a * 0.75 + b * 0.25) * (PC.length + 1.2) - 0.6, L = Math.max(0, Math.min(PC.length - 1, Math.floor(t))), edge = Math.abs(t - Math.round(t));
      col = mixC(col, PC[L], p.peel); hh += (L * 0.06 - Math.exp(-edge * 40) * 0.04) * p.peel; k *= 1 - Math.exp(-edge * 30) * 0.18 * p.peel;
    }
    // płaty odchodzącej kory i ciemniejsze plamy starszej
    if (p.patches > 0 && n1(u * 8, v * 2, 8, 2) < 0.3 * p.patches) { k *= 0.87; }
    if (p.spots > 0) { const pe = w2(u * 32, v * 8, 32, 8); if (pe > 1 - 0.18 * p.spots) { col = p.spotColor; hh += 0.08; } else k *= 1 - (1 - pe) * 0.08; }
    // wypukłe plamki: przetchlinki młodej kory, brodawki
    if (p.warts > 0) { const wv = w1(u * 64, v * wy, 64, Math.min(64, wy)); if (wv > 1 - 0.2 * p.warts) { const t = Math.min(1, (wv - (1 - 0.2 * p.warts)) * 5 + 0.4); col = mixC(col, p.wartColor, t); hh += 0.5 * t; } }
    // przetchlinki: krótkie poziome kreski w rzędach
    if (p.lenticels > 0) {
      const row = (v * p.lentRows + (n1(u * 8, v * 8, 8, 8) - 0.5) * 0.6) % 1, lenX = lx(u * 16, Math.floor(v * p.lentRows) * 3.7);
      const lent = Math.exp(-Math.pow((row - 0.5) / p.lentWidth, 2)) * (lenX > 1 - 0.38 * p.lenticels ? 1 : 0);
      if (lent > 0) { col = p.lentDark ? mixC(col, [30, 28, 26], Math.min(1, lent * 1.2)) : mixC(col, [Math.min(255, col[0] * 1.5), Math.min(255, col[1] * 1.45), Math.min(255, col[2] * 1.4)], lent); hh += (p.lentDark ? -0.5 : 0.6) * lent; }
    }
    if (p.rings > 0) { const f = (v * p.rings) % 1; k *= 0.72 + 0.35 * Math.min(1, Math.abs(f - 0.5) * 4); hh -= Math.max(0, 0.25 - Math.abs(f - 0.5)) * 0.8; }
    if (p.ribs > 0) { const f = Math.cos(u * Math.PI * 2 * p.ribs); k *= 0.62 + 0.38 * (0.5 + 0.5 * f); hh += f * 0.25; if (p.areoles > 0 && f > 0.85 && (v * p.areoles) % 1 < 0.14) { col = [235, 228, 200]; k = 1; hh += 0.2; } }
    if (p.diamonds > 0) { const a = ((u * 6 + v * 4) % 1 + 1) % 1, b = ((u * 6 - v * 4) % 1 + 1) % 1, dm = Math.min(1, Math.min(a, 1 - a, b, 1 - b) * 5); k *= 0.45 + 0.9 * dm * p.diamonds + (1 - p.diamonds) * 0.55; hh += (dm - 0.5) * 0.3 * p.diamonds; }
    // zmienność jasności i ciepła
    k *= 1 + ((n1(u * 16, v * 16) - 0.5) * 0.5 + (nc(u * 32, v * 32) - 0.5) * 0.3) * 2 * p.contrast + fine * 0.1;
    const i = y * W + x, o = i * 4;
    rgba[o] = col[0] * k; rgba[o + 1] = col[1] * k; rgba[o + 2] = col[2] * k; rgba[o + 3] = 255;
    height[i] = hh;
  }
  return { W, H, rgba, height, ns: p.ns };
}
// komórki Woronoja na torusie: NX × NY komórek; zwraca odległość od krawędzi (w komórkach)
function tileCells(NX, NY, seed) {
  const r = lcg(seed), pts = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) pts.push([(i + r()) / NX, (j + r()) / NY]);
  return (u, v) => {
    const ci = Math.floor(u * NX), cj = Math.floor(v * NY); let d1 = 9, d2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = ((ci + di) % NX + NX) % NX, jj = ((cj + dj) % NY + NY) % NY, q = pts[jj * NX + ii];
      const dx = (q[0] + ((ci + di) - ii) / NX - u) * NX, dy = (q[1] + ((cj + dj) - jj) / NY - v) * NY, d = Math.hypot(dx, dy);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return d2 - d1;
  };
}
function mixC(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// gotowe kory: warstwy GrowKit (dąb, lagerstremia, brzoza) i kora gatunków PlantKit — parametry barkMaps dobrane tak,
// żeby wyglądały jak dotychczasowe generatory (porównanie kafelków i drzew, 2026-12-21)
export const BARK_PRESETS = {
  'oak.old': { W: 1024, H: 1024, base: [170, 153, 129], deep: [52, 45, 37], furrows: 5, warp: 0.9, sharp: 0.5, depth: 1, plates: 7, lichen: 1, contrast: 0.12, fine: 0.12, ns: 6 },
  'oak.young': { W: 512, H: 512, base: [124, 120, 100], streaks: 1, warts: 1, wartAspect: 0.25, wartColor: [194, 170, 130], contrast: 0.08, fine: 0.1, ns: 3 },
  'crape.old': { W: 1024, H: 1024, base: [226, 212, 186], peel: 1, peelScale: 6, peelColors: [[226, 212, 186], [182, 112, 66], [150, 146, 134], [128, 136, 112], [204, 150, 104]], contrast: 0.06, fine: 0.05, ns: 3 },
  'crape.young': { W: 256, H: 256, base: [136, 84, 62], streaks: 1, contrast: 0.08, fine: 0.05, ns: 2 },
  'birch.old': { W: 1024, H: 1024, base: [228, 226, 218], lenticels: 1, lentRows: 26, lentDark: 1, spots: 1, spotColor: [214, 168, 136], patches: 1, contrast: 0.03, fine: 0.02, ns: 4 },
  'birch.young': { W: 256, H: 256, base: [118, 70, 52], streaks: 0.6, warts: 1.1, wartAspect: 1, wartColor: [178, 120, 92], contrast: 0.06, fine: 0.05, ns: 3 },
  'birch.rough': { W: 512, H: 512, base: [74, 68, 62], deep: [34, 32, 30], furrows: 6, warp: 1.2, sharp: 0.35, depth: 1.2, bands: 1, band: [196, 194, 186], contrast: 0.08, fine: 0.1, ns: 6 },
};
const PK = {  // cechy dawnej kory PlantKit
  spruce: { base: [52, 30, 22], plates: true, contrast: 0.45 }, pine: { base: [70, 52, 40], furrows: true, contrast: 0.55 },
  birch: { base: [222, 220, 210], lenticels: true, contrast: 0.12 }, oak: { base: [72, 66, 58], furrows: true, contrast: 0.7 },
  palm: { base: [104, 84, 60], diamonds: true, contrast: 0.5 }, acacia: { base: [70, 58, 48], furrows: true, contrast: 0.45 },
  juniper: { base: [92, 58, 40], shreds: true, contrast: 0.5 }, hazel: { base: [112, 92, 72], lenticels: true, contrast: 0.2 },
  hawthorn: { base: [96, 88, 78], furrows: true, contrast: 0.45 }, blackthorn: { base: [44, 36, 34], plates: true, contrast: 0.4 },
  mugo: { base: [78, 72, 66], plates: true, contrast: 0.5 }, creosote: { base: [112, 106, 96], furrows: true, contrast: 0.3 },
  thornbush: { base: [118, 110, 98], shreds: true, contrast: 0.35 }, saguaro: { base: [70, 100, 58], ribs: 16, contrast: 0.35 },
  opuntia: { base: [74, 108, 56], contrast: 0.2 }, larch: { base: [96, 56, 40], furrows: true, plates: true, contrast: 0.55 },
  dwarfbirch: { base: [92, 50, 40], lenticels: true, contrast: 0.25 }, baobab: { base: [148, 132, 120], furrows: true, contrast: 0.22 },
  coconut: { base: [128, 120, 106], rings: true, contrast: 0.3 }, banana: { base: [104, 112, 58], streaks: true, contrast: 0.35 },
  treefern: { base: [62, 44, 32], shreds: true, diamonds: true, contrast: 0.5 }, kapok: { base: [112, 110, 100], furrows: true, contrast: 0.2 },
};
// cechy PlantKit → parametry: bruzdy 7 na obwód, płyty, łuski (gęste wąskie bruzdy), pierścienie (co 26 px z 512)
for (const [k, b] of Object.entries(PK)) {
  const dk = (s) => b.base.map((c) => Math.round(c * s));
  BARK_PRESETS['plant.' + k] = { W: 256, H: 512, base: dk(1 + b.contrast * 0.4), deep: dk(Math.max(0.2, 1 - b.contrast * 1.2)), contrast: b.contrast * 0.5,
    furrows: b.furrows ? 7 : b.shreds ? 14 : 0, sharp: b.shreds ? 0.3 : 0.5, depth: b.furrows || b.shreds ? 1 : 0, plates: b.plates ? 9 : 0,
    lenticels: b.lenticels ? (k === 'birch' ? 1 : 0.5) : 0, lentDark: k === 'birch' ? 1 : 0, lentRows: k === 'birch' ? 30 : 20,
    rings: b.rings ? 20 : 0, ribs: b.ribs || 0, diamonds: b.diamonds ? 1 : 0, streaks: b.streaks ? 1 : 0, ns: 3 };
  if (b.plates && !b.furrows) Object.assign(BARK_PRESETS['plant.' + k], { plates: 0, scales: 6, depth: 0.9 });
  if (b.plates && b.furrows) Object.assign(BARK_PRESETS['plant.' + k], { plates: 0, scales: 5, depth: 0.8 });
  if (b.ribs) BARK_PRESETS['plant.' + k].areoles = 23;
  if (b.lenticels) Object.assign(BARK_PRESETS['plant.' + k], k === 'birch' ? { patches: 1 } : { lenticels: 1, lentRows: 60, lentWidth: 0.16 });
}
