# Laboratorium biologiczne (`labs/biology.html`)

Pierwszy moduł: **wzrost drzewa rok po roku** — dąb szypułkowy (*Quercus robur*) od żołędzia. GrowKit:
`js/models/plants/growkit/` (`species.js` — dane gatunku, `grow.js` — symulacja, `mesh.js` — wygląd w chwili t,
`textures.js` — kora i liść liczone w przeglądarce). Strona: `js/labs/biology/biology.js`, `ui/pages/biology.css`.

## Co jest w GameLaboratory i co się przydało

- **PlantKit** (`js/models/plants/plantkit.js`, laboratorium roślin, 26 gatunków): każda roślina to *gotowy dorosły
  kształt* z reguł pokroju (okółki, konary, rozety), bez wzrostu w czasie. Przydało się: opisy pokroju gatunków
  (dąb: krótki masywny pień, kilka ciężkich konarów, szeroka otwarta korona), pomysł kory i liści rysowanych kodem
  (tu od nowa, w wyższej rozdzielczości i z mapami normalnych), wiatr w shaderze (na później).
- **Przeświecanie liści** `js/render/translucency.js` (kopia z GameLaboratory) — liść pod słońce świeci
  żółtozielono, światło niesie cień.
- **ForestKit, vegetation.js** — impostory i las (na później: wiele drzew rosnących razem).
- Laboratorium życia (LifeKit) i SkinKit dotyczą zwierząt i ludzi — tu nieużyte.

## Analiza: jak modeluje się wzrost drzew

| Podejście | Na czym polega | Dla nas |
|---|---|---|
| L-systemy (Lindenmayer 1968, Prusinkiewicz i Lindenmayer 1990) | przepisywanie symboli — moduły rosną według reguł gatunku | pokrój zapisany z góry; drzewo nie „wie” o świetle ani o sąsiadach |
| Modele architektoniczne (Hallé i Oldeman 1970; dąb — model Rauha: rytmiczny wzrost monopodialny, gałęzie jak pień) | opis typu rozgałęzień, rytmu i kierunku osi | dobre do oceny, czy wynik przypomina gatunek |
| Kolonizacja przestrzeni (Runions, Lane, Prusinkiewicz 2007) | pąki rosną w stronę wolnych „znaczników” przestrzeni | korona wypełnia zadaną bryłę — kształt narzucony |
| **Model samoorganizujący się** (Pałubicki, Horel, Longay, Runions, Lane, Měch, Prusinkiewicz 2009) | pąki konkurują o światło (cień w wokselach), zasób dzielony na rozgałęzieniach (Borchert i Honda 1984) — kształt *wynika* | **wybrany**: drzewo rośnie samo, rok po roku, i reaguje na światło |

Pozostałe prawa z literatury, które model wykorzystuje:

- **Reguła Leonarda / model rurek** (Leonardo da Vinci; Shinozaki i in. 1964): suma przekrojów gałęzi nad
  rozgałęzieniem = przekrój pod nim, ogólnie d^Δ = Σ d_i^Δ; pomiary wielu gatunków dają Δ ≈ 1,8–2,3, a Eloy (2011)
  wyjaśnia regułę odpornością na wiatr. Tu Δ = 2,15; drewno nie maleje, gdy gałąź odpadnie.
- **Rytmiczny wzrost dębu**: pęd rośnie skokami (w hodowli ~12–14 dni wydłużania, 6–8 dni spoczynku — Favre
  i Juncker 1989); wiosenny przyrost jest zawiązany w pąku, a latem młode dęby wypuszczają **pędy świętojańskie**
  z nowych, czerwonawych liści — u starszych drzew coraz rzadziej, u brzozy i wierzby ich nie ma.
- **Pąki przy szczycie pędu**: u dębu pąki skupiają się przy końcu pędu („okółek”), stamtąd wyrastają nowe pędy
  (Harmer 1991, *Q. petraea*) — w modelu wyrosnąć mogą tylko 4 pąki boczne najbliżej końca pędu.
- **Krótkopędy**: słabszy pąk nie wydłuża się, tylko wypuszcza rozetę liści (wnętrze korony).
- **Samooczyszczanie**: gałąź w cieniu, która przez 2 lata zbiera za mało światła na metamer, obumiera, stoi
  szara jeszcze 3 lata i odpada — pień oczyszcza się od dołu.
- **Fenologia (Polska centralna)**: pąki pękają w maju, przyrost ~4 tygodnie, pędy świętojańskie w lipcu, jesień
  od października (liście brązowieją), opadanie do listopada; młode dęby trzymają suche liście do wiosny
  (marcescencja).
- **Wysokość z wiekiem**: dąb w drzewostanie na dobrym siedlisku ma 26–28 m w 100–120 lat, dojrzały 30–35 m
  (Europejski Atlas Gatunków Drzew, JRC); krzywa porównawcza w laboratorium: Chapman–Richards dopasowany do tych
  liczb (30 · (1 − e^(−0,025·t))^1,3). Drzewo rosnące samotnie jest niższe i ma szerszą koronę.

## Model (grow.js)

Co roku:

1. **Cień**: każdy żywy pąk rzuca cień w siatce wokseli 0,25 m — piramida w dół (a · b^−q na q-tej warstwie,
   b = 1,6, 8 warstw, węższa niż 45°: boki korony dostają światło nieba z ukosa).
2. **Światło pąka** Q = 1 / (1 + k · cień nad nim); w wokselu, w którym jest więcej niż 3 żywe metamery, mniej
   (konkurencja o przestrzeń).
3. **W stronę korzenia**: Q gałęzi = suma Q pąków nad nią.
4. **Samooczyszczanie** (wyżej).
5. **Od korzenia** zasób v = α · Q pnia dzielony na każdym rozgałęzieniu: oś główna λ · Q_g, boczna (1 − λ) · Q_b
   (Borchert–Honda). λ maleje z wiekiem (0,56 → 0,46 przez 45 lat): dąb za młodu ma przewodnik, potem rozkłada
   koronę.
6. **Los pąka**: ⌊v⌋ metamerów (0,1 m, 3 liście; na końcu pędu rozeta 4 liści), wiosną najwyżej 5, nadwyżka latem
   (pęd świętojański, do 30. roku). Kierunek: poprzedni + do światła (gradient cienia) + grawitropizm (oś główna w górę,
   boczne lekko na boki) + drobny los; odgałęzienie 56° od osi, liście co 144° (filotaksja 2/5).
7. **Promienie** z reguły Leonarda od końców (pęd tegoroczny 3 mm) do pnia; w sezonie przyrost kambium od maja
   do sierpnia.

Wynik dla ziarna 1 (domyślne parametry):

| Wiek | Wysokość | Pierśnica | Korona | Żywe metamery | Liście latem |
|---|---|---|---|---|---|
| 10 lat | 4,0 m | 6 cm | 2,5 m | 727 | 1,4 tys. |
| 20 lat | 7,4 m | 17 cm | 5,7 m | 4,1 tys. | 7,3 tys. |
| 30 lat | 9,7 m | 29 cm | 8,3 m | 14 tys. | 25 tys. |
| 40 lat | 11,3 m | 46 cm | 12,0 m | 38 tys. | 62 tys. |
| 50 lat | 12,5 m | 59 cm | 14,9 m | 75 tys. | 106 tys. |

Dąb samotny w polu: niższy niż w drzewostanie (11 m w 40 lat wobec ~16 m), z koroną szerszą niż wysoką i grubym
pniem — jak u dębów rosnących na otwartej przestrzeni. Symulacja 50 lat: ~1–2 s, 70 lat: ~7 s.

## Wygląd (mesh.js, textures.js)

- Gałęzie: rury wzdłuż osi (łańcuchy metamerów) z ramką przenoszoną równolegle, 3–18 boków wg grubości; pęd
  tegoroczny wydłuża się w ~4 tygodnie po pęknięciu pąków; szyja korzeniowa rozszerzona.
- Kora: młoda gładka, oliwkowoszara z przetchlinkami → stara z głębokimi podłużnymi bruzdami, listwami łamanymi na
  płyty i porostami (mieszane wg grubości gałęzi; mapa normalnych z tej samej wysokości); pęd tegoroczny zielonawy,
  martwa gałąź szara.
- Liść: odwrotnie jajowaty, 5 par zaokrąglonych płatów, uszka u nasady, nerwy w mapie normalnych; złożony w płytkie V,
  przeświecający; barwa z instancji: młody jasnożółtozielony (świętojański czerwonawy), dojrzały ciemnozielony,
  jesienią brązowy; długość 8,4–12,6 cm.
- Cienie liści z tą samą przezroczystością (głębia z mapą liścia).

## Przycinanie (biologia 0.2.0)

Zamówienie (właściciel, 2026-12-16): drzewo za każdym razem wychodzi to samo; symulacja wzrostu i odrastania po
przycięciu gałęzi — „to by mogło ewoluować w poradnik dla ogrodników”; powiększanie, kąt cięcia, zbliżenie do miejsca
cięcia; research, jak to naukowo działa.

### Co mówią badania

- **Dominacja wierzchołkowa.** Wierzchołek pędu hamuje wyrastanie pąków bocznych (auksyna płynąca w dół; dziś wiadomo,
  że współdziałają cukry, cytokininy i strigolaktony). Zabranie wierzchołka (skrócenie) budzi pąki tuż pod cięciem; na
  pędzie pionowym silne pędy wyrastają ok. 15–20 cm pod cięciem, na pochylonym (45–60° od pionu) dalej od cięcia.
  Im mocniejsze cięcie, tym silniej drzewo odrasta — odbudowuje równowagę między koroną a korzeniami
  (UGA Extension B949; Cline 1991; Barbier i in. 2023).
- **Skrócenie, redukcja, prześwietlenie.** Skrócenie do pąka (heading) daje wiele silnych pędów i gęstą koronę;
  cięcie do bocznej gałęzi co najmniej 1/3 grubości ciętej (redukcja, ANSI A300) przekazuje jej prowadzenie i mniej
  pobudza pąki; usunięcie całej gałęzi u nasady (prześwietlenie) prawie nie daje odrostów (MSU Extension; ANSI A300).
  Naraz nie usuwa się więcej niż ok. 25 % liści korony.
- **Gdzie ciąć: obrączka.** Gałąź usuwa się tuż za obrączką (zgrubieniem u nasady), nie na równo z pniem: w obrączce jest
  strefa, która odgradza rozkład drewna (Shigo). Na równo z pniem rana jest szersza — u dębu błotnego, platana i klonu
  32–51 % szersza od gałęzi, przy obrączce 4–6 % (Neely 1988) — i więcej w niej przebarwień i próchnicy.
- **Kikut.** Kikut nad pąkiem zamiera do pąka (po skróceniu platanu ~2,5 cm w rok) i opóźnia zarastanie; w sadzie
  jabłoni długość kikuta (0,5–2 cm) ani kąt cięcia nie zmieniały liczby i długości nowych pędów (Schupp i in. 2019).
- **Kąt cięcia.** Tradycyjna rada „45°, skośnie od pąka” (żeby woda spływała) nie ma mocnego potwierdzenia: skos
  zwiększa pole rany, a zarastanie zależy od jej szerokości; u dębu wirginijskiego rodzaj cięcia (45° czy prostopadle)
  nie miał istotnego wpływu na przebarwienia — liczyło się pole rany razem z grubością gałęzi względem pnia.
- **Zarastanie.** Rana zarasta od brzegu drewnem rannym (kalusem); najważniejsza jest szerokość rany, kształt mało;
  rany do ~12 mm zarastają w jeden sezon, a tempo rośnie z przyrostem pnia na grubość (Neely 1970, 1979, 1988).
  Narastanie odbywa się, gdy pień przyrasta — głównie od maja do lipca.
- **Pora roku.** Po cięciu w spoczynku zapasy w korzeniach są nietknięte i odrosty są najsilniejsze; po cięciu w sezonie
  wegetacji odrosty są słabsze (zapasy już zużyte); w sadach wyniki dla cięcia letniego są niejednoznaczne.
- **Dąb.** Dąb szypułkowy łatwo wypuszcza pędy z pąków śpiących (wilki, odrosty przybyszowe); w drzewostanach ich liczba
  zależy głównie od światła i zagęszczenia, a samo podkrzesywanie i jego termin mało ją zmieniały (Kerr i Harmer 2001;
  Attocchi 2013).

### Model (grow.js: `cuts`, `applyCut`, `cutWound`)

- Cięcie `{ t, node, pos, kind, angle }`: chwila (lata, ułamek — pora roku), metamer, miejsce wzdłuż niego, rodzaj
  (`bud` — 1 cm nad pąkiem, `stub` — tam, gdzie kliknięto, `collar` — cała gałąź przy obrączce, `flush` — na równo
  z pniem), kąt (0–60° od prostopadłego). W spoczynku przed pękaniem pąków działa jeszcze w tym roku, w sezonie i po nim
  — od następnej wiosny.
- **Skrócenie:** wszystko nad cięciem znika (w chwili cięcia), cięty metamer zostaje kikutem i zamiera. Pąki pod cięciem
  budzą się: 3 metamery na pędzie pionowym, do 6 na poziomym; na drewnie starszym niż 3 lata to pąki śpiące — budzą się
  z malejącym prawdopodobieństwem (0,85 · e^(−(wiek−3)/20)). Górny przejmuje oś (rząd osi, kierunek bliżej osi).
  Zasób, który szedł do usuniętej części, ×1,6 (zapasy, korzenie) trafia prosto do obudzonych pąków przez 3 lata
  (połowa co rok), najwięcej do górnego; po cięciu w sezonie — połowa.
- **Redukcja:** gdy tuż pod cięciem jest gałąź boczna ≥ 1/3 grubości ciętej, a drewno ma 3+ lata — gałąź przejmuje
  prowadzenie (rząd osi, grawitropizm), pąki się nie budzą.
- **Usunięcie przy obrączce / na równo:** cała gałąź od miejsca wyrastania znika; jej zasób (×0,6) przez 3 lata wraca
  do węzła na pniu, gdzie dzielony jest jak zwykle — wierzchołek osi zostaje, więc odrostów prawie nie ma.
- **Rana (`cutWound`):** szerokość = średnica w miejscu cięcia (×1,05 przy obrączce, ×1,4 na równo), długość =
  szerokość / cos(kąt), pole elipsy; drewno ranne narasta od brzegu 2× szybciej niż przyrost na grubość pędu, na którym
  jest rana, w sezonie od pękania pąków do końca lata; kikut dłuższy niż 2 cm opóźnia zarastanie (zamiera do pąka).
  W widoku: krąg kalusa i odsłonięte drewno ze słojami, które maleje, gdy rana zarasta.
- Drzewo po cięciu liczy się od nowa z listą cięć; los w symulacji idzie dalej inaczej, więc reszta korony po cięciu też
  trochę się zmienia (jak inny osobnik w tym samym miejscu). Cięcie wcześniejsze niż ostatnie usuwa późniejsze.

Przykład (ziarno 7, dąb 12-letni, luty — spoczynek): skrócenie przewodnika na 3,8 m nad pąkiem (drewno 2-letnie, 11 mm)
i usunięcie przy obrączce gałęzi 30,5 mm z wysokości 1,6 m. Pod skróceniem ruszają trzy pędy, rana 11 mm zarasta
w pierwszym sezonie; rana po gałęzi 31 mm (7,6 cm²) — w drugim; ta sama gałąź na równo z pniem i skosem 30° — rana 41,5 mm
(15,6 cm²). Po 3,5 roku drzewo przycięte ma 5,8 m (bez cięcia 6,3 m) i więcej liści (4,0 tys. wobec 3,7 tys.) — gęstsza
korona z odrostów.

## Laboratorium

- Pasek: **▶ Rośnij** (spacja), **Wiek** (lata, ułamek — pora roku), tempo 0,25–16 lat/s, **Wiosna / Lato / Jesień /
  Zima** (ten sam rok).
- Opis: wiek, wysokość (z porównaniem), pierśnica na 1,3 m, korona, metamery, liście; wykres wysokości i pierśnicy.
- Okno Drzewo: gatunek, lata symulacji, ziarno, λ młode i stare, α, próg samooczyszczania, wykładnik Leonarda,
  foto- i grawitropizm, kąt odgałęzień — **Wyhoduj od nowa**.
- Okno Widok: liście, kamera dopasowana do drzewa, ujęcia (całe drzewo, korona od dołu, pień, liście, z góry).
- Pasek: **🎲 Nowe drzewo** — inny osobnik (nowe ziarno losowania, cięcia znikają).
- Okno **Przycinanie**: ✂ Wskaż gałąź (kliknięcie w korę), 🔍 Zbliż, rodzaj cięcia, kąt, opis skutków z badań
  (z ostrzeżeniem przy > 25 % liści), ✂ Tnij (w chwili z suwaka Wiek), lista cięć z raną i czasem zarastania, 🔍 i ✕.
  Kółko myszy przybliża do 12 cm.
- Zapis: `tornado.biology.v1`. Dla AI: `BiologyApi.grow(p)`, `at(lata)`, `season(nazwa)`, `play(bool)`,
  `view(ujęcie)`, `state()`, `stats()`, `frame()`; przycinanie: `branches({ order, min })`, `axis(node)`,
  `select({ node, pos })`, `cut({ kind, angle })`, `cuts()`, `uncut(i)`, `zoom(i | 'sel')`, `newTree(seed?)`, `camera()`, `setCamera()`.

## Dalej (propozycje)

Przycinanie: poradnik krok po kroku (formowanie młodego drzewa, podkrzesywanie, redukcja korony) z oceną cięcia,
opadanie odciętej gałęzi, próchnica pod złym cięciem (przebarwienie drewna w przekroju). Wiatr (kołysanie gałęzi i drganie liści), żołędzie i kwiaty, korzenie, więcej gatunków (sosna — okółki co rok,
brzoza — zwisające pędy), las: kilka drzew w jednej siatce cienia (konkurencja), siedlisko (żyzność, woda).
Do przeniesienia do GameLaboratory razem z PlantKit.

## Źródła

Przycinanie:
- UGA Extension, *Basic Principles of Pruning Woody Plants* (B949): dominacja wierzchołkowa, odrastanie przy cięciu.
- M. G. Cline, *Apical dominance*, Bot. Rev. 57, 1991; F. Barbier i in., *Auxin-independent effects of apical dominance…*,
  Plant Physiol. 192(2), 2023.
- MSU Extension, *Managing tree height and apical dominance in apple orchards* (skrócenie a prześwietlenie).
- ANSI A300 Part 1 (Pruning): redukcja do bocznej ≥ 1/3 średnicy, najwyżej ~25 % liści naraz.
- A. L. Shigo, *A New Tree Biology*, 1986; natural target pruning (obrączka, strefa ochronna).
- D. Neely, *Healing of wounds on trees*, J. Amer. Soc. Hort. Sci. 95, 1970; *Tree wounds and wound closure*,
  J. Arboric. 5(6), 1979; *Closure of branch pruning wounds with conventional and ‘Shigo’ cuts*, J. Arboric. 14(11), 1988.
- J. R. Schupp i in., *Stub length and stub angle did not influence renewal shoot number…*, HortTechnology 29(1), 2019.
- *Effect of removal pruning cut angle on branches that lack collars* (Acer rubrum, Quercus virginiana), preprint 2026.
- Univ. of Florida, *Heading cut detail* (kikut zamiera ~2,5 cm).
- G. Kerr, R. Harmer, *Production of epicormic shoots on oak (Quercus robur): effects of frequency and time of pruning*,
  Forestry 74, 2001; G. Attocchi, *Effects of pruning and stand density on the production of new epicormic shoots…*,
  Ann. For. Sci. 70, 2013.

- W. Pałubicki i in., *Self-organizing tree models for image synthesis*, ACM TOG 28(3), 2009.
- R. Borchert, H. Honda, *Control of development in the bifurcating branch system of Tabebuia rosea*, Bot. Gaz. 1984.
- A. Runions, B. Lane, P. Prusinkiewicz, *Modeling trees with a space colonization algorithm*, 2007.
- K. Shinozaki i in., *A quantitative analysis of plant form — the pipe model theory*, 1964.
- C. Eloy, *Leonardo's rule, self-similarity and wind-induced stresses in trees*, Phys. Rev. Lett. 2011.
- J. M. Favre, B. Juncker, *Variations in expression of episodic growth by in vitro-cultured shoots of oak*, 1989.
- R. Harmer, *The effect of bud position on branch growth and bud abscission in Quercus petraea*, 1991.
- Lammas growth (przegląd); F. Hallé, R. Oldeman — modele architektoniczne drzew.
- European Atlas of Forest Tree Species (JRC): *Quercus robur*; drzewostany dębowe 100–120 lat: 26–28 m.
