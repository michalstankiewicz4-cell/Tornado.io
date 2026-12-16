// GrowKit — gatunki do symulacji wzrostu (dane z literatury; źródła w docs/labs/biology.md).
// Jednostki: metry, lata; czas w roku f ∈ [0, 1) — 0 = 1 stycznia (fenologia dla Polski centralnej).
//   metamer      długość jednego członu modelu (m) — skupia 2–3 prawdziwe międzywęźla; liście na nim: leaves,
//                na końcu pędu dodatkowo rosette (u dębu liście stłoczone przy szczycie pędu); pąk z zasobem
//                v ∈ [shortMin, 1) daje krótkopęd — rozetę shortLeaves liści bez wydłużenia
//   apical       kontrola wierzchołkowa λ (Borchert–Honda): [młode, stare] — dąb: silny przewodnik za młodu, potem
//                korona rozłożysta (decurrent); λ > 0,5 — przewodnik wygrywa z bocznymi
//   alpha        ile metamerów na jednostkę zebranego światła (cały zasób drzewa)
//   maxShoot     najwięcej metamerów w jednym pędzie rocznym (wiosna + lato)
//   firstFlush   ile metamerów zawiązanych w pąku (wiosenny przyrost); nadwyżka — pęd świętojański (lato)
//   lammasAge    do jakiego wieku drzewo wypuszcza pędy świętojańskie
//   activeBuds   ile pąków bocznych przy końcu pędu może wyrosnąć (u dębu skupione przy szczycie pędu)
//   angle        kąt odejścia pędu bocznego od osi (stopnie), divergence — kąt między kolejnymi liśćmi (2/5 → 144°)
//   tropism      [optymalny kierunek (do światła), grawitropizm osi głównej, grawitropizm bocznych (ujemny —
//                konary dębu odchylają się na boki)]; shadow.up — o ile „do światła” ciągnie w górę poza gradientem cienia
//   shadow       cień: piramida a · b^−q w dół na q warstw wokseli cell (m), we własnym wokselu a · self;
//                piramida węższa niż 45° (spread — boki korony dostają światło nieba z ukosa); światło pąka
//                Q = 1 / (1 + k · cień nad nim), mniejsze w wokselu, gdzie jest więcej niż room żywych metamerów
//   shed         próg światła na metamer, poniżej którego gałąź obumiera (samooczyszczanie z gałęzi)
//   leonardo     wykładnik reguły Leonarda Δ (d^Δ = Σ d_i^Δ); r0 — promień tegorocznego pędu
//   leaf         [długość, szerokość] liścia (m); phen — fenologia: pąki, wzrost pędu, jesień, opadanie
// Pola tylko niektórych gatunków (domyślnie wyłączone — dąb liczy się jak przedtem):
//   opposite     pąki naprzeciwległe: z węzła rosną dwa pędy boczne (u dębu jeden), kolejne pary skręcone o divergence
//   leafSpread   kąt między liśćmi jednego metameru (domyślnie divergence)
//   flower       kwiatostan szczytowy na tegorocznym pędzie: { minLen (metamery), light (światło pąka szczytowego),
//                panicle [długość, szerokość] (m), color, capsule }; kwiatostan kończy oś — rośnie dalej para pąków
//                pod nim (wzrost sympodialny)
//   basal        odrosty z szyi korzeniowej: { h (m — strefa przy ziemi), p (szansa na metamer w strefie na rok), lean }
//   prune        nadpisane liczby reakcji na cięcie (tabela PR w grow.js)
//   look         wygląd: kora (bark), liść (leafShape), barwy liści { young, lammas, mature, autumn, fallen }
// Znaczniki: [B] — z badań (źródła w docs/labs/biology.md), [P] — przyjęta, do sprawdzenia.
export const OAK = {
  id: 'oak', name: 'Dąb szypułkowy', latin: 'Quercus robur',
  metamer: 0.1, leaves: 3, rosette: 4, shortMin: 0.3, shortLeaves: 5,   // [P]; liście stłoczone przy szczycie pędu [B]
  apical: [0.56, 0.46], apicalAge: 45,                                   // [P]; przewodnik za młodu, potem korona rozłożysta [B]
  alpha: 3, maxShoot: 9, firstFlush: 5, lammasAge: 30,                   // [P]; pędy świętojańskie młodych dębów [B]
  activeBuds: 4, angle: 56, divergence: 144,                             // [P], [P], filotaksja 2/5 [B]
  tropism: [0.55, 0.4, -0.06], straight: 1.4, wobble: 0.13,              // [P]
  shed: 0.025, shedYears: 2, deadStays: 3,                               // [P]
  shadow: { a: 1, b: 1.6, q: 8, k: 0.4, self: 0.3, cell: 0.25, spread: 0.6, room: 3, up: 0.12 },   // [P]; schemat — Pałubicki i in. 2009 [B]
  leonardo: 2.15, r0: 0.003,                                             // Δ w zakresie 1,8–2,3 [B], 2,15 i r0 [P]
  leaf: [0.105, 0.062],                                                  // [P]
  phen: { burst: 0.33, flush: 0.075, lammas: 0.54, autumn: 0.775, fall: [0.83, 0.93], keepDryAge: 15 },   // miesiące [B], ułamki [P]
  // wysokość drzewostanu (dobre siedlisko): Chapman–Richards dopasowany do 26–28 m w 100–120 lat [B] (współczynniki [P])
  heightRef: (t) => 30 * Math.pow(1 - Math.exp(-0.025 * t), 1.3),
};
// Lagerstremia indyjska (crape myrtle) — krzew albo małe drzewo wielopniowe; źródła w docs/labs/biology.md → „Lagerstremia”
export const CRAPE = {
  id: 'crape', name: 'Lagerstremia indyjska', latin: 'Lagerstroemia indica',
  years: 25,                                                             // domyślnie lat symulacji w laboratorium
  metamer: 0.1, leaves: 4, leafSpread: 90, rosette: 0, shortMin: 0.3, shortLeaves: 4,   // liście naprzeciwległe, dwie pary na metamer [B]; liczby [P]
  opposite: true, divergence: 90,                                        // pary skrzyżowane (naprzeciwległe/podnaprzeciwległe) [B]
  apical: [0.62, 0.52], apicalAge: 12,                                   // [P]; pokrój wazowy, wiele pni [B]
  alpha: 4.7, maxShoot: 20, firstFlush: 20, lammasAge: 0,                // [P] — dobrane do krzywej wysokości z badań (heightRef); kwitnie na tegorocznych pędach [B]
  activeBuds: 2, angle: 40, tropism: [0.5, 0.45, 0.05], straight: 1.3, wobble: 0.12,   // [P]; pokrój wzniesiony, wazowy [B]
  shed: 0.03, shedYears: 2, deadStays: 2,                                // [P]
  shadow: { a: 1, b: 1.6, q: 8, k: 0.4, self: 0.3, cell: 0.25, spread: 0.6, room: 3, up: 0.12 },   // jak dąb [P]
  leonardo: 2.15, r0: 0.0025,                                            // [P]
  leaf: [0.06, 0.03],                                                    // blaszka 2,5–7,5 cm, eliptyczna [B]
  flower: { minLen: 2, light: 0.45, panicle: [0.15, 0.09], color: [0.86, 0.36, 0.62], capsule: [0.5, 0.36, 0.2] },   // wiecha szczytowa 15–20 cm [B]; progi [P]
  basal: { h: 0.35, p: 0.3, lean: 0.35 },                                // odrosty od nasady: kilka na rok (Gilman i in. 2008) [B]; p [P]
  // cięcie (Gilman i in. 2008, Knox i Gilman 2010) [B]: odrosty wzdłuż pni rosną ze średnicą cięcia — cięcie ~6 mm nie daje
  // ich więcej niż brak cięcia, ~27 mm najwięcej; ogłowione rosną najszybciej i w ~2 lata wracają do wysokości —
  // bez osłabienia po dużej dawce, jakie badania pokazują u dębu (doseFall, doseSlow 0)
  // odrosty z pni niezależnie od światła (liczone także w cieniu korony); sproutP 0,3 dobrane tak, by ogłowienie
  // 6-letniej rośliny dało ~40 odrostów w pierwszym roku — rząd wielkości z badań (37–77 na roślinę w latach 1–2) [B]
  prune: { sproutFlat: 1, sproutCut: [0.006, 0.027], doseFall: 0, doseSlow: 0, sproutLight: 0, sproutP: 0.3 },
  phen: { burst: 0.36, flush: 0.12, lammas: 0.54, flowerAt: [0.5, 0.72], autumn: 0.78, fall: [0.82, 0.9], keepDryAge: 0 },   // późno rusza, kwitnie VII–IX, jesienią czerwienieje [B]; ułamki [P]
  look: { bark: 'crape', leafShape: 'crape', young: [0.7, 0.55, 0.3], lammas: [0.7, 0.4, 0.3], mature: [0.13, 0.28, 0.08], autumn: [0.85, 0.35, 0.1], fallen: [0.5, 0.2, 0.08] },   // młode liście czerwonawe, jesień pomarańczowo-czerwona [B]
  // wysokość (krzew/drzewo, pełne słońce): 'Natchez' i 'Carolina Beauty' — 3,5–4,4 m po ~6 latach, 4,7–5,5 m po ~8
  // (Gilman i in. 2008) [B]; krzywa Chapmana–Richardsa przez te punkty, do ~8 m [P]
  heightRef: (t) => 8 * Math.pow(1 - Math.exp(-0.12 * t), 1.2),
};
export const SPECIES = { oak: OAK, crape: CRAPE };
