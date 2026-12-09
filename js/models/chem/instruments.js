// Przyrządy laboratoryjne (ChemKit):
// - termometr laboratoryjny szklany, cieczowy (−10…110 °C, działka 1 °C), Ø 7 mm × 300 mm: bańka i kapilara
//   z czerwonym barwionym alkoholem, mleczna płytka ze skalą; słupek ustawia się z odczytu;
// - kurek biurety (PTFE, niebieski, z kluczykiem obracanym o 90°) i wylot biurety (zwężony kapilarny);
// - korki gumowe dopasowane do szyjki (stożek 1 : 10), z otworem na rurkę; rurka odprowadzająca ze szkła
//   (Ø 6 mm) wygięta po torze: w górę z korka, poziomo, w dół do drugiego naczynia;
// - pęseta ze stali nierdzewnej (120 mm, ramiona z blachy 0,8 mm, karbowane końce) i pipeta Pasteura (szkło, 150 mm,
//   kapilara Ø 1,6 mm, gumowa gruszka) — do przekładania metali.
import * as THREE from '../../../vendor/three/three.module.js';
import { glassMat } from './glassware.js';

/* ---------------- termometr ---------------- */
export const THERMO = { L: 0.3, D: 0.007, tMin: -10, tMax: 110, y0: 0.045, y1: 0.285 };   // skala od y0 do y1 nad końcem bańki
export function thermometer() {
  const group = new THREE.Group(), r = THERMO.D / 2;
  const tube = new THREE.CylinderGeometry(r, r, THERMO.L - 0.012, 20).translate(0, (THERMO.L - 0.012) / 2 + 0.012, 0);
  const cap = new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, THERMO.L, 0);
  const bulbG = new THREE.CapsuleGeometry(0.0028, 0.008, 6, 16).translate(0, 0.007, 0);
  for (const geo of [tube, cap]) { const b = new THREE.Mesh(geo, glassMat('clear', THREE.BackSide)), f = new THREE.Mesh(geo, glassMat('clear', THREE.FrontSide)); b.renderOrder = 16; f.renderOrder = 18; b.userData.doctorOk = f.userData.doctorOk = ['clash', 'seethrough', 'zfight']; group.add(b, f); }
  const red = new THREE.MeshStandardMaterial({ color: 0xc8141e, roughness: 0.25, emissive: 0x300000 });
  const bulb = new THREE.Mesh(bulbG, red); bulb.renderOrder = 17; group.add(bulb);
  // płytka ze skalą (mleczne szkło za kapilarą)
  const c = document.createElement('canvas'); c.width = 128; c.height = 2048; const g = c.getContext('2d');
  g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, 128, 2048); g.fillStyle = '#1a1a1a'; g.strokeStyle = '#1a1a1a';
  const span = THERMO.tMax - THERMO.tMin, py = (t) => 2048 * (1 - (t - THERMO.tMin) / span);
  for (let t = THERMO.tMin; t <= THERMO.tMax; t++) { const p = py(t), L = t % 10 === 0 ? 46 : t % 5 === 0 ? 32 : 20; g.lineWidth = t % 10 === 0 ? 3 : 2; g.beginPath(); g.moveTo(70, p); g.lineTo(70 + L * 0.9, p); g.stroke(); if (t % 10 === 0) { g.font = '600 30px "Space Grotesk", sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(String(t), 64, p); } }
  g.font = '600 22px "Space Grotesk", sans-serif'; g.save(); g.translate(30, 300); g.rotate(-Math.PI / 2); g.fillText('°C', 0, 0); g.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.0042, THERMO.y1 - THERMO.y0).translate(0, (THERMO.y0 + THERMO.y1) / 2, -0.0012), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  plate.renderOrder = 17; plate.userData.doctorOk = 'clash'; group.add(plate);
  const colGeo = new THREE.CylinderGeometry(0.00045, 0.00045, 1, 8).translate(0, 0.5, 0), col = new THREE.Mesh(colGeo, red); col.position.set(0.0012, 0.012, 0.0008); col.renderOrder = 17; group.add(col);
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // ustawia słupek dla temperatury t (°C)
  function set(t) { const f = Math.max(0, Math.min(1, (t - THERMO.tMin) / (THERMO.tMax - THERMO.tMin))), top = THERMO.y0 + (THERMO.y1 - THERMO.y0) * f; col.scale.y = Math.max(0.001, top - 0.012); }
  set(20);
  return { group, set };
}

/* ---------------- kurek i wylot biurety ---------------- */
export function stopcock() {
  const group = new THREE.Group(), g = glassMat('clear', THREE.FrontSide), gb = glassMat('clear', THREE.BackSide);
  const add = (geo, y) => { const b = new THREE.Mesh(geo, gb), f = new THREE.Mesh(geo, g); b.position.y = f.position.y = y; b.renderOrder = 10; f.renderOrder = 14; b.userData.doctorOk = f.userData.doctorOk = ['clash', 'seethrough', 'zfight']; group.add(b, f); };
  add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.025, 16), -0.0125);                 // szyjka pod rurą
  add(new THREE.CylinderGeometry(0.007, 0.006, 0.026, 20).rotateZ(Math.PI / 2), -0.03);  // obudowa kurka (poprzecznie)
  add(new THREE.CylinderGeometry(0.003, 0.0012, 0.07, 14), -0.07);                       // wylot zwężony
  const ptfe = new THREE.MeshStandardMaterial({ color: 0x2c6cc0, roughness: 0.45 });
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0048, 0.034, 20).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf0f0ee, roughness: 0.4 })); plug.position.y = -0.03; group.add(plug);
  const key = new THREE.Group(), handle = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.009), ptfe); handle.position.x = 0; key.add(handle);   // na końcu trzpienia (−17 mm)
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 16).rotateZ(Math.PI / 2), ptfe); nut.position.x = 0.039; key.add(nut);   // na drugim końcu trzpienia (+20 mm w kurku; kluczyk stoi na −19 mm)
  key.position.set(-0.019, -0.03, 0); group.add(key);
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // open 0…1: kluczyk obraca się od poziomu (zamknięty) do pionu (otwarty)
  return { group, tip: new THREE.Vector3(0, -0.105, 0), set(open) { key.rotation.set(open * Math.PI / 2, 0, 0); } };
}

/* ---------------- korki i rurka ---------------- */
const RUBBER = () => new THREE.MeshStandardMaterial({ color: 0x8a3b26, roughness: 0.85 });
// korek gumowy na szyjkę o promieniu rn; holes — liczba otworów (0, 1, 2)
export function rubberStopper(rn, holes = 0) {
  const H = Math.min(0.03, Math.max(0.016, rn * 1.6)), r0 = rn * 0.92, r1 = rn * 1.12 + 0.002;
  const pts = [new THREE.Vector2(1e-4, -H * 0.62), new THREE.Vector2(r0, -H * 0.62), new THREE.Vector2(r1, H * 0.38 - 0.001), new THREE.Vector2(r1 - 0.001, H * 0.38), new THREE.Vector2(1e-4, H * 0.38)];
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), RUBBER()); m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  if (holes) { const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0032, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x120806 })); hole.position.set(holes === 2 ? -rn * 0.35 : 0, H * 0.38 + 0.0002, 0); g.add(hole); }
  g.userData.H = H; return g;
}
// rurka odprowadzająca po punktach (świat), z łagodnymi łukami (promień gięcia ok. 2 cm)
export function bentTube(points) {
  const pts = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i]; if (i === 0 || i === points.length - 1) { pts.push(p.clone()); continue; }
    const a = points[i - 1], b = points[i + 1], da = p.clone().sub(a), db = b.clone().sub(p), ra = Math.min(0.02, da.length() / 2), rb = Math.min(0.02, db.length() / 2);
    const A = p.clone().addScaledVector(da.normalize(), -ra), B = p.clone().addScaledVector(db.normalize(), rb);
    for (let k = 0; k <= 6; k++) { const t = k / 6, q = A.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p, 2 * t * (1 - t)).addScaledVector(B, t * t); pts.push(q); }
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0), geo = new THREE.TubeGeometry(curve, Math.max(24, pts.length * 4), 0.003, 12, false);
  const g = new THREE.Group(), b = new THREE.Mesh(geo, glassMat('clear', THREE.BackSide)), f = new THREE.Mesh(geo, glassMat('clear', THREE.FrontSide)); b.renderOrder = 10; f.renderOrder = 14;
  b.userData.doctorOk = f.userData.doctorOk = ['clash', 'seethrough', 'zfight']; g.add(b, f);
  return g;
}

/* ---------------- szpatułka ---------------- */
// szpatułka laboratoryjna ze stali nierdzewnej, 210 mm: z jednej strony płaska łopatka, z drugiej łyżeczka
export function spatula() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xcfd3d6, metalness: 1, roughness: 0.25 });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.13, 0.0012), steel); shaft.position.y = 0.105; g.add(shaft);
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.04, 16, 1, false).scale(1, 1, 0.12), steel); blade.position.y = 0.02; g.add(blade);
  const bt = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 16, 8).scale(1, 0.6, 0.12), steel); g.add(bt);
  const spoon = new THREE.Mesh(new THREE.SphereGeometry(0.007, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.35, 1.4).rotateX(Math.PI / 2), steel); spoon.position.y = 0.176; spoon.material = steel.clone(); spoon.material.side = THREE.DoubleSide; g.add(spoon);   // łyżeczka z blachy: widać ją z obu stron
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.doctorOk = 'clash'; } });
  return g;
}

/* ---------------- pęseta i pipeta Pasteura ---------------- */
// pęseta: końce w (0, 0, 0), rękojeść w górę (+y); open(f) — rozwarcie 0…1 (końce do ok. 12 mm)
export function tweezers() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xd2d6d9, metalness: 1, roughness: 0.3 }), arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(), L = 0.12;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.0008, L, 0.005).translate(0, L / 2, 0), steel);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.035, 0.0062).translate(sx * 0.0004, 0.06, 0), steel);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.008, 0.0028).translate(-sx * 0.0003, 0.004, 0), steel);
    arm.add(blade, grip, tip); arm.position.set(0, 0.12, 0); blade.position.y = grip.position.y = tip.position.y = -0.12;
    arm.userData.sx = sx; arms.push(arm); g.add(arm);
  }
  const joint = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.0058), steel); joint.position.y = 0.118; g.add(joint);
  g.userData.open = (f) => { for (const a of arms) a.rotation.z = -a.userData.sx * (0.004 + f * 0.05); };
  g.userData.open(0.3);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.doctorOk = 'clash'; } });
  return g;
}
// pipeta Pasteura: koniec kapilary w (0, 0, 0); fill(h, col) — słupek cieczy w kapilarze od końca (m)
export function pasteur() {
  const g = new THREE.Group(), pts = [[0.0008, 0], [0.0009, 0.045], [0.0034, 0.06], [0.0034, 0.15]];
  const prof = pts.map(([r, y]) => new THREE.Vector2(r, y)).concat(pts.slice().reverse().map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r - 0.0006), y)));
  const geo = new THREE.LatheGeometry(prof, 20), back = new THREE.Mesh(geo, glassMat('clear', THREE.BackSide)), front = new THREE.Mesh(geo, glassMat('clear', THREE.FrontSide)); back.renderOrder = 10; front.renderOrder = 14;
  back.userData.doctorOk = front.userData.doctorOk = ['clash', 'seethrough', 'zfight', 'sliver'];   // dwa przebiegi tej samej bryły; kapilara z długich trójkątów
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 20, 14).scale(1, 1.7, 1), new THREE.MeshStandardMaterial({ color: 0x8a3b26, roughness: 0.6 })); bulb.position.y = 0.158; bulb.castShadow = true; bulb.userData.doctorOk = 'clash';
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 10).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xdcdfe2, metalness: 1, roughness: 0.1 })); liq.visible = false; liq.renderOrder = 12; liq.userData.doctorOk = 'clash';
  g.add(back, front, bulb, liq);
  g.userData.fill = (h, col) => { liq.visible = h > 1e-4; liq.scale.y = Math.max(1e-4, Math.min(0.045, h)); if (col) liq.material.color.setRGB(...col); };
  return g;
}

/* ---------------- mieszadło magnetyczne z grzaniem ---------------- */
// obudowa 160 × 260 × 100 mm, płyta grzejna Ø 135 mm (aluminium pokryte ceramiką, do 340 °C), pokrętła obrotów
// (do 1500 obr./min) i grzania; magnes pod płytą kręci mieszadełkiem w naczyniu
export const STIRRER = { top: 0.105, r: 0.0675, rpmMax: 1500, W: 500 };
export function stirrer() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.095, 0.26), new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: 0.45 })); body.position.set(0, 0.0475, 0.03); g.add(body);
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.004), new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.5 })); front.position.set(0, 0.05, 0.161); front.rotation.x = -0.25; g.add(front);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(STIRRER.r, STIRRER.r, 0.01, 48), new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 0.2, roughness: 0.35, emissive: 0xff3a08, emissiveIntensity: 0 })); plate.position.y = STIRRER.top - 0.005; g.add(plate);
  const knobs = [];
  for (const [x, col] of [[-0.035, 0x2a6fd0], [0.035, 0xd0402a]]) {
    const k = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.014, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.5 }));
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.009, 0.002), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4 })); mark.position.set(0, 0.006, 0.0075); k.add(c, mark);
    k.position.set(x, 0.045, 0.17); k.rotation.x = -0.25; g.add(k); knobs.push(k);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 10, 8), new THREE.MeshStandardMaterial({ color: 0x331100, emissive: 0xff5a10, emissiveIntensity: 0 })); lamp.position.set(0, 0.068, 0.165); g.add(lamp);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  let tPlate = 20;
  // speed, heat 0…1, tAir — temperatura pracowni; zwraca temperaturę płyty (°C)
  function set(dt, speed, heat, tAir = 20) {
    knobs[0].rotation.z = -speed * 4.7; knobs[1].rotation.z = -heat * 4.7;
    tPlate += (tAir + heat * 320 - tPlate) * Math.min(1, dt / 60); lamp.material.emissiveIntensity = heat > 0.01 ? 2 : 0;
    plate.material.emissiveIntensity = Math.max(0, (tPlate - 250) / 90) * 0.4; return tPlate;
  }
  return { group: g, set, plateT: () => tPlate };
}
// mieszadełko magnetyczne: walec z PTFE 25 × 6 mm z pierścieniem pośrodku
export function stirBar() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.35 });
  const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.019, 6, 14).rotateZ(Math.PI / 2), m); g.add(c);
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.0031, 0.0006, 6, 16).rotateY(Math.PI / 2), m); g.add(r);
  g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = 'clash'; });
  return g;
}
