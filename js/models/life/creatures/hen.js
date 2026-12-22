/* LifeKit — kura zielononóżka kuropatwiana (Gallus gallus domesticus), dorosła kura: dane gatunku dla BirdKit
   (js/models/life/birdkit.js). Właściciel, 2026-12-22: „jakiś gryzoń, kura, i jeszcze jakiś ptak”. Liczby, źródła
   i założenia: docs/labs/hen.md. Długości w jednostkach wielkości gołębia: metry = wartość · u. */
import { THREE } from '../../../core/three-global.js';
import { BirdKit } from '../birdkit.js';
const hex = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = { back: hex("#7d6546"), breast: hex("#98704f"), belly: hex("#96836a"), neck: hex("#c79a4e"), head: hex("#b07a3c"), skin: hex("#b8382c"), rump: hex("#75603f") }, u = 1.7;

export const HEN = {
  id: "hen", name: "Kura zielononóżka (dorosła)", blurb: "Gallus gallus domesticus, zielononóżka kuropatwiana, kura.", u, density: 900, massX: 0.14,
  hip: 0.116,
  leg: { a: 0.046, b: 0.064, c: 0.047, mh: 0.0045, xN: 0.020, hx: 0.020 }, arm: { h: 0.040, u: 0.041, m: 0.036 }, thigh: [0.0120, 0.0140, 0.0118, 0.0064, 0.0036],
  nb: [0.018, 0.054], nk: [0.052, 0.072], nh: [0.084, 0.084], SH: [0.022, 0.018, 0.036], inset: [0.048, 0.060, 0.072, 0.084],
  body: [
    [-0.0600, 0.0250, 0.0072, 0.0081, { root: 1 }], [-0.0500, 0.0165, 0.0166, 0.0175, { root: 1 }], [-0.0340, 0.0030, 0.0238, 0.0266, { root: 1 }], [-0.0100, -0.0060, 0.0286, 0.0328, { root: 0.8, ribs: 0.2 }],
    [0.0140, -0.0065, 0.0297, 0.0340, { root: 0.3, ribs: 0.7 }], [0.0340, 0.0000, 0.0270, 0.0311, { root: 0.35, ribs: 0.65 }], [0.0500, 0.0130, 0.0221, 0.0248, { root: 0.75, neck1: 0.25 }], [0.0620, 0.0310, 0.0186, 0.0198, { root: 0.25, neck1: 0.75 }],
    [0.0705, 0.0500, 0.0142, 0.0148, { neck1: 0.55, neck2: 0.45 }], [0.0775, 0.0680, 0.0116, 0.0120, { neck1: 0.1, neck2: 0.9 }], [0.0830, 0.0820, 0.0104, 0.0106, { neck2: 0.5, head: 0.5 }], [0.0855, 0.0890, 0.0092, 0.0094, { head: 1 }],
  ],
  head: [[-0.0100, 0.0030, 0.0045, 0.0050], [-0.0070, 0.0042, 0.0078, 0.0086], [-0.0015, 0.0054, 0.0092, 0.0102], [0.0045, 0.0054, 0.0090, 0.0098], [0.0100, 0.0042, 0.0074, 0.0080], [0.0145, 0.0026, 0.0053, 0.0057], [0.0175, 0.0016, 0.0038, 0.0040]],
  eye: { at: [0.0083, 0.0068, 0.0058], r: 0.0028, gap: 0.0040, iris: "#d9761f", ring: "#a8342a" }, billTip: 0.0300, billLen: 0.0125,
  foot: { color: "#7f8c5a", claw: "#b9ad8e", r: [0.0036, 0.0032, 0.0031, 0.0026, 0.0018], toes: [[0.50, 0.027], [0.02, 0.036], [-0.52, 0.025], [Math.PI - 0.25, 0.013, 0.003]] },
  zone(o, { y, z, up, side, r }) {
    const c = o.c; c.copy(C.belly).lerp(C.back, sm(-0.05, 0.45, up)); const br = sm(0.018, 0.042, z) * (1 - sm(0.15, 0.55, up)); c.lerp(C.breast, br * 0.9); c.lerp(C.rump, sm(-0.03, -0.05, z));
    const nn = sm(0.022, 0.036, y - (z < 0.05 ? 0.02 : 0)) * sm(0.040, 0.056, z); c.lerp(C.neck, nn * (0.75 + 0.25 * r())).lerp(C.head, sm(0.070, 0.084, y));
    // szyja: długie wąskie pióra z ciemnym środkiem (k 8); grzbiet i pierś: drobne prążkowanie (k 9)
    o.k = nn > 0.5 ? 8 : up > -0.35 && br < 0.6 ? 9 : up > -0.6 ? 9 : 10; o.len = lerp(lerp(0.0175, 0.0165, nn), 0.0080, sm(0.066, 0.084, y)); o.w = lerp(lerp(0.0130, 0.0062, nn), 0.0045, sm(0.066, 0.084, y));
  },
  headZone(o, { x, y, z, r }) {   // twarz naga, czerwona; czubek i kark w piórach
    const face = sm(-0.001, 0.002, z) * (1 - sm(0.0085, 0.0105, y)); o.c.copy(C.head).lerp(C.skin, face); o.len = lerp(0.0055, 0.0018, face); o.w = lerp(0.0038, 0.0022, face); o.k = face > 0.5 ? 0 : 10;
  },
  legZone(o, { y }) { const q = sm(0.03, 0.07, y + 0.116); o.c.copy(C.belly); o.k = 10; o.len = lerp(0.0075, 0.014, q); o.w = lerp(0.0055, 0.010, q); },
  wing: { cov: "#84694a", hand: "#6e5a42", primC: "#5b4a38", secC: "#735c41", prim: [0.074, 0.078, 0.082, 0.086, 0.090, 0.094, 0.096, 0.095, 0.090, 0.082], primW: [0.027, 0.020], sec: [12, 0.084, 0.078, 0.030], tert: [3, 0.072, 0.062, 0.030], gy: 1.25, covLen: 0.92,
    wrap: { hw: 0.0312, zc: 0.012, zr: 0.090, back: 0.0190, yc: -0.004, yr: 0.037 } },
  tail: { n: 14, len: 0.080, w: 0.027, at: [0.026, -0.052], color: "#3a2f26", tent: 1.18, grad: 0.22, droop: 0.05 },
  film: [595, 530],
  // 8 — pióro szyi: ciemny środek, złoty brzeg; 9 i pokrywy — drobne prążki z jasną stosiną (kuropatwiane); lotki i ogon pieprzone
  glsl: `    float pr = sin(y * (k == 9.0 || k == 4.0 ? 62.0 : 120.0) + 2.4 * sin(x * 4.5 + y * 17.0) + 1.6 * sin(x * 12.0 - y * 9.0)), sp = smoothstep(0.0, 0.7, pr);
    if (k == 8.0) c = mix(c, dark * 1.6, (1.0 - smoothstep(0.20, 0.42, abs(x))) * smoothstep(0.2, 0.45, y) * 0.9);
    if (k == 9.0 || k == 3.0 || k == 4.0 || k == 7.0 || k == 2.0) { c = mix(c, c * 0.42, sp * 0.62); c = mix(c, vec3(0.42, 0.33, 0.21), (1.0 - smoothstep(0.02, 0.07, abs(x))) * 0.35); c = mix(c, c * 1.25, smoothstep(0.88, 0.97, y)); }
    if (k == 10.0) c = mix(c, c * 1.35 + 0.02, (1.0 - smoothstep(0.02, 0.10, abs(x))) * 0.6);
    if (k == 1.0) c = mix(c, c * 0.45, sp * 0.5 * step(x, 0.0));
    if (k == 5.0) c = mix(c, vec3(0.17, 0.11, 0.06), sp * 0.45 * smoothstep(0.35, 0.8, abs(x)));`,
  beak({ H, st, q, add, phys, hex, THREE, S }) {
    const horn = phys("bill", { color: hex("#8a7a55"), roughness: 0.45, clearcoat: 0.2 }), red = phys("comb", { color: hex("#b3281f"), roughness: 0.62, sheen: 0.4, sheenColor: hex("#ff9a8a") });
    add(H, st([q(0.0150, 0.0030, 0.0036, 0.0028, 0.0020), q(0.0205, 0.0030, 0.0029, 0.0025, 0.0014), q(0.0255, 0.0018, 0.0019, 0.0020, 0.0011), q(0.0288, -0.0006, 0.0010, 0.0012, 0.0009), q(0.0299, -0.0024, 0.0004, 0.0005, 0.0005)]), horn, "bill");
    add(H, st([q(0.0145, -0.0004, 0.0032, 0.0014, 0.0016), q(0.0205, -0.0004, 0.0023, 0.0012, 0.0013), q(0.0260, -0.0008, 0.0012, 0.0009, 0.0008), q(0.0276, -0.0010, 0.0005, 0.0005, 0.0004)]), horn, "bill-lower");
    // grzebień pojedynczy, 5 ząbków (z boku: profil, wyciągnięty na grubość z zaokrąglonym brzegiem)
    const P = [[0.0165, 0.0060], [0.0170, 0.0098], [0.0150, 0.0112], [0.0140, 0.0150], [0.0118, 0.0126], [0.0098, 0.0178], [0.0072, 0.0144], [0.0046, 0.0194], [0.0022, 0.0154], [-0.0010, 0.0188], [-0.0032, 0.0146], [-0.0070, 0.0166], [-0.0090, 0.0128], [-0.0078, 0.0098], [0.0000, 0.0120]];
    const sh = new THREE.Shape(new THREE.SplineCurve(P.concat([P[0]]).map((p) => new THREE.Vector2(S(p[0]), S(p[1])))).getPoints(110)), g = new THREE.ExtrudeGeometry(sh, { depth: S(0.0010), bevelEnabled: true, bevelThickness: S(0.0005), bevelSize: S(0.0005), bevelSegments: 3, steps: 1 }); g.translate(0, 0, -S(0.0005)); g.rotateY(-Math.PI / 2); g.translate(0, S(0.0022), 0); add(H, g, red, "comb").userData.doctorOk = ["sliver"];
    for (const sg of [1, -1]) {   // dzwonki i zausznice
      const w = new THREE.SphereGeometry(1, 18, 14); w.scale(S(0.0011), S(0.0062), S(0.0040)); w.rotateX(0.25); add(H, w, red, "wattle").position.set(sg * S(0.0034), S(-0.0068), S(0.0135));
      const e = new THREE.SphereGeometry(1, 16, 12); e.scale(S(0.0010), S(0.0034), S(0.0026)); e.rotateZ(sg * -0.2); add(H, e, red, "earlobe").position.set(sg * S(0.0082), S(0.0004), S(-0.0008));
      const n = new THREE.SphereGeometry(1, 10, 8); n.scale(S(0.0004), S(0.0005), S(0.0012)); add(H, n, phys("nostril", { color: hex("#3a3222"), roughness: 0.7 }), "nostril").position.set(sg * S(0.0026), S(0.0042), S(0.0200));
    }
  },
  pose: { stand: 12, walk: 10, peck: -24, peckDrop: 0.018, headStand: [0.026, 0.083], headWalk: [0.026, 0.071], peckHead: [0.046, 0.048, 0.104, 0.036], peckTilt: 1.2, footZ: 0.014, lift: 0.030, tarsus: [-0.40, -0.60, 0.34], roll: 0.035, tailUp: 0.80, fan: 40 },
  // równania chodu kur leghorn (duża odmiana, 2 kg): dwukrok 1,51·U + 0,46 Hz, podparcie 0,78 − 0,18·U
  gait(v) { const f = 2 * (1.51 * v + 0.46), step = v / f; return { f, step, duty: 0.78 - 0.18 * v, hold: Math.min(0.57, 0.042 * u / Math.max(1e-4, step)) }; },
};
BirdKit.register(HEN);
