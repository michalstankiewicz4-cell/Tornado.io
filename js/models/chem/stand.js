// Statyw laboratoryjny i uchwyty (ChemKit): podstawa żeliwna 200 × 130 mm (malowana), pręt stalowy Ø 12 × 600 mm,
// łącznik krzyżowy (aluminium, dwie śruby motylkowe) — przesuwany po pręcie i obracany wokół niego; do łącznika:
// łapa uniwersalna (trzy palce wyłożone korkiem, rozwarcie dopasowane do chwytanego naczynia), łapa do biuret
// (podwójna, sprężynowa), pierścień Ø 100 mm (z siatką — podstawka nad palnikiem).
// createStand() → { group, rodTop (y), rodAt: Vector3 (lokalnie) }; attachment(kind, { grip }) → { group, reach }
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial } from '../../render/materials/matkit.js';

let M = null;
function mats() {
  if (M) return M;
  M = {
    base: makeMaterial({ kind: 'paint', color: '#2f4a63', color2: '#1d2d3c', tile: 0.3, roughness: 0.5, metalness: 0.35, wear: 0.2, dirt: 0.15 }).material,
    rod: new THREE.MeshStandardMaterial({ color: 0xd4d8dc, metalness: 1, roughness: 0.18 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xb9bdc1, metalness: 1, roughness: 0.38 }),
    knob: new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.55 }),
    cork: new THREE.MeshStandardMaterial({ color: 0xa27a4e, roughness: 0.95 }),
    vinyl: new THREE.MeshStandardMaterial({ color: 0x2f6fb2, roughness: 0.6 }),
    wire: new THREE.MeshStandardMaterial({ color: 0x8a8e92, metalness: 1, roughness: 0.45 }),
  };
  return M;
}
const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

export const ROD = { x: 0, z: -0.045, h: 0.6, r: 0.006 };   // pręt przy tylnej krawędzi podstawy
export function createStand() {
  const m = mats(), group = new THREE.Group(); group.name = 'Statyw';
  const sh = new THREE.Shape(), w = 0.13, l = 0.2, r = 0.012;
  sh.moveTo(-w / 2 + r, -l / 2); sh.lineTo(w / 2 - r, -l / 2); sh.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r); sh.lineTo(w / 2, l / 2 - r); sh.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2); sh.lineTo(-w / 2 + r, l / 2); sh.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r); sh.lineTo(-w / 2, -l / 2 + r); sh.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
  const base = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, 0.002, 0.025), m.base);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(ROD.r, ROD.r, ROD.h, 24), m.rod); rod.position.set(ROD.x, ROD.h / 2 + 0.012, ROD.z);
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 6), m.rod); nut.position.set(ROD.x, 0.016, ROD.z);
  group.add(shadow(base), shadow(rod), shadow(nut));
  return { group, rodTop: ROD.h + 0.012, rodAt: new THREE.Vector3(ROD.x, 0, ROD.z) };
}

// łącznik krzyżowy: kostka z otworem na pręt statywu (pionowo) i na pręt uchwytu (poziomo, wzdłuż +x)
function boss() {
  const m = mats(), g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.036, 0.024), m.alu); body.position.x = 0.004; g.add(body);
  for (const [x, y, z, rx, rz] of [[0.004, 0, 0.018, Math.PI / 2, 0], [0.004, 0.024, 0, 0, 0]]) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.014, 10), m.rod); sc.position.set(x, y, z); sc.rotation.set(rx, 0, rz); g.add(sc);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.006), m.knob); wing.position.set(x, y + (rz || rx ? 0 : 0.008), z + (rx ? 0.008 : 0)); if (rx) wing.rotation.x = Math.PI / 2; g.add(wing);
  }
  return shadow(g);
}

// uchwyt na łączniku; grip — średnica chwytanego naczynia (m); reach — odległość środka chwytu od osi pręta
export const ATTACH = {
  clamp: { name: 'Łapa uniwersalna', nameEn: 'Universal clamp', reach: 0.15 },
  burette: { name: 'Łapa do biuret', nameEn: 'Burette clamp', reach: 0.085 },
  ring: { name: 'Pierścień z siatką', nameEn: 'Ring with gauze', reach: 0.12 },
};
export function attachment(kind, { grip = 0.03 } = {}) {
  const m = mats(), group = new THREE.Group(), A = ATTACH[kind];
  group.add(boss());
  const arm = (len, r = 0.005) => { const a = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16).rotateZ(Math.PI / 2), m.rod); a.position.x = 0.02 + len / 2; return shadow(a); };
  if (kind === 'clamp') {
    // ramię Ø 10 mm, potem trzy palce: dwa z jednej strony, jeden z drugiej, śruba ściskająca
    const reach = A.reach, gr = Math.max(0.006, grip / 2); group.add(arm(reach - gr - 0.032));   // koniec ramienia w środku widełek
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.012), m.alu); fork.position.x = reach - gr - 0.012; group.add(shadow(fork));
    const finger = (side, dy) => {
      const pts = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 0.62; pts.push(new THREE.Vector3(reach + Math.sin(a) * (gr + 0.004) * 1 - 0.0 , dy, side * (gr + 0.004) * Math.cos(a) * 1)); }
      pts.unshift(new THREE.Vector3(reach - gr - 0.006, dy, side * 0.004));
      const c = new THREE.CatmullRomCurve3(pts), f = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.0022, 8), m.alu); group.add(shadow(f));
      const pad = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(3)), 16, 0.0032, 8), m.cork); group.add(shadow(pad));
      for (const q of [pts[3], pts[pts.length - 1]]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 6), m.cork); e.position.copy(q); group.add(shadow(e)); }   // zaokrąglone końce okładziny
    };
    finger(1, 0.007); finger(1, -0.007); finger(-1, 0);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.03, 10), m.rod); screw.rotation.x = Math.PI / 2; screw.position.set(reach - gr - 0.012, 0, -0.018); group.add(screw);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 16), m.knob); knob.rotation.x = Math.PI / 2; knob.position.set(reach - gr - 0.012, 0, -0.034); group.add(shadow(knob));
  } else if (kind === 'burette') {
    // podwójna: krótkie ramię, belka poprzeczna i dwie pary sprężynujących szczęk po bokach (biurety po obu stronach)
    group.add(arm(0.045));
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.016, 0.09), m.alu); bar.position.x = A.reach - grip / 2 - 0.014; group.add(shadow(bar));   // belka za wewnętrznymi szczękami (biureta przechodzi obok)
    for (const s of [-1, 1]) for (const k of [-1, 1]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.014, 0.024), m.vinyl); j.position.set(A.reach + k * (grip / 2 + 0.002), 0, s * 0.032); group.add(shadow(j));
      if (k > 0) { const x0 = A.reach - grip / 2 - 0.004, x1 = A.reach + grip / 2 + 0.004, side = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.014, 0.002), m.alu); side.position.set((x0 + x1) / 2, 0, s * 0.045); group.add(shadow(side)); }   /* bok szczęki: zewnętrzna szczęka na belce, z boku biurety */ const sp = new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.0008, 6, 12), m.rod); sp.position.set(A.reach - 0.01, 0.009, s * 0.032); group.add(sp); }
  } else {
    // pierścień: drut Ø 5 mm, średnica 100 mm, ramię; siatka z ceramicznym środkiem
    group.add(arm(A.reach - 0.05 - 0.02));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.0025, 10, 48).rotateX(Math.PI / 2), m.wire); ring.position.x = A.reach; group.add(shadow(ring));
    const net = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.001, 0.12), new THREE.MeshStandardMaterial({ color: 0x8e9296, metalness: 0.7, roughness: 0.5, transparent: true, opacity: 0.55 })); net.position.set(A.reach, 0.003, 0); net.userData.doctorOk = 'seethrough'; group.add(net);
    const cer = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.0016, 40), new THREE.MeshStandardMaterial({ color: 0xd6d1c6, roughness: 0.95, emissive: 0xff3a08, emissiveIntensity: 0 })); cer.position.set(A.reach, 0.0038, 0); cer.receiveShadow = true; group.add(cer); group.userData.ceramic = cer;
  }
  return { group, reach: A.reach };
}
