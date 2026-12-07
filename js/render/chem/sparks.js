// Iskry z opiłków żelaza sypanych w płomień (laboratorium chemiczne). Każde ziarno ma średnicę (rozkład
// logarytmiczno-normalny, mediana ok. 80 µm), masę i temperaturę; gaz płomienia (temperatura i prędkość z pola gasAt)
// grzeje je konwekcyjnie (Nu ≈ 2, τ ∝ ρ·cp·d²) i niesie w górę oporem (Stokes), ciężkie spadają. Ziarno rozgrzane
// powyżej temperatury zapłonu płonie (prawo d²: czas spalania ∝ d²) do Fe₃O₄, świecąc barwą ciała doskonale czarnego;
// potem stygnie (konwekcja i promieniowanie). Rysowane jako smugi (droga w czasie naświetlania klatki ok. 1/30 s).
// createSparks(scene) → { sprinkle(pos, grams), update(dt, gasAt, floorY, blocked?) → { burning, oxide, n } }; gasAt(p) → { T, vy }
import * as THREE from '../../../vendor/three/three.module.js';

const RHO = 7870, CP = 450, K_GAS = 0.09, MU = 4e-5, EPS = 0.7, SB = 5.67e-8;
const T_IGN = 700;        // °C — zapłon ziaren ok. 50–150 µm w powietrzu
const T_BURN = 2000;      // °C — płonące ziarno (ciekły tlenek na powierzchni)
const K_BURN = 3e-8;      // m²/s — stała prawa d² (czas spalania t = d² / K)
const MAXN = 500, EXPO = 1 / 30;

// barwa żarzenia (przybliżenie ciała doskonale czarnego, liniowe RGB, jasność rośnie z temperaturą)
function glow(T, out) {
  if (T < 520) return out.set(0, 0, 0);
  const k = Math.min(1, (T - 520) / 1500), b = k ** 1.6 * 3.2;
  return out.set(Math.min(1.6, 0.7 + 1.2 * k) * b, (0.1 + 0.95 * k * k) * b, (0.02 + 0.7 * k ** 3) * b);
}

export function createSparks(scene) {
  const P = [], pos = new Float32Array(MAXN * 6), col = new Float32Array(MAXN * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const lines = new THREE.LineSegments(geo, mat); lines.frustumCulled = false; lines.renderOrder = 18; scene.add(lines);
  const c = new THREE.Vector3();
  let oxide = 0, seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());

  // garść opiłków (g) wysypana nad płomieniem — ziarna o losowych średnicach, aż do wyczerpania masy
  function sprinkle(at, grams) {
    let m = grams / 1000; seed = Math.abs(seed + Math.floor(Math.abs(at.x) * 1e4) + P.length) % 2147483646 + 1;
    while (m > 0 && P.length < MAXN) {
      const d = Math.min(3e-4, Math.max(2.5e-5, 8e-5 * Math.exp(0.55 * gauss()))), mm = RHO * Math.PI * d ** 3 / 6;
      P.push({ p: at.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.006, (rnd() - 0.5) * 0.006, (rnd() - 0.5) * 0.006)), v: new THREE.Vector3((rnd() - 0.5) * 0.15, -0.2 - rnd() * 0.3, (rnd() - 0.5) * 0.15), d, d0: d, m: mm, T: 20, burn: false, done: false, age: -rnd() * 0.6 });
      m -= mm * 25;   // na ekranie co 25. ziarno (reszta drobnicy spada niewidocznie) — liczba smug zostaje czytelna
    }
  }
  function update(dt, gasAt, floorY, blocked = null) {
    let burning = 0;
    const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let s = 0; s < n; s++) for (const q of P) {
      if (q.age < 0) { q.age += h; continue; }
      q.age += h;
      const g = gasAt(q.p), TK = q.T + 273.15;
      // opór (Stokes) względem gazu i grawitacja
      const tv = RHO * q.d * q.d / (18 * MU);
      q.v.x += (-q.v.x / tv) * h; q.v.z += (-q.v.z / tv) * h; q.v.y += ((g.vy - q.v.y) / tv - 9.81) * h;
      q.p.addScaledVector(q.v, h);
      // ciepło: konwekcja z gazu, promieniowanie, spalanie
      const A = Math.PI * q.d * q.d, hc = 2 * K_GAS / q.d;
      let Q = hc * A * (g.T - q.T) - EPS * SB * A * (TK ** 4 - 293 ** 4);
      if (!q.burn && !q.done && q.T > T_IGN) q.burn = true;
      if (q.burn) {
        const dd = K_BURN / (2 * q.d) * h; q.d = Math.max(0, q.d - dd);   // d² maleje liniowo w czasie
        q.T += (T_BURN - q.T) * Math.min(1, h / 0.01); Q = 0;
        if (q.d < q.d0 * 0.35) { q.burn = false; q.done = true; oxide += q.m / 0.05585 / 3; q.d = q.d0 * 0.75; }   // reszta: kulka tlenku Fe₃O₄
      }
      q.T += Q * h / (RHO * Math.PI * q.d0 ** 3 / 6 * CP);
    }
    // smugi: odcinek wzdłuż prędkości (droga w czasie naświetlania)
    let o = 0; const tmp = new THREE.Vector3();
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i];
      if (q.p.y < floorY || q.age > 6 || q.done && q.T < 500 || blocked && blocked(q.p)) { P.splice(i, 1); continue; }   // spadło, zgasło albo uderzyło w siatkę
      if (q.age < 0) continue;
      if (q.burn) burning++;
      glow(q.T, c); if (c.x + c.y + c.z < 0.01) continue;
      tmp.copy(q.v).multiplyScalar(EXPO);
      pos.set([q.p.x, q.p.y, q.p.z, q.p.x - tmp.x, q.p.y - tmp.y, q.p.z - tmp.z], o * 6);
      col.set([c.x, c.y, c.z, c.x * 0.25, c.y * 0.2, c.z * 0.15], o * 6); o++;
    }
    geo.setDrawRange(0, o * 2); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    lines.visible = o > 0;
    const ox = oxide; oxide = 0;
    return { burning, oxide: ox, n: P.length };
  }
  return { sprinkle, update, lines };
}
