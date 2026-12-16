// GrowKit — wygląd drzewa w chwili t (lata od wykiełkowania, ułamek — pora roku) z wyniku growTree:
//   gałęzie: rury wzdłuż osi (każda oś — łańcuch metamerów), promień z reguły Leonarda i przyrostu kambium w sezonie,
//   pęd tegoroczny wydłuża się przez ~4 tygodnie po pęknięciu pąków; kora: gładka młoda → spękana stara (wg promienia),
//   pęd tegoroczny zielonawy, martwe gałęzie szare (stoją kilka lat, potem odpadają); szyja korzeniowa rozszerzona
//   liście: instancje (3 na metamer, filotaksja 2/5), rosną wiosną z pędem, młode jasne, pędy świętojańskie czerwonawe,
//   jesienią brązowieją i opadają; młode dęby (do ~15 lat) trzymają suche liście do wiosny (marcescencja)
// createTreeView(tree) → { group, bark, leaves, update(t, { leaves }) → { segments, leaves, height }, dispose() }
import * as THREE from '../../../../vendor/three/three.module.js';
import { radiusAt } from './grow.js';
import { oakBark, oakLeaf } from './textures.js';
import { translucent } from '../../../render/translucency.js';
import { lcg } from '../../../core/rng.js';

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

function barkMaterial() {
  const B = oakBark();
  const m = new THREE.MeshStandardMaterial({ map: B.old.map, normalMap: B.old.normal, roughness: 0.92, metalness: 0, normalScale: new THREE.Vector2(1.1, 1.1) });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.mapY = { value: B.young.map }; sh.uniforms.normalY = { value: B.young.normal };
    sh.vertexShader = 'attribute vec3 aBark;\nattribute float aMark;\nvarying vec3 vBark;\nvarying float vMark;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vBark = aBark; vMark = aMark;');
    sh.fragmentShader = 'uniform sampler2D mapY; uniform sampler2D normalY;\nvarying vec3 vBark;\nvarying float vMark;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 cOld = texture2D( map, vMapUv ), cYoung = texture2D( mapY, vMapUv * vec2( 2.0, 3.0 ) );
        vec4 bark = mix( cYoung, cOld, vBark.x );
        bark.rgb = mix( bark.rgb, vec3( 0.34, 0.36, 0.2 ) * ( 0.8 + 0.4 * cYoung.r ), vBark.z );          // pęd tegoroczny
        bark.rgb = mix( bark.rgb, vec3( dot( bark.rgb, vec3( 0.33 ) ) ) * vec3( 0.95, 0.93, 0.9 ) * 1.15, vBark.y );   // martwa gałąź
        bark.rgb = mix( bark.rgb, vec3( 0.78, 0.4, 0.18 ) * ( 0.75 + 0.5 * dot( bark.rgb, vec3( 0.33 ) ) ), 0.8 * vMark );   // odrost po cięciu — miedziany odcień
        diffuseColor *= bark;`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv )', 'mix( texture2D( normalY, vNormalMapUv * vec2( 2.0, 3.0 ) ), texture2D( normalMap, vNormalMapUv ), vBark.x )'));
  };
  m.customProgramCacheKey = () => 'growkit-bark-2';
  return m;
}
function leafMaterial() {
  const L = oakLeaf();
  const m = new THREE.MeshStandardMaterial({ map: L.map, normalMap: L.normal, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 });
  translucent(m, { amount: 0.5, tint: [1.05, 1.2, 0.55] });
  return m;
}
// liść: siatka 3 × 7 — złożona w płytkie V wzdłuż nerwu głównego, wierzchołek lekko w dół; nasada w (0,0,0), długość 1 wzdłuż +y
function leafGeometry() {
  const p = [], uv = [], idx = [], R = 7;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= 2; i++) {
    const s = j / R, x = (i - 1) * 0.5;
    p.push(x, s, Math.abs(x) * 0.16 - 0.1 * s * s); uv.push(i / 2, s);
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i, b = a + 1, c = a + 3, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function createTreeView(tree) {
  const { nodes, sp } = tree, N = nodes.length, ph = sp.phen;
  const rnd = lcg(tree.params.seed * 31 + 5);
  // osie: łańcuchy metamerów (pierwszy węzeł osi — bez rodzica albo boczny)
  const axes = [];
  for (const n of nodes) if (n.parent < 0 || nodes[n.parent].main !== n.i) { const a = []; for (let i = n.i; i >= 0; i = nodes[i].main) a.push(i); axes.push(a); }
  // fenologia węzłów: kiedy rusza (ułamek roku), los liści
  const fb = new Float32Array(N), seedL = new Uint32Array(N);
  for (const n of nodes) {
    fb[n.i] = n.spring ? ph.burst + 0.008 * n.k + rnd() * 0.012 : ph.lammas + 0.008 * (n.k - sp.firstFlush) + rnd() * 0.01;
    seedL[n.i] = (rnd() * 4294967295) >>> 0;
  }
  const flushDur = ph.flush;
  const born = (n) => n.y + fb[n.i];
  const gone = (n) => (n.dead === Infinity ? Infinity : n.dead + sp.deadStays);

  const group = new THREE.Group();
  const geo = new THREE.BufferGeometry(), bark = new THREE.Mesh(geo, barkMaterial());
  bark.castShadow = bark.receiveShadow = true; bark.frustumCulled = false; group.add(bark);
  const leafGeo = leafGeometry(), lm = leafMaterial();
  let leafCap = 0, leaves = null;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: oakLeaf().map, alphaTest: 0.5, side: THREE.DoubleSide });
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
  function ensure(v, ix) {
    if (v > cap) { cap = Math.ceil(v * 1.4); P = new Float32Array(cap * 3); Nn = new Float32Array(cap * 3); U = new Float32Array(cap * 2); A = new Float32Array(cap * 3); M = new Float32Array(cap); VN = new Int32Array(cap); }
    if (ix > icap) { icap = Math.ceil(ix * 1.4); I = new Uint32Array(icap); }
  }
  const tip = new Float32Array(N * 3), vis = new Uint8Array(N), cur = new Float32Array(N), rad = new Float32Array(N);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();

  // update(t, { leaves: false }) — bez budowy liści (ukryte): liczy tylko, ile ich jest, tym samym losem co z budową
  function update(t, { leaves: showLeaves = true } = {}) {
    const Y = Math.floor(t), f = t - Y;
    // widoczność, długość (wydłużanie pędu), promień, końce
    let height = 0;
    for (let i = 0; i < N; i++) {
      const n = nodes[i], b = born(n);
      vis[i] = t >= b && t < gone(n) && t < n.removed ? 1 : 0;
      if (!vis[i]) continue;
      const e = smooth((t - b) / flushDur);
      cur[i] = n.len * Math.max(0.02, e);
      if (n.cutT <= t) cur[i] = Math.min(cur[i], n.stub);   // skrócony: zostaje kikut nad pąkiem
      let r = Math.max(radiusAt(n, t), sp.r0 * (0.35 + 0.65 * e));
      if (n.order === 0 && n.p0[1] < 1) r *= 1 + 0.6 * Math.exp(-n.p0[1] / 0.25) * Math.min(1, t / 20);   // szyja korzeniowa
      rad[i] = r;
      const p0x = n.parent >= 0 ? tip[n.parent * 3] : 0, p0y = n.parent >= 0 ? tip[n.parent * 3 + 1] : 0, p0z = n.parent >= 0 ? tip[n.parent * 3 + 2] : 0;
      tip[i * 3] = p0x + n.d[0] * cur[i]; tip[i * 3 + 1] = p0y + n.d[1] * cur[i]; tip[i * 3 + 2] = p0z + n.d[2] * cur[i];
      if (tip[i * 3 + 1] > height) height = tip[i * 3 + 1];
    }
    // rozmiar bufora
    let nv = 0, ni = 0;
    const sidesOf = (r) => (r > 0.15 ? 18 : r > 0.05 ? 12 : r > 0.015 ? 8 : r > 0.006 ? 5 : 3);
    for (const a of axes) {
      if (!vis[a[0]]) continue;
      let k = 0; while (k < a.length && vis[a[k]]) k++;
      const s = sidesOf(rad[a[0]]); nv += (k + 1) * (s + 1) + 2; ni += k * s * 6 + 2 * s * 3;   // + denka (caps)
    }
    ensure(nv, ni);
    let v = 0, ix = 0, segs = 0;
    const tmpN = new THREE.Vector3(), tmpB = new THREE.Vector3(), dir = new THREE.Vector3(), prevD = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const a of axes) {
      if (!vis[a[0]]) continue;
      let k = 0; while (k < a.length && vis[a[k]]) k++;
      const n0 = nodes[a[0]], sides = sidesOf(rad[a[0]]), Uc = Math.max(1, Math.round(2 * Math.PI * rad[a[0]] / 0.25));
      // ramka: równoległe przeniesienie
      dir.set(n0.d[0], n0.d[1], n0.d[2]);
      tmpN.set(0, 1, 0); if (Math.abs(dir.y) > 0.9) tmpN.set(1, 0, 0);
      tmpB.crossVectors(dir, tmpN).normalize(); tmpN.crossVectors(tmpB, dir).normalize();
      prevD.copy(dir);
      let along = 0;
      const ring0 = v;
      for (let j = 0; j <= k; j++) {
        const last = j === k, i = a[Math.min(j, k - 1)], n = nodes[i];
        let cx, cy, cz, r;
        if (!last) { const par = n.parent; cx = par >= 0 ? tip[par * 3] : 0; cy = par >= 0 ? tip[par * 3 + 1] : 0; cz = par >= 0 ? tip[par * 3 + 2] : 0; r = rad[i]; }
        else { cx = tip[i * 3]; cy = tip[i * 3 + 1]; cz = tip[i * 3 + 2]; r = n.cutT <= t ? rad[i] : 0; }   // ucięty koniec — płaski (z denkiem), wierzchołek pędu — szpic (zamknięty bez denka)
        if (j > 0 && !last) along += cur[a[j - 1]];
        if (last) along += cur[i];
        dir.set(n.d[0], n.d[1], n.d[2]);
        q.setFromUnitVectors(prevD, dir); tmpN.applyQuaternion(q); tmpB.applyQuaternion(q); prevD.copy(dir);
        const old = smooth((r - 0.012) / 0.07), dead = n.dead <= Y ? 1 : 0, fresh = n.y === Y ? 1 - smooth((f - fb[i] - 0.1) / 0.2) : 0;
        for (let s = 0; s <= sides; s++) {
          const ang = s / sides * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
          const nx = tmpN.x * c + tmpB.x * sn, ny = tmpN.y * c + tmpB.y * sn, nz = tmpN.z * c + tmpB.z * sn;
          P[v * 3] = cx + nx * r; P[v * 3 + 1] = cy + ny * r; P[v * 3 + 2] = cz + nz * r;
          Nn[v * 3] = nx; Nn[v * 3 + 1] = ny; Nn[v * 3 + 2] = nz;
          U[v * 2] = s / sides * Uc; U[v * 2 + 1] = along / 0.5;
          A[v * 3] = old; A[v * 3 + 1] = dead; A[v * 3 + 2] = fresh; M[v] = n.regrow && t >= n.regrow ? 1 : 0; VN[v] = i;
          if (j > 0 && s < sides) { const b0 = v - sides - 1; I[ix++] = b0; I[ix++] = b0 + 1; I[ix++] = v + 1; I[ix++] = b0; I[ix++] = v + 1; I[ix++] = v; }
          v++;
        }
        segs++;
      }
      // denka: początek gałęzi bocznej (rura zaczyna się w osi macierzystej; gruba gałąź wystawała brzegiem poza jej
      // korę — od boku widać było wnętrze, doktor: seethrough) i płaski koniec po skróceniu
      const cap = (base, nd, sgn) => {
        let cx = 0, cy = 0, cz = 0;
        for (let q = 0; q < sides; q++) { cx += P[(base + q) * 3]; cy += P[(base + q) * 3 + 1]; cz += P[(base + q) * 3 + 2]; }
        P[v * 3] = cx / sides; P[v * 3 + 1] = cy / sides; P[v * 3 + 2] = cz / sides;
        Nn[v * 3] = sgn * nd.d[0]; Nn[v * 3 + 1] = sgn * nd.d[1]; Nn[v * 3 + 2] = sgn * nd.d[2];
        U[v * 2] = U[base * 2]; U[v * 2 + 1] = U[base * 2 + 1];
        A[v * 3] = A[base * 3]; A[v * 3 + 1] = A[base * 3 + 1]; A[v * 3 + 2] = A[base * 3 + 2]; M[v] = M[base]; VN[v] = VN[base];
        for (let q = 0; q < sides; q++) { I[ix++] = v; if (sgn > 0) { I[ix++] = base + q; I[ix++] = base + q + 1; } else { I[ix++] = base + q + 1; I[ix++] = base + q; } }
        v++;
      };
      if (n0.parent >= 0) cap(ring0, n0, -1);
      const nk = nodes[a[k - 1]];
      if (nk.cutT <= t) cap(ring0 + k * (sides + 1), nk, 1);   // płaski koniec po skróceniu
    }
    const set = (name, arr, size, cnt) => {
      let at = geo.getAttribute(name);
      if (!at || at.array !== arr) { at = new THREE.BufferAttribute(arr, size); geo.setAttribute(name, at); }
      at.needsUpdate = true; at.updateRanges.length = 0; at.addUpdateRange(0, cnt * size);
    };
    set('position', P, 3, v); set('normal', Nn, 3, v); set('uv', U, 2, v); set('aBark', A, 3, v); set('aMark', M, 1, v);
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
    const per = (n) => sp.leaves + (endOf(n) ? sp.rosette || 0 : 0);
    if (!showLeaves) {
      for (const w of want) {
        const sh = w < 0 ? shortIdx[-1 - w] : null, i = sh ? sh.n : w, n = nodes[i];
        const r = lcg(sh ? (seedL[i] ^ Math.imul(sh.k + 1, 2654435761)) >>> 0 : seedL[i]), lastYear = sh ? sh.y === Y - 1 : n.y === Y - 1;
        const cnt = sh ? sp.shortLeaves : per(n);
        for (let j = 0; j < cnt; j++) {   // te same losowania co niżej, bez macierzy i barw
          const rr = r(), fallAt = ph.fall[0] + rr * (ph.fall[1] - ph.fall[0]);
          if (!lastYear && f > fallAt && !(keepDry && rr < 0.7)) { r(); r(); continue; }
          if (lastYear && rr >= 0.7) { r(); r(); continue; }
          if (!sh && j >= sp.leaves) r();
          r(); r(); nl++;
        }
      }
      if (leaves) leaves.count = 0;
      return { segments: segs, leaves: nl, height, triangles: ix / 3 };
    }
    ensureLeaves(Math.max(1, want.reduce((a, i) => a + (i < 0 ? sp.shortLeaves : per(nodes[i])), 0)));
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
        const rr = r(), fallAt = ph.fall[0] + rr * (ph.fall[1] - ph.fall[0]);
        // zostają: tegoroczne przed opadnięciem; zeszłoroczne suche (młody dąb, ~70 %)
        if (!lastYear && f > fallAt && !(keepDry && rr < 0.7)) { r(); r(); continue; }
        if (lastYear && rr >= 0.7) { r(); r(); continue; }
        const az = (n.bud.az || 0) + j * sp.divergence * Math.PI / 180, s = sh ? 0.97 : j < sp.leaves ? (j + 0.6) / sp.leaves : 0.92 + 0.08 * r();
        pa.copy(ax0).applyAxisAngle(d, az);
        bl.copy(pa).multiplyScalar(0.8).addScaledVector(d, 0.45).addScaledVector(up, 0.35 + r() * 0.3).normalize();
        rt.crossVectors(bl, up); if (rt.lengthSq() < 1e-4) rt.copy(pa); rt.normalize();
        nm.crossVectors(rt, bl).normalize();
        const roll = (r() - 0.5) * 0.7; rt.applyAxisAngle(bl, roll); nm.applyAxisAngle(bl, roll);
        const Lg = sp.leaf[0] * (0.8 + 0.4 * rr) * Math.max(0.05, e);
        m4.makeBasis(rt.clone().multiplyScalar(Lg), bl.clone().multiplyScalar(Lg), nm.clone().multiplyScalar(Lg));
        m4.setPosition(px + d.x * len * s + pa.x * 0.008, py + d.y * len * s + pa.y * 0.008, pz + d.z * len * s + pa.z * 0.008);
        leaves.setMatrixAt(nl, m4);
        // barwa: młody liść jasnożółtozielony (świętojański — czerwonawy), dojrzały ciemnozielony, jesienią brązowy
        const age = lastYear ? 1 : (t - b0) / 0.12;
        const young = sh || n.spring ? [0.62, 0.78, 0.3] : [0.72, 0.38, 0.24], mature = [0.17 + rr * 0.04, 0.3 + rr * 0.05, 0.08];
        let c = young.map((x, k) => x + (mature[k] - x) * smooth(age));
        const au = lastYear ? 1 : smooth((f - ph.autumn - rr * 0.035) / 0.05);
        if (au > 0) { const brown = au > 0.6 && (f > fallAt || lastYear) ? [0.42, 0.3, 0.17] : [0.55 + rr * 0.15, 0.36, 0.1]; c = c.map((x, k) => x + (brown[k] - x) * au); }
        col.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
        ic[nl * 3] = col.r; ic[nl * 3 + 1] = col.g; ic[nl * 3 + 2] = col.b;
        nl++;
      }
    }
    leaves.count = nl; leaves.instanceMatrix.needsUpdate = true; leaves.instanceColor.needsUpdate = true;
    return { segments: segs, leaves: nl, height, triangles: ix / 3 + nl * 28 };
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
  }
  return { group, bark, get leaves() { return leaves; }, update, nodeAtVertex, frame, dispose };
}
