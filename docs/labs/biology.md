# GrowKit — wzrost roślin

> Laboratorium biologiczne i genetyczne roślin są od 2026-12-26 tylko w GameLaboratory (`labs/biology.html`, `labs/genetics.html`). Tutaj GrowKit
> i strona `js/labs/biology/` prowadzą nasz dąb ([oak-beauty.md](oak-beauty.md)), a z samego GrowKit korzysta też dąb z symulacji
> ([oak.md](oak.md)). Opis obejmuje wszystkie gatunki, bo ich dane i reguły zostały w kodzie.

Pierwszy moduł: **wzrost drzewa rok po roku**, zaczęty od dębu szypułkowego (*Quercus robur*) od żołędzia. Potem
doszły kolejne gatunki:
- drzewa i krzewy, liczone wspólnym modelem z polami gatunku: lagerstremia, brzoza, wierzba płacząca, dzika róża;
- rośliny zielne, liczone osobnym modelem w sezonie: słonecznik, pszenica jara, tulipan, oset, życica.

GrowKit: `js/models/plants/growkit/`:
- `species.js` — dane gatunków;
- `grow.js` — symulacja drzew i krzewów;
- `herb.js` — rośliny zielne;
- `mesh.js` — wygląd w chwili t;
- `textures.js` — kora i liście liczone w przeglądarce;
- `grow-worker.js` — liczenie w wątku.

Strona: `js/labs/biology/biology.js`, `ui/pages/biology.css`.

Gatunki w kolejności opisu: dąb (cały opis do „Laboratorium”), lagerstremia, brzoza, dzika róża, wierzba płacząca,
rośliny zielne, opadanie liści.

Przycinanie mają tylko dąb i lagerstremia, bo tylko dla nich są reguły cięcia z badań. Pozostałe gatunki mają
`noPrune` albo są roślinami zielnymi; okno Przycinanie jest wtedy nieczynne.

**Liczby w tym opisie** (właściciel, 2026-12-16): każda liczba wejściowa modelu ma znacznik — **[B]** z badań (źródło
obok albo w „Źródłach”), **[P]** przyjęta, do sprawdzenia (dobrana tak, żeby wynik był sensowny, bez pomiaru za nią).
Liczby w tabelach i przykładach wyników to wyniki symulacji, nie dane wejściowe. Te same znaczniki są przy liczbach
w kodzie (`species.js`, `grow.js` — tabela `PR`).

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
  wyjaśnia regułę odpornością na wiatr. Tu Δ = 2,15 [P] (w zakresie z badań [B]); drewno nie maleje, gdy gałąź odpadnie.
- **Rytmiczny wzrost dębu**: pęd rośnie skokami (w hodowli ~12–14 dni wydłużania, 6–8 dni spoczynku [B] — Favre
  i Juncker 1989); wiosenny przyrost jest zawiązany w pąku, a latem młode dęby wypuszczają **pędy świętojańskie**
  z nowych, czerwonawych liści — u starszych drzew coraz rzadziej, u brzozy i wierzby ich nie ma.
- **Pąki przy szczycie pędu**: u dębu pąki skupiają się przy końcu pędu („okółek”), stamtąd wyrastają nowe pędy
  (Harmer 1991, *Q. petraea*) [B] — w modelu wyrosnąć mogą tylko 4 [P] pąki boczne najbliżej końca pędu.
- **Krótkopędy**: słabszy pąk nie wydłuża się, tylko wypuszcza rozetę liści (wnętrze korony).
- **Samooczyszczanie**: gałąź w cieniu, która przez 2 lata [P] zbiera za mało światła na metamer (próg 0,025 [P]),
  obumiera, stoi szara jeszcze 3 lata [P] i odpada — pień oczyszcza się od dołu.
- **Fenologia (Polska centralna)** [B — miesiące; P — dokładne ułamki roku]: pąki pękają w maju (0,33 roku), przyrost
  ~4 tygodnie (0,075), pędy świętojańskie w lipcu (0,54), jesień od października (0,775, liście brązowieją), opadanie
  do listopada (0,83–0,93); młode dęby trzymają suche liście do wiosny (marcescencja [B]; do 15 lat [P]).
- **Wysokość z wiekiem**: dąb w drzewostanie na dobrym siedlisku ma 26–28 m w 100–120 lat, dojrzały 30–35 m [B]
  (Europejski Atlas Gatunków Drzew, JRC); krzywa porównawcza w laboratorium: Chapman–Richards dopasowany do tych
  liczb (30 · (1 − e^(−0,025·t))^1,3 — współczynniki [P], dobrane do liczb [B]). Drzewo rosnące samotnie jest niższe i ma szerszą koronę.

## Model (grow.js)

Co roku:

1. **Cień**: każdy żywy pąk rzuca cień w siatce wokseli 0,25 m [P] — piramida w dół (a · b^−q na q-tej warstwie,
   a = 1, b = 1,6, 8 warstw, we własnym wokselu 0,3 a, rozszerzenie 0,6 woksela na warstwę — węższa niż 45°: boki
   korony dostają światło nieba z ukosa; wszystko [P]; schemat cienia z modelu Pałubickiego i in. 2009 [B]).
   Pąk pod ziemią (zwisający konar, który zszedł poniżej gruntu) ma światło 0. Wcześniej wypadał z siatki i dostawał
   pełne światło, przez co u części drzew (np. ziarno 8) od ok. 40. roku liczba pędów rosła wykładniczo i strona się wieszała.
2. **Światło pąka** Q = 1 / (1 + k · cień nad nim), k = 0,4 [P]; w wokselu, w którym jest więcej niż 3 [P] żywe
   metamery, mniej (konkurencja o przestrzeń); „do światła” ciągnie też w górę o 0,12 [P].
3. **W stronę korzenia**: Q gałęzi = suma Q pąków nad nią.
4. **Samooczyszczanie** (wyżej).
5. **Od korzenia** zasób v = α · Q pnia (α = 3 [P]) dzielony na każdym rozgałęzieniu: oś główna λ · Q_g, boczna
   (1 − λ) · Q_b (Borchert–Honda [B]). λ maleje z wiekiem (0,56 → 0,46 przez 45 lat [P]; że dąb za młodu ma przewodnik,
   a potem rozkłada koronę [B]).
6. **Los pąka**: ⌊v⌋ metamerów (0,1 m [P], 3 liście [P]; na końcu pędu rozeta 4 liści [P] — skupienie liści przy
   szczycie pędu dębu [B]), w pędzie najwyżej 9 [P], wiosną najwyżej 5 [P], nadwyżka latem (pęd świętojański [B], do
   30. roku [P]); słabszy pąk (v ≥ 0,3 [P]) — krótkopęd z 5 [P] liśćmi. Kierunek: poprzedni (waga 1,4 [P]) + do
   światła (0,55 [P]) + grawitropizm (oś główna 0,4 [P] w górę, boczne −0,06 [P] — lekko na boki) + drobny los (0,13 [P]);
   odgałęzienie 56° [P] od osi, liście co 144° (filotaksja 2/5 [B]).
7. **Promienie** z reguły Leonarda od końców (pęd tegoroczny 3 mm [P]) do pnia; w sezonie przyrost kambium od maja
   do sierpnia [B].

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

- Gałęzie: rury wzdłuż osi (łańcuchy metamerów) z ramką przenoszoną równolegle, 3–18 boków wg grubości (grafika); pęd
  tegoroczny wydłuża się w ~4 tygodnie [B] po pęknięciu pąków; szyja korzeniowa rozszerzona (do 1,6 × [P]).
- Kora: młoda gładka, oliwkowoszara z przetchlinkami → stara z głębokimi podłużnymi bruzdami, listwami łamanymi na
  płyty i porostami (mieszane wg grubości gałęzi; mapa normalnych z tej samej wysokości); pęd tegoroczny zielonawy,
  martwa gałąź szara.
- Liść: odwrotnie jajowaty, 5 par zaokrąglonych płatów, uszka u nasady, nerwy w mapie normalnych; złożony w płytkie V,
  przeświecający; barwa z instancji: młody jasnożółtozielony (świętojański czerwonawy), dojrzały ciemnozielony,
  jesienią brązowy; długość 8,4–12,6 cm, szerokość ~6 cm [P] (w typowym zakresie dla dębu szypułkowego, do sprawdzenia).
- Cienie liści z tą samą przezroczystością (głębia z mapą liścia).

Cięcie przy nasadzie gałęzi bocznej (biologia 0.3.3): pierwszy metamer gałęzi zaczyna się w osi macierzystej, więc jego
początek leży w drewnie macierzystym. Skrócenie i kikut liczą się teraz od kory: powierzchnia cięcia (koło o promieniu
gałęzi) wychodzi cała poza korę, s = (R_mac + r · |cos θ|) / sin θ (`stubIn`). Wcześniej skrócenie „1 cm nad pąkiem”
przy nasadzie wypadało w pniu, więc rany nie było widać, a krótki kikut przecinał korę i krążek rany miał wycięcie.
Opóźnienie zarastania liczy się z części kikuta ponad korą.

Doktor modeli (biologia 0.3.2, `python3 tools/doctor.py plants/`): 13 etapów i wariantów drzewa. Znalazł prześwity
w starych drzewach. Rura gałęzi bocznej zaczynała się otwarta w osi gałęzi macierzystej, a gruba gałąź (prawie jak
macierzysta) wystawała brzegiem poza jej korę, więc od boku widać było wnętrze. Końce pędów (pierścień 0,55 r) też były
otwarte. Teraz gałąź boczna ma denko na początku, płaski koniec po cięciu ma denko, a wierzchołek pędu kończy się szpicem.
Wszystkie 13 modeli są czyste, kora ma ok. 15 % trójkątów więcej (dąb 7, 40 lat: 598 tys. zamiast 520 tys.).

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
  rany do ~12 mm zarastają w jeden sezon, a tempo rośnie z przyrostem pnia na grubość (Neely 1970, 1979, 1988): rany
  szerokości 50 mm u jesionu, glediczji i dębu błotnego zwężały się o 2,6 mm na każdy 1 mm przyrostu pnia (Neely 1970).
  Narastanie odbywa się, gdy pień przyrasta — głównie od maja do lipca.
- **Pora roku.** Po cięciu w spoczynku zapasy w korzeniach są nietknięte i odrosty są najsilniejsze; po cięciu w sezonie
  wegetacji odrosty są słabsze (zapasy już zużyte); w sadach wyniki dla cięcia letniego są niejednoznaczne.
- **Dąb.** Dąb szypułkowy łatwo wypuszcza pędy z pąków śpiących (wilki, odrosty przybyszowe); w drzewostanach ich liczba
  zależy głównie od światła i zagęszczenia, a samo podkrzesywanie i jego termin mało ją zmieniały (Kerr i Harmer 2001;
  Attocchi 2013). Pąki śpiące dębu bezszypułkowego żyją jako pąki co najmniej 40 lat (Fontaine i in. 1999); w drewnie
  gałęzi drzew liściastych wybudzono 2–4 pędy dłuższe niż 4 cm na metr (van Sambeek i in. 2003).
- **Wilki na poziomych konarach.** Na konarach poziomych dominacja wierzchołkowa znika całkiem; wilki (silne pionowe
  pędy z pąków śpiących) wyrastają na górnej powierzchni płaskich konarów (UGA B949); mocniejsze cięcie zimowe daje
  więcej i dłuższe wilki (Bussi i in. 2011, oliwka).
- **Za mocne cięcie.** Wzrost przycinanej gałęzi spada proporcjonalnie do usuniętych liści, najbardziej w pierwszym
  roku, a wzrost przenosi się na nieprzycięte części (Gilman i Grabosky 2009); po 5 latach pień przyrastał na grubość
  najszybciej przy dawce 25 %, wolniej przy 50 i 75 % (Gilman 2015) — stąd zalecenie ≤ 25 % liści w roku (ANSI A300).
  Zapasy w korzeniach są najniższe w oknie od końca przyrostu pędów do późnego lata; cięcie na samym początku albo
  końcu sezonu zostawia ich najwięcej (Kays i Canham 1991).

### Model (grow.js: `cuts`, `applyCut`, `cutWound`)

- Cięcie `{ t, node, pos, kind, angle }`: chwila (lata, ułamek — pora roku), metamer, miejsce wzdłuż niego, rodzaj
  (`bud` — 1 cm [P] nad pąkiem, `stub` — tam, gdzie kliknięto, `collar` — cała gałąź przy obrączce, `flush` — na równo
  z pniem), kąt (od −60° do +60° od prostopadłego; znak to tylko kierunek skosu, rana zależy od wartości bezwzględnej). W spoczynku przed pękaniem pąków działa jeszcze w tym roku, w sezonie i po nim
  — od następnej wiosny. Wszystkie liczby reakcji są w tabeli `PR` w `grow.js` ze znacznikami [B] / [P].
- **Skrócenie:** wszystko nad cięciem znika (w chwili cięcia), cięty metamer zostaje kikutem i zamiera. Pąki pod cięciem
  budzą się: 2 metamery na pędzie pionowym [B — 15–20 cm, UGA B949], do 6 na poziomym [P — badania mówią tylko „dalej”];
  na drewnie starszym niż 3 lata [P] to pąki śpiące — budzi się 0,3 na metamer [B — 2–4 na metr, van Sambeek i in. 2003],
  bez spadku do 40 lat [B — Fontaine i in. 1999], później coraz mniej (e^(−(wiek−40)/20) [P]); wyżej położone mniej
  zmniejszone (−12 % na metamer od cięcia [P]). Górny przejmuje oś (rząd osi, kierunek bliżej osi: waga 1,5 [P]).
  Zasób, który szedł do usuniętej części, × 1,6 [P] (zapasy, korzenie — kierunek „mocniej tnie, silniej odrasta” [B])
  trafia prosto do obudzonych pąków przez 3 lata [P] (połowa co rok [P]), najwięcej do górnego (wagi 0,6^k [P]).
- **Redukcja:** gdy tuż pod cięciem jest gałąź boczna ≥ 1/3 grubości ciętej [B — ANSI A300], a drewno ma 3+ lata
  [P — z definicji skracania do pąka na pędach do 2 lat, Univ. of Florida] — gałąź przejmuje prowadzenie (rząd osi,
  grawitropizm), pąki się nie budzą.
- **Usunięcie przy obrączce / na równo:** cała gałąź od miejsca wyrastania znika; jej zasób (× 0,6 [P]) przez 3 lata [P]
  wraca do węzła na pniu, gdzie dzielony jest jak zwykle — wierzchołek osi zostaje, więc odrostów prawie nie ma [B].
- **Pora roku:** zapas po cięciu × 0,5 [P], gdy cięcie wypada od końca przyrostu pędów do późnego lata (0,41–0,75 roku;
  okno z badań [B — Kays i Canham 1991], ułamek [P]); w spoczynku i na samym początku lub końcu sezonu — pełny.
- **Dawka (za mocne cięcie):** liczy się ułamek liści usuniętych wszystkimi cięciami w roku (proxy: zeszłoroczne
  metamery). Do 25 % [B — ANSI A300, Gilman 2015] bez kary; powyżej zapas po cięciu maleje o 2 × nadwyżkę (najmniej
  0,6) [P], a całe drzewo przez 2 lata [P] dostaje mniej zasobu o nadwyżkę (najwyżej o połowę) [P] — pień przyrasta
  wolniej [B — kierunek z Gilmana 2015]. Wynik (ziarno 1, 30 lat, usunięcie przy obrączce 1, 3, 6, 10 konarów w 20. roku):
  pierśnica po 10 latach 27,8 / 25,8 / 21,0 / 20,8 cm wobec 27,5 cm bez cięcia.
- **Wilki:** przez 3 lata [P] po cięciu pąk śpiący na wierzchu konaru (kierunek pąka w górę: składowa ≥ 0,4 [P]) na
  drewnie od 3 lat [P], gdy konar jest poziomy (≥ 60° od pionu [P]; że na poziomych konarach dominacja znika, a wilki
  wyrastają na wierzchu [B — UGA B949]), budzi się z szansą 0,02 [P] na rok × światło × (1 + 4 · dawka [P] — kierunek
  „mocniej tnie, więcej wilków” [B — Bussi i in. 2011]). Wilk rośnie pionowo, z grawitropizmem osi głównej. Wilków bez
  cięcia model nie liczy (żeby drzewo nieprzycinane się nie zmieniło) — [P].
- **Rana (`cutWound`):** szerokość = średnica w miejscu cięcia (× 1,05 przy obrączce, × 1,4 na równo [B — Neely 1988:
  4–6 % i 32–51 %]), długość = szerokość / cos(kąt), pole elipsy; szerokość maleje o 2,6 mm na 1 mm przyrostu na grubość
  pędu, na którym jest rana [B — Neely 1970], w sezonie od pękania pąków do końca lata [B]; kikut dłuższy niż 2 cm [P]
  opóźnia zarastanie o 1 rok + 1 rok na każde 5 cm (najwyżej 4) [P] (że kikut zamiera i opóźnia zarastanie [B]).
  W widoku: krąg kalusa i odsłonięte drewno ze słojami, które maleje, gdy rana zarasta.
- Drzewo po cięciu liczy się od nowa z listą cięć; los w symulacji idzie dalej inaczej, więc reszta korony po cięciu też
  trochę się zmienia (jak inny osobnik w tym samym miejscu). Cięcie wcześniejsze niż ostatnie usuwa późniejsze.

Przykład — wynik symulacji (ziarno 7, dąb 12-letni, luty — spoczynek): skrócenie przewodnika na 3,8 m nad pąkiem
(drewno 2-letnie, 11 mm) i usunięcie przy obrączce gałęzi 30,5 mm z wysokości 1,6 m. Pod skróceniem ruszają dwa pędy;
rana 11 mm zarasta do 14. roku (pęd pod nią przyrasta ok. 2 mm rocznie — 2,6 × 2 mm ≈ 5 mm zwężenia na rok); rana po
gałęzi 31 mm (7,6 cm²) — do 15. roku; ta sama gałąź na równo z pniem i skosem 30° — rana 41,5 mm (15,6 cm²), do 16. roku.
Po 3,5 roku drzewo przycięte ma 5,7 m (bez cięcia 6,3 m) i podobnie liści (3,7 tys.) — z odrostów.

## Laboratorium

- Pasek: **▶ Rośnij** (spacja), **Wiek** (lata, ułamek — pora roku), tempo 0,25–16 lat/s, **Wiosna / Lato / Jesień /
  Zima** (ten sam rok).
- Opis: wiek, wysokość (z porównaniem), pierśnica na 1,3 m, korona, metamery, liście; wykres wysokości i pierśnicy.
- Okno Drzewo: gatunek (11, lista z `SPECIES`), lata symulacji (od 1 — rośliny zielne), ziarno, λ młode i stare, α, próg samooczyszczania, wykładnik Leonarda,
  foto- i grawitropizm, kąt odgałęzień — **Wyhoduj od nowa**.
- Okno Widok: liście, kamera dopasowana do drzewa, ujęcia (całe drzewo, korona od dołu, pień, liście, z góry).
- Pasek: **🎲 Nowe drzewo** — inny osobnik (nowe ziarno losowania, cięcia znikają).
- Okno **Przycinanie** (dąb i lagerstremia; u innych gatunków nieczynne, z wyjaśnieniem): ✂ Wskaż gałąź (kliknięcie w korę), 🔍 Zbliż, rodzaj cięcia, kąt, opis skutków z badań
  (z ostrzeżeniem przy > 25 % liści), ✂ Tnij (w chwili z suwaka Wiek), lista cięć z raną i czasem zarastania, 🔍 i ✕.
  Kółko myszy przybliża do 12 cm; W A S D przesuwa kamerę, Q / E — w górę / w dół.
  Czerwony pierścień wskazanego miejsca leży w płaszczyźnie cięcia: przechyla się o kąt z suwaka i wydłuża w elipsę
  (1/cos kąta), tak jak potem rana.
- Liczenie (biologia 0.3.0): symulacja w osobnym wątku (`js/models/plants/growkit/grow-worker.js`), karta pokazuje
  rok i liczbę metamerów, strona w tym czasie odpowiada; nowe liczenie (🎲, Wyhoduj, cięcie, ✕) przerywa poprzednie.
  Limit 600 tys. metamerów (`MAX_NODES`, [P] — ochrona pamięci): przy skrajnych parametrach (70 lat, α 3,5, bez
  samooczyszczania — ponad milion metamerów) symulacja kończy się na roku, w którym limit przekroczono (wtedy 58.),
  i mówi o tym w oknie Drzewo (`tree.limit`). Na stronie zostaje odebranie drzewa z wątku i budowa modelu (~1 s przy
  50 latach). `BiologyApi` liczy od razu na stronie (bez wątku) i pojawia się, gdy pierwsze drzewo jest gotowe.
- Odrosty po cięciu (biologia 0.3.1): pędy z pąków obudzonych cięciem (także pąk przejmujący oś) i wilki dostają
  w symulacji `regrow` = rok wyrośnięcia; dziedziczą go wszystkie metamery, które z nich wyrosną. Kora takich
  metamerów ma miedziany odcień (`aMark` w `mesh.js`). Drzewo bez cięć nie ma żadnego oznaczonego metameru.
- Chwila cięcia zaokrąglana w dół do 0,001 roku — cięcie nie wypada po chwili z suwaka (wcześniej gałąź czasem
  zostawała widoczna przy zatrzymanym czasie).
- Zapis: `tornado.biology.v1`. Dla AI: `BiologyApi.grow(p)`, `at(lata)`, `season(nazwa)`, `play(bool)`,
  `view(ujęcie)`, `state()`, `stats()`, `frame()`; przycinanie: `branches({ order, min })`, `axis(node)`,
  `select({ node, pos })`, `cut({ kind, angle })`, `cuts()`, `uncut(i)`, `zoom(i | 'sel')`, `newTree(seed?)`, `camera()`, `setCamera()`.

## Lagerstremia (biologia 0.4.0)

Lagerstremia indyjska (*Lagerstroemia indica*, crape myrtle): krzew albo małe drzewo, zwykle wielopniowe, 3–9 m
(odmiany od 0,5 do 12 m), korona wazowa albo zaokrąglona. Liście naprzeciwległe albo podnaprzeciwległe (bywają
skrętoległe i po trzy), eliptyczne, 2,5–7,5 cm; młode czerwonawe, jesienią żółte, pomarańczowe, czerwone. Kwiaty
w wiechach szczytowych 15–20 cm na tegorocznych pędach, kwitnie od lipca do września (60–120 dni); kwiatostan jest
zamknięty (wyrasta na końcu pędu i go kończy), torebki nasienne zostają na zimę. Rusza późno (połowa kwietnia
w Arkansas, maj w Nowym Jorku). Kora gładka, łuszczy się cienkimi płatami — plamy kremowe, cynamonowe, szare.
Odrasta od nasady i z korzeni (odrosty, które w szkółkach się usuwa).

Cięcie (Gilman i Knox 2005, Gilman i in. 2008 — 'Natchez' i 'Carolina Beauty', 4 lata cięcia w marcu; Knox i Gilman,
EDIS EP399):
- „Crape murder”, czyli ogłowienie, to cięcie 4–5-letniego drewna (~27 mm) na 1,2–1,5 m. Ogłowienie
  i ogławianie z „głowami” (~18 mm) dają dziesiątki odrostów wzdłuż pni: 37–135 na roślinę rocznie wobec 0–12 bez cięcia.
  Odrostów jest tym więcej, im grubsze cięcie. Długie odrosty rosną tuż pod dużymi cięciami: pionowe, bez rozgałęzień,
  wyginają się pod własnym ciężarem i się łamią.
- Cięcie „ołówkowe” (pędy ~5–6 mm, końce korony) nie daje więcej odrostów niż brak cięcia. Pobudza pąki pod cięciem,
  a kwiaty powstają na końcach nowych pędów.
- Po ogłowieniu rośliny rosną najszybciej: 'Natchez' ucięty na 1,2–1,5 m w marcu miał jesienią 4,4 m (bez cięcia
  4,7 m). Wielkość wraca w ciągu ~2 lat. Pokrój jest tym bardziej wzniesiony, im mocniejsze cięcie.
- Ogłowienie opóźnia kwitnienie do miesiąca ('Natchez', lata 1–2) i skraca je. Liczba wiech maleje ze średnicą cięcia.

### Czy algorytm jest ten sam?

W rdzeniu tak: światło z cienia wokseli, zasób od korzenia (Borchert–Honda), wydłużanie pędów, reguła Leonarda,
samooczyszczanie, fenologia i wszystkie reguły cięcia z dębu (dominacja wierzchołkowa, pąki pod cięciem, obrączka,
zarastanie rany, dawka, wilki). Same parametry nie wystarczą — doszły cztery reguły, włączane przez gatunek
(`species.js`), dąb liczy się bez nich jak przedtem (te same liczby przykładu z ziarnem 7, wysokość ziarna 1):

| Reguła | Dąb | Lagerstremia |
|---|---|---|
| Pąki w węźle (`opposite`) | jeden, skrętolegle 2/5 [B] | para naprzeciwległa, pary skrzyżowane [B]; zasób po połowie [P] |
| Koniec pędu (`flower`) | pąk szczytowy — oś rośnie dalej | pęd ≥ 2 metamery w świetle ≥ 0,45 [P] kończy się wiechą [B]; oś przejmuje para pąków pod nią — wzrost sympodialny [B], pędy mają rząd osi |
| Odrosty od nasady (`basal`) | brak | pąk do 0,35 m nad ziemią budzi się z szansą 0,3 na rok [P] (kilka odrostów rocznie, Gilman i in. 2008 [B]) |
| Odrosty po cięciu (`prune`) | wilki na wierzchu poziomych konarów, szansa × światło | z każdej strony pni [B], bez zależności od światła, rosną ze średnicą cięcia: 0 przy 6 mm, pełne przy 27 mm [B]; 0,3 na metamer — dobrane, by ogłowienie dało ~40 odrostów w 1. roku (rząd wielkości z badań [B]) |
| Osłabienie po dużej dawce | > 25 % liści — wzrost wolniejszy przez 2 lata (Gilman 2009, 2015) [B] | brak: ogłowione rosną najszybciej [B] |

Wspólna zmiana: wilk korzysta z zapasu po cięciu jak pąki pod cięciem, z wagą 0,3 [P] — wcześniej nie dostawał zasobu
i nie rósł. Przykład dębu (ziarno 7) bez zmian, bo nie ma w nim wilków.

Parametry wzrostu lagerstremii (α 4,7, λ 0,62 → 0,52, pęd do 20 metamerów — długie odrosty po ogłowieniu [B]) są
dobrane do krzywej wysokości z badań (`heightRef`: 3,5–4,4 m po ~6 latach, 4,7–5,5 m po ~8): model daje 1,8 / 3,3 / 4,1 /
6,7 m po 3 / 6 / 8 / 15 latach (krzywa 1,9 / 3,6 / 4,5 / 6,4).

Wynik cięcia w modelu (ziarno 1 i 2, cięcia w marcu 6. roku, jak w doświadczeniu):

| | odrosty z pni (lata 6 / 7 / 8, które wyrosły) | wysokość 6 / 7 / 8 / 9 [m] | wiechy 6 / 7 / 8 |
|---|---|---|---|
| bez cięcia | 0 | 3,0 / 3,5 / 3,9 / 4,3 | 81–85 / 110–115 / 155–158 |
| „ołówkowe” (40 cięć ~5 mm) | 0–2 | 2,6–2,7 / 3,1 / 3,5 / 3,9–4,0 | 67–86 / 88–101 / 141–158 |
| ogłowienie (5–7 cięć ~17–18 mm na 1,35 m) | 45 / 8 / 0 (ziarno 1) | 2,3–2,5 / 3,3 / 3,7 / 4,1–4,2 | 78–87 / 111–118 / 174–192 |

Zgadza się z badaniami: ogłowienie daje dziesiątki odrostów, malejących w kolejnych latach, a cięcie ołówkowe nie
daje ich wcale. Ogłowiona roślina szybko odrasta. Nie zgadza się (do sprawdzenia): w modelu ogłowienie nie
opóźnia kwitnienia — pora kwitnienia jest stała (`phen.flowerAt`), a liczba wiech nie maleje.

Wygląd: kora z plamami (`crapeBark`), liść eliptyczny (`crapeLeaf`), liście parami (dwie pary na metamer,
skrzyżowane), wiechy jako stożki z kwiatkami w teksturze (`floretMap`), od `flowerAt` do końca kwitnienia, potem torebki
do wiosny. Koniec osi, z którego rosną dalej pędy, ma pełną grubość i denko (bez szpica — inaczej pnie wyglądały
jak łańcuch). Pierśnica: najgrubszy żywy pęd na 1,3 m (wiele pni). Doktor: `plants/crape-…` — 11 modeli, czyste.

## Brzoza (biologia 0.6.0)

Brzoza brodawkowata (*Betula pendula*): drzewo do 25–30 m, za młodu wąsko stożkowe, z cienkimi, zwisającymi
gałązkami. Kora biała, łuszcząca się, z czarnymi przetchlinkami, u nasady starszych drzew czarna i spękana. Liście
trójkątne do rombowych, 3–6 (7) cm, podwójnie piłkowane, 5–6 par nerwów, ogonek 2–3 cm, jesienią żółte. Kotki
męskie po 2–4 na końcach pędów (3–6 cm), żeńskie krótsze, wzniesione, kwitnie w kwietniu i maju, owocostany zwisają
od lipca do września. Źródła: RHS, Woodland Trust, Royal Botanic Gardens Victoria (HortFlora), KPU, UConn.

Model: ten sam co dąb, tylko liczby gatunku (`species.js` → `BIRCH`) i wygląd. Nowe ogólne rzeczy w GrowKit:
- **Liść z parametrów** (`makeLeaf` w `textures.js`): kształt (elipsa, jajowaty, romb, trójkąt, lanceta, równowąski,
  sercowaty), ogonek, ząbki (podwójne), klapy z kolcami, nerwy pierzaste albo równoległe. Proporcje daje
  `look.leafAspect`. Przyda się kolejnym gatunkom.
- **Trzecia warstwa kory** (`look.rough`): gruba kora od podanego promienia, tu czarna u nasady (7–14 cm [P]). Próg
  starej kory też zależy od gatunku (`look.oldR`: brzoza biała od ~1 cm, dąb od 1,2 cm jak dotąd).
- **Kotki** (`catkin`): męskie zawiązane latem, zimą zwinięte, w kwietniu wydłużone i żółte, potem opadają. Żeńskie
  wiosną wzniesione, latem zwisające i brązowe, jesienią się rozsypują.
- **Próg przezroczystości liścia** (`look.alphaTest` 0,25): małe liście z daleka uśredniały się z tłem i korona
  wyglądała na bezlistną. To kwestia obrazu, nie biologii.

Wzrost: α 3,0 i λ 0,64 → 0,50 w 25 lat dobrane do krzywej wysokości (`heightRef`, ~13 m w 20 lat, ~23 m w 50 [P]):
model 3,1 / 6,9 / 13,3 / 15,6 / 19,0 m po 5 / 10 / 20 / 30 / 45 latach (krzywa 2,9 / 6,5 / 13,0 / 17,7 / 22,1). Doktor:
`plants/birch-…`, 4 modele, czyste.

Przycinanie (biologia 0.7.1): wyłączone (`noPrune`). Reguł cięcia brzozy nie zbadaliśmy, a reguły dębu do niej
nie pasują: przycięta wiosną brzoza mocno cieknie sokiem, więc tnie się ją latem albo jesienią. Okno Przycinanie
jest nieczynne, a zapisane cięcia są pomijane.

## Dzika róża (biologia 0.9.0)

Róża dzika, psia (*Rosa canina*):
- Krzew liściasty, zwykle 1–5 m [B], około 3 m [B]. Wiele łukowatych pędów pokrytych hakowatymi kolcami [B].
- Liście nieparzystopierzaste z 5–7 piłkowanymi listkami, listki 1,5–4 cm [B].
- Kwiaty pojedyncze, 4–6 cm, z 5 płatkami, bladoróżowe lub białe, po 1–5, kwitną VI–VII [B].
- Owoce (szupinki) czerwone, jajowate, 1,5–2 cm. Dojrzewają jesienią i zostają na krzewie miesiącami [B].

Model: ten sam co drzewa. Doszły trzy rzeczy, wszystkie włączane polami gatunku:
- **`weep.from` i `weep.upright`**: pęd rośnie najpierw `from` metamerów w górę, potem się wygina, czyli jest
  łukowaty. Dotyczy też pędów od nasady (`basal`).
- **`bloom`**: kwiat na końcu krótkiego pędu bocznego (do `len` metamerów) wyrosłego z zeszłorocznego drewna.
  Kwitnie w roku, w którym pęd wyrósł. Owoc zostaje do `end` (tu do marca następnego roku), a który pęd zakwitnie,
  rozstrzyga los. Kwiat i owoc są z części, typ `rose` w `HERB_FLOWER`: 5 płatków jaśniejszych u nasady i żółte
  pręciki, potem owoc zielony, czerwony, a w końcu ciemniejący.
- **Liść złożony** (`look.leafShape.pinnate`): osadka z parami listków i listkiem szczytowym na jednej teksturze.

### Pokrój krzewu: basitonia i odnawianie pędów (biologia 0.10.0)

Krzew różni się od drzewa tym, gdzie roślina rozgałęzia się najsilniej. U drzewa wygrywają pędy przy szczycie
(akrotonia). U krzewu wygrywają pędy u nasady (basitonia), bo pąk szczytowy słabo hamuje pąki przy ziemi [B:
Barthélémy i Caraglio 2007; CIRAD — basitonia leży u podstaw pokroju krzewiastego]. Dzika róża rośnie szybko przez
pierwsze lata, w 5–8 lat osiąga pełny rozmiar, a potem rośnie wolniej [B]. Krzew bez cięcia się starzeje i ogałaca,
a młode pędy od nasady są najżywotniejsze [B, poradniki].

W modelu doszły trzy pola `basal`:
- **`lam`**: kontrola wierzchołkowa w strefie nasady (0,3 zamiast λ całej rośliny). Pędy od nasady dostają większą
  część zasobu niż przy zwykłym podziale.
- **`q`**: pąk od nasady rośnie też z zapasów korzeni, nie tylko ze światła przy ziemi (`Qb` co najmniej `q`). Bez
  tego nowe pędy w cieniu krzewu prawie nie rosły.
- **`life` i `lifeVar`**: pęd od nasady żyje `life` lat (7 ± 40%), potem obumiera nad strefą nasady. Strefa
  z pąkami zostaje i wypuszcza nowe pędy. Rozrzut sprawia, że pędy nie giną wszystkie naraz.

Liczby `lam`, `q`, `life`, `lifeVar`, `p` są przyjęte [P]. Nie znalazłem badań, które podawałyby długość życia pędu
dzikiej róży w latach. Lagerstremia (`basal` bez tych pól) i dąb liczą się jak przedtem.

Wysokość (ziarna 1 i 2): po 2 / 3 / 5 / 8 / 12 latach 0,7–0,8 / 0,9–1,1 / 1,5–1,8 / 2,7–2,8 / 3,5–3,8 m (krzywa
1,7 / 2,1 / 2,6 / 2,9 / 3,0). Żywych pędów od nasady 6–22. Wysokość nie rośnie bez końca, bo stare pędy zamierają
(po 15 latach 1,5–2,1 m, potem odrasta).

Kolce (`look.prickles`): płaskie, hakowate, pochylone w dół pędu, rozproszone, ok. 2,5 na 10 cm, 8 mm [P: gęstość
i wielkość; B: kształt].

Łuk i kwiaty (biologia 0.11.0):
- **Łuk pędu liczony przez wszystkie lata:** pęd łukowaty (`weep.from`) wygina się według numeru metameru w osi
  (`ax`), liczonego od nasady przez wszystkie lata. Wcześniej liczba ta zaczynała się od nowa co rok, więc przedłużenie
  zeszłorocznego pędu znów szło w górę i krzew wyglądał na sztywny. Teraz pęd od nasady idzie w górę ok. 0,5 m, potem
  przewisa i dalej rośnie łukiem [B: pędy łukowate, przewisające]. U wierzby (bez `from`) bez zmian.
- **Kwiaty w kwiatostanach:** po 1–5 na końcu krótkiego pędu (`bloom.cluster`) [B], na krótkich szypułkach
  odchylonych od osi.

Po 9 latach na kwitnienie nadaje się ok. 320 końców krótkich pędów. Przy udziale 0,45 [P] i 1–5 kwiatach w kwiatostanie
daje to kilkaset kwiatów na krzewie. Przycinanie wyłączone (`noPrune`). Doktor: `plants/rose-…`, 4 modele, czyste.

## Wierzba płacząca (biologia 0.8.0)

Wierzba płacząca złota (*Salix × sepulcralis* ‘Chrysocoma’, mieszaniec *S. alba* ‘Vitellina’ × *S. babylonica*),
najczęściej sadzona wierzba płacząca.
- Pokrój: do 15 m wysokości i szerokości w 10–20 lat (do ok. 22 m) [B]. Łukowate konary kończą się złotożółtymi
  gałązkami [B], które zwisają prawie pionowo, często do ziemi [B]. Pień krótki, korona często szersza niż wysoka [B].
- Kora szarobrązowa, głęboko spękana [B].
- Liście wąskolancetowate, 8–15 × 1–2 cm, drobno piłkowane, długo zaostrzone, ogonek do 1 cm [B]. Młode
  żółtozielone, potem błyszczące zielone [B].
- Kotki 1,5–3 cm, smukłe, pojawiają się razem z liśćmi w kwietniu [B]; u ‘Chrysocoma’ obupłciowe [B].
- Rośnie szybko, żyje krótko [B].

Model: ten sam co dąb. Nowa reguła `weep` (pędy zwisające) w `grow.js`: pędy od rzędu `weep.order` (tu gałązki na
konarach) mają grawitropizm, który na pierwszych `weep.k` metamerach przechodzi od wartości gatunku do `weep.g`
(ujemny). Pęd zgina się więc od razu i zwisa; tak samo rosną jego przedłużenia w kolejnych latach i pędy z niego.
Gatunki bez `weep` (dąb, lagerstremia, brzoza) liczą się jak przedtem.

Zwisające pędy wiszą jeden pod drugim i ocieniają się. Przy cieniu dębu prawie wszystkie zamierały. Wierzba ma
wąskie liście, więc cień jest rzadszy: `shadow.a` 0,5 zamiast 1, pojemność woksela 5, próg samooczyszczania 0,01.
Liczby są przyjęte [P].

Wzrost: α 5,0 i λ 0,63 → 0,45 w 15 lat dobrane do krzywej wysokości (~9 m w 10 lat, ~13 m w 20 [P]): model
10,5 / 12,4 / 14,0 m po 10 / 20 / 30 latach (krzywa 8,6 / 12,9 / 14,7). Szerokość korony podobna jak wysokość albo
większa. Na pędach zwisających wyrasta 76–91% żywych metamerów.

Wygląd: kora jak u dębu (szarobrązowa, spękana). Młoda kora ma złoty odcień (`look.youngTint`), a pęd tegoroczny
własną barwę (`look.shoot`). Domyślne wartości zostawiają dąb, lagerstremię i brzozę bez zmian. Liść z parametrów
(`makeLeaf`, lanceta z drobnymi ząbkami), kotki tylko jednego rodzaju (pole `female`).

Przycinanie: wyłączone (`noPrune`), bo reguł cięcia wierzby nie zbadaliśmy. Doktor: `plants/willow-…`, 4 modele,
czyste. Dąb bez zmian.

Uwaga: przewodnik zostaje mocny, więc z daleka korona jest bardziej stożkowa niż u starej wierzby z krótkim pniem.
Słabsza kontrola wierzchołkowa daje kształt bardziej zaokrąglony, ale drzewo za niskie (6–9 m po 30 latach). Do
dalszego dopasowania.

## Rośliny zielne (biologia 0.7.0)

Słonecznik, pszenica jara, tulipan, oset (ostrożeń lancetowaty) i trawa (życica trwała). U roślin zielnych model
drzewa nic nie daje: nie ma lat przyrostu na grubość, konkurencji pąków o światło ani pierścieni pnia. Wzrost w sezonie
zależy od kalendarza rozwoju gatunku: wschody, kolejne liście co filochron, wydłużanie łodygi, kwitnienie, dojrzewanie
i zasychanie. Dlatego jest osobny model `herb.js` (`growTree` przekazuje mu gatunek z polem `herb`). Zwraca węzły
w tej samej postaci co drzewo, więc rysuje je ten sam `mesh.js`.

Model (`herb.js`):
- **Pęd** to ciąg węzłów (metamerów). Kolejny węzeł pojawia się co `phyllo` (filochron). Długości międzywęźli, liści
  i grubość łodygi to profile wzdłuż pędu (`internode`, `leafLen`, `radius`). Liście siedzą po jednym (skrętolegle,
  `divergence`), po dwa (naprzeciwlegle) albo dwurzędowo (180°, trawy).
- **Cykl** (`cycle`, ułamki roku): wschody, początek zasychania liści (od dołu: `senesceUp`), zrzucenie liści,
  zaschnięcie łodygi i jej zniknięcie. Typ: jednoroczna (`annual`), dwuletnia (`biennial`: rok 1 rozeta, rok 2 łodyga,
  kwitnienie i śmierć), wieloletnia (`perennial`: co rok od nowa z cebuli albo kępy).
- **Rozkrzewienie** (`shoots`, `tiller`): pędy boczne u nasady. Część kwitnie (`flowerShare`), reszta zostaje płonna.
  **Rozgałęzienie** (`branch`) to pędy z kątów górnych liści, z własnym koszyczkiem (oset).
- **Kwiat** (`flower`: typ, otwarcie, przekwitnięcie, koniec, wielkość, barwy) siedzi na szczycie pędu. Rysuje go
  `mesh.js` (`HERB_FLOWER`) z części geometrii. Każda część ma etap zależny od czasu: pąk, kwiat, owoc.
  - `cup`: tulipan, 6 listków okwiatu z ciemną plamą u nasady, potem torebka.
  - `head`: koszyczek słonecznika. Tarcza z kwiatów rurkowych w spiralach Fibonacciego, kwiaty języczkowe dookoła.
    Pąk patrzy w górę, kwitnący na wschód, dojrzały zwiesza się.
  - `spike`: kłos pszenicy, około 20 kłosków, z zielonego złoty.
  - `grassSpike`: kłos życicy, płaski, kłoski bokiem do osi.
  - `thistle`: koszyczek ostu. Okrywa z kolcami, fioletowy pędzel kwiatów, potem biały puch, który się rozwiewa.
- Wygląd: łodyga zielona z żeberkami (`herbStem`), liść z parametrów (`makeLeaf`, ten sam co u brzozy). Liście
  traw są wygięte w łuk (`look.leafBend`), a zasychające żółkną według barwy gatunku (`look.dryTint`).

Rośliny zielne nie mają przycinania: okno jest nieczynne, nie da się wskazać gałęzi i nie ma znacznika. Pola okna
Drzewo (dominacja wierzchołkowa, zasób na światło…) ich nie zmieniają.

Liczby ([B] z badań i opisów botanicznych, [P] przyjęte):
- **Słonecznik** (*Helianthus annuus*):
  - łodyga zwykle 1–3 m [B], w modelu 1,9 m [P];
  - liście sercowate, ząbkowane, na długich ogonkach, 10–40 cm [B];
  - dolne naprzeciwległe, wyżej skrętoległe, dolne największe [B];
  - jeden koszyczek do 30 cm [B];
  - w nocy koszyczek zwraca się na wschód, rozwinięty już nie wędruje, często zwisa [B];
  - siew koniec IV, kwitnie w VII, dojrzewa w IX [P].
- **Pszenica jara** (*Triticum aestivum*):
  - fazy według skali Zadoksa [B];
  - źdźbła boczne z kątów dolnych liści [B], w modelu źdźbło główne i 2 boczne [P];
  - 7 liści na źdźble [P], liście dwurzędowo [B];
  - kłos około 20 kłosków [B], 0,8 m wysokości [P];
  - siew IV, kłos VI, zbiór VIII [P].
- **Tulipan** (*Tulipa gesneriana*):
  - 2–6 liści skrętoległych, mniejszych ku górze [B], w modelu 3 [P];
  - jeden kwiat, 6 listków okwiatu, często z plamą u nasady [B];
  - kwitnie wiosną, latem liście zamierają i cebula odpoczywa [B];
  - wysokość 0,4 m [P].
- **Oset** (*Cirsium vulgare*):
  - dwuletni: rok 1 rozeta [B], zimozielona [B];
  - rok 2 łodyga z kolczastymi skrzydełkami, rozgałęziona w górze, do 1,5 m (bywa wyżej) [B];
  - liście 10–40 cm, klapy zakończone kolcem, mniejsze ku górze [B];
  - koszyczki 2,5–5 cm, fioletowe, z kolczastą okrywą [B];
  - owoce z puchem rozwiewa wiatr, po wydaniu nasion roślina zamiera [B].
- **Życica trwała** (*Lolium perenne*):
  - trawa kępkowa [B];
  - źdźbła do 60 (90) cm [B];
  - blaszki 6–20 cm × 1,5–5 mm, błyszczące od spodu [B];
  - kłos 8–22 cm, kłoski ułożone bokiem do osi, na przemian [B];
  - liczba pędów w kępie: 8 / 20 / 35 w kolejnych latach [P].

Doktor: `plants/sunflower-…`, `wheat-…`, `tulip-…`, `thistle-…`, `grass-…`, 14 modeli czystych. Dąb bez zmian
(ziarno 1: 11,26 m, pierśnica 0,459 m, 142 543 metamerów; przykład z ziarnem 7 identyczny).

## Opadanie liści i ściółka (biologia 0.5.0)

- **Usychanie na drzewie:** przez `DRY` = 0,025 roku (~9 dni) [P] przed opadnięciem liść przechodzi od barwy jesiennej
  do suchej, brązowej (`look.fallen`), zwija się (szerokość −40 %) i zwisa. Chwila opadnięcia każdego liścia jest
  z `phen.fall` jak dotąd. Liście zostające na zimę (młody dąb, marcescencja) są suche do wiosny, a spadają, gdy
  pękają pąki (pąki wypychają je wiosną — [B], ~2 tygodnie rozrzutu [P]).
- **Spadanie:** spadające liście to obraz w czasie rzeczywistym. Startują z liści, które właśnie usychają, i spadają
  z prędkością ~1 m/s, trzepocząc na boki i kołysząc się. Ruch liści i płytek to według badań trzepotanie
  (z boku na bok) i koziołkowanie (Andersen, Pesavento, Wang 2005). Prędkość 1 m/s jest policzona z oporu płaskiej blaszki
  (Cd ~1,2, ~80 g/m²) — nie z pomiaru [P]. Ile leci naraz — pokazowo: w biegu z tempa opadania i tempa czasu
  (najwyżej 150 na s), przy zatrzymanym czasie kilka na sekundę, gdy liście właśnie usychają. Naprawdę przy
  zatrzymanym czasie spadałoby kilka liści na minutę.
- **Ściółka:** liść leży tam, gdzie upadł: pod swoją gałęzią, odniesiony o 0,15–0,5 wysokości spadania [P]. Liście
  o kształcie symetrycznym spadają szybciej i bliżej drzewa, a klapowane i niesymetryczne dalej (Biviano i Jensen 2025).
  Leży płasko, brązowieje i ciemnieje, kurczy się z masą
  M = e^(−k·t), k = 0,45 na rok [B]: ściółka dębu traci w pierwszym roku 25–55 % masy (zebrane wyniki z badań
  w workach siatkowych), czyli k ≈ 0,3–0,8. Zimą rozkład jest wolniejszy (< 10 % w pierwszych 50 dniach) — model
  tego nie uwzględnia [P]. Liść znika, gdy zostanie 35 % masy (~2,3 roku) [P]. Liczone 4 ostatnie lata, najwyżej
  50 tys. liści naraz [P] — przy większej liczbie co któryś liść (ten sam przy każdym widoku). Dane roku liczone raz.
- Losowania liścia są teraz takie same bez względu na to, czy liść jest na drzewie, czy już spadł (wcześniej liście
  rozety ze szczytu pędu losowały inaczej po opadnięciu sąsiednich, więc ściółka nie zgadzałaby się z drzewem);
  w lecie liczba i ułożenie liści bez zmian.

## Dalej (propozycje)

Przycinanie:
- poradnik krok po kroku (formowanie młodego drzewa, podkrzesywanie, redukcja korony) z oceną cięcia;
- opadanie odciętej gałęzi;
- próchnica pod złym cięciem (przebarwienie drewna w przekroju);
- reguły cięcia z badań dla brzozy, wierzby i róży (dziś `noPrune`).

Rośliny:
- wiatr (kołysanie gałęzi i drganie liści);
- żołędzie;
- korzenie;
- więcej gatunków, np. sosna (okółki co rok);
- las: kilka drzew w jednej siatce cienia (konkurencja);
- siedlisko (żyzność, woda).

Dopasowanie:
- wierzba: korona bardziej zaokrąglona przy tej samej wysokości;
- róża: liczby `basal.lam`, `q`, `life` z pomiarów, gdy się znajdą;
- okno Drzewo dla roślin zielnych: pola modelu drzewa ich nie zmieniają.

Wspólne DNA roślin (mieszanie cech gatunków) — zrobione jako osobne laboratorium genetyczne (GameLaboratory, `docs/labs/genetics.md`).

Lista pomysłów do zrobienia (z grzybami): `TODO.md`.

Do przeniesienia do GameLaboratory razem z PlantKit.

## Źródła

Dzika róża:
- RHS, *Rosa canina*: łukowaty krzew ~3 m, kolczaste pędy, kwiaty 5 cm, pojedynczo lub po kilka, czerwone owoce
  jesienią. https://www.rhs.org.uk/plants/16017/rosa-canina/details
- Wikipedia, *Rosa canina*: 1–5 m, łukowate pędy z hakowatymi kolcami, 5–7 listków, owoce 1,5–2 cm, zostają miesiącami.
- SAPS, *Dog-rose*: listki 15–40 mm, kwiaty 4–6 cm po 1–5, VI–VII. https://www.saps.org.uk/trees/rosacan.htm
- Woodland Trust: 2–3 pary listków, kwiaty z 5 płatkami, owoce czerwone, jajowate.
- D. Barthélémy, Y. Caraglio, *Plant architecture: a dynamic, multilevel and comprehensive approach to plant form,
  structure and ontogeny*, Annals of Botany 99, 2007; CIRAD/GreenLab, kurs architektury roślin: akrotonia i basitonia
  jako podstawa pokroju drzewa i krzewu.
- Monaco Nature Encyclopedia, *Rosa canina*: 1,5–2,5 m, szybki wzrost przez pierwsze lata, pełny rozmiar w 5–8 lat,
  krzew zwisający, prawie półkulisty.

Wierzba płacząca:
- RHS, *Salix × sepulcralis* var. *chrysocoma*: do 15 m wysokości i szerokości, łukowate konary z gałązkami złotożółtymi,
  dojrzałość 10–20 lat; kotki z liśćmi wiosną. https://www.rhs.org.uk/plants/81798/salix-sepulcralis-var-chrysocoma/details
- Wikipedia, *Salix ‘Chrysocoma’*: mieszaniec *S. alba* ‘Vitellina’ × *S. babylonica*, do ok. 22 m, kora szarobrązowa,
  głęboko spękana, kotki obupłciowe.
- VicFlora, *Salix babylonica*: pień krótki, korona często szersza niż wysoka, pędy bardzo długie, zwisające prawie
  pionowo, często do ziemi; liście 5–18 × 1–2,5 cm. https://vicflora.rbg.vic.gov.au/flora/taxon/1142574f-4f29-4f7b-9021-cbd4d1ed6009
- Royal Botanic Gardens Victoria (HortFlora), *Salix babylonica*: liście 8–15 × 1–2 cm, ogonek do 1 cm, kotki 1–2,5 cm
  z liśćmi; World Agroforestry: liście 9–16 cm, kotki 1,5–3 cm, IV–V.

Rośliny zielne:
- RHS, *Helianthus annuus*: liście 10–40 cm, koszyczki do 30 cm; KPU Plant Database: łodyga 1–3 m, ogonki 2–20 cm;
  Kew POWO (Flora of Tropical East Africa): dolne liście naprzeciwległe, wyżej skrętoległe, koszyczki często zwisają.
  https://www.rhs.org.uk/plants/105515/helianthus-annuus/details, https://plantdatabase.kpu.ca/PlantPrint/hean,
  https://powo.science.kew.org/taxon/119003-2/general-information
- Wikipedia, *Common sunflower*: heliotropizm, koszyczek na wschód, rozwinięty się nie obraca.
- FAO, *Wheat growth stages* (skala Zadoksa): https://www.fao.org/4/X8234E/x8234e05.htm; University of Minnesota
  Extension, *Spring wheat growth and development guide*:
  https://extension.umn.edu/agriculture/crop-production/small-grains/spring-wheat-growth-and-development-guide
- Wikipedia, *Tulip*: 2–6 liści skrętoległych, mniejszych ku górze; latem liście zamierają. Flora of North America:
  *Tulipa*. RHS, *Tulipa gesneriana*: liście szerokolancetowate.
- University of Minnesota Extension, *Bull thistle*: rozeta w 1. roku, kwitnienie w 2.; USA-NPN, *Cirsium vulgare*:
  łodyga do 1,5 m, liście 10–40 cm; Michigan State University, *Bull thistle*: łodyga z kolczastymi skrzydełkami,
  koszyczki 2,5–5 cm. https://extension.umn.edu/invasive-species/bull-thistle,
  https://mynpn.usanpn.org/npnapps/species/Cirsium/vulgare
- VicFlora, *Lolium perenne*: źdźbła do 60 (90) cm, blaszki do 20 cm × 5 mm, kłos 8–22 cm; Flora of New Zealand:
  blaszki 6–20 cm × 1,5–5 mm; Texas A&M, *Perennial ryegrass*: kłoski ułożone bokiem do osi.
  https://vicflora.rbg.vic.gov.au/flora/taxon/0836e5d4-ac61-4277-8f89-e6b044e9e4da

Brzoza:
- RHS, *Betula pendula* — do 25 m, zwisające gałązki, kora biała, u nasady czarna i spękana, liście rombowe, ząbkowane.
- Woodland Trust, *Silver birch* — do 30 m, kotki męskie i żeńskie na jednym drzewie, IV–V; Nature's Calendar —
  męskie kotki po 2–4 na końcu gałązki, żeńskie bardziej wzniesione.
- Royal Botanic Gardens Victoria, HortFlora: *Betula pendula* — liście 3–6 cm, podwójnie ząbkowane, 5–6 par nerwów,
  ogonek 2–3 cm. KPU Plant Database — męskie kotki 3–6 cm, żeńskie 1,5–3,5 cm. UConn Plant Database — kwitnie w kwietniu.

Opadanie liści i ściółka:
- Andersen, A., U. Pesavento, Z. J. Wang (2005): Unsteady aerodynamics of fluttering and tumbling plates. *Journal of
  Fluid Mechanics* 541: 65–90 — trzepotanie i koziołkowanie spadających płytek przy Re ~10³ (jak liść).
- Biviano, M. D., K. H. Jensen (2025): Settling aerodynamics is a driver of symmetry in deciduous tree leaves.
  *Journal of the Royal Society Interface* (arXiv 2409.05514) — kształt liścia a prędkość i odległość spadania.
- Przegląd w PMC3760071 (Strickland i in.): utrata masy ściółki po roku — dąb 25–55 %, dereń 50–75 %; zimą < 10 %
  w pierwszych 50 dniach. Davey i in. (2007), *Canadian Journal of Botany* 85: 16–24 — ściółka *Quercus robur*,
  worki na 3–31 miesięcy, granica rozkładu 57–95 % masy.

Lagerstremia:
- Gilman, E. F., G. W. Knox, P. Gomez-Zlatar (2008): Pruning method affects flowering and sprouting on crapemyrtle.
  *Journal of Environmental Horticulture* 26(3): 164–170 — odrosty z pni i korzeni, wysokości, kwitnienie, średnice cięć.
- Gilman, E. F., G. W. Knox (2005): Pruning type affects decay and structure of crapemyrtle. *Journal of Arboriculture*
  31(1): 48–53.
- Knox, G. W., E. F. Gilman i in., *Crapemyrtle Pruning* (UF/IFAS EDIS EP399, 2010, wyd. 2024).
- Gilman, E. F. i in., *Lagerstroemia indica: Crapemyrtle* (UF/IFAS EDIS ST342) — wymiary, ulistnienie
  naprzeciwległe/podnaprzeciwległe, liście 1–3 cale, wiele pni.
- *Flora of North America*, t. 10: *Lagerstroemia* — kwiatostany zamknięte (determinate), szczytowe.
- NC State Extension, Plant Toolbox: *Lagerstroemia indica* — wiecha szczytowa, liście naprzeciwległe lub skrętoległe,
  kora łuszcząca się; University of Delaware Botanic Gardens — wielopniowa, liście naprzeciwległe, 15–25 stóp.
- USDA NRCS Plant Guide (*Lagerstroemia indica*) — kora, liście 1,5–3 cale; UGA Extension C944 — odrosty od nasady,
  kwitnienie na tegorocznych pędach; Virginia Tech 430-451 — długie, słabo przyczepione pędy po ogłowieniu;
  NYBG i University of Arkansas — późne rozwijanie liści, kwitnienie VII–IX.

Przycinanie:
- UGA Extension, *Basic Principles of Pruning Woody Plants* (B949): dominacja wierzchołkowa, odrastanie 15–20 cm pod
  cięciem, dalej na konarach 45–60°, brak dominacji na konarach poziomych, wilki na wierzchu płaskich konarów.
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
- F. Fontaine i in., *Ontogeny of the proventitious epicormic buds in Quercus petraea. II. From 6 to 40 years…*, Trees 14,
  1999 (pąki śpiące żyją 40 lat).
- J. W. Van Sambeek, J. E. Preece, M. V. Coggeshall, *Forcing epicormic sprouts on branch segments of adult hardwoods…*,
  Int. Plant Prop. Soc. 2003 (2–4 pędy > 4 cm na metr gałęzi).
- D. Neely, *Healing of wounds on trees*, J. Amer. Soc. Hort. Sci. 95, 1970 (szerokość rany −2,6 mm na 1 mm przyrostu).
- E. F. Gilman, J. Grabosky, *Growth partitioning three years following structural pruning of Quercus virginiana*,
  Arboric. Urban For. 35(6), 2009; E. F. Gilman, *Pruning severity and crown position influence aspect ratio change*,
  Arboric. Urban For. 41(2), 2015.
- J. S. Kays, C. D. Canham, *Effects of time and frequency of cutting hardwood root reserves and sprout growth*,
  For. Sci. 37, 1991.
- C. Bussi i in., wpływ siły cięcia zimowego na wilki (oliwka), 2011 — za: core.ac.uk/download/286535148.pdf.

- W. Pałubicki i in., *Self-organizing tree models for image synthesis*, ACM TOG 28(3), 2009.
- R. Borchert, H. Honda, *Control of development in the bifurcating branch system of Tabebuia rosea*, Bot. Gaz. 1984.
- A. Runions, B. Lane, P. Prusinkiewicz, *Modeling trees with a space colonization algorithm*, 2007.
- K. Shinozaki i in., *A quantitative analysis of plant form — the pipe model theory*, 1964.
- C. Eloy, *Leonardo's rule, self-similarity and wind-induced stresses in trees*, Phys. Rev. Lett. 2011.
- J. M. Favre, B. Juncker, *Variations in expression of episodic growth by in vitro-cultured shoots of oak*, 1989.
- R. Harmer, *The effect of bud position on branch growth and bud abscission in Quercus petraea*, 1991.
- Lammas growth (przegląd); F. Hallé, R. Oldeman — modele architektoniczne drzew.
- European Atlas of Forest Tree Species (JRC): *Quercus robur*; drzewostany dębowe 100–120 lat: 26–28 m.
