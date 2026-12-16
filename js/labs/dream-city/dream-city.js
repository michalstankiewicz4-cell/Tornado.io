// Miasto snu — scena 3D z obrazu (właściciel, 2026-12-16: „scena 3D na podstawie tego zdjęcia… w miarę możliwości 1:1”).
// Każdy przedmiot stoi tam, gdzie na obrazie (frame.js: piksele obrazu → świat przez kamerę kadru). Z GameLaboratory:
// potok obrazu LookPipeline (ekspozycja, bloom), MatKit (tynk, tkanina), RockKit (bazalt), LifeKit (manekin — postacie
// meduz i brązowa głowa), Reflector Three.js (lustro wody). Dla AI: DreamApi { view, time, play, state, frame }.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage } from '../../core/stage.js';
import { makeMaterial } from '../../render/materials/matkit.js';
import { makeRock } from '../../models/rocks/rockkit.js';
import { LifeKit } from '../../models/life/lifekit.js';
import '../../models/human/human.js';
import { REF, EYE, ray, at, onPlane, mpp, depthOf, facing, placeCamera } from './frame.js';
import { skyDome, mountains, water, EXPOSURE, fromScreen } from './sky.js';
import * as B from './build.js';

const $ = (id) => document.getElementById(id);
const view = $('view');
const stage = createStage(view, { shadow: 4096, far: 9000 });
const { scene, camera, renderer, look, sun, hemi } = stage;
const cv = renderer.domElement;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.sky.visible = false;
look.set({ exposure: EXPOSURE, tone: 0, bloom: 0.31, vignette: 0, grain: 0, contrast: 1, saturation: 1 });

/* ---------------- kamera kadru i swobodna ---------------- */
placeCamera(camera);
let mode = 'frame';                 // 'frame' — kamera obrazu (1:1), 'orbit' — oglądanie z dowolnej strony
const orbit = { target: new THREE.Vector3(8, 6, -70), yaw: 0.05, pitch: 0.12, dist: 72 };
function fitView() {
  const box = view.getBoundingClientRect();
  const aspect = REF.w / REF.h;
  let w = Math.max(2, Math.round(box.width)), h = Math.max(2, Math.round(box.height));
  if (mode === 'frame') {
    w = Math.min(w, Math.round(h * aspect));
    h = Math.round(w / aspect);
  }
  cv.style.inlineSize = w + 'px';
  cv.style.blockSize = h + 'px';
  renderer.setSize(w, h, false);
  camera.aspect = mode === 'frame' ? aspect : w / h;
  camera.updateProjectionMatrix();
  look.resize(w, h);
}
addEventListener('resize', fitView);

/* ---------------- niebo, góry, mgła, światło ---------------- */
const sunDir = ray(478, 236).normalize();
const sky = skyDome(sunDir); scene.add(sky);
scene.add(mountains());
scene.fog = new THREE.FogExp2(new THREE.Color('#7e4c98'), 0.0014);
scene.background = null;
// światło: ciepłe, różowe z lewej i z przodu (jak na obrazie — lewe i przednie ściany jasne), fiolet nieba z góry
sun.color.set('#ffb197'); sun.intensity = 1.65;
const keyDir = new THREE.Vector3(-0.54, 0.59, 0.60).normalize();
hemi.color.set('#9990d4'); hemi.groundColor.set('#64334c'); hemi.intensity = 0.63;
const rim = new THREE.DirectionalLight('#ff5f91', 2.45);
rim.position.set(1, 0.24, 0.14).normalize().multiplyScalar(200);
scene.add(rim);
const fill = new THREE.DirectionalLight('#847bdb', 0.42);
fill.position.set(-0.20, 0.65, -1);
scene.add(fill);
function aimSun() {
  const c = new THREE.Vector3(10, 0, -60);
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 1, far: 700 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.065; sun.shadow.radius = 3;
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(keyDir, 300);
}
aimSun();
// mapa otoczenia: z kopuły nieba (fiolety i róż w odbiciach metalu i lakieru)
{
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(); const s2 = skyDome(sunDir, 100); sc.add(s2);
  scene.environment = pm.fromScene(sc, 0.02).texture; scene.environmentIntensity = 0.52; pm.dispose();
}

/* ---------------- materiały ---------------- */
const tile = (m, t) => { for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap']) if (m[k]) { m[k].repeat.set(1 / t, 1 / t); } return m; };
const stone = tile(makeMaterial({ kind: 'plaster', color: '#bd8b83', color2: '#987174', tile: 6, roughness: 0.83, metalness: 0, bump: 0.25, trowel: 0.18, wear: 0.025, dirt: 0.06, seed: 5 }).material, 6);
const sand = tile(makeMaterial({ kind: 'concrete', color: '#8a5a74', color2: '#6a4060', tile: 10, roughness: 0.95, metalness: 0, pores: 0.3, dirt: 0.25, seed: 9 }).material, 10);
const cloth = tile(makeMaterial({ kind: 'fabric', color: '#b4461e', color2: '#7a2a12', tile: 0.4, roughness: 0.92, metalness: 0, threads: 32, dirt: 0.1, seed: 3 }).material, 0.4);
const dark = new THREE.MeshStandardMaterial({ color: '#140e21', roughness: 1 });
const glowTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, '#ffb85a'); gr.addColorStop(0.55, '#ff8a3a'); gr.addColorStop(1, '#9a3020'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const glow = new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(1.6, 1.3, 1.1) });
const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 1.4) });
const stepGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 1.2) });
const gun = new THREE.MeshStandardMaterial({ color: '#61535d', metalness: 0.85, roughness: 0.28 });
const brass = new THREE.MeshStandardMaterial({ color: '#b18a8d', metalness: 0.72, roughness: 0.26 });
const lensM = new THREE.MeshStandardMaterial({ color: '#101018', metalness: 0.2, roughness: 0.05 });
const bronze = new THREE.MeshPhysicalMaterial({ color: '#c78374', metalness: 0.79, roughness: 0.21, clearcoat: 0.85, clearcoatRoughness: 0.13 });
const eyeRed = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.032, 0.05) });
const orange = new THREE.MeshPhysicalMaterial({ color: '#ff5a0a', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#5a1400', emissiveIntensity: 0.5 });
const milk = new THREE.MeshPhysicalMaterial({ color: '#e8b8e4', roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4, sheenColor: new THREE.Color('#ffd0f0') });
const porcelain = new THREE.MeshPhysicalMaterial({ color: '#c7a8e7', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.13, emissive: '#3a2040', emissiveIntensity: 0.26 });
const jellyFace = new THREE.MeshPhysicalMaterial({ color: '#d9bce9', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.14 });
const jellyEye = new THREE.MeshStandardMaterial({ color: '#553356', metalness: 0.23, roughness: 0.26 });
const jellyM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.14, transparent: true, opacity: 0.66, side: THREE.DoubleSide, depthWrite: false, emissive: '#6a3a6a', emissiveIntensity: 0.42 });
const ribbonM = new THREE.MeshPhysicalMaterial({ color: '#b67bb6', roughness: 0.18, clearcoat: 0.9, transparent: true, opacity: 0.49, side: THREE.DoubleSide, depthWrite: false, emissive: '#4b244e', emissiveIntensity: 0.55 });
const quayStone = stone;

const add = (o, p, ry = null) => { if (p) o.position.copy(p); if (ry !== null) o.rotation.y = ry; scene.add(o); return o; };
// punkt na pionowej płaszczyźnie z = z0 przez piksel (px, py)
const onZ = (px, py, z0) => { const r = ray(px, py), t = (z0 - EYE.z) / r.z; return EYE.clone().addScaledVector(r, t); };
// metry między dwoma pikselami na płaszczyźnie z = z0
const wZ = (px0, px1, z0) => onZ(px1, 470, z0).x - onZ(px0, 470, z0).x;
const hZ = (py0, py1, z0) => onZ(800, py1, z0).y - onZ(800, py0, z0).y;   // od wiersza py0 (dół) do py1 (góra)

/* ---------------- grunt i woda ---------------- */
const WATER_Y = 0, GROUND_Y = 0.4;
// brzeg nabrzeża (krawędź od strony wody) — z obrazu: punkty na wysokości wierzchu nabrzeża
const QUAY_TOP = 1.6;
const quayEdge = [[470, 716], [620, 722], [760, 730], [900, 745], [1050, 765], [1200, 790], [1330, 818], [1460, 870], [1540, 941]].map(([x, y]) => onPlane(x, y, QUAY_TOP));
const lakeOutline = [
  [-110, -44], [-60, -36], [-14, -34], ...quayEdge.map((p) => [p.x, p.z]),
  [quayEdge[quayEdge.length - 1].x + 30, quayEdge[quayEdge.length - 1].z + 2], [120, -30], [135, -60], [120, -86], [80, -86], [8, -84], [-30, -86], [-100, -90], [-125, -66],
];
{
  const outer = new THREE.Shape([[-4000, -4000], [4000, -4000], [4000, 4000], [-4000, 4000]].map(([x, z]) => new THREE.Vector2(x, -z)));
  const hole = new THREE.Path(lakeOutline.map(([x, z]) => new THREE.Vector2(x, -z)).reverse());
  outer.holes.push(hole);
  const gg = new THREE.ShapeGeometry(outer, 4); gg.rotateX(-Math.PI / 2);
  // UV w metrach (materiał ma kafelek w metrach)
  const P = gg.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i); uv[i * 2 + 1] = P.getZ(i); }
  gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const ground = new THREE.Mesh(gg, sand); ground.position.y = GROUND_Y; ground.receiveShadow = true; scene.add(ground);
  // brzeg: niska ściana wzdłuż obrysu jeziora (żeby woda nie świeciła pod gruntem)
  const wpts = lakeOutline.map(([x, z]) => new THREE.Vector2(x, -z));
  const wg = new THREE.ShapeGeometry(new THREE.Shape(wpts), 4);    // w płaszczyźnie XY — Reflector bierze płaszczyznę lustra z obrotu obiektu
  const w = water(wg, { size: 1440 }); w.rotation.x = -Math.PI / 2; w.position.y = WATER_Y; scene.add(w);
  const bed = new THREE.Mesh(wg.clone(), new THREE.MeshBasicMaterial({ color: '#140f30' })); bed.rotation.x = -Math.PI / 2; bed.position.y = -2; scene.add(bed);
}
// nabrzeże: wstęga po krzywej od podnóża schodów wieży do prawego dołu
add(B.quay(quayEdge.map((p) => [p.x, p.z]), { w: 2.2, top: QUAY_TOP, bottom: -0.6, inner: GROUND_Y }, quayStone));

/* ---------------- świątynia: podest, schody, brama, pylony ---------------- */
const Z0 = onPlane(1090, 596, WATER_Y).z;
function terrace(x0, x1, top, z, depth, bottom = WATER_Y) {
  const y = onZ(800, top, z).y;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(wZ(x0, x1, z), y - bottom, depth), stone);
  mesh.position.set(onZ((x0 + x1) / 2, top, z).x, (bottom + y) / 2, z - depth / 2);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  return y;
}
{
  terrace(876, 1320, 585, Z0, 4);
  const stairFront = onZ(1019, 583, Z0 + 1);
  const stairBack = onZ(1070, 484, Z0 - 10.5);
  const stairWidth = wZ(976, 1062, Z0 + 1);
  const flight = stairBack.clone().sub(stairFront);
  const stairLength = Math.hypot(flight.x, flight.z);
  const stairs = B.stairs({ n: 29, w: stairWidth, h: flight.y, len: stairLength, cheek: 0.32, lights: [0.47] }, stone, stepGlow);
  stairs.rotation.y = Math.atan2(-flight.x, -flight.z);
  stairs.position.copy(stairFront);
  scene.add(stairs);
  const upper = Z0 - 9;
  terrace(891, 990, 500, upper, 15);
  terrace(1125, 1241, 499, Z0 - 2, 20);
  terrace(920, 1220, 485, Z0 - 12, 16);
  terrace(1139, 1167, 555, Z0 + 0.8, 1.1, stairFront.y);
  const frontZ = Z0 - 12;
  const w = wZ(1038, 1165, frontZ), h = hZ(485, 368, frontZ), d = 5.3;
  const gate = B.gate({ w, h, d, doorW: wZ(1084, 1112, frontZ), doorH: hZ(485, 404, frontZ) }, stone, glow, flame);
  gate.position.copy(onZ(1102, 485, frontZ)); gate.position.z -= d / 2;
  scene.add(gate);
  const left = B.wing(wZ(942, 1053, frontZ), h * 0.68, 5, stone, -1);
  add(left, onZ(1053, 487, frontZ - 1.8));
  const right = B.wing(wZ(1148, 1260, frontZ), h * 0.76, 5, stone);
  add(right, onZ(1148, 487, frontZ - 1.8));
}
const pylonShade = stone.clone();
pylonShade.color.set('#baa5b5');
function pylonAt({ px0, px1, top, base, z, fl, flR = fl, fh, fhR = fh, hole = null, slot = true, notch = 0.18, shade = stone, angle = 0.43 }) {
  const w = wZ(px0, px1, z), h = hZ(base, top, z), cx = onZ((px0 + px1) / 2, base, z).x, y0 = onZ(800, base, z).y;
  const t = w * 0.32;
  const o = { w, h, fw: wZ(px0 - fl, px0, z), fh: hZ(base, fh, z), fwR: wZ(px1, px1 + flR, z), fhR: hZ(base, fhR, z), notch, t, rib: true };
  if (hole) o.hole = { x: onZ(hole[0], base, z).x - cx, y: hZ(base, hole[1], z), rx: wZ(0, hole[2], z), ry: hZ(base, base - (hole[3] ?? hole[2]), z) };
  if (slot) o.slot = { w: w * 0.37, h: h * 0.38, y: 0 };
  const p = B.pylon(o, shade, dark);
  p.position.set(cx, y0, z - t / 2);
  p.rotation.y = facing(p.position, angle);
  scene.add(p);
}
const zBig = -100;
pylonAt({ px0: 828, px1: 919, top: 266, base: 526, z: zBig + 1, fl: 176, flR: 18, fh: 293, fhR: 518, hole: [879, 326, 29, 26], notch: 0.27, shade: pylonShade });
pylonAt({ px0: 923, px1: 966, top: 205, base: 520, z: zBig - 1, fl: 55, flR: 105, fh: 423, fhR: 240, slot: false, notch: 0.18 });
pylonAt({ px0: 1231, px1: 1271, top: 195, base: 512, z: zBig - 1, fl: 105, flR: 16, fh: 237, fhR: 503, slot: false, notch: 0.20, shade: pylonShade });
pylonAt({ px0: 1264, px1: 1310, top: 205, base: 514, z: zBig + 1, fl: 18, flR: 150, fh: 480, fhR: 238, hole: [1291, 283, 10.5, 37], slot: false, notch: 0.16, angle: -0.24 });
pylonAt({ px0: 592, px1: 660, top: 342, base: 487, z: onPlane(626, 487, GROUND_Y).z, fl: 72, flR: 65, fh: 356, hole: [620, 380, 14], shade: pylonShade });
pylonAt({ px0: 414, px1: 447, top: 412, base: 490, z: onPlane(430, 490, GROUND_Y).z, fl: 38, flR: 35, fh: 432, hole: [427, 432, 7], shade: pylonShade });
pylonAt({ px0: 1498, px1: 1560, top: 317, base: 474, z: onPlane(1530, 474, GROUND_Y).z, fl: 83, flR: 52, fh: 348, hole: [1527, 355, 13], shade: pylonShade });
pylonAt({ px0: 1618, px1: 1650, top: 428, base: 481, z: onPlane(1634, 481, GROUND_Y).z, fl: 26, flR: 24, fh: 446, hole: [1636, 444, 5], shade: pylonShade });
pylonAt({ px0: 501, px1: 528, top: 485, base: 561, z: onPlane(514, 561, WATER_Y).z, fl: 11, flR: 31, fh: 500, hole: [521, 518, 2.7, 8], slot: false, notch: 0.22 });

/* ---------------- mosty ---------------- */
function bridge(profilePx, baysPx, waterline, thickness) {
  const x0 = profilePx[0][0];
  const z = onPlane(x0, waterline, WATER_Y).z;
  const x = (px) => wZ(x0, px, z);
  const profile = profilePx.map(([px, py]) => [x(px), hZ(waterline, py, z) + 0.5]);
  const bays = baysPx.map(([px, width, deck]) => [x(px), wZ(0, width, z), hZ(waterline, waterline - deck, z)]);
  const mesh = B.arcade({ len: profile.at(-1)[0], profile, bays, thickness }, stone);
  mesh.position.set(onZ(x0, waterline, z).x, WATER_Y - 0.5, z - thickness / 2);
  scene.add(mesh);
}
bridge([[416, 576], [560, 574], [620, 548], [718, 519], [884, 526]],
  [[449, 31, 10], [483, 41, 12], [539, 42, 10], [592, 42, 14], [671, 52, 16], [734, 51, 15], [797, 51, 16], [852, 44, 13]], 609, 3.4);
bridge([[1239, 499], [1357, 511], [1460, 512], [1668, 534], [1715, 540]],
  [[1300, 27, 44], [1375, 55, 17], [1444, 53, 17], [1523, 53, 13], [1608, 56, 13], [1681, 47, 10]], 593, 3.6);

/* ---------------- wieża z głową, schody, luneta ---------------- */
const TZ = onPlane(150, 715, GROUND_Y).z;                  // przód wieży
let headPivot;
{
  const w = wZ(-22, 282, TZ), x0 = onZ(-22, 715, TZ).x, h = hZ(715, 235, TZ);
  const x = (px) => onZ(px, 715, TZ).x - (x0 + w / 2);
  const niche = { x: x(178), y: hZ(715, 448, TZ), w: wZ(99, 257, TZ), h: hZ(448, 250, TZ), d: wZ(0, 94, TZ) };
  const pass = { x: x(130), w: wZ(99, 160, TZ), h: hZ(715, 532, TZ) };
  const depth = w * 0.6;
  const tower = B.tower({ w, d: depth, h, steps: 8, stepH: hZ(235, 68, TZ) / 8, niche, pass }, stone, dark);
  const pivot = new THREE.Group();
  tower.position.z = -depth / 2;
  pivot.add(tower);
  pivot.position.set(x0 + w / 2, GROUND_Y, TZ);
  pivot.rotation.y = facing(pivot.position, 0.94);
  scene.add(pivot);
  pivot.updateMatrixWorld(true);
  headPivot = { at: pivot.localToWorld(new THREE.Vector3(x(161), hZ(715, 421, TZ), -niche.d * 0.64)), size: hZ(424, 248, TZ) };

  const top = onZ(242, 451, TZ + 1);
  const foot = onPlane(486, 907, GROUND_Y);
  const dir = top.clone().sub(foot);
  const st = B.stairs({ n: 16, w: wZ(404, 534, foot.z), h: dir.y, len: Math.hypot(dir.x, dir.z), cheek: 0.19 }, stone);
  st.rotation.y = Math.atan2(-dir.x, -dir.z);
  st.position.copy(foot);
  scene.add(st);
}
{
  const E = onZ(186, 326, TZ + 0.55), O = onZ(425, 575, TZ + 17.4);
  const dir = O.clone().sub(E), len = dir.length();
  const base = onPlane(345, 929, GROUND_Y);
  const axis = onZ(345, 493, base.z);
  const pillar = onZ(345, 580, base.z);
  const tel = B.telescope({ len, r: wZ(0, 19, O.z), pillarH: pillar.y - GROUND_Y, forkH: axis.y - pillar.y }, gun, brass, lensM);
  tel.group.position.set(pillar.x, GROUND_Y, pillar.z);
  scene.add(tel.group);
  tel.head.remove(tel.tube);
  scene.add(tel.tube);
  tel.tube.position.copy(E).lerp(O, 0.5);
  tel.tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir.normalize());
  tel.head.rotation.y = Math.atan2(dir.x, dir.z) + 0.45;
}

/* ---------------- postacie: płaszcze, rzeźby, meduzy ---------------- */
for (const [px, py] of [[550, 740], [717, 762]]) {
  const p = onPlane(px, py, QUAY_TOP), m = B.robed(1.85, cloth); m.position.copy(p); m.rotation.y = 0.4; scene.add(m);
}
{
  const c = onPlane(1528, 738, WATER_Y + 0.3), d = depthOf(c);
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(mpp(d) * 150, mpp(d) * 152, 0.45, 64), stone); isl.position.copy(c); isl.receiveShadow = true; scene.add(isl);
  const cone = B.blobCone({ h: mpp(d) * 275, r: mpp(d) * 64 }, orange); cone.position.copy(onPlane(1500, 722, 0.5)); scene.add(cone);
  const v = B.veil({ h: mpp(d) * 245, r: mpp(d) * 88 }, milk, dark); v.position.copy(onPlane(1578, 742, 0.5)); v.rotation.y = -0.5; scene.add(v);
}
// LifeKit daje kości i kroki modelowania. Płaszcz pozostaje osobną przestrzenną siatką.
function jelly(px, py, depth, widthPx, heightPx, yaw) {
  const g = new THREE.Group(), span = mpp(depth) * widthPx;
  const person = LifeKit.build('humanBust', {
    height: 1.7, build: 0.29, frame: 0.08, tone: 0, hair: 3, hairColor: 0,
    eyes: 0, outfit: 1, suit: 0, style: 0, headMode: 1, seed: 4
  }, { detail: 1.15 });
  person.group.traverse((o) => { if (o.isMesh) o.material = porcelain; });
  person.face.group.traverse((o) => { if (o.isMesh) o.material = jellyFace; });
  for (const eye of person.face.eyes) eye.material = jellyEye;
  const rig = person.rig;
  rig.head.rotation.y = 0.13;
  rig.chest.rotation.x = -0.10;
  rig.upperArm[0].rotation.z = -0.19;
  rig.upperArm[1].rotation.z = 0.12;
  rig.forearm[0].rotation.x = -0.33;
  rig.forearm[1].rotation.x = -0.23;
  rig.thigh[0].rotation.x = 0.11;
  rig.thigh[1].rotation.x = -0.12;
  rig.shin[0].rotation.x = 0.45;
  rig.shin[1].rotation.x = 0.13;
  rig.foot[0].rotation.x = rig.foot[1].rotation.x = 0.76;
  const body = new THREE.Group();
  const scale = mpp(depth) * heightPx / 1.65;
  person.group.scale.set(scale * 1.08, scale, scale);
  person.group.position.y = -scale * 1.56;
  body.add(person.group);
  body.rotation.z = -0.48;
  body.rotation.y = yaw;
  g.add(body);
  const mantle = B.bell(span, jellyM);
  mantle.position.z = -span * 0.19;
  mantle.rotation.y = yaw * 0.27;
  g.add(mantle);
  for (const side of [-1, 1]) {
    const points = [
      [-0.06 + side * 0.17, 0.04, -0.15],
      [-0.23 + side * 0.18, -0.30, -0.13],
      [-0.45 + side * 0.19, -0.56, -0.12],
      [-0.49 + side * 0.11, -0.72, -0.18],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z).multiplyScalar(span));
    g.add(B.jellyRibbon(points, span * (side === -1 ? 0.032 : 0.046), ribbonM));
  }
  g.position.copy(at(px, py, depth));
  scene.add(g);
  return g;
}
const jellies = [jelly(1141, 119, 70, 251, 271, 0.24), jelly(786, 192, 210, 56, 67, 0.26), jelly(1479, 190, 220, 48, 65, -0.13)];
const jellyHeights = jellies.map((g) => g.position.y);

/* Gładka głowa i cokół w niszy. */
{
  const person = LifeKit.build('humanBust', {
    height: 1.75, build: 0.5, frame: 0.8, tone: 0, hair: 3, hairColor: 0,
    eyes: 0, outfit: 1, suit: 0, style: 0, headMode: 1, seed: 11
  }, { detail: 1.45 });
  for (const mesh of person.meshes) mesh.visible = false;
  person.face.group.traverse((o) => { if (o.isMesh) o.material = bronze; });
  for (const eye of person.face.eyes) eye.material = eyeRed;
  person.group.updateMatrixWorld(true);
  const head = person.rig.head.getWorldPosition(new THREE.Vector3());
  const profile = [[0, 0], [0.105, 0], [0.102, 0.022], [0.061, 0.083], [0.054, 0.142], [0.062, 0.18], [0, 0.18]];
  const bust = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40), bronze);
  bust.scale.z = 0.72;
  bust.position.set(0, head.y - 0.08, -0.012);
  person.group.add(bust);
  const g = new THREE.Group();
  g.add(person.group);
  person.group.position.y = -head.y;
  g.scale.setScalar(headPivot.size / 0.235);
  g.position.copy(headPivot.at);
  g.rotation.y = facing(headPivot.at) + 0.24;
  scene.add(g);
  const warm = new THREE.PointLight('#ffbc9b', 16, 8, 1.65);
  warm.position.copy(headPivot.at).add(new THREE.Vector3(0.10, 2.0, 3.2));
  scene.add(warm);
  const red = new THREE.PointLight('#ff244c', 7, 5, 1.7);
  red.position.copy(headPivot.at).add(new THREE.Vector3(0.60, 0.65, 1.5));
  scene.add(red);
}

/* ---------------- grządki kwiatów i skały na pierwszym planie ---------------- */
const flowerGeo = (() => {
  const pos = [], indices = [];
  for (let petal = 0; petal < 5; petal++) {
    const a = petal * Math.PI * 2 / 5;
    const c = Math.cos(a), d = Math.sin(a), i = pos.length / 3;
    const point = (r, side, y) => pos.push(c * r - d * side, y, d * r + c * side);
    point(0, 0, 0);
    point(0.52, -0.30, 0.19);
    point(1.0, -0.12, 0.24);
    point(0.91, 0.24, 0.24);
    point(0.47, 0.29, 0.18);
    point(0.56, 0, 0.35);
    for (let j = 0; j < 5; j++) indices.push(i + j, i + 5, i + (j + 1) % 5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
})();
const flowerM = new THREE.MeshStandardMaterial({ color: '#ff7fb9', roughness: 0.63, emissive: '#a01863', emissiveIntensity: 0.16, side: THREE.DoubleSide });
const leafM = new THREE.MeshStandardMaterial({ color: '#382921', roughness: 0.94 });
function bed(cx, cy, cz, rx, ry, rz, clusters, seed = 1, per = 14) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), leafM); mound.scale.set(rx, ry, rz); mound.position.set(cx, cy, cz); mound.receiveShadow = true; scene.add(mound);
  const n = clusters * per, im = new THREE.InstancedMesh(flowerGeo, flowerM, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), N = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const fs = 0.062 * Math.max(1, rx / 5);
  let k = 0;
  for (let c = 0; c < clusters; c++) {
    // kępa: punkt na kopcu, wokół niego kwiaty w kopułce (jak baldach floksów)
    const u = r() * Math.PI * 2, v = Math.acos(1 - r() * 0.96);
    N.set(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
    const C = new THREE.Vector3(cx + N.x * rx, cy + N.y * ry, cz + N.z * rz), nn = new THREE.Vector3(N.x / rx, N.y / ry, N.z / rz).normalize();
    const cr = fs * (4.0 + r() * 2.7), hue = 0.88 + r() * 0.075, lit = 0.44 + r() * 0.24;
    for (let i = 0; i < per; i++, k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * cr;
      P.set(C.x + Math.cos(a) * d, C.y + (cr - d) * 0.6 + 0.05, C.z + Math.sin(a) * d).addScaledVector(nn, cr * 0.4);
      Q.setFromUnitVectors(up, nn.clone().lerp(up, 0.4).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28));
      const sc = fs * (0.52 + r() * 0.98); S.set(sc, sc, sc); M.compose(P, Q, S); im.setMatrixAt(k, M);
      im.setColorAt(k, col.setHSL(hue, 0.85, lit + (r() - 0.5) * 0.17, THREE.SRGBColorSpace));
    }
  }
  im.castShadow = false; im.receiveShadow = true; scene.add(im);
}
// ciemna ziemia pierwszego planu (pod wieżą, kwiatami i skałami, przed nabrzeżem)
{
  const soil = new THREE.MeshStandardMaterial({ color: '#3a2228', roughness: 1 });
  const g = new THREE.CircleGeometry(30, 48); g.rotateX(-Math.PI / 2); g.scale(1.5, 1, 0.75);
  const m = new THREE.Mesh(g, soil); m.position.set(4, GROUND_Y + 0.02, -8); m.receiveShadow = true; scene.add(m);
}
{
  const a = onPlane(90, 941, GROUND_Y); bed(a.x - 4.1, GROUND_Y - 2.3, a.z + 2.5, 8.1, 6.05, 7, 980, 3, 17);
  const b = onPlane(655, 875, GROUND_Y); bed(b.x, GROUND_Y - 0.2, b.z, 2.4, 0.9, 1.6, 220, 5, 14);
  const c = onPlane(1190, 935, GROUND_Y); bed(c.x, GROUND_Y - 0.25, c.z, 5.2, 0.84, 1.8, 390, 7, 12);
  const r1 = makeRock({ kind: 'basalt', shape: 'boulder', size: 4.4, seed: 4, moss: 0, lichen: 0.1 }).mesh; r1.position.copy(onPlane(868, 930, GROUND_Y)); r1.scale.y = 0.66; r1.rotation.y = 1.4; r1.castShadow = r1.receiveShadow = true; scene.add(r1);
  const r2 = makeRock({ kind: 'basalt', shape: 'boulder', size: 5.2, seed: 8, moss: 0, lichen: 0.1 }).mesh; r2.position.copy(onPlane(1545, 935, GROUND_Y)); r2.scale.y = 0.61; r2.rotation.y = -0.65; r2.castShadow = r2.receiveShadow = true; scene.add(r2);
}

/* ---------------- pętla, widok, API ---------------- */
let time = 0, playing = true, last = performance.now();
const water0 = scene.getObjectByName('water');
function setView(m) {
  mode = m;
  if (m === 'frame') placeCamera(camera);
  fitView();
  for (const b of document.querySelectorAll('#views button')) b.classList.toggle('on', b.dataset.v === m);
}
let drag = null;
cv.addEventListener('pointerdown', (e) => { if (mode !== 'orbit') setView('orbit'); drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; orbit.yaw -= (e.clientX - drag.x) * 0.005; orbit.pitch = Math.max(-0.1, Math.min(1.3, orbit.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  cv.addEventListener(event, () => { drag = null; });
}
cv.addEventListener('wheel', (e) => { if (mode !== 'orbit') setView('orbit'); orbit.dist = Math.max(8, Math.min(400, orbit.dist * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });
for (const b of document.querySelectorAll('#views button')) b.onclick = () => setView(b.dataset.v);
function setPlaying(on) {
  playing = on;
  $('play').classList.toggle('on', playing);
  $('play').textContent = playing ? '❚❚ Pauza' : '▶ Ruch';
  return playing;
}
$('play').onclick = () => setPlaying(!playing);
setPlaying(true);
fitView();

function frame(dt) {
  if (playing) time += dt;
  sky.material.uniforms.uTime.value = time;
  if (water0) water0.material.uniforms.uTime.value = time;
  jellies.forEach((j, i) => {
    j.position.y = jellyHeights[i] + Math.sin(time * 0.48 + i * 0.8) * (i ? 0.45 : 0.4);
    j.rotation.z = Math.sin(time * 0.35 + i) * 0.018;
  });
  if (mode === 'orbit') {
    camera.position.set(orbit.target.x + orbit.dist * Math.sin(orbit.yaw) * Math.cos(orbit.pitch), orbit.target.y + orbit.dist * Math.sin(orbit.pitch), orbit.target.z + orbit.dist * Math.cos(orbit.yaw) * Math.cos(orbit.pitch));
    camera.lookAt(orbit.target);
  }
  sky.position.copy(camera.position);
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt); requestAnimationFrame(loop); }
requestAnimationFrame(loop);

window.DreamApi = {
  view(m) { if (m !== 'frame' && m !== 'orbit') throw new Error("DreamApi.view: 'frame' albo 'orbit'"); setView(m); return m; },
  time(t) { const v = +t; if (!Number.isFinite(v) || v < 0 || v > 1e5) throw new Error('DreamApi.time: sekundy 0…100000'); time = v; return time; },
  play(on) { return setPlaying(!!on); },
  orbit(o = {}) { for (const k of ['yaw', 'pitch', 'dist']) if (Number.isFinite(+o[k])) orbit[k] = +o[k]; if (Array.isArray(o.target) && o.target.length === 3 && o.target.every((v) => Number.isFinite(+v))) orbit.target.set(+o.target[0], +o.target[1], +o.target[2]); setView('orbit'); return { yaw: orbit.yaw, pitch: orbit.pitch, dist: orbit.dist, target: orbit.target.toArray() }; },
  look(p) { if (!p || typeof p !== 'object') throw new Error('DreamApi.look: { exposure, bloom, … }'); const ok = {}; for (const [k, v] of Object.entries(p)) if (Number.isFinite(+v)) ok[k] = +v; look.set(ok); return ok; },
  state() { return { mode, time, playing, objects: scene.children.length }; },
  frame() { frame(0); return renderer.domElement.toDataURL('image/png'); },
};
if (window.LabLoad) window.LabLoad.step('Scena gotowa', 1);
