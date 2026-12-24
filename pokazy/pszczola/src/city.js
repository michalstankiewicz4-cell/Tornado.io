import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, R, V3, box, clean, cyl, depthMat, lerp, merge, outward, paint, patch, pick, scene, seed, surf } from './core.js';
import { FL, heroFlower, scatter, waterMat } from './meadow.js';

/* ============================================================
   3. MIASTO: kamienice, ulica, rynek, fontanna, ruch
   ============================================================ */
const colliders = []; // [x0,x1,z0,z1,h]
const L_ = { box: [], frame: [], glass: [], balc: [], gera: [], awn: [], roof: [], far: [] };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function at(o, x, y, z) { const c = Math.cos(o.r), s = Math.sin(o.r); return new V3(o.x + x * c + z * s, y, o.z - x * s + z * c); }
const put = (k, o, x, y, z, sx, sy, sz, col, ry = 0, rz = 0) => L_[k].push([at(o, x, y, z), o.r + ry, sx, sy, sz, col, rz]);
const TRIM = C('#e9e0cc'), G0 = 8.5, FH = 6.6;
const WALLS = ['#d9a05b', '#c97b57', '#e3cfa0', '#a9b594', '#d8a79a', '#9fb0b8', '#e6dcc6', '#c9b27a', '#b5694c', '#dfc3a5'];
const ROOFS = ['#8a3b26', '#7a3a2a', '#4b4f55', '#96492e', '#5b5a58'];
function windowAt(o, x, y, z, w, h, col, rot = 0) {
  const lit = R() < .16 ? R(.5, 1) : 0; put('frame', o, x, y, z, w, h, 1, col, rot); put('glass', o, x, y, z, w, h, 1, new THREE.Color(lit, R(), R()), rot);
}
function building(x, z, r, w, d, floors, opt = {}) {
  const o = { x, z, r }, H = G0 + floors * FH, wall = C(opt.wall || pick(WALLS)), base = wall.clone().multiplyScalar(.62), tr = TRIM.clone().lerp(wall, R(.35));
  const a = at(o, -w / 2, 0, 0), b = at(o, w / 2, 0, -d); colliders.push([Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z), H + (opt.flat ? 1 : 5)]);
  put('box', o, 0, H / 2, -d / 2, w, H, d, wall);
  put('box', o, 0, G0 / 2, .06, w + .12, G0, .5, base); put('box', o, 0, .55, .2, w + .2, 1.1, .7, C('#77705f'));
  put('box', o, 0, G0 + .1, .25, w + .3, .55, 1.0, tr); put('box', o, 0, G0 + .5, .15, w + .2, .3, .6, tr);
  for (const [dy, dz, h] of [[-.9, .25, .5], [-.35, .5, .6], [.2, .85, .5]]) put('box', o, 0, H + dy, dz - d / 2, w + .3 + dz * .4, h, d + dz * .8, tr);
  for (const s of [-1, 1]) for (let y = G0 + 1.4, i = 0; y < H - 2; y += 1.5, i++) put('box', o, s * (w / 2 - (i % 2 ? .55 : .8)), y, .1, i % 2 ? 1.1 : 1.6, 1.25, .4, tr);
  if (floors > 3) put('box', o, 0, G0 + FH * (floors - 1) - .2, .1, w, .35, .6, tr);
  const n = Math.max(2, Math.round((w - 2.4) / 4.3)), sp = (w - 3) / n, balcCol = R() < .75 ? (R() < .5 ? [0, n - 1] : [Math.floor(n / 2)]) : [];
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const wx = (i - (n - 1) / 2) * sp, wy = G0 + f * FH + 3.4, big = f < floors - 1; windowAt(o, wx, wy, .06, 2.2, big ? 4.2 : 3.4, tr);
    if (f === 0 || (f === 1 && opt.rich)) { put('box', o, wx, wy + 2.65, .3, 3.2, .35, .8, tr); put('box', o, wx, wy + 2.95, .25, 2.2, .3, .6, tr); }
    if (balcCol.includes(i) && f > 0 && f < floors - 1) { put('balc', o, wx, wy - 2.3, .1, sp * .86 / 4, 1, 1, C('#1d1f22')); if (R() < .8) put('gera', o, wx, wy - 1.05, 1.95, sp * .8 / 4, 1, 1, C('#ffffff')); }
    else if (R() < .22 && f < 4) put('gera', o, wx, wy - 2.2, .5, .52, .8, .8, C('#ffffff'));
  }
  const shops = Math.max(1, Math.round(w / 8)), sw = (w - 1.6) / shops, aw = pick([['#b3262a'], ['#1f5b46'], ['#d99a1f'], ['#28456e'], ['#7a2f4c']])[0];
  for (let i = 0; i < shops; i++) {
    const sx = (i - (shops - 1) / 2) * sw, dark = C(pick(['#2b1d16', '#1b2a24', '#1a2230', '#3a1a18']));
    put('box', o, sx, 3.9, .32, sw * .86, 6.6, .35, dark); put('glass', o, sx - sw * .12, 3.7, .56, sw * .52, 4.6, 1, new THREE.Color(R(.5, 1), R(), R())); put('glass', o, sx + sw * .27, 3.2, .56, sw * .2, 5.4, 1, new THREE.Color(R(.2, .7), R(), R()));
    if (opt.shops !== 0 && R() < .8) put('awn', o, sx, 7.0, .5, sw * .84, 1, 1, C(aw)); signs.push([at(o, sx, 7.75, .66), o.r, sw * .6]);
  }
  for (const s of opt.sides || []) { const m = Math.floor((d - 2) / 5); for (let f = 0; f < floors; f++) for (let i = 0; i < m; i++) { const lz = -d / 2 + (i - (m - 1) / 2) * 5; windowAt(o, s * (w / 2 + .06), G0 + f * FH + 3.4, lz, 2.2, 4.0, tr, s * Math.PI / 2); } put('box', o, s * (w / 2), G0 + .2, -d / 2, .8, .5, d, tr); }
  const rc = C(pick(ROOFS));
  if (opt.flat) { for (const [x0, z0, sx, sz] of [[0, -.3, w, .8], [0, -d + .3, w, .8], [-w / 2 + .3, -d / 2, .8, d], [w / 2 - .3, -d / 2, .8, d]]) { put('box', o, x0, H + 1.1, z0, sx, 1.5, sz, wall); put('box', o, x0, H + 1.95, z0, sx + .4, .3, sz + .4, tr); } put('box', o, 0, H + .3, -d / 2, w - 1, .3, d - 1, C('#b98d6a')); return H; }
  const rh = R(5, 7.5); put('roof', o, 0, H + .4, -d / 2, w + .6, rh, d + .8, rc);
  for (let i = 0; i < n; i++) if (i % 2 === (n > 3 ? 1 : 0)) { const wx = (i - (n - 1) / 2) * sp; put('box', o, wx, H + 2.6, -2.2, 2.4, 3.6, 3.6, tr); windowAt(o, wx, H + 2.5, -.36, 1.6, 2.4, tr); put('roof', o, wx, H + 4.3, -2.2, 3.0, 1.2, 4.2, rc); }
  for (let i = 0; i < 3; i++) { const cx = R(-w * .38, w * .38), cz = -d * R(.35, .7), ch = rh + R(1, 3); put('box', o, cx, H + ch / 2, cz, 1.5, ch, 2.2, C('#8d5a44')); put('box', o, cx, H + ch, cz, 1.8, .4, 2.5, C('#6d6560')); }
  return H;
}
const signs = []; let TERR_H = 0;
seed(4242);
{
  const P = Math.PI;
  for (const s of [-1, 1]) { // ulica główna
    const r = -s * P / 2; for (let i = 0; i < 3; i++) building(s * 19, 22 - 18.4 * (i + .5), r, 18.4, 22, 3 + i, { rich: 1, sides: i === 0 ? [s] : i === 2 ? [-s] : [] });
    for (let i = 0; i < 2; i++) { const terr = s < 0 && i === 1; const h = building(s * 19, -55 - 22.5 * (i + .5), r, 22.5, 22, terr ? 5 : 4 + i, { rich: 1, flat: terr, wall: terr ? '#e0c79c' : undefined, sides: i === 0 ? [s] : [-s] }); if (terr) TERR_H = h; }
    for (let i = 0; i < 4; i++) building(s * (41 + 21 * (i + .5)), 22, 0, 21, 20, 3 + (i * 7 + (s > 0 ? 1 : 0)) % 3, {}); // front od parku
    for (let i = 0; i < 3; i++) { building(s * (41 + 21 * (i + .5)), -33, P, 21, 20, 4, {}); building(s * (41 + 21 * (i + .5)), -55, 0, 21, 20, 4, {}); }
    building(s * 51, -100, P, 20, 22, 4, {});
    for (let i = 0; i < 5; i++) building(s * 61, -100 - 22 * (i + .5), r, 22, 22, 3 + (i * 5 + (s > 0 ? 2 : 0)) % 3, { rich: 1 });
  }
  for (let i = 0; i < 3; i++) building(-49 + 23.4 * i, -210, 0, 23.4, 22, 3, { rich: 1, sides: i === 2 ? [1] : [] });
  building(48.5, -210, 0, 25, 22, 3, { rich: 1, sides: [-1] });
  for (let i = 0; i < 3; i++) { building(9.4, -232 - 22 * (i + .5), P / 2, 22, 20, 3 + i % 2); building(36.4, -232 - 22 * (i + .5), -P / 2, 22, 20, 4 - i % 2); }
}
/* zabudowa w tle + wieże na horyzoncie */
seed(99);
for (let x = -330; x <= 330; x += 25) for (let z = -520; z <= 4; z += 27) {
  const px = x + R(-3, 3), pz = z + R(-3, 3); if (colliders.some(([a, b, c, d]) => px > a - 15 && px < b + 15 && pz > c - 15 && pz < d + 15)) continue;
  if (Math.abs(px) < 62 && pz > -214) continue; if (px > 6 && px < 40 && pz > -330) continue; if (px > 20 && px < 175 && pz < -300 && Math.abs(px - 22 - (-210 - pz) * .42) < 26) continue; if (Math.abs(pz + 44) < 26 && Math.abs(px) < 200) continue; if (Math.hypot(px + 16, pz + 345) < 28) continue;
  const h = R(22, 44) + (R() < .05 ? 25 : 0), w = R(17, 22), d = R(17, 22), o = { x: px, z: pz, r: pick([0, Math.PI / 2]) }; put('far', o, 0, h / 2, 0, w, h, d, C(pick(WALLS)).multiplyScalar(R(.8, 1))); put('roof', o, 0, h, 0, w + .8, R(4, 8), d + .8, C(pick(ROOFS)));
}
for (let i = 0; i < 26; i++) { const a = R(-2.6, -.5), r = R(420, 620), h = R(70, 190), w = R(24, 44); put('far', { x: Math.cos(a) * r, z: Math.sin(a) * r, r: R(3) }, 0, h / 2, 0, w, h, w * R(.7, 1.2), C(pick(['#8fa0ac', '#a7b0b5', '#b9a893', '#7e8c99']))); }
{ // wieża z iglicą na osi słońca
  const o = { x: -16, z: -345, r: 0 }, c = C('#cdb591'); let y = 0; for (const [w, h] of [[44, 46], [30, 26], [21, 42], [14, 20], [9, 14]]) { put('far', o, 0, y + h / 2, 0, w, h, w, c); if (w > 14) for (const a of [-1, 1]) for (const b of [-1, 1]) put('far', o, a * w * .44, y + h * .5 + 4, b * w * .44, w * .14, h + 8, w * .14, c); y += h; put('box', o, 0, y, 0, w + 1.4, 1.2, w + 1.4, TRIM); }
  const g = new THREE.ConeGeometry(3, 42, 8).translate(-16, y + 21, -345); scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#8b7a55', metalness: .6, roughness: .35 })));
}

/* --- materiały i instancje modułów --- */
const ENV2 = { envMapIntensity: 1 };
const plaster = patch(new THREE.MeshStandardMaterial({ roughness: .92 }), {
  key: 'plaster', color: `vec3 w=wPos(); vec2 q=vec2(w.x+w.z,w.y); float a=fbm(q*.35), b=vn(q*vec2(1.6,.12)+3.), c=fbm(q*5.);
  diffuseColor.rgb*=.80+.28*a; diffuseColor.rgb*=1.-.22*smoothstep(.55,.95,b)*smoothstep(0.,.5,a); diffuseColor.rgb*=.92+.14*c; diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.62,.58,.52),diffuseColor.rgb,smoothstep(-.5,3.8,w.y+a*2.));`,
});
const inst = (geo, mat, list, cast = true, recv = true, whole = false) => {
  if (!whole && list.length > 24) { // komórki 64x64: osobne odrzucanie dla kamery i każdej kaskady cieni
    const cells = {}; for (const q of list) (cells[Math.floor(q[0].x / 64 + .5) + '_' + Math.floor(q[0].z / 64)] ??= []).push(q); return Object.values(cells).map((l) => inst(geo, mat, l, cast, recv, true));
  }
  const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([p, r, sx, sy, sz, c, rz], i) => { m.setMatrixAt(i, _m.compose(p, _q.setFromEuler(_e.set(0, r, rz || 0)), new V3(sx, sy, sz))); m.setColorAt(i, c); });
  m.castShadow = cast; m.receiveShadow = recv; m.computeBoundingSphere(); m.boundingSphere.radius += 2; scene.add(m); return m;
};
function cityMeshes() {
  inst(new THREE.BoxGeometry(1, 1, 1), plaster, L_.box);
  const fr = merge([box(-.56, 0, .06, .14, 1.06, .34), box(.56, 0, .06, .14, 1.06, .34), box(0, .54, .1, 1.3, .1, .44), box(0, -.55, .16, 1.36, .07, .62), box(0, 0, .02, .05, 1, .12), box(0, .2, .02, 1, .025, .12), box(-.47, 0, .02, .05, 1, .12), box(.47, 0, .02, .05, 1, .12), box(0, .48, .02, 1, .03, .12), box(0, -.48, .02, 1, .03, .12), box(0, -.62, .06, .2, .08, .36), box(-.45, -.62, .06, .12, .08, .36), box(.45, -.62, .06, .12, .08, .36)]);
  inst(fr, new THREE.MeshStandardMaterial({ roughness: .75 }), L_.frame);
  const gl = patch(new THREE.MeshStandardMaterial({ roughness: .07, metalness: 1 }), {
    key: 'glass', color: `vec3 kk=vColor.rgb; vec3 w=wPos(); vec2 q=vec2(w.x+w.z,w.y); diffuseColor.rgb=mix(vec3(.07,.085,.10),vec3(.25,.29,.33),kk.g*kk.g);
    float cur=smoothstep(.35,.6,vn(vec2(q.x*2.6,kk.b*40.)))*step(.35,kk.b); totalEmissiveRadiance+=vec3(.10,.09,.075)*cur; totalEmissiveRadiance+=vec3(1.,.56,.22)*kk.r*(.18+.95*vn(q*vec2(1.7,1.1)+kk.g*20.)*vn(q*vec2(4.3,.9)+kk.b*30.)*1.6)*.95*mix(.55,1.,smoothstep(1.5,5.5,w.y));`,
    normal: `{ vec3 w=wPos(); normal=normalize(normal+.030*(vec3(vn(w.xy*.7+vColor.g*50.),vn(w.zy*.7+vColor.b*50.),vn(w.xz+w.y*.6))-.5)+(vColor.gbg-.5)*.035); }`,
  }); inst(new THREE.PlaneGeometry(1, 1).translate(0, 0, .03), gl, L_.glass, false);
  const bl = [box(0, 0, 1, 4, .28, 2.0), box(0, 1.5, 1.95, 4, .09, .09), box(-1.96, 1.5, 1, .08, .09, 1.95), box(1.96, 1.5, 1, .08, .09, 1.95), box(-1.5, -.45, .5, .25, .7, .9), box(1.5, -.45, .5, .25, .7, .9)];
  for (let i = 0; i <= 18; i++) bl.push(box(-1.96 + i * 3.92 / 18, .8, 1.95, .045, 1.4, .045)); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) bl.push(box(s * 1.96, .8, i * .24, .045, 1.4, .045));
  inst(merge(bl), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .4 }), L_.balc);
  seed(8); const ge = [box(0, 0, 0, 3.8, .5, .55, C('#8a5638'))]; for (let i = 0; i < 95; i++) { const f = R() < .5; ge.push(paint(new THREE.IcosahedronGeometry(f ? R(.09, .17) : R(.12, .24), 0).translate(R(-1.85, 1.85), R(.2, .85) - (R() < .3 ? .7 : 0), R(-.2, .55)), f ? C(pick(['#ff2b3a', '#ff5a8a', '#ff3b1e', '#ffd0e0'])) : C(pick(['#3f6b22', '#5b8a2e', '#2f5219'])))); }
  inst(merge(ge), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), L_.gera);
  const awG = surf(10, 24, (u, v) => { const x = v - .5; if (u <= .8) { const t = u / .8; return new V3(x, -Math.sin(t * 1.35) * 1.25 + .3 * (1 - t), t * 3.3); } return new V3(x, -Math.sin(1.35) * 1.25 - (u - .8) / .2 * (.42 + .12 * Math.cos(v * 24 * Math.PI)), 3.3); });
  inst(awG, patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 }), { key: 'awn', vs: 'varying vec3 vL; void deform(inout vec3 p,inout vec3 n){ vL=p; float k=smoothstep(2.6,3.3,p.z); p.z+=k*sin(uTime*2.6+p.x*9.)*.07; }', deform: 1, fs: 'varying vec3 vL;', color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.88,.78),step(.5,fract((vL.x+.5)*6.)));', translucent: .9 }), L_.awn);
  const rg = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) if (rp.getY(i) > .5) { rp.setX(i, rp.getX(i) * .74); rp.setZ(i, rp.getZ(i) * .5); } const rgn = rg.toNonIndexed(); rgn.computeVertexNormals();
  inst(rgn, patch(new THREE.MeshStandardMaterial({ roughness: .8 }), { key: 'roof', color: `vec3 w=wPos(); vec2 q=vec2(w.x+w.z,w.y*1.5)*1.5; float row=floor(q.y); vec2 t=vec2(fract(q.x+.5*mod(row,2.)),fract(q.y)); diffuseColor.rgb*=(.62+.55*t.y)*(.75+.5*h21(vec2(floor(q.x+.5*mod(row,2.)),row)))*(.8+.35*vn(w.xz*.4)); diffuseColor.rgb*=1.-.4*smoothstep(.42,.5,abs(t.x-.5));` }), L_.roof);
  inst(new THREE.BoxGeometry(1, 1, 1), patch(new THREE.MeshStandardMaterial({ roughness: .85 }), {
    key: 'far', color: `vec3 w=wPos(); vec3 fn=normalize(cross(dFdx(vFV),dFdy(vFV)))*mat3(viewMatrix); float side=1.-step(.5,abs(fn.y)); vec2 q=vec2(dot(w.xz,normalize(vec2(-fn.z,fn.x)+1e-4)),w.y)/vec2(4.4,6.6); vec2 id=floor(q),f=fract(q); float win=side*step(.27,f.x)*step(f.x,.73)*step(.22,f.y)*step(f.y,.80); float aa=1.-smoothstep(.25,.9,fwidth(q.x)); float r=h21(id);
    diffuseColor.rgb*=.8+.3*vn(w.xy*.2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.13,.17)+r*.09,mix(.24*side,win,aa)); totalEmissiveRadiance+=vec3(1.,.55,.2)*win*aa*step(.90,r)*.38;`,
  }), L_.far);
  // szyldy
  const words = ['KAWIARNIA', 'PIEKARNIA', 'KSIĘGARNIA', 'MIÓD I WOSK', 'KWIATY', 'ANTYKWARIAT', 'HERBATA', 'ZEGARMISTRZ'];
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); words.forEach((w, i) => { x.fillStyle = ['#1f3a30', '#3a1d18', '#1c2740', '#c98a14', '#4a1f38', '#2c2a26', '#214a4a', '#2d2036'][i]; x.fillRect(0, i * 64, 512, 64); x.strokeStyle = '#d9c48a'; x.lineWidth = 3; x.strokeRect(5, i * 64 + 5, 502, 54); x.fillStyle = '#f3e3b4'; x.font = '600 38px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w.split('').join('\u200a'), 256, i * 64 + 34); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const gs = signs.map(([p, r, w], i) => { const g = new THREE.PlaneGeometry(w, 1.05), k = (i * 5 + (i >> 2)) % 8, uv = g.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, 1 - (k + 1 - uv.getY(j)) / 8); return g.rotateY(r).translate(p.x, p.y, p.z); });
  const sm = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); sm.receiveShadow = true; scene.add(sm);
}

/* --- nawierzchnie: asfalt z kałużami, płyty, bruk --- */
const groundFS = /* glsl */`
uniform sampler2D uRefl; uniform mat4 uReflM; float gPud=0.; float gH(vec2 p){ return 0.; }
float cob(vec2 p){ float r=floor(p.y); p.x+=.5*mod(r,2.)+h21(vec2(r,3.))*.3; vec2 f=fract(p)-.5; float d=max(abs(f.x)*1.02,abs(f.y)*1.05)+dot(f,f)*.35; return 1.-smoothstep(.30,.60,d); }
float cobId(vec2 p){ float r=floor(p.y); p.x+=.5*mod(r,2.)+h21(vec2(r,3.))*.3; return h21(floor(p)); }
bool isSq(vec2 p){ return abs(p.x)<61.&&p.y<-100.&&p.y>-211.; }
vec2 cobUV(vec2 p){ vec2 c=p-vec2(0.,-155.); float r=length(c); if(isSq(p)&&r<46.){ float ring=floor(r/.62); float n=floor(6.283*max(ring,1.)*.62/.8); return vec2(atan(c.y,c.x)/6.2832*n,r/.62); } return p*vec2(1.25,1.6); }
`;
const groundMat = patch(new THREE.MeshStandardMaterial({ roughness: .95 }), {
  key: 'ground', fs: groundFS, color: `vec3 w=wPos(); vec2 p=w.xz; float D=length(vFV); float fade=1.-smoothstep(25.,75.,D);
  bool cobz=isSq(p)||p.y>22.||abs(p.y+44.)>11.&&abs(p.x)>11.; float n=fbm(p*.5), fine=vn(p*14.)*.5+vn(p*31.)*.5;
  vec3 col; float pm=smoothstep(.50,.60,fbm(p*vec2(.16,.09)+4.));
  if(cobz){ vec2 cu=cobUV(p); float k=mix(.72,cob(cu),fade); col=mix(vec3(.075,.065,.055),mix(vec3(.25,.225,.20),vec3(.42,.36,.30),mix(.5,cobId(cu),fade)),k)*(.75+.5*n); float r=length(p-vec2(0.,-155.)); if(isSq(p)) col*=1.-.35*(1.-smoothstep(.0,.35,abs(mod(r,9.2)-4.6)-.3)); gPud=pm*(1.-k*.45); }
  else { col=mix(vec3(.055,.056,.06),vec3(.10,.098,.095),n)*(.75+.5*mix(.5,fine,fade)); float cr=smoothstep(.485,.5,abs(vn(p*.45)-.5)+.47); 
    float rail=min(min(abs(p.x+1.7),abs(p.x+5.5)),1e3); if(abs(p.x)<11.) { float ln=(1.-smoothstep(.10,.16,abs(p.x-.35)))*step(.45,fract(p.y/7.)); 
      for(int i=0;i<4;i++){ float z=i==0?16.:i==1?-28.:i==2?-60.:-94.; if(abs(p.y-z)<2.6&&abs(p.x)<10.2) ln=max(ln,step(.5,fract(p.x/2.2))); }
      col=mix(col,vec3(.62,.60,.55)*(.7+.5*n),ln*(.55+.45*smoothstep(.3,.6,n+fine*.3))); col=mix(col,vec3(.42,.38,.34),1.-smoothstep(.07,.13,rail)); }
    gPud=pm; }
  col*=mix(1.,.55,smoothstep(.0,.8,pm+smoothstep(.4,.5,fbm(p*vec2(.16,.09)+4.))*.4)); diffuseColor.rgb=col;`,
  rough: 'roughnessFactor=mix(.9,.22,smoothstep(.2,.9,gPud));',
  normal: `{ vec3 w=wPos(); vec2 p=w.xz; float D=length(vFV); vec2 g=vec2(0.); float k=(1.-gPud)*(1.-smoothstep(14.,46.,D)); if(isSq(p)||p.y>22.||abs(p.x)>11.&&abs(p.y+44.)>11.){ float e=.03,h=cob(cobUV(p)); g=vec2(cob(cobUV(p+vec2(e,0.)))-h,cob(cobUV(p+vec2(0.,e)))-h)/e*.10*k; } else { float e=.02,h=vn(p*14.); g=vec2(vn((p+vec2(e,0.))*14.)-h,vn((p+vec2(0.,e))*14.)-h)/e*.018*k; } normal=normalize(mat3(viewMatrix)*normalize(vec3(-g.x,1.,-g.y))); }`,
  out: `{ vec3 w=wPos(); vec3 V=normalize(w-cameraPosition); float F=.03+.97*pow(1.-max(-V.y,0.),5.); float rp=smoothstep(.35,.95,gPud); vec2 wob=(vec2(vn(w.xz*3.+uTime*.7),vn(w.xz*3.+9.-uTime*.6))-.5)*.10; vec4 rc=uReflM*vec4(w+vec3(wob.x,0.,wob.y),1.); outgoingLight+=texture2D(uRefl,rc.xy/rc.w).rgb*F*rp*.9; }`,
});
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1500, 900).rotateX(-Math.PI / 2).translate(0, 0, -415), groundMat); g.receiveShadow = true; g.layers.set(1); scene.add(g);
  const slab = patch(new THREE.MeshStandardMaterial({ roughness: .9 }), { key: 'slab', color: `vec3 w=wPos(); vec2 p=w.xz/vec2(1.6,1.6); vec2 id=floor(p),f=abs(fract(p)-.5); float j=smoothstep(.455,.49,max(f.x,f.y)); float top=smoothstep(.30,.345,w.y); vec3 c=mix(vec3(.33,.31,.28),vec3(.47,.43,.38),h21(id))*(.75+.4*fbm(w.xz*1.7)); c*=1.-.55*j*(1.-smoothstep(20.,70.,length(vFV))); diffuseColor.rgb=mix(vec3(.36,.34,.32),c,top);` });
  const S = []; for (const s of [-1, 1]) { S.push(box(s * 15.2, .175, -5.5, 8.2, .35, 55.4), box(s * 15.2, .175, -77.5, 8.2, .35, 45), box(s * 80, .175, -36, 122, .35, 6), box(s * 80, .175, -52, 122, .35, 6), box(s * 75, .175, 25, 128, .35, 6)); }
  const m = new THREE.Mesh(merge(S), slab); m.castShadow = m.receiveShadow = true; scene.add(m);
}

/* --- latarnie, girlandy, chorągiewki, ławki, parasole --- */
seed(515);
const lampPos = []; for (const s of [-1, 1]) for (const z of [18, 2, -17, -57, -73, -92]) lampPos.push([s * 11.9, .3, z, s]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; lampPos.push([Math.cos(a) * 27, 0, -155 + Math.sin(a) * 27, 1]); }
{
  const iron = C('#1c211f'), l = []; const g = [new THREE.LatheGeometry([[.55, 0], [.5, .5], [.28, .8], [.2, 1.4], [.24, 1.6], [.13, 2], [.1, 8.2], [.2, 8.4], [.1, 8.6]].map(([a, b]) => new THREE.Vector2(a, b)), 10), box(0, 8.0, 0, 1.6, .1, .1), new THREE.CylinderGeometry(.62, .3, .25, 8).translate(0, 10.35, 0), new THREE.ConeGeometry(.6, .6, 8).translate(0, 10.75, 0), new THREE.CylinderGeometry(.24, .2, .2, 8).translate(0, 8.75, 0)];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; g.push(cyl(new V3(Math.cos(a) * .25, 8.8, Math.sin(a) * .25), new V3(Math.cos(a) * .5, 10.3, Math.sin(a) * .5), .035, .035, 4)); }
  const gl = lampPos.map(([x, y, z]) => [new V3(x, y, z), 0, 1, 1, 1, C('#ffffff')]); inst(merge(g), new THREE.MeshStandardMaterial({ color: iron, roughness: .45, metalness: .6 }), gl);
  inst(new THREE.CylinderGeometry(.42, .2, 1.4, 8).translate(0, 9.5, 0), new THREE.MeshStandardMaterial({ color: '#4a3a22', emissive: '#ffb865', emissiveIntensity: 2.2, roughness: .2 }), gl, false, false);
  // girlandy żarówek i chorągiewki między kamienicami
  const wires = [], bulbs = [], flags = [];
  for (const [z, h, f] of [[8, 17, 0], [-4, 20, 1], [-16, 18, 0], [-29, 22, 1], [-60, 19, 0], [-71, 22, 1], [-83, 18, 0], [-96, 20, 1]]) { const pt = (t) => new V3(lerp(-18.8, 18.8, t), h - Math.sin(t * Math.PI) * 3.4, z + Math.sin(t * 6) * .3); const c = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pt(i / 12))); wires.push(new THREE.TubeGeometry(c, 30, .035, 4)); for (let i = 1; i < 26; i++) { const p = pt(i / 26); f ? flags.push([p, 0, 1, 1, 1, C(['#e4483a', '#f2b632', '#f4ead2', '#3f8fa8', '#6aa84f'][i % 5])]) : bulbs.push([p.add(new V3(0, -.25, 0)), 0, 1, 1, 1, C('#ffffff')]); } }
  const wm = new THREE.Mesh(merge(wires), new THREE.MeshStandardMaterial({ color: '#16181a' })); wm.castShadow = true; scene.add(wm);
  inst(new THREE.SphereGeometry(.17, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffdca0', emissive: '#ffa640', emissiveIntensity: 6 }), bulbs, false, false);
  const fg = surf(5, 3, (u, v) => new V3((v - .5) * .95 * (1 - u), -u * 1.35, 0)); inst(fg, patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), { key: 'flag', vs: 'void deform(inout vec3 p,inout vec3 n){ vec3 o=instanceMatrix[3].xyz; vec2 w=wind(o.xz); float k=-p.y; p.z+=k*(w.x*1.1+sin(uTime*5.+o.x*1.7+k*3.)*.16); p.x+=k*sin(uTime*3.7+o.x)*.10; n=normalize(n+vec3(0.,.5*w.x,cos(uTime*5.+o.x*1.7+k*3.)*.3)); }', deform: 1, translucent: 1.6 }), flags, true, true);
  // ławki
  const wood = C('#8a5a30'), b = []; for (let i = 0; i < 4; i++) b.push(box(0, 1.5, -.5 + i * .33, 5, .12, .27, wood)); for (let i = 0; i < 3; i++) b.push(box(0, 2.1 + i * .42, -.75 - i * .1, 5, .3, .1, wood)); for (const s of [-2, 2]) b.push(box(s, .75, .4, .16, 1.5, .16, iron), box(s, 1.6, -.7, .16, 3.2, .16, iron));
  const bl = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; bl.push([new V3(Math.sin(a) * 23, 0, -155 + Math.cos(a) * 23), a + Math.PI, 1, 1, 1, C('#ffffff')]); } bl.push([new V3(-17.4, .35, -13), Math.PI / 2, 1, 1, 1, C('#ffffff')], [new V3(17.4, .35, -72), -Math.PI / 2, 1, 1, 1, C('#ffffff')]); inst(merge(b), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), bl);
  // ogródek kawiarni
  const um = [paint(new THREE.ConeGeometry(3.6, 1.3, 8, 1, true).translate(0, 7.6, 0), (v) => C('#f3ead6')), cyl(new V3(0, 0, 0), new V3(0, 8.2, 0), .1, .1, 6, C('#6b4a2c')), paint(new THREE.CylinderGeometry(1.5, 1.5, .12, 18).translate(0, 2.4, 0), C('#e9e2d4')), paint(new THREE.CylinderGeometry(.8, .8, .2, 10).translate(0, .1, 0), iron), paint(new THREE.CylinderGeometry(.16, .12, .3, 8).translate(.5, 2.6, .3), C('#ffffff')), paint(new THREE.CylinderGeometry(.16, .12, .3, 8).translate(-.6, 2.6, -.2), C('#ffffff'))];
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4, x = Math.cos(a) * 2.5, z = Math.sin(a) * 2.5; um.push(paint(new THREE.CylinderGeometry(.6, .6, .12, 10).translate(x, 1.6, z), wood), box(x + Math.cos(a) * .55, 2.4, z + Math.sin(a) * .55, .9, 1.5, .1, wood).translate(0, 0, 0), cyl(new V3(x, 0, z), new V3(x, 1.6, z), .08, .08, 5, iron)); }
  const ul = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) for (const s of [-1, 1]) ul.push([new V3(s * (50 - j * 8.6), 0, -170 + i * 8.6 - (s > 0 ? 0 : 6)), R(6), 1, 1, 1, C(pick(['#ffffff', '#ffd9b0', '#ffc9b8']))]); inst(merge(um), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), ul);
}

/* --- pojazdy --- */
const carGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-7, 1.1); s.lineTo(-7.1, 2.4); s.quadraticCurveTo(-7, 3, -6, 3.05); s.lineTo(-4.2, 3.2); s.quadraticCurveTo(-3, 4.9, -1.6, 5.05); s.quadraticCurveTo(1, 5.2, 2.2, 4.7); s.lineTo(4, 3.2); s.quadraticCurveTo(6.6, 2.95, 7, 2.3); s.lineTo(7.1, 1.2); s.lineTo(5.9, 1.0); s.absarc(4.4, 1.1, 1.35, 0, Math.PI, false); s.lineTo(-3, 1.0); s.absarc(-4.4, 1.1, 1.35, 0, Math.PI, false); s.lineTo(-7, 1.1);
  const o = { depth: 4.8, bevelEnabled: true, bevelSize: .28, bevelThickness: .45, bevelSegments: 3, curveSegments: 8 }; const body = new THREE.ExtrudeGeometry(s, o).translate(0, 0, -2.4); { const p = body.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 3.1) p.setZ(i, p.getZ(i) * (1 - (p.getY(i) - 3.1) * .11)); body.computeVertexNormals(); }
  const w = new THREE.Shape(); w.moveTo(-3.75, 3.3); w.quadraticCurveTo(-2.7, 4.65, -1.5, 4.75); w.lineTo(-.4, 4.8); w.lineTo(-.4, 3.3); w.lineTo(-3.75, 3.3); const w2 = new THREE.Shape(); w2.moveTo(-.1, 3.3); w2.lineTo(-.1, 4.8); w2.quadraticCurveTo(1.3, 4.8, 2.0, 4.5); w2.lineTo(3.45, 3.3); w2.lineTo(-.1, 3.3);
  const gl = [w, w2].map((q) => new THREE.ExtrudeGeometry(q, { depth: 5.75, bevelEnabled: false }).translate(0, 0, -2.875)); gl.forEach((g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - (p.getY(i) - 3.1) * .11)); g.computeVertexNormals(); });
  const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
  gl.push(quad([4.05, 3.45, 2.3], [4.05, 3.45, -2.3], [2.65, 4.85, -2.0], [2.65, 4.85, 2.0]), quad([-4.3, 3.5, -2.3], [-4.3, 3.5, 2.3], [-3.0, 5.0, 2.0], [-3.0, 5.0, -2.0]));
  const mi = []; for (const x of [-4.4, 4.4]) for (const z of [-2.35, 2.35]) mi.push(paint(new THREE.CylinderGeometry(1.12, 1.12, .8, 20).rotateX(Math.PI / 2).translate(x, 1.12, z), C('#0d0d0e')), paint(new THREE.CylinderGeometry(.68, .68, .86, 10).rotateX(Math.PI / 2).translate(x, 1.12, z), C('#9a9ea2')));
  mi.push(box(0, 1.0, 0, 13, .5, 4.8, C('#0c0c0d')), box(7.25, 1.5, 0, .3, .6, 4.6, C('#1a1a1c')), box(-7.25, 1.5, 0, .3, .6, 4.6, C('#1a1a1c')));
  const li = []; for (const z of [-2, 2]) li.push(paint(new THREE.SphereGeometry(.42, 10, 8).scale(.5, .8, 1.3).translate(7.18, 2.35, z), C('#fff3d6')), paint(new THREE.SphereGeometry(.42, 10, 8).scale(.4, .7, 1.3).translate(-7.25, 2.5, z), C('#ff1408')));
  return { body, glass: merge(gl), misc: merge(mi), light: merge(li) };
})();
seed(616);
const cars = [], PC = ['#b3231f', '#27557a', '#e8e4da', '#2c3b32', '#d6a12a', '#5b6670', '#7fa9a3', '#1c1d20'];
for (const s of [-1, 1]) for (let z = 10; z > -96; z -= 16.6) { if (z < -26 && z > -62) continue; if (R() < .16) continue; cars.push({ x: s * 9, z: z + R(-1, 1), r: s > 0 ? Math.PI / 2 : -Math.PI / 2, v: 0, c: C(pick(PC)) }); }
for (const [x, z, v] of [[4.2, 24, 11], [4.2, -30, 11], [4.2, -78, 11], [-3.6, -78, -10], [-3.6, 34, -10]]) cars.push({ x, z, r: v > 0 ? Math.PI / 2 : -Math.PI / 2, v, c: C(pick(PC)), z0: z });
const carMeshes = [[carGeo.body, new THREE.MeshPhysicalMaterial({ roughness: .38, metalness: .25, clearcoat: 1, clearcoatRoughness: .05 })], [carGeo.glass, new THREE.MeshStandardMaterial({ color: '#10161b', roughness: .06, metalness: .6, side: THREE.DoubleSide })], [carGeo.misc, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 })], [carGeo.light, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2 }), { key: 'cl', color: 'totalEmissiveRadiance+=diffuseColor.rgb*1.6;' })]].map(([g, m], k) => { const im = inst(g, m, cars.map((c) => [new V3(c.x, 0, c.z), c.r, .92, .92, .92, k ? C('#ffffff') : c.c]), k !== 3, true, true); im.frustumCulled = false; return im; });
const tram = new THREE.Group();
{ // tramwaj
  const rb = (w, h, d, r) => { const s = new THREE.Shape(); const a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, 1.571); s.absarc(-a, b, r, 1.571, 3.1416); s.absarc(-a, -b, r * .4, 3.1416, 4.712); s.absarc(a, -b, r * .4, 4.712, 6.283); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .25, bevelThickness: .5, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2); };
  const P = []; const y = C('#f2b51d'), rd = C('#b0201c'), dk = C('#101418');
  for (const k of [-1, 0, 1]) { const zc = k * 15.5; P.push(paint(rb(6.4, 9, 13.6, 1.1).translate(0, 5.6, zc), (v) => v.y < 4.2 ? rd : v.y > 9.2 ? C('#d9d3c4') : y), box(0, 1.1, zc, 5.6, 1.2, 11, C('#17181a'))); if (k < 1) P.push(box(0, 5.4, zc + 7.75, 5.6, 7.6, 1.8, C('#222326'))); P.push(box(0, 10.5, zc, 3.4, .7, 6, C('#8d8a82'))); }
  P.push(cyl(new V3(0, 10.8, 0), new V3(0, 12.8, 2), .08, .08, 5, dk), cyl(new V3(0, 12.8, 2), new V3(0, 14.6, 0), .08, .08, 5, dk), box(0, 14.6, 0, 3.4, .1, .3, dk));
  const bm = new THREE.Mesh(merge(P), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: .8, clearcoatRoughness: .08 })); const W = []; for (const k of [-1, 0, 1]) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) W.push(box(s * 3.44, 6.9, k * 15.5 + (i - 1.5) * 3.3, .08, 3.3, 2.8)); W.push(box(0, 6.7, 22.9, 5.2, 3.6, .1), box(0, 6.7, -22.9, 5.2, 3.6, .1));
  const wm = new THREE.Mesh(merge(W), new THREE.MeshStandardMaterial({ color: '#20272c', roughness: .06, metalness: .9, emissive: '#ffb35a', emissiveIntensity: .12 })); const lt = new THREE.Mesh(merge([-2, 2].map((x) => new THREE.SphereGeometry(.45, 12, 8).scale(1, 1, .4).translate(x, 3.0, 22.95))), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff0cf', emissiveIntensity: 5 }));
  tram.add(bm, wm, lt); bm.castShadow = bm.receiveShadow = true; tram.position.set(-3.6, 0, -60); scene.add(tram);
}
/* --- przechodnie --- */
seed(717);
const people = [];
{
  const sk = C('#c99676'), leg = (s) => merge([cyl(new V3(s * .28, 2.9, 0), new V3(s * .28, 1.5, .02), .26, .2, 7), cyl(new V3(s * .28, 1.5, .02), new V3(s * .26, .2, 0), .2, .13, 7), box(s * .27, .12, .14, .26, .2, .62)]);
  const arm = (s) => merge([cyl(new V3(s * .62, 4.75, 0), new V3(s * .74, 3.6, .02), .16, .13, 6), cyl(new V3(s * .74, 3.6, .02), new V3(s * .7, 2.75, .22), .13, .1, 6)]);
  const torso = outward(surf(8, 12, (u, v) => { const a = v * 6.283, r = [.50, .52, .46, .43, .47, .55, .58, .42, .12][Math.round(u * 8)]; return new V3(Math.cos(a) * r, 2.5 + u * 2.6, Math.sin(a) * r * .62); }));
  const coat = outward(surf(3, 12, (u, v) => { const a = v * 6.283, r = .52 + u * .12; return new V3(Math.cos(a) * r, 2.7 - u * .9, Math.sin(a) * r * .75); }));
  const head = new THREE.SphereGeometry(.36, 12, 10).scale(.86, 1.12, .95).translate(0, 5.55, .02), hair = new THREE.SphereGeometry(.4, 12, 8, 0, 6.3, 0, 1.75).scale(.92, 1.08, 1).rotateX(-.35).translate(0, 5.62, -.03);
  const tag = (g, id, c) => { g = clean(g); const n = g.attributes.position.count; g.setAttribute('pid', new THREE.BufferAttribute(new Float32Array(n).fill(id), 1)); return paint(g, c); };
  const W = C('#ffffff'), G = mergeGeometries([tag(leg(1), 1, C('#2a2c36')), tag(leg(-1), 2, C('#2a2c36')), tag(torso, 10, W), tag(coat, 10, W), tag(arm(1), 12, W), tag(arm(-1), 11, W), tag(head, 0, sk), tag(hair, 0, C('#3a2417'))]);
  const n = 46, L = []; for (let i = 0; i < n; i++) { const sq = i > 22; const p = sq ? { cx: R(-50, 50), cz: R(-203, -106), a: R(6.28) } : { x: (R() < .5 ? -1 : 1) * R(14.6, 17.4), z: R(-98, 20), a: R() < .5 ? 0 : Math.PI }; if (sq) { while (Math.hypot(p.cx, p.cz + 155) < 30) { p.cx = R(-52, 52); p.cz = R(-203, -106); } p.x = p.cx; p.z = p.cz; } p.v = R(2.2, 3.4); p.s = R(.9, 1.06); people.push(p); L.push([new V3(p.x, 0, p.z), p.a, p.s, p.s, p.s, C(pick(['#7a2b2b', '#2f4858', '#c9a227', '#6b705c', '#e6d5b8', '#3d405b', '#81b29a', '#b56576', '#22333b']))]); }
  const o = { key: 'ppl', vs: 'attribute float pid; void deform(inout vec3 p,inout vec3 n){ float ph=uTime*4.2+instanceMatrix[3].y*0.+float(gl_InstanceID)*1.7; float id=mod(pid,10.); float s=id==1.?1.:id==2.?-1.:0.; if(s!=0.){ bool arm=pid>10.; float py=arm?4.75:2.9; float a=sin(ph)*s*(arm?.45:.55); float kn=(!arm&&p.y<1.5)?max(0.,sin(ph*1.+s*1.2+1.2))*.5*s*s:0.; vec3 q=p-vec3(0.,py,0.); q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz; p=q+vec3(0.,py,0.); p.z-=kn*(1.5-min(position.y,1.5))*.5; } p.y+=abs(cos(ph))*.08; }', deform: 1, color: '' };
  const mt = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), o); var pplMesh = inst(G, mt, L, true, true, true); pplMesh.frustumCulled = false; pplMesh.customDepthMaterial = depthMat(o);
}

/* --- fontanna --- */
const FOUNT = new V3(0, 0, -155);
{
  const st = patch(new THREE.MeshStandardMaterial({ roughness: .62 }), { key: 'stone', color: 'vec3 w=wPos(); float n=fbm(w.xz*1.4+w.y*1.7), m=fbm(w.xy*5.+w.z); diffuseColor.rgb=mix(vec3(.42,.37,.31),vec3(.70,.63,.53),n*.7+m*.4); diffuseColor.rgb*=mix(.62,1.,smoothstep(.2,.65,vn(vec2(atan(w.x,w.z+155.)*14.,w.y*.6))+.2));', rough: 'roughnessFactor=.45;' });
  const la = (a, s = 72) => new THREE.LatheGeometry(a.map(([r, y]) => new THREE.Vector2(r, y)), s);
  const parts = [la([[14.6, 0], [14.6, .4], [14.1, .5], [14.1, 1.5], [14.5, 1.7], [14.5, 2.1], [14.2, 2.25], [12.7, 2.25], [12.5, 2.05], [12.5, .3]], 96), la([[12.6, .15], [0, .15]], 48), la([[2.6, .2], [2.4, 1.6], [1.3, 2.2], [1.0, 3.6], [1.5, 4.4], [.9, 5.2], [1.6, 5.9]]), la([[1.2, 5.7], [3.4, 6.1], [5.0, 6.9], [5.4, 7.5], [5.2, 7.7], [4.8, 7.35], [0, 6.7]], 96), la([[1, 6.6], [.6, 7.6], [.8, 8.8], [.45, 9.6], [.9, 10.2]]), la([[.7, 10.1], [1.8, 10.4], [2.6, 11], [2.7, 11.35], [2.4, 11.2], [0, 10.9]], 64), la([[.35, 10.9], [.3, 11.9], [.55, 12.2], [.2, 12.6], [0, 12.65]], 24)];
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; parts.push(new THREE.SphereGeometry(.42, 12, 8).translate(Math.cos(a) * 13.4, 2.45, Math.sin(a) * 13.4)); }
  const m = new THREE.Mesh(merge(parts), st); m.position.copy(FOUNT); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; scene.add(m);
  const w = new THREE.Mesh(new THREE.CircleGeometry(12.55, 64).rotateX(-Math.PI / 2), waterMat('#1f7a80', false)); w.position.set(0, 1.55, -155); w.layers.set(1); w.renderOrder = 6; scene.add(w);
  const w2 = new THREE.Mesh(new THREE.CircleGeometry(5.0, 40).rotateX(-Math.PI / 2), w.material); w2.position.set(0, 7.48, -155); w2.layers.set(1); w2.renderOrder = 6; scene.add(w2);
  const w3 = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32).rotateX(-Math.PI / 2), w.material); w3.position.set(0, 11.22, -155); w3.layers.set(1); w3.renderOrder = 6; scene.add(w3);
}
/* --- taras na dachu z donicami --- */
const TER = new V3(-27, TERR_H + .5, -91);
const hero2 = heroFlower(); hero2.scale.setScalar(.95);
{
  const g = [], tc = C('#b5603a'); const pot = (x, z, s) => g.push(paint(new THREE.LatheGeometry([[.01, 0], [.75, 0], [1.0, 1.4], [1.15, 1.45], [1.15, 1.8], [.95, 1.8], [.9, 1.5], [.01, 1.5]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 22).translate(x, TER.y, z), tc)); const L = { cone: [], lupin: [], daisy: [], butter: [], corn: [] };
  seed(33); const P = [[-27, -97, 1.25], [-24.2, -97.2, .9], [-30.2, -97.4, 1.0], [-33, -96.8, .85], [-22, -96, .75], [-36, -97.2, 1.1], [-21.4, -90, 1.0], [-21.5, -86, 1.15], [-21.6, -81.5, .9]];
  for (const [i, [x, z, s]] of P.entries()) { pot(x, z, s); if (!i) continue; const k = pick(Object.keys(L)); for (let j = 0; j < 26; j++) { const a = R(6.28), r = Math.sqrt(R()) * .85 * s; L[j % 3 ? k : 'daisy'].push([x + Math.cos(a) * r, z + Math.sin(a) * r, R(1.2, 2.1) * s, TER.y + 1.45 * s]); } }
  const pm = new THREE.Mesh(merge(g), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })); pm.castShadow = pm.receiveShadow = true; scene.add(pm); for (const k in L) if (L[k].length) scatter(FL[k], L[k]);
  hero2.position.set(-27, TER.y + 1.25 * 1.45 + 2.3, -97); scene.add(hero2);
}
const HERO2 = hero2.position.clone().add(new V3(0, .247, 0));

export { FOUNT, HERO2, _e, _m, _q, carMeshes, cars, cityMeshes, colliders, people, pplMesh, tram };
