// Smugi słońca przez koronę: marsz wzdłuż promienia widzenia przez mapę cieni słońca — tam, gdzie powietrze jest oświetlone,
// mgiełka świeci. Liczone w połowie rozdzielczości, wygładzone z uwzględnieniem głębi, dodane do obrazu przed obróbką kamery.
//   createSunShafts(renderer, sun) → { pass — przejście dla LookPipeline.setMid(pass, true), strength, dir, dispose() }
import * as THREE from '../../../vendor/three/three.module.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const HEAD = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC,tD,tV; uniform mat4 uPI; uniform vec2 uPx;
vec3 vpos(vec2 s){ vec4 v=uPI*vec4(vec3(s,textureLod(tD,s,0.).r)*2.-1.,1.); return v.xyz/v.w; }`;
const MARCH = HEAD + /* glsl */`
uniform highp sampler2DShadow uSM; uniform mat4 uSMat,uCW; uniform vec3 uSun,uCol;
float lit(vec3 p){ vec4 s=uSMat*vec4(p,1.); s.xyz/=s.w; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.; return texture(uSM,vec3(s.xy,s.z-.0008)); }
float b4(vec2 p){ vec2 q=floor(mod(p,4.)),a=mod(q,2.),b=floor(q*.5); return (4.*mod(2.*a.x+3.*a.y,4.)+mod(2.*b.x+3.*b.y,4.)+.5)/16.; }
void main(){ vec3 p=vpos(vUv); float D=length(p); vec3 rd=mat3(uCW)*(p/D), ro=uCW[3].xyz; float L=min(D,50.), s=0., j=b4(gl_FragCoord.xy); const int N=24;
  for(int i=0;i<N;i++){ float u=(float(i)+j)/float(N), t=L*u*u, w=2.*u/float(N)*L; vec3 q=ro+rd*t; s+=lit(q)*w*exp(-max(q.y,0.)*.066)*exp(-t*.021); }
  float mu=max(dot(rd,uSun),0.), ph=.10+.9*pow(mu,5.)+1.5*pow(mu,30.); gl_FragColor=vec4(uCol*s*ph,1.); }`;
const BLUR = HEAD + /* glsl */`
void main(){ float c=-vpos(vUv).z; vec3 s=vec3(0.); float w=0.; for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){ vec2 q=vUv+(vec2(x,y)+.5)*uPx; float k=exp(-abs(-vpos(q).z-c)/(c*.05+.01))+1e-3; s+=textureLod(tV,q,0.).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`;
const ADD = HEAD + 'void main(){ gl_FragColor=vec4(textureLod(tC,vUv,0.).rgb+textureLod(tV,vUv,0.).rgb,1.); }';

export function createSunShafts(renderer, sun) {
  const v = (x) => ({ value: x }), u = { tC: v(null), tD: v(null), tV: v(null), uSM: v(null), uPI: v(new THREE.Matrix4()), uCW: v(new THREE.Matrix4()), uSMat: v(new THREE.Matrix4()), uPx: v(new THREE.Vector2()), uSun: v(new THREE.Vector3(0, 1, 0)), uCol: v(new THREE.Color()) };
  const mat = (f) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), M = [mat(MARCH), mat(BLUR), mat(ADD)];
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), M[0]), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad);
  let T = null, W = 0, H = 0; const free = () => { if (T) for (const t of T) t.dispose(); T = null; };
  const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const S = {
    strength: 1, dir: new THREE.Vector3(0, 1, 0),
    pass(tex, { depth, camera, w, h }) {
      const map = sun.shadow.map && sun.shadow.map.depthTexture; if (!map || !depth || S.strength <= 0.001) return tex;
      if (!T || w !== W || h !== H) {
        free(); W = w; H = h; const o = { type: THREE.HalfFloatType, depthBuffer: false }, a = Math.ceil(w / 2), b = Math.ceil(h / 2);
        T = [new THREE.WebGLRenderTarget(a, b, o), new THREE.WebGLRenderTarget(a, b, o), new THREE.WebGLRenderTarget(w, h, o)];
        T[2].texture.generateMipmaps = true; T[2].texture.minFilter = THREE.LinearMipmapLinearFilter; u.uPx.value.set(1 / a, 1 / b);   // poświata czyta mipmapy
      }
      u.tC.value = tex; u.tD.value = depth; u.uSM.value = map; u.uPI.value.copy(camera.projectionMatrixInverse); u.uCW.value.copy(camera.matrixWorld); u.uSMat.value.copy(sun.shadow.matrix); u.uSun.value.copy(S.dir);
      u.uCol.value.copy(sun.color).multiplyScalar(sun.intensity * 0.0011 * S.strength);
      draw(M[0], T[0]); u.tV.value = T[0].texture; draw(M[1], T[1]); u.tV.value = T[1].texture; draw(M[2], T[2]); renderer.setRenderTarget(null);
      return T[2].texture;
    },
    dispose() { free(); M.forEach((m) => m.dispose()); quad.geometry.dispose(); },
  };
  return S;
}
