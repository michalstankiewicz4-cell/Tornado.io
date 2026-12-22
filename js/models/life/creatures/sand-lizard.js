/* LifeKit — jaszczurka zwinka (Lacerta agilis), dorosły samiec w szacie godowej: dane gatunku dla HerpKit
   (js/models/life/herpkit.js). Właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”. Liczby, źródła i założenia:
   docs/labs/sand-lizard.md. Długości w metrach. */
import { HerpKit } from '../herpkit.js';

const tail = Array.from({ length: 10 }, (_, i) => [0.0108 - i * 0.0006, -0.0290 - i * 0.0104]);
export const SAND_LIZARD = {
  id: "sand-lizard", name: "Jaszczurka zwinka (samiec)", blurb: "Lacerta agilis, dorosły samiec.", vent: -0.0220,
  spine: [["root", 0.0120, -0.0200], ["back1", 0.0125, -0.0080], ["back2", 0.0127, 0.0030], ["back3", 0.0127, 0.0130], ["chest", 0.0128, 0.0220], ["neck", 0.0133, 0.0290], ["head", 0.0140, 0.0350]],
  tail,
  // przekroje od końca ogona do pyska: z, y, połowa szerokości, w górę, w dół
  body: [[-0.1340, 0.0050, 0.0003, 0.0003, 0.0003], [-0.1150, 0.0056, 0.0008, 0.0008, 0.0008], [-0.0900, 0.0064, 0.0015, 0.0015, 0.0015], [-0.0650, 0.0076, 0.0024, 0.0024, 0.0024], [-0.0420, 0.0094, 0.0036, 0.0035, 0.0035], [-0.0300, 0.0106, 0.0045, 0.0042, 0.0043], [-0.0200, 0.0115, 0.0058, 0.0050, 0.0053],
    [-0.0080, 0.0123, 0.0075, 0.0059, 0.0067], [0.0060, 0.0127, 0.0080, 0.0062, 0.0071], [0.0170, 0.0128, 0.0071, 0.0058, 0.0063], [0.0250, 0.0132, 0.0058, 0.0051, 0.0054], [0.0305, 0.0137, 0.0055, 0.0048, 0.0052], [0.0370, 0.0141, 0.0062, 0.0050, 0.0052], [0.0430, 0.0140, 0.0055, 0.0043, 0.0046], [0.0485, 0.0133, 0.0038, 0.0031, 0.0036], [0.0520, 0.0126, 0.0021, 0.0018, 0.0021]],
  fore: { at: [0.0044, 0.0102, 0.0215], a: 0.0090, b: 0.0085, c: 0.0030, r: [0.0027, 0.0025, 0.0020, 0.0018, 0.0011, 0.0011], xN: 0.0150, zN: 0.0265, pole: [0.75, 0.75, -0.35], heel: [-0.55, 0.65, -0.5], turn: 0.55, par: "chest",
    foot: { r: 0.00062, arch: 0.12, claw: 0.0011, toes: [[-0.95, 0.0042], [-0.45, 0.0056], [0.0, 0.0066], [0.42, 0.0066], [0.95, 0.0046]] } },
  hind: { at: [0.0044, 0.0100, -0.0185], a: 0.0115, b: 0.0110, c: 0.0060, r: [0.0037, 0.0034, 0.0025, 0.0022, 0.0013, 0.0012], xN: 0.0165, zN: -0.0120, pole: [0.7, 0.75, 0.5], heel: [-0.35, 0.45, -0.85], turn: 0.75, par: "root",
    foot: { r: 0.00066, arch: 0.10, claw: 0.0012, toes: [[-1.0, 0.0044], [-0.50, 0.0066], [-0.12, 0.0086], [0.18, 0.0106], [0.75, 0.0070]] } },
  eye: { at: [0.0050, 0.0158, 0.0405], r: 0.0016, iris: "#a8762c", up: 0.1, fwd: 0.25, open: 0.78 }, throat: { at: [0.0120, 0.0330], len: 0.009 },
  skin: { type: "keel", around: 52, rough: 0.55, coat: 0.25, coatRough: 0.35, bump: 0.00009, vary: 0.13, groove: 0.42 }, claw: "#4a3d2c",
  // boki zielone z oczkami, grzbiet brązowy z jasną linią i ciemnymi plamami, brzuch żółtozielony w czarne kropki
  glsl: `vec3 pattern(vec3 p0, vec3 n, float part, vec4 id) { vec3 p = p0 * uScale; float up = n.y, tail = smoothstep(-0.028, -0.050, p.z), x = abs(p.x);
    vec3 green = vec3(0.115, 0.235, 0.032), brown = vec3(0.170, 0.095, 0.045), light = vec3(0.50, 0.42, 0.24), dark = vec3(0.030, 0.022, 0.014), belly = vec3(0.42, 0.47, 0.17);
    float back = smoothstep(0.50, 0.66, up + 0.05 * (ns(p * 900.0) - 0.5)); vec3 c = mix(green * mix(vec3(0.75, 0.8, 0.8), vec3(1.45, 1.2, 1.3), ns(p * 420.0) * 0.6 + 0.4 * hs2(id.xy).y), brown, back);
    if (part < 0.5) {
      float z = p.z * 1000.0 / 5.2 + 0.4 * ns(p * 300.0 + uSeed), cell = floor(z), f = fract(z) - 0.5, on = step(-0.055, p.z) * step(p.z, 0.030);
      c = mix(c, light, (1.0 - smoothstep(0.00035, 0.00065, x)) * smoothstep(0.6, 0.8, up) * step(0.22, fract(z * 1.3)) * on * 0.85);                                      // jasna linia przez środek grzbietu
      float sp = length(vec2(f * 1.25, (up - 0.86) * 4.4)); c = mix(c, dark, (1.0 - smoothstep(0.36, 0.46, sp)) * on); c = mix(c, light, (1.0 - smoothstep(0.07, 0.13, sp)) * on);   // plamy grzbietu z jasnym środkiem
      float f2 = fract(z + 0.5) - 0.5, oc = length(vec2(f2 * 1.1, (up - 0.30) * 2.6)); c = mix(c, dark, (1.0 - smoothstep(0.30, 0.42, oc)) * on * 0.85); c = mix(c, vec3(0.62, 0.62, 0.45), (1.0 - smoothstep(0.08, 0.14, oc)) * on);   // oczka na boku
      float bl = smoothstep(-0.30, -0.50, up); c = mix(c, belly, bl); c = mix(c, dark, bl * step(0.80, hs2(id.xy + 3.0).x) * 0.8);
      c = mix(c, mix(brown * 1.2, vec3(0.32, 0.26, 0.15), smoothstep(0.2, -0.6, up)), tail);
      float hd = smoothstep(0.031, 0.035, p.z); c = mix(c, mix(green * 0.95, brown * 1.15, smoothstep(0.55, 0.8, up)), hd * (1.0 - bl)); 
      float ear = length(vec2((p.z - 0.0322) * 1.0, (p.y - 0.0138) * 0.8)) ; c = mix(c, dark, (1.0 - smoothstep(0.0009, 0.0013, ear)) * step(0.004, x));
      float mouth = abs(p.y - (0.0118 + 0.03 * max(0.0, 0.045 - p.z))); c = mix(c, dark, (1.0 - smoothstep(0.0001, 0.00028, mouth)) * smoothstep(0.0355, 0.037, p.z) * 0.8);
    } else { c = mix(green * 0.85, brown * 1.1, smoothstep(0.35, 0.7, up)); c = mix(c, dark, smoothstep(0.62, 0.7, ns(p * 1100.0)) * 0.7); c = mix(c, belly, smoothstep(-0.2, -0.6, up)); }
    return c; }`,
  pose: { mode: "sprawl", off: [0.5, 0, 0, 0.5], acc: 6, vMin: 0.06, vRef: 0.5, reach: 0.034, bend: 0.36, trunk: 4, rise: 0.0006, low: 0.0034, tailAmp: 0.75, tailLag: 0.55, tailDrop: 0.02, lift: 0.0042, out: 0.35, peel: 0.9, headUp: -0.18, breath: 40, throatAmp: 0.0006, throatHz: 1.6, eyeYaw: 0.12, eyePitch: 0.08,
    // pomiary jaszczurek: Sceloporus clarkii 3,4 → 5,8 Hz (krok 80 → 143 mm), lacertidy 11,7 Hz i podparcie 0,27 przy 1,7 m/s
    gait(v) { const f = v < 0.83 ? 3.4 + (v - 0.27) * 4.29 : 5.8 + (v - 0.83) * 6.63, fr = Math.max(1.4, f); return { f: fr, len: v / fr, duty: clampD(0.62 - 0.21 * v) }; } },
};
const clampD = (d) => Math.max(0.27, Math.min(0.62, d));
HerpKit.register(SAND_LIZARD);
