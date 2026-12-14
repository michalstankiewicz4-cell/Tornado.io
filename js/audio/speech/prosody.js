// SpeechKit — prozodia: transkrypcja (g2p.js) → głoski w czasie i krzywa tonu (F0).
// Długości: długość własna głoski, sylaba akcentowana dłuższa, ostatnia sylaba frazy wydłużona, spółgłoski
// w zbitkach krótsze, długie wyrazy ściśnięte; przerwy po przecinku krótsze niż po kropce.
// Melodia: lekkie opadanie tonu w frazie (deklinacja), akcenty na sylabach akcentowanych wyrazów treściowych,
// zakończenie frazy: oznajmienie — opadanie, pytanie rozstrzygnięcia („czy…?”, „…?”) — wznoszenie,
// pytanie z zaimkiem (kto, co, gdzie…) — wysoko na zaimku i opadanie, przecinek — lekkie wzniesienie
// (ciąg dalszy), wykrzyknienie — szerzej. Wszystko w czasie od 0 (bez pamięci) — deterministyczne.
import { PH, isVowel } from './phones.js';

const WH = new Set(['kto', 'co', 'gdzie', 'kiedy', 'dlaczego', 'czemu', 'jak', 'ile', 'który', 'która', 'które', 'którzy', 'jaki', 'jaka', 'jakie', 'czyj', 'czyja', 'czyje', 'skąd', 'dokąd', 'po', 'kogo', 'komu', 'czego', 'czym']);
const PAUSE = { ',': 0.2, ';': 0.3, ':': 0.3, '.': 0.46, '!': 0.46, '?': 0.46 };

/** → { ph: [{ s, t0, t1, w, word, stress, final, gain, rd, phrase }], f0: [[t, ×podstawa]], end, words: [{ t0, t1, text, phrase }] }
 *  v: { speed, melody (0…1+), tension (Rd ×), declination } */
export function schedule(tr, v = {}) {
  const speed = v.speed || 1, m = v.melody ?? 1;
  const ph = [], f0 = [], words = [];
  let t = 0.08, wordNo = 0;
  f0.push([0, 1.04]);
  tr.phrases.forEach((P, pi) => {
    const end = P.end || '.';
    const firstW = P.words[0] && P.words[0].w;
    const kind = end === '?' ? (WH.has(firstW) && firstW !== 'po' ? 'wh' : 'yn') : end === '!' ? 'ex' : end === '.' ? 'st' : 'cont';
    // ostatni akcentowany wyraz frazy — akcent główny
    let nucW = -1; P.words.forEach((W, i) => { if (W.stress >= 0) nucW = i; });
    const p0 = t, plen = P.words.reduce((a, W) => a + W.ph.length, 0) * 0.07 / speed + 0.1;
    const decl = (tt) => 1.06 - (v.declination ?? 0.12) * Math.min(1, (tt - p0) / plen);
    f0.push([t, decl(t) + (pi > 0 ? 0.02 : 0)]);
    P.words.forEach((W, wi) => {
      const n = W.nuc.length, squeeze = Math.max(0.84, 1 - 0.035 * Math.max(0, n - 2));
      const w0 = t;
      const lastSyl = W.syl[W.syl.length - 1] ?? 0;
      W.ph.forEach((x, k) => {
        const d = PH[x.s], sylNo = W.syl.reduce((a, s, i) => (k >= s ? i : a), 0);
        const stressed = sylNo === W.stress, finalSyl = wi === P.words.length - 1 && k >= lastSyl;
        let len = d.len * squeeze;
        if (isVowel(x.s)) {
          if (stressed) len *= wi === nucW ? 1.32 : 1.2;
          if (x.nasal) len *= 0.85;
          if (finalSyl) len *= 1.45;
        } else {
          const prev = W.ph[k - 1], next = W.ph[k + 1];
          if ((prev && !isVowel(prev.s)) || (next && !isVowel(next.s))) len *= 0.8;
          if (x.s === 'j' && prev && PH[prev.s] && (PH[prev.s].pal || ["k'", "g'", "x'"].includes(prev.s))) len *= 0.6;
          if (k === 0) len *= 1.06;
          if (finalSyl) len *= 1.22;
        }
        len /= speed;
        const gain = (stressed && isVowel(x.s) ? 1.22 : 1) * (finalSyl ? 0.8 : 1) * (W.clitic ? 0.9 : 1);
        const rd = (stressed ? -0.12 : 0) + (finalSyl ? 0.45 : 0);
        ph.push({ s: x.s, t0: t, t1: t + len, w: wordNo, word: W.orig, stress: stressed && isVowel(x.s), final: finalSyl, gain, rd, phrase: pi, nasal: x.nasal });
        // melodia: akcenty na samogłoskach sylab akcentowanych
        if (isVowel(x.s) && stressed) {
          const a = t, b = t + len;
          if (wi === nucW) {
            const base = decl(a);
            if (kind === 'yn') { f0.push([a, base * (1 - 0.06 * m)]); f0.push([b, base * (1 + 0.12 * m)]); }
            else if (kind === 'cont') { f0.push([a, base * (1 + 0.04 * m)]); f0.push([b, base * (1 - 0.02 * m)]); }
            else { const pk = kind === 'ex' ? 0.3 : kind === 'wh' ? 0.08 : 0.16; f0.push([a + len * 0.25, base * (1 + pk * m)]); }
          } else if (!W.clitic) {
            const pk = kind === 'wh' && wi === 0 ? 0.26 : 0.1;
            f0.push([a + len * 0.1, decl(a) * (1 + 0.02 * m)]); f0.push([a + len * 0.7, decl(a) * (1 + pk * m)]); f0.push([b + 0.05 / speed, decl(b) * (1 + 0.03 * m)]);
          }
        }
        t += len;
      });
      words.push({ t0: w0, t1: t, text: W.orig, phrase: pi });
      wordNo++;
    });
    // zakończenie frazy
    const fin = decl(t);
    if (kind === 'yn') f0.push([t, fin * (1 + 0.5 * m)]);
    else if (kind === 'cont') f0.push([t, fin * (1 + 0.1 * m)]);
    else if (kind === 'ex') f0.push([t, fin * (1 - 0.26 * m)]);
    else f0.push([t, fin * (1 - 0.22 * m)]);
    const pause = (PAUSE[end] || 0.2) / Math.sqrt(speed) * (pi === tr.phrases.length - 1 ? 0.5 : 1);
    ph.push({ s: '_', t0: t, t1: t + pause, w: -1, word: '', phrase: pi, gain: 0, rd: 0 });
    t += pause;
  });
  f0.push([t + 0.2, f0[f0.length - 1][1]]);
  f0.sort((a, b) => a[0] - b[0]);
  return { ph, f0, end: t + 0.12, words };
}

/** Krzywa tonu w chwili t (× podstawa): przejścia kosinusowe między punktami. */
export function f0At(f0, t) {
  if (t <= f0[0][0]) return f0[0][1];
  for (let i = 1; i < f0.length; i++) {
    if (t <= f0[i][0]) {
      const [a, x] = f0[i - 1], [b, y] = f0[i], u = b > a ? (t - a) / (b - a) : 1, s = (1 - Math.cos(Math.PI * u)) / 2;
      return x + (y - x) * s;
    }
  }
  return f0[f0.length - 1][1];
}
