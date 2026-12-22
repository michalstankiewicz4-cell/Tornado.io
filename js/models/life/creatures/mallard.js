/* LifeKit — kaczka krzyżówka (Anas platyrhynchos), kaczor w szacie godowej: dane gatunku dla BirdKit
   (js/models/life/birdkit.js). Właściciel, 2026-12-22: „jakiś gryzoń, kura, i jeszcze jakiś ptak”. Liczby, źródła
   i założenia: docs/labs/mallard.md. Długości w jednostkach wielkości gołębia: metry = wartość · u. */
import { THREE } from '../../../core/three-global.js';
import { BirdKit } from '../birdkit.js';
const hex = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = { back: hex("#7b7066"), flank: hex("#c3c1bc"), belly: hex("#d2cfc9"), breast: hex("#54301f"), white: hex("#efece6"), head: hex("#10201a"), black: hex("#15161a") }, u = 1.46;

export const MALLARD = {
  id: "mallard", name: "Kaczka krzyżówka (kaczor)", blurb: "Anas platyrhynchos, kaczor.", u, density: 900, massX: 0.09,
  hip: 0.080,
  leg: { a: 0.036, b: 0.057, c: 0.0316, mh: 0.0040, xN: 0.021, hx: 0.023 }, arm: { h: 0.058, u: 0.052, m: 0.052 }, thigh: [0.0090, 0.0115, 0.0100, 0.0056, 0.0034],
  nb: [0.012, 0.066], nk: [0.046, 0.086], nh: [0.079, 0.099], SH: [0.027, 0.018, 0.045], inset: [0.055, 0.072, 0.086, 0.099],
  body: [
    [-0.0820, 0.0170, 0.0070, 0.0044, { root: 1 }], [-0.0680, 0.0130, 0.0166, 0.0114, { root: 1 }], [-0.0450, 0.0045, 0.0262, 0.0197, { root: 1 }], [-0.0140, -0.0030, 0.0319, 0.0254, { root: 0.8, ribs: 0.2 }],
    [0.0160, -0.0045, 0.0333, 0.0273, { root: 0.3, ribs: 0.7 }], [0.0440, -0.0010, 0.0302, 0.0262, { root: 0.35, ribs: 0.65 }], [0.0640, 0.0095, 0.0253, 0.0234, { root: 0.75, neck1: 0.25 }], [0.0780, 0.0260, 0.0187, 0.0187, { root: 0.25, neck1: 0.75 }],
    [0.0860, 0.0440, 0.0158, 0.0162, { neck1: 0.55, neck2: 0.45 }], [0.0925, 0.0620, 0.0138, 0.0142, { neck1: 0.1, neck2: 0.9 }], [0.0985, 0.0760, 0.0124, 0.0128, { neck2: 0.5, head: 0.5 }], [0.1015, 0.0850, 0.0110, 0.0112, { head: 1 }],
  ],
  head: [[-0.0150, 0.0040, 0.0055, 0.0060], [-0.0105, 0.0058, 0.0098, 0.0110], [-0.0030, 0.0076, 0.0118, 0.0134], [0.0055, 0.0076, 0.0118, 0.0130], [0.0130, 0.0056, 0.0098, 0.0104], [0.0195, 0.0030, 0.0078, 0.0076], [0.0235, 0.0014, 0.0066, 0.0058]],
  eye: { at: [0.0108, 0.0105, 0.0080], r: 0.0033, gap: 0.0042, iris: "#3a2114", ring: "#16241d" }, billTip: 0.0560, billLen: 0.0350,
  foot: { color: "#d8702a", claw: "#3a2c22", web: true, r: [0.0032, 0.0028, 0.0025, 0.0020, 0.0015], toes: [[0.46, 0.030], [0.02, 0.034], [-0.46, 0.029], [Math.PI - 0.15, 0.009, 0.004]] },
  zone(o, { x, y, z, up, side, r }) {
    const c = o.c, f = z + y * 0.45; c.copy(C.belly).lerp(C.flank, sm(-0.75, -0.3, up)).lerp(C.back, sm(0.15, 0.55, up)); o.k = up > -0.7 ? 9 : 0;
    const br = sm(0.040, 0.048, f) * (1 - sm(0.0, 0.3, up) * (1 - sm(0.055, 0.066, z))); if (br > 0.5) o.k = 0; c.lerp(C.breast, br);
    if (z < -0.040) { const q = sm(-0.046, -0.052, z); c.lerp(C.black, q); if (q > 0.5) o.k = 0; }   // kuper i pokrywy podogonowe czarne
    if (y > 0.028 && z > 0.06) { const w = y + 0.25 * (z - 0.085); c.lerp(C.white, sm(0.0405, 0.0415, w)); const g = sm(0.0465, 0.0475, w); if (g > 0.5) { c.copy(C.head); o.iri = 0.62 + 0.28 * r(); } }   // biała obroża, nad nią zielona głowa
    const small = sm(0.050, 0.095, z + Math.max(0, y) * 0.3); o.len = lerp(0.0170, 0.0072, small); o.w = lerp(0.0120, 0.0056, small);
  },
  headZone(o, { z, r }) { const q = sm(-0.006, 0.020, z); o.c.copy(C.head); o.iri = 0.62 + 0.28 * r(); o.len = lerp(0.0062, 0.0030, q); o.w = lerp(0.0044, 0.0026, q); },
  legZone(o, { y }) { const q = sm(0.02, 0.05, y + 0.080); o.c.copy(C.flank); o.k = 9; o.len = lerp(0.0065, 0.012, q); o.w = lerp(0.0045, 0.008, q); },
  wing: { cov: "#8a8078", hand: "#857b73", primC: "#7d736b", secC: "#8a8078", tertC: "#94867a", prim: [0.098, 0.102, 0.107, 0.112, 0.118, 0.124, 0.131, 0.138, 0.142, 0.137], primW: [0.025, 0.018], sec: [10, 0.086, 0.084, 0.026], tert: [4, 0.104, 0.086, 0.026],
    wrap: { hw: 0.0352, zc: 0.012, zr: 0.118, back: 0.0170, yc: -0.002, yr: 0.033 } },
  tail: { n: 16, len: 0.060, w: 0.020, at: [0.015, -0.072], color: "#d9d5cd", outer: false, prof: "prim" },
  film: [640, 640],
  // 2 — lusterko: niebieskofioletowe pole, czarny i biały brzeg; 3 — biały i czarny pas przed lusterkiem; 9 — drobne faliste prążki
  glsl: `    if (k == 9.0 || k == 7.0) c = mix(c, c * 0.62, smoothstep(0.0, 0.8, sin(y * (k == 7.0 ? 190.0 : 44.0) + 1.4 * sin(x * 7.0))) * (k == 7.0 ? 0.35 : 0.75));
    if (k == 1.0) c = mix(c, c * 0.62, smoothstep(0.3, 0.9, y + 0.2 * x));
    if (k == 2.0) { c = mix(c, mix(vec3(0.030, 0.060, 0.42), vec3(0.16, 0.05, 0.42), smoothstep(0.55, 0.85, y)), smoothstep(0.44, 0.48, y)); c = mix(c, dark, smoothstep(0.82, 0.84, y)); c = mix(c, vec3(0.85), smoothstep(0.90, 0.92, y)); }
    if (k == 3.0) { c = mix(c, vec3(0.85), smoothstep(0.70, 0.74, y)); c = mix(c, dark, smoothstep(0.86, 0.89, y)); }
    if (k == 5.0) c = mix(c, c * 0.55, 1.0 - smoothstep(0.1, 0.5, abs(x)));
    if (!gl_FrontFacing && k > 0.5 && k < 5.0) c = mix(vec3(0.72, 0.72, 0.71), c, k == 1.0 ? 0.35 * smoothstep(0.4, 1.0, y) : 0.04);`,
  beak({ H, st, q, add, phys, hex, THREE, S }) {
    const bill = phys("bill", { color: hex("#b9a93a"), roughness: 0.42, clearcoat: 0.3 }), nail = phys("nail", { color: hex("#1d1b16"), roughness: 0.4 });
    add(H, st([q(0.0195, 0.0036, 0.0066, 0.0054, 0.0030), q(0.0260, 0.0024, 0.0062, 0.0046, 0.0022), q(0.0340, 0.0004, 0.0062, 0.0030, 0.0017), q(0.0430, -0.0008, 0.0070, 0.0019, 0.0014), q(0.0510, -0.0010, 0.0066, 0.0014, 0.0012), q(0.0550, -0.0014, 0.0036, 0.0009, 0.0009)], { seg: 24 }), bill, "bill");
    add(H, st([q(0.0190, -0.0014, 0.0058, 0.0016, 0.0020), q(0.0300, -0.0022, 0.0054, 0.0012, 0.0014), q(0.0430, -0.0026, 0.0060, 0.0009, 0.0010), q(0.0505, -0.0026, 0.0054, 0.0008, 0.0008), q(0.0535, -0.0026, 0.0028, 0.0006, 0.0006)], { seg: 24 }), bill, "bill-lower");
    const n = new THREE.SphereGeometry(1, 14, 10); n.scale(S(0.0022), S(0.0011), S(0.0024)); add(H, n, nail, "nail").position.set(0, S(-0.0010), S(0.0538));
    for (const sg of [1, -1]) { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(S(0.0008), S(0.0007), S(0.0020)); add(H, g, nail, "nostril").position.set(sg * S(0.0034), S(0.0054), S(0.0270)); }
  },
  // zawinięte pióra nad ogonem — tylko kaczor
  extra({ st, S, add, phys, hex, B }) {
    const black = phys("curl", { color: hex("#14171a"), roughness: 0.5 });
    for (const [x, k] of [[0.0042, 1], [-0.0042, 1], [0.0016, 0.82], [-0.0016, 0.82]]) { const P = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * t * 4.2, R = 0.0085 * k; P.push({ p: [S(x * (1 + t)), S(0.0050 + (t < 0.35 ? 0.004 * t : 0.0014 + R * (1 - Math.cos(a - 0.51)))), S(-0.004 - 0.030 * k * Math.min(t, 0.35) / 0.35 * 0.8 - (t > 0.35 ? R * Math.sin(a - 0.51) : 0))], rx: S(0.0046 * k * (1 - 0.55 * t)), f: S(0.0005), b: S(0.0005), n: 2 }); } add(B.tail, st(P, { seg: 12, steps: 2, front: [0, 1, 0] }), black, "curl"); }
  },
  pose: { stand: 9, walk: 6, peck: -20, peckDrop: 0.008, headStand: [0.022, 0.080], headWalk: [0.026, 0.077], headFly: [0.060, 0.030, 0.070, 0.016], peckHead: [0.052, 0.054, 0.084, 0.044], peckTilt: 0.95, footZ: 0.010, lift: 0.018, tuck: [-0.026, -0.016], roll: 0.11, fan: 8, wf: [8, 9.5], slowV: [9, 15], bob: false, float: 0.016, swimHead: [0.018, 0.078] },
  gait(v) { const f = 1.5 + 4.2 * v, step = v / f; return { f, step, duty: Math.max(0.55, 0.75 - 0.22 * v), hold: 0 }; },
};
BirdKit.register(MALLARD);
