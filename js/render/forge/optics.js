// Barwy z fizyki światła (bez Three.js): żar z prawa Plancka i barwy nalotowe z interferencji w cienkiej warstwie tlenku.
//   cie(λ) → [x̄, ȳ, z̄] — funkcje dopasowania barw CIE 1931 (przybliżenie wieloma gaussami: Wyman, Sloan, Shirley 2013)
//   xyz2rgb([X, Y, Z]) → liniowe sRGB (D65)
//   glow(Tc, eps) → { rgb: liniowe sRGB o jasności Y = 1, L: luminancja [cd/m²] } — ciało szare o emisyjności eps
//   glowLUT(T0, T1, n, eps) → Float32Array n × 4 (r, g, b w cd/m², luminancja) — do tekstury w shaderze
//   filmRGB(dNm, film, metal) → liniowe sRGB odbicia (białe światło D65) od metalu pod warstwą tlenku grubości d
//   filmLUT(dMax, n) → Float32Array n × 4
// Stała Plancka: B(λ,T) = 2hc²/λ⁵ / (e^(hc/λkT) − 1); luminancja L = 683 lm/W · ∫ ε B ȳ dλ.
const H = 6.62607015e-34, C0 = 299792458, KB = 1.380649e-23;
const g = (x, mu, s1, s2) => { const t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };
export function cie(l) {
  return [
    1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2),
    0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1),
    1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8),
  ];
}
export const xyz2rgb = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
const planck = (lnm, TK) => { const l = lnm * 1e-9; return (2 * H * C0 * C0) / (l ** 5) / (Math.exp((H * C0) / (l * KB * TK)) - 1); };   // W·sr⁻¹·m⁻³

export function glow(Tc, eps = 0.7) {
  const TK = Tc + 273.15; let X = 0, Y = 0, Z = 0;
  for (let l = 380; l <= 780; l += 5) { const b = planck(l, TK) * 5e-9, c = cie(l); X += b * c[0]; Y += b * c[1]; Z += b * c[2]; }
  const L = 683 * eps * Y;   // cd/m²
  if (!(Y > 0)) return { rgb: [0, 0, 0], L: 0 };
  const rgb = xyz2rgb([X / Y, 1, Z / Y]).map((v) => Math.max(0, v));
  return { rgb, L };
}
export function glowLUT(T0 = 350, T1 = 1600, n = 256, eps = 0.7) {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const T = T0 + (T1 - T0) * i / (n - 1), q = glow(T, eps); out[i * 4] = q.rgb[0] * q.L; out[i * 4 + 1] = q.rgb[1] * q.L; out[i * 4 + 2] = q.rgb[2] * q.L; out[i * 4 + 3] = q.L; }
  return out;
}

// --- cienka warstwa: odbicie przy padaniu prostopadłym, wzory Airy'ego z zespolonymi współczynnikami załamania ---
// film — tlenek żelaza w barwach nalotowych (magnetyt z hematytem): n ≈ 2,6, k ≈ 0,15 (szacunek z tablic optycznych
// Fe₃O₄ i α-Fe₂O₃ w świetle widzialnym); metal — żelazo: n ≈ 2,9, k ≈ 3,0 (ok. 550 nm, Johnson i Christy 1974).
const cx = (re, im = 0) => ({ re, im });
const add = (a, b) => cx(a.re + b.re, a.im + b.im), sub = (a, b) => cx(a.re - b.re, a.im - b.im);
const mul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const cexp = (a) => { const e = Math.exp(a.re); return cx(e * Math.cos(a.im), e * Math.sin(a.im)); };
export const FILM = { n: 2.6, k: 0.15 }, IRON = { n: 2.9, k: 3.0 };
export function filmReflect(lnm, dnm, film = FILM, metal = IRON) {
  const n0 = cx(1), n1 = cx(film.n, film.k), n2 = cx(metal.n, metal.k);
  const r01 = div(sub(n0, n1), add(n0, n1)), r12 = div(sub(n1, n2), add(n1, n2));
  // faza w warstwie: δ = 2π n1 d / λ; e^(2iδ) (z tłumieniem przez k)
  const d = mul(n1, cx(2 * Math.PI * dnm / lnm)), e2 = cexp(mul(cx(0, 2), d));
  const r = div(add(r01, mul(r12, e2)), add(cx(1), mul(mul(r01, r12), e2)));
  return r.re * r.re + r.im * r.im;
}
// widmo oświetlenia ≈ D65 — tu płaskie (białe równoenergetyczne), wynik normalizowany do bieli (Y = 1 dla R = 1)
export function filmRGB(dnm, film = FILM, metal = IRON) {
  let X = 0, Y = 0, Z = 0, Yw = 0, Xw = 0, Zw = 0;
  for (let l = 380; l <= 780; l += 5) { const R = filmReflect(l, dnm, film, metal), c = cie(l); X += R * c[0]; Y += R * c[1]; Z += R * c[2]; Xw += c[0]; Yw += c[1]; Zw += c[2]; }
  // biel równoenergetyczna E → D65 (prosta poprawka von Kriesa na osiach XYZ)
  const wD65 = [0.95047, 1, 1.08883];
  return xyz2rgb([X / Xw * wD65[0], Y / Yw, Z / Zw * wD65[2]]).map((v) => Math.max(0, v));
}
export function filmLUT(dMax = 250, n = 256) {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const c = filmRGB(dMax * i / (n - 1)); out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 1; }
  return out;
}
