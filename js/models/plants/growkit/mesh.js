// GrowKit — wygląd drzewa w chwili t (lata od wykiełkowania, ułamek — pora roku) z wyniku growTree:
//   gałęzie: rury wzdłuż osi (każda oś — łańcuch metamerów), promień z reguły Leonarda i przyrostu kambium w sezonie,
//   pęd tegoroczny wydłuża się przez ~4 tygodnie po pęknięciu pąków; kora: gładka młoda → spękana stara (wg promienia),
//   pęd tegoroczny zielonawy, martwe gałęzie szare (stoją kilka lat, potem odpadają); szyja korzeniowa rozszerzona
//   liście: instancje (3 na metamer, filotaksja 2/5), rosną wiosną z pędem, młode jasne, pędy świętojańskie czerwonawe,
//   jesienią brązowieją i opadają; młode dęby (do ~15 lat) trzymają suche liście do wiosny (marcescencja)
// createTreeView(tree) → { group, bark, leaves, update(t, { leaves }) → { segments, leaves, height }, dispose() }
import * as THREE from '../../../../vendor/three/three.module.js';
import { radiusAt } from './grow.js';
import { oakBark, oakLeaf, crapeBark, crapeLeaf, floretMap, makeLeaf, birchBark, herbStem } from './textures.js';
import { translucent } from '../../../render/translucency.js';
import { lcg } from '../../../core/rng.js';

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// wygląd zależny od gatunku (species.js → look); bez look — dąb
const barkTex = (sp) => { const b = sp.look && sp.look.bark; return b === 'crape' ? crapeBark() : b === 'birch' ? birchBark() : b === 'herb' ? herbStem() : oakBark(); };
const leafTex = (sp) => { const L = sp.look && sp.look.leafShape; return L === 'crape' ? crapeLeaf() : L && typeof L === 'object' ? makeLeaf(L) : oakLeaf(); };
function barkMaterial(sp) {
  const B = barkTex(sp);
  const m = new THREE.MeshStandardMaterial({ map: B.old.map, normalMap: B.old.normal, roughness: 0.92, metalness: 0, normalScale: new THREE.Vector2(1.1, 1.1) });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.mapY = { value: B.young.map }; sh.uniforms.normalY = { value: B.young.normal };
    // trzecia warstwa (gruba kora u nasady, np. czarna brzozy): aBark.x = stara (0…1) + gruba (0…1)
    sh.uniforms.dryTint = { value: new THREE.Vector3(...((sp.look && sp.look.dryTint) || [0.95, 0.93, 0.9])) };   // martwa gałąź / sucha łodyga
    // barwa pędu tegorocznego i odcień młodej kory gatunku (look.shoot, look.youngTint — wierzba: złotożółte gałązki)
    sh.uniforms.shootC = { value: new THREE.Vector3(...((sp.look && sp.look.shoot) || [0.34, 0.36, 0.2])) };
    sh.uniforms.youngTint = { value: new THREE.Vector3(...((sp.look && sp.look.youngTint) || [1, 1, 1])) };
    sh.uniforms.mapR = { value: (B.rough || B.old).map }; sh.uniforms.normalR = { value: (B.rough || B.old).normal };
    sh.vertexShader = 'attribute vec3 aBark;\nattribute float aMark;\nvarying vec3 vBark;\nvarying float vMark;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vBark = aBark; vMark = aMark;');
    sh.fragmentShader = 'uniform sampler2D mapY; uniform sampler2D normalY; uniform sampler2D mapR; uniform sampler2D normalR; uniform vec3 dryTint; uniform vec3 shootC; uniform vec3 youngTint;\nvarying vec3 vBark;\nvarying float vMark;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 cOld = texture2D( map, vMapUv ), cYoung = texture2D( mapY, vMapUv * vec2( 2.0, 3.0 ) ); cYoung.rgb *= youngTint;
        float oldK = clamp( vBark.x, 0.0, 1.0 ), roughK = clamp( vBark.x - 1.0, 0.0, 1.0 );
        vec4 bark = mix( mix( cYoung, cOld, oldK ), texture2D( mapR, vMapUv * vec2( 1.0, 0.5 ) ), roughK );
        bark.rgb = mix( bark.rgb, shootC * ( 0.8 + 0.4 * texture2D( mapY, vMapUv * vec2( 2.0, 3.0 ) ).r ), vBark.z );          // pęd tegoroczny
        bark.rgb = mix( bark.rgb, vec3( dot( bark.rgb, vec3( 0.33 ) ) ) * dryTint * 1.15, vBark.y );   // martwa gałąź
        bark.rgb = mix( bark.rgb, vec3( 0.78, 0.4, 0.18 ) * ( 0.75 + 0.5 * dot( bark.rgb, vec3( 0.33 ) ) ), 0.8 * vMark );   // odrost po cięciu — miedziany odcień
        diffuseColor *= bark;`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv )', 'mix( mix( texture2D( normalY, vNormalMapUv * vec2( 2.0, 3.0 ) ), texture2D( normalMap, vNormalMapUv ), clamp( vBark.x, 0.0, 1.0 ) ), texture2D( normalR, vNormalMapUv * vec2( 1.0, 0.5 ) ), clamp( vBark.x - 1.0, 0.0, 1.0 ) )'));
  };
  m.customProgramCacheKey = () => 'growkit-bark-3';
  return m;
}
function leafMaterial(sp) {
  const L = leafTex(sp);
  // próg przezroczystości: małe, wąskie liście z daleka (mniejsze mipmapy) uśredniają się z tłem i znikają — dla nich niższy
  const m = new THREE.MeshStandardMaterial({ map: L.map, normalMap: L.normal, alphaTest: (sp.look && sp.look.alphaTest) || 0.5, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 });
  translucent(m, { amount: 0.5, tint: [1.05, 1.2, 0.55] });
  return m;
}
// liść: siatka 3 × 7 — złożona w płytkie V wzdłuż nerwu głównego, wierzchołek lekko w dół; nasada w (0,0,0), długość 1 wzdłuż +y
function leafGeometry(bend = 0.1) {
  const p = [], uv = [], idx = [], R = 7;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= 2; i++) {
    const s = j / R, x = (i - 1) * 0.5;
    p.push(x, s, Math.abs(x) * 0.16 - bend * s * s); uv.push(i / 2, s);   // bend — łuk liścia (długie liście traw)
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i, b = a + 1, c = a + 3, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- kwiaty roślin zielnych (herb.js: węzeł z fl = { type, open, close, end, size }) ----------
// Każdy typ to części (osobne InstancedMesh): geometria w jednostkach (wysokość / średnica 1) z barwami wierzchołków
// i funkcja etapu: (n, t, T) → null (niewidoczna) albo { c: barwa kopii, w: szerokość, h: wysokość, dir: kierunek osi,
// lift: przesunięcie wzdłuż osi (× wielkość) }. T — barwy gatunku { flower, capsule }.
function geoFrom(pos, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// powierzchnia z parametrów (u, v ∈ [0, 1]) → [x, y, z], barwa (u, v) → [r, g, b]; nu × nv kwadratów
function patch(P, f, cf, nu, nv) {
  const base = P.pos.length / 3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; P.pos.push(...f(u, v)); P.col.push(...cf(u, v)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; P.idx.push(a, b, d, a, d, c); }
}
const NEWP = () => ({ pos: [], col: [], idx: [] });
const lathePatch = (P, rOf, cf, seg = 10, nv = 8) => patch(P, (u, v) => { const a = u * Math.PI * 2, r = rOf(v); return [Math.cos(a) * r, v, Math.sin(a) * r]; }, cf, seg, nv);
const mixC = (a, b, k) => a.map((x, i) => x * (1 - k) + b[i] * k);
const HERB_FLOWER = {
  // tulipan: 6 listków okwiatu w dwóch okółkach (kielich), u nasady ciemniejsza plama; po przekwitnięciu torebka
  cup: () => {
    const P = NEWP();
    for (let k = 0; k < 6; k++) {
      const a0 = k / 6 * Math.PI * 2 + (k % 2) * 0.2, inner = k % 2 ? 0.93 : 1;
      patch(P, (u, v) => { const a = a0 + (u - 0.5) * 0.95 * Math.sin(Math.PI * Math.min(1, v * 1.1 + 0.08)), r = (0.07 + 0.3 * Math.sqrt(v) * (1 - 0.3 * v)) * inner; return [Math.cos(a) * r, v * (inner === 1 ? 1 : 0.97), Math.sin(a) * r]; },
        (u, v) => (v < 0.18 ? [0.25, 0.2, 0.12] : [1, 1, 1]), 4, 6);
    }
    const C = NEWP(); lathePatch(C, (v) => 0.16 * Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05)), () => [1, 1, 1]);
    return [
      { geo: geoFrom(P.pos, P.col, P.idx), stage: (n, t, T) => { const F = n.fl, b0 = F.open - 0.03; if (t < b0 || t > F.close + 0.012) return null;
        const bud = smooth((t - b0) / 0.03), op = smooth((t - F.open) / 0.02), late = smooth((t - (F.close - 0.02)) / 0.02);
        return { c: mixC(T.flower, T.capsule, 0.45 * late), w: 0.55 + 0.45 * op + 0.35 * late, h: 0.5 + 0.5 * bud, dir: n.d }; } },
      { geo: geoFrom(C.pos, C.col, C.idx), stage: (n, t) => { const F = n.fl; if (t < F.close || t > F.end) return null; const rip = smooth((t - F.close) / 0.08);
        return { c: [0.45 + 0.1 * rip, 0.55 - 0.2 * rip, 0.25 - 0.08 * rip], w: 0.9, h: 0.6 + 0.2 * rip, dir: n.d }; } },
    ];
  },
  // koszyczek słonecznika: tarcza z kwiatami rurkowymi (brązowa), z tyłu okrywa (zielona), wokół kwiaty języczkowe
  // (żółte); pąk patrzy w górę, kwitnący na wschód, dojrzały zwiesza się
  head: () => {
    const D = NEWP();
    // tarcza: kwiaty rurkowe w spiralach (34 i 21 — liczby Fibonacciego), w środku pąki zielonkawe, na brzegu otwarte
    patch(D, (u, v) => { const a = u * Math.PI * 2, r = 0.36 * v; return [Math.cos(a) * r, 0.04 * (1 - v * v), Math.sin(a) * r]; }, (u, v) => {
      const k = 0.75 + 0.25 * Math.sin((u * 34 + v * 21) * Math.PI * 2) * Math.sin((u * 21 - v * 13) * Math.PI * 2), c = v < 0.25 ? [0.36, 0.32, 0.12] : [0.3, 0.17, 0.06];
      return c.map((x) => x * k * (v > 0.85 ? 1.25 : 1)); }, 96, 16);
    patch(D, (u, v) => { const a = u * Math.PI * 2, r = 0.38 * (1 - 0.65 * v); return [Math.cos(a) * r, -0.12 * v, Math.sin(a) * r]; }, () => [0.3, 0.42, 0.15], 16, 3);
    const Rr = NEWP();
    for (let k = 0; k < 30; k++) {
      const a0 = k / 30 * Math.PI * 2 + (k % 2) * 0.1, ri = k % 2 ? 0.33 : 0.35;
      patch(Rr, (u, v) => { const a = a0 + (u - 0.5) * 0.12 * Math.sin(Math.PI * Math.min(1, v + 0.15)), r = ri + 0.2 * v; return [Math.cos(a) * r, 0.03 - 0.04 * v * v, Math.sin(a) * r]; }, () => [1, 1, 1], 2, 3);
    }
    const face = (n, t) => {
      const F = n.fl, bl = smooth((t - (F.open - 0.02)) / 0.03), nod = smooth((t - F.close) / 0.06), e = [1, 0.55, 0], nd = [0.55, -0.75, 0];
      return [0, 1, 2].map((k) => (n.d[k] * (1 - bl) + e[k] * bl) * (1 - nod) + nd[k] * nod);
    };
    return [
      { geo: geoFrom(D.pos, D.col, D.idx), stage: (n, t) => { const F = n.fl; if (t < F.open - 0.06 || t > F.end) return null; const g = smooth((t - (F.open - 0.06)) / 0.06), rip = smooth((t - F.close) / 0.08);
        return { c: [1 - 0.35 * rip, 1 - 0.4 * rip, 1 - 0.5 * rip], w: 0.35 + 0.65 * g, h: 0.35 + 0.65 * g, dir: face(n, t), flat: true }; } },
      { geo: geoFrom(Rr.pos, Rr.col, Rr.idx), stage: (n, t, T) => { const F = n.fl; if (t < F.open - 0.015 || t > F.close + 0.03) return null; const op = smooth((t - (F.open - 0.015)) / 0.02), wilt = smooth((t - F.close) / 0.03);
        return { c: mixC(T.flower, [0.45, 0.32, 0.12], wilt), w: 0.6 + 0.4 * op - 0.25 * wilt, h: 0.6 + 0.4 * op - 0.25 * wilt, dir: face(n, t), flat: true }; } },
    ];
  },
  // kłos pszenicy: kłoski na przemian po dwóch stronach osi (ok. 20), zielony → złoty
  spike: () => {
    const S = NEWP();
    for (let k = 0; k < 20; k++) {
      const y = 0.04 + k * 0.047, cx = (k % 2 ? 1 : -1) * 0.07;
      patch(S, (u, v) => { const a = u * Math.PI * 2, r = 0.075 * Math.sin(Math.PI * v); return [cx + Math.cos(a) * r * 1.1, y + v * 0.1, Math.sin(a) * r * 0.7]; }, () => [1, 1, 1], 6, 4);
    }
    return [{ geo: geoFrom(S.pos, S.col, S.idx), stage: (n, t, T) => { const F = n.fl; if (t < F.open - 0.02 || t > F.end) return null; const e = smooth((t - (F.open - 0.02)) / 0.02), rip = smooth((t - F.close) / 0.06);
      return { c: mixC(T.flower, T.capsule, rip), w: 1, h: 0.4 + 0.6 * e, dir: n.d }; } }];
  },
  // kłos życicy: płaski, kłoski ustawione bokiem do osi, na przemian
  grassSpike: () => {
    const S = NEWP();
    for (let k = 0; k < 16; k++) {
      const y = 0.03 + k * 0.06, sd = k % 2 ? 1 : -1;
      patch(S, (u, v) => [sd * (0.02 + v * 0.05), y + v * 0.07, (u - 0.5) * 0.03], () => [1, 1, 1], 3, 3);
    }
    return [{ geo: geoFrom(S.pos, S.col, S.idx), stage: (n, t, T) => { const F = n.fl; if (t < F.open - 0.02 || t > F.end) return null; const rip = smooth((t - F.close) / 0.05);
      return { c: mixC(T.flower, T.capsule, rip), w: 1, h: 1, dir: n.d }; } }];
  },
  // dzika róża: 5 płatków (u nasady jaśniejsze), w środku żółte pręciki; po przekwitnięciu owoc (szupinka)
  // jajowaty, zielony → pomarańczowoczerwony, zostaje na zimę
  rose: () => {
    const P = NEWP();
    for (let k = 0; k < 5; k++) {
      const a0 = k / 5 * Math.PI * 2;
      patch(P, (u, v) => { const w = 0.55 * Math.sin(Math.PI * Math.min(1, 0.15 + v * 0.75)) * (1 - 0.25 * Math.exp(-Math.pow((u - 0.5) / 0.06, 2)) * v), a = a0 + (u - 0.5) * w * 1.4, r = 0.05 + 0.45 * v; return [Math.cos(a) * r, 0.05 + 0.12 * v * v, Math.sin(a) * r]; },
        (u, v) => (v < 0.3 ? [1.25, 1.3, 1.3] : [1, 1, 1]), 5, 5);
    }
    const C = NEWP();
    patch(C, (u, v) => { const a = u * Math.PI * 2, r = 0.12 * v; return [Math.cos(a) * r, 0.1 * (1 - v * v), Math.sin(a) * r]; }, (u, v) => (v > 0.55 ? [0.95, 0.78, 0.2] : [0.55, 0.6, 0.25]), 16, 3);
    const H = NEWP(); lathePatch(H, (v) => 0.36 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.03)), 0.8), (u, v) => (v > 0.93 ? [0.35, 0.3, 0.2] : [1, 1, 1]), 10, 8);
    return [
      { geo: geoFrom(P.pos, P.col, P.idx), stage: (n, t, T) => { const F = n.fl; if (t < F.open - 0.02 || t > F.close + 0.008) return null;
        const op = smooth((t - (F.open - 0.02)) / 0.02), fall = smooth((t - F.close) / 0.008);
        return { c: T.flower, w: (0.25 + 0.75 * op) * (1 - fall), h: (1.6 - 0.6 * op) * (1 - fall), dir: n.d }; } },
      { geo: geoFrom(C.pos, C.col, C.idx), stage: (n, t) => { const F = n.fl; if (t < F.open || t > F.close + 0.02) return null; return { c: [1, 1, 1], w: 1, h: 1, dir: n.d }; } },
      { geo: geoFrom(H.pos, H.col, H.idx), stage: (n, t, T) => { const F = n.fl; if (t < F.close || t > F.end) return null;
        const g = smooth((t - F.close) / 0.1), rip = smooth((t - F.close - 0.12) / 0.1), old = smooth((t - F.end + 0.25) / 0.25);
        return { c: mixC(mixC([0.4, 0.55, 0.2], T.capsule, rip), [0.35, 0.12, 0.08], old), w: 0.12 + 0.12 * g, h: 0.2 + 0.2 * g, dir: n.d }; } },
    ];
  },
  // koszyczek ostu: okrywa jajowata, zielona, z kolcami; na szczycie pędzel fioletowych kwiatów; po przekwitnięciu
  // biały puch (puch kielichowy), potem się rozwiewa
  thistle: () => {
    const I = NEWP(); lathePatch(I, (v) => 0.26 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.1)), 0.8), (u, v) => ((u * 23 + v * 7) % 1 > 0.6 ? [1, 1, 0.8] : [0.8, 1, 0.8]), 12, 8);
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * Math.PI * 2 + (k % 3) * 0.3, y0 = 0.2 + (k % 4) * 0.15, r0 = 0.25 * Math.sin(Math.PI * Math.min(1, y0 * 0.85 + 0.1));
      patch(I, (u, v) => [Math.cos(a + (u - 0.5) * 0.1) * (r0 + v * 0.18), y0 + v * 0.12, Math.sin(a + (u - 0.5) * 0.1) * (r0 + v * 0.18)], () => [1.3, 1.2, 0.8], 1, 1);
    }
    const B = NEWP(); lathePatch(B, (v) => 0.2 + 0.22 * v, () => [1, 1, 1], 14, 3);
    return [
      { geo: geoFrom(I.pos, I.col, I.idx), stage: (n, t) => { const F = n.fl; if (t < F.open - 0.05 || t > F.end) return null; const g = smooth((t - (F.open - 0.05)) / 0.05), rip = smooth((t - F.close) / 0.06);
        return { c: [0.45 - 0.05 * rip, 0.58 - 0.2 * rip, 0.28 - 0.1 * rip], w: 0.5 + 0.5 * g, h: 0.5 + 0.5 * g, dir: n.d }; } },
      { geo: geoFrom(B.pos, B.col, B.idx), stage: (n, t, T) => { const F = n.fl; if (t < F.open - 0.005 || t > F.close + 0.05) return null; const op = smooth((t - (F.open - 0.005)) / 0.015), puff = smooth((t - F.close) / 0.02), gone = smooth((t - F.close - 0.03) / 0.02);
        return { c: mixC(T.flower, [0.95, 0.94, 0.9], puff), w: (0.6 + 0.4 * op) * (1 + 0.6 * puff) * (1 - 0.7 * gone), h: 0.35 * op * (1 + 0.8 * puff), dir: n.d, lift: 0.75 }; } },
    ];
  },
};

// opts.fine — ładniejsza siatka do upiększonych widoków (js/labs/biology/beauty.js), bez zmiany danych drzewa: gałąź idzie dalej
// najgrubszym odgałęzieniem (nie zawsze osią z symulacji), oś i kierunek pierścieni są wygładzone, boków jest więcej, a kora
// dostaje atrybut aRing (kafle na obwód, ziarno gałęzi, promień). Bez opts.fine wszystko jest jak dotąd.
export function createTreeView(tree, { fine = false } = {}) {
  const { nodes, sp } = tree, N = nodes.length, ph = sp.phen;
  const rnd = lcg(tree.params.seed * 31 + 5);
  // osie: łańcuchy metamerów (pierwszy węzeł osi — bez rodzica albo boczny)
  const axes = [], next = new Int32Array(N), thick = [];
  for (const n of nodes) next[n.i] = n.main;
  if (fine) {
    const rm = new Float32Array(N); for (const n of nodes) { let m = 0; for (let j = 0, e = tree.years - n.y; n.r && j < e; j++) if (n.r[j] > m) m = n.r[j]; rm[n.i] = m; }
    for (const n of nodes) if (n.parent >= 0) { const q = next[n.parent]; if (q < 0 ? nodes[n.parent].cutT == null : rm[n.i] > rm[q] * 1.0001) next[n.parent] = n.i; }
    // wygładzane są tylko grube odcinki (cienkie pędy zostają na swoich miejscach) i nie te przy cięciach — tam rana ma leżeć na końcu gałęzi
    for (const n of nodes) { const q = next[n.i]; if (q < 0 || n.parent < 0 || n.cutT != null || nodes[q].cutT != null) continue; const w = Math.min(0.5, rm[n.i] / n.len * 0.35 + 0.02); if (rm[n.i] > 0.006) thick.push(n.i, n.parent, q, w); }
  }
  for (const n of nodes) if (n.parent < 0 || next[n.parent] !== n.i) { const a = []; for (let i = n.i; i >= 0; i = next[i]) a.push(i); axes.push(a); }
  // fenologia węzłów: kiedy rusza (ułamek roku), los liści
  const fb = new Float32Array(N), seedL = new Uint32Array(N);
  for (const n of nodes) {
    fb[n.i] = n.spring ? ph.burst + 0.008 * n.k + rnd() * 0.012 : ph.lammas + 0.008 * (n.k - sp.firstFlush) + rnd() * 0.01;
    seedL[n.i] = (rnd() * 4294967295) >>> 0;
  }
  const flushDur = ph.flush;
  // rośliny zielne (herb.js) podają czasy bezwzględne w węźle: born, gone
  const born = (n) => (n.born != null ? n.born : n.y + fb[n.i]);
  const gone = (n) => (n.gone != null ? n.gone : n.dead === Infinity ? Infinity : n.dead + sp.deadStays);

  const group = new THREE.Group();
  const geo = new THREE.BufferGeometry(), bark = new THREE.Mesh(geo, barkMaterial(sp));
  bark.castShadow = bark.receiveShadow = true; bark.frustumCulled = false; group.add(bark);
  const leafGeo = leafGeometry((sp.look && sp.look.leafBend) ?? 0.1), lm = leafMaterial(sp);
  let leafCap = 0, leaves = null;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(sp).map, alphaTest: (sp.look && sp.look.alphaTest) || 0.5, side: THREE.DoubleSide });
  function ensureLeaves(n) {
    if (n <= leafCap) return;
    if (leaves) { group.remove(leaves); leaves.dispose(); }
    leafCap = Math.ceil(n * 1.4 + 64);
    leaves = new THREE.InstancedMesh(leafGeo, lm, leafCap); leaves.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(leafCap * 3), 3);
    leaves.castShadow = true; leaves.receiveShadow = true; leaves.customDepthMaterial = depth; leaves.frustumCulled = false;
    group.add(leaves);
  }
  let cap = 0, P, Nn, U, A, M, I, icap = 0;
  let VN = new Int32Array(0);   // węzeł każdego wierzchołka kory — do wskazywania gałęzi myszą
  let RG = null, endS = null;   // tylko opts.fine
  let endF = null, endA = null, endT = null, endTick = 0;   // końce osi (przedłużenia bez cięcia)
  function ensure(v, ix) {
    // !P, !I: nasiono bez ani jednej gałęzi też potrzebuje (pustych) tablic — bez nich karta dostawała undefined
    if (v > cap || !P) { cap = Math.ceil(v * 1.4); P = new Float32Array(cap * 3); Nn = new Float32Array(cap * 3); U = new Float32Array(cap * 2); A = new Float32Array(cap * 3); M = new Float32Array(cap); VN = new Int32Array(cap); }
    if (ix > icap || !I) { icap = Math.ceil(ix * 1.4); I = new Uint32Array(icap); }
  }
  const tip = new Float32Array(N * 3), vis = new Uint8Array(N), cur = new Float32Array(N), rad = new Float32Array(N);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const hash = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
  const OLDR = (sp.look && sp.look.oldR) || [0.012, 0.082];   // od jakiej grubości kora jest stara (dąb: 1,2–8,2 cm)
  const ROUGH = sp.look && sp.look.rough, ASP = (sp.look && sp.look.leafAspect) || 1;   // gruba kora od promienia; proporcje liścia (szerokość / długość)
  // barwy liści: dąb (domyślne) albo species.js → look
  const LK = { young: [0.62, 0.78, 0.3], lammas: [0.72, 0.38, 0.24], mature: [0.17, 0.3, 0.08], autumn: [0.55, 0.36, 0.1], fallen: [0.42, 0.3, 0.17], ...(sp.look || {}) };
  // kwiatostany (species.js → flower): wiecha na końcu pędu, który zakwitł (node.flower = rok); po kwitnieniu torebki
  // nasienne zostają do wiosny. Kształt: stożek z kwiatkami w teksturze (przezroczysty między nimi)
  const F = sp.flower, flowerNodes = F && !sp.herb ? nodes.filter((n) => n.flower != null) : [];
  let flowers = null;
  if (flowerNodes.length) {
    const prof = []; for (let k = 0; k <= 8; k++) { const y = k / 8; prof.push(new THREE.Vector2(Math.max(0.02, 0.5 * Math.sin(Math.PI * Math.min(1, y * 1.15 + 0.08)) * (1 - 0.55 * y)), y)); }
    const fg = new THREE.LatheGeometry(prof, 10), fmap = floretMap();
    const fm = new THREE.MeshStandardMaterial({ map: fmap, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
    flowers = new THREE.InstancedMesh(fg, fm, flowerNodes.length); flowers.name = 'kwiaty';
    flowers.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(flowerNodes.length * 3), 3);
    flowers.castShadow = true; flowers.frustumCulled = false; flowers.count = 0;
    flowers.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: fmap, alphaTest: 0.45, side: THREE.DoubleSide });
    group.add(flowers);
  }
  // kotki (species.js → catkin): męskie na końcach tegorocznych pędów — zawiązane latem, zimują zwinięte, w kwietniu
  // wydłużają się, pylą i opadają; żeńskie na krótkopędach — wiosną stojące, latem zwisające owocostany, jesienią się
  // rozsypują. Który koniec pędu / węzeł ma kotki — los węzła (prob)
  const CK = sp.catkin;
  let catkins = null, ckMale = [], ckFem = [];
  if (CK) {
    for (const n of nodes) {
      const tipOf = n.main < 0 || nodes[n.main].y !== n.y;
      if (tipOf && CK.male && hash(n.i, 11) < CK.male.prob) ckMale.push(n);
      else if (!tipOf && n.order > 0 && CK.female && hash(n.i, 12) < CK.female.prob) ckFem.push(n);
    }
    const prof = []; for (let k = 0; k <= 8; k++) { const y = k / 8; prof.push(new THREE.Vector2(0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + y * 0.96)), 0.35), y)); }
    const cg = new THREE.LatheGeometry(prof, 7);
    catkins = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ roughness: 0.85 }), Math.max(1, ckMale.length * (CK.male ? CK.male.n : 0) + ckFem.length));
    catkins.name = 'kotki'; catkins.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(catkins.count * 3), 3);
    catkins.castShadow = true; catkins.frustumCulled = false; catkins.count = 0; group.add(catkins);
  }
  function updateCatkins(t) {
    if (!catkins) return 0;
    const up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3(), xa = new THREE.Vector3(), za = new THREE.Vector3();
    let nc = 0;
    const put = (n, k, L, D, hang, c) => {
      const a = hash(n.i, 20 + k) * Math.PI * 2;
      dv.set(n.d[0] * (1 - hang) + Math.cos(a) * 0.25, hang ? -1 : 1, n.d[2] * (1 - hang) + Math.sin(a) * 0.25).normalize();
      xa.set(1, 0, 0); if (Math.abs(dv.x) > 0.9) xa.set(0, 0, 1); za.crossVectors(xa, dv).normalize(); xa.crossVectors(dv, za).normalize();
      m4.makeBasis(xa.multiplyScalar(D), dv.clone().multiplyScalar(L), za.multiplyScalar(D));
      m4.setPosition(tip[n.i * 3], tip[n.i * 3 + 1], tip[n.i * 3 + 2]);
      catkins.setMatrixAt(nc, m4); col.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
      catkins.instanceColor.array[nc * 3] = col.r; catkins.instanceColor.array[nc * 3 + 1] = col.g; catkins.instanceColor.array[nc * 3 + 2] = col.b; nc++;
    };
    const M = CK.male, Fm = CK.female;
    for (const n of ckMale) {
      if (!vis[n.i]) continue;
      const t0 = n.y + M.form, open = n.y + 1 + ph.burst - 0.02, drop = open + M.shed;
      if (t < t0 || t > drop) continue;
      const grow = smooth((t - t0) / 0.1), shed = smooth((t - open) / 0.04);   // zawiązane — zimą zwinięte; kwitną — dłuższe, żółte
      const L = M.len * (0.35 + 0.25 * grow + 0.4 * shed), D = M.dia * (0.7 + 0.3 * shed);
      const c = shed > 0 ? M.color.map((x, k) => M.winter[k] + (x - M.winter[k]) * shed) : M.winter;
      for (let k = 0; k < M.n; k++) put(n, k, L * (0.85 + 0.3 * hash(n.i, 30 + k)), D, 1, c);
    }
    for (const n of ckFem) {
      if (!vis[n.i]) continue;
      const t0 = n.y + ph.burst + 0.01, hangAt = n.y + Fm.hang, end = n.y + Fm.end;
      if (t < t0 || t > end) continue;
      const hang = smooth((t - hangAt) / 0.05), e = smooth((t - t0) / 0.05);
      const c = Fm.color.map((x, k) => x + (Fm.ripe[k] - x) * hang);
      put(n, 0, Fm.len * (0.5 + 0.5 * e) * (1 + 0.4 * hang), Fm.dia * (1 + 0.5 * hang), hang > 0.5 ? 1 : 0, c);
    }
    catkins.count = nc; catkins.instanceMatrix.needsUpdate = true; catkins.instanceColor.needsUpdate = true;
    return nc;
  }
  // kolce (species.js → look.prickles: { per — na metamer, len, base (m), color }): płaskie, zakrzywione w dół, na
  // korze w losowych miejscach pędu; wielkość nie rośnie z grubością pędu
  const PK = sp.look && sp.look.prickles;
  let prickles = null;
  if (PK) {
    const prof = [new THREE.Vector2(1, 0), new THREE.Vector2(0.55, 0.35), new THREE.Vector2(0.18, 0.75), new THREE.Vector2(0.001, 1)];
    const pg = new THREE.LatheGeometry(prof, 6), pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); pp.setX(i, pp.getX(i) + 0.9 * y * y); pp.setZ(i, pp.getZ(i) * 0.45); }   // haczyk, spłaszczony
    pg.computeVertexNormals();
    prickles = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...PK.color, THREE.SRGBColorSpace), roughness: 0.6 }), Math.max(1, Math.ceil(nodes.length * PK.per)));
    prickles.name = 'kolce'; prickles.frustumCulled = false; prickles.count = 0; group.add(prickles);
  }
  function updatePrickles() {
    if (!prickles) return 0;
    const dv = new THREE.Vector3(), rv = new THREE.Vector3(), ax = new THREE.Vector3(), hx = new THREE.Vector3(), zz = new THREE.Vector3();
    let m = 0;
    for (const n of nodes) {
      if (!vis[n.i] || cur[n.i] <= 0) continue;
      const k0 = Math.floor(n.i * PK.per), k1 = Math.floor((n.i + 1) * PK.per), par = n.parent;
      const bx = par >= 0 ? tip[par * 3] : 0, by = par >= 0 ? tip[par * 3 + 1] : 0, bz = par >= 0 ? tip[par * 3 + 2] : 0;
      dv.set(n.d[0], n.d[1], n.d[2]);
      for (let k = k0; k < k1 && m < prickles.instanceMatrix.count; k++) {
        const f = hash(k, 50), a = hash(k, 51) * Math.PI * 2;
        rv.set(1, 0, 0); if (Math.abs(dv.x) > 0.9) rv.set(0, 0, 1); rv.crossVectors(rv, dv).normalize().applyAxisAngle(dv, a);   // w bok od osi
        ax.copy(rv).multiplyScalar(0.85).addScaledVector(dv, -0.5).normalize();                                      // pochylony w dół pędu
        hx.copy(dv).multiplyScalar(-1).addScaledVector(ax, ax.dot(dv)).normalize();                                   // haczyk w dół
        zz.crossVectors(hx, ax).normalize();
        const L = PK.len * (0.75 + 0.5 * hash(k, 52)), B = PK.base * (0.75 + 0.5 * hash(k, 52));
        m4.makeBasis(hx.clone().multiplyScalar(B * 0.5), ax.clone().multiplyScalar(L), zz.multiplyScalar(B * 0.5));
        const r = rad[n.i] * 0.9;
        m4.setPosition(bx + dv.x * cur[n.i] * f + rv.x * r, by + dv.y * cur[n.i] * f + rv.y * r, bz + dv.z * cur[n.i] * f + rv.z * r);
        prickles.setMatrixAt(m++, m4);
      }
    }
    prickles.count = m; prickles.instanceMatrix.needsUpdate = true;
    return m;
  }
  // kwitnienie na drzewach i krzewach (species.js → bloom, róża): kwiat na końcu krótkiego pędu bocznego (do bloom.len
  // metamerów) wyrosłego z zeszłorocznego drewna; kwitnie w roku, w którym pęd wyrósł, owoc zostaje do bloom.end
  // następnego roku; który pęd kwitnie — los węzła (prob). Części kwiatu jak u roślin zielnych (HERB_FLOWER)
  if (sp.bloom) {
    const Bl = sp.bloom;
    for (const n of nodes) {
      if (n.fl || !(n.main < 0 || nodes[n.main].y !== n.y) || n.order < 1 || n.k + 1 > Bl.len) continue;
      let a = n; while (a.k > 0 && a.parent >= 0) a = nodes[a.parent];
      if (a.parent < 0 || nodes[a.parent].y >= n.y || hash(n.i, 40) >= Bl.prob) continue;
      const j = (hash(n.i, 41) - 0.5) * (Bl.jitter || 0.02);
      const C = Bl.cluster || [1, 1], cn = C[0] + Math.min(C[1] - C[0], Math.floor(hash(n.i, 42) * (C[1] - C[0] + 1)));   // kwiaty w kwiatostanie
      n.fl = { type: Bl.type, open: n.y + Bl.open + j, close: n.y + Bl.close + j, end: n.y + Bl.end, size: Bl.size, n: cn };
    }
  }
  // kwiaty roślin zielnych: osobna kopia na każdą część typu (HERB_FLOWER)
  const HF = [];
  {
    const byType = {};
    for (const n of nodes) if (n.fl) (byType[n.fl.type] ||= []).push(n);
    for (const [type, list] of Object.entries(byType)) for (const part of (HERB_FLOWER[type] || (() => []))()) {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
      const cap = list.reduce((a, n) => a + (n.fl.n || 1), 0);   // kwiatostan: n kwiatów na węźle
      const mesh = new THREE.InstancedMesh(part.geo, mat, cap); mesh.name = 'kwiaty';
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      mesh.castShadow = true; mesh.frustumCulled = false; mesh.count = 0; group.add(mesh);
      HF.push({ part, list, mesh });
    }
  }
  const FL = sp.bloom || sp.flower, HT = { flower: (FL && FL.color) || [1, 1, 1], capsule: (FL && FL.capsule) || [0.5, 0.4, 0.2] };
  function updateHerbFlowers(t) {
    let total = 0;
    const dv = new THREE.Vector3(), xa = new THREE.Vector3(), za = new THREE.Vector3();
    for (const { part, list, mesh } of HF) {
      let m = 0;
      for (const n of list) {
        if (!vis[n.i]) continue;
        const st = part.stage(n, t, HT); if (!st) continue;
        const S = n.fl.size;
        for (let c = 0; c < (n.fl.n || 1); c++) {
          // kolejne kwiaty kwiatostanu: na krótkich szypułkach odchylonych od osi
          const ox = c ? hash(n.i * 7 + c, 43) - 0.5 : 0, oz = c ? hash(n.i * 7 + c, 44) - 0.5 : 0;
          dv.set(st.dir[0] + ox * 1.6, st.dir[1], st.dir[2] + oz * 1.6).normalize();
          xa.set(1, 0, 0); if (Math.abs(dv.x) > 0.9) xa.set(0, 0, 1); za.crossVectors(xa, dv).normalize(); xa.crossVectors(dv, za).normalize();
          m4.makeBasis(xa.multiplyScalar(S * st.w), dv.clone().multiplyScalar(S * st.h), za.multiplyScalar(S * st.w));
          const lift = (st.lift || 0) * S, off = c ? S * 0.9 : 0;
          m4.setPosition(tip[n.i * 3] + dv.x * (lift + off), tip[n.i * 3 + 1] + dv.y * (lift + off) - (c ? S * 0.3 : 0), tip[n.i * 3 + 2] + dv.z * (lift + off));
          mesh.setMatrixAt(m, m4); col.setRGB(st.c[0], st.c[1], st.c[2], THREE.SRGBColorSpace);
          mesh.instanceColor.array[m * 3] = col.r; mesh.instanceColor.array[m * 3 + 1] = col.g; mesh.instanceColor.array[m * 3 + 2] = col.b; m++;
        }
      }
      mesh.count = m; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; total += m;
    }
    return total;
  }
  function updateFlowers(t) {
    if (!flowers) return 0;
    const [a0, a1] = ph.flowerAt || [0.5, 0.72], up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3(), xa = new THREE.Vector3(), za = new THREE.Vector3();
    let nf = 0;
    for (const n of flowerNodes) {
      if (!vis[n.i]) continue;
      const fy = n.flower, start = fy + a0 + (seedL[n.i] % 1000) / 1000 * 0.05, end = fy + a1 + (seedL[n.i] % 997) / 997 * 0.04;
      if (t < start - 0.04 || t > fy + 1 + ph.burst + 0.15) continue;
      const bloom = t <= end, e = bloom ? smooth((t - (start - 0.04)) / 0.06) : 1, cap = !bloom;
      const L = F.panicle[0] * (cap ? 0.7 : 1) * Math.max(0.05, e), Wd = F.panicle[1] * (cap ? 0.55 : 1) * Math.max(0.05, e);
      dv.set(n.d[0], n.d[1] + 0.9, n.d[2]).normalize();
      xa.set(1, 0, 0); if (Math.abs(dv.x) > 0.9) xa.set(0, 0, 1); za.crossVectors(xa, dv).normalize(); xa.crossVectors(dv, za).normalize();
      m4.makeBasis(xa.multiplyScalar(Wd), dv.clone().multiplyScalar(L), za.multiplyScalar(Wd));
      m4.setPosition(tip[n.i * 3], tip[n.i * 3 + 1], tip[n.i * 3 + 2]);
      flowers.setMatrixAt(nf, m4);
      const fade = bloom ? smooth((t - (end - 0.04)) / 0.04) : 1, c = cap ? F.capsule : F.color, v = 0.9 + 0.2 * ((seedL[n.i] >>> 7) % 100) / 100;
      const k = bloom ? fade * 0.5 : 0;   // przekwitająca — brązowieje
      col.setRGB((c[0] * (1 - k) + F.capsule[0] * k) * v, (c[1] * (1 - k) + F.capsule[1] * k) * v, (c[2] * (1 - k) + F.capsule[2] * k) * v, THREE.SRGBColorSpace);
      flowers.instanceColor.array[nf * 3] = col.r; flowers.instanceColor.array[nf * 3 + 1] = col.g; flowers.instanceColor.array[nf * 3 + 2] = col.b;
      nf++;
    }
    flowers.count = nf; flowers.instanceMatrix.needsUpdate = true; flowers.instanceColor.needsUpdate = true;
    return nf;
  }

  // update(t, { leaves: false }) — bez budowy liści (ukryte): liczy tylko, ile ich jest, tym samym losem co z budową
  // ---------- opadanie liści ----------
  // Liczby [B]/[P] w docs/labs/biology.md → „Opadanie liści i ściółka”.
  const DRY = 0.025;          // [P] usychanie na drzewie przed opadnięciem: ~9 dni
  const DECAY = 0.45;         // [B] rozkład ściółki dębu: 25–55 % masy w pierwszym roku → k ≈ 0,3–0,8 na rok; środek
  const LITTER_MIN = 0.35;    // [P] poniżej tej masy liść rozpada się na okruchy — znika ze ściółki (~2,3 roku)
  const LITTER_CAP = 50000;   // [P] najwięcej liści ściółki na karcie — przy większej liczbie co któryś (ten sam los co rok)
  const FALL_V = 1.0;         // [B] prędkość opadania liścia ~1 m/s: opór płaskiej blaszki (Cd ~1,2, 80 g/m²) — liczone, nie mierzone
  // losowania liścia: tyle samo, czy liść jest na drzewie, czy już spadł (inaczej los kolejnych liści zależy od chwili)
  const skipR = (r, sh, j) => { if (!sh && j >= sp.leaves) r(); r(); r(); };
  const dryIdx = [];          // liście, które zaraz spadną (indeksy w leaves) — start spadających
  // węzły i krótkopędy według roku narodzin (liście opadają z liści danego roku)
  const byYear = [], shortByYear = [];
  for (const n of nodes) (byYear[n.y] ||= []).push(n);
  for (const sh of tree.short) (shortByYear[sh.y] ||= []).push(sh);
  let litter = null, litterCap = 0;
  function ensureLitter(n) {
    if (n <= litterCap) return;
    if (litter) { group.remove(litter); litter.dispose(); }
    litterCap = Math.ceil(n * 1.3 + 64);
    litter = new THREE.InstancedMesh(leafGeo, lm, litterCap); litter.name = 'ściółka';
    litter.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(litterCap * 3), 3);
    litter.receiveShadow = true; litter.frustumCulled = false; group.add(litter);
  }
  // ściółka: liście, które spadły (rok y w chwili y + fallAt; zostające na zimę — wiosną, gdy pękają pąki), leżą tam,
  // gdzie upadły (spod gałęzi, odniesione o 0,15–0,5 wysokości spadania — trzepotanie i koziołkowanie), płasko;
  // brązowieją, ciemnieją, kurczą się (masa e^(−k·t)) i znikają, gdy zostanie LITTER_MIN masy
  // dane ściółki roku y (liczone raz): dla każdego liścia [x, z, odchylenie, chwila upadku, wielkość, los]; co któryś,
  // gdy liści jest więcej niż LITTER_CAP / 4 na rok (ten sam los przy każdym wywołaniu)
  const litterYear = new Map();
  function litterOf(yy) {
    if (litterYear.has(yy)) return litterYear.get(yy);
    const keepDryY = yy + ph.fall[1] < ph.keepDryAge, out = [];
    const visit = (n, sh) => {
      if (n.dead <= yy) return;
      const r = lcg(sh ? (seedL[n.i] ^ Math.imul(sh.k + 1, 2654435761)) >>> 0 : seedL[n.i]), cnt = sh ? sp.shortLeaves : (n.main < 0 || nodes[n.main].y !== n.y ? sp.leaves + (sp.rosette || 0) : sp.leaves);
      for (let j = 0; j < cnt; j++) {
        const rr = r(); skipR(r, sh, j);
        const land = keepDryY && rr < 0.7 ? yy + 1 + ph.burst + rr * 0.05 : yy + ph.fall[0] + rr * (ph.fall[1] - ph.fall[0]);
        if (n.removed <= land) continue;
        const sk = sh ? sh.k + 1 : 0, h1 = hash(n.i * 31 + j, sk * 7 + 1), h2 = hash(n.i * 31 + j, sk * 7 + 2), h3 = hash(n.i * 31 + j, sk * 7 + 3);
        const hgt = Math.max(0, n.p1[1]), dist = hgt * (0.15 + 0.35 * h1), a = h2 * Math.PI * 2;
        out.push(n.p1[0] + Math.cos(a) * dist, n.p1[2] + Math.sin(a) * dist, (h1 * 17) % (Math.PI * 2), land, sp.leaf[0] * (0.8 + 0.4 * rr), h3);
      }
    };
    for (const n of byYear[yy] || []) visit(n, null);
    for (const sh of shortByYear[yy] || []) visit(nodes[sh.n], sh);
    const total = out.length / 6, keep = Math.min(1, LITTER_CAP / 4 / Math.max(1, total)), arr = [];
    for (let q = 0; q < out.length; q += 6) if (keep >= 1 || hash(q, yy) < keep) for (let k = 0; k < 6; k++) arr.push(out[q + k]);
    const A = new Float32Array(arr); litterYear.set(yy, A);
    if (litterYear.size > 8) litterYear.delete(litterYear.keys().next().value);
    return A;
  }
  // ściółka: liście, które spadły (rok y w chwili y + fallAt; zostające na zimę — wiosną, gdy pękają pąki), leżą tam,
  // gdzie upadły (spod gałęzi, odniesione o 0,15–0,5 wysokości spadania — trzepotanie i koziołkowanie), płasko;
  // brązowieją, ciemnieją, kurczą się (masa e^(−k·t)) i znikają, gdy zostanie LITTER_MIN masy
  function updateLitter(t) {
    if (sp.herb) { if (litter) litter.count = 0; return 0; }   // roślina zielna: liście zasychają na łodydze
    const Y0 = Math.floor(t), years = [];
    let total = 0;
    for (let yy = Math.max(0, Y0 - 3); yy <= Y0; yy++) { const A = litterOf(yy); years.push(A); total += A.length / 6; }
    if (!total) { if (litter) litter.count = 0; return 0; }
    ensureLitter(total);
    const ic = litter.instanceColor.array, e = m4.elements;
    let nl = 0;
    for (const A of years) for (let q = 0; q < A.length; q += 6) {
      const land = A[q + 3];
      if (t < land) continue;
      const M = Math.exp(-DECAY * (t - land));
      if (M < LITTER_MIN) continue;
      const yaw = A[q + 2], Lg = A[q + 4] * Math.sqrt(M), h3 = A[q + 5], c = Math.cos(yaw), sn = Math.sin(yaw), W = Lg * 0.75 * ASP;
      // płasko na ziemi: x — w poprzek liścia, y (długość liścia) — wzdłuż gruntu, z (normalna) — w górę
      e[0] = -sn * W; e[1] = 0; e[2] = c * W; e[3] = 0;
      e[4] = c * Lg; e[5] = (h3 - 0.5) * 0.15 * Lg; e[6] = sn * Lg; e[7] = 0;
      e[8] = 0; e[9] = Lg; e[10] = 0; e[11] = 0;
      e[12] = A[q]; e[13] = 0.003 + 0.004 * h3; e[14] = A[q + 1]; e[15] = 1;
      litter.setMatrixAt(nl, m4);
      const age = Math.min(1, (1 - M) / (1 - LITTER_MIN)), v = 0.9 + 0.2 * h3;
      col.setRGB((LK.fallen[0] + (0.2 - LK.fallen[0]) * age) * v, (LK.fallen[1] + (0.15 - LK.fallen[1]) * age) * v, (LK.fallen[2] + (0.1 - LK.fallen[2]) * age) * v, THREE.SRGBColorSpace);
      ic[nl * 3] = col.r; ic[nl * 3 + 1] = col.g; ic[nl * 3 + 2] = col.b;
      nl++;
    }
    litter.count = nl; litter.instanceMatrix.needsUpdate = true; litter.instanceColor.needsUpdate = true;
    return nl;
  }
  // spadające liście (czas rzeczywisty): start z liścia, który usycha i zaraz spadnie; spadają z prędkością FALL_V,
  // trzepoczą na boki i kołyszą się (ruch płytek: trzepotanie i koziołkowanie), na ziemi znikają — ściółkę liczy
  // updateLitter z czasu symulacji. Ile ich naraz — pokazowo (prawdziwe tempo przy zatrzymanym czasie to kilka na
  // minutę, przy szybkim — dziesiątki tysięcy na sekundę): w biegu z tempa opadania × tempa czasu, do 150 na s;
  // zatrzymany czas — kilka na sekundę, gdy liście właśnie usychają
  const FX_CAP = 400, fxList = [];
  let fx = null, fxAcc = 0;
  function tick(dt, speed) {
    if (!leaves || !leaves.visible) { if (fx) fx.count = 0; fxList.length = 0; return; }
    if (!fx) {
      fx = new THREE.InstancedMesh(leafGeo, lm, FX_CAP); fx.name = 'spadające liście';
      fx.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(FX_CAP * 3), 3); fx.frustumCulled = false; fx.count = 0; group.add(fx);
    }
    const nd = dryIdx.length, rate = nd ? Math.min(150, Math.max(Math.min(25, nd * 0.02), nd / DRY * speed)) : 0;
    fxAcc += rate * dt;
    while (fxAcc >= 1 && fxList.length < FX_CAP && nd) {
      fxAcc -= 1;
      const k = dryIdx[Math.floor(Math.random() * nd)], M = new THREE.Matrix4(); leaves.getMatrixAt(k, M);
      const c = leaves.instanceColor.array, a = Math.random() * Math.PI * 2;
      fxList.push({ M, p: new THREE.Vector3().setFromMatrixPosition(M), t: 0, ph: Math.random() * 6.28, w: 2 + Math.random() * 1.5, A: 0.15 + Math.random() * 0.2, dx: Math.cos(a), dz: Math.sin(a), col: [c[k * 3], c[k * 3 + 1], c[k * 3 + 2]] });
    }
    if (fxAcc > 1) fxAcc = 1;
    const q = new THREE.Quaternion(), ax = new THREE.Vector3(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), rot = new THREE.Quaternion();
    let m = 0;
    for (let i = fxList.length - 1; i >= 0; i--) {
      const L = fxList[i]; L.t += dt;
      L.p.y -= FALL_V * dt; L.p.x += (L.dx * 0.15 + L.dz * L.A * L.w * Math.cos(L.w * L.t + L.ph)) * dt; L.p.z += (L.dz * 0.15 - L.dx * L.A * L.w * Math.cos(L.w * L.t + L.ph)) * dt;
      if (L.p.y < 0.01) { fxList.splice(i, 1); continue; }
    }
    for (const L of fxList) {
      L.M.decompose(pos, rot, sc);
      ax.set(L.dx, 0, L.dz); q.setFromAxisAngle(ax, 0.8 * Math.sin(L.w * L.t + L.ph)).multiply(rot);
      m4.compose(L.p, q, sc); fx.setMatrixAt(m, m4);
      fx.instanceColor.array[m * 3] = L.col[0]; fx.instanceColor.array[m * 3 + 1] = L.col[1]; fx.instanceColor.array[m * 3 + 2] = L.col[2];
      m++;
    }
    fx.count = m; fx.instanceMatrix.needsUpdate = true; fx.instanceColor.needsUpdate = true;
  }
  // z końca osi rosną dalej pędy boczne (wzrost sympodialny — oś zakończona wiechą, para pąków pod nią)
  const cont = (n) => n.lats.some((l) => vis[l]);
  function update(t, { leaves: showLeaves = true } = {}) {
    const Y = Math.floor(t), f = t - Y;
    // widoczność, długość (wydłużanie pędu), promień, końce
    let height = 0;
    for (let i = 0; i < N; i++) {
      const n = nodes[i], b = born(n);
      vis[i] = t >= b && t < gone(n) && t < n.removed ? 1 : 0;
      if (!vis[i]) continue;
      const e = smooth((t - b) / (n.grow ?? flushDur));
      cur[i] = n.len * Math.max(0.02, e);
      if (n.cutT <= t) cur[i] = Math.min(cur[i], n.stub);   // skrócony: zostaje kikut nad pąkiem
      let r = n.rf != null ? n.rf * (0.3 + 0.7 * e) : Math.max(radiusAt(n, t), sp.r0 * (0.35 + 0.65 * e));
      if (n.rf == null && n.order === 0 && n.p0[1] < 1) r *= 1 + 0.6 * Math.exp(-n.p0[1] / 0.25) * Math.min(1, t / 20);   // szyja korzeniowa
      rad[i] = r;
      const p0x = n.parent >= 0 ? tip[n.parent * 3] : 0, p0y = n.parent >= 0 ? tip[n.parent * 3 + 1] : 0, p0z = n.parent >= 0 ? tip[n.parent * 3 + 2] : 0;
      tip[i * 3] = p0x + n.d[0] * cur[i]; tip[i * 3 + 1] = p0y + n.d[1] * cur[i]; tip[i * 3 + 2] = p0z + n.d[2] * cur[i];
      if (tip[i * 3 + 1] > height) height = tip[i * 3 + 1];
    }
    if (fine) for (let it = 0; it < 14; it++) for (let q = 0; q < thick.length; q += 4) {
      const i = thick[q], b = thick[q + 2]; if (!vis[i] || !vis[b]) continue;
      const i3 = i * 3, a3 = thick[q + 1] * 3, b3 = b * 3, w = thick[q + 3]; for (let c = 0; c < 3; c++) tip[i3 + c] += ((tip[a3 + c] + tip[b3 + c]) * 0.5 - tip[i3 + c]) * w;
    }
    // rozmiar bufora
    let nv = 0, ni = 0;
    const hasCollar = (r, rP) => r >= 0.01 && rP >= 0.02;   // kołnierz tylko grubym gałęziom (cienkim go nie widać; koszt trójkątów)
    const sidesOf = fine ? (r) => (r > 0.12 ? 36 : r > 0.05 ? 20 : r > 0.015 ? 10 : r > 0.006 ? 6 : 3) : (r) => (r > 0.15 ? 18 : r > 0.05 ? 12 : r > 0.015 ? 8 : r > 0.006 ? 5 : 3);
    for (const a of axes) {
      if (!vis[a[0]]) continue;
      let k = 0; while (k < a.length && vis[a[k]]) k++;
      const s = sidesOf(rad[a[0]]), c = nodes[a[0]].parent >= 0 && hasCollar(rad[a[0]], rad[nodes[a[0]].parent]) ? 1 : 0; nv += (k + 1 + c) * (s + 1) + 2; ni += (k + c) * s * 6 + 2 * s * 3;   // + denka (caps), + kołnierz gałęzi bocznej
    }
    ensure(nv, ni);
    let v = 0, ix = 0, segs = 0;
    if (fine && (!RG || RG.length !== cap * 3)) RG = new Float32Array(cap * 3);
    // koniec każdej osi (ostatni widoczny metamer): rama, kierunek, długość wzdłuż i gęstość tekstury — oś, która z niego
    // wyrasta (przedłużenie po zamarciu przewodnika albo widelec), zaczyna się z tą samą ramą, promieniem i v tekstury,
    // więc kora i rura przechodzą bez cięcia (właściciel, 2026-12-21: „odcinają się na połączeniach”)
    if (!endF || endF.length < N * 9) { endF = new Float32Array(N * 9); endA = new Float32Array(N * 2); endT = new Int32Array(N); if (fine) endS = new Float32Array(N); }
    endTick++;
    const prevT = new THREE.Vector3(), tmpN = new THREE.Vector3(), tmpB = new THREE.Vector3(), dir = new THREE.Vector3(), prevD = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const a of axes) {
      if (!vis[a[0]]) continue;
      let k = 0; while (k < a.length && vis[a[k]]) k++;
      const n0 = nodes[a[0]], sides = sidesOf(rad[a[0]]), pe = n0.parent >= 0 && endT[n0.parent] === endTick ? n0.parent : -1;
      const Uc = pe >= 0 ? endA[pe * 2 + 1] : Math.max(1, Math.round(2 * Math.PI * rad[a[0]] / 0.25));
      // ramka: równoległe przeniesienie
      dir.set(n0.d[0], n0.d[1], n0.d[2]);
      tmpN.set(0, 1, 0); if (Math.abs(dir.y) > 0.9) tmpN.set(1, 0, 0);
      tmpB.crossVectors(dir, tmpN).normalize(); tmpN.crossVectors(tmpB, dir).normalize();
      prevD.copy(dir);
      let along = 0; const seed = !fine ? 0 : pe >= 0 ? endS[pe] : n0.parent < 0 ? 0 : 1 + a[0] * 37 % 91;
      if (pe >= 0) {   // przedłużenie osi: rama i v tekstury z końca rodzica (dalej przeniesienie równoległe)
        const o = pe * 9; tmpN.set(endF[o], endF[o + 1], endF[o + 2]); tmpB.set(endF[o + 3], endF[o + 4], endF[o + 5]); prevD.set(endF[o + 6], endF[o + 7], endF[o + 8]);
        along = endA[pe * 2];
      }
      const ring0 = v;
      // nasada gałęzi bocznej (właściciel, 2026-12-21: „odcinają się na połączeniach”): kora przechodzi płynnie z kory
      // rodzica na odcinku Lc, a rura zaczyna się pogrubiona (schowana w osi rodzica) i ma dodatkowy pierścień — kołnierz —
      // tuż za powierzchnią rodzica; bez tego cienka rura przebijała pień ostrą krawędzią z inną korą
      const par0 = n0.parent, rP = par0 >= 0 ? rad[par0] : 0, Lc = rP * 2.5;
      const barkOld = (r) => smooth((r - OLDR[0]) / (OLDR[1] - OLDR[0])) + (ROUGH ? smooth((r - ROUGH[0]) / (ROUGH[1] - ROUGH[0])) : 0);
      const oldP = par0 >= 0 ? barkOld(rP) : 0, dC = Math.min(rP * 1.15, cur[a[0]] * 0.5);
      let collar = pe < 0 && par0 >= 0 && k > 0 && dC > 1e-4 && hasCollar(rad[a[0]], rP);   // przedłużenie: bez kołnierza, zaczyna się promieniem rodzica
      const along0 = along;
      for (let j = 0; j <= k; j++) {
        const last = j === k, i = a[Math.min(j, k - 1)], n = nodes[i];
        let cx, cy, cz, r;
        if (!last) { const par = n.parent; cx = par >= 0 ? tip[par * 3] : 0; cy = par >= 0 ? tip[par * 3 + 1] : 0; cz = par >= 0 ? tip[par * 3 + 2] : 0; r = rad[i]; }
        else { cx = tip[i * 3]; cy = tip[i * 3 + 1]; cz = tip[i * 3 + 2]; r = n.cutT <= t || cont(n) ? rad[i] : 0; }   // ucięty koniec albo dalej rosną z niego pędy — pełna grubość z denkiem; wierzchołek pędu — szpic
        if (j > 0 && !last) along += cur[a[j - 1]];
        if (last) along += cur[i];
        dir.set(n.d[0], n.d[1], n.d[2]);
        if (fine) {   // kierunek pierścienia ze średniej w oknie na długość promienia — zagięcie bez przewężenia
          const at = (m) => (m >= k ? a[k - 1] : nodes[a[m]].parent);   // metamer, na którego końcu leży pierścień m
          let u = Math.min(j + 1, k), w = Math.max(j - 1, 0);
          while (u < k && Math.hypot(tip[at(u) * 3] - cx, tip[at(u) * 3 + 1] - cy, tip[at(u) * 3 + 2] - cz) < r) u++;
          while (w > 0 && Math.hypot(tip[at(w) * 3] - cx, tip[at(w) * 3 + 1] - cy, tip[at(w) * 3 + 2] - cz) < r) w--;
          const U3 = at(u) * 3, W3 = at(w), wx = W3 >= 0 ? tip[W3 * 3] : 0, wy = W3 >= 0 ? tip[W3 * 3 + 1] : 0, wz = W3 >= 0 ? tip[W3 * 3 + 2] : 0;
          prevT.set(tip[U3] - wx, tip[U3 + 1] - wy, tip[U3 + 2] - wz); if (prevT.lengthSq() > 1e-10) { dir.copy(prevT.normalize()); if (n0.parent < 0 && j === 0) dir.set(0, 1, 0); }
        }
        q.setFromUnitVectors(prevD, dir); tmpN.applyQuaternion(q); tmpB.applyQuaternion(q); prevD.copy(dir);
        if (collar && j === 0) r = Math.min(rP * 0.9, Math.max(r, r * 1.8));   // nasada w osi rodzica: szersza (stożek ku powierzchni rodzica)
        if (pe >= 0 && j === 0) r = rP;
        const wC = par0 >= 0 && Lc > 0 ? smooth((along - along0) / Lc) : 1;
        const old = oldP + (barkOld(r) - oldP) * wC, dead = n.dryStem != null ? smooth((t - n.dryStem) / 0.04) : n.dead <= Y ? 1 : 0, fresh = n.rf == null && n.y === Y ? 1 - smooth((f - fb[i] - 0.1) / 0.2) : 0;
        for (let s = 0; s <= sides; s++) {
          const ang = s / sides * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
          const nx = tmpN.x * c + tmpB.x * sn, ny = tmpN.y * c + tmpB.y * sn, nz = tmpN.z * c + tmpB.z * sn;
          P[v * 3] = cx + nx * r; P[v * 3 + 1] = cy + ny * r; P[v * 3 + 2] = cz + nz * r;
          Nn[v * 3] = nx; Nn[v * 3 + 1] = ny; Nn[v * 3 + 2] = nz;
          U[v * 2] = s / sides * Uc; U[v * 2 + 1] = along / 0.5;
          A[v * 3] = old; A[v * 3 + 1] = dead; A[v * 3 + 2] = fresh; M[v] = !sp.noPrune && n.regrow && t >= n.regrow ? 1 : 0; VN[v] = i;   // gatunki bez przycinania: odrosty od nasady bez znaku
          if (fine) { RG[v * 3] = Uc; RG[v * 3 + 1] = seed; RG[v * 3 + 2] = r; }
          if (j > 0 && s < sides) { const b0 = v - sides - 1; I[ix++] = b0; I[ix++] = b0 + 1; I[ix++] = v + 1; I[ix++] = b0; I[ix++] = v + 1; I[ix++] = v; }
          v++;
        }
        segs++;
        if (collar && j === 0) {   // kołnierz: pierścień w odległości dC od osi rodzica, promień trochę większy niż gałęzi
          collar = false;
          const rk = rad[a[0]] * 1.15, ccx = cx + dir.x * dC, ccy = cy + dir.y * dC, ccz = cz + dir.z * dC, al = dC;
          const oldK = oldP + (barkOld(rad[a[0]]) - oldP) * smooth(al / Lc);   // (kołnierz tylko bez przedłużenia: along0 = 0)
          for (let s = 0; s <= sides; s++) {
            const ang = s / sides * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
            const nx = tmpN.x * c + tmpB.x * sn, ny = tmpN.y * c + tmpB.y * sn, nz = tmpN.z * c + tmpB.z * sn;
            P[v * 3] = ccx + nx * rk; P[v * 3 + 1] = ccy + ny * rk; P[v * 3 + 2] = ccz + nz * rk;
            Nn[v * 3] = nx; Nn[v * 3 + 1] = ny; Nn[v * 3 + 2] = nz;
            U[v * 2] = s / sides * Uc; U[v * 2 + 1] = al / 0.5;
            A[v * 3] = oldK; A[v * 3 + 1] = A[(v - sides - 1) * 3 + 1]; A[v * 3 + 2] = A[(v - sides - 1) * 3 + 2]; M[v] = M[v - sides - 1]; VN[v] = VN[v - sides - 1]; if (fine) { RG[v * 3] = Uc; RG[v * 3 + 1] = seed; RG[v * 3 + 2] = rk; }
            if (s < sides) { const b0 = v - sides - 1; I[ix++] = b0; I[ix++] = b0 + 1; I[ix++] = v + 1; I[ix++] = b0; I[ix++] = v + 1; I[ix++] = v; }
            v++;
          }
        }
      }
      // denka: początek gałęzi bocznej (rura zaczyna się w osi macierzystej; gruba gałąź wystawała brzegiem poza jej
      // korę — od boku widać było wnętrze, doktor: seethrough) i płaski koniec po skróceniu
      const cap = (base, nd, sgn) => {
        let cx = 0, cy = 0, cz = 0;
        for (let q = 0; q < sides; q++) { cx += P[(base + q) * 3]; cy += P[(base + q) * 3 + 1]; cz += P[(base + q) * 3 + 2]; }
        P[v * 3] = cx / sides; P[v * 3 + 1] = cy / sides; P[v * 3 + 2] = cz / sides;
        Nn[v * 3] = sgn * nd.d[0]; Nn[v * 3 + 1] = sgn * nd.d[1]; Nn[v * 3 + 2] = sgn * nd.d[2];
        U[v * 2] = U[base * 2]; U[v * 2 + 1] = U[base * 2 + 1];
        A[v * 3] = A[base * 3]; A[v * 3 + 1] = A[base * 3 + 1]; A[v * 3 + 2] = A[base * 3 + 2]; M[v] = M[base]; VN[v] = VN[base]; if (fine) { RG[v * 3] = RG[base * 3]; RG[v * 3 + 1] = RG[base * 3 + 1]; RG[v * 3 + 2] = RG[base * 3 + 2]; }
        for (let q = 0; q < sides; q++) { I[ix++] = v; if (sgn > 0) { I[ix++] = base + q; I[ix++] = base + q + 1; } else { I[ix++] = base + q + 1; I[ix++] = base + q; } }
        v++;
      };
      const lastRing = v - (sides + 1);   // ostatni pierścień (przed denkami; kołnierz przesuwa numerację)
      { const e = a[k - 1], o = e * 9; endF[o] = tmpN.x; endF[o + 1] = tmpN.y; endF[o + 2] = tmpN.z; endF[o + 3] = tmpB.x; endF[o + 4] = tmpB.y; endF[o + 5] = tmpB.z;
        endF[o + 6] = prevD.x; endF[o + 7] = prevD.y; endF[o + 8] = prevD.z; endA[e * 2] = along; endA[e * 2 + 1] = Uc; endT[e] = endTick; if (fine) endS[e] = seed; }
      if (n0.parent >= 0) cap(ring0, n0, -1);
      const nk = nodes[a[k - 1]];
      if (nk.cutT <= t || cont(nk)) cap(lastRing, nk, 1);   // płaski koniec: po skróceniu albo pod wiechą (oś przejmują pędy boczne)
    }
    const set = (name, arr, size, cnt) => {
      let at = geo.getAttribute(name);
      if (!at || at.array !== arr) { at = new THREE.BufferAttribute(arr, size); geo.setAttribute(name, at); }
      at.needsUpdate = true; at.updateRanges.length = 0; at.addUpdateRange(0, cnt * size);
    };
    set('position', P, 3, v); set('normal', Nn, 3, v); set('uv', U, 2, v); set('aBark', A, 3, v); set('aMark', M, 1, v); if (fine) set('aRing', RG, 3, v);
    let ia = geo.getIndex(); if (!ia || ia.array !== I) { ia = new THREE.BufferAttribute(I, 1); geo.setIndex(ia); } ia.needsUpdate = true;
    geo.setDrawRange(0, ix);
    geo.computeBoundingSphere();

    // liście
    let nl = 0;
    const keepDry = t < sp.phen.keepDryAge;
    const want = [], shortIdx = [];
    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      if (!vis[i] && !(keepDry && n.y === Y - 1 && f < ph.burst + 0.03 && n.dead > Y)) continue;
      if (n.y === Y && t >= born(n)) want.push(i);
      else if (keepDry && n.y === Y - 1 && f < ph.burst + 0.03) want.push(i);
    }
    // krótkopędy (rozety bez wydłużenia) z tego roku — liście jak na końcu pędu; w zimie u młodych zostają suche
    for (const sh of tree.short) {
      if (!(sh.y === Y || (keepDry && sh.y === Y - 1 && f < ph.burst + 0.03))) continue;
      const n = nodes[sh.n]; if (!vis[sh.n]) continue;
      if (sh.y === Y && f < ph.burst + 0.01) continue;
      want.push(-1 - shortIdx.length); shortIdx.push(sh);
    }
    const endOf = (n) => n.main < 0 || nodes[n.main].y !== n.y;   // ostatni metamer pędu — rozeta liści
    const per = (n) => (n.nLeaves != null ? n.nLeaves : sp.leaves + (endOf(n) ? sp.rosette || 0 : 0));
    if (!showLeaves) {
      for (const w of want) {
        const sh = w < 0 ? shortIdx[-1 - w] : null, i = sh ? sh.n : w, n = nodes[i];
        const r = lcg(sh ? (seedL[i] ^ Math.imul(sh.k + 1, 2654435761)) >>> 0 : seedL[i]), lastYear = sh ? sh.y === Y - 1 : n.y === Y - 1;
        const cnt = sh ? sp.shortLeaves : per(n);
        for (let j = 0; j < cnt; j++) {   // te same losowania co niżej, bez macierzy i barw
          const rr = r(), fallAt = ph.fall[0] + rr * (ph.fall[1] - ph.fall[0]);
          if (n.nLeaves != null) { skipR(r, sh, j); if (t <= n.leafOff) nl++; continue; }
          if (!lastYear && f > fallAt && !(keepDry && rr < 0.7)) { skipR(r, sh, j); continue; }
          if (lastYear && rr >= 0.7) { skipR(r, sh, j); continue; }
          skipR(r, sh, j); nl++;
        }
      }
      if (leaves) leaves.count = 0;
      if (litter) litter.count = 0;
      dryIdx.length = 0;
      updateFlowers(t); updateCatkins(t); updateHerbFlowers(t); updatePrickles();
      return { segments: segs, leaves: nl, height, triangles: ix / 3 };
    }
    ensureLeaves(Math.max(1, want.reduce((a, i) => a + (i < 0 ? sp.shortLeaves : per(nodes[i])), 0)));
    dryIdx.length = 0;
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), pa = new THREE.Vector3(), bl = new THREE.Vector3(), rt = new THREE.Vector3(), nm = new THREE.Vector3(), ref = new THREE.Vector3();
    const ic = leaves.instanceColor.array;
    for (const w of want) {
      const sh = w < 0 ? shortIdx[-1 - w] : null, i = sh ? sh.n : w;
      const n = nodes[i], r = lcg(sh ? (seedL[i] ^ Math.imul(sh.k + 1, 2654435761)) >>> 0 : seedL[i]), lastYear = sh ? sh.y === Y - 1 : n.y === Y - 1;
      const b0 = sh ? sh.y + ph.burst + 0.01 : born(n);
      const e = lastYear ? 1 : smooth((t - b0 - 0.006) / 0.06);
      d.set(n.d[0], n.d[1], n.d[2]);
      ref.set(0, 1, 0); if (Math.abs(d.y) > 0.9) ref.set(1, 0, 0);
      const ax0 = new THREE.Vector3().crossVectors(d, ref).normalize();
      const px = n.parent >= 0 ? tip[n.parent * 3] : 0, py = n.parent >= 0 ? tip[n.parent * 3 + 1] : 0, pz = n.parent >= 0 ? tip[n.parent * 3 + 2] : 0;
      const len = sh ? n.len : lastYear ? n.len : cur[i];
      const cnt = sh ? sp.shortLeaves : per(n);
      for (let j = 0; j < cnt; j++) {
        const rr = r(), fallAt = ph.fall[0] + rr * (ph.fall[1] - ph.fall[0]), HN = n.nLeaves != null;
        // roślina zielna: liście do leafOff, żółkną i zasychają od senesce
        if (HN && t > n.leafOff) { skipR(r, sh, j); continue; }
        // zostają: tegoroczne przed opadnięciem; zeszłoroczne suche (młody dąb, ~70 %)
        if (!HN && !lastYear && f > fallAt && !(keepDry && rr < 0.7)) { skipR(r, sh, j); continue; }
        if (!HN && lastYear && rr >= 0.7) { skipR(r, sh, j); continue; }
        // usychanie na drzewie: DRY lat przed opadnięciem liść brązowieje, zwija się i zwisa; zeszłoroczne (marcescencja)
        // i te, które zostają na zimę, są suche
        const dry = HN ? (n.senesce != null ? smooth((t - n.senesce - rr * 0.01) / 0.04) : 0) : lastYear || f > fallAt ? 1 : smooth((f - (fallAt - DRY)) / DRY);
        // liście naprzeciwległe (opposite): para w jednym miejscu metameru, kolejne pary skręcone o 90°
        const pj = sp.opposite ? j >> 1 : j, pn = sp.opposite ? Math.max(1, sp.leaves >> 1) : sp.leaves;
        const az = (n.bud.az || 0) + (HN ? j * 180 : sp.opposite ? (j & 1) * 180 + pj * 90 : j * (sp.leafSpread ?? sp.divergence)) * Math.PI / 180, s = HN ? 0.92 : sh ? 0.97 : j < sp.leaves ? (pj + 0.6) / pn : 0.92 + 0.08 * r();
        pa.copy(ax0).applyAxisAngle(d, az);
        bl.copy(pa).multiplyScalar(0.8).addScaledVector(d, 0.45).addScaledVector(up, (HN && n.leafUp != null ? n.leafUp + r() * 0.1 : 0.35 + r() * 0.3) - 0.9 * dry).normalize();   // leafUp — liście rozety płasko
        rt.crossVectors(bl, up); if (rt.lengthSq() < 1e-4) rt.copy(pa); rt.normalize();
        nm.crossVectors(rt, bl).normalize();
        const roll = (r() - 0.5) * 0.7; rt.applyAxisAngle(bl, roll); nm.applyAxisAngle(bl, roll);
        const Lg = (HN ? n.leafL : sp.leaf[0]) * (0.8 + 0.4 * rr) * Math.max(0.05, e);
        m4.makeBasis(rt.clone().multiplyScalar(Lg * ASP * (1 - 0.4 * dry)), bl.clone().multiplyScalar(Lg), nm.clone().multiplyScalar(Lg));
        m4.setPosition(px + d.x * len * s + pa.x * 0.008, py + d.y * len * s + pa.y * 0.008, pz + d.z * len * s + pa.z * 0.008);
        leaves.setMatrixAt(nl, m4);
        // barwa: młody liść jasnożółtozielony (świętojański — czerwonawy), dojrzały ciemnozielony, jesienią brązowy
        const age = lastYear ? 1 : (t - b0) / 0.12;
        const young = sh || n.spring ? LK.young : LK.lammas, mature = [LK.mature[0] + rr * 0.04, LK.mature[1] + rr * 0.05, LK.mature[2]];
        let c = young.map((x, k) => x + (mature[k] - x) * smooth(age));
        const au = HN ? 0 : lastYear ? 1 : smooth((f - ph.autumn - rr * 0.035) / 0.05);
        if (au > 0) { const ac = [LK.autumn[0] + rr * 0.15, LK.autumn[1], LK.autumn[2]]; c = c.map((x, k) => x + (ac[k] - x) * au); }
        if (dry > 0) c = c.map((x, k) => x + (LK.fallen[k] - x) * dry);
        if (!HN && dry > 0.3 && !lastYear && f <= fallAt) dryIdx.push(nl);   // zaraz spadnie — stąd startują spadające liście (tick)
        col.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
        ic[nl * 3] = col.r; ic[nl * 3 + 1] = col.g; ic[nl * 3 + 2] = col.b;
        nl++;
      }
    }
    leaves.count = nl; leaves.instanceMatrix.needsUpdate = true; leaves.instanceColor.needsUpdate = true;
    const nlit = updateLitter(t);
    const nfl = updateFlowers(t) + updateCatkins(t) + updateHerbFlowers(t); updatePrickles();
    return { segments: segs, leaves: nl, height, triangles: ix / 3 + (nl + nlit) * 28 + nfl * 160, flowers: nfl, litter: nlit };
  }
  // węzeł pod wierzchołkiem kory (z promienia myszy) i miejsce metameru w ostatnio narysowanej chwili
  const nodeAtVertex = (vi) => (vi >= 0 && vi < VN.length ? VN[vi] : -1);
  function frame(i) {
    const n = nodes[i];
    if (!n || !vis[i]) return null;
    const p0 = n.parent >= 0 ? [tip[n.parent * 3], tip[n.parent * 3 + 1], tip[n.parent * 3 + 2]] : [0, 0, 0];
    return { p0, p1: [tip[i * 3], tip[i * 3 + 1], tip[i * 3 + 2]], d: n.d, len: cur[i], r: rad[i] };
  }
  // zwolnienie zasobów karty przy podmianie drzewa; tekstury (textures.js) są wspólne dla wszystkich drzew — zostają
  function dispose() {
    geo.dispose(); bark.material.dispose();
    if (leaves) { group.remove(leaves); leaves.dispose(); leaves = null; leafCap = 0; }
    leafGeo.dispose(); lm.dispose(); depth.dispose();
    if (litter) { group.remove(litter); litter.dispose(); litter = null; }
    if (fx) { group.remove(fx); fx.dispose(); fx = null; }
    for (const { mesh } of HF) { group.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }
    if (prickles) { group.remove(prickles); prickles.geometry.dispose(); prickles.material.dispose(); prickles.dispose(); }
    if (catkins) { group.remove(catkins); catkins.geometry.dispose(); catkins.material.dispose(); catkins.dispose(); }
    if (flowers) { group.remove(flowers); flowers.geometry.dispose(); flowers.material.dispose(); flowers.customDepthMaterial.dispose(); flowers.dispose(); }
  }
  return { group, bark, leafDepth: depth, get fx() { return fx; }, get leaves() { return leaves; }, get litter() { return litter; }, get falling() { return fxList.length; }, update, tick, nodeAtVertex, frame, dispose };
}
