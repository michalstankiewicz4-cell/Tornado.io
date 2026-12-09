// Scalanie nieruchomych siatek w jedną na materiał — mniej wywołań rysowania (i mniej obiektów w przebiegu cieni).
//   mergeStatic(root) → { before, after } — liczba siatek przed i po
// Scala tylko siatki widoczne, nieprzezroczyste, z jednym materiałem, bez userData (poza doctorOk — userData służy
// do wybierania i rozpoznawania obiektów) i spoza poddrzew oznaczonych userData.moves (drzwi, okno dygestorium).
// Materiały o tych samych właściwościach i teksturach traktowane są jak jeden. Wynik leży w układzie root.
import * as THREE from '../../vendor/three/three.module.js';

const KEYS = ['type', 'side', 'transparent', 'opacity', 'roughness', 'metalness', 'envMapIntensity', 'flatShading', 'vertexColors', 'alphaTest', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits'];
const TEX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'aoMap', 'lightMap', 'displacementMap'];
function sig(m) {
  const p = KEYS.map((k) => String(m[k]));
  for (const k of ['color', 'emissive']) p.push(m[k] ? m[k].getHexString() : '-');
  for (const k of TEX) p.push(m[k] ? m[k].uuid : '-');
  if (m.normalScale) p.push(m.normalScale.x, m.normalScale.y); if (m.bumpScale != null) p.push(m.bumpScale); if (m.emissiveIntensity != null) p.push(m.emissiveIntensity);
  return p.join('|');
}

export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(); let before = 0;
  const walk = (o, vis) => {
    if (o !== root && o.userData.moves) return;
    vis = vis && o.visible;
    if (o.isMesh) before++;
    if (vis && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.geometry.attributes.position && !o.morphTargetInfluences) {
      const m = o.material, ud = Object.keys(o.userData).filter((k) => k !== 'doctorOk');
      if (!ud.length && !m.transparent && !m.aoMap && !m.lightMap && !(m.clippingPlanes && m.clippingPlanes.length) && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile ) {
        const key = `${sig(m)}#${o.castShadow}#${o.receiveShadow}#${o.renderOrder}`;
        if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(o);
      }
    }
    for (const c of o.children.slice()) walk(c, vis);
  };
  walk(root, true);
  const nm = new THREE.Matrix3(), M = new THREE.Matrix4(), v = new THREE.Vector3();
  let removed = 0, added = 0;
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    let nV = 0, nI = 0; const hasUV = list.every((o) => o.geometry.attributes.uv);
    for (const o of list) { const g = o.geometry; nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = hasUV ? new Float32Array(nV * 2) : null, idx = new Uint32Array(nI);
    let ov = 0, oi = 0;
    for (const o of list) {
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M); pos.set([v.x, v.y, v.z], (ov + i) * 3);
        if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (ov + i) * 3); }
        if (uv) { uv[(ov + i) * 2] = U.getX(i); uv[(ov + i) * 2 + 1] = U.getY(i); }
      }
      // lustrzane odbicie w macierzy (wyznacznik < 0) odwraca kolejność wierzchołków trójkątów
      const flip = M.determinant() < 0, I = g.index;
      const n = I ? I.count : P.count;
      for (let t = 0; t < n; t += 3) {
        const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2;
        idx[oi++] = ov + a; idx[oi++] = ov + (flip ? c : b); idx[oi++] = ov + (flip ? b : c);
      }
      ov += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
    const first = list[0], mesh = new THREE.Mesh(geo, first.material);
    mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow; mesh.renderOrder = first.renderOrder; mesh.name = 'merged'; mesh.userData.doctorOk = ['clash', 'zfight'];
    for (const o of list) { o.parent.remove(o); removed++; }
    root.add(mesh); added++;
  }
  return { before, after: before - removed + added };
}
