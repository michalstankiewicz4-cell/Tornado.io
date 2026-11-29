// Laboratorium materiałów budowlanych — układanie elementów i przyciąganie (snapowanie):
//   cegły: siatka murarska 65 mm w planie (cegła NF zajmuje 4 × 2 pola: 250 + spoina 10 = 260 = 4 × 65, 120 + 10 = 2 × 65),
//     warstwy co 75 mm (65 + spoina wsporna 10); kursor na wierzchu cegły — warstwa wyżej, na boku — ta sama warstwa obok,
//     na płycie — warstwa 0; cegła musi stać choć jednym polem na cegle niżej. Zaprawa: spoina wsporna pod każdą cegłą
//     (do połowy spoiny w stronę sąsiada, cofnięta 3 mm od lica tam, gdzie lico jest odkryte) i spoiny czołowe między
//     sąsiadami w warstwie (cofnięte 3 mm) — jedna bryła przeliczana po każdej zmianie;
//   deski: siatka 10 mm, leżą na tym, w co celuje kursor (płyta, cegła, inna deska), płasko albo na sztorc;
//   posadzki: na płycie, siatka modułu (element + fuga), deski i panele z przesunięciem o 1/3 długości.
// Kolizje: prostopadłościany obrysów (bez stykających się ścian). createBuilder({ group }) → { candidate, place, remove, … }
import * as THREE from '../../../vendor/three/three.module.js';
import * as BK from '../../models/building/index.js';

const { MODULE: M, COURSE, JOINT } = BK;
const key = (i, j, k) => `${i},${j},${k}`;

export function createBuilder({ group }) {
  const els = [], cells = new Map();   // pole (i, j, warstwa) → cegła
  const mortarMesh = new THREE.Mesh(new THREE.BufferGeometry(), BK.mortarMat()); mortarMesh.castShadow = mortarMesh.receiveShadow = true; mortarMesh.userData.mortar = true; group.add(mortarMesh);
  let mortarL = 0, seq = 0;
  // obrys cegły w polach: rot 0 — długość wzdłuż x
  const footprint = (fmt, rot) => { const n = BK.FORMATS[fmt].cells; return rot % 2 ? [2, n] : [n, 2]; };
  const brickBox = (e) => { const x0 = e.i * M + JOINT / 2, z0 = e.j * M + JOINT / 2, y0 = e.k * COURSE + JOINT; return new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x0 + e.nx * M - JOINT, y0 + BK.BRICK.H, z0 + e.nz * M - JOINT)); };
  const overlaps = (box, skip) => els.some((e) => e !== skip && e.box.clone().expandByScalar(-0.0008).intersectsBox(box.clone().expandByScalar(-0.0008)));
  const axisN = (n) => { const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], m = Math.max(...a); return a[0] === m ? new THREE.Vector3(Math.sign(n.x), 0, 0) : a[1] === m ? new THREE.Vector3(0, Math.sign(n.y), 0) : new THREE.Vector3(0, 0, Math.sign(n.z)); };

  /* ---------------- kandydat do postawienia ---------------- */
  // hit: { point, normal (świat), el (element albo null — płyta) }; sel: { kind, type, fmt, rot, … }
  function candidate(hit, sel) {
    if (!hit) return null;
    if (sel.kind === 'brick') return brickCand(hit, sel);
    if (sel.kind === 'board') return boardCand(hit, sel);
    if (sel.kind === 'floor') return floorCand(hit, sel);
    return null;
  }
  function brickCand(hit, sel) {
    const [nx, nz] = footprint(sel.fmt, sel.rot), n = axisN(hit.normal), P = hit.point;
    let k = 0, i0, j0;
    const center = (v, cnt) => Math.round(v / M - cnt / 2);
    if (hit.el && hit.el.kind === 'brick') {
      const e = hit.el;
      if (n.y > 0.5) { k = e.k + 1; i0 = center(P.x, nx); j0 = center(P.z, nz); }
      else if (n.y < -0.5) { k = e.k - 1; i0 = center(P.x, nx); j0 = center(P.z, nz); }
      else {
        k = e.k;
        if (n.x > 0.5) { i0 = e.i + e.nx; j0 = center(P.z, nz); } else if (n.x < -0.5) { i0 = e.i - nx; j0 = center(P.z, nz); }
        else if (n.z > 0.5) { j0 = e.j + e.nz; i0 = center(P.x, nx); } else { j0 = e.j - nz; i0 = center(P.x, nx); }
      }
    } else if (!hit.el) { i0 = center(P.x, nx); j0 = center(P.z, nz); }
    else return { ok: false, why: 'Cegły układa się na płycie fundamentowej albo na cegłach.' };
    return validate({ kind: 'brick', type: sel.type, fmt: sel.fmt, rot: sel.rot, i: i0, j: j0, k, nx, nz });
  }
  // sprawdzenie cegły w polach (i, j, k): wolne pola, podparcie, kolizje — także dla podpowiedzi wzoru wiązania
  function validate(c) {
    const { i: i0, j: j0, k, nx, nz } = c;
    c.box = brickBox(c);
    if (k < 0) return { ...c, ok: false, why: 'Pod płytą nie da się murować.' };
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) if (cells.has(key(i0 + a, j0 + b, k))) return { ...c, ok: false, why: 'Tu już leży cegła.' };
    if (k > 0) { let sup = 0; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) if (cells.has(key(i0 + a, j0 + b, k - 1))) sup++; if (!sup) return { ...c, ok: false, why: 'Cegła nie ma podparcia — pod nią musi być cegła niższej warstwy.' }; c.support = sup / (nx * nz); }
    if (overlaps(c.box)) return { ...c, ok: false, why: 'Koliduje z innym elementem.' };
    return { ...c, ok: true };
  }
  function boardCand(hit, sel) {
    const [t, w, L] = [sel.t, sel.w, sel.L], dims = sel.edge ? [L, w, t] : [L, t, w], sx = sel.rot % 2 ? dims[2] : dims[0], sz = sel.rot % 2 ? dims[0] : dims[2], sy = dims[1];
    const n = axisN(hit.normal); if (n.y < 0.5) return { kind: 'board', ok: false, why: 'Deskę kładzie się na poziomej powierzchni (wierzch płyty, cegły, deski).', box: null };
    const snap = (v) => Math.round(v / 0.01) * 0.01, cx = snap(hit.point.x), cz = snap(hit.point.z), y0 = hit.point.y;
    const box = new THREE.Box3(new THREE.Vector3(cx - sx / 2, y0, cz - sz / 2), new THREE.Vector3(cx + sx / 2, y0 + sy, cz + sz / 2));
    const c = { kind: 'board', species: sel.species, t, w, L, rot: sel.rot, edge: !!sel.edge, box, pos: new THREE.Vector3(cx, y0 + sy / 2, cz) };
    if (overlaps(box)) return { ...c, ok: false, why: 'Koliduje z innym elementem.' };
    return { ...c, ok: true };
  }
  function floorCand(hit, sel) {
    const F = BK.FLOORS[sel.type], n = axisN(hit.normal);
    if (hit.el || n.y < 0.5) return { kind: 'floor', ok: false, why: 'Posadzkę układa się na płycie.', box: null };
    const along = F.L + F.joint, across = F.W + F.joint, rx = sel.rot % 2, mx = rx ? across : along, mz = rx ? along : across;
    const stx = !rx && F.stagger ? mx / 3 : mx, stz = rx && F.stagger ? mz / 3 : mz;
    const cx = (Math.floor(hit.point.x / stx) + 0.5) * stx, cz = (Math.floor(hit.point.z / stz) + 0.5) * stz;
    const sx = rx ? F.W : F.L, sz = rx ? F.L : F.W;
    const box = new THREE.Box3(new THREE.Vector3(cx - sx / 2, 0, cz - sz / 2), new THREE.Vector3(cx + sx / 2, F.t, cz + sz / 2));
    const c = { kind: 'floor', type: sel.type, rot: sel.rot, box, pos: new THREE.Vector3(cx, 0, cz) };
    if (overlaps(box.clone().expandByScalar(Math.max(0, F.joint / 2 - 0.0002)))) return { ...c, ok: false, why: 'Koliduje z innym elementem (z fugą).' };
    return { ...c, ok: true };
  }

  /* ---------------- stawianie i usuwanie ---------------- */
  function place(c, { variant } = {}) {
    if (!c || !c.ok) return null;
    let mesh, e;
    if (c.kind === 'brick') {
      mesh = BK.brick(c.type, c.fmt, variant ?? (seq * 7 + c.i * 3 + c.j * 5 + c.k * 11) % 5);
      const C = c.box.getCenter(new THREE.Vector3()); mesh.position.copy(C); mesh.rotation.y = c.rot % 2 ? Math.PI / 2 : 0;
      e = { kind: 'brick', type: c.type, fmt: c.fmt, rot: c.rot, i: c.i, j: c.j, k: c.k, nx: c.nx, nz: c.nz, box: c.box, mass: mesh.userData.brick.mass };
      for (let a = 0; a < c.nx; a++) for (let b = 0; b < c.nz; b++) cells.set(key(c.i + a, c.j + b, c.k), e);
    } else if (c.kind === 'board') {
      mesh = BK.board(c.species, c.t, c.w, c.L);
      if (c.edge) mesh.rotation.x = Math.PI / 2;
      mesh.rotation.y = c.rot % 2 ? Math.PI / 2 : 0; mesh.rotation.order = 'YXZ'; mesh.position.copy(c.pos);
      e = { kind: 'board', species: c.species, t: c.t, w: c.w, L: c.L, rot: c.rot, edge: c.edge, box: c.box, mass: mesh.userData.board.mass, pos: c.pos.clone() };
    } else {
      mesh = BK.floorTile(c.type); mesh.position.copy(c.pos); mesh.rotation.y = c.rot % 2 ? Math.PI / 2 : 0;
      e = { kind: 'floor', type: c.type, rot: c.rot, box: c.box, mass: mesh.userData.floor.mass, pos: c.pos.clone() };
    }
    e.mesh = mesh; e.id = ++seq; mesh.traverse((o) => { o.userData.el = e; }); group.add(mesh); els.push(e);
    if (e.kind === 'brick') rebuildMortar();
    return e;
  }
  function remove(e) {
    const i = els.indexOf(e); if (i < 0) return;
    els.splice(i, 1); group.remove(e.mesh);
    if (e.kind === 'brick') { for (let a = 0; a < e.nx; a++) for (let b = 0; b < e.nz; b++) cells.delete(key(e.i + a, e.j + b, e.k)); rebuildMortar(); }
  }
  function clear() { for (const e of [...els]) { group.remove(e.mesh); } els.length = 0; cells.clear(); rebuildMortar(); }
  // spoiny: wsporna pod każdą cegłą i czołowe między sąsiadami w warstwie
  function rebuildMortar() {
    const boxes = [], R = 0.003, H = JOINT / 2;
    const has = (i, j, k) => cells.has(key(i, j, k));
    const sideNeighbor = (e, side) => {   // czy po tej stronie (−x, +x, −z, +z) jest choć jedna cegła w warstwie
      if (side === 0) { for (let b = 0; b < e.nz; b++) if (has(e.i - 1, e.j + b, e.k)) return true; return false; }
      if (side === 1) { for (let b = 0; b < e.nz; b++) if (has(e.i + e.nx, e.j + b, e.k)) return true; return false; }
      if (side === 2) { for (let a = 0; a < e.nx; a++) if (has(e.i + a, e.j - 1, e.k)) return true; return false; }
      for (let a = 0; a < e.nx; a++) if (has(e.i + a, e.j + e.nz, e.k)) return true; return false;
    };
    for (const e of els) if (e.kind === 'brick') {
      const b = e.box, ext = [0, 1, 2, 3].map((s) => (sideNeighbor(e, s) ? H : -R));
      const x0 = b.min.x - ext[0], x1 = b.max.x + ext[1], z0 = b.min.z - ext[2], z1 = b.max.z + ext[3], y0 = e.k * COURSE;
      boxes.push([(x0 + x1) / 2, y0 + JOINT / 2, (z0 + z1) / 2, x1 - x0, JOINT, z1 - z0]);
      // czołowe: w stronę +x i +z, dla każdej sąsiedniej cegły — na długości wspólnej części, cofnięte na końcach
      const done = new Set();
      for (let b2 = 0; b2 < e.nz; b2++) { const o = cells.get(key(e.i + e.nx, e.j + b2, e.k)); if (o && !done.has(o)) { done.add(o); const za = Math.max(b.min.z, o.box.min.z) + R, zb = Math.min(b.max.z, o.box.max.z) - R; if (zb > za) boxes.push([b.max.x + JOINT / 2, y0 + JOINT + BK.BRICK.H / 2, (za + zb) / 2, JOINT, BK.BRICK.H, zb - za]); } }
      for (let a2 = 0; a2 < e.nx; a2++) { const o = cells.get(key(e.i + a2, e.j + e.nz, e.k)); if (o && !done.has(o)) { done.add(o); const xa = Math.max(b.min.x, o.box.min.x) + R, xb = Math.min(b.max.x, o.box.max.x) - R; if (xb > xa) boxes.push([(xa + xb) / 2, y0 + JOINT + BK.BRICK.H / 2, b.max.z + JOINT / 2, xb - xa, BK.BRICK.H, JOINT]); } }
    }
    mortarMesh.geometry.dispose(); mortarMesh.geometry = BK.boxesGeometry(boxes);
    mortarL = boxes.reduce((s, q) => s + q[3] * q[4] * q[5], 0) * 1000;
  }
  // zestawienie materiałów
  function quantities() {
    const q = { bricks: {}, brickMass: 0, mortarL, boards: 0, boardM3: 0, boardMass: 0, floors: {}, floorM2: 0, floorMass: 0 };
    for (const e of els) {
      if (e.kind === 'brick') { q.bricks[e.type] = (q.bricks[e.type] || 0) + (e.fmt === 1 ? 1 : e.fmt); q.brickMass += e.mass; }
      else if (e.kind === 'board') { q.boards++; q.boardM3 += e.t * e.w * e.L; q.boardMass += e.mass; }
      else { const F = BK.FLOORS[e.type]; q.floors[e.type] = (q.floors[e.type] || 0) + 1; q.floorM2 += F.L * F.W; q.floorMass += e.mass; }
    }
    q.mortarKg = mortarL * BK.MORTAR.dryKgPerL; q.mortarMass = mortarL / 1000 * BK.MORTAR.rho;
    return q;
  }
  return { candidate, validate, place, remove, clear, quantities, rebuildMortar, els, cells, mortarMesh, brickBox, footprint };
}
