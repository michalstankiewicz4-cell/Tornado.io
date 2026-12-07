// Pascaline — wygląd (Three.js) z danych modelu (pascaline.js). Każda bryła fizyki ma swoją grupę (pozycja = środek
// masy bryły, części w układzie bryły): kolumny (koło szprychowe z obręczą, bęben z cyframi w dwóch rzędach, wieniec
// kołków, czop przeniesienia), zapadki z rolkami, dźwignie przeniesienia z zapadkami, rysik. Nieruchome: skrzynka
// z orzecha, mosiężna płyta wierzchnia z tarczami cyfr, ograniczniki, kołki oparcia, okienka i pasek odejmowania.
// buildPascalineMeshes(model) → { root, groups, box (ścianki i płyta — przezroczystość), bar (pasek), setBar(mode), hitboxes }
import * as THREE from '../../../../vendor/three/three.module.js';
import { makeMaterial, PRESETS } from '../../../render/materials/matkit.js';
import { DIM, STEP, N_COL } from './pascaline.js';

let MATS = null;
function mats() {
  if (MATS) return MATS;
  const mk = (d, res = 256) => makeMaterial(d, { res }).material;
  MATS = {
    brass: mk({ kind: 'metal', color: '#c8a24e', tile: 0.2, roughness: 0.32, metalness: 1, brushed: 0.4, wear: 0.1, dirt: 0.12 }),
    plate: mk({ kind: 'metal', color: '#b8954a', tile: 0.3, roughness: 0.38, metalness: 1, brushed: 0.6, wear: 0.15, dirt: 0.2 }),
    steel: mk(PRESETS.brushed), dark: mk({ kind: 'metal', color: '#4a4c50', tile: 0.2, roughness: 0.45, metalness: 1, brushed: 0.3, wear: 0.1, dirt: 0.2 }),
    wood: mk({ kind: 'wood', color: '#6b4428', color2: '#3a2414', tile: 0.4, roughness: 0.62, metalness: 0, planks: 1, grain: 0.85, wear: 0.15, dirt: 0.15 }),
    handle: mk({ kind: 'wood', color: '#8a5a33', color2: '#4e3018', tile: 0.1, roughness: 0.5, metalness: 0, planks: 1, grain: 0.7, wear: 0.05, dirt: 0.05 }),
  };
  return MATS;
}
// tekstury z cyframi rysowane kodem
function digitsTexture(draw, w = 1024, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// bęben: górny rząd n (dodawanie), dolny 9 − n (dopełnienie); cyfra n w kącie θ = 36°·n walca Three.js (= −90° + 36°·n na
// płaszczyźnie x, −z) — przy cyfrze d okienko z przodu pokazuje d
let drumMat = null;
function drumMaterial() {
  if (drumMat) return drumMat;
  const tex = digitsTexture((g, w, h) => {
    g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9cdb0'; g.fillRect(0, h * 0.49, w, h * 0.02);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * 0.34}px serif`;
    for (let n = 0; n < 10; n++) {
      const x = ((n / 10) % 1) * w;
      for (const dx of [0, w, -w]) {
        g.fillStyle = '#1d1a16'; g.fillText(String(n), x + dx, h * 0.27);
        g.fillStyle = '#7a1f17'; g.fillText(String(9 - n), x + dx, h * 0.74);
      }
    }
  });
  drumMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0 });
  return drumMat;
}
// tarcza wokół koła na płycie: cyfra n przy szczelinie, którą trzeba wybrać, żeby dodać n (108° + 36°·n)
let dialMat = null;
function dialMaterial() {
  if (dialMat) return dialMat;
  const tex = digitsTexture((g, w, h) => {
    g.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2;
    g.strokeStyle = 'rgba(30,20,6,0.9)'; g.lineWidth = w * 0.006; g.beginPath(); g.arc(cx, cy, w * 0.475, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#1a1206'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${w * 0.1}px serif`;
    for (let n = 0; n < 10; n++) {
      const a = (108 + 36 * n) * Math.PI / 180, r = w * 0.415;   // płaszczyzna (x, −z): kąt a; na płótnie y w dół = +z
      g.save(); g.translate(cx + r * Math.cos(a), cy - r * Math.sin(a)); g.rotate(Math.PI / 2 - a); g.fillText(String(n), 0, 0); g.restore();
    }
  }, 512, 512);
  dialMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, metalness: 0, depthWrite: false });
  return dialMat;
}

const Y = new THREE.Vector3(0, 1, 0);
function rod(a, b, r, mat, seg = 10) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), mat); m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, d.normalize()); m.castShadow = m.receiveShadow = true; return m;
}
const vcyl = (p, r, h, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(...p); m.castShadow = m.receiveShadow = true; return m; };
// płaska belka w poziomie między dwoma punktami (x, z), grubość t, szerokość w, na wysokości y
const nm = (o, n) => { o.name = n; return o; };
function bar(a, b, y, w, t, mat) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(L + w, t, w), mat); m.position.set((a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2);
  m.rotation.y = -Math.atan2(dz, dx); m.castShadow = m.receiveShadow = true; return m;
}

export function buildPascalineMeshes(model) {
  const M = mats(), D = DIM, root = new THREE.Group(), groups = {}, hitboxes = new THREE.Group();
  root.name = 'Pascaline'; hitboxes.name = 'Hitboksy'; hitboxes.visible = false;
  const byKey = Object.fromEntries(model.parts.map((p) => [p.key, p]));
  for (const p of model.parts) {
    const g = new THREE.Group(); g.name = p.key; g.position.set(...p.x); groups[p.key] = g; root.add(g);
    const L = (w) => [w[0] - p.x[0], w[1] - p.x[1], w[2] - p.x[2]];
    if (p.kind === 'column') {
      const cx = p.shapes[0].a[0], ax = [cx, 0, 0];
      g.add(nm(rod(L([cx, 0.004, 0]), L([cx, D.ys + 0.006, 0]), 0.0035, M.steel), 'wał kolumny'));
      for (let k = 0; k < 10; k++) { const s = p.shapes[k]; g.add(nm(rod(L(s.a), L(s.b), s.r, M.brass, 8), 'szprycha')); }
      for (let k = 10; k < 20; k++) { const s = p.shapes[k]; g.add(nm(rod(L(s.a), L(s.b), s.r, M.brass, 8), 'obręcz')); }
      g.add(nm(vcyl(L([cx, D.ys, 0]), D.spokeR0, 0.008, M.brass, 24), 'piasta'));
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(D.drumR, D.drumR, D.drumY1 - D.drumY0, 48, 1, false), [drumMaterial(), M.brass, M.brass]);
      drum.position.set(...L([cx, (D.drumY0 + D.drumY1) / 2, 0])); drum.castShadow = drum.receiveShadow = true; drum.name = 'bęben'; g.add(drum);
      g.add(nm(vcyl(L([cx, D.ratY0 - 0.002, 0]), D.ratR + 0.004, 0.002, M.brass, 32), 'tarcza wieńca'));
      for (let k = p.ratchet[0]; k < p.ratchet[1]; k++) { const s = p.shapes[k]; g.add(nm(rod(L([s.a[0], D.ratY0 - 0.001, s.a[2]]), L(s.b), s.r, M.steel, 8), 'kołek wieńca')); }
      if (p.carry >= 0) {
        const s = p.shapes[p.carry]; g.add(nm(rod(L(s.a), L(s.b), s.r, M.steel, 10), 'czop przeniesienia'));
        g.add(nm(bar(L([cx, 0, 0]), L(s.a), L([0, D.carryY0 - 0.0015, 0])[1], 0.006, 0.003, M.brass), 'ramię czopu'));
      }
      void ax;
    } else if (p.kind === 'detent') {
      const h = p.hinge, t = p.tip, y = D.ratY0 + 0.004;
      g.add(nm(bar(L(h), L(t), L([0, y, 0])[1], 0.005, 0.002, M.dark), 'ramię zapadki'));
      g.add(nm(vcyl(L([t[0], (D.ratY0 + D.ratY1) / 2, t[2]]), p.shapes[0].r, D.ratY1 - D.ratY0 + 0.002, M.steel, 24), 'rolka zapadki'));
      g.add(nm(vcyl(L([h[0], (D.ratY0 + D.ratY1) / 2 + 0.0005, h[2]]), 0.0025, D.ratY1 - D.ratY0 + 0.009, M.steel, 12), 'sworzeń zapadki'));
    } else if (p.kind === 'lever') {
      const y = D.ratY0 - 0.005;
      g.add(nm(bar(L(p.pivot), L(p.armA), L([0, y, 0])[1], 0.006, 0.003, M.dark), 'ramię A dźwigni'));
      g.add(nm(bar(L(p.pivot), L(p.hinge), L([0, y, 0])[1], 0.006, 0.003, M.dark), 'ramię B dźwigni'));
      // kołki dźwigni sięgają płytki (wygląd); styk liczy kapsuły z modelu
      p.shapes.forEach((s, i) => {
        const lo = Math.min(s.a[1], y), hi = Math.max(s.b[1], y), r = nm(rod(L([s.a[0], lo, s.a[2]]), L([s.b[0], hi, s.b[2]]), s.r, M.steel, 10), ['kołek ramienia A', 'koniec ramienia B', 'oparcie zapadki'][i] || 'kołek dźwigni');
        if (i === 1) r.userData.clashWith = [`pawl${p.c}`];   // koniec ramienia B to oprawa sworznia zapadki
        g.add(r);
      });
      g.add(nm(vcyl(L([p.pivot[0], (D.carryY0 + D.ratY1) / 2, p.pivot[2]]), 0.003, D.ratY1 - D.carryY0, M.steel, 12), 'oś dźwigni'));
    } else if (p.kind === 'pawl') {
      const y = D.ratY1 - 0.002;
      g.add(nm(bar(L(p.hinge), L(p.tip), L([0, y, 0])[1], 0.005, 0.002, M.dark), 'ramię zapadki przeniesienia'));
      g.add(nm(bar(L(p.hinge), L(p.tail), L([0, y - 0.0005, 0])[1], 0.004, 0.0021, M.dark), 'ogon zapadki'));
      g.add(nm(vcyl(L([p.tip[0], (D.ratY0 + D.ratY1) / 2, p.tip[2]]), p.shapes[0].r, D.ratY1 - D.ratY0 + 0.002, M.steel, 24), 'rolka zapadki przeniesienia'));
      g.add(nm(rod(L(p.shapes[1].a), L([p.shapes[1].b[0], p.shapes[1].b[1] + 0.0006, p.shapes[1].b[2]]), p.shapes[1].r, M.steel, 8), 'kołek ogona'));
      const hp = nm(vcyl(L([p.hinge[0], (D.ratY0 + D.ratY1) / 2 + 0.0007, p.hinge[2]]), 0.0018, D.ratY1 - D.ratY0 + 0.0074, M.steel, 10), 'sworzeń zapadki przeniesienia');
      hp.userData.clashWith = [`lev${p.c}`]; g.add(hp);   // sworzeń w końcu ramienia B dźwigni
    } else if (p.kind === 'stylus') {
      const s = p.shapes[0]; g.userData.doctorOk = 'floating';   // rysik trzymany ręką nad kołami
      g.add(rod(L(s.a), L(s.b), s.r, M.steel, 10));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(s.r, 0.004, 10).rotateX(Math.PI), M.steel); tip.position.set(...L([s.a[0], s.a[1] - 0.002, s.a[2]])); g.add(tip);
      g.add(rod(L([s.b[0], s.b[1] - 0.004, s.b[2]]), L([s.b[0], s.b[1] + 0.07, s.b[2]]), 0.005, M.handle, 16));   // rączka
    } else if (p.kind === 'base') {
      for (const s of p.shapes) {
        if (s.stop) {   // ogranicznik: pręt nad szprychami na słupku przy obrzeżu koła
          g.add(nm(rod(L(s.a), L(s.b), s.r, M.brass, 10), 'ogranicznik'));
          g.add(nm(rod(L([s.b[0], D.topY + D.topT, s.b[2]]), L([s.b[0], s.b[1] + s.r, s.b[2]]), 0.002, M.brass, 10), 'słupek ogranicznika'));
        } else g.add(nm(rod(L([s.a[0], 0, s.a[2]]), L([s.b[0], s.b[1] + 0.0013, s.b[2]]), s.r, M.steel, 10), s.limit ? 'ogranicznik skoku dźwigni' : 'oparcie dźwigni'));   // kołki od dna
      }
    }
    for (const s of p.shapes || []) {   // hitboksy: kapsuły
      const h = new THREE.Mesh(new THREE.CapsuleGeometry(s.r, Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]), 2, 8), new THREE.MeshBasicMaterial({ color: p.kind === 'stylus' ? 0x3ad06a : 0xf2c14e, wireframe: true }));
      const A = new THREE.Vector3(...L(s.a)), B = new THREE.Vector3(...L(s.b)), d = B.clone().sub(A);
      h.position.copy(A).add(B).multiplyScalar(0.5); if (d.lengthSq() > 1e-12) h.quaternion.setFromUnitVectors(Y, d.normalize());
      h.userData.part = p.key; hitboxes.add(h); h.userData.local = { p: h.position.clone(), q: h.quaternion.clone() };
    }
  }
  // skrzynka: dno, ścianki z orzecha, płyta wierzchnia z otworami na wały; okienka z przodu na bębny
  const box = new THREE.Group(); box.name = 'skrzynka'; root.add(box);
  const Xc = model.info.Xc, W = D.boxW, Dp = D.boxD, T = D.wallT, x0 = (Xc[0] + Xc[N_COL - 1]) / 2;
  const wood = M.wood.clone(), plateM = M.plate.clone();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.006, Dp), wood); floor.position.set(x0, -0.003, 0); floor.receiveShadow = true; root.add(floor);
  // płyta wierzchnia z otworami (kształt z dziurami na wały i szczelinami pod koła — koła wystają nad płytę)
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, -Dp / 2); sh.lineTo(W / 2, -Dp / 2); sh.lineTo(W / 2, Dp / 2); sh.lineTo(-W / 2, Dp / 2); sh.lineTo(-W / 2, -Dp / 2);
  for (const cx of Xc) { const hole = new THREE.Path(); hole.absarc(cx - x0, 0, 0.005, 0, Math.PI * 2, true); sh.holes.push(hole); }
  const topG = new THREE.ExtrudeGeometry(sh, { depth: D.topT, bevelEnabled: false }).rotateX(Math.PI / 2);
  const top = new THREE.Mesh(topG, plateM); top.position.set(x0, D.topY + D.topT, 0); top.castShadow = top.receiveShadow = true; top.name = 'płyta wierzchnia'; box.add(top);
  // tarcze cyfr na płycie
  for (const cx of Xc) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.096, 0.096).rotateX(-Math.PI / 2), dialMaterial()); d.position.set(cx, D.topY + D.topT + 0.0004, 0); d.name = 'tarcza cyfr'; root.add(d); }
  // ścianki; przednia z okienkami (prostokątne otwory na wprost bębnów)
  const wallShape = (w, h, holes) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0); for (const [hx, hy, hw, hh] of holes) { const p = new THREE.Path(); p.moveTo(hx - hw / 2, hy - hh / 2); p.lineTo(hx - hw / 2, hy + hh / 2); p.lineTo(hx + hw / 2, hy + hh / 2); p.lineTo(hx + hw / 2, hy - hh / 2); p.lineTo(hx - hw / 2, hy - hh / 2); s.holes.push(p); } return s; };
  const H = D.topY, winY = (D.drumY0 + D.drumY1) / 2;
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape(W, H, Xc.map((cx) => [cx - x0, winY, 0.014, 0.020])), { depth: T, bevelEnabled: false }), wood);
  front.position.set(x0, 0, Dp / 2 - T); box.add(front);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), wood); back.position.set(x0, H / 2, -Dp / 2 + T / 2); box.add(back);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(T, H, Dp - 2 * T), wood); w.position.set(x0 + s * (W / 2 - T / 2), H / 2, 0); box.add(w); }
  box.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  // okienka: bęben widać przez otwór w przedniej ściance; pasek odejmowania przesuwa się w pionie i zasłania jeden rząd
  const barG = new THREE.Group(); barG.name = 'pasek'; root.add(barG);
  const stripW = W - 2 * T - 0.004, rowH = 0.009;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(stripW, rowH + 0.002, 0.0015), M.brass); strip.castShadow = true; barG.add(strip);
  const rows = { add: D.drumY0 + (D.drumY1 - D.drumY0) * 0.26, sub: D.drumY0 + (D.drumY1 - D.drumY0) * 0.73 };   // wysokość rzędu, który pasek zasłania
  barG.position.set(x0, rows.add, Dp / 2 - T - 0.0015);
  let barTarget = rows.add;
  const setBar = (mode) => { barTarget = mode === 'sub' ? rows.sub : rows.add; };
  const tickBar = (dt) => { barG.position.y += (barTarget - barG.position.y) * Math.min(1, dt * 8); };
  root.add(hitboxes);
  for (const mat of [wood, plateM]) { mat.transparent = true; mat.userData.alpha = true; }
  const setAlpha = (a) => { for (const mat of [wood, plateM]) { mat.opacity = a; mat.depthWrite = a > 0.95; } box.traverse((o) => { if (o.isMesh) o.castShadow = a > 0.5; }); };
  return { root, groups, box, bar: barG, setBar, tickBar, setAlpha, hitboxes, floor };
}
