// Kadr z obrazu: kamera i przeliczanie punktów obrazu (piksele obrazu 1671 × 941) na punkty świata.
// Każdy przedmiot sceny stoi tam, gdzie na obrazie: podajemy jego miejsce w pikselach i głębokość (albo płaszczyznę,
// na której stoi), a rozmiar z pikseli przez głębokość — dlatego z kamery kadru scena pokrywa się z obrazem 1:1.
import * as THREE from '../../../vendor/three/three.module.js';

export const REF = { w: 1671, h: 941, fov: 40, camY: 8.6, pitch: -0.91 };   // kąt widzenia pionowy (°), wysokość oka (m), pochylenie (°)
const D = Math.PI / 180;
export const F = (REF.h / 2) / Math.tan((REF.fov / 2) * D);              // ogniskowa w pikselach obrazu
export const EYE = new THREE.Vector3(0, REF.camY, 0);
const X = new THREE.Vector3(1, 0, 0);

// kierunek promienia przez piksel (px, py); długość taka, że składowa „w głąb” kamery = 1
export function ray(px, py) {
  return new THREE.Vector3((px - REF.w / 2) / F, (REF.h / 2 - py) / F, -1).applyAxisAngle(X, REF.pitch * D);
}
// punkt na promieniu w głębokości d (m, wzdłuż osi kamery)
export const at = (px, py, d) => EYE.clone().addScaledVector(ray(px, py), d);
// punkt, w którym promień przez piksel trafia w płaszczyznę poziomą y = y0
export function onPlane(px, py, y0 = 0) {
  const r = ray(px, py), t = (y0 - EYE.y) / r.y;
  return EYE.clone().addScaledVector(r, t);
}
// głębokość punktu świata (wzdłuż osi kamery) — do przeliczania pikseli na metry
export function depthOf(p) { return -p.clone().sub(EYE).applyAxisAngle(X, -REF.pitch * D).z; }
export const mpp = (d) => d / F;                                          // metry na piksel w głębokości d
// rozmiar: ile metrów ma odcinek n pikseli w głębokości punktu p
export const size = (n, p) => n * mpp(depthOf(p));
// kąt obrotu wokół pionu, żeby przód (oś +z) patrzył w stronę oka
export const facing = (p, k = 1) => Math.atan2(EYE.x - p.x, EYE.z - p.z) * k;

export function placeCamera(camera) {
  camera.fov = REF.fov; camera.position.copy(EYE);
  camera.rotation.set(REF.pitch * D, 0, 0, 'YXZ'); camera.updateProjectionMatrix();
}
