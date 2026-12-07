# Laboratorium Pascaline (`labs/pascaline.html`)

Uproszczona maszyna Pascala z trzema kolumnami (0–999): dodawanie, odejmowanie przez dopełnienie do 9, zerowanie.
Ruch wynika wyłącznie ze styku brył sztywnych — nic nie jest liczone „na skróty”: cyfra w okienku to kąt bębna,
który obrócił się, bo coś go popchnęło.

## Pliki

- `js/models/mech/pascaline/pascaline.js` — dane modelu bez Three.js: bryły z kapsułami (odcinek + promień) do styku,
  sworznie, sprężyny skrętne, pary styku; stałe geometrii (`DIM`, `CARRY`, `DETENT`, `STOP_A`).
- `js/models/mech/pascaline/pascaline-mesh.js` — wygląd: skrzynka z orzecha, mosiężna płyta z tarczami cyfr, koła
  szprychowe, bębny z dwoma rzędami cyfr (canvas), okienka, pasek odejmowania, zapadki, dźwignie, rysik; podgląd kapsuł.
- `js/behaviors/mech/rigid.js` — silnik brył (ten sam co Strandbeest), rozszerzony o styk kapsuła–kapsuła z tarciem,
  sprężyny skrętne w sworzniach (`addSpring`) i miękki uchwyt punktu (`addTarget` — ręka).
- `js/behaviors/mech/pascaline.js` — maszyna w świecie brył: rysik w ręce, odczyt cyfr z kątów, ręka skryptowa.
- `js/labs/pascaline/pascaline.js` — strona: rysik myszą, pasek, zerowanie, odczyty, `PascalineApi`, `LabScene`.

## Mechanizm (osie pionowe; widok z góry: x w prawo, przód +z; dodawanie = zgodnie ze wskazówkami)

- **Kolumna** (jedna bryła na osi): koło szprychowe (10 szprych, obręcz, piasta — kapsuły), bęben z cyframi (górny rząd
  n, dolny 9 − n), wieniec 10 kołków, czop przeniesienia (jednostki i dziesiątki). Tarcie łożysk 8·10⁻⁴ N·m·s — koło
  nie wyprzedza rysika po przeskoku zapadki.
- **Ogranicznik** nad szprychami: rysik wsunięty w szczelinę cyfry n (tarcza na płycie: 108° + 36°·n) i prowadzony
  zgodnie ze wskazówkami zatrzymuje się po n działkach (ok. 2° za pozycją cyfry — zapadka dociąga).
- **Zapadka kolumny**: dźwignia ze sprężyną (0,004 N·m/rad), rolka Ø 12 mm (większa od połowy szczeliny — nie przechodzi
  między kołkami) dociskana do szczeliny z przodu; tarcie toczne μ = 0,02.
- **Przeniesienie** (jednostki → dziesiątki, dziesiątki → setki), dobrane obliczeniami kinematyki i testami:
  - dźwignia na osi leżącej na promieniu wieńca wyższej kolumny przez rolkę zapadki (61,5 mm od osi) — rolka rusza
    stycznie do wieńca (wcześniejsze położenie wciskało rolkę między dwa kołki — zakleszczenie);
  - ramię A (11,5 mm) stoi w drodze czopu niższej kolumny w 161°: przy 9 czop (171°) go nie dotyka, w kroku 9 → 0 kopie
    je; ramię schodzi z drogi czopu (~30°), puszcza go w ~149° i wraca, nie trafiając w czop (zapas 0,5 mm);
  - przełożenie: rolka rusza ~3,4 raza dalej niż ramię — dźwignia ~22°, wyższa kolumna ~38° (przeskok ≥ 18°, resztę
    robi jej zapadka);
  - zapadka przeniesienia na sworzniu w ramieniu B: sworzeń na zewnątrz (0,8) i wstecz (0,6) od rolki — pchana dociska
    ogon do oparcia na dźwigni, a kołek najeżdżający od tyłu odchyla ją na zewnątrz (przeskakuje); w spoczynku siedzi
    w szczelinie (18°) i działa jak zapadka zwrotna;
  - oparcie dźwigni 4° dalej niż położenie rolki w szczelinie (powrót przenosi rolkę za szczyt kołka — bez tego rolka
    utykała w martwym punkcie), ogranicznik skoku 0,7 rad;
  - sprężyna dźwigni słaba (0,008 N·m/rad): przełożenia w kaskadzie mnożą opór — przy 999 + 1 rysik pcha do ok. 8 N.
- **Rysik**: pręt bez obrotu w ręce (podatność 10⁻³ m/N — 1 mm odchyłki ≈ 1 N); ręka nie wyprzedza rysika o więcej
  niż 8 mm (nacisk do ok. 8 N) — przy oporze naciska mocniej, ale nie napina się jak sprężyna.
- 12 brył (z ramą), 10 sworzni, 7 sprężyn, 15 par styku, 116 kapsuł; 40 podkroków na klatkę, ok. 3 ms na klatkę (Node).

## Obsługa

- Dodawanie: lewy przycisk na kole przy cyfrze z tarczy, przeciągnij zgodnie ze wskazówkami do ogranicznika.
- Odejmowanie A − B: Zeruj, pasek „Odejmowanie” (okienka 999), w każdej kolumnie dopełnienie cyfry A do 9 — okienka
  pokazują A; potem B zwyczajnie — okienka pokazują A − B.
- Zeruj: ręka skryptowa robi to, co Pascal — każdą kolumnę do 9, potem +1 w jednostkach; przeniesienia dają 000.

## Testy (Node, ten sam kod co strona)

Wszystkie cyfry w każdej kolumnie, 3 + 7, 99 + 1, 999 + 1 → 000, 456 + 378, 101 + 898, 250 + 750, 909 + 91,
zerowanie z 587 i 123, 572 − 138 przez dopełnienie — 22/22; 25 i 40 losowych dodawań z rzędu — bez błędu.
Doktor modeli: `python3 tools/doctor.py pascaline/` i `--scene labs/pascaline.html` — czysto; złożenie sprawdzone
też w ruchu (kaskada 99 + 1, co 4 klatki przez 6 s). Sworzeń zapadki w ramieniu B — `clashWith`.

## Dla AI

`PascalineApi.dial(kolumna, n)`, `number(v)`, `zero()` (ręka skryptowa — ten sam mechanizm co mysz), `mode('add'|'sub')`,
`state()`, `run(sekundy)` (czeka też na rękę), `steps(n)`, `reset()`, `pause()`, `view(target, dist, yaw, pitch)`.
