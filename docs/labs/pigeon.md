# Gołąb

`labs/pigeon.html` — dorosły gołąb skalny (*Columba livia*), dzika forma gołębia miejskiego. Właściciel, 2026-12-22:
„może teraz ptaka, chyba gołąb jest najbardziej popularny i opisany”.

## Obsługa

- **Stoi / Dziobie / Idzie / Leci / Szybuje**. Suwak prędkości: chód 0,4–2,5 km/h, lot 22–72 km/h. Przejście z ziemi do
  lotu to start, z lotu na ziemię — lądowanie.
- **Normalna / Izo**, **Szkielet** — jak u chomika. Kółko przybliża, przeciąganie obraca.
- Okno Gołąb: tempo oglądania (1×, ¼×, ⅒×, 1/25× — zwalnia całą scenę; prędkość i częstości w oknach zostają prawdziwe), numer osobnika (wielkość ±2,5 %, układ piór), światło.
- Dla AI: `PigeonApi` — `act`, `set`, `state`, `cam`, `bones`, `tempo`, `view`, `advance`, `pause`, `frame`, `object`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Długość 29–37 cm, rozpiętość 62–72 cm; w tunelu aerodynamicznym 62,2 cm | [1], [2] | ok. 34 cm i 62 cm (wynik ustawienia kości i lotek) |
| Masa 238–380 g; w tunelu 316 g | [1], [2] | ok. 350 g (objętość bryły × 900 kg/m³ + 30 g) |
| Złożone skrzydło ok. 22,3 cm, ogon 9,5–11 cm (w tunelu 11,7), dziób ok. 1,8 cm, skok 2,6–3,5 cm | [1], [2] | 21,5; 11,2; 1,85; 3,1 cm |
| Kość łokciowa ok. 53–55 mm | [3] | 54 mm |
| 10 lotek dłoni, 12 przedramienia (z 3 tertialami), 12 sterówek | [4] | te same liczby |
| Szara głowa, szyja i pierś, dwa czarne pasy na jasnym skrzydle, biały kuper, czarny pas na ogonie, zewnętrzne sterówki z białym brzegiem, jasny spód skrzydeł, pomarańczowa tęczówka, biaława woskówka, czerwone nogi | [1], [4], [5] | strefy barw i pola piór |
| Połysk szyi: jedna cienka warstwa keratyny na promykach, 595 nm w piórach zielonych i ok. 530 nm w fioletowych | [6], [7] | interferencja w shaderze, n = 1,54 |

## Chód i kiwanie głową

- Głowa ma dwie fazy: trzymanie (stoi w przestrzeni, ciało idzie pod nią) i wyrzut do przodu [8]. Jedno kiwnięcie na krok.
- Częstość 3–8 Hz zależnie od prędkości, trzymanie 54–59 % cyklu [8]. Zależność częstości kroków od prędkości jest liniowa
  [9]; współczynniki (2,2 + 6,5 · v) dobrane tak, żeby dać 3–8 Hz — założenie.
- Wyrzut przypada na podparcie na obu nogach, trzymanie na jedną nogę [10].
- Pomiar w scenie przy 0,3 m/s: trzymanie 53 % cyklu, głowa w tym czasie przesuwa się 16 mm/s. U prawdziwych gołębi 3–6 mm/s [8];
  różnica bierze się z chodzenia po łuku (promień 2,5 m).
- Powyżej ok. 0,5 m/s faza trzymania jest krótsza, bo szyja modelu nie sięga dalej.

## Lot

- Uderzenia skrzydeł ok. 6 Hz i prawie niezależne od prędkości [2]; przy starcie więcej (6,1–9,6 Hz w lotach wznoszących
  i opadających [11]) — w modelu do 8,8 Hz.
- Ruch w dół trwa ponad połowę cyklu, a przy 18–20 m/s mniej niż połowę [2].
- Ruch w górę: wolno — z odwróceniem dłoni, od 12 m/s — z nadgarstkiem wyprostowanym i cofniętym końcem skrzydła [2].
- Tułów coraz bardziej poziomy, ogon coraz węższy z prędkością; przy 8–20 m/s wplecione krótkie szybowanie [2].
- Przechył w zakręcie z równowagi sił: tg = v² / (g · R), promień 22 m.

## Założenia (bez źródła)

- kąty: wychylenie skrzydeł, zgięcia, pochylenie tułowia, rozłożenie ogona (praca [2] podaje je na wykresach, bez liczb);
- długości pozostałych kości, poszczególnych lotek i pokryw, kształt tułowia, gęstość 900 kg/m³;
- dziobanie (ok. raz na sekundę) i rozglądanie się; oddech 28 / min;
- udział podparcia stopy 0,55–0,72; odcienie barw (źródła podają je słowami);
- wysokość lotu 1,6 m nad ziemią, przyspieszenie przy starcie 6 m/s².

## Budowa modelu

Dane gatunku: `js/models/life/creatures/pigeon.js`, ptaka składa z nich BirdKit (`js/models/life/birdkit.js`).

Pióra pokrywowe (ok. 5 tysięcy blaszek) rosną rzędami na zginanej bryle. Każda lotka, pokrywa skrzydła i sterówka to osobna
instancja ustawiana co klatkę z kątów barku, łokcia i nadgarstka. Pasy na złożonym skrzydle powstają z ciemnych pól
kolejnych piór. Doktor: `python3 tools/doctor.py life/` (pióra pokrywowe pomija na co dzień; sprawdzone osobno — czyste).

## Źródła

1. Opis gatunku i wymiary: thainationalparks.com „Rock pigeon”, birdsinbulgaria.org „Rock Pigeon”
2. Tobalske, Dial 1996, *J. Exp. Biol.* 199: 263–280 (gołębie w tunelu, 6–20 m/s)
3. *Wilson Bulletin* 102 (2), 1990 — pomiary szkieletów *Columba livia* (dostępny był tylko fragment)
4. Birds of the World — Rock Pigeon, upierzenie i budowa (dostępny był tylko fragment)
5. iNaturalist / Wikipedia „Rock dove”; projectnoah.org (części nagie)
6. Yin i in. 2006, *Phys. Rev. E* 74, 051916 (warstwa keratyny)
7. Huang i in. 2022, „Rendering Iridescent Rock Dove Neck Feathers”, SIGGRAPH
8. Troje, Frost 2000, *J. Exp. Biol.* 203: 935 (faza trzymania głowy)
9. „Investigations into the biomechanics of head-bobbing pigeons”, praca dyplomowa, Queen's University (fragment)
10. Fujita, ruch środka ciężkości idących gołębi (streszczenie)
11. Berg, Biewener 2008, *J. Exp. Biol.* 211: 1120 (lot wznoszący i opadający)
