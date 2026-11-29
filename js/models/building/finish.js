// BuildKit — warstwy wykończenia na licu muru: tynk gipsowy i farba. Płaszczyzna lica (origin, U w prawo, V w górę, N na
// zewnątrz) podzielona na pola 5 mm; w każdym polu: grubość tynku t (m), relief śladów pacy rh (m), wilgoć tynku w (0…1),
// wiek tynku (s), krycie farby c (0…1), barwa farby, wilgoć farby. Bryła: siatka co 1 cm przesunięta wzdłuż N o grubość
// (krawędzie tynku są prawdziwe — warstwa ma grubość), mapy z pól: barwa (z przezroczystością tam, gdzie nic nie ma),
// szorstkość (mokre błyszczy), normalne z reliefu. Wiązanie i schnięcie — behaviors/building/curing.js.
//   createFinish({ origin, U, V, N, W, H, rects }) — rects: prostokąty podkładu w (u, v) (cegły z połową spoiny)
//   .brush(tool, u, v, du, dv, dt, opt) → { done, why, kg, l } — narzędzie w punkcie (u, v), kierunek ruchu (du, dv)
//   .tick(dtSim) — schnięcie; .refresh() — mapy i bryła po zmianach; .sample(u, v) — stan pola; .area() — m² tynku / farby
import * as THREE from '../../../vendor/three/three.module.js';
import { GYPSUM, PAINT, dryStep, workable, paintDry } from '../../behaviors/building/curing.js';

const RES = 0.005, STEP = 2;   // pole 5 mm, wierzchołki co 2 pola
const lerp = (a, b, t) => a + (b - a) * t;
const C_WET = [176, 172, 164], C_SET = [204, 200, 192], C_DRY = [240, 238, 232];   // tynk: świeży (szarawy), związany, suchy (biały)

export function createFinish({ origin, U, V, N, W, H, rects }) {
  const nu = Math.max(2, Math.ceil(W / RES)), nv = Math.max(2, Math.ceil(H / RES)), n = nu * nv;
  const F = { t: new Float32Array(n), rh: new Float32Array(n), w: new Float32Array(n), age: new Float32Array(n).fill(1e9), c: new Float32Array(n), pr: new Float32Array(n), pg: new Float32Array(n), pb: new Float32Array(n), pw: new Float32Array(n), back: new Uint8Array(n) };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = (i + 0.5) * RES, v = (j + 0.5) * RES; if (rects.some((r) => u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3])) F.back[j * nu + i] = 1; }
  // płótna map
  const mk = (cs) => { const c = document.createElement('canvas'); c.width = nu; c.height = nv; const t = new THREE.CanvasTexture(c); t.colorSpace = cs; t.flipY = false; t.anisotropy = 4; return { c, x: c.getContext('2d'), img: null, t }; };
  const col = mk(THREE.SRGBColorSpace), rough = mk(THREE.NoColorSpace), nrm = mk(THREE.NoColorSpace);
  for (const m of [col, rough, nrm]) { m.img = m.x.createImageData(nu, nv); }
  const mat = new THREE.MeshStandardMaterial({ map: col.t, roughnessMap: rough.t, normalMap: nrm.t, roughness: 1, metalness: 0, alphaTest: 0.5, normalScale: new THREE.Vector2(1, 1) });
  // siatka: (gu + 1) × (gv + 1) wierzchołków
  const gu = Math.ceil(nu / STEP), gv = Math.ceil(nv / STEP), pos = new Float32Array((gu + 1) * (gv + 1) * 3), uv = new Float32Array((gu + 1) * (gv + 1) * 2), idx = [];
  for (let j = 0; j <= gv; j++) for (let i = 0; i <= gu; i++) { const k = j * (gu + 1) + i; uv[k * 2] = Math.min(1, i * STEP / nu); uv[k * 2 + 1] = Math.min(1, j * STEP / nv); }
  for (let j = 0; j < gv; j++) for (let i = 0; i < gu; i++) { const a = j * (gu + 1) + i, b = a + 1, c = a + gu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.finish = true;
  let dirty = [0, 0, nu - 1, nv - 1], wet = false;
  const mark = (i0, j0, i1, j1) => { dirty = dirty ? [Math.min(dirty[0], i0), Math.min(dirty[1], j0), Math.max(dirty[2], i1), Math.max(dirty[3], j1)] : [i0, j0, i1, j1]; };
  const at = (i, j) => Math.min(nv - 1, Math.max(0, j)) * nu + Math.min(nu - 1, Math.max(0, i));
  const height = (k) => F.t[k] + F.rh[k] + (F.c[k] > 0.01 ? 0.00008 : 0);
  // pędzel: pola w promieniu r wokół (u, v) z wagą gaussowską
  function each(u, v, r, fn) {
    const i0 = Math.max(0, Math.floor((u - r) / RES)), i1 = Math.min(nu - 1, Math.ceil((u + r) / RES)), j0 = Math.max(0, Math.floor((v - r) / RES)), j1 = Math.min(nv - 1, Math.ceil((v + r) / RES));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const du = (i + 0.5) * RES - u, dv = (j + 0.5) * RES - v, d2 = (du * du + dv * dv) / (r * r); if (d2 > 1) continue; fn(j * nu + i, Math.exp(-d2 * 3) * (1 - d2 * d2), i, j, du, dv); }
    mark(i0, j0, i1, j1);
  }
  function brush(tool, u, v, du, dv, dt, opt = {}) {
    const res = { done: false, why: '', kg: 0, l: 0 }, A = RES * RES, seg = Math.hypot(du, dv), len = seg || 1, px = -dv / len, py = du / len;   // prostopadle do ruchu
    // ile narzędzia przeszło po polu: odcinek ruchu względem średnicy (jedno pełne przejście ≈ 1); pierwsze dotknięcie — ćwierć
    const step = (r) => (seg > 0 ? Math.min(1, seg / (2 * r)) : 0.25);
    if (tool === 'apply') {   // paca: nakłada tynk do zadanej grubości, ślady pacy w poprzek ruchu
      const target = opt.thick || 0.01, r = 0.07, f = step(r);
      each(u, v, r, (q, g, i, j) => {
        if (!F.back[q]) return;
        const add = Math.max(0, (target - F.t[q]) * Math.min(1, 3 * f * g)); if (add <= 0) return;
        F.t[q] += add; res.kg += add * 1000 * GYPSUM.kgPerM2mm * A; res.done = true;
        const s = (i + 0.5) * RES * px + (j + 0.5) * RES * py, ridge = (0.5 + 0.5 * Math.sin(s / 0.011 * Math.PI * 2 + Math.sin(s * 37) * 1.3)) * 0.0007;
        F.rh[q] = lerp(F.rh[q], ridge, Math.min(1, g * 0.8)); F.w[q] = 1; F.age[q] = 0; F.c[q] = 0;   // świeży tynk przykrywa farbę
      });
    } else if (tool === 'smooth') {   // paca do wygładzania: dopóki gips się nie związał — wyrównuje grubość i zaciera ślady
      let any = false, late = false; const f = step(0.08);
      each(u, v, 0.08, (q, g, i, j) => {
        if (F.t[q] <= 0) return;
        if (!workable(F.age[q])) { late = true; return; }
        any = true; const m = (F.t[at(i - 1, j)] + F.t[at(i + 1, j)] + F.t[at(i, j - 1)] + F.t[at(i, j + 1)]) / 4, a = Math.min(1, 3 * f * g);
        F.t[q] = lerp(F.t[q], Math.max(F.t[q] * 0.98, m), a); F.rh[q] *= 1 - a;
      });
      res.done = any; if (!any && late) res.why = 'gips już związał — wygładzi go tylko papier ścierny';
    } else if (tool === 'sand') {   // papier ścierny P120: tylko na suchym tynku
      let any = false, wetHit = false; const f = step(0.06);
      each(u, v, 0.06, (q, g) => {
        if (F.t[q] <= 0) return;
        if (F.w[q] > 0.15) { wetHit = true; return; }
        any = true; const a = Math.min(1, 2 * f * g); F.rh[q] *= 1 - a; F.t[q] = Math.max(0.0005, F.t[q] - a * 0.00003);   // zdziera ok. 0,03 mm na przejście
      });
      res.done = any; if (!any && wetHit) res.why = 'tynk jeszcze mokry — papier się zatyka';
    } else if (tool === 'paint') {   // wałek 18 cm: jedno przejście ≈ jedna warstwa (krycie ok. 55 %); nie na mokrym tynku
      const [r0, g0, b0] = opt.rgb || [240, 240, 236], f = step(0.09); let wetHit = false;
      each(u, v, 0.09, (q, g) => {
        if (!F.back[q]) return;
        if (F.t[q] > 0 && F.w[q] > GYPSUM.paintable) { wetHit = true; return; }
        const a = Math.min(1, PAINT.cover * 1.6 * f * g); if (a <= 0) return;
        const c0 = F.c[q]; F.c[q] = c0 + (1 - c0) * a; F.pr[q] = lerp(c0 > 0 ? F.pr[q] : r0, r0, a); F.pg[q] = lerp(c0 > 0 ? F.pg[q] : g0, g0, a); F.pb[q] = lerp(c0 > 0 ? F.pb[q] : b0, b0, a);
        F.pw[q] = 1; res.l += a / PAINT.cover * PAINT.lPerM2 * A; res.done = true;
      });
      if (wetHit && !res.done) res.why = 'tynk jeszcze mokry — farba nie zwiąże, poczekaj aż wyschnie';
    }
    if (res.done) wet = true;
    return res;
  }
  // schnięcie: tynk (wilgoć z grubości) i farba; zwraca true, jeśli coś się zmieniło na tyle, by przerysować
  let acc = 0;
  function tick(dt) {
    if (!wet || dt <= 0) return false;
    let still = false, changed = false;
    for (let k = 0; k < n; k++) {
      if (F.t[k] > 0) { F.age[k] += dt; if (F.w[k] > 0) { const w0 = F.w[k]; F.w[k] = dryStep(F.t[k], w0, dt); if (F.w[k] > 0) still = true; if (Math.abs(F.w[k] - w0) > 1e-6) changed = true; } }
      if (F.pw[k] > 0) { F.pw[k] = paintDry(F.pw[k], dt); still = true; changed = true; }
    }
    wet = still;
    if (changed && (acc += dt) > 0) { acc = 0; mark(0, 0, nu - 1, nv - 1); }
    return changed;
  }
  // mapy i bryła w obszarze zmian
  function refresh() {
    if (!dirty) return;
    const [i0, j0, i1, j1] = dirty; dirty = null;
    const C = col.img.data, R = rough.img.data, Nn = nrm.img.data;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(nv - 1, j1 + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(nu - 1, i1 + 1); i++) {
      const k = j * nu + i, p = k * 4, has = F.t[k] > 0.00005 || F.c[k] > 0.01;
      let r, g, b, ro;
      if (F.t[k] > 0.00005) {   // tynk: od świeżego (ciemny, błyszczący) przez związany do suchego
        const w = F.w[k], set = Math.min(1, F.age[k] / GYPSUM.set), base = w > 0.5 ? C_WET.map((x, q) => lerp(x, C_SET[q], set)) : C_SET.map((x, q) => lerp(C_DRY[q], x, w * 2));
        [r, g, b] = base; ro = lerp(0.88, 0.42, w);
      } else { r = 200; g = 190; b = 180; ro = 0.9; }
      if (F.c[k] > 0.01) { const a = F.c[k], dk = 1 - 0.15 * F.pw[k]; r = lerp(r, F.pr[k] * dk, a); g = lerp(g, F.pg[k] * dk, a); b = lerp(b, F.pb[k] * dk, a); ro = lerp(ro, lerp(0.86, 0.3, F.pw[k]), a); }
      C[p] = r; C[p + 1] = g; C[p + 2] = b; C[p + 3] = has ? 255 : 0;
      R[p] = R[p + 1] = R[p + 2] = ro * 255; R[p + 3] = 255;
      const hx = (height(at(i + 1, j)) - height(at(i - 1, j))) / (2 * RES), hy = (height(at(i, j + 1)) - height(at(i, j - 1))) / (2 * RES), l = Math.hypot(hx, hy, 1);
      Nn[p] = (-hx / l * 0.5 + 0.5) * 255; Nn[p + 1] = (-hy / l * 0.5 + 0.5) * 255; Nn[p + 2] = (1 / l * 0.5 + 0.5) * 255; Nn[p + 3] = 255;
    }
    const x0 = Math.max(0, i0 - 1), y0 = Math.max(0, j0 - 1), w = Math.min(nu - 1, i1 + 1) - x0 + 1, h = Math.min(nv - 1, j1 + 1) - y0 + 1;
    for (const m of [col, rough, nrm]) { m.x.putImageData(m.img, 0, 0, x0, y0, w, h); m.t.needsUpdate = true; }
    // bryła: wierzchołki w obszarze (grubość tynku + relief)
    const gi0 = Math.max(0, Math.floor(x0 / STEP)), gi1 = Math.min(gu, Math.ceil((x0 + w) / STEP)), gj0 = Math.max(0, Math.floor(y0 / STEP)), gj1 = Math.min(gv, Math.ceil((y0 + h) / STEP));
    for (let j = gj0; j <= gj1; j++) for (let i = gi0; i <= gi1; i++) {
      const k = j * (gu + 1) + i, ti = Math.min(nu - 1, i * STEP), tj = Math.min(nv - 1, j * STEP);
      let hh = 0; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) hh = Math.max(hh, height(at(ti + a, tj + b)));   // wierzchołek na rogu pól — najwyższe z czterech (bez przerw na krawędzi)
      const u = Math.min(W, i * STEP * RES), v = Math.min(H, j * STEP * RES), o = 0.0004 + hh;
      pos[k * 3] = origin.x + U.x * u + V.x * v + N.x * o; pos[k * 3 + 1] = origin.y + U.y * u + V.y * v + N.y * o; pos[k * 3 + 2] = origin.z + U.z * u + V.z * v + N.z * o;
    }
    geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); geo.computeBoundingBox();
  }
  // normalne siatki: wspólne dla całej płaszczyzny (szczegóły daje mapa normalnych)
  const nrmAttr = new Float32Array(pos.length); for (let k = 0; k < nrmAttr.length; k += 3) { nrmAttr[k] = N.x; nrmAttr[k + 1] = N.y; nrmAttr[k + 2] = N.z; } geo.setAttribute('normal', new THREE.BufferAttribute(nrmAttr, 3));
  // tangent przestrzeń mapy normalnych: u wzdłuż U, v wzdłuż V — siatka ma uv rosnące w tych kierunkach
  refresh();
  const sample = (u, v) => { const k = at(Math.floor(u / RES), Math.floor(v / RES)); return { t: F.t[k], rh: F.rh[k], w: F.w[k], age: F.age[k], c: F.c[k], pw: F.pw[k], back: !!F.back[k] }; };
  function area() { let p = 0, c = 0, wetN = 0; for (let k = 0; k < n; k++) { if (F.t[k] > 0.0002) { p++; if (F.w[k] > GYPSUM.paintable) wetN++; } if (F.c[k] > 0.5) c++; } return { plaster: p * RES * RES, paint: c * RES * RES, wet: wetN * RES * RES }; }
  return { mesh, brush, tick, refresh, wake: () => { wet = true; mark(0, 0, nu - 1, nv - 1); }, sample, area, fields: F, nu, nv, W, H, origin, U, V, N, get wet() { return wet; } };
}
