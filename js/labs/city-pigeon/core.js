import * as THREE from '../../../vendor/three/three.module.js';

/** Łączy siatki o tych samych atrybutach w jedną (z indeksami albo bez). */
function mergeGeometries(list) {
  const g = new THREE.BufferGeometry(), idx = list.every((q) => q.index); let n = 0; const I = [];
  for (const q of list) { if (idx) for (const i of q.index.array) I.push(i + n); n += q.attributes.position.count; }
  for (const k of Object.keys(list[0].attributes)) { const s = list[0].attributes[k].itemSize, a = new Float32Array(n * s); let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  if (idx) g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); return g;
}

/* ============================================================
   1. RDZEŃ: matematyka, renderer, wspólne uniformy, światło i mgła
   ============================================================ */
const V3 = THREE.Vector3, C = (h) => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let _s = 1337;
const seed = (n) => { _s = n >>> 0; };
const R = (a = 1, b) => { // deterministyczny los: R() 0..1, R(b), R(a,b)
  _s = (_s + 0x6D2B79F5) | 0; let t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};
const pick = (a) => a[Math.floor(R() * a.length)];

const SUN = new V3(0.37, 0.45, -0.88).normalize();
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = true;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xffffff, 0.003);
const camera = new THREE.PerspectiveCamera(45, 1, 0.06, 1400);

const U = {
  uTime: { value: 0 }, uBee: { value: new V3() }, uCam: { value: new V3() }, uMap: { value: null },
  uGC: { value: new THREE.Vector2() }, uSM: { value: null }, uSMat: { value: new THREE.Matrix4() },
  uPelC: { value: new V3() }, uFocus: { value: 3 }, uAp: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uDep: { value: null },
  uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() },
  uRip: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) },
};

const f3 = (v) => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
`;
// Jedna funkcja nieba dla kopuły, mgły i odbić, żeby wszystko się zgadzało kolorem.
const SKY = /* glsl */`
const vec3 SUN=${f3(SUN)};
vec3 skyBase(vec3 d){
  float y=max(d.y,0.), g=max(dot(d,SUN),0.);
  vec3 c=mix(vec3(.80,.66,.52),vec3(.40,.56,.74),smoothstep(0.,.30,y));
  c=mix(c,vec3(.12,.27,.55),smoothstep(.16,.95,y));
  float low=exp(-y*1.6);
  c+=vec3(1.,.56,.24)*(pow(g,4.)*.32*low+pow(g,28.)*.55);
  return c;
}
vec3 fogMix(vec3 col, vec3 dir, float dist, float camY){
  float hy=max(camY+dir.y*dist*.5,0.);
  float a=1.-exp(-pow(dist*.0027,1.35)*exp(-hy*.009));
  vec3 fd=normalize(vec3(dir.x,max(dir.y,.02)*.6+.02,dir.z));
  return mix(col,skyBase(fd)*.94,a);
}
`;
const WORLD = /* glsl */`
uniform float uTime; uniform vec3 uBee,uCam; uniform sampler2D uMap;
${NOISE}
vec4 wmap(vec2 p){ return texture2D(uMap,(p+256.)/512.); }
vec2 wind(vec2 p){
  float g=vn(p*.05-uTime*vec2(.42,-.30)), k=vn(p*.33+uTime*vec2(-.9,.6));
  return vec2(.86,.5)*(g*g*1.15+.05+(k-.5)*.30);
}
mat2 r2(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
`;
const SUNVIS = /* glsl */`
uniform highp sampler2DShadow uSM; uniform mat4 uSMat;
float sunVis(vec3 p){ vec4 s=uSMat*vec4(p,1.); if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.;
  return texture(uSM,vec3(s.xy,s.z-.0012)); }
`;

/* --- własne chunki: 2 kaskady cieni, prześwitywanie liści, mgła w kolorze nieba --- */
const SC = THREE.ShaderChunk;
SC.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFV;\n#endif`;
SC.fog_vertex = `#ifdef USE_FOG\n vFV=mvPosition.xyz;\n#endif`;
SC.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFV; uniform float fogDensity;\n ${SKY}
 vec3 wPos(){ return cameraPosition+vFV*mat3(viewMatrix); }\n#endif`;
SC.fog_fragment = `#ifdef USE_FOG\n { float fd=length(vFV); gl_FragColor.rgb=fogMix(gl_FragColor.rgb,(vFV/fd)*mat3(viewMatrix),fd,cameraPosition.y); }\n#endif`;
{
  const src = SC.lights_fragment_begin, a = src.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = src.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  SC.lights_fragment_begin = src.slice(0, a) + /* glsl */`
  #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
    getDirectionalLightInfo( directionalLights[0], directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
    if ( receiveShadow ) {
      DirectionalLightShadow s0=directionalLightShadows[0], s1=directionalLightShadows[1];
      float sh=getShadow( directionalShadowMap[0], s0.shadowMapSize, 1., s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[0] );
      if(sh>0.) sh=min(sh,getShadow( directionalShadowMap[1], s1.shadowMapSize, 1., s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[1] ));
      directLight.color*=sh;
    }
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    #ifdef TRANSLUCENT
    { float back=pow(saturate(dot(-geometryViewDir,directLight.direction)),5.);
      float thru=saturate(-dot(geometryNormal,directLight.direction)*.6+.4);
      reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*(TRANSLUCENT)*(thru*.16+back*.42); }
    #endif
  #endif
  ` + src.slice(b);
}

const sun = new THREE.DirectionalLight(0xffc98a, 5.2);   // daleka kaskada + światło
const sunNear = new THREE.DirectionalLight(0xffffff, 0.0001); // tylko bliska mapa cieni
for (const [l, half, size, depth] of [[sun, 125, 4096, 520], [sunNear, 4.2, 2048, 60]]) {
  l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.autoUpdate = false;
  Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: depth });
  l.shadow.camera.updateProjectionMatrix(); l.userData = { half, depth };
  l.layers.enable(2); scene.add(l, l.target);
}
sun.shadow.bias = -0.0011; sun.shadow.normalBias = 0.34; sun.shadow.radius = 1.4;
sunNear.shadow.bias = -0.0005; sunNear.shadow.normalBias = 0.006; sunNear.shadow.radius = 1.6;
const _lx = new V3().crossVectors(new V3(0, 1, 0), SUN).normalize(), _ly = new V3().crossVectors(SUN, _lx);
function aimShadow(l, c, snap = 1) { // zatrzask do teksela: cienie nie "pływają"
  const { half, depth } = l.userData, tx = 2 * half / l.shadow.mapSize.x * snap;
  const x = Math.round(c.dot(_lx) / tx) * tx, y = Math.round(c.dot(_ly) / tx) * tx, z = c.dot(SUN);
  l.target.position.set(0, 0, 0).addScaledVector(_lx, x).addScaledVector(_ly, y).addScaledVector(SUN, z);
  l.position.copy(l.target.position).addScaledVector(SUN, depth * .5);
  l.target.updateMatrixWorld(); l.updateMatrixWorld(); l.shadow.needsUpdate = true;
}

/* --- łatanie standardowych materiałów --- */
function patch(mat, o) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WORLD}\n${o.vs || ''}`);
    if (o.deform) {
      if (s.vertexShader.includes('#include <beginnormal_vertex>') && !mat.isMeshDepthMaterial) {
        s.vertexShader = s.vertexShader
          .replace('#include <beginnormal_vertex>', `vec3 dP=position; vec3 objectNormal=normal; deform(dP,objectNormal);`)
          .replace('#include <begin_vertex>', `vec3 transformed=dP;`);
      } else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; {vec3 dn=vec3(0.,1.,0.); deform(transformed,dn);}`);
    }
    if (mat.isMeshDepthMaterial) return;
    let f = s.fragmentShader;
    f = f.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nuniform float uTime; uniform vec3 uBee; uniform sampler2D uMap;\n${NOISE}\n${o.fs || ''}`);
    if (o.color) f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${o.color}`);
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough}`);
    if (o.noFlip) f = f.replace('#include <normal_fragment_begin>', SC.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    if (o.normal) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal}`);
    if (o.out) f = f.replace('#include <opaque_fragment>', `${o.out}\n#include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => o.key;
  if (o.translucent) mat.defines = { ...mat.defines, TRANSLUCENT: o.translucent.toFixed(2) };
  return mat;
}
const depthMat = (o) => patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { ...o, key: o.key + '_d' });
function instGeo(base, attrs, count) {
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index;
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k], attrs[k].length / count));
  g.instanceCount = count; return g;
}
// rzuca cień tylko w wybranej kaskadzie
function shadowOnly(mesh, near) {
  mesh.onBeforeShadow = (r, o, c, sc) => { mesh.userData.n = mesh.geometry.instanceCount; if ((sc === sunNear.shadow.camera) !== near) mesh.geometry.instanceCount = 0; };
  mesh.onAfterShadow = () => { mesh.geometry.instanceCount = mesh.userData.n; };
}
function paint(g, fn) { // kolory wierzchołków
  const p = g.attributes.position, a = new Float32Array(p.count * 3), v = new V3(), n = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (g.attributes.normal) n.fromBufferAttribute(g.attributes.normal, i); const c = typeof fn === 'function' ? fn(v, n) : fn; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const clean = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; };
const merge = (l) => mergeGeometries(l.map(clean));
const box = (x, y, z, sx, sy, sz, c) => { const g = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z); return c ? paint(g, c) : g; };
function cyl(a, b, r0, r1, seg = 8, c) { // walec między punktami
  const d = new V3().subVectors(b, a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1).translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); return c ? paint(g, c) : g;
}
function surf(n, m, fn) { // powierzchnia parametryczna fn(u,v)->V3
  const P = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = fn(i / n, j / m); P.push(p.x, p.y, p.z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function outward(g) { // zamknięta bryła: normalne muszą patrzeć na zewnątrz
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(new V3()), p = g.attributes.position, n = g.attributes.normal, a = new V3(), b = new V3(); let s = 0; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).sub(c); a.z *= .1; s += a.dot(b.fromBufferAttribute(n, i)); }
  if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); } return g;
}

/* --- teren --- */
const pondD = (x, z) => { const dx = (x - 4) / 34, dz = (z - 92) / 27, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) * (1 + .1 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5)); };
function height(x, z) {
  const t = sst(34, 62, z);
  let h = t * (2 + 1.2 * Math.sin(x * .045 + .7) * Math.cos(z * .04) + .5 * Math.sin(x * .12 + z * .08) + .22 * Math.sin(x * .31 - z * .27));
  h += t * (sst(80, 240, Math.abs(x)) * 20 + sst(205, 290, z) * 16);
  return lerp(-2.8, h, sst(.72, 1.3, pondD(x, z)));
}
{
  const N = 512, d = new Uint16Array(N * N * 4), H = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i + .5 - 256, z = j + .5 - 256, h = height(x, z), k = (j * N + i) * 4;
    d[k] = H(h); d[k + 1] = H(sst(35, 42, z) * sst(.05, .5, h)); d[k + 2] = H(.5 + .5 * Math.sin(x * .07 + 2) * Math.cos(z * .09)); d[k + 3] = H(1);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uMap.value = t;
}

/* --- niebo: chmury wypalone raz do tekstury, potem powoli płyną --- */
const cloudRT = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false });
cloudRT.texture.wrapS = cloudRT.texture.wrapT = THREE.MirroredRepeatWrapping;
const fsTri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const fsCam = new THREE.Camera(), fsMesh = new THREE.Mesh(fsTri), fsScene = new THREE.Scene(); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
function fsPass(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
const fsMat = (uniforms, frag, extra = {}) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv;\n' + frag, ...extra });
function bakeClouds() {
  fsPass(fsMat({}, `${NOISE}
  float den(vec2 p){ vec2 q=vec2(fbm(p*1.3),fbm(p*1.3+9.)); float n=fbm(p*2.+q*1.1)*.65+fbm(p*7.+q*2.)*.25+fbm(p*19.)*.10; return smoothstep(.47,.74,n); }
  void main(){ vec2 p=(vUv-.5)*vec2(12.,6.); float d=den(p), l=0.; for(int i=1;i<=6;i++) l+=den(p+vec2(.36,-.87)*float(i)*.055); gl_FragColor=vec4(d,exp(-l*.42),0.,1.); }`), cloudRT);
}
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uCl: { value: cloudRT.texture }, uDisc: { value: 1 } },
  vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
  fragmentShader: `${SKY} uniform sampler2D uCl; uniform float uTime,uDisc; varying vec3 vD;
  void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float g=max(dot(d,SUN),0.);
   if(d.y>.015){ vec2 p=d.xz/(d.y+.16)*.115+vec2(.31,.62)+uTime*vec2(.0011,.0006); vec2 k=texture2D(uCl,p).xy;
     vec3 lit=mix(vec3(.46,.45,.54),vec3(1.5,1.28,1.05),k.y)+vec3(1.3,.75,.35)*pow(g,7.)*(1.-k.x*.6)*k.y;
     c=mix(c,lit,k.x*smoothstep(.015,.2,d.y)*.92); c+=uDisc*vec3(1.,.8,.52)*(smoothstep(.9994,.99975,g)*60.)*(1.-k.x*.9); }
   c+=uDisc*vec3(1.,.66,.32)*pow(g,240.)*2.2; gl_FragColor=vec4(c,1.); }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skyMat); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky);
function bakeEnv() {
  const s = new THREE.Scene(), m = sky.clone(); m.material = skyMat.clone(); m.material.uniforms.uCl.value = cloudRT.texture; m.material.uniforms.uDisc.value = 0; m.scale.setScalar(5); 
  m.material.vertexShader = 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const gr = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40).rotateX(-Math.PI / 2).translate(0, -.35, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.20, .17, .115) }));
  s.add(m, gr); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .02, .1, 20).texture; scene.environmentIntensity = .85;
}

export { C, NOISE, R, mergeGeometries, SKY, SUN, SUNVIS, U, V3, WORLD, aimShadow, bakeClouds, bakeEnv, box, camera, canvas, clamp, clean, cyl, depthMat, fsMat, fsPass, height, instGeo, lerp, merge, outward, paint, patch, pick, renderer, scene, seed, sst, sun, sunNear, surf };
