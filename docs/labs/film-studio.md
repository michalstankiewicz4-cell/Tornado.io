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

## Format projektu (JSON)

```json
{ "title": "…", "fps": 24, "aspect": "2.39", "sensor": "s35", "angle": 180,
  "world": { "speed": 60, "paint": 0, "lights": true, "tornado": 0.6, "weather": "overcast", "sunEl": 18, "sunAz": 230 },
  "shots": [ { "name": "…", "dur": 4, "world": null, "rig": "tracking", "params": { "side": 8.5 },
               "lens": { "focal": 35, "stop": 2.8, "focus": "auto" },
               "grade": { "exposure": 0, "temperature": 0, "tint": 0, "contrast": 1, "saturation": 1 },
               "in": { "type": "cut|dissolve|fade", "dur": 1 }, "out": { "type": "cut|fade", "dur": 1 } } ],
  "titles": [ { "text": "…", "at": 1, "dur": 3, "kind": "title|subtitle|caption|credits" } ],
  "audio": { "engine": 1, "wind": 1, "tornado": 1 } }
```

`rig` — ujęcie RigKit (`js/render/film/rigs.js`, bez „free”), `params` — jego parametry; brakujące i złe pola dostają
wartości domyślne.

## Dla AI: `FilmStudioApi`

- `project()` — kopia projektu; `load(p)` — wczytanie (po `normalizeProject`);
- `seek(T)` — czas filmu → `{ T, a, b, mix, fade }`; `play(on)`, `pause(on)` (pętla), `frame(add)` — jedna klatka;
- `select(k)`, `layout()` — ujęcia z czasem filmu (`start`, `end`) i świata (`world`);
- `set({ samples, res, refine, guides, recW, recRate, recSamples, recAudio })`; `record()`, `stopRecording()`.

## Dalej (plan studia)

Klatki kluczowe i ścieżki ruchu (punkt 4), człowiek za kierownicą i mowa (punkt 5), narzędzia AI — scenariusz w JSON
(ten sam format projektu), storyboard, lekarz filmu (punkt 6), film „Łowcy burz” (punkt 7). Muzyka w ścieżce dźwięku —
po skopiowaniu MusicKit z GameLaboratory.
