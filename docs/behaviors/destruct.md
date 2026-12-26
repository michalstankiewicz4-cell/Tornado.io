# DestructKit — zniszczenie wynikające z budowy modelu (`js/destruct/`)

Środowisko: ląd. Używają go gra ([`../game.md`](../game.md)) i laboratorium zniszczeń
(laboratorium zniszczeń: tryb laboratorium miasta w GameLaboratory). Budynki: HouseKit ([`../models/houses.md`](../models/houses.md)).

| Plik | Co robi |
|---|---|
| `world.js` | świat zniszczeń `createWorld(scene, opts)`: budynki, bryły, uderzenia, wiatr, statyka |
| `materials.js` | materiały części `MATS`: gęstość, wytrzymałość, próg wiatru, wzór pękania, palność, wygląd; `registerMat` |
| `patterns.js` | wzory pękania `fracture(part, hit, power)` |
| `geom2d.js`, `extrude.js` | wielokąty wypukłe (przycinanie, Woronoj, sąsiedztwo) i bryła z wielokąta |
| `physics.js` | bryła sztywna: grawitacja, opór powietrza, wiatr, zderzenie z gruntem, zasypianie |
| `physics-worker.js` | ten sam krok w osobnym wątku; wynik wraca w następnej klatce |
| `batches.js` | rysowanie: jeden `BatchedMesh` na materiał |
| `chips.js` | drobny gruz liczony na karcie, tylko do oglądania |
| `burn.js` | pożary: ciepło, zapłon, paliwo, zwęglenie |

## Jak pęka część

Każda część to wielokąt wypukły wyciągnięty na grubość. Wzór wybiera materiał:

| Wzór | Materiały | Co powstaje |
|---|---|---|
| `masonry` | cegła, pustaki, okładzina ceramiczna | przy uderzeniu pojedyncze cegły, dalej bryły z kilku warstw |
| `concrete` | beton, płyty | komórki Woronoja: przy uderzeniu drobne, dalej duże płaty |
| `planks` | deski, strop, drzwi | deski wzdłuż słojów, złamane ukośnie |
| `glass` | szyby, szkło fasadowe | promienie i pierścienie z punktu uderzenia |
| `tiles` | dachówka | rzędy, dalej całe połacie |
| `sheet` | blacha, papa, panele aluminiowe | całe arkusze |
| `beam` | belka, rama okna, kratownica stalowa | odcinki wzdłuż długości |

Pola materiału: `density` (kg/m³), `hp` (ile N·s na m² przekroju wytrzyma), `wind` (m/s, od których wiatr zaczyna niszczyć;
szyba 28, dachówka 48), `frac` (barwa przełomu), `solidFactor` (ile z objętości to materiał), `burn` (tylko palne).

## Co stoi, a co spada

Część stoi, dopóki zostaje co najmniej ułamek `need` jej podpór (`supports`). Kawałki pękniętej części trzymają się, dopóki łączą się
wspólną krawędzią z podporą. Część bez podparcia spada w całości i pęka o ziemię.

## API świata

```js
const world = createWorld(scene, { ground: (x, z) => 0, wind, maxFragments: 2500, physicsWorker });
world.addHouse(buildHouse('cottage', { seed: 1 }), { x, z, rot });
world.addObject(obj3d, { m, pts, r, A, size, kind });   // przedmiot z własną siatką
world.hit(punkt, impuls, { radius });                   // Vector3, Vector3 w N·s
world.windDamage(x, z, R, speedAt, dt);
world.update(dt, { sync: true });                       // sync: krok od razu na głównym wątku (symulacja dla AI)
```

`addHouse(…, { hidden: true })` trzyma części poza kartą graficzną do pierwszego uszkodzenia. Tak działają budynki miasta w grze:
do tego czasu widać model CityKit.

## Pożary

Palą się tylko materiały z polem `burn`, przedmioty z `ITEM_BURN` (gazety, karton, opony), drewniane odłamki, drzewa i trawa. Cegła, beton,
dachówka, blacha i szkło nie palą się i nie przenoszą ognia. Płonąca rzecz grzeje otoczenie z mocą 0,25 · moc / (0,5 + d²) na sekundę,
a zapłon następuje, gdy ciepło dojdzie do 1. Spalona część rozpada się i statyka zrzuca to, co na niej stało.
Ogień i dym rysuje FireKit ([`../render/README.md`](../render/README.md)).

## Zasady zmian

- Wyglądu pojedynczego budynku nie poprawia się ręcznie: poprawka idzie do wzoru, materiału albo HouseKit.
- Nowy materiał to wpis w `MATS` albo `registerMat(id, opis)`.
- Zmiana macierzy lub barwy kawałka ma wysyłać na kartę tylko jego wiersz (`js/render/partial-upload.js`).
- Wersja w GameLaboratory liczy odłamki we wspólnym świecie brył. Tutaj zostaje własna, prostsza fizyka.
