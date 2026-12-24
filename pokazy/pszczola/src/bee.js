import * as THREE from 'three';
import { C, R, V3, clamp, cyl, lerp, merge, outward, paint, patch, scene, seed, sst, surf } from './core.js';

/* ============================================================
   4. PSZCZOŁA: ciało, futro z ~11 tys. włosków, skrzydła, nogi
   ============================================================ */
const bee = new THREE.Group(), beeB = new THREE.Group(); bee.add(beeB); scene.add(bee); beeB.scale.setScalar(.112);
const wings = [], legs = [], ants = []; let abdomen;
{
  seed(2024);
  const dark = C('#140c07'), amber = C('#d9820f'), amberL = C('#ffb53a');
  const chitin = patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .6, clearcoatRoughness: .25 }), { key: 'chit', color: 'float n_=vn(vFV.xy*400.); diffuseColor.rgb*=.85+.3*n_;' });
  const add = (g, mat = chitin, par = beeB) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const ell = (rx, ry, rz, c, s = 28) => paint(new THREE.SphereGeometry(1, s, s * .7 | 0).scale(rx, ry, rz), c);
  add(ell(.54, .52, .62, C('#2a1a0c')));
  const head = new THREE.Group(); head.position.set(0, -.1, .84); beeB.add(head); add(ell(.43, .44, .29, C('#1a110a')), chitin, head);
  // oczy złożone: heksagonalne fasetki w normalnych
  const eyeM = patch(new THREE.MeshPhysicalMaterial({ color: '#160b08', roughness: .16, clearcoat: 1, clearcoatRoughness: .04, iridescence: .7, iridescenceIOR: 1.6 }), {
    key: 'eye', vs: 'varying vec3 vL; void deform(inout vec3 p,inout vec3 n){ vL=p; }', deform: 1, fs: 'varying vec3 vL; vec2 hx(vec2 p){ vec2 r=vec2(1.,1.732); vec2 a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5; return dot(a,a)<dot(b,b)?a:b; }',
    normal: '{ vec2 q=hx(vL.yz*62.); normal=normalize(normal+mat3(viewMatrix)*vec3(0.,q.x,q.y)*.55); }', color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.06,.02),smoothstep(-.1,.3,vL.y));',
  });
  for (const s of [-1, 1]) { const e = add(ell(.17, .31, .22, C('#fff')), eyeM, head); e.position.set(s * .32, .04, .06); e.rotation.set(.1, 0, s * -.16); }
  for (let i = 0; i < 3; i++) add(ell(.035, .035, .03, C('#3a1c08'), 10), eyeM, head).position.set((i - 1) * .1, .37 + (i === 1 ? .04 : 0), .12);
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .11, .08, .27); head.add(g); add(cyl(new V3(), new V3(s * .16, .22, .22), .022, .02, 7, dark), chitin, g); const L = []; let p = new V3(s * .16, .22, .22); for (let i = 0; i < 9; i++) { const q = p.clone().add(new V3(s * .055, -.012 * i, .062)); L.push(cyl(p, q, .026, .023, 7, C('#23150b'))); p = q; } add(merge(L), chitin, g); ants.push(g); }
  add(merge([cyl(new V3(0, -.36, .1), new V3(0, -.66, .02), .05, .025, 7, C('#3b1c0a')), cyl(new V3(-.09, -.34, .12), new V3(-.05, -.5, .1), .04, .02, 6, C('#5a2f10')), cyl(new V3(.09, -.34, .12), new V3(.05, -.5, .1), .04, .02, 6, C('#5a2f10'))]), chitin, head);
  // odwłok: 6 zachodzących na siebie segmentów
  const abR = (s) => { const b = .60 * Math.pow(Math.sin(Math.PI * Math.min(.13 + s * .80, 1)), .62) * (1 - .38 * s * s); return b * (1 + .035 * ((s * 6) % 1)) + .002; };
  const abP = (s, a) => { const r = abR(s); return new V3(Math.cos(a) * r, -s * s * .42 - .02 + Math.sin(a) * r * .93, -s * 1.75); };
  const stripe = (s) => { const f = (s * 6) % 1; return s > .86 ? 0 : sst(.10, .22, f) * (1 - sst(.50, .66, f)); };
  abdomen = new THREE.Group(); abdomen.position.set(0, -.03, -.52); beeB.add(abdomen);
  const ag = outward(surf(84, 32, (u, v) => abP(u, -v * Math.PI * 2))); paint(ag, (v) => { const s = clamp(-v.z / 1.75), k = stripe(s); return dark.clone().lerp(amber.clone().lerp(amberL, clamp(v.y + .6)), k * (s < .5 ? 1 : .85)); }); add(ag, chitin, abdomen);
  add(cyl(new V3(0, -.40, -1.72), new V3(0, -.47, -1.95), .035, .004, 7, dark), chitin, abdomen);
  // futro
  const hair = surf(4, 1, (u, v) => new V3((v - .5) * (1 - u * .92), u, u * u * .32));
  const furM = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .5 }), { key: 'fur', translucent: 2.0, noFlip: 1, fs: 'varying float vT;', vs: 'varying float vT; void deform(inout vec3 p,inout vec3 n){ vT=p.y; n=normalize(vec3(p.x*.9,.55,.35)); p.x+=sin(uTime*23.+float(gl_InstanceID))*.02*p.y; }', deform: 1, color: 'diffuseColor.rgb*=.46+.86*vT;' });
  const F = [], Q = new THREE.Quaternion(), X = new V3(), Z = new V3(), M = new THREE.Matrix4();
  const strand = (arr, p, n, len, w, c, back = .55) => { const d = n.clone().add(new V3(R(-.28, .28), R(-.28, .28), R(-.28, .28) - back)).normalize(); X.crossVectors(d, n.clone().add(new V3(R(-.4, .4), .01, R(-.4, .4)))).normalize(); Z.crossVectors(X, d); M.makeBasis(X.clone().multiplyScalar(w), d.clone().multiplyScalar(len), Z.clone().multiplyScalar(len)); M.setPosition(p); arr.push([M.clone(), c]); };
  const mesh = (arr, par) => { const m = new THREE.InstancedMesh(hair, furM, arr.length); arr.forEach(([mm, c], i) => { m.setMatrixAt(i, mm); m.setColorAt(i, c); }); m.receiveShadow = true; m.frustumCulled = false; par.add(m); };
  const onE = (rx, ry, rz) => { const z = R(-1, 1), a = R(6.283), r = Math.sqrt(1 - z * z), u = new V3(r * Math.cos(a), r * Math.sin(a), z); return [new V3(u.x * rx, u.y * ry, u.z * rz), new V3(u.x / rx, u.y / ry, u.z / rz).normalize()]; };
  const T = []; for (let i = 0; i < 6200; i++) { const [p, n] = onE(.53, .51, .61); const top = clamp(n.y * .5 + .5); strand(T, p, n, R(.17, .33) * (.7 + .4 * top), R(.009, .016), C('#8a4a12').lerp(C(R() < .25 ? '#ffe2a0' : '#f0a235'), R() * .7 + .3 * top), .35); } mesh(T, beeB);
  const H = []; for (let i = 0; i < 1700; i++) { const [p, n] = onE(.42, .43, .28); if (Math.abs(p.x) > .27 && n.y < .7 && Math.abs(n.y) < .75) continue; if (n.z > .75 && p.y < .1 && R() < .6) continue; strand(H, p, n, R(.07, .19), R(.007, .012), C('#a8702c').lerp(C('#ffe0a6'), R()), .1); } mesh(H, head);
  const A = []; for (let i = 0; i < 4300; i++) { const s = Math.pow(R(), 1.1) * .97, a = R(6.283), k = stripe(s); if (k < .3 && s > .1 && R() < .55) continue; const p = abP(s, a), n = new V3(Math.cos(a), Math.sin(a), 0); strand(A, p, n, (s < .14 ? R(.12, .24) : R(.06, .13)), R(.006, .011), k > .3 || s < .14 ? C('#d08a2a').lerp(C('#ffe0a0'), R()) : C('#2a180c').lerp(C('#6a4420'), R()), 1.5); } mesh(A, abdomen);
  // skrzydła z żyłkowaniem
  const wingTex = (hind) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); const path = () => { x.beginPath(); x.moveTo(8, 118); hind ? (x.bezierCurveTo(150, 40, 420, 30, 500, 110), x.bezierCurveTo(505, 190, 330, 236, 170, 200), x.bezierCurveTo(90, 180, 40, 150, 8, 118)) : (x.bezierCurveTo(140, 60, 390, 8, 494, 70), x.bezierCurveTo(520, 120, 470, 200, 350, 226), x.bezierCurveTo(230, 244, 110, 180, 8, 118)); x.closePath(); }; path(); x.save(); x.clip(); x.fillStyle = 'rgba(240,222,185,.34)'; x.fillRect(0, 0, 512, 256); x.strokeStyle = 'rgba(70,38,14,.92)'; const vein = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.stroke(); };
    if (hind) { vein(5, 8, 118, 200, 60, 380, 76); vein(3.5, 8, 118, 200, 110, 430, 130); vein(3, 60, 122, 200, 160, 330, 200); vein(2.5, 230, 106, 240, 130, 225, 160); } else { vein(8, 8, 116, 200, 44, 360, 32, 430, 30, 480, 60); vein(5, 8, 118, 180, 88, 300, 72, 380, 58, 420, 40); vein(4, 20, 120, 170, 130, 290, 128, 380, 130, 470, 120); vein(4, 40, 128, 150, 180, 300, 212); vein(3, 190, 86, 196, 110, 180, 132); vein(3, 262, 78, 250, 104, 270, 129); vein(3, 330, 66, 320, 100, 345, 129); vein(3, 230, 130, 240, 160, 215, 186); vein(3, 330, 130, 350, 170, 320, 208); vein(2.5, 400, 46, 410, 90, 400, 127); } x.restore(); path(); x.lineWidth = 4; x.strokeStyle = 'rgba(80,46,18,.75)'; x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const mk = (hind, s) => { const L = hind ? 1.3 : 1.95, W = hind ? .62 : .86; const g = surf(14, 6, (u, v) => { const x = u * L; return new V3(s * x, Math.sin(u * 3) * .05 + Math.sin(v * 9) * .012, (.46 - v) * W); }); const uv = []; for (let i = 0; i <= 14; i++) for (let j = 0; j <= 6; j++) uv.push(i / 14, 1 - j / 6); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  const wm = [0, 1].map((h) => patch(new THREE.MeshPhysicalMaterial({ map: wingTex(h), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .22, iridescence: 1, iridescenceIOR: 1.45, iridescenceThicknessRange: [180, 420], specularIntensity: 1 }), { key: 'wing', translucent: 1.3, fs: 'uniform sampler2D uDep; uniform vec2 uRes;', color: 'if(texture2D(uDep,gl_FragCoord.xy/uRes).r<gl_FragCoord.z-1e-6) discard;' }));
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const p = new THREE.Group(); p.position.set(s * .26, .36, .12); beeB.add(p); const parts = [0, 1].map((h) => { const m = new THREE.Mesh(mk(h, s), wm[h].clone()); m.material.onBeforeCompile = wm[h].onBeforeCompile; m.material.customProgramCacheKey = wm[h].customProgramCacheKey; m.position.set(h ? 0 : 0, h ? -.02 : 0, h ? -.42 : 0); m.renderOrder = 8; m.layers.set(2); p.add(m); return m; }); wings.push({ p, s, k, parts }); }
  // nogi: biodro -> udo -> goleń -> stopa
  const lc = C('#1d1108'), l2 = C('#4a2a10');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const hip = new THREE.Group(); hip.position.set(s * .26, -.36, .34 - i * .32); beeB.add(hip); const k = 1 + i * .16, fe = .42 * k, ti = .46 * k, ta = .36 * k;
    add(cyl(new V3(), new V3(0, -fe, 0), .055, .045, 8, lc), chitin, hip); const kn = new THREE.Group(); kn.position.y = -fe; hip.add(kn); add(cyl(new V3(), new V3(0, -ti, 0), .042, i === 2 ? .07 : .034, 8, l2), chitin, kn); const an = new THREE.Group(); an.position.y = -ti; kn.add(an);
    const seg = []; let y = 0; for (let j = 0; j < 4; j++) { const q = ta / 4; seg.push(cyl(new V3(0, -y, 0), new V3(0, -y - q * .92, 0), .03 - j * .004, .024 - j * .003, 6, l2)); y += q; } seg.push(cyl(new V3(0, -y, 0), new V3(.03, -y - .05, .04), .012, .003, 4, lc), cyl(new V3(0, -y, 0), new V3(-.03, -y - .05, .04), .012, .003, 4, lc)); add(merge(seg), chitin, an);
    const f = []; for (let j = 0; j < 120; j++) { const a = R(6.28), n = new V3(Math.cos(a), 0, Math.sin(a)); strand(f, new V3(n.x * .045, -R(ti), n.z * .045), n, R(.05, .12), .007, C('#7a4a18').lerp(C('#e0a850'), R()), 0); } mesh(f, kn);
    if (i === 2) { const b = new THREE.IcosahedronGeometry(.15, 3), p = b.attributes.position; for (let j = 0; j < p.count; j++) { const v = new V3().fromBufferAttribute(p, j), z = 1 + .16 * Math.sin(v.x * 47 + v.y * 31) * Math.sin(v.z * 41); p.setXYZ(j, v.x * z * .8, v.y * z * 1.35, v.z * z); } b.computeVertexNormals(); add(paint(b, C('#ff9f0a')), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), kn).position.set(s * .06, -ti * .55, 0); }
    legs.push({ hip, kn, an, s, i });
  }
  // drobinki pyłku na futrze
  const pg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.02, 1), new THREE.MeshStandardMaterial({ color: '#ffc31e', roughness: .8, emissive: '#5a3200' }), 170); for (let i = 0; i < 170; i++) { const [p, n] = i < 120 ? onE(.62, .60, .7) : onE(.42, .5, .3); if (i >= 120) p.add(new V3(0, -.1, .84)); pg.setMatrixAt(i, M.makeScale(1, 1, 1).setPosition(p)); } beeB.add(pg);
}
/* stan: land 0..1 (siedzi), flap = ile razy na sek. sceny, blur = ile cyklu mieści się w migawce */
let wingPh = 0;
function poseBee(t, dt, land, blur) {
  wingPh = (wingPh + dt * lerp(130, 0, land) + (land < .5 ? 2.399 * blur : 0)) % 6283.2; const n = land > .5 ? 1 : Math.max(1, Math.round(lerp(1, 7, blur)));
  for (const w of wings) {
    const on = w.k < n; w.p.visible = on; if (!on) continue; const ph = wingPh + (w.k + .5) / n * Math.PI * 2 * blur, st = Math.sin(ph), tw = Math.cos(ph);
    const fold = land + Math.sin(t * 9) * .015 * land; w.p.rotation.set(lerp(tw * .55, .10, land), w.s * lerp(-.10 + st * .1, 1.08, fold), w.s * lerp(.22 + st * .98, .10, land), 'YXZ'); // zamach ±56°
    for (const m of w.parts) m.material.opacity = n === 1 ? 1 : 3.8 / n;
    w.parts[1].position.z = lerp(-.42, -.25, land);
  }
  for (const l of legs) {
    const sw = Math.sin(t * 6 + l.i * 1.7 + l.s) * .05, i = l.i; const clean_ = land * (i === 0 ? Math.max(0, Math.sin(t * .9)) : 0), rub = Math.sin(t * 13 + l.s) * .22 * clean_;
    const fA = [-.75, .15, .75][i], lA = [-.75, .05, .72][i]; // przód/tył
    l.hip.rotation.set(lerp(fA + sw, lA - clean_ * .8 + rub, land), 0, l.s * lerp(.35, 1.05 - clean_ * .5, land)); l.kn.rotation.set(lerp([1.15, .9, .75][i] + sw, [.25, .1, -.2][i] + clean_ * .9, land), 0, l.s * lerp(-.25, -1.15, land)); l.an.rotation.set(lerp(.5, .1, land), 0, l.s * lerp(-.1, .35, land));
  }
  ants.forEach((a, i) => a.rotation.set(Math.sin(t * 3.1 + i * 2) * .16 + .1, Math.sin(t * 2.3 + i) * .12, 0)); abdomen.rotation.x = lerp(.16, -.02, land) + Math.sin(t * (land > .5 ? 7 : 3)) * .025;
}

export { bee, poseBee };
