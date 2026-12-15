// SoundtrackKit — ścieżka dźwiękowa filmu liczona offline (OfflineAudioContext), szybciej niż w czasie rzeczywistym
// i dokładnie w czasie filmu: dźwięki ciągłe SfxKit (silnik, wiatr…) w miejscach w świecie, słuchacz w kamerze ujęcia.
// Co krok (domyślnie 1/50 s) kontekst staje (suspend), dostaje nowe parametry dźwięków, głośność z odległości
// (to samo prawo co mikser: pełna do ref, dalej ref / (ref + 1,2 · (d − ref))) i stronę w stereo, i liczy dalej.
// renderSoundtrack({ duration, sampleRate, step, listener(t) → { position, quaternion },
//   sources: [{ sound, params(t) → {…}, at(t) → Vector3 | null (null — bez miejsca, np. wiatr wokół), gain, ref }],
//   gain(t) — głośność całości 0…1 (np. wyciszenie razem z obrazem),
//   voices: [{ start (s filmu), speech: { samples, sr } (SpeechKit) albo text, plan, voice, seed (VoiceKit babble),
//   at(t) → Vector3, ref, gain }] — kwestie z miejsca głowy mówiącego }) → AudioBuffer
import * as THREE from '../../../vendor/three/three.module.js';
import { loopInto } from '../../audio/sfx/sfxkit.js';
import { babble } from '../../audio/voice/voicekit.js';

const ROLLOFF = 1.2;   // jak js/audio/mixer.js
export const distanceGain = (d, ref) => (d <= ref ? 1 : ref / (ref + ROLLOFF * (d - ref)));

export async function renderSoundtrack({ duration, sampleRate = 48000, step = 1 / 50, listener, sources = [], gain = null, voices = [] }) {
  if (!(duration > 0 && duration <= 3600)) throw new Error('renderSoundtrack: długość 0…3600 s');
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  const master = ctx.createGain(); master.gain.value = 0.8; master.connect(comp); comp.connect(ctx.destination);
  const live = sources.map((s) => {
    const g = ctx.createGain(); g.gain.value = 0; const pan = ctx.createStereoPanner(); g.connect(pan); pan.connect(master);
    const h = loopInto(ctx, g, { sound: s.sound, params: s.params ? s.params(0) : {} });
    return { s, g, pan, h };
  });
  for (const vo of voices) {
    if (!(vo.start >= 0 && vo.start < duration)) continue;
    const g = ctx.createGain(); g.gain.value = 0; const pan = ctx.createStereoPanner(); g.connect(pan); pan.connect(master);
    if (vo.speech) {   // gotowe próbki (SpeechKit)
      const b = ctx.createBuffer(1, vo.speech.samples.length, vo.speech.sr); b.copyToChannel(vo.speech.samples, 0);
      const src = ctx.createBufferSource(); src.buffer = b; src.connect(g); src.start(vo.start);
    } else {
      let x = vo.seed >>> 0 || 1; const rand = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
      babble(ctx, g, vo.start, vo.text, { ...vo.voice, plan: vo.plan, rand });
    }
    live.push({ s: { at: vo.at, ref: vo.ref || 1.5, gain: vo.gain ?? 2.2 }, g, pan, h: null });
  }
  const inv = new THREE.Quaternion(), rel = new THREE.Vector3();
  const update = (t) => {
    const L = listener(t); inv.copy(L.quaternion).invert();
    for (const x of live) {
      if (x.h) { if (x.s.params) x.h.set(x.s.params(t)); x.h.tick(t); }
      let gv = x.s.gain ?? 1, p = 0;
      const at = x.s.at ? x.s.at(t) : null;
      if (at) {
        rel.copy(at).sub(L.position); const d = rel.length();
        gv *= distanceGain(d, x.s.ref || 10);
        rel.applyQuaternion(inv); p = d > 0.01 ? Math.max(-0.85, Math.min(0.85, rel.x / d)) : 0;   // w prawo od kamery — prawy kanał
      }
      x.g.gain.setTargetAtTime(gv, t, 0.02); x.pan.pan.setTargetAtTime(p, t, 0.02);
    }
    if (gain) master.gain.setTargetAtTime(0.8 * Math.max(0, gain(t)), t, 0.02);
  };
  update(0);
  const q = 128 / sampleRate;   // kontekst staje tylko na granicy bloku 128 próbek
  const end = ctx.length / sampleRate;
  let last = 0;
  for (let t = step; t < duration; t += step) {
    const tt = Math.round(t / q) * q;
    if (tt <= last || tt >= end) continue;   // granica bloku zaokrąglona do końca nagrania albo dwa razy ta sama — bez zatrzymania
    last = tt;
    ctx.suspend(tt).then(() => { update(tt); ctx.resume(); });
  }
  return ctx.startRendering();
}
