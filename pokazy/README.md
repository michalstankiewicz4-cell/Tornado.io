# Pokazy

Piętnaście osobnych scen w przeglądarce, które powstały jako artefakty Claude'a w grudniu 2026.

**Osobne projekty w osobnym folderze** (właściciel, 2026-12-24), tak jak [`kraina-wulkanu/`](../kraina-wulkanu/README.md): nic tu nie korzysta
z plików poligonu i poligon nie korzysta z niczego stąd. Pokazy mają własny wygląd i własne three.js (r180 w `lib/three-0.180/`, „Skraj lasu” r187 w `lib/three-0.187/`; poligon ma r186).
Glob i widok „UI” na stronie startowej tylko do nich prowadzą (wpisy w `js/globe/places.js` i `ui/data/catalog.js`).

| Folder | Co to jest | Technika |
|---|---|---|
| [`pszczola/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/pszczola/) | Lot pszczoły: film i własne sterowanie | three.js |
| [`miod-i-sruby/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/miod-i-sruby/) | „Miód i Śruby”: film o dwójce prowadzącej kanał na YT | three.js, dźwięk z pliku |
| [`czlowiek/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/czlowiek/) | Człowiek: szkielet, ruch, tkanina, film i animacje | three.js |
| [`twarz/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/twarz/) | Twarz i mimika | three.js |
| [`pelikan/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/pelikan/) | Pelikan różowy z zachowaniami | three.js |
| [`golab/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/golab/) | Gołąb miejski ze stadkiem | three.js |
| [`dab/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/dab/) | Dąb od żołędzia, z tempem czasu i porami roku | three.js |
| [`mikroskop/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/mikroskop/) | Podział komórek i powstawanie tkanek | samo WebGL 2 |
| [`krew/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/krew/) | Przepływ krwi w powiększeniu: krwinki czerwone, białe i trombocyty, w rytmie serca; po polsku i angielsku | samo WebGL 2 |
| [`ziemia/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/ziemia/) | Ziemia w skali 1:1 | samo WebGL 2 |
| [`skraj-lasu/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/skraj-lasu/) | Spacer z kamerą nasobną: las, łąka, domek, terenówka, skaczący slajm, twarze w korze | three.js, WebGPU |
| [`pikselowy-spacer/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/pikselowy-spacer/) | Pikselowy bohater na łące: chód, zamach mieczem, kamera za bohaterem, widok postaci głębia / izo, generator arkusza PNG z testem animacji, podpisami i zapisem wybranych klatek | samo WebGL 2 |
| [`swiat-z-funkcji/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/swiat-z-funkcji/) | „Świat z funkcji, kątów i powierzchni”: jaszczurka i drzewo z samych wzorów, krok po kroku, z suwakami, i przemiana drzewa w jaszczurkę; po polsku i angielsku | samo WebGL 2 |
| [`siedem-sposobow/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/siedem-sposobow/) | „Siedem sposobów na kształt”: bryły bez ręcznego modelowania — z sił, z rosnącego brzegu, z reakcji i dyfuzji, z reguł, z hodowli, z rysunku i ze zdjęć; po polsku i angielsku | samo WebGL 2 |
| [`kreska/`](https://michalstankiewicz4-cell.github.io/Tornado.io/pokazy/kreska/) | „Kreska”: ludzik z jednej linii wyrastającej z podłoża; film w pętli i zabawa z rysowaniem drogi; po polsku i angielsku | Canvas 2D |

## Układ folderu

- `index.html` — strona, `css/styl.css` — wygląd, `src/*.js` — kod w modułach ES (zaczyna plik wskazany na końcu `index.html`).
- `skraj-lasu/` jest w układzie, w jakim przyszedł: style w `index.html`, kod w `js/`. Zmienione tylko: three.js z `lib/` zamiast z sieci i nazwa zapisu.
- `pikselowy-spacer/` to jeden plik `index.html`, taki sam jak artefakt „Pikselowy spacer” (inna jest tylko nazwa zapisu); działa także otwarty wprost z dysku. Bohater jest
  bryłą SDF liczoną w shaderze i pikselizowaną, więc arkusz PNG powstaje dla dowolnego kierunku. W przeglądarce zapisuje tylko
  nazwę postaci i styl kierunków (`tornado.pokazy.pikselowy-spacer.podpisy`).
- `swiat-z-funkcji/` to jeden plik `index.html`, (powstał jako artefakt „A World of Functions, Angles and Surfaces”, usunięty 2026-12-28 — to jest jedyna wersja), i `thumb.jpg`,
  miniatura do linków. Działa także wprost z dysku. Jaszczurkę liczy procesor co klatkę (krzywa kręgosłupa i rurki), drzewo raz po zmianie suwaka;
  łuski, barwy, kora i liście to wzory w shaderach. Reguła barw łusek uproszczona według Manukyan i in., Nature 544 (2017).
  Przemiana (`mor`, `morphRows`): rdzeniem jest kręgosłup jaszczurki z tych samych wzorów, prostowany do pnia; cztery gałęzie z najbliższych kierunków to nogi,
  ich ostatnie gałązki to palce, a kora trzyma współrzędne drzewa, więc rozciąga się razem z kształtem.
  W przeglądarce zapisuje tylko wybrany język (`tornado.pokazy.swiat-z-funkcji.jezyk`).
- `siedem-sposobow/` to jeden plik `index.html`, składany z `src/` poleceniem `python3 buduj.py` (zmieniać `src/`, nie `index.html`). Działa także wprost
  z dysku. Każdy sposób to osobny plik (klocek), a wspólne są `silnik.js` (obraz, siatki, wątki) i `glowny.js` (panel): `sily.js` — optymalizacja
  topologii SIMP z metodą elementów skończonych; `wzrost.js` — siatka, która dzieli komórki przy brzegu i nie przechodzi przez siebie;
  `turing.js` — reakcja i dyfuzja Graya–Scotta na powierzchni; `uklad.js` — układanie klocków z regułami sąsiedztwa (wave function collapse);
  `hodowla.js` — istoty z 18 genów; `rysunek.js` — wysokość z równania Poissona; `zdjecia.js` — bryła z sylwetek (visual hull).
  Liczby w `sily.js` są umowne (E = 1), więc wynik „ile razy sztywniejszy” porównuje dwa kształty, a nie prawdziwy materiał. Rzeczywiste zdjęcia
  wgrane przez użytkownika zostają w przeglądarce. Język bierze z przeglądarki (polski albo angielski), przełącznik PL / EN jest w rogu obrazu; tłumaczenia
  są w `jezyk.js`, a zapisuje tylko wybrany język (`tornado.pokazy.siedem-sposobow.jezyk`). Gdy przeglądarka blokuje wątki z pamięci, liczy na stronie, wolniej.
- `kreska/` to jeden plik `index.html`. Działa także wprost z dysku. Podłoże, postać i kwiat to jedno pole odległości (`kaps`, `wielo`), a `linia()` wyciąga z niego
  brzeg i łączy oczka (np. między nogami) w jeden ciąg od lewej do prawej krawędzi ekranu. Pozy to liczby w `POZY`, ruch robią sprężyny; film to generator `film()`,
  więc nową scenę dopisuje się jak scenariusz. Postać jest nasza, pomysł na linię z podłoża znany z „La Linea” Osvalda Cavandolego.
  Przy każdym otwarciu pokazuje okienko o pierwowzorze i prawach autorskich (`INFO`, bez linków — tak chciał właściciel).
  Po zmianie sprawdzić, czy linia w każdej klatce sięga od brzegu do brzegu. Zapisuje tylko język (`tornado.pokazy.kreska.jezyk`).
  Prawa do „La Linea” ma kto inny.
- `krew/`: przepływ krwi w żyłce o średnicy 40 µm, w prawdziwej skali (1 jednostka = 1 µm, odcinek 240 µm zapętlony). `ruch.js` liczy ruch bez obrazu, w wątku
  `watek.js`: każda krwinka czerwona to 7 kul niesionych przez prąd, z odpychaniem i powrotem do kształtu dysku (wymiary Evansa i Funga: 7,82 µm, 94 µm³);
  profil prędkości, 1500 µm/s w osi. Czerwone odsuwają się od ściany i wypychają trombocyty na brzeg — to wynik zderzeń, a nie ustawienie. `obraz.js` rysuje:
  krwinka to jedna siatka wyginana wielomianem z `ruch.js`, światło gaśnie według gęstości krwi. `app.js` — kamery, podpisy, rytm.
  1000 krwinek czerwonych i 50 trombocytów to prawdziwa proporcja (20 : 1); neutrofil toczy się po ścianie 36 µm/s. Uproszczenia, świadome:
  krwinek białych jest więcej niż średnio we krwi (tam ok. 1 na 700 czerwonych), bo w żyłkach zbierają się przy ścianie; jądra są lekko podbarwione;
  serce bije w zwykłym tempie (70 na minutę), choć ruch komórek jest zwolniony, a w prawdziwej żyłce puls jest już prawie wygładzony; przed kamerą
  krwinki robią wolne miejsce (`kam`), a „Przekrój” chowa te przed płaszczyzną cięcia. Język z przeglądarki (polski albo angielski), przełącznik PL / EN
  na dole; teksty w `jezyk.js`. Zapisuje `tornado.pokazy.krew.jezyk` i `.jakosc`.
- `dane/` — tekstury, siatki, dźwięk. `narzedzia/` — skrypty, którymi te dane powstały; ścieżki w nich wskazują pliki źródłowe,
  których w repozytorium nie ma, więc to zapis metody, nie gotowe polecenie.
- Bez budowania: strona działa wprost z plików, ale przez serwer (np. `python3 -m http.server` w katalogu repozytorium), nie z dysku.
- Zapis w przeglądarce: tylko `tornado.pokazy.<nazwa>.jakosc` (wybrana jakość), w „Pikselowym spacerze” `.podpisy`, a w „Świecie z funkcji” i „Siedmiu sposobach” i „Kresce” `.jezyk`, w „Krwi” oba.
- Funkcje `set…` na końcu części plików (np. `setHistOK`): zmienną modułu może zmienić tylko jej plik, a inne robią to przez taką funkcję.
- W filmie „Miód i Śruby” monitor w studiu pokazuje prawdziwy kod filmu — strona pobiera w tym celu własne pliki `src/`.

## Pochodzenie danych

- `czlowiek/`, `twarz/`: siatka bazowa MakeHuman (CC0), osoba wymyślona; ruch w `czlowiek/` z bazy CMU Motion Capture
  (kopia [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap)).
- `miod-i-sruby/`: głosy z syntezatora Piper (modele „gosia” i „darkman”, zbiory CC0).
- `ziemia/`: [`ziemia/dane/LICENCJE.md`](ziemia/dane/LICENCJE.md).
- Reszta (pszczoła, pelikan, gołąb, dąb, komórki, krew, las, pikselowy bohater, świat z funkcji, siedem sposobów na kształt, Kreska) jest liczona kodem.
