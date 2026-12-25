# Dąb z symulacji (`labs/oak.html`)

Druga wersja pokazu „Dąb” (`pokazy/dab/`; prośba właściciela, 2026-12-25): **wygląd z pokazu, drzewo z danych naukowych**
laboratorium biologicznego, w naszym UI. Pokaz zostaje bez zmian. Na razie całość jest jedną sceną; na wspólne części (materiał kory,
liście, światło, shadery) nie jest rozbita, tak jak chciał właściciel.

Kod: `js/labs/oak/` (kopia `pokazy/dab/src/` z osobnym commitem, potem zmiany), strona `labs/oak.html`, `ui/pages/oak.css`.

| Plik | Co |
|---|---|
| `oak-worker.js` | wątek: symulacja GrowKit (`js/models/plants/growkit/grow.js`, gatunek `OAK`), siatka gałęzi, liście każdego roku |
| `oak.js` | kora, liście, opadanie, ściółka, żołądź, ławka; który rok jest na karcie |
| `app.js` | czas, pory roku, kamera, sterowanie, `OakApi` |
| `core.js`, `env.js`, `fx.js`, `terrain.js` | renderer, światło, niebo, łąka, las w tle, pył i śnieg, obraz (z pokazu) |

## Co jest z danych, a co z pokazu

Liczby i źródła danych: [`biology.md`](biology.md) (tam też znaczniki [B] — z badań, [P] — przyjęte). Drzewo jest to samo co w laboratorium
biologicznym przy ziarnie 1 i domyślnych parametrach.

| Z danych (GrowKit) | Z pokazu |
|---|---|
| układ pędów, konkurencja o światło, usychanie gałęzi (martwe stoją 3 lata) | shader kory: bruzdy bez powtórek, mech, porosty |
| grubość gałęzi rok po roku (reguła Leonarda), przyrost od maja do sierpnia | rozszerzenie pnia u ziemi, wypukłości, korzenie na wierzchu |
| wysokość, pierśnica, korona, liczba liści i odcinków pędów w oknie Opis | łąka, kwiaty, las w tle, ławka, żołądź |
| każdy liść osobno: miejsce, skręt 144°, rozeta na końcu pędu, krótkopędy, długość 8,4–12,6 cm | kształt i zieleń liścia latem, drżenie na wietrze |
| pękanie pąków, wydłużanie pędu przez ok. 4 tygodnie, pędy świętojańskie, jesień, dzień opadnięcia każdego liścia | światło, mgła, śnieg, głębia ostrości, poświata |
| suche liście na młodym dębie przez zimę (do 15 lat) | |
| próg starej kory (promień 1,2–8,2 cm), zielony pęd tegoroczny, szara martwa gałąź | |

## Różnice wobec pokazu

- **Wiek do 70 lat, nie 400.** Tyle liczy symulacja: w 70. roku dąb ma ok. 466 tys. odcinków pędów (razem z martwymi), w 100. roku byłoby ok. 1,4 mln
  i kilka GB pamięci. Pokaz dochodził do 400 lat, bo kształt miał z gotowych wzorów.
- Jesień jest żółtobrązowa i brązowa, bez czerwieni.
- Bruzdy kory z bliska nie mają schodków z pikseli: nachylenie liczy się osobno dla każdego piksela.
- three.js r186 z poligonu zamiast r180.

## Jak to działa

- **Czas.** `T` to lata kalendarzowe, wiek liczy się od 21 marca. Do 0,1 roku na sekundę drzewo idzie dokładnie z kalendarzem. Szybciej pory roku
  płyną wolniej niż wiek (jak w pokazie), więc przyrost i zmiana liści rozkładają się na cały rok (`uFast`).
- **Liście.** Na karcie są dwa zestawy: liście roku i zeszłoroczne. Zestaw roku układa wątek (do ok. 220 tys. liści, kilkadziesiąt ms).
- **Gałęzie.** Wierzchołki wszystkich gałęzi są na karcie raz, a wątek podaje indeksy tych, które w danym roku stoją. Promień każdego metameru w każdym
  roku jest w teksturze `uRad`.
- **Oś do rysowania** idzie najgrubszym odgałęzieniem, a nie zawsze osią z symulacji, i jest lekko wygładzona. Promienie się nie zmieniają.
- Jakość „Auto” zmniejsza rozdzielczość, trawę i liczbę liści, gdy karta nie nadąża.

## Dla AI: `OakApi`

`at(wiek, pora?)` (czeka na drzewo), `view('drzewo' | 'korona' | 'pien')`, `film(bool)`, `state()`, `stats()`, `frame()`.

## Po zmianie sprawdzić

Liczba liści z wątku równa `stats[y].leaves` (np. 147 869 w 59. roku), wymiary jak w `BiologyApi.state()` przy tym samym wieku, siewka, zima przed 15. rokiem
(suche liście) i film do końca bez błędów.
