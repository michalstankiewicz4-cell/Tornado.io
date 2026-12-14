# Cięcie kamienia (`labs/stone-cut.html`)

Scena z widoku pierwszej osoby: człowiek stoi przy stole warsztatowym (trochę z boku linii tarczy — tak się stoi przy pile) z piłą do kamienia na mokro, włącza ją, przepycha
agat przez tarczę, wyłącza piłę i podnosi obie połówki przekrojem do oczu. Wszystko w prawdziwej skali (metry, kg).

## Pliki

- `js/labs/stone-cut/stone-cut.js` — scena, przebieg, woda, kamera, okno; `StoneCutApi` dla AI i testów.
- `js/models/workshop/stone-saw.js` — piła (SawKit): `makeStoneSaw({ mats })`, stałe `SAW`, `worldUV(geo, tile)`.
- `js/models/human/fps-hands.js` — dłonie i ręce (HandKit): `makeHand`, `makeArm`, `POSES`, `lerpPose`.
- `js/models/rocks/agate.js` — kamień (AgateKit), `shape.point(d)` i `shape.contains(p, m)`.
- `js/render/fluid/liquid.js` (LiquidKit, kopia z GameLaboratory) — woda w wannie i strugi z dysz.
- `ui/pages/stone-cut.css`.

## Piła

- Wanna 64 × 46 × 13 cm z wodą (8,5 cm), stopki gumowe, dwie prowadnice Ø 20 mm, stół aluminiowy 38 × 34 cm ze
  szczeliną 12 mm na tarczę, mata gumowa, ogranicznik z tyłu.
- Tarcza diamentowa 250 × 1,6 × 25,4 mm z ciągłym wieńcem 8 × 2,2 mm (rzaz 2,2 mm), wystaje 9,5 cm nad stół, dolna
  część w wodzie. Kierunek obrotu jak w piłach stołowych: góra tarczy do operatora, przód w dół.
- Silnik 2900 min⁻¹ (2 bieguny, 50 Hz), rozruch τ = 0,5 s, wybieg τ = 2,5 s. Do ok. 6 obr./s widać tarczę, szybciej —
  obraz uśredniony po kącie (rozmyty dysk), jak w oku.
- Osłona nad tarczą (od 25° przed szczytem do 80° za nim) na ramieniu z tyłu, dwie dysze miedziane Ø 6 mm, pompka
  w wannie i przezroczysty wężyk.
- Włącznik I (zielony) i O (czerwony) na przedniej ściance; skok przycisku 5 mm.

## Imadło

- `js/models/workshop/saw-vise.js` — `makeSawVise({ halfW, cy, mats })` → `{ group, setOpen(d), setCrank(a), knobs, crankKnob }`.
- Dwie szczęki (aluminium, nakładki gumowe) na stopkach po obu stronach szczeliny, na wysokości środka kamienia;
  dotykają boków kamienia w najszerszym miejscu. Śruba z gwintem lewym i prawym, skok 6 mm: szczęki zbliżają się
  symetrycznie, kamień zostaje nad szczeliną (płaszczyzna cięcia x = 0). Rozwarcie 8 mm, docisk 1,2 mm (guma).
- Śruba, słupki i gałki do pchania z tyłu kamienia, 12,5 cm nad stołem — wyżej niż tarcza (9,5 cm) i niż przód osłony
  na końcu posuwu.
- Przebieg w imadle (s): prawa do korbki 0,8–1,8, zaciśnięcie 1,9–3,1 (lewa trzyma gałkę od 1,0), włącznik 3,3–5,1,
  pchanie za gałki 6,4–16,4, cofnięcie, wyłączenie 18,6–20,5, poluzowanie 21,4–22,4, połówki 22,2–23,4, do oczu 23,8–26,8.

## Ręce

- Proporcje z LifeKit (GameLaboratory, człowiek 1,75 m): palce 86 / 96 / 89 / 71 mm, grubość 9,2–8,0 mm, paliczki
  0,45 / 0,30 / 0,25 długości, kciuk 66 mm + kość śródręcza; przedramię 26 cm, ramię 29 cm; skóra w tonie „Medium”.
- Jedna skóra na kościach (SkinnedMesh): kości dłoni, kłykci (rozstaw), 3 paliczków w każdym palcu i kciuka (staw
  siodełkowy, kość śródręcza, 2 paliczki). Palce to ciągłe rurki w położeniu spoczynkowym (przekrój 1,05 : 0,9,
  opuszka bardziej płaska, pogrubienie przy stawach, zwężenie ku końcowi, zaokrąglony koniec); wagi kości przechodzą
  płynnie w pasie ±0,7 promienia palca wokół stawu (u podstawy kciuka szerzej). Śródręcze z kłykciami, kłąb kciuka
  (połowicznie na kości kciuka), nadgarstek; kolory wierzchołków: wnętrze dłoni jaśniejsze, opuszki czerwieńsze.
  Paznokcie — sztywno na ostatnich paliczkach. Palce mają rozstaw, kciuk — przeciwstawienie. Lewa dłoń to odbicie prawej
  (macierz z odbiciem — ta sama dłoń „przyłożona” do lustrzanej połówki kamienia daje lewą rękę).
- Łokieć z IK dwóch kości (bark stały względem ciała, łokieć w dół i na zewnątrz).
- Chwyt: dłoń ustawiona przy skorupie, palce zginają się po kolei w stawach (MCP, PIP, DIP), aż paliczek dotknie
  kamienia (`shape.contains` z promieniem palca). Dwa chwyty: przy pchaniu — dłonie po bokach, kciuki na wierzchu, opuszki
  nie bliżej niż 2 cm od płaszczyzny cięcia; przy oglądaniu — wskazujący i środkowy z tyłu na skorupie, serdeczny i mały
  podwinięte, kciuk na brzegu przekroju. Podczas podnoszenia chwyt przechodzi z jednego w drugi.

## Przebieg (s, tempo ×1)

| Czas | Co się dzieje |
|---|---|
| 0,8–2,7 | prawa ręka do włącznika, wciśnięcie I — silnik i pompka |
| 1,6–3,9 | obie dłonie chwytają kamień |
| 4,2–14,2 | pchanie stołu przez tarczę (posuw równy, ok. 19 mm/s) |
| 14,4–16,2 | cofnięcie stołu, połówki rozchodzą się o rzaz |
| 16,4–18,3 | prawa ręka do włącznika, O — wybieg tarczy |
| 18,3–19,4 | prawa dłoń wraca na połówkę |
| 19,8–22,8 | obie połówki w górę i przekrojem do oczu, lekkie kołysanie, woda kapie |

Czas jest skrócony: prawdziwe cięcie agatu 10 cm taką tarczą trwa kilka–kilkanaście minut.

## Woda

- Strugi z dysz (LiquidKit, Ø 4 mm, 1,2 m/s) trafiają w wieniec przed szczytem, a gdy kamień jest pod dyszą — w kamień.
- Rozbryzg: tam, gdzie wieniec (kierunek obrotu) wychodzi z kamienia — stycznie, wolniej niż wieniec (zrywany film wody),
  plus film wody zrywany z odsłoniętego wieńca nad stołem; ilość rośnie z obrotami. Krople spadają do wanny.
- Kamień mokrzeje przy pierwszym styku z tarczą (skorupa ciemniejsza i błyszcząca), a w dłoniach kapie z niego woda.
- Cięcie kończy się, gdy cały przekrój kamienia znalazł się w zasięgu tarczy (wieniec nie przechodzi już przez kamień).
- Rzaz na skorupie: punkt połówki jest przecięty, gdy przy najdalszym dotąd położeniu stołu znalazł się w tarczy
  (x modelu + położenie ≤ √(R² − (y − oś)²)); tam przy płaszczyźnie cięcia ciemna szczelina 2 × 1,1 mm. Po rozejściu
  połówek widać już przekrój.
- Mgiełka: część kropel rozbryzgu to drobne (0,2–0,5 mm) z boków tarczy, hamowane przez powietrze.

## Szlam

- Ilość pyłu rośnie z obciążeniem tarczy (styk z kamieniem, posuw). Agat to kwarc — pył jasnoszary.
- Woda w wannie: mętna woda rozprasza światło na drobinach — przezroczystość spada do 20 %, odcień jasnoszary
  (mleczny), krótsza droga pochłaniania.
- Mata stołu: płótno 512 × 512 nad matą (przesuwa się ze stołem) — plamy tam, gdzie spadają krople rozbryzgu, i ślad
  mokrego kamienia pod połówkami; szczelina na tarczę zostaje czysta.
- Dłonie: plamy szlamu z szumu w układzie każdej części dłoni (trzymają się skóry, gdy palce się ruszają), zasięg do
  45 % skóry, mokre — błyszczą. Przedramiona osobnym materiałem, bez szlamu.
- Od nowa — wszystko czyste.

## Dźwięk

- SfxKit i mikser z GameLaboratory (`js/audio/sfx/sfxkit.js`, `js/audio/mixer.js`, kopie). Nowy dźwięk ciągły
  `stonesaw` (do przeniesienia do GameLaboratory): parametry `rpm` (obroty tarczy), `load` (cięcie 0…1), `water`.
  Składowe: buczenie silnika indukcyjnego 100 Hz (tylko przy zasilaniu), składowa obrotowa n/60 i jej 3. harmoniczna,
  szum wentylatora silnika (pasmo rośnie z obrotami), „śpiew” tarczy, szlifowanie ziarnem diamentowym (szum w paśmie
  2,5–6 kHz z nieregularną modulacją; pod obciążeniem obroty spadają o kilka %), syk wody i chlupot w wannie.
- Obciążenie z przebiegu: styk wieńca z kamieniem i posuw stołu.
- Piła gra w miejscu tarczy (dźwięk przestrzenny HRTF, słuchacz — kamera), przyciski I / O klikają, krople z kamienia
  pluskają o blat. Przeglądarka zaczyna grać po pierwszym kliknięciu albo klawiszu; przycisk Dźwięk: wł. / wył.

## Sterowanie samemu

- Okno: Sterowanie — Przebieg (scenariusz z tabeli wyżej) / Samemu. W trybie Samemu na dole pasek z klawiszami.
- E — piła wł./wył.: prawa ręka idzie do włącznika (0,6 s), wciska I albo O, wraca do tego, co trzymała.
- F — palcami: chwyć / puść kamień; w imadle: zaciśnij / poluzuj korbką (lewa ręka trzyma gałkę), po zaciśnięciu dłonie
  na gałkach. Poluzowanie przy tarczy przed przecięciem — najpierw cofnij kamień.
- W / S (przytrzymać) — pchaj / cofaj stół: 15 mm/s, z Shiftem 35 mm/s, cofanie 40 mm/s; tylko z trzymanym kamieniem.
  Gdy kamień opiera się o wieniec, a tarcza stoi albo kręci się wolniej niż 15 obr./s — posuw staje. Pod obciążeniem
  obroty spadają (do 45 % przy szybkim posuwie) — słychać to w dźwięku.
- Spacja — połówki do oczu / odłóż: po przecięciu, przy stojącej tarczy (< 3 obr./s), w imadle — po poluzowaniu.
- Cięcie kończy się, gdy wieniec przestaje przechodzić przez kamień (cały przekrój w zasięgu tarczy).

## Okno i pasek

- Pasek: Pauza / Dalej, Dźwięk, Od nowa, stan (obroty, pompka, posuw, czas).
- Okno „Kamień i tempo” (domyślnie jedyny otwarty panel, raz): trzymanie (palcami / w imadle), odmiana agatu, kamień nr, wielkość 6–10 cm (tarcza
  wystaje 9,5 cm nad stół), tempo ×0,5 / ×1 / ×2.
- Przeciągnij — rozglądanie, dwuklik — powrót.

## Doktor modeli

`python3 tools/doctor.py workshop/` (piła, imadło rozwarte i zaciśnięte) i `human/` (dłoń w ułożeniach `relaxed`, `point`, `flat`, `fist`, „upieczona” funkcją `bakeHand` — doktor nie bada skóry na kościach) — czysto.

## API (`window.StoneCutApi`)

`timeline` (przebieg wybranego trzymania), `seek(t)` (przewinięcie krokami 1/30 s), `advance(s)` (symulacja bez rysowania),
`key(code, down)` i `self()` (sterowanie samemu), `state()`, `set({ kind, seed, size, speed, hold, ctrl })`, `restart()`,
`pause(true)` i `frame(dt)` (zrzuty bez pętli), `objects()`.
