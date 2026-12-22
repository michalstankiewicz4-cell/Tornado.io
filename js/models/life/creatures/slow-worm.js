/* LifeKit — padalec zwyczajny (Anguis fragilis), dorosły: beznoga jaszczurka. Dane gatunku dla HerpKit
   (js/models/life/herpkit.js). Liczby, źródła i założenia: docs/labs/slow-worm.md. Długości w metrach. */
import { HerpKit } from '../herpkit.js';

const NF = 25, NT = 28, Y = 0.0046, step = 0.0064;
const spine = Array.from({ length: NF }, (_, i) => [i === 0 ? "root" : i === NF - 1 ? "head" : "back" + i, Y, -0.0020 + i * step]);
const tail = Array.from({ length: NT }, (_, i) => [Y, -0.0084 - i * step]);
export const SLOW_WORM = {
  id: "slow-worm", name: "Padalec zwyczajny (dorosły)", blurb: "Anguis fragilis, dorosły.", vent: -0.0100, seg: 32, sub: 10, spine, tail,
  body: [[-0.1980, 0.0030, 0.0012, 0.0012, 0.0012], [-0.1880, 0.0034, 0.0020, 0.0020, 0.0020], [-0.1600, 0.0039, 0.0028, 0.0028, 0.0028], [-0.1200, 0.0043, 0.0035, 0.0034, 0.0034], [-0.0600, 0.0046, 0.0042, 0.0040, 0.0040], [-0.0050, 0.0047, 0.0046, 0.0043, 0.0042], [0.0600, 0.0048, 0.0049, 0.0045, 0.0043], [0.1150, 0.0047, 0.0046, 0.0043, 0.0042], [0.1400, 0.0046, 0.0041, 0.0038, 0.0039], [0.1500, 0.0046, 0.0041, 0.0036, 0.0038], [0.1560, 0.0044, 0.0035, 0.0031, 0.0034], [0.1600, 0.0040, 0.0024, 0.0022, 0.0025], [0.1620, 0.0038, 0.0012, 0.0012, 0.0014]],
  eye: { at: [0.0033, 0.0056, 0.1545], r: 0.00085, iris: "#8a4a20", up: 0.05, fwd: 0.35, open: 0.7, gap: 0.00016 },
  // łuski gładkie, prawie płaskie, mocno błyszczące
  skin: { type: "keel", around: 26, rough: 0.34, coat: 0.5, coatRough: 0.16, bump: 0.000035, vary: 0.07, groove: 0.20, env: 0.55 },
  glsl: `vec3 pattern(vec3 p0, vec3 n, float part, vec4 id) { vec3 p = p0 * uScale; float up = n.y;
    vec3 c = mix(vec3(0.190, 0.098, 0.042), vec3(0.290, 0.165, 0.078), ns(vec3(p.xy * 500.0, p.z * 60.0) + uSeed));
    c = mix(c, vec3(0.105, 0.070, 0.045), smoothstep(0.55, 0.10, up) * 0.55); c = mix(c, vec3(0.060, 0.052, 0.048), smoothstep(-0.25, -0.65, up) * 0.8);
    c = mix(c, vec3(0.07, 0.045, 0.03), (1.0 - smoothstep(0.02, 0.05, abs(p.x) / 0.0046)) * smoothstep(0.8, 0.95, up) * 0.5);
    c = mix(c, vec3(0.05, 0.035, 0.025), (1.0 - smoothstep(0.00008, 0.00022, abs(p.y - 0.0036))) * smoothstep(0.1512, 0.1525, p.z)); return c; }`,
  pose: { mode: "snake", wave: 0.38, theta: 0.85, eyeYaw: 0.06, eyePitch: 0.04 },
};
HerpKit.register(SLOW_WORM);
