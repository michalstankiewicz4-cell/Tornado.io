# Skrypty budujące dane (`tools/atoms/`, `tools/earth/`, `tools/war/`)

Uruchamia się je tylko wtedy, gdy trzeba odtworzyć lub zmienić dane. Strony czytają gotowe pliki z repozytorium.

| Skrypt | Wynik | Źródła |
|---|---|---|
| `tools/atoms/build-elements-chem.mjs <json>` | `js/models/atoms/elements-chem.js` | Periodic-Table-JSON (CC BY-SA 3.0), część wartości z tablic wpisana w skrypcie |
| `tools/earth/build-earth.py <obrazy three-globe> <world-atlas>` | `assets/earth/`: barwy, wysokość, światła nocy, brzegi przy wyrzutniach | NASA Blue Marble i Black Marble, Natural Earth (domena publiczna) |
| `tools/war/build-europe.py <katalog geojson>` | `assets/war/europe.json`: regiony, stolice, drogi, kolej | Natural Earth 1:10m (domena publiczna) |
| `tools/war/build-height.py <elev-4320.png> <urban_areas.geojson>` | `assets/war/height.png`, `land.png` | NOAA ETOPO1 (domena publiczna), siatka z linad3d/contourlines (MIT) |

Kolejność: `build-height.py` czyta gotowe `europe.json` i `assets/earth/earth.jpg`, więc idzie ostatni. Skrypty Pythona potrzebują numpy, scipy,
Pillow i opencv, a `build-europe.py` także shapely.

Nowa wyrzutnia rakiet to wpis w `SITES` w `build-earth.py` i w `js/behaviors/launch/`. Kto używa danych: duże rakiety
([`../labs/launch.md`](../labs/launch.md)), glob ([`../globe.md`](../globe.md)), gra strategiczna ([`../labs/war.md`](../labs/war.md)).
