# Kraina wulkanu

Realistyczny krajobraz 1:1 w przeglądarce: 49 × 98 km gór, jeziora, rzeki, pustyni, lodowca, kanionu i wybuchającego wulkanu, z cyklem doby,
czterema porami roku i pogodą. Bez życia: rośliny i zwierzęta dojdą osobno.

Strona: https://michalstankiewicz4-cell.github.io/Tornado.io/kraina-wulkanu/

**Osobny projekt w osobnym folderze** (właściciel, 2026-12-24): nic tu nie korzysta z plików poligonu i poligon nie korzysta z niczego stąd.
Ma własne three.js (r188, poligon ma r186), własny wygląd, wersję, [`CHANGELOG.md`](CHANGELOG.md) i listę zadań [`TODO.md`](TODO.md).

## Uruchomienie

Potrzebna przeglądarka z WebGPU (aktualny Chrome, Edge, Firefox albo Safari). Strona używa modułów ES, więc z dysku otwiera się ją przez serwer,
np. `py -m http.server` w tym folderze.

## Układ folderów

| Miejsce | Co tam jest |
|---|---|
| `index.html`, `css/kraina.css` | strona i wygląd interfejsu |
| `src/kraina.js` | kamera, miejsca, film, sterowanie, okienko informacji, pętla |
| `src/scena.js` | renderer WebGPU, siatki, materiały, kolejne przebiegi obrazu |
| `src/mapy.js` | przygotowanie terenu, cieni i dymu w shaderach obliczeniowych |
| `src/pogoda.js` | Słońce, Księżyc, temperatura, śnieg, lód, stany pogody |
| `src/niebo.js` | położenie Słońca i Księżyca, zaćmienia, gwiazdy, gwiazdozbiory, meteory |
| `src/jezyk.js` | wybór języka i słownik polsko-angielski |
| `src/morze.js`, `src/fale.js` | stan morza z wiatru i pływy; fale z widma liczone na karcie (FFT) |
| `src/rzeki.js` | rzeki: koryta, wstęgi wody, wodospady i jeziorka z `dane/rzeki.json` |
| `src/zbocza.js` | gejzery, spływ piroklastyczny, lawina, osuwiska: czas, zmiany terenu, para |
| `src/geotermia-dane.js`, `src/zbocza-dane.js` | pole geotermalne i obszary ruchów masowych, pliki liczone |
| `src/wiry.js` | wiry i cyklon: ruch, życie, pogoda pod cyklonem |
| `src/osobliwosci.js`, `src/osobliwosci-dane.js` | osobliwości: wysokość gruntu dla kamery, wczytywanie jaskiń, ruch pod ziemią; drugi plik jest liczony |
| `src/rzezba-dane.js` | uskoki i pagórki: położenie i wysokości wzdłuż krawędzi, plik liczony |
| `src/rozpad-dane.js` | rozpadlina i spękana ziemia: położenie i wymiary |
| `src/grunt.js` | dokładna wysokość gruntu pod kamerą, liczona na karcie |
| `src/bagno.js` | bagno: miejsca roślin, ich kształt, pory roku i trzy stopnie szczegółu |
| `src/dzwiek.js` | dźwięk liczony w przeglądarce: woda, ogień, lawa, gejzery, wiatr, trzcina, deszcz, grzmoty, wulkan, pogłos |
| `src/dane.js` | tekstury, jednorodne i próbkowanie wspólne dla materiałów |
| `src/liczby.js` | liczby policzone przy wypiekaniu terenu |
| `src/tsl/` | shadery w TSL. **Pliki generowane, nie poprawiać ręcznie** (niżej) |
| `lib/` | three.js r188 (MIT), zmniejszone |
| `dane/mapy/` | mapy terenu: wysokość 12 m na punkt, woda, lód, piasek, lawa, skały; `b9` — płaskowyż; `swiat`, `b7`, `b8` — teren i krainy poza mapą szczegółową, 120 m na punkt |
| `dane/rzeki.json` | bieg rzek co 8 m: poziom, szerokość, burzliwość, stopnie; plik liczony |
| `dane/zbocza.bin.gz` | policzone ruchy masowe: grubość w 48 klatkach, erozja, czas dojścia, prędkość, wysokość obłoku |
| `dane/dym/` | 181 klatek policzonej wcześniej symulacji słupa popiołu |
| `dane/jaskinie/` | dwie jaskinie: siatka, światło dzienne i pole odległości od skały (gzip) |
| `dane/niebo/` | gwiazdy i gwiazdozbiory (d3-celestial, BSD-3, licencja obok) |
| `narzedzia/` | generator shaderów, programy wypiekające teren i dym, zrzuty testowe |

## Shadery

Źródłem jest GLSL w `narzedzia/glsl/` (pierwsza wersja, WebGL 2). `port.mjs` zamienia go na podzbiór zrozumiały dla transpilera three.js,
`pogoda.mjs` dopisuje pogodę, pory roku i Księżyc, `osobliwosci.mjs` krater, jeziorka, błoto i jaskinie, `lod.mjs` promienie, halo, lód, ślady opadów i grad, `wiry.mjs` leje i cyklon,
`niebo.mjs` zorzę, zaćmienia, Drogę Mleczną i meteory, `rzezba.mjs` krawędzie uskoków
i glebę na pagórkach, `morze.mjs` wodę morską, przybój i brzeg, `rozpadlina.mjs` przepaść i spękaną ziemię, `rzeki.mjs` koryta, płynącą wodę, wodospady i deltę, `zbocza.mjs` gejzery i ruchy masowe, `przejscia.mjs` styk mapy szczegółowej z mapą świata i obrzeża krain, `chmury.mjs` rodzaje chmur, `plaskowyz.mjs` warstwy skalne płaskowyżu, `mokro.mjs` mokry i schnący piasek, `zamiec.mjs` śnieg niesiony przy ziemi, `kaluze.mjs` kałuże po deszczu, `snieg.mjs` narastanie śniegu, `bagno.mjs` bagno i jego rośliny, `zaspy.mjs` zaspy, kręgi od kropel i dokładną wysokość gruntu, a `enc.mjs` zapisuje moduły `src/tsl/*.js`:

```
cd narzedzia
npm i three@0.188.0
node enc.mjs
```

Pierwsza linia wyniku ma zaczynać się od `braki 0`: każda podmiana trafiła w swoje miejsce. Lista „nieznane” obok to nazwy lokalne, nie błędy.
Folderu `node_modules` nie wysyłamy.

## Skala i uproszczenia

- 1 jednostka = 1 metr, X na wschód, Y na północ, Z w górę; średni poziom morza to Z = 722 i od niego liczone są wysokości n.p.m.; szerokość geograficzna 34° N.
- Mapa wysokości ma punkt co 12 m. Drobniejsza rzeźba to detal z szumu i tekstur, a nie pomiar.
- Procesor zna teren tylko co 48 m i na stromych zboczach mylił się nawet o 20 m. Dlatego wysokość pod kamerą liczy karta tym samym wzorem co siatkę
  (`src/grunt.js`); wynik wraca po kilku klatkach, a do tego czasu działa przybliżenie z zapasem.
- Słońce i Księżyc mają prawdziwą średnicę na niebie, tor z deklinacji i kąta godzinnego, a Księżyc fazę z miesiąca 29,53 dnia.
- Światło Księżyca jest silniejsze niż w naturze, żeby noc dało się oglądać.
- Błyskawice i krople są pogrubione do szerokości ok. piksela lub kilku.
- Erupcja, chmury i fronty pogody płyną szybciej niż w naturze. Burza piaskowa przechodzi w pół minuty.
- Temperatura to prosty wzór: pora roku, godzina, 6,5°C na kilometr wysokości i ocieplenie albo ochłodzenie od frontu.

## Osobliwości

- Miejsca i poziomy liczy `narzedzia/wypiek/miejsca.py`. **Wzory wysokości są dwa razy: w `narzedzia/osobliwosci.mjs` (karta) i `src/osobliwosci.js`
  (kamera) — zmieniać oba naraz.**
- Jaskinie wypieka `narzedzia/wypiek/jaskinia.c`: kształt z brył i szumu, a nacieki z kropel. Stalaktyt rośnie w szczelinie stropu, stalagmit
  dokładnie pod nim, a gdy się spotkają, powstaje kolumna. Światło dzienne liczy 128 promieni z każdego wierzchołka i odbicia od skał;
  Słońce i latarka świecą na żywo, z cieniem liczonym w polu odległości.
- Wylot powstaje przez wycięcie terenu tym samym polem odległości, więc jaskinia i zbocze pasują do siebie.
- Płonący krater ma wymiary Darvazy: ok. 70 m średnicy i ok. 30 m głębokości. Położenie wszystkich miejsc jest zmyślone, jak cała kraina.
- Latarka świeci mocniej niż prawdziwa, żeby widać było całą salę.
- Płomienie, krople lawy i bąble w ropie są wzorami w shaderze, nie symulacją gazu ani cieczy. Ropa nie zamarza.

## Lód, halo i ślady opadów

- Jezioro idzie za porą roku (tygodnie), a kałuże, szron, szklista powłoka i sople za godzinami: `lod()` w `src/pogoda.js`. Tempo mrozu
  to założenie: kałuża zamarza w ok. 3 h przy −4°C. Przy stojącym zegarze lód zmienia się tak, jak w dobie trwającej 10 min.
- Szron i szklista powłoka zależą od temperatury na danej wysokości (6,5°C na kilometr), więc w górach są, gdy na dole już nie.
- Halo ma promień 21,6–22,2° (czerwień od środka). Słońca poboczne odsuwają się od niego, gdy Słońce jest wyżej, i znikają powyżej ok. 58°.
- Promienie światła pokazują tylko różnicę między powietrzem oświetlonym a zacienionym, wzmocnioną, żeby było je widać.
- Ziarna gradu na ziemi mają 1–2 cm, z daleka zostaje średnia barwa. Rosną i topnieją szybciej niż w naturze.

## Wiry i cyklon

- Rozmiary z natury: wir pyłowy ma 7–16 m średnicy i do 520 m wysokości, trąba 30–50 m przy ziemi, tornado 240–340 m i wiatr 270–340 km/h.
  Lej tornada to wzór z szumem, a nie symulacja powietrza.
- Obrót w lewo (półkula północna); wiry pyłowe kręcą się w obie strony, jak w naturze.
- Cyklon ma oko ok. 36 km, ścianę oka do 15 km i pasma do ok. 350 km. Przechodzi kilkadziesiąt razy szybciej niż prawdziwy, żeby oko
  dotarło nad kamerę w kilka minut. Cyklon tropikalny rodzi się nad ciepłym oceanem i na lądzie szybko słabnie; tu tego nie liczymy.

## Test bez karty graficznej

`python3 narzedzia/zrzut.py SZER WYS nazwa KLATKI "x.go('jezioro',true)"` robi zrzut w Chrome z programowym WebGPU (Playwright). Zmienna `WY`
wskazuje folder wyniku. W skrypcie `x` to `window.__e`, np. `x.pog('burza', 196, 16)` ustawia burzę 15 lipca o 16:00.

## Doktor modeli

`python3 narzedzia/doktor.py` bada obie jaskinie doktorem z poligonu.

`python3 narzedzia/doktor-swiat.py <folder GameLaboratory> <folder na wyniki> [miejsce ...]` bada cały świat doktorem z GameLaboratory.
Teren i głazy powstają w shaderach, więc skrypt najpierw odczytuje z karty ich wierzchołki przy każdym miejscu z listy. Do tego sam mierzy
trzy rzeczy, których doktor nie widzi: głaz nad ziemią, brzeg wody nad ziemią i szparę między kaflami większą niż fartuch.
Nie bada chmur, dymu, pary, śniegu ani deszczu (to objętości i obrazki) i terenu dalej od miejsc.

Stan 2026-12-26: 70 miejsc, 1467 kafli terenu, 4157 głazów, rzeki i jeziorka przy kamerze, dwie jaskinie.

| Znalezione | Ocena |
|---|---|
| szpary do 3,8 m między kaflami w górach | prawdziwe: przejście między siatkami liczyło odległość od średniej wysokości pola 960 m. Poprawione, pod brzegiem kafla jest teraz fartuch |
| głazy do 2,5 m nad stromymi zboczami i do 1,2 m nad krawędzią rozpadliny | prawdziwe: głaz nie znał drobnej rzeźby skał. Poprawione |
| 11 387 otwartych końców nacieków w jaskiniach | prawdziwe, przy ok. 200 nasadach mogło być widać puste wnętrze. Zamknięte (`narzedzia/wypiek/zatkaj.py`, uruchamiać po wypieku jaskiń) |
| dopływ wiszący do 5 m nad korytem rzeki głównej, wstęgi wody węższe od koryta | prawdziwe. Poprawione |
| `seethrough` na jaskini (16 promieni z 36 566) | fałszywy alarm: ściana ma jeden otwór, wylot, a promienie wychodzą spoza jaskini |
| `floating` na wodzie | fałszywy alarm: osobne rzeki i źródła nie muszą się stykać |
| `speck`, `hidden` na głazach | fałszywy alarm albo bez znaczenia: mały kamień, kamień w większym głazie |
| woda nad ziemią dalej niż 1,5 km, na progu wodospadu i u ujścia dopływu | fałszywy alarm: z daleka jej nie rysujemy, na progu spada, u ujścia leży pod wodą rzeki głównej |
| brzeg wody do 0,7 m nad ziemią przy małych wodospadach, ponad 80 m od kamery | prawdziwe, ale drobne: z tej odległości siatka terenu jest rzadsza. Zostaje |

## Zapisy przeglądarki

Tylko `tornado.kraina.info` (czy okienko informacji jest otwarte).

## Niebo

- 5044 gwiazdy do 6 wielkości z prawdziwym położeniem, jasnością i barwą; 59 gwiazdozbiorów. Dane robi `narzedzia/wypiek/gwiazdy.py`
  z paczki npm `d3-celestial`. Linie i nazwy gwiazdozbiorów są widoczne razem z wymiarami (G).
- Droga Mleczna jest wzorem ułożonym wzdłuż prawdziwego równika Galaktyki, nie zdjęciem.
- Tor Księżyca jest nachylony o 5,1° do ekliptyki, więc zaćmienia wynikają z położenia tarcz, a nie ze skryptu. Miejsca „Zaćmienie” szukają
  właściwego dnia i ustawiają węzeł orbity tak, żeby było całkowite. Zaćmiony Księżyc jest jaśniejszy niż w naturze, żeby było go widać.
- Zorza to zasłony na wysokości 95–280 km: zieleń i czerwień tlenu, fiolet azotu na dolnym brzegu. Na 34° N jest w naturze rzadkością.
- Meteory lecą częściej niż w naturze; ok. 12 sierpnia z radiantu Perseidów, ok. 14 grudnia Geminidów.

## Uskoki i pagórki

- Obie formy są wpisane w mapy wysokości: `narzedzia/wypiek/rzezba.py` bierze mapy sprzed zmiany (commit `d0e981f`) i zapisuje nowe.
- Pagórki (ok. 12 × 11 km na północ od wulkanu) to wynik symulacji `pagorki.c`: teren podnosi się, potoki wcinają doliny, a gleba pełznie
  w dół i zaokrągla grzbiety. Tempo podnoszenia, wcinania i pełzania to założenie, dobrane tak, żeby wzniesienia miały 25–100 m.
- Uskoki są cztery: główny (46 m w pionie, 70 m w bok, 10 km), dwa mniejsze obok i jeden przez pagórki (24 m i 62 m). Przesunięcie jest
  największe w środku i maleje do zera na końcach, jak w naturze. Bok widać po suchych łożyskach i grzbietach, które się nie schodzą.
- Linia jest łamana w czterech skalach, od 430 m do 6,5 m. Z bliska krawędź liczy wzór: ściana z warstwami, pod nią usypisko (do nachylenia
  ok. 33°) z głazami. **Wzory linii i przekroju są w trzech miejscach: `rzezba.py`, `narzedzia/rzezba.mjs` (karta), `src/osobliwosci.js`
  (kamera). Zmieniać razem.** Dalej niż ok. 1 km widać samą mapę 12 m.

## Rozpadlina i spękana ziemia

- Obie formy są węższe niż oczko mapy (12 m), więc nie ma ich w mapach: liczy je wzór na karcie (`narzedzia/rozpadlina.mjs`) i drugi raz
  dla kamery (`src/osobliwosci.js`). Położenie i wymiary: `src/rozpad-dane.js`. Wzory zmieniać w obu miejscach.
- Rozpadlina ma 2,6 km, do kilkunastu metrów szerokości i do ok. 35 m głębokości; to pęknięcie w miękkim gruncie, a nie w skale.
- Szczeliny spękanej ziemi nie są siatką: promień wzroku idzie w głąb powierzchni (parallax), dlatego brzegi płyt zasłaniają dno.

### Bagno

`python3 narzedzia/doktor-bagno.py <folder GameLaboratory> <folder na wyniki> [dzień roku ...]` bada doktorem kępki roślin: 4 gatunki, 3 stopnie szczegółu,
po 6 kępek, w lipcu, styczniu i kwietniu. Sam mierzy też wszystkie kępki względem gruntu, głębokość wody pod nimi, wymiary i brzeg wody.
Teren bagna bada `doktor-swiat.py`. Stan 2026-12-28: doktor nie znalazł błędów w siatkach, a pomiary znalazły:

| Znalezione | Ocena |
|---|---|
| turzyce do 11 cm i trzciny do 7 cm nad gruntem, inne wbite do 20 cm | prawdziwe: miejsca liczył procesor z mapy co 48 m. Teraz wysokość każdej kępki podaje karta i wszystkie stoją 3 cm w gruncie |
| wygięte liście dłuższe niż w opisie gatunku, turzycy do ok. 1,9 m zamiast 1,2 m | prawdziwe: łuk rozciągał liść. Teraz wygina się bez zmiany długości |
| woda urwana na brzegu niecki w 17 miejscach, do 6 cm głębokości | prawdziwe: grunt obok leżał niżej niż tafla. Niecka ma teraz zamknięty brzeg |
| grzybienie na wodzie głębokiej na 0,4–1,1 m, liście ok. 1 cm nad taflą | dobrze |

## Dźwięk

- Prawdziwe dźwięki liczy `src/dzwiek.js`, bez nagrań. Włącza się przyciskiem „Dźwięk”, próbki powstają wtedy w ok. pół sekundy.
- Woda brzmi pęcherzykami powietrza: wysokość tonu wynika z promienia pęcherzyka (3,26 / promień; Minnaert 1933), zanikanie z tłumienia
  (van den Doel 2005). Do tego szum, tym mocniejszy, im bardziej wzburzona rzeka i im wyższy wodospad.
- Przybój gra w rytmie fal, które widać: huk, gdy grzbiet się łamie, syk, gdy woda biegnie po piasku, i bulgot, gdy spływa.
- Płonący krater huczy i strzela, rzeka lawy trzeszczy pękającą skorupą i syczy gazem, a w jeziorach lawy pękają bąble.
  Gejzer słychać w chwili wybuchu, gorące źródła bulgoczą, a lawina i osuwisko dudnią, dopóki się poruszają.
- Źródło słychać z tej strony, z której jest; z odległością cichnie i traci wysokie tony. Pod ziemią dźwięki z powierzchni są przytłumione.
- Trzcina i pałka szeleszczą w tych samych podmuchach, które je uginają, zimą ostrzej, bo są suche.
- Pogłos zależy od miejsca. W jaskini czas zaniku wynika ze wzoru Sabine'a, z wymiarów sali. W kanionie, przepaści i między skałami słychać echa: skrypt
  szuka stromych ścian w 16 kierunkach, a każde echo wraca po czasie, w którym dźwięk doleci do ściany i z powrotem (343 m/s). Na otwartej równinie pogłosu nie ma.
- W jaskini kapie woda (nie na mrozie). Bez tego pogłosu nie byłoby na czym usłyszeć.
- Uproszczenia: z każdego rodzaju gra jedno, najgłośniejsze źródło; góry nie zasłaniają dźwięku; ściany odbijają wszystkie tak samo; głośności są dobrane, nie zmierzone.

### Odgłosy na głos

- Kolejne kliknięcia przycisku „Dźwięk” włączają dźwięki prawdziwe, potem „Głosy”, a potem ciszę. W trybie głosów te same źródła wymawia dwoje ludzi: „Szuuum!”, „Łubudu!”,
  „Bul, bul, bul!”. Głos dochodzi z miejsca źródła, a napis pokazuje się przy nim.
- Kobieta i mężczyzna współpracują, a nie mówią na zmianę według planu: ok. 1/3 odgłosów robią prawie razem, ok. 40% to odpowiedź,
  czasem wchodząca w słowo, reszta to jeden głos. Przerwy są losowe (`duet()` w `src/dzwiek.js`).
- 67 odgłosów po dwa nagrania zrobił `narzedzia/odglosy.py` syntezatorem Piper (głosy „gosia” i „darkman”, zbiory CC0, te same co w filmie
  „Miód i Śruby”). Strona wczytuje gotowy plik `dane/odglosy.mp3` (ok. 1,2 MB) dopiero po włączeniu tego trybu.
- Nagrania są po polsku, dlatego napisy odgłosów w wersji angielskiej też zostają polskie.

## Deszcz i podłoże

- Najpierw kropki po kroplach, potem ziemia ciemnieje (ok. 15 s ulewy), a dopiero gdy nasiąknie, woda zaczyna stać. Pełne kałuże są po ok. minucie.
  W naturze trwa to dłużej; tempo jest przyspieszone jak reszta pogody.
- Miejsce kałuży wynika z terenu (`narzedzia/kaluze.mjs`): z nachylenia, z powierzchni, z której woda w to miejsce spływa (mapa `splyw`;
  razem to wskaźnik wilgotności topograficznej, Beven i Kirkby 1979), i z drobnych zagłębień. Dna dolin zalewa, na stokach i grzbietach woda nie stoi.
- Na wydmach kałuż nie ma, bo piasek przepuszcza wodę. Po deszczu ziemia schnie pierwsza, kałuże kurczą się wolniej i mają wilgotny brzeg.
- Gdy pada, na kałużach rozchodzą się kręgi: każda kropla robi jeden pierścień. Wzór powtarza się co 2,4 m, a z daleka znika.
- Uproszczenie: zagłębienia węższe niż 24 m nie pochodzą z mapy, tylko z szumu, i są za płytkie (kilka cm), żeby widać je było bez wody.

## Narastanie śniegu

- Świeży śnieg liczy się w centymetrach. W śnieżycy przybywa ok. 7 cm na minutę, najwyżej do 1,2 m; w naturze tyle spada w kilka godzin.
  Grubość podaje okienko informacji.
- Najpierw bieleją dna dolin i płaskie miejsca (1–2 cm), przy ok. 4 cm biała jest cała równina, potem warstwa wchodzi na stoki.
  Grubszy śnieg wygładza nierówności (`narzedzia/snieg.mjs`) i zasypuje kamienie: małe znikają, duże wystają coraz mniej.
- Zimą na równinie leży do 12 cm także bez śnieżycy, a w górach śniegu jest do 1,6 raza więcej.
- Topnienie zależy od temperatury i pogody: słońce i deszcz je przyspieszają, mróz zatrzymuje. Woda z roztopów najpierw moczy ziemię, potem
  stoi w kałużach, a na końcu wszystko wysycha: szybciej w cieple, słońcu i na wietrze, wolniej pod chmurami. Na mrozie kałuże zamarzają od brzegu.
  Śnieg leżący zimą bez śnieżycy też topnieje w odwilży i wraca po mrozie. Tempo jest przyspieszone, a współczynniki dobrane, nie zmierzone.
- Uproszczenie: pod równą warstwą teren zostaje na swojej wysokości, to kamienie zapadają się o grubość śniegu. Wysokość zmieniają dopiero zaspy.

## Bagno

Jedyne miejsce z życiem w krainie: niecka ok. 300 m szeroka i do 1 m głęboka. Rośliny to prawdziwe gatunki, które w naturze rosną razem
w szuwarach. Wymiary pochodzą z bazy flory Pladias i opisów zbiorowisk Vegetace České republiky, z FloraVeg.EU oraz RHS (grzybienie):

| Gatunek | Wymiary | Gdzie rośnie w niecce |
|---|---|---|
| trzcina pospolita *Phragmites australis* | ok. 2–3 m, wiecha od lipca do września | od mokrego brzegu do ok. 0,6 m wody |
| pałka szerokolistna *Typha latifolia* | 1,7–2,3 m (w naturze 1–2,5 m), brunatna kolba | do ok. 0,7 m wody |
| turzyca sztywna *Carex elata* | kępa do 50 cm szeroka, liście do 1,2 m | płycizny i mokry brzeg |
| grzybienie białe *Nymphaea alba* | liście do 30 cm, kwiaty do 20 cm | 0,4–1,4 m wody |
| rzęsa drobna *Lemna minor* | kożuch na wodzie | zaciszne płycizny, często przy pałce |

- Rośliny zmieniają się z porą roku: wiosną część suchych źdźbeł się kładzie i rosną nowe, latem kwitną, jesienią żółkną, zimą stoją suche.
  Grzybienie i rzęsa zimą znikają. Terminy kwitnienia trzciny i kolb są z tych samych baz, reszta kalendarza to założenie.
- Uginają się na wietrze, a podmuchy przebiegają po całym łanie. Woda jest brunatna od humusu.
- Rośliny nie zasłaniają innych rodzajów ziemi: rosną tylko w niecce, a i w niej zostają odsłonięte torf, brzeg i woda (zlecenie właściciela).
- Uproszczenia: kępki są rzadsze niż w naturze, rośliny nie rzucają cieni na siebie (w głębi łanu jest po prostu ciemniej) i nie odbijają się
  w wodzie szczegółowo. Szerokość liści i liczba liści na źdźble są przyjęte.
- Wzór na rzeźbę i strefy jest w trzech miejscach: `narzedzia/bagno.mjs`, `src/osobliwosci.js` i `src/bagno.js`; zmieniać razem.

## Zamieć

- Zamieć to śnieg porwany z ziemi, a śnieżyca to śnieg padający z chmur. Tu potrzeba trzech rzeczy: śniegu na ziemi, mrozu i wiatru
  (rusza przy ok. 6 m/s, przy 15 m/s jest gęsto). Dlatego śnieżyca z wiatrem też trochę zamiata, a w cieple śnieg leży.
- Trzy części w `narzedzia/zamiec.mjs`: smugi pełzające po ziemi, warstwa zawiesiny leżąca na terenie (gęstość spada z wysokością: skale 1,1 m,
  7 m i 36 m) i ziarna lecące obok kamery. Szczyty wystają ponad warstwę, bo jej wysokość liczy się od terenu, nie od poziomu morza.
- Przy pełnej sile na wysokości oczu widać na ok. 330 m; odległość podaje okienko informacji. Rozkład gęstości jest dobrany do tej widzialności.

### Zaspy

- Zamieć odkłada śnieg tam, gdzie wiatr słabnie: za kamieniami, na stokach zawietrznych, w zagłębieniach, a na równinie w falach co ok. 17 m,
  łagodnych od strony wiatru i stromych po zawietrznej (`narzedzia/zaspy.mjs`). Na stokach nawietrznych i bardzo stromych prawie nic nie zostaje.
- Rosną, dopóki trwa zamieć, do pełnej wysokości w ok. 2 minuty: fale do ok. 0,8 m, odkład za przełamaniem terenu do ok. 1 m, ogon za kamieniem do 1,3 m.
  W naturze trwa to godziny.
- To prawdziwa zmiana kształtu terenu, więc kamera staje na zaspie. W odwilży zaspy topnieją jako ostatnie i zostają białe płaty.
- Uproszczenia: miejsca zasp są stałe, bo wiatr w krainie wieje zawsze z tego samego kierunku; dalej niż 1,7 km od kamery zasp nie rysujemy;
  wymiary są przyjęte według zwykłych zasp, nie wyliczone z ilości niesionego śniegu.

## Morze

- Wybrzeże liczy `narzedzia/wypiek/wybrzeze.py` (po `rzezba.py`; bierze mapy z commitu `85f60c8`): linia brzegu, dno o profilu równowagi
  (głębokość rośnie jak odległość do potęgi 2/3, Dean 1977) z łachą piasku, klif zbudowany jak uskok, wyspy i czas dojścia fali do brzegu.
- Fale na otwartym morzu powstają z widma JONSWAP: `src/morze.js` liczy z wiatru wysokość znaczącą i okres (rozbieg 300 km), a `src/fale.js`
  składa z nich powierzchnię transformatą Fouriera na trzech siatkach. Przy wietrze 25 m/s fale mają ok. 7 m, przy orkanie 50 m/s ok. 15 m
  (wysokość znacząca). Zmierzona na karcie zgadza się z zadaną do kilku procent; sprawdza to `zbadaj()`.
- Rozkołys z południa jest zawsze, więc przybój nie znika przy bezwietrznej pogodzie.
- Przy brzegu fale idą z prędkością zależną od głębokości, rosną i łamią się, gdy wysokość przekroczy 0,78 głębokości. To wzór na profil fali,
  nie symulacja cieczy: grzbiet się nie zawija.
- Pływy wynikają z położenia Księżyca i Słońca; wzmocnienie do ok. 2,3 m między skrajnymi stanami jest założeniem.
- Mokry piasek (`mokro.mjs`) liczy się z tych samych dobiegów, które rysuje woda: dla ostatnich dziesięciu fal wiadomo, kiedy woda zeszła z danego
  miejsca. Najpierw jest błona wody z odbiciem nieba (kilka sekund), potem ciemny piasek, który schnie. Wyżej zostaje wilgotny pas po przypływie.
  Czas schnięcia jest przyspieszony: ok. 40–95 s zamiast kilkunastu minut i więcej, zależnie od Słońca i wiatru.
- Morze zmienia stan w kilkanaście sekund, w naturze trwa to godziny. Kamera unosi się na fali, bo wysokość wody wraca z karty.
- Rozbryzgi i pył wodny to obrazki wyrzucane, gdy grzbiet dochodzi do skał.

## Rzeki, wodospady i delta

- Jeden układ 8 rzek (90 km) od źródeł w górach do jeziora, a dalej istniejącą rzeką do morza. Bieg wynika ze spływu wody po mapie terenu:
  liczy go `narzedzia/wypiek/rzeki.py <folder ze starym dane/mapy i src/rzezba-dane.js> <folder roboczy>` (po `wybrzeze.py`; bierze mapy
  z commitu `80aca73`). Ten sam program wcina doliny, układa stopnie wodospadów, wielki próg skalny i deltę.
- Szerokość rośnie z powierzchnią zlewni, burzliwość ze spadkiem. Potoki mają od ok. 0,7 m szerokości, rwąca rzeka ok. 14 m.
- Wielki wodospad spada z 104 m. Próg jest zbudowany jak uskok (szósty wpis w `src/rzezba-dane.js`), a stopnie mniejszych wodospadów mają
  do 9,5 m. Tor wody na progu to rzut poziomy; mgła wodna to obrazki, nie symulacja.
- Koryto jest węższe niż oczko mapy, więc karta i procesor liczą je z tych samych danych: siatki odległości od nurtu co 12 m i tablicy
  co 1 m wzdłuż rzek (`src/rzeki.js`, wzory na karcie w `narzedzia/rzeki.mjs`; kształt koryta zmieniać w obu miejscach). Wstęgi wody
  rysują się do ok. 1,5 km, dalej rzekę widać jako barwę terenu.
- Woda w potokach i sześciu górskich jeziorkach (`JEZ` w `src/rzeki.js`) jest czysta: pochłania światło jak woda bez zawiesiny, więc dno
  widać do kilku metrów, a na płyciźnie leżą na nim plamy światła. Większe rzeki i delta są mętniejsze od niesionego mułu.
- Delta: jedno koryto dzieli się cztery razy na 16 ujść, sięga ok. 3,5 km. Woda w jej korytach to morze, dlatego pływ podnosi ją i opuszcza.
  Fala nie wchodzi w głąb delty, a wokół ujść woda jest mętna.
- Bufory rzek przechodzą przez `bufor()` w `src/dane.js`: bez tego three.js r188 myli ich nazwy między materiałami.

## Gejzery i zbocza

- Pole geotermalne leży 10 km od krateru. Gejzer stożkowy pulsuje przez 75 s i wyrzuca wodę do ok. 35 m, basenowy robi krótki wyrzut
  do ok. 20 m, poprzedzony kopułą wody. Zmierzone prędkości wody w islandzkim Strokkurze to 5–28 m/s
  (Collignon i in. 2023, JGR Solid Earth). Przerwy są skrócone: ok. 3 min i 40 s, w naturze gejzery czekają minuty albo godziny.
- Gorące źródła to okrągłe baseny w tablicy rzek (`src/rzeki.js`), więc mają tę samą czystą wodę co potoki. Osad jest biały i rdzawy
  od minerałów. Barwnych mat bakterii, znanych z Yellowstone, nie ma, bo w krainie nie ma życia.
- Spływ piroklastyczny, lawinę, osuwisko skalne i spływ ziemi policzył `narzedzia/wypiek/zbocza.py`: równania płytkiej masy na
  prawdziwym terenie z tarciem Voellmy'ego. Masa sama wybiera drogę. Współczynniki tarcia i objętości są założone, tak żeby prędkości
  i zasięgi były typowe dla takich zjawisk.

| Ruch | Objętość | Największa prędkość | Czas |
|---|---|---|---|
| spływ piroklastyczny | ok. 7 mln m³, zasięg ok. 7 km | 57 m/s (205 km/h) | 5 min |
| lawina, deska śniegu 1,8 m | 0,33 mln m³ | 29 m/s (105 km/h) | 80 s |
| osuwisko skalne | 1,5 mln m³ | 37 m/s (135 km/h) | 60 s |
| spływ ziemi | 0,14 mln m³ | 6 m/s | 75 s |

- Ruch zaczyna się po wejściu w miejsce z grupy „Zbocza”, w czasie rzeczywistym. Ślad zostaje do odświeżenia strony, a ponowne
  wejście puszcza ruch od nowa. Pogoda „zmienna” czeka wtedy, aż ruch się skończy.
- Gęsta masa zmienia wysokość terenu, a obłok pyłu albo śniegu jest objętościowy i rzuca cień. Wysokość obłoku wynika z prędkości,
  ale nie z symulacji powietrza.

## Płaskowyż

- Wzorem jest Wyżyna Kolorado: progi skalne, góry stołowe i iglice na przedpolu, wcięte meandry i krater meteorytu na wierzchu (jak w Arizonie).
  Zajmuje północno-wschodni róg mapy, ok. 16 × 10 km, i ciągnie się dalej poza nią.
- Wymiary z natury: góry stołowe mają ok. 300 m, jak największe w Monument Valley; od góry leży cienka pokrywa, pionowy klif piaskowca (ok. 125 m)
  i stok z łupku z ławicami. Meandry są głębokie na ok. 300 m, jak Goosenecks nad rzeką San Juan. Kręcą się 3 razy bardziej niż linia
  prosta (tam ok. 4), a ich dno jest suche.
- Poziomy warstw są wspólne dla całego obszaru, dlatego wierzchołki gór stołowych leżą na wysokości dawnej powierzchni.
- Teren: `narzedzia/wypiek/plaskowyz.py <folder z dane/mapy z commitu f66dae0>` (po `przejscia.py`), maska w `dane/mapy/b9.webp`; barwy warstw
  w `narzedzia/plaskowyz.mjs`. Poza mapą to odbicie z zakrętem: `zwP` w `plaskowyz.py`, `zwB` w `plaskowyz.mjs` i `zwQ` w `src/kraina.js`
  **zmieniać razem**.
- Kształt krawędzi to szum, odległość od niej i profil warstw, nie symulacja erozji.

## Rodzaje chmur

Grupa miejsc „Chmury” i lista pogody. Wszystkie chmury poza pierzastymi są objętościowe: mają cień na ziemi i świecą według drogi światła.

| Rodzaj | Pogoda | Wysokość spodu i wierzchu n.p.m. |
|---|---|---|
| pierzaste | Chmury pierzaste (i większość pogodnych dni) | ok. 8,8 km, warstwa płaska |
| warstwowo-pierzaste | Welon chmur, halo | jak wyżej |
| średnie kłębiaste (baranki) | Baranki | 4,4–4,8 km, kłębki ok. 340 m w wałach |
| soczewkowate | Chmury soczewkowate | 5,2–8 km, stoją w fali za górami, choć wiatr przez nie wieje |
| kłębiaste | Pogodnie | 2,6–4,2 km |
| kłębiaste wypiętrzone | Chmury wypiętrzone | 1,6–8 km, gromady wież |
| kłębiasto-warstwowe | Chmury kłębiasto-warstwowe | 1,6–2,4 km, z gór widać je z góry |
| warstwowe i deszczowe | Pochmurno, Deszcz, Śnieżyca | 1,8–4,6 km |
| burzowa z kowadłem | Burza w oddali, kowadło | 1,6–12,8 km, kowadło 35 km z wiatrem, smuga deszczu i pioruny pod spodem |

- Wzory są w `narzedzia/chmury.mjs`, siła każdego rodzaju w stanach pogody (`ac`, `sc`, `so`, `ko`, `wz` w `src/pogoda.js`). Rodzaje przechodzą
  w siebie przez zmianę siły, nie skali, żeby chmury nie skakały.
- Chmura burzowa staje 46 km od kamery, w bok od wiatru, i zostaje w miejscu do zmiany pogody. Jej odbicie w morzu jest uproszczone (sylwetka).
- Kształty chmur to wzory i szum, nie symulacja ruchu powietrza.

## Przejścia między krainami

- Mapa szczegółowa ma 49 × 98 km, a świat 246 × 246 km (120 m na punkt). Kiedyś lód, piasek, kanion, barwne gleby i śnieg istniały tylko na
  mapie szczegółowej, więc kończyły się na jej krawędzi prostą linią. Teraz mają dalszy ciąg na mapach świata `b7` (lód, płaskowyż
  kanionu, piasek) i `b8` (kierunek spływu lodu, rzeka). Liczy je `narzedzia/wypiek/przejscia.py <folder z dane/mapy z commitu 8680709>`.
- Lód za grzbietem wynika z bilansu masy: śnieg przybywa powyżej linii wiecznego śniegu, a poniżej lód topnieje, zsumowane w dół doliny.
  Rzeka z kanionu płynie dalej najniższą drogą do morza; poza mapą szczegółową woda jest barwą terenu, bez fal.
- Drobna rzeźba poza mapą (góry, dalszy kanion, białe wydmy) pochodzi z mapy szczegółowej, przesuniętej albo odbitej: `gorH` i `zwi`
  w `narzedzia/przejscia.mjs`, to samo dla kamery w `hMapa` (`src/kraina.js`) i dla map w `przejscia.py`. **Te trzy miejsca zmieniać razem.**
- Obrzeża krain wewnątrz mapy: piasek pustyni kończy się językami i płatami, wokół lessów i iłów leży ich rozmyty osad, a granica barwnych
  gleb północy wynika z szumu.
- Po każdej zmianie wysokości gór uruchomić `narzedzia/szczyty.py`: przelicza położenie i wysokość szczytów do znaczników (`src/liczby.js`).
- Teren może próbkować najwyżej 16 tekstur w jednym materiale, dlatego maska kanionu dla wysokości leży w wolnym rogu atlasu (`uCa_l`).

## Języki

Przeglądarka ustawiona na polski dostaje polski, każda inna angielski. `?lang=pl` albo `?lang=en` w adresie wymusza język. Teksty w kodzie
są po polsku, tłumaczy je `src/jezyk.js`: `ZDANIA` (całe zwroty z liczbami, bo angielski ma inny szyk) i słownik (pozostałe teksty).

**Tłumaczeń pilnujemy przy każdej zmianie** (właściciel, 2026-12-26): nowy tekst na stronie od razu dostaje angielski odpowiednik, a przed
każdym wysłaniem `node narzedzia/teksty.mjs` ma pokazać `braków: 0` (kilka sekund, z kodu). `WSZYSTKO=1` wypisuje wszystkie pary do
przeczytania, bo program widzi tylko braki, a nie złe tłumaczenie. Pełna kontrola na działającej stronie: `python3 narzedzia/jezyk.py`.
