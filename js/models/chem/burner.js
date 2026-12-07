// Palnik Bunsena z trójnogiem i siatką ceramiczną (ChemKit). Palnik: żeliwna podstawa, mosiężna rura Ø 11 mm
// z pierścieniem regulacji powietrza (otwory), króciec na wąż gazowy. Płomień z szumu w shaderze: przy otwartym
// powietrzu — niebieski stożek wewnętrzny (strefa redukcyjna) i blady fioletowy płaszcz, przy zamkniętym — świecący
// żółty, wyższy, falujący (sadza). Próba płomieniowa barwi płaszcz (sód, potas, lit, miedź…). Trójnóg stalowy
// z siatką: druciana siatka z ceramicznym środkiem, który żarzy się na czerwono, gdy płomień go grzeje.
// createBurner() → { group, flame, tripodTop (y wierzchu siatki), nozzle (punkt na króciec), update(dt, { gas, air, salt, saltK }) }
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial } from '../../render/materials/matkit.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
let BRASS = null, IRON = null, STEEL = null;
const brass = () => BRASS || (BRASS = makeMaterial({ kind: 'metal', color: '#c9a24a', tile: 0.2, roughness: 0.32, metalness: 1, brushed: 0.5, wear: 0.15, dirt: 0.2 }).material);
const iron = () => IRON || (IRON = makeMaterial({ kind: 'paint', color: '#2b2f33', color2: '#4a4e52', tile: 0.3, roughness: 0.6, metalness: 0.4, wear: 0.25, dirt: 0.3 }).material);
const steel = () => STEEL || (STEEL = makeMaterial({ kind: 'metal', color: '#8b8f93', tile: 0.3, roughness: 0.45, metalness: 1, brushed: 0.3, wear: 0.2, dirt: 0.35, rust: 0.05 }).material);

const FLAME_VS = `varying vec3 vP; varying vec3 vN; varying vec3 vV;
  void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FLAME_FS = `uniform float uT, uH, uLum, uGas, uInner, uSaltK; uniform vec3 uSalt; varying vec3 vP; varying vec3 vN; varying vec3 vV;
  float h(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){
    float y = clamp(vP.y / uH, 0.0, 1.0);
    float rim = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 0.8);   // grubsza warstwa świecąca w środku obrysu
    float fl = n3(vec3(vP.x * 160.0, vP.y * 60.0 - uT * 9.0, vP.z * 160.0)) * 0.5 + n3(vec3(vP.x * 400.0, vP.y * 150.0 - uT * 17.0, vP.z * 400.0)) * 0.5;
    vec3 col; float a;
    if (uInner > 0.5) {   // stożek wewnętrzny: jasny niebieskozielony
      col = mix(vec3(0.25, 0.75, 1.6), vec3(0.15, 0.35, 1.4), y); a = (0.5 + 0.5 * rim) * (1.0 - smoothstep(0.75, 1.0, y)) * 0.9;
    } else {
      vec3 blue = mix(vec3(0.22, 0.28, 1.25), vec3(0.42, 0.18, 0.75), y);
      vec3 lum = mix(vec3(1.5, 0.8, 0.18), vec3(1.25, 0.38, 0.04), y) * (0.75 + 0.5 * fl);
      col = mix(blue, lum, uLum);
      col = mix(col, uSalt * (1.6 + fl), uSaltK);
      a = rim * (0.22 + 0.4 * uLum + 0.45 * uSaltK) * (1.0 - smoothstep(0.55 - 0.15 * fl, 1.0, y)) * smoothstep(0.0, 0.04, y) * (0.75 + 0.5 * fl);
    }
    gl_FragColor = vec4(col * a * uGas, 1.0);
  }`;
function flameMesh(r, H, inner) {
  // kształt: smukły stożek z zaokrąglonym czubkiem (obrót przekroju)
  const pts = [new THREE.Vector2(r * 0.98, 0)]; for (let i = 1; i <= 16; i++) { const y = i / 16; pts.push(new THREE.Vector2(r * (1 - y ** (inner ? 1.4 : 1.8)) * (1 + 0.25 * Math.sin(y * 3.14) * (inner ? 0 : 1)), H * y)); }
  const geo = new THREE.LatheGeometry(pts, 32);
  const mat = new THREE.ShaderMaterial({ vertexShader: FLAME_VS, fragmentShader: FLAME_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uH: { value: H }, uLum: { value: 0 }, uGas: { value: 1 }, uInner: { value: inner ? 1 : 0 }, uSalt: { value: new THREE.Color(1, 0.6, 0.1) }, uSaltK: { value: 0 } } });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 20; m.userData.doctorOk = ['clash', 'seethrough']; m.frustumCulled = false; return m;
}

export function createBurner() {
  const group = new THREE.Group(); group.name = 'Palnik Bunsena';
  // podstawa żeliwna (Ø 90 mm) i rura
  const base = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(1e-4, 0), new THREE.Vector2(0.045, 0), new THREE.Vector2(0.046, 0.004), new THREE.Vector2(0.04, 0.012), new THREE.Vector2(0.016, 0.02), new THREE.Vector2(0.01, 0.026), new THREE.Vector2(1e-4, 0.026)], 48), iron());
  const tubeM = brass().clone(); tubeM.side = THREE.DoubleSide;   // rura otwarta u góry: widać też jej wnętrze
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.11, 32, 1, true), tubeM); tube.position.y = 0.026 + 0.055;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0058, 0.0008, 8, 32), brass()); lip.rotation.x = Math.PI / 2; lip.position.y = 0.136;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.016, 32), brass()); collar.position.y = 0.04;
  const holes = new THREE.Group(); for (let k = 0; k < 2; k++) { const hm = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 16), std({ color: 0x050505, roughness: 1 })); const a = k * Math.PI; hm.position.set(Math.sin(a) * 0.00755, 0.04, Math.cos(a) * 0.00755); hm.lookAt(hm.position.x * 2, 0.04, hm.position.z * 2); holes.add(hm); }
  const nip = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0045, 0.03, 16), brass()); nip.rotation.z = Math.PI / 2; nip.position.set(-0.025, 0.018, 0);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 16), brass()); valve.rotation.z = Math.PI / 2; valve.position.set(0.016, 0.018, 0);
  for (const m of [base, tube, lip, collar, nip, valve]) { m.castShadow = true; m.receiveShadow = true; group.add(m); }
  group.add(holes);
  // płomień: wewnętrzny i zewnętrzny
  const fOut = flameMesh(0.0085, 0.11, false), fIn = flameMesh(0.0052, 0.032, true); fOut.position.y = fIn.position.y = 0.1365; group.add(fOut, fIn);
  const light = new THREE.PointLight(0x7aa0ff, 0, 0.9, 2); light.position.y = 0.17; group.add(light);
  // trójnóg: pierścień Ø 120 mm na wysokości 210 mm, trzy nogi; siatka 150 × 150 mm z ceramicznym środkiem Ø 100 mm
  const TOP = 0.21, ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.004, 10, 48), steel()); ring.rotation.x = Math.PI / 2; ring.position.y = TOP - 0.004; ring.castShadow = true; ring.userData.doctorOk = 'floating'; group.add(ring);   // trójnóg: osobny przedmiot stojący obok palnika
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + 0.5, top = new THREE.Vector3(Math.sin(a) * 0.062, TOP - 0.004, Math.cos(a) * 0.062), bot = new THREE.Vector3(Math.sin(a) * 0.085, 0, Math.cos(a) * 0.085);
    const len = top.distanceTo(bot), leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, len, 10), steel());
    leg.position.copy(top).add(bot).multiplyScalar(0.5); leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize()); leg.castShadow = true; leg.userData.doctorOk = 'floating'; group.add(leg);
  }
  // siatka: druty (tekstura z przezroczystością) i ceramiczny krążek
  const wc = document.createElement('canvas'); wc.width = wc.height = 256; const g = wc.getContext('2d'); g.clearRect(0, 0, 256, 256); g.strokeStyle = '#9a9ea2'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace;
  const gauze = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: wt, alphaTest: 0.4, metalness: 0.8, roughness: 0.5, side: THREE.DoubleSide }));
  gauze.position.y = TOP + 0.0005; gauze.castShadow = true; gauze.receiveShadow = true; gauze.userData.doctorOk = 'floating'; group.add(gauze);
  const cer = makeMaterial({ kind: 'concrete', color: '#dcd8cf', color2: '#b9b3a6', tile: 0.1, roughness: 0.95, metalness: 0, pores: 0.7, dirt: 0.35 }).material; cer.emissive = new THREE.Color(0xff3a08); cer.emissiveIntensity = 0;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.0016, 48), cer); disc.position.y = TOP + 0.0009; disc.receiveShadow = true; disc.castShadow = true; disc.userData.doctorOk = 'floating'; group.add(disc);
  let t = 0, glow = 0;
  function update(dt, { gas = 0, air = 0.8, salt = null, saltK = 0, covered = false } = {}) {
    t += dt; const on = gas > 0.01, lum = Math.max(0, 1 - air / 0.35);
    fOut.visible = fIn.visible = on; light.intensity = on ? (0.15 + lum * 0.6 + saltK * 0.5) * gas * 0.4 : 0;
    if (on) {
      const H = 0.06 + gas * 0.06 + lum * 0.07, w = 0.75 + gas * 0.35, flick = 1 + 0.04 * Math.sin(t * 37) + 0.03 * Math.sin(t * 23.3);
      fOut.scale.set(w * (1 + lum * 0.15), H / 0.11 * flick * (covered ? 0.9 : 1), w * (1 + lum * 0.15)); fIn.scale.set(w, (0.35 + gas * 0.4) * (1 - lum), w); fIn.visible = lum < 0.9;
      for (const m of [fOut, fIn]) { const u = m.material.uniforms; u.uT.value = t; u.uLum.value = lum; u.uGas.value = 0.6 + gas * 0.6; u.uSaltK.value = saltK; if (salt) u.uSalt.value.setRGB(...salt); }
      light.color.setRGB(...(saltK > 0.1 && salt ? salt : lum > 0.5 ? [1, 0.7, 0.35] : [0.45, 0.55, 1]));
    }
    // ceramiczny krążek żarzy się, gdy niebieski płomień sięga siatki (wierzchołek płomienia nad 7 cm)
    const reach = on ? Math.max(0, (0.06 + gas * 0.06) - 0.07) / 0.05 * (1 - lum * 0.7) : 0;
    glow += ((on ? Math.min(1, reach + 0.25 * gas) : 0) - glow) * Math.min(1, dt / (on ? 15 : 25)); cer.emissiveIntensity = glow * glow * 1.4;
  }
  return { group, flame: fOut, tripodTop: TOP + 0.0017, nozzle: new THREE.Vector3(-0.04, 0.018, 0), update, glow: () => glow };
}

// wąż gazowy (guma, pomarańczowy) od króćca do zaworu na stole: rura po krzywej z lekkim zwisem
// zaokrąglone końce rury (bez nich widać wnętrze otwartego węża)
const END = new THREE.SphereGeometry(1, 12, 8);
const capEnds = (m, curve, r) => { for (const t of [0, 1]) { const s = new THREE.Mesh(END, m.material); s.scale.setScalar(r); s.position.copy(curve.getPoint(t)); s.userData.doctorOk = 'clash'; m.add(s); } return m; };
export function hose(a, b, r = 0.0045) {
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = Math.min(a.y, b.y) - 0.01;
  const curve = new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(-0.03, 0, 0)), mid, b.clone().add(new THREE.Vector3(0, -0.02, 0.02)), b]);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 12, false), new THREE.MeshStandardMaterial({ color: 0xc8571e, roughness: 0.55 })); m.castShadow = true; m.userData.doctorOk = 'clash'; return capEnds(m, curve, r);
}
