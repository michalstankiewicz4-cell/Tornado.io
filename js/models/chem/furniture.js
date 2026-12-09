// Meble i stojaki laboratorium chemicznego (ChemKit): stojak na probówki, dygestorium (szafa wyciągowa), przeszklona
// szafa na odczynniki. Wymiary jak w meblach laboratoryjnych (EN 14175 — dygestoria, EN 14727 — szafy); wszystko
// w metrach, podstawa na y = 0.
// rack() → { group, slots: [{ x, z }], base (y dna gniazda), H }
// hood({ W, D }) → { group, top (y blatu), work: { x0, x1, z0, z1 } (lokalnie), setSash(h), sash (otwarcie, m), open: { w, h },
//   exhaust (punkt wylotu, lokalnie), Q (wydatek wyciągu, m³/s) }
// cabinet({ W, D, H }) → { group, shelves: [y półek], depth, setOpen(f) }
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial } from '../../render/materials/matkit.js';

const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const boxAt = (g, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(shadow(m)); return m; };
let M = null;
function mats() {
  if (M) return M;
  M = {
    wood: makeMaterial({ kind: 'wood', color: '#b98a55', color2: '#8f6338', tile: 0.4, roughness: 0.6, metalness: 0, planks: 1, grain: 0.7, wear: 0.1, dirt: 0.08 }).material,
    paint: makeMaterial({ kind: 'paint', color: '#d9dcdc', color2: '#b5b9ba', tile: 1, roughness: 0.45, metalness: 0.3, wear: 0.05, dirt: 0.1 }).material,
    dark: new THREE.MeshStandardMaterial({ color: 0x202325, roughness: 0.8 }),
    top: makeMaterial({ kind: 'concrete', color: '#2a2e31', color2: '#24282b', tile: 0.5, roughness: 0.42, metalness: 0, pores: 0.04, wear: 0, dirt: 0.04 }).material,
    alu: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 1, roughness: 0.35 }),
    pane: new THREE.MeshPhysicalMaterial({ color: 0xd8ece8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: 0xfff4d8, emissiveIntensity: 1.2 }),
  };
  return M;
}
const glassPanel = (g, w, h, d, x, y, z) => { const p = boxAt(g, w, h, d, mats().pane, x, y, z); p.castShadow = false; p.renderOrder = 15; p.userData.doctorOk = ['seethrough', 'clash']; return p; };

/* ---------------- stojak na probówki ---------------- */
// drewniany, 2 rzędy po 6 gniazd na probówki 16 mm (otwory Ø 19 mm w górnej listwie, płytka denna z wgłębieniami)
export const RACK = { rows: 2, cols: 6, pitch: 0.026, rowPitch: 0.032, hole: 0.0095, L: 0.18, D: 0.085, H: 0.075 };
export function rack() {
  const m = mats(), g = new THREE.Group(), { rows, cols, pitch, rowPitch, hole, L, D, H } = RACK, slots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push({ x: (c - (cols - 1) / 2) * pitch, z: (r - (rows - 1) / 2) * rowPitch });
  // górna listwa z otworami (kształt z dziurami, wyciągnięty na 8 mm)
  const sh = new THREE.Shape(); sh.moveTo(-L / 2, -D / 2); sh.lineTo(L / 2, -D / 2); sh.lineTo(L / 2, D / 2); sh.lineTo(-L / 2, D / 2); sh.closePath();
  for (const s of slots) { const p = new THREE.Path(); p.absarc(s.x, s.z, hole, 0, Math.PI * 2, true); sh.holes.push(p); }
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false, curveSegments: 24 }).rotateX(Math.PI / 2), m.wood); plate.position.y = H; g.add(shadow(plate));
  boxAt(g, L, 0.008, D, m.wood, 0, 0.004, 0);   // płytka denna
  for (const sx of [-1, 1]) boxAt(g, 0.01, H - 0.008, D - 0.003, m.wood, sx * (L / 2 - 0.0056), (H - 0.008) / 2 + 0.008, 0);   // boki (między płytkami)
  // wgłębienia w dnie (ciemne krążki) trzymają probówki pionowo
  const dimple = new THREE.MeshStandardMaterial({ color: 0x5a3d22, roughness: 0.8 });
  for (const s of slots) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.001, 20), dimple); d.position.set(s.x, 0.0085, s.z); d.userData.doctorOk = 'zfight'; g.add(d); }
  return { group: g, slots, base: 0.009, H };
}

/* ---------------- dygestorium ---------------- */
// szafa wyciągowa 1,2 × 0,8 m: blat na szafce (0,9 m), komora 1,2 m z tylną przegrodą i szczeliną wyciągu, przesuwna
// szyba (okno) z przeciwwagą, oświetlenie w stropie, wyciąg 0,25 m³/s (900 m³/h) — prędkość w otworze okna ok. 0,3–0,5 m/s
export function hood({ W = 1.2, D = 0.8 } = {}) {
  const m = mats(), g = new THREE.Group(), top = 0.9, Hc = 1.2, t = 0.03, front = D / 2;
  // szafka pod blatem i blat
  boxAt(g, W - 0.04, top - 0.13, D - 0.06, m.paint, 0, (top - 0.13) / 2 + 0.1, -0.01);
  boxAt(g, W - 0.04, 0.1, D - 0.12, m.dark, 0, 0.05, -0.04);
  boxAt(g, W, 0.03, D, m.top, 0, top - 0.015, 0);
  // komora: boki (z oknami bocznymi), tył, strop z kanałem
  for (const sx of [-1, 1]) { boxAt(g, t, Hc, D, m.paint, sx * (W / 2 - t / 2), top + Hc / 2, 0); }
  boxAt(g, W - 2 * t, Hc, 0.02, m.paint, 0, top + Hc / 2, -D / 2 + 0.01);
  const baffle = boxAt(g, W - 2 * t - 0.02, Hc - 0.18, 0.01, m.paint, 0, top + 0.1 + (Hc - 0.18) / 2, -D / 2 + 0.07); baffle.userData.doctorOk = 'clash';   // przegroda — szczeliny wyciągu u dołu i u góry
  boxAt(g, W, 0.12, D, m.paint, 0, top + Hc + 0.06, 0);
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 32), m.alu); duct.position.set(0, top + Hc + 0.37, -0.1); g.add(shadow(duct));
  // lampa w stropie
  const lamp = boxAt(g, W * 0.6, 0.01, 0.12, m.lamp, 0, top + Hc - 0.006, 0.05); lamp.castShadow = false; lamp.userData.doctorOk = 'clash';
  const light = new THREE.SpotLight(0xfff4e0, 4, 2.2, 1.1, 0.7, 2); light.position.set(0, top + Hc - 0.05, 0.05); light.target.position.set(0, top, 0); g.add(light, light.target);
  // listwa przednia nad oknem i próg aerodynamiczny przy blacie
  boxAt(g, W - 2 * t, 0.18, 0.04, m.paint, 0, top + Hc - 0.09, front - 0.02);
  const sill = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, W - 2 * t, 16).rotateZ(Math.PI / 2), m.alu); sill.position.set(0, top + 0.02, front - 0.005); g.add(shadow(sill));
  // okno: rama aluminiowa i szyba, przesuwane w pionie
  const sashG = new THREE.Group(), sw = W - 2 * t - 0.01, sh = 0.85;
  glassPanel(sashG, sw - 0.04, sh - 0.04, 0.006, 0, sh / 2, 0);
  for (const [w, h, x, y] of [[sw, 0.03, 0, 0.015], [sw, 0.03, 0, sh - 0.015], [0.03, sh - 0.06, -sw / 2 + 0.015, sh / 2], [0.03, sh - 0.06, sw / 2 - 0.015, sh / 2]]) boxAt(sashG, w, h, 0.02, m.alu, x, y, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, sw * 0.7, 12).rotateZ(Math.PI / 2), m.alu); handle.position.set(0, 0.03, 0.025); sashG.add(shadow(handle));
  sashG.position.set(0, top, front - 0.045); sashG.userData.moves = true; g.add(sashG);   // moves — część ruchoma (nie scalać)
  let sash = 0.45;
  function setSash(h) { sash = Math.max(0, Math.min(0.75, h)); sashG.position.y = top + sash; }
  setSash(sash);
  return {
    group: g, top, work: { x0: -W / 2 + t + 0.04, x1: W / 2 - t - 0.04, z0: -D / 2 + 0.12, z1: front - 0.07 }, setSash,
    get sash() { return sash; }, open: { w: W - 2 * t, hMax: 0.75 }, exhaust: new THREE.Vector3(0, top + Hc - 0.05, -D / 2 + 0.05), Q: 0.25, height: Hc,
  };
}

/* ---------------- szafa na odczynniki ---------------- */
// stojąca przy ścianie, 0,9 × 0,42 × 1,95 m, korpus z malowanej blachy, cztery półki szklane, dwoje drzwi przeszklonych
// na zawiasach (otwieranie setOpen(0–1)), cokół
export function cabinet({ W = 0.9, D = 0.42, H = 1.95 } = {}) {
  const m = mats(), g = new THREE.Group(), t = 0.02;
  boxAt(g, W, 0.08, D - 0.03, m.dark, 0, 0.04, -0.015);
  boxAt(g, W, t, D, m.paint, 0, 0.08 + t / 2, 0);   // dno
  boxAt(g, W, t, D, m.paint, 0, H - t / 2, 0);   // strop
  for (const sx of [-1, 1]) boxAt(g, t, H - 0.08, D, m.paint, sx * (W / 2 - t / 2), 0.08 + (H - 0.08) / 2, 0);
  boxAt(g, W - 2 * t, H - 0.1 - t, t, m.paint, 0, 0.1 + (H - 0.1 - t) / 2, -D / 2 + t / 2);   // plecy między dnem a stropem
  const shelves = [0.1 + t, 0.55, 0.95, 1.35];
  for (const y of shelves.slice(1)) { const s = glassPanel(g, W - 2 * t - 0.004, 0.008, D - t - 0.03, 0, y - 0.004, 0.005); s.material = mats().pane; }
  // drzwi: rama i szyba, zawias na krawędzi bocznej
  const doors = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(), dw = W / 2 - 0.005, dh = H - 0.12;
    pivot.position.set(sx * (W / 2 - 0.002), 0.1, D / 2 + 0.012);
    const d = new THREE.Group(); d.position.x = -sx * dw / 2; pivot.add(d);
    glassPanel(d, dw - 0.06, dh - 0.06, 0.005, 0, dh / 2, 0);
    for (const [w, h, x, y] of [[dw, 0.03, 0, 0.015], [dw, 0.03, 0, dh - 0.015], [0.03, dh - 0.06, -dw / 2 + 0.015, dh / 2], [0.03, dh - 0.06, dw / 2 - 0.015, dh / 2]]) boxAt(d, w, h, 0.02, m.paint, x, y, 0);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 12), m.alu); hd.position.set(-sx * (dw / 2 - 0.05), dh * 0.5, 0.02); d.add(shadow(hd));
    pivot.userData.moves = true; g.add(pivot); doors.push([pivot, sx]);
  }
  // naklejka: piktogram „substancje chemiczne” na drzwiach
  let open = 0;
  function setOpen(f) { open = Math.max(0, Math.min(1, f)); for (const [p, sx] of doors) p.rotation.y = sx * open * 1.9; }
  return { group: g, shelves, depth: D, width: W, setOpen, get open() { return open; } };
}

/* ---------------- drzwiczki szafek pod blatem ---------------- */
// przegroda z drzwiczkami na zawiasie (lewa krawędź) i półką w środku — wnętrze widać po otwarciu
export function cupboard({ w = 0.59, h = 0.75, d = 0.8 } = {}) {
  const m = mats(), g = new THREE.Group(), t = 0.016;
  boxAt(g, w, t, d, m.paint, 0, t / 2, 0); boxAt(g, w, t, d, m.paint, 0, h - t / 2, 0); boxAt(g, w, h, t, m.paint, 0, h / 2, -d / 2 + t / 2);
  for (const sx of [-1, 1]) boxAt(g, t, h, d, m.paint, sx * (w / 2 - t / 2), h / 2, 0);
  const shelfY = h * 0.5; boxAt(g, w - 2 * t, t, d - 0.05, m.paint, 0, shelfY, -0.02);
  const pivot = new THREE.Group(); pivot.position.set(-w / 2 + 0.003, 0.005, d / 2 + 0.01); pivot.userData.moves = true; g.add(pivot);
  const door = boxAt(pivot, w - 0.006, h - 0.01, 0.018, m.paint, w / 2 - 0.003, (h - 0.01) / 2, 0);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 12), m.alu); hd.rotation.z = Math.PI / 2; hd.position.set(0, (h - 0.01) / 2 - 0.05, 0.02); door.add(shadow(hd));
  let open = 0;
  function setOpen(f) { open = Math.max(0, Math.min(1, f)); pivot.rotation.y = -open * 1.75; }
  return { group: g, setOpen, get open() { return open; }, floors: [t, shelfY + t / 2], inner: { w: w - 2 * t, d: d - 0.05 } };
}
