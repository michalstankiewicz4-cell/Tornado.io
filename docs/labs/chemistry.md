# Laboratorium chemiczne

`labs/chemistry.html`, skrypt `js/labs/chemistry/chemistry.js`. Stół laboratoryjny ze szkłem, odczynniki na półkach,
palnik Bunsena. Naczynia przelewają, mieszają, grzeją; to, co się dzieje w roztworze, wynika z modelu chemii,
a obraz — z jego stanu.

## Części

| Część | Plik | Co robi |
| --- | --- | --- |
| Szkło (ChemKit) | `js/models/chem/glassware.js` | zlewki 100/250/600 ml z dzióbkiem, kolby stożkowe 250/500 ml, cylinder miarowy 100 ml na stopce, probówka, butelki, wkraplacz, słoik; podziałka z emalii na wysokości z objętości wnętrza, etykiety z piktogramami |
| Palnik | `js/models/chem/burner.js` | palnik Bunsena (podstawa, rura, pierścień powietrza), płomień z shadera (niebieski ze stożkiem wewnętrznym albo świecący żółty, barwienie w próbie płomieniowej), trójnóg, siatka z ceramicznym środkiem, który się żarzy |
| Stół | `js/models/chem/bench.js` | blat, szafki, nadstawka z półkami, zawór gazowy, podłoga, ściana |
| Chemia | `js/behaviors/chem/chem.js` | jony w molach, pH z bilansu ładunków, osady z iloczynów rozpuszczalności, reakcje, ciepło, wrzenie, mieszanie stref, barwa z prawa Lamberta–Beera |
| Ciecz | `js/render/chem/liquid.js` | bryła cieczy przecięta poziomą płaszczyzną (przy przechyleniu), menisk, materiał z załamaniem i pochłanianiem, smugi świeżego roztworu, bąble, zawiesina, osad, piana w naczyniu, wstążka Mg, proszek |
| Efekty | `js/render/chem/effects.js` | piana wypływająca z szyjki (łańcuch kulek z dynamiką), para, krople i proszek |
| Metale | `js/behaviors/chem/metals.js` | lit, sód, potas, gal, rtęć: kawałki z masą, temperaturą i udziałem fazy ciekłej, pływanie i tonięcie, reakcja z wodą i etanolem, ciepło, zapłon, wybuch, spalanie na sucho, tlenki, parowanie rtęci, przechłodzony gal |
| Obraz metali | `js/render/chem/metal-pieces.js` | kawałek (odcięta kostka), kulka, kałuża albo metal wypełniający dno (menisk), nalot, żarzenie, płomień, tlenki na dnie; zawartość słoików z półki |
| Pierwiastki (AtomKit) | `js/models/atoms/` | kopia z GameLaboratory: masa molowa, gęstość, temperatury topnienia i wrzenia, elektroujemność, konfiguracja |
| Właściwości chemiczne | `js/models/atoms/elements-chem.js`, `props.js` | generowane przez `tools/atoms/build-elements-chem.mjs`: ciepło molowe, energie jonizacji, powinowactwo elektronowe, promień, stopnie utlenienia, para redoks i E°, wygląd i barwa; `phaseAt(e, T)` |
| Baza substancji | `js/behaviors/chem/substances.js` | ok. 100 jonów, cząsteczek, metali, tlenków, wodorotlenków i soli: ΔfH°, ΔfG°, S°, Cp, Ksp, barwa; `rxn('…')` → ΔrH, ΔrG, ΔrS; `kAt` (van ’t Hoff), `tSwitch` (temperatura zmiany znaku ΔrG), masy molowe ze wzoru |
| Tablica (rysunek) | `js/render/atoms/table.js` | kopia z GameLaboratory |
| Fluorescencja | `js/behaviors/chem/fluo.js` | lampy UV 365/254 nm, fluorofory (fluoresceina, chinina, rodamina B, rozjaśniacz) i warstwy organiczne: jasność z ε, wydajności kwantowej form z pH, wygaszania Sterna–Volmera; barwa pasma emisji |
| Luminescencja jonów | `js/models/atoms/fluorescence.js` | emisja jonów pod UV (lantanowce, uranyl, Mn²⁺, Cr³⁺, Cu⁺, Tl⁺) — wiersz „Pod UV” w tablicy pierwiastków |
| Warunki pracowni | `js/behaviors/chem/env.js` | `ENV.T` (°C), `ENV.P` (atm) — czytają je chemia, skraplanie, sprzęt |
| Skraplanie | `js/behaviors/chem/condense.js` | para wodna i etanolu nad cieczą, ścianki, przykrycie, zimne dno nad płomieniem |
| Pokrój kryształów | `js/behaviors/chem/crystals.js` | kształt i typowy rozmiar cząstek osadów, jednostki koloidów, lepkość wody, D Stokesa–Einsteina, stała koagulacji |
| Mikroskop | `js/labs/chemistry/scope.js`, `scope-field.js` | pipeta, szkiełko, okno okularu; pole cząstek kropli (zlepianie, pierścień, pokrój, druzy, front krystalizacji) |
| Termowizja | `js/render/chem/thermal.js` | materiały z barwą temperatury, gradient pionowy w cieczy grzanej od dołu |
| Scalanie siatek | `js/render/merge-static.js` | nieruchome części mebli w jedną siatkę na materiał |

## Sprzęt

| Część | Plik | Co robi |
| --- | --- | --- |
| Statyw i uchwyty | `js/models/chem/stand.js` | podstawa, pręt, łącznik krzyżowy, łapa uniwersalna, łapa do biuret, pierścień z siatką |
| Przyrządy | `js/models/chem/instruments.js` | termometr (słupek z odczytu), kurek i wylot biurety, korki gumowe, rurka odprowadzająca, szpatułka, pipeta Pasteura, mieszadło magnetyczne z grzaniem i mieszadełko, mikroskop (obiektywy 4×–100×), szkiełko podstawowe z nakrywkowym |
| Destylacja i drobny sprzęt | `js/models/chem/distill.js` | podstawka korkowa, nasadka i chłodnica Liebiga (destylacja, chłodnica zwrotna), sączek, łuczywko |
| Układy | `js/labs/chemistry/rigs.js` | trzymanie naczyń w uchwytach, termometry w naczyniach, ciśnienie pod korkiem i wystrzał, gaz przez rurkę do drugiego naczynia, wypływ z biurety (krople/struga), odczyty |

Własny układ: Sprzęt → statyw (sam pręt, z łapą, z pierścieniem, z biuretą); w oknie Statyw dodaje się uchwyty,
ustawia ich wysokość na pręcie i obrót, wybiera, co trzymają. Naczynie przeciągnięte nad wolny uchwyt zostaje
chwycone, przeciągnięte z uchwytu — odstawione na stół. Grzanie wynika z położenia dna nad płomieniem (trójnóg,
pierścień albo naczynie w łapie).

Kolba okrągłodenna stoi na podstawce korkowej albo w łapie statywu (np. na siatce nad palnikiem). W oknie Naczynie
wybiera się chłodnicę: destylacja do wybranego odbieralnika („Podstaw odbieralnik pod chłodnicę”) albo zwrotna;
woda chłodząca odkręcana osobno. Lejek z sączkiem wstawia się w pierścień statywu albo przeciąga nad naczynie
(wolny leży na boku). Łuczywko — okno Palnik: zapal, zdmuchnij, włóż do naczynia; wynik zależy od gazu nad cieczą.

Mieszadło magnetyczne z grzaniem: naczynie przeciągnięte na płytę stoi na niej; obroty mieszają roztwór (lej na
powierzchni), płyta grzeje do zadanej temperatury (ciepło przez dno z różnicy temperatur). Szpatułka nabiera proszki
ze słoika i miesza ręcznie.

Stół (naczynia z zawartością, statywy, termometry, korki, palnik) zapisuje się w przeglądarce co kilka sekund
i odtwarza przy następnym otwarciu; „Przygotuj” i „Wyczyść stół” zastępują zapis. „Wyczyść wszystko” czyści całą
pracownię: stół i sprzęt, a do tego pełne butelki i słoiki, czyste powietrze, zgaszony ogień, łuczywko, szkiełko
i pipetę, lampę UV i termowizję wyłączone, czas × 1 od zera, dygestorium i szafę jak na początku (warunki pracowni
zostają).

Start: karta ładowania (`ui/shell/loader.js`) do czasu skompilowania shaderów (`renderer.compileAsync`)
i ustabilizowania się klatek; to samo przy pierwszym włączeniu lampy UV.

## Wydajność

- Butelki na półkach (ok. 60) liczą chemię tylko przez 5 s po ruchu albo uzupełnieniu (zakorkowane, ustalone).
- Szkło butelek i słoików z półek i szafy rysowane jako instancje (`shelfGlass`): oryginały zostają w grupach naczyń
  na warstwie 1 (nierysowane, ale wybierane promieniem), instancje idą za nimi.
- Nieruchome części mebli scalone (`mergeStatic`; ruchome części mają `userData.moves`).
- Mapy cieni liczą się tylko po zmianie (`shadowWatch` — podpis położeń, widoczności i kształtów rzucających cień).
- Bąble gazu ruszają się w shaderze wierzchołków (procesor zapisuje tylko nowe).
- Butelki, wkraplacze i słoiki mają 40 kolumn szkła zamiast 72 i ciecz 32 × 20.

## Tablica pierwiastków, baza substancji, reguły

Okno **Tablica pierwiastków**: 118 pierwiastków barwionych według kategorii, stanu skupienia w zadanej temperaturze
(suwak −273…4000 °C), elektroujemności, potencjału E°, energii jonizacji, gęstości albo barwy substancji prostej;
kliknięty pierwiastek — wszystkie dane i przewidywanie z reguł (czy wypiera wodór z wody i z kwasu); metale z półki
można stamtąd wziąć.

Reakcje nie są wpisywane parami: wynikają z klas reakcji i danych.
- **Termodynamika z bazy**: ΔrH każdej reakcji z entalpii tworzenia (np. Na + H₂O → −184,3 kJ/mol, zobojętnianie
  −55,8 kJ/mol, Zn + Cu²⁺ → −218,7 kJ/mol); ΔrS = (ΔrH − ΔrG)/298 K, ΔrG(T) = ΔrH − TΔrS. Sprawdzenie spójności: Ksp
  z ΔrG zgadza się z tablicowym (AgCl 1,74·10⁻¹⁰, PbI₂ 8,7·10⁻⁹), siła elektromotoryczna ogniwa Zn | Cu — 1,10 V,
  rozkład CaCO₃ — 846 °C, NaHCO₃ — 127 °C.
- **Osady**: Ksp z tablic (25 °C), w innej temperaturze z van ’t Hoffa (ΔrH rozpuszczania z bazy — „złoty deszcz”
  PbI₂ wynika z danych, a nie z wpisanej krzywej); strącanie oddaje ciepło rozpuszczania. Nowe osady: Ca(OH)₂,
  Zn(OH)₂, Fe(OH)₂, Al(OH)₃ (Ksp Ca(OH)₂ stężeniowy, bo model nie liczy współczynników aktywności).
- **Metal + woda / kwas**: wodór wypierany, gdy E° metalu < E(H⁺/H₂) przy danym pH (−0,059·pH) minus nadnapięcie
  wodoru na metalu; szybkość z danych kinetycznych pierwiastka (wapń — wyraźnie, magnez — prawie wcale na zimno
  i wyraźnie na gorąco, bo hamuje go warstewka wodorotlenku; glin chroni tlenek — w kwasie solnym rusza po ok.
  minucie; cynk i żelazo tylko w kwasie, miedź — wcale).
- **Wypieranie metali**: metal oddaje elektrony jonom pary o wyższym potencjale (Nernst ze stężenia): Zn i Fe
  w CuSO₄ — nalot miedzi, roztwór blednie; Cu w AgNO₃ — kryształki srebra, roztwór niebieszczeje; Zn w Pb(NO₃)₂ —
  „drzewko” ołowiu; Cu w FeCl₃ — Fe³⁺ → Fe²⁺. Szybkość ograniczona dyfuzją (mieszanie przyspiesza). Sód w CuSO₄
  reaguje z wodą — strąca się Cu(OH)₂, nie miedź.
- **Spalanie i utlenianie**: tlenek z bazy (MgO, CaO, ZnO, Fe₃O₄, CuO, Al₂O₃…) i ciepło z ΔfH; magnez zapala się
  ok. 470 °C (biały płomień), miedź i żelazo na gorąco tylko czernieją. Tlenki z wodą: CaO, Na₂O₂, KO₂, Li₂O dają
  jony (z równania w bazie), pozostałe zostają jako osad.
- **Rozkład termiczny**: ciało stałe rozkłada się, gdy ΔrG(T) < 0 — np. soda oczyszczona grzana na sucho daje
  Na₂CO₃, CO₂ i parę.

## Kwas siarkowy i cukier, kamera termowizyjna

- **Kwas siarkowy(VI) 96 %** (18 mol/dm³; niezdysocjowane cząsteczki H₂SO₄ mają własną objętość i ciepło molowe):
  dysocjuje, gdy jest woda — ok. 3 cząsteczki wody na cząsteczkę kwasu; ciepło rozcieńczania z bazy (−95,3 kJ/mol), więc
  10 ml kwasu wlane do 100 ml wody grzeje ją do ok. 50 °C.
- **Cukier** (słoik na półce, do 60 g): w wodzie się rozpuszcza; ze stężonym kwasem — odwodnienie w dwóch etapach
  (karmel — brunatny, potem porowaty węgiel), ciepło z bazy (C₁₂H₂₂O₁₁ → 12 C + 11 H₂O, −918 kJ/mol, dzielone na etapy
  według wody). Woda z reakcji rozcieńcza kwas (ciepło rozcieńczania), reakcja sama się grzeje i przyspiesza
  (Arrhenius; powyżej ok. 50 °C ogranicza ją wnikanie kwasu) — po ok. pół minuty cukier żółknie i brązowieje, potem
  czernieje i rośnie. Gorący węgiel częściowo utlenia się kwasem: C + 2 H₂SO₄ → CO₂ + 2 SO₂ + 2 H₂O. Węgiel to
  porowata masa (ok. 30 kg/m³ — z 50 g cukru ok. 0,6 l): wypełnia naczynie, wsysa kwas, a nadmiar wychodzi z otworu
  sztywnym słupem — ten sam efekt co piana ze słonia, z parametrem sztywności (nie płynie, nie opada, nie znika).
  Temperatura dochodzi do ok. 130 °C: substancje rozpuszczone obniżają prężność par (prawo Raoulta), więc podnoszą
  temperaturę wrzenia — 1 mol/dm³ NaCl wrze w 101,0 °C, stężony kwas siarkowy wysoko, a woda z reakcji ją obniża.
  SO₂ trafia do gazu nad cieczą (okno Naczynie; łuczywko w nim gaśnie). Pokaz „Węglowy wąż”.
- **Kamera termowizyjna** (pasek: Termowizja, zakres 10–110, 0–400, 0–1500 °C): barwy z temperatury obiektów (paleta
  „iron”), skala na ekranie. Szkło w podczerwieni jest nieprzezroczyste — widać temperaturę ścianki (≈ zawartości);
  kawałki metalu i płomienie mają własną temperaturę, siatka palnika żarzy się, para jest pominięta. Materiały
  podmieniane tylko na czas rysowania klatki (`js/render/chem/thermal.js`).

## Elektrochemia, kompleksy, redoks, reakcja zegarowa

- **Okno Elektrochemia** (`js/behaviors/chem/electro.js`, modele `js/models/chem/electro.js`): ogniwo galwaniczne —
  dwa naczynia z roztworami, dwie elektrody (Zn, Cu, Fe, Mg, Al, grafit), klucz elektrolityczny (200 Ω), multimetr;
  obwód otwarty (sam woltomierz — SEM) albo zamknięty przez opornik 10 Ω. Elektroliza — zasilacz 0–12 V, dwie
  elektrody w jednym naczyniu. Potencjały z tablicy pierwiastków i równania Nernsta (stężenia jonów w naczyniu),
  nadnapięcia (wodór zależnie od metalu katody, tlen na graficie 1,2 V, chlor 0,15 V), opór roztworu
  z przewodnictwa jonów (Σcλ) i pola zanurzonej elektrody, ilości z prawa Faradaya. Na katodzie osadza się metal
  (Cu, Ag, Pb, Zn, Fe — elektroda przybiera jego barwę) albo wydziela wodór, na anodzie roztwarza się metal albo
  wydziela chlor, tlen lub jod. Gazy bąblami przy elektrodach, do gazu nad cieczą (Cl₂ z ostrzeżeniem). Ogniwo
  Daniella: 1,100 V; elektroliza Na₂SO₄: H₂ : O₂ = 2 : 1; NaCl: H₂ i Cl₂, przy katodzie zasadowo.
- **Kompleksy** (`COMPLEX` w `chem.js`): amoniak z Cu²⁺ (granatowy [Cu(NH₃)₄]²⁺ — najpierw osad Cu(OH)₂, w nadmiarze
  rozpuszcza się) i Ag⁺ (rozpuszcza AgCl); FeSCN²⁺ w tej samej regule. Stałe trwałości z tablic, amoniak jako słaba
  zasada wiąże protony (pH i kompleksy liczone razem).
- **Pary redoks w roztworze** (`COUPLES`): utleniacz pary o wyższym potencjale (zależnym od pH: E = E° − 0,0592·m/n·pH)
  utlenia reduktor pary o niższym; ciepło z bazy. KMnO₄ odbarwia się z H₂O₂ (tlen) i z Fe²⁺, dichromian z etanolem
  zielenieje (Cr³⁺, aldehyd octowy). Szybkie pary całkowane wykładniczo.
- **Reakcja zegarowa** (Harcourt–Esson, r = k·[H⁺][H₂O₂][I⁻]): tiosiarczan natychmiast redukuje jod, więc roztwór ze
  skrobią jest bezbarwny, dopóki tiosiarczan się nie skończy — potem nagle granatowieje. Pokaz „Reakcja zegarowa”.

## Kryształy, prażenie, drzewka, iskry

- **Krystalizacja z rozpuszczalności z tablic** (`sol` w `SOLIDS`, `solubility(S, T)`): g soli bezwodnej na 100 g wody
  w funkcji temperatury (CuSO₄, KNO₃ — CRC). Nadmiar ponad rozpuszczalność krystalizuje (na zarodkach szybko, bez nich
  dopiero przy ok. 8 % przesycenia), hydrat zabiera wodę krystalizacyjną z roztworu; kryształy rozpuszczają się, gdy
  roztwór jest nienasycony. Ciepło rozpuszczania z bazy (KNO₃ +34,8 kJ/mol — rozpuszczanie wyraźnie chłodzi).
  Gorący nasycony roztwór CuSO₄ po ostygnięciu wydziela niebieskie kryształy, KNO₃ — bezbarwne igły. Na półce:
  CuSO₄·5H₂O i KNO₃ (słoiki). Zawieszone kryształki pływają i opadają, osiadłe tworzą kopczyk.
- **Prażenie CuSO₄·5H₂O** (klasa `DECOMP`): rozkład, gdy ΔrG(T) < 0 (z bazy: powyżej ok. 124 °C) — niebieskie
  kryształy bieleją (CuSO₄ bezwodny), para wodna uchodzi. Biały proszek z wodą przyłącza 5 cząsteczek wody
  (hydratacja, −79 kJ/mol — grzeje) i znów niebieszczeje.
- **Drzewka krystaliczne**: srebro na miedzi (AgNO₃) i ołów na cynku (Pb(NO₃)₂) — gdy powierzchnia kawałka jest już
  pokryta, wypierany metal rośnie na zewnątrz: srebro igłami (dendryty, gałęzie pod 60°), ołów błyszczącymi blaszkami.
  Szkielet drzewka z ziarna, odcinki odsłaniane od nasady według objętości osadzonego metalu (dendryt ok. 10 % metalu);
  kruche kryształy odłamują się (więcej przy mieszaniu) i opadają na dno.
- **Iskry z opiłków żelaza** (okno Palnik, `js/render/chem/sparks.js`): ziarna 30–300 µm z rozkładu
  logarytmiczno-normalnego; gaz płomienia grzeje je konwekcyjnie i unosi (opór Stokesa), powyżej ok. 700 °C zapalają
  się i płoną (prawo d²) do Fe₃O₄, świecąc barwą żaru; drobne lecą w górę, grube spadają, w świecącym płomieniu
  zapala się ich mniej.

## Palność, amalgamat, kolumna, rozdzielacz

- **Palne ciecze** (`FUELS`, `fuelVapour()`, `burn()` w `chem.js`; zapłon i płomień w `chemistry.js`): stężenie par przy
  powierzchni z prężności i aktywności (etanol z van Laara, heksan czysty); zapłon, gdy osiąga dolną granicę
  wybuchowości (etanol 3,3 %, heksan 1,1 % obj.) i jest źródło ognia: płonące łuczywko w naczyniu, płonący metal
  w cieczy albo płomień palnika, do którego sięga obłok par (r = √(Q/(π·u·LFL)), u ≈ 0,2 m/s). Szybkość spalania
  pożaru powierzchniowego (Babrauskas: etanol 0,015, heksan 0,074 kg/(m²·s), kβ = 1,9 m⁻¹), wysokość płomienia
  z wzoru Heskestada, ciepło spalania z bazy. Etanol pali się bladoniebieskim płomieniem, heksan żółtym. Gaśnie po
  założeniu korka (brak tlenu) albo gdy par jest za mało — 96 % etanol pali się, 20 % już nie zapala się w 20 °C.
- **Amalgamat sodu** (`stepAmalgam` w `metals.js`): sód na ciekłej rtęci rozpuszcza się w niej (ΔH ≈ −79 kJ/mol;
  kawałek rozgrzewa się, może się zapalić — iskry). Potencjał sodu w amalgamacie z SEM ogniw Na | Na(Hg) (NASA, 1967):
  ok. −1,84 V zamiast −2,71 V; wodór na rtęci ma ok. 1 V nadnapięcia, a sód dopływa do powierzchni dyfuzją — amalgamat
  z wodą wydziela wodór powoli. Powyżej ok. 2 % masy sodu amalgamat krzepnie.
- **Destylacja frakcyjna** (`js/behaviors/chem/column.js`; okno Naczynie → Chłodnica → destylacja frakcyjna): kolumna
  Vigreux 25 cm ≈ 4 półki teoretyczne w równowadze ciecz–para (rozdzielenie z bilansu materiałowego i ciepła), szkło
  nagrzewa się i traci ciepło (12 W/(m²·K)) — część par skrapla się i spływa do kolby (orosienie). Termometr w nasadce,
  skład cieczy na półkach i destylatu. Wolne ogrzewanie: ok. 88 % masowo etanolu przy 78,6 °C; mocne — gorszy
  rozdział; po wyczerpaniu etanolu temperatura na górze rośnie do 100 °C. Granica — azeotrop.
- **Warstwy cieczy** (`ORG` i `orgs` w `Mixture`): heksan, nafta (model: n-dodekan), olej parafinowy, olej roślinny
  (model: trioleinian glicerolu) i dichlorometan nie mieszają się z wodą, ale mieszają się ze sobą. W naczyniu są
  co najwyżej dwie warstwy organiczne: lżejsza od wody nad nią, cięższa pod nią (gęstość ze składu; gęstość wody
  z rozpuszczonymi solami). Stykające się warstwy zlewają się — olej, woda i dichlorometan dają trzy warstwy, a po
  wstrząśnięciu olej rozpuszcza się w dichlorometanie i mieszanina (1,12 g/cm³) opada pod wodę. Dane z tablic (CRC,
  NIST): gęstość, ciepło molowe, temperatura wrzenia, ciepło parowania, prężność par (nafta: 18 Pa w 25 °C), dyfuzja
  par w powietrzu. Paruje tylko warstwa na wierzchu (Raoult w warstwie; strumień ∝ D^(2/3) jak dla wody) — woda pod
  olejem i dichlorometan pod wodą nie parują. Wrzenie: suma prężności stykających się warstw = ciśnienie pracowni (przy 1 atm: heksan z wodą
  ok. 61 °C, dichlorometan z wodą ok. 38 °C — rzeczywiste azeotropy heterogeniczne 61,6 i 38,1 °C); para ma skład
  z prężności cząstkowych i skrapla się w chłodnicy jako osobna warstwa destylatu. Emulsja rozwarstwia się tym wolniej,
  im mniejsza różnica gęstości (prawo Stokesa). Jod: I₂ + I⁻ ⇌ I₃⁻ (stała z bazy, ok. 700), rozpuszczalność w wodzie
  z bazy, współczynnik podziału heksan 26 (J. Chem. Educ. 1978), pozostałe z rozpuszczalności jodu (S_org·ρ/S_woda,
  CRC — dla heksanu daje 25): dichlorometan 172, nafta i olej parafinowy jak n-heptan (ok. 40); olej roślinny bez
  danych (jod przyłącza się do wiązań podwójnych) — bez podziału. Nafta pali się (granica wybuchowości 0,6 %,
  0,039 kg/(m²·s)); oleje są nielotne. Powietrze: dichlorometan (NDS 88 mg/m³), nafta (100 mg/m³). Rozdzielacz
  (statyw z rozdzielaczem w oknie Sprzęt): kurek spuszcza najpierw dolną warstwę; „Spuść dolną warstwę” zamyka go,
  gdy ta warstwa wypłynie (woda albo dichlorometan). Pokaz „Ekstrakcja jodu heksanem”.
- **Zmydlanie** (`SAPONIFY`): olej (trioleinian glicerolu) z warstwy organicznej reaguje z jonami OH⁻ z wody na
  granicy faz: C₃H₅(OOCC₁₇H₃₃)₃ + 3 OH⁻ → glicerol + 3 oleiniany (mydło). r = k·[olej]·[OH⁻]·V·kontakt; k z pomiaru dla
  oleju spożywczego z NaOH w 60 °C (0,0125 dm³/(mol·min), mocne mieszanie), Ea ≈ 41 kJ/mol (octan etylu); kontakt —
  emulsja (wstrząśnięcie, mieszadło) albo spokojna granica faz (kilka promili szybkości). Ciepło na grupę estrową
  z danych zmydlania octanu etylu (−54 kJ/mol). Olej ubywa, w wodzie przybywa mydła i glicerolu (z ich objętością
  molową), OH⁻ ubywa z bilansu ładunków; mydło pieni się przy mieszaniu jak płyn do naczyń. 5 ml oleju z 1 M NaOH:
  w 60 °C z mieszaniem ok. 70 % w 2 h, w 20 °C bez mieszania prawie nic.
- **Kwas oleinowy z mydła**: oleinian to zasada sprzężona kwasu oleinowego (Ka = 1,26·10⁻⁵ — długołańcuchowy kwas
  tłuszczowy, Robb 1966) w bilansie ładunków; niezdysocjowany kwas praktycznie nie rozpuszcza się w wodzie i wydziela
  się jako oleista warstwa (gęstość 0,89) — mydło z kwasem solnym; z ługiem kwas z warstwy wraca do roztworu jako mydło.
- **Płonący olej**: olej roślinny ma pary palne dopiero od temperatury zapłonu 282 °C, zapala się sam w 445 °C
  (samozapłon; NOAA CAMEO), pali się 0,014 kg/(m²·s) (NIST, olej kukurydziany w patelni), ciepło spalania z danych NIST.
  Powyżej 445 °C nie grzeje się dalej — nadmiar ciepła rozkłada olej na gazy palne (ciepło zgazowania 1,5 MJ/kg —
  szacunek). Woda wlana pod gorący olej odparowuje natychmiast (ciecze w kontakcie wrzą od ok. 100 °C); para musi
  przejść przez olej i tworzy pianę — co nie mieści się w naczyniu, wylatuje (wyrzut); krople gorącego oleju powyżej
  temperatury zapłonu zapalają się od płomienia w pobliżu (kula ognia, CO₂ do powietrza pracowni).
- **Dichlorometan w wodzie**: rozpuszcza się do 13 g/L (udział molowy w warstwie × rozpuszczalność); nadmiar wydziela się
  kroplami; rozpuszczony paruje z wody z prężnością p = (c/c_nas)·p° — ucieka z otwartego naczynia i destyluje z parą.
- **Skropliny etanolu**: na ściankach i przykryciu skrapla się woda i etanol (prawo Raoulta w kroplach); emisja etanolu
  do pracowni — to, co ucieka z naczynia.
- **Bilans ciepła przy wrzeniu**: gdy brakuje cieczy do odparowania (kropla wody w gorącym oleju, gotowanie do sucha),
  reszta ciepła zostaje w naczyniu.
  Uproszczenia: rozpuszczalność dichlorometanu nie zależy od temperatury, woda w dichlorometanie pominięta; dolewana ciecz organiczna od razu
  trafia do swojej warstwy (bez mieszania się po drodze).
- **Kategorie odczynników**: listy wyboru i półki pogrupowane (rozpuszczalniki, kwasy, zasady, sole, utleniacze
  i reduktory, wskaźniki i barwniki, ciała stałe, inne — `REAGENT_CATS`).
- Poprawka: objętość bryły cieczy (`createLiquidGeometry`) liczyła się ok. 3 razy za mała (powierzchnia odejmowała się
  od ścianek) — ciecz była rysowana za wysoko; teraz poziom zgadza się z pojemnością naczynia.

## Pracownia: dygestorium, szafa, szafki, stojaki na probówki

- **Dygestorium** (na prawo od stołu, `js/models/chem/furniture.js`): komora z blatem, przesuwanym oknem i wyciągiem
  900 m³/h. Naczynia przenosi się na jego blat jak na stół. Okno Dygestorium i powietrze: wyciąg wł./wył., otwarcie
  okna, prędkość powietrza w otworze i wychwyt oparów.
- **Powietrze w pracowni** (`js/behaviors/chem/air.js`, 60 m³): gazy i pary z otwartych naczyń — Cl₂, SO₂ (wypierane
  z gazu nad cieczą i wymieniane z powietrzem), pary rtęci, etanolu i heksanu (bez chłodnicy albo z chłodnicą bez
  wody), CO₂ oraz lotne substancje z roztworów (HCl, NH₃, kwas octowy, jod — NDS 5, 14, 25 i 0,5 mg/m³) — trafiają do
  pracowni; z dygestorium zabiera je wyciąg z wydajnością zależną od prędkości w otworze okna (szacunek liniowy
  0,15–0,4 m/s, zalecenia EN 14175). Wentylacja ok. 2 wymiany na godzinę, wyciąg dygestorium zasysa powietrze
  z pracowni. Stężenia w mg/m³ z NDS (np. elektroliza solanki na stole przekracza NDS chloru po kilku minutach;
  w dygestorium — nie).
- **Szafa na odczynniki** (na lewo, przy ścianie): przeszklona, na półkach ciała stałe i pierwiastki; otwiera się,
  gdy sięga się po słoik (albo przyciskiem). Na półkach nad stołem zostały butelki i wkraplacze.
- **Szafki pod blatem**: drzwiczki na zawiasach, w środku zapas szkła; nowe naczynie z okna Sprzęt wyjmowane jest
  z najbliższej szafki.
- **Stojaki na probówki** (2 × 6, drewniane): probówka przeciągnięta nad wolne gniazdo wchodzi do niego; stojak
  przesuwa się razem z probówkami. Okno Sprzęt: pusty stojak albo stojak z 6 probówkami.

## Skąd biorą się reakcje (porządek klas)

Nie ma reguł „substancja x + y → efekt”: każdy obraz wynika z policzonego stanu (gaz w molach → bąble i piana,
ciała stałe → osad i zawiesina, absorbancja → barwa, szybkość spalania → płomień, bilans ciepła → temperatura).
Reakcje są klasami (reguła + dane), w trzech poziomach pewności:

1. **Z danych i ogólnych praw**: pH (bilans ładunków), osady (Ksp), ciepła (ΔfH), stałe równowagi (ΔG, np.
   I₂ + I⁻ ⇌ I₃⁻), rozkład termiczny i wodorotlenki → tlenki (ΔG < 0), hydraty (aktywność wody wobec równowagowej z ΔG),
   wypieranie metali i ogniwa (potencjały, Nernst), kompleksy (stałe trwałości), rozpuszczalność (tablice), gazy
   (prawo Henry’ego), wrzenie (Raoult, van Laar), palność (granice wybuchowości), podział (K_D), wskaźnik uniwersalny
   (mieszanina wskaźników z pKa i barwami form).
2. **Ogólna reguła, stała kinetyczna z literatury**: H₂O₂ + I⁻ (Harcourt–Esson, `KIN`), spalanie cieczy
   (Babrauskas), amalgamat (SEM, dyfuzja).
3. **Ogólna reguła, stała kinetyczna oszacowana** (w danych klasy, z opisem): pary redoks bez zmierzonej kinetyki
   (ruchliwość „L”), kataliza MnO₂ i katalazy (`CATALYSTS`), odwadnianie cukru stężonym kwasem (`DEHYDRATE`),
   utlenianie węgla gorącym kwasem (`OXACID`), Cu(OH)₂ → CuO (`dehyd`), roztwarzanie tlenków w kwasie (`acid`),
   odgazowanie CO₂, szybkości reakcji metali (dla magnezu — z czasu roztwarzania wstążki).

Rozkład H₂O₂ z jodkiem (pasta dla słonia) nie ma już własnej reguły: jodek utlenia się nadtlenkiem (Harcourt–Esson),
a powstały jod w roztworze obojętnym i zasadowym nadtlenek redukuje z powrotem z wydzieleniem tlenu (para I₃⁻ | O₂/H₂O₂)
— żółta barwa jodu to jego stężenie w stanie ustalonym tego cyklu. Wstążka magnezu to kawałek metalu w `metals.js`
(powierzchnia paska 3 × 0,2 mm). Stężony kwas siarkowy odbiera wodę także hydratom (niebieski CuSO₄·5H₂O bieleje).

## Pierwiastki

Na górnej półce przezroczyste słoiki: wapń, magnez, glin, cynk, żelazo, miedź (kawałki), lit, sód i potas pod olejem parafinowym (sód i potas leżą na dnie, lit pływa
po oleju i wystaje), sztabka galu, rtęć w grubościennej butelce. Okno **Pierwiastki**: wybór metalu, źródła (słoik
albo naczynie, w którym metal już jest), naczynia docelowego i masy; litowce i stały gal przekłada pęseta (kawałek
o zadanej masie — w rzeczywistości odcięty nożem na płytce i osuszony z oleju bibułą), ciekłą rtęć i stopiony gal —
pipeta Pasteura (można wziąć część). Kawałek, który reaguje albo płonie, nie da się chwycić; za duży nie wejdzie
w otwór probówki. Przelanie całej cieczy przenosi też metal; „Wylej” zostawia metal w naczyniu. Woda i **etanol 96 %**
z półki (okno Naczynie) — z butelki albo kroplami z zakraplacza (0,05 ml na kroplę, np. kropla wody na sód w suchej
probówce), grzanie jak każde naczynie: trójnóg nad palnikiem, łapa statywu nad płomieniem, płyta
mieszadła.

| Metal | Gęstość | Topnienie / wrzenie | Z wodą | Z etanolem | Na sucho, grzany |
| --- | --- | --- | --- | --- | --- |
| Li | 0,534 | 180,5 / 1330 °C | pływa, spokojnie musuje, nie topi się | pływa, bardzo wolno | topi się, zapala ok. 190 °C (karminowy płomień), Li₂O |
| Na | 0,968 | 97,8 / 883 °C | topi się w kulkę, krąży, przy ścianie albo duży — zapala się (żółty), ponad ok. 1 g wybucha | tonie, wolno; pęcherzyki podnoszą go do powierzchni | topi się, zapala ok. 125 °C, Na₂O₂ |
| K | 0,862 | 63,5 / 759 °C | od razu zapala się (fioletowy), ponad ok. 0,5 g wybucha | tonie, reaguje wyraźnie | topi się, zapala ok. 70 °C, KO₂ |
| Ga | 5,91 (ciecz 6,095) | 29,8 / 2400 °C | nie reaguje | nie reaguje | topi się; ciekły się przechładza |
| Hg | 13,53 | −38,8 / 356,7 °C | tonie, nie reaguje | tonie, nie reaguje | paruje (opary trujące), wrze w 356,7 °C |

- **Reakcja** 2 M + 2 H₂O → 2 MOH + H₂ (Li −222,6, Na −184, K −196,5 kJ/mol) albo z etanolem → etanolan + H₂ (ok.
  −135…−150 kJ/mol; etanolan C₂H₅O⁻ zapisany osobno, patrz Etanol): szybkość = k · zwilżona
  powierzchnia; k z temperatury cieczy (Ea ≈ 20 kJ/mol), stopiony metal ×2; z mieszaniną woda–etanol k = k_w·φ_w² +
  k_e·(1 − φ_w). Pływający kawałek styka się z wodą częścią zanurzoną (na poduszce wodoru — połową), tonący całym.
  Produkty: kationy do roztworu (pH, fenoloftaleina), H₂ do naczynia (bąble z kawałka pod cieczą, gaz nad cieczą,
  łuczywko), woda albo etanol ubywa.
- **Metal w warstwach cieczy**: kawałek (razem z przyczepionymi pęcherzykami wodoru) opada przez ciecze lżejsze od
  siebie i zatrzymuje się na granicy z pierwszą cięższą: na wierzchu, na granicy dwóch cieczy albo na dnie; zanurzenie
  w dolnej cieczy f = (ρ − ρ_góra)/(ρ_dół − ρ_góra). Reaguje tylko ta część powierzchni, która styka się z warstwą wodną.
  Sód (0,97) w oleju albo nafcie nad wodą opada na granicę z wodą, reaguje od spodu, pęcherzyki wodoru unoszą go w olej,
  tam przestaje reagować, traci pęcherzyki i opada z powrotem — podskakuje i reaguje kilka razy wolniej niż w samej
  wodzie, bez zapłonu (brak powietrza). Potas (0,86) pływa po oleju roślinnym (0,915) i nie sięga wody, w nafcie (0,75)
  opada do wody. Lit pływa po każdej z tych cieczy. Metal pod olejem parafinowym nie matowieje (przechowywanie).
- **Ciepło kawałka**: 15 % ciepła reakcji zostaje w pływającym kawałku (8 % w zanurzonym), reszta w cieczy;
  chłodzenie h·A·ΔT (h 2500–4000 W/(m²·K) × √(3 mm / r) — małe kawałki chłodzą się lepiej, przyciśnięty do ścianki —
  ok. dwa razy gorzej). Topnienie z ciepłem topnienia w temperaturze topnienia. Zapłon nad wodą, gdy kawałek jest tak
  gorący, że prężność par metalu sięga ok. 100 Pa (K 330 °C, Na 440 °C, Li 640 °C). Płonący kawałek większy niż
  próg (Na 1 g, K 0,5 g) wybucha: reszta metalu reaguje naraz, ćwierć cieczy rozpryskuje się.
- **Ruch**: gęstość kawałka z przyczepionymi pęcherzykami (pod cieczą 0,3 s wydzielania, na powierzchni się
  odrywają) względem gęstości cieczy; pływający kawałek pchany wodorem krąży i odbija się od ścianek.
- **Na sucho**: ciepło od szkła (styk i powietrze w naczyniu); puste szkło grzane palnikiem oddaje ciepło konwekcją
  i promieniowaniem (dochodzi do kilkuset °C). Stopiony litowiec zapala się w powietrzu, gdy tlenu nad nim jest
  ponad 8 %; spalanie zużywa tlen z gazu nad metalem (gaśnie poniżej 5 %), gorące naczynie wymienia gaz szybciej —
  w probówce metal pali się błyskami. Tlenki z wodą: Na₂O₂ → NaOH + H₂O₂, KO₂ → KOH + H₂O₂ + O₂, Li₂O → LiOH.
  Na powietrzu litowce matowieją (K w kilkanaście sekund, Na w ok. minutę, Li — powoli).
- **Rtęć**: prężność par log₁₀ p = 10,122 − 3190 / T (0,17 Pa w 20 °C); parowanie z dyfuzji par (D/δ ≈ 2,8·10⁻³ m/s)
  z otwartej powierzchni, pod cieczą — wcale; powyżej 356,7 °C wrze. W oknie Naczynie: ile miligramów uszło.
- **Gal**: przechłodzona ciecz krzepnie dopiero po zarodkowaniu (losowo, tym szybciej, im zimniej; od razu przy styku
  ze stałym galem) — wtedy oddaje ciepło topnienia i ogrzewa się do 29,8 °C.
- **Kałuża**: stopiony metal na dnie to kropla spłaszczona do grubości z napięcia powierzchniowego (Hg 3,6 mm,
  Ga 5 mm, litowce 6 mm); gdy sięga ścianek, wypełnia dno kształtem naczynia (rtęć — wypukły menisk). Krople tego
  samego metalu na dnie zlewają się.

## Chemia

- **pH**: bilans ładunków mocnych jonów (Na⁺, K⁺, Cl⁻, NO₃⁻, SO₄²⁻, …) oraz słabych układów: kwasu octowego
  (Ka = 1,75·10⁻⁵) i węglanowego (K₁, K₂); iloczyn jonowy wody zależy od temperatury. H⁺ i OH⁻ nie są liczone osobno.
- **Osady**: AgCl, AgI, PbI₂ (rozpuszczalność rośnie z temperaturą — „złoty deszcz”), PbCl₂, Cu(OH)₂, Mg(OH)₂,
  Fe(OH)₃, Pb(OH)₂, Ag₂O. Przesycenie strąca, niedosycenie rozpuszcza; zawiesina opada, mieszanie i bąble ją podnoszą.
- **Katalizatory H₂O₂**: MnO₂ (na powierzchni ziaren), katalaza z drożdży (Michaelis–Menten, optimum 37 °C,
  denaturacja powyżej ok. 55 °C).
- **Woda wapienna**: CaCO₃ z iloczynu rozpuszczalności (CO₃²⁻ z układu węglanowego); nadmiar CO₂ zakwasza i rozpuszcza osad.
- **Reakcje**: rozkład H₂O₂ z jodkiem (k(T) z Arrheniusa, −98,2 kJ/mol — sama się przyspiesza), Mg + 2 H⁺
  (powierzchnia wstążki), soda z kwasem (CO₂ z przesycenia), Cu(OH)₂ → CuO na gorąco, CuO w kwasie,
  Fe³⁺ + SCN⁻ ⇄ [Fe(SCN)]²⁺ (K = 138), zobojętnianie (55,8 kJ/mol z ubytku wolnych protonów i OH⁻).
- **Ciepło**: palnik (do 1,5 kW, do naczynia trafia 18–45 % zależnie od powietrza), straty do otoczenia, parowanie,
  wrzenie.
- **Etanol** (drugi rozpuszczalnik, cząsteczki EtOH w molach): objętość = woda + etanol, pojemność cieplna z obu
  (etanol 2440 J/(kg·K)), parowanie z prężności par i aktywności (van Laar dla woda–etanol), wrzenie w temperaturze
  pęcherzyka mieszaniny przy ciśnieniu pracowni (przy 1 atm: woda 100 °C, etanol 78,3 °C, azeotrop ok. 78,2 °C), para bogatsza w etanol — destylat
  w chłodnicy niesie etanol. pH w roztworze głównie etanolowym jest orientacyjne (bilans ładunków jak w wodzie).
- **Etanolan**: etanol jest bardzo słabym kwasem — C₂H₅OH + OH⁻ ⇄ C₂H₅O⁻ + H₂O, K = 0,65 (stężenia molowe; Ballinger
  i Long 1960, pKa 15,93 względem wody 15,74). W bilansie ładunków zasada rozdziela się na OH⁻ i etanolan; zapisany
  podział dochodzi do tej równowagi, a woda przybywa albo ubywa zgodnie z równaniem (masa się zgadza). Lit w etanolu
  96 % daje głównie etanolan (ok. 80 % zasady); kropla wody w 0,5 l nic nie zmienia, dużo wody przeprowadza go
  w wodorotlenek i etanol.
- **Lotne substancje rozpuszczone** (`VOLATILE`): HCl, NH₃, kwas octowy i jod uchodzą z parą przy parowaniu i wrzeniu.
  Prężność nad roztworem p = a / K(T), K — stała rozpuszczania gazu z bazy (ΔrG, ΔrH; np. NH₃ 59, I₂ 3,3, kwas octowy
  8,8·10³ mol/(dm³·bar), HCl 1,9·10⁶ mol²/(dm⁶·bar)); a — aktywność postaci lotnej: wolny NH₃ i niezdysocjowany kwas
  octowy (z pH), I₂ (bez I₃⁻), chlorowodór [H⁺][Cl⁻]·γ±² (γ± z tablicy HCl, Hamer i Wu 1972). Przy wrzeniu na mol pary
  wodnej przypada p_i / (p_pracowni − Σp); z powierzchni — ten sam współczynnik wymiany co para wodna. Wynik: amoniak
  wygotowuje się w kilka minut, jod przechodzi z parą wodną, kwas solny zatęża się do ok. 5 mol/dm³ (azeotrop
  w rzeczywistości ok. 6 mol/dm³ — γ± z 25 °C) i potem destyluje razem z wodą, kwas octowy częściowo przechodzi do
  destylatu. Zabierają ciepło odparowania (−ΔrH rozpuszczania); trafiają do chłodnicy (destylat, orosienie kolumny)
  albo do powietrza.
- **Skraplanie** (`js/behaviors/chem/condense.js`): para wodna z cieczy trafia do przestrzeni nad cieczą (prężność
  cząstkowa z liczby moli). Osiada na każdej powierzchni chłodniejszej od punktu rosy: J = k·A·(p_v − p_nas(T)), k jak
  przy parowaniu (1,2·10⁻³ kg/(m²·s·atm)); ujemne J — skropliny odparowują. Powierzchnie: ścianka nad cieczą (szkło
  o grubości ścianki, grzane od gazu w środku, przewodzeniem szkła od linii cieczy i ciepłem skraplania, chłodzone
  powietrzem pracowni), przykrycie — szkiełko zegarkowe (przycisk w oknie Naczynie; przy przelewaniu zdejmowane samo,
  gasi płomień) albo korek — oraz zewnętrzne dno nad płomieniem: spaliny metanu z nadmiarem powietrza λ ≈ 1,5
  (szacunek) mają ok. 13 % pary wodnej, więc zimne naczynie na palniku zachodzi mgłą, aż dno przekroczy ok. 51 °C.
  Krople trzymają się do ok. 0,1 kg/m², nadmiar spływa do cieczy; para wraca też do cieczy (k·A·p_v) i ucieka otworem
  (wymiana z pracownią w kilkanaście sekund; pod szkiełkiem 10 razy wolniej, pod korkiem wcale). Obraz: mgiełka kropel
  na ściance, pod szkiełkiem i na dnie od spodu. Prężność pary wodnej z równania Antoine'a (NIST: 0,023 atm w 20 °C,
  1 atm w 100 °C) — także przy parowaniu z powierzchni (wcześniej przybliżenie zaniżało ją o ok. 40 %).
- **Bilans par**: cała odparowana masa (woda, etanol, heksan, lotne substancje) idzie dalej — do chłodnicy albo do
  powietrza pracowni (wcześniej przy parowaniu poniżej wrzenia dalej szło tylko 30 %).
- **pH całości** (odczyt w oknie Naczynie i na wykresie) liczy się z bilansu ładunków składu wszystkich stref razem.
- **Mieszanie**: świeżo wlana porcja to osobna strefa, wymieniająca się z resztą (szybciej przy mieszaniu i bąblach);
  reakcje biegną w każdej strefie — osad rodzi się tam, gdzie spotkały się roztwory.
- **Barwa**: ε w trzech pasmach (R, G, B), droga światła = średnica naczynia; wskaźniki: fenoloftaleina (pKa 9,4),
  wskaźnik uniwersalny (barwa z pH).

## Przelewanie

Źródło unosi się nad cel i obraca wokół dzióbka. Wydatek z przelewu przez krawędź Q = Cd·⅔·b·√(2g)·h^1,5
(h — wysokość lustra nad dzióbkiem); przechylenie rośnie, póki wydatek jest mniejszy niż ok. 25 ml/s. Struga
(LiquidKit) leci po torze balistycznym do otworu celu.

## Pokazy

Pasta do zębów dla słonia (scena startowa), wulkan z sody i octu, złoty deszcz, wodorotlenek i tlenek miedzi,
krew z żelaza i tiocyjanianu, miareczkowanie z fenoloftaleiną, magnez w kwasie solnym, chlorek srebra,
tęcza wskaźnika uniwersalnego, reakcja zegarowa, ekstrakcja jodu heksanem, węglowy wąż (cukier + kwas siarkowy), drożdże i woda utleniona, korek wystrzeli (MnO₂), CO₂ w wodzie wapiennej,
miareczkowanie z biuretą, destylacja barwnego roztworu, sączenie osadu, łuczywko (tlen, wodór, CO₂).

## Warunki w pracowni: temperatura i ciśnienie

- Suwaki „Pracownia” (w trybie gry — szuflada Czas i widok): temperatura powietrza −50…100 °C, ciśnienie 0,05…10 atm
  (skala logarytmiczna); obok — temperatura wrzenia wody przy tym ciśnieniu. Wartości w `js/behaviors/chem/env.js`
  (`ENV.T`, `ENV.P`), zapisane z ustawieniami laboratorium.
- Temperatura: nowe ciecze i kawałki metali mają temperaturę pracowni, naczynia, termometry, płyty mieszadeł
  i skropliny dochodzą do niej (stygnięcie i ogrzewanie przez ścianki); butelki na półkach przyjmują ją od razu.
  Szybkość i równowagi reakcji zależą od temperatury roztworu (jak dotąd), więc pośrednio od pracowni.
- Ciśnienie: wrzenie, gdy suma prężności par stykających się cieczy osiągnie ciśnienie pracowni (woda: ok. 69 °C przy
  0,3 atm, 121 °C przy 2 atm, 179 °C przy 10 atm); parowanie z powierzchni ∝ p_s/p (dyfuzja par w powietrzu);
  objętość gazów (bąble, piana, wydzielony gaz) z równania stanu przy ciśnieniu pracowni; CO₂ uchodzi z roztworu, gdy
  przesycenie przekroczy rozpuszczalność przy tym ciśnieniu; ułamek molowy par palnych = p/p_pracowni (granice
  wybuchowości); para w przestrzeni nad cieczą wypycha powietrze dopiero powyżej ciśnienia pracowni.
- Termostat palnika (okno palnika / karta palnika): temperatura docelowa 25–400 °C; czujnik to termometr włożony
  do naczynia na palniku albo, bez termometru, sonda w cieczy. Przy temperaturze docelowej zawór gazu się zamyka,
  1 °C niżej palnik zapala się znowu (regulacja dwupołożeniowa — temperatura waha się o ok. 1 °C). Zapalenie palnika
  przez użytkownika jest „zamiarem”; termostat tylko otwiera i zamyka gaz. Temperatury powyżej wrzenia się nie osiąga —
  ciecz wrze.
- Zamarzanie: woda krzepnie, gdy temperatura spadnie poniżej temperatury krzepnięcia roztworu — z aktywności wody
  (Schröder–van Laar, ΔfusH 6,01 kJ/mol; sól i etanol ją obniżają: NaCl 1 mol/dm³ ok. −3,6 °C). Ciepło krzepnięcia
  (333,6 kJ/kg) trzyma temperaturę na punkcie krzepnięcia, dopóki jest woda; lód to czysta woda, więc roztwór pod nim
  zatęża się i krzepnie coraz niżej. Lód pływa na wierzchu (mleczna warstwa), topnieje, gdy się ogrzeje. W panelu
  naczynia: masa lodu i temperatura krzepnięcia. W zimnej pracowni ciecz w butelce zamarza — nie da się jej wylać.
  Rtęć (−38,8 °C) i gal (29,8 °C) krzepną i topnieją jak dotąd (metals.js).
- Gradient temperatury w cieczy grzanej od dołu (palnik, płyta mieszadła): warstwa przy dnie gorętsza o q/(A·h)
  (h ≈ 800 W/(m²·K) bez mieszania, do ok. 4800 przy mieszaniu — szacunki rzędu wielkości), ale najwyżej o ok. 8 °C
  ponad wrzenie (wrzenie pęcherzykowe przy dnie — pęcherzyki pojawiają się, zanim zawrze cała ciecz); u góry ciepła
  ciecz z prądów konwekcyjnych (do ok. 4 °C). Mieszanie wyrównuje temperaturę, po zgaszeniu gradient zanika w kilka
  sekund; chemia liczy się ze średniej. Kamera termowizyjna pokazuje gradient na ściankach (shader z paletą w
  `thermal.js`, `tempOf` zwraca `{ T, grad, y0, y1 }`).

## Mikroskop

- Na lewym końcu stołu: mikroskop (obiektywy 4×, 10×, 40×, 100× immersyjny, okular 10×), szkiełko podstawowe
  i pipeta Pasteura (`js/labs/chemistry/scope.js`, modele w `instruments.js`).
- Pipeta: w panelu naczynia „Pipeta → mikroskop” — kropla 40 µl z powierzchni, ze środka albo z dna (z osadem:
  zasysa osad o objętości pozornej przy upakowaniu ok. 30 %). Masa jest zachowana: kropla ubywa z naczynia.
- Kropla na szkiełku jest zwykłą mieszaniną (chem.js): paruje (odkryta — całą powierzchnią, pod nakrywkowym — tylko
  brzegiem), reaguje, a gdy roztwór się zatęży — krystalizuje (np. NaCl w sześciany: rozpuszczalność z tablic CRC,
  dopisana do klasy soli dobrze rozpuszczalnych); osad opada na szkiełko.
- Okno okularu (klik w mikroskop, szkiełko albo przycisk „Mikroskop…”): cząstki z chemii kropli — pokrój i typowy
  rozmiar z `js/behaviors/chem/crystals.js` (PbI₂ — złociste sześciokątne blaszki, PbCl₂ i KNO₃ — igły, AgCl —
  kłaczki, wodorotlenki — galaretowate skupiska, CaCO₃ — romboedry, drożdże — komórki z pączkami, metale z wypierania —
  dendryty); liczba w polu widzenia z masy, gęstości i objętości cząstki (pole = 18 mm / powiększenie obiektywu);
  kryształy rosnące przy odparowaniu zachowują liczbę zarodków i rosną jak (masa)^(1/3). Ruchy Browna:
  D = kT/(6πηr), lepkość wody z temperatury. Głębia ostrości λ·n/NA² — cząstki poza płaszczyzną ostrości są
  rozmyte (śruba mikrometryczna). Obiektyw 100× bez olejku immersyjnego daje obraz nieostry i ciemny. Pod lampą UV —
  obraz fluorescencyjny (ciemne pole, świecąca ciecz, cząstki jako cienie). Pasek skali w µm.
- Większe struktury z procesów w kropli (`js/labs/chemistry/scope-field.js`; cząstki w układzie kropli, okular
  ogląda wycinek, stolik przesuwa się przeciąganiem obrazu):
  - zlepianie: osady koloidalne złożone z jednostek (ok. 0,6–4,5 µm, `prim` w crystals.js) sklejają się przy
    zetknięciu w ruchach Browna; skupiska z czasu od pobrania — Smoluchowski, średnio 1 + ½·k·N₀·t jednostek,
    k = 8kT/3η; skupisko porusza się jako całość (promień r·n^(1/1,8));
  - pierścień na brzegu odkrytej, wysychającej kropli: ułamek osadzony przy linii zwilżania 0,8·(1 − V/V₀) (linia
    przypięta), istniejące cząstki dryfują ku brzegowi; pod szkiełkiem nakrywkowym bez pierścienia;
  - pokrój kryształów z szybkości odparowania: wolno — płaskie ściany, szybciej (> 1/600 s⁻¹) — szkieletowe
    (schodkowe), bardzo szybko (> 1/120 s⁻¹) — dendryty i wachlarze igieł (progi — szacunki);
  - druzy: ok. 60 % nowych zarodków powstaje przy istniejących kryształach; liczba zarodków rośnie z przyrostem masy,
    starsze kryształy są większe (rozmiar ∝ √wiek, suma objętości = masa kryształów);
  - front krystalizacji: zarodki przy brzegu cieczy, który cofa się do środka (R·√(V/V₀), linia przerywana);
  - odkryta kropla paruje jak przy dyfuzji pary wokół płaskiej czaszy (dm/dt = 4·R·D·c_s).

## Lampa UV i fluorescencja

- Wybór „Lampa UV” (pasek u góry; w trybie gry — szuflada Czas i widok): UV-A 365 nm (latarka) albo UV-C 254 nm
  (lampa laboratoryjna). Pracownia gaśnie (światło dzienne, oprawy, dygestorium, niebo; płomienie świecą dalej),
  latarka w ręce przy kamerze świeci w stronę kursora. Snop jest nierównomierny (tekstura z gorącym środkiem,
  pierścieniem odbłyśnika i plamami) — ta sama tekstura daje plamę światła (SpotLight.map) i mnoży świecenie cieczy
  w każdym punkcie (`UVU` w `js/render/chem/liquid.js`).
- Co świeci i jak jasno — `js/behaviors/chem/fluo.js`: część światła pochłonięta przez fluorofory na drodze przez
  naczynie (1 − 10^(−Σεc·L)) × wydajność kwantowa / (1 + Σ K_SV·[Q]). Barwa — pasmo emisji wokół maksimum.
  - fluoresceina: formy z pH (pKa 2,08 / 4,31 / 6,43, Φ 0,18 / 0,30 / 0,37 / 0,93) — w kwasie gaśnie;
  - chinina: świeci tylko dikation (pKa 4,13, Φ 0,546) — w wodzie prawie nie, po zakwaszeniu jasno niebiesko;
    jony chlorkowe gaszą (K_SV 75 M⁻¹; jodek — szacunek 136 M⁻¹), więc kwas solny daje słabe świecenie, a siarkowy jasne;
  - rodamina B: Φ 0,31 w wodzie, 0,70 w etanolu (pośrednio z udziałem etanolu), pomarańczowa;
  - rozjaśniacz optyczny w płynie do naczyń (typu Tinopal CBS-X, ε z E1%) — niebieski; zawartość 0,1 g/L to szacunek;
  - nafta i olej roślinny (warstwy): słabo niebieskie — wartości efektywne to szacunki (mieszaniny);
  - ε przy 365 i 254 nm z PhotochemCAD 2 (chinina przy 254 nm — najbliższy punkt danych, 256 nm).
- Szkło borokrzemowe przepuszcza UV-A (ok. 0,9), a UV-C prawie wcale: przy 254 nm ciecz świeci tylko oświetlona przez
  otwór naczynia z góry (korek, szkiełko, chłodnica, zakorkowane butelki — nie).
- Nowe odczynniki (wkraplacze, „Wskaźniki i barwniki”): fluoresceina sodowa, siarczan chininy, rodamina B — po 1 g/dm³.
  Fluorofory są w śladowych ilościach jak wskaźniki: nie wchodzą do bilansu ładunków.
- Tablica pierwiastków: przy jonach, które świecą pod UV (lantanowce, uranyl, Mn²⁺, Cr³⁺, Cu⁺ w ZnS, Tl⁺ w NaI),
  wiersz „Pod UV” z położeniem emisji, barwą i warunkami (`js/models/atoms/fluorescence.js`).
- API: `ChemApi.uv(365 | 254 | 0, x, y)` (x, y — kursor we współrzędnych −1…1), `ChemApi.fluo(id, lam)`.

## API

`ChemApi`: `demo(id)`, `step(i)`, `add(glassId, x, z)`, `list()`, `select(id)`, `reagent(id, klucz, ilość)`,
`fill(id, klucz, ml)` (bez animacji), `pour(z, do, ml)`, `heat(id, on)`, `burner({ on, gas, air })`,
`flameTest(sól)`, `stir(id)`, `speed(x)`, `busy()`, `wait(sekundy)`, `state(id)`, `view(target, dist, yaw, pitch)`,
`stand(x, z, [{ kind, h, yaw }])`, `burette(x, z)`, `hold(stand, i, id)`, `att(stand, i, { h, yaw })`, `thermo(id)`,
`reading(id)` (termometr, biureta, ciśnienie), `stopper(id, 'plug' | 'tube' | null, do)`, `tap(id, otwarcie)`, `save()`, `clear()`, `stirrer(x, z, obroty, grzanie)`, `setStirrer(id, { speed, heat })`, `stirTop(id)`, `place(id, x, y, z)`, `condenser(id, 'distill' | 'reflux' | null, do)`, `receiver(id)`,
`funnelIn(lejek, naczynie)`, `splint('light' | 'blow' | 'test', id)`, `head(id)`, `info(id)`,
`metal(id, 'Li' | 'Na' | 'K' | 'Ca' | 'Mg' | 'Al' | 'Zn' | 'Fe' | 'Cu' | 'Ga' | 'Hg', gramy, zNaczynia?)` (pęseta albo pipeta z animacją), `metals(id)` (kawałki:
masa, temperatura, faza, stan, płomień, wydzielanie H₂; tlenki, opary rtęci), `electro({ mode: 'galvanic' | 'electrolysis', a, b, ka, kb, closed, v, kc, kn, U })` (składa stanowisko), `cell()` (U, I, SEM, ładunek, reakcje elektrodowe, masy elektrod), `filings(gramy)` (opiłki w płomień), `sparks()` (liczba ziaren, płonące), `sep()` (statyw z rozdzielaczem), `shake(id)`, `drain(id, tylkoWoda)`, `rack(x, z, n)` (stojak z n probówkami), `hood({ fan, sash })`, `air()` (stężenia w pracowni).

Dodane 2026-12-09: `uv(365 | 254 | 0, x, y)` (lampa UV, kursor −1…1), `fluo(id, lam)` (jasność i barwa fluorescencji),
`env(T, P)` (warunki pracowni; zwraca też temperaturę wrzenia wody), `thermostat(on, T)`, `clearAll()`,
`scope` (`suck(naczynie, 'top' | 'mid' | 'bottom')`, `drop()`, `cover(on)`, `stage(on)`, `obj(i)`, `focus(0–1)`, `oil(on)`,
`pan(x, y)`, `run(sekundy)`, `open()`, `close()`, `state()`, `reset()`), `cam(x, y, z, dist, yaw, pitch)`,
`shadows()` (ile razy liczono cienie), `merged()` (scalanie mebli), `_stage` (renderer, scena — do testów).

## Do zrobienia (propozycje)

- Laboratorium naukowe (osobne): tylko substancje i reakcje zgodne z rzeczywistością, wyliczenia krok po kroku,
  jedno doświadczenie z podglądem reakcji i obliczeniami. Przedtem: badanie, czy mieszanki pierwiastków i związków
  (pierwiastek–związek, pierwiastek–pierwiastek, związek–związek) dają prawidłowe reakcje i produkty.

- Wskaźnik z czerwonej kapusty.
- Palność etanolu (pary nad gorącym albo płonącym metalem, przy palniku), amalgamaty (sód w rtęci), metal na rtęci
  pływający, osad rtęci na chłodnych ściankach probówki, pokaz „litowce w wodzie z fenoloftaleiną”.
- Aktualizacja Three.js r186 → r187 (najpierw w GameLaboratory).
- Krzepnięcie cieczy organicznych (kwas oleinowy ok. 13 °C, olej, nafta, olej parafinowy).
- Wymiana ciepła przez ściankę zależna od mieszania; piana i zawiesina liczone na karcie (stan w teksturze).
