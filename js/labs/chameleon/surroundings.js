// Otoczenie kameleona (js/labs/chameleon/): gałąź, po której idzie, liście i ziemia w wybranym kolorze oraz „oczy” — mały
// obraz otoczenia widziany z miejsca głowy, z którego liczy się średnia barwa. Barwa liczona bez światła (sam kolor
// powierzchni): zwierzę też porównuje barwy niezależnie od pory dnia. Wzór otoczenia powtarza się co 0,5 m drogi.
import { LifeKit } from '../../models/life/lifekit.js';

export const PLACES = {
  leaves: { name: ['Liście', 'Leaves'], leaf: '#4f7a2a', bark: '#5d4a35', ground: '#4a5a2c' },
  yellow: { name: ['Żółte kwiaty', 'Yellow flowers'], leaf: '#d0a51c', bark: '#a5842c', ground: '#b8962c' },
  autumn: { name: ['Suche liście', 'Dry leaves'], leaf: '#8a5a2a', bark: '#5a4028', ground: '#6a4a2c' },
  sand: { name: ['Piasek', 'Sand'], leaf: '#b59a6e', bark: '#a08a66', ground: '#b8a078' },
  dark: { name: ['Czarne tło', 'Black'], leaf: '#17181a', bark: '#1c1b1a', ground: '#141414' },
  blue: { name: ['Niebieskie tło', 'Blue'], leaf: '#2f52b8', bark: '#3a5296', ground: '#2c479c' },
};
const REP = 0.5, LEN = 8;

export function makeSurroundings({ THREE, scene, renderer, ground, radius, groundY }) {
  const r = LifeKit.util.rng(17), group = new THREE.Group(); scene.add(group);
  // kora: podłużne bruzdy (szum okresowy wzdłuż gałęzi)
  const N = 256, d = new Uint8Array(N * N * 4), W = Array.from({ length: 40 }, () => [1 + Math.floor(r() * 5), Math.round(3 + r() * 34) * (r() < 0.5 ? 1 : -1), r() * 6.283]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const [ky, kx, p] of W) s += Math.cos((kx * x + ky * y) / N * 6.283 + p); const v = Math.max(0, Math.min(255, 165 + s * 13)); d.set([v, v, v, 255], (y * N + x) * 4); }
  const tex = new THREE.DataTexture(d, N, N); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, LEN / REP); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
  const barkM = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2.5, roughness: 0.92 }), leafM = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide });
  const cyl = new THREE.CylinderGeometry(radius, radius, LEN, 28, 1, true); cyl.rotateX(Math.PI / 2); const branch = new THREE.Mesh(cyl, barkM); branch.position.y = -radius; branch.castShadow = branch.receiveShadow = true; group.add(branch);
  // liść: blaszka zgięta wzdłuż nerwu; liście na gałązkach za gałęzią i pod nią
  const G = new THREE.PlaneGeometry(1, 1, 4, 8), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i) + 0.5, u = P.getX(i) * 2, w = 0.46 * Math.pow(Math.sin(Math.PI * Math.min(0.995, 0.03 + v * 0.97)), 0.75) * (1 - 0.35 * v); P.setXYZ(i, u * w, v, Math.abs(u) * w * 0.28 - 0.22 * v * v); } G.computeVertexNormals();
  const cells = Math.round(LEN / REP), per = 130, leaves = new THREE.InstancedMesh(G, leafM, cells * per), o = new THREE.Object3D(), tint = [], twigs = [], base = [];
  for (let k = 0; k < per; k++) { const side = r() < 0.78 ? -1 : 1, x = side * (side < 0 ? 0.09 + 0.24 * r() : 0.10 + 0.12 * r()), y = side < 0 ? -0.22 + 0.42 * r() : -0.30 + 0.15 * r(); base.push([x, y, r() * REP, r() * 6.283, -0.7 + 1.9 * r(), (r() - 0.5) * 1.2, 0.045 + 0.05 * r()]); tint.push(0.72 + 0.5 * r()); }
  for (let c = 0; c < cells; c++) base.forEach(([x, y, z, a, b, g, s], k) => { o.position.set(x, y, (c - cells / 2) * REP + z); o.rotation.set(b, a, g, 'YXZ'); o.scale.setScalar(s); o.updateMatrix(); leaves.setMatrixAt(c * per + k, o.matrix); });
  leaves.castShadow = leaves.receiveShadow = true; leaves.frustumCulled = false; group.add(leaves);
  // gałązki od gałęzi do co piątego liścia
  const tw = []; for (let c = 0; c < cells; c++) for (let k = 0; k < per; k += 5) { const [x, y, z] = base[k], z0 = (c - cells / 2) * REP + z, cv = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -radius, z0 - 0.05), new THREE.Vector3(x * 0.5, y * 0.35 - radius, z0 - 0.02), new THREE.Vector3(x, y, z0)]); tw.push(LifeKit.util.plain(new THREE.TubeGeometry(cv, 8, 0.0013, 5))); }
  const twig = new THREE.Mesh(LifeKit.util.merge(tw), new THREE.MeshStandardMaterial({ roughness: 0.9 })); twig.castShadow = true; group.add(twig); twigs.push(twig);
  // obraz dla oczu: te same bryły bez światła
  const flat = new Map([[branch, new THREE.MeshBasicMaterial({ map: tex })], [leaves, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })], [twig, new THREE.MeshBasicMaterial()], [ground, new THREE.MeshBasicMaterial({ map: ground.material.map })]]);
  const rt = new THREE.WebGLRenderTarget(24, 24, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), cam = new THREE.PerspectiveCamera(110, 1, 0.01, 30), buf = new Float32Array(24 * 24 * 4), col = new THREE.Color(), back = new THREE.Color();
  let place = 'leaves';
  return {
    set(k) { place = k; const p = PLACES[k]; barkM.color.set(p.bark); twig.material.color.set(p.bark).multiplyScalar(0.7); ground.material.color.set(p.ground).multiplyScalar(1.9); for (let i = 0; i < leaves.count; i++) leaves.setColorAt(i, col.set(p.leaf).multiplyScalar(tint[i % per])); leaves.instanceColor.needsUpdate = true; leafM.needsUpdate = true; back.set(p.leaf).lerp(col.set(p.ground), 0.5); flat.get(leaves).needsUpdate = true; },
    background: () => back,
    follow(z) { group.position.z = Math.round(z / REP) * REP; },
    // średnia barwa otoczenia (liniowe RGB) z obu oczu; at — miejsce głowy, yaw — kierunek zwierzęcia
    look(at, yaw, hide) {
      const old = new Map(), vis = hide.map((h) => h.visible), bg = scene.background, fog = scene.fog, env = scene.environment, sum = [0, 0, 0], tgt = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, tone = renderer.toneMapping; hide.forEach((h) => { h.visible = false; });
      flat.forEach((m, q) => { old.set(q, q.material); m.color.copy(q.material.color); q.material = m; }); scene.background = back; scene.fog = null; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping;
      for (const sg of [1, -1]) { cam.position.copy(at); cam.lookAt(at.x + sg * Math.cos(yaw), at.y - 0.25, at.z - sg * Math.sin(yaw)); cam.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, 24, 24, buf); for (let i = 0; i < buf.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += buf[i + k]; }
      renderer.setRenderTarget(tgt); renderer.shadowMap.autoUpdate = auto; renderer.toneMapping = tone; scene.background = bg; scene.fog = fog; scene.environment = env; old.forEach((m, q) => { q.material = m; }); hide.forEach((h, i) => { h.visible = vis[i]; });
      return sum.map((v) => v / (24 * 24 * 2));
    },
  };
}
