/* Płomień i dym dużych rakiet (js/render/launch/jet.js).
   createJet(uN) — strumień z dysz liczony w objętości (promień przez pole świecenia): szerokość i kształt wynikają ze stosunku ciśnienia
   w wylocie dyszy do ciśnienia powietrza (przy ziemi wąski, z węzłami uderzeniowymi; w próżni szeroki i przezroczysty dzwon).
     → { mesh, set({ re, ring, pr, k, h, kind, t }) } ; re promień wylotu (m), ring [liczba dysz na obwodzie, promień okręgu, czy środkowa]
   createTrail(uN) — kłęby dymu, pary i pyłu: billboardy z czasem i miejscem narodzin, ruch i wzrost liczy shader.
     → { mesh, emit(p, v, size, dens, life, grow, tone, t), update({ t, origin, wind, sun, amb, dir }), clear() } */
import * as THREE from '../../../vendor/three/three.module.js';
export const KIND = {   // rdzeń, obrzeże, udział węzłów, jasność; kero — nafta i tlen, solid — stały z aluminium, hybrid — nadtlenek wodoru i polietylen, kick — mały silnik
  kero: { a: [1.0, 0.78, 0.48], b: [1.0, 0.36, 0.09], vac: [0.42, 0.52, 0.85], dia: 0.9, g: 1.0, len: 15 }, solid: { a: [1.0, 0.92, 0.76], b: [1.0, 0.55, 0.20], vac: [0.95, 0.80, 0.62], dia: 0.25, g: 2.2, len: 17 }, hybrid: { a: [1.0, 0.72, 0.42], b: [0.95, 0.38, 0.13], vac: [0.55, 0.50, 0.70], dia: 1.1, g: 0.75, len: 12 }, kick: { a: [0.8, 0.8, 1.0], b: [0.6, 0.6, 0.9], vac: [0.45, 0.52, 0.8], dia: 0, g: 0.5, len: 10 },
};
export function createJet(uN) {
  const U = { uN: { value: uN }, uRe: { value: 0.1 }, uRing: { value: new THREE.Vector3(0, 0, 1) }, uPr: { value: 1 }, uK: { value: 0 }, uT: { value: 0 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uDia: { value: 1 }, uBox: { value: new THREE.Vector2(1, 5) }, uCam: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector3() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
    vertexShader: 'uniform vec2 uBox; varying vec3 vP; void main() { vec3 p = vec3(position.x * uBox.x, -(position.y + 0.5) * uBox.y, position.z * uBox.x); vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: /* glsl */`precision highp sampler3D; uniform sampler3D uN; uniform float uRe, uPr, uK, uT, uDia; uniform vec3 uRing, uA, uB, uV, uCam, uS; uniform vec2 uBox; varying vec3 vP;
void main() {
  vec3 d = normalize(vP - uCam); vec3 inv = 1.0 / d, lo = vec3(-uBox.x, -uBox.y, -uBox.x), hi = vec3(uBox.x, 0.0, uBox.x), a = (lo - uCam) * inv, b = (hi - uCam) * inv, mn = min(a, b), mx = max(a, b); float t0 = max(0.0, max(mn.x, max(mn.y, mn.z))), t1 = min(mx.x, min(mx.y, mx.z)); if (t1 <= t0) discard;
  float R0 = max(uRe, uRing.y + uRe), S = uS.x, tg = uS.y, L = uS.z; const int N = 36; float tc = clamp(-dot(uCam.xz, d.xz) / max(1e-4, dot(d.xz, d.xz)), t0, t1), b0 = R0 * 1.6, u0 = asinh((t0 - tc) / b0), du = (asinh((t1 - tc) / b0) - u0) / float(N), jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 col = vec3(0.0);
  for (int i = 0; i < N; i++) { float uu = u0 + (float(i) + jit) * du, dt = b0 * cosh(uu) * du; vec3 p = uCam + d * (tc + b0 * sinh(uu)); float z = -p.y, r = length(p.xz), re = uRe, mg = uRing.x > 0.5 ? smoothstep(1.5, 9.0, z / uRe) : 1.0;
    float rn = r; if (uRing.x > 0.5 && mg < 1.0) { float an = atan(p.z, p.x), s = 6.2831853 / uRing.x, f = mod(an + s * 0.5, s) - s * 0.5; rn = length(vec2(r * cos(f) - uRing.y, r * sin(f))); if (uRing.z > 0.5) rn = min(rn, r); }
    float R1 = mix(uRe, R0, mg), rj = R1 + S * (1.0 - exp(-z * tg / S)), q = mix(rn, r, mg) / (uRing.x > 0.5 ? mix(uRe + S * (1.0 - exp(-z * tg / S)), rj, mg) : rj);
    vec3 np = vec3(p.x, p.y + uT * 60.0 * (0.4 + uRe), p.z) / (R0 * 7.0 + 0.6 * rj); vec2 n = textureLod(uN, np * vec3(1.0, 0.28, 1.0), 0.0).rg; float tur = (n.r - 0.5) * smoothstep(0.0, 10.0, z / R0) * 0.95; q *= 1.0 + tur; if (q > 1.7) continue;
    float dens = R1 * R1 / (rj * rj), core = exp(-q * q * 5.5), rim = exp(-q * q * 2.0), y = z / L, fade = exp(-y * y * 2.4) * smoothstep(1.9, 1.45, y), vac = smoothstep(4.0, 60.0, uPr);
    float cell = max(1.6, 2.3 * sqrt(uPr)) * mix(uRe, R0, mg), dm = pow(0.5 + 0.5 * cos(6.2831853 * z / cell - 2.2), 5.0) * exp(-z / cell * 0.33) * exp(-q * q * 9.0) * uDia * (1.0 - vac) * smoothstep(0.15, 0.9, uPr);
    float after = smoothstep(0.02, 0.35, y) * (1.0 - vac);   // dopalanie w powietrzu — daje je dopiero tlen z otoczenia
    vec3 e = uA * core * (1.0 + 3.5 * dm) * mix(0.9, 0.75, y) + uB * rim * (0.35 + 1.1 * after) * (0.6 + 0.8 * n.g); vec3 ev = uV * (exp(-q * q * 3.0) * 0.8 + 0.5 * exp(-pow((q - 0.85) * 5.0, 2.0))) + uA * core * exp(-z / (R0 * 3.0)) * 1.4;
    col += mix(e * mix(dens, 1.0, 0.55 * (1.0 - vac)), ev * dens * 0.55, vac) * fade / R0 * dt; }
  gl_FragColor = vec4(col * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), m); mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false; mesh.name = 'jet'; const inv = new THREE.Matrix4();
  return { mesh, U, set({ re, ring, pr, k, kind, t, floor = 1e9 }, camera) {   // floor — odległość dyszy od ziemi: strumień się na niej kończy

    mesh.visible = k > 0.01; if (!mesh.visible) return; const K = KIND[kind] || KIND.kero, p = Math.max(0.3, Math.min(4e5, pr)), R0 = ring ? ring[1] + re : re, lp = Math.log10(Math.max(1, p)), S = p > 1 ? R0 * Math.min(90, 1.25 * p ** 0.42) : R0 * 0.25, tg = p > 1 ? Math.tan(Math.min(1.12, 0.07 + 0.30 * lp)) : 0.05, L = p > 40 ? Math.max(R0 * K.len, S * 1.6) : R0 * K.len * (1 + 0.35 * lp);
    U.uRe.value = re; U.uRing.value.set(ring ? ring[0] : 0, ring ? ring[1] : 0, ring && ring[2] ? 1 : 0); U.uPr.value = p; U.uK.value = k * K.g * 1.5; U.uT.value = t; U.uA.value.set(...K.a); U.uB.value.set(...K.b); U.uV.value.set(...K.vac); U.uDia.value = K.dia; U.uS.value.set(S, tg, L); U.uBox.value.set((R0 + S) * 1.25, Math.max(0.05, Math.min(floor, L * 1.9))); mesh.updateWorldMatrix(true, false); U.uCam.value.copy(camera.position).applyMatrix4(inv.copy(mesh.matrixWorld).invert());
  } };
}

export function createTrail(uN, N = 15000) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = (z) => new THREE.InstancedBufferAttribute(new Float32Array(N * z), z).setUsage(THREE.DynamicDrawUsage), org = A(4), vel = A(4), prm = A(4), add = A(1); for (let i = 0; i < N; i++) org.array[i * 4 + 3] = -1e6; g.setAttribute('aO', org); g.setAttribute('aV', vel); g.setAttribute('aP', prm); g.setAttribute('aC', add); g.instanceCount = N;
  const U = { uN: { value: uN }, uT: { value: 0 }, uO: { value: new THREE.Vector3() }, uW: { value: new THREE.Vector3() }, uJ: { value: new THREE.Vector3() }, uSun: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0.3, 0.35, 0.4) }, uDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uGlow: { value: new THREE.Vector4(0, -1e5, 0, 0) }, uGK: { value: 0.02 }, uGC: { value: new THREE.Color(1, 0.52, 0.18) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec4 aO, aV, aP; attribute float aC; uniform float uT; uniform vec3 uO, uW, uJ; varying vec2 vU; varying float vA, vS, vC; varying vec3 vW, vR, vUp, vF;
void main() { float t = uT - aO.w, L = aP.z; if (t < 0.0 || t > L) { gl_Position = vec4(2.0); return; } float dr = 1.0 - exp(-t * 2.2), s = aP.x * (1.0 + aP.w * (1.0 - exp(-t * 0.5)) * 6.0 + aP.w * 0.42 * t); vec3 w = uW * smoothstep(0.0, 60.0, aO.y) + uJ * exp(-pow((aO.y - 11000.0) / 3800.0, 2.0)); vec3 p = (aO.xyz - uO) + aV.xyz * dr / 2.2 + w * (t - dr / 2.2) + vec3(0.0, min(t, 14.0) * 0.55 * aC, 0.0);
 p += (vec3(fract(aV.w * 91.7), fract(aV.w * 37.3), fract(aV.w * 13.1)) - 0.5) * vec3(1.6, 1.0, 1.6) * s * dr; float gy = -uO.y; if (p.y < gy + s * 0.55 && aO.y < 400.0) p.y = gy + s * 0.55; float an = aV.w * 6.283 + t * (fract(aV.w * 7.7) - 0.5) * 0.35; vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vF = cross(vR, vUp); vec2 q = position.xy, r = vec2(q.x * cos(an) - q.y * sin(an), q.x * sin(an) + q.y * cos(an)); vW = p + (vR * r.x + vUp * r.y) * s; vU = q; vS = aV.w; vC = aC; vA = aP.y * smoothstep(0.0, 0.06, t) * pow(1.0 - t / L, 1.4) / (1.0 + 0.05 * aP.w * t); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `precision highp sampler3D; uniform sampler3D uN; uniform vec3 uSun, uAmb, uDir; uniform vec4 uGlow; uniform float uGK; uniform vec3 uGC; varying vec2 vU; varying float vA, vS, vC; varying vec3 vW, vR, vUp, vF;
void main() { float r = length(vU); if (r > 1.0) discard; vec2 n = texture(uN, vec3(vU * 0.16 + vS * 7.3, vS * 3.1)).rg, n2 = texture(uN, vec3(vU * 0.42 - vS * 5.1, vS * 9.7)).rg; float f = n.r * 0.65 + n2.g * 0.4, d = smoothstep(1.0, 0.25, r + (f - 0.5) * 1.1) * smoothstep(1.0, 0.8, r), a = clamp(d * vA, 0.0, 0.97); if (a < 0.004) discard;
 vec3 nn = normalize(vR * vU.x + vUp * vU.y + vF * (0.35 + f)); float l = 0.30 + 0.70 * max(0.0, dot(nn, uDir) * 0.65 + 0.35), g = uGlow.w / (1.0 + dot(vW - uGlow.xyz, vW - uGlow.xyz) * uGK); vec3 c = mix(vec3(0.80), vec3(0.62, 0.56, 0.47), step(1.5, vC)) * (0.72 + 0.5 * f) * (uSun * l + uAmb) * 0.3183 + uGC * g; if (vC > 2.5) c = mix(vec3(0.10, 0.08, 0.07), vec3(5.0, 1.7, 0.35) * (0.4 + f), clamp(vA * 1.6 - 0.25, 0.0, 1.0)); gl_FragColor = vec4(c, a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'trail'; let i = 0, dirty = false;
  return { mesh, U, emit(p, v, size, dens, life, grow, tone, t) { const k = i * 4; org.array.set([p[0], p[1], p[2], t], k); vel.array.set([v[0], v[1], v[2], Math.random()], k); prm.array.set([size, dens, life, grow], k); add.array[i] = tone; i = (i + 1) % N; dirty = true; }, update(t) { U.uT.value = t; if (dirty) { org.needsUpdate = vel.needsUpdate = prm.needsUpdate = add.needsUpdate = true; dirty = false; } }, clear() { for (let q = 0; q < N; q++) org.array[q * 4 + 3] = -1e6; org.needsUpdate = true; } };
}
