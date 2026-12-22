# Rzekotka drzewna

`labs/tree-frog.html` — dorosła rzekotka drzewna (*Hyla arborea*). Właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”.

Dane gatunku: `js/models/life/creatures/tree-frog.js`; zestaw `js/models/life/herpkit.js`, ruch `js/models/life/move/herp.js`
(`pose.mode: "hop"`). Czynności: siedzi, skacze (10–75 cm). API: `TreeFrogApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Samce 32–43 mm, samice 40–50 mm | [1] | ok. 38 mm |
| Gładki zielony grzbiet, białawy ziarnisty brzuch, ciemna smuga od oka do pachwiny | [1] | tak samo, z pętlą smugi przy pachwinie |
| Pozioma, eliptyczna źrenica; przylgi na końcach palców; 4 palce z przodu, 5 z tyłu, błona z tyłu do 2/3 | [1] | tak samo |

## Skok

Fazy z opisu skoku żab [2]: przygotowanie, odbicie (tylne nogi się prostują, przednie odrywają się od ziemi), lot, lądowanie na
przednich nogach i złożenie tylnych pod ciałem. Liczy go mechanika: suwak ustala długość skoku, z niej i z kąta wychodzi prędkość
odbicia (rzut ukośny, g = 9,81 m/s²), a z drogi wyprostu nóg — czas odbicia. W locie działa tylko ciężkość, bez oporu powietrza.

## Założenia (bez źródła)

Kąt (43°) i droga odbicia, zakres długości skoku, przerwa między skokami, masa z objętości (ok. 9,5 g), długości kości i odcienie barw.
Rzekotka siedzi tu na ziemi; wspinania po liściach nie ma.

## Źródła

1. Opisy gatunku *Hyla arborea* (wymiary, ubarwienie, przylgi)
2. PMC8216972 — skok żab: fazy i proporcje kości
