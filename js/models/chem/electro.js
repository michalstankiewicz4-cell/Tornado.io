// Sprzęt elektrochemiczny (ChemKit): elektroda (pasek blachy 12 × 1 × 90 mm z metalu albo pręt grafitowy Ø 6 mm × 100 mm)
// z krokodylkiem, przewód (miedź w izolacji PVC Ø 3 mm, czerwony albo czarny), multimetr cyfrowy (woltomierz / amperomierz,
// wyświetlacz LCD), zasilacz laboratoryjny 0–30 V (wyświetlacze napięcia i prądu, pokrętło), klucz elektrolityczny
// (rurka szklana w kształcie U, Ø 10 mm, wypełniona żelem z KNO₃, korki z waty).
// electrode(kind, col) → { group, tip (punkt dolnego końca, lokalnie), clip (punkt zacisku, lokalnie), setColor(rgb, rough) }
// meter() / supply() → { group, setText(...), plus, minus (punkty gniazd, lokalnie) }; bridge(span, depth) → group
// wire(points, color) → mesh (rurka po krzywej przez punkty, świat)
import * as THREE from '../../../vendor/three/three.module.js';
import { glassMat } from './glassware.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
export const ELECTRODE = { L: 0.09, W: 0.012, T: 0.001, rodR: 0.003, rodL: 0.1 };
export function electrode(kind, col = [0.8, 0.8, 0.8]) {
  const g = new THREE.Group(), graphite = kind === 'C';
  const mat = graphite ? std({ color: 0x1c1c1e, roughness: 0.55, metalness: 0.2 }) : std({ color: new THREE.Color(...col), roughness: 0.3, metalness: 1 });
  const body = graphite ? new THREE.Mesh(new THREE.CylinderGeometry(ELECTRODE.rodR, ELECTRODE.rodR, ELECTRODE.rodL, 20).translate(0, ELECTRODE.rodL / 2, 0), mat)
    : new THREE.Mesh(new THREE.BoxGeometry(ELECTRODE.W, ELECTRODE.L, ELECTRODE.T).translate(0, ELECTRODE.L / 2, 0), mat);
  body.castShadow = true; g.add(body);
  const H = graphite ? ELECTRODE.rodL : ELECTRODE.L;
  // krokodylek: dwie szczęki ze stali, osłona z PVC
  const steel = std({ color: 0xb8bcc0, metalness: 1, roughness: 0.35 });
  for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.0015), steel); j.position.set(0, H - 0.004, s * 0.0022); j.castShadow = true; g.add(j); }
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0055, 0.03, 16), std({ color: 0x9a1a14, roughness: 0.6 })); boot.position.y = H + 0.02; g.add(boot);
  g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = 'clash'; });
  return { group: g, body, tip: new THREE.Vector3(0, 0, 0), clip: new THREE.Vector3(0, H + 0.035, 0), height: H,
    setColor(rgb, rough = 0.3, metal = 1) { if (graphite) return; mat.color.setRGB(...rgb); mat.roughness = rough; mat.metalness = metal; } };
}
// wyświetlacz LCD na płótnie (cyfry 7-segmentowe w stylu, ciemne na szarozielonym)
function lcd(w, h) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  let last = '';
  const set = (txt, unit = '') => { const k = txt + unit; if (k === last) return; last = k; const g = c.getContext('2d'); g.fillStyle = '#9fb59a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#1b231b'; g.font = '700 62px "IBM Plex Mono", monospace'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(txt, unit ? 196 : 244, 52); if (unit) { g.font = '600 30px "IBM Plex Mono", monospace'; g.textAlign = 'left'; g.fillText(unit, 202, 58); } t.needsUpdate = true; };
  set('0.00'); return { mesh, set };
}
function socket(col) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 16).rotateX(Math.PI / 2), std({ color: col, roughness: 0.5 })); return s; }
// multimetr 90 × 180 × 40 mm, leży nachylony na podpórce
export function meter() {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.035), std({ color: 0xe8b81c, roughness: 0.6 })); body.castShadow = true;
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.165, 0.002), std({ color: 0x26292c, roughness: 0.5 })); face.position.z = 0.0185;
  const d = lcd(0.064, 0.03); d.mesh.position.set(0, 0.052, 0.0197);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 28).rotateX(Math.PI / 2), std({ color: 0x3a3d40, roughness: 0.45 })); knob.position.set(0, -0.005, 0.022);
  const plus = socket(0xc0201a), minus = socket(0x111111); plus.position.set(0.022, -0.062, 0.021); minus.position.set(-0.022, -0.062, 0.021);
  const inner = new THREE.Group(); inner.add(body, face, d.mesh, knob, plus, minus); inner.rotation.x = -1.05; inner.position.y = 0.05; g.add(inner);
  g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = 'clash'; });
  g.updateMatrixWorld(true);
  const wp = (m) => m.getWorldPosition(new THREE.Vector3()).sub(g.position);
  return { group: g, setText: d.set, plus: wp(plus), minus: wp(minus) };
}
// zasilacz laboratoryjny 0–30 V, 3 A: obudowa 120 × 140 × 220 mm, dwa wyświetlacze, pokrętło, gniazda
export function supply() {
  const g = new THREE.Group(), case_ = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.22), std({ color: 0xd8dadc, roughness: 0.5, metalness: 0.2 })); case_.position.y = 0.07; case_.castShadow = true;
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.13, 0.003), std({ color: 0x2b2e31, roughness: 0.6 })); front.position.set(0, 0.07, 0.111);
  const dV = lcd(0.05, 0.02), dA = lcd(0.05, 0.02); dV.mesh.position.set(-0.028, 0.11, 0.1131); dA.mesh.position.set(0.028, 0.11, 0.1131);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 24).rotateX(Math.PI / 2), std({ color: 0x15171a, roughness: 0.4 })); knob.position.set(-0.028, 0.07, 0.118);
  const plus = socket(0xc0201a), minus = socket(0x111111); plus.position.set(0.035, 0.03, 0.115); minus.position.set(0.012, 0.03, 0.115);
  g.add(case_, front, dV.mesh, dA.mesh, knob, plus, minus);
  g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = 'clash'; });
  return { group: g, setText: (v, a) => { dV.set(v, 'V'); dA.set(a, 'A'); }, knob, plus: plus.position.clone(), minus: minus.position.clone() };
}
// klucz elektrolityczny: rurka U (świat: od a do b, ramiona w dół na głębokość depth)
export function bridge(a, b, depth) {
  const top = Math.max(a.y, b.y) + 0.03, mid = a.clone().lerp(b, 0.5).setY(top + 0.015);
  const curve = new THREE.CatmullRomCurve3([a.clone().setY(a.y - depth), a.clone().setY(top), mid, b.clone().setY(top), b.clone().setY(b.y - depth)], false, 'centripetal', 0.2);
  const g = new THREE.Group(), tube = new THREE.TubeGeometry(curve, 60, 0.005, 14, false);
  const back = new THREE.Mesh(tube, glassMat('clear', THREE.BackSide)), front = new THREE.Mesh(tube, glassMat('clear', THREE.FrontSide)); back.renderOrder = 10; front.renderOrder = 14;
  const gel = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.0038, 10, false), new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 0.4, transparent: true, opacity: 0.85 })); gel.renderOrder = 12;
  g.add(back, front, gel); g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = ['clash', 'seethrough', 'zfight']; });
  return g;
}
// przewód: rurka po krzywej (z lekkim zwisem)
// zaokrąglone końce rury (bez nich widać wnętrze otwartego węża)
const END = new THREE.SphereGeometry(1, 12, 8);
const capEnds = (m, curve, r) => { for (const t of [0, 1]) { const s = new THREE.Mesh(END, m.material); s.scale.setScalar(r); s.position.copy(curve.getPoint(t)); s.userData.doctorOk = 'clash'; m.add(s); } return m; };
export function wire(points, color = 0xc0201a, floorY = -Infinity) {
  const pts = []; for (let i = 0; i < points.length - 1; i++) { const a = points[i], b = points[i + 1], m = a.clone().lerp(b, 0.5); m.y = Math.max(floorY + 0.003, Math.min(a.y, b.y) - 0.02 - a.distanceTo(b) * 0.12); pts.push(a, m); } pts.push(points[points.length - 1]);
  const curve = new THREE.CatmullRomCurve3(pts), mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.0016, 8, false), std({ color, roughness: 0.55 })); mesh.castShadow = true; mesh.userData.doctorOk = 'clash';
  return capEnds(mesh, curve, 0.0016);
}
