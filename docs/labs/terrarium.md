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
- Pasek: pauza i tempo czasu (1 min/s … 1 tydzień/s).
- **Otwórz / Zamknij zakrętkę** (właściciel, 2026-12-21): zakrętkę można zdjąć i założyć w trakcie. Zdjęta wymienia
  powietrze z pokojem ze stałą czasową 30 minut. Po założeniu zakrętka jest zakręcona tak, jak w zawartości (szczelnie
  albo nieszczelnie; jeśli w zawartości była zdjęta — szczelnie). Ustawienie w zawartości się nie zmienia.
- **Podlej** (właściciel, 2026-12-21): 5, 10, 20 albo 50 ml wody na ziemię (`waterTerrarium` w symulacji). Nadmiar
  ponad pojemność polową ścieka do drenażu w kolejnych krokach. Bilans wody liczy dolaną wodę; w pomiarach widać
  „Dolano (razem)”.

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
  Ekspozycja dopasowuje się jak wzrok.

### Węgiel: fotosynteza i oddychanie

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
  w laboratorium chemicznym (`glassMat`). Zakrętka z blachy: radełkowana, z uszczelką; zdjęta leży na stole.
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

## Ograniczenia

- **Wynik symulacji**: w szczelnym słoiku przy oknie północnym CO₂ rośnie do dziesiątek tysięcy ppm. Przewaga
  oddychania podłoża (świeży torf z kokosem) nad fotosyntezą roślin cienia jest wynikiem modelu. Przy lampie 200 µmol
  przez 14 h CO₂ trzyma się ok. 300–10 000 ppm. Relacje z doświadczeń mówią o CO₂ ponad 40 000 ppm i obumarłych
  roślinach w zamkniętym słoiku oraz o siewkach, które ginęły ponad 10 000 ppm. **Szkodliwość wysokiego CO₂ dla roślin
  nie jest liczona**: okno pomiarów tylko ostrzega ponad 10 000 ppm.
- **O₂**: nie wpływa na fotosyntezę (fotooddychanie, zależność punktu kompensacji od O₂/CO₂ — Tolbert) ani na
  oddychanie.
- **Zwierzęta**: masa skoczogonków i równonogów nie jest liczona w bilansie węgla. Zjedzone wraca jako CO₂.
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
- Fountain M. T., Hopkin S. P. (2005). *Folsomia candida* (Collembola): a „standard” soil arthropod. Annu. Rev.
  Entomol. 50, 201–222.

## TerrariumApi

- `state()`, `settings()`, `counts()`, `history()`.
- `set({...})`: zwraca listę błędnych pól.
- `build()`: zakłada terrarium od nowa.
- `advance(s)`: symulacja bez rysowania.
- `camera({ az, dist, yaw, pitch, fov })`.
- `lid()`: zdejmuje albo zakłada zakrętkę.
- `water(ml)`: podlewa.
- `pause(on)`, `frame(dt)`, `objects()`.
