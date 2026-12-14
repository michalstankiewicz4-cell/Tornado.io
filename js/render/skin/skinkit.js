// SkinKit — powierzchnia ciała istot: skóra, sierść, pióra, łuski. Jak MatKit dla modeli: powierzchnia to krótki opis
// (rodzaj, barwy, wzór, wielkość elementów w metrach, ziarno), a mapy (barwa, normalne, szorstkość i metaliczność)
// generują się z niego — bez szwów, za każdym razem takie same. Laboratorium: labs/skin.html (docs/labs/skin.md).
//
// Rodzaje (KINDS):
//   skin     — skóra: odcień, pory, piegi, zmarszczki, rumieniec, połysk sebum; światło przechodzi przez cienkie
//              miejsca (js/render/translucency.js — czerwonawe przeświecanie, uszy i palce pod światło)
//   fur      — sierść, do wyboru: prawdziwe włosy (strands — każdy włos osobno: zwężająca się wstęga po krzywej od
//              nasady, zgięta pod ciężarem i na wietrze, zwrócona do kamery) albo warstwy (layers, shell fur — powłoki
//              odsunięte wzdłuż normalnej, każda rysuje tylko włosy dłuższe niż jej wysokość, szybsze); wzór sierści (pręgi,
//              cętki, rozety, łaty), ciemniejszy podszerstek u nasady; z daleka mniej włosów albo warstw (wersja daleka)
//   feathers — pióra: pióra pokrywowe w rzędach dachówkowo (koniuszek wyższego leży na nasadzie niższego), stosina, chorągiewki
//              z promieniami, wzór (gładkie, prążki, obrzeżenie, kropki, oko jak u pawia), połysk tęczujący (iridescence)
//   scales   — łuski: gada (wielokątne, prawie bez zachodzenia, z kilem), ryby (okrągłe, zachodzące, srebrzyste), smoka (duże,
//              spiczaste, z wyraźnym kilem); wzór liczony w środku łuski, więc każda łuska ma jedną barwę (pasy, plamy, romby)
// Relief (skóra, pióra, łuski; relief: 'relief' albo 'flat' — płaska tekstura z samym cieniowaniem, jak mur z cegieł):
// parallax occlusion mapping — mapa wysokości przesuwa próbkowanie wzdłuż promienia
// patrzenia, więc łuski i pióra wyglądają wypukło (zachodzą na siebie, zasłaniają się pod kątem), nie tylko cieniowanie
// z mapy normalnych; głębokość w metrach z wielkości elementów razy „Bumps”.
// Rany i krew (każdy rodzaj, jak zużycie w MatKit): rany — cięcia z głębokim, mokrym, ciemnoczerwonym wnętrzem
// i obrzękniętym zaczerwienionym brzegiem, przy większej sile także ślady pazurów (trzy równoległe rysy); na łuskach
// i piórach odsłaniają ciało, w sierści wygalają (bez włosów — alfa mapy barwy). Krew — rozbryzgi, krople i zacieki
// w dół (malejące v), także z ran; świeża — ciemnoczerwona i błyszcząca, zaschnięta — brunatna, matowa, z ciemniejszym
// brzegiem; sklejona sierść zabarwiona.
// Mokra / sucha (wet 0…1, każdy rodzaj): ciemniej, gładziej, błyszcząca warstwa wody; sierść skleja się w pasma
// (końce włosów ciągną do środka kępki), przylega i opada.
//
// API:
//   KINDS, FIELDS, PRESETS, normalize(def) → opis sprawdzony (zły rodzaj, barwa albo liczba spoza zakresu — błąd z opisem)
//   generate(def, res) → { res, def, albedo (RGBA), height, rough, metal, strand? } — mapy w liczbach
//   makeSurface(def, { res }) → { def, maps, textures, dress(geometry) → { object, update(dt, camera, { wind }),
//     setRepeat(u, v), dispose() }, dispose() } — tekstury i materiały; dress ubiera geometrię (sierść: powłoki)
//   canvases(maps) → { albedo, normal, rough, metal[, strand] } — podglądy map (canvas 2D)
import * as THREE from '../../../vendor/three/three.module.js';
import { mulberry32nz as rng } from '../../core/rng.js';
import { translucent } from '../translucency.js';
import { textureRes } from '../quality.js';

// pola: [opis, min, max, krok, domyślnie]
export const FIELDS = {
  tile: ['Texture size (m)', 0.02, 2, 0.01, 0.2],
  roughness: ['Roughness', 0, 1, 0.01, 0.5],
  bump: ['Bumps', 0, 3, 0.05, 1],
  // skóra
  pores: ['Pores', 0, 1, 0.01, 0.5], freckles: ['Freckles', 0, 1, 0.01, 0.1], wrinkles: ['Wrinkles', 0, 1, 0.01, 0.2],
  blush: ['Blush', 0, 1, 0.01, 0.3], oil: ['Oily shine', 0, 1, 0.01, 0.3], scatter: ['Light through skin', 0, 1, 0.01, 0.5],
  // sierść
  length: ['Hair length (m)', 0.003, 0.15, 0.001, 0.02], density: ['Hairs per cm', 5, 80, 1, 30], shells: ['Layers', 4, 64, 1, 24],
  droop: ['Droop', 0, 1, 0.01, 0.3], patternScale: ['Pattern size (m)', 0.01, 1, 0.01, 0.12], undercoat: ['Undercoat dark', 0, 1, 0.01, 0.6],
  // pióra i łuski
  size: ['Element size (m)', 0.002, 0.2, 0.001, 0.03], iridescence: ['Iridescence', 0, 1, 0.01, 0], keel: ['Keel', 0, 1, 0.01, 0.3],
  shine: ['Shine', 0, 1, 0.01, 0.3],
  wet: ['Wetness', 0, 1, 0.01, 0],
  wounds: ['Wounds', 0, 1, 0.01, 0], blood: ['Blood', 0, 1, 0.01, 0],
};
// wybory: [wartości]
export const CHOICES = {
  furMode: ['strands', 'layers'],
  relief: ['relief', 'flat'],
  bloodAge: ['fresh', 'dried'],
  furPattern: ['none', 'stripes', 'spots', 'rosettes', 'patches'],
  featherPattern: ['plain', 'bars', 'edged', 'spots', 'eye'],
  scaleType: ['reptile', 'fish', 'dragon'],
  scalePattern: ['none', 'bands', 'blotches', 'diamonds'],
};
export const KINDS = {
  skin: { label: 'Skin', fields: ['pores', 'freckles', 'wrinkles', 'blush', 'oil', 'scatter'], choices: ['relief', 'bloodAge'] },
  fur: { label: 'Fur', fields: ['length', 'density', 'shells', 'droop', 'patternScale', 'undercoat'], choices: ['furMode', 'furPattern', 'bloodAge'] },
  feathers: { label: 'Feathers', fields: ['size', 'iridescence'], choices: ['relief', 'featherPattern', 'bloodAge'] },
  scales: { label: 'Scales', fields: ['size', 'keel', 'shine'], choices: ['relief', 'scaleType', 'scalePattern', 'bloodAge'] },
};
const COMMON = ['tile', 'roughness', 'bump', 'wet', 'wounds', 'blood'];
const DEFAULTS = { kind: 'skin', color: '#d9a78a', color2: '#7a4a32', seed: 1, furMode: 'strands', relief: 'relief', bloodAge: 'fresh', furPattern: 'none', featherPattern: 'plain', scaleType: 'reptile', scalePattern: 'none' };

export const PRESETS = {
  'skin-fair': { label: 'Skin — fair', kind: 'skin', color: '#e8bba0', color2: '#9a5a3a', tile: 0.12, roughness: 0.48, bump: 0.8, pores: 0.55, freckles: 0.35, wrinkles: 0.08, blush: 0.45, oil: 0.35, scatter: 0.6 },
  'skin-dark': { label: 'Skin — dark', kind: 'skin', color: '#6b4430', color2: '#3a2216', tile: 0.12, roughness: 0.42, bump: 0.8, pores: 0.5, freckles: 0, wrinkles: 0.08, blush: 0.15, oil: 0.45, scatter: 0.4 },
  'skin-elephant': { label: 'Elephant hide', kind: 'skin', color: '#857c76', color2: '#4f4842', tile: 0.6, roughness: 0.85, bump: 2.4, pores: 0.2, freckles: 0, wrinkles: 1, blush: 0, oil: 0, scatter: 0 },
  'fur-tiger': { label: 'Fur — tiger', kind: 'fur', color: '#d9832e', color2: '#1d140e', tile: 0.5, roughness: 0.8, bump: 0, length: 0.018, density: 34, shells: 24, droop: 0.35, furPattern: 'stripes', patternScale: 0.11, undercoat: 0.55 },
  'fur-leopard': { label: 'Fur — leopard', kind: 'fur', color: '#d8a957', color2: '#231a12', tile: 0.5, roughness: 0.8, bump: 0, length: 0.014, density: 38, shells: 20, droop: 0.3, furPattern: 'rosettes', patternScale: 0.07, undercoat: 0.5 },
  'fur-otter': { label: 'Fur — otter, wet', kind: 'fur', color: '#8a6644', color2: '#5e4430', tile: 0.4, roughness: 0.7, bump: 0, length: 0.022, density: 40, shells: 24, droop: 0.4, furPattern: 'patches', patternScale: 0.2, undercoat: 0.6, wet: 1 },
  'fur-wolf': { label: 'Fur — grey wolf', kind: 'fur', color: '#cfc7b8', color2: '#6e675c', tile: 0.6, roughness: 0.85, bump: 0, length: 0.045, density: 26, shells: 32, droop: 0.55, furPattern: 'patches', patternScale: 0.3, undercoat: 0.5 },
  'skin-wounded': { label: 'Skin — wounded, bleeding', kind: 'skin', color: '#dcae92', color2: '#9a5a3a', tile: 0.15, roughness: 0.5, bump: 1, pores: 0.5, freckles: 0.1, wrinkles: 0.08, blush: 0.3, oil: 0.3, scatter: 0.5, wounds: 0.7, blood: 0.6, bloodAge: 'fresh' },
  'feathers-owl': { label: 'Feathers — owl', kind: 'feathers', color: '#a07a52', color2: '#3e2c1c', tile: 0.25, roughness: 0.75, bump: 1.2, size: 0.035, iridescence: 0, featherPattern: 'bars' },
  'feathers-peacock': { label: 'Feathers — peacock', kind: 'feathers', color: '#1f6e4a', color2: '#1aa3a0', tile: 0.4, roughness: 0.45, bump: 1, size: 0.06, iridescence: 0.85, featherPattern: 'eye' },
  'feathers-pigeon': { label: 'Feathers — pigeon', kind: 'feathers', color: '#7c8088', color2: '#3e4148', tile: 0.2, roughness: 0.6, bump: 1, size: 0.025, iridescence: 0.4, featherPattern: 'edged' },
  'scales-python': { label: 'Scales — python', kind: 'scales', color: '#b59a5a', color2: '#4a3a22', tile: 0.15, roughness: 0.35, bump: 1.2, size: 0.009, keel: 0, shine: 0.35, scaleType: 'reptile', scalePattern: 'blotches' },
  'scales-fish': { label: 'Scales — fish', kind: 'scales', color: '#b8c4cc', color2: '#5a6e7a', tile: 0.15, roughness: 0.25, bump: 0.9, size: 0.012, keel: 0, shine: 0.85, scaleType: 'fish', scalePattern: 'bands' },
  'scales-dragon': { label: 'Scales — dragon', kind: 'scales', color: '#2f6a3a', color2: '#c9a640', tile: 0.5, roughness: 0.4, bump: 2, size: 0.045, keel: 0.8, shine: 0.45, scaleType: 'dragon', scalePattern: 'diamonds' },
};

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const HEX = /^#[0-9a-f]{6}$/i;
// opis sprawdzony: znane pola, liczby skończone w zakresie pola, barwy #rrggbb, wybory z listy; zły argument — błąd z opisem
export function normalize(def = {}) {
  if (!def || typeof def !== 'object' || Array.isArray(def)) throw new Error('SkinKit: the description must be an object');
  const kind = def.kind ?? DEFAULTS.kind;
  if (typeof kind !== 'string' || !Object.hasOwn(KINDS, kind)) throw new Error(`SkinKit: unknown kind "${kind}" (${Object.keys(KINDS).join(', ')})`);
  const d = { kind };
  for (const c of ['color', 'color2']) {
    const v = def[c] ?? DEFAULTS[c];
    if (typeof v !== 'string' || !HEX.test(v)) throw new Error(`SkinKit: ${c} must be a colour #rrggbb`);
    d[c] = v.toLowerCase();
  }
  const seed = def.seed ?? DEFAULTS.seed;
  if (!Number.isFinite(seed) || seed < 1 || seed > 99999) throw new Error('SkinKit: seed must be a number 1…99999');
  d.seed = Math.round(seed);
  for (const f of [...COMMON, ...KINDS[kind].fields]) {
    const [label, lo, hi, , dv] = FIELDS[f], v = def[f] ?? (PRESET_DEF[kind][f] ?? dv);
    if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`SkinKit: ${f} (${label}) must be a number ${lo}…${hi}`);
    d[f] = v;
  }
  for (const c of KINDS[kind].choices) {
    const v = def[c] ?? DEFAULTS[c];
    if (!CHOICES[c].includes(v)) throw new Error(`SkinKit: ${c} must be one of ${CHOICES[c].join(', ')}`);
    d[c] = v;
  }
  if (kind === 'fur') { d.shells = Math.round(d.shells); d.density = Math.round(d.density); }
  return d;
}
// domyślne pola rodzaju: z pierwszego gotowego wzoru tego rodzaju (rozsądna skala elementów)
const PRESET_DEF = { skin: PRESETS['skin-fair'], fur: PRESETS['fur-tiger'], feathers: PRESETS['feathers-owl'], scales: PRESETS['scales-python'] };

/* ---------------- szumy i komórki zawinięte (okres 1 w u i v) ---------------- */
function pnoise(seed, P) {
  const r = rng(seed), g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
  return (u, v) => {
    const x = u * P, y = v * P, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const i0 = ((xi % P) + P) % P, i1 = (i0 + 1) % P, j0 = ((yi % P) + P) % P, j1 = (j0 + 1) % P;
    const a = g[j0 * P + i0] + (g[j0 * P + i1] - g[j0 * P + i0]) * sx, b = g[j1 * P + i0] + (g[j1 * P + i1] - g[j1 * P + i0]) * sx;
    return a + (b - a) * sy;
  };
}
function fbm(seed, P, oct = 4) {
  const ns = Array.from({ length: oct }, (_, i) => pnoise(seed + i * 97, Math.max(1, P) << i));
  return (u, v) => { let s = 0, a = 0.5, n = 0; for (const f of ns) { s += f(u, v) * a; n += a; a *= 0.5; } return s / n; };
}
// komórki Woronoja na siatce G × G: d1, d2 — odległości (w komórkach) do dwóch najbliższych punktów, id — liczba komórki
function cells(seed, G) {
  const r = rng(seed), pts = new Float32Array(G * G * 2), ids = new Float32Array(G * G);
  for (let k = 0; k < G * G; k++) { pts[k * 2] = r(); pts[k * 2 + 1] = r(); ids[k] = r(); }
  const out = { d1: 0, d2: 0, id: 0, dx: 0, dy: 0 };
  return (u, v) => {
    const x = u * G, y = v * G, xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9, k1 = 0, dx1 = 0, dy1 = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const cx = xi + di, cy = yi + dj, ci = ((cx % G) + G) % G, cj = ((cy % G) + G) % G, k = cj * G + ci;
      const ex = cx + pts[k * 2] - x, ey = cy + pts[k * 2 + 1] - y, d = Math.hypot(ex, ey);
      if (d < d1) { d2 = d1; d1 = d; k1 = k; dx1 = ex; dy1 = ey; } else if (d < d2) d2 = d;
    }
    out.d1 = d1; out.d2 = d2; out.id = ids[k1]; out.dx = dx1; out.dy = dy1; return out;
  };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const wrap01 = (x) => x - Math.floor(x);
const wrapS = (x) => x - Math.round(x);   // −0,5…0,5
// liczba powtórzeń wzoru w kafelku: całkowita (bez szwów), co najmniej 1
const reps = (tile, size) => Math.max(1, Math.round(tile / size));

/* ---------------- generator ---------------- */
export const MAX_RES = 2048;   // mapy powierzchni: bok najwyżej 2048 px (kilka tablic res² naraz)
export function generate(def0, res = 512) {
  res = Math.round(+res); if (!(res >= 16 && res <= MAX_RES)) throw new Error(`SkinKit: res must be 16–${MAX_RES} px`);
  const d = normalize(def0), N = res * res;
  const albedo = new Uint8Array(N * 4), H = new Float32Array(N), R = new Float32Array(N), M = new Float32Array(N);
  const put = (i, c) => { albedo[i * 4] = clamp(c[0]) * 255; albedo[i * 4 + 1] = clamp(c[1]) * 255; albedo[i * 4 + 2] = clamp(c[2]) * 255; albedo[i * 4 + 3] = 255; };
  const out = { res, def: d, albedo, height: H, rough: R, metal: M };
  GEN[d.kind](d, res, put, H, R, M, out);
  return out;
}
const GEN = {
  // skóra: pory (drobne dołki), zmarszczki (bruzdy w jedną stronę, zawinięte), nierówności; barwa z nakrapianiem,
  // rumieńcem i piegami; połysk sebum w plamach
  skin(d, res, put, H, R) {
    const S = d.seed * 131, c0 = hex(d.color), c2 = hex(d.color2), red = [0.78, 0.3, 0.3];
    const poreG = reps(d.tile, 0.0009), poreC = cells(S + 1, Math.min(poreG, 220));
    const frkC = cells(S + 2, reps(d.tile, 0.004)), mott = fbm(S + 3, reps(d.tile, 0.02), 4), blushN = fbm(S + 4, reps(d.tile, 0.06), 3);
    const oilN = fbm(S + 5, reps(d.tile, 0.05), 3), lumps = fbm(S + 6, reps(d.tile, 0.03), 4);
    const wrK = reps(d.tile, 0.006), warp = fbm(S + 7, reps(d.tile, 0.04), 3), breakN = fbm(S + 8, reps(d.tile, 0.025), 3);
    for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
      const u = (x + 0.5) / res, v = (y + 0.5) / res;
      const p = poreC(u, v), pore = d.pores * Math.max(0, 1 - p.d1 / 0.22) ** 2;
      // zmarszczki: krótkie bruzdy, tylko tam, gdzie szum je przepuszcza (u człowieka — drobna siateczka, u słonia — wszędzie)
      const wr = d.wrinkles * Math.max(0, Math.abs(Math.sin(Math.PI * (v * wrK + warp(u, v) * 3))) ** 14) * clamp((breakN(u, v) - 0.62 + 0.3 * d.wrinkles) * 4);
      H[i] = 0.5 + (lumps(u, v) - 0.5) * 0.5 - pore * 0.45 - wr * (0.4 + 0.5 * d.wrinkles);
      let c = c0.map((ch) => ch * (0.94 + (mott(u, v) - 0.5) * 0.18));
      c = mix3(c, red, d.blush * clamp((blushN(u, v) - 0.45) * 2.5) * 0.35);
      const f = frkC(u, v); if (f.id < d.freckles * 0.6 && f.d1 < 0.28 + f.id * 0.2) c = mix3(c, c2, 0.45 * (1 - f.d1 / 0.48));
      c = c.map((ch) => ch * (1 - pore * 0.12 - wr * 0.25));
      put(i, c);
      R[i] = clamp(d.roughness + 0.12 * pore + 0.1 * wr - d.oil * 0.3 * clamp((oilN(u, v) - 0.4) * 3), 0.08, 1);
    }
  },
  // sierść: wzór sierści na podszerstku i na włosach; mapa włosów osobno (strand: R — długość włosa 0…1, G — odcień)
  fur(d, res, put, H, R, M, out) {
    const S = d.seed * 137, c0 = hex(d.color), c2 = hex(d.color2);
    const P = reps(d.tile, d.patternScale), warp = fbm(S + 1, Math.max(1, Math.round(P / 2)), 3), breaks = fbm(S + 2, P * 2, 3);
    const spots = cells(S + 3, P), patch = fbm(S + 4, Math.max(1, Math.round(P / 2)), 4), shade = fbm(S + 5, P * 3, 3);
    const cd = Math.max(0.05, 1 - d.undercoat);
    for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
      const u = (x + 0.5) / res, v = (y + 0.5) / res;
      let t = 0;   // udział barwy wzoru
      if (d.furPattern === 'stripes') { const s = Math.abs(Math.sin(Math.PI * (u * P + (warp(u, v) - 0.5) * 2.4))); t = clamp((s - 0.86) * 12) * clamp((breaks(u, v) - 0.3) * 4); }
      else if (d.furPattern === 'spots') { const c = spots(u, v); t = clamp((0.3 + c.id * 0.1 - c.d1) * 14); }
      else if (d.furPattern === 'rosettes') { const c = spots(u, v), ang = Math.atan2(c.dy, c.dx), ring = Math.abs(c.d1 - 0.27) < 0.075 && Math.sin(ang * 3 + c.id * 20) > -0.55; t = ring ? 1 : 0; if (!ring && c.d1 < 0.22) t = 0.18; }
      else if (d.furPattern === 'patches') t = clamp((patch(u, v) - 0.56) * 5) * 0.75;
      let c = mix3(c0, c2, t); c = c.map((ch) => ch * (0.9 + (shade(u, v) - 0.5) * 0.25));
      put(i, c); H[i] = 0.5; R[i] = d.roughness;
    }
    // włosy: 256 × 256 na powtórzenie mapy włosów; puste miejsca między kępkami
    const SR = 256, st = new Uint8Array(SR * SR * 4), r = rng(S + 9), tufts = cells(S + 10, 24);
    for (let y = 0, i = 0; y < SR; y++) for (let x = 0; x < SR; x++, i++) {
      const tf = tufts((x + 0.5) / SR, (y + 0.5) / SR), clump = 1 - clamp(tf.d1 / 0.7) * 0.35;
      const len = r() < 0.85 ? (0.45 + 0.55 * r()) * clump : 0;
      st[i * 4] = len * 255; st[i * 4 + 1] = r() * 255; st[i * 4 + 2] = clamp(tf.d1 / 0.7) * 255; st[i * 4 + 3] = 255;
    }
    out.strand = { res: SR, data: st };
    out.underColor = cd;
  },
  // pióra: rzędy dachówkowo, w każdym punkcie wygrywa pióro, którego koniuszek tu leży (największe a — położenie
  // wzdłuż pióra od nasady 0 do koniuszka 1); wysokość rośnie ku koniuszkowi, więc na brzegu koniuszka jest uskok
  feathers(d, res, put, H, R, M) {
    const S = d.seed * 139, c0 = hex(d.color), c2 = hex(d.color2), core = [0.05, 0.1, 0.38], gold = [0.78, 0.6, 0.24];
    const rows = reps(d.tile, d.size * 0.42), per = reps(d.tile, d.size * 0.5), Lv = 1.0 / rows / 0.42, Wu = 1.15 / per;
    const r = rng(S + 1), N = res * res, Z = new Float32Array(N).fill(-1), A = new Float32Array(N), B = new Float32Array(N), F = new Int32Array(N);
    const fj = [];
    for (let j = 0; j < rows; j++) for (let k = 0; k < per; k++) {
      const f = { u0: (k + (j % 2) * 0.5 + (r() - 0.5) * 0.15) / per, v0: (j + (r() - 0.5) * 0.12) / rows, L: Lv * (0.9 + r() * 0.2), W: Wu * (0.9 + r() * 0.2), tilt: (r() - 0.5) * 0.3, jit: r() };
      fj.push(f);
      const x0 = Math.floor((f.u0 - f.W / 2) * res), x1 = Math.ceil((f.u0 + f.W / 2 + f.L * 0.15) * res), y0 = Math.floor(f.v0 * res), y1 = Math.ceil((f.v0 + f.L) * res);
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const px = ((xx % res) + res) % res, py = ((yy % res) + res) % res, i = py * res + px;
        const a = wrap01((py + 0.5) / res - f.v0) / f.L; if (a > 1) continue;
        const b = (wrapS((px + 0.5) / res - f.u0) - f.tilt * a * f.W) / (f.W / 2);
        const w = Math.sin(Math.PI * Math.min(1, Math.pow(a, 0.75))) ** 0.55;
        if (Math.abs(b) > w || a <= Z[i]) continue;
        Z[i] = a; A[i] = a; B[i] = b / Math.max(0.05, w); F[i] = fj.length - 1;
      }
    }
    for (let i = 0; i < N; i++) {
      if (Z[i] < 0) { H[i] = 0; put(i, c0.map((x) => x * 0.25)); R[i] = 1; continue; }
      const a = A[i], b = B[i], f = fj[F[i]], ab = Math.abs(b);
      const rachis = Math.exp(-((b / 0.07) ** 2)), barb = 0.5 + 0.5 * Math.sin((a * 26 + ab * 9) * Math.PI * 2);
      H[i] = 0.15 + 0.6 * a + 0.05 * rachis + 0.025 * barb - 0.18 * ab ** 4;
      let c = mix3(c0, c0.map((x) => Math.min(1, x * 1.25)), a * 0.6);
      if (d.featherPattern === 'bars') { if (Math.sin((a * 3 + f.jit) * Math.PI * 2 + b * 0.8) > 0.55) c = mix3(c, c2, 0.8); }
      else if (d.featherPattern === 'edged') { if (a > 0.82 || ab > 0.86) c = mix3(c, c2, 0.8); }
      else if (d.featherPattern === 'spots') { const sa = wrap01(a * 4 + f.jit), sb = wrap01(b * 1.5 + 0.25); if ((sa - 0.5) ** 2 + (sb - 0.5) ** 2 < 0.05) c = mix3(c, c2, 0.9); }
      else if (d.featherPattern === 'eye') {
        const e = Math.hypot((a - 0.78) / 0.15, b / 0.62);
        c = e < 0.38 ? core : e < 0.62 ? c2 : e < 0.86 ? gold : c;
      }
      c = mix3(c, [0.92, 0.9, 0.85], rachis * 0.45);
      c = c.map((x) => x * (0.86 + 0.18 * barb) * (0.75 + 0.25 * a) * (0.9 + 0.2 * f.jit));   // każde pióro trochę inne
      put(i, c); R[i] = clamp(d.roughness - 0.08 * a + 0.1 * (1 - barb), 0.1, 1);
    }
  },
  // łuski: jak pióra (wygrywa łuska, której koniec tu leży); kształt z rodzaju, kil wzdłuż środka; barwa wzoru liczona
  // w środku łuski — jedna łuska, jedna barwa; między łuskami ciemniejsza skóra
  scales(d, res, put, H, R, M) {
    const S = d.seed * 149, c0 = hex(d.color), c2 = hex(d.color2), T = d.scaleType;
    const ov = T === 'fish' ? 0.5 : T === 'dragon' ? 0.42 : 0.82;   // krok rzędu względem długości łuski
    const wf = T === 'fish' ? 0.95 : T === 'dragon' ? 0.8 : 0.62;     // szerokość względem długości
    const rows = reps(d.tile, d.size * ov), per = reps(d.tile, d.size * wf), Lv = 1.0 / rows / ov, Wu = (T === 'reptile' ? 1.04 : 1.12) / per;
    const r = rng(S + 1), N = res * res, Z = new Float32Array(N).fill(-1), A = new Float32Array(N), B = new Float32Array(N), K = new Int32Array(N);
    const P = reps(d.tile, d.size * 6), blot = cells(S + 2, Math.max(2, Math.round(P / 2))), shade = fbm(S + 3, P, 3);
    const list = [];
    const shape = (a) => (T === 'fish' ? Math.sqrt(Math.max(0, 1 - (2 * a - 1) ** 2)) : T === 'dragon' ? (a < 0.55 ? Math.sqrt(a / 0.55) : Math.max(0, (1 - a) / 0.45)) ** 0.8 : 1 - Math.abs(2 * a - 1) * 0.55);
    for (let j = 0; j < rows; j++) for (let k = 0; k < per; k++) {
      const s = { u0: (k + (j % 2) * 0.5 + (r() - 0.5) * 0.06) / per, v0: (j + (r() - 0.5) * 0.06) / rows, L: Lv * (0.95 + r() * 0.1), W: Wu * (0.95 + r() * 0.1), jit: r() };
      // barwa łuski: wzór w jej środku
      const cu = s.u0, cv = wrap01(s.v0 + s.L * 0.6);
      let t = 0;
      if (d.scalePattern === 'bands') t = Math.sin(Math.PI * 2 * cv * Math.max(1, Math.round(P / 3))) > 0.4 ? 1 : 0;
      else if (d.scalePattern === 'blotches') { const c = blot(cu, cv); t = c.d1 < 0.32 ? 1 : c.d1 < 0.4 ? -1 : 0; }
      else if (d.scalePattern === 'diamonds') { const q = Math.max(1, Math.round(P / 2)), du = Math.abs(wrap01(cu * q) - 0.5), dv = Math.abs(wrap01(cv * q * 2) - 0.5); const m = du + dv; t = m < 0.28 ? 1 : m < 0.34 ? -1 : 0; }
      let c = t > 0 ? c2 : t < 0 ? c0.map((x) => x * 0.25) : c0;
      c = c.map((x) => x * (0.88 + (shade(cu, cv) - 0.5) * 0.3 + (s.jit - 0.5) * 0.08));
      s.c = c; list.push(s);
      const x0 = Math.floor((s.u0 - s.W / 2) * res), x1 = Math.ceil((s.u0 + s.W / 2) * res), y0 = Math.floor(s.v0 * res), y1 = Math.ceil((s.v0 + s.L) * res);
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const px = ((xx % res) + res) % res, py = ((yy % res) + res) % res, i = py * res + px;
        const a = wrap01((py + 0.5) / res - s.v0) / s.L; if (a > 1) continue;
        const b = wrapS((px + 0.5) / res - s.u0) / (s.W / 2), w = shape(a);
        if (Math.abs(b) > w || a <= Z[i]) continue;
        Z[i] = a; A[i] = a; B[i] = b / Math.max(0.05, w); K[i] = list.length - 1;
      }
    }
    const metal = T === 'fish' ? d.shine * 0.75 : 0;
    for (let i = 0; i < N; i++) {
      if (Z[i] < 0) { H[i] = 0; put(i, c0.map((x) => x * 0.3)); R[i] = 0.9; M[i] = 0; continue; }
      const a = A[i], b = B[i], s = list[K[i]], ab = Math.abs(b);
      const edge = clamp((1 - Math.max(ab, T === 'reptile' ? Math.abs(2 * a - 1) : a)) * 6);   // przy brzegu łuski ku 0
      const keel = d.keel * Math.max(0, 1 - ab * 2.2) ** 2 * a;
      const dome = T === 'reptile' ? 1 - ((2 * a - 1) ** 2 + b * b) * 0.5 : a;
      const circuli = T === 'fish' ? 0.02 * Math.sin(Math.hypot(a, b * 0.8) * 60) : 0;
      H[i] = 0.12 + 0.45 * dome * (T === 'reptile' ? 1 : 0.9) + 0.35 * keel + circuli - 0.1 * (1 - edge);
      const c = s.c.map((x) => x * (0.62 + 0.38 * edge) * (1 + keel * 0.25));
      put(i, c); R[i] = clamp(d.roughness * (1 - d.shine * 0.5) + 0.25 * (1 - edge), 0.05, 1); M[i] = metal * edge;
    }
  },
};

// rany i krew raz na całe ciało (nie powtarzane z kafelkiem): nakładka w UV bryły 0…1, odległości w metrach ciała
// (body — metry na całe UV [u, v]); stemplowane w prostokątach ran i plam. → { res, col (RGBA sRGB, A — pokrycie),
// nrm (RGB — normalne z wysokości ran, A — 1 włosy / 0 wygolone), rgh (R — szorstkość, G — waga) }
export function injuries(d0, { res = 1024, body = [1.9, 0.95] } = {}) {
  const d = normalize(d0);
  if (!(Array.isArray(body) && body.length === 2 && body.every((x) => Number.isFinite(x) && x > 0))) throw new Error('SkinKit.injuries: body must be [u metres, v metres]');
  if (!(d.wounds > 0 || d.blood > 0)) return null;
  const [BU, BV] = body, N = res * res, S = d.seed * 157 + 11, r = rng(S), rough = fbm(S + 1, 16, 3), edgeN = fbm(S + 2, 48, 3);
  const core = new Float32Array(N), rimA = new Float32Array(N), bl = new Float32Array(N), Hd = new Float32Array(N);
  const area = BU * BV, many = (k) => Math.max(k > 0 ? 1 : 0, Math.round(k * clamp(area / 0.6, 0.5, 5)));
  // stempel: przejście po pikselach prostokąta wokół (cx, cy) o półwymiarach (hx, hy) metrów; fn(i, dx, dy) w metrach
  const stamp = (cx, cy, hx, hy, fn) => {
    const x0 = Math.floor((cx - hx / BU) * res), x1 = Math.ceil((cx + hx / BU) * res), y0 = Math.floor((cy - hy / BV) * res), y1 = Math.ceil((cy + hy / BV) * res);
    for (let y = y0; y <= y1; y++) { if (y < 0 || y >= res) continue; for (let x = x0; x <= x1; x++) { const px = ((x % res) + res) % res, i = y * res + px; fn(i, wrapS((px + 0.5) / res - cx) * BU, ((y + 0.5) / res - cy) * BV, (px + 0.5) / res, (y + 0.5) / res); } }
  };
  const cuts = [];
  for (let k = 0, n = many(d.wounds * 5); k < n; k++) { const a = r() * Math.PI, L = 0.03 + r() * 0.1; cuts.push({ x: r(), y: 0.12 + r() * 0.76, a, L, w: 0.002 + r() * 0.004 }); }
  if (d.wounds > 0.3) for (let k = 0, n = many(1); k < n; k++) {   // ślady pazurów: trzy równoległe rysy
    const x = r(), y = 0.15 + r() * 0.7, a = r() * Math.PI, L = 0.07 + r() * 0.06, sp = 0.011;
    for (let j = -1; j <= 1; j++) cuts.push({ x: x - Math.sin(a) * sp * j / BU, y: y + Math.cos(a) * sp * j / BV, a, L, w: 0.0018 });
  }
  for (const c of cuts) {
    const ca = Math.cos(c.a), sa = Math.sin(c.a), half = c.L / 2 + c.w * 3;
    stamp(c.x, c.y, half, half, (i, dx, dy, u, v) => {
      const along = dx * ca + dy * sa, across = -dx * sa + dy * ca, t = along / c.L + 0.5;
      if (t < 0 || t > 1) return;
      const w = c.w * (0.5 + 0.9 * Math.sin(Math.PI * t)) * (0.8 + 0.4 * edgeN(u, v)), dd = Math.abs(across);
      if (dd < w) { const q = 1 - dd / w; core[i] = Math.max(core[i], 0.4 + 0.6 * q); Hd[i] = Math.min(Hd[i], -q); }
      else if (dd < w * 2.8) { const q = 1 - (dd - w) / (w * 1.8); rimA[i] = Math.max(rimA[i], q); Hd[i] = Math.max(Hd[i], Hd[i] < 0 ? Hd[i] : 0.15 * q); }
    });
  }
  // krew: rozbryzgi (plama i krople wokół), zacieki w dół (malejące v), także z ran
  const drips = [];
  for (let k = 0, n = many(d.blood * 7); k < n; k++) {
    const x = r(), y = 0.1 + r() * 0.8, rad = 0.01 + r() * 0.035;
    const blob = (bx, by, rr) => stamp(bx, by, rr * 1.3, rr * 1.3, (i, dx, dy, u, v) => { const q = Math.hypot(dx, dy) / (rr * (0.75 + 0.5 * edgeN(u + bx, v))); if (q < 1) bl[i] = Math.max(bl[i], clamp((1 - q) * 6)); });
    blob(x, y, rad);
    for (let j = 0, nd = 3 + Math.floor(r() * 9); j < nd; j++) { const g = r() * 6.283, dist = rad * (1.3 + r() * 1.8); blob(x + Math.cos(g) * dist / BU, y + Math.sin(g) * dist / BV, rad * (0.06 + r() * 0.15)); }
    if (r() < 0.7) drips.push({ x: x + (r() - 0.5) * rad / BU, y, len: (0.02 + r() * 0.08) * (0.5 + d.blood), w: rad * (0.12 + r() * 0.1) });
  }
  if (d.blood > 0) for (const c of cuts) if (r() < 0.8) drips.push({ x: c.x, y: c.y, len: (0.015 + r() * 0.05) * (0.4 + d.blood), w: c.w * 1.3 });
  for (const o of drips) {
    stamp(o.x, o.y - o.len / BV / 2, o.w * 2.5, o.len / 2 + o.w, (i, dx, dy) => {
      const dv = -(dy - o.len / 2); if (dv < 0 || dv > o.len) return;   // w dół od początku
      const tt = dv / o.len, half = o.w * (1 - 0.6 * tt) * (tt > 0.9 ? 1.7 : 1), du = Math.abs(dx - 0.3 * o.w * Math.sin(dv * 300));
      if (du < half) bl[i] = Math.max(bl[i], clamp((1 - du / half) * 4));
    });
  }
  const fresh = d.bloodAge === 'fresh', bloodC = fresh ? [0.3, 0.01, 0.01] : [0.22, 0.07, 0.04], flesh = [0.42, 0.05, 0.05], clot = [0.18, 0.02, 0.02], rimC = [0.72, 0.33, 0.3];
  const col = new Uint8Array(N * 4), nrm = new Uint8Array(N * 4), rgh = new Uint8Array(N * 4);
  for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
    const u = (x + 0.5) / res, v = (y + 0.5) / res;
    let c = [0, 0, 0], a = 0, rr = 0.5, rw = 0, hair = 1;
    if (rimA[i] > 0) { c = rimC; a = 0.5 * rimA[i]; rr = 0.45; rw = 0.5 * rimA[i]; hair = 0; }
    if (core[i] > 0) { c = mix3(flesh, clot, rough(u, v)); a = core[i]; rr = 0.2; rw = 1; hair = 0; }
    if (bl[i] > 0) {
      const b = Math.min(1, bl[i]), ring = fresh ? 0 : clamp(1 - Math.abs(b - 0.25) * 6) * 0.5;
      c = a > 0 ? mix3(c, bloodC, b * 0.6) : bloodC.map((ch) => ch * (1 - ring)); a = Math.max(a, b * 0.92);
      rr = rr + ((fresh ? 0.12 : 0.75) - rr) * b; rw = Math.max(rw, b);
    }
    col[i * 4] = clamp(c[0]) * 255; col[i * 4 + 1] = clamp(c[1]) * 255; col[i * 4 + 2] = clamp(c[2]) * 255; col[i * 4 + 3] = clamp(a) * 255;
    rgh[i * 4] = clamp(rr) * 255; rgh[i * 4 + 1] = clamp(rw) * 255; rgh[i * 4 + 3] = 255;
    // normalne z wysokości ran (zawinięte w u), siła z metrów na piksel
    const hl = Hd[y * res + (x - 1 + res) % res], hr = Hd[y * res + (x + 1) % res], hd = Hd[Math.max(0, y - 1) * res + x], hu = Hd[Math.min(res - 1, y + 1) * res + x];
    const k = 0.0012 * res / BU, nx = (hl - hr) * k, ny = (hu - hd) * k, l = Math.hypot(nx, ny, 1);
    nrm[i * 4] = (nx / l * 0.5 + 0.5) * 255; nrm[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; nrm[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i * 4 + 3] = hair * 255;
  }
  return { res, col, nrm, rgh };
}
// wstrzyknięcie nakładki ran i krwi do shadera materiału (UV bryły; po mapach rodzaju): barwa z pokryciem, szorstkość,
// metaliczność gaśnie, normalne ran (gdy materiał ma mapę normalnych); vInjUv — UV bryły (włosy: UV nasady)
function addInjuries(m, U, { uvFrom = 'uv' } = {}) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, normal = !!m.normalMap;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vInjUv;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n  vInjUv = ${uvFrom};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tInj, tInjN, tInjR; varying vec2 vInjUv;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  vec4 injR = texture2D(tInjR, vInjUv); roughnessFactor = mix(roughnessFactor, injR.r, injR.g);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor *= 1.0 - texture2D(tInj, vInjUv).a;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>');
    // barwa po mapie (i po zmianach rodzaju w miejscu mapy — dlatego przed lights)
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', '  { vec4 inj = texture2D(tInj, vInjUv); diffuseColor.rgb = mix(diffuseColor.rgb, inj.rgb, inj.a); }\n#include <alphamap_fragment>');
    if (normal) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  { vec3 injN = texture2D(tInjN, vInjUv).xyz * 2.0 - 1.0; normal = normalize(normal + tbn * vec3(injN.xy, 0.0)); }');
  };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|inj'; };
}

/* ---------------- mapy → tekstury ---------------- */
// mapa normalnych z wysokości (zawinięta), siła = bump; RGBA (przestrzeń styczna, OpenGL)
function normalData(m) {
  const { res, height: H } = m, s = m.def.bump * res / 48, out = new Uint8Array(res * res * 4);
  for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
    const hl = H[y * res + (x - 1 + res) % res], hr = H[y * res + (x + 1) % res], hd = H[((y - 1 + res) % res) * res + x], hu = H[((y + 1) % res) * res + x];
    const nx = (hl - hr) * s, ny = (hu - hd) * s, l = Math.hypot(nx, ny, 1);
    out[i * 4] = (nx / l * 0.5 + 0.5) * 255; out[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; out[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; out[i * 4 + 3] = 255;
  }
  return out;
}
// wysokość (R, 0…1 — relief), szorstkość (G) i metaliczność (B) w jednej teksturze — G i B czyta tak Three.js
function rmData(m) {
  const N = m.res * m.res, out = new Uint8Array(N * 4), H = m.height;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) { if (H[i] < lo) lo = H[i]; if (H[i] > hi) hi = H[i]; }
  const k = hi > lo ? 1 / (hi - lo) : 0;
  for (let i = 0; i < N; i++) { out[i * 4] = k ? (H[i] - lo) * k * 255 : 255; out[i * 4 + 1] = clamp(m.rough[i]) * 255; out[i * 4 + 2] = clamp(m.metal[i]) * 255; out[i * 4 + 3] = 255; }
  return out;
}
// głębokość reliefu [m]: od wierzchu do najgłębszego miejsca mapy wysokości — z wielkości elementów, razy „Bumps”
function reliefDepth(d) {
  if (d.kind === 'skin') return (0.00025 + 0.0014 * d.wrinkles) * d.bump;
  if (d.kind === 'feathers') return d.size * 0.07 * d.bump;
  if (d.kind === 'scales') return d.size * (d.scaleType === 'fish' ? 0.06 : d.scaleType === 'dragon' ? 0.12 : 0.1) * (1 + d.keel * 0.5) * d.bump;
  return 0;
}
// parallax occlusion mapping: przed próbkowaniem map promień patrzenia schodzi w mapę wysokości (R tekstury szorstkości)
// krokami, aż trafi pod powierzchnię; mapy (barwa, normalne, szorstkość, metaliczność) czytane w trafionym miejscu.
// uRelief — głębokość w jednostkach UV mapy (metry / wielkość kafelka); ramka styczna z pochodnych (jak getTangentFrame)
const RELIEF_FN = `
uniform float uRelief;
vec2 reliefUv(vec2 uv0) {
  vec3 N = normalize(vNormal), p = -vViewPosition;
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 st0 = dFdx(uv0), st1 = dFdy(uv0);
  vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p * st0.x + q0p * st1.x, B = q1p * st0.y + q0p * st1.y;
  float det = max(dot(T, T), dot(B, B)); float sc = det == 0.0 ? 0.0 : inversesqrt(det); T *= sc; B *= sc;
  vec3 V = normalize(vViewPosition);
  vec3 Vt = vec3(dot(V, T), dot(V, B), dot(V, N));
  vec2 dir = -Vt.xy / max(Vt.z, 0.25) * uRelief;
  const int STEPS = 24;
  float layer = 1.0 / float(STEPS), d = 0.0;
  vec2 uv = uv0, prevUv = uv0, gx = dFdx(uv0), gy = dFdy(uv0);
  float hd = 1.0 - textureGrad(roughnessMap, uv, gx, gy).r, prevHd = hd, prevD = 0.0;
  for (int i = 0; i < STEPS; i++) {
    if (d >= hd) break;
    prevUv = uv; prevD = d; prevHd = hd;
    uv += dir * layer; d += layer;
    hd = 1.0 - textureGrad(roughnessMap, uv, gx, gy).r;
  }
  float a = hd - d, b = prevHd - prevD, w = (a - b) != 0.0 ? a / (a - b) : 0.0;
  return mix(uv, prevUv, clamp(w, 0.0, 1.0));
}`;
function addRelief(m, U) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRelief = U;
    const C = THREE.ShaderChunk;
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', RELIEF_FN + '\nvoid main() {')
      .replace('#include <map_fragment>', 'vec2 rUv = reliefUv(vMapUv);\n' + C.map_fragment.replaceAll('vMapUv', 'rUv'))
      .replace('#include <roughnessmap_fragment>', C.roughnessmap_fragment.replaceAll('vRoughnessMapUv', 'rUv'))
      .replace('#include <metalnessmap_fragment>', C.metalnessmap_fragment.replaceAll('vMetalnessMapUv', 'rUv'))
      .replace('#include <normal_fragment_maps>', C.normal_fragment_maps.replaceAll('vNormalMapUv', 'rUv'));
  };
  m.customProgramCacheKey = () => 'skinkit-relief';
}
// mokra powierzchnia: ciemniej, gładziej, cienka warstwa wody (lakier), spłaszczone drobne nierówności
function wetten(m, w) {
  if (!(w > 0)) return;
  m.color.multiplyScalar(1 - 0.38 * w); m.roughness *= 1 - 0.7 * w;
  if (m.isMeshPhysicalMaterial) { m.clearcoat = Math.max(m.clearcoat, 0.95 * w); m.clearcoatRoughness = 0.06; }
  if (m.normalScale) m.normalScale.multiplyScalar(1 - 0.35 * w);
}
function dataTex(data, res, srgb, { nearest = false } = {}) {
  const t = new THREE.DataTexture(data, res, res, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true; return t;
}

// sierść: powłoka materiału standardowego z włosami — przesunięcie wzdłuż normalnej o długość × wysokość warstwy,
// opadanie (grawitacja w układzie bryły) i wiatr rosną z kwadratem wysokości (włos gnie się u końca); piksel bez włosa
// dość długiego dla tej warstwy znika; u nasady ciemniej (podszerstek, zacienienie między włosami)
function furMaterial(map, strandTex, U) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShell; uniform float uLen, uTime, uWet; uniform vec2 uStrandRep; uniform vec3 uGrav, uWind, uSpin, uLag; varying float vH; varying vec2 vSUv;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = aShell;
        float hh = aShell * aShell;
        float gust = 0.65 + 0.35 * sin(uTime * 2.1 + position.x * 9.0 + position.y * 6.0 + position.z * 7.0);
        float wl = uLen * (1.0 - 0.35 * uWet);
        vec3 inert = cross(position, uLag) * 2.5 - cross(uSpin, cross(uSpin, position)) * 0.6;   // bezwładność: włosy zostają w tyle przy obrocie, dobijają przy zatrzymaniu; odśrodkowo na zewnątrz
        transformed += normalize(objectNormal) * wl * aShell + (uGrav * (1.0 + 1.5 * uWet) + uWind * gust * (1.0 - 0.7 * uWet) + inert) * wl * hh;
        vSUv = uv * uStrandRep;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tStrand; uniform float uRoot, uWet; varying float vH; varying vec2 vSUv;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 hs = texture2D(tStrand, vSUv);
        if (hs.r < vH + 0.015 || hs.b > mix(1.0, 1.0 - vH, uWet) || texture2D(tInjN, vInjUv).a < 0.5) discard;   // rana: bez włosów   // mokre: tylko środek kępki wysoko — sklejone pasma
        diffuseColor.rgb *= mix(uRoot, 1.0, vH) * (0.82 + 0.36 * hs.g);`);
  };
  m.customProgramCacheKey = () => 'skinkit-fur';
  return m;
}

// prawdziwe włosy: każdy włos to wstęga z odcinków (geometria wspólna, y = 0…1 wzdłuż włosa, x = −½…½ w poprzek),
// instancja na włos: nasada, normalna, UV nasady (barwa z mapy sierści w tym miejscu), losowe (długość, faza, odcień),
// przesunięcie do środka kępki (mokre końce sklejają się). Krzywa w shaderze: od nasady wzdłuż normalnej, zgięta
// ciężarem i wiatrem (∝ t²); wstęga zwrócona do kamery, zwęża się ku końcowi; światło miękkie jak w futrze
function strandMaterial(map, U) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aRoot, aNorm, aClump; attribute vec2 aRootUv; attribute vec4 aRand;
        uniform float uLen, uTime, uWet, uWidth; uniform vec3 uGrav, uWind, uSpin, uLag; uniform sampler2D tInjN; varying float vT, vRnd;`)
      .replace('#include <beginnormal_vertex>', `
        float t = position.y; vT = t; vRnd = aRand.w;
        float bald = textureLod(tInjN, aRootUv, 0.0).a;   // rana: bez włosów
        float L = uLen * aRand.x * (1.0 - 0.35 * uWet) * step(0.5, bald);
        vec3 n = normalize(aNorm);
        float gust = 0.65 + 0.35 * sin(uTime * 2.1 + aRand.y * 6.283 + aRoot.x * 9.0 + aRoot.z * 7.0);
        vec3 inert = cross(aRoot, uLag) * 2.5 - cross(uSpin, cross(uSpin, aRoot)) * 0.6;   // bezwładność przy obrocie bryły
        vec3 bend = uGrav * (1.0 + 1.5 * uWet) + uWind * gust * (1.0 - 0.7 * uWet) + inert;
        vec3 lean = cross(n, vec3(cos(aRand.y * 6.283), 0.3, sin(aRand.y * 6.283))) * 0.25;   // włosy nie stoją idealnie prosto
        vec3 P = aRoot + (n + lean) * L * t + bend * L * t * t + aClump * uWet * t * t * 0.9;
        vec3 Pd = (n + lean) * L + bend * L * 2.0 * t + aClump * uWet * 1.8 * t;
        vec3 tang = normalize(Pd + n * 1e-5);
        vec3 camObj = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, toCam = normalize(camObj - P);
        vec3 side = normalize(cross(tang, toCam) + n * 1e-5);
        float wid = uWidth * (1.0 - 0.85 * t) * (0.8 + 0.4 * aRand.z);
        vec3 objectNormal = normalize(mix(n, toCam, 0.35));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = P + side * position.x * wid;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = ( mapTransform * vec3( aRootUv, 1.0 ) ).xy;\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRoot; varying float vT, vRnd;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= mix(uRoot, 1.0, smoothstep(0.0, 0.35, vT)) * (0.84 + 0.32 * vRnd);');   // ciemno tylko przy samej nasadzie
  };
  m.customProgramCacheKey = () => 'skinkit-strands';
  return m;
}
const MAX_STRANDS = 220000;
// nasady włosów na powierzchni geometrii (losowo według pola trójkątów): pozycja, normalna, UV; kępki — co kilkanaście
// włosów środek kępki, każdy włos zna przesunięcie do najbliższego środka (siatka przestrzenna)
function strandRoots(geometry, d, seed) {
  const pos = geometry.attributes.position, nor = geometry.attributes.normal, uv = geometry.attributes.uv, idx = geometry.index;
  const tri = idx ? idx.count / 3 : pos.count / 3, at = (k) => (idx ? idx.getX(k) : k);
  const cum = new Float64Array(tri), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let area = 0;
  for (let t = 0; t < tri; t++) { a.fromBufferAttribute(pos, at(t * 3)); b.fromBufferAttribute(pos, at(t * 3 + 1)); c.fromBufferAttribute(pos, at(t * 3 + 2)); area += b.sub(a).cross(c.sub(a)).length() / 2; cum[t] = area; }
  const perCm2 = (d.density / 4) ** 2, n = Math.max(100, Math.min(MAX_STRANDS, Math.round(area * 1e4 * perCm2)));
  const r = rng(seed), R = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2), Rd = new Float32Array(n * 4), Cl = new Float32Array(n * 3);
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const x = r() * area; let lo = 0, hi = tri - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    let u1 = r(), u2 = r(); if (u1 + u2 > 1) { u1 = 1 - u1; u2 = 1 - u2; } const w0 = 1 - u1 - u2;
    const i0 = at(lo * 3), i1 = at(lo * 3 + 1), i2 = at(lo * 3 + 2);
    for (let k = 0; k < 3; k++) {
      R[i * 3 + k] = pos.getComponent(i0, k) * w0 + pos.getComponent(i1, k) * u1 + pos.getComponent(i2, k) * u2;
      Nn[i * 3 + k] = nor.getComponent(i0, k) * w0 + nor.getComponent(i1, k) * u1 + nor.getComponent(i2, k) * u2;
    }
    U[i * 2] = uv.getX(i0) * w0 + uv.getX(i1) * u1 + uv.getX(i2) * u2; U[i * 2 + 1] = uv.getY(i0) * w0 + uv.getY(i1) * u1 + uv.getY(i2) * u2;
    Rd[i * 4] = 0.55 + 0.45 * r(); Rd[i * 4 + 1] = r(); Rd[i * 4 + 2] = r(); Rd[i * 4 + 3] = r();
  }
  // kępki: środkiem co 14. włos; siatka o boku długości włosa
  const cell = Math.max(0.002, d.length * 0.6), grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < n; i += 14) { const k = key(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  for (let i = 0; i < n; i++) {
    p.set(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]);
    const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
    let best = -1, bd = Infinity;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const l = grid.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!l) continue;
      for (const j of l) { const e = (R[j * 3] - p.x) ** 2 + (R[j * 3 + 1] - p.y) ** 2 + (R[j * 3 + 2] - p.z) ** 2; if (e < bd) { bd = e; best = j; } }
    }
    if (best >= 0) { q.set(R[best * 3], R[best * 3 + 1], R[best * 3 + 2]).sub(p); Cl[i * 3] = q.x; Cl[i * 3 + 1] = q.y; Cl[i * 3 + 2] = q.z; }
  }
  return { n, area, R, Nn, U, Rd, Cl };
}

// body — metry ciała na całe UV bryły [u, v] (rany i krew raz na ciało; domyślnie kula jak głowa)
export function makeSurface(def0, { res: res0 = 512, body = [1.9, 0.95] } = {}) {
  const res = Math.min(MAX_RES, textureRes(res0)), maps = generate(def0, res), d = maps.def;
  const map = dataTex(maps.albedo, res, true), normalMap = dataTex(normalData(maps), res), rm = dataTex(rmData(maps), res);
  const textures = { map, normalMap, rm };
  // nakładka ran i krwi (bez ran — pusta 1 × 1: bez barwy, włosy wszędzie)
  const inj = injuries(d, { res: textureRes(1024), body }), one = (a) => { const t = new THREE.DataTexture(new Uint8Array(a), 1, 1); t.needsUpdate = true; return t; };
  const injTex = (data, srgb) => { const t = new THREE.DataTexture(data, inj.res, inj.res, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  textures.inj = inj ? injTex(inj.col, true) : one([0, 0, 0, 0]); textures.injN = inj ? injTex(inj.nrm) : one([128, 128, 255, 255]); textures.injR = inj ? injTex(inj.rgh) : one([128, 0, 0, 255]);
  const injU = { tInj: { value: textures.inj }, tInjN: { value: textures.injN }, tInjR: { value: textures.injR } };
  const repeat = new THREE.Vector2(1, 1), reliefU = { value: 0 }, depth = reliefDepth(d);
  let material = null, furU = null, under = null;
  if (d.kind === 'skin') {
    material = new THREE.MeshPhysicalMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, 1), roughnessMap: rm, roughness: 1, metalness: 0,
      sheen: d.scatter * 0.5, sheenColor: new THREE.Color(1, 0.55, 0.45), sheenRoughness: 0.6, clearcoat: d.oil * 0.25, clearcoatRoughness: 0.35 });
    if (d.relief === 'relief') addRelief(material, reliefU);
  } else if (d.kind === 'fur') {
    const st = maps.strand; textures.strand = dataTex(st.data, st.res, false, { nearest: true });
    furU = { uLen: { value: d.length }, uTime: { value: 0 }, uWet: { value: d.wet }, uStrandRep: { value: new THREE.Vector2(1, 1) }, uWidth: { value: 0.0006 },
      uGrav: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3() }, uSpin: { value: new THREE.Vector3() }, uLag: { value: new THREE.Vector3() },
      tStrand: { value: textures.strand }, uRoot: { value: maps.underColor } };
    material = d.furMode === 'strands' ? strandMaterial(map, furU) : furMaterial(map, textures.strand, furU);
    under = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, color: new THREE.Color().setScalar(maps.underColor) });   // skóra pod sierścią
    wetten(under, d.wet); addInjuries(under, injU);
  } else if (d.kind === 'feathers') {
    material = new THREE.MeshPhysicalMaterial({ map, normalMap, roughnessMap: rm, roughness: 1, metalness: 0, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(1, 1, 1),
      iridescence: d.iridescence, iridescenceIOR: 1.6, iridescenceThicknessRange: [260, 720], anisotropy: 0.35 });
    if (d.relief === 'relief') addRelief(material, reliefU);
  } else {
    material = new THREE.MeshPhysicalMaterial({ map, normalMap, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1,
      clearcoat: d.scaleType === 'fish' ? 0.2 : d.shine * 0.5, clearcoatRoughness: 0.25, iridescence: d.scaleType === 'fish' ? d.shine * 0.6 : 0, iridescenceIOR: 1.5, iridescenceThicknessRange: [200, 600] });
    if (d.relief === 'relief') addRelief(material, reliefU);
  }
  addInjuries(material, injU, { uvFrom: d.kind === 'fur' && d.furMode === 'strands' ? 'aRootUv' : 'uv' });
  if (d.kind === 'skin' && d.scatter > 0) translucent(material, { amount: d.scatter * 0.45, tint: [1.1, 0.55, 0.45] });   // czerwone przeświecanie pod światło
  wetten(material, d.wet);
  const dressed = new Set();
  // powtórzenia mapy włosów na całe UV bryły: gęstość [na cm] × 100 × kafelek / 256 włosów w mapie, razy powtórzenia kafelka
  const strandRep = (d.density * 100 * d.tile) / 256;
  function setRepeatAll(u, v) {
    if (!Number.isFinite(u) || !Number.isFinite(v) || u <= 0 || v <= 0) throw new Error('SkinKit.setRepeat: two positive numbers');
    repeat.set(u, v);
    for (const t of [map, normalMap, rm]) t.repeat.set(u, v);
    if (furU) furU.uStrandRep.value.set(strandRep * u, strandRep * v);
    reliefU.value = depth / d.tile;   // jednostka UV mapy = jeden kafelek
  }
  function dress(geometry) {
    if (!geometry || !geometry.isBufferGeometry || !geometry.attributes.uv || !geometry.attributes.normal) throw new Error('SkinKit.dress: a BufferGeometry with normal and uv');
    const group = new THREE.Group(), base = new THREE.Mesh(geometry, under || material);
    base.castShadow = base.receiveShadow = true; group.add(base);
    let hair = null, sg = null, nNow = 0, nFull = 0, roots = null;
    const q = new THREE.Quaternion(), g = new THREE.Vector3(), w = new THREE.Vector3(), wp = new THREE.Vector3();
    // bezwładność: obrót bryły (z różnicy orientacji między klatkami) i ciężar w jej układzie przez tłumioną sprężynę —
    // włosy zostają w tyle, gdy bryła rusza, dobijają, gdy staje, kołyszą się, gdy zmienia się kierunek ciężaru
    const qPrev = new THREE.Quaternion(), qNow = new THREE.Quaternion(), dq = new THREE.Quaternion(), om = new THREE.Vector3();
    const spin = new THREE.Vector3(), spinV = new THREE.Vector3(), gS = new THREE.Vector3(), gV = new THREE.Vector3(), tmp = new THREE.Vector3();
    let first = true;
    const spring = (x, v, target, dt, k = 70, c = 7) => { tmp.copy(target).sub(x).multiplyScalar(k).addScaledVector(v, -c); v.addScaledVector(tmp, dt); x.addScaledVector(v, dt); };
    function setCount(k) {
      if (!hair || k === nNow) return;
      nNow = k;
      if (d.furMode === 'layers') { const a = sg.attributes.aShell; for (let i = 0; i < k; i++) a.array[i] = (i + 1) / k; a.needsUpdate = true; }
      hair.count = k;   // włosy: losowa kolejność — pierwsze k to równy rzadszy zestaw
    }
    if (d.kind === 'fur' && d.furMode === 'layers') {
      // geometria powłok: kopia z warstwą jako atrybutem instancji (oryginał zostaje zwykły — bryła pod sierścią)
      sg = geometry.clone(); sg.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(d.shells), 1));
      hair = new THREE.InstancedMesh(sg, material, d.shells); nFull = d.shells;
    } else if (d.kind === 'fur') {
      roots = strandRoots(geometry, d, d.seed * 7 + 3);
      sg = new THREE.PlaneGeometry(1, 1, 1, 6); sg.translate(0, 0.5, 0);
      sg.setAttribute('aRoot', new THREE.InstancedBufferAttribute(roots.R, 3)); sg.setAttribute('aNorm', new THREE.InstancedBufferAttribute(roots.Nn, 3));
      sg.setAttribute('aRootUv', new THREE.InstancedBufferAttribute(roots.U, 2)); sg.setAttribute('aRand', new THREE.InstancedBufferAttribute(roots.Rd, 4));
      sg.setAttribute('aClump', new THREE.InstancedBufferAttribute(roots.Cl, 3));
      hair = new THREE.InstancedMesh(sg, material, roots.n); nFull = roots.n;
      // szerokość wstęgi: z odstępu między włosami (gęsto — cienkie), 0,2…1,6 mm
      furU.uWidth.value = clamp(Math.sqrt(roots.area / roots.n) * 0.7, 0.0002, 0.0016);
    }
    if (hair) { hair.frustumCulled = false; hair.receiveShadow = true; hair.castShadow = false; group.add(hair); nNow = -1; setCount(nFull); }
    const item = {
      object: group,
      // krok: czas (wiatr), wersja daleka (mniej warstw albo włosów z odległości), grawitacja i wiatr w układzie bryły
      update(dt = 0, camera = null, { wind = [0, 0, 0] } = {}) {
        if (!hair) return;
        furU.uTime.value += dt;
        if (camera) {
          group.getWorldPosition(wp); const dist = camera.position.distanceTo(wp);
          const k = dist < 4 ? 1 : dist < 12 ? 0.5 : 0.25;
          setCount(Math.max(d.furMode === 'layers' ? 3 : 100, Math.round(nFull * k)));
        }
        base.getWorldQuaternion(qNow); q.copy(qNow).invert();
        g.set(0, -d.droop * 1.4, 0).applyQuaternion(q);
        if (first || !(dt > 0)) { if (first) { gS.copy(g); qPrev.copy(qNow); first = false; } }
        else {
          dq.copy(qNow).multiply(qPrev.invert()); qPrev.copy(qNow);
          if (dq.w < 0) { dq.x = -dq.x; dq.y = -dq.y; dq.z = -dq.z; dq.w = -dq.w; }
          const s2 = Math.sqrt(1 - Math.min(1, dq.w * dq.w)), ang = 2 * Math.acos(Math.min(1, dq.w));
          om.set(dq.x, dq.y, dq.z).multiplyScalar(s2 > 1e-6 ? ang / s2 / dt : 0).applyQuaternion(q);   // prędkość kątowa w układzie bryły
          const sdt = Math.min(dt, 1 / 30); spring(spin, spinV, om, sdt); spring(gS, gV, g, sdt);
          furU.uLag.value.copy(om).sub(spin).clampLength(0, 6);
          furU.uSpin.value.copy(spin).clampLength(0, 6);
        }
        furU.uGrav.value.copy(gS);
        w.set(wind[0], wind[1], wind[2]).multiplyScalar(0.06).applyQuaternion(q); furU.uWind.value.copy(w);
      },
      get shells() { return d.furMode === 'layers' ? nNow : 0; },
      get strands() { return d.furMode === 'strands' && hair ? nNow : 0; },
      setRepeat: setRepeatAll,
      dispose() { dressed.delete(item); if (sg) sg.dispose(); if (hair) hair.dispose(); },
    };
    dressed.add(item);
    return item;
  }
  setRepeatAll(1, 1);
  return {
    def: d, maps, textures, material, depth,
    dress, setRepeat: setRepeatAll,
    dispose() { for (const it of [...dressed]) it.dispose(); material.dispose(); if (under) under.dispose(); Object.values(textures).forEach((t) => t.dispose()); },
  };
}

// podglądy map jako canvas 2D (okno Mapy w laboratorium, eksport PNG)
export function canvases(m) {
  const mk = (res, fill) => { const c = document.createElement('canvas'); c.width = c.height = res; const g = c.getContext('2d'), img = g.createImageData(res, res); fill(img.data); g.putImageData(img, 0, 0); return c; };
  const gray = (src) => (dst) => { for (let i = 0; i < src.length; i++) { dst[i * 4] = dst[i * 4 + 1] = dst[i * 4 + 2] = clamp(src[i]) * 255; dst[i * 4 + 3] = 255; } };
  const out = { albedo: mk(m.res, (dst) => { dst.set(m.albedo); for (let i = 3; i < dst.length; i += 4) dst[i] = 255; }), normal: mk(m.res, (dst) => dst.set(normalData(m))), rough: mk(m.res, gray(m.rough)), metal: mk(m.res, gray(m.metal)) };
  if (m.strand) out.strand = mk(m.strand.res, (dst) => { const s = m.strand.data; for (let i = 0; i < s.length; i += 4) { dst[i] = dst[i + 1] = dst[i + 2] = s[i]; dst[i + 3] = 255; } });
  return out;
}
