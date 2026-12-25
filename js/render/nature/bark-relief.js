// Kora z bruzdami liczonymi w shaderze dla każdego piksela — bez powtarzającego się kafla. Dopisek do gotowego materiału kory
// GrowKit (js/models/plants/growkit/mesh.js): progi młodej i starej kory, pęd tegoroczny, martwa gałąź i odrosty po cięciu
// zostają z danych drzewa; zmienia się tylko wygląd starej kory. Potrzebuje siatki createTreeView(tree, { fine: true })
// (atrybut aRing: kafle na obwód, ziarno gałęzi, promień).
//   barkRelief(material, { relief: { value 0 | 1 } }) — 0: kora z tekstury, jak dotąd
//   barkDepth() → materiał cienia z tym samym kołysaniem i wypukłościami
import * as THREE from '../../../vendor/three/three.module.js';
import { NATURE, NOISE, WIND, SWAY, hook, swap } from './parts.js';

// szum okresowy na obwodzie (n komórek), nieokresowy wzdłuż gałęzi
const BARK = /* glsl */`
float hw(vec2 i,float n){ i.x=mod(i.x,n); return h21(i+n*.37); }
float vw(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hw(i,n),hw(i+vec2(1,0),n),f.x),mix(hw(i+vec2(0,1),n),hw(i+vec2(1,1),n),f.x),f.y); }
// e: komórki na obwodzie (3 na kafel ≈ 8 cm), długość wzdłuż gałęzi, liczba komórek, ziarno gałęzi → 0 dno bruzdy … 1 grzbiet
float barkH(vec4 e){ float n=max(3.,floor(e.z+.5)); vec2 p=vec2(e.x,e.y*1.42+floor(e.w+.5)*7.); p.x+=(vw(vec2(p.x*.5,p.y*.55),max(floor(n*.5),1.))-.5)*1.5;
  float a=abs(2.*vw(p,n)-1.), b=abs(2.*vw(vec2(p.x*2.,p.y*1.9+3.),n*2.)-1.); return smoothstep(.0,.42,a)*(.62+.38*smoothstep(.0,.38,b)); }
`;
// pień: rozszerzenie w kilka „nóg” przy ziemi i łagodne wypukłości; reszta drzewa — same wypukłości
const SHAPE = /* glsl */`
attribute vec3 aRing; uniform float uRelief;
vec3 shape(vec3 p,vec3 n,vec2 uv){ float r=aRing.z, a=uv.x/max(aRing.x,1.)*6.28318, d=(vw(vec2(a/6.28318*9.,uv.y*.82+aRing.y*3.),9.)-.5)*smoothstep(.04,.33,r)*min(r*.13,.10);
  if(aRing.y<.5) d+=r*exp(-max(p.y,0.)/(r*1.1+.002))*smoothstep(.03,.5,r)*(.34+.40*cos(a*5.+.8)+.22*cos(a*3.+2.2));
  return n*d*uRelief; }
`;

export function barkRelief(m, { relief }) {
  return hook(m, 'kora-relief', (sh) => {
    Object.assign(sh.uniforms, NATURE, { uRelief: relief });
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', `#include <common>\nvarying vec4 vE; varying vec3 vWB; varying float vRad;\n${NOISE}${WIND}${SWAY}${BARK}${SHAPE}`),
      '#include <begin_vertex>', '#include <begin_vertex>\n vE=vec4(uv.x*3.,uv.y,aRing.x*3.,aRing.y); vRad=aRing.z; transformed+=shape(position,normal,uv); vWB=transformed; transformed+=sway(position);');
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec4 vE; varying vec3 vWB; varying float vRad; uniform float uRelief,uSnow;\n${NOISE}${BARK}
      vec3 oldBark(float bh){ float mt=fbm(vec2(vE.x*.55,vE.y*1.05)+vE.w), fine=vn(vec2(vE.x*3.,vE.y*33.)); return mix(vec3(.030,.022,.016),mix(vec3(.115,.093,.072),vec3(.225,.20,.165),mt),bh)*(.78+.40*fine); }`);
    f = swap(f, 'vec4 cOld = texture2D( map, vMapUv )', 'float bh_ = barkH(vE); vec4 cOld = mix( texture2D( map, vMapUv ), vec4( oldBark(bh_), 1.0 ), uRelief )');
    // mech od północy, przy ziemi i na wierzchu konarów, plamy porostu; zimą śnieg na górnych stronach
    f = swap(f, 'diffuseColor *= bark;', `{ vec3 wn=normalize(vNormal*mat3(viewMatrix)); float fine=vn(vec2(vE.x*3.,vE.y*33.)), ms=smoothstep(.42,.75,fbm(vec2(vE.x*.75,vE.y*1.35)+3.)+.35*exp(-vWB.y*.42)*step(vE.w,.5)+wn.y*.22+max(-wn.z,0.)*.12-.10)*smoothstep(.10,.55,vRad);
          bark.rgb=mix(bark.rgb,vec3(.13,.17,.045)*(.6+.7*fine),ms*.62*uRelief*(1.-.4*uSnow)); bark.rgb=mix(bark.rgb,vec3(.34,.37,.30),smoothstep(.70,.80,fbm(vec2(vE.x*1.1+9.,vE.y*1.95)))*oldK*.45*uRelief);
          bark.rgb=mix(bark.rgb,vec3(.84,.88,.95),smoothstep(.42,.78,wn.y+.22*(vn(vWB.xz*9.)-.5)+.12*fine)*uSnow); }
        diffuseColor *= bark;`);
    f = swap(f, 'texture2D( normalMap, vNormalMapUv )', 'mix( texture2D( normalMap, vNormalMapUv ), vec4( 0.5, 0.5, 1.0, 1.0 ), uRelief )');
    // nachylenie z wysokości kory: różnice liczone wprost w sąsiednich pikselach, więc bez schodków
    f = swap(f, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(uRelief>0.){ float D=length(vViewPosition), hs=clamp(vBark.x,0.,1.)*min(vRad*.075,.045), h=barkH(vE)*hs, hx=barkH(vE+dFdx(vE))*hs-h, hy=barkH(vE+dFdy(vE))*hs-h; vec3 q=-vViewPosition, dx=dFdx(q), dy=dFdy(q), r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1);
        normal=normalize(mix(normal,normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)),1.-smoothstep(14.,42.,D))); }`);
    sh.fragmentShader = f;
  });
}
export function barkDepth({ relief }) {
  return hook(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'kora-relief-d', (sh) => {
    Object.assign(sh.uniforms, NATURE, { uRelief: relief });
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', `#include <common>\n${NOISE}${WIND}${SWAY}${BARK}${SHAPE}`), '#include <begin_vertex>', '#include <begin_vertex>\n transformed+=shape(position,normal,uv)+sway(position);');
  });
}
