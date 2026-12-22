# Żaba trawna

`labs/common-frog.html` — dorosła żaba trawna (*Rana temporaria*). Właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”.

Dane gatunku: `js/models/life/creatures/common-frog.js`; zestaw `js/models/life/herpkit.js`, ruch `js/models/life/move/herp.js`
(`pose.mode: "hop"`). Czynności: siedzi, skacze (15–90 cm). API: `CommonFrogApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Ciało do 109 mm, zwykle 6–9 cm | [1] | ok. 68 mm |
| U dobrych skoczków podudzie dłuższe od uda | [2] | 38 i 35 mm |
| Ciemna plama za okiem, fałdy grzbietowo-boczne, pręgi na nogach, pozioma źrenica | [1] | tak samo |

## Skok

Fazy z opisu skoku żab [2]: przygotowanie, odbicie (tylne nogi się prostują, przednie odrywają się od ziemi), lot, lądowanie na
przednich nogach i złożenie tylnych pod ciałem. Liczy go mechanika: suwak ustala długość skoku, z niej i z kąta wychodzi prędkość
odbicia (rzut ukośny, g = 9,81 m/s²), a z drogi wyprostu nóg — czas odbicia. W locie działa tylko ciężkość, bez oporu powietrza.

Przykład: skok 45 cm to prędkość odbicia ok. 2 m/s i lot przez ok. 0,27 s.

## Założenia (bez źródła)

Zmierzonych prędkości skoku żaby trawnej nie udało się odczytać (badanie [3] jest dostępne tylko w streszczeniu), więc kąt odbicia (42°),
droga odbicia (75 mm), zakres długości skoku, przerwa między skokami (0,9 s) i czas lądowania (0,16 s) są przyjęte. Także
masa (ok. 68 g, z objętości), rozkład plam, tempo ruchu gardła i odcienie barw.

## Źródła

1. Encyclopedia of Life i opisy gatunku — *Rana temporaria*
2. PMC8216972 — skok żab: fazy i proporcje kości
3. Skok i pływanie *Rana temporaria* w 5–20 °C (streszczenie)
