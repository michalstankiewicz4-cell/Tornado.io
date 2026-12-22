/* LifeKit — wiewiórka pospolita (Sciurus vulgaris), dorosła: dane gatunku dla MammalKit (js/models/life/mammalkit.js).
   Właściciel, 2026-12-22: „jakiś gryzoń proszę jeszcze”. Liczby, źródła i założenia: docs/labs/squirrel.md. W metrach. */
import { THREE } from '../../../core/three-global.js';
import { MammalKit } from '../mammalkit.js';
const hex = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pal = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));
const MORPHS = [
  { id: "red", name: "Rude", nameEn: "Red", C: pal({ back: "#8f4321", flank: "#a9552a", head: "#94491f", leg: "#a34e22", tail: "#8a3d1c", belly: "#efe8da" }) },
  { id: "dark", name: "Ciemne", nameEn: "Dark", C: pal({ back: "#33241c", flank: "#3f2c21", head: "#38281f", leg: "#3a2519", tail: "#281b15", belly: "#e9e2d5" }) },
];
const TN = 7, tailY = 0.0560, tailZ = -0.0880, seg = 0.0245;

export const SQUIRREL = {
  id: "squirrel", name: "Wiewiórka pospolita (dorosła)", blurb: "Sciurus vulgaris, dorosła.", morphs: MORPHS, morph: 0, hair: 0.012, slate: "#5a4d46", drop: 0,
  fore: { x: 0.0140, y: 0.0540, z: 0.037, a: 0.0300, b: 0.0340, ball: 0.0100, ank: 0.0040, xN: 0.0130, zN: 0.0460, r: [0.0088, 0.0086, 0.0062, 0.0046, 0.0032], foot: { toes: 4, wid: 0.0085, tl: 0.0100, u: 1.55 } },
  hind: { x: 0.0155, y: 0.0580, z: -0.052, a: 0.0420, b: 0.0470, ball: 0.0370, ank: 0.0058, xN: 0.0200, zN: -0.0220, r: [0.0150, 0.0155, 0.0105, 0.0070, 0.0040], foot: { toes: 5, wid: 0.0095, tl: 0.0140, u: 1.65, length: 0.0580 } },
  spine: { root: [0.0620, -0.0520], spine: [0.0690, -0.0160], ribs: [0.0650, 0.0100], chest: [0.0650, 0.0340], neck1: [0.0670, 0.0540], neck2: [0.0700, 0.0650], head: [0.0730, 0.0750] },
  tail: { bones: Array.from({ length: TN }, (_, i) => [tailY, tailZ - i * seg]), tip: [tailY, tailZ - TN * seg], r: [0.0095, 0.0085, 0.0080, 0.0075, 0.0068, 0.0058, 0.0044, 0.0022], seg: 24, length: TN * seg },
  body: [
    [-0.0900, 0.0560, 0.0090, 0.0085, { root: 1 }], [-0.0790, 0.0580, 0.0165, 0.0155, { root: 1 }], [-0.0580, 0.0610, 0.0228, 0.0208, { root: 1 }], [-0.0300, 0.0655, 0.0232, 0.0208, { root: 0.4, spine: 0.6 }],
    [-0.0020, 0.0660, 0.0220, 0.0196, { spine: 0.4, ribs: 0.6 }], [0.0250, 0.0650, 0.0205, 0.0182, { ribs: 0.4, chest: 0.6 }], [0.0450, 0.0665, 0.0176, 0.0160, { chest: 0.6, neck1: 0.4 }], [0.0590, 0.0695, 0.0154, 0.0146, { neck1: 0.3, neck2: 0.7 }],
    [0.0710, 0.0730, 0.0152, 0.0147, { neck2: 0.4, head: 0.6 }], [0.0830, 0.0742, 0.0154, 0.0148, { head: 1 }], [0.0920, 0.0722, 0.0134, 0.0128, { head: 1 }], [0.0990, 0.0692, 0.0106, 0.0101, { head: 1 }], [0.1040, 0.0670, 0.0078, 0.0074, { head: 1 }],
  ],
  eye: { at: [0.0118, 0.0785, 0.0865], r: 0.0050 },
  ear: { at: [0.0092, 0.0850, 0.0720], L: 0.0270, W: 0.0145, cup: 0.0042, rot: [-0.12, 0.55, 0.20], color: "#7a4a30", sheen: "#b98a68" },
  whisker: { at: [0.0072, 0.0650, 0.0985], len: [0.012, 0.055], color: "#2a2320" }, nose: { at: [0.0688, 0.1082], r: [0.0030, 0.0022, 0.0021], color: "#4a3530" }, sole: "#6b5348", claw: "#2c2420",
  zone(o, { kind, x, y, z, n, M, front, de, v }) {
    const { c, f } = o, C = M.C, up = n.y;
    if (kind === "body") {
      const hd = sm(0.050, 0.070, z);
      c.copy(C.flank).lerp(C.back, sm(0.1, 0.8, up)).lerp(C.head, hd);
      c.lerp(C.belly, sm(-0.42, -0.62, up) * sm(-0.080, -0.060, z));   // brzuch i gardło białe, ostra granica
      c.lerp(C.belly, (1 - sm(0.0056, 0.0078, de)) * 0.55 * (1 - sm(0.0050, 0.0056, 0.0056 - Math.min(0.0056, de) + 0.0050)));   // jaśniejsza obwódka oka
      o.L = lerp(1, 0.50, hd) * lerp(1, 0.32, sm(0.080, 0.099, z)); o.L *= sm(0.0044, 0.0076, de) * 0.9 + 0.1; o.L *= 1 - 0.93 * sm(0.1065, 0.1090, z); o.L *= 1 - 0.2 * sm(-0.3, -0.7, up); o.tk = 0.35 * sm(0, 0.6, up); f.set(0, -0.25, -1);
    } else if (kind === "leg") {
      c.copy(C.leg); if (front) c.lerp(C.belly, 0.0); o.L = lerp(0.62, 0.16, sm(0.1, 0.9, v)); f.set(0, -1, front ? -0.15 : -0.35);
    } else {   // ogon: włosy na boki (dwurzędowo) dłuższe niż na grzbiecie, na końcu pędzel
      const t = (tailZ - z) / (TN * seg), side = Math.abs(n.x); c.copy(C.tail).lerp(C.flank, 0.35 * (1 - side)); o.L = lerp(0.8, lerp(2.0, 3.3, side), sm(0.0, 0.25, t)) * (1 - 0.35 * sm(0.88, 1, t)); o.tk = 0.5; f.set(n.x * 0.35, 0, -1);
    }
  },
  individual: (r) => ({ tuft: 0.85 + 0.3 * r() }),
  // pędzelki na uszach (szata zimowa): cienkie włosy od czubka ucha
  extra({ THREE, U, S, r, add, ears, mats }) {
    const m = mats.own("tuft", false, () => new THREE.MeshStandardMaterial({ color: hex("#5a2c17"), roughness: 0.75 }));
    ears.forEach((ear) => { const gs = []; for (let i = 0; i < 90; i++) { const u = r() * 2 - 1, len = S(0.017 + 0.013 * r()) * (1 - 0.35 * Math.abs(u)), b = new THREE.Vector3(u * S(0.0052), S(0.0195 + 0.0068 * Math.sqrt(1 - u * u)), S(-0.0015 + 0.0012 * (r() - 0.5))), d = new THREE.Vector3(u * 0.42 + 0.16 * (r() - 0.5), 1, -0.18 + 0.20 * (r() - 0.5)).normalize(), e = b.clone().addScaledVector(d, len); e.z -= len * 0.10;
      const tg = new THREE.ConeGeometry(S(0.00022), 1, 4, 1, true); tg.translate(0, 0.5, 0); tg.scale(1, e.distanceTo(b), 1); tg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.clone().sub(b).normalize())); tg.translate(b.x, b.y, b.z); gs.push(U.plain(tg)); }
      add(ear, U.merge(gs), m, "tuft").userData.doctorOk = ["floating", "speck", "sliver", "seethrough", "openend"]; });
  },
  pose: { gait: "bound", flex: 0.42, hop: 0.012, lift: 0.016, reach: 0.105, acc: 5, sitDrop: 0.018, sitFoot: 0.012,
    tail: { stand: [0.75, 0.45, 0.15, -0.15, -0.30, -0.35, -0.30], run: [0.22, -0.02, -0.06, -0.04, 0, 0.04, 0.06], sit: [1.15, 0.85, 0.55, 0.05, -0.20, -0.45, -0.55], sleep: [0, 0, 0, 0, 0, 0, 0] } },
};
MammalKit.register(SQUIRREL);
