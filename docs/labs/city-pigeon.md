# Gołąb miejski z danych (`labs/city-pigeon.html`)

Druga wersja pokazu „Gołąb miejski” (`pokazy/golab/`; prośba właściciela, 2026-12-25): **wygląd z pokazu, ptak z danych naukowych** laboratorium
gołębia, w naszym UI. Tak samo jak [Dąb z symulacji](oak.md). Pokaz zostaje bez zmian.

Kod: `js/labs/city-pigeon/` (kopia `pokazy/golab/src/` z osobnym commitem, potem zmiany), strona `labs/city-pigeon.html`, `ui/pages/city-pigeon.css`.

| Plik | Co |
|---|---|
| `data.js` | most do danych: oś i przekroje ciała, strefy piór, szkielet bez siatki, którym steruje ruch z laboratorium, miejsce chwytu ziarna |
| `bird.js` | budowa ptaka: pióra, skrzydła, ogon, głowa, nogi |
| `moves.js` | stado: co robi, dokąd idzie, lot i lądowanie, okruszki |
| `app.js` | kamera, dźwięk, okna, `CityPigeonApi` |
| `core.js`, `env.js`, `city.js`, `fx.js` | renderer, światło, drzewa, miasto, fontanna, obraz (z pokazu; three.js r186) |

## Co jest z danych, a co z pokazu

Liczby i źródła: [`pigeon.md`](pigeon.md). Założenia opisane tam obowiązują też tutaj.

| Z danych (`creatures/pigeon.js`, BirdKit, `move/bird.js`) | Z pokazu |
|---|---|
| przekroje tułowia, szyi i głowy, oś ciała, długości kości nóg i skrzydeł | pióra konturowe zginane razem z ciałem, stroszenie, nadymanie szyi |
| 10 lotek dłoni, 9 + 3 lotki przedramienia, 12 sterówek: długości, szerokości, kąty, miejsce; pokrywy w tych samych rzędach (1,5 raza gęściej) | promienie na piórach, uginanie lotek, pokrywy na spodzie skrzydła |
| długość, szerokość, barwa i połysk pióra zależnie od miejsca na ciele | barwy odmian miejskich u pozostałych czterech ptaków |
| połysk szyi: warstwa keratyny 595 i 530 nm, n = 1,54 | |
| dziób, woskówka, oko, palce | powieki i mruganie, drobne pióra głowy |
| stanie, chód z kiwaniem głową, dziobanie | gruchanie, czyszczenie piór, kąpiel, drzemka, rozglądanie się |
| start, uderzenia skrzydeł, szybowanie, hamowanie, przechył z tg = v² / (g · R) | rynek, fontanna, przechodnie, dźwięk |

## Sprawdzone na modelu

- Długość 336 mm, rozpiętość 620 mm, złożone skrzydło 211 mm, masa 354 g — tyle co w laboratorium. Rozpiętość i skrzydło strona mierzy na ustawionych piórach.
- W marszu na wprost głowa w fazie trzymania przesuwa się 14 mm/s (w laboratorium 16; u prawdziwych gołębi 3–6). Na zakrętach więcej.
- Pokaz latał 3,9 m/s; teraz gołąb krąży 8 m/s (29 km/h) po kole o promieniu ok. 12 m i przechyla się o ok. 28°.
- 130 s pokazu bez błędów; okruszki zjedzone, lądowania do 0,3 m od wybranego miejsca.

## Założenia (bez źródła)

Promień krążenia 12 m, prędkość 8 m/s, największy przechył 40°, wznoszenie do 2,1 m/s, wysokość 3–6 m, prędkości marszu 0,16–0,5 m/s, postawy przy gruchaniu,
czyszczeniu piór, kąpieli i drzemce, siła i nasycenie połysku na obrazie. W wersji miejskiej dane opisują gołębia skalnego — dziką formę tego samego gatunku.

## CityPigeonApi

`acts()`, `act(nazwa)`, `tempo(1 | 0.25 | 0.1 | 0.04)`, `pause(bool)`, `feed()`, `view({ yaw, pitch, dist })` (bez argumentu — kamera filmowa), `advance(sekundy)`, `state()`,
`sizes()`, `frame()`. Złe argumenty dają błąd z opisem i nie zmieniają stanu.
