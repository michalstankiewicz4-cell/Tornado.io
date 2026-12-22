# Laboratorium losowości

`labs/randomness.html` — dwa doświadczenia: rzut kostką i igła Buffona z wykałaczek. Prośby właściciela (2026-12-22): „kostka jest rzucana
pod kątem x z siłą x i podkręceniem x w atmosferze (powietrze) na stół (tarcie) i zobaczymy, czy wyniki są powtarzalne w różnych
warunkach”, „zrzucanie wykałaczek losowo i zobaczymy, czy wyjdzie PI”, „ścinać boki kostki pod różnymi kątami, widzieć środek ciężkości
i potem sprawdzać wyniki”, „pozycja startowa kostki w powietrzu, kierunek rzutu, kąt startowy w osiach x, y, z”, „stół zielony, jakby
zamszowy, wygląd PBR, kostka plastikowa klasyczna”.

| Co | Gdzie |
|---|---|
| Bryła ze ścian: objętość, środek ciężkości, tensor bezwładności | `js/behaviors/random/solid.js` |
| Rzut kostką (bez Three.js, działa w node) | `js/behaviors/random/die.js` |
| Wykałaczki i π | `js/behaviors/random/buffon.js` |
| Serie, mapa i garście w wątkach | `js/behaviors/random/random-worker.js`, `js/labs/randomness/pool.js` (pula: `js/core/pool.js`) |
| Kostka i wykałaczka | `js/models/random/die-mesh.js` |
| Zamsz | `js/render/materials/suede.js` |
| Strona | `js/labs/randomness/randomness.js`, `ui/pages/randomness.css` |

## Obsługa

- **Rzut:** miejsce w powietrzu (X, Y, Z), kierunek nad stołem, kąt nad poziom, siła, obrót kostki w dłoni wokół trzech osi, podkręcenie
  wokół trzech osi, stół (tarcie, sprężystość), powietrze, niedokładność ręki. Żółta strzałka to kierunek i prędkość, niebieska — oś
  podkręcenia. **Rzuć** albo Spacja. Tempo od 1× do 1/50×.
- **Ścinanie kostki:** wybór ścianki, głębokość 0–8 mm, kąt do 60° i kierunek pochylenia. Obok masa i przesunięcie środka ciężkości.
  Przycisk **Środek ciężkości** prześwietla kostkę: złota kula — środek ciężkości, szary punkt — środek całego sześcianu.
- **Wyniki:** seria 100, 1000 albo 10 000 rzutów (słupki i kropki na stole, gdzie kostka się zatrzymała), wykres powtarzalności dla pięciu
  stołów albo trzech gazów, mapa wyników w dwóch wybranych ustawieniach ze zbliżeniem do 10 000×. Kliknięcie mapy ustawia rzut.
- **Wykałaczki i π:** garść 100 spada na oczach, większe liczą wątki. Żółte przecięły linię.

## Skąd przypadek

Fizyka jest w pełni wyznaczona: te same ustawienia dają zawsze ten sam wynik. Przypadek wnosi tylko **ręka**: niedokładność k to
odchylenie standardowe k stopni w kątach, k milimetrów w położeniu i k procent w sile i podkręceniu (rozkład normalny). „Ten sam wynik”
na wykresie to wynik rzutu bez drżenia.

## Model kostki

- Bok 16 mm, zaokrąglenie 1,2 mm, akryl 1180 kg/m³, 4,83 g po odjęciu krawędzi z masy liczonej ze ścian. Ścięta kostka to przecięcie
  sześcianu z płaszczyznami; masa, środek ciężkości i tensor bezwładności wychodzą z całek po bryle. Oczka nie zmieniają masy (założenie).
- Lot: równania Eulera bryły sztywnej, RK4 z krokiem 1 ms. Opór sześcianu 1,05; hamowanie obrotu (0,1) i siła Magnusa (0,5) to
  **założenia** co do wielkości. Gęstości: powietrze 1,204 kg/m³, SF₆ 6,17 kg/m³, próżnia 0.
- Uderzenie: chwila styku liczona dokładnie (regula falsi), impulsy z odbiciem i tarciem Coulomba we wszystkich stykających się rogach.
- Siła ręki działa na drodze 10 cm (**założenie**), stąd prędkość podana obok siły.
- Tarcie i odbicie stołów to **założenia** z zakresów typowych dla takich par: zamsz 0,55 / 0,30, drewno 0,35 / 0,50, szkło 0,20 / 0,65,
  guma 0,85 / 0,55, lód 0,04 / 0,45. Stół jest sztywny i płaski, nie ma ścianek. Zamsz różni się od drewna tylko tymi dwiema liczbami;
  uginanie włosa nie jest liczone.
- „Na skosie” (siódmy słupek): żadna ścianka nie jest odchylona od pionu o mniej niż 30° — kostka stoi na ścięciu.

## Co wychodzi

Liczby z tego modelu, z rzutu domyślnego (30 cm, 20°, 0,1 N), 2026-12-22.

- **Powtarzalność:** 9 na 10 powtórek zgadza się przy niedokładności do około 0,001 na zamszu i drewnie, 0,003 na gumie, 0,0001 na lodzie
  i 0,000001 na szkle. Od około 0,1 wynik jest praktycznie przypadkowy; żywa ręka myli się o wiele bardziej.
  Rzut delikatny (3–8 cm nad stołem) znosi błąd około dziesięć razy większy.
- **Uczciwość:** drżąca ręka (k = 1) to jeszcze nie uczciwa kostka. 2000 rzutów z tego samego ustawienia: chi² 104 na zamszu, 113 na
  drewnie, 27 na gumie, 6 na szkle, 5 na lodzie (uczciwa kostka przekracza 11,07 w 5% serii). Na zamszu kostka szybko gaśnie i pamięta
  początek. Losowe ustawienie w dłoni usuwa odchyłkę (chi² 9).
- **Ścięcie:** 4 mm zdjęte z szóstki przesuwa środek ciężkości o 2,0 mm; w 400 rzutach w 75% wypada 1 albo 6, bo kostka staje się
  płaska.
- **Powietrze:** przesuwa miejsce zatrzymania średnio o 10 cm, więc konkretny wynik często się zmienia (ta sama ścianka w 25% z 300
  rzutów). Rozkład zmienia się mało: przy 8000 rzutów (k = 1) żadna ścianka nie różni się od próżni o więcej niż 2 punkty procentowe,
  choć różnica jest wykrywalna (chi² 13,4, granica 11,07). Gaz pięć razy gęstszy zmienia go wyraźnie: do 6,5 punktu.
- **Wierzch zostaje wierzchem:** z 3 cm nad zamszem 23,5% rzutów kończy się tą samą ścianką na górze, z 30 cm 19%, na szkle 17,5%
  (przypadek: 16,7%; po 600 rzutów, więc błąd to około 1,5 punktu).

Porównanie z badaniami: Kapitaniak i in. liczyli kostkę jako bryłę wielościenną z tarciem i odbiciem i doszli do tego samego obrazu —
rzut da się przewidzieć przy dostatecznie dokładnym początku, a ścianka początkowo najniższa częściej ląduje na dole. Opór powietrza
pomijali; u nas zmienia on głównie pojedyncze wyniki, a rozkład tylko nieznacznie.

**Granica modelu:** po wielu odbiciach wynik zależy też od kroku obliczeń. Dla rzutu z 30 cm mniejszy krok daje tę samą ściankę w 73–86%
przypadków, dla lekkiego (10 cm, 0,03 N) w 99–100%. Rozkłady i wykresy się nie zmieniają, ale mapa mocnych rzutów w dużym zbliżeniu pokazuje
los tego modelu, nie prawdziwej kostki.

## Wykałaczki i π

Wykałaczka 65 mm, średnica 2 mm, 600 kg/m³, tarcie 0,35, odbicie 0,4; spada z losowego miejsca, kierunku i z losowym obrotem, tym samym
silnikiem co kostka. Bez toczenia wokół własnej osi i bez zderzeń wykałaczek ze sobą (**uproszczenia**). Linie co d mają zerową
szerokość — liczą się osie wykałaczek.

π ≈ 2 · L · n / (d · k), gdzie k to liczba **wszystkich** przecięć — dlatego wzór działa też dla wykałaczki dłuższej niż odstęp linii.
Kierunek losowany jest metodą odrzucania (punkt w kole), więc π nie jest nigdzie użyte w losowaniu. Pasmo na wykresie to ±1 odchylenie
standardowe: błąd maleje jak 1/√n, więc każda następna cyfra π kosztuje sto razy więcej wykałaczek.

## Źródła

- M. Kapitaniak, J. Strzałko, J. Grabski, T. Kapitaniak, „The three-dimensional dynamics of the die throw”, Chaos 22, 2012:
  https://www.pubmed.gov/23278090/
- J. Strzałko i in., praca o kostce w zbiorach Uniwersytetu w Kioto (wpływ odbić i tarcia, powietrze pominięte):
  https://repository.kulib.kyoto-u.ac.jp/server/api/core/bitstreams/4db3b893-7e43-42b5-86ed-3a1fe4fc094c/content
- AIP, „Dice rolls are not completely random”: https://www.aip.org/inside-science/dice-rolls-are-not-completely-random
- Igła Buffona: Wolf 1849–53, 5000 rzutów, 2532 przecięcia, π ≈ 3,1596 —
  https://dornsife.usc.edu/sergey-lototsky/wp-content/uploads/sites/211/2023/06/BuffonNeedleAndMore.pdf
- Lazzarini 1901, 3408 rzutów i 355/113 — wynik uznany za zbyt dobry: https://www.nature.com/articles/370323a0.pdf
- Opór sześcianu 1,05: tablice współczynników oporu (dla podobnych brył podaje się 0,8–1,7).

## API

`RandomnessApi`: `set({ … })`, `mode('die' | 'picks')`, `throw()`, `series(N)`, `repeat('table' | 'air')`, `map()`, `drop(N)`, `clear()`,
`xray(bool)`, `state()`, `advance(s)`, `frame()`, `pause(bool)`, `view(yaw, pitch, d, [x, y, z])`. Ścięcia jako tekst: `cuts:
'głębokość,kąt,kierunek;…'` dla ścianek 1–6.
