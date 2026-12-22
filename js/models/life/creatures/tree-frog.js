/* LifeKit — rzekotka drzewna (Hyla arborea), dorosła: dane gatunku dla HerpKit (js/models/life/herpkit.js).
   Właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”. Liczby, źródła i założenia: docs/labs/tree-frog.md. Długości w metrach. */
import { HerpKit } from '../herpkit.js';

export const TREE_FROG = {
  id: "tree-frog", name: "Rzekotka drzewna (dorosła)", blurb: "Hyla arborea, dorosła.", vent: -0.0168, seg: 48,
  spine: [["root", 0.00952, -0.01400], ["back", 0.01148, -0.00448], ["chest", 0.01204, 0.00448], ["head", 0.01232, 0.01120]], tail: [[0.00812, -0.0184]],
  cap: [0.55, 0.42],
  body: [[-0.0168, 0.00812, 0.00573, 0.00399, 0.00452], [-0.01008, 0.01036, 0.00859, 0.00638, 0.00692], [-0.00224, 0.01176, 0.01016, 0.00718, 0.00798], [0.0056, 0.01221, 0.0099, 0.00649, 0.00787], [0.0112, 0.01266, 0.00927, 0.00596, 0.00702], [0.01596, 0.01266, 0.00833, 0.00505, 0.00575], [0.0196, 0.0121, 0.00784, 0.00404, 0.00447], [0.02195, 0.01159, 0.00627, 0.00336, 0.00392]],
  fore: { at: [0.00672, 0.0098, 0.00672], a: 0.0084, b: 0.0084, c: 0.0028, r: [0.0022, 0.00202, 0.00165, 0.00165, 0.0011, 0.0011], xN: 0.01064, zN: 0.00924, pole: [0.8, 0.35, -0.75], heel: [-0.15, 0.95, -0.35], turn: -0.35, par: "chest", around: 26,
    foot: { r: 0.00056, arch: 0.05, toes: [[-0.80, 0.00532], [-0.28, 0.00672], [0.25, 0.00756], [0.80, 0.00644]], disc: 0.0011 } },
  hind: { at: [0.00392, 0.0084, -0.014], a: 0.01862, b: 0.02022, c: 0.01011, r: [0.00385, 0.00367, 0.00251, 0.00278, 0.00134, 0.00125], xN: 0.01456, zN: -0.00392, pole: [0.8, 0.10, 0.75], heel: [-0.30, 0.22, -0.95], turn: 0.55, par: "root", around: 30,
    foot: { r: 0.00056, arch: 0.04, web: 0.55, toes: [[-0.62, 0.00585], [-0.32, 0.00878], [-0.05, 0.01197], [0.16, 0.01543], [0.45, 0.01144]], disc: 0.00105 } },
  eye: { at: [0.0055, 0.0164, 0.0138], r: 0.0024, iris: "#8f5a1a", metal: 0.15, slit: 0.72, up: 0.15, fwd: 0.40, open: 0.9 }, throat: { at: [0.0084, 0.0129], len: 0.0068 },
  skin: { type: "smooth", around: 80, rough: 0.36, coat: 0.55, env: 0.55, coatRough: 0.14, bump: 0.00002, vary: 0.03, groove: 0.0 },
  glsl: `vec3 pattern(vec3 p0, vec3 n, float part, vec4 id) { vec3 p = p0 * uScale / 0.56; float up = n.y, x = abs(p.x);
    float fine = ns(p * 700.0 + uSeed); vec3 green = mix(vec3(0.150, 0.360, 0.035), vec3(0.215, 0.460, 0.055), fine), dark = vec3(0.055, 0.032, 0.018), belly = vec3(0.72, 0.70, 0.60), c = green;
    if (part < 0.5) {   // zielony grzbiet, biały brzuch, między nimi ciemna smuga od nozdrza przez oko do pachwiny, z pętlą przy pachwinie
      float y = 0.0205 + 0.0040 * smoothstep(-0.004, 0.014, p.z) + 0.0030 * smoothstep(0.012, 0.022, p.z) - 0.0065 * smoothstep(0.028, 0.041, p.z) - 0.0035 * smoothstep(-0.008, -0.028, p.z), loop = 0.0060 * exp(-pow((p.z + 0.0165) / 0.0030, 2.0)), d = p.y - y; c = mix(belly * (0.92 + 0.12 * fine), green, smoothstep(-0.0012, -0.0008, d));
      float w = mix(0.0008, 0.0016, smoothstep(0.034, 0.020, p.z)); c = mix(c, vec3(0.62, 0.60, 0.42), (1.0 - smoothstep(0.0002, 0.0005, abs(d - w - 0.0004 - loop))) * 0.8); c = mix(c, dark, (1.0 - smoothstep(-0.0002, 0.0002, d - w - loop)) * smoothstep(-w - 0.0004, -w, d));
    } else { c = mix(belly * vec3(0.95, 0.85, 0.60), green, smoothstep(-0.10, 0.12, up)); if (part > 2.5) c = vec3(0.50, 0.46, 0.22); }
    return c; }`,
  pose: { mode: "hop", sit: 0.36, low: 0.00476, angle: 0.75, push: 0.042, rest: 0.9, landT: 0.16, jump: 0.4, tuck: 0.0112, reachF: 0.0056, bounce: 0.00168, breath: 60, throatAmp: 0.00123, throatHz: 2.2, eyeYaw: 0.10, eyePitch: 0.08 },
};
HerpKit.register(TREE_FROG);
