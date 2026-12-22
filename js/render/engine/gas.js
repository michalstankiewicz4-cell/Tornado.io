/* Gaz w cylindrze (js/render/engine/gas.js): walec między denkiem tłoka a głowicą, rysowany w przekroju. Barwa ładunku z temperatury
   i składu, a front płomienia — kula rosnąca od świecy tak, żeby spaliła tyle ładunku, ile liczy fizyka (udział spalony x). */
import * as THREE from '../../../vendor/three/three.module.js';
export function createGas(R, plug) {
  const u = { uTop: { value: 0.1455 }, uBot: { value: 0.1 }, uT: { value: 300 }, uX: { value: 0 }, uP: { value: 1 }, uOn: { value: 0 }, uF: { value: 0 }, uPlug: { value: new THREE.Vector3(...plug) }, uTime: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vP; uniform float uTop; uniform float uBot; void main() { vP = vec3(position.x, mix(uBot, uTop, position.y), position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uTop, uBot, uT, uX, uP, uOn, uF, uTime; uniform vec3 uPlug; uniform vec3 uCam; uniform vec4 uCut[2];
float h3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() { vec3 d = normalize(vP - uCam); float R = ${R.toFixed(5)};
  float a = dot(d.xz, d.xz), b = dot(uCam.xz, d.xz), c = dot(uCam.xz, uCam.xz) - R * R, D = b * b - a * c; if (D < 0.0) discard; float t0 = (-b - sqrt(D)) / a, t1 = (-b + sqrt(D)) / a; float y0 = (uBot - uCam.y) / d.y, y1 = (uTop - uCam.y) / d.y; t0 = max(t0, min(y0, y1)); t1 = min(t1, max(y0, y1));
  for (int i = 0; i < 2; i++) { float k = dot(uCut[i].xyz, d), q = dot(uCut[i].xyz, uCam) + uCut[i].w; if (abs(k) > 1e-6) { float z = -q / k; if (k > 0.0) t0 = max(t0, z); else t1 = min(t1, z); } } t0 = max(t0, 0.0); if (t1 <= t0) discard;
  float L = t1 - t0, st = L / 14.0; vec3 col = vec3(0.0); float A = 0.0, hot = clamp((uT - 700.0) / 1900.0, 0.0, 1.0);
  for (int i = 0; i < 14; i++) { vec3 p = uCam + d * (t0 + (float(i) + 0.5) * st); float w = n3(p * 160.0 + uTime * 40.0) * 0.6 + n3(p * 420.0) * 0.4, r = distance(p, uPlug), fr = uF * (1.0 + 0.25 * (w - 0.5)); vec3 e = vec3(0.0); float k = 0.0;
    if (uX > 0.001 && uX < 0.999) { float in_ = smoothstep(fr + 0.001, fr - 0.001, r), ed = exp(-pow((r - fr) / 0.0022, 2.0)); e = vec3(0.25, 0.5, 1.6) * ed * 260.0 + mix(vec3(0.9, 0.28, 0.05), vec3(1.0, 0.62, 0.3), hot) * in_ * 70.0 * (0.5 + w) * hot; k = in_ * 14.0 + ed * 20.0; }
    else { e = vec3(1.0, 0.42, 0.13) * 46.0 * hot * hot * (0.6 + 0.8 * w); k = 5.0 * hot; }
    e += vec3(0.25, 0.55, 0.62) * uOn * 1.6 * uP * (0.7 + 0.6 * w); k += uOn * uP * 2.0;
    col += e * st * (1.0 - A); A += (1.0 - A) * (1.0 - exp(-k * st)); }
  gl_FragColor = vec4(col, min(A, 0.6)); }` });
  u.uCam = { value: new THREE.Vector3() }; u.uCut = { value: [new THREE.Vector4(), new THREE.Vector4()] };
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 56).translate(0, 0.5, 0), m); mesh.frustumCulled = false; mesh.renderOrder = 4; const inv = new THREE.Matrix4(), pl = new THREE.Plane(), light = new THREE.PointLight(0xff9a50, 0, 0.055, 1.5);
  return { mesh, light, update(en, camera, crown, cut, time) {
    const x = en.G.burn ? en.G.burn.x : 0, r2 = (Math.max(0, x) * 1.05) ** (1 / 2.6) * 0.058, G = en.G; u.uBot.value = Math.min(crown, u.uTop.value - 0.0005); u.uT.value = G.T; u.uX.value = x; u.uF.value = r2; u.uP.value = Math.min(4, G.p / 1e5 / 3); u.uOn.value = Math.min(1, G.fresh / Math.max(1e-9, G.m)); u.uTime.value = time; 
    mesh.updateWorldMatrix(true, false); u.uCam.value.copy(camera.position).applyMatrix4(inv.copy(mesh.matrixWorld).invert()); u.uCut.value.forEach((q, i) => { if (!cut) q.set(0, 0, 0, 1); else { pl.copy(cut[i]).applyMatrix4(inv); q.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); } });   // zostaje n·p + c ≥ 0
    const h = Math.max(0, (G.T - 900) / 1700); light.position.set(0, (crown + 0.1455) / 2, 0.012); light.intensity = h * h * 0.10; } };
}
