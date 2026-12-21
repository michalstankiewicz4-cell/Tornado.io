// Kuźnia (ForgeKit, modele): kowadło na pniu, młotki z klinem, kleszcze, piec gazowy, wiadro z wodą, wanna z olejem,
// stół z szlifierką taśmową, piekarnikiem do odpuszczania i kuwetą do trawienia. Prawdziwe wymiary w metrach.
// Układ każdego modelu: y w górę, początek na podłodze (kowadło, piec, zbiorniki, stół) albo w chwycie (młot, kleszcze).
//
//   makeAnvil(mats)   → { group, faceY, face: { x0, x1, z0, z1 }, horn, mass }  kowadło londyńskie 50 kg na pniu dębowym
//     horn: { tip, base, r(x), axisY(x), top(x), xOfR(r) } — róg w układzie kowadła (do kucia na rogu)
//   makeHammer(mats, { kind }) → { group, head, faceAt, mass, handle }         'cross' 1 kg, 'cross15' 1,5 kg, 'sledge' 3,6 kg
//   makeTongs(mats)   → { group, jaw }                                         kleszcze płaskie 45 cm
//   makeGasForge(mats) → { group, lining, mouth, chamber: { c, r, len } }       piec gazowy dwupalnikowy, komora Ø 15 cm
//   makeQuench(mats, kind) → { group, level, size, liquid }                     'water' — wiadro, 'oil' — wanna z pokrywą
//   makeBench(mats)   → { group, top, grinder, oven, etch }                     stół warsztatowy z wyposażeniem
import * as THREE from '../../../vendor/three/three.module.js';
import { worldUV } from './stone-saw.js';

const add = (parent, geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.name = name; parent.add(m); return m; };
const box = (parent, w, h, d, mat, name, x, y, z, tile = 0.3) => add(parent, worldUV(new THREE.BoxGeometry(w, h, d), tile), mat, name, x, y, z);
// prostopadłościan z zaokrąglonymi krawędziami (wyciągnięty prostokąt z fazą)
function roundBox(w, h, d, r) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
  s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.999, bevelOffset: -r * 0.999, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return worldUV(g, 0.3);
}
const defMats = (m = {}) => ({
  iron: m.iron || new THREE.MeshStandardMaterial({ color: 0x3c3f42, roughness: 0.55, metalness: 0.85 }),
  face: m.face || new THREE.MeshStandardMaterial({ color: 0xa8acb0, roughness: 0.28, metalness: 1 }),
  wood: m.wood || new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.8 }),
  hickory: m.hickory || new THREE.MeshStandardMaterial({ color: 0xb98d5a, roughness: 0.6 }),
  paint: m.paint || new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.6, metalness: 0.4 }),
  refractory: m.refractory || new THREE.MeshStandardMaterial({ color: 0xd9cfbf, roughness: 0.95 }),
  steel: m.steel || new THREE.MeshStandardMaterial({ color: 0x9da2a6, roughness: 0.4, metalness: 1 }),
  galv: m.galv || new THREE.MeshStandardMaterial({ color: 0xa9adaf, roughness: 0.45, metalness: 0.9 }),
  plank: m.plank || new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.75 }),
  black: m.black || new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.6 }),
});

/* ---------------- kowadło ---------------- */
// Kowadło typu londyńskiego ok. 50 kg: gładź 300 × 95 mm (hartowana, wypolerowana od pracy), róg stożkowy 190 mm,
// otwór kwadratowy 25 mm i okrągły 12 mm przy piętce, talia, stopy 260 × 190 mm; wysokość 230 mm. Pień dębowy Ø 40 cm,
// gładź na 78 cm (na wysokości kłykci kowala).
export function makeAnvil(m0) {
  const m = defMats(m0), group = new THREE.Group(); group.name = 'anvil';
  const stumpH = 0.55, H = 0.23, faceY = stumpH + H;
  const stump = add(group, worldUV(new THREE.CylinderGeometry(0.19, 0.205, stumpH, 32), 0.25), m.wood, 'stump', 0, stumpH / 2, 0);
  void stump;
  // ścięcie pnia (jaśniejsze drewno, słoje) — cienki krążek na wierzchu, kowadło stoi na nim
  add(group, new THREE.CylinderGeometry(0.188, 0.188, 0.002, 32), new THREE.MeshStandardMaterial({ color: 0xa9845c, roughness: 0.85 }), 'stumpTop', 0, stumpH, 0);
  // stopy, talia, korpus pod gładzią
  add(group, roundBox(0.26, 0.05, 0.19, 0.008), m.iron, 'anvilFeet', 0, stumpH + 0.001 + 0.025, 0);
  const waist = new THREE.CylinderGeometry(1, 1, 1, 4, 1).rotateY(Math.PI / 4); { const p = waist.attributes.position; for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setX(i, p.getX(i) / Math.SQRT2 * (top ? 0.2 : 0.17)); p.setZ(i, p.getZ(i) / Math.SQRT2 * (top ? 0.085 : 0.08)); } waist.computeVertexNormals(); }
  add(group, worldUV(waist, 0.3), m.iron, 'anvilWaist', 0, stumpH + 0.05 + 0.06, 0).scale.set(1, 0.12, 1);
  add(group, roundBox(0.3, 0.06, 0.095, 0.004), m.iron, 'anvilBody', 0, faceY - 0.03 - 0.006, 0);
  add(group, roundBox(0.3, 0.012, 0.095, 0.003), m.face, 'anvilFace', 0, faceY - 0.006, 0);
  // róg: stożek od czoła korpusu, oś nieco niżej niż gładź, lekko opadający
  const horn = new THREE.CylinderGeometry(0.004, 0.038, 0.19, 24, 6).rotateZ(Math.PI / 2);
  { const p = horn.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = (x + 0.095) / 0.19; p.setY(i, p.getY(i) - 0.012 * (1 - t) * (1 - t)); } horn.computeVertexNormals(); }
  add(group, worldUV(horn, 0.2), m.face, 'anvilHorn', -0.15 - 0.095 + 0.004, faceY - 0.034, 0);
  add(group, new THREE.CylinderGeometry(0.04, 0.042, 0.055, 24).rotateZ(Math.PI / 2), m.iron, 'anvilHornRoot', -0.152, faceY - 0.036, 0);
  // otwory w piętce (ciemne wnęki)
  add(group, new THREE.BoxGeometry(0.025, 0.002, 0.025), m.black, 'hardyHole', 0.115, faceY + 0.0006, 0);
  add(group, new THREE.CylinderGeometry(0.006, 0.006, 0.002, 16), m.black, 'pritchelHole', 0.08, faceY + 0.0006, 0);
  // róg w układzie kowadła: oś wzdłuż x od czubka (x = −0,336, r = 4 mm) do nasady (x = −0,146, r = 38 mm), oś opada
  // ku czubkowi o 12 mm·(1 − t)² — te same liczby co bryła wyżej
  const tip = -0.15 - 0.19 + 0.004, base = tip + 0.19;
  const tOf = (x) => Math.min(1, Math.max(0, (x - tip) / 0.19)), r = (x) => 0.004 + 0.034 * tOf(x), axisY = (x) => faceY - 0.034 - 0.012 * (1 - tOf(x)) ** 2;
  const hornInfo = { tip, base, r, axisY, top: (x) => axisY(x) + r(x), xOfR: (rr) => tip + (rr - 0.004) / 0.034 * 0.19 };
  return { group, faceY, face: { x0: -0.15, x1: 0.15, z0: -0.0475, z1: 0.0475 }, horn: hornInfo, mass: 50 };
}

/* ---------------- młotki ---------------- */
// Młotek ślusarsko-kowalski z klinem poprzecznym: głowa ze stali (7850 kg/m³) — obuch okrągły, korpus, klin zaokrąglony;
// trzonek z hikory owalny. Masa głowy z objętości. Układ: początek w chwycie (koniec trzonka), trzonek wzdłuż +z
// do głowy, obuch w dół (−y), klin w górę.
export const HAMMERS = {
  cross: { name: ['Młotek 1 kg', '1 kg hammer'], m: 1.0, face: 0.038, handle: 0.36, v: 5 },
  cross15: { name: ['Młotek 1,5 kg', '1.5 kg hammer'], m: 1.5, face: 0.042, handle: 0.38, v: 4.6 },
  sledge: { name: ['Młot dwuręczny 3,6 kg', '3.6 kg sledge'], m: 3.6, face: 0.055, handle: 0.8, v: 6 },
};
export function makeHammer(m0, { kind = 'cross' } = {}) {
  const m = defMats(m0), K = HAMMERS[kind] || HAMMERS.cross, group = new THREE.Group(); group.name = 'hammer_' + kind;
  // głowa wzorcowa dla 1 kg: obuch Ø 38 × 40 mm, korpus 32 × 32 × 30, klin 32 × 32 → 6 mm na długości 45 mm
  const head = new THREE.Group(); head.name = 'hammerHead'; group.add(head);
  const faceCyl = add(head, new THREE.CylinderGeometry(0.019, 0.017, 0.04, 28), m.steel, 'hammerFace', 0, -0.035, 0);
  add(head, new THREE.CylinderGeometry(0.0185, 0.0185, 0.002, 28), m.face, 'hammerFacePolish', 0, -0.0555, 0);
  add(head, roundBox(0.032, 0.03, 0.032, 0.003), m.steel, 'hammerBody', 0, 0, 0);
  // klin: przekrój (w płaszczyźnie y–z) od 32 mm przy korpusie do 6 mm na końcu, wyciągnięty na szerokość głowy (x);
  // początek schowany w korpusie, koniec zaokrąglony fazą
  const pk = new THREE.Shape(); pk.moveTo(-0.016, 0.01); pk.lineTo(0.016, 0.01); pk.lineTo(0.003, 0.058); pk.quadraticCurveTo(0, 0.0605, -0.003, 0.058); pk.lineTo(-0.016, 0.01);
  const peen = new THREE.ExtrudeGeometry(pk, { depth: 0.032, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.016).rotateY(Math.PI / 2); peen.computeVertexNormals(); worldUV(peen, 0.1);
  add(head, peen, m.steel, 'hammerPeen', 0, 0, 0);
  void faceCyl;
  // objętość głowy wzorcowej (ok.): obuch π·0,018²·0,04 + korpus 0,032²·0,03 + klin ≈ (0,032·(0,032 + 0,006)/2)·0,045
  const V1 = Math.PI * 0.018 ** 2 * 0.04 + 0.032 * 0.032 * 0.03 + 0.032 * (0.032 + 0.006) / 2 * 0.045, s = Math.cbrt(K.m / 7850 / V1);
  head.scale.setScalar(s);
  // trzonek owalny 32 × 24 mm, zwężony przy głowie
  const hl = K.handle, handle = new THREE.CylinderGeometry(1, 1, hl, 20, 6).rotateX(Math.PI / 2).translate(0, 0, hl / 2);
  { const p = handle.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / hl, k = 1 - 0.25 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (t > 0.3 ? 1 : t / 0.3); p.setX(i, p.getX(i) * 0.012 * k); p.setY(i, p.getY(i) * 0.016 * k); } handle.computeVertexNormals(); }
  add(group, handle, m.hickory, 'hammerHandle', 0, 0, 0);
  head.position.set(0, 0, hl);
  const faceAt = new THREE.Vector3(0, -0.056 * s, hl);   // środek obucha w układzie młotka
  return { group, head, faceAt, mass: K.m, R: K.face / 2, handle: hl, kind };
}

/* ---------------- kleszcze ---------------- */
// Kleszcze płaskie: dwa ramiona z płaskownika 12 × 8 mm, nit Ø 10 mm, szczęki 60 mm. Układ: początek między
// szczękami (tu kęs), ramiona wzdłuż +z (do dłoni), szczęki otwarte na grubość chwytu.
export function makeTongs(m0) {
  const m = defMats(m0), group = new THREE.Group(); group.name = 'tongs';
  const arms = [];
  for (const sy of [-1, 1]) {
    const g = new THREE.Group(); g.name = sy > 0 ? 'tongTop' : 'tongBottom'; group.add(g);
    box(g, 0.02, 0.006, 0.06, m.iron, 'tongJaw', 0, 0, 0.0);
    const arm = new THREE.CylinderGeometry(0.005, 0.006, 0.43, 10).rotateX(Math.PI / 2).translate(0, 0, 0.235);
    add(g, worldUV(arm, 0.1), m.iron, 'tongArm', 0, 0, 0);
    arms.push(g);
  }
  add(group, new THREE.CylinderGeometry(0.006, 0.006, 0.03, 12).rotateX(0), m.iron, 'tongRivet', 0, 0, 0.05);
  // rozwarcie szczęk: g — połowa grubości chwytu
  const open = (g) => { arms[0].position.y = -g - 0.003; arms[1].position.y = g + 0.003; arms[0].rotation.x = 0.01; arms[1].rotation.x = -0.01; };
  open(0.004);
  return { group, open, grip: new THREE.Vector3(0, 0, 0.42) };
}

/* ---------------- piec gazowy ---------------- */
// Piec gazowy (propan) z dwoma palnikami: płaszcz stalowy Ø 30 cm, długość 35 cm, wyłożenie z wełny ceramicznej
// i ogniotrwałej zaprawy 7,5 cm (komora Ø 15 cm), otwór przedni i tylny; na stojaku, oś komory na 95 cm. Oś wzdłuż z
// (otwór przedni od kowala, +z).
export function makeGasForge(m0) {
  const m = defMats(m0), group = new THREE.Group(); group.name = 'gasForge';
  const y = 0.95, L = 0.35, R = 0.15, r = 0.075;
  const shell = new THREE.CylinderGeometry(R, R, L, 40, 1, true).rotateX(Math.PI / 2);
  add(group, worldUV(shell, 0.3), m.paint, 'forgeShell', 0, y, 0);
  // przekrój pierścieniowy wyłożenia na obu końcach
  const ring = new THREE.RingGeometry(r, R, 40);
  add(group, ring.clone(), m.refractory, 'forgeFront', 0, y, L / 2);
  add(group, ring.clone().rotateY(Math.PI), m.refractory, 'forgeBack', 0, y, -L / 2);
  // wnętrze komory (świeci w temperaturze pieca)
  const linMat = new THREE.MeshStandardMaterial({ color: 0xd9cfbf, roughness: 0.95, side: THREE.BackSide, emissive: 0x000000 });
  const lining = add(group, new THREE.CylinderGeometry(r, r, L, 40, 1, true).rotateX(Math.PI / 2), linMat, 'forgeLining', 0, y, 0);
  lining.castShadow = false;
  // palniki na górze (rury Ø 1"), zawór i wąż
  for (const z of [-0.08, 0.08]) {
    add(group, new THREE.CylinderGeometry(0.017, 0.017, 0.18, 16), m.steel, 'forgeBurner', 0.04, y + R + 0.06, z).rotation.z = -0.35;
    add(group, new THREE.CylinderGeometry(0.03, 0.022, 0.05, 16), m.steel, 'forgeBell', 0.07, y + R + 0.15, z).rotation.z = -0.35;
  }
  // stojak: cztery nogi z kątownika, półka
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(group, 0.03, y - R + 0.02, 0.03, m.paint, 'forgeLeg', sx * 0.17, (y - R + 0.02) / 2, sz * 0.15);
  box(group, 0.38, 0.012, 0.34, m.paint, 'forgeShelf', 0, y - R - 0.01, 0);
  box(group, 0.38, 0.01, 0.3, m.paint, 'forgeLowShelf', 0, 0.2, 0);
  return { group, lining, mouth: new THREE.Vector3(0, y, L / 2), chamber: { c: new THREE.Vector3(0, y, 0), r, len: L }, y };
}

/* ---------------- zbiorniki do hartowania ---------------- */
// woda: wiadro ocynkowane Ø 30 cm, wys. 35 cm, woda do 28 cm (ok. 18 l); olej: wanna stalowa 60 × 16 cm, głęb. 40 cm,
// olej do 34 cm (ok. 33 l), z odchyloną pokrywą (gaszenie zapłonu oleju). Na wspólnej skrzyni na wysokości 50 cm.
export function makeQuench(m0, kind = 'oil') {
  const m = defMats(m0), group = new THREE.Group(); group.name = 'quench_' + kind;
  if (kind === 'water') {
    const H = 0.35, level = 0.28;
    add(group, worldUV(new THREE.CylinderGeometry(0.15, 0.13, H, 32, 1, true), 0.2), m.galv, 'bucketWall', 0, H / 2, 0).material.side = THREE.DoubleSide;
    add(group, new THREE.CylinderGeometry(0.13, 0.13, 0.004, 32), m.galv, 'bucketBottom', 0, 0.002, 0);
    add(group, new THREE.TorusGeometry(0.15, 0.004, 8, 40).rotateX(Math.PI / 2), m.galv, 'bucketRim', 0, H, 0);
    const liquid = add(group, new THREE.CircleGeometry(0.146, 32).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x8aa0a4, roughness: 0.05, transmission: 0.6, thickness: 0.2, transparent: true, opacity: 0.85 }), 'water', 0, level, 0);
    return { group, level, size: [0.29, 0.29], liquid, h: 1970, name: ['woda', 'water'] };
  }
  const W = 0.6, D = 0.16, H = 0.4, level = 0.34;
  const mat = m.paint;
  box(group, W, 0.004, D, mat, 'tankBottom', 0, 0.002, 0);
  for (const sz of [-1, 1]) box(group, W, H, 0.003, mat, 'tankSide', 0, H / 2, sz * D / 2);
  for (const sx of [-1, 1]) box(group, 0.003, H, D, mat, 'tankEnd', sx * W / 2, H / 2, 0);
  const hinge = new THREE.Group(); hinge.position.set(0, H, -D / 2); hinge.rotation.x = 1.2; group.add(hinge);   // pokrywa otwarta na zawiasie z tyłu
  box(hinge, W + 0.02, 0.003, D + 0.02, mat, 'tankLid', 0, 0.0015, -(D + 0.02) / 2 + 0.002);
  const liquid = add(group, new THREE.PlaneGeometry(W - 0.006, D - 0.006).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x3a2a0c, roughness: 0.08, metalness: 0, clearcoat: 1 }), 'oil', 0, level, 0);
  return { group, level, size: [W - 0.01, D - 0.01], liquid, h: 590, name: ['olej', 'oil'] };
}

/* ---------------- stół ---------------- */
// Stół warsztatowy 1,6 × 0,7 m, blat na 90 cm: szlifierka taśmowa 2 × 72" (taśma 50 mm na płaskiej podporze), mały
// piekarnik elektryczny do odpuszczania, kuweta z roztworem chlorku żelaza(III) do trawienia.
export function makeBench(m0) {
  const m = defMats(m0), group = new THREE.Group(); group.name = 'bench';
  const top = 0.9;
  box(group, 1.6, 0.04, 0.7, m.plank, 'benchTop', 0, top - 0.02, 0, 0.6);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(group, 0.06, top - 0.04, 0.06, m.plank, 'benchLeg', sx * 0.74, (top - 0.04) / 2, sz * 0.3);
  // szlifierka: podstawa, silnik, ramię z kołami, taśma na podporze
  const gr = new THREE.Group(); gr.name = 'grinder'; gr.position.set(-0.5, top, -0.1); group.add(gr);
  box(gr, 0.3, 0.02, 0.25, m.paint, 'grinderBase', 0, 0.01, 0);
  add(gr, new THREE.CylinderGeometry(0.07, 0.07, 0.2, 24).rotateZ(Math.PI / 2), m.paint, 'grinderMotor', 0.05, 0.09, 0.05);
  box(gr, 0.04, 0.42, 0.05, m.paint, 'grinderTower', -0.08, 0.23, -0.02);
  for (const yy of [0.06, 0.42]) add(gr, new THREE.CylinderGeometry(0.05, 0.05, 0.055, 24).rotateX(Math.PI / 2), m.steel, 'grinderWheel', -0.08, yy, 0.03);
  box(gr, 0.012, 0.3, 0.05, new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.95 }), 'grinderBelt', -0.025, 0.24, 0.03);
  // piekarnik
  const ov = new THREE.Group(); ov.name = 'oven'; ov.position.set(0.15, top, -0.12); group.add(ov);
  box(ov, 0.42, 0.26, 0.34, m.galv, 'ovenBody', 0, 0.13, 0);
  box(ov, 0.3, 0.17, 0.005, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1, transparent: true, opacity: 0.7 }), 'ovenGlass', -0.04, 0.13, 0.171);
  for (const yy of [0.18, 0.1]) add(ov, new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16).rotateX(Math.PI / 2), m.black, 'ovenKnob', 0.16, yy, 0.176);
  // kuweta do trawienia
  const et = new THREE.Group(); et.name = 'etch'; et.position.set(0.55, top, 0.05); group.add(et);
  box(et, 0.4, 0.002, 0.12, new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.4 }), 'etchBottom', 0, 0.001, 0);
  for (const sz of [-1, 1]) box(et, 0.4, 0.08, 0.003, new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.4, transparent: true, opacity: 0.6 }), 'etchSide', 0, 0.04, sz * 0.06);
  for (const sx of [-1, 1]) box(et, 0.003, 0.08, 0.12, new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.4, transparent: true, opacity: 0.6 }), 'etchEnd', sx * 0.2, 0.04, 0);
  add(et, new THREE.PlaneGeometry(0.394, 0.114).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x5a2a08, roughness: 0.05, transmission: 0.3, thickness: 0.05, transparent: true, opacity: 0.9 }), 'etchLiquid', 0, 0.06, 0);
  return { group, top, grinder: gr, oven: ov, etch: et };
}
