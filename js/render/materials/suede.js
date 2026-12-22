// Zamsz (stół laboratorium losowości; właściciel, 2026-12-22: „stół zielony, jakby zamszowy, wygląd PBR”): krótki włos bez kierunku
// w mapie normalnych i barwy (0,14 mm na piksel), połysk włosa pod światło (sheen) i plamy przeczesania liczone z położenia w świecie —
// włos położony w jedną stronę jest jaśniejszy, w drugą ciemniejszy, więc powierzchnia się nie powtarza. makeSuede({ color, size }) → materiał.
import * as THREE from '../../../vendor/three/three.module.js';
import { mulberry32 } from '../../core/rng.js';
export function makeSuede({ color = '#1d6b3f', sheen = '#7fd49a', size = 14, tile = 0.14, res = 1024, seed = 5 } = {}) {
  const r = mulberry32(seed), N = res, H = new Float32Array(N * N);
  // włoski: krótkie kreski w losowych kierunkach, wyższe na wierzchu
  for (let i = 0; i < N * N / 9; i++) { const x = r() * N, y = r() * N, a = r() * Math.PI, l = 3 + r() * 7, h = 0.35 + 0.65 * r(), dx = Math.cos(a), dy = Math.sin(a); for (let t = 0; t < l; t++) { const k = ((Math.floor(y + dy * t) + N) % N) * N + (Math.floor(x + dx * t) + N) % N, v = h * Math.sin(Math.PI * (t + 0.5) / l); if (v > H[k]) H[k] = v; } }
  const cv = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, mk = (f, srgb) => { const c = cv(), g = c.getContext('2d'), d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = f(x, y), k = (y * N + x) * 4; d.data[k] = q[0]; d.data[k + 1] = q[1]; d.data[k + 2] = q[2]; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / tile, size / tile); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const at = (x, y) => H[((y + N) % N) * N + (x + N) % N], m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.96, sheen: 1, sheenRoughness: 0.42, sheenColor: new THREE.Color(sheen).multiplyScalar(0.55), normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 0.55 });
  m.map = mk((x, y) => { const v = 150 + 105 * at(x, y); return [v, v, v]; }, true); m.normalMap = mk((x, y) => { const a = (at(x - 1, y) - at(x + 1, y)) * 1.5, b = (at(x, y + 1) - at(x, y - 1)) * 1.5, l = Math.hypot(a, b, 1); return [128 + 127 * a / l, 128 - 127 * b / l, 128 + 127 / l]; });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSw = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSw; float suH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float suN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(suH(i), suH(i + vec2(1, 0)), f.x), mix(suH(i + vec2(0, 1)), suH(i + vec2(1, 1)), f.x), f.y); }
float suNap(vec2 p) { vec2 q = p + 0.05 * vec2(suN(p * 9.0), suN(p * 9.0 + 7.0)); return 0.5 * suN(q * 6.0) + 0.3 * suN(q * vec2(17.0, 13.0) + 3.0) + 0.2 * suN(q * 41.0 + 9.0); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n  float nap = smoothstep(0.30, 0.70, suNap(vSw.xz)); diffuseColor.rgb *= mix(0.74, 1.16, nap);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(1.0, 0.86, nap);');
  };
  return m;
}
