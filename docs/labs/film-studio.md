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
  z kluczy `world.tornadoKeys`.
- **Ścieżka kamery**: urządzenie „Po ścieżce” (`shot.path` — punkty [x, y, z], w świecie albo względem auta), postęp
  bez kluczy od 0 do 1 przez całe ujęcie (PathKit `js/render/film/path.js`).

## Obsada i dialog

- **Ludzie** (`js/labs/film-camera/cast.js`): Człowiek II z GameLaboratory (LifeKit) — kierowca i pasażer w fotelach
  Poloneza. Kierowca: ręce na kierownicy (IK dwóch kości, chwyt w „za dziesięć druga”), kierownica obraca się z kołami
  (17,7 : 1), ręce trzymają ją do ±70°. Pasażer: ręce na udach. Bark ok. 0,5 m od obręczy — łokcie zgięte.
- **Wsiadanie** (`world.enter` — chwila akcji, 3,2 s): drzwi, tyłem do fotela, schylenie, obrót i nogi do środka,
  drzwi, ręce na kierownicę. Auto powinno wtedy stać.
- **Kwestie** (`lines`, czas akcji — każda kamera filmująca tę chwilę widzi tę samą kwestię): plan wypowiedzi z VoiceKit
  (`planBabble`, ziarno z tekstu) prowadzi i głos z formantów, i usta (LipsyncKit `js/render/film/lipsync.js`).
  Nastrój kwestii — wyraz twarzy. Mrugnięcia co 2,5–5,5 s z ziarna. Napis (`sub`) — tam, gdzie kwestia pierwszy raz
  jest w kadrze. W nagraniu głos z miejsca głowy mówiącego.
- W ujęciu „Oczy kierowcy” głowa kierowcy jest ukryta.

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
- `key(k, path, t, v)` — klucz ujęcia k; `worldKey('speed' | 'tornado', t, v)` — klucz akcji; `ease(k, path, rodzaj)`;
- `set({ samples, res, refine, guides, recW, recRate, recSamples, recAudio })`; `record()`, `stopRecording()`.

## Dalej (plan studia)

Narzędzia AI — scenariusz w JSON
(ten sam format projektu), storyboard, lekarz filmu (punkt 6), film „Łowcy burz” (punkt 7). Muzyka w ścieżce dźwięku —
po skopiowaniu MusicKit z GameLaboratory.
