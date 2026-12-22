# Jaszczurka zwinka

`labs/sand-lizard.html` — dorosły samiec jaszczurki zwinki (*Lacerta agilis*) w szacie godowej. Właściciel, 2026-12-22: „a potem jakiś
nowy gatunek jaszczurki x2 i żaba x2”.

Dane gatunku: `js/models/life/creatures/sand-lizard.js`; zwierzę składa HerpKit (`js/models/life/herpkit.js`), ruch
`js/models/life/move/herp.js` (`pose.mode: "sprawl"`), strona `js/labs/shared/animal-lab.js`. Czynności: stoi, biegnie
(0,2–6 km/h). API: `SandLizardApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Tułów z głową 60–80 mm (do 9 cm) | [1], [2] | ok. 73 mm |
| Długość całkowita ok. 18 cm, samce do 19,3; ogon ok. 1,5 × tułów | [1], [2] | 183 mm, ogon 110 mm (z odrośniętych i całych: 1,5) |
| Masa: średnio 8,95 g przy 65 mm | [2] | ok. 12 g przy 73 mm (8,95 × (73/65,2)³ = 12,5 g) |
| 34–42 łuski grzbietowe w poprzek | [1], [3] | 52 w pełnym obwodzie, z brzusznymi |
| Samce wiosną mają jaskrawozielone boki; ciemne plamy z białym środkiem w 1–2 rzędach; jasna, często przerywana linia grzbietu | [1]–[3] | tak samo |

## Chód

Kłus: przednia i przeciwna tylna noga razem, nogi wystają w bok, a tułów wygina się falą stojącą z węzłami przy obręczach barkowej
i miednicznej [4]. Pomiarów zwinki w źródłach nie było, więc liczby pochodzą od pokrewnych jaszczurek: *Sceloporus clarkii* — częstość
kroku 3,4 → 5,8 Hz przy kroku 80 → 143 mm [4]; lacertidy w biegu — ok. 11–12 Hz, krok 122–141 mm, stopa na ziemi 27–33% cyklu [5].
Między tymi punktami częstość rośnie liniowo. Droga stopy po ziemi ograniczona do zasięgu nogi (34 mm), dlatego przy najszybszym biegu
podparcie spada do ok. 23%.

## Założenia (bez źródła)

Długości kości nóg i palców, przekroje tułowia, wielkość wygięcia (0,36 rad), opóźnienie fali ogona, odcienie barw, tempo oddechu.

## Źródła

1. Rada Europy, rm.coe.int — opis gatunku; Wildpro — *Lacerta agilis*
2. EAZA — wytyczne hodowli; pomiary populacji (65,22 mm / 8,95 g)
3. Wildpro — ułuszczenie i ubarwienie
4. Reilly, Delancey 1997 — chód *Sceloporus clarkii*
5. PMC6856151 — bieg jaszczurek z rodziny Lacertidae
