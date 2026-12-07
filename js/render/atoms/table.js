// Rysowanie tablicy Mendelejewa i mapy nuklidów na płótnie 2D (laboratorium atomowe, ekrany CRT w grach).
//   drawPeriodicTable(ctx, { x, y, w, h, style(Z) → { fill, ink, border } | null, font, gap, labels })
//     18 kolumn × 10 wierszy (lantanowce i aktynowce w wierszach 9 i 10); style — wygląd kafelka pierwiastka
//     (null — kafelek pusty/ciemny); → cellAt(px, py) → Z | 0 (trafienie w kafelek)
//   drawNuclideChart(ctx, table, { x, y, w, h, zMax, nMax, color(n) → css, mark(Z, A) → css | null, bg })
//     mapa N (poziomo) × Z (pionowo), kolor według trybu rozpadu; → cellAt(px, py) → { Z, N } | null
//   DECAY_COLORS — barwy trybów rozpadu (jak na mapach nuklidów: trwałe czarne, β⁻ niebieskie, β⁺ czerwone, α żółte…)
import { ELEMENTS, CATS } from '../../models/atoms/elements.js';

export const DECAY_COLORS = { stable: '#1b1b1b', 'B-': '#5b8fd6', 'B+': '#e0645a', A: '#f2d14a', SF: '#6cc46a', p: '#e89ac2', n: '#7ad3e0', unknown: '#b9b9b9' };
export function decayClass(n) {
  if (!n) return 'unknown';
  if (n.half === Infinity) return 'stable';
  if (!n.decay) return 'unknown';
  let best = null, v = -1; for (const [k, x] of Object.entries(n.decay)) { const w = x == null ? 0.5 : x; if (w > v) { v = w; best = k; } }
  if (!best) return 'unknown';
  if (best.startsWith('B-')) return 'B-';
  if (best.startsWith('B+') || best === '2B+') return 'B+';
  if (best === 'A') return 'A';
  if (best.includes('SF')) return 'SF';
  if (best === 'p' || best === '2p') return 'p';
  if (best === 'n' || best === '2n') return 'n';
  return best === '2B-' ? 'B-' : 'unknown';
}

export function drawPeriodicTable(ctx, { x = 0, y = 0, w, h, style = null, font = 'IBM Plex Mono, monospace', gap = 0.08, labels = true } = {}) {
  const cw = w / 18, ch = h / 10.4;
  const pos = (e) => [x + (e.col - 1) * cw, y + (e.row - 1) * ch + (e.row >= 9 ? ch * 0.4 : 0)];
  for (const e of ELEMENTS) {
    const s = style ? style(e.Z) : { fill: CATS[e.cat].color, ink: '#111', border: null };
    const [px, py] = pos(e), g = cw * gap / 2;
    if (!s) { ctx.strokeStyle = 'rgba(128,128,128,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(px + g, py + g, cw - 2 * g, ch - 2 * g); continue; }
    ctx.fillStyle = s.fill; ctx.fillRect(px + g, py + g, cw - 2 * g, ch - 2 * g);
    if (s.border) { ctx.strokeStyle = s.border; ctx.lineWidth = Math.max(1, cw * 0.06); ctx.strokeRect(px + g, py + g, cw - 2 * g, ch - 2 * g); }
    ctx.fillStyle = s.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(ch * 0.42)}px ${font}`; ctx.fillText(e.symbol, px + cw / 2, py + ch * 0.58);
    if (labels && cw > 22) { ctx.font = `${Math.round(ch * 0.22)}px ${font}`; ctx.fillText(String(e.Z), px + cw / 2, py + ch * 0.22); }
  }
  return {
    cellAt(qx, qy) { for (const e of ELEMENTS) { const [px, py] = pos(e); if (qx >= px && qx < px + cw && qy >= py && qy < py + ch) return e.Z; } return 0; },
    rect(Z) { const e = ELEMENTS[Z - 1]; if (!e) return null; const [px, py] = pos(e); return [px, py, cw, ch]; },
  };
}

export function drawNuclideChart(ctx, table, { x = 0, y = 0, w, h, zMax = 118, nMax = 180, color = null, mark = null, bg = null } = {}) {
  const cw = w / (nMax + 1), ch = h / (zMax + 1);
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); }
  for (const n of table.all()) {
    if (n.Z > zMax || n.N > nMax) continue;
    const px = x + n.N * cw, py = y + h - (n.Z + 1) * ch;
    ctx.fillStyle = color ? color(n) : DECAY_COLORS[decayClass(n)];
    ctx.fillRect(px, py, Math.max(1, cw), Math.max(1, ch));
    const m = mark && mark(n.Z, n.A);
    if (m) { ctx.strokeStyle = m; ctx.lineWidth = Math.max(1, cw * 0.4); ctx.strokeRect(px - cw * 0.5, py - ch * 0.5, cw * 2, ch * 2); }
  }
  return { cellAt(qx, qy) { const N = Math.floor((qx - x) / cw), Z = Math.floor((y + h - qy) / ch); return N >= 0 && N <= nMax && Z >= 0 && Z <= zMax ? { Z, N } : null; } };
}
