// GrowKit — tekstury liczone w przeglądarce (bez plików): kora dębu młoda (gładka, oliwkowoszara, przetchlinki)
// i stara (głębokie podłużne bruzdy, listwy łamane poprzecznie na płyty, porosty na grzbietach) — barwa i mapa normalnych
// z jednej mapy wysokości; liść dębu szypułkowego (odwrotnie jajowaty, 4–6 par zaokrąglonych płatów, uszka u nasady,
// bardzo krótki ogonek) — jasny w odcieniach szarości (kolor nadaje instancja: wiosna, lato, jesień), z żyłkami w mapie
// normalnych. Wszystkie wzory powtarzalne (torus), z ziarnem.
import * as THREE from '../../../../vendor/three/three.module.js';
import { lcg } from '../../../core/rng.js';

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

let _bark = null;
/** Kora dębu: { old: { map, normal }, young: { map, normal } } — stara: kafel 1024 px ≈ 0,25 m obwodu × 0,5 m wzdłuż. */
export function oakBark() {
  if (_bark) return _bark;
  // stara kora
  const W = 1024, H = 1024, h = new Float32Array(W * H), [c, g] = cnv(W, H), d = g.createImageData(W, H);
  const n1 = tileNoise(16, 11), n2 = tileNoise(64, 12), n3 = tileNoise(8, 13), nl = tileNoise(12, 14), nc = tileNoise(32, 15);
  const RIDGES = 5;   // listew na szerokość kafla
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const warp = (n3(u * 8, v * 8) - 0.5) * 0.9 + (n1(u * 16, v * 16) - 0.5) * 0.25;
    const xr = u * RIDGES + warp, col = Math.floor(xr), fr = xr - col;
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
  g.putImageData(d, 0, 0);
  const old = { map: tex(c, true), normal: tex(normalFrom(h, W, H, 6), false) };
  // młoda kora: gładka, oliwkowoszara, podłużne smugi i jasne poprzeczne przetchlinki
  const w = 512, hy = new Float32Array(w * w), [c2, g2] = cnv(w, w), d2 = g2.createImageData(w, w);
  const m1 = tileNoise(32, 21), m2 = tileNoise(8, 22), m3 = tileNoise(64, 23);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w;
    const streak = m1(u * 32, v * 4) - 0.5, len = m3(u * 64, v * 16);
    const lent = len > 0.8 ? (len - 0.8) * 5 : 0;
    const hh = streak * 0.15 + lent * 0.6 + (m2(u * 8, v * 8) - 0.5) * 0.1;
    hy[y * w + x] = hh;
    let R = 124 + streak * 26 + (m2(u * 8, v * 8) - 0.5) * 18, G = 120 + streak * 24, B = 100 + streak * 18;
    R += lent * 70; G += lent * 50; B += lent * 30;
    const o = (y * w + x) * 4; d2.data[o] = R; d2.data[o + 1] = G; d2.data[o + 2] = B; d2.data[o + 3] = 255;
  }
  g2.putImageData(d2, 0, 0);
  const young = { map: tex(c2, true), normal: tex(normalFrom(hy, w, w, 3), false) };
  return (_bark = { old, young });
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
  const W = 1024, h = new Float32Array(W * W), [c, g] = cnv(W, W), d = g.createImageData(W, W);
  const n1 = tileNoise(6, 31), n2 = tileNoise(12, 32), n3 = tileNoise(48, 33), n4 = tileNoise(4, 34);
  const COLS = [[226, 212, 186], [182, 112, 66], [150, 146, 134], [128, 136, 112], [204, 150, 104]];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    // płaty wydłużone wzdłuż pnia: szum rozciągnięty w pionie, progi dzielą korę na plamy
    const a = n1(u * 6, v * 3 + (n4(u * 4, v * 4) - 0.5) * 0.8), b = n2(u * 12, v * 6);
    const layer = Math.min(4, Math.floor((a * 0.75 + b * 0.25) * 6.2 - 0.6));
    const k = Math.max(0, layer), col = COLS[k], edge = Math.abs(((a * 0.75 + b * 0.25) * 6.2 - 0.6) - Math.round((a * 0.75 + b * 0.25) * 6.2 - 0.6));
    const fine = (n3(u * 48, v * 24) - 0.5);
    h[y * W + x] = k * 0.06 + fine * 0.05 - Math.exp(-edge * 40) * 0.04;
    const shade = 1 + fine * 0.12 - Math.exp(-edge * 30) * 0.18;
    const o = (y * W + x) * 4; d.data[o] = col[0] * shade; d.data[o + 1] = col[1] * shade; d.data[o + 2] = col[2] * shade; d.data[o + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const old = { map: tex(c, true), normal: tex(normalFrom(h, W, W, 3), false) };
  const w = 256, hy = new Float32Array(w * w), [c2, g2] = cnv(w, w), d2 = g2.createImageData(w, w), m1 = tileNoise(16, 41), m2 = tileNoise(64, 42);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w, st = m1(u * 16, v * 4) - 0.5, fine = m2(u * 64, v * 64) - 0.5;
    hy[y * w + x] = st * 0.1 + fine * 0.05;
    const o = (y * w + x) * 4; d2.data[o] = 136 + st * 30 + fine * 14; d2.data[o + 1] = 84 + st * 18; d2.data[o + 2] = 62 + st * 12; d2.data[o + 3] = 255;
  }
  g2.putImageData(d2, 0, 0);
  const young = { map: tex(c2, true), normal: tex(normalFrom(hy, w, w, 2), false) };
  return (_crapeBark = { old, young });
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

let _birch = null;
/** Kora brzozy: stara — biała, z poziomymi czarnymi przetchlinkami (kreski) i łuszczącymi się płatami; młoda — czerwonobrązowa,
 *  z brodawkami; gruba u nasady (rough) — czarna, głęboko spękana. { old, young, rough } jak oakBark(). */
export function birchBark() {
  if (_birch) return _birch;
  const W = 1024, h = new Float32Array(W * W), [c, g] = cnv(W, W), d = g.createImageData(W, W);
  const n1 = tileNoise(8, 51), n2 = tileNoise(32, 52), n3 = tileNoise(64, 53), nl = tileNoise(16, 54);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    // przetchlinki: krótkie poziome kreski (wzdłuż obwodu = u), gęste rzędy
    const row = (v * 26 + (n1(u * 8, v * 8) - 0.5) * 0.6) % 1, lenX = nl(u * 16, Math.floor(v * 26) * 3.7);
    const lent = Math.exp(-Math.pow((row - 0.5) / 0.05, 2)) * (lenX > 0.62 ? 1 : 0);
    const peel = n2(u * 32, v * 8), patch = n1(u * 8, v * 2), crack = Math.max(0, n3(u * 64, v * 16) - 0.8) * 4;
    let R = 232, G = 230, B = 222;
    R -= (1 - peel) * 18; G -= (1 - peel) * 16; B -= (1 - peel) * 10;
    if (patch < 0.3) { R -= 30; G -= 28; B -= 22; }                     // starsza, szarawa kora
    if (peel > 0.82) { R = 214; G = 168; B = 136; }                       // płat odchodzi — pod spodem różowobrązowo
    const k = Math.min(1, lent * 1.2 + crack * 0.5); R = R * (1 - k) + 30 * k; G = G * (1 - k) + 28 * k; B = B * (1 - k) + 26 * k;
    h[y * W + x] = -lent * 0.5 - crack * 0.4 + peel * 0.08;
    const o = (y * W + x) * 4; d.data[o] = R; d.data[o + 1] = G; d.data[o + 2] = B; d.data[o + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const old = { map: tex(c, true), normal: tex(normalFrom(h, W, W, 4), false) };
  const w = 256, hy = new Float32Array(w * w), [c2, g2] = cnv(w, w), d2 = g2.createImageData(w, w), m1 = tileNoise(16, 61), m2 = tileNoise(64, 62);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w, wart = m2(u * 64, v * 64) > 0.78 ? 1 : 0, st = m1(u * 16, v * 4) - 0.5;
    hy[y * w + x] = wart * 0.4 + st * 0.05;
    const o = (y * w + x) * 4; d2.data[o] = 118 + st * 20 + wart * 60; d2.data[o + 1] = 70 + st * 12 + wart * 50; d2.data[o + 2] = 52 + st * 8 + wart * 40; d2.data[o + 3] = 255;
  }
  g2.putImageData(d2, 0, 0);
  const young = { map: tex(c2, true), normal: tex(normalFrom(hy, w, w, 3), false) };
  // gruba kora u nasady: czarne, głęboko spękane płyty, między nimi pasma białej
  const W3 = 512, h3 = new Float32Array(W3 * W3), [c3, g3] = cnv(W3, W3), d3 = g3.createImageData(W3, W3), q1 = tileNoise(6, 71), q2 = tileNoise(24, 72);
  for (let y = 0; y < W3; y++) for (let x = 0; x < W3; x++) {
    const u = x / W3, v = y / W3, xr = u * 6 + (q1(u * 6, v * 3) - 0.5) * 1.2, fr = xr - Math.floor(xr), ridge = 1 - Math.abs(fr - 0.5) * 2;
    const white = q2(u * 24, v * 6) > 0.72 ? 1 : 0, k = Math.min(1, Math.max(0, (ridge - 0.2) / 0.6));
    h3[y * W3 + x] = k * 0.6 + (q2(u * 24, v * 24) - 0.5) * 0.1;
    let R = 34 + 40 * k, G = 32 + 36 * k, B = 30 + 32 * k; if (white && k > 0.5) { R = 196; G = 194; B = 186; }
    const o = (y * W3 + x) * 4; d3.data[o] = R; d3.data[o + 1] = G; d3.data[o + 2] = B; d3.data[o + 3] = 255;
  }
  g3.putImageData(d3, 0, 0);
  const rough = { map: tex(c3, true), normal: tex(normalFrom(h3, W3, W3, 6), false) };
  return (_birch = { old, young, rough });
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
