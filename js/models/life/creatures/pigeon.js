/* LifeKit — gołąb skalny (miejski), Columba livia, dorosły: dane gatunku dla BirdKit (js/models/life/birdkit.js).
   Właściciel, 2026-12-22: „może teraz ptaka, chyba gołąb”. Liczby, źródła i założenia: docs/labs/pigeon.md. Wymiary
   w metrach (gołąb jest miarą zestawu: u = 1), y i z tułowia liczone od stawu biodrowego. */
import { THREE } from '../../../core/three-global.js';
import { BirdKit } from '../birdkit.js';
const hex = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = { mantle: hex("#98a1ad"), head: hex("#4d5662"), breast: hex("#6f7885"), belly: hex("#9aa2ad"), rump: hex("#eceeef"), upt: hex("#7e8894"), neck: hex("#2b3038") };

export const PIGEON = {
  id: "pigeon", name: "Gołąb skalny (dorosły)", blurb: "Columba livia, dorosły.", u: 1, density: 900, massX: 0.030,
  hip: 0.092,
  // długości kości: łokciowa 53,8 mm i skok 32 mm z pomiarów, pozostałe — założenie z proporcji gołębia
  leg: { a: 0.040, b: 0.057, c: 0.031, mh: 0.0045, xN: 0.017, hx: 0.017 }, arm: { h: 0.045, u: 0.054, m: 0.058 }, thigh: [0.0085, 0.0105, 0.0092, 0.0052, 0.0030],
  nb: [0.012, 0.064], nk: [0.036, 0.089], nh: [0.060, 0.115], SH: [0.019, 0.019, 0.043], inset: [0.055, 0.075, 0.098, 0.112],
  // przekroje tułowia i szyi: z, y, połowa szerokości, połowa wysokości, kości
  body: [
    [-0.0660, 0.0060, 0.0071, 0.0046, { root: 1 }],
    [-0.0540, 0.0040, 0.0141, 0.0104, { root: 1 }],
    [-0.0360, 0.0000, 0.0212, 0.0179, { root: 1 }],
    [-0.0120, -0.0030, 0.0270, 0.0249, { root: 0.8, ribs: 0.2 }],
    [0.0140, -0.0050, 0.0299, 0.0295, { root: 0.3, ribs: 0.7 }],
    [0.0380, -0.0030, 0.0291, 0.0299, { root: 0.3, ribs: 0.7 }],
    [0.0580, 0.0040, 0.0249, 0.0262, { root: 0.75, neck1: 0.25 }],
    [0.0740, 0.0160, 0.0216, 0.0225, { root: 0.35, neck1: 0.65 }],
    [0.0870, 0.0310, 0.0178, 0.0185, { neck1: 0.65, neck2: 0.35 }],
    [0.0990, 0.0440, 0.0142, 0.0150, { neck1: 0.15, neck2: 0.85 }],
    [0.1090, 0.0550, 0.0122, 0.0128, { neck2: 0.6, head: 0.4 }],
    [0.1160, 0.0620, 0.0108, 0.0112, { head: 1 }],
  ],
  head: [[-0.0120, 0.0030, 0.0050, 0.0055], [-0.0085, 0.0045, 0.0088, 0.0098], [-0.0020, 0.0060, 0.0107, 0.0120], [0.0050, 0.0062, 0.0107, 0.0118], [0.0115, 0.0050, 0.0090, 0.0098], [0.0170, 0.0030, 0.0065, 0.0070], [0.0205, 0.0018, 0.0044, 0.0046]],
  eye: { at: [0.0098, 0.0072, 0.0062], r: 0.0036, gap: 0.0046, iris: "#d9541a", ring: "#8d97a3" }, billTip: 0.039, billLen: 0.0185,
  foot: { color: "#b5493f", claw: "#2a2625", r: [0.0025, 0.0023, 0.0022, 0.0018, 0.0014], toes: [[0.52, 0.023], [0.02, 0.029], [-0.50, 0.022], [Math.PI - 0.12, 0.013]] },
  zone(o, { y, z, up, r }) {
    const c = o.c; c.copy(C.belly).lerp(C.mantle, sm(-0.1, 0.5, up)); const nn = sm(0.066, 0.080, z + y * 0.35), br = sm(0.030, 0.056, z - y * 0.2);
    c.lerp(C.breast, br * (1 - sm(0.2, 0.6, up))); c.lerp(C.neck, nn); c.lerp(C.head, sm(0.040, 0.050, y));
    // szyja: górą pióra zielone (warstwa 595 nm), dołem fioletowe (530 nm)
    const gl = nn * (1 - sm(0.040, 0.052, y)); if (gl > 0.05) { const purple = y - up * 0.006 + (r() - 0.5) * 0.008 < 0.020 ? 1 : 0; o.iri = purple + Math.min(0.85, gl * (0.55 + 0.35 * r())); }
    const rump = sm(0.35, 0.7, up); if (z < -0.018) c.lerp(C.rump, rump * sm(-0.018, -0.024, z) * (1 - sm(-0.046, -0.052, z))).lerp(C.upt, sm(-0.046, -0.054, z));
    const small = sm(0.055, 0.105, z + Math.max(0, y) * 0.3); o.len = lerp(0.0175, 0.0088, small); o.w = lerp(0.0125, 0.0066, small);
  },
  headZone(o, { z }) { const q = sm(-0.004, 0.018, z); o.c.copy(C.head); o.len = lerp(0.0066, 0.0030, q); o.w = lerp(0.0046, 0.0026, q); },
  legZone(o, { y }) { const q = sm(0.02, 0.05, y + 0.092); o.c.copy(C.belly).multiplyScalar(0.92); o.len = lerp(0.0065, 0.012, q); o.w = lerp(0.0045, 0.008, q); },
  // skrzydło: długości lotek dłoni od wewnętrznej; [liczba, długość pierwszej, ostatniej, szerokość]
  wing: { cov: "#98a1ad", hand: "#959ea9", primC: "#8f98a3", prim: [0.108, 0.113, 0.119, 0.126, 0.134, 0.143, 0.153, 0.162, 0.167, 0.160], primW: [0.027, 0.021], sec: [9, 0.101, 0.100, 0.030], tert: [3, 0.098, 0.082, 0.032],
    wrap: { hw: 0.0315, zc: 0.022, zr: 0.098, back: 0.0160, yc: -0.004, yr: 0.036 } },
  tail: { n: 12, len: 0.112, w: 0.026, at: [0.006, -0.056], color: "#87919d", outer: true },
  film: [595, 530],
  // wzory piór (k: 1 lotka dłoni, 2 przedramienia, 3 duża pokrywa, 4 pokrywa, 5 sterówka, 6 skrajna sterówka, 7 tertial; y od nasady)
  glsl: `    if (k == 1.0) { c = mix(c, vec3(0.085, 0.088, 0.10), smoothstep(0.25, 0.85, y + 0.25 * x)); }                  // lotka dłoni: ciemnieje ku końcowi i na zewnętrznej chorągiewce
    if (k == 2.0) c = mix(c, dark, smoothstep(0.71, 0.75, y));                                                       // lotka przedramienia: ciemny koniec — tylny pas
    if (k == 7.0) c = mix(c, dark, smoothstep(0.68, 0.72, y) * (1.0 - smoothstep(0.88, 0.92, y)));                   // tertiale: pas i jasny koniec
    if (k == 3.0) c = mix(c, dark, smoothstep(0.50, 0.56, y) * (1.0 - smoothstep(0.90, 0.94, y)));                   // duże pokrywy: przedni pas
    if (k == 5.0 || k == 6.0) { c = mix(c, dark, smoothstep(0.76, 0.79, y) * (1.0 - 0.55 * smoothstep(0.96, 0.98, y))); if (k == 6.0 && x > 0.25) c = mix(c, vec3(0.80), 1.0 - smoothstep(0.74, 0.78, y)); }
    if (!gl_FrontFacing && k > 0.5 && k < 5.0) c = mix(vec3(0.62, 0.64, 0.67), c, k == 1.0 ? 0.45 * smoothstep(0.4, 1.0, y) + 0.1 : k == 2.0 ? 0.35 * smoothstep(0.5, 0.7, y) : 0.05);`,
  beak({ H, st, q, add, phys, hex, THREE, S }) {
    const billM = phys("bill", { color: hex("#33363b"), roughness: 0.42, clearcoat: 0.25 }), cereM = phys("cere", { color: hex("#d9d6d0"), roughness: 0.85 });
    // dziób 18 mm od czoła; szczęka lekko zagięta na końcu
    add(H, st([q(0.0190, 0.0025, 0.0036, 0.0024, 0.0016), q(0.0260, 0.0018, 0.0026, 0.0017, 0.0010), q(0.0325, 0.0014, 0.0021, 0.0018, 0.0010), q(0.0372, 0.0002, 0.0012, 0.0013, 0.0009), q(0.0388, -0.0014, 0.0005, 0.0006, 0.0005)]), billM, "bill");
    add(H, st([q(0.0190, 0.0004, 0.0032, 0.0012, 0.0016), q(0.0270, 0.0004, 0.0023, 0.0010, 0.0013), q(0.0345, 0.0002, 0.0015, 0.0008, 0.0009), q(0.0368, -0.0002, 0.0006, 0.0005, 0.0005)]), billM, "bill-lower");
    for (const sg of [1, -1]) { const g = new THREE.SphereGeometry(1, 16, 12); g.scale(S(0.0019), S(0.0013), S(0.0038)); add(H, g, cereM, "cere").position.set(sg * S(0.0012), S(0.0044), S(0.0222)); }
  },
};
BirdKit.register(PIGEON);
