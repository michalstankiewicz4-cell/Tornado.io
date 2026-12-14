# Laboratorium skał i minerałów (`labs/rocks.html`)

Przecięty i wypolerowany agat na podstawce z czarnego aksamitu, w studiu fotograficznym. Model powstaje z tego, jak agat
rośnie, a nie z obrazka: kształt bryły, pasma, pustka i kryształy wynikają z tych samych danych.

## Pliki

- `js/models/rocks/agate.js` — AgateKit: `AGATE_KINDS` (odmiany), `AGATE_DEFAULTS`, `makeAgate(spec, T)` →
  `{ group, data, tris, uniforms, note }`.
- `js/labs/rocks/rocks.js` — strona: studio (tło, mapa otoczenia ze softboksów, światła), podstawka, połówki, okno
  Kamień, dane w panelu informacji, kamera, doktor modeli; `RocksApi` dla AI i testów.
- `ui/pages/rocks.css` — reguły strony.

## Jak powstaje agat i jak to robi model

- **Bryła** — pęcherz gazowy w lawie (bazalt, andezyt): elipsoida 1 : 0,8 : 0,86 z szumem w dużej skali (migdałowaty,
  guzowaty kształt, spłaszczony u dołu) i drobnymi wżerami. Wielkość domyślnie 10 cm (6–20 cm).
- **Skorupa** — zwietrzała skała z plamami limonitu (rdzawe) i celadonitu (zielone), matowa (chropowatość 0,93).
- **Pasma** — chalcedon (kwarc mikrokrystaliczny SiO₂) osadzał się warstwami od ściany ku środkowi, więc pasmo to
  stała **odległość od ściany** pustki (liczona dla każdego wierzchołka przekroju do wielokąta obrysu). Odsunięcie
  obrysu ma ostre załamania przy wklęsłościach — stąd wzór fortyfikacyjny. Grubości: zwykle lamelki 0,05–0,4 mm,
  czasem grube pasma do 2,5 mm; kolejne lamelki tej samej barwy różnią się jasnością; prążkowanie co kilkadziesiąt µm;
  nierówność pasm z szumu w skali milimetrów. Barwy i prześwit z palety odmiany.
- **Pustka (geoda)** — gdzie krzemionki zabrakło, zostaje pustka: jej ściana leży tam, gdzie pasma sięgają grubości
  ściany agatu, więc ostatnie pasmo biegnie wzdłuż brzegu pustki. W 3D — półsfera odsunięta do środka o tę samą
  grubość w każdym azymucie (brzeg na przekroju i w bryle zgadzają się co do wierzchołka).
- **Siatka półsfery** (`hemiSphere(n)`, skorupa i ściana pustki) — pierścienie od obwodu (n punktów w kierunkach
  obrysu przekroju) do bieguna, w każdym tyle punktów, ile mieści obwód: równa gęstość, bez szwu i bez wąskich
  trójkątów zbiegających się w biegunie (barwa skorupy i wżery są liczone na wierzchołkach).
- **Warstwy poziome (agat onyksowy)** — osadzone pod wpływem grawitacji na dnie pustki: na przekroju poziome pasma,
  w bryle płaskie dno (wierzch warstw). Ich poziom wskazuje dawny pion. Tablica warstewek obejmuje tylko strefę osadu
  (od dna pustki do poziomu), więc warstewki są cienkie jak w okazach.
- **Kryształy** — kwarc (ior 1,544) rośnie od ściany pustki ku środkowi: słupek sześciokątny z piramidą (romboedry),
  instancje z przezroczystością (transmisja, pochłanianie). Strefowość barwy wzdłuż kryształu: ametyst blady u nasady,
  najciemniejszy w szczycie (Fe³⁺ napromieniowane), kwarc mleczny u nasady, przejrzysty w szczycie. Żaden kryształ nie
  wystaje przed płaszczyznę cięcia.
- **Polerowanie** — przekrój: lakier (clearcoat 1, chropowatość 0,04) i chropowatość 0,14; brzeg skorupy na przekroju
  matowy; trochę światła rozproszonego wewnątrz prześwitującego chalcedonu.

## Odmiany

| Odmiana | Pasma | Pustka |
|---|---|---|
| Agat z Botswany | gęste, cienkie: szarości, róż, biel | pełny |
| Geoda agatowa z Brazylii | niebieskoszare | duża, kwarc przezroczysty |
| Agat znad Jeziora Górnego | czerwone i pomarańczowe (żelazo) z białymi | pełny |
| Agat onyksowy z Urugwaju | szare przy ścianach, poziome warstwy na dnie | mała, nad warstwami, kwarc |
| Geoda ametystowa | cienka skorupa agatowa | prawie cała, szczyty ametystu |
| Tygrysie oko w futrze tygrysa | proste, pofałdowane: złote, brązowe, niebieskoszare | pełny; na zewnątrz futro |

## Tygrysie oko w futrze tygrysa

- Tygrysie oko to kwarc, który zastąpił włókna krokidolitu (pseudomorfoza); żelazo utlenione do goethytu daje złoto
  i brąz, nieutleniony krokidolit — niebieskoszare „sokole oko”. Pasma równoległe (żyła), pofałdowane; włókna
  prostopadłe do pasm, w każdym paśmie pod nieco innym kątem (±0,45 rad).
- Pas światła (chatoyancy): odbicie od włókien jak od włosa (Kajiya–Kay) — jasno, gdzie włókno jest prostopadłe do
  połówki kąta między głównym światłem a okiem; pasma zapalają się na przemian, gdy kamień się obraca (Obracaj).
  Kierunek światła podaje laboratorium co klatkę (`tick(dt, camera, light)`).
- Na zewnątrz — dla zabawy — futro tygrysa: SkinKit z GameLaboratory (`js/render/skin/skinkit.js`, kopia), ustawienie
  `fur-tiger` (prawdziwe włosy, bezwładność, wersja daleka) z pręgami 3,5 cm i włosem 8 mm (prawdziwy tygrys: pręgi
  co ~11 cm, włos 18 mm — na 10-centymetrowym kamieniu mieściłaby się jedna pręga). UV: rzut azymutalny
  równoodległościowy od tyłu kamienia — bez szwu, w kafelkach mapy futra. W naturze tygrysie oko tworzy żyły
  w żelazistych łupkach, nie bryły.
- Kamień leży na swoim przygniecionym futrze (podniesiony o 0,45 długości włosa); odstęp między połówkami i promień
  podstawki liczą też włosy.

## Na podstawce

- Połówka przekrojem do kamery, odchylona do tyłu o 0,42 rad; najniższy punkt skorupy na aksamicie.
- Dwie połówki: obok siebie według rzeczywistego obrysu (po obrocie) z odstępem 6 mm, rozłożone o ±0,14 rad.
- Aksamit (promień 10,4 cm) i cokół rosną, gdy kamienie by się nie zmieściły (zapas 1,5 cm).
- `RocksApi.state().rest` — najniższy punkt i obrys każdej połówki, `pedR` — promień aksamitu (test: każda odmiana,
  3 wielkości, 1 i 2 połówki, 3 kamienie — zawsze na aksamicie, bez nachodzenia).

## Okno i pasek

- Pasek: **Połówka / Obie połówki** (druga to lustrzane odbicie pierwszej, rozłożone jak książka), **Inny kamień**
  (nowe ziarno tej samej odmiany), **Obracaj**, **Na przekrój**.
- Okno Kamień (domyślnie jedyny otwarty panel; raz — potem zostaje układ użytkownika): odmiana, wielkość (cm), numer kamienia (ziarno), szczegóły (szybka / zwykła / wysoka), światło: studio
  (softboksy), okno (dzień), reflektor (ciemno).
- Panel informacji: opis odmiany, minerał, twardość 6,5–7, gęstość 2,58–2,64 g/cm³, wymiary i masa połówki (z bryły,
  chalcedon 2610 kg/m³), liczba kryształów, warstwy poziome, trójkąty; przycisk **Zbadaj doktorem modeli**.

## Doktor modeli

Połówka to prawdziwa geometria (skorupa, przekrój z wyciętą pustką, ściana pustki, kryształy) — bez płaszczyzn
przycinania, więc doktor widzi to samo, co karta rysuje. `python3 tools/doctor.py rocks/` — każda odmiana, dwa kamienie,
szczegóły 1 i 0,6 (18 modeli, czysto). Włosy futra mają `userData.doctorSkip` (kształt z shadera).

## API (`window.RocksApi`)

`kinds()`, `set({ kind, seed, size, detail, halves, light, fit })`, `state()`, `view(target, dist, yaw, pitch)`,
`doctor()`, `pause(true)` i `frame()` (zrzuty bez pętli).

## Propozycje (niezrobione)

- Inne skały i minerały w przekroju: geoda kalcytowa, malachit (pasma nerkowate), rodochrozyt, skamieniałe drewno,
  granit i bazalt z RockKit przecięte i wypolerowane.
- Cienki plaster agatu podświetlany od tyłu (prześwit chalcedonu wyraźniejszy niż w połówce).
- Pasma z prawdziwego osadzania (symulacja kolejnych warstw na ścianie) zamiast odległości od ściany — dałoby
  „rurki” (kanały zasilające) i pasma przerwane.
