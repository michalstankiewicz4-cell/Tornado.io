# Warstwy wspólne: scena, światło, materiały, rysowanie

Kod, z którego korzysta kilka laboratoriów naraz. Obraz jednego laboratorium (np. `js/render/forge/`, `launch/`, `war/`) opisuje jego dokument
w [`../labs/`](../labs/).

## Rdzeń i świat

| Plik | Co robi |
|---|---|
| `js/core/stage.js` | scena bazowa `createStage(element, { far, shadow })`: renderer z cieniami, niebo, słońce, potok kamery |
| `js/core/units.js` | jednostki i stałe fizyczne (1 jednostka = 1 m) |
| `js/core/rng.js` | generatory z ziarnem; inny algorytm zmienia wygląd modeli |
| `js/core/gesture.js` | koniec gestu i utrata fokusu (`onGestureEnd`, `onFocusLoss`) |
| `js/core/pool.js` | pula wątków |
| `js/core/three-global.js` | Three.js dla kitów z GameLaboratory, które czytają globalne `THREE` |
| `js/envs/sky/skykit.js`, `tornado.js` | niebo z pogodą i światłem; trąba powietrzna i jej wiatr (`tornadoWind`) |
| `js/world/ground.js`, `items.js` | trawa rysowana kodem; przedmioty ([`../models/junkyard.md`](../models/junkyard.md)) |

## Obraz

| Plik | Co robi |
|---|---|
| `js/render/sea/look.js` | LookPipeline: ekspozycja, tonemapping, poświata, efekty obiektywu |
| `js/render/materials/matkit.js` | MatKit: materiał PBR z krótkiego opisu, tekstury bez szwów |
| `js/render/materials/suede.js` | zamsz stołu laboratorium losowości |
| `js/render/effects/fire/firekit.js` | FireKit: płomienie, dym, iskry i światło, liczone na karcie |
| `js/render/fluid/liquid.js` | LiquidKit: woda, olej, strumień, kręgi |
| `js/render/translucency.js` | światło przechodzące przez cienki liść lub kartkę (wymaga cieni) |
| `js/render/film/` | film: [`../labs/film-camera.md`](../labs/film-camera.md), [`../labs/film-studio.md`](../labs/film-studio.md) |
| `js/render/video/`, `optics/`, `atoms/` | obraz kamery na monitorze, wiązki światła, tablica pierwiastków na płótnie |
| `js/render/quality.js`, `space-fx.js`, `skin/skinkit.js` | kopie z GameLaboratory; poziom jakości, efekty kosmosu, powierzchnia ciała |

## Wydajność

| Plik | Kiedy użyć |
|---|---|
| `js/render/merge-static.js` | nieruchome siatki w jedną na materiał; części ruchome oznaczyć `userData.moves` |
| `js/render/partial-upload.js` | zmienia się kilka instancji: na kartę idzie tylko ten kawałek bufora |
| `js/render/dispose.js` | model znika albo się przebudowuje: zwolnienie pamięci karty |

FireKit, MatKit, LookPipeline, SkyKit i LiquidKit to kopie z GameLaboratory. Zmianę ognia robi się najpierw tam, potem kopiuje.
