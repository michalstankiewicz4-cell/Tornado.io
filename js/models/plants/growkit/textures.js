// GrowKit — tekstury liczone w przeglądarce (bez plików): kora — warstwy z MatKit (js/render/materials/bark.js: dąb
// młody i stary, lagerstremia, brzoza z grubą korą u nasady), tu z nich tekstury i mapa normalnych z wysokości; liść dębu szypułkowego (odwrotnie jajowaty, 4–6 par zaokrąglonych płatów, uszka u nasady,
// bardzo krótki ogonek) — jasny w odcieniach szarości (kolor nadaje instancja: wiosna, lato, jesień), z żyłkami w mapie
// normalnych. Wszystkie wzory powtarzalne (torus), z ziarnem.
import * as THREE from '../../../../vendor/three/three.module.js';
import { lcg } from '../../../core/rng.js';
import { barkLayers } from '../../../render/materials/bark.js';   // kora: MatKit

function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
// szum wartości powtarzalny na torusie o okresie P komórek
function tileNoise(P, seed) {
  const r = lcg(seed), g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = (i, j) => g[(((j % P) + P) % P) * P + (((i % P) + P) % P)];
    return (a(xi, yi) * (1 - sx) + a(xi + 1, yi) * sx) * (1 - sy) + (a(xi, yi + 1) * (1 - sx) + a(xi + 1, yi + 1) * sx) * sy;
  };
}
// mapa normalnych z wysokości (powtarzalna), siła s
function normalFrom(H, W, Hh, s) {
  const [c, g] = cnv(W, Hh), d = g.createImageData(W, Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const h = (i, j) => H[(((j + Hh) % Hh) * W) + ((i + W) % W)];
    const dx = (h(x + 1, y) - h(x - 1, y)) * s, dy = (h(x, y + 1) - h(x, y - 1)) * s, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
    d.data[o] = (-dx / l * 0.5 + 0.5) * 255; d.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; d.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; d.data[o + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}
function tex(c, srgb) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// warstwa kory z MatKit → { map, normal } (mapa normalnych z wysokości, siła warstwy — jak dotąd)
function layerTex(L) {
  const [c, g] = cnv(L.W, L.H); g.putImageData(new ImageData(L.rgba, L.W, L.H), 0, 0);
  return { map: tex(c, true), normal: tex(normalFrom(L.height, L.W, L.H, L.ns), false) };
}
let _oakBark = null;
/** Kora dębu: { old: { map, normal }, young: { map, normal } } — stara: kafel 1024 px ≈ 0,25 m obwodu × 0,5 m wzdłuż. */
export function oakBark() {
  if (_oakBark) return _oakBark;
  const L = barkLayers('oak'), out = {};   // warstwy kory z MatKit (js/render/materials/bark.js)
  for (const k of Object.keys(L)) out[k] = layerTex(L[k]);
  return (_oakBark = out);
}

let _leaf = null;
/** Liść dębu szypułkowego: { map (jasny, przezroczysty poza blaszką), normal }; nasada na dole (v = 0), wierzchołek u góry. */
export function oakLeaf() {
  if (_leaf) return _leaf;
  const S = 512, [c, g] = cnv(S, S), [hc, hg] = cnv(S, S);
  const cx = S / 2, y0 = S * 0.97, L = S * 0.93, Wm = S * 0.27;
  // połowa szerokości blaszki w miejscu s (0 nasada, 1 wierzchołek): odwrotnie jajowata, płaty (zatoki do ~45 %)
  const NL = 5;
  const env = (s) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(s, 0.82))), 0.75) * (0.62 + 0.38 * s);
  const lobe = (s, ph) => 0.58 + 0.42 * Math.pow(Math.abs(Math.cos(Math.PI * (s * NL + ph))), 0.55);
  const half = (s, ph) => {
    if (s < 0.05) return Wm * 0.05;                                       // ogonek
    let w = Wm * env((s - 0.05) / 0.95) * lobe((s - 0.05) / 0.95, ph);
    if (s < 0.13) w = Math.max(w, Wm * 0.22 * Math.sin(Math.PI * (s - 0.05) / 0.08));   // uszka u nasady
    return w;
  };
  const N = 220, left = [], right = [];
  for (let i = 0; i <= N; i++) { const s = i / N, y = y0 - s * L; left.push([cx - half(s, 0.18), y]); right.push([cx + half(s, 0.32), y]); }
  const path = (ctx) => { ctx.beginPath(); ctx.moveTo(cx, y0); for (const [x, y] of right) ctx.lineTo(x, y); for (let i = left.length - 1; i >= 0; i--) ctx.lineTo(left[i][0], left[i][1]); ctx.closePath(); };
  // blaszka: jasna, lekko ciemniejsza przy brzegu; kolor z instancji
  path(g); const gr = g.createLinearGradient(0, y0, 0, y0 - L); gr.addColorStop(0, '#d8dcc8'); gr.addColorStop(0.6, '#e6ead6'); gr.addColorStop(1, '#d4d8c2');
  g.fillStyle = gr; g.fill();
  g.save(); path(g); g.clip(); g.lineWidth = 10; g.strokeStyle = 'rgba(110,120,90,0.35)'; path(g); g.stroke(); g.restore();
  // wysokość: blaszka lekko wypukła między żyłkami, żyłki wypukłe
  hg.fillStyle = '#000'; hg.fillRect(0, 0, S, S); path(hg); hg.fillStyle = '#606060'; hg.fill();
  const vein = (ctx, x0, yy0, x1, yy1, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, yy0); ctx.quadraticCurveTo((x0 + x1) / 2, (yy0 + yy1) / 2 - 6, x1, yy1); ctx.stroke(); };
  g.save(); path(g); g.clip(); hg.save(); path(hg); hg.clip();
  vein(g, cx, y0, cx, y0 - L * 0.96, 6, 'rgba(250,252,232,0.85)'); vein(hg, cx, y0, cx, y0 - L * 0.96, 7, '#fff');
  for (let k = 0; k < NL; k++) for (const side of [-1, 1]) {   // żyłki boczne do szczytów płatów
    const sL = 0.05 + 0.95 * ((k + (side < 0 ? 0.82 : 0.68)) / NL), sB = Math.max(0.08, sL - 0.12);
    if (sL > 0.97) continue;
    const yB = y0 - sB * L, yT = y0 - sL * L, xT = cx + side * half(sL, side < 0 ? 0.18 : 0.32) * 0.9;
    vein(g, cx, yB, xT, yT, 3, 'rgba(246,250,226,0.7)'); vein(hg, cx, yB, xT, yT, 4, '#d0d0d0');
  }
  g.restore(); hg.restore();
  // drobna faktura blaszki
  const d = hg.getImageData(0, 0, S, S), H = new Float32Array(S * S), r = lcg(77);
  for (let i = 0; i < S * S; i++) H[i] = d.data[i * 4] / 255 + (r() - 0.5) * 0.03;
  const map = tex(c, true); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const normal = tex(normalFrom(H, S, S, 2.5), false); normal.wrapS = normal.wrapT = THREE.ClampToEdgeWrapping;
  return (_leaf = { map, normal });
}

let _crapeBark = null;
/** Kora lagerstremii: gładka, łuszcząca się cienkimi płatami — plamy kremowe, cynamonowe, szare i szarozielone
 *  (stara kora odpada co lato, pod nią jaśniejsza); młode pędy czerwonobrązowe. Ten sam układ co oakBark(). */
export function crapeBark() {
  if (_crapeBark) return _crapeBark;
  const L = barkLayers('crape'), out = {};   // warstwy kory z MatKit (js/render/materials/bark.js)
  for (const k of Object.keys(L)) out[k] = layerTex(L[k]);
  return (_crapeBark = out);
}

let _crapeLeaf = null;
/** Liść lagerstremii: eliptyczny, całobrzegi, krótki ogonek, nerwacja pierzasta; jak oakLeaf() — jasny, barwa z instancji. */
export function crapeLeaf() {
  if (_crapeLeaf) return _crapeLeaf;
  const S = 512, [c, g] = cnv(S, S), [hc, hg] = cnv(S, S);
  const cx = S / 2, y0 = S * 0.97, L = S * 0.93, Wm = S * 0.24;
  const half = (s) => (s < 0.04 ? Wm * 0.04 : Wm * Math.pow(Math.sin(Math.PI * Math.pow((s - 0.04) / 0.96, 0.9)), 0.85));
  const N = 160, pts = []; for (let i = 0; i <= N; i++) { const s = i / N; pts.push([half(s), y0 - s * L]); }
  const path = (ctx) => { ctx.beginPath(); ctx.moveTo(cx, y0); for (const [w, y] of pts) ctx.lineTo(cx + w, y); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(cx - pts[i][0], pts[i][1]); ctx.closePath(); };
  path(g); g.fillStyle = '#e2e6d2'; g.fill();
  g.save(); path(g); g.clip(); g.lineWidth = 8; g.strokeStyle = 'rgba(110,120,90,0.3)'; path(g); g.stroke(); g.restore();
  hg.fillStyle = '#000'; hg.fillRect(0, 0, S, S); path(hg); hg.fillStyle = '#606060'; hg.fill();
  const vein = (ctx, x0, yy0, x1, yy1, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, yy0); ctx.quadraticCurveTo((x0 + x1) / 2, (yy0 + yy1) / 2 - 8, x1, yy1); ctx.stroke(); };
  g.save(); path(g); g.clip(); hg.save(); path(hg); hg.clip();
  vein(g, cx, y0, cx, y0 - L * 0.97, 5, 'rgba(250,252,232,0.8)'); vein(hg, cx, y0, cx, y0 - L * 0.97, 6, '#fff');
  for (let k = 1; k <= 7; k++) for (const side of [-1, 1]) {
    const sB = k / 8.5, sT = Math.min(0.97, sB + 0.12), yB = y0 - sB * L, yT = y0 - sT * L, xT = cx + side * half(sT) * 0.85;
    vein(g, cx, yB, xT, yT, 2.5, 'rgba(246,250,226,0.6)'); vein(hg, cx, yB, xT, yT, 3, '#c8c8c8');
  }
  g.restore(); hg.restore();
  const d = hg.getImageData(0, 0, S, S), H = new Float32Array(S * S), r = lcg(78);
  for (let i = 0; i < S * S; i++) H[i] = d.data[i * 4] / 255 + (r() - 0.5) * 0.03;
  const map = tex(c, true); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const normal = tex(normalFrom(H, S, S, 2.5), false); normal.wrapS = normal.wrapT = THREE.ClampToEdgeWrapping;
  return (_crapeLeaf = { map, normal });
}

let _floret = null;
/** Wiecha kwiatów (kwiatki pomarszczone jak krepina): jasna — barwa z instancji; przezroczysta między kwiatkami. */
export function floretMap() {
  if (_floret) return _floret;
  const S = 256, [c, g] = cnv(S, S), r = lcg(91);
  g.clearRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = r() * S, R = 10 + r() * 12;
    for (let p = 0; p < 6; p++) {   // sześć płatków na pazurkach, pomarszczone
      const a = p / 6 * Math.PI * 2 + r() * 0.4, px = x + Math.cos(a) * R * 0.55, py = y + Math.sin(a) * R * 0.55;
      g.fillStyle = `rgba(${235 + r() * 20},${225 + r() * 25},${225 + r() * 25},1)`;
      g.beginPath(); g.ellipse(px, py, R * 0.42, R * 0.32, a, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(250,230,120,1)'; g.beginPath(); g.arc(x, y, R * 0.18, 0, Math.PI * 2); g.fill();
  }
  const map = tex(c, true);
  return (_floret = map);
}

// ---------- liść z parametrów (wspólny dla gatunków: species.js → look.leafShape jako obiekt) ----------
// o: { shape: 'elliptic' | 'ovate' | 'rhombic' | 'deltoid' | 'lanceolate' | 'linear' | 'cordate', petiole (ułamek
//   długości), teeth: { n, depth, double } (ząbki skierowane ku wierzchołkowi; double — co drugi większy),
//   lobes: { n, depth, spines } (wcięcia klapowane, kolce na końcach klap), veins (pary nerwów bocznych; 0 —
//   nerwy równoległe, jak u traw), seed }. Blaszka na całą szerokość tekstury — proporcje daje model (look.leafAspect).
const _leaves = new Map();
export function makeLeaf(o) {
  const key = JSON.stringify(o);
  if (_leaves.has(key)) return _leaves.get(key);
  const S = 512, [c, g] = cnv(S, S), [hc, hg] = cnv(S, S), r = lcg(o.seed || 5);
  const cx = S / 2, pet = o.petiole || 0, y0 = S * 0.985, L = S * 0.97, W = S * 0.47;
  const base = (s) => {
    switch (o.shape) {
      case 'rhombic': return s < 0.4 ? Math.pow(s / 0.4, 0.8) : Math.pow((1 - s) / 0.6, 1.1);
      case 'deltoid': return s < 0.18 ? Math.pow(s / 0.18, 0.6) : Math.pow((1 - s) / 0.82, 1.05);
      case 'ovate': return Math.pow(Math.sin(Math.PI * Math.pow(s, 0.7)), 0.85);
      case 'lanceolate': return Math.pow(Math.sin(Math.PI * Math.pow(s, 0.55)), 1.3);
      case 'linear': return Math.min(1, s / 0.04) * Math.pow(1 - Math.pow(s, 4), 0.6);
      case 'cordate': return Math.pow(Math.sin(Math.PI * Math.pow(s, 0.62)), 0.75) * (1 + 0.3 * Math.exp(-Math.pow((s - 0.1) / 0.09, 2)));
      default: return Math.pow(Math.sin(Math.PI * s), 0.9);
    }
  };
  const T = o.teeth, Lb = o.lobes;
  const half = (s) => {
    if (s < pet) return W * 0.03;
    const b = (s - pet) / (1 - pet);
    let w = W * base(b);
    if (Lb) w *= 1 - Lb.depth * (1 - Math.pow(Math.abs(Math.cos(Math.PI * b * Lb.n)), 0.5));
    if (T) { const fr = (b * T.n) % 1, big = T.double && Math.floor(b * T.n) % 2 === 0 ? 1.8 : 1; w -= W * T.depth * big * fr * Math.min(1, b * 8) * Math.min(1, (1 - b) * 8); }
    return Math.max(W * 0.004, w);
  };
  if (o.pinnate) return pinnateLeaf(o, key, base, T);
  const N = 400, pts = []; for (let i = 0; i <= N; i++) { const s = i / N; pts.push([half(s), y0 - s * L]); }
  const path = (ctx) => { ctx.beginPath(); ctx.moveTo(cx, y0); for (const [w, y] of pts) ctx.lineTo(cx + w, y); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(cx - pts[i][0], pts[i][1]); ctx.closePath(); };
  path(g); g.fillStyle = '#e2e6d2'; g.fill();
  g.save(); path(g); g.clip(); g.lineWidth = 6; g.strokeStyle = 'rgba(110,120,90,0.3)'; path(g); g.stroke(); g.restore();
  hg.fillStyle = '#000'; hg.fillRect(0, 0, S, S); path(hg); hg.fillStyle = '#606060'; hg.fill();
  const vein = (ctx, x0, a0, x1, a1, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, a0); ctx.quadraticCurveTo((x0 + x1) / 2, (a0 + a1) / 2 - 6, x1, a1); ctx.stroke(); };
  g.save(); path(g); g.clip(); hg.save(); path(hg); hg.clip();
  vein(g, cx, y0, cx, y0 - L * 0.97, 5, 'rgba(250,252,232,0.8)'); vein(hg, cx, y0, cx, y0 - L * 0.97, 6, '#fff');
  const nv = o.veins ?? 6;
  if (nv) for (let k = 1; k <= nv; k++) for (const side of [-1, 1]) {
    const sB = pet + (1 - pet) * k / (nv + 1.5), sT = Math.min(0.97, sB + 0.1), xT = cx + side * half(sT) * 0.9;
    vein(g, cx, y0 - sB * L, xT, y0 - sT * L, 2.5, 'rgba(246,250,226,0.6)'); vein(hg, cx, y0 - sB * L, xT, y0 - sT * L, 3, '#c8c8c8');
  } else for (let k = -3; k <= 3; k++) if (k) {   // nerwy równoległe (trawy, tulipan)
    const xs = (s) => cx + half(s) * k / 4;
    g.strokeStyle = 'rgba(246,250,226,0.35)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 60; i++) { const s = pet + (1 - pet) * i / 60; i ? g.lineTo(xs(s), y0 - s * L) : g.moveTo(xs(s), y0 - s * L); } g.stroke();
  }
  if (Lb && Lb.spines) {   // kolce na końcach klap
    g.strokeStyle = 'rgba(240,236,200,1)'; g.lineWidth = 3;
    for (let k = 0; k <= Lb.n; k++) { const b = Math.min(0.98, (k + 0.02) / Lb.n), s = pet + b * (1 - pet), y = y0 - s * L, w = half(s); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * w * 0.95, y); g.lineTo(cx + sd * (w + W * 0.12), y - L * 0.03); g.stroke(); } }
  }
  g.restore(); hg.restore();
  const d = hg.getImageData(0, 0, S, S), H = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) H[i] = d.data[i * 4] / 255 + (r() - 0.5) * 0.03;
  const map = tex(c, true); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const normal = tex(normalFrom(H, S, S, 2.5), false); normal.wrapS = normal.wrapT = THREE.ClampToEdgeWrapping;
  const out = { map, normal }; _leaves.set(key, out);
  return out;
}

// liść złożony nieparzystopierzasty (róża): osadka z pairs parami listków i listkiem szczytowym; listki z kształtu shape
// i ząbków teeth jak liść pojedynczy; o.pinnate: { pairs, size (długość listka / długość liścia), angle (stopnie) }
function pinnateLeaf(o, key, base, T) {
  const S = 512, [c, g] = cnv(S, S), [hc, hg] = cnv(S, S), r = lcg(o.seed || 5), P = o.pinnate;
  const cx = S / 2, y0 = S * 0.985, L = S * 0.96, ll = L * (P.size || 0.34), lw = ll * (P.width || 0.32), pet = o.petiole || 0.15;
  const half = (b) => { let w = lw * base(b); if (T) { const fr = (b * T.n) % 1; w -= lw * T.depth * 2 * fr * Math.min(1, b * 8) * Math.min(1, (1 - b) * 6); } return Math.max(lw * 0.01, w); };
  const leaflet = (ctx, x, y, ang, sc) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(0, 0);
    for (let i = 0; i <= 60; i++) { const b = i / 60; ctx.lineTo(half(b) * sc, -b * ll * sc); }
    for (let i = 60; i >= 0; i--) { const b = i / 60; ctx.lineTo(-half(b) * sc, -b * ll * sc); }
    ctx.closePath(); ctx.restore();
  };
  hg.fillStyle = '#000'; hg.fillRect(0, 0, S, S);
  const top = y0 - L + ll, n = P.pairs, ang = (P.angle || 55) * Math.PI / 180, items = [];
  for (let k = 0; k < n; k++) { const y = y0 - L * pet - (y0 - L * pet - top) * (k + 0.5) / (n + 0.2), sc = 0.8 + 0.2 * (k + 1) / n; items.push([cx, y, -ang, sc], [cx, y, ang, sc]); }
  items.push([cx, top, 0, 1]);
  for (const [ctx, col, w] of [[g, 'rgba(226,230,210,1)', 0], [hg, '#606060', 0]]) {
    ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, top); ctx.stroke();   // osadka
    for (const [x, y, a, sc] of items) { leaflet(ctx, x, y, a, sc); ctx.fillStyle = col; ctx.fill(); }
  }
  // nerwy listków
  for (const [x, y, a, sc] of items) {
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = 'rgba(250,252,232,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -ll * sc * 0.95); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(246,250,226,0.5)';
    for (let k = 1; k <= 5; k++) for (const sd of [-1, 1]) { const b = k / 6.5; g.beginPath(); g.moveTo(0, -b * ll * sc); g.lineTo(sd * half(Math.min(0.97, b + 0.1)) * sc * 0.85, -(b + 0.1) * ll * sc); g.stroke(); }
    g.restore();
    hg.save(); hg.translate(x, y); hg.rotate(a); hg.strokeStyle = '#fff'; hg.lineWidth = 4; hg.beginPath(); hg.moveTo(0, 0); hg.lineTo(0, -ll * sc * 0.95); hg.stroke(); hg.restore();
  }
  const d = hg.getImageData(0, 0, S, S), H = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) H[i] = d.data[i * 4] / 255 + (r() - 0.5) * 0.03;
  const map = tex(c, true); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const normal = tex(normalFrom(H, S, S, 2.5), false); normal.wrapS = normal.wrapT = THREE.ClampToEdgeWrapping;
  const out = { map, normal }; _leaves.set(key, out);
  return out;
}

let _birchBark = null;
/** Kora brzozy: stara — biała, z poziomymi czarnymi przetchlinkami (kreski) i łuszczącymi się płatami; młoda — czerwonobrązowa,
 *  z brodawkami; gruba u nasady (rough) — czarna, głęboko spękana. { old, young, rough } jak oakBark(). */
export function birchBark() {
  if (_birchBark) return _birchBark;
  const L = barkLayers('birch'), out = {};   // warstwy kory z MatKit (js/render/materials/bark.js)
  for (const k of Object.keys(L)) out[k] = layerTex(L[k]);
  return (_birchBark = out);
}

let _herb = null;
/** Łodyga rośliny zielnej: zielona, z podłużnymi żyłkami (młoda i „stara” ta sama, suchą daje barwa dryTint). */
export function herbStem() {
  if (_herb) return _herb;
  const w = 256, hy = new Float32Array(w * w), [c, g] = cnv(w, w), d = g.createImageData(w, w), m1 = tileNoise(32, 81), m2 = tileNoise(64, 82);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w, rib = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 12), st = m1(u * 32, v * 2) - 0.5, fine = m2(u * 64, v * 64) - 0.5;
    hy[y * w + x] = rib * 0.25 + st * 0.05;
    const o = (y * w + x) * 4; d.data[o] = 92 + rib * 18 + fine * 10; d.data[o + 1] = 128 + rib * 20 + st * 14; d.data[o + 2] = 58 + rib * 8; d.data[o + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const m = { map: tex(c, true), normal: tex(normalFrom(hy, w, w, 2), false) };
  return (_herb = { old: m, young: m });
}
