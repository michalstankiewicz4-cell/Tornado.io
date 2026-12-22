# Kaczka

`labs/mallard.html` — dorosły kaczor krzyżówki (*Anas platyrhynchos*) w szacie godowej. Właściciel, 2026-12-22: „i jeszcze jakiś
ptak”. Wybrana, bo różni się od gołębia i kury prawie wszystkim: błony pławne, płaski dziób, pływanie, inna sylwetka.

Dane gatunku: `js/models/life/creatures/mallard.js`; ptaka składa BirdKit (`js/models/life/birdkit.js`), ruch `js/models/life/move/bird.js`,
strona `js/labs/shared/animal-lab.js`. Czynności: stoi, dziobie, idzie, pływa (pojawia się woda), leci, szybuje. API: `MallardApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Rozpiętość 81–98 cm, masa 0,72–1,58 kg | [1] | 88 cm (wynik ustawienia skrzydła), ok. 1,27 kg |
| Długość 50–65 cm | [1] | 47 cm wzdłuż kości przy zgiętej szyi — trochę mniej niż w źródle |
| Skok kaczora 46,1 mm, ogon 88 mm | [2] | 46 i 87 mm |
| Złożone skrzydło 25,7–30,6 cm, dziób 4,4–6,1 cm | [1] | 27 i 5,1 cm |
| 10 lotek dłoni, 14–15 przedramienia (z 4 tertialami), 16 sterówek | [2] | 10, 14, 16 |
| Zielona głowa, żółty dziób, biała obroża, kasztanowa pierś, niebieskie lusterko z białym brzegiem, zawinięte pióra ogona | [2], [3] | strefy barw i pola piór |
| Lot 40–60 km/h, przeloty 82,5 km/h | [4], [5] | suwak 36–83 km/h |
| Pływanie ok. 0,3 m/s; szybciej = częstsze pchnięcia | [6], [7] | suwak 0,2–2,5 km/h |
| Udział podparcia w chodzie nie spada poniżej 0,5 | [8] | co najmniej 0,55 |

## Założenia (bez źródła)

Uderzenia skrzydeł 8 Hz (start 9,5), długość i częstość kroku, kołysanie na boki, częstość pchnięć (1,0 + 3,2 · v), zanurzenie,
długości kości i piór, gęstość 900 kg/m³. Zieleń głowy liczona tą samą interferencją co szyja gołębia, z warstwą 640 nm dobraną do
zielonej barwy — u prawdziwej krzyżówki połysk może mieć inną budowę. Kaczka nie kiwa głową w chodzie.

## Źródła

1. birdsinbulgaria.org, Wikipedia: Mallard
2. Birds of the World: Mallard — upierzenie i pomiary (dostępny był fragment)
3. a-z-animals.com, monaconatureencyclopedia.com (źródła popularne)
4. „Moving at the speed of flight” — prędkości kaczek z nadajników (streszczenie)
5. wildlifeconservation.blog (źródło popularne)
6. wildlifeboss.com: 0,64 mili na godzinę (źródło popularne)
7. *J. Exp. Biol.* 228 (9), jeb249274 — wiosłowanie kaczek (mandarynka, głowienka)
8. PMC10194065 — ruch stopy krzyżówki przy różnych prędkościach
