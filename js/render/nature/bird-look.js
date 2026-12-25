// Upiększenia ptaka z BirdKit — dopiski do jego gotowych materiałów. Pióra, ich miejsca, wielkości i barwy zostają z danych.
//   birdLook(ptak z LifeKit, { feathers, soft, gloss, eye, legs } — { value: 0 | 1 }) → { update(dt, stan) } — raz na zbudowanego ptaka
//   feathers — promienie, stosina, cień u nasady i światło przez lotki; soft — puszysty brzeg i wiatr w piórach; gloss — gładki połysk szyi
//   (ta sama warstwa keratyny, kąt patrzenia od powierzchni szyi); eye — tęczówka, mokra rogówka, mruganie; legs — łuski, matowa woskówka
import * as THREE from '../../../vendor/three/three.module.js';
import { NATURE, NOISE, hook, swap } from './parts.js';
import { translucent } from '../translucency.js';

// normalna ciała pod piórem: średnia z nasady pióra (3 pierwsze z 15 wierzchołków) — bez wygięcia pojedynczej blaszki
function skinNormals(g) {
  const N = g.attributes.normal, n = N.count, a = new Float32Array(n * 4), v = new THREE.Vector3(), u = new THREE.Vector3(); let s = 7;
  for (let i = 0; i + 14 < n; i += 15) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(u.fromBufferAttribute(N, i + k)); v.normalize(); s = (Math.imul(s, 1664525) + 1013904223) >>> 0; for (let k = 0; k < 15; k++) a.set([v.x, v.y, v.z, s / 4294967296], (i + k) * 4); }
  g.setAttribute('aSkin', new THREE.BufferAttribute(a, 4));
}
const FILM = 'film(abs(dot(normal, normalize(vViewPosition))), d)';
function feathers(m, on, body, legY = 0) {   // legY — poniżej tej wysokości (m, w spoczynku) są już opierzone nogi
  return hook(m, 'ptak-piora' + (body ? '-c' : '-s'), (sh) => {
    Object.assign(sh.uniforms, NATURE, { uFe: on.feathers, uSo: on.soft, uGl: on.gloss, uLegY: { value: legY } });
    let v = swap(sh.vertexShader, '#include <common>', `#include <common>\nvarying vec3 vNs; varying float vLeg; uniform float uSo,uTime,uWind; ${body ? 'attribute vec4 aSkin; uniform float uLegY;' : ''}`);
    if (body) {
      v = swap(v, '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal=normalize(mix(objectNormal,aSkin.xyz,.50*uSo)); vNs=aSkin.xyz; vLeg=smoothstep(uLegY+.004,uLegY-.006,position.y);');
      v = swap(v, '#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\n vNs=(skinMatrix*vec4(vNs,0.)).xyz;\n#endif');
      v = swap(v, '#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vNs=normalMatrix*vNs;');
      v = swap(v, '#include <begin_vertex>', '#include <begin_vertex>\n { float k=aF.y*aF.y, w=.5+.5*sin(uTime*(2.2+aSkin.w*2.)+aSkin.w*40.+position.z*60.); transformed+=aSkin.xyz*k*uSo*(1.-vLeg)*(.00025+.00075*w*uWind); }');
    } else v = swap(v, '#include <begin_vertex>', '#include <begin_vertex>\n vNs=vec3(0.,0.,1.); vLeg=0.;');
    sh.vertexShader = v;
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vNs; varying float vLeg; uniform float uFe,uSo,uGl;`);
    if (f.includes(FILM)) { f = f.replace(FILM, 'film(uGl>.5?abs(dot(normalize(normalize(vNs)+normal*.35),normalize(vViewPosition))):abs(dot(normal,normalize(vViewPosition))),d)'); f = f.replace('f = mix(vec3(dot(f, vec3(0.333))), f, 0.72);', 'f = mix(vec3(dot(f, vec3(0.333))), f, mix(0.72,0.50,uGl)); f*=mix(1.,.56+.40*smoothstep(.1,.85,vF.y),uGl);'); }
    // po wzorach gatunku: promienie w poprzek chorągiewki, jaśniejszy brzeg, cień u nasady, gdzie pióro chowa się pod następne
    f = swap(f, '#include <alphamap_fragment>', `{ float x=vF.x, y=vF.y, B=${body ? '40.' : '95.'}, fw=fwidth(x*B*.7)+fwidth(y*B), aa=1.-smoothstep(.5,2.4,fw*1.6); float bl=sin((abs(x)*.7-y*1.15)*B*2.); vec3 c=diffuseColor.rgb; float sh=1.-smoothstep(.015,.045+fwidth(x),abs(x));
      vec3 q=c*(1.+.10*bl*aa)*mix(${body ? '.66' : '.80'},1.06,smoothstep(0.,.6,y)); q*=1.+.12*smoothstep(.70,1.,max(abs(x),y)); q=mix(q,q*.62,sh*${body ? '.35' : '.55'}*(1.-y*.5)); diffuseColor.rgb=mix(c,q,uFe*(1.-.7*vLeg)); }\n#include <alphamap_fragment>`);
    // puch: na krawędzi sylwetki drobne promyki rozpraszają światło
    f = swap(f, '#include <opaque_fragment>', `{ float r=pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),2.6); outgoingLight+=uSo*r*${body ? '.55' : '.22'}*(reflectedLight.indirectDiffuse*1.3+reflectedLight.directDiffuse*.55+.004); }\n#include <opaque_fragment>`);
    sh.fragmentShader = f;
  });
}
const GLINT = 'outgoingLight+=uEy*vec3(1.,.96,.90)*smoothstep(.975,.992,dot(normal,normalize(vec3(-.30,.55,.78))))*1.5;';
function eye(m, on, pupil) {
  return hook(m, 'ptak-oko' + (pupil ? '-z' : ''), (sh) => {
    Object.assign(sh.uniforms, { uEy: on.eye }); sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vE;'), '#include <begin_vertex>', '#include <begin_vertex>\n vE=normalize(position);');
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vE; uniform float uEy; ${NOISE}`);
    if (!pupil) f = swap(f, '#include <color_fragment>', `#include <color_fragment>\n { float r=acos(clamp(vE.y,-1.,1.)), a=atan(vE.x,vE.z); vec3 c=diffuseColor.rgb, q=mix(vec3(.95,.60,.15),c*1.15,smoothstep(.46,.66,r)); q=mix(q,vec3(.40,.035,.02),smoothstep(.80,1.02,r)*.85); q*=.70+.55*vn(vec2(a*13.,r*11.)); q*=1.-.85*smoothstep(1.02,1.16,r); q=mix(vec3(.01),q,smoothstep(.45,.49,r)); diffuseColor.rgb=mix(c,q,uEy); }`);
    sh.fragmentShader = swap(f, '#include <opaque_fragment>', `${GLINT}\n#include <opaque_fragment>`);
  });
}
function scales(m, on, cere) {
  return hook(m, 'ptak-luski' + (cere ? '-w' : ''), (sh) => {
    Object.assign(sh.uniforms, { uLe: on.legs }); sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vO,vON;'), '#include <begin_vertex>', '#include <begin_vertex>\n vO=position; vON=normal;');
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vO,vON; uniform float uLe; ${NOISE}`);
    // tarczki w poprzek skoku i palców (co 1,2 mm z przodu), z boku drobne łuski
    f = swap(f, '#include <color_fragment>', cere ? '#include <color_fragment>\n diffuseColor.rgb*=mix(1.,.70+.42*vn(vO.xz*2600.)*(.6+.6*vn(vO.xy*900.)),uLe);' : `#include <color_fragment>\n { float l=length(vO)*833., side=1.-smoothstep(.35,.75,max(abs(vON.z),abs(vON.y))); float r=floor(l), f_=fract(l); vec2 q=vec2(atan(vON.x,vON.z)*2.2+.5*mod(r,2.),l*1.6); float d1=smoothstep(0.,.22,f_)*smoothstep(1.,.80,f_), d2=smoothstep(.55,.25,length(fract(q)-.5)); float k=mix(d1,d2,side); vec3 c=diffuseColor.rgb; vec3 g=c*mix(.55,1.12,k)*(.86+.28*h21(vec2(r,3.))); g=mix(g,g*vec3(1.05,.86,.84),vn(vO.zy*600.)*.5); diffuseColor.rgb=mix(c,g,uLe); }`);
    f = swap(f, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,${cere ? '.96' : '.50'},uLe);`); sh.fragmentShader = f;
  });
}

// najniższy punkt tułowia w spoczynku: biodro mniej 37 mm u gołębia
const legTop = (bird) => { const r = bird.rig, L = r.legs[0]; return L.a + L.b + L.c + L.mh - 0.036 * bird.dims.s; };

export function birdLook(bird, on) {
  const done = new Set(), once = (m, f) => { if (!done.has(m)) { done.add(m); f(m); } }, eyes = [];
  bird.group.traverse((o) => {
    if (!o.isMesh) return; const m = o.material;
    if (o.name === 'contour') { skinNormals(o.geometry); once(m, () => feathers(m, on, true, legTop(bird))); }
    else if (o.isInstancedMesh) once(m, () => { translucent(m, { amount: 0.42, tint: [1, 0.95, 0.88] }); feathers(m, on, false); });
    else if (o.name === 'iris') { once(m, () => eye(m, on, false)); eyes.push(o); } else if (o.name === 'pupil') once(m, () => eye(m, on, true));
    else if (['tarsus', 'toes', 'web'].includes(o.name)) once(m, () => scales(m, on, false)); else if (o.name === 'cere') once(m, () => scales(m, on, true));
  });
  // powieki: dwie czasze nieco większe od oka, obracane w osi patrzenia; otwarte zostawiają pełną tęczówkę
  const lidM = new THREE.MeshStandardMaterial({ color: '#7f8893', roughness: 0.65 }), lids = eyes.map((e) => {
    e.geometry.computeBoundingSphere(); const R = e.geometry.boundingSphere.center.y + e.geometry.boundingSphere.radius, r = Math.max(R * 0.5, new THREE.Vector3().fromBufferAttribute(e.geometry.attributes.position, 0).length()) * 1.055, g = new THREE.Group(), p = e.parent, sg = p.position.x > 0 ? 1 : -1, y = new THREE.Vector3(-sg, 0, 0), z = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(y, z);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); const mk = (a, b) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, a, b), lidM); q.castShadow = q.receiveShadow = true; g.add(q); return q; }; p.add(g); return [g, mk(0, Math.PI / 2), mk(Math.PI / 2, Math.PI / 2)];
  });
  const S = { next: 2, k: 0, rnd: 1 };
  const trans = []; done.forEach((m) => { if (m.userData.translucency) trans.push([m, m.userData.translucency.value.clone()]); });
  return {
    update(dt) {
      S.next -= dt; if (S.next < 0) { S.rnd = (S.rnd * 16807) % 2147483647; S.next = 1.4 + 3.2 * (S.rnd / 2147483647); S.k = 1; } S.k = Math.max(0, S.k - dt * 7); const c = Math.sin(Math.min(1, S.k) * Math.PI);
      for (const [g, u, l] of lids) { g.visible = on.eye.value > 0.5; u.rotation.x = -1.08 + 1.18 * c; l.rotation.x = 1.02 - 1.10 * c; }
      for (const [m, v] of trans) m.userData.translucency.value.copy(v).multiplyScalar(on.feathers.value);
    },
    dispose() { lidM.dispose(); for (const [g] of lids) g.children.forEach((q) => q.geometry.dispose()); },
  };
}
