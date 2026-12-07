// Strandbeest — wygląd (Three.js) z danych modelu (strandbeest.js). Każda bryła fizyki ma swoją grupę: rury PCV
// kończą się tulejkami na sworzniach, stalowe sworznie przechodzą przez tulejki wszystkich warstw, stopy mają gumowe
// nakładki, wał korbowy niesie dwa wirniki Savoniusa (łopaty z blachy aluminiowej, tarcze ze sklejki).
// buildStrandbeestMeshes(model) → { root, groups: { key → Group (pozycja = środek masy bryły) }, hitboxes: Group }
import * as THREE from '../../../../vendor/three/three.module.js';
import { makeMaterial, PRESETS } from '../../../render/materials/matkit.js';
import { TUBE_R, FOOT } from './strandbeest.js';

let MATS = null;
export function strandbeestMaterials() {
  if (MATS) return MATS;
  const mk = (d, res = 256) => makeMaterial(d, { res }).material;
  MATS = {
    pvc: mk({ kind: 'paint', color: '#e6d7a2', color2: '#cdbd8c', tile: 1, roughness: 0.42, metalness: 0, wear: 0, dirt: 0.12, rust: 0 }),
    frame: mk({ kind: 'paint', color: '#d9cf9e', color2: '#b8ad80', tile: 1, roughness: 0.45, metalness: 0, wear: 0, dirt: 0.18, rust: 0 }),
    steel: mk(PRESETS.brushed), alu: mk(PRESETS.aluminium),
    ply: mk({ kind: 'wood', color: '#c9a77a', color2: '#8c6a45', tile: 1, roughness: 0.8, metalness: 0, planks: 1, grain: 0.8, wear: 0.1, dirt: 0.15 }),
    rubber: mk({ kind: 'paint', color: '#272421', color2: '#1a1816', tile: 1, roughness: 0.95, metalness: 0, wear: 0, dirt: 0.3, rust: 0 }),
  };
  MATS.alu.side = THREE.DoubleSide;
  return MATS;
}

const Y = new THREE.Vector3(0, 1, 0);
// rura między punktami a, b (lokalnie), promień r, skrócona o cut na obu końcach; UV w metrach
function tube(a, b, r, mat, cut = 0, seg = 12) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length() - 2 * cut;
  if (L <= 0.002) return null;
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1, false), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * r / (mat.userData.tile || 1), uv.getY(i) * L / (mat.userData.tile || 1));
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, d.normalize()); return m;
}
// walec osią wzdłuż z
function zCyl(p, r, len, mat, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2), mat); m.position.set(...p); m.castShadow = m.receiveShadow = true; return m;
}

export function buildStrandbeestMeshes(model) {
  const M = strandbeestMaterials(), root = new THREE.Group(), groups = {}, hitboxes = new THREE.Group();
  root.name = 'Strandbeest'; hitboxes.name = 'Hitboksy'; hitboxes.visible = false;
  const EYE = 0.024, EYE_L = 0.03;
  for (const p of model.parts) {
    const g = new THREE.Group(); g.name = p.key; g.position.set(...p.x); groups[p.key] = g; root.add(g);
    const loc = (w) => [w[0] - p.x[0], w[1] - p.x[1], w[2] - p.x[2]];
    if (p.kind === 'leg') {
      for (const [a, b] of p.segs) { const t = tube(loc(a), loc(b), TUBE_R, M.pvc, EYE * 0.8); if (t) { t.name = `${p.key} rura`; g.add(t); } }
      p.jointPts.forEach((q, i) => {
        if (p.n === 'low' && i === 2) {   // stopa: gumowa nakładka (kula spłaszczona) na końcu rury
          const f = new THREE.Mesh(new THREE.SphereGeometry(FOOT.r, 20, 12).scale(1, 0.8, 1), M.rubber); f.position.set(...loc(q)); f.castShadow = true; f.name = `${p.key} stopa`; g.add(f);
          return;
        }
        const e = zCyl(loc(q), EYE, EYE_L, M.pvc); e.name = `${p.key} tulejka`; g.add(e);
      });
    } else if (p.kind === 'frame') {
      for (const [a, b, s] of p.segs) { const t = tube(loc(a), loc(b), s.D / 2, s.D < 0.03 ? M.steel : M.frame); if (t) { t.name = s.D < 0.03 ? 'oś B' : 'rama'; if (s.D < 0.03) t.userData.clashWith = ['.up', '.c']; g.add(t); } }   // oś B: na niej obracają się trójkąty górne i pręty c
      for (const z of p.bearings) {   // oprawy łożysk UCP na ramach czołowych
        const hb = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.04), M.steel); hb.position.set(p.axisPt[0] - p.x[0], p.axisPt[1] - p.x[1], z - p.x[2]);
        hb.name = 'oprawa łożyska'; hb.userData.clashWith = ['crank']; hb.castShadow = true; g.add(hb);
      }
    } else if (p.kind === 'crank') {
      for (const [a, b, s, kind] of p.segs) {
        const t = tube(loc(a), loc(b), s.D / 2, M.steel); if (!t) continue;
        t.name = kind === 'pin' ? 'czop korbowy' : kind === 'web' ? 'ramię korby' : 'czop główny wału';
        if (kind === 'pin') t.userData.clashWith = ['.j', '.k'];   // pręty j i k obracają się na czopie
        g.add(t);
      }
      const ax = p.axisPt;
      for (const bk of p.buckets) {   // łopata: półwalec z blachy; θ walca Three.js → kąt w płaszczyźnie x-y: θ − π/2
        const a0 = bk.segs[0].a0, geo = new THREE.CylinderGeometry(bk.rb, bk.rb, bk.w, 24, 1, true, a0 + Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
        const m = new THREE.Mesh(geo, M.alu); m.position.set(ax[0] + bk.cx - p.x[0], ax[1] - p.x[1], bk.zc - p.x[2]); m.castShadow = m.receiveShadow = true; m.name = 'łopata wirnika'; g.add(m);
      }
      for (const zc of [...new Set(p.buckets.map((b) => b.zc))]) for (const s of [-1, 1]) {
        const d = zCyl([ax[0] - p.x[0], ax[1] - p.x[1], zc + s * (p.rotorW / 2 + 0.003) - p.x[2]], p.rotorR, 0.006, M.ply, 40); d.name = 'tarcza wirnika'; g.add(d);
      }
    }
    // hitboksy (podgląd)
    for (const c of p.colliders) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(c.r, 12, 8), new THREE.MeshBasicMaterial({ color: c.foot ? 0x3ad06a : 0xf2c14e, wireframe: true }));
      h.position.set(...c.p); h.userData.part = p.key; h.userData.local = loc(c.p); hitboxes.add(h);
    }
  }
  // sworznie: stal Ø 12 mm przez tulejki wszystkich warstw (w grupie pierwszej bryły połączenia)
  const byKey = Object.fromEntries(model.parts.map((p) => [p.key, p]));
  const jz = (part, p) => { if (!part.jointPts) return null; let best = null, bd = 1e9; for (const q of part.jointPts) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = q[2]; } } return best; };
  // jeden sworzeń na staw (np. w F spotykają się k, c i trójkąt dolny); w C i B sworzniem jest czop korby i oś B ramy
  const joints = new Map();
  for (const pn of model.pins) {
    if (pn.a === 'frame' || pn.a === 'crank') continue;
    const k = `${byKey[pn.b].leg}:${pn.p[0].toFixed(4)}:${pn.p[1].toFixed(4)}`, j = joints.get(k) || { p: pn.p, host: pn.b, zs: [], keys: new Set() };
    for (const key of [pn.a, pn.b]) { const z = jz(byKey[key], pn.p); if (z != null) j.zs.push(z); j.keys.add(key); }
    joints.set(k, j);
  }
  for (const j of joints.values()) {
    const host = byKey[j.host], z0 = Math.min(...j.zs) - EYE_L / 2 - 0.006, z1 = Math.max(...j.zs) + EYE_L / 2 + 0.006;
    const b = zCyl([j.p[0] - host.x[0], j.p[1] - host.x[1], (z0 + z1) / 2 - host.x[2]], 0.006, z1 - z0, M.steel, 10);
    b.name = 'sworzeń'; b.userData.clashWith = [...j.keys]; groups[j.host].add(b);   // przechodzi tylko przez tulejki brył tego stawu
  }
  root.add(hitboxes);
  return { root, groups, hitboxes };
}
