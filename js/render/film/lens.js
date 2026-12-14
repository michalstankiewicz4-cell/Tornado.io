// LensKit — obiektyw i migawka kamery filmowej w liczbach z optyki (1 jednostka = 1 m, ogniskowe i sensor w mm).
// Kąt widzenia z ogniskowej i szerokości sensora, krążek rozproszenia (CoC), głębia ostrości (bliska i daleka granica
// ostrości, odległość hiperfokalna), czas otwarcia z kąta migawki. Wzory soczewki cienkiej, jak w tabelach operatorów.
// Używa: js/render/film/shoot.js (podklatki) i laboratorium kamery filmowej (labs/film-camera.html).

// sensory (szerokość × wysokość obszaru zdjęciowego w mm; coc — dopuszczalny krążek rozproszenia, ok. przekątnej / 1500)
export const SENSORS = {
  s35: { label: 'Super 35', w: 24.89, h: 18.66, coc: 0.025 },
  ff: { label: 'Pełna klatka (VistaVision)', w: 36, h: 24, coc: 0.03 },
  s16: { label: 'Super 16', w: 12.52, h: 7.41, coc: 0.015 },
  m43: { label: 'Mikro 4/3', w: 17.3, h: 13, coc: 0.015 },
  imax: { label: 'IMAX 70 mm', w: 70.41, h: 52.63, coc: 0.06 },
};
// proporcje kadru (szerokość : wysokość)
export const ASPECTS = { '2.39': { label: '2,39 : 1 (anamorfik, kino)', a: 2.39 }, '1.85': { label: '1,85 : 1 (kino, płaski)', a: 1.85 }, '16:9': { label: '16 : 9 (telewizja)', a: 16 / 9 }, '4:3': { label: '4 : 3 (stare kino)', a: 4 / 3 } };
// typowe obiektywy stałoogniskowe (mm) i przysłony (pełne działki)
export const PRIMES = [14, 18, 24, 35, 50, 85, 135, 200, 300];
export const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22];

// kąt widzenia (radiany) wzdłuż boku sensora o długości s (mm) przy ogniskowej f (mm), ostrość na nieskończoność
export const fov = (f, s) => 2 * Math.atan(s / (2 * f));
// szerokość kadru na sensorze przy danej proporcji: kadr wycięty z sensora (pełna szerokość albo pełna wysokość)
export function frameOnSensor(sensor, aspect) {
  const w = Math.min(sensor.w, sensor.h * aspect);
  return { w, h: w / aspect };
}
// odległość hiperfokalna (m): ostrość na nią daje ostry obraz od jej połowy do nieskończoności
export const hyperfocal = (f, N, c) => (f * f / (N * c) + f) / 1000;
// granice głębi ostrości (m) przy ostrości na s (m); far = Infinity za hiperfokalną
export function depthOfField(f, N, c, s) {
  const H = hyperfocal(f, N, c), fm = f / 1000;
  const near = s * (H - fm) / (H + s - 2 * fm), far = s >= H ? Infinity : s * (H - fm) / (H - s);
  return { near: Math.max(0, near), far, H };
}
// średnica krążka rozproszenia na sensorze (mm) dla punktu w odległości d (m) przy ostrości na s (m)
export function blurCircle(f, N, s, d) {
  const fm = f / 1000, A = fm / N;   // średnica otworu przysłony (m)
  return Math.abs(A * fm * (d - s) / (d * (s - fm))) * 1000;
}
// średnica otworu przysłony w metrach (krążek, z którego podklatki biorą punkty)
export const apertureDiameter = (f, N) => f / 1000 / N;
// czas otwarcia (s) z kąta migawki: 180° przy 24 kl./s → 1/48 s
export const exposureTime = (angle, fps) => Math.max(0, Math.min(360, angle)) / 360 / fps;
// zapis czasu jak na kamerze: 1/48 s
export const shutterText = (sec) => (sec <= 0 ? '—' : sec >= 1 ? `${sec.toFixed(1)} s` : `1/${Math.round(1 / sec)} s`);
