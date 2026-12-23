# Gra: trąba powietrzna (`game.html`, `js/game/`)

Sterujesz małą trąbą. Zjadasz drobne rzeczy i rośniesz, cięższe nosisz w wirze i ciskasz nimi w budynki. Start na zachód od wioski,
na wschodzie miasto z budynkami Warszawy. Gra zostaje w Tornado.io, do GameLaboratory trafiają tylko jej kity.

| Plik | Co robi |
|---|---|
| `game.js` | scena, mapa, HUD, sterowanie, pętla gry, `TornadoApi` |
| `player.js` | trąba gracza: wzrost, zjadanie, noszenie, rzut, wiatr, drzewa |
| `terrain.js` | siatka terenu, droga, pola, nawierzchnia miasta |
| `height.js` | wysokość terenu bez Three.js, wspólna dla gry i wątku fizyki |
| `physics-env.js` | grunt i wiatr dla wątku fizyki odłamków |
| `trees.js` | drzewa PlantKit jako instancje; wyrwane staje się osobną bryłą |

Budynki i rozpad: [`behaviors/destruct.md`](behaviors/destruct.md), [`models/houses.md`](models/houses.md). Miasto:
[`models/city.md`](models/city.md). Przedmioty: [`models/junkyard.md`](models/junkyard.md).

## Zasady wzrostu

Promień rdzenia R = 1,2 m + 1,0 · ∛(zjedzona objętość w m³). Od R zależy cała reszta:

| Co | Warunek |
|---|---|
| zjada | rozmiar poniżej 0,6 R i masa poniżej 30 R³ kg |
| nosi | rozmiar poniżej 1,8 R i masa poniżej 150 R³ kg, najwyżej 3 + 1,5 R rzeczy naraz |
| rzuca | najcięższą niesioną rzecz z prędkością 20 + 2 R m/s |
| wiatr | wir Rankine'a, 22 + 4,5 R m/s |
| drzewa | wyrywa, gdy R ≥ 0,22 wysokości drzewa; zjada, gdy R ≥ 0,58 |

## Sterowanie

W A S D — ruch, strzałki — przesuwanie kamery, C — kamera z powrotem nad trąbę, mysz — cel, lewy przycisk — rzut, prawy — podpalenie
w celu, przeciąganie prawym albo Q / E — obrót kamery, kółko — odległość, P — pauza, R — nowa gra, H — chowa okna.
Lista dla menu Pomoc jest w `ui/data/keys.js`.

## Dla AI: `TornadoApi`

`state()` (położenie, R, zjedzone, niesione, liczby świata), `go(x, z)`, `throwAt([x, y, z])`, `hit(punkt, impuls, promień)`, `ignite([x, y, z])`,
`burnStats()`, `simulate(sekundy, [mx, mz])` (bez rysowania, krokami 1/30 s), `camera(zoom, obrót)`.
Ustawienia zostają pod kluczem `tornado.game.v1`.
