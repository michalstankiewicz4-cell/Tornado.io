// Efekty laboratorium chemicznego (warstwa obrazu):
// - piana wypływająca z naczynia (pasta do zębów dla słonia, wulkan): łańcuch kulek piany wytłaczany z szyjki z prędkością
//   z wydatku (Q / πr²), dynamika na pozycjach (Verlet + więzy odległości), grawitacja, zderzenia z blatem, naczyniami
//   i samą sobą (siatka przestrzenna) — kolumna piany rośnie, przechyla się i układa w zwoje na blacie; piana powoli
//   opada (zanik pęcherzyków); sztywna piana (opt.stiff — porowaty węgiel z cukru) nie płynie i nie znika: kolejne kulki
//   wypychają słup prosto z otworu, lekko się wyginający;
// - para nad gorącą cieczą: miękkie cząstki rosnące i znikające;
// - krople z wkraplacza i proszek z łopatki: spadają do naczynia.
import * as THREE from '../../../vendor/three/three.module.js';

/* ---------------- piana ---------------- */
function lumpySphere() {
  const g = new THREE.SphereGeometry(1, 28, 20), p = g.attributes.position;   // indeksowana — wygładzone normalne
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.08 * Math.sin(x * 9 + y * 7) * Math.cos(z * 8 - y * 5) + 0.05 * Math.sin(x * 23 + z * 19); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
export function createFoam(max = 1600) {
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, 128, 128); let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 260; i++) { const x = r() * 128, y = r() * 128, R = 1 + r() ** 3 * 6, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, '#fff'); gr.addColorStop(0.8, '#eee'); gr.addColorStop(1, '#9c9c9c'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.28); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mesh = new THREE.InstancedMesh(lumpySphere(), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.8, roughness: 0.6, color: 0xffffff }), max);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); mesh.count = 0; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.doctorOk = 'clash';
  const N = []; const sources = new Map(); let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), g = new THREE.Vector3(0, -9.81, 0);
  // wytłaczanie: key — źródło (naczynie), origin — środek wylotu (świat), r — promień kulki, Q — wydatek piany (m³/s), col — barwa
  function emit(key, origin, r, Q, col, dt, opt = {}) {
    let s = sources.get(key); if (!s) { s = { acc: 0, last: null, nodes: [], lean: new THREE.Vector3() }; sources.set(key, s); }
    if (opt.stiff) {
      // sztywny słup: nowa porcja u wylotu, starsze przesuwają się w górę o grubość warstwy (z lekkim wygięciem)
      if (Q <= 0) return;
      const seg = r * 0.5, vol = Math.PI * r * r * seg; s.acc += Q * dt;
      while (s.acc > vol && N.length < max) {
        s.acc -= vol; s.lean.x += rnd() * 0.0012; s.lean.z += rnd() * 0.0012;
        for (const n of s.nodes) { n.p.y += seg; n.p.x += s.lean.x * 0.15; n.p.z += s.lean.z * 0.15; n.prev.copy(n.p); }
        const n = { p: origin.clone().add(new THREE.Vector3(rnd() * r * 0.1, 0, rnd() * r * 0.1)), prev: origin.clone(), r: r * (0.95 + rnd() * 0.15), col: col.slice(), prevNode: s.nodes[s.nodes.length - 1] || null, pin: true, stiff: true, age: 0, rot: Math.random() * 6 };
        if (n.prevNode) n.prevNode.prevNode = n.prevNode.prevNode || null;
        N.push(n); s.nodes.push(n);
      }
      return;
    }
    if (Q <= 0) { if (s.last) { s.last.pin = false; s.last = null; } return; }
    const seg = r * 0.55, vol = Math.PI * r * r * seg, v = Math.min(2.5, Q / (Math.PI * r * r));
    s.acc += Q * dt;
    if (s.last) { s.last.pin = true; s.last.p.y = Math.min(s.last.p.y + v * dt, origin.y + seg); s.last.prev.copy(s.last.p).addScaledVector(new THREE.Vector3(0, 1, 0), -v * dt); }
    while (s.acc > vol && N.length < max) {
      s.acc -= vol;
      if (s.last) { s.last.pin = false; s.last.prev.copy(s.last.p).add(new THREE.Vector3(rnd() * 0.002, -v * dt, rnd() * 0.002)); }
      const n = { p: origin.clone(), prev: origin.clone().add(new THREE.Vector3(0, -v * dt, 0)), r: r * (1.0 + rnd() * 0.2), col: col.slice(), prevNode: s.last, pin: true, age: 0, rot: Math.random() * 6 };
      N.push(n); s.last = n;
    }
  }
  // colliders: [{ c: Vector3 (środek podstawy), r, h }] — naczynia jako walce
  function update(dt, floorY, colliders = []) {
    if (!N.length) { mesh.count = 0; return; }
    const h = Math.min(dt, 1 / 60), steps = Math.max(1, Math.round(dt / h));
    for (let st = 0; st < steps; st++) {
      for (const n of N) { if (n.pin) continue; const vx = (n.p.x - n.prev.x) * 0.985, vy = (n.p.y - n.prev.y) * 0.985, vz = (n.p.z - n.prev.z) * 0.985; n.prev.copy(n.p); n.p.x += vx; n.p.y += vy + g.y * h * h * 0.55; n.p.z += vz; }
      for (let it = 0; it < 3; it++) {
        // więzy łańcucha
        for (const n of N) { const a = n.prevNode; if (!a || !N.includes) continue; const dx = n.p.x - a.p.x, dy = n.p.y - a.p.y, dz = n.p.z - a.p.z, L = Math.hypot(dx, dy, dz) || 1e-6, rest = (n.r + a.r) * 0.28, k = (L - rest) / L * 0.5; if (!n.pin) { n.p.x -= dx * k; n.p.y -= dy * k; n.p.z -= dz * k; } if (!a.pin) { a.p.x += dx * k; a.p.y += dy * k; a.p.z += dz * k; } }
        // zderzenia między kulkami (siatka)
        const cell = 0.03, H = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
        for (const n of N) { const k = key(n.p.x, n.p.y, n.p.z); let l = H.get(k); if (!l) H.set(k, l = []); l.push(n); }
        for (const n of N) {
          const cx = Math.floor(n.p.x / cell), cy = Math.floor(n.p.y / cell), cz = Math.floor(n.p.z / cell);
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = H.get(`${cx + a},${cy + b},${cz + c}`); if (!l) continue; for (const o of l) { if (o === n || o === n.prevNode || n === o.prevNode) continue; const dx = n.p.x - o.p.x, dy = n.p.y - o.p.y, dz = n.p.z - o.p.z, L = Math.hypot(dx, dy, dz), m = (n.r + o.r) * 0.78; if (L < m && L > 1e-6) { const k = (m - L) / L * 0.25; if (!n.pin) { n.p.x += dx * k; n.p.y += dy * k; n.p.z += dz * k; } if (!o.pin) { o.p.x -= dx * k; o.p.y -= dy * k; o.p.z -= dz * k; } } } }
        }
        // blat i naczynia (walce): wypychanie na zewnątrz albo na wierzch
        for (const n of N) {
          if (n.pin) continue;
          if (n.p.y < floorY + n.r * 0.8) { n.p.y = floorY + n.r * 0.8; n.prev.x += (n.p.x - n.prev.x) * 0.5; n.prev.z += (n.p.z - n.prev.z) * 0.5; n.prev.y = n.p.y; }
          for (const C of colliders) { const dx = n.p.x - C.c.x, dz = n.p.z - C.c.z, L = Math.hypot(dx, dz), R = C.r + n.r * 0.7; if (L < R && n.p.y < C.c.y + C.h && n.p.y > C.c.y) { const up = C.c.y + C.h + n.r * 0.6 - n.p.y, out = R - L; if (up < out && L < C.r * 0.6) n.p.y += up; else if (L > 1e-5) { n.p.x += dx / L * out; n.p.z += dz / L * out; } } }
        }
      }
    }
    // zanik piany (pęcherzyki pękają) — kulki powoli maleją
    let o = 0;
    for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.age += dt; if (n.stiff) continue; if (n.age > 30) n.r *= 1 - dt / 900; if (n.r < 0.003) { for (const x of N) if (x.prevNode === n) x.prevNode = null; N.splice(i, 1); } }
    const dir = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), qr = new THREE.Quaternion();
    for (const n of N) {
      // kulka wydłużona wzdłuż łańcucha (wałek piany zamiast koralików), obrócona losowo wokół osi
      const a = n.prevNode; if (a) dir.subVectors(n.p, a.p); else dir.set(0, 1, 0); if (dir.lengthSq() < 1e-10) dir.set(0, 1, 0); dir.normalize();
      q.setFromUnitVectors(Y, dir).multiply(qr.setFromAxisAngle(Y, n.rot)); sc.set(n.r, n.r * 1.35, n.r); m4.compose(n.p, q, sc); mesh.setMatrixAt(o, m4); mesh.instanceColor.setXYZ(o, n.col[0], n.col[1], n.col[2]); o++; }
    mesh.count = o; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, emit, update, clear() { N.length = 0; sources.clear(); mesh.count = 0; }, get count() { return N.length; }, volume: () => N.reduce((s, n) => s + Math.PI * n.r * n.r * n.r * 0.9, 0) };
}

/* ---------------- para ---------------- */
export function createSteam(max = 900) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), al = new Float32Array(max), sz = new Float32Array(max);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aA', new THREE.BufferAttribute(al, 1)); geo.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 600 } },
    vertexShader: 'attribute float aA; attribute float aS; varying float vA; uniform float uScale; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * uScale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); float a = smoothstep(0.5, 0.0, r); gl_FragColor = vec4(vec3(0.95), a * a * vA); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 30; pts.userData.doctorOk = ['clash', 'seethrough'];
  const P = []; let seed = 4; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  function emit(origin, r, rate, dt) { let n = rate * dt; while (n > 0 && P.length < max) { if (n < 1 && Math.random() > n) break; n -= 1; const a = Math.random() * 6.28, rr = r * Math.sqrt(Math.random()); P.push({ p: new THREE.Vector3(origin.x + Math.sin(a) * rr, origin.y, origin.z + Math.cos(a) * rr), v: new THREE.Vector3(rnd() * 0.03, 0.12 + Math.random() * 0.1, rnd() * 0.03), t: 0, life: 1.6 + Math.random() * 1.6, s: 0.006 + Math.random() * 0.01 }); } }
  function update(dt, vh) {
    if (vh) mat.uniforms.uScale.value = vh * 0.9;
    let o = 0;
    for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; q.t += dt; if (q.t > q.life) { P.splice(i, 1); continue; } q.v.x += rnd() * 0.05 * dt; q.v.z += rnd() * 0.05 * dt; q.v.y *= 1 - 0.4 * dt; q.p.addScaledVector(q.v, dt); }
    for (const q of P) { const f = q.t / q.life; pos[o * 3] = q.p.x; pos[o * 3 + 1] = q.p.y; pos[o * 3 + 2] = q.p.z; al[o] = 0.32 * Math.sin(Math.PI * Math.min(1, f * 1.2)) * (1 - f); sz[o] = q.s * (1 + f * 5); o++; }
    geo.setDrawRange(0, o); geo.attributes.position.needsUpdate = geo.attributes.aA.needsUpdate = geo.attributes.aS.needsUpdate = true;
  }
  return { points: pts, emit, update, clear() { P.length = 0; } };
}

/* ---------------- krople i proszek ---------------- */
export function createFalling(max = 300) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, clearcoat: 1 }), max);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); mesh.count = 0; mesh.frustumCulled = false; mesh.userData.doctorOk = 'clash';
  const L = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  return { mesh,
    // p — start (świat), r — promień, col, floorY — wysokość, na której cząstka znika (powierzchnia cieczy), onHit
    add(p, r, col, floorY, onHit, v = new THREE.Vector3()) { if (L.length < max) L.push({ p: p.clone(), v: v.clone(), r, col, floorY, onHit, st: 1 }); },
    update(dt) {
      let o = 0;
      for (let i = L.length - 1; i >= 0; i--) { const d = L[i]; d.v.y -= 9.81 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < d.floorY) { if (d.onHit) d.onHit(d); L.splice(i, 1); } }
      for (const d of L) { const sp = Math.abs(d.v.y), st = 1 + Math.min(1.5, sp * 0.4); sc.set(d.r / Math.sqrt(st), d.r * st, d.r / Math.sqrt(st)); m4.compose(d.p, q, sc); mesh.setMatrixAt(o, m4); mesh.instanceColor.setXYZ(o, ...d.col); o++; }
      mesh.count = o; mesh.instanceMatrix.needsUpdate = true; if (o) mesh.instanceColor.needsUpdate = true;
    },
    get busy() { return L.length > 0; } };
}
