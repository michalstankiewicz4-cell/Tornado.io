// Imadło do piły do kamienia (sanki z dwiema szczękami): kamień ściskany z boków, równolegle do tarczy, szczękami
// z gumowymi nakładkami; śruba z gwintem lewym i prawym (szczęki zbliżają się symetrycznie — kamień zostaje nad
// szczeliną), korbka z prawej; śruba i dwa uchwyty do pchania nad kamieniem z tyłu (od operatora), wyżej niż tarcza —
// dłonie daleko od tarczy. Stopki szczęk ślizgają się po stole po obu stronach szczeliny.
// Układ: jak stół piły (x w poprzek, z wzdłuż posuwu, y w górę), początek — środek kamienia na blacie (y = blat).
//
// makeSawVise({ halfW, cy, mats }) → { group, setOpen(d), setCrank(a), knobs: { L, R }, crankKnob, jawGap }
//   halfW — połowa szerokości kamienia (szczęki dotykają przy d = 0), cy — wysokość środka kamienia nad blatem
import * as THREE from '../../../vendor/three/three.module.js';
import { worldUV } from './stone-saw.js';

export const VISE = { jawH: 0.04, jawL: 0.06, jawT: 0.012, pad: 0.004, postZ: 0.065, barY: 0.125, pitch: 0.0015, crankR: 0.045 };

export function makeSawVise({ halfW = 0.045, cy = 0.04, mats = {} } = {}) {
  const alu = mats.alu || new THREE.MeshStandardMaterial({ color: 0xc9cdd1, roughness: 0.35, metalness: 1 });
  const steel = mats.steel || new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.3, metalness: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1c1d, roughness: 0.9 }), black = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.4 });
  const group = new THREE.Group(); group.name = 'sawVise';
  const add = (geo, m, x, y, z, parent, name) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.name = name; parent.add(o); return o; };
  const box = (w, h, d, m, x, y, z, parent, name) => add(worldUV(new THREE.BoxGeometry(w, h, d), 0.2), m, x, y, z, parent, name);
  const V = VISE, jy = Math.max(V.jawH / 2 + 0.006, cy);
  const sides = {};
  for (const sx of [-1, 1]) {
    // szczęka z prawej (sx = 1) i z lewej: stopka na blacie, szczęka, nakładka gumowa, słupek do śruby, uchwyt
    const g = new THREE.Group(); g.name = sx > 0 ? 'jawR' : 'jawL'; group.add(g);
    box(0.04, 0.006, V.jawL + V.postZ + 0.02, alu, sx * 0.02, 0.003, (V.postZ + 0.02) / 2 - 0.01, g, 'viseFoot');
    box(V.jawT, V.jawH, V.jawL, alu, sx * V.jawT / 2, jy, 0, g, 'viseJaw');
    box(0.0012, V.jawH * 0.8, V.jawL * 0.9, rubber, sx * -0.0006, jy, 0, g, 'visePad');
    box(0.014, V.barY - 0.004, 0.014, alu, sx * 0.012, (V.barY + 0.004) / 2, V.postZ, g, 'visePost');
    // rozpórka szczęka–słupek
    box(0.008, 0.008, V.postZ - V.jawL / 2, alu, sx * 0.012, jy, (V.postZ + V.jawL / 2) / 2, g, 'viseBrace');
    // uchwyt do pchania na słupku (gałka)
    const k = add(new THREE.SphereGeometry(0.016, 20, 14), black, sx * 0.012, V.barY + 0.03, V.postZ, g, 'viseKnob');
    add(new THREE.CylinderGeometry(0.005, 0.005, 0.03, 12), steel, sx * 0.012, V.barY + 0.012, V.postZ, g, 'viseKnobStem');
    const top = new THREE.Object3D(); top.position.set(sx * 0.012, V.barY + 0.046, V.postZ); g.add(top);
    sides[sx] = { g, knob: k, top };
  }
  // śruba (gwint lewy i prawy) przez oba słupki; długość na pełne rozwarcie
  const screwL = 2 * (halfW + 0.06) + 0.08;
  const screw = add(new THREE.CylinderGeometry(0.005, 0.005, screwL, 16).rotateZ(Math.PI / 2), steel, 0, V.barY, V.postZ, group, 'viseScrew');
  // korbka: ramię i gałka na końcu śruby z prawej
  const crank = new THREE.Group(); crank.position.set(screwL / 2 + 0.004, V.barY, V.postZ); crank.name = 'viseCrank'; group.add(crank);
  add(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 16).rotateZ(Math.PI / 2), steel, 0, 0, 0, crank, 'crankHub');
  box(0.006, V.crankR, 0.01, steel, 0.006, V.crankR / 2, 0, crank, 'crankArm');
  add(new THREE.CylinderGeometry(0.007, 0.007, 0.03, 14).rotateZ(Math.PI / 2), black, 0.024, V.crankR, 0, crank, 'crankKnob');
  const crankKnob = new THREE.Object3D(); crankKnob.position.set(0.024, V.crankR, 0); crank.add(crankKnob);
  let open = 0.02;
  const api = {
    group, knobs: { L: sides[-1].top, R: sides[1].top }, crankKnob, screw,
    get open() { return open; },
    // rozwarcie: każda szczęka o d od kamienia (0 — dotyka, ujemne — dociśnięta: guma ugięta)
    setOpen(d) { open = d; for (const sx of [-1, 1]) sides[sx].g.position.x = sx * (halfW + Math.max(-0.0015, d)); },
    // korbka: kąt (rad); skok gwintu 1,5 mm na obrót, gwint lewy i prawy — szczęki ruszają się o skok na obrót każda
    setCrank(a) { crank.rotation.x = a; },
  };
  api.setOpen(open);
  return api;
}
