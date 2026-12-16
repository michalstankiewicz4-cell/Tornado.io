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
const stage = createStage($('view'), { shadow: 4096, far: 9000 });
const { scene, camera, renderer, look, sun, hemi } = stage;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.sky.visible = false;
look.set({ exposure: EXPOSURE, tone: 0, bloom: 0.6, vignette: 0, grain: 0.05, contrast: 1, saturation: 1 });

/* ---------------- kamera kadru i swobodna ---------------- */
placeCamera(camera);
let mode = 'frame';                 // 'frame' — kamera obrazu (1:1), 'orbit' — oglądanie z dowolnej strony
const orbit = { target: new THREE.Vector3(8, 6, -70), yaw: 0.05, pitch: 0.12, dist: 72 };

/* ---------------- niebo, góry, mgła, światło ---------------- */
const sunDir = ray(478, 235).normalize();
const sky = skyDome(sunDir); scene.add(sky);
scene.add(mountains());
scene.fog = new THREE.FogExp2(new THREE.Color('#7e4c98'), 0.0014);
scene.background = null;
// światło: ciepłe, różowe z lewej i z przodu (jak na obrazie — lewe i przednie ściany jasne), fiolet nieba z góry
sun.color.set('#ffaa80'); sun.intensity = 2.0;
const keyDir = new THREE.Vector3(-0.52, 0.45, 0.72).normalize();
hemi.color.set('#5a48c0'); hemi.groundColor.set('#3a1838'); hemi.intensity = 0.36;
const rim = new THREE.DirectionalLight('#ff4f8f', 0.9); rim.position.copy(sunDir).multiplyScalar(200); scene.add(rim);
function aimSun() {
  const c = new THREE.Vector3(10, 0, -60);
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 1, far: 700 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(keyDir, 300);
}
aimSun();
// mapa otoczenia: z kopuły nieba (fiolety i róż w odbiciach metalu i lakieru)
{
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(); const s2 = skyDome(sunDir, 100); sc.add(s2);
  scene.environment = pm.fromScene(sc, 0.02).texture; scene.environmentIntensity = 0.3; pm.dispose();
}

/* ---------------- materiały ---------------- */
const tile = (m, t) => { for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap']) if (m[k]) { m[k].repeat.set(1 / t, 1 / t); } return m; };
const stone = tile(makeMaterial({ kind: 'plaster', color: '#dcae94', color2: '#c4927c', tile: 6, roughness: 0.86, metalness: 0, trowel: 0.35, wear: 0.05, dirt: 0.12, seed: 5 }).material, 6);
const sand = tile(makeMaterial({ kind: 'concrete', color: '#8a5a74', color2: '#6a4060', tile: 10, roughness: 0.95, metalness: 0, pores: 0.3, dirt: 0.25, seed: 9 }).material, 10);
const cloth = tile(makeMaterial({ kind: 'fabric', color: '#b4461e', color2: '#7a2a12', tile: 0.4, roughness: 0.92, metalness: 0, threads: 32, dirt: 0.1, seed: 3 }).material, 0.4);
const dark = new THREE.MeshStandardMaterial({ color: '#2a1828', roughness: 1 });
const glowTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, '#ffb85a'); gr.addColorStop(0.55, '#ff8a3a'); gr.addColorStop(1, '#9a3020'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const glow = new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(1.6, 1.3, 1.1) });
const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 1.4) });
const stepGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 1.2) });
const gun = new THREE.MeshStandardMaterial({ color: '#4a4a52', metalness: 1, roughness: 0.28 });
const brass = new THREE.MeshStandardMaterial({ color: '#8a7f78', metalness: 1, roughness: 0.32 });
const lensM = new THREE.MeshStandardMaterial({ color: '#101018', metalness: 0.2, roughness: 0.05 });
const bronze = new THREE.MeshStandardMaterial({ color: '#d0906c', metalness: 0.85, roughness: 0.3 });
const eyeRed = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.12, 0.08) });
const orange = new THREE.MeshPhysicalMaterial({ color: '#ff5a0a', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#5a1400', emissiveIntensity: 0.5 });
const milk = new THREE.MeshPhysicalMaterial({ color: '#f2e2f2', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4, sheenColor: new THREE.Color('#ffd0f0') });
const porcelain = new THREE.MeshPhysicalMaterial({ color: '#ecd6f0', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, emissive: '#3a2040', emissiveIntensity: 0.4 });
const jellyM = new THREE.MeshPhysicalMaterial({ color: '#f6d0ee', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, emissive: '#6a3a6a', emissiveIntensity: 0.35 });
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
  const w = water(wg, { size: 1024 }); w.rotation.x = -Math.PI / 2; w.position.y = WATER_Y; scene.add(w);
  const bed = new THREE.Mesh(wg.clone(), new THREE.MeshBasicMaterial({ color: '#140f30' })); bed.rotation.x = -Math.PI / 2; bed.position.y = -2; scene.add(bed);
}
// nabrzeże: wstęga po krzywej od podnóża schodów wieży do prawego dołu
add(B.quay(quayEdge.map((p) => [p.x, p.z]), { w: 2.2, top: QUAY_TOP, bottom: -0.6, inner: GROUND_Y }, quayStone));

/* ---------------- świątynia: podest, schody, brama, pylony ---------------- */
const Z0 = onPlane(1090, 590, WATER_Y).z;                 // przód podestu (nad wodą)
{
  const zTop = Z0 - 7, hTier1 = hZ(590, 545, Z0), hTier2 = hZ(590, 488, Z0) ;
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(wZ(880, 966, Z0), hTier1, 10), stone); t1.position.set(onZ(923, 590, Z0).x, hTier1 / 2, Z0 - 5); scene.add(t1);
  const t1r = new THREE.Mesh(new THREE.BoxGeometry(wZ(1110, 1470, Z0), hTier1, 10), stone); t1r.position.set(onZ(1290, 590, Z0).x, hTier1 / 2, Z0 - 5); scene.add(t1r); t1r.castShadow = t1r.receiveShadow = true;
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(wZ(940, 1250, Z0), hTier2, 14), stone); t2.position.set(onZ(1095, 590, Z0).x, hTier2 / 2, Z0 - 7 - 7); scene.add(t2);
  const t2b = new THREE.Mesh(new THREE.BoxGeometry(wZ(1110, 1250, Z0) * 0.9, hTier2 * 0.78, 4), stone); t2b.position.set(onZ(1180, 590, Z0).x, hTier2 * 0.39, Z0 - 4.5); scene.add(t2b);
  [t1, t2, t2b].forEach((m) => { m.castShadow = m.receiveShadow = true; });
  const st = B.stairs({ n: 22, w: wZ(968, 1108, Z0), h: hTier2, len: 9, cheek: 0.6 }, stone, stepGlow);
  st.position.set(onZ(1038, 590, Z0).x, 0, Z0 + 0.6); scene.add(st);
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 1.0), stone); pillar.position.set(onZ(1150, 590, Z0).x, hTier1 + 0.8, Z0 - 0.6); pillar.castShadow = true; scene.add(pillar);
  // brama z kopułą na górnym tarasie
  const zg = Z0 - 12, gw = wZ(1037, 1173, zg), gh = hZ(487, 363, zg);
  const g = B.gate({ w: gw, h: gh, d: 7, doorW: wZ(1086, 1110, zg) * 1.15, doorH: hZ(487, 400, zg) }, stone, glow, flame);
  g.position.set(onZ(1105, 487, zg).x, hTier2, zg); scene.add(g);
  // skrzydła bramy: wklęsłe spadki na boki
  const wl = B.wing(wZ(900, 1040, zg), gh * 0.62, 6, stone, -1); wl.position.set(onZ(1037, 487, zg).x, hTier2, zg); scene.add(wl);
  const wr = B.wing(wZ(1173, 1330, zg), gh * 0.7, 6, stone, 1); wr.position.set(onZ(1173, 487, zg).x, hTier2, zg); scene.add(wr);
}
// duże pylony za bramą (lewy z oknem z „sierpem”, prawy z owalnym)
function pylonAt({ px0, px1, top, base, z, fl, flR = fl, fh, fhR = fh, hole = null, slot = true, notch = 0.18, t = null }) {
  const w = wZ(px0, px1, z), h = hZ(base, top, z), cx = onZ((px0 + px1) / 2, base, z).x, y0 = onZ(800, base, z).y;
  const o = { w, h, fw: wZ(px0 - fl, px0, z), fh: hZ(base, fh, z), fwR: wZ(px1, px1 + flR, z), fhR: hZ(base, fhR, z), notch, t: t || w * 0.42, rib: true };
  if (hole) o.hole = { x: onZ(hole[0], base, z).x - cx, y: hZ(base, hole[1], z), r: wZ(0, hole[2], z) };
  if (slot) o.slot = { w: w * 0.32, h: h * 0.36, y: 0 };
  const p = B.pylon(o, stone, dark); p.position.set(cx, y0, z); p.rotation.y = facing(p.position, 0.6); scene.add(p);
  return p;
}
const zBig = -100;
pylonAt({ px0: 828, px1: 912, top: 262, base: 556, z: zBig + 2, fl: 128, flR: 10, fh: 300, fhR: 540, hole: [868, 328, 28], notch: 0 });
pylonAt({ px0: 914, px1: 962, top: 205, base: 556, z: zBig - 2, fl: 10, flR: 60, fh: 540, fhR: 420, slot: false, notch: 0 });
pylonAt({ px0: 1228, px1: 1265, top: 195, base: 556, z: zBig - 2, fl: 70, flR: 10, fh: 420, fhR: 540, slot: false, notch: 0 });
pylonAt({ px0: 1265, px1: 1310, top: 197, base: 556, z: zBig + 2, fl: 10, flR: 160, fh: 540, fhR: 300, hole: [1293, 275, 13], notch: 0 });
// dalekie pylony
pylonAt({ px0: 592, px1: 660, top: 342, base: 487, z: onPlane(626, 487, GROUND_Y).z, fl: 66, flR: 46, fh: 400, hole: [620, 380, 14] });
pylonAt({ px0: 414, px1: 447, top: 412, base: 490, z: onPlane(430, 490, GROUND_Y).z, fl: 34, flR: 28, fh: 455, hole: [427, 432, 8] });
pylonAt({ px0: 1498, px1: 1560, top: 317, base: 474, z: onPlane(1530, 474, GROUND_Y).z, fl: 82, flR: 50, fh: 400, hole: [1527, 355, 13] });
pylonAt({ px0: 1618, px1: 1650, top: 428, base: 481, z: onPlane(1634, 481, GROUND_Y).z, fl: 22, flR: 18, fh: 460, hole: [1636, 440, 5] });
// niski kikut wieży przy lewym moście
pylonAt({ px0: 496, px1: 530, top: 480, base: 567, z: onPlane(513, 567, WATER_Y).z, fl: 8, flR: 40, fh: 548, fhR: 530, hole: null, slot: false, notch: 0.25 });

/* ---------------- mosty: arkady ---------------- */
function arcadeAt({ px0, px1, top, base, n, archH = 0.7, t = 4, ry = 0, deck = 0.5 }) {
  const z = onPlane((px0 + px1) / 2, base, WATER_Y).z, len = wZ(px0, px1, z), h = hZ(base, top, z);
  const a = B.arcade({ len, h: h + 0.6, n, archH, t, deck }, stone); a.position.set(onZ((px0 + px1) / 2, base, z).x, WATER_Y - 0.6, z); a.rotation.y = ry; scene.add(a);
  return a;
}
arcadeAt({ px0: 432, px1: 645, top: 572, base: 615, n: 4, archH: 0.92, t: 3.4, deck: 0.6 });
arcadeAt({ px0: 640, px1: 888, top: 520, base: 605, n: 4, archH: 0.95, t: 3.6, ry: -0.08, deck: 1.2 });
// rampa łącząca niski most z wysokim (pochylony pomost)
{
  const z = onPlane(640, 610, WATER_Y).z, pA = onZ(600, 572, z), pB = onZ(700, 520, z - 1.5);
  const L = pA.distanceTo(pB), m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.6, 3.5), stone);
  m.position.copy(pA).lerp(pB, 0.5); m.position.y -= 0.3; m.rotation.z = Math.atan2(pB.y - pA.y, pB.x - pA.x); m.rotation.y = 0.05; m.castShadow = m.receiveShadow = true; scene.add(m);
}
arcadeAt({ px0: 1320, px1: 1700, top: 508, base: 584, n: 5, archH: 0.95, t: 4, ry: 0.04, deck: 1.2 });

/* ---------------- wieża z głową, schody, luneta ---------------- */
const TZ = onPlane(150, 905, GROUND_Y).z;                  // przód wieży
let headPivot = null;
{
  const w = wZ(0, 285, TZ), x0 = onZ(0, 905, TZ).x, h = hZ(905, 175, TZ);
  const niche = { x: onZ(178, 900, TZ).x - (x0 + w / 2), y: hZ(905, 410, TZ), w: wZ(100, 258, TZ), h: hZ(410, 205, TZ), d: 3 };
  const pass = { x: onZ(130, 900, TZ).x - (x0 + w / 2), w: wZ(100, 162, TZ), h: hZ(905, 490, TZ) };
  const t = B.tower({ w, d: w * 0.55, h, steps: 7, stepH: hZ(175, 68, TZ) / 7 * 1.35, niche, pass }, stone, dark);
  // obrót wokół środka przedniej ściany, przodem do oka (jak na obrazie — prawej ściany wieży nie widać)
  const G = new THREE.Group(); t.position.z = -w * 0.275; G.add(t); G.position.set(x0 + w / 2, GROUND_Y, TZ); G.rotation.y = facing(G.position); scene.add(G);
  // schody: od prawego przedniego narożnika wieży (wysokość podłogi niszy) w dół w prawo, ku oku
  const S0 = onZ(250, 412, TZ - 1.5), E0 = onPlane(560, 885, GROUND_Y), dx = S0.x - E0.x, dz = S0.z - E0.z;
  const st = B.stairs({ n: 16, w: 3.0, h: S0.y - GROUND_Y, len: Math.hypot(dx, dz), cheek: 1.1 }, stone);
  st.rotation.y = Math.atan2(-dx, -dz); st.position.set(E0.x, GROUND_Y, E0.z); scene.add(st);
  headPivot = { at: onZ(158, 398, TZ - 1.3), size: hZ(400, 212, TZ) };
}
// luneta: kolumna przed schodami, rura od oka głowy w dół w prawo
{
  const zt = TZ + 3.5, base = onZ(345, 880, zt), top = onZ(343, 548, zt), piv = onZ(338, 470, zt);
  const tel = B.telescope({ len: wZ(175, 445, zt) * 1.25, r: wZ(0, 24, zt), pillarH: top.y - GROUND_Y, forkH: piv.y - top.y }, gun, brass, lensM);
  tel.group.position.set(base.x, GROUND_Y, zt); scene.add(tel.group);
  // rura: okular przy oku głowy (u góry z lewej), obiektyw w dół w prawo — kierunek z dwóch punktów obrazu
  const E = onZ(185, 300, TZ + 0.8), O = onZ(448, 585, zt + 1.5), dir = O.clone().sub(E).normalize();
  tel.group.updateMatrixWorld(true);
  const pivot = tel.tube.getWorldPosition(new THREE.Vector3());
  tel.head.remove(tel.tube); scene.add(tel.tube);
  tel.tube.position.copy(pivot).addScaledVector(dir, -0.12 * wZ(175, 445, zt) * 1.25); tel.tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
  tel.head.rotation.y = Math.atan2(dir.x, dir.z);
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
// meduzy: dzwon z czterema rogami, pod nim postać — manekin z LifeKit (gładki, bez szczegółów), lakierowany
function jelly(px, py, d, sizePx, lean = 0.5, yaw = 0.3) {
  const g = new THREE.Group(); const H = mpp(d) * sizePx;
  const c = LifeKit.build('humanHead', { height: 1.7, build: 0.2, frame: 0.12, tone: 0, hair: 3, hairColor: 0, eyes: 0, outfit: 1, suit: 0, style: 0, seed: 4 }, { detail: 1 });
  c.group.traverse((o) => { if (o.isMesh) { o.material = porcelain; o.castShadow = true; } });
  const r = c.rig; r.upperArm[0].rotation.z = -0.15; r.upperArm[1].rotation.z = 0.15; r.forearm[0].rotation.x = -0.3; r.forearm[1].rotation.x = -0.25;
  r.thigh[0].rotation.x = 0.12; r.thigh[1].rotation.x = -0.05; r.shin[0].rotation.x = 0.35; r.shin[1].rotation.x = 0.2; r.foot[0].rotation.x = 0.7; r.foot[1].rotation.x = 0.7;
  const fig = new THREE.Group(); fig.add(c.group); c.group.position.y = -1.7;   // głowa przy dzwonie
  const bl = B.bell({ span: 0.74, h: 0.36 }, jellyM); bl.position.set(0, -0.24, -0.02); bl.rotation.set(-0.15, 0, 0); fig.add(bl);
  fig.scale.setScalar(H / 2.0); fig.rotation.set(0, yaw, lean);
  g.add(fig); g.position.copy(at(px, py, d)); scene.add(g);
  return g;
}
const jellies = [jelly(1128, 200, 70, 345, -0.42, 0.2), jelly(784, 210, 210, 85, -0.5, 0.6), jelly(1470, 210, 220, 85, -0.45, -0.3)];

/* ---------------- brązowa głowa w niszy (manekin LifeKit, sama głowa) ---------------- */
{
  const c = LifeKit.build('humanHead', { height: 1.75, build: 0.5, frame: 0.8, tone: 0, hair: 3, hairColor: 0, eyes: 0, outfit: 1, suit: 0, style: 0, seed: 11 }, { detail: 1 });
  for (const m of c.meshes || []) m.visible = false;                // ciało ukryte — zostaje głowa (przypięta do kości głowy)
  c.group.traverse((o) => { if (o.isMesh) o.material = bronze; });
  c.group.updateMatrixWorld(true);
  const hp = c.rig.head.getWorldPosition(new THREE.Vector3());
  const bust = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.15, 0), new THREE.Vector2(0.13, 0.04), new THREE.Vector2(0.065, 0.1), new THREE.Vector2(0.058, 0.17), new THREE.Vector2(0, 0.17)], 32), bronze);
  bust.scale.set(1, 1, 0.6); bust.position.set(0, hp.y - 0.2, -0.01); bust.visible = false; c.group.add(bust);
  for (const e of (c.face && c.face.eyes) || []) e.material = eyeRed;     // oczy LifeKit świecą na czerwono
  const k = headPivot.size / 0.215, g = new THREE.Group(); g.add(c.group); c.group.position.y = -hp.y; g.scale.setScalar(k);
  g.position.copy(headPivot.at); g.rotation.y = facing(headPivot.at) + 0.12; scene.add(g);
  const pl = new THREE.PointLight('#ff3020', 0.8, 3, 2); pl.position.set(0, 0.1, 0.25); g.add(pl);
  const face = new THREE.PointLight('#ffa07a', 14, 6, 1.6); face.position.copy(headPivot.at).add(new THREE.Vector3(2.2, 0.8, 4)); scene.add(face);   // ciepłe światło na twarz (na obrazie twarz lśni)
}

/* ---------------- grządki kwiatów i skały na pierwszym planie ---------------- */
const flowerGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.55 : 1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; })();
const flowerM = new THREE.MeshStandardMaterial({ color: '#ff2a9a', roughness: 0.6, emissive: '#6a0640', emissiveIntensity: 0.35, side: THREE.DoubleSide });
const leafM = new THREE.MeshStandardMaterial({ color: '#2a2020', roughness: 1 });
function bed(cx, cy, cz, rx, ry, rz, clusters, seed = 1, per = 14) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), leafM); mound.scale.set(rx, ry, rz); mound.position.set(cx, cy, cz); mound.receiveShadow = true; scene.add(mound);
  const n = clusters * per, im = new THREE.InstancedMesh(flowerGeo, flowerM, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), N = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const fs = 0.11 * Math.max(1, rx / 5);
  let k = 0;
  for (let c = 0; c < clusters; c++) {
    // kępa: punkt na kopcu, wokół niego kwiaty w kopułce (jak baldach floksów)
    const u = r() * Math.PI * 2, v = Math.acos(1 - r() * 0.96);
    N.set(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
    const C = new THREE.Vector3(cx + N.x * rx, cy + N.y * ry, cz + N.z * rz), nn = new THREE.Vector3(N.x / rx, N.y / ry, N.z / rz).normalize();
    const cr = fs * (3.5 + r() * 3), hue = 0.9 + r() * 0.035, lit = 0.5 + r() * 0.16;
    for (let i = 0; i < per; i++, k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * cr;
      P.set(C.x + Math.cos(a) * d, C.y + (cr - d) * 0.6 + 0.05, C.z + Math.sin(a) * d).addScaledVector(nn, cr * 0.4);
      Q.setFromUnitVectors(up, nn.clone().lerp(up, 0.4).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28));
      const sc = fs * (0.8 + r() * 0.5); S.set(sc, sc, sc); M.compose(P, Q, S); im.setMatrixAt(k, M);
      im.setColorAt(k, col.setHSL(hue, 0.9, lit + (r() - 0.5) * 0.08));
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
  const a = onPlane(90, 941, GROUND_Y); bed(a.x - 3.5, GROUND_Y - 2.4, a.z + 2, 8.2, 7.2, 7, 800, 3, 18);
  const b = onPlane(655, 875, GROUND_Y); bed(b.x, GROUND_Y - 0.2, b.z, 2.4, 1.1, 1.6, 120, 5);
  const c = onPlane(1190, 935, GROUND_Y); bed(c.x, GROUND_Y - 0.25, c.z, 4.6, 0.9, 1.4, 150, 7);
  const r1 = makeRock({ kind: 'basalt', shape: 'boulder', size: 4.4, seed: 4, moss: 0, lichen: 0.1 }).mesh; r1.position.copy(onPlane(868, 930, GROUND_Y)); r1.scale.y = 0.7; scene.add(r1);
  const r2 = makeRock({ kind: 'basalt', shape: 'boulder', size: 5.2, seed: 8, moss: 0, lichen: 0.1 }).mesh; r2.position.copy(onPlane(1545, 935, GROUND_Y)); r2.scale.y = 0.65; scene.add(r2);
}

/* ---------------- pętla, widok, API ---------------- */
let time = 0, playing = true, last = performance.now();
const water0 = scene.getObjectByName('water');
function setView(m) {
  mode = m;
  if (m === 'frame') placeCamera(camera);
  for (const b of document.querySelectorAll('#views button')) b.classList.toggle('on', b.dataset.v === m);
}
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', (e) => { if (mode !== 'orbit') setView('orbit'); drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; orbit.yaw -= (e.clientX - drag.x) * 0.005; orbit.pitch = Math.max(-0.1, Math.min(1.3, orbit.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { if (mode !== 'orbit') setView('orbit'); orbit.dist = Math.max(8, Math.min(400, orbit.dist * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });
for (const b of document.querySelectorAll('#views button')) b.onclick = () => setView(b.dataset.v);
$('play').onclick = () => { playing = !playing; $('play').classList.toggle('on', playing); $('play').textContent = playing ? '❚❚ Pauza' : '▶ Ruch'; };
$('play').classList.add('on');

function frame(dt) {
  if (playing) time += dt;
  sky.material.uniforms.uTime.value = time;
  if (water0) water0.material.uniforms.uTime.value = time;
  jellies.forEach((j, i) => { j.children[0].position.y = Math.sin(time * 0.5 + i * 1.7) * (i ? 0.6 : 1.2); j.children[0].rotation.z = (i ? -0.48 : -0.42) + Math.sin(time * 0.37 + i) * 0.04; });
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
  play(on) { playing = !!on; return playing; },
  orbit(o = {}) { for (const k of ['yaw', 'pitch', 'dist']) if (Number.isFinite(+o[k])) orbit[k] = +o[k]; if (Array.isArray(o.target) && o.target.length === 3 && o.target.every((v) => Number.isFinite(+v))) orbit.target.set(+o.target[0], +o.target[1], +o.target[2]); setView('orbit'); return { yaw: orbit.yaw, pitch: orbit.pitch, dist: orbit.dist, target: orbit.target.toArray() }; },
  look(p) { if (!p || typeof p !== 'object') throw new Error('DreamApi.look: { exposure, bloom, … }'); const ok = {}; for (const [k, v] of Object.entries(p)) if (Number.isFinite(+v)) ok[k] = +v; look.set(ok); return ok; },
  state() { return { mode, time, playing, objects: scene.children.length }; },
  frame() { frame(0); return renderer.domElement.toDataURL('image/png'); },
};
if (window.LabLoad) window.LabLoad.step('Scena gotowa', 1);
