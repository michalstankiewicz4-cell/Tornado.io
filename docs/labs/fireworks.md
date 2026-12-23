# Fajerwerki

`labs/fireworks.html` — nocny pokaz z barki, na tej samej mapie co duże rakiety. Właściciel, 2026-12-23: „jak są rakiety to i mogą być
fajerwerki z pięknymi efektami graficznymi w nocy, na początek wybieramy jeden z gotowych fajerwerków”, potem „światło i cienie powinny być
<3” i „kreator budowy i składu fajerwerka ze snapowaniem, ale i żeby można było lekko przesuwać i dowolnie”. Wyrzutnie do kreatora —
następny etap (`TODO.md`).

| Plik | Co robi |
|---|---|
| `js/behaviors/fireworks/catalog.js` | wzory jako dane (`FW`), barwy (`COL`), kaliber → wysokość i średnica |
| `js/behaviors/fireworks/show.js` | przebieg: wystrzał, lot, rozprysk, iskry, trzaski (`createShow`); bez Three.js |
| `js/render/fireworks/stars.js` | gwiazdki, smugi, iskry — tor liczy karta z danych początkowych |
| `js/render/fireworks/post.js` | poświata i krzywa jasności |
| `js/models/fireworks/barge.js`, `beach.js` | barka z wyrzutniami, plaża z łodzią, koszami, ostrogami i trawą |
| `js/behaviors/fireworks/design.js` | kreator: projekt jako dane, magnes, zamiana na wzór dla `show.js` |
| `js/labs/fireworks/creator.js` | kreator: pracownia z kulą, mysz, klawisze, okno |
| `js/labs/fireworks/fireworks.js` | strona: światło, woda, kamery, dźwięk, okna |

## Obsługa

- Okno **Wybierz fajerwerk**: 15 wzorów z rysunkiem (rysowanym z tych samych danych), dwie barwy, kaliber. **Odpal** albo Spacja; kolejne można
  odpalać, zanim zgaśnie poprzedni. **Powtarzaj** odpala od nowa.
- **Kamera:** z plaży, z drona (dookoła), z barki. Tempo ¼× i 1×.
- Okno **Noc**: miejsce, wiatr, słońce pod horyzontem, chmury, dym.
- Dla AI: `FireworksApi` — `list`, `set`, `choose`, `launch`, `advance`, `frame`, `pause`, `clear`, `view`, `ready`, `state`.

## Kreator

Przezroczysta kula to układ gwiazdek w chwili rozprysku: miejsce w kuli wyznacza kierunek i prędkość, więc kształt z kuli powiększa się na
niebie. Przód kuli jest zawsze zwrócony do widza na plaży. Kreator jest umowny: nie pokazuje prawdziwej budowy ładunku ani składów mieszanin.

- **Elementy:** gwiazdka, pierścień, kula, serce, garść (przytrzymaj i ruszaj myszą, żeby wsypywać). Razem do 600 gwiazdek.
- **Skład:** dwie barwy (pierwiastek, który tak świeci) i efekt: zwykła, ze smugą iskier, migocąca, opadająca, mrugająca, trzaskająca, pękająca.
- **Płaszczyzna pracy:** przód, z góry, bok, z odsunięciem (suwak albo Shift i kółko). Nowe elementy kładą się na niej.
- **Magnes lekki** przyciąga tylko z bliska (0,036 promienia; do środka innego elementu 0,06): do węzłów siatki (5 kręgów, co 15°), do innych
  elementów i do ich linii. **Mocny** zawsze ląduje na węźle. **Wyłączony** albo klawisz Alt — ruch zupełnie swobodny.
- **Drobny ruch:** strzałki o 0,01 (z Shift 0,05), Page Up / Page Down w głąb, suwaki co 0,005.
- Ctrl+Z cofa, Ctrl+Y ponawia, Ctrl+D powiela, Delete usuwa. Przeciąganie obok gwiazdek obraca kulę, kółko przybliża.
- **Odpal projekt** przenosi na plażę. Projekt zostaje na liście fajerwerków; **Zapisz** odkłada go w tej przeglądarce (do 30).
- Przy wielu gwiazdkach iskier na każdą jest mniej (razem do ok. 30 tys.).

## Co liczy

- **Gwiazdka** leci z oporem proporcjonalnym do prędkości, ciążeniem i wiatrem:
  `x(t) = x0 + (v0 − u)(1 − e^(−kt))/k + ut`, `u = wiatr + g/k`. Dlatego kula najpierw rośnie szybko, potem staje i opada.
- **Wystrzał:** prędkość dobrana tak, żeby szczyt toru wypadł na wysokości dla danego kalibru; ładunek pęka tuż przed szczytem.
- **Iskry** rodzą się na torze gwiazdki i dalej lecą same; stygną od żółci do ciemnej czerwieni.
- **Światło:** rozprysk to lampa kierunkowa z cieniem — błysk, potem świecenie, zmiana barwy i gaśnięcie razem z gwiazdkami, natężenie maleje
  z kwadratem odległości. Dwie takie lampy pracują na zmianę. Wystrzał i fontanna to lampa punktowa z cieniem we wszystkie strony.
- **Woda:** promień odbija się od wielu nachyleń fali naraz (Fresnel w przybliżeniu Schlicka) i trafia w obraz sceny widziany spod wody; stąd
  długie smugi zamiast lustra.
- **Dźwięk** dociera po czasie odległość / 340 m/s; z daleka zostają niskie tony.

## Liczby ze źródeł

- Wysokość ok. 120 stóp na cal kalibru, średnica ok. 90 stóp na cal kuli [1]; prosta reguła podaje 100 stóp na cal [2, 3]. Tu przyjęte 92%
  wartości z [1], czyli ok. 110 stóp na cal: kula 100 mm pęka na 132 m i ma 108 m średnicy.
- Czas lotu 3–6 s [1]; tutaj 3,8 s (65 mm) – 6,7 s (200 mm).
- Barwy: stront — czerwony, wapń — pomarańczowy, sód — żółty, bar — zielony, miedź — niebieski, magnez i tytan — biały i srebrny, żelazo
  i węgiel drzewny — złoty. To kolory świecenia dobrane na oko do ekranu, bez składów mieszanin.

## Założenia

- Prawdziwy opór rośnie z kwadratem prędkości; tu jest liniowy, bo wtedy tor ma jawny wzór. Prędkość wystrzału wychodzi przez to mniejsza
  (54–86 m/s) niż podawane ok. 110 m/s [1].
- Liczba gwiazdek, czasy świecenia, opory i jasność są dobrane. Zmiana wiatru w trakcie przesuwa też gwiazdki, które już lecą.
- Rozprysk oświetla scenę z jednego punktu, nie z całej kuli. Jasność nieba jest zwiększona sześć razy — tak jak oko przyzwyczajone do
  ciemności — a z drona i barki rozpryski świecą 2,6 raza mocniej niż na plaży.
- Barka stoi 288 m od brzegu; morze przy wyrzutni jest dorysowane, dalej mapa przechodzi w prawdziwe wybrzeże. Serce zawsze jest zwrócone
  do widza na plaży; prawdziwe obraca się przypadkowo.

## Sprawdzenie (2026-12-23)

- Wszystkie 15 wzorów przeliczone w node: bez wartości nieskończonych, czasy lotu zgodne z podanymi wyżej.
- Kreator sprawdzony prawdziwą myszą i klawiszami: magnes, Alt, przeciąganie, strzałki, cofanie, garść, zapis i odczyt po odświeżeniu.
- Doktor `fireworks/`: 2 modele, 0 błędów, 0 ostrzeżeń.

## Źródła

1. https://www.fireengineering.com/firefighting/fireworks-and-their-hazards/
2. https://ebsco.com/research-starters/chemistry/firework-mathematics
3. https://ffden-2.phys.uaf.edu/212_fall2003.web.dir/Craig_McMullen/Page3.htm
4. Opór w modelu rozprysku (z kwadratem prędkości): https://pmc.ncbi.nlm.nih.gov/articles/PMC4786048
