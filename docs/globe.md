# Glob — strona startowa (test)

`index.html` — prawdziwa Ziemia zamiast kafelków, a na niej wszystkie sceny. Właściciel, 2026-12-23: „mamy jeden glob prawdziwy, a na nim osadzone
wszystkie nasze sceny, przecież nie muszą się wszystkie wczytywać naraz”, „zróbmy to testowo u nas”, „UI zaciągnij z GL, najlepiej 1:1”,
„ziemia zamiast kafelków na stronie startowej”. Gra „trąba powietrzna” przeniosła się z `index.html` do `game.html`.

| Plik | Co robi |
|---|---|
| `js/globe/places.js` | miejsca: scena → szerokość, długość, nazwa, powód, co tam stoi. **Nowa scena = wpis tutaj** i w `ui/data/catalog.js` |
| `js/globe/sights.js` | to, co widać na miejscu: zwierzęta i rakiety to modele z laboratoriów; pozostałe sceny mają budynek |
| `js/globe/start.js`, `drawer.js` | przełącznik widoków, wysuwana kolumna na telefonie |
| `js/globe/ui-view.js` | widok „UI”: kafelki |
| `js/globe/globe.js` | glob, przeloty, znaczniki, karta, scena w ramce, `GlobeApi` |
| `ui/pages/start.css`, `globe.css` | wygląd strony startowej GameLaboratory i dopisek dla globu |

## Dwa widoki: „Glob” i „UI”

Przełącznik jest na górze bocznej kolumny (właściciel, 2026-12-23). „UI” to strona startowa GameLaboratory z naszymi laboratoriami: szybki dostęp,
frazy, kafelki do przypinania i przestawiania (`js/globe/ui-view.js`). Nowa wizyta zaczyna się od globu; w tej samej karcie po powrocie
z laboratorium zostaje wybrany widok. Widoki przełącza `js/globe/start.js` i wczytuje je dopiero, gdy są potrzebne; ukryty glob nie rysuje.
Kategorie są w obu widokach. „Nowe” (właściciel, 2026-12-26) to kategoria dodatkowa: scena z polem `new` w `ui/data/catalog.js` jest w niej
i w swojej zwykłej kategorii. Kafelek otwiera laboratorium jako zwykłą stronę, glob — w ramce.

Zapisy przeglądarki: CLAUDE.md → „Wygląd” (tylko `tornado.*`).

## Trzy stopnie wczytywania

1. **Orbita:** sam glob i znaczniki (obrazy Ziemi ok. 2 MB). Żadne laboratorium się nie wczytuje.
2. **Podejście:** model tego jednego miejsca; poprzedni jest zwalniany.
3. **Wejście:** laboratorium w ramce na całą stronę. Po powrocie ramka znika razem z pamięcią, a glob pod otwartą sceną nie rysuje.

Z laboratorium wraca domek, logo albo „wstecz” przeglądarki. Adres `index.html#labs/forge.html` prowadzi na miejsce, `…/open` od razu do sceny.

## Osobne projekty

Kraina wulkanu (`kraina-wulkanu/`) i pokazy (`pokazy/`) mają własny wygląd i nie używają naszych plików, także menu z domkiem. Dlatego z globu,
z kafelków i z listy laboratoriów otwierają się w nowej karcie (właściciel, 2026-12-25): pole `blank` w `ui/data/catalog.js`. Samo przybliżanie
kółkiem ich nie otwiera, bo przeglądarka blokuje karty bez kliknięcia. Na miejscu stoją zwykłe budynki, drzewa albo gołąb z naszego laboratorium,
bo modele tych projektów działają na innych wersjach three.js.

## Obsługa

Przeciąganie — obrót globu, blisko miejsca rozglądanie się. Kółko albo dwa palce — zbliżenie; blisko znacznika samo prowadzi na miejsce, a na
miejscu jeszcze bliżej otwiera scenę. Enter — wejście, Esc — orbita. Szukanie obejmuje nazwy scen i miejsc.
`GlobeApi`: `places()`, `visit('forge')`, `enter()`, `leave()`, `orbit()`, `state()`.

## Ograniczenia testu

- Laboratoria są **otwierane na miejscu**, a nie przebudowane tak, żeby działały wprost na terenie globu.
- Grunt przy miejscu to krążek na kuli ze zdjęcia satelitarnego (piksel ok. 10 km); prawdziwej rzeźby z bliska nie ma.
- Słońce zawsze oświetla stronę, na którą patrzysz (poza nocnym pokazem fajerwerków), nie pokazuje prawdziwej pory dnia.
- Miejsca wybrano z powodu (np. rakieta orbitalna na Māhii, skąd startuje Electron), ale część to po prostu pasująca okolica, np. rakieta modelarska.

## Wspólne UI

`ui/style`, `ui/shell`, `ui/i18n`, `ui/ui.css` to kopia z GameLaboratory `eb4e5253` (2026-12-22): motyw dzienny i nocny, wspólne okna i paski. Zmienione
u nas tylko: nazwa i adresy repozytorium, menu bez edytora, wiki i bloga, powrót do globu z ramki (`menubar.js`, `nav.js`), dołączony
`ui/pages/poligon.css` (przyciski bez klasy). Kategorie laboratoriów są takie jak w GameLaboratory.
