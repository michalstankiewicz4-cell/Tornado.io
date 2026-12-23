# CityKit — budynki miasta (`js/models/city/`)

Kopia z GameLaboratory (tam też laboratorium miasta i pełny opis, `docs/models/city.md`). U nas daje wygląd wieżowców w grze
([`../game.md`](../game.md)) i dane budynków do zburzenia ([`houses.md`](houses.md)).

| Plik | Co robi |
|---|---|
| `citykit.js` | wejście: `buildBuilding(opis, { detail, ppm })`, `setNight(0…1)`, `setPom` |
| `types.js` | rodzaje (house, tenement, block, tower, office, market) i sprawdzanie opisu |
| `footprint.js`, `layout.js` | obrys budynku i układ fasad, wspólny dla wersji bliskiej i dalekiej |
| `mesh.js`, `roof.js`, `geo.js` | siatki ścian, okien, balkonów i dachów |
| `bake.js`, `facade-material.js` | wersja daleka: fasady wypalone do tekstur, z paralaksą |
| `landmarks/landmarks.js` | budynki Warszawy: bryła z mapy, wygląd z CityKit |
| `landmarks/osm-data.js` | dane z mapy; plik generowany, nie edytować ręcznie |

Z bliska (`detail` 1) budynek ma prawdziwe wnęki, ramy i balkony, z daleka (poniżej 0,75) płaskie ściany z wypaloną fasadą.
Oba warianty powstają z jednego układu, więc nocą świecą te same okna. Metry, y w górę, front patrzy na −z.

## Budynki z mapy

`defilad-1` (Pałac Kultury), `jerozolimskie-54`, `zlota-44`, `emilii-plater-49`, `chmielna-69`, `europejski-1`, `rondo-onz-1`, `twarda-2-4`,
`chlodna-51`. Obrysy, wysokości i kształty dachów pochodzą z OpenStreetMap (© współtwórcy OpenStreetMap, ODbL; pobrane 2026-11-21).
Dane odświeża się w GameLaboratory (`tools/city-osm.mjs`), a tu trafia gotowy plik.
