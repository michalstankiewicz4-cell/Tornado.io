// RigKit — skąd patrzy kamera filmowa: statyw, wózek na szynach, kran, dron, z ręki, auto z kamerą obok, kamera na
// masce i oczy kierowcy. Każde ujęcie to funkcja czasu: pose(t, ctx, P) → { position, quaternion } — bez pamięci
// i wygładzania między klatkami, więc każda podklatka (js/render/film/shoot.js) dostaje dokładną pozycję w swojej chwili.
// ctx: { subject(t) → { position, forward } — śledzony obiekt w chwili t (pozycja środka, kierunek jazdy),
//        body — Object3D, do którego przypina się kamera na pojeździe (jego macierz świata już w chwili t),
//        eye, seatLook — oczy i punkt patrzenia kierowcy w układzie nadwozia }.
// P: parametry ujęcia (RIGS[id].params: [klucz, opis, min, max, krok, domyślnie, jednostka]).
// focusAt(t, ctx, P, pose) — odległość ostrości przy śledzeniu, gdy ujęcie ma własną (kamera na aucie: kierowca albo droga);
// bez niej śledzenie ostrzy na śledzony obiekt.
import * as THREE from '../../../vendor/three/three.module.js';
import { cachedPath } from './path.js';

const UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// kamera w eye patrzy na target, obrót wokół osi patrzenia o roll (radiany, + w lewo)
export function lookPose(eye, target, roll = 0, out = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() }) {
  out.position.copy(eye);
  M.lookAt(eye, target, UP); out.quaternion.setFromRotationMatrix(M);
  if (roll) out.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
  return out;
}
// drżenie ręki: suma kilku sinusów o niewspółmiernych częstotliwościach (bez losowania — ta sama chwila, ten sam obraz)
export function shake(t, f = 1, seed = 0) {
  const s = (a, b, c) => Math.sin(t * f * a + seed * 1.7 + b) * c;
  return [s(1.13, 0.3, 0.55) + s(2.71, 1.1, 0.3) + s(5.3, 2.0, 0.15), s(0.87, 2.4, 0.5) + s(2.29, 0.7, 0.32) + s(6.1, 1.3, 0.18), s(0.61, 4.1, 0.6) + s(1.9, 3.3, 0.4)];
}
// boczna strona drogi: −X (prawa strona jezdni przy jeździe w +Z)
export const RIGS = {
  free: { label: 'Wolna (orbita)', note: 'Kamera do rozglądania się: przeciągnij — obrót wokół auta, kółko — odległość. Bez ruchu własnego.',
    params: [] },
  tripod: { label: 'Statyw', note: 'Kamera na statywie przy drodze. Z panoramą obraca się za autem (głowica płynna), bez niej auto przejeżdża przez nieruchomy kadr.',
    params: [['side', 'Od osi drogi', -30, 30, 0.5, -9, 'm'], ['height', 'Wysokość', 0.3, 6, 0.1, 1.5, 'm'], ['at', 'Miejsce przy drodze', -800, 800, 1, 0, 'm'], ['pan', 'Panorama za autem', 0, 1, 1, 1, '']],
    pose(t, c, P) { const e = V.set(P.side, P.height, P.at), s = c.subject(t); return lookPose(e, P.pan ? W.copy(s.position) : W.set(0, P.height * 0.6, P.at)); } },
  dolly: { label: 'Wózek (dolly)', note: 'Wózek na szynach równoległych do drogi: rusza, gdy auto się zbliża, i jedzie za nim do końca toru.',
    params: [['side', 'Od osi drogi', -20, 20, 0.5, -6, 'm'], ['height', 'Wysokość', 0.3, 3, 0.1, 1.2, 'm'], ['at', 'Środek toru', -800, 800, 1, 0, 'm'], ['length', 'Długość toru', 2, 40, 1, 12, 'm']],
    pose(t, c, P) { const s = c.subject(t), z = P.at + clamp((s.position.z - P.at) * 0.5, -P.length / 2, P.length / 2); return lookPose(V.set(P.side, P.height, z), s.position); } },
  crane: { label: 'Kran (wysięgnik)', note: 'Kamera na końcu wysięgnika: gdy auto przejeżdża, ramię podnosi się od drogi wysoko w górę.',
    params: [['side', 'Od osi drogi', -30, 30, 0.5, -8, 'm'], ['at', 'Miejsce', -800, 800, 1, 0, 'm'], ['arm', 'Długość ramienia', 2, 15, 0.5, 7, 'm'], ['column', 'Kolumna', 0.5, 4, 0.1, 1.6, 'm']],
    pose(t, c, P) {
      const s = c.subject(t), k = smooth((s.position.z - P.at + 30) / 70), el = -0.15 + 1.15 * k;   // kąt ramienia od poziomu
      return lookPose(V.set(P.side + Math.sign(P.side || 1) * P.arm * Math.cos(el) * 0.3, P.column + P.arm * Math.sin(el), P.at - P.arm * Math.cos(el) * 0.6), s.position);
    } },
  drone: { label: 'Dron', note: 'Dron leci za autem i nad nim, powoli okrążając je w bok; patrzy przed maskę.',
    params: [['height', 'Wysokość lotu', 3, 120, 1, 22, 'm'], ['dist', 'Odległość', 5, 150, 1, 28, 'm'], ['orbit', 'Okrążanie', -20, 20, 0.5, 4, '°/s'], ['angle', 'Kierunek na starcie', -180, 180, 5, -160, '°']],
    pose(t, c, P) {
      const s = c.subject(t), a = (P.angle + P.orbit * t) * Math.PI / 180;
      const e = V.set(s.position.x + Math.sin(a) * P.dist, s.position.y + P.height, s.position.z + Math.cos(a) * P.dist);
      return lookPose(e, W.copy(s.position).addScaledVector(s.forward, 8));
    } },
  handheld: { label: 'Z ręki', note: 'Operator stoi przy drodze z kamerą na ramieniu i odwraca się za autem; obraz lekko pływa i drży.',
    params: [['side', 'Od osi drogi', -30, 30, 0.5, -4.5, 'm'], ['at', 'Miejsce', -800, 800, 1, 6, 'm'], ['amount', 'Drżenie', 0, 3, 0.05, 0.8, '°'], ['freq', 'Tempo drżenia', 0.2, 3, 0.05, 1, '×']],
    pose(t, c, P) {
      const s = c.subject(t), [a, b, r] = shake(t, P.freq), d = P.amount * Math.PI / 180;
      const e = V.set(P.side + a * 0.03 * P.amount, 1.62 + b * 0.02 * P.amount, P.at + r * 0.02 * P.amount);
      const p = lookPose(e, s.position, r * d * 0.6);
      return p.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(b * d, a * d, 0, 'YXZ'))), p;
    } },
  tracking: { label: 'Z auta obok', note: 'Kamera na drugim aucie jadącym równo obok (ujęcie „tracking”): tło ucieka, auto zostaje w kadrze.',
    params: [['side', 'Odstęp w bok', -15, 15, 0.25, 8.5, 'm'], ['height', 'Wysokość', 0.3, 3, 0.05, 1.2, 'm'], ['lead', 'Przed / za autem', -10, 10, 0.25, 0.8, 'm'], ['aim', 'Celowanie przed środek', -4, 4, 0.1, 0.4, 'm']],
    pose(t, c, P) {
      const s = c.subject(t), side = W.crossVectors(UP, s.forward).normalize();   // w lewo względem jazdy
      const e = V.copy(s.position).addScaledVector(side, P.side).addScaledVector(s.forward, P.lead); e.y = P.height;
      return lookPose(e, W.copy(s.position).addScaledVector(s.forward, P.aim).setY(0.75));
    } },
  hood: { label: 'Na masce', note: 'Kamera przykręcona do maski (przyssawka): patrzy przez przednią szybę na kierowcę (albo na pasażera, gdy stoi po jego stronie, x < 0) albo przed auto. Rusza się razem z nadwoziem.',
    params: [['back', 'Na kierowcę', 0, 1, 1, 1, ''], ['x', 'W bok od środka', -0.6, 0.6, 0.02, 0.18, 'm'], ['z', 'Wzdłuż maski', 0.9, 2.1, 0.02, 1.55, 'm']],
    pose(t, c, P) {
      // na kierowcę albo — gdy kamera stoi po stronie pasażera (x < −5 cm) — na pasażera (oczy w lustrzanym miejscu)
      const b = c.body.matrixWorld, e = V.set(P.x, 0.98, P.z).applyMatrix4(b), ex = P.x < -0.05 ? -Math.abs(c.eye.x) : c.eye.x;
      const tg = P.back ? W.set(ex, c.eye.y, c.eye.z).applyMatrix4(b) : W.set(P.x, 0.9, P.z + 20).applyMatrix4(b);
      return lookPose(e, tg);
    },
    focusAt(t, c, P, p) { return P.back ? V.set(P.x < -0.05 ? -Math.abs(c.eye.x) : c.eye.x, c.eye.y, c.eye.z).applyMatrix4(c.body.matrixWorld).distanceTo(p.position) : 25; } },
  path: { label: 'Po ścieżce (dron, steadicam)', note: 'Kamera leci po ścieżce przez punkty (krzywa Catmulla–Roma mierzona długością łuku): postęp 0…1 to miejsce na ścieżce — w studiu domyślnie od początku do końca ujęcia albo z klatek kluczowych. Punkty w świecie albo względem auta (x — w lewo od auta, y — w górę, z — do przodu).',
    params: [['progress', 'Postęp na ścieżce', 0, 1, 0.01, 0, ''], ['car', 'Względem auta', 0, 1, 1, 1, ''], ['aim', 'Patrz na auto', 0, 1, 1, 1, '']],
    pose(t, c, P) {
      const pts = Array.isArray(P.points) && P.points.length >= 2 ? P.points : PATH_DEFAULT, path = cachedPath(pts);
      const q = path.at(clamp(P.progress, 0, 1) * path.length), s = c.subject(t), e = new THREE.Vector3();
      let tg;
      if (P.car) {
        const f = s.forward, side = new THREE.Vector3().crossVectors(UP, f).normalize();
        const map = (v, out) => out.copy(s.position).setY(0).addScaledVector(side, v.x).addScaledVector(UP, v.y).addScaledVector(f, v.z);
        map(q.position, e); tg = P.aim ? s.position.clone() : map(q.position.clone().addScaledVector(q.tangent, 5), new THREE.Vector3());
      } else { e.copy(q.position); tg = P.aim ? s.position.clone() : q.position.clone().addScaledVector(q.tangent, 5); }
      return lookPose(e, tg);
    } },
  pov: { label: 'Oczy kierowcy', note: 'Z miejsca kierowcy: przed nami deska, kierownica i droga przez szybę. Rusza się razem z nadwoziem.',
    params: [['look', 'Spojrzenie w bok', -60, 60, 1, 0, '°'], ['down', 'W dół', -10, 30, 1, 6, '°']],
    pose(t, c, P) {
      const b = c.body.matrixWorld, e = V.copy(c.eye).applyMatrix4(b), a = P.look * Math.PI / 180, d = P.down * Math.PI / 180;
      const tg = W.set(c.eye.x + Math.sin(a) * 10, c.eye.y - Math.tan(d) * 10, c.eye.z + Math.cos(a) * 10).applyMatrix4(b);
      return lookPose(e, tg);
    },
    focusAt: () => 25 },   // ostrość na drogę przed autem
};
export const RIG_IDS = Object.keys(RIGS);
// ścieżka domyślna (względem auta): od tyłu z lewej, nad dachem, przed maskę i na prawy bok
export const PATH_DEFAULT = [[6, 2.5, -14], [9, 4, -4], [6, 6, 8], [-2, 5, 14], [-9, 3, 6]];
export const rigDefaults = (id) => Object.fromEntries((RIGS[id].params || []).map((p) => [p[0], p[5]]));
