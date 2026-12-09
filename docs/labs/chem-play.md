# Laboratorium chemiczne — tryb gry

`labs/chem-play.html` — to samo laboratorium co `labs/chemistry.html` (ta sama chemia, modele, pokazy), ale bez
bocznych okien i dolnego paska: sama scena z nakładką. Zwykłe laboratorium zostaje bez zmian.

## Sterowanie

- **Lewy przycisk — kliknięcie**: zaznacza dowolny obiekt (naczynie na stole, butelkę na półce, palnik, statyw,
  mieszadło, statyw na probówki, dygestorium). Właściwości pokazuje karta w prawym górnym rogu (zwijana).
- **Lewy przycisk — przytrzymanie albo przeciągnięcie**: przenosi obiekt. Na stole widać ducha — tam obiekt stanie:
  - zielony — można postawić (podpis celu: stół, trójnóg, mieszadło, statyw na probówki, łapa statywu, naczynie pod lejkiem);
  - czerwony — nie zmieści się (podpis: dlaczego);
  - niebieski — nad innym naczyniem: po puszczeniu okienko z ilością i przelanie.
- **Butelka z półki albo szafy** przeciągnięta nad naczynie — dolewa odczynnik (okienko z ilością: szybkie przyciski,
  pole liczby, kółko myszy). Słoik z metalem — przełożenie kawałka.
- **Pierścień czynności** wokół zaznaczonego naczynia: palnik, mieszanie bagietką, szkiełko zegarkowe, korek,
  termometr, wylanie do zlewu, odłożenie do szafki (rozdzielacz — wstrząśnięcie). Przy palniku: zapal / zgaś.
- **Prawy przycisk — kliknięcie**: menu (na naczyniu — wlej do innego naczynia, na pustym miejscu — sprzęt,
  odczynniki, pierwiastki, pokazy, palnik). **Prawy albo lewy przycisk na pustej pracowni — przeciąganie**: obrót
  kamery; kółko — przybliżenie.
- **Pasek ikon** u dołu: szuflady Sprzęt (nowe szkło — stawia się kliknięciem na stole), Odczynniki (do zaznaczonego
  naczynia), Pierwiastki, Tablica, Elektrochemia, Pokazy, Czas i widok; szybkie przyciski palnika i dygestorium.
- **Czas i widok**: upływ czasu, temperatura i ciśnienie pracowni, lampa UV (365 / 254 nm — latarka świeci w stronę
  kursora), termowizja, kamery, „Wyczyść stół” i „Wyczyść wszystko”.
- **Karta naczynia**: te same panele co w zwykłym laboratorium, w tym „Pipeta → mikroskop” (kropla z powierzchni,
  ze środka albo z dna). Karta palnika — z termostatem.
- **Mikroskop** na lewym końcu stołu: kliknięcie mikroskopu, szkiełka albo pipety otwiera okno okularu (obiektywy,
  ostrość, oświetlenie, olejek immersyjny, kropla z pipety, szkiełko nakrywkowe, stolik; przeciąganie obrazu przesuwa
  stolik).
- **WSAD** — przesuwa kamerę (podpowiedź w lewym dolnym rogu).
- **Esc** — przerywa przenoszenie, zamyka okienko, menu albo szufladę.

## Budowa

- Strona: `labs/chem-play.html` (`body.chemPlay`), wygląd `ui/pages/chem-play.css`.
- `js/labs/chemistry/chemistry.js` rozpoznaje tryb (`PLAY`), wyłącza swoje przeciąganie po scenie, zapisuje stan pod
  `tornado.chemistry.play.v1` i ładuje `js/labs/chemistry/play.js` z obiektem kontekstu (scena, naczynia, reguły
  stawiania, czynności).
- `play.js`: wybór obiektu, karta (te same panele co w zwykłym laboratorium), duch (kopie widocznych siatek), reguły
  stawiania jak w zwykłym przeciąganiu, przelewanie, pierścień, menu, szuflady.
- Wspólne z laboratorium klasycznym (ten sam `chemistry.js`): lampa UV i fluorescencja, warunki pracowni, zamarzanie,
  termostat, gradient temperatury, mikroskop (`scope.js`, okno w `ui/pages/chem-scope.css`), ekran ładowania,
  optymalizacje rysowania — opis w `docs/labs/chemistry.md`.
- Podgląd linku i wyszukiwarki: meta w `labs/chem-play.html` (opis po angielsku, canonical, hreflang, Open Graph,
  karta Twittera, JSON-LD), miniatura `assets/og/chem-play.jpg` (1200 × 630, zrzut ze sceny z lampą UV).
