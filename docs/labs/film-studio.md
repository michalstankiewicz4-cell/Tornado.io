# Studio filmowe (`labs/film-studio.html`)

Drugi krok studia filmowego (plan właściciela, 2026-12-14: film „Łowcy burz”). Montaż filmu z ujęć kamery filmowej
(`docs/labs/film-camera.md`) na osi czasu, z przejściami, korekcją barwną, napisami i dźwiękiem; cały film do MP4.
Plan zdjęciowy (droga, drzewa, Polonez, trąba) wspólny z kamerą: `js/labs/film-camera/set.js` (auto w chwili 0 —
300 m przed środkiem drogi).

## Pliki

| Plik | Co robi |
|---|---|
| `js/render/film/edit.js` | EditKit: projekt jako dane, `normalizeProject` (tylko poprawne pola), `layout` (czas filmu i świata ujęć), `at(p, T)` (co widać w chwili T), `drawTitles`, przykład `SAMPLE` |
| `js/render/film/composite.js` | CompositeKit: korekcja barwna ujęcia, przenikanie dwóch ujęć, czerń; napisy warstwą na gotowy obraz |
| `js/labs/film-studio/engine.js` | silnik filmu (świat, klatka, dźwięk, nagranie) — wspólny z playerem |
| `js/labs/film-studio/tools.js` | samokadrowanie, spojrzenie na trąbę, storyboard, lekarz filmu |
| `js/render/film/script.js` | ScriptKit: scenariusz słowami filmowymi → projekt |
| `js/labs/film-studio/film-studio.js` | laboratorium: oś czasu, okna, pętla, nagranie, `FilmStudioApi` |
| `js/labs/film-camera/set.js` | plan zdjęciowy (wspólny z kamerą filmową) |

## Czas filmu i czas akcji

Czas filmu idzie po ujęciach. Każde ujęcie ma czas akcji (świata): domyślnie ciągły — zaczyna się tam, gdzie
skończyło poprzednie (ta sama jazda z innej kamery) — albo ustawiony ręcznie (np. ta sama chwila jeszcze raz).

## Przejścia

- **Cięcie** — następne ujęcie od razu.
- **Przenikanie** (na początku ujęcia) — przez czas przenikania poprzednie ujęcie gra dalej (akcja w nim idzie
  dalej za jego koniec) i miesza się z bieżącym (gładko, smoothstep). Film nie wydłuża się.
- **Z czerni** (na początku) i **do czerni** (na końcu) — obraz z czerni albo w czerń; dźwięk w nagraniu cichnie razem
  z obrazem.

## Korekcja barwna

W świetle liniowym, przed tonemappingiem potoku kamery: ekspozycja w działkach (×2^EV), temperatura i odcień bieli
(mnożniki kanałów), nasycenie (wokół jasności Rec. 709), kontrast wokół 18 % szarości w skali logarytmicznej.
Przy przenikaniu każde ujęcie ma swoją korekcję.

## Napisy

Rysowane na płótnie 2D w kadrze filmu i nakładane na gotowy obraz (tonemapping ich nie zmienia), także w nagraniu:
tytuł (środek, duży), napis dialogowy (na dole, z obrysem), podpis miejsca (lewy dolny róg), napisy końcowe (środek,
małe). Wejście i zejście 0,35 s. Nowa linia w tekście — kolejny wiersz.

## Animacja

- **Klatki kluczowe ujęcia** (`shot.anim`, czas od początku ujęcia): ogniskowa, ostrość, przysłona, parametry
  urządzenia, korekcja barwna. W oknie Ujęcie ◇ przy suwaku dodaje klucz w chwili głowicy (◆ — jest, kliknięcie
  usuwa); gdy parametr ma klucze, przesunięcie suwaka zmienia klucz w tej chwili. Podklatki liczą klucze w swojej
  chwili, więc np. ruch kranu z kluczy rozmywa się poprawnie.
- **Krzywe** (AnimKit `js/render/film/anim.js`): łagodnie — każdy klucz to przystanek; płynnie — przez klucze bez
  zatrzymań (Hermite z nachyleniami Catmulla–Roma); liniowo; skokowo.
- **Akcja** (okno Akcja, czas świata): trasa auta — prosto drogą w kółko, zawracanie albo własne punkty `world.points`;
  prędkość z kluczy `world.speedKeys` (km/h, ujemna — cofanie) — droga to całka prędkości (Simpson co 1/120 s),
  kierunek ze stycznej trasy, skręt kół z krzywizny (Ackermann w RoadKit), światła stopu przy hamowaniu; siła trąby
  z kluczy `world.tornadoKeys`; miejsce trąby: `world.tornadoX` (od osi drogi, m — ujemne po prawej przy jeździe w +z),
  `world.tornadoZ` (wzdłuż drogi) albo klucze `world.tornadoXKeys`, `tornadoZKeys` (okno Akcja: „Trąba od drogi”,
  „Trąba wzdłuż drogi”) — trąba idzie przez pola, dźwięk wiru za nią.
- **Ścieżka kamery**: urządzenie „Po ścieżce” (`shot.path` — punkty [x, y, z], w świecie albo względem auta), postęp
  bez kluczy od 0 do 1 przez całe ujęcie (PathKit `js/render/film/path.js`).

## Obsada i dialog

- **Ludzie** (`js/labs/film-camera/cast.js`): Człowiek II z GameLaboratory (LifeKit) — kierowca i pasażer w fotelach
  Poloneza. Kierowca: ręce na kierownicy (IK dwóch kości, chwyt w „za dziesięć druga”), kierownica obraca się z kołami
  (17,7 : 1), ręce trzymają ją do ±70°. Pasażer: ręce na udach. Bark ok. 0,5 m od obręczy — łokcie zgięte.
- **Wsiadanie** (`world.enter` — chwila akcji, 3,2 s): drzwi, tyłem do fotela, schylenie, obrót i nogi do środka,
  drzwi, ręce na kierownicę. Auto powinno wtedy stać.
- **Kwestie** (`lines`, czas akcji — każda kamera filmująca tę chwilę widzi tę samą kwestię): mówione po polsku przez
  SpeechKit (`js/audio/speech/`, laboratorium mowy) głosem aktora (wysokość, krtań z okna Obsada); te same głoski prowadzą
  usta (LipsyncKit `js/render/film/lipsync.js`). Gotowe próbki trafiają do ścieżki dźwiękowej (SoundtrackKit).
  Nastrój kwestii — wyraz twarzy. Mrugnięcia co 2,5–5,5 s z ziarna. Napis (`sub`) — tam, gdzie kwestia pierwszy raz
  jest w kadrze. W nagraniu głos z miejsca głowy mówiącego.
- W ujęciu „Oczy kierowcy” głowa kierowcy jest ukryta.

## Narzędzia AI

- **Scenariusz** (okno Scenariusz, `FilmStudioApi.script(json)`, ScriptKit `js/render/film/script.js`): ujęcia słowami
  z planu zamieniane na projekt. Pola ujęcia: `shot` (ECU, CU, MCU, MS, MLS, WS, EWS), `on` (car, driver, passenger,
  tornado), `from` (tripod, dolly, crane, drone, handheld, tracking, hood, pov, path; bez — z planu i tematu), `side`
  (left, right, front, behind), `angle` (eye, low, high, bird), `move` (static, push-in, pull-out, zoom-in, zoom-out,
  orbit), `lens` (mm albo wide, normal, tele; bez — samokadrowanie), `stop`, `focus` („3>12” — przeciąganie), `grade`
  (warm, cold, bleach, night, dramatic albo obiekt), `in` / `out` (cut, dissolve, fade), `dur`, `at` (czas akcji),
  `say` ([{ who, text, mood, at }]), `title`, `caption`, `credits`. Świat: `world` (`weather`, `tornado`, `route`,
  `start`, `speed` — liczba albo pary [czas akcji, km/h], `tornadoAt` — [x, z] albo trójki [czas akcji, x, z],
  `points` — własna trasa [[x, z], …], `enter`, `cast`). Scen kilka: `scenes[].heading` — podpis
  miejsca na pierwszym ujęciu.
- **Samokadrowanie** (`autoframe(k, plan, temat)`): odległość kamery od tematu w połowie ujęcia, plan → wysokość kadru
  w świecie (np. MS kierowcy 0,9 m, MS auta 2,3 m), ogniskowa = wysokość kadru na sensorze × odległość / wysokość kadru.
- **Storyboard** (`storyboard()`): klatka ze środka ujęć (1 podklatka), plan wyliczony z ogniskowej i odległości,
  urządzenie, obiektyw, przejścia, kwestie; arkusz PNG.
- **Lekarz filmu** (`doctor()`): kilka chwil każdego ujęcia — kamera pod ziemią, w aucie (poza maską i oczami
  kierowcy), temat poza kadrem, ostrość ręczna obok tematu (poza głębią ostrości), ujęcia krótsze niż 1 s, przenikanie
  dłuższe niż poprzednie ujęcie, auto przeskakujące na trasie; między ujęciami z cięciem — reguła 30° (skok montażowy)
  i 180° (oś akcji); kwestie poza kadrem albo urwane cięciem; wsiadanie w jadące auto; napisy po końcu filmu.
- **Dziennik poleceń** (`journal()`): każde wywołanie zmieniające film — polecenie, argumenty, wynik albo błąd
  (sesja karty).

## Format projektu (JSON)

```json
{ "title": "…", "fps": 24, "aspect": "2.39", "sensor": "s35", "angle": 180,
  "world": { "speed": 60, "paint": 0, "lights": true, "tornado": 0.6, "weather": "overcast", "sunEl": 18, "sunAz": 230,
             "route": "road|uturn|custom", "points": [[-1.45, -60], [-1.45, 40]], "start": null,
             "speedKeys": { "ease": "smooth", "keys": [{ "t": 0, "v": 50 }, { "t": 7, "v": 15 }] }, "tornadoKeys": null,
             "actors": { "driver": { "on": true, "height": 1.78, "build": 0.4, "tone": 1, "hairColor": 1, "suit": 0, "seed": 3, "hz": 118, "size": 1 },
                         "passenger": { "on": false } }, "enter": null },
  "shots": [ { "name": "…", "dur": 4, "world": null, "rig": "tracking", "params": { "side": 8.5 },
               "lens": { "focal": 35, "stop": 2.8, "focus": "auto" },
               "grade": { "exposure": 0, "temperature": 0, "tint": 0, "contrast": 1, "saturation": 1 },
               "in": { "type": "cut|dissolve|fade", "dur": 1 }, "out": { "type": "cut|fade", "dur": 1 },
               "path": [[6, 2.5, -14], [9, 4, -4]], "anim": { "lens.focal": { "ease": "smooth", "keys": [{ "t": 0, "v": 28 }, { "t": 9, "v": 55 }] } } } ],
  "titles": [ { "text": "…", "at": 1, "dur": 3, "kind": "title|subtitle|caption|credits" } ],
  "lines": [ { "who": "driver|passenger", "at": 5.2, "text": "No to jedziemy.", "mood": "none|smile|surprised|afraid|angry|sad", "sub": true } ],
  "audio": { "voice": 1, "engine": 1, "wind": 1, "tornado": 1 } }
```

`rig` — ujęcie RigKit (`js/render/film/rigs.js`, bez „free”), `params` — jego parametry; brakujące i złe pola dostają
wartości domyślne.

## Dla AI: `FilmStudioApi`

- `project()` — kopia projektu; `load(p)` — wczytanie (po `normalizeProject`);
- `seek(T)` — czas filmu → `{ T, a, b, mix, fade }`; `play(on)`, `pause(on)` (pętla), `frame(add)` — jedna klatka;
- `select(k)`, `layout()` — ujęcia z czasem filmu (`start`, `end`) i świata (`world`);
- `key(k, path, t, v)` — klucz ujęcia k; `worldKey('speed' | 'tornado' | 'tornadoX' | 'tornadoZ', t, v)` — klucz akcji; `ease(k, path, rodzaj)`;
- `set({ samples, res, refine, guides, recW, recRate, recSamples, recAudio })`; `record()`, `stopRecording()`.

## Film „Łowcy burz”

Przykład `SAMPLES.film` (`SAMPLE_FILM` w `edit.js`, 1:21, 17 ujęć): trzy próby złączone w jedną akcję na własnej
trasie — pola i tytuł, wsiadanie i rozmowa, jazda, trąba idzie przez pola na drogę, zawracanie (zawrotka z próby
„Zawracanie”) i ucieczka, kran z napisami. Lekarz filmu: bez uwag. Nagranie (1280 × 536, H.264 + AAC, 14 MB):
`films/lowcy-burz.mp4` — https://michalstankiewicz4-cell.github.io/Tornado.io/films/lowcy-burz.mp4

## Dalej (plan studia)
 Muzyka w ścieżce dźwięku —
po skopiowaniu MusicKit z GameLaboratory.
