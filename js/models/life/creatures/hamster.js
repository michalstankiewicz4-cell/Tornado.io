/* LifeKit — chomik syryjski, złocisty (Mesocricetus auratus), dorosły: dane gatunku dla MammalKit
   (js/models/life/mammalkit.js). Właściciel, 2026-12-22: „chomika z researchu, ale bez dorastania”. Liczby, źródła
   i założenia: docs/labs/hamster.md. Długości w metrach. */
import { THREE } from '../../../core/three-global.js';
import { MammalKit } from '../mammalkit.js';
const hex = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// umaszczenia: dzikie i złote hodowlane (czarne pręgi na policzkach, białe półksiężyce)
const MORPHS = [
  { id: "wild", name: "Dzikie", nameEn: "Wild type", back: "#9a6233", flank: "#c29a5e", head: "#9c5a2b", belly: "#d9d4ca", chest: "#96552b", cheek: 0.35, tick: 0.8 },
  { id: "golden", name: "Złote", nameEn: "Golden", back: "#a5703d", flank: "#c49c66", head: "#a2683a", belly: "#e9e3d7", chest: "#9c6238", cheek: 1, tick: 0.6 },
];
const pal = (M) => ({ back: hex(M.back), flank: hex(M.flank), head: hex(M.head), belly: hex(M.belly), chest: hex(M.chest), black: hex("#1d1713"), white: hex("#efe9de"), spot: hex("#40291a"), cream: hex("#e2d3bb") });
for (const m of MORPHS) m.C = pal(m);

export const HAMSTER = {
  id: "hamster", name: "Chomik syryjski (dorosły)", blurb: "Mesocricetus auratus, dorosły.", morphs: MORPHS, morph: 1, hair: 0.01, slate: "#454a52", drop: 0.0068, lenPlus: 0.0045,
  individual: (r) => ({ spotTop: r() < 0.4 }),   // ciemna plamka między uszami — u części osobników
  fore: { x: 0.0105, y: 0.0270, z: 0.019, a: 0.0150, b: 0.0160, ball: 0.0045, ank: 0.0026, xN: 0.0110, zN: 0.0235, r: [0.0050, 0.0052, 0.0042, 0.0030, 0.0021], foot: { toes: 4, wid: 0.0050, tl: 0.0042 } },
  hind: { x: 0.0115, y: 0.0310, z: -0.036, a: 0.0190, b: 0.0210, ball: 0.0110, ank: 0.0034, xN: 0.0170, zN: -0.0165, r: [0.0060, 0.0068, 0.0055, 0.0040, 0.0023], foot: { toes: 5, wid: 0.0052, tl: 0.0056, length: 0.0187 } },
  spine: { root: [0.032, -0.034], spine: [0.036, -0.010], ribs: [0.034, 0.003], chest: [0.035, 0.014], neck1: [0.035, 0.024], neck2: [0.035, 0.031], head: [0.0345, 0.037] },
  tail: { bones: [[0.0190, -0.0585], [0.0165, -0.0635]], tip: [0.0160, -0.0660], r: [0.0028, 0.0019, 0.0010] },
  // przekroje: z, y, połowa wysokości, połowa szerokości, kości
  body: [
    [-0.0560, 0.0205, 0.007778, 0.008693, { root: 1 }],
    [-0.0500, 0.0290, 0.014183, 0.015098, { root: 1 }],
    [-0.0370, 0.0335, 0.018757, 0.019398, { root: 1 }],
    [-0.0180, 0.0358, 0.020313, 0.020313, { root: 0.4, spine: 0.6 }],
    [0.0000, 0.0358, 0.019398, 0.019398, { spine: 0.4, ribs: 0.6 }],
    [0.0150, 0.0350, 0.017385, 0.017568, { ribs: 0.4, chest: 0.6 }],
    [0.0270, 0.0348, 0.015555, 0.016470, { chest: 0.6, neck1: 0.4 }],
    [0.0370, 0.0345, 0.014274, 0.016287, { neck2: 0.5, head: 0.5 }],
    [0.0460, 0.0335, 0.012993, 0.014914, { head: 1 }],
    [0.0540, 0.0315, 0.010980, 0.012444, { head: 1 }],
    [0.0605, 0.0297, 0.008601, 0.009699, { head: 1 }],
    [0.0650, 0.0285, 0.006405, 0.007137, { head: 1 }],
  ],
  eye: { at: [0.0117, 0.0372, 0.0505], r: 0.0038 },
  ear: { at: [0.0110, 0.0430, 0.0345], L: 0.0205, W: 0.0160, cup: 0.0045, rot: [-0.35, 0.75, 0.42], color: "#6b5751", sheen: "#a08a7c" },
  whisker: { at: [0.0078, 0.0268, 0.0615], len: [0.007, 0.032], color: "#cfc6b8" }, nose: { at: [0.0305, 0.0690], r: [0.0027, 0.0019, 0.0020], color: "#c08078" }, sole: "#d39d92", claw: "#d8c8b4",
  // strefy sierści: barwa c, długość L (ułamek), ciemne końce tk, kierunek włosa f; de — odległość od oka, v — 0..1 wzdłuż nogi
  zone(o, { kind, x, y, z, n, M, ind, front, de, v }) {
      const { c, f } = o, C = M.C;
      if (kind === "body") {
        const up = n.y, hd = sm(0.026, 0.038, z), ax = Math.abs(x);
        c.copy(C.flank).lerp(C.back, sm(0.0, 0.75, up)).lerp(C.head, sm(0.0, 0.050, z) * sm(-0.2, 0.3, up)).lerp(C.belly, sm(-0.25, -0.62, up) * sm(-0.058, -0.040, z));
        // pierś: rudy pas w poprzek przed przednimi łapami, ciemny pośrodku; gardło białe
        const under = sm(-0.1, -0.55, up), band = sm(0.014, 0.020, z) * (1 - sm(0.026, 0.032, z));
        c.lerp(C.chest, band * under).lerp(C.black, band * under * (1 - sm(0.002, 0.007, ax)) * 0.6).lerp(C.white, under * sm(0.028, 0.034, z));
        // policzek: czarna pręga od policzka w tył ku barkowi, pod nią i za nią biały półksiężyc
        const line = 0.0300 - (0.046 - z) * 0.16, inZ = sm(0.014, 0.021, z) * (1 - sm(0.044, 0.050, z)), sideX = sm(0.35, 0.65, Math.abs(n.x));
        c.lerp(C.white, inZ * sideX * (1 - sm(0.0030, 0.0052, Math.abs(y - line + 0.0062))) * 0.95);
        c.lerp(C.black, inZ * sideX * (1 - sm(0.0018, 0.0034, Math.abs(y - line))) * M.cheek);
        // pysk przy nosie jaśniejszy, wokół oka ciemna obwódka
        c.lerp(C.cream, sm(0.054, 0.066, z) * (1 - sm(0.1, 0.7, up)) * 0.75);
        c.lerp(C.black, (1 - sm(0.0036, 0.0054, de)) * 0.8);
        if (ind.spotTop) c.lerp(C.spot, sm(0.7, 0.95, up) * (1 - sm(0.004, 0.008, Math.hypot(x, (z - 0.036) * 0.8))) * 0.85);
        o.L = 1 - 0.25 * sm(-0.3, -0.7, up); o.L *= lerp(1, 0.52, hd); o.L *= lerp(1, 0.28, sm(0.044, 0.064, z)); o.L *= sm(0.0030, 0.0056, de) * 0.9 + 0.1; o.L *= 1 - 0.94 * sm(0.0675, 0.0700, z);
        o.L *= 1 + 0.12 * sm(-0.03, -0.05, z); o.tk = M.tick * sm(0.1, 0.7, up) * (1 - 0.4 * hd);
        f.set(0, -0.30, -1);
      } else if (kind === "leg") {
        c.copy(C.flank).lerp(C.cream, sm(0.45, 0.8, v)); o.L = lerp(0.38, 0.12, sm(0.1, 0.85, v)); f.set(0, -1, front ? -0.2 : -0.3);
      } else { c.copy(C.flank).lerp(C.cream, 0.4); o.L = 0.16; f.set(0, -0.2, -1); }
  },
};
MammalKit.register(HAMSTER);
export const HamsterKit = { MORPHS };
