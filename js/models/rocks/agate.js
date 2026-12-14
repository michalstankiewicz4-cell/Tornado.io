// Agat przecięty na pół i wypolerowany — model z procesu powstawania, w prawdziwej skali (metry).
// Agat to chalcedon (mikrokrystaliczny kwarc SiO₂) wypełniający pęcherz gazowy w lawie (bazalt, andezyt): roztwór
// krzemionki osadza cienkie warstwy od ścian ku środkowi, więc pasma biegną równolegle do ściany pustki („wzór
// fortyfikacyjny” — odsunięcie obrysu ściany ma ostre załamania tam, gdzie ściana jest wklęsła). Gdy warstwy osadzały
// się pod wpływem grawitacji, dno wypełniają poziome warstwy (agat onyksowy; ich poziom wskazuje dawny kierunek pionu).
// Jeśli krzemionki zabrakło, środek zostaje pusty i porastają go kryształy kwarcu (geoda; ametyst — fiolet od Fe³⁺
// napromieniowanego). Z zewnątrz: chropowata skorupa zwietrzałej skały z plamami limonitu i zielonego celadonitu.
//
// AGATE_KINDS — odmiany (palety pasm i proporcje z typowych okazów), AGATE_DEFAULTS
// makeAgate(spec) → { group, data: [[pl, en, wartość]…], tris }
// Budowa: skorupa — sfera z przemieszczeniem (kształt z szumu, wżery, guzki), przycięta płaszczyzną cięcia;
// powierzchnia cięcia — siatka biegunowa z odległością od ściany policzoną dla każdego wierzchołka (pasma w shaderze
// z tablicy pasm, polerowanie: lakier i mała chropowatość, chalcedon prześwitujący); pustka geody — powierzchnia
// odsunięta do środka; kryształy kwarcu — instancje słupków sześciokątnych z piramidami, rosnące od ściany ku środkowi.
import * as THREE from '../../../vendor/three/three.module.js';
import { PRESETS as SKIN_PRESETS, makeSurface } from '../../render/skin/skinkit.js';

export const AGATE_KINDS = {
  botswana: { name: 'Botswana agate', namePl: 'Agat z Botswany', wall: 1, cavity: 0, level: 0, rind: 0.0022,
    pal: [[0xd9cfc8, 0.25], [0xb98f86, 0.35], [0x8c7f80, 0.55], [0xf2ede8, 0.1], [0xc7a39a, 0.4], [0x6f6670, 0.6]], thin: 0.22, crystal: null,
    note: 'Fine, tight bands of grey, pink and white; solid all the way through.', notePl: 'Gęste, cienkie pasma szarości, różu i bieli; pełny aż do środka.' },
  brazil: { name: 'Brazilian agate geode', namePl: 'Geoda agatowa z Brazylii', wall: 0.42, cavity: 1, level: 0, rind: 0.0026,
    pal: [[0x8fa3b8, 0.7], [0xe8ecef, 0.15], [0x6d8299, 0.8], [0xbac6d2, 0.5], [0x4f6074, 0.85]], thin: 0.2, crystal: { base: 0xdfe3e6, tip: 0xffffff, att: 0xeef2f5, dist: 0.05, len: [0.0015, 0.005], fat: [0.3, 0.5] },
    note: 'Blue-grey chalcedony bands around a hollow lined with clear quartz crystals.', notePl: 'Niebieskoszare pasma chalcedonu wokół pustki wyłożonej przezroczystymi kryształami kwarcu.' },
  superior: { name: 'Lake Superior agate', namePl: 'Agat znad Jeziora Górnego', wall: 1, cavity: 0, level: 0, rind: 0.0018,
    pal: [[0xb5442a, 0.35], [0xe7d6c4, 0.1], [0xd06a2c, 0.4], [0x8e2f1e, 0.5], [0xf1e4d4, 0.15], [0xc9853f, 0.45]], thin: 0.3, crystal: null,
    note: 'Red and orange iron-stained bands with white between them — fortification pattern.', notePl: 'Czerwone i pomarańczowe pasma barwione żelazem, przedzielone białymi — wzór fortyfikacyjny.' },
  uruguay: { name: 'Uruguayan onyx agate', namePl: 'Agat onyksowy z Urugwaju', wall: 0.45, cavity: 1, level: 0.38, rind: 0.0025,
    pal: [[0x9aa3a8, 0.6], [0xe9ebe9, 0.12], [0x6e787f, 0.75], [0xc9cfd1, 0.4]], thin: 0.3, layer: [[0xb9c2c7, 0.5], [0xf0f1ef, 0.1], [0x8d989f, 0.65], [0xd9dedf, 0.3]],
    crystal: { base: 0xe2e5e7, tip: 0xffffff, att: 0xeef2f4, dist: 0.05, len: [0.0012, 0.004], fat: [0.3, 0.5] },
    note: 'Fortification bands at the walls, horizontal layers settled at the bottom and a small quartz-lined hollow on top.', notePl: 'Pasma fortyfikacyjne przy ścianach, poziome warstwy osadzone na dnie i mała pustka z kwarcem nad nimi.' },
  amethyst: { name: 'Amethyst geode', namePl: 'Geoda ametystowa', wall: 0.2, cavity: 1, level: 0, rind: 0.003,
    pal: [[0xc9c9cd, 0.4], [0xeeeeef, 0.15], [0x9ea3aa, 0.6]], thin: 0.4, crystal: { base: 0xc9b3e0, tip: 0x5a2496, att: 0xb990e0, dist: 0.01, len: [0.005, 0.015], fat: [0.42, 0.6], purple: true },
    note: 'A thin agate rind around a hollow full of amethyst points (quartz coloured by irradiated Fe³⁺).', notePl: 'Cienka skorupa agatowa wokół pustki pełnej szczytów ametystu (kwarc barwiony napromieniowanym Fe³⁺).' },
};
// tygrysie oko: kwarc, który zastąpił włókna krokidolitu (pseudomorfoza) — pasma równoległe (żyła), nie współśrodkowe;
// włókna prostopadłe do pasm dają jedwabisty pas światła (chatoyancy), który przesuwa się po kamieniu, gdy się obraca;
// sąsiednie pasma mają włókna pod nieco innym kątem, więc zapalają się na przemian. Barwa: krokidolit utleniony
// (żelazo → goethyt) złoty i brązowy, nieutleniony niebieskoszary („sokole oko”), czerwony po wygrzaniu.
// Na zewnątrz — dla zabawy — futro tygrysa (SkinKit z GameLaboratory, ustawienie fur-tiger, prawdziwe włosy).
AGATE_KINDS.tigereye = { name: "Tiger's eye in tiger fur", namePl: 'Tygrysie oko w futrze tygrysa', wall: 1, cavity: 0, level: 0, rind: 0.0007, straight: true, chat: 3.5,
  pal: [[0xd4a03a, 0], [0xb87a24, 0], [0xe2b555, 0], [0x8c5518, 0], [0xc98f2c, 0], [0x5a3614, 0], [0x56606c, 0]], thin: 0.6, crystal: null, fur: 'fur-tiger',
  // futro dopasowane do kamienia: pręgi i włos w skali bryły 10 cm (prawdziwy tygrys: pręgi co ~11 cm, włos 18 mm)
  furDef: { patternScale: 0.035, length: 0.008, density: 40 },
  mineral: ['kwarc z włóknami krokidolitu (pseudomorfoza), goethyt', 'quartz replacing crocidolite fibres (pseudomorph), goethite'], hard: '7', dens: '2,64–2,71 g/cm³', lustre: ['jedwabisty (chatoyancy)', 'silky (chatoyancy)'],
  note: 'Quartz that replaced fibres of crocidolite: straight bands of gold, brown and blue-grey, with a silky band of light moving across as the stone turns. Outside — for fun — tiger fur from SkinKit (in nature tiger’s eye forms veins in banded ironstone, not nodules).',
  notePl: 'Kwarc, który zastąpił włókna krokidolitu: proste pasma złote, brązowe i niebieskoszare, po których przesuwa się jedwabisty pas światła, gdy kamień się obraca. Na zewnątrz — dla zabawy — futro tygrysa ze SkinKit (w naturze tygrysie oko tworzy żyły w żelazistych łupkach, nie bryły).' };
export const AGATE_DEFAULTS = { kind: 'brazil', seed: 7, size: 0.1, detail: 1 };

/* ---------- liczby losowe i szum (z ziarnem) ---------- */
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function noise3(seed) {
  const R = rng(seed), P = new Uint8Array(512), G = new Float32Array(256);
  const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255]; for (let i = 0; i < 256; i++) G[i] = R() * 2 - 1;
  const f = (t) => t * t * (3 - 2 * t), h = (x, y, z) => G[P[P[P[x & 255] + (y & 255)] + (z & 255)]];
  const n = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w); };
  n.fbm = (x, y, z, o = 4) => { let s = 0, a = 0.5, q = 1; for (let i = 0; i < o; i++) { s += a * n(x * q, y * q, z * q); a *= 0.5; q *= 2.03; } return s; };
  return n;
}

/* ---------- kształt bryły ---------- */
// promień w kierunku d (wektor jednostkowy): elipsoida migdałowata (pęcherz w lawie, spłaszczony u dołu), guzowata
function shapeOf(spec) {
  const N = noise3(spec.seed * 7 + 1), R0 = spec.size / 2, sc = [1, 0.8, 0.86];
  const big = (d) => 1 + 0.11 * N.fbm(d.x * 1.3 + 3, d.y * 1.3, d.z * 1.3, 3) + (d.y < -0.55 ? -0.09 * (d.y + 0.55) * (d.y + 0.55) * 4 : 0);
  const fine = (d) => 0.006 * N.fbm(d.x * 22, d.y * 22 + 5, d.z * 22, 3) - 0.01 * Math.max(0, N(d.x * 46 + 9, d.y * 46, d.z * 46) - 0.28) ** 2 * 9;
  const point = (d, withFine = true) => { const k = R0 * (big(d) + (withFine ? fine(d) : 0)); return new THREE.Vector3(d.x * sc[0] * k, d.y * sc[1] * k, d.z * sc[2] * k); };
  return { point, R0, N };
}

/* ---------- pasma: tablica barw i prześwitu wzdłuż odległości od ściany ---------- */
function bandTexture(pal, thin, len, R, n = 2048) {
  const data = new Uint8Array(n * 4), bands = [];
  let u = 0, k = Math.floor(R() * pal.length);
  while (u < len) {
    // grubość: zwykle cienkie lamelki (0,05–0,4 mm), co jakiś czas grubsze pasmo (do ok. 2,5 mm); kolejne lamelki tej
    // samej barwy różnią się jasnością (zmienna domieszka żelaza i wody w kolejnych warstwach)
    const th = (R() < thin ? 0.0008 + R() * 0.0017 : 0.00005 + R() ** 2 * 0.00035);
    if (R() < 0.45) k = (k + 1 + Math.floor(R() * (pal.length - 1))) % pal.length;
    bands.push([u, u + th, pal[k], 0.86 + R() * 0.24]); u += th;
  }
  const c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * len, j = bands.findIndex((b) => x < b[1]), b = bands[Math.max(0, j)], nb = bands[Math.min(bands.length - 1, j + 1)];
    // miękkie przejście na granicy pasm (~20 µm), lekkie wahanie jasności w paśmie
    c.setHex(b[2][0]); c2.setHex(nb[2][0]); const t = Math.max(0, 1 - (b[1] - x) / 0.00002) * 0.5;
    c.lerp(c2, t); const tr = b[2][1] * (1 - t) + nb[2][1] * t, w = b[3] * (1 - t) + nb[3] * t;
    data[i * 4] = Math.min(255, c.r * 255 * w); data[i * 4 + 1] = Math.min(255, c.g * 255 * w); data[i * 4 + 2] = Math.min(255, c.b * 255 * w); data[i * 4 + 3] = tr * 255;
  }
  const tex = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

const NOISE_GLSL = `
float agH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float agN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(agH(i), agH(i + vec2(1, 0)), f.x), mix(agH(i + vec2(0, 1)), agH(i + vec2(1, 1)), f.x), f.y); }
float agF(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * agN(p); p *= 2.03; a *= 0.5; } return s; }`;

export function makeAgate(spec0 = {}, T = (pl) => pl) {
  const spec = { ...AGATE_DEFAULTS, ...spec0 }, K = AGATE_KINDS[spec.kind] || AGATE_KINDS.brazil, R = rng(spec.seed * 31 + 5);
  const S = shapeOf(spec), group = new THREE.Group();   // połówka z ≤ 0, przekrój w płaszczyźnie z = 0 patrzy w +z
  const det = spec.detail; let tris = 0;
  const d = new THREE.Vector3(), cc = new THREE.Color();
  // półsfera z ≤ 0 z obwodem dokładnie w kierunkach obrysu przekroju (NA kątów) — skorupa i pustka domykają się
  // z powierzchnią cięcia bez szczeliny. Siatka o równej gęstości (hemiSphere), bez bieguna, w którym zbiegałyby się
  // wąskie trójkąty (i barwa skorupy liczona na wierzchołkach)
  const halfSphere = (w) => hemiSphere(w);
  /* powierzchnia cięcia: siatka biegunowa; dla każdego wierzchołka odległość od ściany (pasma fortyfikacyjne)
     i odległość wzdłuż promienia (granica pustki — zgodna z powierzchnią pustki w bryle) */
  const NA = Math.round(540 * det), NR = Math.round(110 * det), out = [];
  for (let a = 0; a < NA; a++) { const t = a / NA * Math.PI * 2; out.push(S.point(new THREE.Vector3(Math.cos(t), Math.sin(t), 0))); }

  /* skorupa: zwietrzała skała z limonitem, celadonitem i wżerami */
  const sg = halfSphere(NA), pos = sg.attributes.position, col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(0x4f473f), rust = new THREE.Color(0x6e4a31), green = new THREE.Color(0x4a5442), dark = new THREE.Color(0x2c2722);
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i); if (Math.abs(d.z) < 1e-9) d.z = 0; d.normalize(); const p = S.point(d); pos.setXYZ(i, p.x, p.y, d.z === 0 ? 0 : p.z);
    const a = S.N.fbm(d.x * 4 + 11, d.y * 4, d.z * 4, 3), g = S.N.fbm(d.x * 7, d.y * 7 + 21, d.z * 7, 2), pit = Math.max(0, S.N(d.x * 46 + 9, d.y * 46, d.z * 46) - 0.28);
    cc.copy(base).lerp(rust, Math.max(0, Math.min(0.7, a * 1.6 + 0.15))).lerp(green, Math.max(0, Math.min(0.5, g * 2 - 0.25))).lerp(dark, Math.min(0.6, pit * 3));
    col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
  }
  sg.setAttribute('color', new THREE.BufferAttribute(col, 3)); sg.computeVertexNormals();
  let rind, fur = null, surf = null;
  if (K.fur) {
    // futro (SkinKit): UV w kafelkach mapy — rzut azymutalny równoodległościowy od tyłu kamienia (bez szwu; odległość
    // po powierzchni od bieguna jak na mapie), więc pręgi mają swoją prawdziwą wielkość
    surf = makeSurface({ ...SKIN_PRESETS[K.fur], ...(K.furDef || {}) }, { res: 512 }); const tile = surf.def.tile, uv = new Float32Array(pos.count * 2), q = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i); const rr = Math.hypot(q.x, q.y) || 1e-9, al = Math.atan2(rr, -q.z), L = al * S.R0 / tile; uv[i * 2] = 0.5 + q.x / rr * L; uv[i * 2 + 1] = 0.5 + q.y / rr * L; }
    sg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    fur = surf.dress(sg); rind = fur.object.children[0]; rind.name = 'rind';
    fur.object.children.slice(1).forEach((h) => { h.name = 'fur'; h.userData.doctorSkip = true; });   // włosy: kształt z shadera (SkinKit)
    fur.object.name = 'furCoat'; group.add(fur.object);
  } else {
    rind = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 })); group.add(rind);
  }
  rind.castShadow = rind.receiveShadow = true; rind.name = 'rind'; tris += sg.index.count / 3;
  const NV = NA * NR + 1, fp = new Float32Array(NV * 3), fd = new Float32Array(NV), fr = new Float32Array(NV), idx = [];
  const distWall = (x, y) => { let m = 1e9; for (let i = 0; i < NA; i++) { const A = out[i], B = out[(i + 1) % NA], ex = B.x - A.x, ey = B.y - A.y, l = ex * ex + ey * ey, t = Math.max(0, Math.min(1, ((x - A.x) * ex + (y - A.y) * ey) / l)), dx = x - A.x - ex * t, dy = y - A.y - ey * t, q = dx * dx + dy * dy; if (q < m) m = q; } return Math.sqrt(m); };
  for (let r = 0; r < NR; r++) {
    const s = 1 - (r / NR) ** 1.6;   // pierścienie gęściej przy ścianie (tam pasma najcieńsze)
    for (let a = 0; a < NA; a++) {
      const k = r * NA + a, O = out[a];
      fp[k * 3] = O.x * s; fp[k * 3 + 1] = O.y * s; fr[k] = Math.hypot(O.x, O.y) * (1 - s);
      fd[k] = r === 0 ? 0 : Math.min(fr[k], distWall(O.x * s, O.y * s));
    }
  }
  const C0 = NV - 1; fd[C0] = distWall(0, 0); fr[C0] = 1;
  for (let r = 0; r < NR - 1; r++) for (let a = 0; a < NA; a++) { const i0 = r * NA + a, i1 = r * NA + (a + 1) % NA, j0 = i0 + NA, j1 = i1 + NA; idx.push(i0, i1, j0, i1, j1, j0); }
  for (let a = 0; a < NA; a++) idx.push((NR - 1) * NA + a, (NR - 1) * NA + (a + 1) % NA, C0);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aD', new THREE.BufferAttribute(fd, 1));
  const fn = new Float32Array(NV * 3); for (let i = 0; i < NV; i++) fn[i * 3 + 2] = 1;
  fg.setAttribute('normal', new THREE.BufferAttribute(fn, 3)); fg.setIndex(idx); fg.computeBoundingSphere();
  tris += idx.length / 3;

  // grubość ściany agatu (do pustki) — odległość od ściany jak pasma, więc ostatnie pasmo biegnie wzdłuż brzegu pustki;
  // dla każdego kierunku na przekroju: odległość wzdłuż promienia, przy której pasma sięgają grubości ściany (wallR)
  let maxD = 0; for (let i = 0; i < NV; i++) maxD = Math.max(maxD, fd[i]);
  const wall = K.cavity ? maxD * K.wall : 1e3, wallR = new Float32Array(NA);
  for (let a = 0; a < NA; a++) {
    const O = out[a], L = Math.hypot(O.x, O.y); wallR[a] = L;
    for (let r = 1; r < NR; r++) { const k = r * NA + a; if (fd[k] >= wall) { const k0 = k - NA, f = (wall - fd[k0]) / Math.max(1e-9, fd[k] - fd[k0]); wallR[a] = fr[k0] + (fr[k] - fr[k0]) * f; break; } }
  }
  const wallAt = (x, y) => { const u = ((Math.atan2(y, x) / (Math.PI * 2)) % 1 + 1) % 1 * NA, i = Math.floor(u) % NA, f = u - Math.floor(u); return wallR[i] * (1 - f) + wallR[(i + 1) % NA] * f; };
  // punkt na ścianie pustki w kierunku d (radialnie, ta sama grubość co na przekroju w tym azymucie)
  const cavPoint = (d, v = new THREE.Vector3()) => { const p = S.point(d, false), L = Math.hypot(p.x, p.y, p.z); return v.copy(p).multiplyScalar(Math.max(0.05, 1 - wallAt(d.x, d.y) / L)); };
  const ys = out.map((O) => O.y), ymin = Math.min(...ys), ymax = Math.max(...ys);
  let cymin = 1e9, cymax = -1e9; if (K.cavity) for (let a = 0; a < NA; a++) { const O = out[a], L = Math.hypot(O.x, O.y), y = O.y * (1 - wallR[a] / L); if (wallR[a] < L * 0.98) { cymin = Math.min(cymin, y); cymax = Math.max(cymax, y); } }
  const level = K.level && cymax > cymin ? cymin + (cymax - cymin) * K.level : -1e3, Umax = Math.min(maxD, wall) * 1.03;
  const bandTex = K.straight ? bandTexture(K.pal, K.thin, ymax - ymin + 0.02, R) : bandTexture(K.pal, K.thin, Umax, R), ly0 = K.layer ? cymin - 0.0005 : ymin, ly1 = K.layer ? Math.max(level, ly0 + 0.001) : ymax;
  // warstwy poziome: tablica tylko na wysokość strefy osadu (od dna pustki do poziomu) — dziesiątki cienkich warstewek
  const layerTex = K.layer ? bandTexture(K.layer, 0.12, ly1 - ly0, R) : bandTex;
  const U = { agBand: { value: bandTex }, agLayer: { value: layerTex }, agUmax: { value: Umax }, agRind: { value: K.rind }, agWall: { value: wall }, agLevel: { value: level }, agY: { value: new THREE.Vector2(ly0, ly1) }, agGlow: { value: 0.12 }, agStraight: { value: K.straight ? 1 : 0 }, agChat: { value: K.chat || 0 }, agLightV: { value: new THREE.Vector3(0, 0.6, 0.8).normalize() } };
  const fm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.FrontSide });
  fm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD; varying float vD; varying vec2 vXY; varying vec3 vBX, vBY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = aD; vXY = position.xy; vBX = normalize(mat3(modelViewMatrix) * vec3(1.0, 0.0, 0.0)); vBY = normalize(mat3(modelViewMatrix) * vec3(0.0, 1.0, 0.0));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vD; varying vec2 vXY; varying vec3 vBX, vBY; uniform sampler2D agBand, agLayer; uniform float agUmax, agRind, agWall, agLevel, agGlow, agStraight, agChat; uniform vec2 agY; uniform vec3 agLightV;
      float gTr = 0.0, gPol = 1.0, gChat = 0.0; ${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        // nieregularność pasm (krzemionka osadzała się nierówno) — przesunięcie odległości szumem w skali milimetrów
        float w = (agF(vXY * 260.0) - 0.5) * 0.0011 + (agF(vXY * 1500.0) - 0.5) * 0.00012;
        float dd = max(0.0, vD + w * smoothstep(0.0, 0.004, vD));
        vec4 b;
        if (vD > agWall) {
          if (vXY.y > agLevel + w * 0.2) discard;                          // pustka geody
          b = texture2D(agLayer, vec2(clamp((vXY.y - agY.x + w * 0.04) / (agY.y - agY.x), 0.0, 1.0), 0.5));   // poziome warstwy (onyks)
        } else if (agStraight > 0.5) {
          // tygrysie oko: pasma równoległe (żyła pofałdowana), włókna prostopadłe do pasm, każde pasmo pod nieco innym kątem
          float ph = vXY.x * 45.0 + agF(vXY * 30.0) * 4.0, cy = vXY.y - agY.x + 0.01 + 0.006 * sin(ph) + (agF(vXY * 120.0) - 0.5) * 0.003;
          b = texture2D(agBand, vec2(clamp(cy / (agY.y - agY.x + 0.02), 0.0, 1.0), 0.5));
          vec2 T = normalize(vec2(-0.006 * 45.0 * cos(ph), 1.0));
          float a = (agN(vec2(cy * 420.0, 3.0)) - 0.5) * 0.9; T = vec2(T.x * cos(a) - T.y * sin(a), T.x * sin(a) + T.y * cos(a));
          vec3 Tv = normalize(T.x * vBX + T.y * vBY), V = normalize(vViewPosition), H = normalize(V + agLightV);
          float th = dot(Tv, H), sw = sqrt(max(0.0, 1.0 - th * th));
          gChat = pow(sw, 36.0);   // pas światła z włókien (Kajiya–Kay): jasno, gdzie włókno jest prostopadłe do połówki kąta światło–oko
          // włókna widoczne z bliska: prążki wzdłuż włókien
          b.rgb *= 0.9 + 0.1 * sin(dot(vXY, vec2(T.y, -T.x)) * 9000.0 + agN(vXY * 700.0) * 6.0);
          dd = vD;
        } else b = texture2D(agBand, vec2(dd / agUmax, 0.5));
        // skorupa skały na krawędzi przekroju: matowa, brunatna, ziarnista
        float rim = smoothstep(agRind * 0.75, agRind * 1.15, dd);
        vec3 rindC = mix(vec3(0.07, 0.055, 0.04), vec3(0.17, 0.12, 0.08), agN(vXY * 4000.0));
        // mikroziarno chalcedonu — drobne wahania jasności
        float g = 0.93 + 0.1 * agF(vXY * 9000.0);
        // najdrobniejsze warstewki (dziesiątki µm) — prążkowanie widoczne z bliska, wzdłuż pasm
        if (agStraight < 0.5) g *= 0.95 + 0.05 * sin(dd * 52000.0 + agN(vXY * 900.0) * 5.0);
        diffuseColor.rgb = mix(rindC, b.rgb * g, rim);
        gTr = b.a * rim; gPol = rim;
        diffuseColor.rgb *= 1.0 - 0.3 * gTr;                               // część światła wchodzi w chalcedon
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.88, 0.14, gPol);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= gPol;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * gTr * agGlow;   // światło rozproszone wewnątrz prześwitującego chalcedonu\ntotalEmissiveRadiance += diffuseColor.rgb * gChat * agChat * gPol;');
  };
  fm.customProgramCacheKey = () => 'agateFace';
  // nad pustką przekroju nie ma (trójkąty całkiem w pustce odpadają; brzeg dokładnie wycina shader)
  if (K.cavity) {
    const hole = (i) => fd[i] > wall && fp[i * 3 + 1] > level, keep = [];
    for (let t = 0; t < idx.length; t += 3) if (!(hole(idx[t]) && hole(idx[t + 1]) && hole(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    tris -= (idx.length - keep.length) / 3; fg.setIndex(keep);
  }
  const face = new THREE.Mesh(fg, fm); face.name = 'face'; face.receiveShadow = true; group.add(face);

  /* pustka geody i kryształy kwarcu */
  let nCryst = 0;
  if (K.cavity) {
    // ściana pustki: półsfera odsunięta do środka o grubość agatu (obwód leży na brzegu pustki na przekroju);
    // poniżej poziomu warstw — płaskie dno (wierzchołki na poziomie), czyli wierzch warstw onyksowych
    const cg = halfSphere(NA), cp = cg.attributes.position, ccol = new Float32Array(cp.count * 3), v = new THREE.Vector3();
    const cw = new THREE.Color(0xd8dde2), cb = new THREE.Color(0x9aa5b0), cf = new THREE.Color(0xc4cbd0);
    for (let i = 0; i < cp.count; i++) {
      d.fromBufferAttribute(cp, i); const rim = Math.abs(d.z) < 1e-9; if (rim) d.z = 0; d.normalize();
      cavPoint(d, v); if (!rim) v.multiplyScalar(1 + 0.012 * S.N.fbm(d.x * 30, d.y * 30, d.z * 30, 2));   // groniaste nierówności chalcedonu
      const flat = v.y < level; if (flat) v.y = level; cp.setXYZ(i, v.x, v.y, rim ? 0 : Math.min(0, v.z));
      cc.copy(flat ? cf : cw); if (!flat) cc.lerp(cb, Math.max(0, Math.min(1, S.N(d.x * 9, d.y * 9, d.z * 9) + 0.4))); ccol[i * 3] = cc.r; ccol[i * 3 + 1] = cc.g; ccol[i * 3 + 2] = cc.b;
    }
    cg.setAttribute('color', new THREE.BufferAttribute(ccol, 3)); cg.computeVertexNormals();
    const cav = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.BackSide }));
    cav.name = 'cavity'; cav.receiveShadow = true; group.add(cav); tris += cg.index.count / 3;
    // kryształy: słupek sześciokątny z piramidą (romboedry r i z), rosną od ściany pustki w stronę jej środka
    const C = K.crystal, cgeo = mergeTwo(new THREE.CylinderGeometry(1, 1, 0.6, 6, 1, true).translate(0, 0.3, 0), new THREE.ConeGeometry(1, 0.4, 6, 1, true).translate(0, 0.8, 0));
    // strefowość barwy wzdłuż kryształu: ametyst blady u nasady, najciemniejszy w szczycie; kwarc mleczny u nasady, przejrzysty w szczycie
    { const yc = cgeo.attributes.position, vc = new Float32Array(yc.count * 3), c0 = new THREE.Color(C.base), c1 = new THREE.Color(C.tip);
      for (let i = 0; i < yc.count; i++) { cc.copy(c0).lerp(c1, Math.min(1, Math.max(0, yc.getY(i)) ** 1.5)); vc[i * 3] = cc.r; vc[i * 3 + 1] = cc.g; vc[i * 3 + 2] = cc.b; }
      cgeo.setAttribute('color', new THREE.BufferAttribute(vc, 3)); }
    const want = Math.round(Math.min(3200, (C.purple ? 2600 : 2200) * det));
    const cm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transmission: 0.8, thickness: 0.004, ior: 1.544, attenuationColor: C.att, attenuationDistance: C.dist, vertexColors: true, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(cgeo, cm, want), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), cpt = new THREE.Vector3(), icol = new THREE.Color(), sc = new THREE.Vector3(), jit = new THREE.Vector3();
    const center = new THREE.Vector3(0, K.level ? (level + cymax) / 2 : (cymin + cymax) / 2, -wall * 0.4), deep = new THREE.Color(0x8a70a8);
    for (let i = 0; i < want; i++) {
      d.set(R() * 2 - 1, R() * 2 - 1, -R()).normalize(); cavPoint(d, cpt);
      if (cpt.y < level + 0.0015) continue;
      // kierunek wzrostu: prostopadle do ściany pustki (do jej środka), z rozrzutem
      dir.copy(cpt).multiplyScalar(-1); dir.z *= 0.6; dir.normalize().add(jit.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.7)).normalize();
      // cały kryształ (nasada wpuszczona w ścianę, szczyt, grubość) musi zostać za płaszczyzną przekroju
      let len = C.len[0] + (C.len[1] - C.len[0]) * R() ** 1.7; const fat = C.fat[0] + (C.fat[1] - C.fat[0]) * R(), sink = C.purple ? 0.45 : 0.3, side = Math.sqrt(Math.max(0, 1 - dir.z * dir.z));
      for (let k = 0; k < 5; k++) { const zb = cpt.z - dir.z * len * sink, zt = zb + dir.z * len; if (Math.max(zb, zt) + fat * len * side < -0.0002) break; len *= 0.6; }
      if (Math.max(cpt.z - dir.z * len * sink, cpt.z + dir.z * len * (1 - sink)) + fat * len * side >= -0.0002 || len < C.len[0] * 0.3) continue;
      q.setFromUnitVectors(up, dir); cpt.addScaledVector(dir, -len * sink);   // ametyst: gęsto upakowany, widać głównie szczyty
      M.compose(cpt, q, sc.set(len * fat, len, len * fat)); im.setMatrixAt(nCryst, M);
      icol.setScalar(0.82 + R() * 0.18); if (C.purple) icol.lerp(deep, R() * 0.25);
      im.setColorAt(nCryst, icol); nCryst++;
    }
    im.count = nCryst; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.receiveShadow = true; im.name = 'quartz'; group.add(im);
    tris += nCryst * cgeo.index.count / 3;
  }

  // wymiary, masa (chalcedon 2,61 g/cm³, skorupa i pustka uproszczone: objętość połówki elipsoidy z obrysu)
  group.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(rind), size = box.getSize(new THREE.Vector3());
  const vol = 2 / 3 * Math.PI * (size.x / 2) * (size.y / 2) * size.z * (K.cavity ? 1 - (1 - K.wall) ** 3 * 0.7 : 1);
  const data = [
    ['Odmiana', 'Kind', T(K.namePl, K.name)],
    ['Minerał', 'Mineral', K.mineral ? T(...K.mineral) : T('chalcedon (SiO₂, kwarc mikrokrystaliczny)', 'chalcedony (SiO₂, microcrystalline quartz)')],
    ['Twardość (Mohs)', 'Hardness (Mohs)', K.hard || '6,5–7'], ['Gęstość', 'Density', K.dens || '2,58–2,64 g/cm³'], ['Połysk po polerowaniu', 'Lustre when polished', K.lustre ? T(...K.lustre) : T('szklisty do woskowego', 'vitreous to waxy')],
    ['Wymiary połówki', 'Half size', `${(size.x * 100).toFixed(1)} × ${(size.y * 100).toFixed(1)} × ${(size.z * 100).toFixed(1)} cm`],
    ['Masa połówki (szac.)', 'Half mass (est.)', `${Math.round(vol * 2610 * 1000)} g`],
    ['Pustka z kryształami', 'Crystal-lined hollow', K.cavity ? `${nCryst} ${C_NAME(K, T)}` : T('brak — pełny', 'none — solid')],
    ['Warstwy poziome', 'Horizontal layers', K.level ? T('tak — osadzone na dnie pustki', 'yes — settled at the bottom of the hollow') : T('nie', 'no')],
  ];
  if (fur) data.push(['Na zewnątrz', 'Outside', T(`futro tygrysa — ${fur.strands.toLocaleString()} włosów po ${Math.round(surf.def.length * 1000)} mm`, `tiger fur — ${fur.strands.toLocaleString()} hairs, ${Math.round(surf.def.length * 1000)} mm`)]);
  const lv = new THREE.Vector3();
  // tick(dt, camera, lightDir) — co klatkę: włosy (czas, ciężar, wersja daleka) i kierunek światła dla pasa światła tygrysiego oka
  const tick = (dt, camera, light) => {
    if (fur) fur.update(dt, camera);
    if (camera && light) { camera.updateMatrixWorld(); U.agLightV.value.copy(lv.copy(light).normalize().transformDirection(camera.matrixWorldInverse)); }
  };
  const lift = fur ? surf.def.length * 0.45 : 0;   // kamień leży na swoim przygniecionym futrze
  const dispose = () => { if (fur) fur.dispose(); if (surf) surf.dispose(); bandTex.dispose(); if (layerTex !== bandTex) layerTex.dispose(); };
  return { group, data, tris: Math.round(tris), uniforms: U, spec, note: T(K.notePl, K.note), tick, dispose, lift, coat: fur ? surf.def.length : 0 };
}

// półsfera jednostkowa z ≤ 0 o równej gęstości wierzchołków: pierścienie od obwodu (n punktów, kąty 2πk/n — obwód
// w kierunkach obrysu przekroju) do bieguna, w każdym pierścieniu punktów tyle, ile mieści obwód (n·sin α), sąsiednie
// pierścienie zszyte trójkątami po kolejności kątów; trójkąty zwrócone na zewnątrz
export function hemiSphere(n) {
  const rows = Math.max(2, Math.round(n / 4)), P = [], rings = [];
  for (let i = 0; i <= rows; i++) {
    const a = (Math.PI / 2) * (1 - i / rows), m = i === rows ? 1 : Math.max(3, Math.round(n * Math.sin(a))), ring = [];
    for (let k = 0; k < m; k++) { const t = (k / m) * Math.PI * 2; ring.push(P.length / 3); P.push(Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t), i === 0 ? 0 : -Math.cos(a)); }
    rings.push(ring);
  }
  const I = [];
  for (let i = 0; i < rows; i++) {
    const A = rings[i], B = rings[i + 1], na = A.length, nb = B.length; let ia = 0, ib = 0;
    while (ia < na || ib < nb) {
      // następny punkt z tego pierścienia, którego kąt jest mniejszy (zamek błyskawiczny)
      if (ia < na && (ib >= nb || (ia + 1) / na <= (ib + 1) / nb)) { I.push(A[ia], B[ib % nb], A[(ia + 1) % na]); ia++; }
      else { if (nb > 1) I.push(A[ia % na], B[ib], B[(ib + 1) % nb]); ib++; }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  return g;
}

const C_NAME = (K, T) => (K.crystal.purple ? T('szczytów ametystu', 'amethyst points') : T('kryształów kwarcu', 'quartz crystals'));

// dwie geometrie (bez indeksów pośrednich różnych długości) w jedną — słupek i piramida kryształu
function mergeTwo(a, b) {
  const g = new THREE.BufferGeometry(), pa = a.attributes.position, pb = b.attributes.position, na = a.attributes.normal, nb = b.attributes.normal;
  const P = new Float32Array((pa.count + pb.count) * 3), N = new Float32Array((pa.count + pb.count) * 3);
  P.set(pa.array, 0); P.set(pb.array, pa.count * 3); N.set(na.array, 0); N.set(nb.array, pa.count * 3);
  const I = [...a.index.array, ...[...b.index.array].map((i) => i + pa.count)];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingSphere();
  return g;
}
