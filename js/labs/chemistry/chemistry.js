// Laboratorium chemiczne. Stół laboratoryjny z szkłem (ChemKit: zlewki, kolby, menzurka), odczynniki na półkach
// (butelki z etykietami, wkraplacze, słoiki), palnik Bunsena z trójnogiem i siatką.
// - Naczynie ma zawartość (chem.js: jony w molach, pH z bilansu ładunków, osady, reakcje, ciepło) i jej obraz
//   (render/chem/liquid.js: ciecz z załamaniem i barwą z pochłaniania, smugi świeżo wlanego roztworu, bąble, zawiesina,
//   osad, piana); piana ponad pojemność wypływa z szyjki (effects.js), gorąca ciecz paruje.
// - Przelewanie: naczynie unosi się nad cel, obraca wokół dzióbka i przechyla, aż ciecz sięgnie krawędzi; wydatek
//   z przelewu przez krawędź Q = Cd·⅔·b·√(2g)·h^1,5 (h — wysokość cieczy nad dzióbkiem), struga po torze balistycznym
//   (LiquidKit) trafia w otwór celu. Butelki z półki przelewają tak samo, wkraplacz daje krople po 0,05 ml, słoik
//   z sodą sypie proszek, wstążka magnezu wpada do naczynia.
// - Palnik: gaz i powietrze (płomień niebieski albo świecący), moc grzania naczynia na siatce, próba płomieniowa.
// - Pokazy: pasta do zębów dla słonia (scena startowa), wulkan, złoty deszcz, wodorotlenek miedzi, krew z żelaza,
//   miareczkowanie z fenoloftaleiną, magnez w kwasie, chlorek srebra, tęcza wskaźnika uniwersalnego.
// Dla AI i testów: ChemApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage } from '../../core/stage.js';
import { createJet, tickLiquids } from '../../render/fluid/liquid.js';
import { glassware, stopper, labelTex, label, GLASS } from '../../models/chem/glassware.js';
import { createBurner, hose } from '../../models/chem/burner.js';
import { createBench } from '../../models/chem/bench.js';
import { createVesselVisual } from '../../render/chem/liquid.js';
import { createFoam, createSteam, createFalling } from '../../render/chem/effects.js';
import { Mixture, REAGENTS, SOLIDS, SPECIES, FLAME_SALTS, EQUATIONS, FESCN, gasVolume } from '../../behaviors/chem/chem.js';
import { loadState } from '../shared/saved.js';
import { T, num, translateDom } from '../building/lang.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'tornado.chemistry.v1';
const S = loadState(KEY, { speed: 1, demo: 'elephant', gas: 0.7, air: 0.8, salt: 'NaCl' },
  { speed: [1, 5, 20, 60], demo: (v) => typeof v === 'string', gas: (v) => v >= 0 && v <= 1, air: (v) => v >= 0 && v <= 1, salt: (v) => typeof v === 'string' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };
translateDom();

const stage = createStage($('view'), { far: 400, shadow: 2048 });
const { scene, camera } = stage;
camera.near = 0.02; camera.updateProjectionMatrix();
const bench = createBench(); scene.add(bench.group);
const TOP = bench.top, UP = new THREE.Vector3(0, 1, 0);
// oprawy świetlówkowe nad stołem (ok. 4000 K): ciepłe światło wnętrza obok dziennego z okna
for (const x of [-0.8, 0.8]) { const l = new THREE.SpotLight(0xfff1de, 6, 4, 1.0, 0.8, 2); l.position.set(x, TOP + 1.5, 0.35); l.target.position.set(x * 0.6, TOP, 0.05); scene.add(l, l.target); }

/* ---------------- palnik ---------------- */
const burner = createBurner(), BURNER_POS = new THREE.Vector3(0.62, TOP, 0.06);
burner.group.position.copy(BURNER_POS); scene.add(burner.group);
scene.add(hose(BURNER_POS.clone().add(burner.nozzle), bench.tap));
const TRIPOD = BURNER_POS.clone().setY(TOP + burner.tripodTop);
let burnerOn = false, flameTest = 0, flameSalt = null;

/* ---------------- naczynia ---------------- */
const vessels = []; let nextId = 1, selected = null;
const world = new THREE.Group(); scene.add(world);
const foam = createFoam(), steam = createSteam(), falling = createFalling();
scene.add(foam.mesh, steam.points, falling.mesh);
const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.85, depthWrite: false })); ring.visible = false; ring.renderOrder = 5; scene.add(ring);

function makeVessel(gid, { pos, reagent = null, name = null } = {}) {
  const R = reagent ? REAGENTS[reagent] : null;
  const amber = !!(R && R.amber), gkind = R ? (R.solid ? 'jar' : R.drops ? 'dropper' : 'bottle') : gid;
  const g = glassware(gkind, { amber: amber && gkind !== 'jar' });
  const v = { id: nextId++, g, gid: gkind, reagent, name: name || (R ? T(R.name, R.nameEn) : T(g.def.name, g.def.nameEn)), mix: new Mixture({ glassKg: g.glassKg, area: Math.PI * (g.def.D / 2) * (g.def.D / 2) + Math.PI * g.def.D * g.def.H, path: (g.def.D - 2 * g.def.t) * 100 }),
    group: new THREE.Group(), home: pos.clone(), pos: pos.clone(), quat: new THREE.Quaternion(), anim: null, foamV: 0, stir: 0, onBurner: false, ev: null, hist: [], rod: null, cap: null };
  v.group.add(g.group); v.vis = createVesselVisual(g); g.group.add(v.vis.group);
  if (R) {
    if (gkind === 'bottle') { v.cap = stopper(g, R.plastic ? 'cap' : 'glass'); g.group.add(v.cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.comp && Object.keys(R.comp).length ? 'cz.d.a. · 250 ml' : '250 ml', hazard: R.hazard, band: R.amber ? '#8a4b12' : '#2d5ea8' }), { y0: 0.02, h: 0.06, arc: 1.7 })); }
    else if (gkind === 'dropper') { v.cap = stopper(g, 'dropper'); g.group.add(v.cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: '50 ml', band: '#6b4fa8' }), { y0: 0.012, h: 0.035, arc: 1.8 })); }
    else { v.cap = stopper(g, 'cap'); v.cap.children[0].scale.set(1.05, 0.7, 1.05); g.group.add(v.cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.solid === 'Mg' ? '25 g' : '500 g', band: '#3b7d4a' }), { y0: 0.015, h: 0.045, arc: 1.6 })); }
    refill(v);
  }
  v.group.traverse((o) => { if (o.isMesh) o.userData.vid = v.id; });
  v.group.position.copy(pos); world.add(v.group); vessels.push(v);
  return v;
}
function refill(v) {
  const R = REAGENTS[v.reagent]; if (!R) return; v.mix.empty();
  if (R.solid) { v.stock = R.solid === 'Mg' ? 25 : 500; return; }
  v.mix.add(v.reagent, R.drops ? 0.04 : 0.2);
}
const glassOf = () => vessels.filter((v) => !v.reagent);
const byId = (id) => vessels.find((v) => v.id === id);
function removeVessel(v) { world.remove(v.group); vessels.splice(vessels.indexOf(v), 1); if (selected === v) select(null); vesselUI(); }

// półki: butelki (dolna), wkraplacze i słoiki (górna)
const shelfV = [];
{
  const liq = Object.keys(REAGENTS).filter((k) => !REAGENTS[k].solid && !REAGENTS[k].drops), top = Object.keys(REAGENTS).filter((k) => REAGENTS[k].solid || REAGENTS[k].drops);
  liq.forEach((k, i) => shelfV.push(makeVessel('bottle', { reagent: k, pos: new THREE.Vector3(-1.38 + i * 0.106, bench.shelves[0], bench.shelfZ) })));
  top.forEach((k, i) => shelfV.push(makeVessel('dropper', { reagent: k, pos: new THREE.Vector3(-1.3 + i * 0.12, bench.shelves[1], bench.shelfZ) })));
}

/* ---------------- miejsce na stole ---------------- */
const radiusOf = (v) => v.g.def.D / 2 + (v.g.def.kind === 'cylinder' ? 0.01 : 0);
function freeSpot(r) {
  for (let z of [0.12, 0.0, 0.24, -0.08]) for (let x = -0.9; x <= 0.9; x += 0.04) {
    const p = new THREE.Vector3(x, TOP, z); if (p.distanceTo(BURNER_POS) < 0.17) continue;
    if (vessels.every((o) => o.reagent || o.pos.distanceTo(p) > r + radiusOf(o) + 0.02)) return p;
  }
  return new THREE.Vector3(0, TOP, 0.3);
}
function addGlass(gid, pos) { const v = makeVessel(gid, { pos: pos || freeSpot(GLASS[gid].D / 2) }); select(v); return v; }

/* ---------------- ruch naczyń (animacje) ---------------- */
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
// przelot: z pozycji a do b łukiem nad stołem (bezpieczna wysokość), w czasie dur
function flight(v, to, toQuat, dur = 1.1, then) {
  const from = v.pos.clone(), fq = v.quat.clone(), lift = Math.max(from.y, to.y) + 0.12 + (v.reagent ? 0.05 : 0);
  v.anim = { kind: 'fly', t: 0, dur, step(dt) {
    this.t += dt; const f = Math.min(1, this.t / this.dur), e = ease(f);
    v.pos.lerpVectors(from, to, e); v.pos.y = from.y + (to.y - from.y) * e + Math.sin(Math.PI * e) * (lift - Math.max(from.y, to.y)) * 1.0 + 0 * f;
    v.quat.slerpQuaternions(fq, toQuat || fq, e);
    if (f >= 1) { v.anim = null; if (then) then(); }
  } };
}
const busy = () => vessels.some((v) => v.anim);

// przelewanie: źródło nad celem, obrót wokół dzióbka; ml — ile przelać (Infinity — wszystko)
const jets = [createJet({ d: 0.006 }), createJet({ d: 0.006 })]; for (const j of jets) scene.add(j.group);
function pour(src, dst, ml, done) {
  if (src.anim || dst.anim) return status(T('Naczynie jest w ruchu.', 'The vessel is moving.'));
  if (src.mix.V <= 1e-6) return status(T('W naczyniu nic nie ma.', 'The vessel is empty.'));
  const jet = jets.find((j) => !j.busy) || jets[0]; jet.busy = true;
  const want = Math.min(ml / 1000, src.mix.V), dstC = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y);
  const u = new THREE.Vector3(src.pos.x - dst.pos.x, 0, src.pos.z - dst.pos.z); if (u.lengthSq() < 1e-6) u.set(-1, 0, 0); u.normalize();
  // obrót wokół pionu: dzióbek (lokalne +x) w stronę celu (−u)
  const qYaw = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(u.z, -u.x));
  // dzióbek nad otworem celu, tak wysoko, żeby przechylone naczynie nie zahaczyło o cel
  const spoutW = dstC.clone().addScaledVector(u, dst.g.rim.r * 0.55).add(new THREE.Vector3(0, 0.02 + src.g.def.D * 0.55, 0));
  const poseAt = (th) => { const q = qYaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -th)); const p = spoutW.clone().sub(src.g.spout.clone().applyQuaternion(q)); return { p, q }; };
  const home = src.pos.clone(), homeQ = src.quat.clone(), start = poseAt(0.35);
  let poured = 0, th = 0.35, phase = 'tilt', still = 0;
  const b = src.g.def.kind === 'beaker' ? 0.012 : src.g.def.kind === 'cylinder' ? 0.008 : src.g.rim.r * 1.1;
  flight(src, start.p, start.q, 1.0, () => {
    src.anim = { kind: 'pour', step(dt) {
      // wysokość lustra nad dzióbkiem (w świecie)
      const surf = src.surfW !== undefined ? src.surfW : -1, sp = src.g.spout.clone().applyQuaternion(src.quat).add(src.pos), h = surf - sp.y;
      let Q = h > 0 ? 0.6 * (2 / 3) * (b + 1.5 * h) * Math.sqrt(2 * 9.81) * h ** 1.5 : 0;
      Q = Math.min(Q, src.mix.V / 1000 / Math.max(dt, 1e-3), (want - poured) / 1000 / Math.max(dt, 1e-3));
      if (phase === 'tilt') {
        const target = 2.5e-5 * Math.max(0.3, Math.min(1.6, src.mix.V * 1000 / 100));   // m³/s — ok. 25 ml/s
        th += (Q < target ? 0.75 : -0.25) * dt * (Q > target * 2 ? 3 : 1); th = Math.min(1.53, Math.max(0.3, th));
        if (poured >= want - 1e-7 || src.mix.V < 1e-7) phase = 'back';
        if (th >= 1.52 && Q < 2e-7) { still += dt; if (still > 0.6) phase = 'back'; }
      } else { th -= dt * 1.6; if (th <= 0.3) { src.anim = null; jet.update(dt, { origin: sp, dir: new THREE.Vector3(1, 0, 0), v: 0, on: false }); jet.busy = false; flight(src, home, homeQ, 1.0, () => { if (src.reagent) refill(src); if (done) done(poured); }); return; } }
      const pose = poseAt(th); src.pos.copy(pose.p); src.quat.copy(pose.q);
      const dV = Q * dt * 1000;   // L
      if (dV > 0) { const parcel = src.mix.take(dV); dst.mix.pourIn(parcel); poured += parcel ? parcel.V : 0; dst.stir = Math.max(dst.stir, 0.35); }
      // struga: prędkość wylotu z wysokości lustra, kierunek w stronę celu
      const vOut = Math.sqrt(2 * 9.81 * Math.max(0, h)) * 0.7 + 0.03, dir = u.clone().negate().multiplyScalar(0.3).add(new THREE.Vector3(0, -0.3, 0)).normalize();
      const look = src.mix.look(src.mix.main), att = look.T.map((x) => Math.max(0.02, x) ** 0.12);
      jet.material.attenuationColor.setRGB(...att); jet.material.attenuationDistance = 0.01; jet.material.thickness = 0.01; jet.material.transmission = 1 - look.turb * 0.8; jet.material.color.setRGB(...look.tcol.map((c) => 1 + (c - 1) * look.turb));
      jet.update(dt, { origin: sp, dir, v: Q > 1e-7 ? Math.max(vOut, 0.12) : 0, on: Q > 1e-7, floorY: dst.surfW !== undefined && dst.mix.V > 1e-6 ? dst.surfW : dst.pos.y + dst.g.y0 });
    } };
  });
}
// krople z wkraplacza: pipeta (korek z gruszką) nad naczyniem
function drops(src, dst, n, done) {
  if (src.anim || dst.anim) return;
  const cap = src.cap, R = REAGENTS[src.reagent]; let left = n, t = 0;
  const from = src.pos.clone(), over = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y + 0.1);
  flight(src, over.clone().setY(over.y - src.g.rim.y - 0.0), null, 1.0, () => {
    src.anim = { kind: 'drops', step(dt) {
      t += dt; if (cap) cap.position.y = src.g.rim.y + 0.03 * Math.min(1, t * 2);
      if (left > 0 && t > 0.4) { t = 0.15; left--; const look = src.mix.look(src.mix.main), tip = src.pos.clone().setY(src.pos.y + src.g.rim.y - 0.03);
        falling.add(tip, 0.0018, look.T.map((x) => 0.4 + 0.6 * x), (dst.surfW ?? dst.pos.y + dst.g.y0), () => { dst.mix.add(src.reagent, 0.00005); dst.stir = Math.max(dst.stir, 0.15); }); }
      if (left <= 0 && !falling.busy) { src.anim = null; if (cap) cap.position.y = src.g.rim.y; flight(src, from, null, 1.0, () => { refill(src); if (done) done(); }); }
    } };
  });
  void R;
}
// ciało stałe: słoik nad naczyniem, proszek (soda) albo wstążka (magnez)
function solid(src, dst, grams, done) {
  if (src.anim || dst.anim) return;
  const R = REAGENTS[src.reagent], from = src.pos.clone(), over = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y + 0.08);
  let t = 0, given = 0;
  flight(src, over, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -1.2), 1.1, () => {
    src.anim = { kind: 'solid', step(dt) {
      t += dt; const floorY = dst.surfW ?? dst.pos.y + dst.g.y0;
      if (R.solid === 'Mg') { if (given === 0) { given = grams; falling.add(src.pos.clone().add(new THREE.Vector3(0.01, 0.02, 0)), 0.004, [0.75, 0.76, 0.78], floorY, () => { dst.mix.add(src.reagent, grams); dst.stir = Math.max(dst.stir, 0.2); }); } }
      else if (given < grams) { const g = Math.min(grams - given, grams * dt / 1.2); given += g; for (let i = 0; i < 3; i++) falling.add(src.pos.clone().add(new THREE.Vector3(0.015 + Math.random() * 0.01, -0.01, (Math.random() - 0.5) * 0.02)), 0.0012, [0.97, 0.97, 0.95], floorY, null, new THREE.Vector3((Math.random() - 0.5) * 0.05, -0.1, 0)); dst.mix.add(src.reagent, g); dst.stir = Math.max(dst.stir, 0.25); }
      if (given >= grams && t > 1.4) { src.anim = null; flight(src, from, new THREE.Quaternion(), 1.0, () => { if (done) done(); }); }
    } };
  });
}
// dolanie odczynnika z półki: butelka (ml), wkraplacz (krople), słoik (g)
function addReagent(dst, key, amount, done) {
  const src = shelfV.find((v) => v.reagent === key); if (!src || !dst) return;
  const R = REAGENTS[key];
  if (R.solid) solid(src, dst, amount, done); else if (R.drops) drops(src, dst, Math.max(1, Math.round(amount)), done); else pour(src, dst, amount, done);
}
// przestawienie na palnik i z powrotem
function toBurner(v, on = true) {
  if (v.anim) return;
  if (on) { const o = vessels.find((x) => x !== v && x.onBurner); if (o) toBurner(o, false); v.onBurner = true; v.before = v.pos.clone(); flight(v, TRIPOD.clone(), null, 1.1); }
  else { v.onBurner = false; const b = v.before, p = b && vessels.every((o) => o === v || o.reagent || o.pos.distanceTo(b) > radiusOf(o) + radiusOf(v)) ? b : freeSpot(radiusOf(v)); v.home.copy(p); flight(v, p, null, 1.1); }
}
// mieszanie bagietką: szklany pręt krąży w naczyniu
const rodGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.25, 12);
function stir(v, sec = 4) {
  if (!v.rod) { const b = new THREE.Mesh(rodGeo, (v.g.group.children[1] || v.g.group.children[0]).material); b.renderOrder = 15; v.rod = b; v.group.add(b); }
  v.stirT = sec;
}

/* ---------------- wskazywanie i przeciąganie ---------------- */
const cv = stage.renderer.domElement, ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pointer(e) { const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); }
function pickVessel() { const hits = ray.intersectObjects(world.children, true); for (const h of hits) { const v = byId(h.object.userData.vid); if (v) return v; } return null; }
function benchPoint() { const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(UP, -TOP), p) ? p : null; }
let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId); pointer(e);
  const v = e.button === 0 ? pickVessel() : null;
  drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, v, moved: false };
  if (v) select(v);
});
cv.addEventListener('pointermove', (e) => {
  pointer(e); if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
  if (!drag.moved) return;
  if (drag.v && !drag.v.reagent && !drag.v.anim) {
    const p = benchPoint(); if (!p) return; const [W, D] = bench.size;
    p.x = Math.max(-W / 2 + 0.08, Math.min(W / 2 - 0.08, p.x)); p.z = Math.max(-D / 2 + 0.25, Math.min(D / 2 - 0.06, p.z));
    const nearB = Math.hypot(p.x - TRIPOD.x, p.z - TRIPOD.z) < 0.09;
    const q = nearB ? TRIPOD.clone() : p.setY(TOP); if (!nearB && q.distanceTo(BURNER_POS) < 0.13) return;
    if (vessels.some((o) => o !== drag.v && !o.reagent && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < radiusOf(o) + radiusOf(drag.v) + 0.005)) return;
    if (nearB && vessels.some((o) => o !== drag.v && o.onBurner)) return;
    drag.v.pos.copy(q); drag.v.onBurner = nearB; drag.v.home.copy(q);
    return;
  }
  orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(0.02, Math.min(1.45, orbit.pitch + dy * 0.004));
});
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(6, Math.max(0.12, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
const held = new Set();
addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => held.clear());
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
  if ((e.code === 'Delete' || e.code === 'Backspace') && selected && !selected.reagent && !selected.anim) removeVessel(selected);
  if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel'));
});

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0.1, TOP + 0.12, 0.05), dist: 1.15, yaw: 0.18, pitch: 0.3 };
const CAMS = { [T('Stół', 'Bench')]: { yaw: 0.18, pitch: 0.3, dist: 1.15, t: [0.1, TOP + 0.12, 0.05] }, [T('Palnik', 'Burner')]: { yaw: 0.25, pitch: 0.22, dist: 0.6, t: [BURNER_POS.x, TOP + 0.17, BURNER_POS.z] }, [T('Półki', 'Shelves')]: { yaw: 0, pitch: 0.12, dist: 1.9, t: [0, TOP + 0.45, -0.2] }, [T('Naczynie', 'Vessel')]: 'sel' };
const setCam = (v) => { if (v === 'sel') { if (!selected) return; orbit.target.copy(selected.pos).add(new THREE.Vector3(0, selected.g.def.H * 0.5, 0)); orbit.dist = Math.max(0.22, selected.g.def.H * 3.2); orbit.pitch = 0.18; return; } Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist }); orbit.target.set(...v.t); };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => setCam(v); return b; }));
const fwd = new THREE.Vector3(), side = new THREE.Vector3();
function moveKeys(dt) { const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0); if (!f && !s) return; fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x); const v = Math.max(0.3, orbit.dist) * 0.7 * dt; orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v); }

/* ---------------- okna ---------------- */
const opt = (v, t) => el('option', { value: String(v), textContent: t });
const statRows = (rows) => el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), typeof b === 'string' ? el('b', { textContent: b }) : b]));
function glassUI() {
  const ids = ['beaker100', 'beaker250', 'beaker600', 'flask250', 'flask500', 'cylinder100', 'tube'];
  $('glassCat').replaceChildren(el('div', { className: 'chemGrid' }, ...ids.map((k) => { const b = el('button', { type: 'button', textContent: T(GLASS[k].name, GLASS[k].nameEn) }); b.onclick = () => addGlass(k); return b; })),
    el('p', { className: 'note', textContent: T('Klik — stawia naczynie na wolnym miejscu stołu. Szkło borokrzemowe 3.3 (wytrzymuje ogrzewanie palnikiem); podziałki z białej emalii na wysokości wyliczonej z objętości wnętrza.', 'Click — puts the vessel on a free spot on the bench. Borosilicate glass 3.3 (stands burner heating); white enamel graduations at heights computed from the inner volume.') }));
}
const fmtC = (c) => (c >= 0.1 ? `${num(c, 2)} M` : c >= 1e-3 ? `${num(c * 1000, 1)} mM` : `${num(c * 1e6, 0)} µM`);
const swatch = (rgb) => { const s = el('span', { className: 'chemSwatch' }); s.style.background = `rgb(${rgb.map((v) => Math.round(255 * Math.min(1, v) ** (1 / 2.2))).join(',')})`; return s; };
let uiT = 0;
function vesselUI(full = true) {
  const box = $('vessel'), v = selected;
  if (!v) { box.replaceChildren(el('p', { className: 'note', textContent: T('Kliknij naczynie na stole albo dodaj nowe w oknie Szkło.', 'Click a vessel on the bench or add one in the Glassware window.') })); return; }
  const rep = v.mix.report(), ml = rep.V * 1000, look = v.mix.look(v.mix.main);
  const kids = [el('h3', { className: 'chemH', textContent: v.name })];
  const ph = rep.pH;
  kids.push(statRows([[T('Objętość', 'Volume'), `${num(ml, ml < 10 ? 1 : 0)} ml${v.g.cap ? ` / ${v.g.cap} ml` : ''}`], [T('Temperatura', 'Temperature'), `${num(rep.T, 1)} °C`], [T('pH', 'pH'), ph === null ? '—' : num(ph, 2)], [T('Barwa', 'Colour'), el('b', {}, swatch(look.turb > 0.2 ? look.tcol : look.T), document.createTextNode(look.turb > 0.3 ? T('mętny', 'cloudy') : look.T.every((x) => x > 0.9) ? T('bezbarwny', 'colourless') : T('klarowny', 'clear')))], ...(v.onBurner ? [[T('Na palniku', 'On the burner'), burnerOn ? `${num(heatW(), 0)} W` : T('palnik zgaszony', 'burner off')]] : [])]));
  // skład
  if (rep.ions.length) { kids.push(el('h3', { className: 'chemH', textContent: T('Skład roztworu', 'Solution') })); kids.push(statRows(rep.ions.sort((a, b) => b.c - a.c).slice(0, 10).map((q) => [SPECIES[q.k] ? SPECIES[q.k].f : q.k, fmtC(q.c)]))); }
  if (rep.solids.length) { kids.push(el('h3', { className: 'chemH', textContent: T('Osady i ciała stałe', 'Precipitates and solids') })); kids.push(statRows(rep.solids.map((q) => [T(SOLIDS[q.k].name, SOLIDS[q.k].nameEn), `${num(q.g, q.g < 0.1 ? 3 : 2)} g`]))); }
  const tot = v.mix.total, gas = [['CO2', 'CO₂'], ['O2', 'O₂'], ['H2', 'H₂']].filter(([k]) => tot[k] > 1e-6);
  if (gas.length || tot.vapor > 1e-5) kids.push(statRows([...gas.map(([k, f]) => [T(`Wydzielony ${f}`, `${f} given off`), `${num(gasVolume(tot[k], 20) * 1000, 2)} l`]), ...(tot.vapor > 1e-5 ? [[T('Odparowana woda', 'Water boiled off'), `${num(tot.vapor * 1000, 1)} ml`]] : [])]));
  // reakcje w toku
  const ev = v.ev, rx = ev ? Object.entries(ev.react).filter(([, r]) => Math.abs(r) > 1e-7).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) : [];
  const fe = (rep.ions.find((q) => q.k === 'FeSCN2+') || {}).c > 1e-5;
  if (rx.length || fe) {
    kids.push(el('h3', { className: 'chemH', textContent: T('Reakcje', 'Reactions') }));
    for (const [k, r] of rx.slice(0, 4)) { const E = EQUATIONS[k]; if (!E) continue; kids.push(el('div', { className: 'chemEq', textContent: r < 0 && !['H2O2', 'Mg', 'CO2', 'CuO'].includes(k) ? E.eq.replace('→', '←').replace('↓', '') + T(' (rozpuszczanie)', ' (dissolving)') : E.eq }, el('small', { textContent: `${T(E.name, E.nameEn)} · ${num(Math.abs(r) * 1000, 3)} mmol/s${E.dH ? ` · ΔH ${E.dH > 0 ? '+' : ''}${num(E.dH, 1)} kJ/mol` : ''}` }))); }
    if (fe) kids.push(el('div', { className: 'chemEq', textContent: FESCN.eq }, el('small', { textContent: T(FESCN.name, FESCN.nameEn) })));
  }
  // wykres temperatury i pH
  const cvs = el('canvas', { className: 'chemChart', width: 560, height: 200 }); kids.push(cvs); drawChart(cvs, v);
  if (full && !v.reagent) {
    // dolewanie
    kids.push(el('h3', { className: 'chemH', textContent: T('Dolej z półki', 'Add from the shelf') }));
    const rs = el('select', {}); rs.append(...Object.entries(REAGENTS).map(([k, R]) => opt(k, T(R.name, R.nameEn)))); rs.value = v.lastR || 'water';
    const am = el('input', { type: 'range' }), ao = el('output');
    const setR = () => { const R = REAGENTS[rs.value]; v.lastR = rs.value; if (R.solid) Object.assign(am, { min: R.solid === 'Mg' ? 0.02 : 1, max: R.solid === 'Mg' ? 0.3 : 20, step: R.solid === 'Mg' ? 0.01 : 0.5 }); else if (R.drops) Object.assign(am, { min: 1, max: 20, step: 1 }); else Object.assign(am, { min: 1, max: Math.max(5, Math.floor((v.g.volMax * 1e6 - ml) * 0.95)), step: 1 }); am.value = String(v.lastA && v.lastA[rs.value] || (R.solid ? (R.solid === 'Mg' ? 0.1 : 10) : R.drops ? 3 : Math.min(50, Number(am.max)))); out(); };
    const out = () => { const R = REAGENTS[rs.value]; ao.textContent = R.solid ? `${num(+am.value, R.solid === 'Mg' ? 2 : 1)} g` : R.drops ? `${am.value} ${T('kr.', 'dr.')}` : `${am.value} ml`; (v.lastA = v.lastA || {})[rs.value] = +am.value; };
    rs.onchange = setR; am.oninput = out; setR();
    const go = el('button', { type: 'button', textContent: T('Dolej', 'Add') }); go.onclick = () => { const R = REAGENTS[rs.value]; addReagent(v, rs.value, R.solid || R.drops ? +am.value : +am.value); };
    kids.push(el('div', { className: 'chemRow' }, rs), el('div', { className: 'chemRow' }, am, ao, go));
    // przelewanie
    const others = glassOf().filter((o) => o !== v);
    if (others.length && ml > 0.5) {
      kids.push(el('h3', { className: 'chemH', textContent: T('Przelej do', 'Pour into') }));
      const ts = el('select', {}); ts.append(...others.map((o) => opt(o.id, `${o.name} #${o.id}`)));
      const pa = el('input', { type: 'range', min: 1, max: Math.max(1, Math.ceil(ml)), step: 1, value: Math.ceil(ml) }), po = el('output', { textContent: `${Math.ceil(ml)} ml` }); pa.oninput = () => { po.textContent = +pa.value >= Math.ceil(ml) ? T('wszystko', 'all') : `${pa.value} ml`; };
      const pb = el('button', { type: 'button', textContent: T('Przelej', 'Pour') }); pb.onclick = () => pour(v, byId(+ts.value), +pa.value >= Math.ceil(ml) ? Infinity : +pa.value);
      kids.push(el('div', { className: 'chemRow' }, ts), el('div', { className: 'chemRow' }, pa, po, pb));
    }
    // czynności
    const bb = el('button', { type: 'button', textContent: v.onBurner ? T('Zdejmij z palnika', 'Take off the burner') : T('Postaw na palniku', 'Put on the burner') }); bb.onclick = () => { toBurner(v, !v.onBurner); vesselUI(); };
    const sb = el('button', { type: 'button', textContent: T('Wymieszaj bagietką', 'Stir with a rod') }); sb.onclick = () => stir(v);
    const eb = el('button', { type: 'button', textContent: T('Wylej (zlew)', 'Empty (sink)') }); eb.onclick = () => { v.mix.empty(); v.foamV = 0; v.hist = []; vesselUI(); };
    const rb = el('button', { type: 'button', textContent: T('Zabierz ze stołu', 'Take away') }); rb.onclick = () => removeVessel(v);
    kids.push(el('div', { className: 'btns' }, bb, sb, eb, rb));
  }
  box.replaceChildren(...kids);
}
function drawChart(cvs, v) {
  const g = cvs.getContext('2d'), W = cvs.width, H = cvs.height, css = getComputedStyle(document.documentElement), col = (n, d) => (css.getPropertyValue(n).trim() || d);
  g.clearRect(0, 0, W, H); const L = v.hist; if (L.length < 2) { g.fillStyle = col('--dim', '#888'); g.font = '22px "Space Grotesk", sans-serif'; g.fillText(T('Wykres temperatury i pH pojawi się po chwili', 'The temperature and pH chart appears shortly'), 16, H / 2); return; }
  const t0 = L[0].t, t1 = L[L.length - 1].t, X = (t) => 40 + (W - 80) * (t - t0) / Math.max(1e-6, t1 - t0);
  g.strokeStyle = col('--line', '#444'); g.lineWidth = 1; for (let i = 0; i <= 4; i++) { const y = 10 + (H - 30) * i / 4; g.beginPath(); g.moveTo(40, y); g.lineTo(W - 40, y); g.stroke(); }
  const line = (key, lo, hi, c) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); L.forEach((p, i) => { if (p[key] === null) return; const y = 10 + (H - 30) * (1 - (p[key] - lo) / (hi - lo)); i ? g.lineTo(X(p.t), y) : g.moveTo(X(p.t), y); }); g.stroke(); };
  line('T', 0, 110, '#ff7a45'); line('pH', 0, 14, '#4aa8ff');
  g.font = '20px "IBM Plex Mono", monospace'; g.fillStyle = '#ff7a45'; g.fillText('T 0–110 °C', 44, H - 4); g.fillStyle = '#4aa8ff'; g.fillText('pH 0–14', W - 150, H - 4);
}
function burnerUI() {
  const kids = [];
  const on = el('button', { type: 'button', textContent: burnerOn ? T('Zgaś palnik', 'Turn the burner off') : T('Zapal palnik', 'Light the burner') }); on.onclick = () => { burnerOn = !burnerOn; burnerUI(); vesselUI(); };
  kids.push(el('div', { className: 'btns' }, on));
  const gs = el('input', { type: 'range', min: 0.1, max: 1, step: 0.05, value: S.gas }), go = el('output', { textContent: `${Math.round(S.gas * 150)} l/h` }); gs.oninput = () => { S.gas = +gs.value; go.textContent = `${Math.round(S.gas * 150)} l/h`; save(); };
  const as = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: S.air }), ao = el('output', { textContent: `${Math.round(S.air * 100)} %` }); as.oninput = () => { S.air = +as.value; ao.textContent = `${Math.round(S.air * 100)} %`; save(); };
  kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Gaz', 'Gas') }), gs, go), el('div', { className: 'chemRow' }, el('span', { textContent: T('Powietrze', 'Air') }), as, ao));
  kids.push(el('p', { className: 'note', textContent: T('Gaz ziemny (metan) do 150 l/h — ok. 1,5 kW. Otwarte powietrze: płomień niebieski, gorący (ok. 1500 °C), stożek wewnętrzny; zamknięte: żółty, świecący od sadzy, chłodniejszy — do naczynia trafia mniej ciepła.', 'Natural gas (methane) up to 150 l/h — about 1.5 kW. Air open: a hot blue flame (about 1500 °C) with an inner cone; closed: yellow, luminous with soot, cooler — less heat reaches the vessel.') }));
  kids.push(el('h3', { className: 'chemH', textContent: T('Próba płomieniowa', 'Flame test') }));
  const ss = el('select', {}); ss.append(...Object.entries(FLAME_SALTS).map(([k, f]) => opt(k, `${T(f.name, f.nameEn)} (${f.nm} nm)`))); ss.value = FLAME_SALTS[S.salt] ? S.salt : 'NaCl'; ss.onchange = () => { S.salt = ss.value; save(); };
  const ft = el('button', { type: 'button', textContent: T('Wprowadź do płomienia', 'Put into the flame') }); ft.onclick = () => doFlameTest(ss.value);
  kids.push(el('div', { className: 'chemRow' }, ss), el('div', { className: 'btns' }, ft));
  kids.push(el('p', { className: 'note', textContent: T('Druciki z niklochromu zwilżone kwasem solnym i zanurzone w soli: w płomieniu elektrony atomów metalu przechodzą na wyższe poziomy i wracając, świecą barwą charakterystyczną dla pierwiastka.', 'A nichrome wire loop moistened with hydrochloric acid and dipped in the salt: in the flame the metal atoms’ electrons jump to higher levels and, falling back, glow in the colour of the element.') }));
  $('burnerBox').replaceChildren(...kids);
}
// drucik z oczkiem wprowadzany w płomień
const loop = (() => { const g = new THREE.Group(), wire = new THREE.MeshStandardMaterial({ color: 0x9a9a98, metalness: 1, roughness: 0.4 }); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 0.12, 6).rotateZ(Math.PI / 2), wire); rod.position.x = -0.06; const eye = new THREE.Mesh(new THREE.TorusGeometry(0.002, 0.0005, 6, 16), wire); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.7 })); hd.position.x = -0.16; g.add(rod, eye, hd); g.visible = false; g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = 'clash'; }); scene.add(g); return g; })();
function doFlameTest(k) {
  if (!burnerOn) { burnerOn = true; burnerUI(); }
  const o = vessels.find((v) => v.onBurner); if (o) status(T('Na trójnogu stoi naczynie — próbę płomieniową lepiej robić bez niego (płomień jest pod siatką).', 'There is a vessel on the tripod — the flame test is better without it (the flame is under the gauze).'));
  flameSalt = FLAME_SALTS[k]; flameTest = 5;
}
const heatW = () => (burnerOn ? 1500 * S.gas * (0.18 + 0.27 * Math.min(1, S.air / 0.35)) : 0);

/* ---------------- pokazy ---------------- */
const DEMOS = {
  elephant: { name: 'Pasta do zębów dla słonia', nameEn: 'Elephant toothpaste', text: ['Perhydrol (30 % H₂O₂) z płynem do naczyń i barwnikiem w kolbie 500 ml. Jodek potasu jest katalizatorem rozkładu: 2 H₂O₂ → 2 H₂O + O₂. Reakcja jest egzotermiczna, więc sama się przyspiesza (prawo Arrheniusa) — tlen spieniony przez detergent wystrzeliwuje z kolby. Jod barwi pianę na żółtobrązowo.', 'Perhydrol (30 % H₂O₂) with washing-up liquid and dye in a 500 ml flask. Potassium iodide catalyses the decomposition: 2 H₂O₂ → 2 H₂O + O₂. The reaction is exothermic, so it speeds itself up (Arrhenius law) — the oxygen, foamed by the detergent, shoots out of the flask. Iodine tints the foam yellow-brown.'],
    setup() { const f = addGlass('flask500', new THREE.Vector3(0.0, TOP, 0.08)), b = addGlass('beaker100', new THREE.Vector3(-0.22, TOP, 0.12)); f.mix.add('H2O2', 0.06); f.mix.add('soap', 0.01); f.mix.add('dyeR', 0.0006); b.mix.add('KIsat', 0.02); select(f); return { f, b }; },
    steps: [[T('Wlej jodek potasu do kolby', 'Pour the potassium iodide into the flask'), (o) => pour(o.b, o.f, Infinity)]] },
  volcano: { name: 'Wulkan z sody i octu', nameEn: 'Baking soda volcano', text: ['Ocet z płynem do naczyń i czerwonym barwnikiem. Soda oczyszczona rozpuszcza się, a wodorowęglan z kwasem octowym daje kwas węglowy, który rozpada się na wodę i CO₂ — roztwór jest przesycony, gaz uchodzi bąblami, detergent robi z nich pianę. Reakcja jest endotermiczna: ciecz się ochładza.', 'Vinegar with washing-up liquid and red dye. The baking soda dissolves, and bicarbonate with acetic acid gives carbonic acid, which breaks into water and CO₂ — the solution is supersaturated, the gas escapes as bubbles and the detergent foams them. The reaction is endothermic: the liquid cools down.'],
    setup() { const f = addGlass('flask250', new THREE.Vector3(0.0, TOP, 0.08)); f.mix.add('vinegar', 0.1); f.mix.add('soap', 0.006); f.mix.add('dyeR', 0.0004); select(f); return { f }; },
    steps: [[T('Wsyp 12 g sody oczyszczonej', 'Tip in 12 g of baking soda'), (o) => addReagent(o.f, 'soda', 12)]] },
  golden: { name: 'Złoty deszcz (jodek ołowiu)', nameEn: 'Golden rain (lead iodide)', text: ['Azotan ołowiu z jodkiem potasu strąca żółty PbI₂. Jego rozpuszczalność rośnie z temperaturą ponad dziesięciokrotnie: na gorąco osad znika, a przy stygnięciu wraca jako błyszczące, złote płytki. Do stygnięcia ustaw czas × 60.', 'Lead nitrate with potassium iodide precipitates yellow PbI₂. Its solubility grows more than tenfold with temperature: hot, the precipitate disappears, and on cooling it comes back as shiny golden plates. For the cooling set time × 60.'],
    setup() { const b = addGlass('beaker600', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('water', 0.15); b.mix.add('PbNO3', 0.01); select(b); return { b }; },
    steps: [[T('Dolej 20 ml KI 0,1 mol/dm³', 'Add 20 ml of KI 0.1 mol/dm³'), (o) => addReagent(o.b, 'KI', 20)], [T('Postaw na palniku i zapal', 'Put it on the burner and light it'), (o) => { toBurner(o.b, true); burnerOn = true; S.air = 0.9; S.gas = 1; burnerUI(); }], [T('Zdejmij z palnika, zgaś, czas × 60', 'Take it off, turn off, time × 60'), (o) => { toBurner(o.b, false); burnerOn = false; S.speed = 60; $('speed').value = '60'; burnerUI(); }]] },
  copper: { name: 'Wodorotlenek i tlenek miedzi', nameEn: 'Copper hydroxide and oxide', text: ['Siarczan miedzi z wodorotlenkiem sodu strąca niebieski, galaretowaty Cu(OH)₂. Ogrzewany traci wodę i czernieje: Cu(OH)₂ → CuO + H₂O.', 'Copper sulfate with sodium hydroxide precipitates blue gelatinous Cu(OH)₂. When heated it loses water and turns black: Cu(OH)₂ → CuO + H₂O.'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('CuSO4', 0.03); b.mix.add('water', 0.05); select(b); return { b }; },
    steps: [[T('Dolej 30 ml NaOH', 'Add 30 ml of NaOH'), (o) => addReagent(o.b, 'NaOH', 30)], [T('Ogrzej na palniku', 'Heat on the burner'), (o) => { toBurner(o.b, true); burnerOn = true; S.gas = 1; S.air = 0.9; S.speed = 5; $('speed').value = '5'; burnerUI(); }]] },
  blood: { name: 'Krew z żelaza i tiocyjanianu', nameEn: 'Iron thiocyanate “blood”', text: ['Jony żelaza(III) z tiocyjanianem tworzą krwistoczerwony kompleks [Fe(SCN)]²⁺ — barwa pojawia się od razu tam, gdzie roztwory się spotkały, i rozchodzi przy mieszaniu.', 'Iron(III) ions with thiocyanate form the blood-red [Fe(SCN)]²⁺ complex — the colour appears at once where the solutions meet and spreads as they mix.'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('water', 0.12); b.mix.add('FeCl3', 0.006); select(b); return { b }; },
    steps: [[T('Dolej 6 ml KSCN', 'Add 6 ml of KSCN'), (o) => addReagent(o.b, 'KSCN', 6)], [T('Wymieszaj bagietką', 'Stir with a rod'), (o) => stir(o.b)]] },
  titration: { name: 'Miareczkowanie z fenoloftaleiną', nameEn: 'Titration with phenolphthalein', text: ['20 ml NaOH 1 mol/dm³ z fenoloftaleiną jest malinowe (pH > 9). Kwas solny z menzurki zobojętnia zasadę; przy 20 ml kwasu (punkt równoważnikowy) pH spada skokiem i roztwór się odbarwia. Zobojętnianie grzeje: 55,8 kJ na mol wody.', '20 ml of 1 mol/dm³ NaOH with phenolphthalein is pink (pH > 9). Hydrochloric acid from the cylinder neutralises the base; at 20 ml of acid (the equivalence point) the pH drops sharply and the solution turns colourless. Neutralisation heats: 55.8 kJ per mole of water.'],
    setup() { const f = addGlass('flask250', new THREE.Vector3(0.0, TOP, 0.08)), c = addGlass('cylinder100', new THREE.Vector3(-0.22, TOP, 0.1)); f.mix.add('NaOH', 0.02); f.mix.add('water', 0.04); f.mix.add('php', 0.0001); c.mix.add('HCl', 0.03); select(f); return { f, c }; },
    steps: [[T('Dolej 10 ml kwasu z menzurki', 'Add 10 ml of acid from the cylinder'), (o) => pour(o.c, o.f, 10)], [T('Dolej jeszcze 8 ml', 'Add another 8 ml'), (o) => pour(o.c, o.f, 8)], [T('Dolej 3 ml — punkt końcowy', 'Add 3 ml — end point'), (o) => pour(o.c, o.f, 3)]] },
  magnesium: { name: 'Magnez w kwasie solnym', nameEn: 'Magnesium in hydrochloric acid', text: ['Magnez wypiera wodór z kwasu: Mg + 2 H⁺ → Mg²⁺ + H₂↑. Bąble wodoru powstają na powierzchni wstążki, która maleje; reakcja grzeje roztwór (−467 kJ/mol).', 'Magnesium displaces hydrogen from the acid: Mg + 2 H⁺ → Mg²⁺ + H₂↑. Hydrogen bubbles form on the ribbon’s surface as it shrinks; the reaction warms the solution (−467 kJ/mol).'],
    setup() { const b = addGlass('beaker250', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('HCl', 0.06); select(b); return { b }; },
    steps: [[T('Wrzuć 0,1 g wstążki magnezu', 'Drop in 0.1 g of magnesium ribbon'), (o) => addReagent(o.b, 'Mg', 0.1)]] },
  silver: { name: 'Chlorek srebra', nameEn: 'Silver chloride', text: ['Azotan srebra z chlorkiem sodu strąca biały, serowaty chlorek srebra (iloczyn rozpuszczalności 1,8·10⁻¹⁰), który powoli opada na dno.', 'Silver nitrate with sodium chloride precipitates white, curdy silver chloride (solubility product 1.8·10⁻¹⁰), which slowly settles.'],
    setup() { const b = addGlass('beaker100', new THREE.Vector3(-0.05, TOP, 0.1)); b.mix.add('NaCl', 0.02); b.mix.add('water', 0.03); select(b); return { b }; },
    steps: [[T('Dolej 10 ml AgNO₃', 'Add 10 ml of AgNO₃'), (o) => addReagent(o.b, 'AgNO3', 10)]] },
  rainbow: { name: 'Tęcza wskaźnika uniwersalnego', nameEn: 'Universal indicator rainbow', text: ['Trzy zlewki: kwas solny, woda, wodorotlenek sodu. Wskaźnik uniwersalny przybiera barwę zależną od pH — czerwoną w kwasie, zieloną w obojętnym, fioletową w zasadzie. Potem możesz je ze sobą mieszać.', 'Three beakers: hydrochloric acid, water, sodium hydroxide. The universal indicator takes a colour that depends on the pH — red in acid, green when neutral, violet in base. Then you can mix them.'],
    setup() { const a = addGlass('beaker100', new THREE.Vector3(-0.3, TOP, 0.1)), w = addGlass('beaker100', new THREE.Vector3(-0.15, TOP, 0.1)), n = addGlass('beaker100', new THREE.Vector3(0.0, TOP, 0.1)); a.mix.add('HCl', 0.05); w.mix.add('water', 0.05); n.mix.add('NaOH', 0.05); select(w); return { a, w, n }; },
    steps: [[T('Wkrop wskaźnik do kwasu', 'Drop indicator into the acid'), (o) => addReagent(o.a, 'univ', 5)], [T('… do wody', '… into the water'), (o) => addReagent(o.w, 'univ', 5)], [T('… do zasady', '… into the base'), (o) => addReagent(o.n, 'univ', 5)]] },
};
let demoObj = null, demoDone = new Set();
function clearBench() { for (const v of glassOf()) { world.remove(v.group); vessels.splice(vessels.indexOf(v), 1); } select(null); foam.clear(); steam.clear(); burnerOn = false; burnerUI(); }
function prepDemo(id) { if (busy()) return; clearBench(); const D = DEMOS[id]; if (!D) return; S.demo = id; $('demo').value = id; save(); demoObj = D.setup(); demoDone = new Set(); S.speed = 1; $('speed').value = '1'; demoUI(); setCam(CAMS[Object.keys(CAMS)[0]]); }
function demoUI() {
  const D = DEMOS[S.demo]; if (!D) { $('demoBox').replaceChildren(); return; }
  const kids = [el('h3', { className: 'chemH', textContent: T(D.name, D.nameEn) }), el('p', { className: 'note', textContent: T(D.text[0], D.text[1]) })];
  const st = el('div', { className: 'chemSteps' });
  D.steps.forEach(([t, fn], i) => { const b = el('button', { type: 'button', textContent: `${i + 1}. ${t}`, className: demoDone.has(i) ? 'done' : '' }); b.onclick = () => { if (!demoObj) prepDemo(S.demo); if (busy()) return status(T('Poczekaj, aż skończy się poprzednia czynność.', 'Wait until the previous action finishes.')); fn(demoObj); demoDone.add(i); demoUI(); }; st.append(b); });
  kids.push(st); $('demoBox').replaceChildren(...kids);
}
$('demo').replaceChildren(...Object.entries(DEMOS).map(([k, D]) => opt(k, T(D.name, D.nameEn)))); $('demo').value = DEMOS[S.demo] ? S.demo : 'elephant';
$('demo').onchange = () => { S.demo = $('demo').value; save(); demoObj = null; demoUI(); };
$('prep').onclick = () => prepDemo($('demo').value);
$('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = +$('speed').value; save(); };
$('clear').onclick = () => { if (!busy()) { clearBench(); demoObj = null; demoUI(); } };

function select(v) {
  selected = v; ring.visible = !!v && !v.reagent; vesselUI();
}

/* ---------------- symulacja ---------------- */
const qInv = new THREE.Quaternion(), tmpV = new THREE.Vector3();
let simT = 0;
function simStep(dt) {
  const cdt = dt * S.speed;
  simT += cdt;
  for (const v of vessels) {
    if (v.anim) v.anim.step(dt);
    v.group.position.copy(v.pos); v.group.quaternion.copy(v.quat); v.group.updateMatrixWorld(true);
    if (v.reagent) { v.surfW = undefined; }
    // chemia
    const onB = v.onBurner && !v.anim && v.pos.distanceTo(TRIPOD) < 0.01;
    const V = v.mix.V, y = V > 0 ? v.g.yAt(V / 1000) : 0; v.mix.area0 = Math.PI * v.g.rAt(Math.max(0.001, y)) ** 2;
    if (v.stirT > 0) { v.stirT -= dt; v.stir = 1; } else v.stir = Math.max(0, v.stir - dt * 0.5);
    if (!v.reagent || v.mix.V > 0) v.ev = v.mix.step(cdt, { heatW: onB ? heatW() : 0, stir: v.stir });
    // gaz → piana albo bąble
    const ev = v.ev || { gasMol: {}, gas: 0, vapor: 0 }, T0 = v.mix.T, gasV = gasVolume(ev.gas || 0, T0), vapV = (ev.vapor || 0) / 18.015e-3 * gasVolume(1, 100) * 0.02;
    const n = v.mix.totals().n, surf = V > 0 ? (n.surf || 0) / V : 0, foamy = surf > 3e-4;
    const gen = (gasV + vapV * (foamy ? 1 : 0)) * (foamy ? 1.1 : 0.04), tau = foamy ? 140 : 1.5;
    v.foamV += gen * cdt - v.foamV * Math.min(1, cdt / tau);
    const free = Math.max(0, v.g.volMax - V / 1000);
    let over = 0; if (v.foamV > free) { over = (v.foamV - free) / Math.max(1e-3, dt); v.foamV = free; }
    const lk = v.mix.look(v.mix.main), fcol = lk.T.map((x, i) => (0.35 + 0.65 * Math.max(1e-9, x) ** 0.06) * (lk.turb > 0.2 ? 0.5 + 0.5 * lk.tcol[i] : 1));   // piana: cienkie błonki cieczy — barwa łagodniejsza niż w głębi
    const mouth = v.g.spout.clone().setX(0).add(new THREE.Vector3(0, 0.004, 0)).applyQuaternion(v.quat).add(v.pos);
    foam.emit(v.id, mouth, Math.min(v.g.rim.r * 0.95, 0.03), over, fcol, dt);
    // obraz cieczy
    qInv.copy(v.quat).invert(); const upL = tmpV.copy(UP).applyQuaternion(qInv).normalize();
    const fr = v.mix.fresh, look = { A: lk, B: fr ? v.mix.look(fr) : null, frac: fr ? fr.V / Math.max(1e-9, V) : 0, age: v.mix.mixAge };
    const rep = v.mix.totals(), solids = Object.keys({ ...rep.s, ...rep.sed }).map((k) => { const s = SOLIDS[k]; return { k, susp: rep.s[k] || 0, sedVol: (rep.sed[k] || 0) * s.M / 1000 / s.rho, g: ((rep.s[k] || 0) + (rep.sed[k] || 0)) * s.M, col: s.col, gel: s.gel, glitter: s.glitter, settle: s.settle, metal: s.metal }; });
    const vr = v.vis.update(dt, { V: V / 1000, up: upL, look, solids, gasRate: gasV, boil: ev.boil, hot: T0 > 85 ? (T0 - 85) / 15 : 0, foamV: v.foamV, foamCol: fcol, stir: v.stir, bubbleSrc: ev.gasMol && ev.gasMol.H2 > 0 ? 'ribbon' : null });
    // wysokość lustra w świecie (do przelewania i strug)
    if (V > 0) { const p = upL.clone().multiplyScalar(vr.d).add(new THREE.Vector3(0, v.g.y0, 0)).applyQuaternion(v.quat).add(v.pos); v.surfW = p.y; } else v.surfW = undefined;
    // para nad gorącą cieczą
    if (V > 0 && T0 > 60 && !v.reagent) steam.emit(mouth, v.g.rim.r * 0.7, (T0 - 60) / 40 * 18 + (ev.boil ? 50 : 0) + (ev.vapor || 0) * 2e5, dt);
    // bagietka
    if (v.rod) { v.rod.visible = v.stirT > 0; if (v.rod.visible) { const a = simT * 5, r = v.g.rAt(0.01) * 0.5; v.rod.position.set(Math.sin(a) * r, v.g.y0 + 0.125 - 0.002, Math.cos(a) * r); v.rod.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); } }
    // historia do wykresu
    if (!v.reagent && V > 0 && (!v.hist.length || simT - v.hist[v.hist.length - 1].t > Math.max(0.25, cdt))) { v.hist.push({ t: simT, T: v.mix.T, pH: v.mix.pH() }); if (v.hist.length > 240) v.hist.shift(); }
  }
  // palnik i próba płomieniowa
  flameTest = Math.max(0, flameTest - dt);
  const covered = vessels.some((v) => v.onBurner);
  burner.update(dt, { gas: burnerOn ? S.gas : 0, air: S.air, salt: flameSalt && flameSalt.col, saltK: Math.min(1, flameTest * 1.5) * (flameTest > 0 ? 1 : 0), covered });
  loop.visible = flameTest > 0; if (loop.visible) { const k = Math.min(1, (5 - flameTest) * 2, flameTest * 2); loop.position.set(BURNER_POS.x + 0.004 - 0.12 * (1 - k), TOP + 0.175, BURNER_POS.z); }
  bench.lever.rotation.y = burnerOn ? -Math.PI / 2 : 0;
  // efekty
  foam.update(dt, TOP, vessels.filter((v) => !v.reagent).map((v) => ({ c: v.pos, r: radiusOf(v), h: v.g.rim.y })).concat([{ c: BURNER_POS, r: 0.09, h: burner.tripodTop }]));
  steam.update(dt, stage.size().h);
  falling.update(dt);
  tickLiquids(dt);
  if (selected && ring.visible) { ring.position.set(selected.pos.x, selected.pos.y + 0.0015, selected.pos.z); ring.scale.setScalar(radiusOf(selected) + 0.012); }
}

/* ---------------- pętla ---------------- */
let last = performance.now(), statT = 0;
function loopFrame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  simStep(dt);
  if ((statT += dt) > 0.4) { statT = 0; $('clock').textContent = `${Math.floor(simT / 60)}:${String(Math.floor(simT % 60)).padStart(2, '0')}`; if (selected) vesselUI(!document.activeElement || !document.activeElement.closest('#vessel')); if (window.LabPerf) window.LabPerf.modelRows([[T('Naczynia', 'Vessels'), String(glassOf().length)], [T('Kulki piany', 'Foam blobs'), String(foam.count)]]); }
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  stage.follow(new THREE.Vector3(0, TOP, 0), 2.2);
  stage.render();
  requestAnimationFrame(loopFrame);
}

// ChemApi — dla AI i testów
const api = window.ChemApi = {
  demo: (id) => { prepDemo(id); return glassOf().map((v) => v.id); },
  step: (i) => { const D = DEMOS[S.demo]; if (!demoObj || !D.steps[i]) return false; D.steps[i][1](demoObj); demoDone.add(i); demoUI(); return true; },
  add: (gid, x, z) => addGlass(gid, x !== undefined ? new THREE.Vector3(x, TOP, z) : undefined).id,
  list: () => vessels.filter((v) => !v.reagent).map((v) => ({ id: v.id, name: v.name, ml: +(v.mix.V * 1000).toFixed(2), T: +v.mix.T.toFixed(1), pH: v.mix.pH(), onBurner: v.onBurner })),
  select: (id) => { select(byId(id)); return !!selected; },
  reagent: (id, key, amount) => { addReagent(byId(id), key, amount); return true; },
  fill: (id, key, ml) => { byId(id).mix.add(key, ml / 1000); return byId(id).mix.V * 1000; },
  pour: (a, b, ml = Infinity) => { pour(byId(a), byId(b), ml); return true; },
  heat: (id, on = true) => { toBurner(byId(id), on); return true; },
  burner: (o = {}) => { if ('on' in o) burnerOn = o.on; if ('gas' in o) S.gas = o.gas; if ('air' in o) S.air = o.air; burnerUI(); return { on: burnerOn, W: heatW() }; },
  flameTest: (k) => { doFlameTest(k); return true; },
  stir: (id) => { stir(byId(id)); return true; },
  speed: (x) => { S.speed = x; $('speed').value = String(x); return x; },
  busy: () => busy() || falling.busy,
  wait(sec, dt = 1 / 30) { const n = Math.ceil(sec / dt); for (let i = 0; i < n; i++) simStep(dt); vesselUI(); return simT; },
  state: (id) => { const v = byId(id); if (!v) return null; const r = v.mix.report(); return { ...r, foamV: v.foamV, foam: foam.count, total: v.mix.total, look: v.mix.look(v.mix.main), zones: v.mix.zones.length, onBurner: v.onBurner }; },
  _v: (id) => byId(id),
  view(target = [0.1, TOP + 0.12, 0.05], dist = 1.15, yaw = 0.18, pitch = 0.3) { orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
};
void api;

stage.setSky({ weather: 'broken', sunEl: 58, sunAz: 200 });   // światło dzienne z góry (okna laboratorium), miękkie
glassUI(); burnerUI();
if (window.LabWindows) for (const w of ['vessel', 'burner', 'glass']) window.LabWindows.show(w, true);
prepDemo(DEMOS[S.demo] ? S.demo : 'elephant');
requestAnimationFrame(loopFrame);
