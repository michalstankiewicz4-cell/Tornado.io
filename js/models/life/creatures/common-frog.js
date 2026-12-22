/* LifeKit — żaba trawna (Rana temporaria), dorosła: dane gatunku dla HerpKit (js/models/life/herpkit.js).
   Właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”. Liczby, źródła i założenia: docs/labs/common-frog.md. Długości w metrach. */
import { HerpKit } from '../herpkit.js';

export const COMMON_FROG = {
  id: "common-frog", name: "Żaba trawna (dorosła)", blurb: "Rana temporaria, dorosła.", vent: -0.03, seg: 48,
  spine: [["root", 0.01700, -0.02500], ["back", 0.02050, -0.00800], ["chest", 0.02150, 0.00800], ["head", 0.02200, 0.02000]], tail: [[0.0145, -0.0328]],
  cap: [0.55, 0.42],
  body: [[-0.03, 0.0145, 0.011, 0.0075, 0.0085], [-0.018, 0.0185, 0.0165, 0.012, 0.013], [-0.004, 0.021, 0.0195, 0.0135, 0.015], [0.01, 0.0218, 0.019, 0.0122, 0.0148], [0.02, 0.0226, 0.0178, 0.0112, 0.0132], [0.0285, 0.0226, 0.016, 0.0095, 0.0108], [0.035, 0.0216, 0.014, 0.0076, 0.0084], [0.0392, 0.0207, 0.0112, 0.006, 0.007]],
  fore: { at: [0.012, 0.0175, 0.012], a: 0.015, b: 0.015, c: 0.005, r: [0.0048, 0.0044, 0.0036, 0.0036, 0.0024, 0.0024], xN: 0.019, zN: 0.0165, pole: [0.8, 0.35, -0.75], heel: [-0.15, 0.95, -0.35], turn: -0.35, par: "chest", around: 26,
    foot: { r: 0.001, arch: 0.05, toes: [[-0.75, 0.00900], [-0.25, 0.01050], [0.25, 0.01100], [0.80, 0.00950]] } },
  hind: { at: [0.007, 0.015, -0.025], a: 0.035, b: 0.038, c: 0.019, r: [0.0086, 0.0082, 0.0056, 0.0062, 0.003, 0.0028], xN: 0.026, zN: -0.007, pole: [0.8, 0.10, 0.75], heel: [-0.30, 0.22, -0.95], turn: 0.55, par: "root", around: 30,
    foot: { r: 0.0011, arch: 0.04, web: 0.72, toes: [[-0.62, 0.01100], [-0.32, 0.01650], [-0.05, 0.02250], [0.16, 0.02900], [0.45, 0.02150]] } },
  eye: { at: [0.0096, 0.0300, 0.0238], r: 0.0040, iris: "#8a5a1c", metal: 0.15, slit: 0.72, up: 0.25, fwd: 0.40, open: 0.9 }, throat: { at: [0.0150, 0.0230], len: 0.012 },
  skin: { type: "smooth", around: 60, rough: 0.42, coat: 0.5, env: 0.5, coatRough: 0.18, bump: 0.00005, vary: 0.05, groove: 0.0, extraRelief: true },
  glsl: `float foldAt(vec3 p, vec3 n) { float want = mix(0.0098, 0.0072, smoothstep(0.012, -0.022, p.z)), d = abs(abs(p.x) - want); return (1.0 - smoothstep(0.0006, 0.0013, d)) * smoothstep(0.35, 0.6, n.y) * smoothstep(-0.024, -0.016, p.z) * (1.0 - smoothstep(0.012, 0.016, p.z)); }
  float extraRelief(vec3 p0, vec3 n, float part) { return part < 0.5 ? foldAt(p0 * uScale, n) * 0.0006 : 0.0; }
  vec3 pattern(vec3 p0, vec3 n, float part, vec4 id) { vec3 p = p0 * uScale; float up = n.y, x = abs(p.x);
    float big = ns(p * 170.0 + uSeed), fine = ns(p * 900.0 + 9.0); vec3 base = mix(vec3(0.185, 0.100, 0.032), vec3(0.290, 0.175, 0.060), fine), dark = vec3(0.045, 0.028, 0.015), belly = vec3(0.56, 0.52, 0.36), c = base;
    if (part < 0.5) {
      c = mix(c, dark, smoothstep(0.62, 0.70, big) * step(0.1, up) * 0.85);
      float fold = foldAt(p, n); c = mix(c, vec3(0.42, 0.30, 0.13), fold * 0.75);                               // jaśniejsze fałdy grzbietowo-boczne
      float m = smoothstep(0.0145, 0.0165, p.z) * (1.0 - smoothstep(0.0285, 0.0300, p.z)) * (1.0 - smoothstep(0.0030, 0.0042, abs(p.y - (0.0245 + (p.z - 0.022) * 0.10)))) * step(0.010, x); c = mix(c, dark, m * 0.92);   // ciemna plama skroniowa za okiem
      float drum = length(vec2(p.z - 0.0172, p.y - 0.0243)); c = mix(c, vec3(0.16, 0.10, 0.05), (1.0 - smoothstep(0.0018, 0.0023, drum)) * step(0.012, x));
      c = mix(c, belly * (0.85 + 0.3 * fine), smoothstep(-0.22, -0.50, up)); c = mix(c, vec3(0.30, 0.22, 0.13), smoothstep(-0.22, -0.5, up) * smoothstep(0.60, 0.75, ns(p * 260.0)) * 0.6);
      c = mix(c, dark, (1.0 - smoothstep(0.00015, 0.00045, abs(p.y - (0.0180 + 0.16 * max(0.0, 0.036 - p.z) * 0.2)))) * smoothstep(0.017, 0.020, p.z) * 0.75);
    } else { float l = p0.x * uScale; float bars = smoothstep(0.35, 0.62, sin(abs(l) * (part > 1.5 ? 560.0 : 760.0) + 1.6 * big)); c = mix(c, dark, bars * smoothstep(-0.2, 0.2, up) * 0.75); c = mix(c, belly * 0.9, smoothstep(-0.25, -0.6, up)); if (part > 2.5) c = vec3(0.27, 0.19, 0.10); }
    return c; }`,
  pose: { mode: "hop", sit: 0.36, low: 0.0085, angle: 0.73, push: 0.075, rest: 0.9, landT: 0.16, jump: 0.45, tuck: 0.02, reachF: 0.01, bounce: 0.003, breath: 60, throatAmp: 0.0022, throatHz: 2.2, eyeYaw: 0.10, eyePitch: 0.08 },
};
HerpKit.register(COMMON_FROG);
