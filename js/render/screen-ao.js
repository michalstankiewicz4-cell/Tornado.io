// Przyciemnienie zakamarków (ambient occlusion) z głębi obrazu: ile nieba nad punktem zasłaniają powierzchnie w pobliżu.
// Metoda horyzontów (GTAO — Jimenez i in. 2016, „Practical Realtime Strategies for Accurate Indirect Occlusion”):
// w kilku płaszczyznach przez punkt szuka najwyższego horyzontu po obu stronach w promieniu radius [m] i całkuje
// widoczną część półkuli z wagą cosinusa — wynik to ułamek światła otoczenia, nie dobrany mnożnik.
// Liczone w połowie rozdzielczości: 2 płaszczyzny × 2 strony × 5 kroków, obracane wzorem 4 × 4, potem wygładzenie
// 4 × 4, które omija krawędzie głębi. Potok kamery (js/render/sea/look.js, setAO) nakłada to na obraz, dobierając
// z czterech sąsiednich próbek te z tej samej głębi.
// createScreenAO(renderer) → { resize(w, h), render(depthTexture, camera, { radius }) → tekstura (r — widoczność 0…1), texture, dispose() }
// Ograniczenia: widzi tylko to, co jest na obrazie; przezroczyste rzeczy bez zapisu głębi (szkło, woda) pomija;
//   potok przyciemnia nim cały obraz, także światło lamp — stąd siła poniżej 1.
import * as THREE from '../../vendor/three/three.module.js';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD = /* glsl */`
precision highp float;
uniform sampler2D tDepth, tAO; uniform mat4 proj, projInv; uniform vec2 texel, full; uniform float radius;
varying vec2 vUv;
// zawsze środek piksela głębi: próbka między pikselami dałaby głębię sąsiada — pasy na podłodze oglądanej pod kątem
vec2 snap(vec2 s){ return (floor(s / full + 0.01) + 0.5) * full; }
float viewZ(vec2 s){ float d = textureLod(tDepth, snap(s), 0.0).r * 2.0 - 1.0; return (projInv[2][2] * d + projInv[3][2]) / (projInv[2][3] * d + projInv[3][3]); }
vec3 viewPos(vec2 s){ s = snap(s); float d = textureLod(tDepth, s, 0.0).r; vec4 v = projInv * vec4(s * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
`;
const AO = HEAD + /* glsl */`
const float PI = 3.14159265, HALF_PI = 1.57079633;
float bayer(vec2 p){ vec2 q = floor(mod(p, 4.0)), a = mod(q, 2.0), b = floor(q * 0.5); return (4.0 * mod(2.0 * a.x + 3.0 * a.y, 4.0) + mod(2.0 * b.x + 3.0 * b.y, 4.0)) / 16.0; }
void main(){
  if (textureLod(tDepth, vUv, 0.0).r >= 1.0) { gl_FragColor = vec4(1.0); return; }
  vec3 P = viewPos(vUv);
  // normalna z głębi: z każdej strony ta różnica, która nie przeskakuje krawędzi
  vec2 e = full;
  vec3 l = P - viewPos(vUv - vec2(e.x, 0.0)), r = viewPos(vUv + vec2(e.x, 0.0)) - P, b = P - viewPos(vUv - vec2(0.0, e.y)), t = viewPos(vUv + vec2(0.0, e.y)) - P;
  vec3 dx = abs(l.z) < abs(r.z) ? l : r, dy = abs(b.z) < abs(t.z) ? b : t, N = normalize(cross(dx, dy));
  float ortho = proj[3][3];
  vec3 V = ortho > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(-P);
  if (dot(N, V) < 0.0) N = -N;
  // promień w obrazie (ułamek wysokości), najwyżej ćwiartka obrazu
  float rv = radius * proj[1][1] * 0.5 / (ortho > 0.5 ? 1.0 : max(-P.z, 1e-3));
  rv = min(rv, 0.25);
  float aspect = texel.x / texel.y;                       // szerokość piksela w ułamku szerokości do wysokości w ułamku wysokości
  if (rv < texel.y) { gl_FragColor = vec4(1.0); return; }
  float n1 = bayer(gl_FragCoord.xy), n2 = fract(bayer(gl_FragCoord.yx + vec2(1.0, 2.0)) + 0.5), vis = 0.0;
  P += N * 0.002 * max(-P.z, 0.05);                       // odsunięcie od własnej powierzchni (błąd zapisu głębi)
  for (int s = 0; s < 2; s++) {
    float phi = (float(s) + n1) * HALF_PI; vec2 w = vec2(cos(phi), sin(phi));
    vec3 D = vec3(w, 0.0), ortD = D - V * dot(D, V), axis = normalize(cross(D, V)), pn = N - axis * dot(N, axis);
    float pl = length(pn); if (pl < 1e-4) { vis += 0.5; continue; }
    float g = sign(dot(ortD, pn)) * acos(clamp(dot(pn, V) / pl, -1.0, 1.0));
    float h0 = -1.0, h1 = -1.0;
    for (int i = 0; i < 5; i++) {
      float k = (float(i) + 0.15 + 0.85 * n2) / 5.0; k *= k;   // gęściej przy punkcie
      vec2 o = w * vec2(aspect, 1.0) * max(rv * k, texel.y * float(i + 1));
      vec3 a = viewPos(vUv + o) - P, c = viewPos(vUv - o) - P;
      float la = length(a), lc = length(c);
      h0 = max(h0, mix(-1.0, dot(a, V) / la, clamp(2.0 - 2.0 * la / radius, 0.0, 1.0)));   // zanikanie od połowy promienia
      h1 = max(h1, mix(-1.0, dot(c, V) / lc, clamp(2.0 - 2.0 * lc / radius, 0.0, 1.0)));
    }
    float a0 = g + min(acos(clamp(h0, -1.0, 1.0)) - g, HALF_PI), a1 = g + max(-acos(clamp(h1, -1.0, 1.0)) - g, -HALF_PI);
    float cg = cos(g), sg = sin(g);
    vis += pl * 0.25 * ((-cos(2.0 * a0 - g) + cg + 2.0 * a0 * sg) + (-cos(2.0 * a1 - g) + cg + 2.0 * a1 * sg));
  }
  gl_FragColor = vec4(clamp(vis * 0.5, 0.0, 1.0));
}`;
const BLUR = HEAD + /* glsl */`
void main(){
  float z = viewZ(vUv), s = 0.0, w = 0.0;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 q = vUv + (vec2(float(x), float(y)) + 0.5) * texel;
    float k = exp(-abs(viewZ(q) - z) / (0.02 * abs(z) + 0.002)) + 1e-4;
    s += textureLod(tAO, q, 0.0).r * k; w += k;
  }
  gl_FragColor = vec4(s / w);
}`;

export function createScreenAO(renderer) {
  const u = { tDepth: { value: null }, tAO: { value: null }, proj: { value: new THREE.Matrix4() }, projInv: { value: new THREE.Matrix4() }, texel: { value: new THREE.Vector2() }, full: { value: new THREE.Vector2() }, radius: { value: 0.5 } };
  const mat = (f) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  const mAO = mat(AO), mBlur = mat(BLUR), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mAO); quad.frustumCulled = false;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scene.add(quad);
  let a = null, b = null, W = 0, H = 0;
  const free = () => { for (const t of [a, b]) if (t) t.dispose(); a = b = null; };
  return {
    get texture() { return b ? b.texture : null; }, get size() { return [W, H]; },
    // w, h — rozmiar obrazu sceny; wynik w połowie
    resize(w, h) {
      const nw = Math.max(2, Math.ceil(w / 2)), nh = Math.max(2, Math.ceil(h / 2));
      u.full.value.set(1 / w, 1 / h); if (nw === W && nh === H && a) return;
      free(); W = nw; H = nh; u.texel.value.set(1 / W, 1 / H);
      const o = { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      a = new THREE.WebGLRenderTarget(W, H, o); b = new THREE.WebGLRenderTarget(W, H, o);
    },
    render(depth, camera, { radius = 0.5 } = {}) {
      if (!a) return null;
      const prev = renderer.getRenderTarget();
      u.tDepth.value = depth; u.proj.value.copy(camera.projectionMatrix); u.projInv.value.copy(camera.projectionMatrixInverse); u.radius.value = radius;
      quad.material = mAO; renderer.setRenderTarget(a); renderer.render(scene, cam);
      u.tAO.value = a.texture; quad.material = mBlur; renderer.setRenderTarget(b); renderer.render(scene, cam); u.tAO.value = null;
      renderer.setRenderTarget(prev);
      return b.texture;
    },
    dispose() { free(); mAO.dispose(); mBlur.dispose(); quad.geometry.dispose(); },
  };
}
