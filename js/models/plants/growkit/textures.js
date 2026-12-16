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
