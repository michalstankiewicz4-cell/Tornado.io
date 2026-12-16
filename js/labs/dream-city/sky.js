// Niebo nocy z obrazu: od granatu w zenicie przez fiolet do różu nad horyzontem, gwiazdy i wielka różowa tarcza
// nisko nad horyzontem (z poświatą); daleki pas gór. Woda: lustro (Reflector z Three.js) z drobną falą i ciemnym,
// granatowym odcieniem — odbicia budowli rozmyte w pionie jak na obrazie.
import * as THREE from '../../../vendor/three/three.module.js';
import { Reflector } from '../../../vendor/three/addons/objects/Reflector.js';

// Barwy wzięte z obrazu (wartości na ekranie 0…255), przeliczone wstecz przez potok obrazu (ekspozycja, ACES, gamma 2,2),
// żeby po potoku wyszły takie same jak na obrazie.
export const EXPOSURE = 1.0;
export function fromScreen([r, g, b], ex = EXPOSURE) {
  const inv = (v) => {   // odwrotność ACES (Narkowicz): y(x(cx+d)+e) = x(ax+b)
    const y = Math.min(0.985, Math.pow(Math.max(v, 0.5) / 255, 2.2)), a = 2.51, bb = 0.03, c = 2.43, d = 0.59, e = 0.14;
    const A = y * c - a, Bq = y * d - bb, C = y * e, x = (-Bq - Math.sqrt(Bq * Bq - 4 * A * C)) / (2 * A);
    return x / (1.05 * ex);
  };
  return new THREE.Vector3(inv(r), inv(g), inv(b));
}
// niebo: wysokość nad horyzontem (°) → barwa na obrazie (zmierzona w kolumnach bez przedmiotów)
export const SKY_STOPS = [[-2, [150, 78, 160]], [0.9, [159, 79, 160]], [2.2, [130, 75, 156]], [3.5, [109, 70, 146]], [4.9, [83, 64, 138]], [6.2, [68, 60, 131]],
  [7.5, [56, 55, 118]], [8.8, [46, 50, 108]], [10.1, [40, 47, 98]], [12.6, [29, 36, 77]], [15.1, [23, 27, 58]], [18.7, [17, 19, 39]], [40, [10, 11, 26]]];
export const SUN = { center: [249, 60, 119], top: [255, 84, 132], bottom: [226, 50, 112], glow: [190, 70, 140] };

export function skyDome(sunDir, radius = 4000) {
  const n = SKY_STOPS.length;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uEl: { value: SKY_STOPS.map((s) => s[0]) }, uCol: { value: SKY_STOPS.map((s) => fromScreen(s[1])) },
      uSunC: { value: fromScreen(SUN.center) }, uSunT: { value: fromScreen(SUN.top) }, uSunB: { value: fromScreen(SUN.bottom) }, uGlow: { value: fromScreen(SUN.glow) },
      uSunDir: { value: sunDir.clone().normalize() }, uSunR: { value: 4.35 * Math.PI / 180 }, uStars: { value: 1 }, uTime: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }',
    fragmentShader: /* glsl */`
      #define N ${n}
      uniform float uEl[N]; uniform vec3 uCol[N]; uniform vec3 uSunC, uSunT, uSunB, uGlow, uSunDir; uniform float uSunR, uStars, uTime;
      varying vec3 vDir;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        vec3 d = normalize(vDir); float e = asin(clamp(d.y, -1.0, 1.0)) * 57.2958;   // wysokość nad horyzontem (°)
        vec3 col = uCol[0];
        for (int i = 1; i < N; i++) col = mix(col, uCol[i], smoothstep(uEl[i - 1], uEl[i], e));
        // gwiazdy: drobne, gęściej wyżej, przygasają ku horyzontowi
        vec2 g = vec2(atan(d.x, -d.z), asin(d.y)) * 300.0;
        vec2 cell = floor(g), f = fract(g) - 0.5;
        float r = h21(cell), s = 0.0;
        if (r > 0.9) { vec2 o = vec2(h21(cell + 7.1), h21(cell + 3.3)) - 0.5; float dd = length(f - o * 0.7);
          float b = pow(h21(cell + 1.7), 3.0); s = smoothstep(0.11 + 0.08 * b, 0.0, dd) * (0.04 + 0.5 * b) * (0.85 + 0.15 * sin(uTime * (1.0 + 3.0 * r) + r * 40.0)); }
        col += vec3(0.75, 0.72, 1.0) * s * smoothstep(5.0, 16.0, e) * uStars;
        // tarcza: jaśniejsza u góry, ciemniejsza u dołu, miękka krawędź i słaba poświata
        float a = acos(clamp(dot(d, uSunDir), -1.0, 1.0));
        vec3 up = normalize(vec3(0.0, 1.0, 0.0) - uSunDir * uSunDir.y);
        float v = dot(d - uSunDir * dot(d, uSunDir), up) / sin(uSunR);              // −1 dół … 1 góra tarczy
        vec3 disc = v > 0.0 ? mix(uSunC, uSunT, v) : mix(uSunC, uSunB, -v);
        float edge = smoothstep(uSunR * 1.01, uSunR * 0.97, a);
        col = mix(col, uGlow, 0.35 * exp(-max(0.0, a - uSunR) / (uSunR * 0.35)) * (1.0 - edge));
        col = mix(col, disc, edge);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 32), mat);
  m.frustumCulled = false; m.renderOrder = -2; m.name = 'sky';
  return m;
}

// daleki pas gór: wycinek pierścienia, sylwetka z szumu (kilka grzbietów), barwa niebieskofioletowa w mgle
export function mountains({ radius = 1600, from = -150, to = 150, seed = 3 } = {}) {
  const N = 360, pos = [], col = [], idx = [];
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const ph = Array.from({ length: 6 }, () => rnd() * 6.28);
  const hAt = (t) => {
    let h = 0;
    h += Math.max(0, Math.sin(t * 9 + ph[0])) * 34 + Math.sin(t * 23 + ph[1]) * 10 + Math.sin(t * 57 + ph[2]) * 4;
    h += Math.pow(Math.max(0, Math.sin(t * 5 + ph[3])), 3) * 46;
    return 14 + Math.max(0, h);
  };
  const top = fromScreen([62, 58, 120]), bot = fromScreen([110, 72, 140]);
  for (let i = 0; i <= N; i++) {
    const t = (from + (to - from) * i / N) * Math.PI / 180, x = Math.sin(t) * radius, z = -Math.cos(t) * radius, h = hAt(t);
    pos.push(x, -2, z, x, h, z); col.push(bot.x, bot.y, bot.z, top.x, top.y, top.z);
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  m.name = 'mountains'; m.renderOrder = -1;
  return m;
}

// woda: lustro z falą — odbicie przesunięte szumem (pionowe smugi jak na obrazie), przyciemnione granatem;
// przy brzegu kamery bardziej przezroczysta barwa wody, dalej więcej odbicia (Fresnel)
export function water(geometry, { size = 1024 } = {}) {
  const shader = {
    name: 'DreamWater',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#1c1650') }, uTint: { value: new THREE.Color('#6a5ab8') } },
    vertexShader: /* glsl */`
      uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; uniform float uTime; uniform vec3 uDeep, uTint; varying vec4 vUv; varying vec3 vW;
      #include <logdepthbuf_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        #include <logdepthbuf_fragment>
        vec3 V = normalize(cameraPosition - vW); float fres = 0.35 + 0.65 * pow(1.0 - max(V.y, 0.0), 3.0);
        // fala: drobne, poziomo wyciągnięte zmarszczki (w x dłuższe), przesuwają odbicie głównie w pionie ekranu
        vec2 p = vW.xz * vec2(0.18, 0.9) + vec2(uTime * 0.05, uTime * 0.11);
        float w = n(p) + 0.5 * n(p * 2.7 + 13.0) - 0.75;
        vec4 uv = vUv; uv.y += w * 0.9 * uv.w * 0.04; uv.x += w * 0.15 * uv.w * 0.01;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        // rozmycie w pionie: kilka próbek wzdłuż ekranu
        refl = (refl + texture2DProj(tDiffuse, uv + vec4(0.0, 0.012 * uv.w, 0.0, 0.0)).rgb + texture2DProj(tDiffuse, uv - vec4(0.0, 0.012 * uv.w, 0.0, 0.0)).rgb) / 3.0;
        vec3 col = mix(uDeep, refl * mix(vec3(1.0), uTint * 1.45, 0.35), fres);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
  const r = new Reflector(geometry, { textureWidth: size, textureHeight: Math.round(size * 0.6), clipBias: 0.003, shader });
  r.name = 'water';
  return r;
}
