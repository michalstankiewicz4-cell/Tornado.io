# Player filmów (`tools/player.html`)

Narzędzie do oglądania filmów ze studia filmowego (`docs/labs/film-studio.md`).

- **Nagrania MP4**: każde nagranie ze studia trafia samo do galerii (IndexedDB „tornado-films” w tej przeglądarce,
  `js/render/film/library.js`) z okładką (klatka z 40 % filmu), czasem, wymiarami i rozmiarem; Pobierz, Usuń
  (drugie kliknięcie potwierdza). Pliki z dysku: Otwórz plik… albo upuszczenie na stronę (MP4 nie zapisuje się).
- **Projekty na żywo**: przykłady, projekt ze studia (zapis przeglądarki) i wczytane pliki JSON (lista do 20) grane
  w 3D silnikiem filmu (`js/labs/film-studio/engine.js` — ten sam obraz co w studiu). Dźwięk liczony przed startem
  (kamera każdej klatki bez rysowania, SoundtrackKit offline), obraz idzie za zegarem dźwięku. Jakość: podklatki
  i rozdzielczość (okno Jakość). Pasy poza kadrem filmu.
- **Sterowanie**: Graj / Pauza (Spacja), ⏮ (Home), przewijanie, ← → — klatka, tempo 0,25–2×, głośność, pełny ekran (F).
- **Dla AI**: `PlayerApi.list()`, `play(nazwa przykładu | projekt)`, `film(id)`, `seek(t)`, `pause()`, `resume()`,
  `frame()`, `state()`.
