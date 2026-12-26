// Powietrze wokół kamery: pył świecący w słońcu i padający śnieg. Cząstki zawijają się w pudełku przy kamerze (bez liczenia na
// procesorze); pył w cieniu gaśnie (mapa cieni słońca).
//   createAir(sun) → { group, dust: { value }, snow: { value }, update(camera, dist, time) } — dust i snow: ilość 0…1
import * as THREE from '../../../vendor/three/three.module.js';
import { NATURE, NOISE, WIND, instanced } from './parts.js';

const VERT = /* glsl */`
attribute vec4 iA,iB; uniform vec3 uBox,uDrift; uniform float uSize,uAmt,uH; uniform mat4 uSMat; varying vec2 vQ; varying float vA; varying vec3 vP,vS;
${NOISE}${WIND}
void main(){ vec3 b=uBox; vec2 w=wind(cameraPosition.xz*3.); vec3 dr=uDrift*uTime*(.7+.6*iB.w)+vec3(w.x,0.,w.y)*.25+vec3(sin(uTime*.7+iB.x*30.),sin(uTime*.53+iB.y*30.)*.4,cos(uTime*.61+iB.z*30.))*b.y*.02;
  vec3 q=cameraPosition+mod(iA.xyz*b+dr-cameraPosition,b)-.5*b; vec3 e=abs(q-cameraPosition)/b; vA=smoothstep(.5,.36,max(e.x,max(e.y,e.z)))*smoothstep(0.,.1,q.y)*step(iA.w,uAmt);
  vS=(uSMat*vec4(q,1.)).xyz;
  vec4 mv=viewMatrix*vec4(q,1.); float d=max(-mv.z,.01), k=projectionMatrix[1][1], sr=uSize*(.45+iB.w*iB.w)*k/d, r=max(sr,2./uH); vA*=min(1.,pow(sr/r,1.25)*1.4)*smoothstep(.08,.3,d);
  mv.xy+=position.xy*r*d/k; vQ=position.xy; vP=q; gl_Position=vA<.004?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`;

// Cień czytany w shaderze pikseli, nie wierzchołków: odczyt mapy cieni z porównaniem w shaderze wierzchołków zrywał WebGL w Chrome na Windows
// (ANGLE, Direct3D 11, NVIDIA). Cała drobina ma to samo miejsce na mapie (vS), więc obraz jest ten sam.
const FRAG = /* glsl */`uniform highp sampler2DShadow uSM; varying vec2 vQ; varying float vA; varying vec3 vP,vS; uniform vec3 uCol,uAmb,uDir;
void main(){ float r=length(vQ); if(r>1.) discard; vec3 s=vS; float vL=textureLod(uSM,vec3(s.xy,s.z-.001),0.); if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) vL=1.; `;

export function createAir(sun) {
  const quad = new THREE.PlaneGeometry(2, 2), group = new THREE.Group(), rnd = (n) => { const a = new Float32Array(n * 4); let s = 77; for (let i = 0; i < a.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; a[i] = s / 4294967296; } return a; };
  group.visible = false;   // do pierwszej mapy cieni
  const dust = { value: 1 }, snow = { value: 0 }, shared = { uSM: { value: null }, uSMat: { value: new THREE.Matrix4() }, uH: { value: 800 }, uCol: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3(0, 1, 0) } };
  const make = (n, box, size, drift, amt, frag, blending) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, vertexShader: VERT, fragmentShader: `${FRAG}${frag} }`,
      uniforms: { ...NATURE, ...shared, uBox: { value: new THREE.Vector3(...box) }, uSize: { value: size }, uDrift: { value: new THREE.Vector3(...drift) }, uAmt: amt } });
    const me = new THREE.Mesh(instanced(quad, { iA: rnd(n), iB: rnd(n) }, n), m); me.frustumCulled = false; me.renderOrder = 9; group.add(me); return me;
  };
  const GLOW = 'float g=max(dot(normalize(vP-cameraPosition),uDir),0.); gl_FragColor=vec4(uCol*vL*(.05+.25*pow(g,3.)+1.1*pow(g,14.))*vA*smoothstep(1.,.75,r),1.);';
  const D = [make(1400, [3.4, 2.4, 3.4], 0.0016, [0.05, 0.0, 0.02], dust, GLOW, THREE.AdditiveBlending), make(1800, [20, 10, 20], 0.007, [0.14, 0, 0.06], dust, GLOW, THREE.AdditiveBlending)];
  const S = make(7000, [16, 12, 16], 0.011, [0.35, -1, 0.18], snow, 'gl_FragColor=vec4(uAmb*.9+uCol*vL*.10,vA*smoothstep(1.,.45,r));', THREE.NormalBlending);
  return {
    group, dust, snow,
    update(camera, dist, h, light, dir) {
      const map = sun.shadow.map && sun.shadow.map.depthTexture; group.visible = !!map; if (!map) return;
      shared.uSM.value = map; shared.uSMat.value.copy(sun.shadow.matrix); shared.uH.value = h; shared.uCol.value.copy(sun.color).multiplyScalar(sun.intensity); shared.uDir.value.copy(dir); if (light) shared.uAmb.value.copy(light.sky);
      const k = Math.min(2.6, Math.max(0.35, dist / 9)); S.material.uniforms.uBox.value.set(16 * k, 12 * k, 16 * k); D.forEach((m) => { m.visible = dust.value > 0.001; }); S.visible = snow.value > 0.001;
    },
    dispose() { for (const m of group.children) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
