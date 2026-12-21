// Zwierzęta terrarium — wygląd (właściciel, 2026-12-22: „dżdżownica i ślimak”, para; „powierzchnia skóry PBR, wilgotna”).
// Dżdżownica kompostowa Eisenia fetida: 26–130 mm × 2–4 mm, 60–120 segmentów, ciemniejsze segmenty z jaśniejszymi
// pasami między nimi (Plazi: Farhadi i in. 2013), żółtawy ogon; siodełko (clitellum) na segmentach ok. 26–32
// (Plazi 27–32; ELTE: (24)25, 26, 27–31, 32), u dorosłych. Wstężyk gajowy Cepaea nemoralis: muszla 18–25 mm szerokości,
// 12–22 mm wysokości, 4,5–5 skrętów (AnimalBase), tło żółte, różowe albo brązowe, do pięciu ciemnobrązowych pasów
// (zapis 12345 — pasy od góry), warga zwykle ciemnobrązowa, rzadko biała; ciało od jasnoszarego do czarnego (Cain,
// Sheppard 1952). Skóra: śluz jako gładka warstwa wierzchnia (clearcoat), pod nią matowa skóra z rzeźbą (mapa normalnych
// z rysunku: bruzdy i guzki) — materiał fizyczny (PBR). Kształty muszli i ciała ślimaka — z wymiarów, proporcje skrętu
// to założenie (opis w docs/labs/terrarium.md).
import * as THREE from '../../../vendor/three/three.module.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };   // kolory sRGB → liniowe (THREE.Color)

/* ---------------- mapy normalnych z rysunku wysokości ---------------- */
function normalMap(w, h, height, strength = 2) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h);
  const H = (x, y) => height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    img.data[i] = 128 + 127 * (-dx / l); img.data[i + 1] = 128 + 127 * (-dy / l); img.data[i + 2] = 128 + 127 * (1 / l); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
// skóra dżdżownicy: drobne poprzeczne zmarszczki i pory (na tle bruzd z geometrii)
let WORM_SKIN = null;
function wormSkin() {
  if (WORM_SKIN) return WORM_SKIN;
  const W = 64, r = rng(5), hgt = new Float32Array(W * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) hgt[y * W + x] = 0.5 + 0.25 * Math.sin(y / W * Math.PI * 2 * 6 + 0.6 * Math.sin(x / W * Math.PI * 2)) + 0.15 * (r() - 0.5);
  return (WORM_SKIN = normalMap(W, W, hgt, 1.5));
}

/* ---------------- dżdżownica ---------------- */
// mokra skóra: śluz (clearcoat bardzo gładki), skóra półmatowa, barwy w wierzchołkach (paski, siodełko, ogon)
export function wormMaterial() {
  return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, normalMap: wormSkin(), normalScale: new THREE.Vector2(0.35, 0.35), sheen: 0.3, sheenColor: 0x7a3a30, sheenRoughness: 0.4, specularIntensity: 0.6 });
}
// pts — oś ciała od głowy do ogona (Vector3), out(p) — kierunek „na zewnątrz” (do szkła) w punkcie; rw — promień ciała
export function wormGeometry(pts, rw, { adult = true, segs = 100, out = null, seed = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts), rings = segs * 3, rad = 10, P = [], N = [], C = [], U = [], I = [];
  const dark = lin('#4a1712'), pale = lin('#8a4a36'), tail = lin('#a9813f'), clit = lin('#a54a36'), belly = 0.72;
  const tmp = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), tan = new THREE.Vector3();
  const r = rng(seed);
  void r;
  for (let k = 0; k <= rings; k++) {
    const t = k / rings, seg = Math.floor(t * segs) + 1, ph = (t * segs) % 1;
    curve.getPointAt(t, tmp); curve.getTangentAt(t, tan).normalize();
    const o = out ? out(tmp) : new THREE.Vector3(0, 1, 0); side.crossVectors(tan, o).normalize(); up.crossVectors(side, tan).normalize();
    // promień: zwężenie głowy i ogona, bruzda między segmentami, siodełko grubsze i gładkie
    const isClit = adult && seg >= 26 && seg <= 32;
    let rr = rw * Math.min(1, 0.55 + t / 0.08 * 0.45) * (t > 0.8 ? 1 - (t - 0.8) / 0.2 * 0.45 : 1);
    const groove = isClit ? 0 : Math.exp(-(((Math.min(ph, 1 - ph)) / 0.08) ** 2));
    rr *= (1 - 0.07 * groove) * (isClit ? 1.12 : 1);
    const base = isClit ? clit : t > 0.85 ? tail.map((v, i) => v + (dark[i] - v) * (1 - (t - 0.85) / 0.15) * 0.4) : dark.map((v, i) => v + (pale[i] - v) * groove);
    for (let j = 0; j <= rad; j++) {
      const a = j / rad * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const n = new THREE.Vector3().addScaledVector(up, ca).addScaledVector(side, sa);
      const p = tmp.clone().addScaledVector(n, rr);
      P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(j / rad * 2 * Math.PI * rw / 0.004, t * curve.getLength() / 0.004);
      const ven = 0.5 - 0.5 * ca, kk = 1 + (belly - 1) * 0 + ven * 0.35;   // spód jaśniejszy
      C.push(base[0] * kk, base[1] * kk, base[2] * kk);
    }
  }
  for (let k = 0; k < rings; k++) for (let j = 0; j < rad; j++) { const a = k * (rad + 1) + j, b = a + rad + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  // czubek głowy i koniec ogona — zaślepki (stożki do osi)
  for (const [k, sgn] of [[0, -1], [rings, 1]]) {
    curve.getPointAt(k / rings, tmp); curve.getTangentAt(k / rings, tan).normalize();
    // czubek: osobny wierzchołek dla każdego trójkąta, UV jak na pierścieniu (tekstura nie zbiega się w punkt)
    const tip = tmp.clone().addScaledVector(tan, sgn * rw * 0.6), col = k === 0 ? dark : tail, vTip = (k / rings * curve.getLength() + sgn * rw * 0.6) / 0.004;
    for (let j = 0; j < rad; j++) {
      const a = k * (rad + 1) + j, ci = P.length / 3; P.push(tip.x, tip.y, tip.z); N.push(tan.x * sgn, tan.y * sgn, tan.z * sgn); U.push((j + 0.5) / rad * 2 * Math.PI * rw / 0.004, vTip); C.push(...col);
      if (sgn < 0) I.push(ci, a, a + 1); else I.push(ci, a + 1, a);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}

/* ---------------- ślimak: muszla ---------------- */
// Muszla to rurka nawinięta po spirali logarytmicznej wokół pionowej osi: promień spirali ρ(φ) rośnie wykładniczo
// (2× na skręt — założenie), rurka r = 0,92 ρ (skręty przylegają, dołek pępkowy zakryty), oś opada o 1,8 ρ — wysokość
// ok. 0,7 szerokości jak u dorosłych (12–22 × 18–25 mm);
// szerokość W = 2(ρ + r) na ostatnim skręcie. Pasy na przekroju rurki: kąty od góry (1) do dołu (5).
const COLOURS = { yellow: '#d8c158', pink: '#cf9a86', brown: '#7b5537' };
const BAND_PSI = [80, 47, 12, -30, -72].map((d) => d * Math.PI / 180);
export function snailShell(W, { colour = 'yellow', bands = '00300', lip = 'dark', whorls = 4.75 } = {}) {
  const grow = Math.log(2) / (2 * Math.PI), rhoE = W / (2 * 1.92), phiE = whorls * Math.PI * 2, nPhi = Math.round(whorls * 56), nPsi = 28;
  const ground = lin(COLOURS[colour] || COLOURS.yellow), band = lin('#3a2315'), lipC = lin(lip === 'white' ? '#efe8da' : '#2a1910');
  const P = [], N = [], C = [], I = [];
  const center = (phi) => { const rho = rhoE * Math.exp(grow * (phi - phiE)); return { rho, r: 0.92 * rho, c: new THREE.Vector3(rho * Math.cos(phi), -1.8 * rho, rho * Math.sin(phi)) }; };
  const yTop = center(0).c.y;
  for (let i = 0; i <= nPhi; i++) {
    const phi = i / nPhi * phiE, { r, c } = center(phi), rad = new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi)), upv = new THREE.Vector3(0, 1, 0);
    const lipK = phi > phiE - 0.12 ? 1 : 0;
    for (let j = 0; j <= nPsi; j++) {
      const psi = j / nPsi * Math.PI * 2, n = rad.clone().multiplyScalar(Math.cos(psi)).addScaledVector(upv, Math.sin(psi));
      const p = c.clone().addScaledVector(n, r * (1 + 0.06 * lipK));
      P.push(p.x, p.y - yTop, p.z); N.push(n.x, n.y, n.z);
      // pasy (tylko po zewnętrznej stronie rurki), wierzchołek muszli jaśniejszy (starsze, wytarte skręty)
      let col = ground;
      const ps = Math.atan2(Math.sin(psi), Math.cos(psi));
      for (let b = 0; b < 5; b++) if (bands[b] !== '0' && Math.abs(ps - BAND_PSI[b]) < 0.13 && phi > Math.PI * 2) col = band;
      if (lipK) col = lipC;
      const fade = clamp(phi / (Math.PI * 4), 0.55, 1);
      C.push(col[0] * fade + 0.25 * (1 - fade), col[1] * fade + 0.22 * (1 - fade), col[2] * fade + 0.18 * (1 - fade));
    }
  }
  for (let i = 0; i < nPhi; i++) for (let j = 0; j < nPsi; j++) { const a = i * (nPsi + 1) + j, b = a + nPsi + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  // otwór muszli: ostatni przekrój — środek i promień (do ułożenia ciała)
  const e = center(phiE); g.userData.aperture = { c: e.c.clone().setY(e.c.y - yTop), r: e.r, dir: new THREE.Vector3(-Math.sin(phiE), 0, Math.cos(phiE)) };
  g.userData.height = 1.8 * e.rho + e.r; g.userData.width = W;
  return g;
}

/* ---------------- ślimak: ciało ---------------- */
// noga (wydłużona, płaska od spodu), głowa, dwie pary czułków (górne dłuższe, z oczami na końcach); długość nogi ok.
// 1,4 szerokości muszli (założenie, z proporcji ślimaków z rodziny Helicidae na zdjęciach)
export function snailBody(W) {
  const g = new THREE.Group(), L = 1.4 * W, B = 0.4 * W, Hh = 0.3 * W;
  const foot = new THREE.SphereGeometry(1, 40, 20), fp = foot.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    let x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i);
    const t = (x + 1) / 2;   // 0 — ogon, 1 — głowa
    const taper = 0.35 + 0.65 * Math.sin(Math.PI * clamp(0.15 + 0.85 * t, 0, 1)) ** 0.7;
    y = y < 0 ? y * 0.12 : y * (0.55 + 0.45 * t);
    fp.setXYZ(i, x * L / 2, y * Hh + Hh * 0.12, z * B / 2 * taper);
  }
  foot.computeVertexNormals();
  g.userData.parts = { foot };
  // czułki: górne ok. 0,45 W, dolne 0,15 W
  const tent = [];
  for (const [len, dz, el, eye] of [[0.45 * W, 0.11 * W, 0.85, true], [0.15 * W, 0.15 * W, 0.35, false]]) for (const s of [-1, 1]) {
    const geo = new THREE.CylinderGeometry(0.018 * W, 0.04 * W, len, 10, 4); geo.translate(0, len / 2, 0);
    geo.rotateZ(-Math.PI / 2 + el); geo.rotateY(s * 0.35);
    geo.translate(L / 2 - 0.05 * W, Hh * 0.7, s * dz * 0.5);
    tent.push({ geo, eye, tip: new THREE.Vector3(L / 2 - 0.05 * W + Math.cos(el) * Math.cos(s * 0.35) * len, Hh * 0.7 + Math.sin(el) * len, s * dz * 0.5 - Math.sin(s * 0.35) * Math.cos(el) * len) });
  }
  g.userData.parts.tent = tent; g.userData.L = L; g.userData.Hh = Hh;
  return g;
}
// guzki skóry ślimaka (ok. 1,5 mm) liczone w shaderze z położenia w układzie ciała (komórki Woronoja 3D: bruzda tam,
// gdzie dwie komórki się stykają) — bez UV, więc nie ma szwów ani rozciągnięć tekstury na kształcie nogi
function tubercles(m) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkP; varying mat3 vSkM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkP = position; vSkM = mat3(modelViewMatrix);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSkP; varying mat3 vSkM;
vec3 skH3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float skGroove(vec3 p) { vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), o = g + skH3(i + g) - f; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return clamp((sqrt(d2) - sqrt(d1)) * 2.5, 0.0, 1.0); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 q = vSkP / 0.0015; float e = 0.08, h0 = skGroove(q);
    vec3 gr = vec3(skGroove(q + vec3(e, 0, 0)) - h0, skGroove(q + vec3(0, e, 0)) - h0, skGroove(q + vec3(0, 0, e)) - h0) / e;
    vec3 gv = normalize(vSkM * gr + 1e-9) * length(gr);
    normal = normalize(normal - 0.18 * (gv - dot(gv, normal) * normal)); }`);
  };
  m.customProgramCacheKey = () => 'snail-tubercles';
  return m;
}
// materiały ślimaka: ciało (barwa — odcień szarości osobnika), oczy, muszla (połysk, lekko przeświecająca warstwa wierzchnia)
export function snailMaterials(shade = 0.5) {
  const v = 0.06 + 0.5 * (1 - shade), body = new THREE.Color().setRGB(v, v * 0.97, v * 0.9);
  return {
    body: tubercles(new THREE.MeshPhysicalMaterial({ color: body, roughness: 0.6, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.4, sheenColor: 0x9a9890, sheenRoughness: 0.5 })),
    eye: new THREE.MeshPhysicalMaterial({ color: 0x0a0908, roughness: 0.15, clearcoat: 1 }),
    shell: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.15, specularIntensity: 0.8 }),
  };
}
