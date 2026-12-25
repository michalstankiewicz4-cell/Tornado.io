// Szybka głębia ostrości: jedno narysowanie sceny i rozmycie gotowego obrazu z głębi — do podglądu na żywo i do gier.
// Wielkość krążka rozproszenia jest ta sama co w dokładnej kamerze (ShootKit): z otworu przysłony, odległości ostrości
// i odległości punktu (soczewka cienka); przybliżone jest tylko zbieranie światła z gotowego obrazu.
// Etapy (połowa rozdzielczości): obraz z przyciemnieniem zakamarków i krążkiem ze znakiem (− przed ostrością, + za nią) →
// największy krążek przed ostrością w okolicy (kafle 8 × 8, sąsiednie 7 × 7) → 48 próbek w kole. Tło za punktem ostrym
// nie wylewa się na niego; przedmiot tuż przed kamerą rozlewa się na to, co za nim. Złożenie w pełnej rozdzielczości:
// ostre miejsca zostają z oryginału.
// createFastDof(renderer) → { resize(w, h), render({ color, depth, ao, aoStrength, camera, aperture, focus }) → tekstura HDR
//   (z mipmapami dla potoku kamery), dispose() } — aperture: średnica otworu [m], focus: odległość ostrości [m]
// Ograniczenia: bez rozmycia ruchu; za rozmytą krawędzią z przodu nie ma obrazu, więc nie prześwituje tak jak
//   w dokładnej; krążek najwyżej MAX_BLUR wysokości obrazu (promień); szkło i woda rozmywają się jak tło za nimi.
import * as THREE from '../../../vendor/three/three.module.js';

export const MAX_BLUR = 0.03;   // największy promień krążka: część wysokości obrazu
const TILE = 8, REACH = 3;      // kafel (piksele połowy), zasięg sąsiednich kafli
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD = /* glsl */`
precision highp float;
uniform sampler2D tColor, tDepth, tAO, tPre, tTile; uniform mat4 projInv; uniform vec2 half_, full; uniform float aoK, lens, focus, maxR, useAO;
varying vec2 vUv;
float dist(vec2 s){ float d = textureLod(tDepth, s, 0.0).r; if (d >= 1.0) return 1e6; d = d * 2.0 - 1.0; return -(projInv[2][2] * d + projInv[3][2]) / (projInv[2][3] * d + projInv[3][3]); }
// promień krążka w pikselach połowy: − przed płaszczyzną ostrości, + za nią
float coc(float z){ return clamp(lens * (1.0 / focus - 1.0 / z), -maxR, maxR); }
vec3 src(vec2 s){ vec3 c = min(textureLod(tColor, s, 0.0).rgb, vec3(60.0)); return useAO > 0.5 ? c * mix(1.0, textureLod(tAO, s, 0.0).r, aoK) : c; }
`;
const PRE = HEAD + /* glsl */`
void main(){
  // cztery piksele pełnego obrazu; jasne punkty ważone słabiej (bez migoczących iskier), przednie wygrywają z tylnymi
  vec3 c = vec3(0.0); float w = 0.0, best = 1e9;
  float r[4]; vec3 k[4];
  for (int i = 0; i < 4; i++) { vec2 s = vUv + vec2(i == 1 || i == 3 ? 0.5 : -0.5, i > 1 ? 0.5 : -0.5) * full; r[i] = coc(dist(s)); k[i] = src(s); best = min(best, r[i]); }
  for (int i = 0; i < 4; i++) { float q = exp(-abs(r[i] - best)) / (1.0 + max(k[i].r, max(k[i].g, k[i].b)) * 0.25); c += k[i] * q; w += q; }
  gl_FragColor = vec4(c / w, best);
}`;
const TILES = HEAD + /* glsl */`
void main(){ float m = 0.0; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) m = max(m, -textureLod(tPre, vUv + (vec2(float(x), float(y)) - 1.5) * 2.0 * half_, 0.0).a); gl_FragColor = vec4(m); }`;
const DILATE = HEAD + /* glsl */`
uniform vec2 tile;
void main(){ float m = 0.0; for (int x = -${REACH}; x <= ${REACH}; x++) for (int y = -${REACH}; y <= ${REACH}; y++) {
  float v = textureLod(tTile, vUv + vec2(float(x), float(y)) * tile, 0.0).r;
  if (v > (length(vec2(float(x), float(y))) - 1.42) * ${TILE.toFixed(1)}) m = max(m, v); } gl_FragColor = vec4(m); }`;
const GATHER = HEAD + /* glsl */`
#define TAPS 48
float bayer(vec2 p){ vec2 q = floor(mod(p, 4.0)), a = mod(q, 2.0), b = floor(q * 0.5); return (4.0 * mod(2.0 * a.x + 3.0 * a.y, 4.0) + mod(2.0 * b.x + 3.0 * b.y, 4.0)) / 16.0; }
void main(){
  vec4 c0 = textureLod(tPre, vUv, 0.0); float near = textureLod(tTile, vUv, 0.0).r, R = max(abs(c0.a), near);
  if (R < 0.6) { gl_FragColor = vec4(c0.rgb, 0.0); return; }
  float squeeze = sqrt(max(R * R - 5.5, 0.25)) / R;   // wygładzenie 4 × 4 w złożeniu samo rozmywa — koło mniejsze o tyle
  float far0 = max(c0.a, 0.0), phi = bayer(gl_FragCoord.xy) * 6.2831853;
  vec3 bg = c0.rgb, fg = vec3(0.0); float wb = 1.0, wf = 0.0;
  float own = max(-c0.a, 0.0); if (own > 0.5) { float q = R * R / (own * own * float(TAPS)); fg = c0.rgb * q; wf = q; bg *= 1e-3; wb = 1e-3; }
  for (int i = 0; i < TAPS; i++) {
    float r = sqrt((float(i) + 0.5) / float(TAPS)) * R, t = float(i) * 2.39996323 + phi;
    vec4 s = textureLod(tPre, vUv + vec2(cos(t), sin(t)) * r * squeeze * half_, 0.0);
    if (s.a < -0.5) { float q = clamp(-s.a - r + 1.0, 0.0, 1.0) * R * R / (s.a * s.a * float(TAPS)); fg += s.rgb * q; wf += q; }   // z przodu: ile otworu zasłania
    float cb = s.a > c0.a ? min(s.a, max(far0, own)) : s.a, m = s.a < -0.5 ? 0.0 : clamp(max(cb, 0.0) - r + 0.4, 0.0, 1.0);                // z tyłu: nie wylewa się na ostre
    bg += s.rgb * m; wb += m;
  }
  float a = clamp(wf, 0.0, 1.0);
  vec3 col = mix(bg / wb, fg / max(wf, 1e-4), wb < 0.01 ? 1.0 : a);
  gl_FragColor = vec4(col, a * smoothstep(0.75, 2.0, near));   // alfa: ile zasłania rozmyty przód
}`;
// małe krążki (do kilku pikseli) rozmywane wprost z pełnego obrazu — bez utraty ostrości z połowy rozdzielczości
const JOIN = HEAD + /* glsl */`
void main(){
  float r0 = coc(dist(vUv)) * 2.0, own = abs(r0); vec3 c = src(vUv);
  if (own > 0.4 && own < 6.0) {
    float w = 1.0;
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0) * own, t = float(i) * 2.39996323; vec2 q = vUv + vec2(cos(t), sin(t)) * r * full;
      float rs = coc(dist(q)) * 2.0, m = clamp((rs > r0 ? min(abs(rs), own) : abs(rs)) - r + 1.0, 0.0, 1.0);
      c += src(q) * m; w += m;
    }
    c /= w;
  }
  // 4 × 4 próbki połowy: szum znika; próbka z ostrzejszego przedmiotu z przodu nie rozlewa się na rozmyte tło
  vec4 b = vec4(0.0); float al = 0.0, wb = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 q = vUv + vec2(i == 1 || i == 3 ? 1.0 : -1.0, i > 1 ? 1.0 : -1.0) * half_; vec4 h = textureLod(tPre, q, 0.0);
    float k = r0 > 0.0 && abs(coc(dist(q))) * 2.0 < own * 0.5 ? 0.02 + h.a : 1.0; b += h * k; wb += k; al += h.a * 0.25;
  }
  gl_FragColor = vec4(mix(c, b.rgb / wb, clamp(max(al, smoothstep(3.5, 6.0, own)), 0.0, 1.0)), 1.0);
}`;

export function createFastDof(renderer) {
  const v = (x) => ({ value: x });
  const u = { tColor: v(null), tDepth: v(null), tAO: v(null), tPre: v(null), tTile: v(null), projInv: v(new THREE.Matrix4()), half_: v(new THREE.Vector2()), full: v(new THREE.Vector2()), tile: v(new THREE.Vector2()), aoK: v(0), lens: v(0), focus: v(5), maxR: v(10), useAO: v(0) };
  const mat = (f) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  const M = { pre: mat(PRE), tiles: mat(TILES), dilate: mat(DILATE), gather: mat(GATHER), join: mat(JOIN) };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), M.pre); quad.frustumCulled = false;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scene.add(quad);
  let T = null, W = 0, H = 0;
  const free = () => { if (T) for (const t of Object.values(T)) t.dispose(); T = null; };
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  return {
    get texture() { return T ? T.out.texture : null; },
    resize(w, h) {
      if (T && w === W && h === H) return; free(); W = w; H = h;
      const hw = Math.max(2, Math.ceil(w / 2)), hh = Math.max(2, Math.ceil(h / 2)), tw = Math.max(1, Math.ceil(hw / TILE)), th = Math.max(1, Math.ceil(hh / TILE));
      const o = (f) => ({ type: THREE.HalfFloatType, depthBuffer: false, minFilter: f, magFilter: f });
      const rt = (a, b, f = THREE.LinearFilter) => new THREE.WebGLRenderTarget(a, b, o(f));
      T = { pre: rt(hw, hh, THREE.NearestFilter), tiles: rt(tw, th, THREE.NearestFilter), dil: rt(tw, th), gather: rt(hw, hh), out: rt(w, h) };
      T.out.texture.generateMipmaps = true; T.out.texture.minFilter = THREE.LinearMipmapLinearFilter;   // poświata i naświetlenie samoczynne czytają mipmapy
      u.half_.value.set(1 / hw, 1 / hh); u.full.value.set(1 / w, 1 / h); u.tile.value.set(1 / tw, 1 / th); u.maxR.value = MAX_BLUR * hh;
    },
    render({ color, depth, ao = null, aoStrength = 0, camera, aperture, focus }) {
      if (!T) return color;
      const prev = renderer.getRenderTarget();
      u.tColor.value = color; u.tDepth.value = depth; u.tAO.value = ao; u.useAO.value = ao ? 1 : 0; u.aoK.value = aoStrength; u.projInv.value.copy(camera.projectionMatrixInverse);
      // promień krążka na płaszczyźnie 1 m przed soczewką: (otwór / 2) · |1/focus − 1/z|; na piksele: · proj[1][1] · wysokość / 2
      u.lens.value = aperture / 2 * camera.projectionMatrix.elements[5] * T.pre.height / 2; u.focus.value = Math.max(0.01, focus);
      pass(M.pre, T.pre); u.tPre.value = T.pre.texture; pass(M.tiles, T.tiles); u.tTile.value = T.tiles.texture; pass(M.dilate, T.dil);
      u.tTile.value = T.dil.texture; pass(M.gather, T.gather); u.tPre.value = T.gather.texture; pass(M.join, T.out);
      u.tPre.value = u.tTile.value = u.tColor.value = null; renderer.setRenderTarget(prev);
      return T.out.texture;
    },
    dispose() { free(); for (const m of Object.values(M)) m.dispose(); quad.geometry.dispose(); },
  };
}
