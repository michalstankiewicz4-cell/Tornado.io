# Planeta — strona startowa

`index.html` — planeta, a na niej wszystkie sceny jako modele 3D. Właściciel, 2026-12-29: „niech będzie kulą, niebieska jak morze, ale bez tekstury,
oświetlenie jest ok, zostaje, na powierzchni zrobimy modele 3D, nie będzie kontynentów i chmur, każde labo lub pokaz to jakiś model 3D, najlepiej z danego
labo, a jak się nie da, to wymyślony”, „mogą być połączone jakimiś delikatnymi liniami, aby tylko nie było plątaniny”. Do 0.153 była to prawdziwa Ziemia
ze zdjęć (2026-12-23), a sceny stały w prawdziwych miejscach. Ostatni commit z nią: `d729dc9`.

| Plik | Co robi |
|---|---|
| `js/globe/places.js` | miejsca scen na kuli, w grupach. **Nowa scena = wpis tutaj** i w `ui/data/catalog.js` |
| `js/globe/models/` | modele: `build({ R })` → `{ group, height, step? }`; podstawa ma promień 1, góra to +y, `R` — promień planety w tych jednostkach |
| `js/globe/start.js`, `drawer.js` | przełącznik widoków, wysuwana kolumna na telefonie |
| `js/globe/ui-view.js` | widok „UI”: kafelki |
| `js/globe/globe.js` | planeta, linie, przeloty, nazwy, karta, scena w ramce, `GlobeApi` |
| `tools/globe/layout.py` | rozmieszczenie: sceny z jednej grupy blisko siebie, w nierównych odstępach (15–31°), grupy dalej, linie bez skrzyżowań; `--zapisz` wpisuje liczby do `places.js` |
| `ui/pages/start.css`, `globe.css` | wygląd strony startowej GameLaboratory i dopisek dla planety |

Kula i powietrze to ten sam shader co przy dużych rakietach (`js/render/launch/earth-sky.js`), z opcją `plain`: jedna barwa, bez zdjęć, chmur i świateł miast,
to samo światło. Osobna, niewidoczna kula zasłania modele z drugiej strony i łapie ich cienie.

## Modele

Każda scena ma model; nowa scena bez modelu stoi jako kropka z nazwą. Podstawa modelu ma promień ok. 500 km (właściciel, 2026-12-29: wulkan o połowę
mniejszy, bo kiedyś przeniesiemy to na GameLaboratory).

- **Wypieczone ze sceny** (`baked.js`): `python3 tools/globe/bake.py pigeon` składa prawdziwy model sceny w przeglądarce bez okna (`tools/globe/recipes.js`),
  upraszcza siatkę i zdejmuje barwy wierzchołków z obrazu w białym świetle z 26 stron, więc działają też barwy liczone w shaderach. Wynik:
  `assets/globe/<nazwa>.bin` (zapis: `tools/globe/pack.py`, połowa zwykłej wielkości). Gdy kształt powstaje dopiero w shaderze (pokazy), położenia
  wierzchołków oddaje karta — `tools/globe/tf.js`; tak samo dla stron bez three.js. Drzewa: `leaves` — co któryś liść, powiększony. Ustawienia modelu (liczba trójkątów, obrót, dokładniejsze części) — `OPCJE` w `bake.py`. Potrzebne pakiety Pythona
  są w nagłówku pliku.
- **Składane na stronie:** osobny plik w `js/globe/models/`. Grunt pod modelem: `ground.js`, klocki brył: `parts.js`.

| Scena | Model |
|---|---|
| Kraina wulkanu | `volcano.js` — stożek, żleby, krater i obie rzeki lawy z prawdziwej mapy tej krainy (`tools/globe/volcano.py` → `assets/globe/volcano.bin`, 98 kB); słup popiołu wymyślony. Środek powiększony, wysokość przewyższona ok. 2 razy |
| Gołąb | `pigeon.bin` — gołąb z BirdKit z laboratorium, stojący; pióra okrywowe zastępuje pogrubiona skóra z ich barwami |
| Kura | `hen.bin` — kura z BirdKit, stojąca na trawie |
| Kaczka | `mallard.bin` — kaczor z BirdKit, płynie |
| Gołąb miejski z danych | `pigeon-peck.bin` — ten sam gołąb, dziobie |
| Nasz gołąb z upiększeniami | `pigeon-fly.bin` — ten sam gołąb w locie |
| Żaba trawna | `common-frog.bin` — HerpKit, siedzi |
| Rzekotka | `tree-frog.bin` — HerpKit, siedzi |
| Chomik | `hamster.bin` — MammalKit, stoi; sierść zastępuje pogrubiona skóra z jej barwami |
| Wiewiórka | `squirrel.bin` — MammalKit, siedzi; sierść jak u chomika |
| Kameleon | `chameleon.bin` — HerpKit, na gałęzi |
| Jaszczurka zwinka | `sand-lizard.bin` — HerpKit, na piasku |
| Padalec | `slow-worm.bin` — HerpKit, pełznie |
| Kuźnia | `forge.js` + `forge.bin` — kowadło i młotek z laboratorium, pień skrócony, rozżarzony kęs dołożony |
| Terrarium w słoiku | `terrarium.js` + `terrarium.bin` — słoik 3 l z laboratorium: warstwy, mech, paprocie, fitonie; szkło osobno, przezroczyste |
| Fajerwerki | `fireworks.js` + `fireworks.bin` — barka z laboratorium na morzu, nad nią wybuchające kule w barwach z `catalog.js` |
| Silnik spalinowy | `engine.bin` — złożony silnik z laboratorium, bez części schowanych w środku |
| Rakieta modelarska | `rocket.bin` — domyślna rakieta na wyrzutni |
| Rakieta sondażowa | `sounding-rocket.bin` — rakieta przy pochylonej szynie |
| Rakieta orbitalna | `orbital-rocket.bin` — rakieta na stole startowym z masztem |
| Genetyka zwierząt | `animal-genetics.bin` — zwierzę z DNA „GGKWWWWKW”: gołąb z nogami kury, głową, ogonem i futrem wiewiórki |
| Pelikan różowy | `pelikan.bin` — pelikan z pokazu; położenia piór wygina shader, więc zdejmuje je z karty `tools/globe/tf.js` |
| Gołąb miejski | `golab-pokaz.bin` — gołąb z pokazu, grucha z nastroszoną szyją |
| Lot pszczoły | `pszczola.bin` — pszczoła na jeżówce z pokazu |
| Człowiek | `czlowiek.bin` — postać z pokazu w marszu; ściany pod ubraniem usunięte, włosy jako barwa |
| Twarz | `twarz.bin` — popiersie z pokazu, uśmiech; włosy i brwi jako barwa |
| Siedem sposobów na kształt | `siedem-sposobow.bin` — zamek z „Układanki z reguł”; strona bez three.js, obraz z jej własnego rysowania (`tools/globe/tf.js`) |
| Świat z funkcji | `swiat-z-funkcji.bin` — jaszczurka z wzorów, z barwami łusek |
| Miód i Śruby | `miod-i-sruby.bin` — Pola i Trybik z filmu; włoski futra tylko jako barwa |
| Dąb | `dab.bin` — dąb z pokazu, 140 lat, latem, z ławką; z 56 tys. liści zostaje 9 tys. większych |
| Dąb z symulacji | `oak.bin` — GrowKit, 69 lat, jesienią; losowe 10 tys. liści powiększone |
| Nasz dąb z upiększeniami | `oak-beauty.bin` — GrowKit, inne ziarno, latem na łące |
| Laboratorium losowości | `dice.js` — trzy kostki i wykałaczki wprost z modeli laboratorium, na zamszu |
| Blackjack | `cards.js` + `karty.webp` — wachlarz kart i żetony na zielonym stole; rysunek kart z laboratorium |
| Ziemia | `earth.js` + `ziemia.webp` — obracający się globus ze zdjęć NASA |
| Kreska | `kreska.js` — prawdziwa klatka pokazu jako rurka z jednej linii |
| Gra: trąba powietrzna | `tornado.js` — wirujący lejek z pyłem i szczątkami, domek z wyrwą w dachu; wymyślony |
| Gra strategiczna | `war.js` — ciężarówki, żołnierze, koszary i drzewa z modeli gry; barwa i flaga umowne |
| Pikselowy spacer | `hero.js` — bohater z kostek, wymyślony na wzór postaci z pokazu (jej obraz liczy shader) |
| Skraj lasu | `forest.js` — drewniany domek i świerki, wymyślone na wzór pokazu (WebGPU) |
| Pod mikroskopem | `embryo.js` — zarodek po pierwszym podziale na szkiełku, wymyślony na wzór pokazu |

## Dwa widoki: „Glob” i „UI”

Przełącznik jest na górze bocznej kolumny (właściciel, 2026-12-23). „UI” to strona startowa GameLaboratory z naszymi laboratoriami: szybki dostęp,
frazy, kafelki do przypinania i przestawiania (`js/globe/ui-view.js`). Nowa wizyta zaczyna się od globu; w tej samej karcie po powrocie
z laboratorium zostaje wybrany widok. Widoki przełącza `js/globe/start.js` i wczytuje je dopiero, gdy są potrzebne; ukryty glob nie rysuje.
Kategorie są w obu widokach. „Nowe” (właściciel, 2026-12-26) to kategoria dodatkowa: scena z polem `new` w `ui/data/catalog.js` jest w niej
i w swojej zwykłej kategorii. Kafelek otwiera laboratorium jako zwykłą stronę, glob — w ramce.

Zapisy przeglądarki: CLAUDE.md → „Wygląd” (tylko `tornado.*`).

## Wczytywanie

1. **Planeta:** kula, linie i lekkie modele (zwykle 40–350 kB na model, razem ok. 6 MB; po cztery naraz, najpierw te, na które patrzy kamera). Żadne laboratorium się nie wczytuje.
2. **Wejście:** laboratorium w ramce na całą stronę. Po powrocie ramka znika razem z pamięcią, a planeta pod otwartą sceną nie rysuje.

Ruchome modele odświeżają się do 30 razy na sekundę i tylko te, które widać (modele za horyzontem w ogóle się nie rysują); przy ograniczonym ruchu w systemie stoją.

Z laboratorium wraca domek, logo albo „wstecz” przeglądarki. Adres `index.html#labs/forge.html` prowadzi na miejsce, `…/open` od razu do sceny.

## Osobne projekty

Kraina wulkanu (`kraina-wulkanu/`) i pokazy (`pokazy/`) mają własny wygląd i nie używają naszych plików, także menu z domkiem. Dlatego z globu,
z kafelków i z listy laboratoriów otwierają się w nowej karcie (właściciel, 2026-12-25): pole `blank` w `ui/data/catalog.js`. Samo przybliżanie
kółkiem ich nie otwiera, bo przeglądarka blokuje karty bez kliknięcia.

## Obsługa

Przeciąganie — obrót planety, przy modelu rozglądanie się. Kółko albo dwa palce — zbliżenie; blisko nazwy samo podlatuje do sceny, a przy modelu
jeszcze bliżej otwiera scenę. Kliknięcie modelu albo nazwy — podlot, Enter — wejście, Esc — orbita.
`GlobeApi`: `places()`, `visit('forge')`, `enter()`, `leave()`, `orbit()`, `state()`, `freeze(true)`, `frame(sekundy)`.

Słońce zawsze oświetla stronę, na którą patrzysz.

## Wspólne UI

`ui/style`, `ui/shell`, `ui/i18n`, `ui/ui.css` to kopia z GameLaboratory `eb4e5253` (2026-12-22): motyw dzienny i nocny, wspólne okna i paski. Zmienione
u nas tylko: nazwa i adresy repozytorium, menu bez edytora, wiki i bloga, powrót do globu z ramki (`menubar.js`, `nav.js`), dołączony
`ui/pages/poligon.css` (przyciski bez klasy). Kategorie laboratoriów są takie jak w GameLaboratory.
