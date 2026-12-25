# Zasady pracy w Tornado.io

- Odpowiadaj po polsku.
- Nigdy nie dodawaj własnych pomysłów — tylko je proponuj; implementuj to, o co poproszono.
- Po każdym zadaniu: commit i push na `main` (jedyna gałąź; GitHub Pages wdraża ją sam — `.github/workflows/static.yml`).
- Mapa dokumentacji: `docs/README.md`. Nowe laboratorium albo kit = dokument w `docs/` i wiersz w tej mapie.
- Pomysły na później (propozycje, które właściciel kazał zapisać): `TODO.md`.
- Kopiowanie do GameLaboratory (właściciel, 2026-12-18: kopiujemy, nie przenosimy): plan w GameLaboratory `docs/guides/poligon.md`,
  stan plików — jego narzędzie `tools/poligon.mjs`; tu tylko odnośnik `docs/do-przeniesienia.md`. Przy kopiowaniu
  z GameLaboratory tutaj najpierw commit samej kopii („Kopia z GameLaboratory <commit>”), potem zmiany.

## Co to jest

**Poligon GameLaboratory** (właściciel, 2026-11-30): tu powstają nowe pomysły — laboratoria, kity, zachowania — a potem
są przenoszone do GameLaboratory (repozytorium `michalstankiewicz4-cell/GameLaboratory`) i dopasowywane do budowy
silnika (ścieżki, wspólna scena bazowa, zapis ustawień, doktor modeli). Poprawki, które wracają stamtąd, opisuje
`docs/gamelaboratory-fixes.md`.

Na początku miała to być gra przeglądarkowa: sterujesz małą trąbą powietrzną, która rośnie, gdy zjada rzeczy. Małe
i średnie lekkie rzeczy zjada (rośnie), średnie ciężkie podnosi i nosi w wirze — można nimi rzucać w budynki, które
pękają tak, jak są zbudowane (szyby, mury, dachówki, stropy). Kod gry (`js/game/`, `game.html`) zostaje tutaj.

## Skąd jest kod

- Kopiowany z GameLaboratory (kopie, nie linki): UI (`ui/`, `fonts/`), Three.js r186 (`vendor/three/`), niebo SkyKit
  (`js/envs/sky/skykit.js`), trąba (`js/envs/sky/tornado.js` — dopisane `rc`, `top`, `vmax` w `set()` i okrągły pył),
  potok kamery (`js/render/sea/look.js`), MatKit (`js/render/materials/`), PlantKit (`js/models/plants/plantkit.js`),
  RockKit (`js/models/rocks/`), ogień FireKit (`js/render/effects/fire/`), przedmioty JunkKit (`js/models/junkyard/items/`), CityKit z budynkami Warszawy
  z OpenStreetMap (`js/models/city/`, w tym `landmarks/` — Pałac Kultury i wieżowce), doktor modeli (`tools/doctor/`,
  opis `docs/tools/doctor.md` — z ulepszeniami do przeniesienia z powrotem).
- Poprawki, które sesja z GameLaboratory wprowadziła w kodzie Tornado.io (co, gdzie, dlaczego): `docs/gamelaboratory-fixes.md`
  — przeczytać przed zmianą plików, które tam są wymienione.
- Nowe: DestructKit (`js/destruct/`), HouseKit (`js/models/houses/`), scena (`js/core/stage.js`), grunt i przedmioty
  (`js/world/`), gra (`js/game/`), laboratorium zniszczeń (`labs/destruction.html`, `js/labs/destruction/`),
  ulice StreetKit (`js/models/streets/`) i laboratorium ulic (`labs/streets.html`) — próbki, w grze jeszcze nieużyte;
  DeformKit (`js/deform/` — deformacja blachy podpinana do zwykłego modelu) i laboratorium deformacji
  (`labs/deformation.html`) — do przeniesienia do GameLaboratory; MechKit (`js/models/mech/` — elementy mechaniczne),
  napęd z portami (`js/behaviors/mech/drive.js`) i laboratorium mechaniki (`labs/mechanics.html`).
- Strandbeest (2026-12-07): maszyna krocząca Jansena napędzana wiatrem — model `js/models/mech/linkage/`, bryły sztywne
  XPBD `js/behaviors/mech/rigid.js` (sworznie, hitboksy z tarciem o grunt), wiatr `js/behaviors/mech/strandbeest.js`,
  laboratorium `labs/strandbeest.html` (opis `docs/labs/strandbeest.md`). Ruch tylko z sił i więzów — bez ustawiania
  kątów i bez wyliczania kroku z geometrii.
- Pierwiastki w laboratorium chemicznym (2026-12-07): Li, Na, K, Ga, Hg — model `js/behaviors/chem/metals.js`
  (dane z AtomKit `js/models/atoms/`, kopia z GameLaboratory), obraz `js/render/chem/metal-pieces.js`, etanol jako
  drugi rozpuszczalnik w `chem.js`, okno Pierwiastki w `labs/chemistry.html` (opis `docs/labs/chemistry.md`).
- Chemia z danych i reguł (2026-12-07): baza substancji `js/behaviors/chem/substances.js` (ΔfH, ΔfG, S°, Ksp — z niej
  ciepła reakcji i stałe równowagi), właściwości pierwiastków `js/models/atoms/elements-chem.js` (generator
  `tools/atoms/build-elements-chem.mjs`) i `props.js`, tablica pierwiastków w laboratorium chemicznym. Nowe reakcje
  dopisuje się jako klasę (reguła + dane), nie jako parę substancji; liczby z tablic, nie dobierane do efektu.
- Warstwy cieczy i skraplanie (2026-12-09): ciecze niemieszające się z wodą `ORG` w `chem.js` (warstwy nad i pod wodą,
  zmydlanie `SAPONIFY`), metal w stosie warstw (`metals.js`), skraplanie pary wodnej `js/behaviors/chem/condense.js`.
- Tryb gry laboratorium chemicznego (2026-12-09): `labs/chem-play.html` — to samo laboratorium bez bocznych okien,
  nakładka `js/labs/chemistry/play.js` (zaznaczanie, duch przy przenoszeniu, przelewanie przeciąganiem, pierścień
  czynności, szuflady, menu PPM), wygląd `ui/pages/chem-play.css`, opis `docs/labs/chem-play.md`.
- Lampa UV, warunki pracowni, mikroskop (2026-12-09): fluorescencja `js/behaviors/chem/fluo.js`, temperatura
  i ciśnienie `js/behaviors/chem/env.js` (zamarzanie i termostat w `chem.js`/`chemistry.js`), mikroskop z pipetą
  i szkiełkiem `js/labs/chemistry/scope.js`, pokrój kryształów `js/behaviors/chem/crystals.js`.
- Laboratorium chemiczne — wydajność (2026-12-09): butelki na półkach bez kroku chemii w spoczynku (`v.calm`), szkło
  z półek jako instancje (`shelfGlass`, oryginały na warstwie 1 dla promienia wybierania), nieruchome meble scalone
  (`js/render/merge-static.js`, części ruchome oznaczać `userData.moves`), cienie tylko po zmianie (`shadowWatch`),
  bąble w shaderze; nowy duży sprzęt — sprawdzić, czy nie psuje tych założeń (np. rzuca cień i rusza się bez zmiany
  macierzy).
- Laboratorium modeli sprzętu chemicznego (2026-12-07): `labs/chem-models.html`, katalog `js/labs/chem-models/catalog.js`
  (każdy model ChemKit z ustawieniami; ten sam katalog czyta doktor modeli — nowy model chemiczny dopisuje się tam).
- Pascaline (2026-12-07): kalkulator Pascala (3 kolumny) — model `js/models/mech/pascaline/`, maszyna w świecie brył
  `js/behaviors/mech/pascaline.js` (rysik w ręce, ręka skryptowa), laboratorium `labs/pascaline.html` (opis
  `docs/labs/pascaline.md`). `rigid.js` ma styk kapsuł między bryłami, sprężyny w sworzniach i uchwyt punktu.
- Skały i minerały (2026-12-14): przecięty agat AgateKit `js/models/rocks/agate.js` (pasma z odległości od ściany
  pustki, geody z kwarcem i ametystem; prawdziwa geometria połówki, bez płaszczyzn przycinania — pod doktora),
  laboratorium `labs/rocks.html` (opis `docs/labs/rocks.md`), doktor `python3 tools/doctor.py rocks/`.
- Cięcie kamienia (2026-12-14): scena z widoku pierwszej osoby `labs/stone-cut.html` (`js/labs/stone-cut/`, opis
  `docs/labs/stone-cut.md`) — piła do kamienia na mokro `js/models/workshop/stone-saw.js`, imadło `saw-vise.js`, dłonie z przegubami i IK
  `js/models/human/fps-hands.js` (proporcje z LifeKit GameLaboratory), woda LiquidKit `js/render/fluid/liquid.js`
  i `js/core/units.js` (kopie z GameLaboratory); doktor `workshop/`, `human/`. Dźwięk: SfxKit i mikser z GameLaboratory
  (`js/audio/`) z nowym dźwiękiem `stonesaw` — do przeniesienia z powrotem.
- Kamera filmowa (2026-12-14, początek studia filmowego — plan: film „Łowcy burz”): `labs/film-camera.html`
  (`js/labs/film-camera/`, opis `docs/labs/film-camera.md`) — obiektyw i migawka z optyki (LensKit
  `js/render/film/lens.js`), klatka z podklatek: rozmycie ruchu i głębia ostrości (ShootKit `js/render/film/shoot.js`),
  ujęcia jako funkcje czasu bez pamięci (RigKit `js/render/film/rigs.js` — nowe ujęcie dopisuje się tam); Polonez
  z GameLaboratory (kopia RoadKit `js/models/road/`). Wszystko, co się rusza w kadrze, ustawiać z czasu (podklatki
  pytają o dowolną chwilę w czasie otwarcia migawki), nie przyrostami z klatki na klatkę. Zapis do MP4: RecordKit
  `js/render/film/record.js` (WebCodecs, mp4-muxer w `vendor/mp4-muxer/`), dźwięk offline SoundtrackKit
  `js/render/film/sound.js` (SfxKit `loopInto` — do przeniesienia z powrotem).
- Studio filmowe (2026-12-14): `labs/film-studio.html` (`js/labs/film-studio/`, opis `docs/labs/film-studio.md`) —
  montaż jako dane (EditKit `js/render/film/edit.js`: projekt JSON, `normalizeProject`, `layout`, `at`, napisy),
  złożenie klatki (CompositeKit `js/render/film/composite.js`: korekcja, przenikanie, czerń, napisy), plan zdjęciowy
  wspólny z kamerą (`js/labs/film-camera/set.js`). Nowe pole projektu — w `normalizeProject` (tylko poprawne wartości).
  Animacja: klatki kluczowe AnimKit `js/render/film/anim.js` (ujęcie: `shot.anim`, akcja: `world.speedKeys`,
  `tornadoKeys`), ścieżki PathKit `js/render/film/path.js`, kierowca `set.drive` (droga z całki prędkości, skręt
  z krzywizny trasy) — wszystko z czasu, bez pamięci między klatkami. Obsada (`js/labs/film-camera/cast.js`: ludzie
  LifeKit z GameLaboratory w fotelach, IK rąk na kierownicy, wsiadanie) i dialog (kwestie w czasie akcji; VoiceKit
  `planBabble` — jeden plan dla głosu i ust, LipsyncKit `js/render/film/lipsync.js`). Kopie z GameLaboratory: LifeKit,
  `js/models/human/`, VoiceKit (z `planBabble` — do przeniesienia z powrotem). Silnik filmu `js/labs/film-studio/engine.js`
  (wspólny ze playerem `tools/player.html`, opis `docs/tools/player.md`), narzędzia AI: scenariusz ScriptKit
  `js/render/film/script.js`, samokadrowanie, storyboard i lekarz filmu `js/labs/film-studio/tools.js`, dziennik
  poleceń w studiu; galeria nagrań FilmLibrary `js/render/film/library.js` (IndexedDB).
- Laboratorium mowy (2026-12-14): `labs/speech.html` (`js/labs/speech/`, opis `docs/labs/speech.md`) — SpeechKit
  `js/audio/speech/` (wymowa z reguł `g2p.js`, prozodia `prosody.js`, syntezator formantowy LF `synth.js`, głoski
  `phones.js`). Kod własny z opisów fonetyki — nie kopiować cudzych syntezatorów (eSpeak NG itp.). Nowa kategoria
  laboratoriów „sound” (kropka w `ui/shell/menubar.css` — do przeniesienia). Studio mówi kwestie SpeechKit
  (`js/labs/film-camera/set.js` → `script`), film „Łowcy burz” to przykład `SAMPLE_FILM` w `edit.js`; trąba z kluczy
  miejsca (`set.tornadoPath`, `tornadoPos`). W `js/envs/sky/tornado.js` poprawione: kolor lejka nad lądem w sRGB i dół
  lejka przy gruncie — do przeniesienia do GameLaboratory.
- Laboratorium biologiczne (2026-12-16): `labs/biology.html` (`js/labs/biology/`, opis i analiza `docs/labs/biology.md`) —
  GrowKit `js/models/plants/growkit/` (wzrost drzewa: model samoorganizujący się, reguła Leonarda, fenologia; kora
  i liście liczone kodem). Kształt drzewa wynika z symulacji — nie poprawiać go ręcznie, tylko parametrami gatunku
  (`species.js`) albo regułami modelu. Kopia z GameLaboratory: `js/render/translucency.js`.
  Przycinanie (2026-12-16): cięcia w symulacji `grow.js` (`cuts`, `applyCut`, rana `cutWound`) — reakcja drzewa
  z reguł opisanych w `docs/labs/biology.md` → „Przycinanie” (z badań, ze źródłami); nowe zachowanie po cięciu dopisywać
  jako regułę z liczbami z badań, nie dobierać pod efekt.
  Liczenie w wątku `js/models/plants/growkit/grow-worker.js` (wynik growTree bez funkcji — da się przesłać; `sp`
  dokłada strona), limit metamerów `maxNodes`; BiologyApi liczy na stronie od razu.
  Gatunki (`species.js`): dąb i lagerstremia (2026-12-16) — wspólny rdzeń, reguły gatunku włączane polami `opposite`,
  `flower`, `basal`, `prune`, `look`; nowy gatunek nie może zmienić wyniku dębu (sprawdzać: ziarno 1, przykład z ziarnem 7).
  Rośliny zielne (2026-12-16): model w sezonie `js/models/plants/growkit/herb.js` (gatunek z polem `herb`; kalendarz,
  nie konkurencja o światło), kwiaty z części `HERB_FLOWER` w `mesh.js` (nowy typ kwiatu dopisuje się tam); bez przycinania.
  Przycinanie tylko dla gatunków z regułami cięcia z badań (dąb, lagerstremia); pozostałe mają `noPrune` (brzoza,
  wierzba) albo `herb`.
  Pędy zwisające i łukowate (wierzba, róża): pole gatunku `weep` w `grow.js` (grawitropizm wzdłuż pędu). Kwiaty
  i owoce drzew i krzewów na krótkich pędach: pole `bloom` (części z `HERB_FLOWER`).
- Dąb z symulacji (2026-12-25): `labs/oak.html` (`js/labs/oak/`, opis `docs/labs/oak.md`) — wygląd z `pokazy/dab/`, drzewo z GrowKit (gatunek `OAK`)
  liczone w `oak-worker.js`. Kształt, grubości, liście i fenologia tylko z danych; w tym folderze zmienia się wyłącznie wygląd. Jeszcze nierozbite na
  wspólne części (właściciel). Po zmianie w `grow.js` albo `mesh.js` (miejsca liści) sprawdzić też tę stronę.
- Nasz dąb z upiększeniami (2026-12-25): `labs/oak-beauty.html` — laboratorium biologiczne (`biology.js`, tryb `data-mode="oak"`), opis
  `docs/labs/oak-beauty.md`. Upiększenia tylko dokładają się z zewnątrz do gotowych materiałów (`js/render/nature/`, łąka `js/world/meadow.js`,
  spis i przełączniki `js/labs/biology/beauty.js` → `PARTS`); każde da się wyłączyć, a wszystkie wyłączone = widok biologii. Drzewa nie zmieniają.
  Nowe upiększenie = wpis w `PARTS` i osobny plik. `mesh.js` `{ fine: true }` tylko tu — biologia i genetyka bez zmian.
- Laboratorium genetyczne (2026-12-16): `labs/genetics.html` — ta sama strona co biologia (`biology.js`, tryb
  `data-mode="genetics"`), DNA `js/models/plants/growkit/dna.js` (geny = allele gatunków, `fromDNA` składa gatunek),
  opis `docs/labs/genetics.md`. Nic spoza repertuaru: gen bierze pola dawcy bez zmian, bez wartości pośrednich.
  Nowy gatunek w `species.js` — dopisać literę w `CODE` i sprawdzić allele genów (`GENES`).
- Kuźnia (2026-12-21): `labs/forge.html` (`js/labs/forge/forge.js`, opis i źródła `docs/labs/forge.md`) — ForgeKit:
  stal z pierwiastków `js/behaviors/forge/steel.js` (wzory z literatury, założenia opisane w docs), kęs jako siatka
  materiału `js/behaviors/forge/billet.js` (współrzędna w = miejsce w stosie warstw; kucie, skręcanie i szlif zmieniają
  tylko położenia), obraz `js/render/forge/` (żar z prawa Plancka, barwy nalotowe z optyki cienkiej warstwy), modele
  `js/models/workshop/forge-tools.js`. Sterowanie (właściciel): myszka — młot i miejsce uderzenia, A / D — piec /
  kowadło / hartowanie / stół; przy kowadle W / S — przesuw kęsa, Q / E — siła; w piecu i przy zbiornikach W / S — góra
  / dół. Róg kowadła (wyciąganie, gięcie — `billet.bend`), szlifierka (płaszczyzny w układzie przekroju, przebudowa
  przekroju zachowuje brzeg), ocena wyrobu (`billet.inspect`, progi `LIMITS_Q` w `forge.js` — jawne założenia).
  Nowe zjawisko dopisywać jako wzór z liczbami ze źródła albo jawne założenie w docs, nie dobierać pod efekt.
- Terrarium w słoiku (2026-12-21): `labs/terrarium.html` (`js/labs/terrarium/terrarium.js`, opis i źródła
  `docs/labs/terrarium.md`) — symulacja `js/behaviors/terrarium/terrarium.js` (bez Three.js; bilans węgla i wody ma się
  zamykać — sprawdzać `carbon(T)` i `water(T)` po zmianie), obraz `js/models/terrarium/terrarium-mesh.js` (ilości na
  obrazie z symulacji: liście z powierzchni liści, kępki mchu z masy, krople z masy skroplin), doktor `terrarium/`.
  Dżdżownice i ślimaki (2026-12-22): bilans osobnika w `animals()` (liczby ze źródeł w docs), wygląd
  `js/models/terrarium/fauna.js`; rośliny opierają się o szkło (`chain`, `ellipse` z `wall` w terrarium-mesh.js).

- Zwierzęta (2026-12-22): chomik, wiewiórka, gołąb, kura, kaczka, zwinka, padalec, żaba trawna, rzekotka,
  kameleon — `labs/{hamster,squirrel,pigeon,hen,mallard,sand-lizard,slow-worm,common-frog,tree-frog,chameleon}.html`, opisy
  i źródła `docs/labs/<nazwa>.md`, tylko dorosłe (właściciel). **Gatunek to dane** w `js/models/life/creatures/<nazwa>.js`; zwierzę
  składa zestaw: BirdKit `js/models/life/birdkit.js` (ptaki; wymiary w jednostkach gołębia, `u` — ile razy większy) albo
  MammalKit `js/models/life/mammalkit.js` (małe ssaki, sierść w warstwach) albo HerpKit `js/models/life/herpkit.js` (gady i płazy; metry, łuski w shaderze). Nowe zwierzę = nowy plik danych, nie kopia zestawu —
  z tego ma powstać mieszanie genów (TODO.md). Zmiana zestawu nie może zmienić pozostałych gatunków (porównać zrzuty przed i po).
  Ruch: `js/models/life/move/bird.js` (chód, pływanie, lot; postawa z `pose`) i `rodent.js` (chód, kłus, skoki, siad), `herp.js` (jaszczurka, pełzanie, skok żaby,
  gałąź). Barwa kameleona: `js/behaviors/life/chameleon-skin.js` — zmieniać stan skóry (odstęp kryształów, melanina), nie kolor. Wzory piór
  (pasy, prążki, lusterko) to pola piór w shaderze (`glsl` gatunku). Strona: `js/labs/shared/animal-lab.js` (chomik ma jeszcze
  własną), szkielet `js/labs/shared/bone-view.js`. Doktor `life/`. SkinKit i `quad.js` skopiowane z GameLaboratory, nieużywane.
- Gołąb miejski z danych (2026-12-25): `labs/city-pigeon.html` (`js/labs/city-pigeon/`, opis `docs/labs/city-pigeon.md`) — wygląd z `pokazy/golab/`, a przekroje,
  kości, pióra, barwy i ruch przez `data.js` z `creatures/pigeon.js`, BirdKit (`wingFeathers`, `wingSolver` — wspólny układ skrzydła) i `move/bird.js`. Liczb
  gatunku nie wpisywać w tym folderze. Zachowania z pokazu (gruchanie, czyszczenie piór, kąpiel, drzemka) to dodatek do pozy z danych.
- Nasz gołąb z upiększeniami (2026-12-25): `labs/pigeon-beauty.html` (`js/labs/pigeon-beauty/`, opis `docs/labs/pigeon-beauty.md`) — laboratorium gołębia
  (`animal-lab.js`, `setup`) i upiększenia z zewnątrz: `js/render/nature/bird-look.js` (pióra, oko, nogi każdego ptaka z BirdKit), rynek `js/world/square.js`.
  Każde da się wyłączyć, wszystkie wyłączone = widok laboratorium. Nowe upiększenie = wpis w `PARTS`.
- Genetyka zwierząt (2026-12-22): `labs/animal-genetics.html` (`js/labs/animal-genetics/`, opis `docs/labs/animal-genetics.md`) — GeneKit
  `js/models/life/genekit.js` składa zwierzę z części, które robią funkcje MammalKit, BirdKit i HerpKit; dawcy w jednym układzie
  `genes/donors.js`, barwy jako mapa `genes/coat.js`, DNA `genes/dna.js`. Nic spoza repertuaru, bez wartości pośrednich. Postawa i ruch
  `move/gene.js` mają wynikać z wymiarów i środka masy, zachowania `move/gene-acts.js` — z zasięgu (`can` zwraca pozę albo null). Nie poprawiać
  pojedynczych mieszanek, tylko regułę. Po zmianie sprawdzić losowe DNA i doktora `genes/`. Mieszanie ze zwierząt i roślin — TODO.md.

- Rakieta modelarska (2026-12-22): `labs/rocket.html` (`js/labs/rocket/rocket.js`, opis i źródła `docs/labs/rocket.md`) — RocketKit:
  fizyka `js/behaviors/rocket/` (bez Three.js, da się liczyć w node: `createFlight(projekt)`, `ignite()`, `run(s)`), modele
  `js/models/rocket/`, dym `js/render/rocket/plume.js`. Siły liczone osobno dla głowicy, pasków korpusu i każdego statecznika — skutki
  uszkodzeń mają wynikać z sił, nie ze skryptu. Nowa część, materiał lub silnik = dane w `parts.js` (z polem w `DEFAULTS`, `RANGE` albo
  `CHOICE`). Po zmianie fizyki sprawdzić całki krzywych i lot domyślny (ok. 340 m na C6). Doktor `rocket/`.
- Duże rakiety (2026-12-23): `labs/sounding-rocket.html`, `labs/orbital-rocket.html` (wspólne `js/labs/launch/launch.js`, opis i źródła
  `docs/labs/launch.md`) — fizyka `js/behaviors/launch/` (bez Three.js; `createLaunch(rodzaj, projekt)`, `ignite()`, `advance(s)`, `flyAll`),
  modele `js/models/launch/`, Ziemia i niebo `js/render/launch/earth-sky.js`, płomień i dym `jet.js`. Układ obraca się z Ziemią; początek sceny
  jest zawsze w rakiecie (precyzja). Nowy projekt = dane w `vehicles.js`. Po zmianie fizyki sprawdzić loty domyślne: sondażowa ok. 109 km,
  1270 m/s, 14 g; orbitalna ok. 493 × 516 km, 97,4°. Obrazy Ziemi robi `tools/earth/build-earth.py`. Doktor `launch/`.
- Fajerwerki (2026-12-23): `labs/fireworks.html` (`js/labs/fireworks/fireworks.js`, opis i źródła `docs/labs/fireworks.md`) — wzory jako dane
  `js/behaviors/fireworks/catalog.js` (nowy fajerwerk = wpis w `FW`; kreator ma używać tych samych pól), przebieg `show.js` (bez Three.js; tor
  z jawnego wzoru, ten sam w shaderze `js/render/fireworks/stars.js` — zmieniać oba naraz), poświata `post.js`, modele
  `js/models/fireworks/`. Barwy to świecenie pierwiastków; **nie podawać składów mieszanin ani proporcji** — także w kreatorze. Cienie liczone
  tylko, gdy coś świeci (`shadowMap.needsUpdate`), niebo tylko po ruchu kamery. Doktor `fireworks/`.
  Kreator (2026-12-23): projekt i magnes `js/behaviors/fireworks/design.js` (kula o promieniu 1 = kształt na niebie; nowy efekt = wpis w `FX`),
  pracownia `js/labs/fireworks/creator.js`. To układanka z barw i kształtów: bez prawdziwej budowy ładunku, zapalania i mieszanin.
- Glob, strona startowa (2026-12-23, test): `index.html` (`js/globe/globe.js`, opis `docs/globe.md`) — wszystkie sceny w miejscach na prawdziwej Ziemi.
  **Nowe laboratorium = wpis także w `js/globe/places.js`** (miejsce, powód, co tam stoi — `sights.js`). Laboratorium wczytuje się dopiero po wejściu,
  w ramce; przełącznik „Glob” / „UI” (kafelki z GameLaboratory) `js/globe/start.js`; powrót przez `window.parent.GlobeHome` (`ui/shell/menubar.js`, `nav.js`). Na orbicie nie wczytywać niczego poza globem.
- Gra strategiczna (2026-12-23): `labs/war.html` (`js/labs/war/war.js`, opis i źródła `docs/labs/war.md`) — przebieg `js/behaviors/war/` (bez
  Three.js, w wątku `worker.js`; w node: `createWar(map)`, `step(maxStep())`), liczby tylko w `rules.js`, dane mapy `assets/war/` robi `tools/war/`.
  Wzory terenu, lasu i domów są w `map.js` **i** w shaderze `js/render/war/ground.js` — zmieniać oba naraz. Bez udawanej skali: z daleka znaki i punkty,
  nie powiększone modele. Armie są umowne i równe — nie wpisywać prawdziwych wojsk. Po zmianie: doktor `war/`, kilka dni wojny w node (regiony
  zmieniają właściciela, zapasy maleją, nikt nie stoi bez końca).
- Silnik spalinowy (2026-12-22): `labs/engine.html` (`js/labs/engine/engine.js`, opis i źródła `docs/labs/engine.md`) — EngineKit: fizyka
  `js/behaviors/engine/` (bez Three.js; `createEngine()`, `pull()`, `advance(s)`), części `js/models/engine/` (mm w `solids.js`, metry na
  wyjściu), powierzchnie i przekrój `js/render/engine/metal.js`. Każda bryła musi być zamknięta (zaślepki przekroju z bufora szablonu);
  otwarte krawędzie wykrywa doktor `engine/`. Część = wpis `part(...)` z `needs` (musi już być) i `blocked` (nie może zasłaniać) — kolejność
  składania wynika z nich. Materiał z polem `cut` jest przecinany i prześwietlany, bez niego (części ruchome) zostaje cały.
  Zużycie (`newWear()`, `WEAR`) liczy się w kroku fizyki z nacisku i drogi, obraz (`kit.wear`, `setWear`) tylko je czyta. Po zmianie fizyki
  sprawdzić moment przy 2500 (dane 10,3 N·m) i moc przy 3600 obr/min (3,6 kW).
- Laboratorium losowości (2026-12-22): `labs/randomness.html` (`js/labs/randomness/`, opis i źródła `docs/labs/randomness.md`) — fizyka
  `js/behaviors/random/` (bez Three.js; `throwDie(p)`, `dropPick`), kostka z dowolnymi ścięciami `js/models/random/die-mesh.js`, zamsz
  `js/render/materials/suede.js`. Przypadek tylko w `hand()` — sam rzut ma być w pełni wyznaczony. π nie używać w losowaniu wykałaczek. Po
  zmianie fizyki: ten sam rzut dwa razy = ten sam wynik, zgodność przy mniejszym kroku, bezwładność sześcianu m·a²/6. Doktor `random/`.
- Blackjack do nauki liczenia kart (2026-12-22): `labs/blackjack.html` (`js/labs/blackjack/`, opis, źródła i sprawdzenie
  `docs/labs/blackjack.md`) — karty i szanse `js/behaviors/cards/` (bez Three.js), modele `js/models/cards/card-mesh.js`. Strategia i progi
  wynikają z rachunku w `odds.js`, nie wpisywać tabel. Nowe tasowanie = wpis w `SHUFFLES` (skład buta bez zmian), nowa lekcja = wpis w
  `lessons.js`. Objaśnienia w trakcie gry i zasady dla początkujących: `coach.js` (`coach`, `event`, `RULES`, `COUNTING`), dymki `tiptext.js` i zestaw `js/labs/shared/tips.js` (`data-tip`, `tipAt`, `terms`). Bez pieniędzy i bez zachęcania do hazardu. Po zmianie: przewaga kasyna ok. 0,4% (6 talii, 3 do 2, S17), gra i symulacja
  zgodne. Doktor `cards/`.

## DestructKit — zniszczenie wynikające z budowy modelu

- Budynek = części (HouseKit): każda to wielokąt wypukły wyciągnięty na grubość, z materiałem i podporami.
- Materiał (`js/destruct/materials.js`) wybiera wzór pękania (`js/destruct/patterns.js`): mur — warstwy i cegły,
  beton — Woronoj, deski — wzdłuż słojów, szkło — promieniście, dachówka — rzędy, blacha — arkusze, belka — odcinki.
- Statyka: część stoi, dopóki stoi to, na czym się opiera (`need` — ułamek podpór); kawałki pękniętej części trzymają się,
  dopóki łączą się (wspólną krawędzią) z podporą. Część bez podparcia spada w całości i pęka o ziemię.
- Rysowanie: jeden BatchedMesh na materiał (bez odrzucania części na CPU — karta rysuje; szkło sortowane), zmiany
  wysyłane na kartę częściowo (`js/render/partial-upload.js`). Fizyka odłamków: `js/destruct/physics.js` (środowisko ląd),
  w grze w osobnym wątku (`js/destruct/physics-worker.js`, środowisko wątku `js/game/physics-env.js`). Drobny gruz tylko
  do oglądania liczy karta (`js/destruct/chips.js`), poza fizyką.
- Budynki miasta w grze: wygląd z CityKit (laboratorium miasta), części do zniszczenia z tych samych danych
  (`js/models/houses/landmark-house.js`) ukryte do pierwszego uszkodzenia (`world.addHouse(…, { hidden: true })`) —
  na kartę trafiają dopiero wtedy, po kawałku.
- Pożary: wygląd FireKit (z GameLaboratory: `labs/effects-land.html` — zmiany ognia najpierw tam, potem kopia),
  rozprzestrzenianie `js/destruct/burn.js`. Palą się tylko materiały z polem `burn` (materials.js), palne przedmioty
  (`ITEM_BURN`), drzewa i trawa; niepalne nie przenoszą ognia.
- Nie poprawiamy wyglądu pojedynczych budynków ręcznie — poprawka idzie do wzoru albo do HouseKit, ogólnie.

## Wygląd

- Jeden wygląd: UI z GameLaboratory, kopia 1:1 (`ui/style`, `ui/shell`; motyw dzienny i nocny), tokeny w `ui/style/tokens.css`. Nasze dopiski tylko
  w `ui/pages/` (wspólny: `poligon.css`). Barwy z tokenów, a napis na własnym ciemnym tle — barwą stałą, bo motyw dzienny ma ciemny tekst.
- Zapisy przeglądarki osobno od GameLaboratory (właściciel, 2026-12-23): `localStorage` i `sessionStorage` tylko `tornado.*`, IndexedDB
  `tornado-*` — obie strony są pod jednym adresem github.io i mają wspólną pamięć. Czyścić tylko swoje, nigdy `localStorage.clear()`.
  Przy kopiowaniu UI z GameLaboratory (`gamelab.*`, `labsHub.*`) zmienić nazwy i zachować naszą wersję `wipeBrowser`.
- Bez `<style>` i `style=` w stronach (CSP `style-src 'self'`); własne reguły strony w `ui/pages/<strona>.css`.
- Nowy CSS właściwościami logicznymi (`inset-inline-start`, `margin-inline-end`…).
- Grafika realistyczna: tekstury z MatKit, prawdziwe wymiary i masy (metry, kg).

## Wersje

- `ui/data/versions.js` (gra: `app`, laboratoria osobno), zmiany w `CHANGELOG.md`. x.y.z — y: funkcja, z: poprawka.
