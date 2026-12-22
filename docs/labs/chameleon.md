# Kameleon

`labs/chameleon.html` — dorosły samiec kameleona lamparciego (*Furcifer pardalis*) na gałęzi. Właściciel, 2026-12-22: „dodajmy też
kameleona, bo ciekawi mnie algorytm na animację zmiany kolorów do otoczenia”.

Dane gatunku: `js/models/life/creatures/chameleon.js`; barwa skóry `js/behaviors/life/chameleon-skin.js`; otoczenie i oczy
`js/labs/chameleon/surroundings.js`; zestaw `js/models/life/herpkit.js`, ruch `js/models/life/move/herp.js` (`pose.mode: "branch"`).
Czynności: siedzi, idzie. API: `ChameleonApi` (`set({ place: 'yellow', rate: 10 })`).

## Czy kameleon naprawdę dopasowuje się do tła?

Częściowo. Barwa zmienia się przede wszystkim po to, by dać sygnał innym kameleonom i regulować ciepło [3]. Badanie z 2025 roku
(*Chamaeleo dilepis*) pokazało, że zwierzęta zbliżają się też do tła: jasnością najlepiej do czarnego, odcieniem do niektórych barw,
zwłaszcza żółtej — ale **wzoru** tła nie naśladują [4]. Laboratorium robi to samo: skóra szuka najbliższej barwy, jaką potrafi
wytworzyć, a prążki i smuga zostają. Na niebieskim tle kameleon nie zniebieszczeje, bo żółty barwnik zatrzymuje niebieskie światło.
To badanie dotyczyło innego gatunku niż model.

## Algorytm

1. **Oczy.** Z miejsca głowy, w lewo i w prawo, renderuje się mały obraz otoczenia (2 × 24 × 24 piksele, bez zwierzęcia i bez światła
   — same kolory powierzchni). Średnia to barwa otoczenia. Powtarza się to co sekundę.
2. **Co skóra umie.** Barwa wynika z budowy skóry (od góry: żółty barwnik, w prążkach także czerwony → komórki z siecią nanokryształów
   guaniny → melanina [1], [2]):
   - odstęp kryształów `a` przesuwa odbijaną falę: λ = 500 nm · a, od 1 (spoczynek, zieleń) do 1,3 (pobudzenie, żółty i pomarańczowy);
   - barwnik przepuszcza fale dłuższe od swojej krawędzi;
   - melanina `m` (0,05–0,9) zasłania odbite światło, czyli przyciemnia.
   Widmo odbicia (390–710 nm co 10 nm) przelicza się na kolor krzywymi CIE 1931.
3. **Dopasowanie.** Z siatki 48 × 32 par (a, m) wybierana jest ta o najmniejszej różnicy ΔE w przestrzeni CIELAB.
4. **Zmiana w czasie.** Zmieniają się `a` i `m`, a nie kolor, więc skóra przechodzi przez barwy pośrednie swojej sieci: z zieleni
   w pomarańcz idzie przez żółty. 220 miejsc na skórze dochodzi do celu każde w swoim tempie (0,6–1,5 średniej), dlatego zmiana
   rozlewa się plamami. Przy tempie 1× trwa 1–2 minuty, jak w pomiarach [1]; domyślnie włączone jest 10×.
5. **Obraz.** Shader bierze (a, m) z wierzchołka i czyta kolor z tablicy policzonej w punkcie 2.

Okno informacji pokazuje: co widzą oczy, najbliższą barwę skóry, barwę teraz, odstęp kryształów, melaninę i ΔE.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Kryształy w spoczynku ok. 30% bliżej siebie niż w pobudzeniu | [1] | a = 1 … 1,3 |
| Średnica kryształów ok. 127 nm | [1] | nieużywana wprost |
| Zmiana trwa 1–2 minuty | [1] | stała czasowa 32 s |
| Samce: tułów z głową 138 ± 36 mm, masa 61 ± 40 g; do 52 cm z ogonem | [5] | 146 mm, 110 g, 327 mm |
| Wydłużony hełm głowy, grzebień z ponad 50 kolców, stopy dwupalczaste chwytne, chwytny ogon, oczy ruszające się osobno | [5], [6] | tak samo |

Masa modelu jest w górnej części zakresu.

## Założenia (bez źródła)

Długość fali w spoczynku (500 nm), szerokość pasma odbicia, krawędzie barwników (492 i 585 nm), zakres melaniny, stała czasowa dobrana do
1–2 minut, zróżnicowanie tempa plam, stałe osłabienie wzoru. Pomiarów chodu nie było: długość i częstość kroku, kołysanie
(1,1 Hz) i podparcie są przyjęte; źródła mówią tylko, że chód jest powolny i szarpany jak liść na wietrze [3].

## Źródła

1. Teyssier i in. 2015, *Nature Communications* 6:6368 (PMC4366488); omówienia: The Scientist, Nanowerk, Chimia
2. Wikipedia: *Chameleon* (warstwy skóry)
3. Stuart-Fox, Moussalli 2008 (PMC2214820); Stuart-Fox 2009
4. *Flap-necked chameleons change colour to match their background*, Biology Letters 21(8), 2025 (PMC12326199)
5. Andreone i in. — *Furcifer pardalis* na Nosy Be; madcham.de
6. Opisy rodziny Chamaeleonidae
