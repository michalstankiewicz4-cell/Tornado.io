# Przedmioty — JunkKit i głazy (`js/models/junkyard/`, `js/world/items.js`)

JunkKit to kopia z GameLaboratory (pierwotnie z gry Złomowisko). Modele buduje kod, w prawdziwych wymiarach.
W Tornado.io używają ich gra ([`../game.md`](../game.md)), laboratorium zniszczeń i laboratorium deformacji (beczka).

| Przedmiot (`items/`) | Wymiary |
|---|---|
| `can.js`, `can-crushed.js` | puszka 0,33 l, Ø 66 × 115 mm; zgnieciona do ok. 38 mm |
| `pot.js` | garnek 6 l, Ø 24 × 15 cm |
| `newspapers.js` | związany stos gazet, 42 × 30 cm |
| `box.js` | karton 40 × 30 × 30 cm |
| `barrel.js` | beczka 200 l, Ø 572 × 880 mm, trzy barwy farby |
| `tire-car.js`, `tire-bike.js`, `tire-tractor.js` | opony 205/55 R16, 700×35C, 18.4-38; wspólny generator `tire-core.js` |

Każdy plik eksportuje `build(lod)` i `info` (masa, wymiary, warianty). Pozostałe: `geom.js` (geometria), `materials.js` (materiały jako
dane), `textures.js` (tekstury rysowane w przeglądarce), `properties.js` (metal, palenie, zgniatanie, kształt bryły).

## Do gry i laboratorium: `js/world/items.js`

`ITEMS` łączy przedmioty JunkKit z kamieniami RockKit (`pebble` 0,28 m, `rock` 0,7 m, `boulder` 1,4 m).

- `loadItems()` buduje modele raz na rodzaj i wariant, potem są klonowane.
- `makeItem(id, { variant, seed })` zwraca `{ obj, m, pts, r, A, size, name }`, gotowe do `world.addObject`.
- `createItemPool` rysuje wiele przedmiotów jako instancje.

Co się pali, mówi `ITEM_BURN` w `js/destruct/burn.js`. Nowy przedmiot: plik w `items/` i wpis w `ITEMS`.
