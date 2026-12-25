// Zielony, przezroczysty slajm: skacze ścieżką do domku i z powrotem. Fizyka sprężysta, załamanie tła, własny wektor ruchu.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, vec4, uniform, attribute, texture, uv, positionLocal, normalLocal, positionWorld, mix, smoothstep, varying, cameraPosition, transformNormalToView, dot, exp, max, sin, cos, mrt, screenCoordinate, normalWorld, positionViewDirection, normalView } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PATH, height, canopyAt } from './world.js';
import { U, ign, canopyAO, worldMap, noiseAt } from './shading.js';
import { rng, noise, clamp, lerp, smooth } from './util.js';

const HGT = 1.4, RAD = 0.68;           // 80% wzrostu człowieka
const HOP = 1.55, AIR = 0.68, REST = 0.95, G = 9.8;

// kształt kopuły: szeroki dół, obły czubek; wspólny dla ciała i wnętrza
const mold = (x, y, z) => { // y od -1 do 1
  const h = y < -0.55 ? -0.55 + (y + 0.55) * 0.18 : y, t = (h + 0.631) / 1.631;
  const w = RAD * (1.1 - 0.16 * smooth(0.25, 1, t) + 0.10 * Math.exp(-t * 7));
  return [x * w, t * HGT, z * w];
};

export function makeSlime(scene, env, shadows, audio, colliders) {
  const vec4u = () => uniform(new THREE.Vector4());
  // pose = xyz + obrót; flex = rozciągnięcie, pochylenie, falowanie, faza; goo = przyklejenie do ziemi, wleczony dół, powolny czas, –
  const now = { pose: vec4u(), flex: vec4u(), goo: vec4u() }, old = { pose: vec4u(), flex: vec4u(), goo: vec4u() };
  const remember = () => { for (const k in now) old[k].value.copy(now[k].value); };
  const deform = (p, S) => {
    const sy = S.flex.x, sc = sy.pow(-0.5), t = p.y.div(HGT).clamp(), air = S.goo.x.oneMinus(), T = S.goo.z;
    const r0 = p.xz.length().max(0.001), cx = p.x.div(r0), cz = p.z.div(r0), c2 = cx.mul(cx).sub(cz.mul(cz)), s2 = cx.mul(cz).mul(2), c3 = c2.mul(cx).sub(s2.mul(cz)), s3 = s2.mul(cx).add(c2.mul(cz));
    // wolno przelewające się garby + fala uderzeniowa po lądowaniu
    const lob = c2.mul(sin(T.mul(1.1).add(t.mul(3.2)))).mul(0.075).add(s3.mul(sin(T.mul(1.45).sub(t.mul(4.1)).add(1.3))).mul(0.065)).add(s2.mul(cos(T.mul(0.8).add(t.mul(5)))).mul(0.055)).mul(air.mul(0.9).add(1)).mul(smoothstep(0.02, 0.42, r0)); // garby gasną przy osi, żeby czubek był gładki
    const wave = sin(t.mul(9.5).sub(S.flex.w)).mul(S.flex.z).mul(0.10);
    // na ziemi rozlewa się nierówną kałużą, w locie dół zwęża się i ciągnie z tyłu
    const skirt = exp(t.mul(-10)).mul(S.goo.x).mul(c3.mul(0.13).add(s2.mul(0.12)).add(0.34)).mul(sy.oneMinus().max(0).mul(1.7).add(1));
    const belly = sy.oneMinus().max(0).mul(t.oneMinus()).mul(0.5), neck = mix(float(1), smoothstep(-0.12, 0.62, t).mul(0.5).add(0.5), air);
    const k = sc.mul(lob.add(wave).add(skirt).add(belly).add(1)).mul(neck);
    const top = t.mul(t), tail = t.oneMinus().mul(t.oneMinus());
    const x = p.x.mul(k).add(S.flex.y.mul(top)).sub(S.goo.y.mul(tail)), z = p.z.mul(k).add(sin(T.mul(1.9)).mul(0.05).mul(top)), y = p.y.mul(sy).add(lob.mul(top).mul(0.55)).sub(air.mul(tail).mul(0.10).mul(sin(cx.mul(3).add(cz.mul(4)).add(T)).add(1)));
    const a = S.pose.w, c = cos(a), s = sin(a);
    return vec3(x.mul(c).add(z.mul(s)), y, z.mul(c).sub(x.mul(s))).add(S.pose.xyz);
  };
  const setup = m => {
    m.positionNode = Fn(() => {
      // normalna liczona z odkształconej powierzchni, więc blask płynie razem z galaretą
      const p = positionLocal.toVar(), n = normalLocal.toVar(), t1 = mix(vec3(1, 0, 0), vec3(0, 0, 1), smoothstep(0.55, 0.6, n.x.abs())).cross(n).normalize().toVar(), t2 = n.cross(t1).normalize(), e = 0.012;
      const o = deform(p, now).toVar(), a = deform(p.add(t1.mul(e)), now).sub(o), b = deform(p.add(t2.mul(e)), now).sub(o);
      normalLocal.assign(a.cross(b).normalize());
      return o;
    })();
    const was = varying(deform(attribute('position', 'vec3'), old)); // poprzednia klatka, żeby TAA nie zostawiało ducha
    m.mrtNode = mrt({ velocity: Fn(() => { const a = U.vp.mul(vec4(positionWorld, 1)), b = U.vpOld.mul(vec4(was, 1)); return vec4(a.xy.div(a.w).sub(b.xy.div(b.w)), 0, 1); })() });
    return m;
  };
  // czy słońce dochodzi do środka ciała (punkt odsunięty, by nie trafić we własny cień)
  const S1 = shadows.defs[1], sunAt = p => { const q = S1.matrix.mul(vec4(p, 1)).xyz; return texture(S1.depth, vec2(q.x, q.y.oneMinus())).compare(q.z.sub(0.0015)); };
  const j = ign(screenCoordinate.xy.add(U.frame.mul(4.1))).sub(0.5), lit = sunAt(positionWorld.add(vec3(U.sun).mul(j.mul(0.9)))).add(sunAt(positionWorld.add(vec3(U.sun).mul(0.35)))).mul(0.5);

  // --- ciało ---
  const sph = new THREE.SphereGeometry(1, 72, 56), p = sph.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), [a, b, c] = mold(x, y, z), l = 1 + (noise(x * 1.6 + 9, y * 1.6 + z * 1.3 + 5) - 0.5) * 0.09 * smooth(-0.9, -0.2, y); p.setXYZ(i, a * l, b, c * l); }
  sph.computeVertexNormals();
  { const n = sph.attributes.normal, w = 73; for (let r = 0; r <= 56; r++) { const a = r * w, b = a + 72, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  const gel = setup(new THREE.MeshPhysicalNodeMaterial({ envMap: env, metalness: 0, ior: 1.24, transmission: 1, clearcoat: 1, clearcoatRoughness: 0.03 }));
  const nv = normalView.dot(positionViewDirection).clamp(), film = noiseAt(uv().mul(vec2(3, 2)).add(now.flex.w.mul(0.004)));
  const thick = nv.mul(1.25).add(0.12);
  gel.normalNode = transformNormalToView(varying(normalLocal)).normalize();
  gel.colorNode = vec3(0.93, 1, 0.9); gel.roughnessNode = film.r.mul(0.10).add(0.02); gel.thicknessNode = thick.mul(0.62);
  gel.attenuationColorNode = vec3(0.25, 0.80, 0.16); gel.attenuationDistanceNode = float(0.62);
  // światło rozproszone w galarecie: mocne pod słońce, przy brzegach i u dołu
  const view = positionWorld.sub(cameraPosition).normalize(), fwd = dot(view, vec3(U.sun)).clamp().pow(3), low = smoothstep(1.1, 0, positionWorld.y.sub(now.pose.y)).mul(0.5).add(0.5);
  const glow = U.sunColor.mul(vec3(0.011, 0.038, 0.005)).mul(lit).mul(fwd.mul(1.7).add(0.42)).mul(low).mul(film.g.mul(0.5).add(0.75));
  gel.emissiveNode = glow.add(vec3(0.012, 0.046, 0.009).mul(canopyAO(1)).mul(low)).add(vec3(0.04, 0.11, 0.025).mul(nv.oneMinus().pow(3)).mul(canopyAO(1)));
  gel.maskShadowNode = ign(screenCoordinate.xy).greaterThan(0.42); // galareta przepuszcza część światła
  const body = new THREE.Mesh(sph, gel); body.castShadow = true;

  // --- wnętrze: oczy, bąbelki, wessane liście i kawałek cegły ---
  const parts = [], r = rng(515), put = (g, x, y, z, col, m) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); q.translate(x, y, z); q.deleteAttribute('uv'); const c = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) c.set(col, i); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(q); };
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(1, 20, 16); e.scale(0.055, 0.105, 0.075); put(e, RAD * 0.80, HGT * 0.62, s * 0.185, [0.004, 0.012, 0.005]); const h = new THREE.SphereGeometry(0.019, 10, 8); put(h, RAD * 0.80 + 0.048, HGT * 0.62 + 0.045, s * 0.185 + 0.018, [1.4, 1.5, 1.3]); }
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, t = r.range(0.08, 0.9), q = Math.sqrt(r()) * RAD * 0.78 * Math.sqrt(1 - t * t * 0.75), s = r() < 0.15 ? r.range(0.022, 0.042) : r.range(0.006, 0.018); put(new THREE.SphereGeometry(s, 10, 8), Math.cos(a) * q, t * HGT, Math.sin(a) * q, [0.42, 0.75, 0.36]); }
  const E = () => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
  for (let i = 0; i < 5; i++) { const g = new THREE.CircleGeometry(0.06, 9); g.scale(1, 0.5, 1); const m = E(), a = r() * 6.283, q = r.range(0.1, 0.38), y = r.range(0.2, 0.95), c = r.pick([[0.2, 0.1, 0.035], [0.27, 0.17, 0.05], [0.13, 0.15, 0.03]]); put(g, Math.cos(a) * q, y, Math.sin(a) * q, c, m); }
  put(new THREE.BoxGeometry(0.13, 0.062, 0.115), -0.16, 0.3, 0.12, [0.31, 0.115, 0.07], E());
  const inn = setup(new THREE.MeshStandardNodeMaterial({ roughness: 0.35, side: THREE.DoubleSide })), vc = varying(attribute('color', 'vec3'));
  inn.colorNode = vc; inn.aoNode = canopyAO(1); inn.normalNode = transformNormalToView(varying(normalLocal)).normalize();
  const guts = new THREE.Mesh(mergeGeometries(parts), inn);

  // --- zielona plama światła rzucana na ziemię, dopasowana do rzeźby terenu ---
  const pg = new THREE.PlaneGeometry(1, 1, 18, 18); pg.rotateX(-Math.PI / 2);
  const spot = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), at = uniform(new THREE.Vector3()), strength = uniform(1);
  spot.positionNode = Fn(() => { const xz = positionLocal.xz.mul(3.2).add(at.xz); return vec3(xz.x, worldMap(xz).r.add(0.035), xz.y); })();
  const c0 = uv().sub(0.5).length().mul(2), web = noiseAt(positionWorld.xz.mul(0.42).add(now.flex.w.mul(0.003)));
  spot.colorNode = U.sunColor.mul(vec3(0.004, 0.016, 0.003)).mul(smoothstep(1, 0.1, c0)).mul(smoothstep(0.42, 0.7, web.b).mul(1.6).add(0.6)).mul(sunAt(positionWorld.add(vec3(0, 0.12, 0)))).mul(strength);
  const pool = new THREE.Mesh(pg, spot);
  // warstwa 1: cień tylko w bliskiej kaskadzie, bo tylko ona odświeża się co klatkę
  for (const m of [guts, pool, body]) { m.frustumCulled = false; m.layers.set(1); scene.add(m); } pool.renderOrder = 1; body.renderOrder = 2;

  // --- trasa po ścieżce ---
  const seg = PATH[0].distanceTo(PATH[1]), total = seg * (PATH.length - 1), pt = s => { const f = clamp(s / seg, 0, PATH.length - 1.001), i = f | 0; return PATH[i].clone().lerp(PATH[i + 1], f - i); };
  let start = 0; while (pt(start).x < -14.5) start += 0.2; let A = start; while (pt(A).x > -34) A -= 0.2; const B = total - 1.7;
  const st = { con: 1, drag: 0, dv: 0, slow: 0, x: 0, y: 0, z: 0, yaw: 0, st: 1, sv: 0, lean: 0, lv: 0, wob: 0, ph: 0, t: 0, air: false, wait: 0.8, dir: 1, s: start, off: 0, from: null, to: null, yaw0: 0, yaw1: 0, go: false, first: true, T: AIR };
  { const q = pt(start), n = pt(start + 0.6); st.x = q.x; st.z = q.z; st.y = height(q.x, q.z); st.yaw = st.yaw1 = Math.atan2(-(n.z - q.z), n.x - q.x); }
  const free = (x, z) => !colliders.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + RAD * 0.75);
  function launch(player) {
    let ahead = st.s + st.dir * HOP;
    if (ahead > B || ahead < A) { st.dir *= -1; ahead = st.s + st.dir * HOP * 0.6; st.wait = 1.6; } // zawraca na końcu trasy
    const c = pt(ahead), n = pt(ahead + st.dir * 0.5), dx = n.x - c.x, dz = n.z - c.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, pl = (player.x - c.x) * sx + (player.z - c.z) * sz, close = Math.hypot(player.x - c.x, player.z - c.z);
    let want = close < 2.6 ? (pl > 0 ? -1.25 : 1.25) : Math.sin(ahead * 0.7) * 0.16; // omija gracza bokiem
    if (!free(c.x + sx * want, c.z + sz * want)) want = free(c.x - sx * want, c.z - sz * want) ? -want : 0;
    const x = c.x + sx * want, z = c.z + sz * want;
    if (Math.hypot(player.x - x, player.z - z) < RAD + 0.45) { st.wait = 0.5; st.sv += 0.8; return; }
    st.s = ahead; st.from = [st.x, height(st.x, st.z), st.z]; st.to = [x, height(x, z), z]; st.yaw0 = st.yaw; let y1 = Math.atan2(-(z - st.z), x - st.x); while (y1 - st.yaw > Math.PI) y1 -= 2 * Math.PI; while (y1 - st.yaw < -Math.PI) y1 += 2 * Math.PI; st.yaw1 = y1;
    st.air = true; st.t = 0; st.sv += 6.4; st.dv += 3.4; st.T = AIR * lerp(0.94, 1.06, Math.random()); sound('jump', player);
  }
  function sound(kind, pl) { const dx = st.x - pl.x, dz = st.z - pl.z, d = Math.hypot(dx, dz), c = Math.cos(pl.yaw), q = Math.sin(pl.yaw); if (d < 34) audio.slime(kind, 1 / (1 + d * d * 0.045), clamp((dx * c - dz * q) / Math.max(d, 1), -1, 1) * 0.8); }

  function sim(dt, player) {
    if (player.active) st.go = true;
    let target = 1;
    if (st.air) {
      st.t += dt / st.T; const u = Math.min(1, st.t), e = u; st.x = lerp(st.from[0], st.to[0], e); st.z = lerp(st.from[2], st.to[2], e);
      st.y = lerp(st.from[1], st.to[1], e) + 0.5 * G * st.T * st.T * u * (1 - u); st.yaw = lerp(st.yaw0, st.yaw1, smooth(0, 0.8, u)); target = 0.98 + 0.32 * Math.abs(1 - 2 * u); // wyciąga się przy wybiciu i spadaniu, u szczytu kuli
      if (u >= 1) { st.air = false; st.t = 0; st.wait = Math.max(st.wait, 0) + REST; st.sv = -8.2; st.lv += 3.6; st.wob = 1; sound('land', player); }
    } else {
      st.y = height(st.x, st.z); st.wait -= dt; if (st.wait < 0.40 && st.go) { target = 0.52; st.lean -= dt * 0.35; } // przysiad przed skokiem
      if (st.wait <= 0) { st.wait = 0; if (st.go) launch(player); else { st.wait = 2.2; st.sv += 1.3; st.wob = 0.5; } }
    }
    st.sv += ((target - st.st) * 130 - st.sv * 5.6) * dt; st.st = clamp(st.st + st.sv * dt, 0.42, 1.5);
    st.lv += ((st.air ? -0.16 : 0) - st.lean) * 120 * dt - st.lv * 6 * dt; st.lean += st.lv * dt; st.wob *= Math.exp(-dt * 1.7); st.ph += dt * 12;
    st.con += ((st.air && st.t > 0.12 ? 0 : 1) - st.con) * (1 - Math.exp(-dt * (st.air ? 8 : 15))); st.dv += (((st.air ? 0.20 * (1 - st.t) : 0) - st.drag) * 110 - st.dv * 9) * dt; st.drag += st.dv * dt; st.slow += dt * 1.5;
  }
  const push = () => { now.pose.value.set(st.x, st.y - 0.015, st.z, st.yaw); now.flex.value.set(st.st, st.lean, st.wob * 0.9 + 0.06, st.ph); now.goo.value.set(st.con, st.drag, st.slow, 0); };
  function update(dt, player) {
    remember();
    for (let k = Math.max(1, Math.ceil(dt / 0.012)), i = 0; i < k; i++) sim(dt / k, player);
    push(); if (st.first) { st.first = false; remember(); }
    // nie wejdziesz w niego: odpycha i trzęsie się
    const dx = player.x - st.x, dz = player.z - st.z, d = Math.hypot(dx, dz), R = RAD + 0.4; if (d < R && d > 1e-3 && st.y - height(st.x, st.z) < 0.9) { player.x = st.x + dx / d * R; player.z = st.z + dz / d * R; if (st.wob < 0.35) { st.wob = 0.7; st.sv -= 1.4; sound('poke', player); } }
    const up = st.y - height(st.x, st.z), k = (up + 0.55) / U.sun.value.y; at.value.set(st.x - U.sun.value.x * k, 0, st.z - U.sun.value.z * k); strength.value = 1 / (1 + up * 0.9);
    U.slime.value.set(st.x, up, st.z); gel.envMapIntensity = lerp(1, 0.45, canopyAt(st.x, st.z));
  }
  push(); return { update, st, total, A, B, pt };
}
