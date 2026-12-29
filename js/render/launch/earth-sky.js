/* Ziemia i niebo dla dużych rakiet (js/render/launch/earth-sky.js): jeden shader tła od wyrzutni po orbitę.
   Kula ziemska ze zdjęć NASA i linii brzegowych Natural Earth (assets/earth/, tools/earth/build-earth.py), powietrze — rozpraszanie Rayleigha,
   Mie i ozon liczone wzdłuż promienia, chmury w dwóch warstwach, słońce, gwiazdy, światła miast po nocnej stronie.
     createEarthSky(renderer, base) → { mesh, load(site), set(o), sunAt(h, cosZ), env(renderer), dispose() }
   Jednostki w shaderze: kilometry; układ jak w js/behaviors/launch/earth.js (x wschód, y góra, z południe), kamera podawana osobno, więc
   scena może być liczona względem rakiety. Bez Three.js w fizyce; tu tylko obraz. */
import * as THREE from '../../../vendor/three/three.module.js';
const RE = 6371, E0 = 9;   // promień Ziemi (km), natężenie słońca w jednostkach sceny

/** szum 3D powtarzalny (dwa niezależne kanały po trzy oktawy) */
export function noise3() {
  const N = 64, d = new Uint8Array(N * N * N * 2), lat = (n, s) => { let a = s; const L = new Float32Array(n * n * n); for (let i = 0; i < L.length; i++) { a = Math.imul(a ^ (a >>> 15), 2246822519) + 0x9e3779b9 | 0; L[i] = ((a ^ (a >>> 13)) >>> 0) / 4294967296; } return L; };
  const O = [[8, 0.57], [16, 0.28], [32, 0.15]], T = [0, 1].map((c) => O.map(([n], i) => lat(n, 77 + i * 31 + c * 997)));
  const S = O.map(([n]) => Array.from({ length: N }, (_, i) => { const x = i / N * n, f = x - Math.floor(x); return [Math.floor(x) % n, (Math.floor(x) + 1) % n, f * f * f * (f * (f * 6 - 15) + 10)]; }));
  for (let z = 0, k = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k += 2) for (let c = 0; c < 2; c++) { let v = 0; for (let o = 0; o < 3; o++) { const n = O[o][0], L = T[c][o], [a, b, u] = S[o][x], [e, f, w] = S[o][y], [g, h, q] = S[o][z], m = (i, j, l) => L[(l * n + j) * n + i], p = (l) => { const s = m(a, e, l) + (m(b, e, l) - m(a, e, l)) * u, t = m(a, f, l) + (m(b, f, l) - m(a, f, l)) * u; return s + (t - s) * w; }, r = p(g); v += (r + (p(h) - r) * q) * O[o][1]; } d[k + c] = Math.max(0, Math.min(255, (v - 0.5) * 1.75 * 255 + 128)); }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

export const AIR = /* glsl */`
const float RE = 6371.0, ATM = 100.0; const vec3 BR = vec3(5.802, 13.558, 33.1) * 1e-3, BO = vec3(0.650, 1.881, 0.085) * 1e-3; const float BM = 3.996e-3, HR = 8.0, HM = 1.2;
float chap(float r, float mu, float H) { float X = r / H, h = (r - RE) / H, c = sqrt(1.5708 * X); if (mu >= 0.0) return H * exp(-h) * c / ((c - 1.0) * mu + 1.0); float s = sqrt(max(0.0, 1.0 - mu * mu)), x0 = s * X, c0 = sqrt(1.5708 * x0); return H * (2.0 * c0 * exp(min(30.0, X - x0 - h)) - exp(-h) * c / ((c - 1.0) * -mu + 1.0)); }
vec3 sunT(float r, float mu) { float s = sqrt(max(0.0, 1.0 - mu * mu)), b = mu < 0.0 ? r * s - RE : 9.0, o = r * s / (RE + 25.0), oz = 15.0 / sqrt(max(0.02, 1.0 - o * o)) * smoothstep(40.0, 10.0, r - RE) + (mu < 0.0 ? 15.0 * smoothstep(10.0, 40.0, r - RE) * smoothstep(60.0, 10.0, b) * 8.0 : 0.0); return exp(-(BR * chap(r, mu, HR) + BM * uHaze * 1.11 * chap(r, mu, HM) + BO * oz)) * smoothstep(-6.0, 3.0, b); }
`;
const FRAG = /* glsl */`
precision highp float; precision highp sampler3D;
uniform vec3 uC, uSun; uniform mat3 uE; uniform vec2 uCam; uniform vec4 uShore; uniform float uH, uT, uCover, uCirrus, uHaze, uPx, uEnv, uLocal, uStars, uSnow; uniform sampler2D uMap, uData, uCoast; uniform sampler3D uN; varying vec3 vD;
${AIR}
vec2 ns(vec3 p, float per, float px) { return textureLod(uN, p / per / 8.0 * 1.0, max(0.0, log2(px / per * 8.0))).rg; }   // per — wielkość wzoru, px — wielkość piksela na powierzchni (km)
float h31(vec3 p) { uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u); return float((q.x ^ q.y ^ q.z) * 1597334673u) * 2.3283064e-10; }
vec2 geo(vec3 e) { return vec2(atan(e.y, e.x) / 6.2831853 + 0.5, asin(clamp(e.z, -1.0, 1.0)) / 3.14159265 + 0.5); }
vec4 tex(sampler2D s, vec3 e, float px) { vec2 u = geo(e); return textureLod(s, u, max(0.0, log2(px / 9.8))); }
float sph(float R, float b) { float c = (RE + uH - R) * (RE + uH + R), D = b * b - c; if (D < 0.0) return -1.0; D = sqrt(D); if (c > 0.0) return b < 0.0 ? c / (-b + D) : -1.0; return b < 0.0 ? -b + D : -c / (b + D); }
// chmury: układy pogodowe (setki km) i kłęby (kilometry); wynik — grubość 0…1
float cloudA(vec3 e, float px) { vec3 p = e * RE + vec3(uT * 0.006, 0.0, 0.0); vec2 w = ns(p, 620.0, px); vec3 q = p + (vec3(w, w.x - w.y) - 0.35) * 260.0; float big = ns(q * vec3(1.0, 1.0, 1.6), 1500.0, px).r, mid = ns(q, 130.0, px).g, sm = px < 40.0 ? ns(p, 22.0, px).r : 0.5, ti = px < 8.0 ? ns(p, 4.3, px).g : 0.5, mi = px < 2.0 ? ns(p, 0.9, px).r : 0.5; float v = big * 0.55 + mid * 0.27 + sm * 0.16 + ti * 0.10 + mi * 0.05 - 0.565; return smoothstep(0.0, mix(0.075, 0.16, smoothstep(0.5, 20.0, px)), v + (uCover - 0.5) * 0.55); }
float cloudB(vec3 e, float px) { vec3 p = e * RE; vec2 w = ns(p, 300.0, px); vec3 q = p * vec3(1.0, 1.0, 3.0) + (vec3(w, w.y) - 0.5) * 420.0; return smoothstep(0.52, 0.95, ns(q, 210.0, px).r * 0.6 + ns(q, 48.0, px).g * 0.45) * uCirrus; }
#ifdef PLAIN
uniform vec3 uSea;
vec3 ground(vec3 P, vec3 d, float t, out float water) {   // gładka kula w jednej barwie (planeta na stronie startowej): to samo światło co na Ziemi
  water = 1.0; vec3 n = normalize(P); float mu = dot(n, uSun); vec3 T = sunT(RE + 0.01, mu) * uE0(), amb = vec3(0.30, 0.44, 0.70) * smoothstep(-0.12, 0.30, mu) * 0.24 * E0G + vec3(0.5, 0.6, 1.0) * 0.02; return uSea * (T * max(0.0, mu) + amb) / 3.14159;
}
#else
vec3 ground(vec3 P, vec3 d, float t, out float water) {   // P — punkt na kuli (km od środka, układ lokalny)
  vec3 n = normalize(P), e = uE * n; float px = t * uPx / sqrt(max(0.004, -dot(d, n))); vec4 D = tex(uData, e, px); vec3 c = tex(uMap, e, px).rgb; c = pow(c, vec3(2.2));
  float sd = (D.g * 255.0 - 128.0) / 127.0 * 117.0; vec2 q = vec2(P.x, P.z); float lw = 0.0; if (P.y > 0.0) { lw = smoothstep(390.0, 330.0, max(abs(q.x), abs(q.y))) * uLocal; if (lw > 0.0) { float s2 = (textureLod(uCoast, vec2(q.x, -q.y) / 800.0 + 0.5, max(0.0, log2(px / 0.78))).r * 255.0 - 128.0) / 127.0 * 7.8; sd = mix(sd, s2, lw); } }
  vec3 p = e * RE; vec2 n1 = ns(p, 9.0, px), n2 = ns(p, 1.7, px); sd += (n1.r - 0.5) * mix(9.0, 1.1, lw) + (n2.r - 0.5) * 0.5; float R0 = length(uCam + d.xz * t); if (uLocal > 0.5 && R0 < 3.0 && P.y > 0.0) { float sh = uShore.w > 0.5 ? -(dot(uCam + d.xz * t, uShore.xy) + uShore.z) + (n2.r - 0.5) * 0.05 : 1.0; sd = mix(sh, sd, uShore.w > 0.5 ? smoothstep(1.8, 3.5, R0) : smoothstep(0.9, 1.6, R0)); }   // uShore: kierunek morza, odległość brzegu (km), włączone — wyrzutnia na wodzie
 
  float land = smoothstep(-0.5, 0.5, sd / max(uShore.w > 0.5 && R0 < 2.0 ? 0.012 : 0.12, px * 0.7)); water = 1.0 - land; vec3 mc = tex(uMap, e, px).rgb;
  // ląd: barwa ze zdjęcia, szczegół z szumu (lasy, pola, skały), śnieg wyżej i dalej na północ
  float blue = smoothstep(0.02, 0.10, mc.b - max(mc.r, mc.g) * 0.98); vec3 veg = mix(vec3(0.045, 0.070, 0.022), vec3(0.115, 0.105, 0.055), n1.g); vec3 L = mix(c * 1.35, veg, blue); float near = smoothstep(120.0, 10.0, t); L = mix(L, L * 0.55 + veg * 0.75, 0.55 * near * (1.0 - smoothstep(0.3, 0.7, L.g)));
  float dt = 0.62 + 0.42 * n1.g + 0.36 * n2.r; if (px < 0.4) { vec3 pr = vec3(0.36 * p.x - 0.80 * p.y + 0.48 * p.z, 0.80 * p.x + 0.0 * p.y - 0.60 * p.z, 0.48 * p.x + 0.60 * p.y + 0.64 * p.z); vec2 n3 = ns(p, 0.28, px) * 0.5 + ns(pr, 0.43, px) * 0.5; dt *= 0.62 + 0.76 * n3.g; float f = smoothstep(0.47, 0.56, ns(p, 0.75, px).r * 0.5 + ns(pr, 1.27, px).g * 0.5); L = mix(L, vec3(0.018, 0.034, 0.014), f * 0.75 * near * smoothstep(0.35, 0.8, R0)); }
  if (R0 < 6.0 && P.y > 0.0) { vec3 lp = vec3(uCam + d.xz * t, 0.37).xzy; vec2 a = ns(lp, 0.05, px), b = ns(lp, 0.006, px), k = ns(lp, 0.0011, px), k2 = ns(lp.zyx, 0.00022, px); float g = 1.0 - smoothstep(2.0, 6.0, R0); dt = mix(dt, 0.5 + 0.35 * a.r + 0.4 * b.g + 0.30 * k.r + 0.75 * (k2.r - 0.5) + 0.55 * (ns(lp, 0.00006, px).g - 0.5) + 0.05, g); L = mix(L, mix(vec3(0.050, 0.070, 0.022), vec3(0.150, 0.125, 0.065), smoothstep(0.1, 1.0, a.g * 0.55 + ns(lp, 0.23, px).r * 0.25 + b.r * 0.3)), g * 0.85); }
  if (uShore.w > 0.5 && R0 < 2.5) L = mix(L, vec3(0.34, 0.29, 0.20) * (0.75 + 0.5 * n2.g), smoothstep(0.075, 0.045, sd));
  L *= dt * 1.45; float hgt = D.r * 6.0;
  vec3 up = vec3(0.0, 0.0, 1.0), E = normalize(cross(up, e) + 1e-5), Nn = cross(e, E); float st = max(14.0, px * 1.5) / RE; float hx = tex(uData, normalize(e + E * st), px).r - tex(uData, normalize(e - E * st), px).r, hy = tex(uData, normalize(e + Nn * st), px).r - tex(uData, normalize(e - Nn * st), px).r; vec3 gn = normalize(e - (E * hx + Nn * hy) * 0.9 - (vec3(n1.r, n1.g, n2.g) - 0.5) * (0.22 + hgt * 0.16) * smoothstep(60.0, 5.0, px)); gn = gn * uE;
  float mu = dot(n, uSun); vec3 T = sunT(RE + 0.01, mu) * uE0(); float nl = max(0.0, dot(gn, uSun)); vec3 amb = vec3(0.30, 0.44, 0.70) * smoothstep(-0.12, 0.30, mu) * 0.24 * E0G + vec3(0.5, 0.6, 1.0) * 0.004; float sh = 1.0 - 0.72 * cloudA(normalize(e + uE * uSun * 2.2 / RE / max(0.2, mu)), px);
  vec3 col = L * (T * nl * sh + amb) / 3.14159;
  // woda: ciemna głębia, odbicie nieba według Fresnela, blask słońca na falach
  if (water > 0.0) { vec3 v = -d; float nv = max(0.02, dot(n, v)), F = 0.02 + 0.98 * pow(1.0 - nv, 5.0) * 0.55; vec3 deep = mix(vec3(0.004, 0.017, 0.036), vec3(0.012, 0.055, 0.070), smoothstep(-1.6, 0.0, sd) * 0.8); vec2 wv = ns(p, 0.16, px) - 0.5; vec3 wn = normalize(n + vec3(wv.x, 0.0, wv.y) * 0.10 * smoothstep(0.5, 0.02, px)), hv = normalize(uSun + v); float nh = max(0.0, dot(wn, hv)), a2 = 0.0095, dn = nh * nh * (a2 - 1.0) + 1.0; vec3 sky = vec3(0.20, 0.36, 0.62) * smoothstep(-0.15, 0.4, mu) * E0G * 0.12;
    vec3 w = deep * (T * max(0.0, mu) * sh + amb) / 3.14159 * 1.6 + F * sky * (0.9 + wv.x * 0.8) + T * sh * a2 / (3.14159 * dn * dn) * (0.02 + 0.98 * pow(1.0 - max(0.0, dot(hv, v)), 5.0)) * 0.25 / max(0.15, nv) * step(0.0, mu); col = mix(col, w, water); }
  float night = smoothstep(0.02, -0.14, mu); if (night > 0.0) { float li = D.b; li *= li; li *= 0.35 + 1.3 * smoothstep(0.35, 0.8, n1.r * 0.5 + n2.g * 0.5); li *= mix(0.25 + 3.0 * smoothstep(0.5, 0.8, n2.r) * (0.4 + 1.2 * n2.g), 1.0, smoothstep(0.8, 9.0, px)); col += vec3(1.0, 0.62, 0.27) * li * night * 5.0 * (1.0 - water * 0.9); }
  return col;
}
#endif
vec3 stars(vec3 e) { vec3 c = vec3(0.0); for (int k = 0; k < 2; k++) { float S = k == 0 ? 90.0 : 210.0; vec3 p = e * S, i = floor(p); float h = h31(i + 500.0); if (h > (k == 0 ? 0.985 : 0.975)) { vec3 o = i + 0.25 + 0.5 * vec3(fract(h * 731.0), fract(h * 1711.0), fract(h * 3571.0)); float r = length(cross(e, normalize(o))) , s = max(uPx * 0.85, 0.0006), m = pow(fract(h * 9173.0), 7.0); c += mix(vec3(1.0, 0.78, 0.55), vec3(0.65, 0.80, 1.0), fract(h * 5231.0)) * exp(-r * r / s / s) * (0.05 + 1.6 * m) * (k == 0 ? 1.0 : 0.35); } } float b = dot(e, normalize(vec3(-0.868, -0.198, 0.456))); vec3 q = e * 5.0; c += vec3(0.55, 0.62, 0.80) * 0.010 * exp(-b * b * 26.0) * (0.4 + 1.2 * textureLod(uN, q * 0.21, 0.0).r); return c; }
void main() {
  vec3 d = normalize(vD); float r0 = RE + uH, b = dot(uC, d), mu0 = b / r0; float tG = uH < 0.0 ? -1.0 : sph(RE, b), tTop = sph(RE + ATM, b), t0 = 0.0, t1; bool hit = tG > 0.0;
  if (uH > ATM) { if (tTop < 0.0) { t0 = t1 = 0.0; } else { t0 = tTop; t1 = hit ? tG : -b * 2.0 - tTop; } } else t1 = hit ? tG : tTop;
  vec3 surf = vec3(0.0); float wat; if (hit) surf = ground(uC + d * tG, d, tG, wat);
  // chmury kłębiaste (2,2 km) i pierzaste (9 km)
#ifdef PLAIN
  float tA = -1.0, tB = -1.0, aA = 0.0, aB = 0.0; vec3 cA, cB;
#else
  float tA = sph(RE + 2.2, b), tB = sph(RE + 9.0, b), aA = 0.0, aB = 0.0; vec3 cA, cB; if (hit && tA > tG) tA = -1.0; if (hit && tB > tG) tB = -1.0;
  if (tA > 0.0) { vec3 P = uC + d * tA, n = normalize(P), e = uE * n; float sl = max(0.05, abs(dot(d, n))), px = tA * uPx / sqrt(sl), k = cloudA(e, px); float ld = smoothstep(420.0, 160.0, tA) ; if (uH > 2.2) ld = 1.0; aA = k * (1.0 - exp(-k * 7.0 / max(0.25, sl))) * ld; if (aA > 0.001) { float mu = dot(n, uSun), k2 = cloudA(normalize(e + uE * (uSun - n * mu) * (px * 1.5 + 1.1) / RE), px); vec3 T = sunT(RE + 2.6, mu) * uE0(), am = vec3(0.42, 0.55, 0.78) * smoothstep(-0.12, 0.35, mu) * E0G * 0.13; float up = uH > 2.2 ? 1.0 : 0.0, sh = exp(-1.6 * max(0.0, k2 - k * 0.35)); cA = up > 0.5 ? vec3(0.80) * (T * (0.25 + 0.75 * smoothstep(-0.02, 0.5, mu)) * sh + am * 1.4) / 3.14159 : (T * mix(0.62, 0.16, k) * smoothstep(-0.05, 0.4, mu) * (1.0 + 2.2 * pow(max(0.0, dot(d, uSun)), 12.0) * (1.0 - k)) + am * 1.6) / 3.14159; } }
  if (tB > 0.0 && uCirrus > 0.0) { vec3 P = uC + d * tB, n = normalize(P); float sl = max(0.05, abs(dot(d, n))), px = tB * uPx / sqrt(sl); aB = cloudB(uE * n, px) * 0.55 * (uH > 9.0 ? 1.0 : smoothstep(700.0, 250.0, tB)); float mu = dot(n, uSun); cB = vec3(0.75) * sunT(RE + 9.0, mu) * uE0() * (0.35 + 0.5 * max(0.0, mu) + 1.3 * pow(max(0.0, dot(d, uSun)), 9.0)) / 3.14159; }
#endif
  // powietrze: rozproszone światło wzdłuż promienia
  vec3 L = vec3(0.0), T = vec3(1.0), LA = vec3(0.0), TA = vec3(1.0), LB = vec3(0.0), TB = vec3(1.0); float nu = dot(d, uSun), pR = 0.0596831 * (1.0 + nu * nu), g = 0.78, pM = 0.1193662 * (1.0 - g * g) * (1.0 + nu * nu) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * nu, 1.5));
  if (t1 > t0) { const int N = 18; float hi = smoothstep(35.0, 95.0, uH), ta = t0; for (int i = 0; i < N; i++) { float s = float(i + 1) / float(N), w = mix(s * s, hit ? 1.0 - (1.0 - s) * (1.0 - s) : s, hi), tb = mix(t0, t1, w), dt = tb - ta, tm = ta + dt * 0.5; vec3 P = uC + d * tm; float r = sqrt(max(RE * RE, r0 * r0 + 2.0 * b * tm + tm * tm)), h = r - RE, mu = dot(P, uSun) / r, dR = exp(-h / HR), dM = exp(-h / HM) * uHaze, dO = max(0.0, 1.0 - abs(h - 25.0) / 15.0); vec3 sR = BR * dR, ex = sR + BM * 1.11 * dM + BO * dO, sT = sunT(r, mu) * uE0(), S = sT * (sR * pR + BM * dM * pM) + (sR * vec3(0.9, 1.0, 1.1) + BM * dM) * smoothstep(-0.16, 0.25, mu) * E0G * 0.0085, st = exp(-ex * dt), Q = S * (1.0 - st) / max(ex, vec3(1e-7));
      if (tA > 0.0) { float f = clamp((tA - ta) / dt, 0.0, 1.0); vec3 sf = exp(-ex * dt * f); LA += TA * S * (1.0 - sf) / max(ex, vec3(1e-7)); TA *= sf; } if (tB > 0.0) { float f = clamp((tB - ta) / dt, 0.0, 1.0); vec3 sf = exp(-ex * dt * f); LB += TB * S * (1.0 - sf) / max(ex, vec3(1e-7)); TB *= sf; } L += T * Q; T *= st; ta = tb; } }
  vec3 col = L + T * surf; if (t1 > t0) { float hh = 90.0, bb = b * b - (r0 * r0 - (RE + hh) * (RE + hh)), g2 = hit ? 0.0 : sqrt(max(0.0, bb)); col += vec3(0.10, 0.34, 0.12) * 0.0022 * smoothstep(0.0, 900.0, g2) * smoothstep(80.0, 200.0, uH); } if (!hit) { float lum = dot(col, vec3(0.3, 0.6, 0.1)); if (uEnv < 0.5) { float c1 = acos(clamp(nu, -1.0, 1.0)), px = uPx; col += T * vec3(1.0, 0.96, 0.90) * E0G * (220.0 * smoothstep(0.00465 + px, 0.00465 - px, c1) + 0.35 * exp(-c1 * 60.0) + 0.05 * exp(-c1 * 11.0)); col += T * stars(uE * d) * uStars * smoothstep(0.035, 0.004, lum); } else col += T * vec3(1.0, 0.95, 0.88) * E0G * 0.5 * exp(-acos(clamp(nu, -1.0, 1.0)) * 9.0); }
  bool nearA = tA > 0.0 && (tB < 0.0 || tA < tB); if (!nearA && tA > 0.0) col = mix(col, LA + TA * cA, aA); if (tB > 0.0) col = mix(col, LB + TB * cB, aB); if (nearA) col = mix(col, LA + TA * cA, aA);
  gl_FragColor = vec4(min(col, vec3(900.0)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** o.plain — barwa gładkiej kuli bez lądów, chmur i świateł miast; zdjęcia Ziemi się wtedy nie wczytują */
export function createEarthSky(renderer, base, o = {}) {
  const px1 = (c) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; }, U = { uC: { value: new THREE.Vector3(0, RE, 0) }, uSun: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() }, uE: { value: new THREE.Matrix3() }, uCam: { value: new THREE.Vector2() }, uShore: { value: new THREE.Vector4() }, uH: { value: 0.002 }, uT: { value: 0 }, uCover: { value: 0.45 }, uCirrus: { value: 0.6 }, uHaze: { value: 1 }, uPx: { value: 0.001 }, uEnv: { value: 0 }, uLocal: { value: 0 }, uStars: { value: 1 }, uSnow: { value: 0 }, uMap: { value: px1([30, 50, 70, 255]) }, uData: { value: px1([0, 200, 0, 255]) }, uCoast: { value: px1([200, 200, 200, 255]) }, uN: { value: noise3() } };
  const frag = FRAG.replace('void main() {', 'void main() {').replace(AIR, `#define E0G ${E0.toFixed(1)}\nvec3 uE0() { return vec3(1.0, 0.98, 0.95) * E0G; }\n` + AIR);
  if (o.plain) { U.uSea = { value: new THREE.Color(o.plain) }; U.uCover.value = U.uCirrus.value = 0; }
  const m = new THREE.ShaderMaterial({ uniforms: U, defines: o.plain ? { PLAIN: 1 } : {}, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }', fragmentShader: frag, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: true, fog: false });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m); mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.name = 'earth-sky';
  const L = new THREE.TextureLoader(), tex = (f, srgb) => new Promise((ok) => L.load(base + f, (t) => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; void srgb; ok(t); }, undefined, () => ok(null))), coast = new Map();
  if (!o.plain) Promise.all([tex('earth.jpg'), tex('earth-data.jpg')]).then(([a, b]) => { if (a) U.uMap.value = a; if (b) U.uData.value = b; api.ready = true; if (api.onload) api.onload(a && a.image, b && b.image); });
  // światło słońca na wysokości h (km) przy kosinusie kąta zenitalnego — te same wzory co w shaderze
  const chap = (r, mu, H) => { const X = r / H, h = (r - RE) / H, c = Math.sqrt(1.5708 * X); if (mu >= 0) return H * Math.exp(-h) * c / ((c - 1) * mu + 1); const s = Math.sqrt(1 - mu * mu), x0 = s * X; return H * (2 * Math.sqrt(1.5708 * x0) * Math.exp(Math.min(30, X - x0 - h)) - Math.exp(-h) * c / ((c - 1) * -mu + 1)); }, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const cube = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(0.1, 10, cube), pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); let envT = null;
  const api = { mesh, U, ready: !!o.plain, E0,
    load(site) { if (!coast.has(site)) coast.set(site, tex(`coast-${site}.png`)); return coast.get(site).then((t) => { if (t) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; U.uCoast.value = t; U.uLocal.value = 1; } }); },
    sunAt(h, mu) { const r = RE + Math.max(0.01, h), b = mu < 0 ? r * Math.sqrt(1 - mu * mu) - RE : 9, a = chap(r, mu, 8), k = chap(r, mu, 1.2) * U.uHaze.value * 3.996e-3 * 1.11, v = ss(-6, 3, b); return [5.802e-3, 13.558e-3, 33.1e-3].map((q, i) => Math.exp(-(q * a + k + [0.65e-3, 1.881e-3, 0.085e-3][i] * 15 / Math.max(0.15, Math.abs(mu)) * ss(40, 10, h))) * v * E0); },
    /** odbicia i światło otoczenia z tego samego nieba */
    env() { const p = mesh.parent, tm = renderer.toneMapping; es.add(mesh); U.uEnv.value = 1; const k = U.uPx.value; U.uPx.value = 0.03; renderer.toneMapping = THREE.NoToneMapping; cc.update(renderer, es); U.uEnv.value = 0; U.uPx.value = k; renderer.toneMapping = tm; if (p) p.add(mesh); const t = pm.fromCubemap(cube.texture, envT); envT = t; return t.texture; },
    dispose() { m.dispose(); pm.dispose(); cube.dispose(); } };
  return api;
}
