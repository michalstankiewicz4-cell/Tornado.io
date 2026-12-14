// Światła pojazdów RoadKit — wspólne źródła światła (jak światła nawigacyjne okrętu, js/models/ships-sea/lights.js):
// model podaje tylko miejsce i kierunek, moduł robi światło z jednakowymi parametrami dla całej rodziny. Wszystkie
// zaczynają wyłączone (natężenie 0) — włącza je skrypt „lampy” (js/scripts/lamps.js: kanały lights, busy) albo update()
// modelu; świecące klosze to materiały emisyjne roadMaterials (headlamp, tail, brake, reverse, indicator — materials.js).
//   LIGHT_KINDS — rodzaje: beam (snop reflektorów), search (szperacz — wąski i daleki), work (lampa robocza), cabin (wnętrze)
//   roadLight(parent, kind, { at: [x, y, z], aim: [x, y, z] (cel snopu), name }) → światło (SpotLight z celem albo PointLight)
//   lightsFrom(root, list) — światła z danych modelu: [{ kind, part (nazwa części; brak — korzeń), at, aim, name }]
import * as THREE from '../../../vendor/three/three.module.js';

export const LIGHT_KINDS = {
  beam: { spot: true, color: 0xfff1d6, range: 70, angle: 0.55, penumbra: 0.5, decay: 1.5, name: 'headlight beam', on: 60 },
  search: { spot: true, color: 0xfff4e2, range: 320, angle: 0.13, penumbra: 0.35, decay: 1.6, name: 'searchlight beam', on: 400 },
  work: { spot: false, color: 0xfff4e0, range: 12, decay: 1.5, name: 'work light', on: 4 },
  cabin: { spot: false, color: 0xfff4e0, range: 12, decay: 1.5, name: 'cabin light', on: 2 },
};

export function roadLight(parent, kind, { at = [0, 0, 0], aim = null, name, range, angle, penumbra } = {}) {
  if (!Object.hasOwn(LIGHT_KINDS, kind)) throw new Error(`roadLight: unknown kind "${kind}" (${Object.keys(LIGHT_KINDS).join(', ')})`);
  const k = LIGHT_KINDS[kind];
  const L = k.spot ? new THREE.SpotLight(k.color, 0, range ?? k.range, angle ?? k.angle, penumbra ?? k.penumbra, k.decay) : new THREE.PointLight(k.color, 0, range ?? k.range, k.decay);
  L.name = name || k.name; L.position.set(...at); L.userData.lightKind = kind; L.userData.onIntensity = k.on;
  parent.add(L);
  if (k.spot) { L.target.position.set(...(aim || [at[0], 0, at[2] + 20])); parent.add(L.target); }
  return L;
}

export function lightsFrom(root, list = []) {
  return list.map((d) => {
    const parent = d.part ? root.getObjectByName(d.part) : root;
    if (!parent) throw new Error(`lightsFrom: no part "${d.part}" for light ${d.name || d.kind}`);
    return roadLight(parent, d.kind, d);
  });
}
