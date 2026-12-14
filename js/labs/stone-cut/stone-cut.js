// Cięcie kamienia — scena z widoku pierwszej osoby: warsztat, piła do kamienia na mokro (js/models/workshop/stone-saw.js),
// agat (js/models/rocks/agate.js) w dwóch połówkach złożonych w całą bryłę, ręce z przegubami (js/models/human/fps-hands.js).
// Przebieg: włączenie piły (silnik i pompka — woda z dysz na tarczę), chwyt kamienia oburącz, pchanie stołu przez tarczę
// (rozbryzg wody z miejsca, w którym wieniec wychodzi z kamienia), cofnięcie, wyłączenie, podniesienie obu połówek
// przekrojem do oczu (woda kapie z kamienia). Woda: LiquidKit z GameLaboratory (js/render/fluid/liquid.js).
// Czas skrócony: prawdziwe cięcie agatu 10 cm trwa kilka–kilkanaście minut (posuw ok. 0,1–0,3 mm/s), tu 10 s.
// Dla AI: StoneCutApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { createJet, waterMaterial, tickLiquids } from '../../render/fluid/liquid.js';
import { G } from '../../core/units.js';
import { makeStoneSaw, worldUV, SAW } from '../../models/workshop/stone-saw.js';
import { makeSawVise } from '../../models/workshop/saw-vise.js';
import { makeArm, POSES, lerpPose } from '../../models/human/fps-hands.js';
import { AGATE_KINDS, makeAgate } from '../../models/rocks/agate.js';
import { mixer } from '../../audio/mixer.js';
import { start as sfxStart, play as sfxPlay } from '../../audio/sfx/sfxkit.js';
import { loadState } from '../shared/saved.js';
import { T, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.stonecut.v1';
const S = loadState(KEY, { kind: 'brazil', seed: 7, size: 0.09, speed: 1, sound: true, hold: 'hands', ctrl: 'script' },
  { kind: Object.keys(AGATE_KINDS), seed: (v) => Number.isInteger(v) && v > 0, size: (v) => v >= 0.06 && v <= 0.1, speed: [0.5, 1, 2], sound: (v) => typeof v === 'boolean', hold: ['hands', 'vise'], ctrl: ['script', 'self'] });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
translateDom();
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const seg = (t, a, b) => ease((t - a) / (b - a));

/* ---------------- renderer, warsztat ---------------- */
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, 0.02, 30);
const look = new LookPipeline(renderer); look.set({ ...LOOK_PRESETS.clean, tone: 1, exposure: 1.0, bloom: 0.2, vignette: 0.4, grain: 0.04 });
scene.background = new THREE.Color(0x1a1b1d);
const mat = (key, over = {}) => makeMaterial({ ...PRESETS[key], ...over }).material;
const MATS = { concrete: mat('concrete'), plaster: mat('plaster'), planks: mat('planks', { tile: 1, planks: 8 }), painted: mat('hull', { color: '#2f5fa8', color2: '#1d3a66', wear: 0.3, dirt: 0.3, rust: 0.05 }),
  steel: mat('brushed'), alu: mat('aluminium'), dark: mat('plate', { color: '#3a3d42', color2: '#24272b' }), canvas: mat('canvas', { color: '#3e5568', color2: '#2a3a48' }) };
const BENCH = 0.8;   // wysokość blatu stołu warsztatowego
const plane = (w, h, m, tile) => { const g = worldUV(new THREE.PlaneGeometry(w, h), tile); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o; };
{
  const floor = plane(8, 8, MATS.concrete, 3); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wall = plane(8, 3.2, MATS.plaster, 2); wall.position.set(0, 1.6, -0.75); scene.add(wall);
  const side = plane(4, 3.2, MATS.plaster, 2); side.rotation.y = Math.PI / 2; side.position.set(-1.6, 1.6, 0.6); scene.add(side);
  // stół warsztatowy: blat z desek, nogi z profili stalowych, półka
  const top = new THREE.Mesh(worldUV(new THREE.BoxGeometry(1.6, 0.04, 0.75), 2), MATS.planks); top.position.set(0, BENCH - 0.02, -0.05); top.castShadow = top.receiveShadow = true; scene.add(top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(worldUV(new THREE.BoxGeometry(0.05, BENCH - 0.04, 0.05), 1), MATS.dark); l.position.set(sx * 0.74, (BENCH - 0.04) / 2, -0.05 + sz * 0.32); l.castShadow = true; scene.add(l); }
  const shelf = new THREE.Mesh(worldUV(new THREE.BoxGeometry(1.5, 0.025, 0.66), 2), MATS.planks); shelf.position.set(0, 0.18, -0.05); shelf.receiveShadow = shelf.castShadow = true; scene.add(shelf);
  // lampa warsztatowa LED nad stołem
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e6, emissiveIntensity: 4 })); lamp.position.set(0, 2.25, -0.1); scene.add(lamp);
}
const sun = new THREE.DirectionalLight(0xfff2e2, 2.4); sun.position.set(0.4, 2.3, 0.5); sun.target.position.set(0, BENCH, -0.05);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -0.7, right: 0.7, top: 0.7, bottom: -0.7, near: 0.5, far: 4 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.01;
scene.add(sun, sun.target, new THREE.HemisphereLight(0xdfe6ee, 0x2a2622, 0.45));
{ // mapa otoczenia: pokój z lampą (odbicia na stali, wodzie i wypolerowanym kamieniu)
  const pm = new THREE.PMREMGenerator(renderer), room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(6, 3, 6), new THREE.MeshBasicMaterial({ color: 0x3a3936, side: THREE.BackSide })));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4e6).multiplyScalar(8), side: THREE.DoubleSide })); p.position.set(0, 1.4, 0); p.rotation.x = Math.PI / 2; room.add(p);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe9ff).multiplyScalar(2) })); w.position.set(-2.9, 0.6, 0.5); w.rotation.y = Math.PI / 2; room.add(w);
  scene.environment = pm.fromScene(room, 0.02).texture;
}

/* ---------------- piła, woda ---------------- */
const saw = makeStoneSaw({ mats: { painted: MATS.painted, steel: MATS.steel, alu: MATS.alu } });
saw.group.position.set(0, BENCH + 0.012, -0.08); scene.add(saw.group);
const SAWO = saw.group.position;
const toW = (v) => v.clone().add(SAWO);   // piła nie jest obrócona — do świata tylko przesunięcie
const tub = new THREE.Mesh(saw.waterGeo, waterMaterial({ repeat: 4, tint: 0x9a9c90, depth: 0.035, normal: 0.25 })); tub.position.set(0, saw.waterY, 0); tub.renderOrder = 1; saw.group.add(tub);
// strugi z dysz (LiquidKit); kręgi na wodzie wyłączone — struga trafia w wieniec tarczy, nie w lustro wody
/* ---------------- szlam: pył agatu (SiO₂, jasnoszary) w wodzie, na stole i na dłoniach ---------------- */
// mud — ile kamienia przecięto (0…1, rośnie z obciążeniem tarczy): woda w wannie mętnieje (krótsza droga pochłaniania,
// mleczny odcień); krople i mokry kamień zostawiają na macie stołu jasne plamy (rysunek na płótnie, przesuwa się ze stołem);
// na dłoniach plamy szlamu w stałych miejscach skóry (szum w układzie paliczka), rosną z rozbryzgiem
const MUD = { water: 0, hands: 0 };
const TUB0 = { dist: 0.035, col: new THREE.Color(0x9a9c90) }, TUB1 = { dist: 0.004, col: new THREE.Color(0xd9d8d0) };
// mętna woda rozprasza światło na drobinach (mleczna), nie tylko pochłania: mniej przezroczystości, jasnoszary odcień
const MILK = new THREE.Color(0xc4c3bb);
function mudWater(m) { MUD.water = m; const w = tub.material, k = Math.min(1, m * 1.5); w.transmission = 1 - 0.8 * k; w.color.setRGB(1, 1, 1).lerp(MILK, k); w.attenuationDistance = TUB0.dist + (TUB1.dist - TUB0.dist) * k; w.attenuationColor.copy(TUB0.col).lerp(TUB1.col, k); w.roughness = 0.02 + 0.1 * k; }
const deposit = (() => {
  const W = 512, cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const L = SAW.tableL - 0.02, Wd = SAW.tableW - 0.01, plane = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L).rotateX(-Math.PI / 2), m);
  plane.position.y = saw.tableTop + 0.0026; plane.renderOrder = 2; plane.receiveShadow = true; saw.table.add(plane);
  const uv = (lx, lz) => [(lx / Wd + 0.5) * W, (lz / L + 0.5) * W];
  let dirty = false;
  return {
    clear() { x.clearRect(0, 0, W, W); tex.needsUpdate = true; },
    // plama w układzie stołu (lx, lz), promień w metrach, krycie; szczelina na tarczę zostaje czysta
    splat(lx, lz, r, a = 0.35) {
      if (Math.abs(lx) < SAW.slot / 2 + 0.004 || Math.abs(lx) > Wd / 2 || Math.abs(lz) > L / 2) return;
      const [u, v] = uv(lx, lz), R = r / Wd * W, g = x.createRadialGradient(u, v, 0, u, v, R);
      g.addColorStop(0, `rgba(190,189,182,${a})`); g.addColorStop(0.7, `rgba(182,181,174,${a * 0.6})`); g.addColorStop(1, 'rgba(182,181,174,0)');
      x.fillStyle = g; x.beginPath(); x.arc(u, v, R, 0, Math.PI * 2); x.fill(); dirty = true;
    },
    flush() { if (dirty) { tex.needsUpdate = true; dirty = false; } },
  };
})();
const jets = saw.nozzles.map(() => { const j = createJet({ d: 0.004, drops: 90 }); for (const c of j.group.children) if (c.isGroup) c.visible = false; scene.add(j.group); return j; });
// rozbryzg i krople z kamienia: kulki wydłużone wzdłuż prędkości, woda mętna od pyłu
const NDROP = 1600, dropMat = new THREE.MeshPhysicalMaterial({ color: 0xe9ecec, roughness: 0.06, transmission: 0.45, thickness: 0.002, ior: 1.33, clearcoat: 1, transparent: true, opacity: 0.9 });
const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dropMat, NDROP); drops.frustumCulled = false; drops.count = NDROP; scene.add(drops);
const D = Array.from({ length: NDROP }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, life: -1, floor: 0 }));
const spawn = (p, v, r, floor, drip = false) => { const o = D.find((x) => x.life < 0); if (!o) return; o.p.copy(p); o.v.copy(v); o.r = r; o.life = 0; o.floor = floor; o.drip = drip; };
{ const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < NDROP; i++) drops.setMatrixAt(i, z); }

/* ---------------- kamień: dwie połówki złożone w bryłę ---------------- */
// holder.matrix — układ modelu połówki w świecie (lewa z odbiciem x: ta sama połówka odbita lustrzanie)
let halves = [], grip = null, kindNote = '';
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);
function disposeTree(o) { o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) for (const m of [].concat(x.material)) m.dispose(); }); }
function buildStone() {
  for (const h of halves) { scene.remove(h.holder); h.built.dispose(); disposeTree(h.holder); }
  halves = [0, 1].map((i) => {
    const built = makeAgate({ kind: S.kind, seed: S.seed, size: S.size, detail: 0.8 }, T), holder = new THREE.Group();
    holder.matrixAutoUpdate = false; holder.add(built.group); scene.add(holder);
    built.group.traverse((o) => { if (o.isMesh) { o.castShadow = o.name !== 'quartz'; o.receiveShadow = true; } });
    return { built, holder, side: i === 0 ? 1 : -1, rind: built.group.getObjectByName('rind') };
  });
  kindNote = halves[0].built.note;
  // rzaz na skorupie: tam, gdzie tarcza już przeszła (punkt połówki był w zasięgu tarczy przy najdalszym położeniu stołu),
  // ciemna szczelina szerokości połowy rzazu przy płaszczyźnie cięcia
  for (const h of halves) {
    const m = h.rind.material;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, KERF);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKm = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKm; uniform float kCut, kOn, kY, kR, kHalf;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        if (kOn > 0.5) { float yr = vKm.y - kY, w = sqrt(max(0.0, kR * kR - yr * yr));
          float cut = step(kCut + vKm.x, w) * step(0.0, w - 0.0001), band = 1.0 - smoothstep(kHalf * 0.6, kHalf * 1.6, abs(vKm.z));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.05, 0.055), cut * band); }`);
    };
    m.customProgramCacheKey = () => 'rindKerf'; m.needsUpdate = true;
  }
  const shape = halves[0].built.shape;
  // dół bryły (najniższy punkt skorupy) — kamień leży na macie stołu; środek bryły nad szczeliną (płaszczyzna cięcia x = 0)
  const p = halves[0].rind.geometry.attributes.position; let minY = 0, minX = 0, maxX = 0;
  for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); minX = Math.min(minX, p.getX(i)); maxX = Math.max(maxX, p.getX(i)); }
  let minZ = 0; for (let i = 0; i < p.count; i++) minZ = Math.min(minZ, p.getZ(i));
  stone.lift = -minY + 0.003; stone.depth = (maxX - minX) / 2; stone.halfW = -minZ;
  KERF.kY.value = SAW.bladeY - saw.tableTop - stone.lift; KERF.kR.value = saw.bladeR; KERF.kHalf.value = saw.kerf / 2;
  // imadło: szczęki na wysokości środka kamienia, dotykają boków (najszerszego miejsca)
  if (vise) { saw.table.remove(vise.group); disposeTree(vise.group); }
  vise = makeSawVise({ halfW: stone.halfW, cy: stone.lift, mats: { alu: MATS.alu, steel: MATS.steel } });
  vise.group.position.set(0, saw.tableTop + 0.0025, stone.zOn); vise.group.visible = S.hold === 'vise'; saw.table.add(vise.group);
  grip = { push: makeGrip(shape, GRIPS.push), show: makeGrip(shape, GRIPS.show) };
  wet(0);
}
let vise = null;
const stone = { lift: 0, depth: 0.045, zOn: 0.05, halfW: 0.045 };
// rzaz w układzie modelu połówki: punkt (x, y, z) przecięty, gdy kCut + x ≤ √(R² − (y − kY)²); kCut — najdalsze położenie
// stołu + położenie kamienia na stole (wzdłuż z piły), kY — oś tarczy nad środkiem kamienia
const KERF = { kCut: { value: 1 }, kOn: { value: 0 }, kY: { value: 0 }, kR: { value: 0.125 }, kHalf: { value: 0.0011 } };   // zOn — środek kamienia na stole (z w układzie stołu)
// zmoczony kamień: skorupa ciemniejsza i bardziej błyszcząca
function wet(w) { for (const h of halves) { const m = h.rind.material; m.color.setScalar(1 - 0.35 * w); m.roughness = 0.93 - 0.5 * w; } }

// układ modelu połówki na stole: R — przekrój do −x (bryła po +x), L — odbicie; model −x = do przodu (od operatora)
const RY = (a) => new THREE.Matrix4().makeRotationY(a);
function onTable(h, sep) {
  const M = new THREE.Matrix4().copy(saw.table.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(h.side * sep, saw.tableTop + stone.lift, stone.zOn));
  return h.side > 0 ? M.multiply(RY(-Math.PI / 2)) : M.multiply(RY(Math.PI / 2)).multiply(MIRROR);
}

/* ---------------- ręce ---------------- */
const skin = new THREE.MeshPhysicalMaterial({ color: 0xc58c63, roughness: 0.5, sheen: 0.5, sheenColor: 0xff9e80, sheenRoughness: 0.55, clearcoat: 0.05 });
// szlam na skórze: plamy z szumu w układzie części dłoni (trzymają się skóry, gdy ręka się rusza), ich zasięg — uMud
const MUD_U = { uMud: { value: 0 } };
skin.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, MUD_U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMudP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMudP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vMudP; uniform float uMud; float mudGrit = 0.0;
    float mh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float mn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(mh(i), mh(i + vec3(1,0,0)), f.x), mix(mh(i + vec3(0,1,0)), mh(i + vec3(1,1,0)), f.x), f.y), mix(mix(mh(i + vec3(0,0,1)), mh(i + vec3(1,0,1)), f.x), mix(mh(i + vec3(0,1,1)), mh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    { float n = mn(vMudP * 180.0) * 0.55 + mn(vMudP * 700.0) * 0.45; mudGrit = smoothstep(1.0 - uMud, 1.25 - uMud, n) * step(0.001, uMud);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.73, 0.69), mudGrit * 0.5); }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.35, mudGrit);');   // mokry szlam błyszczy
};
skin.customProgramCacheKey = () => 'skinMud';   // ton „Medium” z LifeKit
const nail = new THREE.MeshPhysicalMaterial({ color: 0xe6b9a8, roughness: 0.3, clearcoat: 0.6 });
const sleeve = MATS.canvas; for (const t of ['map', 'normalMap', 'roughnessMap']) if (sleeve[t]) { sleeve[t].wrapS = sleeve[t].wrapT = THREE.RepeatWrapping; sleeve[t].repeat.set(4, 5); }
const armSkin = skin.clone(); armSkin.onBeforeCompile = () => {}; armSkin.customProgramCacheKey = () => 'armSkin';   // przedramię bez szlamu (rozbryzg na dłonie)
const arms = [makeArm({ side: 1, skin, armSkin, nail, sleeve }), makeArm({ side: -1, skin, armSkin, nail, sleeve })];
for (const a of arms) scene.add(a.group);

// chwyt połówki (w układzie modelu) opuszkami — kamień 6–10 cm przy dłoni 19 cm. Wnętrze dłoni `gap` od skorupy
// w kierunku dp (od środka przekroju), palce w kierunku F (rzut na skorupę), kciuk tam, gdzie wypada (oś X dłoni);
// palce i kciuk zginają się, aż opuszki dotkną kamienia, i nie wchodzą za płaszczyznę z = zMax (przekrój, tarcza).
//   pchanie: dłonie po bokach, palce do przodu, kciuki na wierzchu, opuszki ≥ 2 cm od płaszczyzny cięcia
//   oglądanie: dłoń z boku u dołu, wskazujący i środkowy z tyłu na skorupie, serdeczny i mały podwinięte, kciuk na brzegu przekroju
const GRIPS = { push: { dp: [0.5, 0, -1], F: [-1, -0.25, 0], gap: 0.026, zMax: -0.02 },
  show: { dp: [0.75, -0.5, -0.45], F: [-0.25, 1, -0.2], gap: 0.012, zMax: 0.004, thumbFace: true, start: { f: [POSES.flat.f[0], POSES.flat.f[1], [1.3, 1.5, 0.9, -0.04], [1.35, 1.5, 0.9, -0.08]], t: [0.4, 0.1, 0.1, 0.1] } } };
function makeGrip(shape, g) {
  const dp = new THREE.Vector3(...g.dp).normalize(), s = shape.point(dp);
  const e = 0.02, a = shape.point(dp.clone().add(new THREE.Vector3(e, 0, 0))).sub(s), b = shape.point(dp.clone().add(new THREE.Vector3(0, e, 0))).sub(s);
  let n = new THREE.Vector3().crossVectors(a, b).normalize(); if (n.dot(dp) < 0) n.negate();   // normalna skorupy (na zewnątrz)
  const F = new THREE.Vector3(...g.F), Z = n.clone().negate(), Y = F.clone().addScaledVector(Z, -F.dot(Z)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
  const palmC = new THREE.Vector3(0, 0.05, 0.0185);   // środek wnętrza dłoni w układzie dłoni
  const R = new THREE.Matrix4().makeBasis(X, Y, Z), o = s.clone().addScaledVector(n, g.gap).sub(palmC.clone().applyMatrix4(R));
  const Gm = R.clone().setPosition(o);
  const hand = arms[0].hand, keep = hand.root.matrix.clone();
  const local = (p) => p.clone().applyMatrix4(Gm);
  const pose = hand.solveGrip((p, r) => { const q = local(p); return q.z > g.zMax + r || shape.contains(q, r); }, g.start || { f: POSES.flat.f, t: [0.2, 0.1, 0.1, 0.1] }, undefined,
    // kciuk: przy oglądaniu może wejść na brzeg przekroju (opiera się o niego), przy pchaniu — jak palce
    g.thumbFace ? (p, r) => shape.contains(local(p), r) : undefined);
  hand.root.matrix.copy(keep);
  return { M: Gm, pose };
}

/* ---------------- kamera: oczy stojącego człowieka przed stołem ---------------- */
// stanowisko z boku linii tarczy (zasada przy pile: nie stać w linii cięcia) — tarcza widoczna z ukosa; ciało zwrócone
// lekko w prawo, ku kamieniowi
const EYE = new THREE.Vector3(-0.12, 1.62, 0.44);
const body = new THREE.Matrix4().makeTranslation(EYE.x, EYE.y, EYE.z).multiply(new THREE.Matrix4().makeRotationY(-0.2));
const bodyPt = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(body);
const SHOULDER = (side) => bodyPt(side * 0.2, -0.29, 0.08), POLE = (side) => new THREE.Vector3(side * 0.75, -1, 0.35).normalize();
const lookAt = new THREE.Vector3(0, BENCH + 0.15, 0), lookCur = lookAt.clone(); let yawOff = 0, pitchOff = 0;

// położenia dłoni bez przedmiotu: spoczynek (przed sobą, nisko), przycisk (opuszka palca wskazującego na przycisku)
function basis(X, Y, Z, o) { return new THREE.Matrix4().makeBasis(X.clone().normalize(), Y.clone().normalize(), Z.clone().normalize()).setPosition(o); }
function restM(side) {
  const Y = new THREE.Vector3(-0.25, -0.35, -1).normalize(), Z = new THREE.Vector3(-0.55, -0.8, 0.1); Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  const M = basis(new THREE.Vector3().crossVectors(Y, Z), Y, Z, bodyPt(0.17, -0.5, -0.3));
  return side > 0 ? M : new THREE.Matrix4().copy(MIRROR).multiply(M).multiply(MIRROR);   // lewa: odbicie względem płaszczyzny ciała x = 0
}
const pointTip = (() => { const h = arms[0].hand, keep = h.current; h.pose(POSES.point); const t = h.points().tips[0]; h.pose(keep); return t; })();
function switchM(name, press) {
  const b = saw.buttons[name], at = b.at.clone().add(new THREE.Vector3(0, 0, 0.004 * (1 - press) - 0.003 * press)).applyMatrix4(b.mesh.parent.matrixWorld);
  const Y = new THREE.Vector3(-0.1, -0.5, -1).normalize(), X = new THREE.Vector3(-1, 0, 0.1); X.addScaledVector(Y, -X.dot(Y)).normalize(); const Z = new THREE.Vector3().crossVectors(X, Y);
  const R = basis(X, Y, Z, new THREE.Vector3()); return R.setPosition(at.sub(pointTip.clone().applyMatrix4(R)));
}
// dłoń na połówce: chwyt do pchania, w trakcie podnoszenia przechodzi w chwyt do oglądania
// (sterowanie samemu: zamiast czasu — postęp podnoszenia SELF.lift)
const regrip = (tt) => (S.ctrl === 'self' ? Math.min(1, SELF.lift / 0.75) : seg(tt, TL.lift[0], TL.lift[1] - 0.6));
const gripM = (h, tt) => new THREE.Matrix4().copy(h.holder.matrix).multiply(blendM(grip.push.M, grip.show.M, regrip(tt), 1));
const gripP = (tt) => lerpPose(grip.push.pose, grip.show.pose, regrip(tt));
// mieszanie macierzy dłoni (lewa — z odbiciem: rozkład po zdjęciu odbicia)
const _p = [new THREE.Vector3(), new THREE.Vector3()], _q = [new THREE.Quaternion(), new THREE.Quaternion()], _s = new THREE.Vector3();
function blendM(A, B, s, side) {
  const a = side < 0 ? A.clone().multiply(MIRROR) : A, b = side < 0 ? B.clone().multiply(MIRROR) : B;
  a.decompose(_p[0], _q[0], _s); b.decompose(_p[1], _q[1], _s);
  const M = new THREE.Matrix4().compose(_p[0].lerp(_p[1], s), _q[0].slerp(_q[1], s), new THREE.Vector3(1, 1, 1));
  return side < 0 ? M.multiply(MIRROR) : M;
}

/* ---------------- przebieg (sekundy) ---------------- */
// dłonie: kamień trzymany palcami; imadło: najpierw zaciśnięcie korbką, potem włączenie, pchanie za gałki imadła,
// wyłączenie, poluzowanie, połówki do oczu (dłonie daleko od tarczy)
const TLS = {
  hands: { swOn: [0.8, 1.8, 2.25, 2.7], grabR: [2.7, 3.9], grabL: [1.6, 3.2], push: [4.2, 14.2], back: [14.4, 16.2], swOff: [16.4, 17.4, 17.85, 18.3], regrabR: [18.3, 19.4], lift: [19.8, 22.8], end: 31 },
  vise: { crankR: [0.8, 1.8], clamp: [1.9, 3.1], knobL: [1.0, 2.2], swOn: [3.3, 4.2, 4.65, 5.1], grabR: [5.1, 6.0], push: [6.4, 16.4], back: [16.6, 18.4], swOff: [18.6, 19.6, 20.05, 20.5],
    crankR2: [20.5, 21.3], unclamp: [21.4, 22.4], regrabR: [22.4, 23.4], grabL: [22.2, 23.4], lift: [23.8, 26.8], end: 34 },
};
let TL = TLS[S.hold];
// imadło: rozwarcie szczęk (każdej, od kamienia) i obrót korbki — gwint lewy i prawy o skoku 6 mm
const VOPEN = 0.008, VCLOSE = -0.0012, VPITCH = 0.006;
const viseOpen = (tt) => (S.hold !== 'vise' ? VOPEN : VOPEN + (VCLOSE - VOPEN) * (seg(tt, TL.clamp[0], TL.clamp[1]) - seg(tt, TL.unclamp[0], TL.unclamp[1])));
const crankA = (tt) => (VOPEN - viseOpen(tt)) / VPITCH * Math.PI * 2;
const Z0 = 0.13, ZEND = -0.055 - stone.zOn + 0.05;   // stół: początek (kamień przed tarczą) i koniec (kamień za osią tarczy)
let t = 0, playing = true, motorOn = false, pumpOn = false, rps = 0, cutDone = false, wetness = 0, lastSpray = 0, cutLoad = 0;
const clicked = { on: false, off: false };
function tableZ(tt) {
  if (tt < TL.push[0]) return Z0;
  if (tt < TL.push[1]) return Z0 + (ZEND - Z0) * ((tt - TL.push[0]) / (TL.push[1] - TL.push[0]) * 0.92 + seg(tt, TL.push[0], TL.push[1]) * 0.08);   // posuw równy (ręce pchają jednostajnie)
  return ZEND + (Z0 - ZEND) * seg(tt, TL.back[0], TL.back[1]);
}
// położenie połówek przed oczami (w układzie ciała): przekrojem do oczu, trochę do siebie nawzajem, lekkie kołysanie
function showM(h, tt) {
  const sway = Math.sin((tt - TL.lift[1]) * 0.9) * 0.12 * seg(tt, TL.lift[1], TL.lift[1] + 1.5);
  const pos = bodyPt(h.side * 0.068, -0.07, -0.27), toEye = EYE.clone().sub(pos).normalize();
  const Z = toEye.applyAxisAngle(new THREE.Vector3(0, 1, 0), h.side * 0.18 + sway), Y = new THREE.Vector3(0, 1, 0).addScaledVector(Z, -Z.y).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
  const M = basis(X, Y, Z, pos); return h.side > 0 ? M : M.multiply(MIRROR);
}
// gałki imadła (dłoń z góry, palce do przodu, zaciśnięta) i gałka korbki (dłoń z boku, palce w dół)
const KNOB_P = lerpPose(POSES.relaxed, POSES.fist, 0.75), CRANK_P = lerpPose(POSES.relaxed, POSES.fist, 0.85);
const palmC = new THREE.Vector3(0, 0.05, 0.0185);
function placePalm(X, Y, Z, at) { const R = basis(X, Y, Z, new THREE.Vector3()); return R.setPosition(at.clone().sub(palmC.clone().applyMatrix4(R))); }
function knobM(side) {
  const at = vise.knobs.R.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.004, 0.004));
  const M = placePalm(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -0.25, -1).normalize(), new THREE.Vector3(0, -1, 0.25).normalize(), at);
  return side > 0 ? M : new THREE.Matrix4().copy(MIRROR).multiply(M).multiply(MIRROR);   // imadło symetryczne względem x = 0 (jak ciało)
}
function crankM() { const at = vise.crankKnob.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.016, 0, 0)); return placePalm(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0), at); }
// ścieżka dłoni: [{ t0, t1, M(tt), P(tt) }] — od t0 do t1 przejście od poprzedniego celu do tego
function follow(track, tt, side) {
  let i = 0; while (i + 1 < track.length && track[i + 1].t0 <= tt) i++;
  const c = track[i]; if (i === 0) return { M: c.M(tt), P: c.P(tt) };
  const p = track[i - 1], s = seg(tt, c.t0, c.t1);
  return s >= 1 ? { M: c.M(tt), P: c.P(tt) } : { M: blendM(p.M(tt), c.M(tt), s, side), P: lerpPose(p.P(tt), c.P(tt), s) };
}
function tracks(pOn, pOff) {
  const k = (t0, t1, M, P) => ({ t0, t1, M, P: typeof P === 'function' ? P : () => P });
  const rest = (sd) => k(0, 0, () => restM(sd), POSES.relaxed), swOn = (a) => k(a[0], a[1], () => switchM('on', pOn), POSES.point), swOff = (a) => k(a[0], a[1], () => switchM('off', pOff), POSES.point);
  const grip = (h, a) => k(a[0], a[1], (tt) => gripM(h, tt), gripP);
  if (S.hold === 'vise') return {
    R: [rest(1), k(TL.crankR[0], TL.crankR[1], crankM, CRANK_P), swOn(TL.swOn), k(TL.grabR[0], TL.grabR[1], () => knobM(1), KNOB_P), swOff(TL.swOff), k(TL.crankR2[0], TL.crankR2[1], crankM, CRANK_P), grip(halves[0], TL.regrabR)],
    L: [rest(-1), k(TL.knobL[0], TL.knobL[1], () => knobM(-1), KNOB_P), grip(halves[1], TL.grabL)],
  };
  return { R: [rest(1), swOn(TL.swOn), grip(halves[0], TL.grabR), swOff(TL.swOff), grip(halves[0], TL.regrabR)], L: [rest(-1), grip(halves[1], TL.grabL)] };
}
// stan sceny w chwili tt (dt — krok, do wody i obrotów)
function step(tt, dt) {
  // przyciski i zasilanie
  const pOn = seg(tt, TL.swOn[1], TL.swOn[2]) * (1 - seg(tt, TL.swOn[2], TL.swOn[3])), pOff = seg(tt, TL.swOff[1], TL.swOff[2]) * (1 - seg(tt, TL.swOff[2], TL.swOff[3]));
  saw.press('on', pOn); saw.press('off', pOff);
  if (pOn > 0.9 && !clicked.on) { clicked.on = true; click('on'); } if (pOn < 0.2) clicked.on = false;
  if (pOff > 0.9 && !clicked.off) { clicked.off = true; click('off'); } if (pOff < 0.2) clicked.off = false;
  motorOn = tt >= (TL.swOn[1] + TL.swOn[2]) / 2 && tt < (TL.swOff[1] + TL.swOff[2]) / 2; pumpOn = motorOn;
  // silnik: rozruch τ = 0,5 s, wybieg τ = 2,5 s (tarcza w wodzie hamuje szybciej niż na sucho)
  const target = motorOn ? SAW.rpm / 60 : 0; rps += (target - rps) * (1 - Math.exp(-dt / (motorOn ? 0.5 : 2.5))); if (!motorOn && rps < 0.05) rps = 0;
  saw.setSpin(rps); saw.tick(dt);
  saw.setTable(tableZ(tt)); saw.group.updateMatrixWorld(true);
  // połówki
  const sep = (cutDone ? 0.5 * saw.kerf : 0) + 0.003 * seg(tt, TL.back[0], TL.back[1]);
  kerfTick(tt < TL.lift[0], sep);
  for (const h of halves) {
    const Mt = onTable(h, sep);
    if (tt < TL.lift[0]) h.holder.matrix.copy(Mt);
    else {
      // podniesienie: najpierw w górę nad tarczę, potem ku oczom (łuk), obrót przekrojem do siebie
      const s = seg(tt, TL.lift[0], TL.lift[1]), A = Mt.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0.12 * Math.sin(Math.PI * Math.min(1, s * 1.6)) * (1 - s), 0));
      h.holder.matrix.copy(blendM(A, showM(h, tt), s, h.side));
    }
    h.holder.matrixWorldNeedsUpdate = true;
  }
  scene.updateMatrixWorld(true);
  // imadło
  if (vise) { vise.setOpen(viseOpen(tt)); vise.setCrank(crankA(tt)); vise.group.updateMatrixWorld(true); }
  // dłonie: ścieżki celów z przebiegu (każdy cel liczony w chwili tt — przedmiot może się ruszać), płynne przejścia
  const R = arms[0], L = arms[1];
  const hR = halves[0], hL = halves[1];
  const tr = tracks(pOn, pOff);
  const a = follow(tr.R, tt, 1), b = follow(tr.L, tt, -1);
  R.hand.pose(a.P); L.hand.pose(b.P);
  R.update(SHOULDER(1), a.M, POLE(1)); L.update(SHOULDER(-1), b.M, POLE(-1));
  // gdzie patrzy: na włącznik, na kamień przy tarczy, na połówki w dłoniach
  const swW = saw.buttons.on.mesh.getWorldPosition(new THREE.Vector3()), stoneW = new THREE.Vector3().setFromMatrixPosition(hR.holder.matrix).add(new THREE.Vector3(-0.02, 0.01, -0.02)), showW = bodyPt(0, -0.07, -0.27);
  if (tt < TL.swOn[0] - 0.3) lookAt.copy(stoneW);
  else if (S.hold === 'vise' && tt >= TL.swOff[1] + 0.5 && tt < TL.regrabR[0]) lookAt.copy(stoneW).add(new THREE.Vector3(0.05, 0.03, 0.04));   // poluzowanie imadła
  else if (tt < TL.grabR[0]) lookAt.copy(swW).lerp(stoneW, 0.6);
  else if (tt < TL.swOff[0] - 0.2) lookAt.copy(stoneW).lerp(toW(saw.bladeC.clone().setY(saw.bladeC.y + saw.bladeR * 0.6)), 0.4);
  else if (tt < TL.regrabR[0]) lookAt.copy(swW).lerp(stoneW, 0.65);
  else if (tt < TL.lift[0] + 0.3) lookAt.copy(stoneW);
  else {   // za połówkami w dłoniach
    const mid = new THREE.Vector3().setFromMatrixPosition(hR.holder.matrix).add(new THREE.Vector3().setFromMatrixPosition(halves[1].holder.matrix)).multiplyScalar(0.5);
    lookAt.copy(mid).lerp(showW, seg(tt, TL.lift[1] - 0.5, TL.lift[1] + 0.5));
  }
  return { hR };
}

// rzaz: najdalsze położenie stołu od początku (stół wraca — rzaz zostaje); po rozejściu połówek widać przekrój
let tableMin = 1;
function kerfTick(onTable, sep) { tableMin = Math.min(tableMin, saw.table.position.z); KERF.kCut.value = tableMin + stone.zOn; KERF.kOn.value = onTable && sep < 0.0005 ? 1 : 0; }

/* ---------------- woda: dysze, rozbryzg z cięcia, krople z kamienia ---------------- */
const bladeW = () => toW(saw.bladeC);
// punkty wieńca (od tyłu przez szczyt do przodu); wewnątrz kamienia? — w układzie modelu prawej połówki (x tuż obok 0)
function rimContact(h) {
  const inv = new THREE.Matrix4().copy(h.holder.matrix).invert(), c = bladeW(), R = saw.bladeR, out = [], free = [], p = new THREE.Vector3();
  let prev = false, any = false;
  for (let th = -2; th <= 2; th += 0.02) {   // od tyłu przez szczyt do przodu, aż pod blat
    p.set(0.0006, c.y + R * Math.cos(th), c.z + R * Math.sin(th)).applyMatrix4(inv);
    const ins = h.built.shape.contains(p); any = any || ins;
    if (prev && !ins) out.push(th);   // wieniec wychodzi z kamienia (kierunek obrotu: rosnący kąt)
    else if (!ins && th > -0.7 && th < 1.0 && c.y + R * Math.cos(th) > SAWO.y + saw.tableTop + 0.004) free.push(th);   // odsłonięty wieniec nad stołem
    prev = ins;
  }
  return { exits: out, free, any };
}
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _sc = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
let feedNow = 0, lastTable = 0, contactNow = false;
const onTableNow = (tt) => (S.ctrl === 'self' ? SELF.lift === 0 : tt < TL.lift[0]);
function water(tt, dt) {
  feedNow = dt > 0 ? Math.abs(saw.table.position.z - lastTable) / dt : 0; lastTable = saw.table.position.z;
  const vRim = 2 * Math.PI * saw.bladeR * rps;   // prędkość wieńca [m/s]
  // strugi z dysz na wieniec (pompka: wydatek ok. 1,5 l/min na dyszę → v ≈ 1,2 m/s przy Ø 4 mm); gdy kamień pod dyszą — na kamień
  const stoneTopAt = (x, z) => { const h = halves[0]; const inv = new THREE.Matrix4().copy(h.holder.matrix).invert(); for (let y = SAWO.y + saw.tableTop + 0.11; y > SAWO.y + saw.tableTop; y -= 0.002) { if (h.built.shape.contains(_v.set(Math.abs(x) + 0.0006, y, z).applyMatrix4(inv))) return y; } return -Infinity; };
  saw.nozzles.forEach((nz, i) => {
    const o = toW(nz.origin), hitY = Math.max(SAWO.y + nz.hitY, onTableNow(tt) ? stoneTopAt(o.x * 0.5, o.z - 0.012) : -Infinity);
    jets[i].update(dt, { origin: o, dir: nz.dir, v: pumpOn ? 1.2 : 0, floorY: hitY, on: pumpOn, g: G });
  });
  // rozbryzg: woda z wieńca odrywa się tam, gdzie wieniec wychodzi z kamienia — stycznie, wolniej niż wieniec (film wody
  // ścinany z tarczy), i mgiełka z boków tarczy; ilość ∝ obrotom
  if (!(rps > 2 && onTableNow(tt))) cutLoad = 0;
  contactNow = false;
  if (rps > 2 && onTableNow(tt)) {
    const { exits, free, any } = rimContact(halves[0]); contactNow = any; if (any) SELF.touched = true;
    if (any) { if (wetness < 1) { wetness = Math.min(1, wetness + dt * 0.8); wet(wetness); } lastSpray = tt; }
    cutLoad += ((any ? 0.55 + 0.45 * Math.min(1, feedNow / 0.019) : 0) - cutLoad) * Math.min(1, dt * 12);
    // szlam: ilość pyłu ∝ obciążeniu (przecięty kamień); dłonie — od rozbryzgu przy kamieniu
    if (any) { mudWater(Math.min(1, MUD.water + cutLoad * dt * 0.12)); MUD.hands = Math.min(0.45, MUD.hands + cutLoad * dt * 0.05); MUD_U.uMud.value = MUD.hands;
      // mokry kamień zostawia ślad na macie: pod połówkami, przy krawędzi przekroju
      if (Math.random() < dt * 20) for (const sx of [-1, 1]) deposit.splat(sx * (0.008 + Math.random() * stone.depth * 0.6), stone.zOn + (Math.random() - 0.5) * stone.depth * 1.6, 0.004 + Math.random() * 0.008, 0.12); }
    const c = bladeW(), R = saw.bladeR, rate = Math.min(1, rps / 48) * 1500 * dt;
    for (const th of exits) for (let k = 0; k < rate / Math.max(1, exits.length); k++) {
      const p = new THREE.Vector3((Math.random() - 0.5) * 0.004, c.y + R * Math.cos(th), c.z + R * Math.sin(th)), tang = new THREE.Vector3(0, -Math.sin(th), Math.cos(th));
      const sp = vRim * (0.05 + Math.random() * 0.1), v = tang.multiplyScalar(sp).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, Math.random() * 0.8, (Math.random() - 0.5) * 0.8));
      spawn(p, v, 0.0006 + Math.random() * 0.0014, SAWO.y + saw.waterY);
      // mgiełka: drobne krople z boków tarczy, wolne (opór powietrza je hamuje)
      if (Math.random() < 0.35) spawn(p.clone().add(new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 0.003, 0, 0)), new THREE.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 1.2, (Math.random() - 0.3) * 1.2), 0.0002 + Math.random() * 0.0003, SAWO.y + saw.waterY);
    }
    // film wody na tarczy (z wanny i z dysz) zrywany z odsłoniętego wieńca nad stołem — „pióropusz” w stronę operatora
    const film = Math.min(1, rps / 48) * 520 * dt;
    for (let k = 0; k < film && free.length; k++) {
      const th = free[Math.floor(Math.random() * free.length)], p = new THREE.Vector3((Math.random() - 0.5) * 0.003, c.y + R * Math.cos(th), c.z + R * Math.sin(th)), tang = new THREE.Vector3(0, -Math.sin(th), Math.cos(th));
      spawn(p, tang.multiplyScalar(vRim * (0.03 + Math.random() * 0.05)).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, Math.random() * 0.4, 0)), 0.0004 + Math.random() * 0.0008, SAWO.y + saw.waterY);
    }
  }
  if (!cutDone && (S.ctrl === 'self' ? SELF.touched && onTableNow(tt) : tt > TL.push[0] + 2) && rimContact(halves[0]).any === false) cutDone = true;
  // krople z mokrego kamienia w dłoniach
  if (wetness > 0.5 && !onTableNow(tt)) for (const h of halves) if (Math.random() < dt * 2) {
    const rp = h.rind.geometry.attributes.position; let lo = null;
    for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * rp.count); const q = new THREE.Vector3().fromBufferAttribute(rp, i).applyMatrix4(h.holder.matrix); if (!lo || q.y < lo.y) lo = q; }
    spawn(lo, new THREE.Vector3(0, -0.05, 0), 0.0016 + Math.random() * 0.0008, BENCH, true);
  }
  // ruch kropel: grawitacja, opór powietrza dla drobnych; znikają w wodzie wanny albo na blacie
  for (let i = 0; i < NDROP; i++) {
    const o = D[i];
    if (o.life < 0) continue;
    o.life += dt; o.v.y -= G * dt; o.v.multiplyScalar(Math.exp(-dt * (o.r < 0.001 ? 3 : 0.6))); o.p.addScaledVector(o.v, dt);
    // kropla spada na matę stołu — plama szlamu (stół się przesuwa: układ stołu)
    if (!o.drip && o.v.y < 0 && o.p.y < SAWO.y + saw.tableTop + 0.003 && o.p.y > SAWO.y + saw.tableTop - 0.01) {
      const lx = o.p.x - SAWO.x, lz = o.p.z - SAWO.z - saw.table.position.z;
      if (Math.abs(lx) > SAW.slot / 2 && Math.abs(lx) < SAW.tableW / 2 && Math.abs(lz) < SAW.tableL / 2) { deposit.splat(lx, lz, o.r * 4 + 0.003, 0.12); o.life = 4; }
    }
    if (o.p.y < o.floor || o.life > 3) { if (o.drip && o.p.y < o.floor) dripSound(o.p); o.life = -1; _m.makeScale(0, 0, 0); drops.setMatrixAt(i, _m); continue; }
    const sp = o.v.length(), st = 1 + Math.min(2, sp * 0.4); _q2.setFromUnitVectors(UP, sp > 1e-4 ? _v.copy(o.v).divideScalar(sp) : UP);
    _m.compose(o.p, _q2, _sc.set(o.r / Math.sqrt(st), o.r * st, o.r / Math.sqrt(st))); drops.setMatrixAt(i, _m);
  }
  drops.instanceMatrix.needsUpdate = true;
  deposit.flush();
  tickLiquids(dt);
}

/* ---------------- sterowanie samemu ---------------- */
// E — piła wł./wył. (prawa ręka do włącznika), F — chwyć/puść kamień (w imadle: zaciśnij/poluzuj korbką), W/S —
// pchaj/cofaj stół (Shift — szybciej), Spacja — połówki do oczu / odłóż, mysz — rozglądanie.
// Fizyka posuwu: przy wyłączonej tarczy (albo za wolnej) kamień oparty o wieniec nie idzie dalej; szybszy posuw =
// większe obciążenie — tarcza zwalnia (silnik ma moment ograniczony poślizgiem).
const SELF = { z: 0.13, motor: false, lift: 0, liftTo: 0, grip: false, clamp: 0, clampTo: 0, touched: false, msg: '', msgT: 0, hand: { R: null, L: null }, act: null, keys: new Set() };
const say = (pl, en) => { SELF.msg = T(pl, en); SELF.msgT = 2.5; };
// cel dłoni: przejście od zapamiętanego położenia (stałego) do celu (liczonego co klatkę)
function aim(side, M, P, dur = 0.7) {
  const a = arms[side > 0 ? 0 : 1], cur = SELF.hand[side > 0 ? 'R' : 'L'];
  const from = cur ? { M: a.hand.root.matrix.clone(), P: a.hand.current } : { M: M(), P: P() };
  SELF.hand[side > 0 ? 'R' : 'L'] = { from, M, P, t: 0, dur };
}
const holdTarget = (side) => {
  if (SELF.lift > 0 || SELF.liftTo > 0 || (S.hold === 'hands' && SELF.grip)) return [() => gripM(halves[side > 0 ? 0 : 1], 0), () => gripP(0)];   // połówki w dłoniach (też po wyjęciu z imadła)
  if (S.hold === 'vise' && SELF.clamp > 0.99) return [() => knobM(side), () => KNOB_P];
  return [() => restM(side), () => POSES.relaxed];
};
const home = (side, dur) => { const [M, P] = holdTarget(side); aim(side, M, P, dur); };
function selfKey(e) {
  if (S.ctrl !== 'self' || e.target.closest('input,select,textarea')) return;
  const k = e.code;
  if (['KeyW', 'KeyS', 'ShiftLeft', 'ShiftRight'].includes(k)) { SELF.keys.add(k); e.preventDefault(); return; }
  if (SELF.act) return;   // ręka zajęta
  if (k === 'KeyE') { SELF.act = { kind: 'switch', name: SELF.motor ? 'off' : 'on', t: 0 }; aim(1, () => switchM(SELF.act ? SELF.act.name : 'on', (SELF.act && SELF.act.press) || 0), () => POSES.point, 0.6); }
  else if (k === 'KeyF') {
    if (SELF.lift > 0) return say('Najpierw odłóż połówki (Spacja).', 'Put the halves down first (Space).');
    if (S.hold === 'hands') { SELF.grip = !SELF.grip; home(1); home(-1); }
    else if (SELF.z < 0.12 && !cutDone && SELF.clamp > 0.99) say('Najpierw cofnij kamień od tarczy (S).', 'Pull the stone back from the blade first (S).');
    else { SELF.act = { kind: 'crank', to: SELF.clamp > 0.5 ? 0 : 1, t: 0 }; aim(1, crankM, () => CRANK_P, 0.6); aim(-1, () => knobM(-1), () => KNOB_P, 0.6); }
  } else if (k === 'Space') {
    e.preventDefault();
    if (!cutDone) return say('Kamień jeszcze nie jest przecięty.', 'The stone is not cut through yet.');
    if (rps > 3 && SELF.lift === 0) return say('Poczekaj, aż tarcza stanie.', 'Wait for the blade to stop.');
    if (S.hold === 'vise' && SELF.clamp > 0.01) return say('Najpierw poluzuj imadło (F).', 'Loosen the vise first (F).');
    SELF.liftTo = SELF.liftTo > 0 ? 0 : 1; SELF.grip = true; home(1, 0.5); home(-1, 0.5);
  }
}
addEventListener('keydown', selfKey);
addEventListener('keyup', (e) => SELF.keys.delete(e.code));
addEventListener('blur', () => SELF.keys.clear());
function resetSelf() { Object.assign(SELF, { z: Z0, motor: false, lift: 0, liftTo: 0, grip: false, clamp: 0, clampTo: 0, touched: false, msg: '', msgT: 0, act: null, hand: { R: null, L: null } }); SELF.keys.clear(); }
function stepSelf(dt) {
  // czynność prawej ręki: włącznik (dojście 0,6 s, wciśnięcie, puszczenie), korbka (obrót, potem gałka)
  const A = SELF.act;
  let pOn = 0, pOff = 0;
  if (A) {
    A.t += dt;
    if (A.kind === 'switch') {
      A.press = seg(A.t, 0.6, 0.85) * (1 - seg(A.t, 0.9, 1.2)); if (A.name === 'on') pOn = A.press; else pOff = A.press;
      if (A.t > 0.85 && !A.done) { A.done = true; SELF.motor = A.name === 'on'; }
      if (A.t > 1.2) { SELF.act = null; home(1, 0.6); }
    } else if (A.kind === 'crank') {
      if (A.t > 0.7) SELF.clamp += (A.to > SELF.clamp ? 1 : -1) * dt / 1.2;
      SELF.clamp = Math.max(0, Math.min(1, SELF.clamp));
      if (A.t > 0.7 && (SELF.clamp === A.to)) { SELF.act = null; home(1, 0.6); home(-1, 0.6); }
    }
  }
  saw.press('on', pOn); saw.press('off', pOff);
  if (pOn > 0.9 && !clicked.on) { clicked.on = true; click('on'); } if (pOn < 0.2) clicked.on = false;
  if (pOff > 0.9 && !clicked.off) { clicked.off = true; click('off'); } if (pOff < 0.2) clicked.off = false;
  motorOn = pumpOn = SELF.motor;
  // posuw: tylko gdy kamień trzymany (palcami albo w zaciśniętym imadle z dłońmi na gałkach)
  const held = SELF.lift === 0 && !SELF.act && (S.hold === 'hands' ? SELF.grip : SELF.clamp > 0.99);
  const fast = SELF.keys.has('ShiftLeft') || SELF.keys.has('ShiftRight'), want = (SELF.keys.has('KeyW') ? -1 : 0) + (SELF.keys.has('KeyS') ? 1 : 0);
  let v = held ? want * (want < 0 ? (fast ? 0.035 : 0.015) : 0.04) : 0;
  if (v < 0 && contactNow && rps < 15) { v = 0; if (SELF.msgT <= 0) say('Tarcza nie tnie — włącz piłę (E) albo cofnij (S).', 'The blade is not cutting — switch on (E) or pull back (S).'); }
  SELF.z = Math.max(ZEND - 0.02, Math.min(Z0, SELF.z + v * dt));
  // silnik: rozruch / wybieg, pod obciążeniem obroty spadają (poślizg; szybki posuw — więcej)
  const loadDrop = contactNow ? Math.min(0.45, Math.max(0, -v) / 0.015 * 0.08) : 0;
  const target = SELF.motor ? SAW.rpm / 60 * (1 - loadDrop) : 0; rps += (target - rps) * (1 - Math.exp(-dt / (SELF.motor ? 0.5 : 2.5))); if (!SELF.motor && rps < 0.05) rps = 0;
  saw.setSpin(rps); saw.tick(dt); saw.setTable(SELF.z); saw.group.updateMatrixWorld(true);
  // imadło, połówki
  if (vise) { const d = VOPEN + (VCLOSE - VOPEN) * SELF.clamp; vise.setOpen(d); vise.setCrank((VOPEN - d) / VPITCH * Math.PI * 2); vise.group.updateMatrixWorld(true); }
  SELF.lift += Math.sign(SELF.liftTo - SELF.lift) * Math.min(Math.abs(SELF.liftTo - SELF.lift), dt / 2.6);
  const sep = cutDone ? 0.5 * saw.kerf + 0.002 : 0, sL = ease(SELF.lift);
  kerfTick(SELF.lift === 0, sep);
  for (const h of halves) {
    const Mt = onTable(h, sep);
    if (SELF.lift <= 0) h.holder.matrix.copy(Mt);
    else { const A2 = Mt.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0.12 * Math.sin(Math.PI * Math.min(1, sL * 1.6)) * (1 - sL), 0)); h.holder.matrix.copy(blendM(A2, showM(h, t), sL, h.side)); }
    h.holder.matrixWorldNeedsUpdate = true;
  }
  scene.updateMatrixWorld(true);
  // dłonie
  for (const [side, key, arm] of [[1, 'R', arms[0]], [-1, 'L', arms[1]]]) {
    if (!SELF.hand[key]) home(side, 0.01);
    const H = SELF.hand[key]; H.t += dt; const s = ease(H.t / H.dur);
    const M = s >= 1 ? H.M() : blendM(H.from.M, H.M(), s, side), P = s >= 1 ? H.P() : lerpPose(H.from.P, H.P(), s);
    arm.hand.pose(P); arm.update(SHOULDER(side), M, POLE(side));
  }
  // gdzie patrzy
  const stoneW = new THREE.Vector3().setFromMatrixPosition(halves[0].holder.matrix).add(new THREE.Vector3(-0.02, 0.01, -0.02));
  if (SELF.act && SELF.act.kind === 'switch') lookAt.copy(saw.buttons.on.mesh.getWorldPosition(new THREE.Vector3())).lerp(stoneW, 0.6);
  else if (SELF.lift > 0) { const mid = new THREE.Vector3().setFromMatrixPosition(halves[0].holder.matrix).add(new THREE.Vector3().setFromMatrixPosition(halves[1].holder.matrix)).multiplyScalar(0.5); lookAt.copy(mid).lerp(bodyPt(0, -0.07, -0.27), seg(SELF.lift, 0.7, 1)); }
  else lookAt.copy(stoneW);
  if (SELF.msgT > 0) SELF.msgT -= dt;
}

/* ---------------- dźwięk (SfxKit z GameLaboratory, dźwięk „stonesaw” — nowy) ---------------- */
// piła w miejscu tarczy (dźwięk przestrzenny, słuchacz — kamera), kliknięcia przycisków, kapanie z kamienia na blat.
// Przeglądarka gra dopiero po pierwszym kliknięciu albo klawiszu.
let sawSnd = null, seeking = false;
const arr = (v) => [v.x, v.y, v.z];
const audioOn = () => S.sound && !seeking && mixer().started && mixer().running;
addEventListener('pointerdown', () => { if (S.sound) mixer().unlock(); }, true);
addEventListener('keydown', () => { if (S.sound) mixer().unlock(); }, true);
function click(name) { if (audioOn()) sfxPlay({ sound: 'ui', params: { kind: 0 } }, { at: arr(saw.buttons[name].mesh.getWorldPosition(new THREE.Vector3())), ref: 0.6, gain: 0.8 }); }
function dripSound(p) { if (audioOn() && Math.random() < 0.6) sfxPlay({ sound: 'splash', params: { size: 0.02 } }, { at: arr(p), ref: 0.4, gain: 0.25 }); }
function sound() {
  if (!audioOn()) { if (sawSnd && (!S.sound || seeking)) { sawSnd.stop(0.3); sawSnd = null; } return; }
  const mx = mixer();
  if (!sawSnd) sawSnd = sfxStart({ sound: 'stonesaw', params: { rpm: 0, load: 0, water: 0 } }, { at: arr(bladeW()), ref: 1.2, bus: 'sfx' });
  sawSnd.set({ rpm: rps * 60, load: cutLoad, water: pumpOn ? 1 : Math.min(0.4, rps / 48) });
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  mx.listen(arr(camera.position), arr(f), arr(u));
}

/* ---------------- okna, pasek ---------------- */
function setUI() {
  const kinds = el('div', { className: 'kinds' });
  for (const [id, k] of Object.entries(AGATE_KINDS)) { const b = el('button', { type: 'button', textContent: T(k.namePl, k.name), className: id === S.kind ? 'on' : '' }); b.onclick = () => { S.kind = id; save(); restart(true); }; kinds.append(b); }
  const r = el('input', { type: 'range', min: 6, max: 10, step: 1, value: Math.round(S.size * 100) }), out = el('output', { textContent: `${Math.round(S.size * 100)} cm` });
  r.oninput = () => { out.textContent = `${r.value} cm`; }; r.onchange = () => { S.size = +r.value / 100; save(); restart(true); };
  const seed = el('input', { type: 'number', min: 1, max: 99999, step: 1, value: S.seed }); seed.onchange = () => { S.seed = Math.max(1, Math.round(+seed.value || 1)); save(); restart(true); };
  const sp = el('div', { className: 'seg' }); for (const v of [0.5, 1, 2]) { const b = el('button', { type: 'button', textContent: `×${String(v).replace('.', ',')}`, className: v === S.speed ? 'on' : '' }); b.onclick = () => { S.speed = v; save(); setUI(); }; sp.append(b); }
  const hs = el('div', { className: 'seg' }); for (const [v, pl, en] of [['hands', 'Palcami', 'By hand'], ['vise', 'W imadle', 'In a vise']]) { const b = el('button', { type: 'button', textContent: T(pl, en), className: v === S.hold ? 'on' : '' }); b.onclick = () => { S.hold = v; save(); restart(true); }; hs.append(b); }
  const cs = el('div', { className: 'seg' }); for (const [v, pl, en] of [['script', 'Przebieg', 'Sequence'], ['self', 'Samemu', 'By yourself']]) { const b = el('button', { type: 'button', textContent: T(pl, en), className: v === S.ctrl ? 'on' : '' }); b.onclick = () => { S.ctrl = v; save(); restart(false); b.blur(); }; cs.append(b); }
  $('cutSet').replaceChildren(el('h3', { textContent: T('Sterowanie', 'Control') }), cs, el('h3', { textContent: T('Trzymanie kamienia', 'Holding the stone') }), hs, el('h3', { textContent: T('Kamień', 'Stone') }), kinds,
    el('div', { className: 'row' }, el('span', { textContent: T('Wielkość', 'Size') }), r, out),
    el('div', { className: 'row' }, el('span', { textContent: T('Kamień nr', 'Stone no.') }), seed, el('span')),
    el('h3', { textContent: T('Tempo', 'Pace') }), sp, el('p', { className: 'note', textContent: kindNote }));
}
function hud() {
  const rpm = Math.round(rps * 60), feed = t > TL.push[0] && t < TL.push[1] ? Math.abs(ZEND - Z0) / (TL.push[1] - TL.push[0]) * 1000 : 0;
  $('status').textContent = `${T('Tarcza', 'Blade')} ${rpm} min⁻¹ · ${T('pompka', 'pump')} ${pumpOn ? T('wł.', 'on') : T('wył.', 'off')} · ${T('posuw', 'feed')} ${feed.toFixed(0)} mm/s · ${T('czas skrócony', 'time compressed')} · ${t.toFixed(1)} s`;
  if (S.ctrl === 'self') $('status').textContent = `${T('Tarcza', 'Blade')} ${rpm} min⁻¹ · ${T('posuw', 'feed')} ${(feedNow * 1000).toFixed(0)} mm/s${cutDone ? ' · ' + T('przecięty', 'cut through') : ''}${SELF.msgT > 0 ? ' · ' + SELF.msg : ''}`;
  $('keys').hidden = S.ctrl !== 'self';
  $('play').textContent = playing ? T('Pauza', 'Pause') : T('Dalej', 'Play');
  $('sound').textContent = S.sound ? T('Dźwięk: wł.', 'Sound: on') : T('Dźwięk: wył.', 'Sound: off');
}
function restart(rebuild) {
  TL = TLS[S.hold];
  if (rebuild) buildStone(); else wet(0);
  if (vise) vise.group.visible = S.hold === 'vise';
  t = 0; rps = 0; cutDone = false; wetness = 0; lastSpray = 0; playing = true; yawOff = pitchOff = 0;
  mudWater(0); MUD.hands = 0; MUD_U.uMud.value = 0; deposit.clear(); tableMin = 1;
  for (const o of D) o.life = -1;
  resetSelf();
  setUI(); if (S.ctrl === 'self') stepSelf(0); else step(0, 0); lookCur.copy(lookAt);
}

/* ---------------- kamera, sterowanie ---------------- */
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; yawOff -= (e.clientX - drag.x) * 0.004; pitchOff = Math.max(-0.8, Math.min(0.8, pitchOff - (e.clientY - drag.y) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('dblclick', () => { yawOff = pitchOff = 0; });
function placeCamera(dt) {
  lookCur.lerp(lookAt, 1 - Math.exp(-dt * 3));
  // głowa: patrzy na cel, lekki oddech; przesunięcie myszą
  const breath = Math.sin(t * 1.6) * 0.003;
  camera.position.copy(EYE).add(new THREE.Vector3(0, breath, 0));
  camera.lookAt(lookCur); camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), yawOff); camera.rotateX(pitchOff);
}
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); camera.aspect = v.w / v.h; camera.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();
$('play').onclick = () => { playing = !playing; hud(); };
$('restart').onclick = () => restart(false);
$('sound').onclick = () => { S.sound = !S.sound; save(); if (S.sound) mixer().unlock(); hud(); };

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true;
function frame(now, fixedDt) {
  const real = fixedDt !== undefined ? fixedDt : Math.min(0.05, (now - last) / 1000); last = now;
  const dt = playing ? real * S.speed : 0;
  if (playing) t = S.ctrl === 'self' ? t + dt : Math.min(TL.end, t + dt);
  if (S.ctrl === 'self') stepSelf(dt); else step(t, dt);
  water(t, dt); placeCamera(real); sound(); hud();
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { if (running) frame(now); requestAnimationFrame(loop); }

// StoneCutApi: seek(t) — przewinięcie (kroki po 1/30 s), state(), set({ kind, seed, size, speed }), restart(),
// pause(true) i frame(dt) — zrzuty bez pętli
window.StoneCutApi = {
  get timeline() { return TL; },
  seek(tt) { seeking = true; restart(false); playing = true; const sp = S.speed; S.speed = 1; while (t < tt - 1e-6) { const d = Math.min(1 / 30, tt - t); t += d; step(t, d); water(t, d); placeCamera(d); } S.speed = sp; lookCur.copy(lookAt); seeking = false; return this.state(); },
  state: () => ({ t, rps, load: cutLoad, mud: { ...MUD }, rpm: Math.round(rps * 60), motorOn, pumpOn, cutDone, wetness, table: saw.table.position.z, drops: D.filter((o) => o.life >= 0).length, kind: S.kind }),
  // advance(s) — symulacja bez rysowania (kroki 1/30 s), też w sterowaniu samemu
  advance(sec) { seeking = true; for (let k = 0; k < Math.round(sec * 30); k++) { const d = 1 / 30; t += d; if (S.ctrl === 'self') stepSelf(d); else step(t, d); water(t, d); placeCamera(d); } seeking = false; return this.state(); },
  key(code, down = true) { if (down) selfKey({ code, target: document.body, preventDefault() {} }); else SELF.keys.delete(code); },
  self: () => ({ ...SELF, keys: [...SELF.keys], hand: undefined }),
  set(o = {}) { for (const k of ['kind', 'seed', 'size', 'speed', 'hold', 'ctrl']) if (o[k] !== undefined) S[k] = o[k]; save(); restart(true); return this.state(); },
  restart: () => restart(false), pause(on) { running = !on; }, frame: (d = 1 / 30) => frame(performance.now(), d),
  objects: () => ({ saw, arms, halves, scene }),
};

buildStone(); restart(false);
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'tornado.stonecut.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  for (const w of ['info', 'perf']) W.show(w, false);
  W.show('settings', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
