# Laboratorium zniszczeń (`labs/destruction.html`)

Budynek z prawdziwych części na kawałku trawy: uderzasz w niego, rzucasz w niego przedmiotem albo puszczasz przez niego trąbę
powietrzną, a on pęka tak, jak jest zbudowany. Skrypt strony: `js/labs/destruction/destruction.js`, wygląd: `ui/pages/destruction.css`.
Zasady rozpadu: [`../behaviors/destruct.md`](../behaviors/destruct.md), budynki: [`../models/houses.md`](../models/houses.md).

## Narzędzia

| Klawisz | Narzędzie | Ustawienia | Domyślnie |
|---|---|---|---|
| 1 | **Uderzenie** w wybranym punkcie | impuls 100–30 000 N·s, promień 0,2–3 m | 2500 N·s, 0,6 m |
| 2 | **Rzut** przedmiotem z miejsca kamery (prawdziwa masa) | przedmiot z listy `ITEMS`, prędkość 5–60 m/s | beczka, 30 m/s |
| 3 | **Trąba** powietrzna | wiatr 20–140 m/s, promień rdzenia 1–20 m; „Przejdź przez budynek”, „Zatrzymaj” | 75 m/s, 4 m |

Klik używa narzędzia w punkcie, przeciąganie obraca kamerę, `B` stawia budynek od nowa, `H` chowa okna.

## Okna

- **Budynek:** ziarno, „Inny”, „Wioska” (kilka budynków), „Kolory materiałów” i lista materiałów z tego budynku.
- **Fizyka:** spowolnienie czasu 0,05–1, limit odłamków 300–6000 (domyślnie 2500), wstrzymanie.
- Standardowe: opis, kamera, światło i pogoda, wydajność.

Budynki: sześć rodzajów HouseKit i dziewięć budynków Warszawy (`lm:<id>`, z CityKit i OpenStreetMap).
Ustawienia zostają w przeglądarce pod kluczem `tornado.destruction.v1`.

## Dla AI: `DestructionApi`

| Wywołanie | Co robi |
|---|---|
| `types` | rodzaje budynków `{ id: nazwa }` |
| `build(type, seed)`, `village()` | stawia budynek albo wioskę, zwraca `stats()` |
| `hit([x, y, z], [jx, jy, jz], promień)` | uderzenie: punkt i impuls (N·s) |
| `tornadoAt(x, z)`, `sweep()` | trąba w miejscu, trąba przez budynek |
| `simulate(sekundy)` | liczy przebieg bez rysowania, krokami 1/30 s |
| `stats()`, `world` | liczby i świat zniszczeń (`createWorld`) |

## Sprawdzenie

`python3 tools/doctor.py houses/` bada każdą część budynków HouseKit jako osobną siatkę, przed zniszczeniem.
