// Wszystkie tekstury powstają tutaj, w kodzie: ściółka, gleba, kora, liście, deski.
import * as THREE from 'three/webgpu';
import { rng, noise, fbm, cells, smooth, clamp, lerp, tick } from './util.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx2d = c => c.getContext('2d', { willReadFrequently: true });

function finish(t, srgb, repeat = true) {
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const data = (arr, w, h, srgb, repeat) => finish(new THREE.DataTexture(arr, w, h), srgb, repeat);

// normalna w RG, wysokość w B, chropowatość w A
function normalFrom(hgt, w, h, strength, rough) {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, xm = y * w + ((x + w - 1) % w), xp = y * w + ((x + 1) % w);
    const ym = ((y + h - 1) % h) * w + x, yp = ((y + 1) % h) * w + x;
    let nx = (hgt[xm] - hgt[xp]) * strength, ny = (hgt[ym] - hgt[yp]) * strength;
    const l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    out[k * 4] = (nx * l * 0.5 + 0.5) * 255; out[k * 4 + 1] = (ny * l * 0.5 + 0.5) * 255;
    out[k * 4 + 2] = clamp(hgt[k]) * 255; out[k * 4 + 3] = clamp(rough ? rough[k] : 0.9) * 255;
  }
  return data(out, w, h, false);
}

// --- rysowanie z zawijaniem na krawędziach -------------------------------
function wrapDraw(S, x, y, r, fn) {
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
    const px = x + ox, py = y + oy;
    if (px > -r && px < S + r && py > -r && py < S + r) fn(px, py);
  }
}
function leafPath(c, l, w) { c.beginPath(); c.moveTo(-l, 0); c.bezierCurveTo(-l * 0.4, -w, l * 0.35, -w, l, 0); c.bezierCurveTo(l * 0.35, w, -l * 0.4, w, -l, 0); c.closePath(); }

function groundPair(S, seed, base, paint) {
  const a = canvas(S, S), b = canvas(S, S), ca = ctx2d(a), cb = ctx2d(b), r = rng(seed);
  const ia = ca.createImageData(S, S), ib = cb.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const [R, G, B, H] = base(x / S, y / S), k = (y * S + x) * 4;
    ia.data[k] = R; ia.data[k + 1] = G; ia.data[k + 2] = B; ia.data[k + 3] = 255;
    ib.data[k] = ib.data[k + 1] = ib.data[k + 2] = H; ib.data[k + 3] = 255;
  }
  ca.putImageData(ia, 0, 0); cb.putImageData(ib, 0, 0);
  paint(ca, cb, r, S);
  const pix = cb.getImageData(0, 0, S, S).data, h = new Float32Array(S * S);
  for (let i = 0; i < h.length; i++) h[i] = pix[i * 4] / 255;
  return { map: finish(new THREE.CanvasTexture(a), true), nor: normalFrom(h, S, S, S / 170) };
}
const rgb = (c, m = 1, a = 1) => `rgba(${c[0] * m | 0},${c[1] * m | 0},${c[2] * m | 0},${a})`;

function drawLeaf(ca, cb, r, S, x, y, l, col, hgt) {
  const w = l * r.range(0.42, 0.7), rot = r() * 6.283, tilt = r.range(-28, 28), m = r.range(0.7, 1.15);
  wrapDraw(S, x, y, l * 2, (px, py) => {
    ca.save(); ca.translate(px + l * 0.10, py + l * 0.13); ca.rotate(rot); ca.fillStyle = 'rgba(8,5,2,.42)'; leafPath(ca, l * 1.05, w * 1.08); ca.fill(); ca.restore();
    ca.save(); ca.translate(px, py); ca.rotate(rot);
    const g = ca.createLinearGradient(0, -w, 0, w); g.addColorStop(0, rgb(col, m * 1.12)); g.addColorStop(0.48, rgb(col, m)); g.addColorStop(0.52, rgb(col, m * 0.8)); g.addColorStop(1, rgb(col, m * 0.95));
    leafPath(ca, l, w); ca.fillStyle = g; ca.fill();
    ca.strokeStyle = rgb(col, m * 0.62, 0.8); ca.lineWidth = Math.max(0.6, l * 0.05); ca.beginPath(); ca.moveTo(-l * 1.25, 0); ca.lineTo(l * 0.9, 0); ca.stroke();
    ca.lineWidth *= 0.5; ca.globalAlpha = 0.5;
    for (let i = -2; i < 3; i++) { ca.beginPath(); ca.moveTo(i * l * 0.28, 0); ca.lineTo(i * l * 0.28 + l * 0.22, -w * 0.6); ca.moveTo(i * l * 0.28, 0); ca.lineTo(i * l * 0.28 + l * 0.22, w * 0.6); ca.stroke(); }
    ca.restore();
    cb.save(); cb.translate(px, py); cb.rotate(rot);
    const q = cb.createLinearGradient(-l, -w, l * 0.4, w), v = hgt | 0; q.addColorStop(0, `rgb(${v + tilt},${v + tilt},${v + tilt})`); q.addColorStop(0.5, `rgb(${v - 12},${v - 12},${v - 12})`); q.addColorStop(1, `rgb(${v - tilt},${v - tilt},${v - tilt})`);
    leafPath(cb, l, w); cb.fillStyle = q; cb.fill(); cb.restore();
  });
}
function strand(ca, cb, r, S, x, y, l, w, col, hgt, bend = 0.3) {
  const rot = r() * 6.283, b = r.range(-bend, bend) * l, m = r.range(0.65, 1.2);
  wrapDraw(S, x, y, l, (px, py) => {
    for (const [c, st, o, lw] of [[ca, 'rgba(6,4,2,.4)', w * 0.9, w], [ca, rgb(col, m), 0, w], [cb, `rgb(${hgt | 0},${hgt | 0},${hgt | 0})`, 0, w]]) {
      c.save(); c.translate(px + o, py + o); c.rotate(rot); c.strokeStyle = st; c.lineWidth = lw; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-l / 2, 0); c.quadraticCurveTo(0, b, l / 2, 0); c.stroke(); c.restore();
    }
  });
}
const BROWN = [[104, 78, 54], [128, 97, 64], [82, 60, 42], [146, 116, 80], [116, 80, 48], [93, 78, 62], [154, 128, 94], [70, 52, 38]];

function litter(S) {
  return groundPair(S, 5, (u, v) => { const n = fbm(u * 12, v * 12, 5, 12, 12), m = 0.55 + n * 0.7; return [58 * m, 44 * m, 32 * m, 40 + n * 50]; }, (ca, cb, r) => {
    const q = S / 1024;
    for (let i = 0; i < 1500; i++) strand(ca, cb, r, S, r() * S, r() * S, r.range(26, 60) * q, 1.3 * q, r.pick([[120, 84, 50], [96, 66, 40], [142, 104, 66]]), 70 + i / 40);
    for (let i = 0; i < 950; i++) { const t = i / 950; drawLeaf(ca, cb, r, S, r() * S, r() * S, r.range(13, 30) * q, r() < 0.05 ? [104, 108, 52] : r.pick(BROWN), 70 + t * 130); }
    for (let i = 0; i < 1500; i++) strand(ca, cb, r, S, r() * S, r() * S, r.range(24, 62) * q, r.range(1, 1.6) * q, r.pick([[138, 96, 56], [110, 74, 44], [160, 120, 76]]), 185 + r() * 25);
    for (let i = 0; i < 46; i++) strand(ca, cb, r, S, r() * S, r() * S, r.range(60, 230) * q, r.range(3, 8) * q, r.pick([[84, 70, 58], [104, 90, 76], [66, 52, 42]]), 235, 0.12);
  });
}
function dirt(S) {
  return groundPair(S, 9, (u, v) => {
    const n = fbm(u * 8, v * 8, 6, 8, 8), g = noise(u * 256, v * 256, 256, 256), m = 0.68 + n * 0.5 + (g - 0.5) * 0.22;
    return [122 * m, 100 * m, 76 * m, 70 + n * 90 + g * 22];
  }, (ca, cb, r) => {
    const q = S / 1024;
    for (let i = 0; i < 900; i++) {
      const x = r() * S, y = r() * S, s = (r() < 0.06 ? r.range(9, 20) : r.range(1.6, 6)) * q, g = r.range(84, 150), e = r.range(0.6, 1), rot = r() * 6;
      wrapDraw(S, x, y, s * 2, (px, py) => {
        ca.fillStyle = 'rgba(20,14,8,.4)'; ca.beginPath(); ca.ellipse(px + s * 0.2, py + s * 0.25, s, s * e, rot, 0, 7); ca.fill();
        const gr = ca.createRadialGradient(px - s * 0.3, py - s * 0.3, 0, px, py, s); gr.addColorStop(0, `rgb(${g * 1.15 | 0},${g * 1.08 | 0},${g | 0})`); gr.addColorStop(1, `rgb(${g * 0.78 | 0},${g * 0.7 | 0},${g * 0.6 | 0})`);
        ca.fillStyle = gr; ca.beginPath(); ca.ellipse(px, py, s, s * e, rot, 0, 7); ca.fill();
        const gh = cb.createRadialGradient(px, py, 0, px, py, s); gh.addColorStop(0, 'rgb(236,236,236)'); gh.addColorStop(0.6, 'rgb(205,205,205)'); gh.addColorStop(1, 'rgb(130,130,130)');
        cb.fillStyle = gh; cb.beginPath(); cb.ellipse(px, py, s, s * e, rot, 0, 7); cb.fill();
      });
    }
    for (let i = 0; i < 260; i++) strand(ca, cb, r, S, r() * S, r() * S, r.range(14, 60) * q, r.range(1, 2) * q, r.pick([[150, 128, 88], [120, 96, 62], [92, 100, 52]]), 180);
    for (let i = 0; i < 26; i++) drawLeaf(ca, cb, r, S, r() * S, r() * S, r.range(12, 22) * q, r.pick(BROWN), 190);
  });
}
function thatch(S) {
  return groundPair(S, 13, (u, v) => { const n = fbm(u * 10, v * 10, 5, 10, 10), m = 0.5 + n * 0.8; return [66 * m, 60 * m, 34 * m, 40 + n * 60]; }, (ca, cb, r) => {
    const q = S / 1024;
    for (let i = 0; i < 5200; i++) strand(ca, cb, r, S, r() * S, r() * S, r.range(40, 130) * q, r.range(1.6, 3.6) * q, r.pick([[132, 118, 70], [104, 104, 48], [86, 96, 40], [74, 88, 36], [150, 134, 88], [96, 82, 48]]), 60 + i / 5200 * 170);
  });
}

// --- kora -----------------------------------------------------------------
function bark(W, H, strength, f) {
  const col = new Uint8Array(W * H * 4), hgt = new Float32Array(W * H), ro = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, o = f(x / W, y / H);
    col[k * 4] = clamp(o[0], 0, 255); col[k * 4 + 1] = clamp(o[1], 0, 255); col[k * 4 + 2] = clamp(o[2], 0, 255); col[k * 4 + 3] = 255; hgt[k] = o[3]; ro[k] = o[4] ?? 0.92;
  }
  return { map: data(col, W, H, true), nor: normalFrom(hgt, W, H, strength, ro) };
}
const pineBark = () => bark(512, 512, 4.8, (u, v) => {
  const q = fbm(u * 10, v * 10, 5, 10, 10) - 0.5, wx = u * 9 + q * 2.6, wy = v * 6 + (fbm(u * 6, v * 6, 4, 6, 6) - 0.5) * 2.2;
  const [f1, f2, id] = cells(wx, wy, 9, 6), [k1, k2, id2] = cells(u * 26 + q * 5, v * 22 + q * 3, 26, 22), fl = fbm(u * 24, v * 44, 5, 24, 44), g = noise(u * 180, v * 90, 180, 90);
  const e = smooth(0.0, 0.34, f2 - f1 + (fl - 0.5) * 0.3), s = smooth(0, 0.3, k2 - k1), hh = e * (0.42 + 0.22 * id) + s * 0.13 * e + id2 * 0.1 * e + fl * 0.26;
  const m = (0.5 + 0.5 * e) * (0.66 + fl * 0.62) * (0.88 + id * 0.24) * (0.86 + id2 * 0.2) * (0.86 + s * 0.14) * (0.92 + g * 0.16);
  return [128 * m, 103 * m * (0.94 + 0.08 * e), 84 * m * (0.92 + 0.1 * e), hh + g * 0.05];
});
const oakBark = () => bark(512, 512, 7, (u, v) => {
  const w = (fbm(u * 6, v * 5, 4, 6, 5) - 0.5) * 1.5, a = Math.abs(noise(u * 16 + w * 1.6, v * 3 + w, 0, 0) - 0.5) * 2, s = Math.min(u, 1 - u) * 14;
  const b = Math.abs(noise(((u * 16 + w * 1.6) % 16 + 16) % 16, v * 3, 16, 3) - 0.5) * 2, rd = smooth(0.02, 0.5, s < 1 ? lerp(b, a, s * 0) : b), fl = fbm(u * 40, v * 14, 4, 40, 14), g = noise(u * 160, v * 60, 160, 60);
  const m = (0.4 + 0.62 * rd) * (0.7 + fl * 0.55) * (0.9 + g * 0.2), l = smooth(0.58, 0.75, fbm(u * 5 + 0, v * 5, 4, 5, 5)) * rd;
  return [lerp(116, 138, l) * m, lerp(103, 146, l) * m, lerp(88, 118, l) * m, rd * 0.7 + fl * 0.28];
});
const birchBark = () => bark(512, 1024, 3.2, (u, v) => {
  const n = fbm(u * 4, v * 14, 4, 4, 14), line = smooth(0.7, 0.86, noise(u * 7, v * 95, 7, 95)) * smooth(0.45, 0.62, noise(u * 5, v * 30, 5, 30));
  const p = smooth(0.67, 0.74, fbm(u * 3, v * 7, 5, 3, 7)), thin = smooth(0.55, 0.9, noise(u * 3, v * 160, 3, 160)) * 0.12, dark = clamp(line + p);
  const m = 0.8 + n * 0.32 - thin, warm = smooth(0.5, 0.8, fbm(u * 6, v * 5, 3, 6, 5));
  return [lerp(226, 44, dark) * m, lerp(218 - warm * 16, 38, dark) * m, lerp(206 - warm * 34, 34, dark) * m, 0.6 - p * 0.45 * (0.5 + noise(u * 60, v * 60, 60, 60)) - line * 0.18 + n * 0.12, 0.72];
});
const wood = () => bark(512, 512, 2.6, (u, v) => {
  const w = fbm(u * 3, v * 4, 3, 3, 4) * 1.4, g = noise(u * 5 + w, ((v * 40 + w * 5) % 40), 0, 40), f = noise(u * 10, v * 220, 10, 220), c = smooth(0.8, 0.9, noise(u * 4, v * 64, 4, 64));
  const m = 0.72 + 0.24 * g + 0.2 * (f - 0.5) - c * 0.4;
  return [205 * m, 194 * m, 180 * m, 0.5 + 0.25 * g + 0.2 * f - c * 0.45, 0.82];
});
const plaster = () => bark(256, 256, 2, (u, v) => { const [a, b, id] = cells(u * 6, v * 5, 6, 5), e = smooth(0.03, 0.16, b - a), n = fbm(u * 16, v * 16, 4, 16, 16), m = (0.6 + 0.4 * e) * (0.7 + 0.5 * n) * (0.8 + id * 0.35); return [150 * m, 143 * m, 132 * m, e * 0.7 + n * 0.3]; });

// --- liście: atlas [gałązka | gęsta masa do dalekich LOD] ---------------------
function dilate(c) {
  // wypełnia kolor pod przezroczystością, żeby krawędzie nie miały ciemnych obwódek
  const W = c.width, H = c.height, x = ctx2d(c), im = x.getImageData(0, 0, W, H), d = im.data, out = new Uint8Array(d.length);
  const half = W / 2;
  for (const x0 of [0, half]) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < H; y += 2) for (let i = x0; i < x0 + half; i += 2) { const k = (y * W + i) * 4; if (d[k + 3] > 200) { r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; } }
    n ||= 1; r /= n; g /= n; b /= n;
    for (let y = 0; y < H; y++) for (let i = x0; i < x0 + half; i++) {
      const k = (y * W + i) * 4, q = ((H - 1 - y) * W + i) * 4, a = d[k + 3] / 255, t = a > 0.9 ? 1 : a * a;
      out[q] = lerp(r, d[k], t); out[q + 1] = lerp(g, d[k + 1], t); out[q + 2] = lerp(b, d[k + 2], t); out[q + 3] = d[k + 3];
    }
  }
  return data(out, W, H, true, false);
}
function oneLeaf(c, r, x, y, rot, l, wr, col, oak) {
  const m = r.range(0.78, 1.18), w = l * wr;
  c.save(); c.translate(x, y); c.rotate(rot);
  const g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, rgb(col, m * 1.1)); g.addColorStop(0.49, rgb(col, m * 1.02)); g.addColorStop(0.51, rgb(col, m * 0.82)); g.addColorStop(1, rgb(col, m * 0.94));
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0);
  if (oak) { // klapowany liść dębu
    for (const s of [-1, 1]) { c.moveTo(0, 0); let px = 0; for (let i = 1; i <= 4; i++) { const t = i / 4.4, ww = w * Math.sin(t * 2.5) * 1.15 + w * 0.12; c.quadraticCurveTo(l * (px + t) / 2 - l * 0.02, s * ww * 1.35, l * t, s * ww * 0.55); px = t; } c.quadraticCurveTo(l * 1.02, s * w * 0.3, l, 0); c.lineTo(0, 0); }
  } else { c.bezierCurveTo(l * 0.15, -w * 1.25, l * 0.6, -w, l, 0); c.bezierCurveTo(l * 0.6, w, l * 0.15, w * 1.25, 0, 0); }
  c.fill(); c.strokeStyle = rgb(col, 1.35, 0.7); c.lineWidth = Math.max(0.7, l * 0.03); c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.92, 0);
  for (let i = 1; i < 5; i++) { c.moveTo(l * i * 0.17, 0); c.lineTo(l * (i * 0.17 + 0.16), -w * 0.6); c.moveTo(l * i * 0.17, 0); c.lineTo(l * (i * 0.17 + 0.16), w * 0.6); }
  c.stroke(); c.restore();
}
function broadleaf(seed, { cols, len, wr, n, oak }) {
  const S = 1024, c = canvas(S * 2, S), x = ctx2d(c), r = rng(seed);
  // gałązka: łodyga u dołu, liście naprzemian na trzech poziomach
  const twig = (x0, y0, a, l, d) => {
    let px = x0, py = y0; const k = d === 0 ? 13 : 8, pts = [];
    for (let i = 0; i < k; i++) { a += r.range(-0.13, 0.13); const nx = px + Math.cos(a) * l / k, ny = py + Math.sin(a) * l / k; x.strokeStyle = 'rgb(84,66,46)'; x.lineWidth = (d === 0 ? 8 : 3.5) * (1 - i / k * 0.7); x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; pts.push([px, py, a, i / k]); }
    if (d < 1) for (let i = 1; i < pts.length; i++) for (const s of [-1, 1]) if (r() < 0.66) twig(pts[i][0], pts[i][1], pts[i][2] + s * r.range(0.6, 1.0), l * r.range(0.3, 0.48) * (1 - pts[i][3] * 0.45), d + 1);
    if (d > 0) { for (const p of pts) if (p[3] > 0.1) oneLeaf(x, r, p[0], p[1], p[2] + r.pick([-1, 1]) * r.range(0.4, 1.3), len * r.range(0.7, 1.15), wr, r.pick(cols), oak); }
    oneLeaf(x, r, px, py, a, len, wr, r.pick(cols), oak);
  };
  x.save(); x.beginPath(); x.rect(6, 0, S - 12, S); x.clip(); twig(S / 2, S - 6, -Math.PI / 2, S * 0.8, 0); x.restore();
  // masa: owalna chmura mniejszych liści, ciemna w środku i na dole
  x.save(); x.beginPath(); x.rect(S + 8, 8, S - 16, S - 16); x.clip();
  for (let i = 0; i < n; i++) {
    const t = i / n, a = r() * 6.283, q = Math.sqrt(r()), lob = 0.66 + 0.2 * Math.sin(a * 5 + seed) + 0.16 * Math.sin(a * 13 + seed * 2) + 0.1 * Math.sin(a * 23), px = S * 1.5 + Math.cos(a) * q * S * 0.47 * lob, py = S * 0.5 + Math.sin(a) * q * S * 0.47 * lob;
    const col = r.pick(cols), m = 0.45 + 0.6 * t; oneLeaf(x, r, px, py, r() * 6.283, len * 0.62 * r.range(0.7, 1.2), wr, [col[0] * m, col[1] * m, col[2] * m], false);
  }
  x.restore();
  return dilate(c);
}
function needles(seed, spruce) {
  const S = 1024, c = canvas(S * 2, S), x = ctx2d(c), r = rng(seed);
  const cols = spruce ? [[44, 70, 38], [54, 82, 44], [36, 58, 34], [66, 94, 50]] : [[78, 104, 62], [92, 118, 70], [64, 90, 56], [106, 128, 76]];
  const tw = (x0, y0, a, l, w, nl, dens) => {
    let px = x0, py = y0; const k = 16, pts = [];
    for (let i = 0; i < k; i++) { a += r.range(-0.07, 0.07); const nx = px + Math.cos(a) * l / k, ny = py + Math.sin(a) * l / k; pts.push([px, py, nx, ny, a, i / k]); px = nx; py = ny; }
    for (const p of pts) { x.strokeStyle = 'rgb(92,68,46)'; x.lineWidth = w * (1 - p[5] * 0.7); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.stroke(); }
    for (const p of pts) for (let i = 0; i < dens; i++) { const t = r(), bx = lerp(p[0], p[2], t), by = lerp(p[1], p[3], t), s = r() < 0.5 ? -1 : 1, na = p[4] + s * r.range(0.25, spruce ? 1.0 : 0.9), q = nl * r.range(0.7, 1.15); x.strokeStyle = rgb(r.pick(cols), r.range(0.7, 1.2)); x.lineWidth = spruce ? 3.4 : 2.7; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + Math.cos(na) * q * 0.6, by + Math.sin(na) * q * 0.6, bx + Math.cos(na - s * 0.15) * q, by + Math.sin(na - s * 0.15) * q); x.stroke(); }
    return pts;
  };
  const spray = (ox, full) => {
    x.save(); x.beginPath(); x.rect(ox + 6, 6, S - 12, S - 8); x.clip();
    const m = tw(ox + S / 2, S - 8, -Math.PI / 2, S * 0.86, 9, spruce ? 34 : 70, spruce ? 16 : 14);
    for (let i = 1; i < 15; i++) for (const s of [-1, 1]) {
      const p = m[i], L = spruce ? S * 0.46 * (1 - p[5] * 0.82) : S * r.range(0.24, 0.36) * (1 - p[5] * 0.4), a = p[4] + s * (spruce ? 0.95 : r.range(0.5, 0.95));
      const q = tw(p[0], p[1], a, L, 4, spruce ? 30 : 78, (spruce ? 15 : 17) * (full ? 1.3 : 1));
      if (spruce || full) for (let j = 3; j < 14; j += 3) tw(q[j][0], q[j][1], q[j][4] + (j % 2 ? 1 : -1) * 0.8, L * 0.34 * (1 - j / 18), 2.5, spruce ? 26 : 60, 12);
    }
    x.restore();
  };
  spray(0, false); spray(S, true);
  return dilate(c);
}
function fern() { // pierzasty liść: odcinki z drobnymi listkami i prześwitami
  const S = 1024, c = canvas(S * 2, S), x = ctx2d(c), r = rng(77), N = 24;
  for (const ox of [0, S]) {
    for (let i = 1; i < N; i++) for (const s of [-1, 1]) {
      const t = i / N, y = S - 10 - t * (S - 26), L = S * 0.47 * Math.min(1, 0.45 + t * 3.2) * Math.pow(1 - t, 0.8) * r.range(0.93, 1.04), k = 20, g = r.range(0.82, 1.12), a = 0.3 + t * 0.35, ca = Math.cos(a) * s, sa = -Math.sin(a);
      x.strokeStyle = 'rgb(112,122,58)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(ox + S / 2, y); x.lineTo(ox + S / 2 + ca * L, y + sa * L); x.stroke();
      for (let j = 1; j < k; j++) { const u = j / k, px = ox + S / 2 + ca * L * u, py = y + sa * L * u, l = S * 0.021 * (1 - u * 0.75) * (0.4 + (1 - t) * 0.75) + 2; for (const q of [-1, 1]) { x.save(); x.translate(px, py); x.rotate(Math.atan2(sa, ca) + q * 1.15); x.fillStyle = rgb([82, 102, 46], g * r.range(0.82, 1.18) * (0.85 + u * 0.25)); x.beginPath(); x.ellipse(l * 0.62, 0, l * 0.6, Math.max(1.4, L / k * 0.27), 0, 0, 7); x.fill(); x.restore(); } }
    }
    x.strokeStyle = 'rgb(126,122,64)'; x.lineWidth = 6; x.beginPath(); x.moveTo(ox + S / 2, S); x.lineTo(ox + S / 2, 26); x.stroke();
  }
  return dilate(c);
}
function flowers() { // rumianek | jaskier, chaber
  const S = 128, c = canvas(S * 4, S * 2), x = ctx2d(c), r = rng(3);
  const defs = [[13, [240, 240, 234], [222, 176, 40], 0.24], [5, [238, 200, 40], [200, 160, 30], 0.2], [22, [122, 86, 170], [84, 50, 120], 0.25], [4, [204, 52, 34], [30, 22, 26], 0.16]];
  defs.forEach(([n, p, m, cr], q) => { const cx = S * (q + 0.5), cy = S * 0.5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.1; x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = rgb(p, r.range(0.86, 1.04)); x.beginPath(); x.ellipse(S * 0.29, 0, S * 0.19, S * (n > 15 ? 0.045 : n > 8 ? 0.065 : 0.2), 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = rgb(m); x.beginPath(); x.arc(cx, cy, S * cr * 0.62, 0, 7); x.fill(); });
  const t = finish(new THREE.CanvasTexture(c), true, false); return t;
}
function noiseTex() { // cztery niezależne szumy kafelkowe
  const S = 256, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, k = (y * S + x) * 4; d[k] = fbm(u * 6, v * 6, 5, 6, 6) * 255; d[k + 1] = fbm(u * 9 + 0, v * 9, 4, 9, 9) * 255; d[k + 2] = fbm(u * 24, v * 24, 3, 24, 24) * 255; d[k + 3] = fbm(u * 4, v * 4, 6, 4, 4) * 255; }
  return data(d, S, S, false);
}

export async function makeTextures(step) {
  const T = {}, jobs = [
    ['noise', noiseTex], ['litter', () => litter(1024)], ['dirt', () => dirt(1024)], ['thatch', () => thatch(1024)],
    ['pineBark', pineBark], ['oakBark', oakBark], ['birchBark', birchBark], ['wood', wood], ['stone', plaster],
    ['birch', () => broadleaf(21, { cols: [[92, 122, 44], [106, 136, 50], [80, 110, 42], [128, 146, 58]], len: 46, wr: 0.38, n: 3600 })],
    ['oak', () => broadleaf(34, { cols: [[70, 100, 38], [82, 112, 42], [60, 88, 36], [94, 120, 48]], len: 74, wr: 0.34, n: 2700, oak: true })],
    ['hazel', () => broadleaf(48, { cols: [[86, 118, 46], [98, 130, 52], [74, 104, 42], [116, 138, 60]], len: 78, wr: 0.42, n: 2200 })],
    ['pine', () => needles(55, false)], ['spruce', () => needles(66, true)], ['fern', fern], ['flowers', flowers]];
  for (let i = 0; i < jobs.length; i++) { T[jobs[i][0]] = jobs[i][1](); step(i / jobs.length); await tick(); }
  return T;
}
