// Ciecz w naczyniu (laboratorium chemiczne): bryła cieczy to wnętrze naczynia (przekrój obrotowy) przecięte płaszczyzną
// poziomą — przy przechyleniu naczynia powierzchnia zostaje pozioma, a jej wysokość jest dobierana tak, żeby objętość
// się zgadzała (bisekcja po objętości bryły z twierdzenia o dywergencji). Menisk przy ściance (woda zwilża szkło).
// Wygląd: materiał fizyczny z załamaniem światła (transmission, ior 1,333), barwa z pochłaniania w głębi
// (attenuationColor = przepuszczalność R, G, B przez średnicę naczynia — prawo Lamberta–Beera), mętność z zawiesiny
// (mniej transmisji, barwa osadu), falująca powierzchnia (mapa normalnych LiquidKit). Świeżo wlany roztwór to druga
// strefa: w shaderze smugi z szumu 3D wirujące wokół osi (udział objętościowy strefy) z jej własną barwą i mętnością.
// Do tego w naczyniu: bąble (srebrzyste od całkowitego odbicia), zawiesina (płatki, galaretowate kłaczki, błyszczące
// płytki PbI₂), osad na dnie, warstwa piany, wstążka magnezu i proszek.
import * as THREE from '../../../vendor/three/three.module.js';

// J — kolumny wokół osi, K — punkty wzdłuż przekroju (domyślnie 48 × 30; butelki i słoiki — mniej, glassware.js: seg)
const UP = new THREE.Vector3(0, 1, 0);
let RIPPLE = null;
function rippleTex() {
  if (RIPPLE) return RIPPLE;
  const size = 256, c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), img = g.createImageData(size, size), h = new Float32Array(size * size);
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const W = []; for (let i = 0; i < 16; i++) { const k = 1 + Math.floor(rnd() * 5), a = rnd() * Math.PI * 2; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), rnd() * 6.28, 1 / (k + 0.5)]); }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { let v = 0; for (const [kx, ky, ph, am] of W) v += am * Math.sin((kx * i + ky * j) / size * 6.2832 + ph); h[j * size + i] = v; }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const dx = h[j * size + ((i + 1) % size)] - h[j * size + ((i - 1 + size) % size)], dy = h[((j + 1) % size) * size + i] - h[((j - 1 + size) % size) * size + i], l = Math.hypot(dx * 2, dy * 2, 1), o = (j * size + i) * 4;
    img.data[o] = (-dx * 2 / l * 0.5 + 0.5) * 255; img.data[o + 1] = (-dy * 2 / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); RIPPLE = new THREE.CanvasTexture(c); RIPPLE.wrapS = RIPPLE.wrapT = THREE.RepeatWrapping; return RIPPLE;
}

/* ---------------- bryła cieczy: wnętrze przecięte płaszczyzną ---------------- */
// przekrój wnętrza jako funkcja długości łuku s: punkt (r, y) i normalna na zewnątrz (nr, ny)
function arcTable(inner) {
  const pts = inner.map(([r, y]) => [r, y]), S = [0];
  for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = S[S.length - 1];
  const at = (s, out) => {
    s = Math.max(0, Math.min(L, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++;
    const f = S[i] > S[i - 1] ? (s - S[i - 1]) / (S[i] - S[i - 1]) : 0, a = pts[i - 1], b = pts[i], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    out[0] = a[0] + tx * f; out[1] = a[1] + ty * f; out[2] = ty / l; out[3] = -tx / l; return out;
  };
  return { L, at };
}
export function createLiquidGeometry(inner, J = 48, K = 30) {
  const A = arcTable(inner), nSide = (J + 1) * (K + 1), nCap = 1 + 2 * (J + 1), N = nSide + nCap;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), idx = [];
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { const a = j * (K + 1) + k, b = (j + 1) * (K + 1) + k; idx.push(a, b, a + 1, a + 1, b, b + 1); }   // przód na zewnątrz (zgodnie z normalną)
  const sideCount = idx.length, c0 = nSide, ri = c0 + 1, ro = ri + J + 1;
  for (let j = 0; j < J; j++) { idx.push(c0, ri + j, ri + j + 1); idx.push(ri + j, ro + j, ro + j + 1, ri + j, ro + j + 1, ri + j + 1); }
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.addGroup(0, sideCount, 0); geo.addGroup(sideCount, idx.length - sideCount, 1);
  const tmp = [0, 0, 0, 0], ssJ = new Float32Array(J + 1), Q = new Float32Array((J + 1) * 3);
  // pierwsze przejście ściany przez płaszczyznę wzdłuż kolumny θ (długość łuku), n·p = d
  function crossing(n, d, st, ct) {
    const g = (s) => { A.at(s, tmp); return n.y * tmp[1] + tmp[0] * (n.x * st + n.z * ct) - d; };
    if (g(0) >= 0) return 0;
    const M = 40; let prev = 0;
    for (let i = 1; i <= M; i++) { const s = A.L * i / M; if (g(s) >= 0) { let lo = prev, hi = s; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (g(m) >= 0) hi = m; else lo = m; } return lo; } prev = s; }
    return A.L;
  }
  // buduje powierzchnię dla płaszczyzny (n, d); write — zapis wierzchołków; zwraca objętość (m³)
  function build(n, d, write, men = 0) {
    let vol = 0; const sideV = [];
    for (let j = 0; j <= J; j++) {
      const th = j / J * Math.PI * 2, st = Math.sin(th), ct = Math.cos(th), s0 = crossing(n, d, st, ct), sm = men ? crossing(n, d + men, st, ct) : s0;
      ssJ[j] = s0; A.at(s0, tmp); Q[j * 3] = tmp[0] * st; Q[j * 3 + 1] = tmp[1]; Q[j * 3 + 2] = tmp[0] * ct;
      for (let k = 0; k <= K; k++) {
        const s = sm * k / K, o = (j * (K + 1) + k); A.at(s, tmp);
        const x = tmp[0] * st, y = tmp[1], z = tmp[0] * ct;
        if (write) { pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z; nor[o * 3] = tmp[2] * st; nor[o * 3 + 1] = tmp[3]; nor[o * 3 + 2] = tmp[2] * ct; uv[o * 2] = j / J; uv[o * 2 + 1] = k / K; }
        sideV[o] = [x, y, z];
      }
    }
    // środek powierzchni (na płaszczyźnie) i dwa pierścienie: wewnętrzny płaski, zewnętrzny na menisku
    let cx = 0, cy = 0, cz = 0; for (let j = 0; j < J; j++) { cx += Q[j * 3]; cy += Q[j * 3 + 1]; cz += Q[j * 3 + 2]; } cx /= J; cy /= J; cz /= J;
    const C = [cx, cy, cz], RI = [], RO = [];
    for (let j = 0; j <= J; j++) { RI.push([cx + (Q[j * 3] - cx) * 0.86, cy + (Q[j * 3 + 1] - cy) * 0.86, cz + (Q[j * 3 + 2] - cz) * 0.86]); RO.push(sideV[j * (K + 1) + K]); }
    if (write) {
      const put = (i, p, nn, u, v) => { pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; nor[i * 3] = nn[0]; nor[i * 3 + 1] = nn[1]; nor[i * 3 + 2] = nn[2]; uv[i * 2] = u; uv[i * 2 + 1] = v; };
      const sc = 1 / 0.06, nn = [n.x, n.y, n.z];
      put(c0, C, nn, cx * sc, cz * sc);
      for (let j = 0; j <= J; j++) {
        put(ri + j, RI[j], nn, RI[j][0] * sc, RI[j][2] * sc);
        const th = j / J * Math.PI * 2, w = [Math.sin(th), 0, Math.cos(th)], m = [n.x - w[0] * 0.6, n.y, n.z - w[2] * 0.6], l = Math.hypot(...m);
        put(ro + j, RO[j], [m[0] / l, m[1] / l, m[2] / l], RO[j][0] * sc, RO[j][2] * sc);
      }
    }
    // objętość: Σ p0·(p1 × p2) / 6 po trójkątach powierzchni zamkniętej
    const tri = (a, b, c) => { vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; };
    for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { const a = sideV[j * (K + 1) + k], b = sideV[j * (K + 1) + k + 1], c = sideV[(j + 1) * (K + 1) + k], e = sideV[(j + 1) * (K + 1) + k + 1]; tri(a, b, c); tri(b, e, c); }
    // powierzchnia: trójkąty w kolejności przeciwnej do ścianek (ich obieg do rysowania jest odwrotny) — inaczej wierzch
    // odejmowałby się od ścianek i objętość wychodziła ok. 3 razy za mała (ciecz stała za wysoko)
    for (let j = 0; j < J; j++) { tri(C, RI[j + 1], RI[j]); tri(RI[j], RO[j + 1], RO[j]); tri(RI[j], RI[j + 1], RO[j + 1]); }
    return Math.abs(vol);
  }
  // płaszczyzna dla objętości V przy normalnej n (lokalnie)
  function solve(V, n) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 24; i++) { A.at(A.L * i / 24, tmp); for (let j = 0; j < 8; j++) { const th = j / 8 * 6.2832, v = n.y * tmp[1] + tmp[0] * (n.x * Math.sin(th) + n.z * Math.cos(th)); lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (build(n, m, false) < V) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  // lej przy mieszaniu: środek powierzchni opada o depth, pierścień wewnętrzny o 26 % (kształt stożka wiru)
  function vortex(depth) {
    if (depth <= 0) return; pos[c0 * 3 + 1] -= depth; for (let j = 0; j <= J; j++) pos[(ri + j) * 3 + 1] -= depth * 0.26;
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  }
  return { geo, build, solve, vortex, update(V, n, men = 0.0015) { const d = solve(V, n); build(n, d, true, men); geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.attributes.uv.needsUpdate = true; geo.computeBoundingSphere(); return d; } };
}

/* ---------------- materiał cieczy ze strefami ---------------- */
const NOISE = `
  float lqH(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float lqN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(lqH(i), lqH(i + vec3(1,0,0)), f.x), mix(lqH(i + vec3(0,1,0)), lqH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(lqH(i + vec3(0,0,1)), lqH(i + vec3(1,0,1)), f.x), mix(lqH(i + vec3(0,1,1)), lqH(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float lqMask(vec3 p){
    if (lqFrac <= 0.001) return 0.0;
    float a = lqTime * (0.6 + 2.5 * lqStir) / (0.3 + length(p.xz) * 30.0); float c = cos(a), s = sin(a);
    vec3 q = vec3(c * p.x - s * p.z, p.y * 0.3, s * p.x + c * p.z) * 70.0;   // smugi wydłużone w pionie (strumień opada i wiruje)
    float n = lqN(q + vec3(0.0, -lqTime * 0.8, 0.0)) * 0.6 + lqN(q * 2.3) * 0.3 + lqN(q * 5.1) * 0.1;
    n += (p.y / max(lqH0, 0.01) - 0.55) * lqRise;
    float th = 1.0 - lqFrac * 1.15;
    return smoothstep(th - 0.06, th + 0.06, n);
  }`;
// lampa UV: wspólne dla wszystkich cieczy — macierz rzutu snopa latarki (świat → tekstura snopa), tekstura snopa
// (ta sama co SpotLight.map — nierównomierna plama) i włącznik; świecenie (emissive) ustawia laboratorium dla każdej
// warstwy osobno, snop mnoży je w każdym punkcie cieczy
export const UVU = { uvSpotM: { value: new THREE.Matrix4() }, uvCookie: { value: null }, uvOn: { value: 0 } };
export function liquidMaterials() {
  const U = { lqFrac: { value: 0 }, lqTime: { value: 0 }, lqStir: { value: 0 }, lqH0: { value: 0.05 }, lqRise: { value: 0.6 }, lqAttB: { value: new THREE.Color(1, 1, 1) }, lqColB: { value: new THREE.Color(1, 1, 1) }, lqTrB: { value: 1 } };
  const make = (surface) => {
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.05, ior: 1.333, attenuationColor: new THREE.Color(1, 1, 1), attenuationDistance: 0.05, specularIntensity: 1, envMapIntensity: 1.2, side: THREE.FrontSide });
    if (surface) { m.normalMap = rippleTex(); m.normalScale = new THREE.Vector2(0.12, 0.12); }
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, UVU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lqP; varying vec3 lqW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlqP = position; lqW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 lqP; varying vec3 lqW; uniform float lqFrac, lqTime, lqStir, lqH0, lqRise, lqTrB, uvOn; uniform vec3 lqAttB, lqColB; uniform mat4 uvSpotM; uniform sampler2D uvCookie; ${NOISE}
        float uvBeam(vec3 w) { if (uvOn < 0.5) return 0.0; vec4 q = uvSpotM * vec4(w, 1.0); if (q.w <= 0.0) return 0.0; vec2 u = q.xy / q.w * 0.5 + 0.5;
          if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return 0.0; return texture2D(uvCookie, u).r; }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uvBeam(lqW);')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lqM = lqMask(lqP); diffuseColor.rgb = mix(diffuseColor.rgb, lqColB, lqM);')
        .replace('material.transmission = transmission;', 'material.transmission = mix(transmission, lqTrB, lqM);')
        .replace('material.attenuationColor = attenuationColor;', 'material.attenuationColor = mix(attenuationColor, lqAttB, lqM);');
    };
    m.customProgramCacheKey = () => 'chemLiquid' + (surface ? 's' : 'b');
    return m;
  };
  return { side: make(false), cap: make(true), U };
}

/* ---------------- warstwy w naczyniu: piana, osad ---------------- */
// sama ścianka (bez denek) między y1 i y2, tuż przy szkle — mgiełka skroplin
function wallBand(inner, y1, y2, shrink = 0.0003) {
  const rAt = (y) => { for (let i = 1; i < inner.length; i++) if (y <= inner[i][1]) { const [r0, a] = inner[i - 1], [r1, b] = inner[i]; return b > a ? r0 + (r1 - r0) * (y - a) / (b - a) : r1; } return inner[inner.length - 1][0]; };
  const pts = [], n = 12; for (let i = 0; i <= n; i++) { const y = y1 + (y2 - y1) * i / n; pts.push(new THREE.Vector2(Math.max(1e-4, rAt(Math.max(y, 0.0005)) - shrink), y)); }
  return new THREE.LatheGeometry(pts, 40);
}
// bryła obrotowa wnętrza między wysokościami y1 i y2 (pionowo), lekko odsunięta od szkła
function band(inner, y1, y2, shrink = 0.0004) {
  const rAt = (y) => { for (let i = 1; i < inner.length; i++) if (y <= inner[i][1]) { const [r0, a] = inner[i - 1], [r1, b] = inner[i]; return b > a ? r0 + (r1 - r0) * (y - a) / (b - a) : r1; } return inner[inner.length - 1][0]; };
  const pts = [new THREE.Vector2(1e-5, y1)]; const n = 12;
  for (let i = 0; i <= n; i++) { const y = y1 + (y2 - y1) * i / n; pts.push(new THREE.Vector2(Math.max(1e-4, rAt(Math.max(y, 0.0005)) - shrink), y)); }
  pts.push(new THREE.Vector2(1e-5, y2));
  return new THREE.LatheGeometry(pts, 40);
}
let FOAMTEX = null;
function foamTex() {
  if (FOAMTEX) return FOAMTEX;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 256, 256);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) { const x = r() * 256, y = r() * 256, R = 1.5 + r() ** 3 * 9; const gr = g.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.75, '#e9e9e9'); gr.addColorStop(1, '#a9a9a9'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.2832); g.fill(); }
  FOAMTEX = new THREE.CanvasTexture(c); FOAMTEX.wrapS = FOAMTEX.wrapT = THREE.RepeatWrapping; FOAMTEX.colorSpace = THREE.SRGBColorSpace; return FOAMTEX;
}
// krople skroplin (mgiełka na szkle): drobne kropelki z jasnym odblaskiem na przezroczystym tle
let DROPTEX = null;
export function dropletTex() {
  if (DROPTEX) return DROPTEX;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) { const x = r() * 256, y = r() * 256, R = 0.8 + r() ** 4 * 5.5; const gr = g.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.05, x, y, R); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(225,232,240,0.55)'); gr.addColorStop(1, 'rgba(200,210,220,0.15)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.2832); g.fill(); }
  DROPTEX = new THREE.CanvasTexture(c); DROPTEX.wrapS = DROPTEX.wrapT = THREE.RepeatWrapping; DROPTEX.colorSpace = THREE.SRGBColorSpace; return DROPTEX;
}
// rysowana w kolejce nieprzezroczystych (jak szkło naczyń, transparent: false) z mieszaniem alfa — przed przednią ścianką
// szkła (renderOrder 13 < 14), więc widać ją przez szkło
export function fogMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: dropletTex(), transparent: false, opacity: 0, depthWrite: false, roughness: 0.15, metalness: 0, color: 0xffffff, side: THREE.DoubleSide });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation;   // NormalBlending działa tylko z transparent
  return m;
}
export function foamMaterial() { const t = foamTex(); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.6, roughness: 0.55, color: 0xffffff }); }

/* ---------------- naczynie z zawartością (warstwa obrazu) ---------------- */
// vis = createVesselVisual(glass) — vis.group dodać do glass.group; vis.update(dt, stan) co klatkę
export function createVesselVisual(glass) {
  const group = new THREE.Group(); group.position.y = glass.y0;
  const J = glass.liqSeg || 48, K = glass.liqSeg ? 20 : 30;
  const L = createLiquidGeometry(glass.inner.map(([r, y]) => [Math.max(0, r - 0.0002), y]), J, K);
  const M = liquidMaterials(), liquid = new THREE.Mesh(L.geo, [M.side, M.cap]); liquid.renderOrder = 11; liquid.visible = false; liquid.frustumCulled = false; liquid.userData.doctorOk = ['clash', 'seethrough']; group.add(liquid);
  const Rmax = Math.max(...glass.inner.map((p) => p[0])), Hin = glass.H;
  // warstwa organiczna (heksan) nad wodą: ta sama bryła cieczy dla całej objętości, przycięta płaszczyzną powierzchni wody
  // (renderer.localClippingEnabled); heksan załamuje światło nieco mocniej (n = 1,375)
  const L2 = createLiquidGeometry(glass.inner.map(([r, y]) => [Math.max(0, r - 0.0002), y]), J, K), M2 = liquidMaterials(), clipP = new THREE.Plane(), clipL = new THREE.Plane();
  for (const mm of [M2.side, M2.cap]) { mm.ior = 1.375; mm.clippingPlanes = [clipP]; }
  const orgMesh = new THREE.Mesh(L2.geo, [M2.side, M2.cap]); orgMesh.renderOrder = 11; orgMesh.visible = false; orgMesh.frustumCulled = false; orgMesh.userData.doctorOk = ['clash', 'seethrough']; group.add(orgMesh);
  let lastKey2 = '';
  // warstwa cięższa od wody (dichlorometan, n = 1,424) na dnie: własna bryła; woda nad nią — bryła całej objętości
  // przycięta płaszczyzną powierzchni dolnej warstwy (clipA; bez dolnej warstwy płaszczyzna leży pod dnem)
  const L3 = createLiquidGeometry(glass.inner.map(([r, y]) => [Math.max(0, r - 0.0002), y]), J, K), M3 = liquidMaterials(), clipA = new THREE.Plane(new THREE.Vector3(0, 1, 0), 10), clipAL = new THREE.Plane();
  for (const mm of [M3.side, M3.cap]) mm.ior = 1.424;
  for (const mm of [M.side, M.cap]) mm.clippingPlanes = [clipA];
  const botMesh = new THREE.Mesh(L3.geo, [M3.side, M3.cap]); botMesh.renderOrder = 10; botMesh.visible = false; botMesh.frustumCulled = false; botMesh.userData.doctorOk = ['clash', 'seethrough']; group.add(botMesh);
  let lastKey3 = '', dB = 0;
  // skropliny: mgiełka na ściance nad cieczą (pas od lustra do brzegu) i na zewnętrznym dnie (para ze spalin)
  const fogW = new THREE.Mesh(new THREE.BufferGeometry(), fogMaterial()); fogW.renderOrder = 13; fogW.visible = false; fogW.userData.doctorOk = ['clash', 'seethrough']; group.add(fogW);
  const fogB = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(Math.PI / 2), fogMaterial()); fogB.renderOrder = 13; fogB.visible = false; fogB.userData.doctorOk = ['clash', 'seethrough']; group.add(fogB);
  let fogKey = '';
  // bąble: srebrzyste kulki (całkowite odbicie na granicy woda–powietrze). Ruch liczy karta w shaderze wierzchołków:
  // procesor zapisuje tylko nowy bąbel (miejsce startu, promień, chwila narodzin, faza kołysania) do pierścienia NB
  // miejsc; wzrost (r → R z czasem 1/6 s), wznoszenie (przyspieszenie 3 m/s² do 0,32 m/s), kołysanie i zniknięcie
  // na powierzchni albo przy ściance — wzory z dawnego kroku na procesorze, w postaci zamkniętej
  const NB = 320, bubG = new THREE.InstancedBufferGeometry().copy(new THREE.SphereGeometry(1, 10, 8));
  const aB0 = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4), aB1 = new THREE.InstancedBufferAttribute(new Float32Array(NB * 2).fill(-1), 2);
  aB0.setUsage(THREE.DynamicDrawUsage); aB1.setUsage(THREE.DynamicDrawUsage); bubG.setAttribute('aB0', aB0); bubG.setAttribute('aB1', aB1);
  const BU = { uT: { value: 0 }, uD: { value: 0 }, uN: { value: new THREE.Vector3(0, 1, 0) }, uH: { value: glass.H }, uR: { value: Array.from({ length: 16 }, (_, i) => glass.rAt(glass.H * i / 15)) } };
  const bubM = new THREE.MeshStandardMaterial({ color: 0xe8eef2, metalness: 1, roughness: 0.06, envMapIntensity: 1.6 });
  bubM.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, BU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aB0; attribute vec2 aB1; uniform float uT, uD, uH; uniform vec3 uN; uniform float uR[16];
      float bubR(float y) { float f = clamp(y / uH, 0.0, 1.0) * 15.0; int i = int(floor(f)); int j = min(i + 1, 15); return mix(uR[i], uR[j], f - float(i)); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float age = uT - aB1.x, R = aB0.w, r = 0.0; vec3 bp = aB0.xyz; float sy = 1.0;
        if (aB1.x >= 0.0 && age >= 0.0 && age < 4.0) {
          r = R - 0.6 * R * exp(-6.0 * age);
          float s = age < 0.106667 ? 1.5 * age * age : 0.0170667 + 0.32 * (age - 0.106667), w = aB1.y + 9.0 * age;
          bp += uN * s + vec3(-6.0 * R / 9.0 * (cos(w) - cos(aB1.y)), 0.0, 0.005 / 11.7 * (sin(1.3 * w) - sin(1.3 * aB1.y)));
          sy = 0.85 + 0.15 * sin(w);
          if (dot(uN, bp) > uD - 0.3 * r * uN.y || length(bp.xz) > bubR(bp.y) * 1.05) r = 0.0;
        }
        transformed = transformed * vec3(r, r * sy, r) + bp; }`);
  };
  bubM.customProgramCacheKey = () => 'chemBubbleGPU';
  const bub = new THREE.Mesh(bubG, bubM); bubG.instanceCount = 0; bub.frustumCulled = false; bub.userData.doctorOk = 'clash'; bub.userData.gpuShape = true; bub.raycast = () => {}; group.add(bub);   // gpuShape: kształt z shadera — kamera termowizyjna go pomija
  let bHead = 0, bUsed = 0, bLast = -10;
  // zawiesina: płatki matowe i błyszczące płytki
  const NP = 700, flakeG = new THREE.IcosahedronGeometry(1, 0).scale(1, 0.55, 0.8), plateG = new THREE.CylinderGeometry(1, 1, 0.12, 6);
  const matte = new THREE.InstancedMesh(flakeG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), NP), glit = new THREE.InstancedMesh(plateG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.55, envMapIntensity: 2 }), NP);
  for (const m of [matte, glit]) { m.count = 0; m.frustumCulled = false; m.userData.doctorOk = 'clash'; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3); group.add(m); }
  const P = { matte: [], glit: [] };
  // osad na dnie i piana
  const sedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), sed = new THREE.Mesh(new THREE.BufferGeometry(), sedMat); sed.visible = false; sed.userData.doctorOk = 'clash'; group.add(sed);
  const foamMat = foamMaterial(), foam = new THREE.Mesh(new THREE.BufferGeometry(), foamMat); foam.visible = false; foam.userData.doctorOk = 'clash'; group.add(foam);
  // wstążka magnezu (zwinięta) i kopczyk proszku
  const ribbon = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.95, roughness: 0.28, side: THREE.DoubleSide })); ribbon.visible = false; ribbon.userData.doctorOk = 'clash'; group.add(ribbon);
  const powder = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1), new THREE.MeshStandardMaterial({ color: 0xf4f3ef, roughness: 0.95 })); powder.visible = false; powder.userData.doctorOk = 'clash'; group.add(powder);
  const fill = new THREE.Mesh(new THREE.BufferGeometry(), powder.material); fill.visible = false; fill.userData.doctorOk = 'clash'; group.add(fill); let fillKey = '';
  // lód (s.ice — m³): pływa na wierzchu cieczy (gęstość 917 kg/m³), mlecznobiały, półprzezroczysty
  const ice = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xeef6fb, roughness: 0.35, transmission: 0.5, thickness: 0.01, ior: 1.31, envMapIntensity: 1.2 }));
  ice.visible = false; ice.renderOrder = 12; ice.castShadow = true; ice.userData.doctorOk = ['clash', 'seethrough']; group.add(ice); let iceKey = '';
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), e = new THREE.Euler(), nLoc = new THREE.Vector3(0, 1, 0), tmpQ = new THREE.Quaternion();
  let lastKey = '', d = 0, t = 0, sedKey = '', foamKey = '', ribKey = '', seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const inside = (p, mrg = 0.6) => { const r = glass.rAt(Math.max(0, Math.min(Hin, p.y))); return Math.hypot(p.x, p.z) < r * mrg; };
  const randIn = (y0, y1, mrg = 0.85) => { const y = y0 + (y1 - y0) * rnd(), r = glass.rAt(Math.max(0.001, y)) * mrg * Math.sqrt(rnd()), a = rnd() * 6.2832; return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)); };

  function ribbonGeo(len) {
    // spirala wstążki 3 mm × 0,2 mm, długość len (m), leży na dnie
    const n = Math.max(4, Math.round(len / 0.004)), pos = [], idx = [], Rr = Math.min(Rmax * 0.45, 0.012);
    for (let i = 0; i <= n; i++) { const s = i / n * len, a = s / Rr * 0.9, r = Rr * (0.6 + 0.4 * i / n); const x = Math.sin(a) * r, z = Math.cos(a) * r, y = 0.0016 + 0.0004 * Math.sin(a * 3); pos.push(x, y - 0.0015, z, x, y + 0.0015, z); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // stan: V (m³), up (wektor „do góry” w układzie naczynia), look { A: strefa główna, B: świeża, frac }, solids, gasRate (m³/s),
  // boil, foamV (m³ piany w naczyniu), stir, bubbleAt / bubbleAtFrac (pęcherzyki z kawałków metalu), dt
  function update(dt, s) {
    t += dt;
    nLoc.copy(s.up || UP);
    // ciecz: warstwa dolna (cięższa od wody), woda, warstwa górna (lżejsza od wody)
    const OT = s.org && s.org.top, OB = s.org && s.org.bot, Vall = s.V || 0, orgV = OT ? OT.V / 1000 : 0, botV = OB ? OB.V / 1000 : 0, V = Math.max(0, Vall - orgV - botV); liquid.visible = V > 2e-7;
    botMesh.visible = botV > 2e-8;
    if (botMesh.visible) {
      const key3 = `${botV.toPrecision(4)}|${nLoc.x.toFixed(3)}|${nLoc.y.toFixed(3)}|${nLoc.z.toFixed(3)}`;
      if (key3 !== lastKey3) { lastKey3 = key3; dB = L3.update(botV, nLoc, nLoc.y > 0.98 ? 0.0016 : 0.0006); }
      const D = Rmax * 2, e = OB.emul || 0;
      for (const mm of [M3.side, M3.cap]) { mm.attenuationColor.setRGB(...OB.T.map((v) => Math.max(1e-4, v))); mm.attenuationDistance = D; mm.thickness = D; mm.transmission = 1 - e * 0.6; mm.roughness = 0.03 + e * 0.3; }
      M3.U.lqFrac.value = 0;
    }
    clipAL.set(nLoc, botMesh.visible && liquid.visible ? -dB : 10); group.updateMatrixWorld(true); clipA.copy(clipAL).applyMatrix4(group.matrixWorld);
    if (liquid.visible) {
      const Va = V + botV, vx = nLoc.y > 0.98 ? Math.min(d * 0.45, s.vortex || 0) : 0, key = `${Va.toPrecision(4)}|${nLoc.x.toFixed(3)}|${nLoc.y.toFixed(3)}|${nLoc.z.toFixed(3)}|${vx.toFixed(4)}`;
      if (key !== lastKey) { lastKey = key; d = L.update(Va, nLoc, nLoc.y > 0.98 ? 0.0016 : 0.0006); L.vortex(vx); }
      const A = s.look.A, Bz = s.look.B || A, D = Rmax * 2;
      for (const mm of [M.side, M.cap]) {
        mm.attenuationColor.setRGB(...A.T.map((v) => Math.max(1e-4, v))); mm.attenuationDistance = D; mm.thickness = D;
        mm.transmission = 1 - A.turb * 0.92; mm.roughness = 0.03 + A.turb * 0.35; mm.color.setRGB(...A.tcol.map((v, i) => 1 + (v - 1) * Math.min(1, A.turb * 1.4)));
      }
      M.U.lqFrac.value = s.look.frac || 0; M.U.lqTime.value = t; M.U.lqStir.value = s.stir || 0; M.U.lqH0.value = d; M.U.lqRise.value = 0.8 * (1 - Math.min(1, (s.look.age || 0) / 6));
      M.U.lqAttB.value.setRGB(...Bz.T.map((v) => Math.max(1e-4, v))); M.U.lqTrB.value = 1 - Bz.turb * 0.92; M.U.lqColB.value.setRGB(...Bz.tcol.map((v) => 1 + (v - 1) * Math.min(1, Bz.turb * 1.4)));
      M.cap.normalMap.offset.set((t * 0.013) % 1, (t * 0.009) % 1); M.cap.normalScale.setScalar(0.08 + Math.min(0.6, (s.gasRate || 0) * 4000 + (s.boil ? 0.5 : 0) + (s.stir || 0) * 0.3));
    }
    orgMesh.visible = orgV > 2e-8;
    if (orgMesh.visible) {
      const key2 = `${Vall.toPrecision(4)}|${nLoc.x.toFixed(3)}|${nLoc.y.toFixed(3)}|${nLoc.z.toFixed(3)}`;
      if (key2 !== lastKey2) { lastKey2 = key2; L2.update(Vall, nLoc, nLoc.y > 0.98 ? 0.0016 : 0.0006); }
      clipL.set(nLoc, liquid.visible ? -d : 1); group.updateMatrixWorld(true); clipP.copy(clipL).applyMatrix4(group.matrixWorld);
      const e = OT.emul || 0, D = Rmax * 2;
      for (const mm of [M2.side, M2.cap]) { mm.attenuationColor.setRGB(...OT.T.map((v) => Math.max(1e-4, v))); mm.attenuationDistance = D; mm.thickness = D; mm.transmission = 1 - e * 0.6; mm.roughness = 0.03 + e * 0.3; }
      M2.U.lqFrac.value = 0; M2.cap.normalMap.offset.set((t * 0.017) % 1, (t * 0.011) % 1);
      // emulsja po wstrząśnięciu: krople heksanu w wodzie — woda mętnieje w barwie warstwy organicznej
      if (e > 0.01 && liquid.visible) for (const mm of [M.side, M.cap]) { mm.transmission *= 1 - e * 0.7; mm.color.lerp(new THREE.Color(...OT.T.map((v) => 0.5 + 0.5 * v)), e); }
    }
    const surfY = (x, z) => (d - nLoc.x * x - nLoc.z * z) / Math.max(0.05, nLoc.y);   // wysokość powierzchni nad punktem (lokalnie)
    // bąble: liczba z wydzielania gazu (objętość na sekundę) i wrzenia
    const gas = Math.max(0, s.gasRate || 0), rate = Math.min(2500, gas * 1.5e8 + (s.boil ? 900 : 0) + (s.hot || 0) * 30);   // drobne pęcherzyki ~1 mm: ok. 1,5·10⁸ na m³ gazu
    const nb = V > 2e-7 ? rate * dt : 0; let spawnN = Math.floor(nb) + (rnd() < nb % 1 ? 1 : 0);
    let spawned = false;
    while (spawnN-- > 0) {
      // pęcherzyki z powierzchni kawałka metalu (bubbleAt: [{ x, y, z, r, w }] w układzie cieczy) — udział bubbleAtFrac
      let src = null;
      if (s.bubbleAt && s.bubbleAt.length && rnd() < (s.bubbleAtFrac || 0)) { let W = 0; for (const b of s.bubbleAt) W += b.w; let u = rnd() * W, b = s.bubbleAt[0]; for (const q of s.bubbleAt) { u -= q.w; if (u <= 0) { b = q; break; } } const a = rnd() * 6.2832; src = new THREE.Vector3(b.x + Math.cos(a) * b.r * 0.9, b.y + (rnd() - 0.3) * b.r, b.z + Math.sin(a) * b.r * 0.9); }
      if (!src) src = s.bubbleSrc === 'ribbon' && ribbon.visible ? randIn(0.001, 0.004, 0.5) : s.boil && rnd() < 0.7 ? randIn(0.0008, 0.002, 0.9) : randIn(0.001, Math.max(0.002, d * 0.8), 0.85);
      const big = s.boil ? 0.0015 + rnd() * 0.0035 : 0.0004 + rnd() ** 2 * 0.0016;
      const k = bHead; bHead = (bHead + 1) % NB; bUsed = Math.min(NB, bUsed + 1); aB0.setXYZW(k, src.x, src.y, src.z, big); aB1.setXY(k, t, rnd() * 6.28); spawned = true; bLast = t;
    }
    if (spawned) { aB0.needsUpdate = true; aB1.needsUpdate = true; }
    BU.uT.value = t; BU.uD.value = d; BU.uN.value.copy(nLoc);
    bubG.instanceCount = bUsed; bub.visible = liquid.visible && t - bLast < 4;
    // zawiesina: liczba cząstek z ilości (pierwiastek — dużo osadu nie daje tysięcy płatków), ruch: opadanie i wir
    const want = { matte: [], glit: [] };
    for (const so of s.solids || []) { if (so.metal || so.foam || so.k === 'Mg' || so.k === 'NaHCO3') continue;   /* kopczyk (heap) — tylko to, co osiadło; zawieszone kryształki pływają */ const n = Math.min(380, Math.round(Math.sqrt(so.susp * 1e7) * (so.glitter ? 4.5 : 1.3))); (so.glitter ? want.glit : want.matte).push([so, n]); }
    const agit = Math.min(1, (s.stir || 0) + gas * 3000 + (s.boil ? 0.8 : 0));
    for (const kind of ['matte', 'glit']) {
      const arr = P[kind], mesh = kind === 'matte' ? matte : glit;
      for (const [so, n] of want[kind]) {
        const mine = arr.filter((p) => p.k === so.k);
        for (let i = mine.length; i < n && arr.length < NP; i++) {
          const fresh = s.look.frac > 0.02 && rnd() < 0.8, p = fresh ? randIn(d * 0.35, d * 0.95, 0.7) : randIn(0.002, Math.max(0.003, d * 0.95), 0.85);
          arr.push({ k: so.k, p, s: (so.gel ? 0.0011 + rnd() * 0.0016 : so.glitter ? 0.0008 + rnd() * 0.0012 : 0.0004 + rnd() * 0.0007), g: 0, col: so.col, v: so.settle, rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), spin: (rnd() - 0.5) * 3 });
        }
        let extra = mine.length - n; for (let i = arr.length - 1; i >= 0 && extra > 0; i--) if (arr[i].k === so.k) { arr[i].dead = true; extra--; }
      }
      for (const p of arr) if (!want[kind].some(([so]) => so.k === p.k)) p.dead = true;
      let o = 0;
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i]; p.g = Math.min(1, p.g + dt * (p.dead ? -1.5 : 2)); if (p.dead && p.g <= 0) { arr.splice(i, 1); continue; }
        const r = Math.hypot(p.p.x, p.p.z), a = Math.atan2(p.p.x, p.p.z) + dt * agit * 2.5 / (0.2 + r * 60);
        p.p.x = Math.sin(a) * r; p.p.z = Math.cos(a) * r;
        p.p.y -= p.v * (1 - agit * 0.8) * dt; p.p.y += agit * (Math.sin(t * 2 + i) * 0.01) * dt;
        const top = surfY(p.p.x, p.p.z) - 0.001; if (p.p.y > top) p.p.y = top; if (p.p.y < 0.0006) p.p.y = 0.0006;
        if (!inside(p.p, 0.95)) { p.p.x *= 0.95; p.p.z *= 0.95; }
        p.rot.x += p.spin * dt * (0.3 + agit); p.rot.y += p.spin * dt * 0.7;
        q.setFromEuler(p.rot); sc.setScalar(p.s * p.g); m4.compose(p.p, q, sc); mesh.setMatrixAt(o, m4);
        const sh = kind === 'glit' ? 0.85 + 0.15 * Math.sin(t * 5 + i) : 1; mesh.instanceColor.setXYZ(o, p.col[0] * sh, p.col[1] * sh, p.col[2] * sh); o++;
      }
      mesh.count = o; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    }
    // osad na dnie: wysokość z objętości nasypowej (porowatość ~70 %), barwa ważona
    let sv = 0; const sc3 = [0, 0, 0];
    for (const so of s.solids || []) { if (so.k === 'Mg' || so.heap) continue; const v = so.sedVol / 0.3 * (so.gel ? 3 : 1); sv += v; for (let i = 0; i < 3; i++) sc3[i] += so.col[i] * v; }
    const sh = sv > 1e-9 ? glass.yAt(sv) : 0, sk = sh.toFixed(4);
    if (sk !== sedKey) { sedKey = sk; sed.visible = sh > 0.0002; if (sed.visible) { sed.geometry.dispose(); sed.geometry = band(glass.inner, 0.0001, Math.max(0.0004, sh), 0.0005); } }
    if (sed.visible) sedMat.color.setRGB(...sc3.map((v) => v / sv));
    // piana nad cieczą (pionowo)
    const fv = Math.max(0, s.foamV || 0), top = glass.yAt(Math.min(glass.volMax, V + fv)), fk = `${(V > 0 ? d : 0).toFixed(4)}|${top.toFixed(4)}`;
    if (fk !== foamKey) { foamKey = fk; foam.visible = fv > 1e-7 && top - d > 0.0008; if (foam.visible) { foam.geometry.dispose(); foam.geometry = band(glass.inner, Math.max(0.0005, d - 0.002), top, 0.0003); } }
    if (foam.visible && s.foamCol) foamMat.color.setRGB(...s.foamCol);
    // wstążka magnezu
    const mg = (s.solids || []).find((so) => so.k === 'Mg'), len = mg ? Math.min(0.1, mg.g / 0.1 * 0.096) : 0, rk = len.toFixed(3);
    if (rk !== ribKey) { ribKey = rk; ribbon.visible = len > 0.002; if (ribbon.visible) { ribbon.geometry.dispose(); ribbon.geometry = ribbonGeo(len); } }
    // proszek (soda) na dnie
    // kopczyk ciała stałego na dnie (soda, cukier): objętość nasypowa z masy, barwa z substancji
    const heaps = (s.solids || []).filter((so) => so.k === 'NaHCO3' || so.heap), hg = heaps.reduce((a, so) => a + (so.sedG ?? so.g), 0), sd = { g: hg };
    if (heaps.length) { const c = [0, 0, 0]; for (const so of heaps) for (let i = 0; i < 3; i++) c[i] += so.col[i] * (so.sedG ?? so.g) / Math.max(1e-9, hg); powder.material.color.setRGB(...c); }
    // stożek usypowy (kąt ok. 37°); w wąskim naczyniu (probówka) nadmiar wypełnia przekrój, stożek tylko na wierzchu
    powder.visible = hg > 0.05; let hF = 0;
    if (powder.visible) {
      const vol = sd.g / 1000 / (2200 * 0.55), Rc = Math.min(Rmax * 0.85, Math.cbrt(vol * 3 / Math.PI * 4)), cone = Math.PI * Rc * Rc * Rc * 0.75 / 3;
      if (vol <= cone) { const Hh = Math.max(0.001, vol * 3 / (Math.PI * Rc * Rc)); powder.scale.set(Rc, Hh, Rc); powder.position.y = Hh / 2; }
      else { hF = glass.yAt(vol - cone); const Hh = Rc * 0.75; powder.scale.set(Rc, Hh, Rc); powder.position.y = hF + Hh / 2; }
    }
    const pk = hF.toFixed(4); if (pk !== fillKey) { fillKey = pk; fill.visible = hF > 0.0005; if (fill.visible) { fill.geometry.dispose(); fill.geometry = band(glass.inner, 0.0001, hF, 0.0005); } }
    fill.visible = powder.visible && hF > 0.0005;
    void e; void tmpQ;
    // lód na wierzchu cieczy
    const iV = s.ice || 0; ice.visible = iV > 1e-8;
    if (ice.visible) { const y1 = Vall > 0 ? glass.yAt(Vall) : 0, y2 = Math.min(Hin, glass.yAt(Vall + iV)), k = `${y1.toFixed(4)}|${y2.toFixed(4)}`; if (k !== iceKey) { iceKey = k; ice.geometry.dispose(); ice.geometry = band(glass.inner, Math.max(0.0001, y1), Math.max(y1 + 0.0005, y2), 0.0006); } }
    // skropliny (s.fog: { wall, bottom — zamglenie 0–1, y0 — wysokość lustra całej cieczy w układzie wnętrza, rB — promień dna })
    const fg = s.fog || {};
    fogW.visible = (fg.wall || 0) > 0.02 && Hin - (fg.y0 || 0) > 0.003;
    if (fogW.visible) {
      const fk = `${(fg.y0 || 0).toFixed(4)}`; if (fk !== fogKey) { fogKey = fk; fogW.geometry.dispose(); fogW.geometry = wallBand(glass.inner, (fg.y0 || 0) + 0.001, Hin - 0.002); const uv = fogW.geometry.attributes.uv; if (uv) { for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 4); uv.needsUpdate = true; } }
      fogW.material.opacity = 0.55 * fg.wall;
    }
    fogB.visible = (fg.bottom || 0) > 0.02;
    if (fogB.visible) { fogB.scale.set(fg.rB || Rmax, 1, fg.rB || Rmax); fogB.position.y = -glass.y0 - 0.0004; fogB.material.opacity = 0.8 * fg.bottom; }
    return { d, surfY };
  }
  // świecenie pod lampą UV: barwy (już z jasnością) dla wody, warstwy górnej i dolnej
  function glow(aq, top, bot) {
    for (const [mm, c] of [[M, aq], [M2, top], [M3, bot]]) for (const m of [mm.side, mm.cap]) { if (c) m.emissive.setRGB(c[0], c[1], c[2]); else m.emissive.setRGB(0, 0, 0); }
  }
  return { group, update, liquid, materials: M, glow };
}
