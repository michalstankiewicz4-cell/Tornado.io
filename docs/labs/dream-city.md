# Miasto snu — scena 3D z obrazu (`labs/dream-city.html`)

Właściciel, 2026-12-16: „poproszę o scenę 3D na podstawie tego zdjęcia, ile możesz to korzystaj z GL, chciałbym,
aby w miarę możliwości była 1:1”. Obraz (nocne miasto nad jeziorem, 1671 × 941) nie jest w repozytorium — scena
ma tylko liczby z niego odczytane.

Pliki: `js/labs/dream-city/` — `frame.js` (kadr), `sky.js` (niebo, góry, woda), `build.js` (bryły),
`dream-city.js` (scena, światło, pętla, `DreamApi`); wygląd strony `ui/pages/dream-city.css`.

## Jak powstaje 1:1

- **Kamera kadru** (`frame.js`): oko 8,6 m nad wodą, kąt widzenia pionowy 40°, pochylenie −0,91° (horyzont na
  obrazie leży 20 px nad środkiem). Ogniskowa w pikselach obrazu `F = 470,5 / tan 20° ≈ 1292`.
- **Każda bryła z pikseli obrazu**: promień przez piksel (`ray`), punkt w głębokości (`at`), na płaszczyźnie poziomej
  (`onPlane` — podstawy na ziemi i na wodzie) albo pionowej (`onZ` — przody budowli); rozmiar = piksele × głębokość / F.
  Głębokość wynika z tego, gdzie podstawa dotyka wody albo ziemi: przód podestu (wiersz 590) leży ~79 m od oka, duże
  pylony ~100 m, dalekie 260–460 m, wieża z głową ~23 m, postacie w płaszczach ~38 m (wychodzą 1,8 m wysokości — skala
  się zgadza).
- **Barwy nieba z obrazu**: zmierzone w kolumnach bez przedmiotów (wysokość nad horyzontem → barwa) i przeliczone wstecz
  przez potok obrazu (ekspozycja, ACES, gamma 2,2 — `fromScreen` w `sky.js`), żeby po potoku wyszły takie same.
  Tak samo tarcza (środek, jaśniejsza góra, ciemniejszy dół) i góry.
- Porównanie: zrzut z kamery kadru obok obrazu (i nałożony na niego) po każdej zmianie.

## Co jest w scenie

| Na obrazie | W scenie |
|---|---|
| niebo, gwiazdy, różowa tarcza | kopuła z barwami z obrazu, gwiazdy migoczą, tarcza z miękką krawędzią |
| góry | pas grzbietów z szumu, 1,6 km |
| pylony z rozchylonymi ścianami i okrągłymi oknami | trzon (wyciągnięty kształt z otworem) i dwie wklęsłe ściany po bokach, ciemne drzwi, listwy |
| brama z kopułą, świecące drzwi, świeca | blok z półkolistym szczytem, archiwolta, świecące wnętrze, płomień, światło na schody i wodę |
| schodkowy podest, schody ze światełkami | tarasy, 22 stopnie ze światełkami |
| arkady mostów | pasy z otworami łukowymi, rampa |
| jezioro z odbiciami | lustro (Reflector z Three.js) z falą i rozmyciem odbić w pionie |
| nabrzeże, postacie w płaszczach | wstęga po krzywej brzegu, płaszcze z kapturem (bryła obrotowa z fałdami, tkanina MatKit) |
| wieża ze schodkowym szczytem, nisza, przejście | trzon z niszą i przejściem na wylot, 7 stopni szczytu, schody z policzkiem |
| brązowa głowa z czerwonymi oczami | głowa manekina LifeKit (ciało ukryte), metal, oczy świecą |
| luneta na kolumnie | rura z pierścieniami i soczewką, widełki, kolumna; kierunek z dwóch punktów obrazu (oko głowy → obiektyw) |
| meduzy z postaciami | czworokątny dzwon (namiot z czterema rogami, przezroczysty) i manekin LifeKit, lakierowany; unoszą się |
| pomarańczowy stożek z bąbli, biała „zasłona” | stożek z rzędami kul (lakier), bryła obrotowa z fałdami i kapturem |
| kwiaty, skały | kopce z kępami kwiatów (instancje), bazalt RockKit |

Z GameLaboratory (kopie w Tornado.io): potok obrazu `LookPipeline` (ekspozycja, ACES, bloom), MatKit (tynk, beton,
tkanina), RockKit (bazalt), LifeKit (manekin — postacie meduz i głowa), scena bazowa `createStage` (renderer, cienie).

## Sterowanie i API

- **Kadr z obrazu** — kamera jak na obrazie (najlepiej okno w proporcjach 16 : 9); **Swobodnie** — przeciągnięcie
  obraca, kółko przybliża (też od razu po przeciągnięciu w kadrze). **Pauza / Ruch** — meduzy, gwiazdy, fala.
- `DreamApi.view('frame' | 'orbit')`, `orbit({ yaw, pitch, dist, target: [x, y, z] })`, `time(s)`, `play(bool)`,
  `look({ exposure, bloom, … })`, `state()`, `frame()` (PNG).

## Różnice wobec obrazu (uczciwie)

- Postacie meduz i głowa to gładki manekin LifeKit — bez anatomii, prostsze niż na obrazie.
- Pylony mają prostsze ściany (łuk zamiast krzywej obrazu), most bez łagodnego S, kwiaty to płaskie kwiatki w kępach.
- Światło dobrane okiem do obrazu (ciepłe z lewej z przodu, różowe od tarczy, fiolet nieba); materiały — tynk MatKit.
- Spoza kadru scena jest prawdziwą przestrzenią, ale ustawioną pod jeden punkt widzenia: np. luneta trafia w oko głowy
  tylko z kamery kadru.

## Dalej (propozycje)

Postać meduzy z własnej bryły (gładka, kobieca sylwetka zamiast manekina), krzywe ścian pylonów dopasowane do obrazu,
most w kształcie S, kwiaty z PlantKit (wrzos), wydma w tle, drugi kadr (np. z wysepki) i przelot kamery do studia filmowego.
