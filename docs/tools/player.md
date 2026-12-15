# Player filmów (`tools/player.html`)

Narzędzie do oglądania filmów ze studia filmowego (`docs/labs/film-studio.md`).

- **Nagrania MP4**: każde nagranie ze studia trafia samo do galerii (IndexedDB „tornado-films” w tej przeglądarce,
  `js/render/film/library.js`) z okładką (klatka z 40 % filmu), czasem, wymiarami i rozmiarem; Pobierz, Usuń
  (drugie kliknięcie potwierdza). Pliki z dysku: Otwórz plik… albo upuszczenie na stronę (MP4 nie zapisuje się).
- **Projekty na żywo**: przykłady, projekt ze studia (zapis przeglądarki) i wczytane pliki JSON (lista do 20) grane
  w 3D silnikiem filmu (`js/labs/film-studio/engine.js` — ten sam obraz co w studiu). Dźwięk liczony przed startem
  (kamera każdej klatki bez rysowania, SoundtrackKit offline), obraz idzie za zegarem dźwięku. Jakość: podklatki
  i rozdzielczość (okno Jakość). Pasy poza kadrem filmu.
- **Sterowanie jak w YouTube** (na obrazie, chowa się po 2,5 s bez ruchu myszy w czasie odtwarzania): pasek postępu
  (grubszy po najechaniu, kropka, dymek z czasem, przeciąganie), Graj / Pauza, głośność (ikona — wycisz, suwak rozwija się
  po najechaniu), czas, zębatka (tempo 0,25–2×, jakość projektów na żywo: podklatki, rozdzielczość), pełny ekran (cały
  widok — także płótno na żywo); kliknięcie w obraz — graj / pauza z błyskiem ikony, dwuklik — pełny ekran, duży
  przycisk na środku w pauzie i na końcu (od nowa). Klawisze: spacja, k — graj / pauza; ← → — 5 s; j, l — 10 s;
  , . — klatka (w pauzie); 0–9 — miejsce w filmie; ↑ ↓ — głośność; m — wycisz; f — pełny ekran; &lt; &gt; — tempo;
  Home, End. Głośność zapamiętana (`tornado.player.v1`).
- **Dla AI**: `PlayerApi.list()`, `play(nazwa przykładu | projekt)`, `film(id)`, `seek(t)`, `pause()`, `resume()`,
  `frame()`, `state()`.
