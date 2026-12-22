// Miejsce startu rakiety modelarskiej (js/models/rocket/site.js): pola wokół (barwy działek z shadera), hangar
// z warsztatem i otwartą bramą, wyrzutnia z prowadnicą, oś startu w (0, 0, 0). Metry, wiatr wieje w +x.
//   makeFields() → Mesh · makeHangar(mats) → { group, benchY, bench: [x, y, z] } · makePad(G, mats) → Group
//   makeCradle(mats) → Group (dwie podpórki na stole) · foldedChute(G) → Mesh
import * as THREE from '../../../vendor/three/three.module.js';
import { worldUV } from '../workshop/stone-saw.js';
import { grassMaterial } from '../../world/ground.js';

const add = (p, geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.name = name; p.add(m); return m; };
const box = (p, w, h, d, mat, name, x, y, z, tile = 0.8) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); worldUV(g, tile); g.translate(-x, -y, -z); return add(p, g, mat, name, x, y, z); };

export function makeFields(R = 5600) {
  const g = new THREE.PlaneGeometry(2 * R, 2 * R, 1, 1).rotateX(-Math.PI / 2), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i) / 1.1, p.getZ(i) / 1.1); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
  const m = grassMaterial({ tile: 3 }).clone(); m.map = grassMaterial().map; m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vXZ = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vXZ; float fh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(fh(i), fh(i+vec2(1,0)), f.x), mix(fh(i+vec2(0,1)), fh(i+vec2(1,1)), f.x), f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
 { float fw = max(fwidth(vMapUv.x), fwidth(vMapUv.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.098, 0.140, 0.040), smoothstep(0.004, 0.035, fw)); }   // z daleka średnia barwa — bez widocznego powtarzania
 { vec2 w = vXZ + 9.0 * (vec2(fn(vXZ * 0.006), fn(vXZ * 0.006 + 31.0)) - 0.5); vec2 q = mat2(0.94, -0.34, 0.34, 0.94) * w; float row = floor(q.y / 260.0), k = q.x / (46.0 + 50.0 * fh(vec2(row, 3.0))) + 7.0 * fh(vec2(row, 9.0)); float id = fh(vec2(floor(k), row)), ex = min(fract(k), 1.0 - fract(k)) * 60.0, ey = min(fract(q.y / 260.0), 1.0 - fract(q.y / 260.0)) * 260.0;
   vec3 c = id < 0.3 ? vec3(1.0) : id < 0.45 ? vec3(1.9, 1.45, 0.75) : id < 0.6 ? vec3(1.15, 0.78, 0.55) : id < 0.75 ? vec3(0.75, 1.02, 0.6) : id < 0.88 ? vec3(1.5, 1.35, 0.8) : vec3(0.6, 0.85, 0.55);
   float rows = 1.0 + 0.10 * sin(q.x * 4.2) * step(0.3, id) * clamp(1.0 - fwidth(q.x) * 1.4, 0.0, 1.0); float far = smoothstep(75.0, 95.0, length(vXZ)); c *= rows; c = mix(c, vec3(0.8, 0.95, 0.6), (1.0 - smoothstep(0.8, 1.8, min(ex, ey))) * 0.7); if (ey < 2.2) c = vec3(1.7, 1.45, 1.1);
   c *= 0.86 + 0.3 * fn(vXZ * 0.03) ; diffuseColor.rgb *= mix(vec3(1.0) * (0.9 + 0.2 * fn(vXZ * 0.11)), c, far); }`); };
  m.customProgramCacheKey = () => 'rocket-fields'; const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'fields'; return mesh;
}

/* hangar 6,4 × 5,2 m, brama 4 × 2,6 m otwarta w stronę wyrzutni (−z); środek stołu w bench */
export function makeHangar(M) {
  const g = new THREE.Group(), W = 6.4, D = 5.2, H = 3.1, z0 = 12, z1 = z0 + D; g.name = 'hangar';
  box(g, W + 0.3, 0.12, D + 0.3, M.floor, 'floor', 0, -0.055, z0 + D / 2, 2.4);
  box(g, 0.14, H, D, M.wall, 'wall', -W / 2, H / 2, z0 + D / 2, 1.8); box(g, 0.14, H, D, M.wall, 'wall', W / 2, H / 2, z0 + D / 2, 1.8); box(g, W + 0.14, H, 0.14, M.wall, 'wall', 0, H / 2, z1, 1.8);
  for (const s of [-1, 1]) box(g, (W - 4) / 2, H, 0.14, M.wall, 'wall', s * (2 + (W - 4) / 4), H / 2, z0, 1.8); box(g, 4, H - 2.6, 0.14, M.wall, 'lintel', 0, 2.6 + (H - 2.6) / 2, z0, 1.8);
  for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(s * 2, 0, z0 - 0.08); d.rotation.y = s * 1.9; box(d, 2, 2.55, 0.05, M.gate, 'gate', -s * 1, 1.3, 0, 1.2); for (const y of [0.5, 2.1]) box(d, 1.9, 0.14, 0.03, M.gate, 'gateBatten', -s * 1, y, 0.04, 1.2); g.add(d); }
  const roof = new THREE.Shape(); roof.moveTo(-W / 2 - 0.3, H - 0.06); roof.lineTo(0, H + 1.1); roof.lineTo(W / 2 + 0.3, H - 0.06); roof.lineTo(W / 2 + 0.3, H + 0.02); roof.lineTo(0, H + 1.19); roof.lineTo(-W / 2 - 0.3, H + 0.02); const rg = new THREE.ExtrudeGeometry(roof, { depth: D + 0.6, bevelEnabled: false }).translate(0, 0, z0 - 0.3); add(g, worldUV(rg, 1.5), M.roof, 'roof');
  for (const z of [z0, z1]) { const s = new THREE.Shape(); s.moveTo(-W / 2, H - 0.01); s.lineTo(0, H + 1.08); s.lineTo(W / 2, H - 0.01); add(g, worldUV(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).translate(0, 0, z - 0.05), 1.2), M.plank, 'gable'); }
  for (let i = 0; i < 4; i++) { const z = z0 + 0.6 + i * 1.33; box(g, W - 0.14, 0.16, 0.09, M.beam, 'beam', 0, H - 0.09, z, 0.8); }
  // stół warsztatowy z podkładem do cięcia, regał z częściami przy ścianie
  const by = 0.92, bz = z0 + 2.2; box(g, 2.2, 0.05, 0.75, M.bench, 'benchTop', 0, by - 0.025, bz, 2.6); for (const x of [-1, 1]) for (const z of [-0.3, 0.3]) box(g, 0.08, by - 0.05, 0.08, M.beam, 'benchLeg', x, (by - 0.05) / 2, bz + z, 0.6); box(g, 2, 0.04, 0.6, M.bench, 'benchShelf', 0, 0.28, bz, 2.6);
  box(g, 0.9, 0.003, 0.45, M.mat, 'cuttingMat', 0, by + 0.0015, bz, 1);
  for (const y of [0.5, 1.05, 1.6]) box(g, 0.32, 0.03, 2.4, M.plank, 'shelf', W / 2 - 0.25, y, z0 + 3.2, 0.8); for (const z of [2.05, 4.35]) for (const x of [0.11, 0.39]) box(g, 0.04, 1.75, 0.04, M.beam, 'shelfPost', W / 2 - x, 0.875, z0 + z, 0.5);
  const cols = [0xb58d5d, 0xc9a56f, 0xe8e2d2, 0xa87c4c]; for (let i = 0; i < 13; i++) { const r = 0.012 + 0.006 * (i % 4), t = new THREE.CylinderGeometry(r, r, 0.46 + 0.05 * (i % 3), 20).rotateX(Math.PI / 2); add(g, t, new THREE.MeshStandardMaterial({ color: cols[i % 4], roughness: 0.9 }), 'stock', W / 2 - 0.16 - 0.055 * (i % 4) - 0.004 * i / 4, 1.065 + r + Math.floor(i / 4) * 0.047, z0 + 2.7 + 0.55 * (i % 2)).userData.doctorOk = ['clash']; }
  for (let i = 0; i < 6; i++) box(g, 0.2, 0.09 + 0.03 * (i % 3), 0.15, M.boxes[i % M.boxes.length], 'carton', W / 2 - 0.25, 0.515 + (0.09 + 0.03 * (i % 3)) / 2 + (i % 2 ? 1.1 : 0), z0 + 2.3 + i * 0.33, 0.3);
  add(g, new THREE.ConeGeometry(0.2, 0.14, 32, 1, true), M.lamp, 'lamp', 0, 2.05, bz); add(g, new THREE.CylinderGeometry(0.004, 0.004, H - 2.12, 8), M.lamp, 'lampCord', 0, 2.12 + (H - 2.12) / 2, bz); const bulb = add(g, new THREE.SphereGeometry(0.045, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 2) }), 'bulb', 0, 2.0, bz); bulb.castShadow = false;
  return { group: g, benchY: by, bench: [0, by, bz], lampAt: [0, 1.95, bz] };
}
export function makeCradle(G, M) { const g = new THREE.Group(), R = G.R; g.name = 'cradle'; for (const u of [0.32, 0.8]) { const s = new THREE.Shape(), w = R + 0.012, h = 0.075; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(R * 0.72, h); s.absarc(0, h + R * 0.7, R * 1.004, -0.77, Math.PI + 0.77, true); s.lineTo(-w, h); s.lineTo(-w, 0); add(g, worldUV(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false, curveSegments: 24 }).rotateY(Math.PI / 2), 0.3), M.beam, 'support', (u - 0.5) * G.L, 0, 0).userData.doctorOk = ['floating']; } g.userData.axisY = 0.075 + R * 0.7; return g; }
export function foldedChute(G) { const r = Math.min(G.Ri * 0.72, 0.004 + G.D.chute * 2.6e-5), pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(new THREE.Vector2(r * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.03 + u)), 0.35) * (1 + 0.05 * Math.sin(u * 40)), (u - 0.5) * 0.07)); } const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshPhysicalMaterial({ color: G.D.color, roughness: 0.4, side: THREE.DoubleSide })); m.name = 'foldedChute'; m.castShadow = true; return m; }

/* wyrzutnia: trójnóg, talerz odbijający płomień, prowadnica Ø 3,2 mm (grupa obrócona razem z prowadnicą) */
export function makePad(G, M, rod, tilt) {
  const g = new THREE.Group(), t = new THREE.Group(), x = G.R + 0.0024; g.name = 'pad'; t.rotation.z = tilt; g.add(t);
  add(t, new THREE.CylinderGeometry(0.0016, 0.0016, rod + 0.06, 14).translate(0, (rod + 0.06) / 2 + 0.055, 0), M.steel, 'rod', x, 0, 0); add(t, new THREE.CylinderGeometry(0.075, 0.075, 0.0012, 40), M.steel, 'deflector', x * 0.5, 0.082, 0); add(t, new THREE.CylinderGeometry(0.011, 0.014, 0.05, 20), M.paint, 'hub', x, 0.055, 0); add(t, new THREE.CylinderGeometry(0.004, 0.004, 0.03, 12), M.paint, 'standoff', x, 0.102, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, l = 0.2, d = new THREE.Vector3(Math.cos(a), -0.24, Math.sin(a)).normalize(), c = new THREE.CylinderGeometry(0.005, 0.005, l, 12); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); add(g, c, M.paint, 'leg', x + d.x * l / 2, 0.052 + d.y * l / 2, d.z * l / 2); add(g, new THREE.SphereGeometry(0.008, 14, 10), M.black, 'foot', x + d.x * l, 0.052 + d.y * l, d.z * l); }
  for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3([[0.001 * s, 0.118, 0], [0.012 * s, 0.096, 0.03], [0.05 * s, 0.05, 0.09], [0.09 + 0.03 * s, 0.004, 0.25], [0.3, 0.003, 0.9 + 0.05 * s], [0.5, 0.003, 2.2]].map((p) => new THREE.Vector3(...p))); add(g, new THREE.TubeGeometry(c, 60, 0.0009, 6), s > 0 ? M.wireR : M.black, 'wire'); }
  return g;
}
