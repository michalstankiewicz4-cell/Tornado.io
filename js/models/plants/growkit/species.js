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
export const SPECIES = { oak: OAK };
