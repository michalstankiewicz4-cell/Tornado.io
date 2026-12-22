/* LifeKit — kameleon lamparci (Furcifer pardalis), dorosły samiec: dane gatunku dla HerpKit (js/models/life/herpkit.js).
   Właściciel, 2026-12-22: „dodajmy też kameleona, bo ciekawi mnie algorytm na animację zmiany kolorów do otoczenia”.
   Barwa skóry: js/behaviors/life/chameleon-skin.js. Liczby, źródła i założenia: docs/labs/chameleon.md. W metrach.
   Zero wysokości to wierzch gałęzi, po której idzie. */
import { THREE } from '../../../core/three-global.js';
import { HerpKit } from '../herpkit.js';
import { grid, NA, NM, createSkin, stepSkin } from '../../../behaviors/life/chameleon-skin.js';

const RB = 0.011, NT = 22, tail = Array.from({ length: NT }, (_, i) => [0.0545 - i * 0.00023, -0.0620 - i * 0.0080]);
const F = { r: 0.0021, grip: RB, claw: 0.0030 };
export const CHAMELEON = {
  id: "chameleon", name: "Kameleon lamparci (samiec)", blurb: "Furcifer pardalis, dorosły samiec.", vent: -0.0560, density: 900, seg: 56, sub: 13, dynamic: true, branch: RB,
  spine: [["root", 0.0550, -0.0480], ["back1", 0.0580, -0.0260], ["back2", 0.0590, -0.0060], ["back3", 0.0600, 0.0140], ["chest", 0.0600, 0.0320], ["neck", 0.0620, 0.0450], ["head", 0.0640, 0.0560]],
  tail,
  body: [[-0.2400, 0.0495, 0.0007, 0.0007, 0.0007], [-0.2100, 0.0502, 0.0013, 0.0015, 0.0015], [-0.1700, 0.0512, 0.0022, 0.0026, 0.0026], [-0.1300, 0.0522, 0.0034, 0.0042, 0.0042], [-0.0950, 0.0534, 0.0050, 0.0063, 0.0060], [-0.0700, 0.0548, 0.0068, 0.0086, 0.0080], [-0.0540, 0.0560, 0.0086, 0.0120, 0.0108], [-0.0380, 0.0578, 0.0112, 0.0182, 0.0180], [-0.0180, 0.0595, 0.0132, 0.0232, 0.0252], [0.0040, 0.0600, 0.0136, 0.0240, 0.0268], [0.0230, 0.0605, 0.0124, 0.0212, 0.0232], [0.0380, 0.0620, 0.0106, 0.0170, 0.0172], [0.0480, 0.0640, 0.0104, 0.0172, 0.0140],
    [0.0570, 0.0660, 0.0118, 0.0205, 0.0135], [0.0670, 0.0660, 0.0122, 0.0180, 0.0136], [0.0780, 0.0625, 0.0106, 0.0128, 0.0116], [0.0870, 0.0585, 0.0078, 0.0080, 0.0088], [0.0925, 0.0560, 0.0050, 0.0048, 0.0058]],
  fore: { at: [0.0078, 0.0490, 0.0300], a: 0.0300, b: 0.0300, c: 0.0060, r: [0.0052, 0.0050, 0.0040, 0.0038, 0.0030, 0.0034], xN: 0.0040, yN: 0.0008, zN: 0.0380, pole: [0.75, 0.1, -0.65], heel: [0.35, 0.93, -0.1], turn: 0, par: "chest", around: 26, foot: { ...F, out: 2, in: 3 } },
  hind: { at: [0.0068, 0.0480, -0.0460], a: 0.0310, b: 0.0300, c: 0.0060, r: [0.0058, 0.0054, 0.0042, 0.0038, 0.0030, 0.0034], xN: 0.0040, yN: 0.0008, zN: -0.0420, pole: [0.75, 0.1, 0.65], heel: [0.35, 0.93, 0.1], turn: 0, par: "root", around: 26, foot: { ...F, out: 3, in: 2 } },
  eye: { at: [0.0088, 0.0668, 0.0720], r: 0.0072, iris: "#c9a14a", up: 0, fwd: 0.15 },
  skin: { type: "grain", around: 96, rough: 0.62, coat: 0.15, coatRough: 0.45, bump: 0.00022, vary: 0.10, groove: 0.30 }, claw: "#3d3a34",
  uniforms: ({ THREE }) => { const t = new THREE.DataTexture(grid().tex, NA, NM * 2, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return { uLut: { type: "sampler2D", value: t }, uCalm: { type: "float", value: 0.5 } }; },
  // vC: (odstęp kryształów, melanina) tego miejsca skóry; barwa z tablicy policzonej z widma. Prążki pionowe mają czerwony
  // barwnik i nieco więcej melaniny, smuga boczna — odsłoniętą głębszą, białawą warstwę; uCalm — osłabienie wzoru (0 pełny, 1 blady), stałe: wzór nie dopasowuje się do tła
  glsl: `vec3 lut(vec2 q, float red) { float x = clamp((q.x - 1.0) / 0.3, 0.0, 1.0) * ${(NA - 1).toFixed(1)}, y = clamp(q.y, 0.0, 1.0) * ${(NM - 1).toFixed(1)}; ivec2 i = ivec2(floor(vec2(x, y))), h = ivec2(${NA - 1}, ${NM - 1}); vec2 f = fract(vec2(x, y)); int o = red > 0.5 ? ${NM} : 0; ivec2 j = min(i + 1, h);
      return mix(mix(texelFetch(uLut, ivec2(i.x, i.y + o), 0).rgb, texelFetch(uLut, ivec2(j.x, i.y + o), 0).rgb, f.x), mix(texelFetch(uLut, ivec2(i.x, j.y + o), 0).rgb, texelFetch(uLut, ivec2(j.x, j.y + o), 0).rgb, f.x), f.y); }
    vec3 pattern(vec3 p0, vec3 n, float part, vec4 id) { vec3 p = p0 * uScale; vec2 q = vC; float r = hs2(id.xy + 1.7).x, k = 1.0 - 0.72 * uCalm; q.x += 0.012 * (r - 0.5); q.y += 0.10 * (hs2(id.yx + 5.0).x - 0.5);
      float bar = 0.0, str = 0.0;
      if (part < 0.5) { float w = p.z * 1000.0 / 21.0 + 0.35 * (ns(p * 90.0 + uSeed) - 0.5); bar = smoothstep(0.20, 0.42, abs(fract(w) - 0.5)) * 0.9; bar *= 1.0 - smoothstep(0.045, 0.056, p.z);
        str = (1.0 - smoothstep(0.0022, 0.0036, abs(p.y - 0.0625 - 0.0012 * sin(p.z * 260.0)))) * smoothstep(-0.046, -0.038, p.z) * (1.0 - smoothstep(0.034, 0.042, p.z)); float rays = part < 0.5 && p.z > 0.055 ? smoothstep(0.55, 0.85, sin(atan(p.y - 0.0668, p.z - 0.072) * 7.0)) * 0.5 : 0.0; bar = max(bar, rays); }
      else bar = smoothstep(0.3, 0.7, sin(abs(p.x) * 620.0)) * 0.6;
      vec3 c = lut(q, 0.0), b = lut(vec2(q.x + 0.05, min(1.0, q.y + 0.10)), 1.0); c = mix(c, b, bar * k * 0.85); c = mix(c, max(c, vec3(0.62, 0.66, 0.58) * (1.0 - 0.75 * q.y)), str * k);
      float mouth = abs(p.y - (0.0545 + 0.16 * max(0.0, 0.092 - p.z))); c *= 1.0 - 0.7 * (1.0 - smoothstep(0.0002, 0.0007, mouth)) * smoothstep(0.066, 0.070, p.z) * step(part, 0.5); return c; }`,
  // grzebień na grzbiecie i pod gardłem: małe stożki w tej samej skórze
  extraSkin({ V, S, skin, wAt }) {
    const top = (z) => { const K = CHAMELEON.body; for (let i = 1; i < K.length; i++) if (z < K[i][0]) { const t = (z - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return [K[i - 1][1] + (K[i][1] - K[i - 1][1]) * t, K[i - 1][3] + (K[i][3] - K[i - 1][3]) * t, K[i - 1][4] + (K[i][4] - K[i - 1][4]) * t]; } return [K[0][1], 0, 0]; };
    for (let z = -0.110; z < 0.050; z += 0.0031) { const [y, u] = top(z), h = 0.0030 * (0.45 + 0.55 * Math.min(1, (z + 0.12) / 0.05)); skin.tube([V(0, S(y + u - 0.0008), S(z)), V(0, S(y + u + h * 0.5), S(z - 0.0004)), V(0, S(y + u + h), S(z - 0.0012))], [S(0.0013), S(0.0008), S(0.0002)], 8, 0, 8, wAt(z)); }
    for (let z = 0.040; z < 0.084; z += 0.0034) { const [y, , b] = top(z), h = 0.0022; skin.tube([V(0, S(y - b + 0.0008), S(z)), V(0, S(y - b - h * 0.5), S(z)), V(0, S(y - b - h), S(z - 0.0005))], [S(0.0010), S(0.0006), S(0.0002)], 8, 0, 8, wAt(z)); }
  },
  // oko: stożkowa powieka z tej samej skóry (obraca się razem z gałką), mały otwór ze źrenicą
  turret({ THREE, V, S, e, add, mats, uni, D, skinMaterial, em, pm }) {
    const R = D.eye.r, SK = new HerpKit.Skin(), X = V(1, 0, 0), Y = V(0, 1, 0), pr = [[-0.0050, 0.0050], [-0.0020, 0.0070], [0.0010, 0.0072], [0.0034, 0.0062], [0.0052, 0.0044], [0.0062, 0.0027], [0.0064, 0.0019], [0.0056, 0.0016]];
    SK.loft(pr.map(([z, r]) => ({ c: V(0, 0, S(z)), u: X, v: Y, ru: S(r), vt: S(r), vb: S(r), w: [[0, 1]] })), 40, 1, 44); const g = SK.geometry(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); g.setAttribute("aC", new THREE.BufferAttribute(new Float32Array(SK.count * 2), 2)); g.computeVertexNormals();
    const m = add(e, g, mats.own("turret", false, () => skinMaterial(D, uni)), "turret"); m.userData.doctorOk = ["openend", "seethrough", "floating"]; e.userData.skin = m;
    add(e, new THREE.SphereGeometry(S(0.0024), 18, 12).translate(0, 0, S(0.0038)), em, "iris"); const p = new THREE.SphereGeometry(S(0.0012), 14, 10); p.scale(1, 1, 0.5); p.translate(0, 0, S(0.0060)); add(e, p, pm, "pupil");
  },
  // skóra żyje w plamach: każde miejsce (patch) ma własne tempo, a wierzchołek miesza trzy najbliższe
  after(c, { r }) {
    const N = 220, P = c.mesh.geometry.attributes.position, seeds = [], rate = new Float32Array(N); for (let i = 0; i < N; i++) { const k = Math.floor(r() * P.count); seeds.push([P.getX(k), P.getY(k), P.getZ(k)]); rate[i] = 0.6 + 0.9 * r(); }
    const near = (x, y, z) => { const b = [[9, 0], [9, 0], [9, 0]]; for (let i = 0; i < N; i++) { const s = seeds[i], d = (s[0] - x) ** 2 + (s[1] - y) ** 2 + (s[2] - z) ** 2; if (d < b[2][0]) { b[2] = [d, i]; b.sort((p, q) => p[0] - q[0]); } } const w = b.map(([d]) => 1 / (d + 2e-6)), sum = w[0] + w[1] + w[2]; return b.map(([, i], k) => [i, w[k] / sum]); };
    const parts = [{ at: c.mesh.geometry.attributes.aC, own: null }, ...c.rig.eyes.map((e) => ({ at: e.userData.skin.geometry.attributes.aC, own: e.userData.skin.geometry.attributes.position, e }))], head = c.skeleton.abs.head;
    for (const q of parts) { const n = q.at.count, I = (q.I = new Uint16Array(n * 3)), W = (q.W = new Float32Array(n * 3)); for (let i = 0; i < n; i++) { const p = q.own ? [head.x + q.e.position.x, head.y + q.e.position.y, head.z + q.e.position.z] : [P.getX(i), P.getY(i), P.getZ(i)]; near(...p).forEach(([k, w], j) => { I[i * 3 + j] = k; W[i * 3 + j] = w; }); } }
    const K = createSkin(N, rate), paint = () => { for (const { at, I, W } of parts) { const a = at.array; for (let i = 0, n = at.count; i < n; i++) for (let k = 0; k < 2; k++) a[i * 2 + k] = K.A[I[i * 3] * 2 + k] * W[i * 3] + K.A[I[i * 3 + 1] * 2 + k] * W[i * 3 + 1] + K.A[I[i * 3 + 2] * 2 + k] * W[i * 3 + 2]; at.needsUpdate = true; } };
    paint(); c.colour = { K, goal(q) { if (K.goal.a === q.a && K.goal.m === q.m) return; K.goal.a = q.a; K.goal.m = q.m; K.still = false; }, step(dt) { if (K.still) return; stepSkin(K, dt); paint(); }, set(A) { K.A.set(A); K.still = false; paint(); } };
  },
  pose: { mode: "branch", off: [0.75, 0.25, 0, 0.5], acc: 0.4, vMin: 0.02, vRef: 0.12, reach: 0.052, bend: 0.10, trunk: 4, rise: 0.0010, lift: 0.0110, out: 0.9, peel: 0.5, headUp: 0.02, breath: 12, throatAmp: 0, throatHz: 1, rockHz: 1.1, coil0: 0.012, coil1: 0.62, eyeYaw: 0.95, eyePitch: 0.75,
    gait(v) { const len = 0.05 + 0.2 * v; return { f: v / len, len, duty: 0.76 }; } },
};
HerpKit.register(CHAMELEON);
