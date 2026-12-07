// Pascaline (uproszczona, 3 kolumny) — dane modelu bez Three.js: bryły z kapsułami do styku, sworznie, sprężyny, pary
// styku. Wszystkie osie pionowe (y). Widok z góry: x w prawo, przód maszyny (okienka) w stronę +z. Dodawanie = obrót
// kolumny zgodnie z ruchem wskazówek zegara patrząc z góry (ujemny kąt wokół +y).
//
// Kolumna (jedna bryła na osi): koło szprychowe na górze (10 szprych — rysik wchodzi między nie), bęben z cyframi
// (górny rząd n — dodawanie, dolny 9 − n — odejmowanie przez dopełnienie), wieniec 10 kołków zapadki i czop
// przeniesienia na dole. Zapadka kolumny (dźwignia ze sprężyną i rolką) wchodzi między kołki — ustala koło na cyfrze
// i nie pozwala mu się cofać. Ogranicznik nad szprychami zatrzymuje rysik.
// Przeniesienie (jednostki → dziesiątki, dziesiątki → setki): dźwignia na ramie ze sprężyną powrotną; przy przejściu
// 9 → 0 czop niższej kolumny odpycha ramię A dźwigni, a zapadka przeniesienia na ramieniu B (na własnym sworzniu ze
// sprężyną) pcha kołek wieńca wyższej kolumny o jedną działkę; w drodze powrotnej zapadka przeskakuje po kołku.
//
// buildPascaline(opts) → { parts, pins, springs, contacts, stylus, info } — punkty w układzie świata (m), masy (kg).

export const N_COL = 3, STEP = (2 * Math.PI) / 10;
export const DIM = {
  pitch: 0.09,                // odstęp kolumn
  ys: 0.084, spokeR0: 0.010, spokeR1: 0.034, spokeT: 0.0016,           // koło szprychowe: wysokość, szprychy (promień pręta)
  topY: 0.076, topT: 0.003, boxW: 0.30, boxD: 0.13, wallT: 0.008,    // skrzynka: płyta wierzchnia, wymiary, ścianki
  stopY: 0.0905, stopR0: 0.017, stopR1: 0.041, stopT: 0.0016,         // ogranicznik nad szprychami
  drumY0: 0.046, drumY1: 0.068, drumR: 0.0175,                        // bęben cyfr
  ratY0: 0.028, ratY1: 0.040, ratR: 0.022, ratT: 0.0015,              // wieniec kołków zapadki
  carryY0: 0.010, carryY1: 0.020, carryR: 0.030, carryT: 0.002,      // czop przeniesienia
  stylusR: 0.0015, stylusLo: -0.012, stylusHi: 0.032, stylusY: 0.094, // rysik (środek na wysokości stylusY)
};

const rotY = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
// punkt na okręgu wokół osi kolumny: kąt a liczony jak w matematyce na płaszczyźnie (x, −z)
const polar = (cx, r, a, y) => [cx + r * Math.cos(a), y, -r * Math.sin(a)];
const cap = (a, b, r) => ({ a, b, r });

// geometria przeniesienia i zapadek — kąty na płaszczyźnie (x, Y = −z) jak w matematyce (dodawanie = malejący kąt)
const deg = Math.PI / 180;
export const CARRY = {
  carryA: 135 * deg,        // kąt czopu przeniesienia na kolumnie przy cyfrze 0 (przy 9 jest w 171°: krok 9 → 0 to 171° → 135°)
  armAngle: 161 * deg, armRad: 0.0275, armTipR: 0.0025,   // koniec ramienia A wzgl. osi niższej kolumny — w drodze czopu w połowie kroku 9 → 0
  pivotR: 0.0615,           // oś dźwigni na przedłużeniu promienia wieńca przez rolkę zapadki (rolka rusza stycznie do wieńca)
  seatAngle: 18 * deg,      // szczelina wieńca wyższej kolumny (od strony niższej), w której spoczywa rolka zapadki przeniesienia
  tipR: 0.0056,             // rolka zapadki — większa od połowy szczeliny, nie przechodzi między kołkami
  // sworzeń zapadki wzgl. rolki: na zewnątrz (0,8) i wstecz (0,6) — pchana do przodu dociska się do oparcia, a kołek
  // najeżdżający od tyłu odchyla ją na zewnątrz i do przodu (przeskakuje), zamiast wlec ją wzdłuż wieńca
  hingeL: 0.016, hingeOut: 0.8, hingeBack: 0.6,
  tailLen: 0.008, tailR: 0.0018, pawlStopR: 0.0018,
  leverK: 0.008, leverPre: 0.30,   // sprężyna powrotna dźwigni (N·m/rad) i napięcie wstępne (rad) — dociska do oparcia
  stroke: 0.70,                    // ogranicznik skoku dźwigni (rad) — drugi kołek na ramie
  overtravel: 4 * deg,             // oparcie dźwigni dalej niż położenie rolki w szczelinie — powrót przenosi rolkę za szczyt kołka
  pawlK: 0.002, pawlPre: 0.25,     // sprężyna zapadki — dociska ogon zapadki do oparcia na dźwigni
};
export const DETENT = { hingeA: -126 * deg, hingeR: 0.040, seatA: -90 * deg, tipR: 0.006, k: 0.004, pre: 0.25 };
export const STOP_A = 88 * deg;    // ogranicznik: rysik zatrzymany ok. 2° za pozycją cyfry — zapadka dociąga do niej
// środek rolki osadzonej w szczelinie między kołkami wieńca (kołki w ±18° od szczeliny)
const seatR = (tipR) => DIM.ratR * Math.cos(STEP / 2) + Math.sqrt(Math.max(0, (tipR + DIM.ratT) ** 2 - (DIM.ratR * Math.sin(STEP / 2)) ** 2));

export function buildPascaline({ x0 = 0, ground = 0 } = {}) {
  const D = DIM, parts = [], pins = [], springs = [], contacts = [];
  const Xc = (c) => x0 + (1 - c) * D.pitch;   // c = 0 jednostki (z prawej), 1 dziesiątki, 2 setki
  const base = { key: 'base', kind: 'base', m: 0, I: [0, 0, 0], x: [x0, ground, 0], shapes: [] };
  parts.push(base);

  for (let c = 0; c < N_COL; c++) {
    const cx = Xc(c), shapes = [];
    // szprychy: przy cyfrze 0 szprychy w kątach 90° + k·36° (szczelina „0” przy ograniczniku)
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * STEP; shapes.push(cap(polar(cx, D.spokeR0, a, D.ys), polar(cx, D.spokeR1, a, D.ys), D.spokeT)); }
    // obręcz (10 cięciw między końcami szprych) i piasta — rysik opiera się o nie, gdy wyjedzie poza szprychy
    const rimR = D.spokeR1 + 0.0015;
    for (let k = 0; k < 10; k++) shapes.push(cap(polar(cx, rimR, Math.PI / 2 + k * STEP, D.ys), polar(cx, rimR, Math.PI / 2 + (k + 1) * STEP, D.ys), D.spokeT));
    shapes.push(cap([cx, D.ys - 0.003, 0], [cx, D.ys + 0.003, 0], D.spokeR0 - 0.001));
    const spokes = shapes.length;
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k + 0.5) * STEP; shapes.push(cap(polar(cx, D.ratR, a, D.ratY0), polar(cx, D.ratR, a, D.ratY1), D.ratT)); }
    if (c < N_COL - 1) shapes.push(cap(polar(cx, D.carryR, CARRY.carryA, D.carryY0), polar(cx, D.carryR, CARRY.carryA, D.carryY1), D.carryT));
    // masa: mosiężne koło szprychowe, bęben z blachy, wieniec — ok. 45 g; bezwładność jak krążek r ≈ 3 cm
    const m = 0.045, Iy = 0.5 * m * 0.026 * 0.026, Ix = m * (3 * 0.02 * 0.02 + 0.09 * 0.09) / 12;
    const col = { key: `col${c}`, kind: 'column', c, m, I: [Ix, Iy, Ix], x: [cx, ground + 0.05, 0], shapes, spokes, ratchet: [spokes, spokes + 10], carry: c < N_COL - 1 ? spokes + 10 : -1 };
    parts.push(col);
    pins.push({ a: 'base', b: col.key, points: [[cx, ground + 0.004, 0], [cx, ground + 0.092, 0]], damping: 8e-4 });   // tarcie łożysk: koło nie wyprzedza rysika po przeskoku zapadki
    // ogranicznik nad szprychami (promieniowo): rysik w szczelinie n dochodzi do niego po n działkach
    const sa = STOP_A;
    base.shapes.push({ ...cap(polar(cx, D.stopR0, sa, D.stopY), polar(cx, D.stopR1, sa, D.stopY), D.stopT), col: c, stop: true });
    // zapadka kolumny: dźwignia na ramie, rolka dociskana sprężyną do szczeliny między kołkami wieńca (z przodu)
    const hinge = polar(cx, DETENT.hingeR, DETENT.hingeA, D.ratY0), seat = polar(cx, seatR(DETENT.tipR), DETENT.seatA, D.ratY0), tip = seat;
    const dm = 0.006, L = Math.hypot(tip[0] - hinge[0], tip[2] - hinge[2]);
    const det = { key: `det${c}`, kind: 'detent', c, m: dm, I: [dm * L * L / 12, dm * L * L / 3, dm * L * L / 12], x: [(hinge[0] + tip[0]) / 2, D.ratY0 + 0.006, (hinge[2] + tip[2]) / 2],
      shapes: [cap([tip[0], D.ratY0 - 0.001, tip[2]], [tip[0], D.ratY1 + 0.001, tip[2]], DETENT.tipR)], hinge, tip };
    parts.push(det);
    pins.push({ a: 'base', b: det.key, points: [[hinge[0], D.ratY0 - 0.004, hinge[2]], [hinge[0], D.ratY1 + 0.004, hinge[2]]], damping: 1e-5 });
    springs.push({ pin: pins.length - 1, k: DETENT.k, rest: DETENT.pre * dirToward(hinge, tip, [cx, 0, 0]) });
    contacts.push({ a: det.key, b: col.key, mu: 0.02 });   // rolka toczy się po kołkach — tarcie prawie zerowe
  }
  // przeniesienie: dźwignia + zapadka między kolumnami c (niższa) i c + 1; współrzędne (x, Y) wzgl. osi wyższej kolumny
  for (let c = 0; c < N_COL - 1; c++) {
    const hi = Xc(c + 1), K = CARRY, P = (q, y) => [hi + q[0], y, -q[1]];
    const armA = [D.pitch + K.armRad * Math.cos(K.armAngle), K.armRad * Math.sin(K.armAngle)];
    const sr = seatR(K.tipR), tip = [sr * Math.cos(K.seatAngle), sr * Math.sin(K.seatAngle)];
    const er = [Math.cos(K.seatAngle), Math.sin(K.seatAngle)], et = [er[1], -er[0]];   // na zewnątrz, do przodu (zgodnie ze wskazówkami)
    const hng = [tip[0] + K.hingeL * (K.hingeOut * er[0] - K.hingeBack * et[0]), tip[1] + K.hingeL * (K.hingeOut * er[1] - K.hingeBack * et[1])];
    const pivot = [K.pivotR * Math.cos(K.seatAngle), K.pivotR * Math.sin(K.seatAngle)];
    const u = [(tip[0] - hng[0]) / Math.hypot(tip[0] - hng[0], tip[1] - hng[1]), (tip[1] - hng[1]) / Math.hypot(tip[0] - hng[0], tip[1] - hng[1])];
    const tail = [hng[0] - u[0] * K.tailLen, hng[1] - u[1] * K.tailLen];
    // oparcie zapadki na dźwigni: blokuje obrót zapadki „do pchania” (zgodnie ze wskazówkami), na powrocie zapadka odchyla się
    const tr = [tail[0] - hng[0], tail[1] - hng[1]], trl = Math.hypot(...tr), cwT = [tr[1] / trl, -tr[0] / trl];
    const pstop = [tail[0] + cwT[0] * (K.tailR + K.pawlStopR), tail[1] + cwT[1] * (K.tailR + K.pawlStopR)];
    // oparcie dźwigni na ramie: przy końcu ramienia B (sworzeń zapadki), od strony obrotu zgodnego ze wskazówkami
    const rb = [hng[0] - pivot[0], hng[1] - pivot[1]], rbl = Math.hypot(...rb), cwB = [rb[1] / rbl, -rb[0] / rbl];
    // oparcie dźwigni: koniec ramienia B obrócony o overtravel zgodnie ze wskazówkami (dźwignia w spoczynku cofa się dalej)
    const co = Math.cos(-K.overtravel), so = Math.sin(-K.overtravel), hr = [pivot[0] + rb[0] * co - rb[1] * so, pivot[1] + rb[0] * so + rb[1] * co];
    const lstop = [hr[0] + cwB[0] * (0.0025 + 0.002), hr[1] + cwB[1] * (0.0025 + 0.002)];
    // ogranicznik skoku: koniec ramienia B po obrocie o stroke w lewo opiera się o drugi kołek ramy (warstwa nad czopami
    // przeniesienia, z dala od ich drogi i od rolki zapadki)
    const cs = Math.cos(K.stroke), sn = Math.sin(K.stroke), hm = [pivot[0] + rb[0] * cs - rb[1] * sn, pivot[1] + rb[0] * sn + rb[1] * cs];
    const rm = [hm[0] - pivot[0], hm[1] - pivot[1]], rml = Math.hypot(...rm), ccwM = [-rm[1] / rml, rm[0] / rml];
    const mstop = [hm[0] + ccwM[0] * 0.0045, hm[1] + ccwM[1] * 0.0045];
    const pv = P(pivot, D.carryY0), A3 = P(armA, 0), H3 = P(hng, 0), T3 = P(tip, 0), TL3 = P(tail, 0), PS3 = P(pstop, 0), LS3 = P(lstop, 0), MS3 = P(mstop, 0);
    const Yl = D.ratY0 - 0.004;   // płyta dźwigni między warstwą czopów a wieńcem
    const YB0 = D.carryY1 + 0.005, YB1 = D.ratY0 - 0.001;   // koniec ramienia B i kołki oparcia: nad czopami przeniesienia, pod wieńcem
    const lm = 0.008, lever = { key: `lev${c}`, kind: 'lever', c, m: lm, I: [lm * 4e-4, lm * 1.2e-3, lm * 4e-4], x: [pv[0], Yl, pv[2]],
      shapes: [
        cap([A3[0], D.carryY0 - 0.001, A3[2]], [A3[0], Yl, A3[2]], K.armTipR),          // ramię A: kołek w drodze czopu przeniesienia
        cap([H3[0], YB0, H3[2]], [H3[0], YB1, H3[2]], 0.0025),                          // koniec ramienia B (opiera się o kołki ramy)
        cap([PS3[0], D.ratY0 + 0.003, PS3[2]], [PS3[0], D.ratY1, PS3[2]], K.pawlStopR),  // oparcie zapadki (nad kołkami oparcia dźwigni)
      ], pivot: pv, armA: A3, hinge: H3 };
    parts.push(lever);
    pins.push({ a: 'base', b: lever.key, points: [[pv[0], D.carryY0, pv[2]], [pv[0], D.ratY1, pv[2]]], damping: 1e-5 });
    springs.push({ pin: pins.length - 1, k: K.leverK, rest: -K.leverPre });
    base.shapes.push({ ...cap([LS3[0], YB0, LS3[2]], [LS3[0], YB1, LS3[2]], 0.002), lever: c });
    base.shapes.push({ ...cap([MS3[0], YB0, MS3[2]], [MS3[0], YB1, MS3[2]], 0.002), lever: c, limit: true });
    contacts.push({ a: lever.key, b: 'base', mu: 0.1 }, { a: lever.key, b: `col${c}`, mu: 0.1 });
    const pm = 0.003, pl = Math.hypot(T3[0] - H3[0], T3[2] - H3[2]);
    const pawl = { key: `pawl${c}`, kind: 'pawl', c, m: pm, I: [pm * pl * pl / 12, pm * pl * pl / 3, pm * pl * pl / 12], x: [(H3[0] + T3[0]) / 2, D.ratY0 + 0.006, (H3[2] + T3[2]) / 2],
      shapes: [cap([T3[0], D.ratY0 - 0.001, T3[2]], [T3[0], D.ratY1 + 0.001, T3[2]], K.tipR), cap([TL3[0], D.ratY0 + 0.003, TL3[2]], [TL3[0], D.ratY1, TL3[2]], K.tailR)],
      hinge: H3, tip: T3, tail: TL3 };
    parts.push(pawl);
    pins.push({ a: lever.key, b: pawl.key, points: [[H3[0], D.ratY0 - 0.003, H3[2]], [H3[0], D.ratY1 + 0.003, H3[2]]], damping: 1e-6 });
    springs.push({ pin: pins.length - 1, k: K.pawlK, rest: -K.pawlPre });
    contacts.push({ a: pawl.key, b: `col${c + 1}`, mu: 0.02 }, { a: pawl.key, b: lever.key, mu: 0.1 });   // rolka zapadki: tarcie toczne
  }
  // rysik: pręt pionowy, bez obrotu (trzymany ręką), styka się ze szprychami i ogranicznikami
  const st = { key: 'stylus', kind: 'stylus', m: 0.008, I: [0, 0, 0], x: [x0 + D.pitch * 1.6, D.stylusY + 0.05, 0.04], shapes: [cap([0, D.stylusLo, 0], [0, D.stylusHi, 0], D.stylusR)] };
  st.shapes = st.shapes.map((s) => ({ a: s.a.map((v, i) => v + st.x[i]), b: s.b.map((v, i) => v + st.x[i]), r: s.r }));
  parts.push(st);
  for (let c = 0; c < N_COL; c++) contacts.push({ a: 'stylus', b: `col${c}`, mu: 0.3 });
  contacts.push({ a: 'stylus', b: 'base', mu: 0.3 });
  return { parts, pins, springs, contacts, info: { cols: N_COL, Xc: [0, 1, 2].map(Xc), stopA: STOP_A, D } };
}
// znak momentu sprężyny zapadki: dociska rolkę w stronę osi kolumny
function dirToward(hinge, tip, axis) {
  const ax = tip[0] - hinge[0], az = tip[2] - hinge[2], tx = axis[0] - tip[0], tz = axis[2] - tip[2];
  // obrót wokół +y o mały kąt: przesunięcie końca = (az, −ax)·dθ (x' = x + z·dθ, z' = z − x·dθ)
  return Math.sign(az * tx - ax * tz) || 1;
}
export { rotY };
