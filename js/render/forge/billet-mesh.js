// Obraz kęsa (ForgeKit): powierzchnia siatki materiału z js/behaviors/forge/billet.js, wygładzona (Catmull–Rom),
// z żarem z prawa Plancka, zgorzeliną, szlifem, wzorem damastu po trawieniu i barwami nalotowymi.
//   createBilletMesh(billet, { glowK, sub }) → { mesh, update(full), setEtch(minutes), glowAt(T) }
//     glowK — ile jednostek sceny na 1 cd/m² (te same, w których światła sceny są w luksach × glowK)
// Wzór damastu w shaderze: w (współrzędna materiału) → kolejne złożenia od ostatniego wstecz (k części: część = floor(w·k),
// w = w·k − część) → miejsce w pierwotnym stosie → tekstura stosu (barwa warstwy po trawieniu). Styki niezgrzane —
// ciemne linie (wtrącenia zgorzeliny), ich krycie = 1 − zgrzanie.
import * as THREE from '../../../vendor/three/three.module.js';
import { glowLUT, filmLUT } from './optics.js';
import { scaleThick } from '../../behaviors/forge/steel.js';

export const GLOW_T0 = 350, GLOW_T1 = 1650, GLOW_N = 1024;
const FILM_MAX = 250, MAXOPS = 8;

// barwa warstwy po trawieniu chlorkiem żelaza(III): nikiel (i chrom) spowalniają trawienie — warstwa zostaje jasna;
// mangan i węgiel (perlit, martenzyt) ciemnieją. Jasność 0…1 (założenie jakościowe — opis w docs/labs/forge.md).
export function etchShade(comp, minutes) {
  // współczynnik odbicia (liniowo, jak F0 metalu): stal wypolerowana ok. 0,55; po trawieniu warstwa niklowa zostaje
  // jasna (ok. 0,45), warstwa węglowa z manganem pokrywa się ciemnym nalotem (ok. 0,06)
  const k = 1 - Math.exp(-minutes / 10);   // kontrast rośnie z czasem trawienia (ok. 10 min — typowe trawienie damastu)
  const resist = Math.min(1, (comp.Ni || 0) / 2.2 + (comp.Cr || 0) / 4);
  const dark = Math.min(1, 0.45 + 0.35 * Math.min(1, (comp.Mn || 0) / 0.8) + 0.2 * Math.min(1, (comp.C || 0) / 0.9));
  const etched = 0.5 * resist + (1 - resist) * (0.25 - 0.19 * dark);
  return 0.55 + (etched - 0.55) * k;
}

export function createBilletMesh(B, { glowK = 0.01, sub = 3 } = {}) {
  const { NX, NY, NZ, id, cid } = B;
  // ściany: siatki węzłów (wiersze × kolumny), kolumna cieplna każdego węzła i bit szlifu ściany (col.ground)
  const faces = [
    { R: NY, C: NX, n: (r, c) => id(c, r, NZ - 1), col: (r, c) => cid(c, r), bit: 1 },
    { R: NY, C: NX, n: (r, c) => id(c, r, 0), col: (r, c) => cid(c, r), bit: 2 },
    { R: NZ, C: NX, n: (r, c) => id(c, 0, r), col: (r, c) => cid(c, 0), bit: 4 },
    { R: NZ, C: NX, n: (r, c) => id(c, NY - 1, r), col: (r, c) => cid(c, NY - 1), bit: 8 },
    { R: NZ, C: NY, n: (r, c) => id(0, c, r), col: (r, c) => cid(0, c), bit: 16 },
    { R: NZ, C: NY, n: (r, c) => id(NX - 1, c, r), col: (r, c) => cid(NX - 1, c), bit: 32 },
  ];
  let nv = 0, ni = 0;
  for (const f of faces) { f.r = (f.R - 1) * sub + 1; f.c = (f.C - 1) * sub + 1; f.v0 = nv; f.i0 = ni; nv += f.r * f.c; ni += (f.r - 1) * (f.c - 1) * 6; }
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(nv * 3), aW = new Float32Array(nv), aT = new Float32Array(nv), aS = new Float32Array(nv), aF = new Float32Array(nv), aG = new Float32Array(nv), aWd = new Float32Array(nv);
  const index = new Uint32Array(ni);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  for (const [nm, arr] of [['aW', aW], ['aT', aT], ['aS', aS], ['aF', aF], ['aG', aG], ['aWd', aWd]]) geo.setAttribute(nm, new THREE.BufferAttribute(arr, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  // Catmull–Rom w jednym kierunku: wagi dla t ∈ [0, 1] między p1 i p2
  const cr = (t) => { const t2 = t * t, t3 = t2 * t; return [-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1, -1.5 * t3 + 2 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2]; };
  const W = []; for (let s = 0; s <= sub; s++) W.push(cr(s / sub));
  // wagi wierzchołka (u, v) ściany: indeksy węzłów i wagi (4 × 4)
  for (const f of faces) {
    f.taps = []; f.lin = [];
    for (let rr = 0; rr < f.r; rr++) for (let cc = 0; cc < f.c; cc++) {
      const r0 = Math.min(f.R - 2, Math.floor(rr / sub)), tr = rr / sub - r0, c0 = Math.min(f.C - 2, Math.floor(cc / sub)), tc = cc / sub - c0;
      const wr = W[Math.round(tr * sub)], wc = W[Math.round(tc * sub)], t = [];
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        const R = Math.min(f.R - 1, Math.max(0, r0 - 1 + a)), C = Math.min(f.C - 1, Math.max(0, c0 - 1 + b));
        t.push(f.n(R, C), wr[a] * wc[b]);
      }
      f.taps.push(t);
      // wartości kolumn — dwuliniowo
      f.lin.push([f.col(r0, c0), (1 - tr) * (1 - tc), f.col(r0 + 1, c0), tr * (1 - tc), f.col(r0, c0 + 1), (1 - tr) * tc, f.col(r0 + 1, c0 + 1), tr * tc]);
    }
  }
  const P = B.P, Wm = B.W, col = B.col;
  function geometry() {
    for (const f of faces) for (let q = 0; q < f.taps.length; q++) {
      const t = f.taps[q], v = f.v0 + q; let x = 0, y = 0, z = 0, w = 0;
      for (let k = 0; k < t.length; k += 2) { const n = t[k], g = t[k + 1]; x += P[n * 3] * g; y += P[n * 3 + 1] * g; z += P[n * 3 + 2] * g; w += Wm[n] * g; }
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; aW[v] = Math.min(0.999999, Math.max(0, w));
    }
    // trójkąty: kierunek tak, żeby normalne szły na zewnątrz (względem środka kęsa)
    let cx = 0, cy = 0, cz = 0; for (let n = 0; n < B.N; n++) { cx += P[n * 3]; cy += P[n * 3 + 1]; cz += P[n * 3 + 2]; } cx /= B.N; cy /= B.N; cz /= B.N;
    for (const f of faces) {
      // kierunek trójkątów ściany: suma (normalna · (środek trójkąta − środek kęsa)) po całej ściani — dodatnia = na zewnątrz
      const a = f.v0; let sum = 0;
      const P3 = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
      for (let r = 0; r < f.r - 1; r += Math.max(1, (f.r - 1) >> 2)) for (let c = 0; c < f.c - 1; c += Math.max(1, (f.c - 1) >> 3)) {
        const v00 = a + r * f.c + c, p0 = P3(v00), p1 = P3(v00 + 1), p2 = P3(v00 + f.c + 1);
        const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
        const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        sum += nn[0] * ((p0[0] + p1[0] + p2[0]) / 3 - cx) + nn[1] * ((p0[1] + p1[1] + p2[1]) / 3 - cy) + nn[2] * ((p0[2] + p1[2] + p2[2]) / 3 - cz);
      }
      const flip = sum < 0;
      let k = f.i0;
      for (let r = 0; r < f.r - 1; r++) for (let c = 0; c < f.c - 1; c++) {
        const v00 = a + r * f.c + c, v01 = v00 + 1, v10 = v00 + f.c, v11 = v10 + 1;
        if (!flip) { index[k++] = v00; index[k++] = v01; index[k++] = v11; index[k++] = v00; index[k++] = v11; index[k++] = v10; }
        else { index[k++] = v00; index[k++] = v11; index[k++] = v01; index[k++] = v00; index[k++] = v10; index[k++] = v11; }
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.aW.needsUpdate = true; geo.index.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  }
  function state() {
    for (const f of faces) for (let q = 0; q < f.lin.length; q++) {
      const l = f.lin[q], v = f.v0 + q; let T = 0, S = 0, F = 0, G = 0, Wd = 0;
      for (let k = 0; k < 8; k += 2) { const c = l[k], g = l[k + 1]; T += col.T[c] * g; S += scaleThick(col.mO[c]) * g; F += col.film[c] * g; G += (col.ground[c] & f.bit ? 1 : 0) * g; Wd += col.weld[c] * g; }
      aT[v] = T; aS[v] = S * 1e6; aF[v] = F; aG[v] = G; aWd[v] = Wd;
    }
    for (const nm of ['aT', 'aS', 'aF', 'aG', 'aWd']) geo.attributes[nm].needsUpdate = true;
  }

  // tekstury: żar (cd/m² × glowK, rgb liniowe), barwa cienkiej warstwy, stos warstw
  const glow = glowLUT(GLOW_T0, GLOW_T1, GLOW_N, 0.7); for (let i = 0; i < glow.length; i++) if (i % 4 !== 3) glow[i] *= glowK;
  const glowTex = new THREE.DataTexture(glow, GLOW_N, 1, THREE.RGBAFormat, THREE.FloatType); glowTex.needsUpdate = true;
  const filmTex = new THREE.DataTexture(filmLUT(FILM_MAX, 256), 256, 1, THREE.RGBAFormat, THREE.FloatType); filmTex.needsUpdate = true;
  const SW = 2048, stackData = new Uint8Array(SW * 4), stackTex = new THREE.DataTexture(stackData, SW, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  stackTex.colorSpace = THREE.SRGBColorSpace; stackTex.generateMipmaps = true; stackTex.minFilter = THREE.LinearMipmapLinearFilter; stackTex.magFilter = THREE.LinearFilter; stackTex.wrapS = THREE.ClampToEdgeWrapping;
  let etchMin = -1;
  function stackColors(minutes) {
    etchMin = minutes;
    const shade = B.steels.map((st) => etchShade(st.comp, minutes));
    for (let x = 0; x < SW; x++) {
      const s = (x + 0.5) / SW; let L = B.bounds[B.bounds.length - 1], dist = 1;
      for (const bd of B.bounds) { if (s >= bd.w0 && s < bd.w1) L = bd; if (bd.w0 > 0) dist = Math.min(dist, Math.abs(s - bd.w0)); }
      const g = shade[L.s], v = Math.round(255 * Math.pow(Math.max(0, Math.min(1, g)), 1 / 2.2));   // tekstura w sRGB
      stackData[x * 4] = v; stackData[x * 4 + 1] = v; stackData[x * 4 + 2] = Math.round(v * 0.985); stackData[x * 4 + 3] = Math.round(255 * Math.min(1, dist * 40));
    }
    stackTex.needsUpdate = true;
  }
  stackColors(0);

  const U = {
    uGlow: { value: glowTex }, uFilm: { value: filmTex }, uStack: { value: stackTex },
    uKs: { value: new Float32Array(MAXOPS) }, uWeldOld: { value: new Float32Array(MAXOPS) }, uNops: { value: 1 }, uEtch: { value: 0 },
  };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.2 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute float aW; attribute float aT; attribute float aS; attribute float aF; attribute float aG; attribute float aWd;
      varying float vW; varying float vT; varying float vS; varying float vF; varying float vG; varying float vWd;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aW; vT = aT; vS = aS; vF = aF; vG = aG; vWd = aWd;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vW; varying float vT; varying float vS; varying float vF; varying float vG; varying float vWd;
      uniform sampler2D uGlow; uniform sampler2D uFilm; uniform sampler2D uStack;
      uniform float uKs[${MAXOPS}]; uniform float uWeldOld[${MAXOPS}]; uniform int uNops; uniform float uEtch;
      float fgMetal = 0.0, fgRough = 0.8;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        // miejsce w pierwotnym stosie i linie niezgrzanych styków
        float s = clamp(vW, 0.0, 0.999999), dS = fwidth(vW), seam = 0.0;
        for (int o = ${MAXOPS - 1}; o >= 1; o--) {
          if (o >= uNops) continue;
          float k = uKs[o], sk = s * k, p = floor(sk), f = sk - p; dS *= k;
          float wo = (o == uNops - 1) ? vWd : uWeldOld[o];
          float edge = min(p > 0.5 ? f : 1e9, p < k - 1.5 ? 1.0 - f : 1e9);   // spód i wierzch stosu to nie styk
          seam = max(seam, (1.0 - wo) * (1.0 - smoothstep(0.0, dS * 1.2, edge)));
          s = f;
        }
        vec2 g = vec2(dFdx(vW), dFdy(vW)) * (dS / max(1e-9, fwidth(vW)));
        vec4 st = textureGrad(uStack, vec2(s, 0.5), vec2(g.x, 0.0), vec2(g.y, 0.0));
        float w0 = (uNops == 1) ? vWd : uWeldOld[0];
        seam = max(seam, (1.0 - w0) * (1.0 - smoothstep(0.0, max(dS, 1e-6) * 1.2 * 40.0, st.a * 1.0)));
        vec3 ground = st.rgb * (1.0 - 0.85 * seam);
        // barwy nalotowe (cienka warstwa tlenku) na szlifie
        vec3 film = texture2D(uFilm, vec2(clamp(vF / ${FILM_MAX}.0, 0.0, 1.0), 0.5)).rgb / 0.56;
        ground *= mix(vec3(1.0), film, step(0.5, vF));
        // kuta powierzchnia: stal pod cienką zgorzeliną; zgorzelina (FeO + Fe₃O₄) — ciemnoszara, matowa
        float sc = smoothstep(2.0, 25.0, vS);
        vec3 forged = mix(vec3(0.42, 0.42, 0.43), vec3(0.075, 0.072, 0.07), sc);
        float gnd = vG * (1.0 - sc);
        diffuseColor.rgb = mix(forged, ground, gnd);
        // szlif: wypolerowany metal (lustro); po trawieniu powierzchnia jest matowa i chropowata (rozpuszczone ziarna,
        // nalot tlenków) — odbija rozproszenie, barwa warstw widać w świetle, nie tylko w odbiciach
        fgMetal = mix(mix(0.6, 0.05, sc), mix(1.0, 0.35, uEtch), gnd);
        fgRough = mix(mix(0.55, 0.9, sc), mix(0.22, 0.55, uEtch), gnd);
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = fgRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = fgMetal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vT > ${GLOW_T0}.0) {
        // emisyjność kierunkowa: zgorzelina to dielektryk (n ≈ 2,4), ε(θ) = 1 − R(θ) (Fresnel, przybliżenie Schlicka) —
        // ściana widziana z ukosa świeci słabiej niż widziana na wprost, dlatego gorący kęs wygląda wypukło
        float mu = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), R0 = 0.17;
        float epsDir = (1.0 - (R0 + (1.0 - R0) * pow(1.0 - mu, 5.0))) / (1.0 - R0);
        totalEmissiveRadiance += texture2D(uGlow, vec2((vT - ${GLOW_T0}.0) / ${GLOW_T1 - GLOW_T0}.0, 0.5)).rgb * epsDir;
      }`);
  };
  mat.customProgramCacheKey = () => 'forgeBillet';
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'billet'; mesh.frustumCulled = false; mesh.userData.uniforms = U;
  let rev = -1;
  function update(full) {
    if (full || rev !== B.rev) { geometry(); rev = B.rev; }
    state();
    U.uNops.value = B.ops.length; for (let o = 0; o < MAXOPS; o++) { U.uKs.value[o] = B.ops[o] ? B.ops[o].k : 1; U.uWeldOld.value[o] = B.ops[o] ? B.ops[o].weld : 1; }
    if (Math.abs(etchMin - B.etchMin) > 1e-6) { stackColors(B.etchMin); U.uEtch.value = 1 - Math.exp(-B.etchMin / 10); }
  }
  update(true);
  // luminancja żaru w temperaturze T (do świateł sceny), cd/m² × glowK
  const glowAt = (T) => { if (T <= GLOW_T0) return [0, 0, 0]; const i = Math.min(GLOW_N - 1, Math.round((T - GLOW_T0) / (GLOW_T1 - GLOW_T0) * (GLOW_N - 1))); return [glow[i * 4], glow[i * 4 + 1], glow[i * 4 + 2]]; };
  return { mesh, update, glowAt, dispose() { geo.dispose(); mat.dispose(); glowTex.dispose(); filmTex.dispose(); stackTex.dispose(); } };
}
