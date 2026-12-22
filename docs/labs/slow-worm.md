# Padalec

`labs/slow-worm.html` — dorosły padalec zwyczajny (*Anguis fragilis*), jaszczurka bez nóg. Właściciel, 2026-12-22: „jaszczurki x2
i żaba x2”.

Dane gatunku: `js/models/life/creatures/slow-worm.js`; zestaw `js/models/life/herpkit.js`, ruch `js/models/life/move/herp.js`
(`pose.mode: "snake"`). Czynności: leży, pełznie (0,07–1,1 km/h). API: `SlowWormApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Samce: tułów z głową 181,9 ± 30,1 mm, ogon 206,7 ± 44 mm; w Hiszpanii 149,5 i 163 mm | [1] | 169 i 185 mm |
| Masa 13–26 g, średnio 19,4 g | [1] | ok. 18 g |
| Barwa od szarobrązowej do miedzianej, łuski gładkie, mała głowa bez wyraźnej szyi | [1], [2] | tak samo |

## Pełzanie

Cały padalec idzie po jednym torze: każda kość leży na linii, po której przeszła głowa, więc ciało nie ślizga się w bok. Po
zatrzymaniu kształt zostaje. Tor to krzywa, której kierunek zmienia się sinusoidalnie wzdłuż drogi.

## Założenia (bez źródła)

Pomiarów pełzania padalca w źródłach nie było: długość fali (38% długości ciała), kąt fali (0,85 rad) i zakres prędkości są przyjęte.
Także liczba łusek w obwodzie (26), przekroje ciała i odcienie barw.

## Źródła

1. PeerJ 12482 — wymiary *Anguis fragilis* i porównanie populacji
2. Opisy gatunku (ubarwienie, łuski)
