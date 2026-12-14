# Kamera filmowa (`labs/film-camera.html`)

Pierwszy krok studia filmowego (plan właściciela, 2026-12-14: film „Łowcy burz” na silniku). Kamera jak na planie:
obiektyw i migawka z prawdziwej optyki, klatka z podklatek, ujęcia z typowych urządzeń filmowych. Scena: wiejska
droga (StreetKit, przekrój „Droga wiejska”), drzewa (PlantKit), FSO Polonez 1500 (RoadKit z GameLaboratory, kopia)
jadący równo prawym pasem, trąba (`js/envs/sky/tornado.js`) na polach ok. 900 m od drogi, niebo SkyKit.

## Pliki

| Plik | Co robi |
|---|---|
| `js/render/film/lens.js` | LensKit: sensory (Super 35, pełna klatka, Super 16, Mikro 4/3, IMAX), proporcje kadru, kąt widzenia z ogniskowej, głębia ostrości, odległość hiperfokalna, krążek rozproszenia, czas otwarcia z kąta migawki |
| `js/render/film/shoot.js` | ShootKit: klatka z podklatek — rozmycie ruchu i głębia ostrości, wygładzanie krawędzi; doszlifowanie zatrzymanego obrazu |
| `js/render/film/record.js` | RecordKit: zapis do MP4 (WebCodecs + mp4-muxer), stały krok czasu |
| `js/render/film/sound.js` | SoundtrackKit: ścieżka dźwiękowa offline z dźwięków SfxKit w świecie |
| `js/render/film/rigs.js` | RigKit: ujęcia jako funkcje czasu — statyw, wózek, kran, dron, z ręki, z auta obok, na masce, oczy kierowcy |
| `js/labs/film-camera/film-camera.js` | laboratorium: scena, okna, pętla, `FilmCameraApi` |
| `js/models/road/` | Polonez i wspólne części RoadKit (kopie z GameLaboratory: `cars/polonez.js`, `chassis.js`, `geom.js`, `lights.js`, `materials.js`), do tego `js/models/shared/sound-events.js`, `js/render/dispose.js` |

## Obiektyw

- Kąt widzenia z ogniskowej (mm) i szerokości kadru na sensorze. Kadr 2,39 : 1 na Super 35 to pełna szerokość sensora
  (24,89 mm) i wycięta wysokość — jak w kinie. Widok laboratorium pokazuje kadr z pasami poza nim.
- Głębia ostrości ze wzorów soczewki cienkiej: hiperfokalna H = f²/(N·c) + f; granice s·(H − f)/(H + s − 2f)
  i s·(H − f)/(H − s). Krążek rozproszenia c — typowy dla sensora (Super 35: 0,025 mm).
- Ostrość: śledzenie auta (odległość do jego środka wzdłuż osi obiektywu) albo ręcznie. Kamery na aucie mają własny
  punkt: na masce — kierowca (albo droga, gdy kamera patrzy przed auto), oczy kierowcy — droga 25 m przed autem.

## Klatka z podklatek (ShootKit)

Każda podklatka bierze jedną chwilę z czasu otwarcia migawki i jeden punkt z otworu przysłony (średnica f/N):
kamera przesunięta w płaszczyźnie obiektywu, ostrosłup ścięty tak, że płaszczyzna ostrości trafia w te same piksele
(model soczewki cienkiej), do tego przesunięcie o ułamek piksela. Średnia podklatek to klatka. Punkty i chwile
z ciągów o małej rozbieżności (R2, złoty podział, Halton), więc kilka podklatek już się rozkłada równo, a każda
kolejna coś dokłada. Średnia bieżąca w half float (bez sumowania, wartości nie rosną). Zatrzymany obraz doszlifowuje
się do 256 podklatek.

Świat ustawia się w chwili każdej podklatki (`pose(t)`): auto na drodze, koła obrócone o przejechaną drogę,
zawieszenie, wiatr w drzewach, kamera z ujęcia. Trąba i chmury zmieniają się raz na klatkę (ruszają się wolno).
Mapa cienia — raz na klatkę (pierwsza podklatka).

Koszt: podklatek razy rysowanie sceny. Dlatego suwak rozdzielczości (25–100 %) i liczba podklatek w oknie Migawka.

## Ujęcia (RigKit)

Każde ujęcie to funkcja czasu bez pamięci i wygładzania — każda podklatka dostaje dokładną pozycję kamery w swojej
chwili (`pose(t, ctx, P) → { position, quaternion }`, parametry w `RIGS[id].params`). Nowe ujęcie dopisuje się tam.

| Ujęcie | Co robi |
|---|---|
| Wolna (orbita) | rozglądanie się wokół auta (przeciąganie, kółko) |
| Statyw | przy drodze; z panoramą za autem albo nieruchomy kadr |
| Wózek | szyny równoległe do drogi, jedzie za autem do końca toru |
| Kran | ramię podnosi się, gdy auto przejeżdża |
| Dron | za autem i nad nim, powoli okrąża |
| Z ręki | operator przy drodze, odwraca się za autem; drżenie z sumy sinusów (ta sama chwila — ten sam obraz) |
| Z auta obok | kamera na drugim aucie jadącym równo (tracking) |
| Na masce | przyssawka na masce: przez szybę na kierowcę albo przed auto |
| Po ścieżce | kamera po krzywej przez punkty (PathKit), w świecie albo względem auta; postęp 0…1 |
| Oczy kierowcy | z fotela kierowcy, spojrzenie w bok i w dół |

## Zapis do MP4 (RecordKit, SoundtrackKit)

- `js/render/film/record.js`: klatki z płótna WebGL do `VideoEncoder` (WebCodecs), plik MP4 składa mp4-muxer
  (`vendor/mp4-muxer/`). Czas klatek stały: klatka i ma czas i / fps, niezależnie od tego, jak długo się liczy. Obraz
  H.264 High (gra wszędzie); gdy przeglądarka go nie koduje — VP9, potem AV1 (też w MP4). Klatka kluczowa co 2 s.
- W czasie nagrywania renderer ma dokładnie wymiary pliku (szerokość z listy, wysokość z proporcji kadru, parzyste),
  bez pasów i bez nakładki; potem wraca do widoku.
- `js/render/film/sound.js`: ścieżka dźwiękowa w `OfflineAudioContext` — dźwięki ciągłe SfxKit (`loopInto`) w miejscach
  świata, słuchacz w kamerze z nagranych klatek; co 1/50 s kontekst staje i dostaje nowe parametry, głośność
  z odległości (prawo miksera) i stronę w stereo. Dźwięk liczy się po obrazie i trafia do pliku jako AAC albo Opus.
- WebCodecs działa tylko na stronie z bezpiecznym połączeniem (https, GitHub Pages) albo z `localhost`.

## Dla AI: `FilmCameraApi`

- `set({ rig, sensor, aspect, focal, stop, af, focus, fps, angle, samples, res, refine, guides, speed, paint, lights, tornado, weather, sunEl, sunAz })` — odrzucone pola w `rejected`;
- `rig(id, params)` — ujęcie i jego parametry (tylko znane, w zakresie); zły id — błąd z listą ujęć;
- `orbit(yaw, pitch, dist)` — kamera wolna; `seek(t)` — czas w sekundach; `play(on)`, `pause(on)` — pętla;
- `frame(add)` — jedna klatka bez pętli; `refine(n)` — doszlifowanie do n podklatek; `state()`, `dof()`;
- `record()` — nagranie z ustawień (`recFrom`, `recLen`, `recW`, `recRate`, `recSamples`, `recAudio` przez `set`) →
  `{ size, video, audio, frames, width, height, url, name }` albo `{ error }`; `stopRecording()`.

## Dalej (plan studia)

Oś czasu z ujęciami i montażem, klatki kluczowe, człowiek za kierownicą, narzędzia AI
(scenariusz w JSON) — kolejne punkty planu „Łowców burz”.
