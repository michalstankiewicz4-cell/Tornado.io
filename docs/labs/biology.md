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

## Laboratorium

- Pasek: **▶ Rośnij** (spacja), **Wiek** (lata, ułamek — pora roku), tempo 0,25–16 lat/s, **Wiosna / Lato / Jesień /
  Zima** (ten sam rok).
- Opis: wiek, wysokość (z porównaniem), pierśnica na 1,3 m, korona, metamery, liście; wykres wysokości i pierśnicy.
- Okno Drzewo: gatunek, lata symulacji, ziarno, λ młode i stare, α, próg samooczyszczania, wykładnik Leonarda,
  foto- i grawitropizm, kąt odgałęzień — **Wyhoduj od nowa**.
- Okno Widok: liście, kamera dopasowana do drzewa, ujęcia (całe drzewo, korona od dołu, pień, liście, z góry).
- Zapis: `tornado.biology.v1`. Dla AI: `BiologyApi.grow(p)`, `at(lata)`, `season(nazwa)`, `play(bool)`,
  `view(ujęcie)`, `state()`, `stats()`, `frame()`.

## Dalej (propozycje)

Wiatr (kołysanie gałęzi i drganie liści), żołędzie i kwiaty, korzenie, więcej gatunków (sosna — okółki co rok,
brzoza — zwisające pędy), las: kilka drzew w jednej siatce cienia (konkurencja), siedlisko (żyzność, woda).
Do przeniesienia do GameLaboratory razem z PlantKit.

## Źródła

- W. Pałubicki i in., *Self-organizing tree models for image synthesis*, ACM TOG 28(3), 2009.
- R. Borchert, H. Honda, *Control of development in the bifurcating branch system of Tabebuia rosea*, Bot. Gaz. 1984.
- A. Runions, B. Lane, P. Prusinkiewicz, *Modeling trees with a space colonization algorithm*, 2007.
- K. Shinozaki i in., *A quantitative analysis of plant form — the pipe model theory*, 1964.
- C. Eloy, *Leonardo's rule, self-similarity and wind-induced stresses in trees*, Phys. Rev. Lett. 2011.
- J. M. Favre, B. Juncker, *Variations in expression of episodic growth by in vitro-cultured shoots of oak*, 1989.
- R. Harmer, *The effect of bud position on branch growth and bud abscission in Quercus petraea*, 1991.
- Lammas growth (przegląd); F. Hallé, R. Oldeman — modele architektoniczne drzew.
- European Atlas of Forest Tree Species (JRC): *Quercus robur*; drzewostany dębowe 100–120 lat: 26–28 m.
