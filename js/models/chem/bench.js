// Stół laboratoryjny (ChemKit): blat z płyty ceramicznej / żywicy epoksydowej (antracyt, 3,0 × 0,9 m, wysokość 0,9 m),
// szafki z malowanej blachy z drzwiczkami na zawiasach (cupboards: setOpen 0–1, półki w środku), nadstawka z dwiema półkami na odczynniki (szkło hartowane na aluminiowych
// słupkach), zawór gazowy na blacie; podłoga z płytek i ściana z tynku. Wysokości i głębokości jak w meblach
// laboratoryjnych (DIN EN 13150).
// createBench() → { group, top (y blatu), size: [x, z], shelves: [y półki…], shelfZ, tap (punkt wylotu zaworu) }
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial } from '../../render/materials/matkit.js';
import { cupboard } from './furniture.js';

export function createBench({ W = 3.0, D = 0.9, H = 0.9 } = {}) {
  const group = new THREE.Group(), top = H;
  const scaled = (def, sx, sy) => { const m = makeMaterial(def).material; for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx, sy); } return m; };
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  // podłoga i ściana
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8).rotateX(-Math.PI / 2), scaled({ kind: 'concrete', color: '#8f938f', color2: '#80847f', tile: 2, roughness: 0.55, metalness: 0, pores: 0.1, wear: 0, dirt: 0.08 }, 5, 4)); floor.receiveShadow = true; group.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.2), new THREE.MeshStandardMaterial({ color: 0xe7e3db, roughness: 0.92 })); wall.position.set(0, 1.6, -D / 2 - 0.12); wall.userData.doctorOk = 'seethrough';   /* tło pomieszczenia — jednostronne */ wall.receiveShadow = true; group.add(wall);
  // blat
  const topMat = scaled({ kind: 'concrete', color: '#2a2e31', color2: '#24282b', tile: 0.5, roughness: 0.42, metalness: 0, pores: 0.04, wear: 0, dirt: 0.04 }, W * 2, D * 2);
  box(W, 0.03, D, topMat, 0, top - 0.015, 0);
  // szafki: korpus i fronty
  const body = scaled({ kind: 'paint', color: '#d9dcdc', color2: '#b5b9ba', tile: 1, roughness: 0.45, metalness: 0.3, wear: 0.05, dirt: 0.1 }, 1, 1), handle = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 1, roughness: 0.3 });
  // szafki: przegrody z drzwiczkami na zawiasach (otwierają się — w środku zapas szkła), cokół
  box(W - 0.04, 0.1, D - 0.12, new THREE.MeshStandardMaterial({ color: 0x202325, roughness: 0.8 }), 0, 0.05, -0.04);   // cokół
  const nDoor = 5, dw = (W - 0.06) / nDoor, cupboards = [];
  for (let i = 0; i < nDoor; i++) {
    const x = -W / 2 + 0.03 + dw * (i + 0.5), cb = cupboard({ w: dw - 0.004, h: top - 0.14, d: D - 0.08 });
    cb.group.position.set(x, 0.1, D / 2 - 0.05 - (D - 0.08) / 2); group.add(cb.group); cupboards.push({ ...cb, x, y: 0.1, z: cb.group.position.z });
  }
  void body; void handle;
  // nadstawka: słupki i dwie półki ze szkła hartowanego (grubość 8 mm)
  const alu = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 1, roughness: 0.35 }), z0 = -D / 2 + 0.13, shelves = [top + 0.36, top + 0.7];
  for (const x of [-W / 2 + 0.05, -W / 6, W / 6, W / 2 - 0.05]) box(0.03, 0.78, 0.03, alu, x, top + 0.39, -D / 2 + 0.03);
  const shelfGlass = new THREE.MeshPhysicalMaterial({ color: 0xbfe0d8, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35, depthWrite: false });
  for (const y of shelves) { const s = box(W - 0.06, 0.008, 0.24, shelfGlass, 0, y - 0.004, z0); s.castShadow = false; s.userData.doctorOk = 'seethrough'; for (const sx of [-1, 1]) box(0.02, 0.02, 0.24, alu, sx * (W / 2 - 0.05), y - 0.018, z0); box(W - 0.06, 0.02, 0.015, alu, 0, y - 0.018, -D / 2 + 0.02); }
  // zawór gazowy: rura z blatu, kurek z dźwignią (żółta — gaz)
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3 }), tapX = 0.95, tapZ = -D / 2 + 0.2;
  box(0.012, 0.1, 0.012, brass, tapX, top + 0.05, tapZ).geometry = new THREE.CylinderGeometry(0.007, 0.009, 0.1, 16);
  const lever = box(0.06, 0.008, 0.012, new THREE.MeshStandardMaterial({ color: 0xe8c21a, roughness: 0.4 }), tapX + 0.02, top + 0.1, tapZ);
  lever.userData.moves = true;   // obraca się z zaworem gazu (nie scalać)
  const spigot = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.04, 12), brass); spigot.rotation.x = Math.PI / 2; spigot.position.set(tapX, top + 0.08, tapZ + 0.02); group.add(spigot);
  return { group, top, size: [W, D], shelves, shelfZ: z0, tap: new THREE.Vector3(tapX, top + 0.08, tapZ + 0.04), lever, cupboards };
}
