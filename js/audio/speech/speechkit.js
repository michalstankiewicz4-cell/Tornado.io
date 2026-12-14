// SpeechKit — mowa polska z tekstu, w całości liczona w przeglądarce (bez nagrań i bez cudzych syntezatorów):
// tekst → wymowa z reguł (g2p.js) → długości i melodia (prosody.js) → syntezator formantowy ze źródłem LF
// (synth.js). Wynik: próbki, transkrypcja IPA, głoski w czasie, tory formantów i tonu, plan ust zgodny
// z LipsyncKit (js/render/film/lipsync.js — te same zdarzenia co VoiceKit planBabble).
import { transcribe } from './g2p.js';
import { schedule } from './prosody.js';
import { render } from './synth.js';
import { IPA, PH, isVowel } from './phones.js';

export { transcribe, IPA };

export const SPEECH_DEFAULTS = { hz: 112, size: 1, speed: 1, melody: 1, declination: 0.12, tension: 1.1, breath: 0.2, jitter: 0.6, shimmer: 3, drift: 1, seed: 7 };
export const SPEECH_PRESETS = {
  man: { name: 'Mężczyzna', hz: 112, size: 1, tension: 1.1, breath: 0.2 },
  woman: { name: 'Kobieta', hz: 205, size: 0.85, tension: 1.35, breath: 0.35 },
  child: { name: 'Dziecko', hz: 270, size: 0.72, tension: 1.3, breath: 0.3 },
  old: { name: 'Starszy pan', hz: 98, size: 1.02, tension: 1.6, breath: 0.45, jitter: 1.6, shimmer: 6 },
};
const LIM = { hz: [60, 400], size: [0.6, 1.3], speed: [0.5, 2], melody: [0, 2], declination: [0, 0.3], tension: [0.3, 2.7], breath: [0, 1], jitter: [0, 4], shimmer: [0, 12], drift: [0, 3], seed: [0, 1e9] };
/** Głos z poprawnymi wartościami (liczby w granicach, reszta z SPEECH_DEFAULTS). */
export function normalizeSpeechVoice(v0 = {}) {
  const v = { ...SPEECH_DEFAULTS };
  for (const k of Object.keys(LIM)) { const x = +v0[k]; if (Number.isFinite(x)) v[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], x)); }
  return v;
}

// głoska → zdarzenie planu ust (LipsyncKit)
const LIP_V = { a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', I: 'y' };
function lipPlan(ph, end, voice) {
  const ev = [];
  for (const p of ph) {
    const d = PH[p.s];
    if (p.s === '_') { ev.push({ k: 'gap', t: p.t0, len: p.t1 - p.t0 }); continue; }
    if (isVowel(p.s)) { ev.push({ k: 'v', t: p.t0, len: p.t1 - p.t0, v: p.nasal ? (p.s === 'o' ? 'ą' : 'ę') : LIP_V[p.s] }); continue; }
    if (d.manner === 'stop' || d.manner === 'affr') ev.push({ k: 'plos', t: p.t0, c: d.place === 'lab' ? 'p' : 't' });
    else if (d.manner === 'nasal') ev.push({ k: 'nas', t: p.t0, c: d.place === 'lab' ? 'm' : 'n' });
    else if (p.s === 'w' || p.s === 'w~') ev.push({ k: 'nas', t: p.t0, c: 'w' });
    else if (d.manner === 'fric') ev.push({ k: 'fric', t: p.t0, c: d.place === 'labdent' ? 'f' : d.place === 'retr' || d.place === 'alvpal' ? 'ś' : d.place === 'dent' ? 's' : 'h' });
    else ev.push({ k: 'nas', t: p.t0, c: 'n' });
  }
  return { ev, end, voice };
}

/** Tekst → { samples, sr, dur, ipa, sampa, phones, words, f0, tracks, plan } (plan — usta, LipsyncKit). */
export function speak(text, voice = {}, o = {}) {
  const v = normalizeSpeechVoice(voice);
  const tr = transcribe(text);
  const sch = schedule(tr, v);
  const r = render(sch, v, { sr: o.sr || 44100 });
  return {
    samples: r.samples, sr: r.sr, dur: sch.end, ipa: tr.ipa, sampa: tr.sampa, transcription: tr,
    phones: sch.ph, words: sch.words, f0: sch.f0.map(([t, x]) => [t, x * v.hz]), tracks: r.tracks, plan: lipPlan(sch.ph, sch.end, v), voice: v,
  };
}

/** Próbki → plik WAV (16 bit, mono). */
export function wav(samples, sr) {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return new Blob([buf], { type: 'audio/wav' });
}
