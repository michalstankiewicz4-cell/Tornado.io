// Dźwięk syntezowany na żywo: wiatr w koronach, ptaki, świerszcze na łące, kroki, oddech.
import { rng, lerp } from './util.js';
export function makeAudio() {
  let C, out, noiseBuf, wind, windF, crick, r = rng(Date.now() & 65535), next = 1.5, breathT = 0, muted = false;
  const src = (loop = true) => { const s = C.createBufferSource(); s.buffer = noiseBuf; s.loop = loop; return s; };
  const filt = (type, f, q = 0.7) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  function start() {
    if (C) return C.resume(); C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createGain(); out.gain.value = 0.8;
    const comp = C.createDynamicsCompressor(), lo = filt('highpass', 130), hi = filt('lowpass', 7200); out.connect(lo).connect(hi).connect(comp).connect(C.destination); // wąskie pasmo mikrofonu kamery
    noiseBuf = C.createBuffer(1, C.sampleRate * 3, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    wind = C.createGain(); wind.gain.value = 0.03; windF = filt('bandpass', 700, 0.4); const s = src(); s.connect(windF).connect(wind).connect(out); s.start();
    const hum = src(), hg = C.createGain(); hg.gain.value = 0.004; hum.connect(filt('highpass', 3000)).connect(hg).connect(out); hum.start();
    crick = C.createGain(); crick.gain.value = 0; const cs = src(), am = C.createGain(), lfo = C.createOscillator(), lg = C.createGain(); am.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = 17; lg.gain.value = 0.5; lfo.connect(lg).connect(am.gain); cs.connect(filt('bandpass', 4700, 14)).connect(am).connect(crick).connect(out); cs.start(); lfo.start();
  }
  function chirp() {
    const t = C.currentTime + 0.05, kind = r() * 4 | 0, n = [4, 9, 2, 6][kind], pan = C.createStereoPanner(), g0 = C.createGain(), del = C.createDelay(1), fb = C.createGain(); pan.pan.value = r.range(-0.9, 0.9); g0.gain.value = r.range(0.01, 0.045); del.delayTime.value = 0.13; fb.gain.value = 0.28; g0.connect(pan).connect(out); g0.connect(del).connect(fb).connect(pan);
    const f0 = [3900, 5200, 1050, 2900][kind] * r.range(0.9, 1.12);
    for (let i = 0; i < n; i++) { const o = C.createOscillator(), g = C.createGain(), L = [0.12, 0.05, 0.32, 0.09][kind], a = t + i * L * [1.7, 1.5, 2.1, 1.35][kind], f = f0 * (kind === 2 ? (i ? 0.8 : 1) : r.range(0.86, 1.16)); o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * [1.25, 0.72, 0.97, 1.4][kind], a + L); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(1, a + L * 0.25); g.gain.linearRampToValueAtTime(0, a + L); o.connect(g).connect(g0); o.start(a); o.stop(a + L + 0.02); }
  }
  const burst = (type, f, q, len, vol, when = 0) => { const s = src(false), b = filt(type, f, q), g = C.createGain(), t = C.currentTime + when; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, r() * 2, len + 0.05); };
  return {
    start, toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.8; return muted; },
    step(k, forest, wear) {
      if (!C) return; burst('lowpass', 150, 1, 0.13, 0.55 * k); // ciężar ciała
      const dirt = Math.min(1, wear * 1.4);
      if (forest > 0.4) for (let i = 0; i < 5 - dirt * 3; i++) burst('bandpass', r.range(1500, 4200), 1.2, r.range(0.03, 0.09), r.range(0.06, 0.2) * k * (1 - dirt * 0.6), r() * 0.12); else burst('bandpass', r.range(1900, 2600), 0.6, 0.24, 0.12 * k * (1 - dirt * 0.7));
      if (dirt > 0.3) burst('bandpass', r.range(700, 1100), 0.9, 0.11, 0.22 * k * dirt); burst('bandpass', 2600, 0.8, 0.16, 0.022 + 0.03 * k, 0.05); // szelest odzieży
    },
    update(dt, t, forest, breath) {
      if (!C) return; const g = 0.5 + 0.5 * Math.sin(t * 0.23) * Math.sin(t * 0.11 + 2); wind.gain.value = lerp(0.02, 0.075, g) * lerp(0.8, 1.15, forest); windF.frequency.value = lerp(450, 1050, g); crick.gain.value = lerp(0.05, 0.004, forest);
      if ((next -= dt) < 0) { chirp(); next = r.range(0.7, 5) * lerp(1.7, 1, forest); }
      if (breath > 0.15 && (breathT -= dt) < 0) { burst('bandpass', 1500, 1, 0.38, 0.05 * breath); burst('bandpass', 850, 1, 0.5, 0.06 * breath, 0.45); breathT = 1.3; }
    },
  };
}
