// BuildKit — bryły elementów budowlanych (wymiary rzeczywiste, UV w metrach):
//   brick(type, fmt, variant) — cegła NF 250 × 120 × 65 mm (albo ¾, ½, ¼ długości) z fazowanymi krawędziami; dziurawka
//     i kratówka mają prawdziwe otwory przelotowe (widać je z góry i przez nie); środek bryły w (0, 0, 0), długość wzdłuż x
//   board(species, t, w, L) — deska: długość wzdłuż x, słoje wzdłuż długości; środek w (0, 0, 0)
//   floorTile(type) — płytka / deska podłogowa / panel: długość wzdłuż x, spód w y = 0; z fugą (podsypka zaprawy pod spodem)
//   boxesGeometry(boxes) — jedna bryła z wielu prostopadłościanów (spoiny zaprawy), UV w metrach
import * as THREE from '../../../vendor/three/three.module.js';
import { BRICKS, BRICK, FORMATS, WOODS, FLOORS, brickMats, woodMat, floorMat, groutMat } from './materials.js';

const GEO = new Map(), BEV = 0.0015;
// cegła: obrys w planie (x — długość, y kształtu — szerokość) z otworami, wyciągnięty na wysokość
export function brickGeometry(type, fmt = 1) {
  const key = type + ':' + fmt; if (GEO.has(key)) return GEO.get(key);
  const B = BRICKS[type], L = FORMATS[fmt].L, W = BRICK.W, H = BRICK.H, s = new THREE.Shape(), b = BEV;
  s.moveTo(-L / 2 + b, -W / 2 + b); s.lineTo(L / 2 - b, -W / 2 + b); s.lineTo(L / 2 - b, W / 2 - b); s.lineTo(-L / 2 + b, W / 2 - b); s.closePath();
  if (B.holes) {
    const round = B.holes === 'round', nx = Math.max(1, Math.round((round ? 6 : 10) * L / 0.25)), ny = round ? 3 : 5, r = 0.008;
    const mx = round ? 0.02 : 0.012, my = round ? 0.02 : 0.012;   // ścianki zewnętrzne
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const cx = -L / 2 + mx + (L - 2 * mx) * (i + 0.5) / nx, cy = -W / 2 + my + (W - 2 * my) * (j + 0.5) / ny, h = new THREE.Path();
      if (round) h.absarc(cx, cy, r, 0, Math.PI * 2, true);
      else { const a = Math.min(r, (L - 2 * mx) / nx * 0.36); h.moveTo(cx - a, cy - a); h.lineTo(cx - a, cy + a); h.lineTo(cx + a, cy + a); h.lineTo(cx + a, cy - a); h.closePath(); }
      s.holes.push(h);
    }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: H - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 14 });
  g.rotateX(-Math.PI / 2).translate(0, -(H - 2 * b) / 2, 0);   // wyciągnięcie w górę, środek w zerze
  g.computeVertexNormals(); g.computeBoundingBox();
  GEO.set(key, g); return g;
}
export function brick(type, fmt = 1, variant = 0) {
  const mats = brickMats(type), m = new THREE.Mesh(brickGeometry(type, fmt), mats[((Math.round(variant) % mats.length) + mats.length) % mats.length]); m.castShadow = m.receiveShadow = true;
  const B = BRICKS[type], L = FORMATS[fmt].L, solid = B.holes ? (B.holes === 'round' ? 0.75 : 0.7) : 1;
  m.userData.brick = { type, fmt, L, W: BRICK.W, H: BRICK.H, mass: B.rho * L * BRICK.W * BRICK.H, solid };
  return m;
}
// prostopadłościany → jedna geometria; UV w metrach (u wzdłuż pierwszej osi stycznej ściany: x albo z)
export function boxesGeometry(boxes) {
  const P = [], N = [], U = [], I = [];
  const face = (c, ax, ay, n, w, h) => {   // c — środek ściany, ax / ay — wektory pół-boków
    const i0 = P.length / 3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      P.push(c[0] + ax[0] * sx + ay[0] * sy, c[1] + ax[1] * sx + ay[1] * sy, c[2] + ax[2] * sx + ay[2] * sy); N.push(...n);
      U.push((c[0] + c[2]) * 0.37 + (sx * w) / 2, c[1] * 0.53 + (sy * h) / 2);
    }
    I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  };
  for (const [cx, cy, cz, sx, sy, sz] of boxes) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    face([cx + hx, cy, cz], [0, 0, -hz], [0, hy, 0], [1, 0, 0], sz, sy); face([cx - hx, cy, cz], [0, 0, hz], [0, hy, 0], [-1, 0, 0], sz, sy);
    face([cx, cy + hy, cz], [hx, 0, 0], [0, 0, -hz], [0, 1, 0], sx, sz); face([cx, cy - hy, cz], [hx, 0, 0], [0, 0, hz], [0, -1, 0], sx, sz);
    face([cx, cy, cz + hz], [hx, 0, 0], [0, hy, 0], [0, 0, 1], sx, sy); face([cx, cy, cz - hz], [-hx, 0, 0], [0, hy, 0], [0, 0, -1], sx, sy);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// UV drewna (kafelek 2 m bez szwu, deski kafelka po 0,25 m): element leży wewnątrz jednej deski kafelka — losowy rząd i przesunięcie
// wzdłuż słojów; wierzch i spód: (x, z), boki: (x, y), czoła: (z, y) — słoje zawsze wzdłuż długości (x)
export function woodUV(g, L, rnd = Math.random) {
  const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv || new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
  const row = Math.floor(rnd() * 8), vo = row * 0.25 + 0.125, uo = rnd() * 2;
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(nn.getX(i)), ny = Math.abs(nn.getY(i)); uv.setXY(i, nx > 0.7 ? vo + p.getZ(i) : uo + p.getX(i), nx > 0.7 ? 0.5 + p.getY(i) : ny > 0.7 ? vo + p.getZ(i) : vo + p.getY(i) * 0.6); }
  g.setAttribute('uv', uv); uv.needsUpdate = true; return g;
}
// deska z drewna: krawędzie lekko fazowane (1 mm), słoje wzdłuż x
export function board(species = 'pine', t = 0.025, w = 0.15, L = 2) {
  const key = `board:${t}:${w}:${L}:${Math.floor(Math.random() * 6)}`;   // 6 odmian słojów na wymiar
  let g = GEO.get(key);
  if (!g) {
    const b = 0.001, s = new THREE.Shape(); s.moveTo(-w / 2 + b, -t / 2 + b); s.lineTo(w / 2 - b, -t / 2 + b); s.lineTo(w / 2 - b, t / 2 - b); s.lineTo(-w / 2 + b, t / 2 - b); s.closePath();
    g = new THREE.ExtrudeGeometry(s, { depth: L - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1 });
    // przekrój (szerokość × grubość) wyciągnięty wzdłuż z → obrót na x; UV boków: (z, x) — słoje wzdłuż długości
    g.translate(0, 0, -(L - 2 * b) / 2).rotateY(Math.PI / 2);   // długość wzdłuż x, szerokość wzdłuż z, grubość — y
    g.computeVertexNormals(); woodUV(g, L);
    GEO.set(key, g);
  }
  const m = new THREE.Mesh(g, woodMat(species)); m.castShadow = m.receiveShadow = true;
  m.userData.board = { species, t, w, L, mass: WOODS[species].rho * t * w * L };
  return m;
}
// element posadzki z podsypką (klej / zaprawa w kolorze fugi pod spodem — widać ją w fugach)
export function floorTile(type) {
  const F = FLOORS[type], g = new THREE.Group(), wood = !!(F.wood || (F.look && F.look.kind === 'wood')), key = 'floor:' + type + (wood ? ':' + Math.floor(Math.random() * 8) : '');
  let geo = GEO.get(key);
  if (!geo) { geo = boxesGeometry([[0, F.t / 2, 0, F.L, F.t, F.W]]); if (wood) woodUV(geo, F.L); GEO.set(key, geo); }   // drewno: 8 odmian słojów
  const tile = new THREE.Mesh(geo, floorMat(type)); tile.castShadow = tile.receiveShadow = true; g.add(tile);
  if (F.joint > 0) { const gk = 'grout:' + type; let gg = GEO.get(gk); if (!gg) { gg = boxesGeometry([[0, (F.t - 0.0015) / 2, 0, F.L + F.joint, F.t - 0.0015, F.W + F.joint]]); GEO.set(gk, gg); } const gr = new THREE.Mesh(gg, groutMat(type)); gr.receiveShadow = true; g.add(gr); }
  g.userData.floor = { type, L: F.L, W: F.W, t: F.t, mass: F.rho * F.L * F.W * F.t };
  return g;
}
