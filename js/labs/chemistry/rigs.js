// Sprzęt laboratorium chemicznego poza samymi naczyniami:
// - statywy z uchwytami (stand.js): łącznik przesuwany po pręcie (wysokość) i obracany wokół niego; łapa trzyma
//   naczynie za szyjkę albo ściankę (rozwarcie dopasowane do średnicy), łapa do biuret — biuretę, pierścień z siatką —
//   naczynie stoi na nim (nad palnikiem grzeje jak trójnóg);
// - termometry: w naczyniu oparte o ściankę, bańka w cieczy; odczyt dąży do temperatury cieczy (τ ok. 6 s w cieczy,
//   1 min w powietrzu);
// - korki: gumowy szczelny — gaz zbiera się nad cieczą, ciśnienie p = nRT / V; ponad ok. 1,4 bar korek wystrzeliwuje;
//   korek z rurką — gaz płynie rurką do drugiego naczynia i wychodzi bąblami pod powierzchnią (CO₂ częściowo się
//   rozpuszcza, w zasadzie prawie całkowicie);
// - biureta: kurek otwierany od kropli do strugi; wydatek z wysokości słupa, krople po 0,05 ml spadają do naczynia
//   pod wylotem; odczyt od zera na górze.
import { ENV } from '../../behaviors/chem/env.js';
import * as THREE from '../../../vendor/three/three.module.js';
import { createStand, attachment, ATTACH, ROD } from '../../models/chem/stand.js';
import { thermometer, stopcock, rubberStopper, bentTube } from '../../models/chem/instruments.js';
import { buretteZero } from '../../models/chem/glassware.js';
import { gasVolume } from '../../behaviors/chem/chem.js';

const RG = 8.314, P0 = 101325;
export function createRigs(ctx) {
  const { scene, TOP, vessels, byId, falling, status, T } = ctx;
  const stands = [], thermos = [], loose = [];
  let nextS = 1, nextA = 1, nextT = 1;
  const root = new THREE.Group(); scene.add(root);

  /* ---------------- statywy ---------------- */
  function addStand(pos, yaw = 0) {
    const s = createStand(), st = { id: nextS++, pos: pos.clone().setY(TOP), yaw, group: s.group, atts: [] };
    s.group.traverse((o) => { if (o.isMesh) o.userData.standId = st.id; });
    root.add(s.group); stands.push(st); place(st); return st;
  }
  function addAtt(st, kind, { h = 0.3, yaw = 0 } = {}) {
    const a = { id: nextA++, kind, h, yaw, holds: null, grip: 0, obj: null };
    st.atts.push(a); rebuild(st, a); place(st); return a;
  }
  function rebuild(st, a) {
    if (a.obj) st.group.remove(a.obj.group);
    const v = a.holds ? byId(a.holds) : null;
    a.grip = v ? 2 * v.g.outerR(gripY(v)) : 0.03;
    a.obj = attachment(a.kind, { grip: a.grip }); a.obj.group.traverse((o) => { if (o.isMesh) o.userData.standId = st.id; });
    st.group.add(a.obj.group);
    // lejek w pierścieniu: bez siatki
    if (v && v.g.def.kind === 'funnel') a.obj.group.traverse((o) => { if (o.isMesh && (o === a.obj.group.userData.ceramic || o.userData.doctorOk === 'seethrough')) o.visible = false; });
  }
  function removeAtt(st, a) { if (a.holds) release(byId(a.holds)); st.group.remove(a.obj.group); st.atts.splice(st.atts.indexOf(a), 1); }
  function removeStand(st) { for (const a of [...st.atts]) removeAtt(st, a); root.remove(st.group); stands.splice(stands.indexOf(st), 1); }
  // wysokość chwytu na naczyniu (lokalnie, od podstawy)
  function gripY(v) {
    const k = v.g.def.kind, r = v.g.rim.y;
    return k === 'flask' || k === 'round' || k === 'sep' ? r - 0.014 : k === 'funnel' ? r - 0.003 : k === 'tube' ? r - 0.03 : k === 'burette' ? 0.3 : k === 'cylinder' ? r * 0.78 : r * 0.7;
  }
  // położenie uchwytu w świecie: oś pręta, wysokość, kierunek ramienia
  function attFrame(st, a) {
    const rod = new THREE.Vector3(ROD.x, 0, ROD.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), st.yaw).add(st.pos);
    const ang = st.yaw + a.yaw, dir = new THREE.Vector3(Math.cos(ang), 0, -Math.sin(ang));
    const at = rod.clone().setY(st.pos.y + a.h);
    return { rod, at, dir, ang, grip: at.clone().addScaledVector(dir, a.obj ? a.obj.reach : ATTACH[a.kind].reach) };
  }
  function place(st) {
    st.group.position.copy(st.pos); st.group.rotation.set(0, st.yaw, 0); st.group.updateMatrixWorld(true);
    for (const a of st.atts) {
      // uchwyt w układzie statywu: na pręcie, na wysokości h, obrócony o yaw wokół pręta
      a.obj.group.position.set(ROD.x, a.h, ROD.z); a.obj.group.rotation.set(0, a.yaw, 0);
    }
  }
  // naczynie w uchwycie: pozycja z chwytu (łapa — za szyjkę/ściankę, pierścień — stoi na siatce)
  function heldPose(v) {
    const H = v.heldBy; if (!H) return null; const st = stands.find((s) => s.id === H.s), a = st && st.atts.find((x) => x.id === H.a); if (!a) return null;
    const f = attFrame(st, a);
    if (a.kind === 'ring') return v.g.def.kind === 'funnel' ? f.grip.clone().add(new THREE.Vector3(0, 0.0047 - (v.g.rim.y - 0.003), 0)) : f.grip.clone().add(new THREE.Vector3(0, 0.0047, 0));
    return f.grip.clone().add(new THREE.Vector3(0, -gripY(v), 0));
  }
  function hold(st, a, v) {
    if (!v || v.reagent) return false;
    if (a.kind === 'burette' && v.g.def.kind !== 'burette') { status(T('Łapa do biuret trzyma tylko biuretę.', 'The burette clamp holds only a burette.')); return false; }
    if (a.kind !== 'burette' && v.g.def.kind === 'burette') { status(T('Biuretę trzyma łapa do biuret.', 'A burette goes into a burette clamp.')); return false; }
    if (a.kind === 'ring' && v.g.def.D > 0.12) return false;
    if (a.kind !== 'ring' && v.g.def.kind === 'funnel') { status(T('Lejek wstawia się w pierścień.', 'A funnel goes into a ring.')); return false; }
    if (v.heldBy) release(v);
    if (a.holds) release(byId(a.holds));
    a.holds = v.id; v.heldBy = { s: st.id, a: a.id }; v.onBurner = false; rebuild(st, a);
    // naczynie nie może wejść w blat: łącznik idzie w górę
    const p = heldPose(v); if (p && p.y < TOP + 0.001) { a.h += TOP + 0.001 - p.y; place(st); }
    const q = heldPose(v); if (q) { v.pos.copy(q); v.quat.identity(); v.home.copy(q); }
    return true;
  }
  function release(v) {
    if (!v || !v.heldBy) return; const st = stands.find((s) => s.id === v.heldBy.s), a = st && st.atts.find((x) => x.id === v.heldBy.a);
    v.heldBy = null; if (a) { a.holds = null; rebuild(st, a); }
  }
  // wolny uchwyt blisko punktu (przy przeciąganiu naczynia)
  function nearAtt(p, v) {
    let best = null, bd = 0.045;
    for (const st of stands) for (const a of st.atts) {
      if (a.holds && a.holds !== v.id) continue; if ((a.kind === 'burette') !== (v.g.def.kind === 'burette')) continue;
      const f = attFrame(st, a), d = Math.hypot(f.grip.x - p.x, f.grip.z - p.z); if (d < bd) { bd = d; best = { st, a }; }
    }
    return best;
  }

  /* ---------------- termometry ---------------- */
  function addThermo(pos) {
    const o = thermometer(), th = { id: nextT++, in: null, pos: pos.clone(), group: o.group, set: o.set, T: ENV.T };
    o.group.traverse((m) => { if (m.isMesh) m.userData.thermoId = th.id; });
    root.add(o.group); thermos.push(th); lay(th); return th;
  }
  function lay(th) { th.in = null; if (th.group.parent !== root) root.add(th.group); th.group.position.copy(th.pos).setY(TOP + 0.0036); th.group.rotation.set(0, 0, -Math.PI / 2); th.group.position.x += 0.15; }
  function insert(th, v) {
    if (!v) return; for (const o of thermos) if (o.in === v.id && o !== th) lay(o);
    th.in = v.id; v.g.group.add(th.group);
    // bańka przy dnie, oparty o krawędź: kierunek od punktu przy dnie do krawędzi po przeciwnej stronie
    const g = v.g, rb = g.rAt(0.01), B = new THREE.Vector3(-rb * 0.45, g.y0 + 0.006, 0.0), P = new THREE.Vector3(g.rim.r * 0.75, g.rim.y, 0.0), d = P.clone().sub(B).normalize();
    th.group.position.copy(B); th.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); th.group.rotateY(Math.PI / 2);
  }
  const thermoIn = (v) => thermos.find((o) => o.in === v.id) || null;

  /* ---------------- korki ---------------- */
  function setStopper(v, kind, to = null) {
    if (v.stopper) { v.g.group.remove(v.stopper.mesh); if (v.stopper.tube) root.remove(v.stopper.tube); v.stopper = null; }
    if (!kind) return;
    const rn = v.g.rim.r - v.g.def.t / 2, mesh = rubberStopper(rn, kind === 'tube' ? 1 : 0); mesh.position.y = v.g.rim.y;
    mesh.traverse((o) => { if (o.isMesh) o.userData.vid = v.id; });
    v.g.group.add(mesh);
    const Vh = Math.max(1e-6, v.g.volMax - v.mix.Vtot / 1000);
    v.stopper = { kind, to, mesh, tube: null, key: '', nHead: P0 * Vh / (RG * (v.mix.T + 273.15)), P: P0 };
  }
  function tubePath(v) {
    const s = v.stopper, top = new THREE.Vector3(0, v.g.rim.y + (s.mesh.userData.H || 0.02) * 0.38, 0).applyQuaternion(v.quat).add(v.pos), dst = s.to ? byId(s.to) : null;
    const up = top.clone().add(new THREE.Vector3(0, 0.05, 0));
    if (!dst || dst === v) { const out = up.clone().add(new THREE.Vector3(0.12, 0, 0)); return [top, up, out, out.clone().add(new THREE.Vector3(0, -0.04, 0))]; }
    const tTop = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y), hy = Math.max(up.y, tTop.y + 0.04);
    const a = top.clone().setY(hy), b = tTop.clone().setY(hy), end = dst.pos.clone().setY(dst.pos.y + dst.g.y0 + 0.012);
    return [top, a, b, end];
  }
  function updateTube(v) {
    const s = v.stopper; if (!s || s.kind !== 'tube') return;
    const pts = tubePath(v), key = pts.map((p) => p.toArray().map((x) => x.toFixed(3)).join(',')).join('|'); if (key === s.key) return;
    s.key = key; if (s.tube) root.remove(s.tube); s.tube = bentTube(pts); root.add(s.tube); s.outlet = pts[pts.length - 1];
  }
  // gaz z naczynia (mol/s) przy szczelnym korku albo przez rurkę; zwraca dodatkowe bąble dla naczynia docelowego
  function stopperGas(v, ev, cdt, dt) {
    const s = v.stopper; if (!s) return;
    const gasMol = (ev.gas || 0) + (ev.vapor || 0) / 0.018 * 0.3, TK = v.mix.T + 273.15, Vh = Math.max(2e-6, v.g.volMax - v.mix.Vtot / 1000 - (v.foamV || 0) * 0.3);
    if (s.kind === 'plug') {
      s.nHead += gasMol * cdt; s.P = s.nHead * RG * TK / Vh;
      if (s.P > 1.4e5) pop(v);
    } else {
      s.P = P0; s.nHead = P0 * Vh / (RG * TK);
      const dst = s.to ? byId(s.to) : null;
      if (dst && dst.mix.V > 1e-6 && s.outlet && dst.surfW !== undefined && s.outlet.y < dst.surfW) {
        const co2 = (ev.gasMol && ev.gasMol.CO2) || 0; if (co2 > 0) dst.mix.absorb('CO2', co2 * cdt);
        dst.extGas = (dst.extGas || 0) + gasVolume(gasMol); dst.extSrc = s.outlet;
      }
    }
    void dt;
  }
  // wystrzał korka: leci do góry, obraca się, spada na blat; gaz spod korka rozpręża się (piana!)
  function pop(v) {
    const s = v.stopper, Vh = Math.max(2e-6, v.g.volMax - v.mix.Vtot / 1000), dV = Math.max(0, (s.P - P0) / P0 * Vh);
    const p = new THREE.Vector3(0, v.g.rim.y, 0).applyQuaternion(v.quat).add(v.pos), m = rubberStopper(v.g.rim.r - v.g.def.t / 2, 0);
    m.position.copy(p); root.add(m); v.g.group.remove(s.mesh);
    loose.push({ mesh: m, v: new THREE.Vector3((Math.random() - 0.5) * 0.6, 3 + Math.sqrt((s.P - P0) / 1e4), (Math.random() - 0.5) * 0.6), w: new THREE.Vector3(Math.random() * 12, Math.random() * 8, Math.random() * 12), rest: false });
    v.stopper = null; v.burst = dV; status(T(`Korek wystrzelił przy ${(s.P / 1e5).toFixed(2).replace('.', ',')} bar!`, `The stopper popped at ${(s.P / 1e5).toFixed(2)} bar!`));
  }
  function stepLoose(dt) {
    for (const o of loose) {
      if (o.rest) continue; o.v.y -= 9.81 * dt; o.mesh.position.addScaledVector(o.v, dt); o.mesh.rotation.x += o.w.x * dt; o.mesh.rotation.z += o.w.z * dt;
      if (o.mesh.position.y < TOP + 0.012 && o.v.y < 0) { o.mesh.position.y = TOP + 0.012; o.v.y *= -0.35; o.v.x *= 0.6; o.v.z *= 0.6; o.w.multiplyScalar(0.5); if (Math.abs(o.v.y) < 0.2) { o.rest = true; o.mesh.rotation.set(Math.PI / 2, o.mesh.rotation.y, 0); o.mesh.position.y = TOP + 0.011; } }
    }
  }

  /* ---------------- biureta ---------------- */
  function makeBurette(v) {
    const sc = stopcock(); sc.group.position.y = 0; v.g.group.add(sc.group); sc.group.traverse((o) => { if (o.isMesh) o.userData.vid = v.id; });
    v.burette = { open: 0, sc, acc: 0, z: buretteZero(v.g), jetOn: false };
  }
  const buretteReading = (v) => { const z = v.burette.z; return Math.max(0, Math.min(50, (z.Vd + 50e-6 - v.mix.V / 1000) * 1e6)); };
  const fillToZero = (v) => Math.max(0, (v.burette.z.Vd + 50e-6 - v.mix.V / 1000) * 1e6);
  // vessel pod wylotem (środek otworu w promieniu krawędzi, poniżej wylotu)
  function below(tip, self) { return vessels.find((o) => o !== self && !o.reagent && o.g.def.kind !== 'burette' && Math.hypot(o.pos.x - tip.x, o.pos.z - tip.z) < o.g.rim.r * 0.95 && o.pos.y + o.g.rim.y < tip.y + 0.01); }
  function stepBurette(v, dt, jet) {
    const b = v.burette; b.sc.set(b.open);
    const tip = b.sc.tip.clone().applyQuaternion(v.quat).add(v.pos), h = v.mix.Vtot > 1e-7 ? v.g.yAt(v.mix.Vtot / 1000) : 0;
    const Q = v.mix.Vtot > 1e-7 && b.open > 0.02 ? b.open * b.open * 1.3e-6 * Math.sqrt(0.15 + h / 0.5) : 0;   // m³/s, do ok. 1,3 ml/s
    const dst = below(tip, v), floorY = dst ? (dst.surfW ?? dst.pos.y + dst.g.y0) : TOP;
    b.flow = Q; b.target = dst ? dst.id : null;
    if (Q <= 0) { if (b.jetOn) { jet.update(dt, { origin: tip, dir: new THREE.Vector3(0, -1, 0), v: 0, on: false }); b.jetOn = false; } return; }
    if (Q < 3e-7) {   // krople po 0,05 ml
      b.acc += Q * dt;
      while (b.acc >= 5e-8) { b.acc -= 5e-8; const parcel = v.mix.take(0.05 / 1000, { bottom: true }), lk = v.mix.look(v.mix.main); falling.add(tip, 0.0022, lk.T.map((x) => 0.4 + 0.6 * x), floorY, () => { if (dst && parcel) { dst.mix.pourIn(parcel); dst.stir = Math.max(dst.stir, 0.1); } }); }
      if (b.jetOn) { jet.update(dt, { origin: tip, dir: new THREE.Vector3(0, -1, 0), v: 0, on: false }); b.jetOn = false; }
    } else {
      const parcel = v.mix.take(Q * dt * 1000, { bottom: true }); if (dst && parcel) { dst.mix.pourIn(parcel); dst.stir = Math.max(dst.stir, 0.25); }
      const lk = v.mix.look(v.mix.main); jet.material.attenuationColor.setRGB(...lk.T.map((x) => Math.max(0.02, x) ** 0.12)); jet.material.attenuationDistance = 0.01;
      jet.update(dt, { origin: tip, dir: new THREE.Vector3(0, -1, 0), v: Math.max(0.15, Q / (Math.PI * 0.0006 ** 2)), on: true, floorY }); b.jetOn = true;
    }
  }

  /* ---------------- krok ---------------- */
  function step(dt) {
    for (const st of stands) place(st);
    for (const v of vessels) if (v.stopper && v.stopper.kind === 'tube') updateTube(v);
    for (const th of thermos) {
      const v = th.in ? byId(th.in) : null, inLiq = v && v.mix.V > (v.g.volAt ? v.g.volAt(0.012) * 1000 : 0);
      const env = inLiq ? v.mix.T : ENV.T, tau = inLiq ? 6 : 60; th.T += (env - th.T) * Math.min(1, dt / tau); th.set(th.T);
      if (th.in && !v) lay(th);
    }
    stepLoose(dt);
  }
  function clear() {
    for (const st of [...stands]) removeStand(st);
    for (const th of [...thermos]) { if (th.group.parent) th.group.parent.remove(th.group); } thermos.length = 0;
    for (const o of loose) root.remove(o.mesh); loose.length = 0;
  }
  return { stands, thermos, addStand, addAtt, removeAtt, removeStand, attFrame, heldPose, hold, release, nearAtt, place, gripY,
    addThermo, insert, lay, thermoIn, setStopper, stopperGas, updateTube, makeBurette, buretteReading, fillToZero, stepBurette, step, clear, root };
}
