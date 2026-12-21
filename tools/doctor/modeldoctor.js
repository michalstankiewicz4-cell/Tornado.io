// MODEL DOCTOR — finds the repeating mistakes in procedural models. One doctor for every model of the laboratory
// (docs/tools/doctor.md): the Space doctor (tools/doctor/modeldoctor.js) as extended in Battle — gun arcs, waterline, hull
// side, game budget. Universal: the model-specific checks run only when a model's source passes their opts.
// Examine a model built UNMERGED (ShipKit: KIT.unmerged = true) so a finding names one piece and its source line.
//
// Only solid meshes count: visible, opaque standard / physical / lambert / phong / basic materials. Glows,
// sprites, particles, lines, instanced copies and decals with polygonOffset are left out where they would mislead.
//
// Checks (finding: { check, severity, parts, detail, meshes, src, extra }):
//   nan        positions that aren't numbers — broken maths                                   error
//   inverted   a closed shape built inside-out (one-sided material: the outside is culled)    error
//   facing     an open surface (hull shell, custom mesh) whose faces point inward — seen from outside it is   error
//              see-through and you look at its inside (what `inverted` cannot see: it needs a closed shape)
//   seethrough a hole or gap: rays from viewpoints all around the model whose first hit is the BACK of a one-sided  error
//              face (you look into the model — a missing cap, a gap between surfaces)
//   arc        a gun's line of fire hits its own ship inside the mount's training arc         warning (AA: info)
//   zfight     two pieces' faces in one plane, overlapping — they flicker (not when neither writes depth)  warning
//   floating   a piece that touches nothing of the rest of the model (see-through solids hold too)      warning
//   dangling   a slanted rod (a brace, a strut) held at one end only, the other, lower end hanging in the air      warning
//              (a brace coming out of the joint instead of supporting it from below)
//   waterline  a piece above the hull reaching below the waterline (y < 0)                    warning
//   poke       a fitting sticking out through the hull side below the deck edge               warning
//   budget     the merged model is over the game's per-ship budget (triangles, draw calls)    warning
//   pierce     one collider box passes right through a thin one (a chute through a wall: what slides down     warning
//              stops at the wall) — it sticks out on both sides of the plate, inside the plate's face
//   clash      in an assembly (opts.components): a piece of one model enters a closed piece of ANOTHER model    warning
//              deeper than opts.clashDepth (bolt head in a stand, part through a housing) — models must not
//              interpenetrate; touching and fits (shaft in its bore) are fine
//   hidden     a piece entirely inside another one — drawn for nothing (a see-through one hides nothing)  info
//   speck      a piece too small to ever be seen — a draw call (or triangles) for nothing     info
//   sliver     long, thin triangles that shade badly (needles)                                info
//   uvstretch  the texture on a piece's surface converges or is pulled out HERE, against the rest of the piece:     warning
//              per triangle the map from the surface (metres) to the texture (UV) — texel density against the
//              median (by area) of its UV island (one continuous textured surface, ≥ 8 triangles) ×3 denser (squeezed: it converges at a pole, a pinched centre, a hollow) or
//              ×3 sparser (stretched over a bump, degenerate UVs), or smeared one way ×4 more than the island's median
//              smear; reported when it covers ≥ 0,5 % of the surface. Only pieces with a texture read through UVs and
//              at least 1 % of the model's size; UVs covering no area (triplanar, dummy attribute) are skipped
//   uvsmear    the whole piece's texture stretched one way ×4 or more, evenly (UVs 0…1 on a long face, a thin      info
//              cylinder, a torus — not in metres); a scale per axis, not a local glitch
//
// Allow-list what is meant: userData.doctorOk = 'floating' (or an array of check ids) on the piece or any
// ancestor. Part names: every ancestor with userData.part joined by " › ", then the mesh name.
//
// API: examine(root, opts) → { findings, stats }
//   opts.tolerance   fraction of the model's size for "touching" (default 0.004)
//   opts.ground      y of the ground the model stands on (streets, lamps, buildings): nothing is seen from below it —
//                    "seethrough" skips rays that meet the ground first, "facing" counts the ground as hit, "zfight"
//                    skips faces lying on it face-down
//   opts.planeEps    distance that counts as "the same plane" for zfight (default 0.06 % of the model)
//   opts.ignoreAllow true: report allow-listed pieces too
//   opts.checks      subset of CHECKS to run (default all)
//   opts.mounts      [{ name, group, train, guns: [Object3D], arc (deg, half-width), base (train zero, rad), aa }] for "arc";
//                    a gun fires along its local +z from its origin, range = its meshes' extent (or userData.len)
//   opts.waterline   true: run "waterline"; opts.below(name) → true for pieces allowed under water (hull, screws…)
//   opts.hullSide    (z, y) → half-breadth of the hull for "poke"; opts.outboard(name) → true when allowed
//   opts.budget      { triangles, drawCalls, measured: { triangles, drawCalls } } for "budget"
//   opts.colliders   [{ at: [x,y,z], half: [hx,hy,hz], rot?: [rx,ry,rz], name? }] — the model's collider boxes in its
//                    own frame, for "pierce"; opts.pierceOk(a, b) → true for crossings that are meant
//   opts.components  [Object3D] — the separate models of an assembly (scene) for "clash"; a piece belongs to the nearest
//                    listed ancestor; opts.clashDepth (default 0.3 mm), opts.clashOk(compA, compB) → true when meant;
//                    userData.clashWith = [name suffixes] on a part — it may enter only those models (a pin in a bore)
import * as THREE from '../../vendor/three/three.module.js';

export const CHECKS = ['nan', 'inverted', 'facing', 'seethrough', 'arc', 'zfight', 'floating', 'dangling', 'waterline', 'poke', 'budget', 'pierce', 'clash', 'uvstretch', 'hidden', 'speck', 'sliver', 'uvsmear'];
export const SEVERITY = { nan: 'error', inverted: 'error', facing: 'error', seethrough: 'error', arc: 'warning', zfight: 'warning', floating: 'warning', dangling: 'warning', waterline: 'warning', poke: 'warning', budget: 'warning', pierce: 'warning', clash: 'warning', uvstretch: 'warning', hidden: 'info', speck: 'info', sliver: 'info', uvsmear: 'info' };
export const ABOUT = {
  nan: 'positions that are not numbers (broken maths)',
  inverted: 'closed shape built inside-out: its outside is culled',
  facing: 'open surface whose faces point inward: from outside you see through it',
  seethrough: 'a hole: looking at the model from outside you see the inside of a one-sided surface',
  arc: 'gun line of fire hits the own ship inside the training arc',
  zfight: 'faces of two pieces in one plane overlap and flicker',
  floating: 'piece touches nothing of the main body',
  dangling: 'slanted rod held at its upper end only: the lower end hangs in the air',
  waterline: 'piece above the hull reaches below the waterline',
  poke: 'fitting sticks out through the hull side',
  budget: 'over the per-ship budget of the game',
  pierce: 'a collider passes right through a thin one (things moving along it stop there)',
  clash: 'a piece of one model enters another model of the assembly',
  uvstretch: 'the texture converges (squeezed) or is pulled out (stretched, smeared) on part of the surface',
  uvsmear: 'the whole piece\'s texture stretched one way (UVs not in metres)',
  hidden: 'piece entirely inside another, drawn for nothing',
  speck: 'piece too small to ever be seen',
  sliver: 'needle triangles that shade badly',
};
const CLOSED = new Set(['BoxGeometry', 'SphereGeometry', 'IcosahedronGeometry', 'OctahedronGeometry', 'DodecahedronGeometry',
  'TetrahedronGeometry', 'TorusGeometry', 'TorusKnotGeometry', 'ExtrudeGeometry', 'CapsuleGeometry']);
const SOLID_MATS = ['isMeshStandardMaterial', 'isMeshPhysicalMaterial', 'isMeshLambertMaterial', 'isMeshPhongMaterial', 'isMeshBasicMaterial'];

const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
const matsOf = (o) => (Array.isArray(o.material) ? o.material : [o.material]);
// drawn without writing depth (glass drawn in two passes, see-through covers): such a piece never fights another one
// in depth — the drawing order decides what is on top
const noDepth = (o) => matsOf(o).every((x) => x && x.depthWrite === false);
// see-through: what is inside it can be seen (glass, a clear cover) — transparent and not writing depth, faint, or
// transmitting light
const clearPiece = (o) => matsOf(o).some((x) => x && (x.transmission > 0 || (x.transparent && (x.opacity < 0.95 || x.depthWrite === false))));

function visibleInTree(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
// a mesh with several materials is examined only when all of them are solid: one transparent group drops the whole mesh
// (its solid triangles too) — no model has such a mesh yet (docs/tools/doctor.md)
function isSolid(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !visibleInTree(o) || o.userData.doctorSkip) return false;   // doctorSkip: kształt z shadera (np. włosy) — geometria nic nie mówi
  return matsOf(o).every((m) => m && m.visible !== false && SOLID_MATS.some((k) => m[k]) && !(m.transparent && m.opacity < 0.95)
    && m.blending !== THREE.AdditiveBlending);
}
export function partName(o, i = 0) {
  const path = [];
  for (let p = o.parent; p; p = p.parent) if (p.userData && p.userData.part && p.name) path.unshift(p.name);
  let own = o.name;
  if (!own) {
    // no name: what it is, its size and colour — copies of one part get one name, so their findings group as ×n
    const m = matsOf(o)[0], g = o.geometry, kind = (!g || g.type === 'BufferGeometry' ? 'mesh' : g.type.replace('Geometry', '').toLowerCase());
    let size = '';
    if (g && g.attributes && g.attributes.position) {
      if (!g.boundingBox) g.computeBoundingBox();
      const s = g.boundingBox.getSize(new THREE.Vector3()).multiply(o.scale);
      size = ' ' + [s.x, s.y, s.z].map((v) => +Math.abs(v).toFixed(2)).join('×');
    }
    own = kind + size + (m && m.color ? ' #' + m.color.getHexString() : '');
  }
  return [...path, own].join(' › ');
}
function allowed(o, check) {
  for (let p = o; p; p = p.parent) {
    const ok = p.userData && p.userData.doctorOk;
    if (ok && (ok === check || ok === '*' || (Array.isArray(ok) && ok.includes(check)))) return true;
  }
  return false;
}
function closedShape(g) {
  if (g.userData && g.userData.closed) return true;
  if (!CLOSED.has(g.type)) return g.type === 'CylinderGeometry' && g.parameters && !g.parameters.openEnded && (g.parameters.thetaLength == null || g.parameters.thetaLength >= Math.PI * 2 - 1e-6);
  const p = g.parameters || {};
  if (g.type === 'SphereGeometry') return (p.phiLength == null || p.phiLength >= Math.PI * 2 - 1e-6) && (p.thetaLength == null || p.thetaLength >= Math.PI - 1e-6);
  if (g.type === 'TorusGeometry') return p.arc == null || p.arc >= Math.PI * 2 - 1e-6;
  return true;
}
// thin pieces (rails, wires, ladders) do not stop a shell and are skipped as obstacles in "arc"
function thin(m, L) {
  const p = m.g.parameters;
  if (m.g.type === 'CylinderGeometry' && p && Math.max(p.radiusTop, p.radiusBottom) < 0.0012 * L) return true;
  const s = m.box.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b); return s[1] < 0.0025 * L;
}
// a rod (cylinder much longer than thick): its long side triangles are needles by nature and harmless
function rod(g) { const p = g.parameters; return g.type === 'CylinderGeometry' && p && p.height > 30 * Math.max(p.radiusTop, p.radiusBottom); }

// world-space triangles of one mesh (relative to the examined root), and its box
function collect(o, i, toRoot) {
  const g = o.geometry, pos = g.attributes.position;
  if (!pos) return null;
  const idx = g.index ? g.index.array : null, count = idx ? idx.length : pos.count;
  const W = new Float32Array(pos.count * 3), box = new THREE.Box3(), mw = new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld);
  let nan = false;
  for (let k = 0; k < pos.count; k++) {
    v0.fromBufferAttribute(pos, k).applyMatrix4(mw);
    if (!isFinite(v0.x) || !isFinite(v0.y) || !isFinite(v0.z)) { nan = true; continue; }
    W[k * 3] = v0.x; W[k * 3 + 1] = v0.y; W[k * 3 + 2] = v0.z; box.expandByPoint(v0);
  }
  // mirrored (negative scale): three.js draws it with the winding reversed, so its triangles' facing is read reversed too
  const mirrored = mw.determinant() < 0;
  return { o, g, W, idx, tris: Math.floor(count / 3), box, nan, mirrored, name: partName(o, i), src: o.userData.src || g.userData?.src || '' };
}
function triVerts(m, t, a, b, c) {
  const i0 = m.idx ? m.idx[t * 3] : t * 3, i1 = m.idx ? m.idx[t * 3 + 1] : t * 3 + 1, i2 = m.idx ? m.idx[t * 3 + 2] : t * 3 + 2;
  a.fromArray(m.W, i0 * 3);
  if (m.mirrored) { c.fromArray(m.W, i1 * 3); b.fromArray(m.W, i2 * 3); } else { b.fromArray(m.W, i1 * 3); c.fromArray(m.W, i2 * 3); }
}
// uvstretch: the texture channel the piece's maps read (texture.channel → 'uv', 'uv1'…), −1 without a UV texture
function texChannel(o) {
  for (const mat of matsOf(o)) if (mat) for (const k of Object.keys(mat)) {
    const t = mat[k];
    if (t && t.isTexture && !t.isCubeTexture && k !== 'envMap' && t.mapping === THREE.UVMapping) return t.channel || 0;
  }
  return -1;
}
// per triangle: the map from the surface (in its own plane, metres) to UV, A = D·P⁻¹; its singular values σ1 ≥ σ2;
// density √(σ1σ2) = √(UV area / area), one-way stretch σ1 / σ2. Squeezed / stretched against the area-weighted median
// of its UV island (one continuous textured surface, at least UV_ISLAND triangles)
const UV_DENSE = 3, UV_ANISO = 4, UV_AREA = 0.005, UV_ISLAND = 8;
function uvStretch(m, L) {
  const ch = texChannel(m.o); if (ch < 0) return null;
  const uv = m.g.attributes[ch ? 'uv' + ch : 'uv']; if (!uv) return null;
  const T = m.tris, area = new Float64Array(T), rho = new Float64Array(T), ani = new Float64Array(T);
  const u = new Float32Array(6); let tot = 0, uvTot = 0;
  for (let k = 0; k < T; k++) {
    const i0 = m.idx ? m.idx[k * 3] : k * 3, i1 = m.idx ? m.idx[k * 3 + 1] : k * 3 + 1, i2 = m.idx ? m.idx[k * 3 + 2] : k * 3 + 2;
    v0.fromArray(m.W, i0 * 3); v1.fromArray(m.W, i1 * 3); v2.fromArray(m.W, i2 * 3);
    e1.subVectors(v1, v0); e2.subVectors(v2, v0); n.crossVectors(e1, e2);
    const a2 = n.length(), l1 = e1.length(); if (!(a2 > 0) || !(l1 > 0)) continue;
    // the triangle in its own plane: x along e1, y across it
    const px1 = l1, px2 = e1.dot(e2) / l1, py2 = a2 / l1;
    u[0] = uv.getX(i0); u[1] = uv.getY(i0); u[2] = uv.getX(i1); u[3] = uv.getY(i1); u[4] = uv.getX(i2); u[5] = uv.getY(i2);
    const du1 = u[2] - u[0], dv1 = u[3] - u[1], du2 = u[4] - u[0], dv2 = u[5] - u[1];
    // A = D · P⁻¹, P = [[px1, px2], [0, py2]]
    const a = du1 / px1, b = (du2 - a * px2) / py2, c = dv1 / px1, d = (dv2 - c * px2) / py2;
    const S = a * a + b * b + c * c + d * d, det = Math.abs(a * d - b * c), q = Math.sqrt(Math.max(0, S * S - 4 * det * det));
    const s1 = Math.sqrt((S + q) / 2), s2 = Math.sqrt(Math.max(0, (S - q) / 2));
    area[k] = a2 / 2; rho[k] = Math.sqrt(det); ani[k] = s2 > 1e-12 * s1 ? s1 / s2 : Infinity;
    tot += area[k]; uvTot += det * area[k];
  }
  if (!(tot > 0) || !(uvTot > 1e-12 * tot)) return null;   // the UVs cover nothing: the maps are not read through them
  // the area-weighted median of val over the triangles ks — what the surface "normally" has
  const wmed = (val, ks, all) => { const o = ks.filter((k) => area[k] > 0).sort((x, y) => val[x] - val[y]); let acc = 0; for (const k of o) { acc += area[k]; if (acc >= all / 2) return val[k]; } return 0; };
  const allK = [...area.keys()], medA = wmed(ani, allK, tot);
  // UV islands: triangles joined through shared EDGES (both ends in the same place AND with the same UV) — one
  // continuous textured surface (a sphere, a lathe, a polar disc). A box's faces or a cylinder's caps are islands of
  // their own (a corner they happen to share with the same UV does not join them): each is mapped on its own, so it
  // is compared only with itself (a texture converging or pulled out inside one surface is the glitch; a different
  // density on another face is a separate question — uvsmear)
  const eps = 1e-5 * L, key = (i) => `${Math.round(m.W[i * 3] / eps)},${Math.round(m.W[i * 3 + 1] / eps)},${Math.round(m.W[i * 3 + 2] / eps)},${Math.round(uv.getX(i) * 1e5)},${Math.round(uv.getY(i) * 1e5)}`;
  const ids = new Map(), vid = (i) => { const k = key(i); let v = ids.get(k); if (v === undefined) { v = ids.size; ids.set(k, v); } return v; };
  const up = Int32Array.from({ length: T }, (_, k) => k), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  const edges = new Map();
  for (let k = 0; k < T; k++) {
    const c = [0, 1, 2].map((j) => vid(m.idx ? m.idx[k * 3 + j] : k * 3 + j));
    for (let j = 0; j < 3; j++) {
      const a = c[j], b = c[(j + 1) % 3], e = a < b ? a * 4294967296 + b : b * 4294967296 + a, o = edges.get(e);
      if (o === undefined) edges.set(e, k); else up[root(k)] = root(o);
    }
  }
  const islands = new Map(); for (let k = 0; k < T; k++) { const r = root(k); let l = islands.get(r); if (!l) islands.set(r, (l = [])); l.push(k); }
  let sq = 0, st = 0, sm = 0, nBad = 0, maxSq = 1, maxSt = 1, maxSm = 1, worst = -1, worstV = 0;
  for (const ks of islands.values()) {
    if (ks.length < UV_ISLAND) continue;   // a face or two: mapped evenly on its own
    let isl = 0; for (const k of ks) isl += area[k];
    const med = wmed(rho, ks, isl), mA = wmed(ani, ks, isl); if (!(med > 0)) continue;
    for (const k of ks) {
      const A = area[k]; if (!(A > 0)) continue;
      const r = rho[k] / med, sA = ani[k] / Math.max(1, mA);
      let bad = 0;
      if (r > UV_DENSE) { sq += A; maxSq = Math.max(maxSq, r); bad = r; }
      else if (r < 1 / UV_DENSE) { st += A; maxSt = Math.max(maxSt, r > 0 ? 1 / r : Infinity); bad = r > 0 ? 1 / r : 1e9; }
      else if (sA > UV_ANISO) { sm += A; maxSm = Math.max(maxSm, sA); bad = sA; }
      if (bad) { nBad++; if (bad * A > worstV) { worstV = bad * A; worst = k; } }
    }
  }
  const pc = (x) => (x / tot * 100).toFixed(x / tot < 0.1 ? 1 : 0) + ' %', x = (v) => (v === Infinity ? '∞' : v.toFixed(v < 10 ? 1 : 0));
  let local = null, at = null;
  if (sq + st + sm >= UV_AREA * tot && nBad >= 3) {
    const parts = [];
    if (sq) parts.push(`squeezed on ${pc(sq)} of the surface (up to ×${x(maxSq)} denser)`);
    if (st) parts.push(`stretched on ${pc(st)} (up to ×${x(maxSt)} sparser)`);
    if (sm) parts.push(`smeared one way on ${pc(sm)} (×${x(maxSm)} more than the rest)`);
    if (worst >= 0) { const i0 = m.idx ? m.idx[worst * 3] : worst * 3; at = [m.W[i0 * 3], m.W[i0 * 3 + 1], m.W[i0 * 3 + 2]].map((v) => +v.toFixed(3)); }
    local = `texture ${parts.join(', ')} — ${nBad} of ${T} triangles` + (at ? `, worst near (${at.join(', ')})` : '');
  }
  const smear = medA > UV_ANISO ? `the whole piece's texture is stretched one way ×${x(medA)} (UVs not in metres)` : null;
  return local || smear ? { local, smear, extra: { at, squeezed: sq / tot, stretched: st / tot, smeared: sm / tot, smearAll: medA } } : null;
}
// signed volume in the geometry's own space (three.js corrects mirrored objects itself, not mirrored geometry)
function signedVolume(g) {
  const pos = g.attributes.position, idx = g.index ? g.index.array : null, count = idx ? idx.length : pos.count;
  let vol = 0;
  for (let k = 0; k < count; k += 3) {
    v0.fromBufferAttribute(pos, idx ? idx[k] : k); v1.fromBufferAttribute(pos, idx ? idx[k + 1] : k + 1); v2.fromBufferAttribute(pos, idx ? idx[k + 2] : k + 2);
    vol += v0.dot(e1.crossVectors(v1, v2)) / 6;
  }
  return vol;
}
// 2D triangles overlap (separating axes), each shrunk a little so faces sharing only an edge don't count
function overlap2D(A, B) {
  const shrink = (T) => { const cx = (T[0] + T[2] + T[4]) / 3, cy = (T[1] + T[3] + T[5]) / 3; return T.map((v, i) => (i % 2 ? cy : cx) + (v - (i % 2 ? cy : cx)) * 0.9); };
  const a = shrink(A), b = shrink(B);
  for (const T of [a, b]) for (let i = 0; i < 3; i++) {
    const x1 = T[i * 2], y1 = T[i * 2 + 1], x2 = T[((i + 1) % 3) * 2], y2 = T[((i + 1) % 3) * 2 + 1];
    const nx = y1 - y2, ny = x2 - x1;
    let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
    for (let k = 0; k < 3; k++) {
      const pa = a[k * 2] * nx + a[k * 2 + 1] * ny; aMin = Math.min(aMin, pa); aMax = Math.max(aMax, pa);
      const pb = b[k * 2] * nx + b[k * 2 + 1] * ny; bMin = Math.min(bMin, pb); bMax = Math.max(bMax, pb);
    }
    if (aMax <= bMin || bMax <= aMin) return false;
  }
  return true;
}
// the overlap of two 2D triangles (B clipped by convex A): its centroid, or null
function overlapCentroid(A, B) {
  let poly = [[B[0], B[1]], [B[2], B[3]], [B[4], B[5]]];
  const area = (T) => (T[2] - T[0]) * (T[5] - T[1]) - (T[4] - T[0]) * (T[3] - T[1]), sgn = area(A) >= 0 ? 1 : -1;
  for (let i = 0; i < 3 && poly.length; i++) {
    const x1 = A[i * 2], y1 = A[i * 2 + 1], x2 = A[((i + 1) % 3) * 2], y2 = A[((i + 1) % 3) * 2 + 1];
    const side = (p) => sgn * ((x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1));
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const P = poly[k], Q = poly[(k + 1) % poly.length], sp = side(P), sq = side(Q);
      if (sp >= 0) out.push(P);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    poly = out;
  }
  if (poly.length < 3) return null;
  let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; }
  return [cx / poly.length, cy / poly.length];
}
const inTree = (o, root) => { for (; o; o = o.parent) if (o === root) return true; return false; };

// A bounding-volume tree over a mesh's triangles in world space (instances included) for fast first hits: hit(ray, far)
// returns { t, normal (the face's normal in the geometry's own space, as THREE's raycast gives it), mat } or null.
function triTree(o) {
  const g = o.geometry, pos = g.attributes.position, idx = g.index, mats = [];
  const ranges = g.groups && g.groups.length ? g.groups.map((gr) => [gr.start, gr.start + gr.count, gr.materialIndex || 0]) : [[0, idx ? idx.count : pos.count, 0]];
  const insts = o.isInstancedMesh ? Array.from({ length: o.count }, (_, k) => { const m = new THREE.Matrix4(); o.getMatrixAt(k, m); return m.premultiply(o.matrixWorld); }) : [o.matrixWorld];
  const P = [], N = [], va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const mw of insts) for (const [s0, s1, mi] of ranges) {
    const end = Math.min(s1, idx ? idx.count : pos.count);
    for (let k = s0; k + 2 < end + 0.5 && k + 2 < (idx ? idx.count : pos.count); k += 3) {
      const ia = idx ? idx.getX(k) : k, ib = idx ? idx.getX(k + 1) : k + 1, ic = idx ? idx.getX(k + 2) : k + 2;
      va.fromBufferAttribute(pos, ia); vb.fromBufferAttribute(pos, ib); vc.fromBufferAttribute(pos, ic);
      e1.subVectors(vc, vb); e2.subVectors(va, vb); const n = e1.cross(e2); const l = n.length(); if (l > 0) n.divideScalar(l);
      N.push(n.x, n.y, n.z); mats.push(mi);
      va.applyMatrix4(mw); vb.applyMatrix4(mw); vc.applyMatrix4(mw);
      P.push(va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z);
    }
  }
  const T = mats.length, ids = new Uint32Array(T); for (let i = 0; i < T; i++) ids[i] = i;
  const cen = new Float32Array(T * 3); for (let i = 0; i < T; i++) for (let a = 0; a < 3; a++) cen[i * 3 + a] = (P[i * 9 + a] + P[i * 9 + 3 + a] + P[i * 9 + 6 + a]) / 3;
  const nodes = [];   // [minx,miny,minz,maxx,maxy,maxz,left,right,start,count]
  function build(st, cnt) {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = st; i < st + cnt; i++) { const t = ids[i] * 9; for (let v = 0; v < 9; v += 3) for (let a = 0; a < 3; a++) { const x = P[t + v + a]; if (x < mn[a]) mn[a] = x; if (x > mx[a]) mx[a] = x; } }
    const id = nodes.length; nodes.push([mn[0], mn[1], mn[2], mx[0], mx[1], mx[2], -1, -1, st, cnt]);
    if (cnt <= 6) return id;
    const ax = mx[0] - mn[0] > mx[1] - mn[1] ? (mx[0] - mn[0] > mx[2] - mn[2] ? 0 : 2) : (mx[1] - mn[1] > mx[2] - mn[2] ? 1 : 2);
    const sub = Array.from(ids.subarray(st, st + cnt)).sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]); ids.set(sub, st);
    const h = cnt >> 1, L = build(st, h), R = build(st + h, cnt - h);
    nodes[id][6] = L; nodes[id][7] = R; return id;
  }
  if (T) build(0, T);
  const box = T ? new THREE.Box3(new THREE.Vector3(nodes[0][0], nodes[0][1], nodes[0][2]), new THREE.Vector3(nodes[0][3], nodes[0][4], nodes[0][5])) : new THREE.Box3();
  const slab = (nd, ox, oy, oz, ix, iy, iz, far) => {
    let t0 = ((ix >= 0 ? nd[0] : nd[3]) - ox) * ix, t1 = ((ix >= 0 ? nd[3] : nd[0]) - ox) * ix;
    const ty0 = ((iy >= 0 ? nd[1] : nd[4]) - oy) * iy, ty1 = ((iy >= 0 ? nd[4] : nd[1]) - oy) * iy;
    if (t0 > ty1 || ty0 > t1) return false; if (ty0 > t0) t0 = ty0; if (ty1 < t1) t1 = ty1;
    const tz0 = ((iz >= 0 ? nd[2] : nd[5]) - oz) * iz, tz1 = ((iz >= 0 ? nd[5] : nd[2]) - oz) * iz;
    if (t0 > tz1 || tz0 > t1) return false; if (tz0 > t0) t0 = tz0; if (tz1 < t1) t1 = tz1;
    return t1 >= 0 && t0 <= far;
  };
  function hit(r, far) {
    if (!T) return null;
    const ox = r.origin.x, oy = r.origin.y, oz = r.origin.z, dx = r.direction.x, dy = r.direction.y, dz = r.direction.z;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let best = far, bi = -1; const stack = [0];
    while (stack.length) {
      const nd = nodes[stack.pop()];
      if (!slab(nd, ox, oy, oz, ix, iy, iz, best)) continue;
      if (nd[6] < 0) {
        for (let i = nd[8]; i < nd[8] + nd[9]; i++) {
          const t = ids[i] * 9;
          const ax = P[t], ay = P[t + 1], az = P[t + 2];
          const e1x = P[t + 3] - ax, e1y = P[t + 4] - ay, e1z = P[t + 5] - az, e2x = P[t + 6] - ax, e2y = P[t + 7] - ay, e2z = P[t + 8] - az;
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
          if (Math.abs(det) < 1e-12) continue;
          const inv = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < 0 || u + v > 1) continue;
          const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (tt >= 0 && tt < best) { best = tt; bi = ids[i]; }
        }
      } else stack.push(nd[6], nd[7]);
    }
    if (bi < 0) return null;
    return { t: best, normal: new THREE.Vector3(N[bi * 3], N[bi * 3 + 1], N[bi * 3 + 2]), mat: mats[bi] };
  }
  return { box, hit };
}

export function examine(root, opts = {}) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const run = new Set(opts.checks || CHECKS);
  const meshes = [];
  root.traverse((o) => { if (isSolid(o)) { const m = collect(o, meshes.length, toRoot); if (m && m.tris) meshes.push(m); } });
  const findings = [];
  const add = (check, list, detail, extra) => {
    if (!opts.ignoreAllow && list.length && list.every((m) => allowed(m.o, check))) return;
    findings.push({ check, severity: check === 'arc' && extra && extra.aa ? 'info' : SEVERITY[check], parts: [...new Set(list.map((m) => m.name))], detail,
      meshes: list.map((m) => m.o), src: [...new Set(list.map((m) => m.src).filter(Boolean))], extra });
  };
  const all = new THREE.Box3(); meshes.forEach((m) => all.union(m.box));
  const L = all.isEmpty() ? 1 : all.getSize(v0).length();
  const tol = (opts.tolerance || 0.004) * L;
  const t0 = performance.now(), time = {};
  const lap = (k, t) => { time[k] = Math.round(performance.now() - t); };

  if (run.has('nan')) meshes.filter((m) => m.nan).forEach((m) => add('nan', [m], 'positions that are not numbers'));
  // siatka z liczbami, które nie są liczbami, ma w W zera zamiast tych wierzchołków: pozostałe kontrole jej nie biorą
  // (zgłoszona wyżej jako błąd), żeby zniekształcone trójkąty nie dawały fałszywych wyników
  for (let i = meshes.length - 1; i >= 0; i--) if (meshes[i].nan) meshes.splice(i, 1);

  let t = performance.now();
  if (run.has('inverted')) meshes.forEach((m) => {
    if (!closedShape(m.g) || matsOf(m.o).some((x) => x.side === THREE.DoubleSide)) return;
    const vol = signedVolume(m.g);
    if (vol < 0) add('inverted', [m], m.g.type === 'ExtrudeGeometry' ? 'extrusion wound the wrong way (the outline goes clockwise, or it was mirrored)' : 'built inside-out (volume ' + vol.toExponential(1) + '; a mirrored scale or rotation baked into the geometry?)');
  });
  lap('inverted', t);

  // facing: for open one-sided surfaces, cast a ray from each sampled face along its normal and one against it;
  // a face whose front is boxed in by the model while its back looks out to open space points inward
  t = performance.now();
  if (run.has('facing')) {
    const solidAll = meshes.filter((m) => !m.nan);
    const cand = solidAll.filter((m) => !closedShape(m.g) && m.tris >= 20 && matsOf(m.o).every((x) => x.side === THREE.FrontSide));
    if (cand.length) {
      const objs = solidAll.map((m) => m.o), saved = new Map();
      objs.forEach((o) => matsOf(o).forEach((x) => { if (!saved.has(x)) saved.set(x, x.side); x.side = THREE.DoubleSide; }));
      const ray = new THREE.Raycaster(), c = new THREE.Vector3(), nn = new THREE.Vector3(), o = new THREE.Vector3();
      const nmat = new THREE.Matrix3().getNormalMatrix(root.matrixWorld);   // wierzchołki w układzie korzenia, promienie w świecie
      const gy = opts.ground, hits = (from, dir) => { ray.set(from, dir); ray.far = L * 2; return ray.intersectObjects(objs, false).length + (gy != null && dir.y < -1e-6 && from.y >= gy - 1e-4 ? 1 : 0); };   // the ground stops a ray going down
      for (const m of cand) {
        const step = Math.max(1, Math.floor(m.tris / 48));
        let inward = 0, outward = 0;
        for (let k = 0; k < m.tris; k += step) {
          triVerts(m, k, v0, v1, v2);
          nn.crossVectors(e1.subVectors(v1, v0), e2.subVectors(v2, v0)); if (nn.lengthSq() < 1e-12 * L * L) continue;
          nn.applyMatrix3(nmat).normalize(); c.copy(v0).add(v1).add(v2).divideScalar(3).applyMatrix4(root.matrixWorld);
          // rays start just off the face: 0.2 % of the model, at most 1 cm — a thin part (a kerb on a 40 m street) must not be
          // stepped over
          const off = Math.min(0.002 * L, 0.01), front = hits(o.copy(c).addScaledVector(nn, off), nn), back = hits(o.copy(c).addScaledVector(nn, -off), nn.clone().negate());
          if (front > 0 && back === 0) inward++; else if (front === 0 && back > 0) outward++;
        }
        if (inward >= 5 && inward > outward * 2) add('facing', [m], `${inward} of ${inward + outward} sampled faces point inward (reverse the triangle winding)`);
      }
      saved.forEach((side, x) => { x.side = side; });
    }
  }
  lap('facing', t);

  // seethrough: look at the model from 26 directions; a first hit on the back of a one-sided face is a hole
  t = performance.now();
  if (run.has('seethrough')) {
    const solidAll = meshes.filter((m) => !m.nan), objs = solidAll.map((m) => m.o);
    const ray = new THREE.Raycaster(), ctr = all.getCenter(new THREE.Vector3()).applyMatrix4(root.matrixWorld), dir = new THREE.Vector3(), from = new THREE.Vector3(), nw = new THREE.Vector3();
    const dirs = [];
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) dirs.push(new THREE.Vector3(x, y, z).normalize());
    const back = new Map(), front = new Map(), sides = new Map(), normalMats = new Map();
    objs.forEach((o) => matsOf(o).forEach((x) => { if (!sides.has(x)) sides.set(x, x.side); x.side = THREE.DoubleSide; }));   // so backs are hit too
    // the first hit, the same as intersectObjects(objs)[0] (both sides of every face, as the check sets them), found
    // through a bounding-volume tree of each piece's triangles in world space instead of testing every triangle
    const trees = objs.map(triTree), entry = new THREE.Vector3(), order = [];
    const firstHit = () => {
      order.length = 0;
      for (let i = 0; i < trees.length; i++) {
        const b = trees[i].box;
        if (b.containsPoint(ray.ray.origin)) { order.push([0, i]); continue; }
        if (ray.ray.intersectBox(b, entry)) { const d = entry.distanceTo(ray.ray.origin); if (d <= ray.far) order.push([d, i]); }
      }
      order.sort((p, q) => p[0] - q[0]);
      let best = null;
      for (const [d, i] of order) {
        if (best && best.distance < d) break;
        const h = trees[i].hit(ray.ray, best ? best.distance : ray.far);
        if (h) best = { distance: h.t, object: objs[i], face: { normal: h.normal, materialIndex: h.mat } };
      }
      return best;
    };
    // an orthographic grid of rays per view direction, over the model's bounding sphere
    const G = opts.seeGrid || 96, R = L / 2, uu = new THREE.Vector3(), vv = new THREE.Vector3();
    for (const d0 of dirs) {
      uu.set(0, 1, 0); if (Math.abs(d0.y) > 0.9) uu.set(1, 0, 0);
      uu.sub(vv.copy(d0).multiplyScalar(uu.dot(d0))).normalize(); vv.crossVectors(d0, uu);
      dir.copy(d0).negate();
      for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) {
      from.copy(ctr).addScaledVector(d0, L * 1.5).addScaledVector(uu, ((a + 0.5) / G * 2 - 1) * R).addScaledVector(vv, ((b + 0.5) / G * 2 - 1) * R);
      ray.set(from, dir); ray.far = L * 3;
      if (opts.ground != null) {   // a viewpoint under the ground sees nothing; a ray reaching the ground stops there
        if (from.y < opts.ground) continue;
        if (dir.y < -1e-6) ray.far = Math.min(ray.far, (from.y - opts.ground) / -dir.y);
      }
      const h = firstHit();
      if (!h || !h.face) continue;
      const mats = matsOf(h.object), mat = Array.isArray(h.object.material) ? h.object.material[h.face.materialIndex || 0] : h.object.material;
      if (!mats.length || sides.get(mat) !== THREE.FrontSide) continue;
      // the normal matrix (inverse transpose), not the matrix itself: under a non-uniform scale the matrix tilts a
      // normal off its face; for a mirrored piece this is already the drawn side (the face normal goes through the mirror too)
      let nm = normalMats.get(h.object); if (!nm) normalMats.set(h.object, nm = new THREE.Matrix3().getNormalMatrix(h.object.matrixWorld));
      nw.copy(h.face.normal).applyMatrix3(nm).normalize();
      const map = nw.dot(dir) > 0.05 ? back : front;
      map.set(h.object, (map.get(h.object) || 0) + 1);
      }
    }
    sides.forEach((side, x) => { x.side = side; });
    back.forEach((n, o) => {
      const f = front.get(o) || 0, m = meshes.find((q) => q.o === o);
      if (m && n >= 5) add('seethrough', [m], `${n} of ${n + f} outside views of this piece look at its back side: a hole or a missing cap`);
    });
  }
  lap('seethrough', t);

  // arc: train every gun mount through its arc (5° steps, guns level) and cast its line of fire
  t = performance.now();
  if (run.has('arc') && opts.mounts) {
    const solid = meshes.filter((m) => !thin(m, L) && !m.nan).map((m) => m.o);
    const ray = new THREE.Raycaster(), o = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), bb = new THREE.Box3();
    for (const mt of opts.mounts) {
      if (!mt.guns || !mt.guns.length || !mt.arc) continue;
      const own = mt.group || mt.train, tr0 = mt.train.rotation.y, el0 = mt.guns.map((g) => g.rotation.x);
      mt.guns.forEach((g) => { g.rotation.x = 0; });
      const targets = solid.filter((x) => !inTree(x, own));
      const bad = [];            // [deg, piece]
      const hitMeshes = new Map();
      for (let a = -mt.arc; a <= mt.arc + 1e-6; a += 5) {
        mt.train.rotation.y = (mt.base || 0) + a * Math.PI / 180;
        own.updateMatrixWorld(true);
        for (const g of mt.guns) {
          let len = g.userData.len;
          if (!len) { bb.makeEmpty(); g.traverse((c) => { if (c.isMesh) { c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(g.matrixWorld.clone().invert(), c.matrixWorld)); bb.union(b); } }); len = Math.max(0.5, bb.max.z); g.userData.len = len; }
          o.setFromMatrixPosition(g.matrixWorld); g.getWorldQuaternion(q); dir.set(0, 0, 1).applyQuaternion(q).normalize();
          ray.set(o, dir); ray.far = len * 1.02;
          const h = ray.intersectObjects(targets, false)[0];
          if (h) { bad.push([a, h.object]); hitMeshes.set(h.object, (hitMeshes.get(h.object) || 0) + 1); break; }
        }
      }
      mt.train.rotation.y = tr0; mt.guns.forEach((g, i) => { g.rotation.x = el0[i]; }); own.updateMatrixWorld(true);
      if (bad.length) {
        // contiguous angle ranges (relative to the mount's own bow-wise zero)
        const short = (o) => { const m = meshes.find((mm) => mm.o === o); return m ? m.name.split(' › ').slice(-2).join(' › ') + (m.src ? ' [' + m.src.split(' ← ').pop() + ']' : '') : '?'; };
        const ranges = []; let cur = null;
        for (const [a, o] of bad) {
          if (cur && a - cur.b <= 5.01) { cur.b = a; cur.hits.add(short(o)); } else ranges.push(cur = { a, b: a, hits: new Set([short(o)]) });
        }
        const hitList = [...hitMeshes.keys()].map((x) => meshes.find((m) => m.o === x)).filter(Boolean);
        const gunMesh = []; own.traverse((c) => { const m = meshes.find((mm) => mm.o === c); if (m) gunMesh.push(m); });
        add('arc', [...gunMesh.slice(0, 1), ...hitList], `${mt.name}: fire blocked (arc ±${mt.arc}°) at ` + ranges.map((r) => (r.a === r.b ? r.a + '°' : r.a + '…' + r.b + '°') + ' by ' + [...r.hits].slice(0, 2).join(', ')).join('; '),
          { aa: !!mt.aa, mount: mt.name, angles: bad.map((b) => b[0]), deg: bad[Math.floor(bad.length / 2)][0] });
      }
    }
  }
  lap('arc', t);

  // zfight: faces of different pieces in the same plane, overlapping
  t = performance.now();
  if (run.has('zfight')) {
    const eps = opts.planeEps || 0.0006 * L, buckets = new Map(), qn = 120;
    const keyOf = (nx, ny, nz, d) => Math.round(nx * qn) + ',' + Math.round(ny * qn) + ',' + Math.round(nz * qn) + ',' + Math.round(d / eps);
    meshes.forEach((m, mi) => {
      if (matsOf(m.o).some((x) => x.polygonOffset)) return;
      for (let k = 0; k < m.tris; k++) {
        triVerts(m, k, v0, v1, v2);
        n.crossVectors(e1.subVectors(v1, v0), e2.subVectors(v2, v0));
        const area2 = n.length(); if (area2 < 1e-12 * L * L) continue;
        n.divideScalar(area2);
        // a face lying on the ground and facing it (the underside of something standing there) is never seen
        if (opts.ground != null && n.y < -0.999 && Math.abs(v0.y - opts.ground) <= eps) continue;
        const d = n.dot(v0), key = keyOf(n.x, n.y, n.z, d);
        let b = buckets.get(key); if (!b) buckets.set(key, b = []);
        if (b.length < 600) b.push({ mi, t: k, nx: n.x, ny: n.y, nz: n.z });
      }
    });
    const pairs = new Map(), planes = new Map(), A = [0, 0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0, 0], ax = new THREE.Vector3(), ay = new THREE.Vector3(), nn = new THREE.Vector3();
    // an overlap inside a third closed piece cannot be seen (spoke ends inside a hub): it does not flicker
    const closedZ = meshes.filter((m) => closedShape(m.g) && !m.nan), zray = new THREE.Raycaster(), zdir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize();
    const zp = new THREE.Vector3(), zw = new THREE.Vector3();
    const buried = (pt, a, b) => {
      for (const other of closedZ) {
        if (other === a || other === b || !other.box.containsPoint(pt)) continue;
        const mats = matsOf(other.o), sides = mats.map((x) => x.side);
        mats.forEach((x) => { x.side = THREE.DoubleSide; });
        zray.set(zw.copy(pt).applyMatrix4(root.matrixWorld), zdir);
        let hits = 0, last = -1;
        for (const h of zray.intersectObject(other.o, false)) { if (h.distance - last > 1e-5) hits++; last = h.distance; }
        mats.forEach((x, i) => { x.side = sides[i]; });
        if (hits % 2 === 1) return true;
      }
      return false;
    };
    const flat = (m, k, out) => { triVerts(m, k, v0, v1, v2); [v0, v1, v2].forEach((p, i) => { out[i * 2] = p.dot(ax); out[i * 2 + 1] = p.dot(ay); }); };
    buckets.forEach((b) => {
      if (b.length < 2) return;
      for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
        const p = b[i], qq = b[j];
        if (p.mi === qq.mi) continue;
        const ma = meshes[p.mi].o.material, mb = meshes[qq.mi].o.material;
        if (ma === mb && !ma.map) continue;              // same untextured material: identical pixels, the fight is invisible
        if (noDepth(meshes[p.mi].o) && noDepth(meshes[qq.mi].o)) continue;   // neither writes depth: no depth fight, the drawing order decides
        const key = Math.min(p.mi, qq.mi) + ':' + Math.max(p.mi, qq.mi);
        if ((pairs.get(key) || 0) > 50) continue;
        nn.set(p.nx, p.ny, p.nz);
        ax.set(1, 0, 0); if (Math.abs(nn.x) > 0.9) ax.set(0, 1, 0);
        ax.sub(e1.copy(nn).multiplyScalar(ax.dot(nn))).normalize(); ay.crossVectors(nn, ax);
        flat(meshes[p.mi], p.t, A); flat(meshes[qq.mi], qq.t, B);
        if (overlap2D(A, B)) {
          const c = overlapCentroid(A, B);
          if (c) {   // back to 3D: on the plane through A's first vertex
            triVerts(meshes[p.mi], p.t, v0, v1, v2);
            const d = v0.dot(nn);
            zp.copy(nn).multiplyScalar(d).addScaledVector(ax, c[0]).addScaledVector(ay, c[1]);
            if (buried(zp, meshes[p.mi], meshes[qq.mi])) continue;
          }
          pairs.set(key, (pairs.get(key) || 0) + 1); if (!planes.has(key)) planes.set(key, [p.nx, p.ny, p.nz, meshes[p.mi].W, p, meshes[p.mi]]);
        }
      }
    });
    pairs.forEach((count, key) => {
      const [a, b] = key.split(':').map(Number);
      const [nx, ny, nz, , pp, mm] = planes.get(key); triVerts(mm, pp.t, v0, v1, v2);
      const c = v0.clone().add(v1).add(v2).divideScalar(3), f = (x) => (Math.abs(x) < 0.005 ? '0' : x.toFixed(2));
      add('zfight', [meshes[a], meshes[b]], count + (count > 50 ? '+' : '') + ` overlapping faces in one plane (normal ${f(nx)}, ${f(ny)}, ${f(nz)} near ${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)})`);
    });
  }
  lap('zfight', t);

  // floating: pieces whose boxes (grown by the tolerance) reach nothing of the main body
  t = performance.now();
  if (run.has('floating')) {
    // instanced pieces (posts, bars, steps drawn as one InstancedMesh) are not examined themselves, but they connect
    // what they touch: their instance boxes join the sweep and are never reported
    const ibox = [];
    root.traverse((o) => {
      if (!o.isInstancedMesh || !visibleInTree(o) || !o.count || o.userData.doctorSkip) return;   // doctorSkip: macierze kopii nic nie mówią
      o.geometry.computeBoundingBox(); const m = new THREE.Matrix4();
      for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); ibox.push(o.geometry.boundingBox.clone().applyMatrix4(m)); }
    });
    // see-through solids hold what touches them (a cap on a cut-away housing, a contact under a clear cover) — like
    // instances they join the sweep and are never reported. Only closed shapes that are things: not rod-like (a beam,
    // a jet: middle size under 1/8 of the longest), not additive glows, not faint volumes (opacity under 0.2)
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !visibleInTree(o) || isSolid(o) || !o.geometry || !o.geometry.attributes.position) return;
      if (!closedShape(o.geometry) || matsOf(o).some((x) => !x || x.visible === false || x.blending === THREE.AdditiveBlending || (x.transparent && x.opacity < 0.2))) return;
      o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld)), s = bb.getSize(v0).toArray().sort((a, b) => a - b);
      if (s[1] < s[2] / 8) return;
      ibox.push(bb);
    });
    const boxes = meshes.map((m) => m.box).concat(ibox), grown = boxes.map((b) => b.clone().expandByScalar(tol));
    const comp = boxes.map((_, i) => i), find = (i) => { while (comp[i] !== i) { comp[i] = comp[comp[i]]; i = comp[i]; } return i; };   // pętla ze skracaniem ścieżki — tysiące kopii o tym samym pudełku nie przepełniają stosu (z Tornado.io)
    const order = boxes.map((_, i) => i).sort((a, b) => boxes[a].min.x - boxes[b].min.x);   // sweep along x
    for (let ii = 0; ii < order.length; ii++) {
      const i = order[ii];
      for (let jj = ii + 1; jj < order.length; jj++) {
        const j = order[jj];
        if (grown[j].min.x > grown[i].max.x) break;
        if (grown[i].intersectsBox(grown[j])) comp[find(i)] = find(j);
      }
    }
    const groups = new Map();
    meshes.forEach((m, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(m); });
    // the instances of a group count towards its size (a body of many instanced posts is still the main body)
    const itris = new Map(); ibox.forEach((_, k) => { const r = find(meshes.length + k); itris.set(r, (itris.get(r) || 0) + 1); });
    for (const [r, g] of groups) g.itris = itris.get(r) || 0;
    const sorted = [...groups.values()].sort((x, y) => (y.reduce((s, m) => s + m.tris, 0) + y.itris * 12) - (x.reduce((s, m) => s + m.tris, 0) + x.itris * 12));
    // the main body: the largest group that is not declared separate (doctorOk = 'floating' on all its pieces — a second
    // device standing beside the model is not what the model is measured against)
    const separate = (g) => !opts.ignoreAllow && g.every((m) => allowed(m.o, 'floating'));
    const main = sorted.find((g) => !separate(g)) || sorted[0];
    sorted.filter((g) => g !== main).forEach((g) => {
      let gap = Infinity;
      const gb = new THREE.Box3(); g.forEach((m) => gb.union(m.box));
      main.forEach((m) => { gap = Math.min(gap, gb.distanceToPoint(m.box.clampPoint(gb.getCenter(v0), v1))); });
      add('floating', g, 'touches nothing of the main body (gap ≈ ' + (gap < 1 ? (gap * 100).toFixed(0) + ' cm' : gap.toFixed(2) + ' m') + ', ' + (gap / L * 100).toFixed(2) + ' % of the model)');
    });
  }
  lap('floating', t);

  // dangling: slanted rods (cylinders at least 8× longer than thick, 10°…80° from the vertical) — braces, struts, logs.
  // Points along the axis: one is held when another piece's surface (or the ground, opts.ground) is within the rod's
  // radius plus the tolerance, or the point lies inside another closed piece. A rod held in one unbroken stretch from one
  // end, shorter than half of it, and nowhere else is reported: a brace is meant to connect two things. Its body
  // crossing another piece (logs leaning together) is a second hold. Only a free end LOWER than the held one is reported
  // (it hangs); a free end up is a mast, a boom or an antenna. See-through pieces (glass) hold too. Instanced pieces
  // are not seen (allow-list: doctorOk = 'dangling').
  t = performance.now();
  if (run.has('dangling')) {
    const tri = new THREE.Triangle(), cp = new THREE.Vector3(), mw = new THREE.Matrix4(), pa = new THREE.Vector3(), pb = new THREE.Vector3(), pr = new THREE.Vector3();
    const dray = new THREE.Raycaster(), ddir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize(), dw = new THREE.Vector3();
    const inside = (pt, other) => {   // ray parity, the piece made two-sided for the cast
      const mats = matsOf(other.o), sides = mats.map((x) => x.side);
      mats.forEach((x) => { x.side = THREE.DoubleSide; });
      dray.set(dw.copy(pt).applyMatrix4(root.matrixWorld), ddir);
      let hits = 0, last = -1;
      for (const h of dray.intersectObject(other.o, false)) { if (h.distance - last > 1e-5) hits++; last = h.distance; }
      mats.forEach((x, i) => { x.side = sides[i]; });
      return hits % 2 === 1;
    };
    const near = (pt, reach, other) => {
      if (other.box.distanceToPoint(pt) > reach) return false;
      if (closedShape(other.g) && other.box.containsPoint(pt) && inside(pt, other)) return true;
      const r2 = reach * reach;
      for (let k = 0; k < other.tris; k++) {
        triVerts(other, k, v0, v1, v2); tri.set(v0, v1, v2); tri.closestPointToPoint(pt, cp);
        if (cp.distanceToSquared(pt) <= r2) return true;
      }
      return false;
    };
    // see-through pieces (glass, a windscreen) hold too: a frame stands on its glass
    const clear = [];
    root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && visibleInTree(o) && !isSolid(o) && o.geometry && o.geometry.attributes.position) { const c = collect(o, 0, toRoot); if (c && c.tris) clear.push(c); } });
    const N = 21;
    for (const m of meshes) {
      const p = m.g.parameters;
      if (m.nan || m.g.type !== 'CylinderGeometry' || !p) continue;
      mw.multiplyMatrices(toRoot, m.o.matrixWorld);
      // oś walca: y z parametrów, chyba że geometrię obrócono po zbudowaniu (rotateX / rotateZ w geometrii) — wtedy oś to
      // ta, wzdłuż której obrys geometrii ma długość walca (środek obrysu — środek walca)
      if (!m.g.boundingBox) m.g.computeBoundingBox();
      const gb = m.g.boundingBox, ext = [gb.max.x - gb.min.x, gb.max.y - gb.min.y, gb.max.z - gb.min.z], gc = gb.getCenter(new THREE.Vector3());
      let ax = 1; if (Math.abs(ext[1] - p.height) > 0.01 * p.height) { const k = ext.findIndex((e) => Math.abs(e - p.height) <= 0.01 * p.height); if (k >= 0) ax = k; }
      const h2 = [0, 0, 0]; h2[ax] = p.height / 2;
      pa.set(gc.x - h2[0], gc.y - h2[1], gc.z - h2[2]).applyMatrix4(mw); pb.set(gc.x + h2[0], gc.y + h2[1], gc.z + h2[2]).applyMatrix4(mw);
      const len = pa.distanceTo(pb), rad = Math.max(p.radiusTop, p.radiusBottom) * new THREE.Vector3().setFromMatrixColumn(mw, 0).length();
      if (!(len > 8 * rad) || len < 4 * tol) continue;
      const tilt = Math.acos(Math.min(1, Math.abs(pb.y - pa.y) / len)) * 180 / Math.PI;
      if (tilt < 10 || tilt > 80) continue;
      const reach = rad + tol, others = meshes.concat(clear).filter((x) => x !== m && !x.nan && x.box.distanceToPoint(pa) <= len + reach);
      const held = [];
      for (let i = 0; i < N; i++) {
        pr.lerpVectors(pa, pb, i / (N - 1));
        held.push((opts.ground != null && pr.y <= opts.ground + reach) || others.some((x) => near(pr, reach, x)));
      }
      const at = held.map((h, i) => (h ? i : -1)).filter((i) => i >= 0);
      if (!at.length) continue;                                     // held nowhere: that is "floating"
      // one unbroken run of held points from one end, shorter than half the rod, the other end free
      const end = N - 1, run1 = at[at.length - 1] - at[0] === at.length - 1;
      const oneEnd = run1 && at.length - 1 < end / 2 && (at[0] === 0 || at[at.length - 1] === end);
      if (!oneEnd) continue;
      const freeEnd = at[0] === 0 ? pb : pa, heldEnd = at[0] === 0 ? pa : pb;
      if (freeEnd.y >= heldEnd.y) continue;                         // the free end up: a mast, a boom, an antenna
      add('dangling', [m], `slanted rod (${tilt.toFixed(0)}° from vertical, ${len.toFixed(2)} m) held at one end only; the other end hangs free at ${freeEnd.x.toFixed(2)}, ${freeEnd.y.toFixed(2)}, ${freeEnd.z.toFixed(2)}`);
    }
  }
  lap('dangling', t);

  // waterline: pieces that are not part of the underwater body but reach below y = 0
  if (run.has('waterline') && opts.waterline) meshes.forEach((m) => {
    if (opts.below && opts.below(m.name)) return;
    if (m.box.min.y < -tol) add('waterline', [m], `reaches ${(-m.box.min.y).toFixed(2)} below the waterline`);
  });

  // poke: fittings outside the hull side between the waterline and the deck edge
  t = performance.now();
  if (run.has('poke') && opts.hullSide) meshes.forEach((m) => {
    if (opts.outboard && opts.outboard(m.name)) return;
    let worst = 0;
    for (let k = 0; k < m.W.length; k += 3) {
      const x = Math.abs(m.W[k]), y = m.W[k + 1], z = m.W[k + 2];
      if (y < 0.2 || (opts.deck && y > opts.deck(z) - 0.15)) continue;
      const side = opts.hullSide(z, y);
      if (side > 0 && x - side > worst) worst = x - side;
    }
    if (worst > Math.max(tol * 0.5, 0.05)) add('poke', [m], `sticks out ${(worst * 100).toFixed(0)} cm through the hull side`);
  });
  lap('poke', t);

  // budget: the model as the game would draw it
  if (run.has('budget') && opts.budget && opts.budget.measured) {
    const { triangles, drawCalls, measured } = opts.budget, over = [];
    if (measured.triangles > triangles) over.push(`${measured.triangles.toLocaleString('en')} triangles > ${triangles.toLocaleString('en')}`);
    if (measured.drawCalls > drawCalls) over.push(`${measured.drawCalls} draw calls > ${drawCalls}`);
    if (over.length) add('budget', [], `over the in-game ship budget: ${over.join(', ')} (needs a lower level of detail for the game)`);
  }

  // pierce: collider boxes (opts.colliders). A thin box (a plate: its thinnest half-size under a fifth of the next) is
  // pierced by another box when points of the other, inside the plate's face, lie clearly on both sides of it — the
  // other goes through, not just up to it (a joint, a wall standing on a floor, a beam ending in a wall)
  t = performance.now();
  if (run.has('pierce') && opts.colliders && opts.colliders.length > 1) {
    const B = opts.colliders.map((c, i) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(c.rot || [0, 0, 0])));
      const ax = [0, 1, 2].map((k) => new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).applyQuaternion(q));
      const name = c.name || `collider ${i} (${c.half.map((h) => (2 * h).toFixed(2)).join('×')} @ ${c.at.map((x) => (+x).toFixed(2)).join(', ')})`;
      return { c: new THREE.Vector3(...c.at), ax, e: c.half, name, src: c };
    });
    const span = new THREE.Box3(); B.forEach((b) => span.expandByPoint(b.c));
    const Lc = Math.max(1e-3, span.getSize(v0).length()), d = new THREE.Vector3(), p = new THREE.Vector3(), N = 9, seen = new Set();
    for (const b of B) {
      const ord = [0, 1, 2].sort((i, j) => b.e[i] - b.e[j]), [kn, ku, kv] = ord;
      if (b.e[kn] > 0.2 * b.e[ku]) continue;                                     // not a plate
      const nrm = b.ax[kn], u = b.ax[ku], v = b.ax[kv];
      for (const a of B) {
        if (a === b) continue;
        if (a.c.distanceTo(b.c) > Math.hypot(...a.e) + Math.hypot(...b.e)) continue;
        // how far the other sticks out on each side of the plate, measured inside the plate's face; where it crosses
        // the plate's mid-plane (zero crossings between neighbouring samples)
        const clear = Math.max(4 * (Math.min(...a.e) + b.e[kn]), 0.01 * Lc);
        let front = 0, back = 0;
        const S = new Float32Array(N * N * N), U = new Float32Array(N * N * N), Vv = new Float32Array(N * N * N), IN = new Uint8Array(N * N * N), at = (i, j, k) => (i * N + j) * N + k;
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
          p.copy(a.c).addScaledVector(a.ax[0], a.e[0] * (2 * i / (N - 1) - 1)).addScaledVector(a.ax[1], a.e[1] * (2 * j / (N - 1) - 1)).addScaledVector(a.ax[2], a.e[2] * (2 * k / (N - 1) - 1));
          d.copy(p).sub(b.c);
          const q = at(i, j, k), su = d.dot(u) / b.e[ku], sv = d.dot(v) / b.e[kv], sn = d.dot(nrm);
          S[q] = sn; U[q] = su; Vv[q] = sv; IN[q] = Math.abs(su) <= 0.98 && Math.abs(sv) <= 0.98 ? 1 : 0;
          if (!IN[q]) continue;
          if (sn > b.e[kn]) front = Math.max(front, sn - b.e[kn]); else if (sn < -b.e[kn]) back = Math.max(back, -sn - b.e[kn]);
        }
        if (!(front > clear && back > clear) || (opts.pierceOk && opts.pierceOk(a.src, b.src))) continue;
        // the crossing line on the plate's face: across the face — a pass-through; along an edge of the face (the outer
        // quarter) — a corner where two plates overlap (a hopper's sheets), not reported
        const cu = [], cv = [];
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
          const q = at(i, j, k);
          for (const r of [i + 1 < N ? at(i + 1, j, k) : -1, j + 1 < N ? at(i, j + 1, k) : -1, k + 1 < N ? at(i, j, k + 1) : -1]) {
            if (r < 0 || !(IN[q] && IN[r]) || S[q] * S[r] >= 0) continue;
            const f = S[q] / (S[q] - S[r]); cu.push(U[q] + (U[r] - U[q]) * f); cv.push(Vv[q] + (Vv[r] - Vv[q]) * f);
          }
        }
        if (cu.length) {
          const range = (l) => Math.max(...l) - Math.min(...l), mean = (l) => Math.abs(l.reduce((x, y) => x + y, 0) / l.length);
          const where = range(cu) < range(cv) ? mean(cu) : mean(cv);
          if (where > 0.75) continue;
        }
        const pair = [a.name, b.name].sort().join('|');
        if (seen.has(pair)) continue;
        seen.add(pair);
        const corners = (o) => { const out = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) out.push(o.c.clone().addScaledVector(o.ax[0], x * o.e[0]).addScaledVector(o.ax[1], y * o.e[1]).addScaledVector(o.ax[2], z * o.e[2]).toArray()); return out; };
        findings.push({ check: 'pierce', severity: SEVERITY.pierce, parts: [a.name, b.name], meshes: [], src: [], extra: { boxes: [corners(a), corners(b)] },   // corners in the model's frame (the page draws them)
          detail: `${a.name} passes through ${b.name} (sticks out ${(front * 100).toFixed(0)} and ${(back * 100).toFixed(0)} cm on its two sides)` });
      }
    }
  }
  lap('pierce', t);

  // clash: assembly — sampled vertices of a piece deep inside a closed piece of another model (point inside, and still
  // inside when moved by the depth along ±x, ±y, ±z: a point on a touching face or in a fit is not a clash)
  t = performance.now();
  if (run.has('clash') && opts.components && opts.components.length) {
    const comps = new Set(opts.components), depth = opts.clashDepth || 3e-4;
    const compOf = (o) => { for (let p = o; p; p = p.parent) if (comps.has(p)) return p; return null; };
    const list = meshes.filter((m) => !m.nan).map((m) => ({ m, c: compOf(m.o) })).filter((q) => q.c);
    const trees = new Map(), tree = (m) => { if (!trees.has(m)) trees.set(m, triTree(m.o)); return trees.get(m); };
    const dir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize(), r = new THREE.Ray(), q = new THREE.Vector3(), w = new THREE.Vector3();
    const insideW = (pW, m) => {   // point in world space inside the closed mesh m: odd number of crossings
      const tr = tree(m); if (!tr.box.containsPoint(pW)) return false;
      r.origin.copy(pW); r.direction.copy(dir); let n = 0;
      for (let k = 0; k < 64; k++) { const h = tr.hit(r, 1e9); if (!h) break; n++; r.origin.addScaledVector(dir, h.t + 1e-7); }
      return n % 2 === 1;
    };
    const OFF = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const deep = (pW, m, d) => insideW(pW, m) && OFF.every(([x, y, z]) => insideW(w.set(pW.x + x * d, pW.y + y * d, pW.z + z * d), m));
    const wb = (m) => m.box.clone().applyMatrix4(root.matrixWorld);
    const boxes = new Map(list.map((x) => [x.m, wb(x.m)]));
    const nameOf = (c) => c.name || (c.userData && c.userData.part) || 'model';
    // userData.clashWith = ['.j', 'crank'] on a part (or an ancestor): it may enter only models whose name ends with one
    // of these — e.g. a crank pin in the rods' bushings; a clash with any other model is still reported (Tornado.io)
    const fitsInto = (o, comp) => { const n = nameOf(comp); for (let p = o; p && p !== comp; p = p.parent) { const w = p.userData && p.userData.clashWith; if (Array.isArray(w) && w.some((x) => typeof x === 'string' && n.endsWith(x))) return true; } return false; };
    const seen = new Set();
    for (const A of list) for (const B of list) {
      if (A.c === B.c || !closedShape(B.m.g)) continue;
      if (!opts.ignoreAllow && (allowed(A.m.o, 'clash') || allowed(B.m.o, 'clash'))) continue;   // a fit declared on the piece (bolt shank in its hole)
      const ba = boxes.get(A.m), bb = boxes.get(B.m);
      if (!ba.clone().expandByScalar(-depth).intersectsBox(bb)) continue;
      if (opts.clashOk && opts.clashOk(A.c, B.c)) continue;
      if (!opts.ignoreAllow && (fitsInto(A.m.o, B.c) || fitsInto(B.m.o, A.c))) continue;   // a pin in the bore of the named model
      const key = A.m.o.id + ':' + B.m.o.id; if (seen.has(key)) continue; seen.add(key);
      const nv = A.m.W.length / 3, step = Math.max(1, Math.floor(nv / 48));
      let worst = 0; const at = new THREE.Vector3();
      for (let i = 0; i < nv; i += step) {
        q.fromArray(A.m.W, i * 3).applyMatrix4(root.matrixWorld);
        if (!bb.containsPoint(q) || !deep(q, B.m, depth)) continue;
        let d = depth; while (d < 0.2 && deep(q, B.m, d * 2)) d *= 2;
        if (d > worst) { worst = d; at.copy(q); }
      }
      if (worst) add('clash', [A.m, B.m], `${nameOf(A.c)} enters ${nameOf(B.c)} (≥ ${(worst * 1000).toFixed(worst < 0.001 ? 1 : 0)} mm near ${at.x.toFixed(3)}, ${at.y.toFixed(3)}, ${at.z.toFixed(3)})`);
    }
  }
  lap('clash', t);

  // hidden: every sampled vertex inside another closed piece
  t = performance.now();
  if (run.has('hidden')) {
    const ray = new THREE.Raycaster(), dir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize(), p = new THREE.Vector3();   // an odd direction: rays through a shared edge are rare
    // a see-through piece hides nothing: what is inside it shows through (a scale inside a thermometer's glass)
    const closed = meshes.filter((m) => closedShape(m.g) && !m.nan && !clearPiece(m.o));
    const inside = (pt, other) => {
      const mats = matsOf(other.o), sides = mats.map((x) => x.side);
      mats.forEach((x) => { x.side = THREE.DoubleSide; });
      ray.set(pt.clone().applyMatrix4(root.matrixWorld), dir);
      let hits = 0, last = -1;
      for (const h of ray.intersectObject(other.o, false)) { if (h.distance - last > 1e-5) hits++; last = h.distance; }   // a hit on a shared edge counts once
      mats.forEach((x, i) => { x.side = sides[i]; });
      return hits % 2 === 1;
    };
    meshes.forEach((m) => {
      for (const other of closed) {
        if (other === m || !other.box.containsBox(m.box)) continue;
        const nv = m.W.length / 3, step = Math.max(1, Math.floor(nv / 16));
        let every = true;
        for (let i = 0; i < nv && every; i += step) { p.fromArray(m.W, i * 3); if (!inside(p, other)) every = false; }
        if (every) { add('hidden', [m, other], 'entirely inside ' + other.name); break; }
      }
    });
  }
  lap('hidden', t);

  if (run.has('speck')) meshes.forEach((m) => { const s = m.box.getSize(v0).length(); if (s < 0.003 * L) add('speck', [m], 'size ' + (s < 1 ? (s * 100).toFixed(1) + ' cm' : s.toFixed(2)) + ' (' + (s / L * 100).toFixed(2) + ' % of the model)'); });

  if (run.has('sliver')) meshes.forEach((m) => {
    if (rod(m.g) || thin(m, L) || (closedShape(m.g) && m.tris <= 12)) return;   // a box's needles only come from it being a wire
    let bad = 0;
    for (let k = 0; k < m.tris; k++) {
      triVerts(m, k, v0, v1, v2);
      const area = n.crossVectors(e1.subVectors(v1, v0), e2.subVectors(v2, v0)).length() / 2;
      const longest = Math.max(v0.distanceToSquared(v1), v1.distanceToSquared(v2), v2.distanceToSquared(v0));
      if (area > 1e-10 * L * L && area / longest < 0.002) bad++;
    }
    if (bad > Math.max(4, m.tris * 0.05)) add('sliver', [m], bad + ' of ' + m.tris + ' triangles are needles');
  });

  t = performance.now();
  if (run.has('uvstretch') || run.has('uvsmear')) meshes.forEach((m) => {
    if (m.box.getSize(v0).length() < 0.01 * L) return;   // a piece under 1 % of the model: its texture is not seen
    const r = uvStretch(m, L); if (!r) return;
    if (r.local && run.has('uvstretch')) add('uvstretch', [m], r.local, r.extra);
    if (r.smear && run.has('uvsmear')) add('uvsmear', [m], r.smear, r.extra);
  });
  lap('uvstretch', t);

  // the same mistake repeated (one finding per copy of a part): one finding with "×n"
  const groups = new Map();
  for (const f of findings) {
    const key = f.check + '|' + f.parts.join(';') + '|' + f.src.join(';') + '|' + (['zfight', 'sliver', 'speck', 'facing', 'seethrough', 'uvstretch', 'uvsmear'].includes(f.check) ? '' : f.detail);
    const g = groups.get(key);
    if (g) { g.n++; g.meshes.push(...f.meshes); } else groups.set(key, Object.assign(f, { n: 1 }));
  }
  findings.length = 0;
  groups.forEach((f) => { if (f.n > 1) f.detail += ` (×${f.n})`; findings.push(f); });
  const order = { error: 0, warning: 1, info: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || CHECKS.indexOf(a.check) - CHECKS.indexOf(b.check));
  return { findings, stats: { meshes: meshes.length, triangles: meshes.reduce((s, m) => s + m.tris, 0), size: L, ms: Math.round(performance.now() - t0), time } };
}

// Splits meshes whose geometry is a merge of boxes (the game's mergeBoxes: 36 non-indexed vertices per box)
// into one mesh per box, flagged closed, so the doctor can name and test each box.
export function explodeBoxes(root) {
  const list = [];
  root.traverse((o) => { if (o.isMesh && o.geometry.type === 'BufferGeometry' && !o.geometry.index && o.geometry.attributes.position.count % 36 === 0 && o.geometry.attributes.position.count > 36) list.push(o); });
  for (const o of list) {
    const g = o.geometry, k = g.attributes.position.count / 36, grp = new THREE.Group();
    grp.name = o.name || 'boxes #' + matsOf(o)[0].color.getHexString(); grp.userData.part = true;
    grp.position.copy(o.position); grp.quaternion.copy(o.quaternion); grp.scale.copy(o.scale);
    for (let i = 0; i < k; i++) {
      const b = new THREE.BufferGeometry();
      for (const a of ['position', 'normal', 'uv']) {
        const at = g.attributes[a]; if (!at) continue;
        b.setAttribute(a, new THREE.BufferAttribute(at.array.slice(i * 36 * at.itemSize, (i + 1) * 36 * at.itemSize), at.itemSize));
      }
      b.userData.closed = true;
      b.computeBoundingBox();
      const c = b.boundingBox.getCenter(new THREE.Vector3());
      const m = new THREE.Mesh(b, o.material); m.name = `box ${i} @ ${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)}`;
      grp.add(m);
    }
    o.parent.add(grp); o.parent.remove(o);
  }
  return list.length;
}
