# Zamknięte terrarium w słoiku

Strona: `labs/terrarium.html`. Kod: symulacja `js/behaviors/terrarium/terrarium.js` (bez Three.js, da się
testować w node), obraz `js/models/terrarium/terrarium-mesh.js`, laboratorium `js/labs/terrarium/terrarium.js`,
wygląd `ui/pages/terrarium.css`. Doktor: `python3 tools/doctor.py terrarium/`.

Właściciel, 2026-12-21: „jak labo chemiczne, wybierasz zawartość, generuje się wnętrze, rośliny, ekosystem; słoik stoi
na stole, obserwujesz z pierwszej osoby z poziomu zakrętki, lekko patrzysz w dół”. Zakres: budowa warstw, obieg wody,
tlen i CO₂, życie w czasie, trochę wody.

Rośliny: właściciel ich nie wybrał. Przyjęto mech poduszkowy, małą paproć (zanokcica skalna, *Asplenium trichomanes*)
i fitonię (*Fittonia albivenis*). Rosiczkę pominięto: potrzebuje innego podłoża i owadów.

## Sterowanie

- Przeciąganie myszą: rozglądanie się z miejsca.
- A / D: obejście słoika dookoła.
- W / S: bliżej / dalej.
- Kółko: przybliżenie (kąt widzenia).
- Oczy są 2,5 cm nad zakrętką. Widok pada lekko w dół, na środek wnętrza.
- Okno **Zawartość**: słoik (0,5 / 1 / 3 l); keramzyt (mm); woda wlana do drenażu (ml); węgiel drzewny (mm); separator
  (włóknina); podłoże (torf z kokosem, kokos, ziemia ogrodowa); grubość i wilgotność podłoża; mech (pokrycie); liczba
  paproci, fitonii, skoczogonków, równonogów i kamieni; zakrętka (szczelna, nieszczelna, zdjęta); światło (okno
  północne, okno południowe, lampa LED: PPFD, długość dnia); temperatura pokoju w dzień i w nocy. „Załóż terrarium”
  generuje wnętrze od nowa. „Inne ułożenie” zmienia ziarno, a z nim miejsca roślin, kamieni i kępek mchu.
- Okno **Pomiary**: godzina; światło; temperatury pokoju, ziemi i szkła; wilgotność i punkt rosy; CO₂, O₂; woda
  w ziemi, w drenażu, na szkle i ile spłynęło; masa roślin, liczba liści, skoczogonki, równonogi, opadłe liście,
  pleśń. Wykresy obejmują 2 doby, tydzień, 30 dni albo całość.
- Pasek: pauza i tempo czasu (1 s/s — zwykły czas, 1 min/s … 1 tydzień/s).
- **Otwórz / Zamknij zakrętkę** (właściciel, 2026-12-21): zakrętkę można zdjąć i założyć w trakcie. Zdjęta wymienia
  powietrze z pokojem ze stałą czasową 30 minut. Po założeniu zakrętka jest zakręcona tak, jak w zawartości (szczelnie
  albo nieszczelnie; jeśli w zawartości była zdjęta — szczelnie). Ustawienie w zawartości się nie zmienia.
- **Podlej** (właściciel, 2026-12-21): 5, 10, 20 albo 50 ml wody na ziemię (`waterTerrarium` w symulacji). Nadmiar
  ponad pojemność polową ścieka do drenażu w kolejnych krokach. Bilans wody liczy dolaną wodę; w pomiarach widać
  „Dolano (razem)”.
- **Nakarm** (właściciel, 2026-12-22): 20, 50, 100 albo 200 mg (sucha masa) suszonych opadłych liści na ziemię
  (`feedTerrarium`) — naturalny pokarm dżdżownic, ślimaków i równonogów (martwe szczątki roślin), korzysta z nich też
  pleśń. Bilans węgla liczy dodany węgiel; w pomiarach „Dokarmiono (razem)”. Wynik modelu: w szczelnym słoiku węgiel
  z pokarmu zostaje w środku — przy 100 mg na tydzień CO₂ dochodzi do ok. 20 %, tlen spada do kilku procent
  i dżdżownice giną od CO₂; ślimaki przybierają na wadze. Zdjęta zakrętka wyrównuje CO₂ z pokojem w ok. pół godziny.

## Model

Przedziały: powietrze (para wodna, O₂, CO₂), ziemia (woda, węgiel łatwo rozkładalny, ciepło), woda w drenażu,
skropliny (8 pasów ścianki od góry do dołu i spód zakrętki), rośliny (sucha masa), opadłe liście, pleśń, skoczogonki,
równonogi. Krok symulacji to najwyżej 15 minut. Bilans węgla i wody jest zamknięty (test: dryf węgla 0,0000 %, wody
ok. 0,03 g na 168 g po roku).

### Woda

- **Prężność pary nasyconej**: wzór Magnusa, e = 610,94·exp(17,625·T/(T + 243,04)) (Alduchov, Eskridge 1996).
- **Para w powietrzu**: stan quasi-ustalony. Powietrze w słoiku mieści kilkanaście miligramów pary, a wymiana
  z powierzchniami trwa sekundy. Gęstość pary jest więc liczona tak, żeby strumienie z ziemi, liści, pasów szkła,
  zakrętki i nieszczelności się równoważyły (bisekcja).
- **Wymiana masy**: analogia Chiltona–Colburna, h_m = h / (ρ·c_p·Le^(2/3)). Przyjęto h wewnątrz 3 W/(m²K),
  na zewnątrz 9 W/(m²K) (założenia: konwekcja swobodna).
- **Szkło**: temperatura ustalona między wnętrzem a pokojem, z ciepłem skraplania. Nocą pokój się ochładza, szkło
  jest chłodniejsze od ziemi i zbiera rosę.
- **Liście**: przewodność aparatów szparkowych 0,01–0,15 mol/m²/s zależnie od światła (założenie), szeregowo z warstwą
  przyścienną.
- **Krople**: pokrycie szkła ok. 55 % (kondensacja kroplowa, Beysens). Średni promień kropli wynika z masy wody na m².
  Kropla zjeżdża, gdy m·g > w·γ·(cos θr − cos θa) (Furmidge 1962). Przyjęto θa 40°, θr 15° (szkło, założenie)
  i γ 0,072 N/m. Daje to promień krytyczny ok. 2,7 mm i masę ok. 0,19 kg/m², ponad którą woda spływa do pasa niżej,
  a z najniższego na brzeg ziemi. Ze spodu zakrętki kapie przy połowie tej masy (spód poziomy, założenie).
- **Drenaż**: woda ponad pojemność polową ziemi ścieka do keramzytu (pory 40 %, założenie). Bez separatora ziemia
  podsiąka wodą z drenażu.
- **Woda w procesach**: fotosynteza wiąże, a oddychanie oddaje 1 H₂O na 1 CO₂.

### Ciepło i światło

- Ziemia (z wodą i keramzytem) pochłania 85 % światła (założenie), oddaje ciepło przez szkło i dno i traci je przez
  parowanie.
- Pokój: temperatura sinusoidalna między dniem a nocą, najcieplej o 15:00.
- **Światło**:
  - Okno: PPFD w południe razy sinus od wschodu do zachodu.
  - Lampa: PPFD stałe przez ustawione godziny.
  - Moc: LED ok. 4,6 µmol/J; słońce 4,57 µmol/J PAR, przy PAR ok. 45 % promieniowania.
  - Mgła na szkle zabiera 10 % światła (założenie).
- **Obraz**: natężenie światła na słoiku ok. 54 lx na µmol/m²/s dla światła dziennego i 70 dla LED (szacunki).
  Ekspozycja dopasowuje się jak wzrok (do ×25 nocą). Odbicia pokoju na szkle są jasne jak pokój (w południe przy oknie
  północnym 1, nocą prawie zero). Poniżej ok. 10 lx obraz traci barwy i chłodnieje (widzenie pręcikowe — przybliżenie,
  założenie).

### Węgiel: fotosynteza i oddychanie

- **Tlen**: oddychanie tlenowe (ziemia, rozkład opadłych liści, pleśń, zwierzęta, ciemne oddychanie roślin) ograniczone
  czynnikiem Michaelisa–Menten jak w modelu DAMM (Davidson i in. 2012): O₂ / (O₂ + K), unormowanym do 1 przy 20,95 %.
  K = 2 % O₂ w powietrzu słoika (założenie — wartości do zacytowania nie znalazłem). Rozkład beztlenowy (fermentacja,
  metan) nie jest liczony. Zwierzęta poniżej 2 % O₂: połowa ginie w ciągu 2 dni (założenie; ślimaki z rodzaju *Helix*
  znoszą 24–48 h bez tlenu, obniżając metabolizm).

- **Liście paproci i fitonii**: A = Amax·I/(I + Ik)·fCO₂·fT − Rd.
  - Rośliny cienia: Amax 0,6–5,2 µmol/m²/s, punkt kompensacji świetlnej 4–6,5 µmol/m²/s (Zotz, Winter 2001).
  - Przyjęto: paproć Amax 2,5, Ik 60, Rd 0,25; fitonia Amax 3, Ik 80, Rd 0,3 µmol/m²/s.
  - Powierzchnia liści = masa · udział liści / LMA. Paproć: LMA 35 g/m², udział 0,5; fitonia: LMA 25 g/m², udział 0,6
    (założenia).
- **Mech**: fotosynteza i oddychanie liczone na masę. Pomiary: fotosynteza netto 0,25–2,65 mg CO₂/g/h, oddychanie
  0,24–0,57 mg CO₂/g/h w 15 °C (Skre, Oechel 1981). Przyjęto 1,5 i 0,25 mg/g/h, Ik 40 µmol/m²/s (kompensacja
  świetlna mchów 3–20). Mech wysycha przy wilgotności poniżej ok. 90 % (założenie).
- **CO₂**: punkt kompensacji C₃ ok. 50 ppm przy 21 % O₂ (Tolbert i in. 1995). Półnasycenie 400 ppm ponad punkt to
  założenie; fCO₂ = 1 przy 400 ppm. W jednym kroku rośliny nie zabiorą więcej CO₂, niż jest w powietrzu ponad punkt
  kompensacji.
- **Temperatura**: optimum ok. 22 °C (założenie); oddychanie z Q10 = 2.
- **Wzrost**:
  - Wydajność 0,75 (25 % asymilacji idzie na oddychanie wzrostowe); sucha masa to 45 % węgla.
  - Liście starzeją się: paproć i mech przez ok. rok lub dwa, fitonia przez ok. pół roku (założenia).
  - Pełny słoik hamuje przyrost (ok. 25 kg suchej masy na m³ wnętrza — założenie).
  - Korona: promień = 4,5 cm (paproć) lub 4 cm (fitonia) razy (masa / 1 g)^(1/3) (założenie). Pod koronami cień
    liści (prawo Beera, k = 0,7); mech pod koronami dostaje światło z boku przez szkło.
- **Podłoże**:
  - Oddychanie na starcie (mg C-CO₂ na kg suchej masy na dobę): torf z kokosem 46, kokos 83, ziemia ogrodowa 20
    (pomiary inkubacyjne podłoży: torf irlandzki 16, torf 25, kokos 83 — Grunert i in. 2016,
    [PMC4835575](https://pmc.ncbi.nlm.nih.gov/articles/PMC4835575/)).
  - Część łatwo rozkładalna maleje (0,02 /dobę, założenie). Reszta to powolny rozkład 5 mg C/kg/dobę (założenie).
  - Wpływ wilgotności i temperatury (Q10 = 2).
- **Opadłe liście**: rozkład bakteryjny 0,005 /dobę (założenie).
- **Pleśń**: rośnie na opadłych liściach przy wilgotności > 80 % (założenie), najwyżej 1,5 /dobę, wydajność 0,4.
  Obumarła grzybnia wraca do szczątków (0,05 /dobę).
- **Skoczogonki** (*Folsomia candida*):
  - Jedzą grzybnię, 2 µg na osobnika na dobę (założenie).
  - Cykl jajo–jajo ok. 25 dni w 20 °C (Fountain, Hopkin 2005), stąd r maks. ok. 0,12 /dobę.
  - Rozród staje w suchszej ziemi (poniżej 70 % pojemności polowej, założenie).
  - Bez pokarmu giną.
- **Równonogi**: jedzą opadłe liście, ok. 5 % masy ciała (50 mg) na dobę (założenie).
- **Iloraz oddechowy i fotosyntetyczny**: 1, czyli O₂ zmienia się o tyle, o ile CO₂.
- **Zakrętka**:
  - szczelna: bez wymiany powietrza;
  - nieszczelna: wymiana z pokojem ze stałą czasową 20 dni;
  - zdjęta: 30 minut (założenia).
  - Pokój ma 450 ppm CO₂ i wilgotność 50 %.

### Obraz

- **Słoik**: obrót przekroju ścianki (dno, walec, bark w górnych 15 % części walcowej, szyjka z gwintem). Szkło jak
  w laboratorium chemicznym GameLaboratory (`glassMat`). Zakrętka z blachy: radełkowana, z uszczelką; zdjęta leży na stole.
- **Warstwy**:
  - keramzyt: kulki 8–16 mm przy szkle;
  - woda w drenażu: poziom z objętości wody i porów;
  - węgiel, separator;
  - podłoże ciemnieje, gdy jest mokre.
- **Kamienie**: RockKit.
- **Liczby na obrazie z symulacji**:
  - mech: pokrycie = masa / (pole dna · 0,25 kg/m² · 0,6), kępki dokładane od miejsca posadzenia;
  - paproć: liczba liści = powierzchnia liści / pole listków jednego liścia (ten sam wzór, którym liść jest rysowany),
    listki okrągłe parami, liść do 1,6 promienia korony;
  - fitonia: liczba liści = powierzchnia liści / pole liścia (elipsa ok. 2 cm × 1,3 cm, rośnie z masą^(1/3)), liście
    naprzeciwległe, pary skrzyżowane, białe nerwy;
  - barwa liści z bilansu (żółkną, gdy roślina traci masę);
  - opadłe liście: ok. 3 mg na kawałek;
  - pleśń: kolonia od 0,5 mg;
  - skoczogonki: do 400 widocznych, skaczą co minutę;
  - równonogi: do 30.
- **Skropliny**: shader na wewnętrznej ściance i pod zakrętką. Pięć warstw kropel o promieniach 0,12 mm · 2,2^i.
  Kropla jest w komórce, gdy średni promień z symulacji do niego dochodzi; środki są rozrzucone w obrębie komórki
  i sąsiadów (bez siatki). Krople mniejsze niż ok. 1,5 piksela rysowane są jako mgiełka (średnie pokrycie). Kropla to
  soczewka: ciemny brzeg, jaśniejszy środek, odblask od głównego światła.
- **Łączenie i spływanie kropel** (właściciel, 2026-12-22: „żeby krople się łączyły i spływały”):
  - Warstwy liczone od największych kropel. Promień kropli rośnie z masą wody aż do rozmiaru jej warstwy; potem pojawia
    się warstwa większa. Wokół dużej kropli (do 1,5 jej promienia) małych nie ma: zebrała je, łącząc się z sąsiadkami.
  - Gdy symulacja przesuwa nadmiar wody z pasa szkła niżej (masa ponad HOLD), obraz liczy, ile to kropel o promieniu
    krytycznym (masa jednej kropli: ρ·π·R³·f(θ)/3, ok. 2,7 mm). Tyle kropel rusza w dół z tego pasa (do 16 naraz).
  - Spływająca kropla jest wydłużona w dół i zbiera po drodze wszystko w pasie swojej szerokości: zostaje czysty ślad
    (maska kąt × wysokość). Kropelki w śladzie odrastają z szybkością skraplania na szkle: pełny rozmiar przy masie HOLD.
  - Ruch spływania: ok. 5 mm/s w czasie ekranu (założenie). W czasie symulacji, przy przyspieszeniu, byłby niewidoczny.
- **Oparcie o szkło** (właściciel, 2026-12-22: „roślina opiera się liśćmi o brzeg słoika — obliczeniami, nie sztucznie,
  ale i nie w pełni fizycznie”):
  - Liść paproci i łodyżka fitonii to łańcuch odcinków o stałej długości od nasady. Odcinek, który wszedłby w szkło albo
    pod zakrętkę, ślizga się po ściance: składowa w stronę szkła jest usuwana, długość zostaje.
  - Następne odcinki startują z nowego położenia w swoim pierwotnym kierunku, więc liść układa się wzdłuż szkła.
  - Listek (blaszka) jest sztywny: gdy wchodzi w szkło, obraca się wokół nasady, aż leży wzdłuż ścianki (pod zakrętką —
    płasko pod nią). Gdy nasada jest tuż przy szkle, cały listek przesuwa się o tyle, ile wystaje. Kształt się nie
    zgniata.
  - Ścianka: promień wnętrza z profilu słoika (walec, bark, szyjka) minus 1,2 mm (szkło z kroplami).
  - Bez sił i sprężystości: to geometria, nie fizyka.

### Dżdżownice i ślimaki

Właściciel, 2026-12-22: „dżdżownica i ślimak”, „samiec i samica — chodzi o wygląd, nie muszą kopulować”, „pełny
research”, potem: „nie ma samca i samicy — niech będą po dwa identyczne z drobnymi naturalnymi różnicami”. Oba gatunki to
obojnaki. Osobniki w słoiku są prawie jednakowe: dżdżownice różnią się masą (±15 %), ślimaki są z jednej odmiany muszli
(barwa, pasy, warga — z ziarna) i różnią się masą (±10 %) oraz odcieniem ciała (±0,05). Rozmnażanie nie jest liczone. Każdy osobnik ma bilans: jedzenie → przyswojenie → oddychanie → wzrost albo spalanie ciała. Węgiel i woda ciała
są w bilansach słoika; martwe ciało idzie do opadłych liści, woda z niego do ziemi.

**Dżdżownica kompostowa (*Eisenia fetida*)**

- **Masa**: dojrzała 0,29–0,40 g, przedklitelarna 0,21–0,28 g (C. R. Biologies 2006). Przyjęto: na starcie 0,35 g ±15 %,
  siodełko od 0,28 g, najwyżej 0,6 g (założenie).
- **Woda**: 78–88 % masy (Subramaniam i in.), przyjęto 83 %.
- **Oddychanie**: ok. 120 µl O₂/g/h w 15 °C (zależność ogólna dla dżdżownic — Šustr, Pižl 2009). U *E. fetida* od 0 do
  20 °C rośnie, w 20–25 °C stoi w miejscu (Q10 ≈ 1), wyżej znów rośnie (Physiol. Zool. 1979). Przyjęto Q10 = 2 do 20 °C,
  plateau 20–25 °C, Q10 = 2 powyżej.
- **Jedzenie**: zjada 50–100 % masy ciała na dobę (UC ANR). Przyjęto 50 % jako mokry pokarm; sucha masa pokarmu to
  20 % (założenie). Trawi ok. 40 % (Jager i in. 2003, *E. andrei*).
  - Najpierw opadłe liście i pleśń (wspólne z ślimakami).
  - Gdy brakuje: samo podłoże. Przyswajalna jest tylko część łatwo rozkładalna (C_lab / cały węgiel podłoża; podłoże
    to ok. 45 % węgla — założenie). W torfie dżdżownice bez pokarmu tracą na wadze (BES, „Factors affecting the
    longevity of earthworms stored in peat”).
  - Odchody z liści (koprolity) zasilają węgiel łatwo rozkładalny ziemi.
- **Warunki**:
  - Temperatura: najlepiej 18–25 °C (Hartenstein 1982). Liniowo do zera przy 5 i 35 °C (założenie).
  - Wilgotność: najlepsza 70–85 % wody w podłożu organicznym (Soil Biol. Biochem. 1980). Miarą jest θ/θ_fc: 0,5 — nie
    żerują, 0,8 i więcej — pełne żerowanie (założenie).
  - pH: poniżej 5 i powyżej 9 giną w ciągu tygodnia, optimum ok. 7 (Soil Biol. Biochem. 1980). Żerowanie liniowo od pH
    5 do 7 (założenie). pH podłoży: torf z kokosem 5,8 (podłoże wapnowane do zalecanego 5,4–6,2 — NCSU), kokos 6,0
    (5,5–6,8 — Horiba), ziemia ogrodowa 6,5 (założenie).
  - CO₂: LC50 17,8 % po 14 dniach i 26,4 % po 7 dniach (Zhao i in.). Z tych dwóch punktów ryzyko rośnie wykładniczo;
    poniżej 10 % nie liczone (poza zakresem badania — założenie). CO₂ od 0,4 % hamuje oddychanie (Physiol. Zool. 1979),
    o ile — nie podano, więc nie liczone (okno pomiarów o tym mówi).
- **Wzrost**: wydajność 0,75 jak u roślin (założenie). Ciało ponad 0,6 g tylko oddycha.
- **Śmierć**: gdy masa spadnie poniżej połowy największej (głód — założenie), od CO₂ (wyżej) i od pH < 5.
- **Wygląd**:
  - długość 26–130 mm, średnica 2–4 mm, 60–120 segmentów (Plazi: Farhadi i in. 2013; ELTE);
  - ciemniejsze segmenty z jaśniejszymi pasami między nimi (Plazi), żółtawy ogon (Wikipedia);
  - siodełko na segmentach ok. 26–32 (Plazi 27–32; ELTE (24)25–32), tylko u dorosłych;
  - na obrazie: 100 segmentów, długość 65 mm · (m/0,35 g)^(1/3), średnica 3,2 mm w tej samej skali (objętość zgodna
    z masą);
  - dżdżownica przy szkle, w górnej warstwie ziemi (gatunek przypowierzchniowy): w ścianie ziemi przy szkle jest otwór
    w kształcie jej ciała (shader), więc widać ją przez szkło;
  - ruch tylko na obrazie: ok. 3 cm/h, gdy żeruje (założenie).

**Wstężyk gajowy (*Cepaea nemoralis*)**

- **Muszla**: 18–25 mm szerokości, 12–22 mm wysokości, 4,5–5 skrętów (AnimalBase). Sucha masa 0,43–0,72 g (ADW).
  Węglanu muszli nie ma w bilansie węgla.
- **Ciało**: z danych ADW (125 mg pokarmu tygodniowo to 59,5 mg na 1 g suchej tkanki na dobę) sucha tkanka dużego
  ślimaka to ok. 0,3 g. Przyjęto 1,5 g świeżej tkanki, 80 % wody (założenie).
- **Jedzenie**: 59,5 mg pokarmu na 1 g suchej tkanki na dobę (Richardson 1975 → ADW); spożycie rośnie z temperaturą
  w zakresie 5–20 °C (Richardson 1975), przyjęto Q10 = 2 do 20 °C.
  - Żeruje nocą (Richardson 1975): dobowa porcja w nocy, noc liczona jako połowa doby (założenie).
  - Dieta to głównie martwe szczątki roślin (Oecologia, badania w naturze). W odchodach ok. 9 % świeżych roślin
    (badanie zmienności diety). W słoiku: 9 % ze świeżych liści roślin (po równo z ich masy), reszta z opadłych liści
    i pleśni. Gdy szczątków brakuje, je mniej (bez przechodzenia na żywe rośliny — założenie).
  - Przyswaja 30–44 % martwych liści i 71–73 % świeżych (sałata; Richardson 1975). Przyjęto 37 % i 72 %.
- **Oddychanie**: metabolizm podstawowy 0,134 cm³ O₂/g/h, zakres 0,014–0,251 (ADW). Przyjęto: żeruje — 0,134;
  odpoczywa (dzień, wilgotno) — połowa (założenie); uśpienie (sucho) — 0,014 (dolna granica zakresu); na gram świeżej
  tkanki, Q10 = 2 od 20 °C.
- **Aktywność**: w naturze po 5 dniach bez deszczu aktywność populacji spada o 90 % (Richardson 1975). W słoiku:
  wilgotność < 75 % — uśpienie, ≥ 85 % i noc — żer, poza tym odpoczynek (progi — założenie).
- **Śmierć**: poniżej połowy największej masy ciała (głód — założenie). Muszla zostaje na ziemi.
- **Wygląd**:
  - tło muszli żółte, różowe albo brązowe, do pięciu ciemnobrązowych pasów (zapis 12345 — pasy od góry; Cain,
    Sheppard 1950; Cook 1970);
  - jedna odmiana na słoik, losowana z częstości; częstości w próbie z wydm belgijskich: 00300 — 38,9 %, 00000 — 20,2 %, kolejne 12345 (De Smet 1982). Przyjęto
    pasy: 00300 39 %, 12345 31 %, 00000 20 %, 00345 i 10345 po 5 %; tło: żółte 60 %, różowe 30 %, brązowe 10 %
    (założenie — częstości zmieniają się między populacjami);
  - warga zwykle ciemnobrązowa, rzadko biała (95 % / 5 % — założenie);
  - ciało od jasnoszarego do czarnego (Cain, Sheppard 1952);
  - kształt muszli: rurka na spirali logarytmicznej, promień 2× na skręt, rurka 0,92 promienia spirali, oś opada
    o 1,8 promienia, 4,75 skrętu (założenia, dobrane do wymiarów: wysokość ok. 0,7 szerokości);
  - w ruchu muszla leży na nodze: brzeg otworu na 0,25 wysokości nogi, otwór nad środkiem nogi (noga wychodzi z otworu);
  - ciało: noga 1,4 szerokości muszli, górne czułki z oczami ok. 0,45, dolne 0,15 szerokości (założenia z proporcji);
  - ruch: 0,826 cm na dobę w terenie (ADW) — tylko nocą, gdy żeruje; za dnia i w uśpieniu ciało schowane w muszli
    (muszla leży otworem w dół);
  - skóra (właściciel: „powierzchnia skóry PBR, wilgotna”): śluz jako gładka warstwa wierzchnia (clearcoat), pod nią
    półmatowa skóra. Ślimak ma guzki z bruzdami ok. 1,5 mm liczone w shaderze z położenia na ciele (komórki Woronoja
    3D, bez UV). Dżdżownica ma bruzdy między segmentami z geometrii i drobne zmarszczki z mapy normalnych.

## Ograniczenia

- **Wynik symulacji**: w szczelnym słoiku przy oknie północnym CO₂ rośnie do dziesiątek tysięcy ppm. Przewaga
  oddychania podłoża (świeży torf z kokosem) nad fotosyntezą roślin cienia jest wynikiem modelu. Przy lampie 200 µmol
  przez 14 h CO₂ trzyma się ok. 300–10 000 ppm. Relacje z doświadczeń mówią o CO₂ ponad 40 000 ppm i obumarłych
  roślinach w zamkniętym słoiku oraz o siewkach, które ginęły ponad 10 000 ppm. **Szkodliwość wysokiego CO₂ dla roślin
  nie jest liczona**: okno pomiarów tylko ostrzega ponad 10 000 ppm.
- **O₂**: nie wpływa na fotosyntezę (fotooddychanie, zależność punktu kompensacji od O₂/CO₂ — Tolbert). Ogranicza
  oddychanie (wyżej), ale bez rozkładu beztlenowego.
- **Zwierzęta**:
  - Masa skoczogonków i równonogów nie jest liczona w bilansie węgla. Zjedzone przez nie wraca jako CO₂.
  - Dżdżownice i ślimaki się nie rozmnażają (właściciel: tylko para dla wyglądu).
  - Oddychanie dżdżownic przy pokarmie bywa o 39 % mniejsze (Mitchell 1979) i spada przy głodzie (Świątek, Bednarska
    2019). Tu jest stałe, więc głodzone giną szybciej niż w naturze.
  - Wapń na muszlę nie jest liczony.
  - W 1 l z dwoma ślimakami i dwiema dżdżownicami po kilku miesiącach zwierzęta głodują. To wynik modelu: liści opada
    kilka mg na dobę, a para potrzebuje więcej. Nie ma dokarmiania.
- **Grzyby**: pleśń to jedna pula, bez gatunków i bez zarodników z zewnątrz.
- **Woda**: ruch wody w ziemi to jedna warstwa, bez profilu wilgotności. Krople na szkle nie spływają widocznymi
  strugami: pas oddaje nadmiar od razu.
- **Kształt słoika**: objętość w symulacji to walec i szyjka, bez barku.
- **Stan**: nie jest zapisywany. Po przeładowaniu strony terrarium zakłada się od nowa z zapisanych ustawień.

## Źródła

- Alduchov O. A., Eskridge R. E. (1996). Improved Magnus form approximation of saturation vapor pressure. J. Appl.
  Meteorol. 35, 601–609.
- Beysens D. (1995). The formation of dew. Atmos. Res. 39, 215–237.
- Furmidge C. G. L. (1962). Studies at phase interfaces I. The sliding of liquid drops on solid surfaces. J. Colloid
  Sci. 17, 309–324.
- Tolbert N. E., Benker C., Beck E. (1995). The oxygen and carbon dioxide compensation points of C3 plants. PNAS 92,
  11230–11233.
- Zotz G., Winter K. (2001, Plant Biology): fotosynteza epifitów cienia (Amax, kompensacja świetlna).
- Skre O., Oechel W. C. (1981). Moss functioning in different taiga ecosystems in interior Alaska. Oecologia 48,
  50–59.
- Grunert O. i in. (2016): oddychanie podłoży ogrodniczych w inkubacji
  ([PMC4835575](https://pmc.ncbi.nlm.nih.gov/articles/PMC4835575/)).
- Šustr V., Pižl V. (2009). Oxygen consumption of the earthworm species *Dendrobaena mrazeki*. Eur. J. Soil Biol. 45,
  478–482.
- Thermal acclimation and compensation of respiratory oxygen uptake in an earthworm, *Eisenia foetida* (1979). Physiol.
  Zool. 52(4), 542–548.
- Physicochemical requirements in the environment of the earthworm *Eisenia foetida* (1980). Soil Biol. Biochem.
- Hartenstein R. (1982). Metabolic parameters of the earthworm *Eisenia foetida* in relation to temperature. Biotechnol.
  Bioeng. 24.
- Jager T. i in. (2003). Feeding activity of the earthworm *Eisenia andrei* in artificial soil.
- Zhao C., Ma J., Xue L. Toxic effects of CO₂ leakage from geological storage on earthworms (SSRN 3819140).
- Factors affecting the longevity of earthworms stored in peat (British Ecological Society, Applied Ecology Resources).
- C. R. Biologies (2006), doi 10.1016/j.crvi.2006.08.001 — masy dojrzałych i młodych *E. fetida*.
- Subramaniam D. i in. — woda w tkankach *E. fetida* 78–88 % (IOPscience).
- Świątek Z. M., Bednarska A. J. (2019), doi 10.1007/s11356-019-05753-3.
- Mitchell M. J. (1979). Functional relationships of macroinvertebrates in heterotrophic systems (AGRIS).
- UC ANR — vermicomposting: *Eisenia fetida* zjada 50–100 % masy ciała na dobę.
- Farhadi Z., Malek M., Elahi E. (2013). Zootaxa 3670(4), 440–448 (Plazi: *Eisenia fetida*); ELTE: *Eisenia foetida*.
- NCSU — wapnowanie podłoży torfowych (zalecane pH 5,4–6,2); Horiba — pH włókna kokosowego.
- Richardson A. M. M. (1975). Food, feeding rates and assimilation in the land snail *Cepaea nemoralis* L. Oecologia 19,
  59–70; Energy flux in a natural population of the land snail *Cepaea nemoralis* L. Oecologia 19, 141–164.
- Animal Diversity Web: *Cepaea nemoralis* (masa muszli, spożycie, metabolizm, ruch).
- AnimalBase (Uniwersytet w Getyndze): *Cepaea nemoralis* (wymiary, skręty).
- De Smet W. H. O. (1982). Shell colour and banding polymorphism in *Cepaea nemoralis* from the Belgian coastal dune
  region. Biol. Jb. Dodonaea 50, 182–201.
- Cain A. J., Sheppard P. M. (1950, 1952). Heredity — barwy i pasy muszli, barwa ciała.
- Davidson E. A., Samanta S., Caramori S. S., Savage K. (2012). The Dual Arrhenius and Michaelis–Menten kinetics model
  for decomposition of soil organic matter at hourly to seasonal time scales. Global Change Biology 18, 371–384.
- Anoxic survival in *Helix aspersa* (University of Cambridge, 2007); Helix pomatia — hemolimfa w beztlenowości do 45 h.
- Fountain M. T., Hopkin S. P. (2005). *Folsomia candida* (Collembola): a „standard” soil arthropod. Annu. Rev.
  Entomol. 50, 201–222.

## TerrariumApi

- `state()`, `settings()`, `counts()`, `history()`.
- `set({...})`: zwraca listę błędnych pól.
- `build()`: zakłada terrarium od nowa.
- `advance(s)`: symulacja bez rysowania.
- `camera({ az, dist, yaw, pitch, fov })`.
- `lid()`: zdejmuje albo zakłada zakrętkę.
- W `state()`: `worms`, `snails` (masa, życie, stan), `food` (czynniki żerowania), `pH`.
- `water(ml)`: podlewa.
- `feed(mg)`: dokarmia suszonymi liśćmi.
- `pause(on)`, `frame(dt)`, `objects()`.
