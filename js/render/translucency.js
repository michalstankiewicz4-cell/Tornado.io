// Przeświecanie cienkich rzeczy pod światło (liść, kartka): światło padające na tylną stronę przechodzi przez nią
// i rozprasza się — liść pod słońce świeci żółtozielono, kartka jaśnieje. Dokłada się do światła bezpośredniego
// w RE_Direct_Physical (każde światło: słońce, lampy), więc niesie jego cień: przez grubą bryłę światło nie przejdzie,
// bo jej tylna ściana leży w cieniu przedniej (mapa cieni) — dlatego działa tylko przy włączonych cieniach i na
// siatkach, które cień przyjmują (bez mapy cieni zamknięta bryła świeciłaby od tyłu).
//   translucent(material, { amount, tint }) — amount: ile światła przechodzi (0–1, liść ~0,5, kartka ~0,35), tint:
//   barwa przepuszczonego światła względem koloru powierzchni (liść — bardziej żółty i nasycony)
//   TRANSLUCENCY.value — wspólny przełącznik (1 / 0; opcja gry „translucency”, js/render/game-graphics.js) bez
//   przeliczania shaderów
// Działa z materiałami MeshStandardMaterial / MeshPhysicalMaterial; własny onBeforeCompile materiału zostaje
// (wywoływany przed tym).
import * as THREE from '../../vendor/three/three.module.js';

export const TRANSLUCENCY = { value: 1 };

const ANCHOR = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );';
const ADD = `
	#if defined( USE_SHADOWMAP )
	if ( receiveShadow && uTranslOn > 0.0 ) {
		float back = saturate( dot( geometryNormal, - directLight.direction ) );            // light on the far side
		float through = pow( saturate( dot( geometryViewDir, - directLight.direction ) ), 3.0 );   // seen against the light
		reflectedLight.directDiffuse += directLight.color * material.diffuseContribution * uTransl * ( back * ( 0.6 + 1.4 * through ) ) * RECIPROCAL_PI * uTranslOn;
	}
	#endif`;
let chunk = null;
function physicalChunk() {
  if (chunk) return chunk;
  const s = THREE.ShaderChunk.lights_physical_pars_fragment;
  if (!s.includes(ANCHOR)) { if (window.LabLog) window.LabLog.add('warn', 'translucency: three.js lighting chunk changed — leaves and paper stay opaque'); return (chunk = s); }
  return (chunk = s.replace(ANCHOR, ANCHOR + ADD));
}

export function translucent(m, { amount = 0.5, tint = [1, 1, 1] } = {}) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  const uTransl = { value: new THREE.Vector3(tint[0] * amount, tint[1] * amount, tint[2] * amount) };
  m.userData.translucency = uTransl;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uTransl = uTransl; sh.uniforms.uTranslOn = TRANSLUCENCY;
    sh.fragmentShader = 'uniform vec3 uTransl; uniform float uTranslOn;\n' + sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', physicalChunk());
  };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|transl'; };
  m.needsUpdate = true;
  return m;
}
