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
| pylony z rozchylonymi ścianami i okrągłymi oknami | trzon z eliptycznym oknem, pionowe żebra i ściany o wklęsłym profilu |
| brama z kopułą, świecące drzwi, świeca | blok z półkolistym szczytem, archiwolta, świecące wnętrze, płomień, światło na schody i wodę |
| schodkowy podest, schody ze światełkami | tarasy i 29 stopni z rzędem złotych światełek |
| arkady mostów | płynny profil pomostu z arkadami o zmiennej wysokości |
| jezioro z odbiciami | lustro (Reflector z Three.js) z drobnymi zmarszczkami i rozmyciem odbić w pionie |
| nabrzeże, postacie w płaszczach | wstęga po krzywej brzegu, płaszcze z kapturem (bryła obrotowa z fałdami, tkanina MatKit) |
| wieża ze schodkowym szczytem, nisza, przejście | trzon z niszą i przejściem na wylot, 7 stopni szczytu, schody z policzkiem |
| brązowa głowa z czerwonymi oczami | głowa manekina LifeKit (ciało ukryte), metal, oczy świecą |
| luneta na kolumnie | rura z pierścieniami i soczewką, widełki, kolumna; kierunek z dwóch punktów obrazu (oko głowy → obiektyw) |
| meduzy z postaciami | przezroczysty czteroramienny płaszcz z wklęsłymi krawędziami, zakrzywione płaty i ustawiona w locie postać LifeKit |
| pomarańczowy stożek z bąbli, biała „zasłona” | stożek z rzędami kul (lakier), bryła obrotowa z fałdami i kapturem |
| kwiaty, skały | kopce z kępami kwiatów o przestrzennych płatkach (instancje), bazalt RockKit |

Z GameLaboratory (kopie w Tornado.io): potok obrazu `LookPipeline` (ekspozycja, ACES, bloom), MatKit (tynk, beton,
tkanina), RockKit (bazalt), LifeKit (manekin — postacie meduz i głowa), scena bazowa `createStage` (renderer, cienie).

## Sterowanie i API

- **Kadr z obrazu** — kamera zachowuje proporcje obrazu 1671 × 941 przy zmianie rozmiaru okna; **Swobodnie** — przeciągnięcie
  obraca, kółko przybliża (też od razu po przeciągnięciu w kadrze). **Pauza / Ruch** — meduzy, gwiazdy, fala.
- `DreamApi.view('frame' | 'orbit')`, `orbit({ yaw, pitch, dist, target: [x, y, z] })`, `time(s)`, `play(bool)`,
  `look({ exposure, bloom, … })`, `state()`, `frame()` (PNG).

## Dopasowanie kadru w wersji 0.1.1

Zaktualizowano obrys pylonów, pomost, tarasy i położenie meduz według ilustracji. Tarcza i poświata są widoczne na niebie. Na jeziorze dominują odbicia budowli, zgodnie z ilustracją. Materiały metalowe i ceramiczne korzystają z oświetlenia kierunkowego i mapy otoczenia.

Postacie i głowa wykorzystują istniejącą geometrię LifeKit. Ich rysy różnią się od tych na ilustracji. Położenia lunety, budowli i dekoracji dopasowano do głównego kadru. W widoku swobodnym można zobaczyć ich rzeczywiste odległości.
