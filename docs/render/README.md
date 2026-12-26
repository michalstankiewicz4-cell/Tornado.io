# Warstwy wspólne: scena, światło, materiały, rysowanie

Kod, z którego korzysta kilka laboratoriów naraz. Obraz jednego laboratorium (np. `js/render/forge/`, `launch/`, `war/`) opisuje jego dokument
w [`../labs/`](../labs/).

## Rdzeń i świat

| Plik | Co robi |
|---|---|
| `js/core/stage.js` | scena bazowa `createStage(element, { far, shadow })`: renderer z cieniami, niebo, słońce, potok kamery |
| `js/core/rng.js` | generatory z ziarnem; inny algorytm zmienia wygląd modeli |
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
| `js/render/translucency.js` | światło przechodzące przez cienki liść lub kartkę (wymaga cieni) |
| `js/render/quality.js`, `space-fx.js` | kopie z GameLaboratory; poziom jakości, efekty kosmosu |

## Wydajność

| Plik | Kiedy użyć |
|---|---|
| `js/render/merge-static.js` | nieruchome siatki w jedną na materiał; części ruchome oznaczyć `userData.moves` |
| `js/render/partial-upload.js` | zmienia się kilka instancji: na kartę idzie tylko ten kawałek bufora |

FireKit, MatKit, LookPipeline i SkyKit to kopie z GameLaboratory. Zmianę ognia robi się najpierw tam, potem kopiuje.
