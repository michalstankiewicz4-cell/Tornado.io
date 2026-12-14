/* =======================================================================
   TORNADO.IO · CATALOG — gra i laboratoria w jednym miejscu
   =======================================================================
   Klasyczny skrypt przed ui/shell/menubar.js (UI skopiowane z GameLaboratory). Czyta go pasek menu (listy, nazwy,
   Pomoc → opis, Opcje → reset zapisanych ustawień). Nowe laboratorium: wpis tutaj i wersja w ui/data/versions.js.
   ======================================================================= */
window.GameLabCatalog =
/*JSON*/{
  "start": { "saved": ["tornado.game."] },
  "cats": {
    "game": { "name": "Game", "namePl": "Gra" },
    "matter": { "name": "Destruction", "namePl": "Zniszczenia" },
    "world": { "name": "Streets and routes", "namePl": "Ulice i trasy" },
    "mech": { "name": "Mechanics", "namePl": "Mechanika" },
    "earth": { "name": "Geology", "namePl": "Geologia" }
  },
  "labs": [
    {
      "file": "labs/destruction.html",
      "cat": "matter",
      "name": "Destruction lab",
      "namePl": "Laboratorium zniszczeń",
      "doc": "docs/labs/destruction.md",
      "desc": "Buildings made of real parts that break the way they are built: brick walls into courses and bricks, concrete into slabs, planks along the grain, glass into radial shards, roofs into tiles and sheets; statics, debris physics, thrown objects and wind.",
      "descPl": "Budynki z prawdziwych części, które pękają tak, jak są zbudowane: mur na warstwy i cegły, beton na płaty, deski wzdłuż słojów, szyby promieniście, dachy na dachówki i arkusze; statyka, fizyka odłamków, rzucone przedmioty i wiatr.",
      "kind": "lab",
      "kit": "DestructKit, HouseKit",
      "phrases": ["zniszczenia", "budynki", "pękanie", "gruz"],
      "saved": ["tornado.destruction."],
      "art": { "bg": ["#3a2f2a", "#16120f"], "svg": "<path d=\"M30 92V50L70 26L110 50V92Z\" fill=\"#8e3b26\"/><path d=\"M120 92L130 70L150 80L160 92Z\" fill=\"#9a4b35\"/>" }
    },
    {
      "file": "labs/deformation.html",
      "cat": "matter",
      "name": "Deformation lab",
      "namePl": "Laboratorium deformacji",
      "doc": "docs/labs/deformation.md",
      "desc": "Steel 200 l drums under press blocks: upright, tilted 23°, 45° and 68° against concrete supports, and on the side between chocks; the sheet metal bends permanently (length and bending constraints with plasticity). Press speed from zero.",
      "descPl": "Stalowe beczki 200 l pod blokami prasy: pionowo, pochylone o 23°, 45° i 68° na betonowych podporach i bokiem między klinami; blacha gnie się trwale (więzy długości i zginania z plastycznością). Prędkość prasy od zera.",
      "kind": "lab",
      "kit": "DeformKit",
      "phrases": ["deformacja", "zgniatanie", "blacha", "beczki"],
      "saved": ["tornado.deformation."],
      "art": { "bg": ["#2a3038", "#121519"], "svg": "<path d=\"M60 30H140V44H60Z\" fill=\"#7c8388\"/><path d=\"M74 50H126L130 66L120 74L132 84L126 96H74L68 84L80 74L70 66Z\" fill=\"#1f4f8f\"/>" }
    },
    {
      "file": "labs/mechanics.html",
      "cat": "mech",
      "name": "Mechanics lab",
      "namePl": "Laboratorium mechaniki",
      "doc": "docs/labs/mechanics.md",
      "desc": "Motion transmission: every part on its own with settings (teeth, module, pressure angle, chain type, belt profile, motor power…), computed data, warnings and ports; and one machine built from elements joined by ports — motor, jaw coupling, involute gears, a two-stage gearbox in an acrylic case, roller chain, V-belt, flange coupling, a shaft with two Cardan joints, a planetary gear and a disc brake; speed, direction and torque of every part follow from the connections.",
      "descPl": "Transmisja ruchu: każdy przedmiot osobno z ustawieniami (zęby, moduł, kąt przyporu, rodzaj łańcucha, profil pasa, moc silnika…), wyliczonymi danymi, ostrzeżeniami i portami; oraz jedna maszyna z elementów połączonych portami — silnik, sprzęgło kłowe, zębatki o zarysie ewolwentowym, przekładnia dwustopniowa w obudowie z akrylu, łańcuch rolkowy, pas klinowy, sprzęgło kołnierzowe, wał z dwoma przegubami Cardana, przekładnia planetarna i hamulec tarczowy; prędkość, kierunek i moment każdej części wynikają z połączeń.",
      "kind": "lab",
      "kit": "MechKit",
      "phrases": ["mechanika", "zębatki", "przekładnie", "łańcuch", "pas", "sprzęgła"],
      "saved": ["tornado.mechanics."],
      "art": { "bg": ["#2e2a22", "#121110"], "svg": "<circle cx=\"78\" cy=\"60\" r=\"26\" fill=\"#c09a4a\"/><circle cx=\"78\" cy=\"60\" r=\"8\" fill=\"#121110\"/><circle cx=\"124\" cy=\"60\" r=\"18\" fill=\"#8e959b\"/><circle cx=\"124\" cy=\"60\" r=\"6\" fill=\"#121110\"/>" }
    },
    {
      "file": "labs/strandbeest.html",
      "cat": "mech",
      "name": "Strandbeest lab",
      "namePl": "Laboratorium Strandbeest",
      "doc": "docs/labs/strandbeest.md",
      "desc": "Theo Jansen's walking machine at beach scale on slightly uneven sand: 12 legs of 11 bars each (Jansen's numbers), a crankshaft with two Savonius rotors driven by the wind; the gait comes from rigid-body dynamics — pins, foot hitboxes with friction on sand, wind on the blades and tubes.",
      "descPl": "Maszyna krocząca Theo Jansena w skali plażowej na lekko nierównym piasku: 12 nóg po 11 prętów (liczby Jansena), wał korbowy z dwoma wirnikami Savoniusa napędzany wiatrem; krok wynika z dynamiki brył sztywnych — sworznie, hitboksy stóp z tarciem o piasek, wiatr na łopatach i rurach.",
      "kind": "lab",
      "kit": "MechKit (linkage), XPBD",
      "phrases": ["strandbeest", "jansen", "maszyna krocząca", "wiatr", "bryły sztywne"],
      "saved": ["tornado.strandbeest."],
      "art": { "bg": ["#3a3426", "#14120d"], "svg": "<path d=\"M60 54H140\" stroke=\"#e6d7a2\" stroke-width=\"5\"/><path d=\"M70 54L56 96M90 54L104 96M110 54L96 96M130 54L144 96\" stroke=\"#e6d7a2\" stroke-width=\"4\"/><circle cx=\"100\" cy=\"34\" r=\"16\" fill=\"none\" stroke=\"#c9cdd1\" stroke-width=\"4\"/>" }
    },
    {
      "file": "labs/pascaline.html",
      "cat": "mech",
      "name": "Pascaline lab",
      "namePl": "Laboratorium Pascaline",
      "doc": "docs/labs/pascaline.md",
      "desc": "A simplified Pascal's calculator with three columns: a stylus pushes the spokes, roller detents hold the digits, a lever with a pawl carries the tens; addition, subtraction by nines' complement, zeroing. Motion comes only from rigid bodies touching each other.",
      "descPl": "Uproszczona maszyna Pascala z trzema kolumnami: rysik pcha szprychy, zapadki z rolkami ustalają cyfry, dźwignia z zapadką przenosi dziesiątki; dodawanie, odejmowanie przez dopełnienie do 9, zerowanie. Ruch wyłącznie ze styku brył sztywnych.",
      "kind": "lab",
      "kit": "MechKit (Pascaline), XPBD",
      "phrases": ["pascaline", "kalkulator mechaniczny", "przeniesienie", "zapadka", "bryły sztywne"],
      "saved": ["tornado.pascaline."],
      "art": { "bg": ["#2f2618", "#120e08"], "svg": "<rect x=\"36\" y=\"40\" width=\"128\" height=\"56\" rx=\"4\" fill=\"#6b4428\"/><circle cx=\"66\" cy=\"62\" r=\"14\" fill=\"none\" stroke=\"#c8a24e\" stroke-width=\"3\"/><circle cx=\"100\" cy=\"62\" r=\"14\" fill=\"none\" stroke=\"#c8a24e\" stroke-width=\"3\"/><circle cx=\"134\" cy=\"62\" r=\"14\" fill=\"none\" stroke=\"#c8a24e\" stroke-width=\"3\"/>" }
    },
    {
      "file": "labs/building.html",
      "cat": "matter",
      "name": "Building materials lab",
      "namePl": "Laboratorium materiałów budowlanych",
      "doc": "docs/labs/building.md",
      "desc": "Brick by brick on mortar: solid, perforated, clinker, calcium silicate and reclaimed bricks in four sizes snap to the masonry grid (65 mm in plan, 75 mm courses) and rotate; mortar fills the bed and head joints. Boards of four woods, floors (porcelain, terracotta, oak floorboards, laminate, parquet). Gypsum plaster applied with a trowel, smoothed while workable, sanded when dry, painted with a roller; drying over time and material quantities.",
      "descPl": "Cegła po cegle na zaprawie: pełna, dziurawka, kratówka, klinkier, silikatowa i rozbiórkowa w czterech formatach przyciągają się do siatki murarskiej (65 mm w planie, warstwy co 75 mm) i obracają; zaprawa wypełnia spoiny wsporne i czołowe. Deski z czterech gatunków drewna, posadzki (gres, terakota, deski dębowe, panele, parkiet). Tynk gipsowy nakładany pacą, wygładzany, póki jest plastyczny, szlifowany suchy, malowany wałkiem; schnięcie w czasie i zużycie materiałów.",
      "kind": "lab",
      "kit": "BuildKit",
      "phrases": ["cegły", "zaprawa", "tynk", "malowanie", "posadzki"],
      "saved": ["tornado.building."],
      "art": { "bg": ["#3a2f2a", "#16120f"], "svg": "<path d=\"M40 40H96V56H40ZM100 40H156V56H100ZM70 60H126V76H70ZM40 60H66V76H40ZM130 60H156V76H130ZM40 80H96V96H40ZM100 80H156V96H100Z\" fill=\"#9b4a33\"/><path d=\"M156 40H170V96H156Z\" fill=\"#e9e6de\"/>" }
    },
    {
      "file": "labs/chem-models.html",
      "cat": "matter",
      "name": "Chemistry equipment models lab",
      "namePl": "Laboratorium modeli sprzętu chemicznego",
      "doc": "docs/labs/chem-models.md",
      "desc": "Every model from the chemistry lab on its own, with settings: beakers, flasks, test tube, measuring cylinder, burette, funnel, reagent bottles, metals in jars, thermometer, stoppers, Bunsen burner, stand, stirrer, condenser, electrodes, multimeter, power supply; dimensions, data and the model doctor — or all of them on the bench at once.",
      "descPl": "Każdy model z laboratorium chemicznego osobno, z ustawieniami: zlewki, kolby, probówka, cylinder miarowy, biureta, lejek, butelki z odczynnikami, metale w słoikach, termometr, korki, palnik Bunsena, statyw, mieszadło, chłodnica, elektrody, multimetr, zasilacz; wymiary, dane i doktor modeli — albo wszystkie naraz na stole.",
      "kind": "lab",
      "kit": "ChemKit",
      "phrases": ["modele", "szkło laboratoryjne", "probówka", "zlewka", "kolba", "menzurka", "statyw", "palnik"],
      "saved": ["tornado.chemmodels."],
      "art": { "bg": ["#1f2a33", "#0e1216"], "svg": "<path d=\"M50 40H70V100H50Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M96 30H108V60L130 100H74L96 60Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M140 100V30M140 50H160\" stroke=\"#8e959b\" stroke-width=\"4\"/>" }
    },
    {
      "file": "labs/chemistry.html",
      "cat": "matter",
      "name": "Chemistry lab",
      "namePl": "Laboratorium chemiczne",
      "doc": "docs/labs/chemistry.md",
      "desc": "Glassware on a lab bench (beakers, Erlenmeyer flasks, a measuring cylinder), reagents on the shelves, a Bunsen burner with a tripod and gauze. Pour along a real stream, mix, heat: pH from the charge balance, precipitates from solubility products, gas bubbles, foam, boiling, flame tests; lithium, sodium, potassium, gallium and mercury moved with tweezers or a pipette into tubes, heated, with water or ethanol; elephant toothpaste, a volcano, golden rain.",
      "descPl": "Szkło na stole laboratoryjnym (zlewki, kolby stożkowe, menzurka), odczynniki na półkach, palnik Bunsena z trójnogiem i siatką. Przelewanie po prawdziwym torze strugi, mieszanie, ogrzewanie: pH z bilansu ładunków, osady z iloczynów rozpuszczalności, bąble gazu, piana, wrzenie, próba płomieniowa; lit, sód, potas, gal i rtęć przekładane pęsetą albo pipetą do probówek, ogrzewane, z wodą albo etanolem; pasta do zębów dla słonia, wulkan, złoty deszcz.",
      "kind": "lab",
      "kit": "ChemKit",
      "phrases": ["chemia", "reakcje", "zlewki", "palnik", "piana", "osady", "sód", "potas", "rtęć", "etanol", "tablica pierwiastków", "wypieranie metali"],
      "saved": ["tornado.chemistry."],
      "art": { "bg": ["#1f2a33", "#0e1216"], "svg": "<path d=\"M84 30H116V36H112V62L136 104H64L88 62V36H84Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M74 88H126L136 104H64Z\" fill=\"#d0402c\"/><circle cx=\"96\" cy=\"78\" r=\"3\" fill=\"#f0d0c0\"/><circle cx=\"106\" cy=\"70\" r=\"2\" fill=\"#f0d0c0\"/>" }
    },
    {
      "file": "labs/chem-play.html",
      "cat": "matter",
      "name": "Chemistry lab — play mode",
      "namePl": "Laboratorium chemiczne — tryb gry",
      "doc": "docs/labs/chem-play.md",
      "desc": "The same chemistry lab without side windows — just the game: click any object to see its properties in a corner card, hold and drag to move it with a ghost showing where it will stand, drop a vessel or a reagent bottle onto another vessel to pour, an action ring around the selected object, an icon bar with drawers and a right-click menu.",
      "descPl": "To samo laboratorium chemiczne bez bocznych okien — sama gra: kliknięcie dowolnego obiektu pokazuje jego właściwości w karcie w rogu, przytrzymanie i przeciąganie przenosi go z duchem pokazującym, gdzie stanie, naczynie albo butelkę z odczynnikiem upuszcza się na inne naczynie, żeby przelać, pierścień czynności wokół zaznaczonego obiektu, pasek ikon z szufladami i menu pod prawym przyciskiem.",
      "kind": "lab",
      "kit": "ChemKit",
      "phrases": ["chemia", "tryb gry", "przeciąganie", "przelewanie", "duch", "nakładka"],
      "saved": ["tornado.chemistry.play."],
      "art": { "bg": ["#1f2a33", "#0e1216"], "svg": "<path d=\"M84 30H116V36H112V62L136 104H64L88 62V36H84Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M74 88H126L136 104H64Z\" fill=\"#5fd0a0\" opacity=\".7\"/><circle cx=\"100\" cy=\"70\" r=\"38\" fill=\"none\" stroke=\"#e0b04a\" stroke-width=\"2\" stroke-dasharray=\"6 8\"/>" }
    },
    {
      "file": "labs/rocks.html",
      "cat": "earth",
      "name": "Rocks and minerals lab",
      "namePl": "Laboratorium skał i minerałów",
      "doc": "docs/labs/rocks.md",
      "desc": "A cut and polished agate on a stand: fortification bands following the wall of the old gas bubble, horizontal onyx layers, geodes lined with quartz or amethyst crystals; six kinds (Botswana, Brazil, Lake Superior, Uruguay, amethyst geode, tiger's eye), another stone of the same kind, size, one half or both opened like a book, studio, window or spotlight lighting; real size and mass, the model doctor.",
      "descPl": "Przecięty i wypolerowany agat na podstawce: pasma fortyfikacyjne wzdłuż ściany dawnego pęcherza gazowego, poziome warstwy onyksowe, geody wyłożone kryształami kwarcu albo ametystu; sześć odmian (Botswana, Brazylia, Jezioro Górne, Urugwaj, geoda ametystowa, tygrysie oko), inny kamień tej samej odmiany, wielkość, jedna połówka albo obie rozłożone jak książka, światło studyjne, z okna albo reflektor; prawdziwa wielkość i masa, doktor modeli.",
      "kind": "lab",
      "kit": "AgateKit",
      "phrases": ["agat", "geoda", "ametyst", "kwarc", "chalcedon", "skały", "minerały", "przekrój", "onyks", "tygrysie oko"],
      "saved": ["tornado.rocks."],
      "art": { "bg": ["#2a2430", "#0e0c10"], "svg": "<ellipse cx=\"100\" cy=\"68\" rx=\"62\" ry=\"46\" fill=\"#5e554c\"/><ellipse cx=\"100\" cy=\"68\" rx=\"56\" ry=\"40\" fill=\"#8fa3b8\"/><ellipse cx=\"100\" cy=\"68\" rx=\"48\" ry=\"33\" fill=\"#e8ecef\"/><ellipse cx=\"100\" cy=\"68\" rx=\"42\" ry=\"28\" fill=\"#4f6074\"/><ellipse cx=\"100\" cy=\"68\" rx=\"34\" ry=\"21\" fill=\"#bac6d2\"/><ellipse cx=\"100\" cy=\"68\" rx=\"28\" ry=\"16\" fill=\"#7b3db8\"/><path d=\"M80 68L88 58L92 70ZM96 62L104 52L108 66ZM110 70L118 60L120 72Z\" fill=\"#c9b3e0\"/>" }
    },
    {
      "file": "labs/stone-cut.html",
      "cat": "earth",
      "name": "Cutting a stone",
      "namePl": "Cięcie kamienia",
      "doc": "docs/labs/stone-cut.md",
      "desc": "First-person view at a wet stone saw (250 mm diamond blade, water from two nozzles onto the rim, sliding table): jointed hands switch the saw on, push an agate through the blade — water sprays where the rim leaves the stone — switch it off and lift both halves to the eyes, cut face first, dripping wet. The kind of agate, the stone, its size and the pace can be chosen.",
      "descPl": "Z widoku pierwszej osoby przy pile do kamienia na mokro (tarcza diamentowa 250 mm, woda z dwóch dysz na wieniec, przesuwny stół): dłonie z przegubami włączają piłę, przepychają agat przez tarczę — woda pryska tam, gdzie wieniec wychodzi z kamienia — wyłączają ją i podnoszą obie połówki przekrojem do oczu, mokre, z kapiącą wodą. Do wyboru odmiana agatu, kamień, wielkość i tempo.",
      "kind": "lab",
      "kit": "SawKit, HandKit",
      "phrases": ["piła", "cięcie", "kamień", "agat", "ręce", "dłonie", "woda", "pierwsza osoba", "FPS", "warsztat"],
      "saved": ["tornado.stonecut."],
      "art": { "bg": ["#2a3442", "#0e1116"], "svg": "<rect x=\"40\" y=\"70\" width=\"120\" height=\"30\" fill=\"#2f5fa8\"/><circle cx=\"100\" cy=\"72\" r=\"30\" fill=\"#b9bec2\"/><circle cx=\"100\" cy=\"72\" r=\"8\" fill=\"#4a4c4f\"/><rect x=\"40\" y=\"66\" width=\"120\" height=\"6\" fill=\"#c9cdd1\"/><ellipse cx=\"122\" cy=\"58\" rx=\"14\" ry=\"11\" fill=\"#6b5d4e\"/><path d=\"M84 44q4-8 8 0M78 40q3-6 6 0\" stroke=\"#9fd0e6\" stroke-width=\"2\" fill=\"none\"/>" }
    },
    {
      "file": "labs/streets.html",
      "cat": "world",
      "name": "Streets lab",
      "namePl": "Laboratorium ulic",
      "doc": "docs/labs/streets.md",
      "desc": "Streets and other routes from a cross-section along a line: a city street, an avenue with two carriageways, a village road, a path, a cycle lane; curves, crossings with zebra crossings; asphalt, pavers, slabs, granite kerbs from MatKit.",
      "descPl": "Ulice i inne trasy z przekroju prowadzonego po linii: ulica miejska, aleja z dwiema jezdniami, droga wiejska, ścieżka, droga dla rowerów; łuki, skrzyżowania z przejściami dla pieszych; asfalt, kostka, płyty, krawężniki granitowe z MatKit.",
      "kind": "lab",
      "kit": "StreetKit",
      "phrases": ["ulice", "chodniki", "drogi", "skrzyżowania"],
      "saved": ["tornado.streets."],
      "art": { "bg": ["#2c3034", "#14171a"], "svg": "<path d=\"M0 60 H200 V80 H0Z\" fill=\"#3b3c3e\"/><path d=\"M10 70 H30 M50 70 H70 M90 70 H110 M130 70 H150 M170 70 H190\" stroke=\"#e8e8e2\" stroke-width=\"2\"/><path d=\"M0 54 H200 V60 H0Z M0 80 H200 V86 H0Z\" fill=\"#a7a49c\"/>" }
    }
  ],
  "tools": [],
  "phraseEn": { "zniszczenia": "destruction", "budynki": "buildings", "pękanie": "fracture", "gruz": "rubble", "ulice": "streets", "chodniki": "sidewalks", "drogi": "roads", "skrzyżowania": "crossings", "deformacja": "deformation", "zgniatanie": "crushing", "blacha": "sheet metal", "beczki": "drums", "mechanika": "mechanics", "zębatki": "gears", "przekładnie": "gearboxes", "łańcuch": "chain", "pas": "belt", "sprzęgła": "couplings", "cegły": "bricks", "zaprawa": "mortar", "tynk": "plaster", "malowanie": "painting", "posadzki": "floors", "chemia": "chemistry", "reakcje": "reactions", "zlewki": "beakers", "maszyna krocząca": "walking machine", "kalkulator mechaniczny": "mechanical calculator", "przeniesienie": "carry", "zapadka": "pawl", "wiatr": "wind", "bryły sztywne": "rigid bodies", "palnik": "burner", "piana": "foam", "osady": "precipitates" }
}/*END*/;
