// Obraz metali w naczyniu (laboratorium chemiczne): kawałki litowców (odcięta kostka o nierównych ściankach — świeża
// srebrzysta, matowieje: sód biało-szaro, potas sinofioletowo, lit ciemnieje), stopiona kulka, kałuża stopionego metalu
// albo rtęci i galu (cienka kropla rozpłaszczona przez ciężar — grubość z napięcia powierzchniowego; dużo metalu
// wypełnia dno kształtem naczynia, rtęć ma wypukły menisk), żarzenie gorącego metalu (barwa ciała doskonale czarnego),
// płomień płonącego metalu (barwa jak w próbie płomieniowej), nalot tlenków po spaleniu na dnie.
// createMetalVisual(glass) → { group (dodać do glass.group), update(dt, { pieces, ash, d }) → { flame, col, at } }
// jarContents(glass, sym) — zawartość słoika z półki: kawałki pod olejem parafinowym (lit pływa po oleju), sztabka galu,
// rtęć w grubościennej butelce.
import * as THREE from '../../../vendor/three/three.module.js';
import { METALS, volOf, radOf, rhoOf as rhoOfP, ashColor } from '../../behaviors/chem/metals.js';
import { SUBST, formulaMass } from '../../behaviors/chem/substances.js';
const composition_M = (k) => formulaMass(k) / 1000;   // kg/mol

const SPHERE = new THREE.SphereGeometry(1, 28, 18);
const emptyGeo = () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3));
// kostka odcięta nożem: nierówne ścianki (przesunięcie wierzchołków z ziarna, spójne dla wspólnych punktów)
function chunkGeo(seed) {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position;
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.3) * 43758.5453; return s - Math.floor(s) - 0.5; };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1, k = 0.8 + 0.2 * (0.5 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z)));
    const j = 1 + h(x, y, z) * 0.16; p.setXYZ(i, x * j * (0.88 + 0.12 * k) + x / l * 0.02, y * j * (0.85 + 0.1 * k), z * j * (0.88 + 0.12 * k));
  }
  g.computeVertexNormals(); return g;
}
// barwa żarzenia (przybliżenie ciała doskonale czarnego, liniowe RGB) i jasność
function glow(T) { if (T < 480) return [0, 0, 0]; const k = Math.min(1, (T - 480) / 900); return [Math.min(4, 0.6 + 3 * k) * k ** 1.5 * 2, (0.08 + 0.9 * k * k) * k ** 1.5 * 2, (0.01 + 0.5 * k ** 3) * k ** 1.5 * 2]; }
// tekstura płomienia: miękka plama, jaśniejsza u dołu
let FLAME_TEX = null;
export function flameTex() {
  if (FLAME_TEX) return FLAME_TEX;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 92, 2, 32, 80, 60); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(32, 72, 28, 56, 0, 0, Math.PI * 2); g.fill();
  FLAME_TEX = new THREE.CanvasTexture(c); FLAME_TEX.colorSpace = THREE.SRGBColorSpace; return FLAME_TEX;
}
// bryła metalu wypełniającego dno: przekrój wnętrza do wysokości h, u góry menisk (dome > 0 — wypukły)
function poolGeo(glass, h, dome) {
  const pts = [new THREE.Vector2(1e-5, 0)], n = 14;
  for (let i = 0; i <= n; i++) { const y = h * i / n; pts.push(new THREE.Vector2(Math.max(1e-5, glass.rAt(Math.max(1e-4, y)) - 0.0002), y)); }
  const r = pts[pts.length - 1].x;
  for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-5, r * Math.cos(a)), h + Math.sin(a) * dome)); }
  const g = new THREE.LatheGeometry(pts, 48); g.computeVertexNormals(); return g;
}

// drzewko krystaliczne (srebro na miedzi, ołów na cynku): szkielet gałęzi z ziarna — główne pędy od powierzchni
// kawałka, boczne odgałęzienia pod 60°; odcinki odsłaniane po kolei (od nasady) według objętości osadzonego metalu
const NEEDLE = new THREE.OctahedronGeometry(1, 0).scale(0.5, 0.5, 0.5).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1));
const PLATE = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const TREE_MAX = 600;
function treeSkel(seed, kind, a) {
  let x = seed * 9301 + 49297; const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  const L = kind === 'plate' ? 0.0016 : 0.0026, W = kind === 'plate' ? 0.0016 : 0.00028, T0 = kind === 'plate' ? 0.0001 : W, segs = [];
  const V3 = (x_, y_, z_) => new THREE.Vector3(x_, y_, z_), q = new THREE.Quaternion(), up = V3(0, 1, 0);
  const grow = (pos, dir, len, depth, dist) => {
    if (segs.length >= TREE_MAX * 1.6) return;
    const c = pos.clone().addScaledVector(dir, len / 2), vol = kind === 'plate' ? len * len * T0 * 0.65 : len * W * W * 0.5 * (len / L);
    segs.push({ c, d: dir.clone(), len, vol, dist: dist + len / 2, depth });
    const end = pos.clone().addScaledVector(dir, len);
    if (depth > 3 || len < L * 0.3) return;
    const nd = dir.clone().add(V3(rnd() - 0.5, rnd() - 0.4, rnd() - 0.5).multiplyScalar(0.35)).normalize();
    grow(end, nd, len * 0.92, depth + (rnd() < 0.18 ? 1 : 0), dist + len);
    const perp = V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(dir).normalize();
    for (const sg of [1, -1]) if (rnd() < 0.75) { q.setFromAxisAngle(perp, sg * Math.PI / 3); grow(end, dir.clone().applyQuaternion(q), len * 0.55, depth + 1, dist + len); }
  };
  for (let i = 0; i < 14; i++) { const u = rnd() * 2 - 0.6, ph = rnd() * 6.283, r = Math.sqrt(Math.max(0, 1 - u * u)), d = V3(r * Math.cos(ph), u, r * Math.sin(ph)); grow(d.clone().multiplyScalar(a * 0.5), d.add(up.clone().multiplyScalar(0.3)).normalize(), L, 0, 0); }
  segs.sort((p_, q_) => p_.dist - q_.dist); let cum = 0; for (const g of segs) { cum += g.vol; g.cum = cum; }
  return segs.slice(0, TREE_MAX);
}

// zwinięta wstążka (magnez 3 × 0,2 mm) o długości len leżąca na dnie — spirala
function ribbonGeo(len, Rmax) {
  const n = Math.max(4, Math.round(len / 0.004)), pos = [], idx = [], Rr = Math.min(Rmax * 0.45, 0.012);
  for (let i = 0; i <= n; i++) { const s = i / n * len, a = s / Rr * 0.9, r = Rr * (0.6 + 0.4 * i / n), x = Math.sin(a) * r, z = Math.cos(a) * r, y = 0.0016 + 0.0004 * Math.sin(a * 3); pos.push(x, y - 0.0015, z, x, y + 0.0015, z); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function createMetalVisual(glass) {
  const group = new THREE.Group(); group.position.y = glass.y0;
  const meshes = new Map();
  const ashMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), ash = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32), ashMat); ash.visible = false; ash.userData.doctorOk = 'clash'; group.add(ash);
  const flames = [];
  const flameMat = (add = 1) => new THREE.SpriteMaterial({ map: flameTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: add });
  let t = 0;
  function make(p) {
    const D = METALS[p.sym], mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(...D.col), metalness: 1, roughness: 0.12, envMapIntensity: 1.6 });
    const o = { solid: new THREE.Mesh(chunkGeo(p.id % 97), mat), ball: new THREE.Mesh(SPHERE, mat), pool: new THREE.Mesh(emptyGeo(), mat), poolKey: '', mat, flame: null };
    for (const m of [o.solid, o.ball, o.pool]) { m.castShadow = true; m.renderOrder = 9; m.userData.doctorOk = 'clash'; m.visible = false; group.add(m); }
    meshes.set(p.id, o); return o;
  }
  function makeTree(p, o) {
    const sym = Object.keys(p.tree)[0], col = SUBST[sym + '(s)'] ? SUBST[sym + '(s)'].col : [0.7, 0.7, 0.7];
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(...col), metalness: 1, roughness: p.treeK === 'plate' ? 0.18 : 0.32, envMapIntensity: 1.8 });
    o.tree = new THREE.InstancedMesh(p.treeK === 'plate' ? PLATE : NEEDLE, mat, TREE_MAX); o.tree.count = 0; o.tree.renderOrder = 9; o.tree.userData.doctorOk = 'clash'; o.tree.castShadow = true;
    o.skel = treeSkel(p.id % 997 + 1, p.treeK, Math.cbrt(volOf({ ...p, m: p.mi || p.m }))); group.add(o.tree);
  }
  function update(dt, { pieces = [], ash: A = {}, d = 0 } = {}) {
    t += dt;
    for (const [id, o] of meshes) if (!pieces.some((p) => p.id === id)) { for (const m of [o.solid, o.ball, o.pool]) { group.remove(m); if (m !== o.ball) m.geometry.dispose(); } o.mat.dispose(); if (o.flame) { group.remove(o.flame.a, o.flame.b); } if (o.tree) { group.remove(o.tree); o.tree.material.dispose(); } if (o.rib) { group.remove(o.rib); o.rib.geometry.dispose(); } meshes.delete(id); }
    let flame = 0, at = null, col = null;
    for (const p of pieces) {
      const D = METALS[p.sym], o = meshes.get(p.id) || make(p), rad = radOf(p), V = volOf(p), liquid = p.liq > 0.5;
      // materiał: świeży metal lustrzany, nalot matowy (barwa nalotu), żar
      // nalot wypartego metalu (miedź na cynku, srebro na miedzi) — matowy, w barwie osadu
      const cc = p.coat > 0 && p.coatCol && SUBST[p.coatCol + '(s)'] ? SUBST[p.coatCol + '(s)'].col : null, k = cc ? Math.min(1, p.coat) : 0;
      const c = D.col.map((v, i) => { const t = v + ((D.tarnish ? D.tarnish[i] : v) - v) * p.ox; return cc ? t + (cc[i] - t) * k : t; });
      o.mat.color.setRGB(...c); o.mat.roughness = Math.min(0.95, 0.1 + p.ox * 0.75 + k * 0.6 + (liquid ? -0.04 : 0)); o.mat.metalness = Math.max(0.2, 1 - p.ox * 0.75 - k * 0.5);
      const gl = glow(p.T), fl = p.burn ? D.flame || [1, 0.6, 0.2] : null; o.mat.emissive.setRGB(...gl.map((v, i) => v + (fl ? fl[i] * 1.2 : 0)));
      o.solid.visible = o.ball.visible = o.pool.visible = false; o.solid.userData.T = o.ball.userData.T = o.pool.userData.T = p.T;   // dla kamery termowizyjnej
      const bottom = p.state === 'sunk' || p.state === 'dry';
      if (!liquid) {
        // kostka o objętości kawałka (bok a: a³ ≈ V)
        const a = Math.cbrt(V); o.solid.visible = !p.form; o.solid.rotation.set(0, p.rot, 0);
        if (p.form === 'ribbon') {
          const len = p.m / (rhoOfP(p) * 0.003 * 0.0002), key = len.toFixed(3);
          if (!o.rib) { o.rib = new THREE.Mesh(emptyGeo(), o.mat); o.rib.material.side = THREE.DoubleSide; o.rib.castShadow = true; o.rib.userData.doctorOk = 'clash'; group.add(o.rib); o.ribKey = ''; }
          if (key !== o.ribKey) { o.ribKey = key; o.rib.geometry.dispose(); o.rib.geometry = len > 0.002 ? ribbonGeo(len, glass.rAt(0.004)) : emptyGeo(); }
          o.rib.visible = true; o.rib.position.set(p.x * 0.3, 0, p.z * 0.3); o.rib.rotation.set(0, p.rot, 0); o.rib.userData.T = p.T;
        } else if (p.flat) { o.solid.scale.set(a * 1.6, a * 0.45, a * 1.3); o.solid.position.set(p.x, a * 0.23, p.z); }   // sztabka
        else { o.solid.scale.set(a * 1.05, a * 0.85, a); o.solid.position.set(p.x, Math.max(a * 0.42, p.y), p.z); }
      } else if (!bottom || D.alkali && p.state !== 'dry') {
        // kulka (napięcie powierzchniowe) — lekko spłaszczona na wodzie
        o.ball.visible = true; o.ball.scale.set(rad * 1.06, rad * 0.88, rad * 1.06); o.ball.position.set(p.x, p.y, p.z);
      } else {
        // kałuża: kropla spłaszczona do grubości kałuży; gdy sięga ścianek — wypełnia dno
        const hp = D.puddle, a = Math.sqrt(3 * V / (2 * Math.PI * hp));
        if (a < glass.rAt(hp * 0.5) * 0.92 && rad > hp / 2) { o.ball.visible = true; o.ball.scale.set(a, hp / 2, a); o.ball.position.set(p.x * 0.3, hp / 2, p.z * 0.3); }
        else if (rad <= hp / 2) { o.ball.visible = true; o.ball.scale.setScalar(rad); o.ball.position.set(p.x, rad, p.z); }
        else {
          let lo = 0, hi = glass.H; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (glass.volAt(m) > V) hi = m; else lo = m; }
          const hh = (lo + hi) / 2, dome = D.sym === 'Hg' ? Math.min(0.0012, glass.rAt(hh) * 0.15) : 0.0004, key = `${hh.toFixed(5)}|${dome.toFixed(5)}`;
          if (key !== o.poolKey) { o.poolKey = key; o.pool.geometry.dispose(); o.pool.geometry = poolGeo(glass, Math.max(0.0002, hh - dome * 0.6), dome); }
          o.pool.visible = true; o.pool.position.set(0, 0, 0);
        }
      }
      // drzewko krystaliczne: tyle odcinków szkieletu, ile mieści objętość osadzonego metalu (ostatni częściowo)
      const tm = p.tree ? Object.entries(p.tree).reduce((a_, [k, n]) => a_ + n * (SUBST[k + '(s)'] ? composition_M(k) : 0.1) / (k === 'Pb' ? 11340 : k === 'Ag' ? 10490 : 8960), 0) / 0.1 : 0;   // dendryty są puszyste: ok. 10 % objętości to metal
      if (tm > 0 && !liquid) {
        if (!o.tree) makeTree(p, o);
        let n = 0; const base = o.solid.position, m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3();
        for (const g of o.skel) {
          const f = g.cum <= tm ? 1 : Math.max(0, 1 - (g.cum - tm) / g.vol); if (f <= 0) break;
          qq.setFromUnitVectors(Y, g.d); const k = 0.35 + 0.65 * f;
          if (p.treeK === 'plate') sc.set(g.len * k, 0.0001, g.len * k * 0.8); else sc.set(0.00028 * k * g.len / 0.0026, g.len * k, 0.00028 * k * g.len / 0.0026);
          pos.copy(g.c).sub(g.d.clone().multiplyScalar(g.len * (1 - k) / 2)).add(base); pos.y = Math.max(0.0002, pos.y);
          m4.compose(pos, qq, sc); o.tree.setMatrixAt(n++, m4);
        }
        o.tree.count = n; o.tree.instanceMatrix.needsUpdate = true; o.tree.visible = n > 0;
      } else if (o.tree) o.tree.visible = false;
      // płomień nad płonącym metalem: barwny płaszcz i jasny rdzeń, migotanie
      if (p.burn) {
        if (!o.flame) { o.flame = { a: new THREE.Sprite(flameMat(1)), b: new THREE.Sprite(flameMat(0.8)) }; o.flame.a.renderOrder = o.flame.b.renderOrder = 16; o.flame.a.userData.doctorOk = o.flame.b.userData.doctorOk = 'clash'; group.add(o.flame.a, o.flame.b); }
        const s = Math.max(0.025, rad * 8) * (1 + 0.18 * Math.sin(t * 23 + p.id) + 0.1 * Math.sin(t * 37)), top = (o.ball.visible ? o.ball.position.y : o.solid.visible ? o.solid.position.y : 0.002) + rad;
        o.flame.a.visible = o.flame.b.visible = true; o.flame.a.userData.T = o.flame.b.userData.T = D.burnT || 1000; o.flame.a.material.color.setRGB(...(D.flame || [1, 0.6, 0.2]).map((c) => c * 4)); o.flame.a.scale.set(s * 0.55, s, 1); o.flame.a.position.set(p.x, top + s * 0.4, p.z);
        o.flame.b.material.color.setRGB(1, 0.95, 0.85); o.flame.b.scale.set(s * 0.22, s * 0.4, 1); o.flame.b.position.set(p.x, top + s * 0.15, p.z);
        flame += s; if (!at || s > flame - s) { at = new THREE.Vector3(p.x, top + s * 0.3, p.z); col = D.flame; }
      } else if (o.flame) o.flame.a.visible = o.flame.b.visible = false;
    }
    // nalot tlenków na dnie (warstewka o objętości z masy; gęstość nasypowa ok. 1 g/cm³)
    let av = 0; const ac = [0, 0, 0];
    for (const sym in A) { const D = METALS[sym], n = A[sym]; if (!D || n <= 1e-9) continue; const v = n * D.M * 1.6 / 1000, c = ashColor(sym); av += v; for (let i = 0; i < 3; i++) ac[i] += c[i] * v; }
    ash.visible = av > 2e-9;
    if (ash.visible) { const R = glass.rAt(0.002) * 0.85, hh = Math.max(0.0003, av / (Math.PI * R * R)); ash.scale.set(R, hh, R); ash.position.y = hh / 2 + 0.0002; ashMat.color.setRGB(...ac.map((v) => v / av)); }
    void d;
    return { flame, at, col };
  }
  return { group, update };
}

// zawartość słoika z półki (nie zmienia się w czasie): kawałki pod olejem parafinowym, sztabka galu, rtęć
export function jarContents(glass, sym) {
  const D = METALS[sym], vis = createMetalVisual(glass), group = vis.group;
  const pieces = [];
  if (D.store === 'oil') {
    const oilH = glass.H * 0.72, oil = new THREE.Mesh(poolGeo(glass, oilH, 0.0006), new THREE.MeshPhysicalMaterial({ color: 0xfffbe8, roughness: 0.05, transmission: 0.92, ior: 1.47, thickness: glass.def.D, attenuationColor: new THREE.Color(0.97, 0.95, 0.84), attenuationDistance: 0.5, transparent: true, depthWrite: false }));
    oil.renderOrder = 11; oil.userData.doctorOk = ['clash', 'seethrough']; group.add(oil);
    // olej parafinowy ok. 0,85 g/cm³: sód i potas toną, lit pływa (0,53 g/cm³) i wystaje ponad olej
    const n = 4, each = Math.min(4, D.stock / 6) / 1000, R = glass.rAt(0.01) * 0.55;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.4, m = each * (0.7 + 0.25 * i); const p = { id: 9000 + i + sym.length * 10, sym, m, T: 20, liq: 0, ox: 0.88, x: Math.cos(a) * R * (i ? 1 : 0.2), z: Math.sin(a) * R * (i ? 1 : 0.2), rot: a * 2.3, state: 'sunk', burn: false };
      const a3 = Math.cbrt(volOf(p)); p.y = sym === 'Li' ? oilH - a3 * 0.1 : a3 * 0.45 + (i === 3 ? a3 * 0.8 : 0); pieces.push(p); }
  } else if (D.store === 'jar' && sym !== 'Ga') {
    // granulki / kawałki leżące na dnie, lekko zmatowiałe
    const n = 7, each = 1.6 / 1000, R = glass.rAt(0.01) * 0.6;
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = R * Math.sqrt((i + 0.5) / n), m = each * (0.7 + 0.3 * ((i * 37) % 10) / 10); pieces.push({ id: 9300 + i + sym.charCodeAt(0) * 7, sym, m, T: 20, liq: 0, ox: 0.35, x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0, rot: a, state: 'sunk', burn: false }); }
  } else if (sym === 'Ga') {
    pieces.push({ id: 9100, sym, m: D.stock / 1000, T: 20, liq: 0, ox: 0.15, x: 0, z: 0, y: 0, rot: 0.5, state: 'sunk', burn: false, flat: true });
  } else {
    pieces.push({ id: 9200, sym, m: D.stock / 1000, T: 20, liq: 1, ox: 0, x: 0, z: 0, y: 0, rot: 0, state: 'sunk', burn: false });
  }
  vis.update(0, { pieces, ash: {} });
  return group;
}
