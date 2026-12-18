# Do przeniesienia do GameLaboratory

Lista dla Claude #1, czyli sesji pracującej w GameLaboratory (właściciel, 2026-12-18). Zawiera rzeczy z poligonu, których
w GameLaboratory jeszcze nie ma, w kolejności, w jakiej najlepiej je przenosić. Przy każdej pozycji jest napisane, co
przenieść, gdzie to trafia, jak dopasować to do budowy GameLaboratory i jak sprawdzić, że nic się nie zepsuło ani nie
pogorszyło. Stan obu repozytoriów sprawdzony 2026-12-18.

Ostatnie duże przeniesienie było 2026-11-30 (GameLaboratory 0.119.0, Tornado.io do 0.47). Wszystko starsze już jest
w GameLaboratory: deformacja, zniszczenia, ulice, mechanika z Warsztatem, materiały budowlane, chemia 0.3 i trąba gracza.
Później przeszły tylko agaty (laboratorium minerałów, 0.173.0). Baza do łączenia trzystronnego to commit Tornado.io
`de17473` (2026-11-30), czyli stan, z którego GameLaboratory brało kopie.

## Zasady, żeby nic nie zepsuć

- **Wyniki bez zmian.** Laboratoria GameLaboratory, których przenoszenie nie dotyczy, mają dawać te same wyniki co
  przed nim. Przenoszone laboratorium ma dawać te same liczby co na poligonie, sprawdzone na tych samych krokach, jak
  przy deformacji i zniszczeniach.
- **Pliki zmienione po obu stronach się łączy, nie nadpisuje.** Łączenie trzystronne: baza `de17473` (albo pierwsza
  wersja pliku w Tornado.io, jeśli przyszedł z GameLaboratory później), wersja GameLaboratory, wersja Tornado.io.
  Np. `git merge-file gl.js baza.js tornado.js`.
- **Pliki, które GameLaboratory zmieniło po skopiowaniu, a Tornado.io nie:** zostaje wersja GameLaboratory. Dotyczy
  to `matkit.js`, `look.js`, `plantkit.js`, `rockkit.js`; poligon ma ich starsze kopie. Przenoszone laboratoria
  sprawdzić z nowszymi wersjami, bo API mogło się zmienić.
- **Dopasowanie do budowy GameLaboratory, jak przy poprzednich przeniesieniach:**
  - scena: `js/core/stage.js` poligonu → `js/labs/shared/lab-stage.js` (scena bazowa z własnym rendererem);
  - zachowania: `js/behaviors/<x>/` → `js/behaviors/land/<x>/`;
  - zapis ustawień: klucze `tornado.<lab>.v1` → `gameLab.<lab>.v1`, przez `loadState` z `js/labs/shared/saved.js`;
  - liczby losowe: tylko z `js/core/rng.js` (ten sam plik po obu stronach);
  - wpis w `ui/data/catalog.js` (kategoria, frazy z `phraseEn`, klucze ustawień), wersja w `ui/data/versions.js`,
    `node tools/sitemap.mjs`;
  - strony poligonu są po polsku, więc dostają `<html lang="pl" data-own-pl>`, jak chemia i minerały;
  - okna standardowe (`data-std`): tylko te, które mają sens;
  - modele przez doktora: źródło w `tools/doctor/sources/<rodzina>.js` i wzorzec `node tools/doctor.mjs --update`;
  - API laboratorium (`…Api`): liczby skończone i w zakresie, klucze przez `Object.hasOwn`, zły argument kończy się
    błędem z opisem.
- **Duże pliki dzielić na części**, jak MechKit i StreetKit przy poprzednich przeniesieniach, np. `chemistry.js`
  (1827 linii) i `film-studio.js` (581 linii). Wyniki muszą zostać te same.
- **Przed każdym wypchnięciem:** `node tools/quality.mjs --static`, doktor (`node tools/doctor.mjs`), składnia,
  `tools/paths.mjs --strict`.
- **Co jest lepsze na poligonie, może zmienić GameLaboratory** (właściciel, 2026-12-18). Jeśli rozwiązanie z poligonu
  jest lepsze od tego w GameLaboratory (np. dokładniejsza fizyka, szybsze rysowanie, prostsze API), wolno dopasować
  GameLaboratory do niego, a nie odwrotnie. Warunek: dotychczasowe wyniki innych laboratoriów i scen nie gorsze
  (sprawdzone przed i po) i wpis w `CHANGELOG.md`, co i dlaczego zmieniono.
- **Jedna pozycja na raz.** Każda z wpisem w `CHANGELOG.md`, wersją i opisem `docs/labs/<lab>.md` (opisy z poligonu
  można wziąć i poprawić ścieżki).

## Decyzje właściciela (2026-12-18)

1. **Strandbeest i Pascaline to sceny edytora**, nie laboratoria, bo składają się z modeli. Modele idą do
   `js/models/mech/`, bryły sztywne i ich ruch jako zachowanie sceny (`js/scene/behaviors.js`), sceny do
   `editor/js/scenes/scenes.js` i do `scenes` w katalogu (obrazek w `assets/scenes/`), jak „engine” i „workshop”.
2. **Mowa (SpeechKit) to tryb w laboratorium mowy** (`labs/sound-speech.html`). Właściciel zastanawia się, czy
   obecną mowę usunąć. **Nie usuwać VoiceKit jako kitu.** Używają go okno dialogowe UI gry (głosy postaci,
   `js/gameui/sounds.js`), MusicKit (warstwy „voice” i „whispers”) i zasób sceny „voice” (`js/scene/assets.js`).
   VoiceKit to bełkot postaci z formantów, szept i mowa przeglądarki, a SpeechKit to prawdziwa polska mowa, czyli dwie
   różne rzeczy. **Potwierdzone (2026-12-18):** SpeechKit jako pierwszy tryb laboratorium, a dotychczasowe głosy
   zostają jako tryb „Głosy postaci” (dalej da się zapisywać zasób „voice”).
3. **Film to nowe laboratorium: studio filmowe** (kamera filmowa jako jego część; player filmów jako narzędzie).
   Kategoria: nowa „Film” albo istniejąca, do ustalenia przy przenoszeniu (właściciel wskazał laboratorium, nie kategorię).
4. **Cięcie kamienia to nowa scena edytora.** **Geologia to nowa kategoria** z przeciętymi kamieniami: dziś to grupa
   (skały · minerały) w kategorii Świat. Nowa kategoria `geology` w `cats` katalogu (barwa `--cat-geology` w tokenach),
   a w niej laboratorium minerałów i **laboratorium skał** (potwierdzone 2026-12-18). Grupa skały · minerały zostaje,
   tylko w nowej kategorii; scena cięcia kamienia w Scenach.
6. **Ruch ust jako skrypt** (pomysł właściciela, 2026-12-18): LipsyncKit (`js/render/film/lipsync.js`, `mouthAt(plan,
   t)`) jako skrypt silnika `js/scripts/lipsync.js` (rodzaj: animacja, wpis w `registry.js` i w bibliotece panelu
   Skrypty), który można przypiąć do każdej postaci w scenie — do twarzy LifeKit (`face.set('jawOpen' | 'mouthPucker' |
   'mouthSmile', …)`, jak w `js/labs/film-camera/cast.js`). Kanał skryptu: bieżąca wypowiedź `{ plan, at }`; plan daje
   ten, kto mówi — VoiceKit `planBabble` (głosy postaci, okno dialogowe UI gry) albo SpeechKit (plan zgodny
   z LipsyncKit, `js/labs/film-camera/set.js`). Funkcja czasu, bez pamięci — działa tak samo w scenie, w grze
   i w klatkach filmu. Studio filmowe może potem używać tego samego skryptu zamiast własnego kodu w `cast.js`.
   Przenosić razem z punktem 1 (VoiceKit `planBabble`) i punktem 8 (SpeechKit); opis w `docs/scripts/README.md`.
5. **Rośnięcie i przycinanie to nowe laboratorium w kategorii Świat** (biologia). **Zabawa z genetyką to nowa scena
   edytora**: rośliny z DNA w scenie (prefabrykat rośliny z polem `dna`, GrowKit jako model, liczenie w wątku).

## Kolejność

Niektóre pozycje zależą od innych. Każdy punkt stoi po tym, czego potrzebuje.

### 1. Zmiany w plikach z GameLaboratory zrobione na poligonie (najpierw — inne pozycje ich potrzebują)

Pliki pochodzą z GameLaboratory. Na poligonie dopisano do nich nowe rzeczy albo je poprawiono.

| Plik | Co doszło na poligonie | Stan w GameLaboratory | Jak przenieść |
|---|---|---|---|
| `js/envs/sky/tornado.js` | Kolor lejka nad lądem podany w sRGB (był brany jak liniowy i lejek wychodził jasny jak niebo). Dół lejka kilka metrów nad gruntem (`uTop`, było 5% wysokości, więc lejek wisiał w powietrzu). | Własne zmiany (`at`, `heading`) | Łączenie trzystronne z bazą `de17473`: sprawdzone, **bez konfliktów**. Zobaczyć trąbę nad lądem i nad wodą w laboratorium wyglądu i w scenie „Tornado nad Warszawą”. |
| `js/audio/sfx/sfxkit.js` | Dźwięk `stonesaw` (piła do kamienia na mokro) i `loopInto(ctx, out, d)` (dźwięk ciągły w podanym kontekście, np. `OfflineAudioContext` do filmu). | Bez zmian od skopiowania | Skopiować wersję z poligonu (różnice to tylko dopisane rzeczy). Dopisać `stonesaw` do listy dźwięków laboratorium efektów, jeśli ją ma. |
| `js/audio/voice/voicekit.js` | `planBabble(tekst, o)`: plan wypowiedzi (sylaby, spółgłoski, przerwy w czasie), wspólny dla głosu i ruchu ust; `babble` gra teraz z tego planu. | Bez zmian od skopiowania | Skopiować. **Sprawdzić**, czy przy tym samym ziarnie głosy brzmią tak samo jak przed zmianą (`babble` może teraz zużywać liczby losowe w innej kolejności): laboratorium mowy (VoiceKit), głosy w oknie dialogowym UI gry. Jeśli brzmią inaczej, zapytać właściciela, czy to przyjąć. |
| `tools/doctor/modeldoctor.js` | `userData.clashWith = ['.j', 'crank']`: część może wchodzić tylko w modele sceny o podanych końcówkach nazw (sworzeń w swojej tulei), kolizja z każdym innym jest zgłaszana. Opis: `docs/tools/doctor.md` → „Złożenie”. | Duże własne zmiany (od bazy ok. 240 linii) | Przenieść **samą regułę** do `clash` w doktorze GameLaboratory (nie kopiować pliku). Wzorzec doktora bez zmian dla obecnych modeli. |
| `js/models/atoms/` | Nowe pliki: `elements-chem.js` (właściwości pierwiastków dla chemii; generator `tools/atoms/build-elements-chem.mjs`), `props.js`, `fluorescence.js` (fluorescencja dla lampy UV). | `elements.js`, `elements-data.js` takie same; jest dodatkowo `atom.js` | Dopisać nowe pliki i generator. Istniejących nie ruszać. Wynik generatora porównać z plikiem z poligonu. |

### 2. Strandbeest (poligon 0.48) — scena edytora (decyzja 1)

- **Pliki:**
  - bryły sztywne z przegubami XPBD `js/behaviors/mech/rigid.js` → `js/behaviors/land/mech/rigid.js` (bez Three.js,
    sama matematyka);
  - wiatr `js/behaviors/mech/strandbeest.js` → `js/behaviors/land/mech/strandbeest.js`;
  - model `js/models/mech/linkage/`;
  - strona laboratorium poligonu (`labs/strandbeest.html`, `js/labs/strandbeest/`) — tylko jako wzór, bo w GameLaboratory
    to **scena edytora** (decyzja 1);
  - opis `docs/labs/strandbeest.md` → opis sceny (`docs/scene/`).
- **Dopasowanie:**
  - prefabrykat maszyny w scenie, a ruch z wiatru i brył jako zachowanie sceny (wiatr z pogody sceny, jeśli to możliwe);
  - doktor `tools/doctor/sources/mech.js` (`clashWith` z punktu 1);
  - ruch tylko z sił i więzów: bez ustawiania kątów i bez wyliczania kroku z geometrii (zasada poligonu);
  - okna i przyciski laboratorium poligonu (wiatr, kamera) — jako ustawienia sceny albo zachowania, jeśli edytor to
    pozwala.
- **Bryły sztywne a wspólny silnik:** `rigid.js` to trzeci silnik brył obok przedmiotów (`land/items.js`) i odłamków
  (`land/destruct/physics.js`). Ma to, czego tamte nie mają: sworznie, styk kapsuł, sprężyny w przegubach i „rękę”.
  Teraz przenieść go osobno, bez łączenia z tamtymi. Zapisać przy zadaniu „Wspólny silnik brył sztywnych na lądzie”
  w `TODO.md` GameLaboratory, że przeguby są w `rigid.js`.
- **Sprawdzenie:** to samo przejście maszyny przy tym samym wietrze i ziarnie co na poligonie (`StrandbeestApi` na
  poligonie, w scenie przez API sceny `js/scene/api.js`). Doktor czysty.

### 3. Pascaline (poligon 0.49) — scena edytora (decyzja 1)

- **Pliki:** model `js/models/mech/pascaline/`, maszyna w świecie brył `js/behaviors/mech/pascaline.js` →
  `js/behaviors/land/mech/pascaline.js`, strona `labs/pascaline.html` z `js/labs/pascaline/` i `ui/pages/pascaline.css`,
  opis `docs/labs/pascaline.md`.
- **Wymaga:** `rigid.js` z punktu 2 (styk kapsuł, sprężyny w sworzniach, uchwyt punktu) i `clashWith` w doktorze.
- **Dopasowanie:** jak Strandbeest — scena edytora; ręka skryptowa i kręcenie kołami myszą jako zachowanie sceny.
- **Sprawdzenie:** testy z opisu (22/22 działań, 25 i 40 losowych dodawań z rzędu), doktor z `--scene` (złożenie
  w ruchu).

### 4. Laboratorium chemiczne: poligon 0.4 → 0.26 (największe)

- **Co doszło:**
  - pierwiastki Li, Na, K, Ga, Hg (`metals.js`, `metal-pieces.js`);
  - chemia z danych: baza substancji `substances.js` (ΔfH, ΔfG, S°, Ksp), z niej ciepła reakcji i stałe równowagi;
    reakcje jako klasy (reguła i dane);
  - etanol, warstwy cieczy niemieszających się z wodą i zmydlanie (`chem.js`);
  - skraplanie (`condense.js`);
  - lampa UV (`fluo.js`);
  - warunki pracowni: temperatura, ciśnienie, zamarzanie, termostat (`env.js`, `air.js`);
  - mikroskop z pipetą i szkiełkiem (`scope.js`, `scope-field.js`), pokrój kryształów (`crystals.js`);
  - elektrochemia (`electro.js` w zachowaniach i w modelach), kolumna (`column.js`);
  - meble pracowni (`js/models/chem/furniture.js`);
  - iskry i obraz termiczny (`sparks.js`, `thermal.js`);
  - wydajność: szkło z półek jako instancje, scalone nieruchome meble (`js/render/merge-static.js`), cienie tylko po
    zmianie, bąble w shaderze.
- **Stan po obu stronach (od bazy `de17473`):**

  | Plik | Zmiany na poligonie | Zmiany w GameLaboratory |
  |---|---|---|
  | `chem.js` (zachowanie) | 888 linii | 3 linie |
  | `chemistry.js` (strona) | 1118 linii | 215 linii (m.in. Sprzęt → Zapis, listy w oknie Naczynie, scena bazowa) |
  | `rigs.js` | 23 linie | 13 linii |
  | `glassware.js`, `instruments.js`, `liquid.js`, `effects.js`, `burner.js` | tak | brak |
  | `bench.js`, `distill.js` | tak | małe (te same poprawki doktora z 0.47.2 po obu stronach) |

  Ścieżki w GameLaboratory: `js/behaviors/land/chem/` (tam też `rigs.js`), `js/models/chem/`, `js/render/chem/`.
- **Jak przenieść:**
  - pliki, których GameLaboratory nie zmieniało, skopiować;
  - `chem.js`, `chemistry.js`, `rigs.js`, `bench.js` i `distill.js` połączyć trzystronnie;
  - nowe pliki dopisać;
  - przy okazji podzielić `chemistry.js` na części.
- **Wymaga:** AtomKit z punktu 1.
- **Uwaga:** zapis stanowiska z GameLaboratory (Sprzęt → Zapis) musi objąć nowe rzeczy (metale, warstwy, termostat).
  Stare zapisy mają się wczytywać bez błędu, a brakujące pola dostają wartości domyślne (`loadState`).
- **Sprawdzenie:**
  - przykładowe doświadczenia z poligonu dają te same liczby (temperatura, pH, masy, bilans masy);
  - pasta do zębów dla słonia jak dotąd;
  - doktor chemii czysty;
  - wydajność nie gorsza (`LabPerf`: klatki, wywołania rysowania).

### 5. Tryb gry chemii (poligon 0.65 → 0.75)

`labs/chem-play.html`: to samo laboratorium bez bocznych okien, z nakładką `js/labs/chemistry/play.js`
(zaznaczanie, duch przy przenoszeniu, przelewanie przeciąganiem, pierścień czynności, szuflady, menu prawego przycisku),
wyglądem `ui/pages/chem-play.css` i opisem `docs/labs/chem-play.md`. Wymaga punktu 4. W GameLaboratory może być grupą
z laboratorium chemicznym (laboratorium · tryb gry). To decyzja właściciela.

### 6. Laboratorium modeli sprzętu chemicznego (poligon 0.56, mikroskop szkolny 0.73)

`labs/chem-models.html`, `js/labs/chem-models/` (katalog `catalog.js` czyta też doktor), `ui/pages/chem-models.css`,
`docs/labs/chem-models.md`. Importuje `tools/doctor/modeldoctor.js` i `../building/lang.js` (w GameLaboratory:
`js/labs/building-materials/lang.js`). Doktor: katalog do `tools/doctor/sources/chem.js` (82 warianty, czyste na
poligonie). Wymaga punktu 4.

### 7. Cięcie kamienia (poligon 0.79 → 0.84) — scena edytora (decyzja 4)

- **Pliki:**
  - piła `js/models/workshop/stone-saw.js`, imadło `saw-vise.js`;
  - dłonie z widoku pierwszej osoby `js/models/human/fps-hands.js` (proporcje z LifeKit, IK, jedna skóra na kościach);
  - strona `labs/stone-cut.html`, `js/labs/stone-cut/`, `ui/pages/stone-cut.css`, `docs/labs/stone-cut.md`.
- **Wymaga:** SfxKit z punktu 1 (`stonesaw`). Używa agatu (`agate.js`, w GameLaboratory już jest, z dopasowanym rng),
  wody LiquidKit (taka sama po obu stronach), `look.js` i MatKit (w GameLaboratory nowsze, więc sprawdzić).
- **Dopasowanie:** scena edytora z graczem w pierwszej osobie (prefabrykat `humans/player`, zachowanie `walk`), dłonie
  `fps-hands.js` przy kamerze gracza, piła i imadło jako prefabrykaty, przebieg cięcia, woda i szlam jako zachowanie sceny,
  dźwięk `stonesaw` przez dźwięk w scenie (`js/scene/sounds.js`). Strona laboratorium poligonu tylko jako wzór.
  Przy okazji **nowa kategoria Geologia** (decyzja 4).
- **Sprawdzenie:** doktor `workshop/` i `human/`, przebieg cięcia jak na poligonie.

### 8. Laboratorium mowy (SpeechKit, poligon 0.91)

`js/audio/speech/` (wymowa z reguł `g2p.js`, prozodia, syntezator formantowy LF, głoski) do `js/audio/speech/`; strona
poligonu `labs/speech.html` (`js/labs/speech/`, `ui/pages/speech.css`, `docs/labs/speech.md`) staje się **trybem
laboratorium mowy** `labs/sound-speech.html` (decyzja 2), opis dopisany do `docs/labs/sound-speech.md`. Kod własny
z opisów fonetyki. Nie podmieniać go na cudze syntezatory (eSpeak NG itp.). Dotychczasowe głosy VoiceKit zostają (patrz
decyzja 2). Przed studiem filmowym, bo studio mówi kwestie przez SpeechKit.

### 9. Kamera filmowa, studio filmowe i player filmów (poligon 0.85 → 0.92)

- **Pliki:**
  - `js/render/film/` (12 plików: obiektyw, klatka z podklatek, ujęcia, nagranie MP4, dźwięk offline, montaż,
    złożenie klatki, klatki kluczowe, ścieżki, ruch ust, scenariusz, galeria w IndexedDB);
  - `js/labs/film-camera/` (`set.js`, czyli plan zdjęciowy, i `cast.js`, czyli obsada, są wspólne dla obu stron);
  - `js/labs/film-studio/` (silnik filmu `engine.js` wspólny z playerem);
  - `tools/player.html`, `docs/tools/player.md`;
  - opisy `docs/labs/film-camera.md`, `film-studio.md`.
- **Wymaga:** SfxKit (`loopInto`) i VoiceKit (`planBabble`) z punktu 1 oraz SpeechKit z punktu 8. Biblioteki
  `vendor/mp4-muxer/` w GameLaboratory nie ma, trzeba ją dodać (licencja jest w folderze). Obsada to LifeKit
  i `js/models/human/`, takie same po obu stronach. Polonez z RoadKit też taki sam.
- **Zasada filmu:** wszystko, co rusza się w kadrze, ustawiane z czasu, bez przyrostów z klatki na klatkę (podklatki
  pytają o dowolną chwilę).
- **Sprawdzenie:** przykład „Łowcy burz (cały film)” daje te same klatki co na poligonie (porównanie kilku klatek przy
  tym samym czasie) i zapisuje się do MP4.
- **Miejsce:** nowe laboratorium „Studio filmowe” (decyzja 3). Kamera filmowa z poligonu jako tryb albo okno studia
  (to samo `set.js`), player filmów jako narzędzie w `tools/`.

### 10. Biologia (laboratorium, kategoria Świat) i genetyka (scena edytora) — GrowKit, poligon 0.93 → 0.106

- **Pliki:**
  - GrowKit `js/models/plants/growkit/` (`grow.js`, `herb.js`, `mesh.js`, `textures.js`, `species.js`, `dna.js`,
    `grow-worker.js`);
  - strony `labs/biology.html` i `labs/genetics.html` (ta sama strona `js/labs/biology/biology.js` w dwóch trybach),
    `ui/pages/biology.css`, `genetics.css`;
  - opisy `docs/labs/biology.md`, `genetics.md`.
- **Dopasowanie:**
  - scena przez `lab-stage.js`;
  - trawa i podłoże z `js/world/ground.js` poligonu → scena bazowa GameLaboratory (jej teren);
  - klucze `tornado.biology.v1`, `tornado.genetics.v1` → `gameLab.…`;
  - wątek liczący (`grow-worker.js`, moduł ES) jest dozwolony, bo zniszczenia też używają wątku;
  - `translucency.js` i `rng.js` są takie same po obu stronach.
- **Zasady z poligonu do zachowania:**
  - kształt rośliny wynika z symulacji, nie poprawia się go ręcznie;
  - nowy gatunek nie może zmienić wyniku dębu (ziarno 1: 11,26 m, pierśnica 0,459 m po 40 latach, 142 543 metamery;
    przykład z ziarnem 7 identyczny);
  - przycinanie tylko dla dębu i lagerstremii;
  - liczby oznaczone [B] (z badań) i [P] (przyjęte).
- **Genetyka jako scena** (decyzja 5): prefabrykat rośliny z DNA (`dna` jako zapis literami, np. `D---BDR-D`), model
  z GrowKit (`fromDNA` → `growTree` w wątku → `createTreeView`), wiek i pora roku z czasu sceny; okno Geny
  z poligonu (lista genów, 🎲 Losuj geny, DNA gatunku) jako ustawienia obiektu w edytorze albo zasób z nazwą.
  Laboratorium biologiczne dostaje tylko tryb gatunków naturalnych.
- **Doktor:** 50 modeli roślin i 4 rośliny z DNA (`tools/doctor/sources.js` poligonu → `tools/doctor/sources/plants.js`),
  wszystkie czyste.
- **Sprawdzenie:** liczby wzrostu jak wyżej, ten sam wygląd w kilku chwilach (`BiologyApi.at`), praca w wątku.
- **Uwaga:** laboratorium roślin GameLaboratory (PlantKit) to inne modele, bo rośliny sceny nie rosną. Nie łączyć bez
  decyzji właściciela.

## Czego nie przenosić

- Kod gry Tornado.io (`js/game/`, `index.html`).
- `docs/gamelaboratory-fixes.md` i `AI_COLLABORATION.md` poligonu (to pliki współpracy, nie kod).
- Wspólnych kopii z GameLaboratory, których poligon nie zmieniał (`lifekit.js`, `human/`, `skinkit.js`, `units.js`,
  `rng.js`, `mixer.js`, LiquidKit, RoadKit, MatKit, `look.js`, PlantKit, RockKit): w GameLaboratory są takie same albo
  nowsze.

## Po każdym przeniesieniu

- Na poligonie wpis w `docs/gamelaboratory-fixes.md`, jeśli w kodzie Tornado.io coś poprawiono (jak przy ChemKit
  2026-11-30).
- Na tej liście zaznaczyć pozycję jako zrobioną (data, wersja GameLaboratory).
