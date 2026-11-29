# Laboratorium materiałów budowlanych

`labs/building.html` · skrypty `js/labs/building/` · modele BuildKit `js/models/building/` · schnięcie
`js/behaviors/building/curing.js`. Kategoria Zniszczenia (materiały, z których budynki potem pękają).

## Budowanie — cegła po cegle

- Płyta fundamentowa 8 × 8 m (beton, wierzch na y = 0, wystaje 15 cm nad trawę).
- **Cegły** (format NF 250 × 120 × 65 mm; formaty: cała, ¾, ½, ¼): pełna ceramiczna, dziurawka (18 otworów okrągłych —
  prawdziwe otwory przelotowe), kratówka (siatka otworów kwadratowych), klinkierowa, silikatowa, rozbiórkowa. Dane:
  gęstość, masa, wytrzymałość na ściskanie, λ, nasiąkliwość. Wygląd z MatKit (ceramika porowata), 3–5 odcieni na rodzaj.
- **Przyciąganie** (`place.js`): siatka murarska 65 mm w planie (cegła zajmuje 4 × 2 pola: 250 + 10 = 4 × 65,
  120 + 10 = 2 × 65), warstwy co 75 mm (65 + spoina 10). Kursor na wierzchu cegły — warstwa wyżej, na boku — ta sama
  warstwa obok (cegła przylega przez spoinę), na płycie — warstwa 0. Cegła musi mieć podparcie choć na jednym polu.
  R — obrót o 90° (główka / wozówka), zielony duch — można, czerwony — nie (powód na pasku).
- **Zaprawa** cementowo-wapienna M5: spoina wsporna 10 mm pod każdą cegłą (do połowy spoiny w stronę sąsiada, cofnięta
  3 mm od lica tam, gdzie lico jest odkryte) i spoiny czołowe między sąsiadami w warstwie (cofnięte 3 mm) — jedna bryła
  przeliczana po każdej zmianie; objętość → sucha mieszanka (1,9 kg/l) i worki 25 kg.
- **Deski**: sosna, świerk, modrzew, dąb; grubość 19–50 mm, szerokość 100–200 mm, długość 1–4 m; siatka 10 mm, leżą
  na tym, w co celuje kursor (płyta, cegła, deska); F — na sztorc. Słoje z MatKit (kafelek 2 m, bez łączeń czołowych —
  pole `butt: 0` dodane do MatKit), każda deska z innego miejsca drewna.
- **Posadzki** na płycie: gres 60 × 60 (fuga 3 mm), terakota 30 × 30 (fuga 5 mm), deska podłogowa dębowa, panel
  laminowany, klepka parkietowa (bez fugi, rzędy przesunięte o ⅓ długości); fuga — podsypka w kolorze fugi pod płytką.
- Prawy klik / Del — usuń, Esc — przerwij układanie. Elementy zapisują się w przeglądarce; „Przykładowa ściana” — mur
  z cegły pełnej w wiązaniu wozówkowym (połówki na końcach co drugiej warstwy).

## Wykończenie — tynk gipsowy i farba narzędziami

- Lico muru = płaszczyzna pionowa cegieł, których ściana na niej leży; podkład — prostokąty cegieł z połową spoiny.
  Pole 5 mm: grubość tynku, relief śladów pacy, wilgoć, wiek, krycie i barwa farby, wilgoć farby (`finish.js`). Bryła —
  siatka co 1 cm przesunięta o grubość (krawędzie tynku są prawdziwe), mapy barwy (przezroczyste tam, gdzie nic nie ma),
  szorstkości (mokre błyszczy) i normalnych (relief).
- **Paca — nakładanie**: tynk do zadanej grubości (3–20 mm), ślady pacy w poprzek ruchu; zużycie 0,85 kg/m²/mm.
- **Paca — wygładzanie**: tylko w czasie obróbki gipsu (ok. 40 min) — wyrównuje grubość, zaciera ślady; potem komunikat.
- **Papier ścierny P120**: tylko na suchym tynku — zdziera relief (na mokrym się zatyka).
- **Wałek z farbą** (emulsja akrylowa, kolor do wyboru): jedno przejście ≈ jedna warstwa (krycie ok. 55 %), 0,1 l/m²
  na warstwę; nie na mokry tynk (wilgoć > 0,1).
- **Schnięcie** (`curing.js`): gips wiąże do ok. 90 min, schnie ok. 19 h na każdy mm grubości; farba sucha w dotyku po
  1 h. Upływ czasu na pasku: × 1 … × 86 400 (1 s = 1 doba). Kolor tynku: świeży szarawy i błyszczący → związany → suchy
  biały i matowy; mokra farba ciemniejsza i błyszcząca.
- Zestawienie (okno Opis): cegły w sztukach (w przeliczeniu na całe), masa, zaprawa (l, kg, worki), deski (m³, kg),
  posadzki (m², kg), tynk (m², kg, mokre m²), farba (m² kryte, l).

## Wzory wiązania (podpowiedź)

Katalog Cegły → Wzór wiązania: wozówkowe (½ cegły, przesunięcie o ½), pospolite (warstwy główkowe i wozówkowe na
przemian, w wozówkowej docinka ¾), kowadłowe (główka i dwie wozówki), polskie (główka i wozówka na przemian) — mur
grubości 1 cegły. „Wskaż początek ściany” i klik na płycie albo na wierzchu cegły ustawia początek; długość, warstwy
i kierunek (oś x / z) w katalogu. Złote obrysy — bieżąca warstwa, blade — następna, czerwone — gniazdo zajęte inną
cegłą. Klik w obrys stawia cegłę dokładnie w gnieździe z formatem i obrotem z wzoru (`js/labs/building/bonds.js`).

## API

`BuildingApi`: `mode('build' | 'finish')`, `select({ cat, type, fmt, species, bt, bw, bL, floor })`, `rot(n)`, `edge(v)`,
`at(x, y, z, nx, ny, nz)` (trafienie jak kursorem), `place(x, y, z, nx, ny, nz)`, `brick(i, j, k, { type, fmt, rot })`,
`example()`, `clear()`, `tool(nazwa, { thick, color })`, `stroke(punkty, nx, ny, nz, dt)`, `wait(sekundy)`,
`sample(x, y, z)`, `state()`, `list()`, `bond(nazwa, { wallN, wallK, wallDir, anchor: [i, j, k] })`, `hint()`, `fillHint()`, `view(target, dist, yaw, pitch)`.

## Do zrobienia (propozycje)

- Zapis tynku i farby; grunt pod farbę; narożniki we wzorach wiązania.
