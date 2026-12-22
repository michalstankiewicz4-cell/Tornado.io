# Duże rakiety: sondażowa i orbitalna

`labs/sounding-rocket.html` i `labs/orbital-rocket.html` — właściciel, 2026-12-23: „większe rakiety: sondażowa, potem orbitalna”
i „pamiętaj o grafice”. Obie strony mają wspólny kod (`js/labs/launch/launch.js`), rodzaj podaje `data-kind` na `<body>`.

| Plik | Co robi |
|---|---|
| `js/behaviors/launch/earth.js` | Ziemia: atmosfera USA 1976, ciążenie ze spłaszczeniem, Coriolis, orbita, miejsca, wiatr |
| `js/behaviors/launch/vehicles.js` | projekty: człony, masy, silniki, materiały, zakresy suwaków |
| `js/behaviors/launch/flight.js` | lot brył w 3D, sterowanie, rozdzielenia, ciepło, naprężenia, spadochrony (`createLaunch`, `flyAll`); bez Three.js |
| `js/behaviors/launch/forecast.js`, `forecast-worker.js` | prognoza: cały lot policzony z góry w osobnym wątku |
| `js/models/launch/rockets.js`, `site.js` | człony z wnętrzem, czasza; stanowiska startowe |
| `js/render/launch/earth-sky.js` | Ziemia, powietrze, chmury, słońce i gwiazdy — jeden shader od gruntu po orbitę |
| `js/render/launch/jet.js` | płomień liczony w objętości, dym |
| `assets/earth/`, `tools/earth/build-earth.py` | obrazy Ziemi i skrypt, który je robi |

## Obsługa

- **Start** (Spacja), po starcie **Od nowa**. Projekt zmienia się na wyrzutni; chmury i słońce — także w locie.
- **Kamera:** za rakietą; z ziemi (stoi przy wyrzutni i przybliża obiektywem); z boku, po stronie oświetlonej; pokładowa (patrzy w dół
  wzdłuż kadłuba); cały lot — z daleka, z przebytym torem i torem przewidywanym bez powietrza.
- **Tempo** do 60× (sondażowa) i 500× (orbitalna). **Naprężenia** 0–100% wytrzymałości, **Temperatura** 0–500 °C, **Prześwietlenie** — zbiorniki
  z ubywającym paliwem, elektronika, spadochron.
- **Mapa:** tor przebyty, prognoza, miejsca upadku części.
- Dla AI: `LaunchApi` — `set`, `launch`, `cam`, `tempo`, `viewMode`, `xray`, `view`, `advance`, `frame`, `pause`, `state`, `forecast`, `sim`.

## Co liczy

- **Układ obraca się razem z Ziemią**, więc działają w nim siły Coriolisa i odśrodkowa; ciążenie ma poprawkę J2. Orbita liczona jest
  z położenia i prędkości względem gwiazd.
- **Ciąg** to ciąg w próżni minus ciśnienie powietrza razy pole wylotu dyszy. Masa, środek masy i bezwładność zmieniają się z paliwem.
- **Siły powietrza** działają osobno na czubek, pasy kadłuba i każdy statecznik, w miejscu i z prędkością tego miejsca. Statecznik: teoria
  smukłych skrzydeł z poprawką na ściśliwość; opór według dokumentacji OpenRocket, falowy powyżej prędkości dźwięku.
- **Sondażowa** nie ma sterowania: szyna, stateczniki i obrót od ich skręcenia. **Orbitalna** nie ma stateczników: dysze wychylają się do 5°
  i równoważą moment powietrza. Jeśli zabraknie wychylenia, rakieta się obraca i pęka.
- **Droga na orbitę:** pionowo, mały przechył, dalej tor zakrzywia ciążenie; drugi człon celuje w wysokość 185 km, prędkość
  i nachylenie; pół orbity później człon szczytowy podnosi perygeum.
- **Ciepło:** czubek ze wzoru Suttona–Gravesa (k = 1,7415·10⁻⁴), kadłub i stateczniki z temperatury odniesienia Eckerta, wypromieniowanie. Od
  temperatury maleje wytrzymałość i rośnie długość kadłuba; za gorący czubek się topi.
- **Kadłub:** ściskanie i zginanie w 14 przekrojach z sił i bezwładności, granica — wytrzymałość albo miejscowe wyboczenie (NASA SP-8007),
  w zbiornikach z ciśnieniem 3 bar. **Stateczniki:** zginanie u nasady i trzepotanie (NACA TN 4197).
- **Płomień** zależy od stosunku ciśnienia w wylocie dyszy do ciśnienia powietrza: przy ziemi wąski, z węzłami, w próżni szeroki i blady.
- **Niebo:** rozpraszanie Rayleigha i Mie oraz ozon liczone wzdłuż promienia; to samo światło pada na rakietę i odbija się w niej.
  Dźwięk przy kamerze z ziemi dociera z opóźnieniem, a w rozrzedzonym powietrzu cichnie.

## Porównanie z prawdziwymi rakietami

| Rakieta sondażowa | tutaj | ILR-33 Bursztyn 2K [1–4] |
|---|---|---|
| długość, średnica, masa | 4,60 m, 230 mm, 267 kg | 4,6 m, 230 mm, 270 kg |
| pułap | 109 km (bez wiatru 112) | 100–120 km, w locie z 3 lipca 2024 r. 101 km |
| prędkość | 1274 m/s | 1300–1400 m/s |
| przeciążenie | 13,9 g | do 14 g |
| zasięg bez wiatru, szyna 83° | 82 km | ok. 82 km (obliczenia konstruktorów) |
| poniżej 0,01 g nad 60 km | 183 s | 150 s (dokładność nieważkości w źródle nie jest podana) |

| Rakieta orbitalna | tutaj | Electron [5–7] |
|---|---|---|
| średnica, masa | 1,2 m, 12,7 t | 1,2 m, 13 t |
| długość | 16,3 m | 18 m |
| silniki pierwszego członu | 9, razem 232 kN w próżni, 311 s | 9, do 224 kN, 311 s |
| drugi człon | 25,8 kN, 343 s | 25,8 kN, 343 s |
| praca drugiego członu | 265 s | ok. 5 min |
| ładunek | 150 kg na 500 km, 97,4° | do 300 kg na niską orbitę |

Przy 300 kg na 500 km z Canaveral drugi człon nie dociąga do orbity. Podawany udźwig dotyczy niższej orbity.

## Założenia

- Liczby przyjęte, nie ze źródeł: masy puste członów, podział paliwa sondażowej (70 kg i 2 × 38 kg), impulsy właściwe 252 i 246 s, wymiary
  stateczników, grubości ścianek, wymiary dysz, siły sprężyn rozdzielających, opór czasz (0,55 i 0,8), prędkość i chwila oddzielenia.
- Wysokość liczona jest nad kulą o promieniu 6371 km; spłaszczenie uwzględnia tylko ciążenie. Paliwo nie chlupie. Szczelina po rozdzieleniu nie ma własnego opływu.
- Sterowanie zna moment powietrza z dokładnością 95% i nie ma opóźnień. Na orbicie kierunek trzymają małe silniki o stałej sile.
- Stopiony czubek tylko się zaokrągla; nie przepala się do środka. Po pęknięciu kadłuba silniki gasną.
- Teren jest płaski. Wyrzutnia jest poglądowa — nie odtwarza prawdziwych stanowisk. Chmury są z szumu, nie z pogody.
- Żar dyszy drugiego członu ma przyjętą temperaturę (940 K), nie jest liczony.
- Kształt rakiet jest własny; nie ma na nich cudzych znaków.

## Sprawdzenie (2026-12-23)

- Atmosfera zgodna z tablicą USA 1976 na 0, 11, 20, 50, 80 i 100 km.
- Krok ograniczony do 2 ms zmienia wysokość po 60 s lotu o 4 m na 52,7 km.
- Orbita przez 6000 s: półoś 6875,6 → 6871,4 km, nachylenie 97,41 → 97,41° (drgania od spłaszczenia Ziemi).
- Skrajne projekty: cienkie stateczniki odpadają od trzepotania, ścianka 1 mm pęka po 42 s, prąd strumieniowy 90 m/s łamie orbitalną po 47 s,
  wiatr 12 m/s przewraca sondażową po zejściu z szyny.
- Doktor `launch/`: 14 modeli, 0 błędów, 0 ostrzeżeń.

## Źródła

1. Łukasiewicz – Instytut Lotnictwa, broszura rakiety: https://ilot.lukasiewicz.gov.pl/wp-content/uploads/2024/02/Rakieta-pl-compressed.pdf
2. Wersja angielska: https://ilot.lukasiewicz.gov.pl/wp-content/uploads/2024/08/Rakieta-ang.pdf
3. https://en.wikipedia.org/wiki/ILR-33_AMBER
4. https://pmc.ncbi.nlm.nih.gov/articles/PMC12251647
5. https://rocketlabcorp.com/launch/electron/
6. https://en.wikipedia.org/wiki/Rocket_Lab_Electron
7. https://www.eoportal.org/other-space-activities/rocket-lab
8. Stała Suttona–Gravesa: https://arxiv.org/pdf/2611.16291 ; nagrzewanie czubków rakiet sondażowych: https://ntrs.nasa.gov/api/citations/19730017274/downloads/19730017274.pdf
9. Obrazy: NASA Blue Marble, Black Marble i mapa wysokości (z paczki npm `three-globe`), linie brzegowe Natural Earth (z paczki `world-atlas`).
