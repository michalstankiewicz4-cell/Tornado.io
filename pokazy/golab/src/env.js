import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, NOISE, R, SKY, SUNVIS, U, V3, cyl, depthMat, height, instGeo, patch, scene, seed } from './core.js';

/* ============================================================
   2. DRZEWA I WODA
   ============================================================ */
/* --- drzewa: gałęzie rekurencyjne + karty z liśćmi --- */
function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); seed(9);
  for (let i = 0; i < 40; i++) { const a = R(6.28), r = Math.sqrt(R()) * 92, L = R(26, 40), w = L * .36; x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(a + R(-1, 1)); const g = x.createLinearGradient(-L / 2, -w, L / 2, w), b = R(150, 255) | 0; g.addColorStop(0, `rgb(${b * .8 | 0},${b * .86 | 0},${b * .7 | 0})`); g.addColorStop(1, `rgb(${b},${b},${b * .85 | 0})`); x.fillStyle = g; x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, -w, L / 2, 0); x.quadraticCurveTo(0, w, -L / 2, 0); x.fill(); x.strokeStyle = 'rgba(90,110,60,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L / 2, 0); x.stroke(); x.restore(); }
  const d = x.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = d.data[i + 1] = 190; d.data[i + 2] = 150; } x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const trunkG = [], cards = [], treeSpots = [];
function tree(x, z, H, spread, y0 = height(x, z), dens = 1, hue = 0) {
  treeSpots.push([x, y0 + H * .7, z, spread]);
  const grow = (p, d, len, r, lv) => {
    const e = p.clone().addScaledVector(d, len), mid = p.clone().lerp(e, .5).add(new V3(R(-.06, .06) * len, 0, R(-.06, .06) * len));
    trunkG.push(cyl(p, mid, r, r * .84, lv ? 5 : 9), cyl(mid, e, r * .84, r * .66, lv ? 5 : 9));
    if (lv >= 2) { const n = Math.round(13 * dens); for (let i = 0; i < n; i++) { const o = new V3(R(-1, 1), R(-.7, .8), R(-1, 1)).multiplyScalar(H * .115), q = e.clone().lerp(p, R(.45)).add(o); cards.push([q, H * R(.085, .13), hue]); } return; }
    const n = lv ? 3 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.5, .5), up = R(.35, .8); const nd = new V3(Math.cos(a) * spread, up, Math.sin(a) * spread).addScaledVector(d, .5).normalize(); grow(p.clone().lerp(e, R(.72, 1)), nd, len * R(.58, .8), r * .55, lv + 1); }
    if (!lv) grow(e, new V3(R(-.1, .1), 1, R(-.1, .1)).normalize(), len * .7, r * .62, 1);
  };
  const c0 = cards.length; grow(new V3(x, y0 - .3, z), new V3(R(-.05, .05), 1, R(-.05, .05)).normalize(), H * .36, H * .026, 0);
  const cen = new V3(x, y0 + H * .62, z); for (let i = c0; i < cards.length; i++) cards[i][3] = cards[i][0].clone().sub(cen).normalize();
}
seed(303);
for (const s of [-1, 1]) for (const z of [12, -8, -26, -62, -84]) tree(s * 13.2, z, 11.5, .7, .3, .8, .9);
for (const [x, z] of [[-40, -122], [40, -122], [-40, -188], [40, -188], [-46, -155], [46, -155]]) tree(x, z, 14, .85, .1, 1, .7);
{
  const g = mergeGeometries(trunkG.map((q) => { q.deleteAttribute('uv'); return q; }));
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .95 }), { key: 'bark', color: `vec3 w=wPos(); float b=fbm(vec2(atan(w.x,w.z)*40.+w.x*3.,w.y*.8))*.7+.3*vn(w.xy*7.); diffuseColor.rgb=mix(vec3(.075,.05,.035),vec3(.30,.23,.165),b);` })); m.castShadow = m.receiveShadow = true; scene.add(m);
  const n = cards.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); cards.forEach(([p, s, h, nn], i) => { A.set([p.x, p.y, p.z, s], i * 4); B.set([nn.x, nn.y, nn.z, h * .5 + R(.5)], i * 4); });
  const o = { key: 'leaf', vs: `attribute vec4 iA; attribute vec4 iB; varying vec3 vTint;
  void deform(inout vec3 P, inout vec3 N){ float a=fract(iB.w*91.3)*6.283, b=fract(iB.w*37.7)*6.283; vec2 w=wind(iA.xz*.6); a+=w.x*.35; vec2 q=r2(b)*P.xy;
    vec3 t=vec3(cos(a),0.,sin(a)), u=normalize(vec3(-sin(a)*.6*sin(b*3.),1.,cos(a)*.6*sin(b*3.)));
    P=iA.xyz+(t*q.x+u*q.y)*iA.w*2.1; P.xz+=w*(.55+.3*sin(uTime*2.3+iB.w*40.)); P.y+=sin(uTime*3.1+iB.w*60.)*.05; N=normalize(iB.xyz+vec3(0.,.3,0.));
    float k=.55+.45*smoothstep(-.6,.7,iB.y); vTint=mix(vec3(.16,.27,.05),mix(vec3(.38,.42,.08),vec3(.55,.38,.07),smoothstep(.7,1.,iB.w)),fract(iB.w*7.7))*k; }`, deform: 1, noFlip: 1, fs: 'varying vec3 vTint;', color: 'diffuseColor.rgb*=vTint;', translucent: 1.25 };
  const mt = patch(new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: .42, side: THREE.DoubleSide, roughness: .6 }), o);
  const lm = new THREE.Mesh(instGeo(new THREE.PlaneGeometry(1, 1), { iA: A, iB: B }, n), mt); lm.customDepthMaterial = depthMat(o); lm.castShadow = lm.receiveShadow = true; lm.frustumCulled = false; scene.add(lm);
}

/* --- woda: staw i misa fontanny --- */
const waterMat = (deep, pond) => new THREE.ShaderMaterial({
  transparent: true, uniforms: { ...U, uDeep: { value: C(deep) } }, extensions: {},
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform float uTime; uniform vec3 uBee,uDeep; uniform vec4 uRip[12]; uniform sampler2D uRefl,uMap; uniform mat4 uReflM; varying vec3 vW; ${NOISE} ${SKY} ${SUNVIS}
  float wv(vec2 p){ float t=uTime; return vn(p*.55+t*vec2(.25,.18))*.5+vn(p*1.3-t*vec2(.33,-.2))*.28+vn(p*3.1+t*vec2(-.4,.5))*.12+vn(p*7.+t*.8)*.05; }
  void main(){ vec2 p=vW.xz; vec3 V=vW-cameraPosition; float D=length(V); V/=D; float lod=1./(1.+D*.02);
    float e=.05+D*.002, h=wv(p); vec2 g=vec2(wv(p+vec2(e,0.))-h,wv(p+vec2(0.,e))-h)/e*${pond ? '.085' : '.14'}*lod;
    for(int i=0;i<12;i++){ vec4 r=uRip[i]; float age=uTime-r.z; if(r.w>0.&&age>0.&&age<6.){ vec2 d=p-r.xy; float l=length(d)+.001, f=age*1.5; float x=l-f; float w=exp(-x*x*7.)*exp(-age*.75)*r.w/(1.+l*.5); g+=d/l*cos(x*15.)*w; } }
    ${pond ? `{ vec2 d=p-uBee.xz; float l=length(d)+.001; g+=d/l*sin(l*22.-uTime*26.)*exp(-l*1.7)*.30*exp(-max(uBee.y,0.)*2.2); }`
      : `{ vec2 q=p*2.2; for(int k=0;k<2;k++){ vec2 id=floor(q),f=fract(q)-.5; float a=fract(uTime*1.7+h21(id+float(k)*7.)*9.); float l=length(f)+.001; g+=f/l*sin((l-a*.5)*50.)*exp(-pow((l-a*.5)*14.,2.))*(1.-a)*.5; q=q*1.31+3.7; } }`}
    vec3 N=normalize(vec3(-g.x,1.,-g.y)); float F=.02+.98*pow(1.-max(dot(-V,N),0.),5.);
    vec4 rc=uReflM*vec4(vW+vec3(N.x,0.,N.z)*(.6+D*.04),1.); vec3 rf=texture2D(uRefl,rc.xy/rc.w).rgb;
    float sv=sunVis(vW); vec3 H=normalize(SUN-V); float sp=pow(max(dot(N,H),0.),900.)*70.+pow(max(dot(N,H),0.),110.)*1.6;
    float dep=${pond ? 'max(-texture2D(uMap,(p+256.)/512.).r,0.)' : '1.1'}; float ab=1.-exp(-dep*${pond ? '1.5' : '.55'});
    vec3 deep=uDeep*(.35+.65*sv)+vec3(.10,.16,.07)*sv*pow(max(dot(V,SUN),0.),2.)*.35;
    float a=clamp(ab+F,0.,1.); vec3 c=mix(deep*ab/max(ab,.001),rf,F)+vec3(1.,.8,.5)*sp*sv;
    ${pond ? 'a=max(a*smoothstep(0.,.10,dep),min(sp*sv,1.)*smoothstep(0.,.1,dep));' : ''}
    c=fogMix(c,V,D,cameraPosition.y); gl_FragColor=vec4(c,a); }`,
});

export { treeSpots, waterMat };
