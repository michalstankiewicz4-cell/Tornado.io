// RecordKit — zapis filmu do pliku MP4 w przeglądarce: klatki z płótna WebGL kodowane przez WebCodecs (VideoEncoder),
// dźwięk z AudioBuffer (AudioEncoder), plik składa mp4-muxer (vendor/mp4-muxer). Czas klatek stały (i / fps), więc film
// ma dokładnie tyle klatek i taki ruch, jak zaplanowano, niezależnie od tego, jak długo liczy się jedna klatka.
// Obraz: H.264 (gra wszędzie), gdy przeglądarka go nie koduje — VP9, potem AV1 (też w MP4). Dźwięk: AAC, potem Opus.
// recordMovie({ width, height, fps, frames, bitrate, drawFrame(i) → płótno z gotową klatką, audio, onProgress(i, n),
//   signal } — audio: AudioBuffer stereo 48 kHz albo async () → AudioBuffer (liczony po obrazie)) → { blob, video, audio, frames, seconds }
import { Muxer, ArrayBufferTarget } from '../../../vendor/mp4-muxer/mp4-muxer.mjs';

export const RESOLUTIONS = { 1280: 'HD (1280 px)', 1920: 'Full HD (1920 px)', 2560: 'QHD (2560 px)', 3840: '4K UHD (3840 px)' };
export const BITRATES = { 8: '8 Mb/s (lekki)', 16: '16 Mb/s', 32: '32 Mb/s (wysoka jakość)', 64: '64 Mb/s (prawie bez strat)' };
export const canRecord = () => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
// wymiary kadru: szerokość z listy, wysokość z proporcji, obie parzyste (wymóg kodeków)
export const frameSize = (w, aspect) => ({ w: Math.round(w / 2) * 2, h: Math.max(2, Math.round(w / aspect / 2) * 2) });

// kodek obrazu, który ta przeglądarka umie zakodować w tym rozmiarze (H.264 High od poziomu, który mieści kadr)
export async function pickVideo(width, height, fps, bitrate) {
  const tries = [['avc', 'avc1.640028'], ['avc', 'avc1.640033'], ['avc', 'avc1.4d0033'], ['avc', 'avc1.42003e'], ['vp9', 'vp09.00.40.08'], ['vp9', 'vp09.00.51.08'], ['av1', 'av01.0.08M.08'], ['av1', 'av01.0.12M.08']];
  for (const [mux, codec] of tries) {
    const cfg = { codec, width, height, bitrate, framerate: fps, bitrateMode: 'variable', latencyMode: 'quality', ...(mux === 'avc' ? { avc: { format: 'avc' } } : {}) };
    try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) return { mux, config: r.config || cfg }; } catch { /* następny */ }
  }
  return null;
}
export async function pickAudio(sampleRate, channels) {
  if (typeof AudioEncoder === 'undefined') return null;
  for (const [mux, codec, rate] of [['aac', 'mp4a.40.2', sampleRate], ['opus', 'opus', 48000]]) {
    const cfg = { codec, sampleRate: rate, numberOfChannels: channels, bitrate: 192000 };
    try { const r = await AudioEncoder.isConfigSupported(cfg); if (r.supported) return { mux, config: cfg }; } catch { /* następny */ }
  }
  return null;
}
const tick = () => new Promise((ok) => setTimeout(ok, 0));

export async function recordMovie({ width, height, fps, frames, bitrate = 16e6, drawFrame, audio = null, onProgress = null, signal = null }) {
  if (!canRecord()) throw new Error('Ta przeglądarka nie ma WebCodecs (VideoEncoder) — nagrywanie działa w Chrome, Edge, Firefox 130+.');
  if (!(Number.isInteger(width) && Number.isInteger(height) && width >= 16 && height >= 16 && width % 2 === 0 && height % 2 === 0)) throw new Error('recordMovie: wymiary parzyste, co najmniej 16 px');
  if (!(Number.isInteger(frames) && frames >= 1)) throw new Error('recordMovie: liczba klatek ≥ 1');
  const v = await pickVideo(width, height, fps, bitrate);
  if (!v) throw new Error(`Przeglądarka nie koduje obrazu ${width} × ${height} (H.264, VP9 ani AV1) — spróbuj mniejszej rozdzielczości.`);
  // dźwięk: gotowy AudioBuffer albo funkcja, która go policzy po obrazie (np. z pozycji kamery w nagranych klatkach)
  const a = audio ? await pickAudio(48000, 2) : null;
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
    video: { codec: v.mux, width, height, frameRate: fps },
    ...(a ? { audio: { codec: a.mux, numberOfChannels: 2, sampleRate: a.config.sampleRate } } : {}) });
  let fail = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { fail = e; } });
  enc.configure(v.config);
  const dur = 1e6 / fps, key = Math.max(1, Math.round(fps * 2));   // klatka kluczowa co 2 s (przewijanie w odtwarzaczu)
  try {
    for (let i = 0; i < frames; i++) {
      if (signal && signal.aborted) throw new DOMException('Przerwano nagrywanie', 'AbortError');
      if (fail) throw fail;
      const canvas = await drawFrame(i);
      const vf = new VideoFrame(canvas, { timestamp: Math.round(i * dur), duration: Math.round(dur) });
      enc.encode(vf, { keyFrame: i % key === 0 }); vf.close();
      while (enc.encodeQueueSize > 3) await new Promise((ok) => setTimeout(ok, 2));
      if (onProgress) onProgress(i + 1, frames);
      await tick();
    }
    await enc.flush();
  } finally { if (enc.state !== 'closed') enc.close(); }
  if (fail) throw fail;
  // dźwięk: AudioBuffer w kawałkach po 1024 próbki (planarnie, float32)
  if (a) {
    if (typeof audio === 'function') audio = await audio();
    if (audio.numberOfChannels !== 2 || audio.sampleRate !== a.config.sampleRate) throw new Error('recordMovie: dźwięk stereo 48 kHz');
    let afail = null;
    const ae = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { afail = e; } });
    ae.configure(a.config);
    const ch = audio.numberOfChannels, sr = audio.sampleRate, N = audio.length, chans = Array.from({ length: ch }, (_, c) => audio.getChannelData(c));
    for (let s = 0; s < N; s += 1024) {
      const n = Math.min(1024, N - s), data = new Float32Array(n * ch);
      for (let c = 0; c < ch; c++) data.set(chans[c].subarray(s, s + n), c * n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(s / sr * 1e6), data });
      ae.encode(ad); ad.close();
      if (ae.encodeQueueSize > 16) await tick();
    }
    await ae.flush(); ae.close();
    if (afail) throw afail;
  }
  muxer.finalize();
  return { blob: new Blob([target.buffer], { type: 'video/mp4' }), video: v.config.codec, audio: a ? a.config.codec : null, frames, seconds: frames / fps };
}
