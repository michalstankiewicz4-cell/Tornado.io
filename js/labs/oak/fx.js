import * as THREE from '../../../vendor/three/three.module.js';
import { NOISE, R, SKY, SUN, SUNVIS, U, V3, WORLD, aimShadow, camera, canvas, clamp, fsMat, fsPass, instGeo, renderer, scene, sun, sunNear } from './core.js';
import { NEARP, cam, nearShadow } from './app.js';

/* ============================================================
   4. CZĄSTKI: pył w słońcu, śnieg, spadające liście, ściółka
   ============================================================ */
const PVS = /* glsl */`
attribute vec4 iA; attribute vec4 iB; uniform float uFocus,uAp; uniform vec2 uRes; uniform float uAmt; ${WORLD}
varying vec2 vQ; varying float vA; varying vec3 vP;
// Kropka poza ostrością rośnie jak bokeh i proporcjonalnie blednie.
void spr(vec3 c, vec3 vel, float s, float st){
  vec4 mv=viewMatrix*vec4(c,1.); float d=max(-mv.z,.01), k=projectionMatrix[1][1]; float sr=s*k/d, co=min(2.*uAp*abs(d-uFocus)/d,.075);
  float rad=sqrt(sr*sr+co*co); float mn=2.2/uRes.y; float r=max(rad,mn); vA*=min(1.,pow(sr/r,1.25)*1.25)*smoothstep(.10,.35,d);
  vec2 v2=(viewMatrix*vec4(vel,0.)).xy; float vl=length(v2); vec2 ax=vl>1e-4?v2/vl:vec2(0.,1.); float w=r*d/k; vec2 o=ax*position.y*(w+vl*st)+vec2(ax.y,-ax.x)*position.x*w;
  if(vA<.004||mv.z>-.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
  mv.xy+=o; vQ=position.xy; vP=c; gl_Position=projectionMatrix*mv; }
`;
const quad = new THREE.PlaneGeometry(2, 2);
// vSun (słońce w miejscu cząstki) liczy shader pikseli: mapa cieni z porównaniem czytana w shaderze wierzchołków zrywała WebGL na Windows
function particles(n, vs, fs, blend = THREE.NormalBlending, extra = {}) {
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) { A[i] = R(); B[i] = R(); }
  const m = new THREE.Mesh(instGeo(quad, { iA: A, iB: B }, n), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { ...U, uAmt: { value: 1 }, ...extra }, vertexShader: PVS + vs, fragmentShader: `varying vec2 vQ; varying float vA; varying vec3 vP; uniform sampler2D uDep; uniform vec2 uRes; ${SKY} ${SUNVIS} float vSun;\n${fs.replace('void main(){', 'void main(){ vSun=sunVis(vP); if(texture2D(uDep,gl_FragCoord.xy/uRes).r<gl_FragCoord.z-1e-6) discard;')}` }));
  m.frustumCulled = false; m.layers.set(2); m.renderOrder = 9; m.userData.max = n; scene.add(m); return m;
}
const DROP_FS = '';
const DUST_FS = `uniform float uAmt; void main(){ float r=length(vQ); if(r>1.) discard; vec3 V=normalize(vP-cameraPosition); float g=max(dot(V,SUN),0.); float e=smoothstep(1.,.82,r)*(.62+.38*smoothstep(.4,.95,r)); vec3 c=vec3(1.,.74,.40)*vSun*(.35+1.1*pow(g,3.)+5.*pow(g,14.))+vec3(.12,.13,.13); gl_FragColor=vec4(c*vA*e*uAmt,0.); }`;
const wrapVS = (S, sz, sp) => `void main(){ vec3 b=vec3(${S[0]},${S[1]},${S[2]}); vec2 w=wind(uCam.xz)*.9+vec2(.12,.05); vec3 dr=vec3(w.x*0.+.42,0.,.18)*uTime*${sp}+vec3(sin(uTime*.7+iB.x*30.),sin(uTime*.53+iB.y*30.),cos(uTime*.61+iB.z*30.))*${sp}*.35;
  vec3 q=uCam+mod(iA.xyz*b+dr-uCam,b)-.5*b; vA=smoothstep(.5,.36,max(abs(q.x-uCam.x)/b.x,max(abs(q.y-uCam.y)/b.y,abs(q.z-uCam.z)/b.z))); vA*=smoothstep(0.,.3,q.y-wmap(q.xz).r); vA*=.55+.45*sin(uTime*2.+iB.w*40.); spr(q,vec3(0.),${sz}*(.45+iB.w*iB.w),0.); }`;
const dustAmt = { uAmt: { value: 7 } }, dustA = particles(1800, wrapVS([9, 6, 9], .0062, '.35'), DUST_FS, THREE.AdditiveBlending, dustAmt), dustB = particles(2200, wrapVS([60, 30, 60], .024, '1.1'), DUST_FS, THREE.AdditiveBlending, dustAmt);

const snowA = { uAmt: { value: 0 } }, snowP = particles(9000, `void main(){ vec3 b=vec3(1.,.8,1.)*clamp(uFocus*2.2,3.,70.); vec3 dr=vec3(.55,-1.,.28)*uTime*(b.y*.075)*(.7+.6*iB.w)+vec3(sin(uTime*.9+iB.x*30.),0.,cos(uTime*.8+iB.z*30.))*b.y*.02; vec3 q=uCam+mod(iA.xyz*b+dr-uCam,b)-.5*b; vA=smoothstep(.5,.38,max(abs(q.x-uCam.x)/b.x,max(abs(q.y-uCam.y)/b.y,abs(q.z-uCam.z)/b.z)))*smoothstep(0.,.05*b.y,q.y-wmap(q.xz).r)*step(iB.y,uAmt)*.9; spr(q,vec3(0.),b.y*.0011*(.6+iB.x),0.); }`,
  `void main(){ float r=length(vQ); if(r>1.) discard; vec3 V=normalize(vP-cameraPosition); vec3 c=vec3(.62,.70,.84)+vec3(.9,.72,.5)*vSun*.55; c=fogMix(c,V,length(vP-cameraPosition),cameraPosition.y); gl_FragColor=vec4(c,vA*smoothstep(1.,.45,r)); }`, THREE.NormalBlending, snowA);
/* ============================================================
   6. OBRAZ: odbicia, okluzja, promienie światła, głębia ostrości, bloom
   ============================================================ */
const Q = { mode: 'auto', scale: 1, dpr: 1, level: 2, refl: .5, dof: .5 };
const MAXPX = 8.8e6; // ok. 4K; powyżej bufory HDR z MSAA potrafią zapchać pamięć karty
const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const RT = {}; let W = 2, H = 2;
const reflRT = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: true }); U.uRefl.value = reflRT.texture;
function resize() {
  const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, k = Q.dpr * Q.scale; W = Math.max(2, Math.round(cw * k)); H = Math.max(2, Math.round(ch * k));
  const ow = Math.round(cw * Q.dpr), oh = Math.round(ch * Q.dpr); if (canvas.width !== ow || canvas.height !== oh) { renderer.setPixelRatio(1); renderer.setSize(ow, oh, false); } camera.aspect = cw / ch; U.uRes.value.set(W, H);
  for (const k in RT) RT[k].dispose();
  const dt = new THREE.DepthTexture(W, H, THREE.FloatType); RT.main = new THREE.WebGLRenderTarget(W, H, { ...HF, depthBuffer: true, depthTexture: dt, samples: Q.level > 0 ? 4 : 0 });
  const w2 = Math.ceil(W / 2), h2 = Math.ceil(H / 2); RT.vol = new THREE.WebGLRenderTarget(w2, h2, HF); RT.volB = new THREE.WebGLRenderTarget(w2, h2, HF); RT.comp = new THREE.WebGLRenderTarget(W, H, HF); RT.dof = new THREE.WebGLRenderTarget(Math.ceil(W * Q.dof), Math.ceil(H * Q.dof), HF); PU.uDS.value.set(Q.dof, Q.dof > .5 ? 96 : 52); RT.out = new THREE.WebGLRenderTarget(W, H, HF);
  for (let i = 0; i < 6; i++) { const a = Math.max(2, W >> (i + 1)), b = Math.max(2, H >> (i + 1)); RT['b' + i] = new THREE.WebGLRenderTarget(a, b, HF); if (i < 5) RT['u' + i] = new THREE.WebGLRenderTarget(a, b, HF); }
  const rs = Q.refl * Math.min(1, W ? canvas.width / W : 1); reflRT.setSize(Math.ceil(W * rs), Math.ceil(H * rs));
}
const PU = { tC: { value: null }, tD: { value: null }, tV: { value: null }, tB: { value: null }, uPI: { value: new THREE.Matrix4() }, uCW: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() }, uExp: { value: 1 }, uWet: { value: 0 }, uFade: { value: 0 }, uMB: { value: 0 }, uSeed: { value: 0 }, uSunS: { value: new V3() }, uBar: { value: 0 }, uTint: { value: new V3(1, 1, 1) }, uDS: { value: new THREE.Vector2(.5, 52) }, ...U };
const PF = /* glsl */`uniform sampler2D tC,tD,tV,tB; uniform mat4 uPI,uCW,uPrev; uniform vec2 uPx,uNF,uDS; uniform float uTime,uFocus,uAp,uExp,uWet,uFade,uMB,uSeed,uBar; uniform vec3 uBee,uSunS,uTint; uniform vec2 uRes;
float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
vec3 vpos(vec2 uv){ float d=texture2D(tD,uv).r; vec4 p=uPI*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float b4(vec2 p){ vec2 q=floor(mod(p,4.)),a=mod(q,2.),b=floor(q*.5); return (4.*mod(2.*a.x+3.*a.y,4.)+mod(2.*b.x+3.*b.y,4.)+.5)/16.; } // okres 4x4 = rozmiar filtra, więc szum znika bez śladu\n`;
const pass = (f) => fsMat(PU, PF + f);
const P_vol = pass(`${SKY} ${SUNVIS} vec3 vps(vec2 u){ return vpos((floor(u*uRes)+.5)/uRes); } void main(){ vec3 p=vps(vUv); float D=length(p); vec3 dv=p/D; float j=b4(gl_FragCoord.xy);
  // okluzja otoczenia
  float ao=1.; if(D<260.){ vec3 dx=dFdx(p),dy=dFdy(p); vec2 e=uPx; vec3 a=vps(vUv+vec2(e.x,0.))-p,b=p-vps(vUv-vec2(e.x,0.)),c=vps(vUv+vec2(0.,e.y))-p,d=p-vps(vUv-vec2(0.,e.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float R=clamp(-p.z*.075,.012,3.2), rs=R/(-p.z)*.9; float o=0.; for(int i=0;i<10;i++){ float t=(float(i)+j)/10., an=float(i)*2.4+j*6.283; vec2 q=vUv+vec2(cos(an)*uRes.y/uRes.x,sin(an))*rs*t; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) continue; vec3 v=vps(q)-p; float l=dot(v,v); o+=max(dot(v,n)-.012*-p.z*.12-.002,0.)/(l+R*R*.02)*smoothstep(R*R*2.2,0.,l)*sqrt(l); } ao=clamp(1.-o*.27,0.,1.); }
  // promienie światła: marsz przez mapę cieni
  vec3 rd=mat3(uCW)*dv, ro=uCW[3].xyz; float L=min(D,150.), s=0.; const int N=22; for(int i=0;i<N;i++){ float u=(float(i)+j)/float(N); float t=L*u*u; float w=2.*u/float(N)*L; vec3 q=ro+rd*t; s+=sunVis(q)*w*exp(-max(q.y,0.)*.022)*exp(-t*.007); }
  float mu=max(dot(rd,SUN),0.); float ph=.10+.9*pow(mu,5.)+1.5*pow(mu,30.); gl_FragColor=vec4(vec3(1.,.70,.38)*s*ph*.0019,ao); }`);
const P_blur = pass(`void main(){ float c=lin(texture2D(tD,vUv).r); vec4 s=vec4(0.); float w=0.; for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){ vec2 q=vUv+(vec2(x,y)+.5)*uPx*2.; float d=lin(texture2D(tD,q).r); float k=exp(-abs(d-c)/(c*.05+.01))+1e-3; s+=texture2D(tV,q)*k; w+=k; } gl_FragColor=s/w; }`);
const P_comp = pass(`void main(){ float d=texture2D(tD,vUv).r; vec4 v=texture2D(tV,vUv); vec4 p=uPI*vec4(vec3(vUv,d)*2.-1.,1.); vec3 wp=(uCW*vec4(p.xyz/p.w,1.)).xyz; vec4 q=uPrev*vec4(wp,1.); vec2 vel=(vUv-(q.xy/q.w*.5+.5))*uMB; float keep=smoothstep(.22,.55,length(wp-uBee)); vel*=keep; float l=length(vel); if(l>.035) vel*=.035/l;
  vec3 c=texture2D(tC,vUv).rgb; if(l>.0008){ float j=ign(gl_FragCoord.xy+uSeed*7.); float w=1.; for(int i=0;i<8;i++){ vec2 u=vUv+vel*((float(i)+j)/8.-.5); vec3 s=texture2D(tC,u).rgb; c+=min(s,vec3(14.)); w+=1.; } c/=w; }
  c=min(c,vec3(40.)); if(d<1.) c*=mix(1.,v.a,.88); gl_FragColor=vec4(c+v.rgb,1.); }`);
const COC = `float coc(float z){ return clamp(uAp*(z-uFocus)/z,-.026,.026)*uRes.y*uDS.x; }`; // promień w pikselach bufora rozmycia
const P_dof = pass(`${COC} void main(){ float cz=lin(texture2D(tD,vUv).r), cs=abs(coc(cz)); vec3 col=min(texture2D(tC,vUv).rgb,vec3(18.)); float tot=1.,cov=0.; float mx=.026*uRes.y*uDS.x; float a=b4(gl_FragCoord.xy)*6.283; for(int i=1;i<=96;i++){ if(float(i)>uDS.y) break; float r=sqrt(float(i)/uDS.y)*mx; a+=2.39996; vec2 uv=vUv+vec2(cos(a),sin(a))/uRes/uDS.x*r; float z=lin(texture2D(tD,uv).r), s=abs(coc(z)); vec3 c=min(texture2D(tC,uv).rgb,vec3(18.)); if(z>cz) s=min(s,cs*2.); float m=smoothstep(r-.7,r+.7,s); col+=mix(col/tot,c,m); cov+=m; tot+=1.; } gl_FragColor=vec4(col/tot,max(smoothstep(.35,1.6,cs),smoothstep(.10,.42,cov/uDS.y))); }`);
const P_mix = pass(`void main(){ vec3 a=texture2D(tC,vUv).rgb; vec2 h=1./(uRes*uDS.x); vec4 b=(texture2D(tV,vUv+h)+texture2D(tV,vUv-h)+texture2D(tV,vUv+vec2(h.x,-h.y))+texture2D(tV,vUv+vec2(-h.x,h.y)))*.25; gl_FragColor=vec4(mix(a,b.rgb,b.a),1.); }`);
const P_dn = pass(`void main(){ vec2 h=uPx; vec3 c=texture2D(tC,vUv).rgb*4.; c+=texture2D(tC,vUv+h).rgb+texture2D(tC,vUv-h).rgb+texture2D(tC,vUv+vec2(h.x,-h.y)).rgb+texture2D(tC,vUv+vec2(-h.x,h.y)).rgb; gl_FragColor=vec4(min(c/8.,vec3(30.)),1.); }`);
const P_up = pass(`void main(){ vec2 h=uPx; vec3 c=vec3(0.); c+=texture2D(tB,vUv+vec2(-2.*h.x,0.)).rgb+texture2D(tB,vUv+vec2(2.*h.x,0.)).rgb+texture2D(tB,vUv+vec2(0.,2.*h.y)).rgb+texture2D(tB,vUv-vec2(0.,2.*h.y)).rgb; c+=2.*(texture2D(tB,vUv+h).rgb+texture2D(tB,vUv-h).rgb+texture2D(tB,vUv+vec2(h.x,-h.y)).rgb+texture2D(tB,vUv+vec2(-h.x,h.y)).rgb); gl_FragColor=vec4(texture2D(tC,vUv).rgb+c/12.*1.12,1.); }`);
const P_fin = pass(`${NOISE}
  vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; v=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b); return clamp(v,0.,1.); }
  vec2 lens(vec2 uv,out float k){ vec2 o=vec2(0.); k=0.; float as=uRes.x/uRes.y; for(int i=0;i<3;i++){ float sc=4.+float(i)*4.5; vec2 p=vec2(uv.x*as,uv.y)*sc; vec2 id=floor(p); float r=h21(id+float(i)*17.); vec2 c=vec2(h21(id+3.),h21(id+9.))*.5+.25; vec2 d=fract(p)-c; d.y*=.88; float R=.11+.16*h21(id+5.); float l=length(d); float m=smoothstep(R,R*.55,l)*step(1.-uWet*.24,r); o+=-d/R*m*.05; k+=m; } return o; }
  void main(){ vec2 uv=vUv; float wk=0.; if(uWet>.01) uv+=lens(uv,wk); vec2 c=uv-.5; float r2=dot(c,c); vec2 ca=c*r2*.0065; vec3 col=vec3(texture2D(tC,uv-ca).r,texture2D(tC,uv).g,texture2D(tC,uv+ca).b);
  vec3 n=texture2D(tC,uv+vec2(uPx.x,0.)).rgb+texture2D(tC,uv-vec2(uPx.x,0.)).rgb+texture2D(tC,uv+vec2(0.,uPx.y)).rgb+texture2D(tC,uv-vec2(0.,uPx.y)).rgb; col=max(col+(col-n*.25)*.32,0.);
  vec3 bl=texture2D(tB,uv).rgb/5.6; col=mix(col,bl,.085)+max(bl-.9,0.)*.10; 
  if(uSunS.z>0.){ vec2 s=uSunS.xy, as=vec2(uRes.x/uRes.y,1.); vec2 ax=.5-s; for(int i=0;i<4;i++){ float k=float(i); vec2 q=(uv-(s+ax*(.7+k*.42)))*as; float R=.035+.028*mod(k*1.7,2.); float d=length(q); col+=uSunS.z*vec3(.9,.55+.12*k,.30+.16*k)*(smoothstep(R,R*.86,d)*.028+smoothstep(R*.12,0.,abs(d-R*.93))*.03); } }
  col*=uTint*uExp*(1.-1.05*r2*r2*1.9-.28*r2); col=aces(col*1.32); 
  float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,1.13); col=mix(col,col*vec3(1.035,1.0,.94),smoothstep(.25,.9,l)); col+=vec3(-.004,.002,.010)*(1.-smoothstep(0.,.35,l));
  col=pow(max(col,0.),vec3(1./2.2)); col+=(h21(gl_FragCoord.xy*.731+uSeed)-.5)*.022*(1.-l*.6); col=mix(col,vec3(1.,.955,.87),uFade); if(abs(vUv.y-.5)>.5-uBar) col=vec3(0.); gl_FragColor=vec4(col,1.); }`);
const vcam = new THREE.PerspectiveCamera(), _pl = new THREE.Plane(), _pv = new THREE.Vector4(), _qv = new THREE.Vector4();
camera.layers.enable(1); let frameN = 0, histOK = false;
const prevVP = new THREE.Matrix4(), curVP = new THREE.Matrix4();
function draw(refl = true) {
  frameN++; renderer.info.reset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); U.uCam.value.copy(camera.position);
  const fw = new V3(0, 0, -1).applyQuaternion(camera.quaternion); U.uGN.value.set(camera.position.x + fw.x * 9, camera.position.z + fw.z * 9); U.uGC.value.set(camera.position.x + fw.x * clamp(cam.d * .7, 9, 62), camera.position.z + fw.z * clamp(cam.d * .7, 9, 62));
  nearShadow(); aimShadow(sunNear, NEARP, 2);
  if (frameN % 2 || !histOK) aimShadow(sun, new V3(fw.x * 30, 14, fw.z * 30), 8);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(RT.main); renderer.render(scene, camera);
  if (sun.shadow.map) { U.uSM.value = sun.shadow.map.depthTexture; U.uSMat.value.copy(sun.shadow.matrix); }
  PU.uPI.value.copy(camera.projectionMatrixInverse); PU.uCW.value.copy(camera.matrixWorld); PU.uNF.value.set(camera.near, camera.far); curVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (!histOK) prevVP.copy(curVP); PU.uPrev.value.copy(prevVP); prevVP.copy(curVP); histOK = true; PU.uSeed.value = frameN % 64;
  const s = SUN.clone().multiplyScalar(500).add(camera.position).project(camera), on = s.z < 1 && Math.abs(s.x) < 1.1 && Math.abs(s.y) < 1.1; PU.uSunS.value.set(s.x * .5 + .5, s.y * .5 + .5, 0); if (on) sunOcc(); PU.uSunS.value.z = on ? sunK : 0;
  const px = (r) => PU.uPx.value.set(1 / r.width, 1 / r.height); PU.tD.value = RT.main.depthTexture;
  px(RT.main); fsPass(P_vol, RT.vol); PU.tV.value = RT.vol.texture; fsPass(P_blur, RT.volB);
  PU.tC.value = RT.main.texture; PU.tV.value = RT.volB.texture; fsPass(P_comp, RT.comp);
  let src = RT.comp; if (U.uAp.value > .0008) { PU.tC.value = RT.comp.texture; fsPass(P_dof, RT.dof); PU.tV.value = RT.dof.texture; fsPass(P_mix, RT.out); src = RT.out; }
  // skrzydła i cząstki po rozmyciu głębi: mają własny bokeh, a zasłanianie sprawdzają w teksturze głębi
  U.uDep.value = RT.main.depthTexture; camera.layers.set(2); renderer.autoClear = false; renderer.setRenderTarget(src); renderer.render(scene, camera); renderer.autoClear = true; camera.layers.set(0); camera.layers.enable(1);
  let p = src; for (let i = 0; i < 6; i++) { PU.tC.value = p.texture; px(p); fsPass(P_dn, RT['b' + i]); p = RT['b' + i]; }
  for (let i = 4; i >= 0; i--) { PU.tC.value = RT['b' + i].texture; PU.tB.value = p.texture; px(p); fsPass(P_up, RT['u' + i]); p = RT['u' + i]; }
  PU.tC.value = src.texture; PU.tB.value = p.texture; px({ width: Math.min(W, canvas.width), height: Math.min(H, canvas.height) }); // ostrzenie w pikselach ekranu, także w Ultra
  fsPass(P_fin, null);
}
// czy tarczę słońca zasłania korona dębu
let sunK = 0; function sunOcc() { const o = camera.position, H = U.uTr.value.y, r = U.uTr.value.x, c = new V3(0, H * .62, 0).sub(o); c.y /= Math.max(H * .42 / Math.max(r, .1), .3); const s = new V3(SUN.x, SUN.y / Math.max(H * .42 / Math.max(r, .1), .3), SUN.z).normalize(), t = c.dot(s), hit = t > 0 && c.lengthSq() - t * t < r * r * .8; sunK += ((hit ? .12 : 1) - sunK) * .12; }

export const setHistOK = (v) => (histOK = v); // zapis z innych plików
export { H, MAXPX, PU, Q, W, draw, dustAmt, histOK, resize, snowA };
