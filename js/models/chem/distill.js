// Zestaw do destylacji i drobny sprzęt (ChemKit):
// - podstawka korkowa pod kolbę okrągłodenną;
// - nasadka destylacyjna (pionowa rura z odejściem bocznym 75°), chłodnica Liebiga (rura wewnętrzna Ø 12 mm
//   w płaszczu wodnym Ø 32 mm, 300 mm, króćce z wężami: woda wchodzi dołem, wychodzi górą), przedłużacz zagięty
//   w dół nad odbieralnik; tryb zwrotny — chłodnica pionowo na szyjce;
// - sączek z bibuły (stożek złożony na ćwiartkę: z jednej strony trzy warstwy) do lejka;
// - łuczywko (drewienko sosnowe 150 × 3 × 3 mm, zwęglony koniec).
// buildDistill({ neck, dir, mode, water }) → { group, end (punkt skapywania), inner: [punkty rury wewnętrznej] }
import * as THREE from '../../../vendor/three/three.module.js';
import { glassMat } from './glassware.js';

const glassPair = (geo, g, ro = [10, 14]) => { const b = new THREE.Mesh(geo, glassMat('clear', THREE.BackSide)), f = new THREE.Mesh(geo, glassMat('clear', THREE.FrontSide)); b.renderOrder = ro[0]; f.renderOrder = ro[1]; b.userData.doctorOk = f.userData.doctorOk = ['clash', 'seethrough', 'zfight']; g.add(b, f); };
const tubeAlong = (a, b, r, seg = 24) => new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, seg, false);

export function corkRing() {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 12, 36).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: 0.95 }));
  m.position.y = 0.006; m.castShadow = true; m.receiveShadow = true; return m;
}

// neck — środek wylotu szyjki (świat), dir — kierunek poziomy do odbieralnika, mode 'distill' | 'reflux'
// zaokrąglone końce węży z wodą chłodzącą
const END = new THREE.SphereGeometry(1, 12, 8);
const capEnds = (m, curve, r) => { for (const t of [0, 1]) { const s = new THREE.Mesh(END, m.material); s.scale.setScalar(r); s.position.copy(curve.getPoint(t)); s.userData.doctorOk = 'clash'; m.add(s); } return m; };
export function buildDistill({ neck, dir, mode = 'distill', water = true }) {
  const g = new THREE.Group(), d = dir.clone().setY(0).normalize(), hoseM = new THREE.MeshStandardMaterial({ color: 0x2f66b8, roughness: 0.55 });
  const jacketWater = new THREE.MeshPhysicalMaterial({ color: 0xcfe9f5, roughness: 0.05, transmission: 0, transparent: true, opacity: water ? 0.22 : 0, depthWrite: false });
  const inner = []; let end, cA, cB, colTop = null;
  // kolumna Vigreux (destylacja frakcyjna): pionowa rura 25 cm z wgłębieniami (kolce skierowane do środka), na niej nasadka
  if (mode === 'column') {
    colTop = neck.clone().add(new THREE.Vector3(0, 0.25, 0)); glassPair(tubeAlong(neck, colTop, 0.011), g);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) {
      const a = k / 4 * Math.PI * 2 + (i % 2) * Math.PI / 4, y = 0.03 + i * 0.024, w = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const p0 = neck.clone().add(new THREE.Vector3(0, y, 0)).addScaledVector(w, 0.0105), p1 = p0.clone().addScaledVector(w, -0.006).add(new THREE.Vector3(0, -0.003, 0));
      glassPair(tubeAlong(p0, p1, 0.0016, 8), g, [11, 15]);
    }
    inner.push(neck.clone(), colTop.clone()); neck = colTop.clone();
  }
  if (mode === 'reflux') {
    cA = neck.clone().add(new THREE.Vector3(0, 0.03, 0)); cB = cA.clone().add(new THREE.Vector3(0, 0.3, 0));
    glassPair(tubeAlong(neck, cA, 0.009), g); inner.push(cB.clone(), cA.clone(), neck.clone()); end = neck.clone();
  } else {
    // nasadka: pion 7 cm, boczne odejście w dół pod kątem 15° od poziomu
    const top = neck.clone().add(new THREE.Vector3(0, 0.075, 0)), arm0 = neck.clone().add(new THREE.Vector3(0, 0.055, 0)), slope = new THREE.Vector3(d.x * Math.cos(0.26), -Math.sin(0.26), d.z * Math.cos(0.26));
    glassPair(tubeAlong(neck, top, 0.0095), g);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 20), new THREE.MeshStandardMaterial({ color: 0x2b2e31, roughness: 0.5 })); cap.position.copy(top).add(new THREE.Vector3(0, 0.004, 0)); g.add(cap);
    cA = arm0.clone().addScaledVector(slope, 0.05); glassPair(tubeAlong(arm0, cA, 0.0075), g);
    cB = cA.clone().addScaledVector(slope, 0.3);
    const bend = cB.clone().addScaledVector(slope, 0.03); glassPair(tubeAlong(cB, bend, 0.0075), g);
    end = bend.clone().add(new THREE.Vector3(0, -0.05, 0)); glassPair(tubeAlong(bend, end, 0.0065), g);
    inner.push(arm0.clone(), cA.clone(), cB.clone(), bend.clone(), end.clone());
  }
  // chłodnica: rura wewnętrzna i płaszcz z wodą, króćce i węże
  const axis = cB.clone().sub(cA).normalize();
  glassPair(tubeAlong(cA, cB, 0.006), g, [11, 15]);
  glassPair(tubeAlong(cA.clone().addScaledVector(axis, 0.02), cB.clone().addScaledVector(axis, -0.02), 0.016, 32), g, [9, 16]);
  const wj = new THREE.Mesh(tubeAlong(cA.clone().addScaledVector(axis, 0.022), cB.clone().addScaledVector(axis, -0.022), 0.0152, 24), jacketWater); wj.renderOrder = 13; wj.userData.doctorOk = ['clash', 'seethrough']; g.add(wj);
  const side = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0)); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
  const low = mode === 'reflux' ? cA.clone().addScaledVector(axis, 0.04) : cB.clone().addScaledVector(axis, -0.04), high = mode === 'reflux' ? cB.clone().addScaledVector(axis, -0.04) : cA.clone().addScaledVector(axis, 0.04);
  for (const [p, out] of [[low, 1], [high, -1]]) {
    const n0 = p.clone().addScaledVector(side, 0.016), n1 = p.clone().addScaledVector(side, 0.03); glassPair(tubeAlong(n0, n1, 0.004), g);
    const floorY = Math.min(neck.y, end.y) - 0.15, c = new THREE.CatmullRomCurve3([n1, n1.clone().addScaledVector(side, 0.04).add(new THREE.Vector3(0, -0.02, 0)), n1.clone().addScaledVector(side, 0.08).setY(floorY + 0.05), n1.clone().addScaledVector(side, 0.1 + out * 0.03).setY(floorY)]);
    const h = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.0045, 10), hoseM); h.castShadow = true; g.add(capEnds(h, c, 0.0045));
  }
  return { group: g, end, inner, axis, colTop };
}

// sączek: stożek 60° z bibuły w lejku (r — promień górny, h — wysokość)
let PAPER = null;
export function filterPaper(r, h) {
  if (!PAPER) PAPER = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.95, side: THREE.DoubleSide });   // bibuła: matowa, biała
  const pts = []; for (let i = 0; i <= 12; i++) { const y = h * i / 12; pts.push(new THREE.Vector2(Math.max(1e-4, r * y / h), y)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), PAPER); m.userData.doctorOk = 'clash';
  const fold = new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x * 0.985, p.y)), 12, -0.4, Math.PI / 2), PAPER); fold.userData.doctorOk = 'clash';   // trzy warstwy z jednej strony
  const g = new THREE.Group(); g.add(m, fold); return g;
}

// łuczywko: drewienko i zwęglony koniec (żar), płomień z prostego stożka (świeci, migocze)
export function splint() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xd7b98a, roughness: 0.8 });
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.15, 0.003), wood); stick.position.y = 0.075; g.add(stick);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.0034, 0.012, 0.0034), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.9, emissive: 0xff4a10, emissiveIntensity: 0 })); tip.position.y = 0.0058; g.add(tip);   // żar sięga 0,2 mm poza koniec drewienka (bez wspólnej ścianki)
  const fm = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.022, 16, 1, true).translate(0, 0.011, 0), fm); flame.position.y = -0.001; flame.renderOrder = 22; flame.visible = false; g.add(flame);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); flash.renderOrder = 23; flash.scale.setScalar(0.005); flash.visible = false; g.add(flash);   // rozbłysk tylko przy „pyknięciu”
  const light = new THREE.PointLight(0xff9a40, 0, 0.6, 2); g.add(light);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o !== flame && o !== flash; o.userData.doctorOk = 'clash'; } });
  let t = 0, pop = 0;
  // state: 'cold' | 'burning' | 'glowing'; boost — mocniej w tlenie
  function update(dt, state, boost = 1) {
    t += dt; flame.visible = state === 'burning'; tip.material.emissiveIntensity = state === 'glowing' ? 1.2 + 0.5 * Math.sin(t * 7) : state === 'burning' ? 2 : 0;
    if (flame.visible) { const s = (1 + 0.15 * Math.sin(t * 31) + 0.1 * Math.sin(t * 17)) * boost; flame.scale.set(s, s * (0.9 + 0.2 * Math.sin(t * 23)), s); fm.color.setHex(boost > 1.3 ? 0xfff0c0 : 0xffa040); }
    light.intensity = state === 'burning' ? 0.15 * boost : state === 'glowing' ? 0.03 : 0;
    flash.visible = pop > 0;
    if (pop > 0) { pop = Math.max(0, pop - dt * 4); flash.scale.setScalar(0.005 + (1 - pop) * 0.03); flash.material.opacity = pop; light.intensity += pop * 1.5; }
  }
  // płomień zawsze ku górze (w świecie), niezależnie od nachylenia łuczywka
  const q = new THREE.Quaternion();
  function upright() { g.getWorldQuaternion(q); flame.quaternion.copy(q.invert()); }
  return { group: g, update, upright, pop() { pop = 1; } };
}
