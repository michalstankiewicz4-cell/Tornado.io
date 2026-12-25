// Liście na wietrze i w świetle — dopisek do gotowego materiału liści GrowKit. Miejsce, wielkość, pora i barwa każdego liścia
// zostają z danych; dochodzi drżenie i kołysanie razem z gałęzią, jaśniejsza zieleń, z daleka korona świeci jak bryła
// (normalna w stronę zewnętrza korony), a jej środek jest ciemniejszy.
//   leafLight(material, { on: { value 0 | 1 } }) i leafDepth(material cienia) — ten sam ruch w cieniu
import * as THREE from '../../../vendor/three/three.module.js';
import { NATURE, NOISE, WIND, SWAY, hook, swap } from './parts.js';

const MOVE = /* glsl */`
uniform float uLeaf;
#ifdef USE_INSTANCING
// przesunięcie w metrach → układ liścia (macierz kopii ma prostopadłe osie, każda ze swoją skalą)
vec3 leafMove(vec3 v){ mat3 M=mat3(instanceMatrix); vec3 b=instanceMatrix[3].xyz; float up=smoothstep(.03,.25,b.y), id=h21(b.xz*7.3+b.y), L=length(M[1]);
  vec2 w=wind(b.xz*2.1); float fl=sin(uTime*(3.2+id*2.5)+id*40.)*(.05+.13*length(w))*up*min(uWind,1.5);
  vec3 o=sway(b)*up+normalize(M[2])*fl*v.y*L*1.3+normalize(M[0])*fl*v.y*L*.4; return v+vec3(dot(M[0],o)/dot(M[0],M[0]),dot(M[1],o)/dot(M[1],M[1]),dot(M[2],o)/dot(M[2],M[2]))*uLeaf; }
#else
vec3 leafMove(vec3 v){ return v; }
#endif
`;
export const LEAF_ALPHA = 0.3;   // próg przezroczystości z daleka: przy 0,5 małe liście uśredniają się z tłem i znikają
export function leafLight(m, { on }) {
  return hook(m, 'liscie-swiatlo', (sh) => {
    Object.assign(sh.uniforms, NATURE, { uLeaf: on });
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', `#include <common>\nvarying float vIn;\n${NOISE}${WIND}${SWAY}${MOVE}`), '#include <begin_vertex>', '#include <begin_vertex>\n transformed=leafMove(transformed);');
    sh.vertexShader = swap(sh.vertexShader, '#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      vIn=1.;
      #ifdef USE_INSTANCING
      { vec3 b=instanceMatrix[3].xyz, R=vec3(max(uTree.x,.07),max((uTree.y-uTree.w)*.55,.07),max(uTree.x,.07)), cd=(b-vec3(0.,mix(uTree.w,uTree.y,.45),0.))/R; float big=smoothstep(1.3,5.3,uTree.y)*smoothstep(.03,.25,b.y)*uLeaf, far=big*smoothstep(2.,10.,distance(cameraPosition,b));
        vec3 wn=normalize(cd+vec3(0.,.25,0.)); if(dot(wn,cameraPosition-b)<0.&&far>0.) wn=normalize(wn+normalize(cameraPosition-b)*.6);
        vec3 fn=normalize(transformedNormal); vec4 mv=viewMatrix*vec4(b,1.); if(dot(fn,-mv.xyz)<0.&&uLeaf>.5) fn=-fn;
        transformedNormal=mix(uLeaf>.5?fn:transformedNormal,normalize(fn*.45+mat3(viewMatrix)*wn*.75),far); vIn=mix(1.,mix(.55,1.,smoothstep(.25,.9,length(cd))),big); }
      #endif`);
    let f = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vIn; uniform float uLeaf;');
    f = swap(f, '#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '( uLeaf > 0.5 || gl_FrontFacing ) ? 1.0 : - 1.0'));
    // z daleka mipmapa miesza zieleń z czarnym, przezroczystym tłem kafla (ciemne obwódki) — dzielenie przez krycie oddaje barwę liścia
    f = swap(f, '#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
      { vec2 ts=vec2(textureSize(map,0)); float px=max(length(dFdx(vMapUv)*ts),length(dFdy(vMapUv)*ts)); diffuseColor.rgb/=mix(1.,clamp(diffuseColor.a,.2,1.),smoothstep(1.,3.,px)*uLeaf); }
      #endif`);
    f = swap(f, '#include <color_fragment>', '#include <color_fragment>\n { vec3 c=diffuseColor.rgb; float g=max(c.g-max(c.r,c.b),0.)/max(c.g,.001); diffuseColor.rgb=mix(c,c*mix(vec3(1.55,1.45,1.35),vec3(5.4,3.3,1.9),g),uLeaf)*vIn; }');
    sh.fragmentShader = f;
  });
}
export function leafDepth(m, { on }) {
  return hook(m, 'liscie-swiatlo-d', (sh) => {
    Object.assign(sh.uniforms, NATURE, { uLeaf: on });
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', `#include <common>\n${NOISE}${WIND}${SWAY}${MOVE}`), '#include <begin_vertex>', '#include <begin_vertex>\n transformed=leafMove(transformed);');
  });
}
