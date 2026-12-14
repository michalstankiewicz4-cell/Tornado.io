// SpeechKit — syntezator formantowy (własny, w duchu Klatta 1980): źródło krtaniowe z modelu LF (Fant, Liljencrants,
// Lin 1985; kształt z jednego parametru Rd — Fant 1995), drżenie okresu (jitter) i amplitudy (shimmer), powolne
// wahanie tonu; szum oddechu bramkowany fazą otwarcia głośni. Trakt głosowy: kaskada rezonatorów F1…F5 z parą
// biegun–zero nosowe; szum szczelinowych i plozji przez równoległe filtry pasmowe (widma z phones.js);
// zwarcie dźwięcznych spółgłosek jako „pasek dźwięczności” (dolnoprzepustowo). Formanty płyną między głoskami
// (granica = połowa drogi między celami — locus), parametry liczone co 64 próbki. Deterministyczne (ziarno).
import { PH, LOCUS, SON_F, NASAL_ZERO, FRIC, BURST, isVowel, isObstruent } from './phones.js';
import { f0At } from './prosody.js';

/* ---------------- źródło LF ---------------- */
const LF_N = 1024, LF = new Map();
/** Pochodna przepływu przez głośnię w jednym okresie (T0 = 1), minimum −1; Rd 0,3 (napięty) … 2,7 (zdyszany). */
export function lfTable(Rd) {
  const key = Math.round(Math.min(2.7, Math.max(0.3, Rd)) * 50) / 50;
  if (LF.has(key)) return LF.get(key);
  const Rap = (-1 + 4.8 * key) / 100, Rkp = (22.4 + 11.8 * key) / 100;
  const Rgp = Rkp / (4 * (0.11 * key / (0.5 + 1.2 * Rkp) - Rap));
  const tp = 1 / (2 * Rgp), te = tp * (1 + Rkp), ta = Rap, tc = 1, wg = Math.PI / tp;
  let eps = 1 / ta; for (let k = 0; k < 80; k++) eps = (1 - Math.exp(-eps * (tc - te))) / ta;
  const ret = -(1 / (eps * ta)) * ((1 - Math.exp(-eps * (tc - te))) / eps - (tc - te) * Math.exp(-eps * (tc - te)));
  const E0 = (a) => -1 / (Math.exp(a * te) * Math.sin(wg * te));
  const open = (a) => E0(a) * (Math.exp(a * te) * (a * Math.sin(wg * te) - wg * Math.cos(wg * te)) + wg) / (a * a + wg * wg);
  let lo = -40, hi = 200;   // pole pod całą pochodną = 0 (przepływ wraca do zera)
  for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2; if (open(mid) + ret > 0) lo = mid; else hi = mid; }
  const a = (lo + hi) / 2, e0 = E0(a), tab = new Float32Array(LF_N + 1);
  for (let i = 0; i <= LF_N; i++) {
    const t = i / LF_N;
    tab[i] = t <= te ? e0 * Math.exp(a * t) * Math.sin(wg * t) : -(1 / (eps * ta)) * (Math.exp(-eps * (t - te)) - Math.exp(-eps * (tc - te)));
  }
  const out = { tab, te };
  LF.set(key, out);
  return out;
}

/* ---------------- drobne narzędzia ---------------- */
export function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const smooth = (u) => u * u * (3 - 2 * u);
// rezonator Klatta (wzmocnienie 1 przy 0 Hz)
function reso() { return { a: 1, b: 0, c: 0, y1: 0, y2: 0 }; }
function resoSet(r, F, B, sr) { const T = 1 / sr; r.c = -Math.exp(-2 * Math.PI * B * T); r.b = 2 * Math.exp(-Math.PI * B * T) * Math.cos(2 * Math.PI * F * T); r.a = 1 - r.b - r.c; }
const resoRun = (r, x) => { const y = r.a * x + r.b * r.y1 + r.c * r.y2; r.y2 = r.y1; r.y1 = y; return y; };
// antyrezonator (zero nosowe)
function anti() { return { a: 1, b: 0, c: 0, x1: 0, x2: 0 }; }
function antiSet(z, F, B, sr) { const r = reso(); resoSet(r, F, B, sr); z.a = 1 / r.a; z.b = -r.b / r.a; z.c = -r.c / r.a; }
const antiRun = (z, x) => { const y = z.a * x + z.b * z.x1 + z.c * z.x2; z.x2 = z.x1; z.x1 = x; return y; };
// pasmowy (RBJ, wzmocnienie 1 w szczycie)
function band(f, bw, sr) {
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, Q = Math.max(0.3, f / bw), al = Math.sin(w) / (2 * Q), a0 = 1 + al;
  return { b0: al / a0, b2: -al / a0, a1: -2 * Math.cos(w) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
const bandRun = (f, x) => { const y = f.b0 * x + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2; f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y; };
function bank(spec, sr, fs, followF2) {
  if (!spec) return null;
  // każdy szczyt: dwa pasmowe filtry po kolei (zbocza 12 dB/okt. — szum s, ś, sz wyraźnie różny)
  const peaks = spec.peaks.map(([f, bw, w], k) => { const fc = k === 0 && spec.follow && followF2 ? followF2 : f * fs; return { f: band(fc, bw * fs * 1.55, sr), f2: band(fc, bw * fs * 1.55, sr), w }; });
  return { peaks, bypass: spec.bypass, gain: Math.pow(10, spec.db / 20) };
}
const bankRun = (B, x) => { let y = B.bypass * x; for (const p of B.peaks) y += p.w * bandRun(p.f2, bandRun(p.f, x)); return y * B.gain; };

// kalibracja poziomów (szum przez wąskie pasmo jest cichszy od samogłoski z kaskady)
const CAL = { fric: 2.4, burst: 4.5, asp: 0.9, bar: 0.5, voice: 1 };

/** Głoski w czasie (prosody.schedule) → { samples: Float32Array, sr, tracks: [{ t, F: [F1, F2, F3], f0, v }] }.
 *  v: { hz, size (długość traktu ×), tension (Rd), breath, jitter, shimmer, drift, seed } */
export function render(sch, v = {}, o = {}) {
  const sr = o.sr || 44100, rand = rng(v.seed ?? 7), gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.2247;
  const N = Math.max(1, Math.ceil(sch.end * sr)), out = new Float32Array(N);
  const fs = 1 / (v.size || 1), hz = v.hz || 115, ph = sch.ph;
  const RdBase = v.tension ?? 1.1, breath = v.breath ?? 0.2, jit = (v.jitter ?? 0.6) / 100, shim = (v.shimmer ?? 3) / 100, driftK = v.drift ?? 1;

  // cele formantów każdej głoski: [F1, F2, F3, B1, B2, B3, zero nosowe]
  const vowelNear = (i) => {
    for (let k = i + 1; k < ph.length && k <= i + 3; k++) { if (ph[k].s === '_') break; if (isVowel(ph[k].s)) return PH[ph[k].s].F; }
    for (let k = i - 1; k >= 0 && k >= i - 3; k--) { if (ph[k].s === '_') break; if (isVowel(ph[k].s)) return PH[ph[k].s].F; }
    return PH.a.F;
  };
  const TV = ph.map((p, i) => {
    if (p.s === '_') return null;
    const d = PH[p.s];
    let F, B = [75, 100, 160], nz = 270;
    if (d.manner === 'vowel') { F = d.F.slice(); B = [p.s === 'a' ? 90 : 70, 100, 150]; }
    else if (SON_F[p.s]) { F = SON_F[p.s].slice(); B = d.manner === 'nasal' ? [110, 220, 260] : [80, 120, 170]; if (NASAL_ZERO[p.s]) nz = NASAL_ZERO[p.s]; }
    else {
      if (d.place === 'vel') { const vf = vowelNear(i); F = [260, Math.min(2300, Math.max(1000, vf[1] * 1.08)), Math.max(2250, vf[1] + 700)]; }
      else F = LOCUS[d.place].slice();
      if (d.pal) { F[1] = Math.max(F[1], 2000); F[2] = Math.max(F[2], 2800); }
      B = [90, 130, 200];
    }
    return [F[0] * fs, F[1] * fs, F[2] * fs, B[0], B[1], B[2], nz * fs];
  });
  const neutral = [500 * fs, 1500 * fs, 2500 * fs, 80, 110, 160, 270 * fs];
  const bnd = []; for (let i = 0; i <= ph.length; i++) { const a = TV[i - 1], b = TV[i]; bnd[i] = a && b ? a.map((x, k) => (x + b[k]) / 2) : (a || b || neutral); }
  const P = new Float64Array(7);
  const trackAt = (i, t) => {
    const p = ph[i], T = TV[i], a = bnd[i], b = bnd[i + 1], dur = Math.max(1e-4, p.t1 - p.t0), u = t - p.t0;
    if (!T || isObstruent(p.s)) { const x = Math.min(1, Math.max(0, u / dur)); for (let k = 0; k < 7; k++) P[k] = a[k] + (b[k] - a[k]) * x; return; }
    const tin = Math.min(0.045, dur * 0.45), tout = Math.min(0.045, dur * 0.45);
    if (u < tin) { const s = smooth(u / tin); for (let k = 0; k < 7; k++) P[k] = a[k] + (T[k] - a[k]) * s; }
    else if (u > dur - tout) { const s = smooth((u - (dur - tout)) / tout); for (let k = 0; k < 7; k++) P[k] = T[k] + (b[k] - T[k]) * s; }
    else for (let k = 0; k < 7; k++) P[k] = T[k];
  };
  // pobudzenie: dźwięczność (kaskada), pasek dźwięczności, przydech, szum szczelinowy, plozja
  const E = { av: 0, avb: 0, ah: 0, af: 0, ab: 0 };
  const excite = (i, u) => {
    E.av = E.avb = E.ah = E.af = E.ab = 0;
    const p = ph[i], d = PH[p.s], g = p.gain, dur = p.t1 - p.t0;
    if (!d) return;
    switch (d.manner) {
      case 'vowel': E.av = g; break;
      case 'nasal': E.av = 0.62 * g; break;
      case 'lat': E.av = 0.78 * g; break;
      case 'glide': E.av = 0.86 * g; break;
      case 'trill': { E.av = 0.74 * g; const taps = dur > 0.05 ? 2 : 1; for (let k = 1; k <= taps; k++) if (Math.abs(u - dur * k / (taps + 1)) < 0.011) E.av *= 0.15; break; }
      case 'fric': E.af = 1; if (d.voiced) { E.av = 0.4 * g; E.af = 0.5; } break;
      case 'stop': {
        const back = d.place === 'vel' || d.place === 'pal', burst = back ? 0.012 : 0.008, vot = d.voiced ? 0 : back ? 0.03 : 0.018, cl = Math.max(0.02, dur - burst - vot);
        if (u < cl) { if (d.voiced) E.avb = 1; } else if (u < cl + burst) E.ab = 1; else E.ah = 1;
        break;
      }
      case 'affr': { const cl = dur * 0.4; if (u < cl) { if (d.voiced) E.avb = 1; } else { E.af = 1; if (d.voiced) { E.av = 0.32 * g; E.af = 0.55; } } break; }
    }
  };
  // filtry szumu dla głoski (ustawiane na jej początku)
  const burstPlace = { lab: 'lab', labdent: 'lab', dent: 'dent', alv: 'dent', retr: 'dent', alvpal: 'pal', pal: 'pal', vel: 'vel' };
  const banks = ph.map((p, i) => {
    const d = PH[p.s]; if (!d || !isObstruent(p.s)) return null;
    const T = TV[i];
    return { fric: d.manner !== 'stop' ? bank(FRIC[d.place], sr, fs, T[1] * 1.05) : null, burst: d.manner === 'stop' ? bank(BURST[burstPlace[d.place]], sr, fs, T[1] * 1.1) : null };
  });

  // kaskada
  const R = [reso(), reso(), reso(), reso(), reso()], NP = reso(), NZ = anti(), VB = reso();
  resoSet(R[3], Math.min(3500 * fs, sr * 0.45), 250, sr); resoSet(R[4], Math.min(4500 * fs, sr * 0.45), 300, sr);
  resoSet(NP, 270 * fs, 100, sr); resoSet(VB, 180, 120, sr);
  const HOP = 64, cA = 1 - Math.exp(-1 / (0.004 * sr)), cF = 1 - Math.exp(-1 / (0.0012 * sr));
  let pi = 0, phase = 0, f0cur = hz, amp = 1, lf = lfTable(RdBase), drift = 0, rdNow = RdBase;
  let av = 0, avb = 0, ah = 0, af = 0, ab = 0, fbank = null, bbank = null;
  const tracks = [];
  let nextTrack = 0;
  for (let n = 0; n < N; n++) {
    const t = n / sr;
    if (n % HOP === 0) {
      while (pi < ph.length - 1 && t >= ph[pi].t1) pi++;
      const p = ph[pi];
      trackAt(pi, t);
      resoSet(R[0], P[0], P[3], sr); resoSet(R[1], P[1], P[4], sr); resoSet(R[2], P[2], P[5], sr); antiSet(NZ, P[6], 100, sr);
      drift += -drift * 0.004 + gauss() * 0.0012 * driftK;
      rdNow = RdBase + (p.rd || 0);
      const bk = banks[pi]; fbank = bk && bk.fric; bbank = bk && bk.burst;
      excite(pi, t - p.t0);
      if (t >= nextTrack) { tracks.push({ t, F: [P[0], P[1], P[2]], f0: f0cur, v: av > 0.15 }); nextTrack += 0.005; }
    }
    // gładkie obwiednie (plozja szybciej)
    av += (E.av - av) * cA; avb += (E.avb - avb) * cA; ah += (E.ah - ah) * cA; af += (E.af - af) * cF; ab += (E.ab - ab) * cF * 2;
    // źródło
    phase += f0cur / sr;
    if (phase >= 1) {
      phase -= 1;
      const base = hz * f0At(sch.f0, t) * (1 + drift);
      f0cur = base * (1 + jit * gauss()); amp = 1 + shim * gauss();
      lf = lfTable(rdNow);
    }
    const x = phase * LF_N, i0 = x | 0, gl = (lf.tab[i0] + (lf.tab[i0 + 1] - lf.tab[i0]) * (x - i0)) * amp * CAL.voice;
    const open = phase < lf.te ? 1 : 0.3, noise = gauss();
    // kaskada: dźwięczność + szum oddechu i przydechu
    let s = gl * av + noise * (ah * CAL.asp + breath * av * 0.18) * (0.4 + 0.6 * open) * 0.25;
    s = resoRun(NP, s); s = antiRun(NZ, s);
    for (let k = 4; k >= 0; k--) s = resoRun(R[k], s);
    let y = s;
    if (avb > 1e-3) y += resoRun(VB, gl * avb) * CAL.bar; else resoRun(VB, 0);
    if (fbank && af > 1e-4) y += bankRun(fbank, noise * (av > 0.1 ? 0.45 + 0.55 * open : 1)) * af * CAL.fric;
    if (bbank && ab > 1e-4) y += bankRun(bbank, noise) * ab * CAL.burst;
    out[n] = y;
  }
  // bez składowej stałej i bardzo niskich (filtr górnoprzepustowy 2. rzędu ~60 Hz), potem poziom
  const hp = band(60, 60, sr); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const w = 2 * Math.PI * 60 / sr, al = Math.sin(w) / (2 * 0.707), a0 = 1 + al, cw = Math.cos(w);
  const b0 = (1 + cw) / 2 / a0, b1 = -(1 + cw) / a0, b2 = b0, a1 = -2 * cw / a0, a2 = (1 - al) / a0; void hp;
  let peak = 1e-9;
  for (let n = 0; n < N; n++) { const xx = out[n], yy = b0 * xx + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xx; y2 = y1; y1 = yy; out[n] = yy; peak = Math.max(peak, Math.abs(yy)); }
  const k = (o.peak ?? 0.89) / peak; for (let n = 0; n < N; n++) out[n] *= k;
  return { samples: out, sr, tracks };
}
