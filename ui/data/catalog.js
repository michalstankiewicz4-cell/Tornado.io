/* =======================================================================
   TORNADO.IO · CATALOG — gra i laboratoria w jednym miejscu
   =======================================================================
   Klasyczny skrypt przed ui/shell/menubar.js (UI skopiowane z GameLaboratory). Czyta go pasek menu (listy, nazwy,
   Pomoc → opis, Opcje → reset zapisanych ustawień). Nowe laboratorium: wpis tutaj i wersja w ui/data/versions.js.
   Pole "new": true — scena jest dodatkowo w kategorii „Nowe” (swojej kategorii "cat" nie traci).
   ======================================================================= */
window.GameLabCatalog =
/*JSON*/{
  "start": { "saved": ["tornado.start.", "tornado.hub."] },
  "cats": {
    "new": {
      "name": "New",
      "namePl": "Nowe"
    },
    "vehicles": {
      "name": "Vehicles",
      "namePl": "Pojazdy"
    },
    "space": {
      "name": "Space",
      "namePl": "Kosmos"
    },
    "world": {
      "name": "World: water, land, look",
      "namePl": "Świat: woda, ląd, wygląd"
    },
    "geology": {
      "name": "Geology",
      "namePl": "Geologia"
    },
    "machines": {
      "name": "Machines and mechanics",
      "namePl": "Maszyny i mechanika"
    },
    "life": {
      "name": "Life and characters",
      "namePl": "Życie i postacie"
    },
    "matter": {
      "name": "Materials and graphics",
      "namePl": "Materiały i grafika"
    },
    "voxels": {
      "name": "Voxels",
      "namePl": "Woksele"
    },
    "effects": {
      "name": "Effects",
      "namePl": "Efekty"
    },
    "ui": {
      "name": "UI and sound",
      "namePl": "UI i dźwięk"
    },
    "film": {
      "name": "Film",
      "namePl": "Film"
    },
    "ai": {
      "name": "AI: language and images",
      "namePl": "AI: język i obrazy"
    },
    "tools": {
      "name": "Tools",
      "namePl": "Narzędzia"
    },
    "wiki": {
      "name": "Wiki and blog",
      "namePl": "Wiki i blog"
    }
  },
  "labs": [
    {
      "file": "labs/rocket.html",
      "cat": "space",
      "name": "Model rocket",
      "namePl": "Rakieta modelarska",
      "doc": "docs/labs/rocket.md",
      "desc": "Build a model rocket from parts in a hangar and launch it in Earth's atmosphere: certified thrust curves, drag and stability, wind, stress, fin flutter, heat and thermal expansion, breakage and a parachute. The camera flies behind the rocket.",
      "descPl": "Złóż rakietę modelarską z części w hangarze i odpal ją w ziemskiej atmosferze: certyfikowane krzywe ciągu, opór i stateczność, wiatr, naprężenia, trzepotanie stateczników, ciepło i rozszerzalność, zniszczenia i spadochron. Kamera leci za rakietą.",
      "kind": "lab",
      "kit": "RocketKit",
      "phrases": ["rakieta", "rakieta modelarska", "silnik rakietowy", "lot", "stateczność", "trzepotanie", "spadochron", "hangar", "rocket"],
      "saved": ["tornado.rocket."],
      "art": { "bg": ["#9cc3dd", "#3f6f8f"], "svg": "<path d=\"M100 14Q114 34 114 52V86H86V52Q86 34 100 14Z\" fill=\"#f3efe6\"/><path d=\"M100 14Q110 28 112.5 42H87.5Q90 28 100 14Z\" fill=\"#d8472b\"/><path d=\"M86 66L68 94H86ZM114 66L132 94H114Z\" fill=\"#d8472b\"/><path d=\"M93 88H107L103 108L100 116L97 108Z\" fill=\"#ffb454\"/>" }
    },
    {
      "file": "labs/sounding-rocket.html",
      "cat": "space",
      "name": "Sounding rocket",
      "namePl": "Rakieta sondażowa",
      "doc": "docs/labs/launch.md",
      "desc": "A rocket modelled on the Polish AMBER 2K: solid boosters, a hybrid motor, fins, Mach 4 heating, weightlessness above 100 km and a parachute landing. The sky is computed from the ground to the blackness of space.",
      "descPl": "Rakieta na wzór polskiego Bursztyna 2K: silniki pomocnicze, silnik hybrydowy, stateczniki, nagrzewanie przy Mach 4, nieważkość nad 100 km i powrót na spadochronie. Niebo liczone od ziemi po czerń kosmosu.",
      "kind": "lab",
      "kit": "LaunchKit",
      "phrases": ["rakieta sondażowa", "Bursztyn", "ILR-33", "kosmos", "nieważkość", "atmosfera", "spadochron", "sounding rocket"],
      "saved": ["tornado.launch.sounding."],
      "art": { "bg": ["#0b1a3a", "#5d97cf"], "svg": "<path d=\"M0 100Q100 62 200 100V120H0Z\" fill=\"#2d6fa8\"/><path d=\"M0 100Q100 62 200 100\" fill=\"none\" stroke=\"#bfe0ff\" stroke-width=\"2.5\"/><g transform=\"rotate(14 100 56)\"><path d=\"M100 8Q106 20 106 30V78H94V30Q94 20 100 8Z\" fill=\"#f1eee6\"/><path d=\"M100 8Q106 20 106 30H94Q94 20 100 8Z\" fill=\"#d0432a\"/><path d=\"M94 62L84 80H94ZM106 62L116 80H106Z\" fill=\"#c9c6bd\"/><path d=\"M96 79H104L100 106Z\" fill=\"#ffc163\"/></g>" }
    },
    {
      "file": "labs/orbital-rocket.html",
      "cat": "space",
      "name": "Orbital rocket",
      "namePl": "Rakieta orbitalna",
      "doc": "docs/labs/launch.md",
      "desc": "A two-stage rocket modelled on Electron puts a satellite into orbit: nine engines, steering by nozzles, stage separation, fairing, orbit circularisation above a turning Earth with real continents and city lights.",
      "descPl": "Rakieta dwuczłonowa na wzór Electrona wynosi satelitę: dziewięć silników, sterowanie dyszami, rozdzielenie członów, osłona ładunku i ukołowienie orbity nad obracającą się Ziemią z prawdziwymi kontynentami i światłami miast.",
      "kind": "lab",
      "kit": "LaunchKit",
      "phrases": ["rakieta orbitalna", "orbita", "satelita", "Electron", "kosmos", "Ziemia", "człon", "orbital rocket"],
      "saved": ["tornado.launch.orbital."],
      "art": { "bg": ["#050914", "#0e1f3f"], "svg": "<circle cx=\"100\" cy=\"150\" r=\"84\" fill=\"#2766a0\"/><path d=\"M52 92Q74 78 92 86T118 96Q104 112 84 108T52 92ZM128 76Q146 80 158 96Q142 100 128 90Z\" fill=\"#5f8a4e\"/><circle cx=\"100\" cy=\"150\" r=\"85\" fill=\"none\" stroke=\"#a9d6ff\" stroke-width=\"2.5\"/><path d=\"M14 74Q100 -14 186 74\" fill=\"none\" stroke=\"#ffb454\" stroke-width=\"2\" stroke-dasharray=\"5 5\"/><g transform=\"translate(100 31) rotate(8)\"><rect x=\"-7\" y=\"-7\" width=\"14\" height=\"14\" rx=\"2\" fill=\"#d9a441\"/><rect x=\"-33\" y=\"-5\" width=\"23\" height=\"10\" fill=\"#3f6fd0\"/><rect x=\"10\" y=\"-5\" width=\"23\" height=\"10\" fill=\"#3f6fd0\"/></g>" }
    },
    {
      "file": "pokazy/ziemia/index.html",
      "blank": true,
      "new": true,
      "cat": "space",
      "name": "Earth",
      "namePl": "Ziemia",
      "doc": "pokazy/README.md",
      "desc": "The Earth at true scale: a NASA map, city lights, a physical atmosphere, clouds moved by winds from NOAA data, the true positions of the Sun and Moon. A view from the ISS and from behind the Moon.",
      "descPl": "Ziemia w prawdziwej skali: mapa NASA, światła miast, fizyczna atmosfera, chmury poruszane wiatrem z danych NOAA, prawdziwe położenie Słońca i Księżyca. Widok z ISS i zza Księżyca.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "Ziemia",
        "planeta",
        "atmosfera",
        "chmury",
        "Księżyc",
        "orbita",
        "Earth"
      ],
      "saved": [
        "tornado.pokazy.ziemia."
      ],
      "art": {
        "bg": [
          "#0c1526",
          "#020409"
        ],
        "svg": "<circle cx=\"96\" cy=\"52\" r=\"38\" fill=\"#2f6aa8\"/><path d=\"M74 28Q92 20 100 32Q92 44 80 42Q70 40 74 28ZM92 50Q112 46 116 60Q110 80 100 82Q92 66 92 50Z\" fill=\"#7a9a54\"/><path d=\"M62 52Q86 46 104 56M84 24Q110 30 128 42\" stroke=\"#ffffff\" stroke-width=\"4\" fill=\"none\" opacity=\".75\"/><circle cx=\"96\" cy=\"52\" r=\"41\" fill=\"none\" stroke=\"#8fc7ff\" stroke-width=\"2\" opacity=\".6\"/><circle cx=\"166\" cy=\"24\" r=\"7\" fill=\"#cfcfca\"/>"
      }
    },
    {
      "file": "game.html",
      "cat": "world",
      "name": "Tornado game",
      "namePl": "Gra: trąba powietrzna",
      "desc": "You are a small tornado: swallow light things and grow, carry heavy ones in the vortex and throw them at buildings that break the way they are built.",
      "descPl": "Jesteś małą trąbą powietrzną: zjadasz lekkie rzeczy i rośniesz, ciężkie nosisz w wirze i rzucasz nimi w budynki, które pękają tak, jak są zbudowane.",
      "kind": "lab",
      "kit": "DestructKit, HouseKit",
      "phrases": ["gra", "trąba", "tornado", "game"],
      "saved": ["tornado.game."],
      "art": {"bg": ["#1a2430", "#4a5a66"], "svg": "<g fill=\"none\" stroke=\"#dfe7ea\" stroke-linecap=\"round\"><path d=\"M62 20Q100 34 140 20\" stroke-width=\"9\"/><path d=\"M72 38Q102 50 130 38\" stroke-width=\"8\"/><path d=\"M82 54Q104 63 122 54\" stroke-width=\"6\"/><path d=\"M92 68Q104 74 114 68\" stroke-width=\"5\"/><path d=\"M98 80Q104 84 108 80\" stroke-width=\"4\"/></g><path d=\"M30 92h34V76L47 64 30 76Z\" fill=\"#c96f4a\"/>"}
    },
    {
      "file": "labs/war.html",
      "cat": "world",
      "name": "Strategy game",
      "namePl": "Gra strategiczna",
      "doc": "docs/labs/war.md",
      "desc": "A war that runs by itself on a real map: six countries with 100,000 soldiers each, real distances, roads, railways and time, limited supplies, and enemies you see only when someone actually spots them.",
      "descPl": "Wojna, która toczy się sama na prawdziwej mapie: sześć krajów po 100 tysięcy żołnierzy, prawdziwe odległości, drogi, tory i czas, ograniczone zapasy, a przeciwnika widać dopiero, gdy ktoś go zobaczy.",
      "kind": "lab",
      "kit": "WarKit",
      "phrases": ["gra", "strategia", "rts", "wojna", "armia", "Europa", "mapa", "żołnierze", "strategy", "war", "army"],
      "saved": ["tornado.war."],
      "art": {"bg": ["#071018", "#17324a"], "svg": "<circle cx=\"100\" cy=\"186\" r=\"142\" fill=\"#23567f\"/><path d=\"M34 74Q58 54 84 56L92 84L70 112H30Z\" fill=\"#3f78e0\"/><path d=\"M88 54L116 48L122 72L108 100L94 86Z\" fill=\"#d8a92c\"/><path d=\"M120 48L160 56L166 86L128 82Z\" fill=\"#d9435a\"/><path d=\"M112 82L142 86L134 100L112 100Z\" fill=\"#2fa8a0\"/><path d=\"M42 98L74 82L106 72L140 66\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2\" stroke-dasharray=\"5 4\"/><g stroke=\"#0b0f13\" stroke-width=\"1.6\"><rect x=\"28\" y=\"24\" width=\"30\" height=\"20\" fill=\"#3f78e0\"/><path d=\"M28 24L58 44M58 24L28 44\"/><rect x=\"142\" y=\"18\" width=\"30\" height=\"20\" fill=\"#d9435a\"/><path d=\"M142 18L172 38M172 18L142 38\"/></g>"}
    },
    {
      "file": "kraina-wulkanu/index.html",
      "blank": true,
      "new": true,
      "cat": "world",
      "name": "Volcano land",
      "namePl": "Kraina wulkanu",
      "doc": "kraina-wulkanu/README.md",
      "desc": "A true-scale landscape, 49 × 98 km: eroded mountains, a lake, a river, a desert, a glacier, a canyon and an erupting volcano with lava and an ash column. Day cycle, seasons, weather and caves. Needs a browser with WebGPU.",
      "descPl": "Krajobraz w skali 1:1, 49 × 98 km: góry z erozji, jezioro, rzeka, pustynia, lodowiec, kanion i wybuchający wulkan z lawą i słupem popiołu. Doba, pory roku, pogoda i jaskinie. Potrzebna przeglądarka z WebGPU.",
      "kind": "lab",
      "kit": "WebGPU",
      "phrases": [
        "wulkan",
        "krajobraz",
        "góry",
        "lodowiec",
        "kanion",
        "jaskinie",
        "pogoda",
        "WebGPU"
      ],
      "saved": [
        "tornado.kraina."
      ],
      "art": {
        "bg": [
          "#3a2a30",
          "#0f0c12"
        ],
        "svg": "<path d=\"M20 104L82 38H112L182 104Z\" fill=\"#4a3d42\"/><path d=\"M82 38H112L104 52L98 46L92 58L88 48Z\" fill=\"#ff7a2a\"/><path d=\"M96 50Q94 74 108 104\" stroke=\"#ff9a3c\" stroke-width=\"4\" fill=\"none\"/><path d=\"M97 36Q80 26 94 18Q90 4 108 8Q126 2 124 16Q138 22 122 30Q112 36 97 36Z\" fill=\"#8d8790\"/>"
      }
    },
    {
      "file": "pokazy/skraj-lasu/index.html",
      "blank": true,
      "new": true,
      "cat": "world",
      "name": "Edge of the forest",
      "namePl": "Skraj lasu",
      "doc": "pokazy/README.md",
      "desc": "A walk on a summer day, seen through a body camera: a forest path, a meadow, a wooden house and an old red off-road car. A see-through slime hops along the path, and faces push out of the tree bark. WASD and mouse, or thumbs on a phone. Needs a browser with WebGPU.",
      "descPl": "Spacer letnim dniem w widoku z kamery nasobnej: leśna ścieżka, łąka, drewniany domek i stara czerwona terenówka. Ścieżką skacze przezroczysty slajm, a z kory drzew wyłaniają się twarze. WASD i mysz, a na telefonie kciuki. Potrzebna przeglądarka z WebGPU.",
      "kind": "lab",
      "kit": "WebGPU",
      "phrases": [
        "las",
        "spacer",
        "łąka",
        "domek",
        "pierwsza osoba",
        "bodycam",
        "WebGPU"
      ],
      "saved": [
        "tornado.pokazy.skraj-lasu."
      ],
      "art": {
        "bg": [
          "#9fb872",
          "#2c3a1c"
        ],
        "svg": "<path d=\"M0 104H200V88Q120 74 0 90Z\" fill=\"#6f8a3c\"/><path d=\"M22 96V34M44 96V24M66 94V38\" stroke=\"#4a3826\" stroke-width=\"5\"/><circle cx=\"22\" cy=\"30\" r=\"18\" fill=\"#3f5a26\"/><circle cx=\"46\" cy=\"22\" r=\"20\" fill=\"#4c6b2c\"/><circle cx=\"68\" cy=\"34\" r=\"16\" fill=\"#3f5a26\"/><path d=\"M118 88V64L138 50L158 64V88Z\" fill=\"#8a5f3c\"/><path d=\"M112 66L138 46L164 66\" stroke=\"#3a2a20\" stroke-width=\"5\" fill=\"none\"/><rect x=\"134\" y=\"72\" width=\"10\" height=\"16\" fill=\"#3a2a20\"/>"
      }
    },
    {
      "file": "pokazy/pikselowy-spacer/index.html",
      "blank": true,
      "new": true,
      "cat": "world",
      "name": "Pixel walk",
      "namePl": "Pikselowy spacer",
      "doc": "pokazy/README.md",
      "desc": "A small pixel-art hero on a meadow seen from above. The left button makes him walk, the right one swings his sword. The camera follows him or stays put. The panels change shadows, size and pixels, and a generator makes a transparent PNG sprite sheet in 4, 8, 12 or 16 directions, tests it in the game and saves chosen frames as separate, named files. The hero can be drawn with depth or in isometric view.",
      "descPl": "Mały pikselowy bohater na łące widzianej z góry. Lewy przycisk prowadzi go po trawie, prawy to zamach mieczem. Kamera idzie za nim albo stoi. Panele zmieniają cienie, wielkość i piksele, a generator robi przezroczysty arkusz PNG w 4, 8, 12 lub 16 kierunkach, testuje go w grze i zapisuje wybrane klatki jako osobne, podpisane pliki. Bohater może być w głębi albo w izo.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "pixel art",
        "piksele",
        "bohater",
        "miecz",
        "sprite",
        "arkusz",
        "animacje",
        "SDF"
      ],
      "art": {
        "bg": [
          "#6f9a3a",
          "#2c4a1c"
        ],
        "svg": "<g fill=\"#3d6426\"><path d=\"M22 26h36v8h8v24h-8v8H22v-8h-8V34h8Z\"/><path d=\"M150 44h28v8h8v20h-8v8h-28v-8h-8V52h8Z\"/></g><path d=\"M36 66h8v16h-8ZM160 80h8v12h-8Z\" fill=\"#5a4028\"/><path d=\"M104 92h44v6h-44Z\" fill=\"#213a16\"/><path d=\"M90 20h20v6h4v14H86V26h4Z\" fill=\"#8a5630\"/><path d=\"M90 30h20v14H90Z\" fill=\"#f0c8a4\"/><path d=\"M93 34h4v4h-4ZM103 34h4v4h-4Z\" fill=\"#1c1a28\"/><path d=\"M84 44h32v26H84Z\" fill=\"#2f62b4\"/><path d=\"M98 48h4v4h-4ZM98 56h4v4h-4ZM98 64h4v4h-4Z\" fill=\"#ffd257\"/><path d=\"M86 70h12v22H86ZM102 70h12v22h-12Z\" fill=\"#c8b488\"/><path d=\"M84 92h14v6H84ZM102 92h14v6h-14Z\" fill=\"#7a4526\"/><path d=\"M116 50h12v6h-12Z\" fill=\"#f0c8a4\"/><path d=\"M128 44h4v18h-4Z\" fill=\"#c98a1c\"/><path d=\"M132 50h34v6h-34Z\" fill=\"#d5deea\"/>"
      }
    },
    {
      "file": "pokazy/kreska/index.html",
      "blank": true,
      "new": true,
      "cat": "film",
      "name": "Kreska: A One-Line Character",
      "namePl": "Kreska: ludzik z jednej linii",
      "doc": "pokazy/README.md",
      "desc": "An animated character drawn with one unbroken line that rises from the ground and returns to it. A one-minute looping film: stairs, a pit that turns into a trampoline, a flower and a wave. In play mode you draw her path and tell her what to do.",
      "descPl": "Animowana postać z jednej nieprzerwanej linii, która wyrasta z podłoża i w nie wraca. Minutowy film w pętli: schody, dziura zamieniona w trampolinę, kwiatek i fala. W zabawie rysujesz jej drogę i mówisz, co ma robić.",
      "kind": "lab",
      "kit": "Canvas 2D",
      "phrases": [
        "animacja",
        "film",
        "linia",
        "rysunek",
        "ruch"
      ],
      "saved": [
        "tornado.pokazy.kreska."
      ],
      "art": {
        "bg": [
          "#d85a40",
          "#b8402a"
        ],
        "svg": "<path d=\"M0 90H84Q88 90 88 84L90 68H78L88 44L70 54L64 50M88 44Q78 34 82 24Q70 34 62 30Q66 18 82 18Q94 8 106 18L112 14L110 24Q118 28 110 32Q106 40 100 42L122 34L126 26M122 34L130 32M122 34L128 40M104 46L112 68H102L104 84H112Q116 90 122 90H150V80H166V70H200\" fill=\"none\" stroke=\"#fff6e6\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "pokazy/siedem-sposobow/index.html",
      "blank": true,
      "new": true,
      "cat": "world",
      "name": "Seven Ways to a Shape",
      "namePl": "Siedem sposobów na kształt",
      "doc": "pokazy/README.md",
      "desc": "Seven ways to make 3D shapes without modelling by hand: a bridge from forces, lettuce and coral from a growing edge, patterns from two reacting substances, a castle from rules, bred creatures, a drawing inflated like a balloon and an object carved from photos.",
      "descPl": "Siedem sposobów na bryły 3D bez ręcznego modelowania: most z sił, sałata i koralowiec z rosnącego brzegu, wzory z dwóch reagujących substancji, zamek z reguł, hodowane istoty, rysunek nadmuchany jak balon i przedmiot wycięty ze zdjęć.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "kształt",
        "siły",
        "wzrost",
        "koralowiec",
        "zamek",
        "rysunek",
        "zdjęcia"
      ],
      "saved": [
        "tornado.pokazy.siedem-sposobow."
      ],
      "art": {
        "bg": [
          "#b9d3ee",
          "#5f86bd"
        ],
        "svg": "<path d=\"M0 104H200V86H0Z\" fill=\"#8fae48\"/><path d=\"M10 62H92V68Q80 70 88 88H78Q70 70 51 70Q32 70 24 88H14Q22 70 10 68Z\" fill=\"#f1ede2\"/><path d=\"M51 34V54M44 48L51 57L58 48\" stroke=\"#d4552a\" stroke-width=\"4\" fill=\"none\"/><path d=\"M108 46H124V90H108ZM140 56H176V90H140Z\" fill=\"#ece4d2\"/><path d=\"M104 46L116 20L128 46Z\" fill=\"#3f8fae\"/><path d=\"M134 58L158 38L182 58Z\" fill=\"#cf6a3c\"/><path d=\"M113 56h5v9h-5ZM147 66h6v9h-6ZM162 66h6v9h-6Z\" fill=\"#33414f\"/><path d=\"M116 20V10L125 14L116 17\" fill=\"#d4552a\"/>"
      }
    },
    {
      "file": "pokazy/swiat-z-funkcji/index.html",
      "blank": true,
      "new": true,
      "cat": "world",
      "name": "A World of Functions, Angles and Surfaces",
      "namePl": "Świat z funkcji, kątów i powierzchni",
      "doc": "pokazy/README.md",
      "desc": "A lizard and a tree in 3D made only of mathematical formulas, step by step: a logarithmic spiral, Gaussian curves, a honeycomb of scales and a cellular automaton for the skin, the golden angle, Leonardo's rule, bark from noise and leaves that change with the season. The tree can topple over and turn into a lizard of bark and leaves. Sliders change the formulas, and the zoom goes down to a single scale.",
      "descPl": "Jaszczurka i drzewo w 3D z samych wzorów matematycznych, krok po kroku: spirala logarytmiczna, krzywe Gaussa, plaster miodu z łusek i automat komórkowy na skórze, złoty kąt, reguła Leonarda, kora z szumu i liście zmieniające się z porą roku. Drzewo potrafi się przewrócić i zamienić w jaszczurkę z kory i liści. Suwaki zmieniają wzory, a zoom sięga pojedynczej łuski.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "matematyka",
        "wzory",
        "jaszczurka",
        "drzewo",
        "złoty kąt",
        "automat komórkowy",
        "pory roku"
      ],
      "saved": [
        "tornado.pokazy.swiat-z-funkcji."
      ],
      "art": {
        "bg": [
          "#e2dba8",
          "#7f9a45"
        ],
        "svg": "<path d=\"M0 104H200V74Q110 62 0 78Z\" fill=\"#8fae48\"/><path d=\"M146 90Q150 70 148 48\" stroke=\"#4a3826\" stroke-width=\"7\" fill=\"none\"/><g fill=\"#3f7a2a\"><circle cx=\"132\" cy=\"40\" r=\"16\"/><circle cx=\"164\" cy=\"40\" r=\"16\"/><circle cx=\"148\" cy=\"24\" r=\"18\"/><circle cx=\"148\" cy=\"46\" r=\"14\"/></g><path d=\"M44 62Q34 56 30 64Q28 74 40 74Q18 82 16 64Q18 46 38 50Q58 56 74 78\" stroke=\"#2c3a1c\" stroke-width=\"5\" fill=\"none\"/><path d=\"M60 66Q76 70 90 82Q104 82 116 90Q106 98 92 94Q74 90 60 66Z\" fill=\"#6f9a2c\"/><path d=\"M72 80L62 92M84 78L92 68M90 92L84 102M98 84L108 74\" stroke=\"#6f9a2c\" stroke-width=\"4\"/><g fill=\"#2f8fe0\"><circle cx=\"74\" cy=\"78\" r=\"2.6\"/><circle cx=\"82\" cy=\"84\" r=\"2.6\"/><circle cx=\"91\" cy=\"88\" r=\"2.6\"/></g><circle cx=\"107\" cy=\"88\" r=\"1.8\" fill=\"#1c1a10\"/>"
      }
    },
    {
      "file": "labs/engine.html",
      "cat": "machines",
      "name": "Combustion engine",
      "namePl": "Silnik spalinowy",
      "doc": "docs/labs/engine.md",
      "desc": "Build a single-cylinder four-stroke engine from 22 parts and start it with a rope: rigid-body crank, rod and piston, valves with springs, burning gas, heat and leaks. Adjustable section and X-ray planes show the inside while it runs; change the piston diameter, valve gaps, spark and load.",
      "descPl": "Złóż jednocylindrowy silnik czterosuwowy z 22 części i uruchom go linką: wał, korbowód i tłok jako osobne bryły, zawory ze sprężynami, spalanie, ciepło i nieszczelności. Regulowany przekrój i prześwietlenie pokazują wnętrze w trakcie pracy; zmieniasz średnicę tłoka, luzy zaworów, zapłon i obciążenie.",
      "kind": "lab",
      "kit": "EngineKit",
      "phrases": ["silnik", "silnik spalinowy", "czterosuw", "tłok", "wał korbowy", "zawory", "przekrój", "prześwietlenie", "engine"],
      "saved": ["tornado.engine."],
      "art": { "bg": ["#3a3f45", "#14171b"], "svg": "<rect x=\"72\" y=\"16\" width=\"56\" height=\"52\" rx=\"4\" fill=\"#a5140f\"/><rect x=\"82\" y=\"16\" width=\"36\" height=\"56\" fill=\"#1b1e22\"/><rect x=\"82\" y=\"30\" width=\"36\" height=\"22\" rx=\"2\" fill=\"#d4d5d4\"/><path d=\"M98 44L88 84H100L104 44Z\" fill=\"#9da2a6\"/><circle cx=\"100\" cy=\"92\" r=\"22\" fill=\"#7c7f82\"/><circle cx=\"94\" cy=\"84\" r=\"6\" fill=\"#c9ccd0\"/><circle cx=\"100\" cy=\"92\" r=\"6\" fill=\"#ffb454\"/>" }
    },
    {
      "file": "labs/randomness.html",
      "cat": "machines",
      "name": "Randomness",
      "namePl": "Laboratorium losowości",
      "doc": "docs/labs/randomness.md",
      "desc": "Is a dice throw random? A rigid-body die flies through air onto a table with friction; set its place, direction, force, attitude and spin, cut its sides and watch the centre of gravity, throw series, compare tables and draw a map of results. Drop toothpicks on ruled lines and get π.",
      "descPl": "Czy rzut kostką jest losowy? Kostka jako bryła sztywna leci przez powietrze na stół z tarciem: ustawiasz miejsce, kierunek, siłę, ułożenie i podkręcenie, ścinasz boki i widzisz środek ciężkości, rzucasz serie, porównujesz stoły i rysujesz mapę wyników. Z wykałaczek upuszczonych na linie wychodzi π.",
      "kind": "lab",
      "kit": "RandomKit",
      "phrases": ["losowość", "kostka", "rzut kostką", "igła Buffona", "wykałaczki", "liczba pi", "prawdopodobieństwo", "środek ciężkości", "dice", "randomness"],
      "saved": ["tornado.randomness."],
      "art": { "bg": ["#2f7a4b", "#123421"], "svg": "<path d=\"M30 100L70 16M150 104L178 40\" stroke=\"#e9efe6\" stroke-width=\"2\"/><rect x=\"72\" y=\"34\" width=\"52\" height=\"52\" rx=\"8\" fill=\"#f3efe4\" transform=\"rotate(-12 98 60)\"/><g fill=\"#111214\" transform=\"rotate(-12 98 60)\"><circle cx=\"86\" cy=\"48\" r=\"5\"/><circle cx=\"110\" cy=\"48\" r=\"5\"/><circle cx=\"98\" cy=\"60\" r=\"5\"/><circle cx=\"86\" cy=\"72\" r=\"5\"/><circle cx=\"110\" cy=\"72\" r=\"5\"/></g><path d=\"M138 82L186 66\" stroke=\"#d9b56e\" stroke-width=\"4\" stroke-linecap=\"round\"/>" }
    },
    {
      "file": "labs/blackjack.html",
      "cat": "machines",
      "name": "Blackjack: learn to count cards",
      "namePl": "Blackjack: nauka liczenia kart",
      "doc": "docs/labs/blackjack.md",
      "desc": "Card counting explained the easy way: ten short lessons with analogies, examples and formulas, prepared shuffles, a 3D table to play or reveal cards, live chances computed from the cards left in the shoe, and a simulation of a counter against a flat bettor. Points only.",
      "descPl": "Liczenie kart najprościej, jak się da: dziesięć krótkich lekcji z analogiami, przykładami i wzorami, przygotowane tasowania, stół 3D do gry i odkrywania kart, szanse liczone na żywo z kart w bucie oraz symulacja liczącego i gracza ze stałą stawką. Same punkty.",
      "kind": "lab",
      "kit": "CardKit",
      "phrases": ["blackjack", "liczenie kart", "karty", "Hi-Lo", "tasowanie", "prawdopodobieństwo", "oczko", "card counting", "shuffle"],
      "saved": ["tornado.blackjack."],
      "art": { "bg": ["#2f7a4b", "#123421"], "svg": "<rect x=\"62\" y=\"24\" width=\"46\" height=\"66\" rx=\"5\" fill=\"#f1ede1\" transform=\"rotate(-10 85 57)\"/><path d=\"M84 42C74 54 70 58 76 64C80 67 84 63 84 61C83 68 81 70 79 72H89C87 70 85 68 84 61C84 63 88 67 92 64C98 58 94 54 84 42Z\" fill=\"#15171c\" transform=\"rotate(-10 85 57)\"/><rect x=\"96\" y=\"28\" width=\"46\" height=\"66\" rx=\"5\" fill=\"#f1ede1\" transform=\"rotate(8 119 61)\"/><path d=\"M119 76C105 64 105 50 113 50C117 50 119 54 119 56C119 54 121 50 125 50C133 50 133 64 119 76Z\" fill=\"#b3121d\" transform=\"rotate(8 119 61)\"/>" }
    },
    {
      "file": "labs/chameleon.html",
      "cat": "life",
      "name": "Chameleon",
      "namePl": "Kameleon",
      "doc": "docs/labs/chameleon.md",
      "desc": "An adult male panther chameleon (Furcifer pardalis) on a branch. Its skin colour is computed from nanocrystal spacing, yellow pigment and melanin; the eyes sample the surroundings and the skin moves towards the closest colour it can show.",
      "descPl": "Dorosły samiec kameleona lamparciego (Furcifer pardalis) na gałęzi. Barwę skóry liczą odstęp nanokryształów, żółty barwnik i melanina; oczy mierzą kolor otoczenia, a skóra dochodzi do najbliższej barwy, jaką umie pokazać.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["kameleon", "gad", "zmiana koloru", "kamuflaż", "nanokryształy", "skóra", "zwierzęta", "chameleon"],
      "saved": ["tornado.chameleon."],
      "art": { "bg": ["#c9b04a", "#5d6f2a"], "svg": "<path d=\"M10 104H190V112H10Z\" fill=\"#5a4028\"/><path d=\"M52 62Q90 32 128 62Q150 78 146 96Q138 104 134 94Q138 80 120 80H66Z\" fill=\"#6f9a2e\"/><path d=\"M30 66Q44 36 62 46L70 78H46Z\" fill=\"#6f9a2e\"/><circle cx=\"50\" cy=\"60\" r=\"6\" fill=\"#a9b84a\"/><circle cx=\"49\" cy=\"60\" r=\"2\" fill=\"#0b0b0b\"/><path d=\"M72 78L68 104H76L82 80ZM112 78L108 104H116L122 80Z\" fill=\"#5d8428\"/>" }
    },
    {
      "file": "labs/sand-lizard.html",
      "cat": "life",
      "name": "Sand lizard",
      "namePl": "Jaszczurka zwinka",
      "doc": "docs/labs/sand-lizard.md",
      "desc": "An adult male sand lizard (Lacerta agilis) in breeding colours: scales, green flanks with eyespots, and a sprawling trot in which the trunk bends as a standing wave.",
      "descPl": "Dorosły samiec jaszczurki zwinki (Lacerta agilis) w szacie godowej: łuski, zielone boki z oczkami i kłus na nogach wystających w bok, z tułowiem wyginającym się falą.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["jaszczurka", "zwinka", "gad", "łuski", "chód", "zwierzęta", "lizard"],
      "saved": ["tornado.sand-lizard."],
      "art": { "bg": ["#cdbb8d", "#7d6a42"], "svg": "<path d=\"M28 66Q40 52 58 60Q92 50 120 68Q150 84 190 70Q154 98 116 80Q90 72 58 74Q40 78 28 66Z\" fill=\"#4c7a26\"/><path d=\"M58 60Q92 50 120 68Q92 58 58 64Z\" fill=\"#6b4a2c\"/><path d=\"M64 72L56 92H64L72 74ZM112 78L118 96H126L120 80Z\" fill=\"#5c4a2a\"/><circle cx=\"40\" cy=\"63\" r=\"2.6\" fill=\"#0b0b0b\"/>" }
    },
    {
      "file": "labs/slow-worm.html",
      "cat": "life",
      "name": "Slow worm",
      "namePl": "Padalec",
      "doc": "docs/labs/slow-worm.md",
      "desc": "An adult slow worm (Anguis fragilis), a legless lizard: smooth shiny scales, a long tail, and crawling in which the whole body follows one path.",
      "descPl": "Dorosły padalec zwyczajny (Anguis fragilis), jaszczurka bez nóg: gładkie, lśniące łuski, długi ogon i pełzanie, w którym całe ciało idzie po jednym torze.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["padalec", "beznoga jaszczurka", "gad", "pełzanie", "zwierzęta", "slow worm"],
      "saved": ["tornado.slow-worm."],
      "art": { "bg": ["#bfae88", "#6d5c3c"], "svg": "<path d=\"M20 78Q44 44 72 66T124 66T182 60\" fill=\"none\" stroke=\"#8a5a34\" stroke-width=\"11\" stroke-linecap=\"round\"/><circle cx=\"21\" cy=\"76\" r=\"1.8\" fill=\"#0b0b0b\"/>" }
    },
    {
      "file": "labs/common-frog.html",
      "cat": "life",
      "name": "Common frog",
      "namePl": "Żaba trawna",
      "doc": "docs/labs/common-frog.md",
      "desc": "An adult common frog (Rana temporaria): moist skin, a dark patch behind the eye, and a jump computed from mechanics, from take-off to a landing on the front legs.",
      "descPl": "Dorosła żaba trawna (Rana temporaria): wilgotna skóra, ciemna plama za okiem i skok liczony z mechaniki — od odbicia po lądowanie na przednich nogach.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["żaba", "żaba trawna", "płaz", "skok", "zwierzęta", "frog"],
      "saved": ["tornado.common-frog."],
      "art": { "bg": ["#a9a878", "#59603a"], "svg": "<path d=\"M46 66Q60 40 92 48Q138 56 144 92Q120 104 78 96Q48 86 46 66Z\" fill=\"#80602e\"/><circle cx=\"74\" cy=\"50\" r=\"8\" fill=\"#b9863a\"/><ellipse cx=\"74\" cy=\"50\" rx=\"5\" ry=\"3\" fill=\"#0b0b0b\"/><path d=\"M100 86Q130 70 148 94L120 108H92Z\" fill=\"#6a4c24\"/><path d=\"M72 86L64 108H80L84 90Z\" fill=\"#6a4c24\"/>" }
    },
    {
      "file": "labs/tree-frog.html",
      "cat": "life",
      "name": "Tree frog",
      "namePl": "Rzekotka",
      "doc": "docs/labs/tree-frog.md",
      "desc": "An adult European tree frog (Hyla arborea), about 4 cm long: a smooth green back, a dark side stripe, toe pads and a jump computed from mechanics.",
      "descPl": "Dorosła rzekotka drzewna (Hyla arborea), ok. 4 cm: gładki zielony grzbiet, ciemna smuga boczna, przylgi na palcach i skok liczony z mechaniki.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["rzekotka", "żaba", "płaz", "przylgi", "skok", "zwierzęta", "tree frog"],
      "saved": ["tornado.tree-frog."],
      "art": { "bg": ["#b8c98a", "#4f6b34"], "svg": "<path d=\"M46 68Q60 42 92 48Q138 56 144 90Q120 82 78 82Q52 80 46 68Z\" fill=\"#6fb02e\"/><path d=\"M46 68Q56 82 78 82Q120 82 144 90Q120 104 78 96Q50 88 46 68Z\" fill=\"#ece8d6\"/><path d=\"M46 68Q80 72 144 90\" fill=\"none\" stroke=\"#3a2616\" stroke-width=\"4\"/><circle cx=\"74\" cy=\"52\" r=\"8\" fill=\"#b9863a\"/><ellipse cx=\"74\" cy=\"52\" rx=\"5\" ry=\"3\" fill=\"#0b0b0b\"/><path d=\"M72 90L64 108H80L84 92ZM118 92L112 108H130L132 92Z\" fill=\"#5f9a28\"/>" }
    },
    {
      "file": "labs/terrarium.html",
      "cat": "life",
      "name": "Closed jar terrarium",
      "namePl": "Terrarium w słoiku",
      "doc": "docs/labs/terrarium.md",
      "desc": "A closed jar on a table, seen from the height of the lid: choose the jar, the layers (clay pebbles with a little water, charcoal, separator, substrate), the plants (cushion moss, spleenwort, fittonia), springtails and isopods, the lid and the light, and the inside is generated. The water circulates — evaporation, dew on the glass at night, drops that grow and slide down; plants take up CO₂ in the light and the soil breathes at night; plants grow, shed leaves, mould and springtails live on them. Numbers from sources or stated assumptions.",
      "descPl": "Zamknięty słoik na stole, widziany z wysokości zakrętki: wybierasz słoik, warstwy (keramzyt z odrobiną wody, węgiel, separator, podłoże), rośliny (mech poduszkowy, zanokcica, fitonia), skoczogonki i równonogi, zakrętkę i światło — wnętrze generuje się z wyboru. Krąży woda: parowanie, nocą rosa na szkle, krople, które rosną i spływają; rośliny w świetle pobierają CO₂, nocą oddycha ziemia; rośliny rosną, gubią liście, żyją na nich pleśń i skoczogonki. Liczby ze źródeł albo jawne założenia.",
      "kind": "lab",
      "kit": "TerrariumKit",
      "phrases": ["terrarium", "słoik", "las w słoiku", "ekosystem", "mech", "paproć", "fitonia", "skoczogonki", "rosa", "obieg wody", "CO₂", "tlen"],
      "saved": ["tornado.terrarium."],
      "art": { "bg": ["#1c2a20", "#0b100c"], "svg": "<rect x=\"62\" y=\"26\" width=\"76\" height=\"14\" rx=\"3\" fill=\"#c9a54a\"/><rect x=\"56\" y=\"40\" width=\"88\" height=\"86\" rx=\"12\" fill=\"#9fb8b0\" fill-opacity=\"0.25\" stroke=\"#cfe0da\" stroke-width=\"2\"/><rect x=\"58\" y=\"108\" width=\"84\" height=\"16\" fill=\"#8a5436\"/><rect x=\"58\" y=\"90\" width=\"84\" height=\"18\" fill=\"#3a2a1c\"/><ellipse cx=\"80\" cy=\"88\" rx=\"14\" ry=\"5\" fill=\"#5f8f3a\"/><path d=\"M110 90Q104 66 96 58M110 90Q116 66 126 60M110 90Q110 70 112 54\" stroke=\"#3f7a2a\" stroke-width=\"3\" fill=\"none\"/><circle cx=\"74\" cy=\"52\" r=\"2\" fill=\"#e8f0ee\"/><circle cx=\"128\" cy=\"64\" r=\"2.5\" fill=\"#e8f0ee\"/><circle cx=\"66\" cy=\"70\" r=\"1.6\" fill=\"#e8f0ee\"/>" }
    },
    {
      "file": "labs/hamster.html",
      "cat": "life",
      "name": "Hamster",
      "namePl": "Chomik",
      "doc": "docs/labs/hamster.md",
      "desc": "An adult Syrian hamster (Mesocricetus auratus): size, coat, breathing and gait from published measurements. Layered fur that moves with the body; it sleeps, stands, sniffs, walks and trots, with stride length and frequency following from the speed. Normal or isometric camera.",
      "descPl": "Dorosły chomik syryjski (Mesocricetus auratus): wielkość, umaszczenie, oddech i chód z opublikowanych pomiarów. Sierść warstwowa, która porusza się z ciałem; chomik śpi, stoi, węszy, idzie i biegnie kłusem, a długość i częstość kroku wynikają z prędkości. Kamera normalna albo izometryczna.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["chomik", "chomik syryjski", "zwierzęta", "gryzoń", "sierść", "futro", "chód", "kłus", "hamster", "izometryczna"],
      "saved": ["tornado.hamster."],
      "art": { "bg": ["#b9a07a", "#6a5238"], "svg": "<ellipse cx=\"108\" cy=\"78\" rx=\"48\" ry=\"30\" fill=\"#c08a4e\"/><ellipse cx=\"104\" cy=\"98\" rx=\"40\" ry=\"10\" fill=\"#efe6d6\"/><circle cx=\"66\" cy=\"52\" r=\"9\" fill=\"#6b5751\"/><ellipse cx=\"60\" cy=\"74\" rx=\"24\" ry=\"19\" fill=\"#b87b42\"/><circle cx=\"54\" cy=\"70\" r=\"4\" fill=\"#120c0a\"/><circle cx=\"37\" cy=\"78\" r=\"3\" fill=\"#c98a86\"/><path d=\"M66 86L88 92\" stroke=\"#1d1713\" stroke-width=\"5\"/>" }
    },
    {
      "file": "labs/pigeon.html",
      "cat": "life",
      "name": "Pigeon",
      "namePl": "Gołąb",
      "doc": "docs/labs/pigeon.md",
      "desc": "An adult rock dove (Columba livia), the wild form of the city pigeon: size, plumage, walk and wingbeat from published measurements. Real flight feathers on a wing that folds at its joints, neck gloss computed from thin-film interference; it stands, pecks, walks bobbing its head, takes off, flies, glides and lands.",
      "descPl": "Dorosły gołąb skalny (Columba livia), dzika forma gołębia miejskiego: wielkość, upierzenie, chód i uderzenia skrzydeł z opublikowanych pomiarów. Prawdziwe lotki na skrzydle składanym w stawach, połysk szyi liczony z interferencji; stoi, dziobie, idzie i kiwa głową, startuje, leci, szybuje i ląduje.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["gołąb", "gołąb skalny", "ptak", "pióra", "skrzydła", "lot", "szybowanie", "kiwanie głową", "zwierzęta", "pigeon", "bird"],
      "saved": ["tornado.pigeon."],
      "art": { "bg": ["#b8c2c8", "#8a7656"], "svg": "<path d=\"M70 60Q96 48 134 82L166 104L128 100Q96 112 74 94Z\" fill=\"#9aa3af\"/><path d=\"M104 70L116 94M122 78L132 96\" stroke=\"#1c1e22\" stroke-width=\"6\"/><path d=\"M64 44Q78 52 80 78Q70 84 66 72Z\" fill=\"#3f8a5a\"/><path d=\"M66 66Q74 78 72 92Q64 84 66 66Z\" fill=\"#7a4a94\"/><circle cx=\"66\" cy=\"40\" r=\"12\" fill=\"#4d5662\"/><circle cx=\"63\" cy=\"38\" r=\"2.6\" fill=\"#d9541a\"/><path d=\"M55 40L42 44L55 45Z\" fill=\"#33363b\"/><path d=\"M88 104V122M100 104V122M80 122H94M92 122H108\" stroke=\"#b5493f\" stroke-width=\"3\"/>" }
    },
    {
      "file": "labs/city-pigeon.html",
      "new": true,
      "cat": "life",
      "name": "City pigeon from data",
      "namePl": "Gołąb miejski z danych",
      "doc": "docs/labs/city-pigeon.md",
      "desc": "A pigeon and its small flock on a square with a fountain. The look comes from the “City pigeon” show; the size, feathers, colours, neck gloss, head-bobbing walk and flight come from the data of the pigeon lab. It walks, pecks crumbs, coos, preens, bathes, dozes and flies.",
      "descPl": "Gołąb i jego stadko na rynku z fontanną. Wygląd pochodzi z pokazu „Gołąb miejski”, a wymiary, pióra, barwy, połysk szyi, chód z kiwaniem głową i lot z danych laboratorium gołębia. Chodzi, je okruszki, grucha, czyści pióra, kąpie się, drzemie i lata.",
      "kind": "lab",
      "kit": "BirdKit",
      "phrases": ["gołąb", "gołąb miejski", "ptak", "pióra", "lot", "gruchanie", "rynek", "stado", "zwierzęta", "pigeon", "city pigeon", "bird"],
      "saved": ["tornado.citypigeon."],
      "art": { "bg": ["#e0b873", "#7a5a44"], "svg": "<path d=\"M0 92H200V120H0Z\" fill=\"#6d5a50\"/><path d=\"M20 98H60M80 104H130M150 98H190\" stroke=\"#54443c\" stroke-width=\"3\"/><path d=\"M150 20H186V92H150Z\" fill=\"#c97b57\"/><path d=\"M158 32H166V46H158ZM172 32H180V46H172Z\" fill=\"#fff3c4\"/><path d=\"M70 58Q96 46 130 76L158 94L124 92Q96 104 74 90Z\" fill=\"#a3abb6\"/><path d=\"M104 66L114 88M120 74L130 90\" stroke=\"#1c1e22\" stroke-width=\"6\"/><path d=\"M64 42Q78 50 80 76Q70 82 66 70Z\" fill=\"#2f8f6a\"/><path d=\"M66 66Q76 74 78 84Q70 86 66 76Z\" fill=\"#8b4a94\"/><circle cx=\"66\" cy=\"38\" r=\"10\" fill=\"#4d5662\"/><circle cx=\"63\" cy=\"36\" r=\"2.6\" fill=\"#e8701a\"/><path d=\"M57 38L46 42L57 42Z\" fill=\"#33363b\"/><path d=\"M94 98V110M108 98V110\" stroke=\"#c4484c\" stroke-width=\"4\"/>" }
    },
    {
      "file": "labs/pigeon-beauty.html",
      "new": true,
      "cat": "life",
      "name": "Our pigeon, beautified",
      "namePl": "Nasz gołąb z upiększeniami",
      "doc": "docs/labs/pigeon-beauty.md",
      "desc": "The rock dove of the pigeon lab — the same bird, walk and flight from published data — plus eleven graphic extras switched one by one: barbed feathers, down and breeze, smooth neck gloss, a living eye, scaly legs, a town square, sun shafts, dust, contact shade, depth of field, warm colours.",
      "descPl": "Gołąb skalny z laboratorium — ten sam ptak, chód i lot z danych — i jedenaście upiększeń włączanych osobno: pióra z promieniami, puch i wiatr, gładki połysk szyi, żywe oko, łuski na nogach, rynek, smugi słońca, pył, cienie w zakamarkach, głębia ostrości, ciepłe barwy.",
      "kind": "lab",
      "kit": "BirdKit",
      "phrases": ["gołąb", "gołąb skalny", "ptak", "pióra", "skrzydła", "lot", "kiwanie głową", "rynek", "zwierzęta", "pigeon", "bird"],
      "saved": ["tornado.pigeonbeauty."],
      "art": { "bg": ["#9cc0de", "#8f8478"], "svg": "<path d=\"M0 90H200V120H0Z\" fill=\"#a59a8c\"/><path d=\"M150 0L90 120H124L196 0Z\" fill=\"#fff3c4\" opacity=\".28\"/><path d=\"M70 58Q96 46 134 80L166 102L128 98Q96 110 74 92Z\" fill=\"#c3cad2\"/><path d=\"M104 68L116 92M122 76L132 94\" stroke=\"#24262c\" stroke-width=\"6\"/><path d=\"M64 42Q78 50 80 76Q70 82 66 70Z\" fill=\"#3fae5a\"/><path d=\"M66 64Q78 72 79 86Q70 88 66 76Z\" fill=\"#b06ab8\"/><circle cx=\"66\" cy=\"38\" r=\"10\" fill=\"#5b6572\"/><circle cx=\"63\" cy=\"36\" r=\"3\" fill=\"#ff8a2a\"/><circle cx=\"62.4\" cy=\"35.4\" r=\"1\" fill=\"#fff\"/><path d=\"M57 38L46 42L57 42Z\" fill=\"#33363b\"/><path d=\"M96 102V113M110 102V113\" stroke=\"#d9564c\" stroke-width=\"4\"/>" }
    },
    {
      "file": "labs/hen.html",
      "cat": "life",
      "name": "Hen",
      "namePl": "Kura",
      "doc": "docs/labs/hen.md",
      "desc": "A Polish green-legged partridge hen: mass and gait from published data, partridge plumage made of single feathers, comb, wattles and green legs. It stands, pecks and walks, with step length and rate following from the speed.",
      "descPl": "Kura zielononóżka kuropatwiana: masa i chód z opublikowanych danych, kuropatwiane upierzenie z pojedynczych piór, grzebień, dzwonki i zielone nogi. Stoi, dziobie i idzie, a długość i częstość kroku wynikają z prędkości.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["kura", "zielononóżka", "zielononóżka kuropatwiana", "ptak", "pióra", "drób", "zwierzęta", "hen", "chicken"],
      "saved": ["tornado.hen."],
      "art": { "bg": ["#c9b48c", "#7a5f3c"], "svg": "<path d=\"M58 62Q92 50 122 58L148 34L156 74L128 96Q92 116 66 92Z\" fill=\"#7d6546\"/><path d=\"M52 34Q66 34 72 58L58 74Q48 54 52 34Z\" fill=\"#c79a4e\"/><circle cx=\"54\" cy=\"32\" r=\"10\" fill=\"#b8382c\"/><path d=\"M46 22L50 14L53 21L57 13L60 21L64 16L64 26Z\" fill=\"#b3281f\"/><path d=\"M44 32L32 36L44 38Z\" fill=\"#8a7a55\"/><path d=\"M88 106V126M102 104V126M80 126H94M94 126H110\" stroke=\"#7f8c5a\" stroke-width=\"4\"/>" }
    },
    {
      "file": "labs/mallard.html",
      "cat": "life",
      "name": "Duck",
      "namePl": "Kaczka",
      "doc": "docs/labs/mallard.md",
      "desc": "A mallard drake (Anas platyrhynchos): measurements and feather counts from published data, green head, blue speculum, curled tail feathers and webbed feet. It stands, pecks, walks, swims on water, flies and glides.",
      "descPl": "Kaczor krzyżówki (Anas platyrhynchos): wymiary i liczba piór z opublikowanych pomiarów, zielona głowa, niebieskie lusterko, zawinięte pióra ogona i błony pławne. Stoi, dziobie, idzie, pływa po wodzie, leci i szybuje.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["kaczka", "krzyżówka", "kaczor", "ptak", "pływanie", "błony pławne", "pióra", "lot", "zwierzęta", "duck", "mallard"],
      "saved": ["tornado.mallard."],
      "art": { "bg": ["#cfdde0", "#7fa0a8"], "svg": "<rect y=\"92\" width=\"200\" height=\"40\" fill=\"#5d7f8a\"/><path d=\"M56 78Q96 58 140 74L160 70L142 92Q96 106 62 94Z\" fill=\"#8a8078\"/><path d=\"M52 66Q68 62 76 84Q66 98 56 90Z\" fill=\"#54301f\"/><path d=\"M100 78H124V88H100Z\" fill=\"#3a49b8\"/><circle cx=\"56\" cy=\"46\" r=\"13\" fill=\"#1f6a45\"/><path d=\"M52 58L68 56L68 64L54 66Z\" fill=\"#efece6\"/><path d=\"M44 46L24 50L44 53Z\" fill=\"#b9a93a\"/>" }
    },
    {
      "file": "labs/squirrel.html",
      "cat": "life",
      "name": "Squirrel",
      "namePl": "Wiewiórka",
      "doc": "docs/labs/squirrel.md",
      "desc": "An adult Eurasian red squirrel (Sciurus vulgaris): size and coat from published data, layered fur that moves with the body, a bushy tail and ear tufts. It sits up, stands, sniffs and runs in bounds, flexing its back.",
      "descPl": "Dorosła wiewiórka pospolita (Sciurus vulgaris): wymiary i umaszczenie z opublikowanych danych, sierść warstwowa poruszająca się z ciałem, puszysty ogon i pędzelki na uszach. Siedzi, stoi, węszy i biega skokami, zginając grzbiet.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["wiewiórka", "gryzoń", "sierść", "futro", "ogon", "skoki", "zwierzęta", "squirrel"],
      "saved": ["tornado.squirrel."],
      "art": { "bg": ["#b9c4a4", "#5d6a3e"], "svg": "<path d=\"M112 108Q150 96 138 58Q132 32 152 24Q118 20 112 52Q108 84 104 106Z\" fill=\"#8a3d1c\"/><path d=\"M74 52Q104 62 108 108H72Q62 80 74 52Z\" fill=\"#a34e22\"/><path d=\"M72 62Q80 82 76 106H70Q62 82 72 62Z\" fill=\"#efe8da\"/><ellipse cx=\"70\" cy=\"44\" rx=\"16\" ry=\"13\" fill=\"#a34e22\"/><path d=\"M74 34L78 14L84 34Z\" fill=\"#7a3418\"/><circle cx=\"64\" cy=\"42\" r=\"3.4\" fill=\"#100b09\"/>" }
    },
    {
      "file": "labs/oak.html",
      "new": true,
      "cat": "life",
      "name": "Oak from the simulation",
      "namePl": "Dąb z symulacji",
      "doc": "docs/labs/oak.md",
      "desc": "An oak on a meadow from the acorn to 70 years: every branch and every leaf comes from the growth simulation of the biology lab, the look from the “Oak” show. Seasons, falling leaves, snow, bark drawn for every pixel.",
      "descPl": "Dąb na łące od żołędzia do 70 lat: każda gałąź i każdy liść pochodzą z symulacji wzrostu z laboratorium biologicznego, a wygląd z pokazu „Dąb”. Pory roku, opadanie liści, śnieg, kora liczona dla każdego piksela.",
      "kind": "lab",
      "kit": "GrowKit",
      "phrases": ["dąb", "drzewo", "wzrost", "żołądź", "pory roku", "kora", "liście"],
      "saved": ["tornado.oak."],
      "art": {
        "bg": [
          "#d9a866",
          "#4a3a22"
        ],
        "svg": "<path d=\"M92 104Q98 80 94 56H108Q104 80 112 104Z\" fill=\"#4e3a28\"/><circle cx=\"100\" cy=\"38\" r=\"26\" fill=\"#7a8a34\"/><circle cx=\"72\" cy=\"50\" r=\"18\" fill=\"#a8802c\"/><circle cx=\"130\" cy=\"48\" r=\"19\" fill=\"#93852f\"/><ellipse cx=\"156\" cy=\"94\" rx=\"7\" ry=\"9\" fill=\"#a8683a\"/><path d=\"M147 89Q156 78 165 89Z\" fill=\"#5c4228\"/>"
      }
    },
    {
      "file": "labs/oak-beauty.html",
      "new": true,
      "cat": "life",
      "name": "Our oak, beautified",
      "namePl": "Nasz dąb z upiększeniami",
      "doc": "docs/labs/oak-beauty.md",
      "desc": "The oak of the biology lab — the same tree from the growth simulation, with pruning and charts — plus nine graphic extras switched one by one: furrowed bark, leaves in wind and light, a meadow, sun shafts, dust and snow, contact shadows, depth of field, warm colours.",
      "descPl": "Dąb z laboratorium biologicznego — to samo drzewo z symulacji wzrostu, z przycinaniem i wykresem — i dziewięć upiększeń włączanych osobno: kora z bruzdami, liście na wietrze i w świetle, łąka, smugi słońca, pył i śnieg, cienie w zakamarkach, głębia ostrości, ciepłe barwy.",
      "kind": "lab",
      "kit": "GrowKit",
      "phrases": ["dąb", "drzewo", "wzrost", "pory roku", "kora", "liście"],
      "saved": ["tornado.oakbeauty."],
      "art": {
        "bg": [
          "#a9cfe6",
          "#6f9a34"
        ],
        "svg": "<path d=\"M0 84Q60 66 110 80T200 76V120H0Z\" fill=\"#8fae3c\"/><path d=\"M94 100Q98 78 95 54H107Q104 78 110 100Z\" fill=\"#6a5038\"/><circle cx=\"101\" cy=\"36\" r=\"25\" fill=\"#5fa03a\"/><circle cx=\"76\" cy=\"50\" r=\"17\" fill=\"#4c8a30\"/><circle cx=\"128\" cy=\"48\" r=\"18\" fill=\"#74b545\"/><path d=\"M150 0L96 120H128L196 0Z\" fill=\"#fff3c4\" opacity=\".28\"/><circle cx=\"40\" cy=\"98\" r=\"3\" fill=\"#e4371c\"/><circle cx=\"58\" cy=\"106\" r=\"3\" fill=\"#e4371c\"/><circle cx=\"152\" cy=\"102\" r=\"3\" fill=\"#8a6be0\"/>"
      }
    },
    {
      "file": "labs/animal-genetics.html",
      "cat": "life",
      "name": "Animal genetics",
      "namePl": "Genetyka zwierząt",
      "doc": "docs/labs/animal-genetics.md",
      "desc": "One DNA for ten animals: body plan, limbs or wings, head, tail, fur, feathers or scales, colours, gait and size, each gene whole from one species. Posture follows from the legs and the centre of mass, the gait is rescaled to the new legs, and the animal does what its body allows: scratches, washes, stands up, flaps.",
      "descPl": "Jedno DNA dziesięciu zwierząt: pokrój, nogi albo skrzydła, głowa, ogon, sierść, pióra lub łuski, barwy, chód i wielkość — każdy gen w całości od jednego gatunku. Postawa wynika z nóg i środka masy, chód jest przeliczany na nowe nogi, a zwierzę robi to, na co pozwala mu ciało: drapie się, myje, staje słupka, trzepocze.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["genetyka", "DNA", "geny", "mieszańce", "zwierzęta", "chimera", "skrzydła", "chód"],
      "saved": ["tornado.gene-animal."],
      "art": { "bg": ["#cdbb8d", "#6d5c3c"], "svg": "<path d=\"M136 84Q176 70 168 34Q160 20 150 30Q158 60 128 72Z\" fill=\"#6fae3a\"/><path d=\"M50 66Q60 50 78 58Q112 50 138 74Q140 90 120 92H78Q62 86 50 74Z\" fill=\"#7fc044\"/><path d=\"M52 72Q70 72 84 88H78Q62 86 50 74Z\" fill=\"#efece0\"/><path d=\"M66 54L68 30L76 52Z\" fill=\"#8a4a2a\"/><circle cx=\"64\" cy=\"62\" r=\"3.4\" fill=\"#0b0b0b\"/><path d=\"M84 66Q110 60 150 92Q112 96 90 84Z\" fill=\"#9aa8ba\"/><path d=\"M112 90L104 108H122L126 88Z\" fill=\"#c0622f\"/>" }
    },
    {
      "file": "pokazy/pszczola/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "Flight of a bee",
      "namePl": "Lot pszczoły",
      "doc": "pokazy/README.md",
      "desc": "A film computed live: a bee takes off from a flower, flies through grass, over a pond and into a street between tenement houses. You can scrub the film or fly the bee yourself.",
      "descPl": "Film liczony na żywo: pszczoła startuje z kwiatu, leci przez trawę, nad stawem i ulicą między kamienicami. Film można przewijać albo samemu sterować lotem.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "pszczoła",
        "owad",
        "lot",
        "łąka",
        "film",
        "bee"
      ],
      "saved": [
        "tornado.pokazy.pszczola."
      ],
      "art": {
        "bg": [
          "#8fc1e0",
          "#5f8a3a"
        ],
        "svg": "<ellipse cx=\"88\" cy=\"38\" rx=\"24\" ry=\"12\" transform=\"rotate(-28 88 38)\" fill=\"#ffffff\" opacity=\".7\"/><ellipse cx=\"112\" cy=\"36\" rx=\"22\" ry=\"11\" transform=\"rotate(24 112 36)\" fill=\"#ffffff\" opacity=\".7\"/><ellipse cx=\"102\" cy=\"62\" rx=\"34\" ry=\"19\" fill=\"#e8a92c\"/><path d=\"M92 44V80M106 43V81M120 46V78\" stroke=\"#2a2018\" stroke-width=\"7\"/><circle cx=\"66\" cy=\"60\" r=\"13\" fill=\"#3a2c1c\"/><path d=\"M60 50L50 40M66 48L62 36\" stroke=\"#2a2018\" stroke-width=\"2.5\"/>"
      }
    },
    {
      "file": "pokazy/czlowiek/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "Human",
      "namePl": "Człowiek",
      "doc": "pokazy/README.md",
      "desc": "A human figure: a skeleton of 76 bones, movement from motion capture, inverse kinematics, cloth simulation, skin and facial expressions. A film and 13 animations, from walking to a somersault.",
      "descPl": "Postać człowieka: szkielet 76 kości, ruch z motion capture, odwrotna kinematyka, symulacja tkaniny, skóra i mimika. Film i 13 animacji, od chodu po salto.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "człowiek",
        "szkielet",
        "ruch",
        "animacja",
        "tkanina",
        "human"
      ],
      "saved": [
        "tornado.pokazy.czlowiek."
      ],
      "art": {
        "bg": [
          "#5f7f9a",
          "#1c2733"
        ],
        "svg": "<circle cx=\"100\" cy=\"24\" r=\"10\" fill=\"#f0c9a4\"/><path d=\"M100 36V68M100 42L78 56L66 46M100 42L122 54L136 64M100 68L84 86L70 104M100 68L118 84L122 106\" stroke=\"url(#g)\" stroke-width=\"8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>"
      }
    },
    {
      "file": "pokazy/twarz/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "Face",
      "namePl": "Twarz",
      "doc": "pokazy/README.md",
      "desc": "A head of an invented person: skin with pores and light scattering, eyes, hair and stubble. Twelve expressions, blinking and eyes that follow the pointer.",
      "descPl": "Głowa wymyślonej osoby: skóra z porami i rozpraszaniem światła, oczy, włosy i zarost. Dwanaście min, mruganie i wzrok śledzący kursor.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "twarz",
        "mimika",
        "skóra",
        "oczy",
        "face"
      ],
      "saved": [
        "tornado.pokazy.twarz."
      ],
      "art": {
        "bg": [
          "#6a5a58",
          "#1d1818"
        ],
        "svg": "<path d=\"M70 44Q70 14 100 14Q130 14 130 44Q132 84 100 98Q68 84 70 44Z\" fill=\"#e2b592\"/><path d=\"M68 46Q64 8 100 8Q136 8 132 46Q126 26 100 26Q74 26 68 46Z\" fill=\"#3a2a22\"/><circle cx=\"87\" cy=\"50\" r=\"4\" fill=\"#24384a\"/><circle cx=\"113\" cy=\"50\" r=\"4\" fill=\"#24384a\"/><path d=\"M100 52L96 66H103M88 77Q100 85 112 77\" stroke=\"#9a5a48\" stroke-width=\"3\" fill=\"none\"/>"
      }
    },
    {
      "file": "pokazy/pelikan/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "Great white pelican",
      "namePl": "Pelikan różowy",
      "doc": "pokazy/README.md",
      "desc": "A pelican (Pelecanus onocrotalus) by a lagoon: it walks, preens, stretches its pouch, swims, catches a fish, takes off and lands on water. Buttons choose the behaviour.",
      "descPl": "Pelikan różowy (Pelecanus onocrotalus) nad laguną: chodzi, czyści pióra, rozciąga worek, pływa, łowi rybę, startuje i woduje. Zachowanie wybiera się przyciskami.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "pelikan",
        "ptak",
        "pióra",
        "zwierzęta",
        "lot",
        "bird"
      ],
      "saved": [
        "tornado.pokazy.pelikan."
      ],
      "art": {
        "bg": [
          "#9cc4cf",
          "#c9b184"
        ],
        "svg": "<path d=\"M110 84Q92 60 118 52Q160 48 176 84Q144 102 110 84Z\" fill=\"#f4e6dc\"/><path d=\"M116 66Q96 60 102 38Q106 24 92 24\" stroke=\"#f4e6dc\" stroke-width=\"11\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M88 22L26 42L84 34Z\" fill=\"#e0a23c\"/><path d=\"M84 33Q58 58 34 41Z\" fill=\"#f0bf5a\"/><circle cx=\"92\" cy=\"22\" r=\"2.5\" fill=\"#30241c\"/><path d=\"M134 92V106M148 92V106\" stroke=\"#d98a5a\" stroke-width=\"4\"/>"
      }
    },
    {
      "file": "pokazy/golab/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "City pigeon",
      "namePl": "Gołąb miejski",
      "doc": "pokazy/README.md",
      "desc": "A city pigeon in a square with a fountain and a small flock: it walks bobbing its head, pecks, coos, preens, bathes in a puddle, dozes and flies. A click on the paving scatters crumbs.",
      "descPl": "Gołąb miejski na rynku z fontanną i małym stadkiem: chodzi kiwając głową, dziobie, grucha, czyści pióra, kąpie się w kałuży, drzemie i lata. Kliknięcie w bruk sypie okruszki.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "gołąb",
        "ptak",
        "pióra",
        "zwierzęta",
        "lot",
        "pigeon"
      ],
      "saved": [
        "tornado.pokazy.golab."
      ],
      "art": {
        "bg": [
          "#c9a57c",
          "#7c6a5c"
        ],
        "svg": "<path d=\"M0 104H200V94H0Z\" fill=\"#5c5048\"/><path d=\"M130 48Q104 40 74 70L36 88L74 86Q106 100 126 78Z\" fill=\"#8f98a6\"/><path d=\"M96 58L82 80M80 66L66 82\" stroke=\"#23262c\" stroke-width=\"6\"/><path d=\"M136 36Q124 42 120 66Q132 72 136 60Z\" fill=\"#5a4a94\"/><circle cx=\"134\" cy=\"32\" r=\"11\" fill=\"#4d5662\"/><circle cx=\"137\" cy=\"30\" r=\"2.5\" fill=\"#e8641e\"/><path d=\"M144 32L156 36L144 37Z\" fill=\"#33363b\"/><path d=\"M104 88V98M92 88V98\" stroke=\"#c0443a\" stroke-width=\"3\"/>"
      }
    },
    {
      "file": "pokazy/dab/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "Oak",
      "namePl": "Dąb",
      "doc": "pokazy/README.md",
      "desc": "An oak from an acorn to a four-hundred-year-old tree. Time runs from one day to 60 years a second, with seasons, falling leaves and snow.",
      "descPl": "Dąb od żołędzia do czterystuletniego drzewa. Czas płynie od jednego dnia do 60 lat na sekundę, są pory roku, opadanie liści i śnieg.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "dąb",
        "drzewo",
        "wzrost",
        "żołądź",
        "pory roku",
        "oak"
      ],
      "saved": [
        "tornado.pokazy.dab."
      ],
      "art": {
        "bg": [
          "#d9a866",
          "#4a3a22"
        ],
        "svg": "<path d=\"M92 104Q98 80 94 56H108Q104 80 112 104Z\" fill=\"#4e3a28\"/><circle cx=\"100\" cy=\"38\" r=\"26\" fill=\"#7a8a34\"/><circle cx=\"72\" cy=\"50\" r=\"18\" fill=\"#a8802c\"/><circle cx=\"130\" cy=\"48\" r=\"19\" fill=\"#93852f\"/><ellipse cx=\"156\" cy=\"94\" rx=\"7\" ry=\"9\" fill=\"#a8683a\"/><path d=\"M147 89Q156 78 165 89Z\" fill=\"#5c4228\"/>"
      }
    },
    {
      "file": "pokazy/mikroskop/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "Under the microscope",
      "namePl": "Pod mikroskopem",
      "doc": "pokazy/README.md",
      "desc": "Living cells across the whole screen: they divide and build six tissues.",
      "descPl": "Żywe komórki na cały ekran: dzielą się i budują sześć tkanek.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "komórki",
        "mikroskop",
        "podział komórki",
        "tkanki",
        "biologia",
        "cells"
      ],
      "saved": [
        "tornado.pokazy.mikroskop."
      ],
      "art": {
        "bg": [
          "#8d9490",
          "#454c4a"
        ],
        "svg": "<circle cx=\"100\" cy=\"52\" r=\"44\" fill=\"none\" stroke=\"#dfe6e2\" stroke-width=\"4\"/><circle cx=\"84\" cy=\"44\" r=\"21\" fill=\"#b9c4be\" stroke=\"#eef3f0\" stroke-width=\"2\"/><circle cx=\"114\" cy=\"62\" r=\"21\" fill=\"#b9c4be\" stroke=\"#eef3f0\" stroke-width=\"2\"/><path d=\"M78 38L90 50M108 56L120 68\" stroke=\"#3a4a54\" stroke-width=\"4\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "pokazy/krew/index.html",
      "blank": true,
      "new": true,
      "cat": "life",
      "name": "Blood, magnified",
      "namePl": "Krew w powiększeniu",
      "doc": "pokazy/README.md",
      "desc": "Inside a tiny vein: red cells, white cells and platelets at true scale, flowing to the heartbeat.",
      "descPl": "Wnętrze małej żyłki: krwinki czerwone, białe i trombocyty w prawdziwej skali, płynące w rytmie serca.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "krew",
        "krwinki",
        "serce",
        "komórki",
        "mikroskop",
        "biologia"
      ],
      "saved": [
        "tornado.pokazy.krew."
      ],
      "art": {
        "bg": [
          "#a8443a",
          "#4a1210"
        ],
        "svg": "<g transform=\"rotate(-18 48 34)\"><ellipse cx=\"48\" cy=\"34\" rx=\"25\" ry=\"20.0\" fill=\"#d8322a\"/><ellipse cx=\"48\" cy=\"34\" rx=\"12.5\" ry=\"10.0\" fill=\"#b3201c\"/></g><g transform=\"rotate(14 154 78)\"><ellipse cx=\"154\" cy=\"78\" rx=\"26\" ry=\"21.3\" fill=\"#d8322a\"/><ellipse cx=\"154\" cy=\"78\" rx=\"13.0\" ry=\"10.7\" fill=\"#b3201c\"/></g><g transform=\"rotate(24 60 88)\"><ellipse cx=\"60\" cy=\"88\" rx=\"22\" ry=\"13.2\" fill=\"#d8322a\"/><ellipse cx=\"60\" cy=\"88\" rx=\"11.0\" ry=\"6.6\" fill=\"#b3201c\"/></g><g transform=\"rotate(10 112 24)\"><ellipse cx=\"112\" cy=\"24\" rx=\"18\" ry=\"9.9\" fill=\"#d8322a\"/><ellipse cx=\"112\" cy=\"24\" rx=\"9.0\" ry=\"5.0\" fill=\"#b3201c\"/></g><circle cx=\"104\" cy=\"62\" r=\"23\" fill=\"#f3e8df\"/><path d=\"M92 58q6-9 13-2t12-1q5 8-3 13t-14 5-8-15Z\" fill=\"#b79ac0\"/><circle cx=\"150\" cy=\"40\" r=\"5\" fill=\"#f3e8df\"/><circle cx=\"28\" cy=\"66\" r=\"5\" fill=\"#f3e8df\"/>"
      }
    },
    {
      "file": "labs/forge.html",
      "cat": "matter",
      "name": "Forge",
      "namePl": "Kuźnia",
      "doc": "docs/labs/forge.md",
      "desc": "First-person view in a forge: steel made of elements from the periodic table (iron with carbon, manganese, silicon, nickel, chromium, molybdenum, vanadium), a gas forge, an anvil, a hammer and tongs. The glow colour comes from Planck's law, the flow stress under the hammer from Shida's equation, the hardness from the cooling rate. Pattern-welded damascus: forge welding with borax, cut and stack, twisting, grinding and etching; quench in oil or water, temper in the oven with temper colours.",
      "descPl": "Z widoku pierwszej osoby w kuźni: stal z pierwiastków z tablicy okresowej (żelazo z węglem, manganem, krzemem, niklem, chromem, molibdenem, wanadem), piec gazowy, kowadło, młot i kleszcze. Barwa żaru z prawa Plancka, opór pod młotem ze wzoru Shidy, twardość z szybkości chłodzenia. Damast: zgrzewanie z boraksem, cięcie i składanie, skręcanie, szlif i trawienie; hartowanie w oleju albo wodzie, odpuszczanie w piekarniku z barwami nalotowymi.",
      "kind": "lab",
      "kit": "ForgeKit, HandKit",
      "phrases": ["kuźnia", "kowal", "młot", "kowadło", "stal", "damast", "hartowanie", "odpuszczanie", "żar", "pierwiastki"],
      "saved": ["tornado.forge."],
      "art": { "bg": ["#2a1a12", "#0e0a08"], "svg": "<path d=\"M50 86H150V96H50ZM70 74H140V86H70Z\" fill=\"#45494c\"/><path d=\"M40 74Q60 70 70 74\" stroke=\"#45494c\" stroke-width=\"8\" fill=\"none\"/><rect x=\"78\" y=\"66\" width=\"56\" height=\"8\" rx=\"2\" fill=\"#ff8a2a\"/><path d=\"M120 30L150 52\" stroke=\"#b98d5a\" stroke-width=\"5\"/><rect x=\"108\" y=\"36\" width=\"18\" height=\"28\" fill=\"#9da2a6\" transform=\"rotate(-35 117 50)\"/>" }
    },
    {
      "file": "labs/fireworks.html",
      "cat": "effects",
      "name": "Fireworks",
      "namePl": "Fajerwerki",
      "doc": "docs/labs/fireworks.md",
      "desc": "A night show from a barge by the sea: fifteen ready-made fireworks, colours from chemical elements, stars with drag and wind, shadows and light on the beach, reflections in the waves and a bang that arrives late.",
      "descPl": "Nocny pokaz z barki nad morzem: piętnaście gotowych fajerwerków, barwy z pierwiastków, gwiazdki z oporem i wiatrem, światło i cienie na plaży, odbicia w falach i huk, który dociera z opóźnieniem.",
      "kind": "lab",
      "kit": "FireworksKit",
      "phrases": ["fajerwerki", "sztuczne ognie", "pokaz", "piwonia", "wierzba", "noc", "sylwester", "fireworks", "night show"],
      "saved": ["tornado.fireworks."],
      "art": { "bg": ["#050a1c", "#1a2747"], "svg": "<g stroke-width=\"2.4\" stroke-linecap=\"round\"><path d=\"M89.2 42.0L110.0 42.0\" stroke=\"#ff5a4a\"/><path d=\"M88.3 46.3L107.6 54.2\" stroke=\"#ff5a4a\"/><path d=\"M85.9 49.9L100.6 64.6\" stroke=\"#ff5a4a\"/><path d=\"M82.3 52.3L90.2 71.6\" stroke=\"#ff5a4a\"/><path d=\"M78.0 53.2L78.0 74.0\" stroke=\"#ff5a4a\"/><path d=\"M73.7 52.3L65.8 71.6\" stroke=\"#ff5a4a\"/><path d=\"M70.1 49.9L55.4 64.6\" stroke=\"#ff5a4a\"/><path d=\"M67.7 46.3L48.4 54.2\" stroke=\"#ff5a4a\"/><path d=\"M66.8 42.0L46.0 42.0\" stroke=\"#ff5a4a\"/><path d=\"M67.7 37.7L48.4 29.8\" stroke=\"#ff5a4a\"/><path d=\"M70.1 34.1L55.4 19.4\" stroke=\"#ff5a4a\"/><path d=\"M73.7 31.7L65.8 12.4\" stroke=\"#ff5a4a\"/><path d=\"M78.0 30.8L78.0 10.0\" stroke=\"#ff5a4a\"/><path d=\"M82.3 31.7L90.2 12.4\" stroke=\"#ff5a4a\"/><path d=\"M85.9 34.1L100.6 19.4\" stroke=\"#ff5a4a\"/><path d=\"M88.3 37.7L107.6 29.8\" stroke=\"#ff5a4a\"/><path d=\"M84.0 42.0L95.0 42.0\" stroke=\"#fff1c9\"/><path d=\"M82.8 45.5L91.8 52.0\" stroke=\"#fff1c9\"/><path d=\"M79.8 47.7L83.3 58.2\" stroke=\"#fff1c9\"/><path d=\"M76.2 47.7L72.7 58.2\" stroke=\"#fff1c9\"/><path d=\"M73.2 45.5L64.2 52.0\" stroke=\"#fff1c9\"/><path d=\"M72.0 42.0L61.0 42.0\" stroke=\"#fff1c9\"/><path d=\"M73.2 38.5L64.2 32.0\" stroke=\"#fff1c9\"/><path d=\"M76.2 36.3L72.7 25.8\" stroke=\"#fff1c9\"/><path d=\"M79.8 36.3L83.3 25.8\" stroke=\"#fff1c9\"/><path d=\"M82.8 38.5L91.8 32.0\" stroke=\"#fff1c9\"/><path d=\"M149.3 34.0L163.0 34.0\" stroke=\"#5fa0ff\"/><path d=\"M148.4 37.7L160.2 44.5\" stroke=\"#5fa0ff\"/><path d=\"M145.7 40.4L152.5 52.2\" stroke=\"#5fa0ff\"/><path d=\"M142.0 41.4L142.0 55.0\" stroke=\"#5fa0ff\"/><path d=\"M138.3 40.4L131.5 52.2\" stroke=\"#5fa0ff\"/><path d=\"M135.6 37.7L123.8 44.5\" stroke=\"#5fa0ff\"/><path d=\"M134.7 34.0L121.0 34.0\" stroke=\"#5fa0ff\"/><path d=\"M135.6 30.3L123.8 23.5\" stroke=\"#5fa0ff\"/><path d=\"M138.3 27.6L131.5 15.8\" stroke=\"#5fa0ff\"/><path d=\"M142.0 26.6L142.0 13.0\" stroke=\"#5fa0ff\"/><path d=\"M145.7 27.6L152.5 15.8\" stroke=\"#5fa0ff\"/><path d=\"M148.4 30.3L160.2 23.5\" stroke=\"#5fa0ff\"/></g><path d=\"M0 96H200V120H0Z\" fill=\"#0d2036\"/><path d=\"M78 94V74M142 94V58\" stroke=\"#ffb454\" stroke-width=\"1.5\" stroke-dasharray=\"2 4\"/><g fill=\"#ff5a4a\" opacity=\".55\"><rect x=\"62\" y=\"101\" width=\"32\" height=\"2\"/><rect x=\"68\" y=\"107\" width=\"20\" height=\"2\"/></g><rect x=\"133\" y=\"102\" width=\"19\" height=\"2\" fill=\"#5fa0ff\" opacity=\".6\"/><path d=\"M88 94H134L128 100H94Z\" fill=\"#c9d2da\"/>" }
    },
    {
      "file": "pokazy/miod-i-sruby/index.html",
      "blank": true,
      "new": true,
      "cat": "film",
      "name": "Honey and Screws",
      "namePl": "Miód i Śruby",
      "doc": "pokazy/README.md",
      "desc": "An animated film computed live: Pola, a fluffy bee, and Trybik, a robot who used to be a coffee machine, host an episode of their channel and wonder whether they are real. In Polish, with subtitles.",
      "descPl": "Film animowany liczony na żywo: puchata pszczoła Pola i robot Trybik, dawniej ekspres do kawy, prowadzą odcinek swojego kanału i zastanawiają się, czy są prawdziwi. Dialogi z napisami.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "film",
        "animacja",
        "robot",
        "pszczoła",
        "napisy",
        "kreskówka"
      ],
      "saved": [
        "tornado.pokazy.miod."
      ],
      "art": {
        "bg": [
          "#f3a11c",
          "#7a3a10"
        ],
        "svg": "<circle cx=\"68\" cy=\"56\" r=\"26\" fill=\"#ffd257\"/><path d=\"M50 48H86M46 62H90\" stroke=\"#3a1a0a\" stroke-width=\"6\"/><circle cx=\"60\" cy=\"40\" r=\"4\" fill=\"#3a1a0a\"/><circle cx=\"76\" cy=\"40\" r=\"4\" fill=\"#3a1a0a\"/><rect x=\"112\" y=\"32\" width=\"46\" height=\"46\" rx=\"8\" fill=\"#cfd6da\"/><circle cx=\"126\" cy=\"50\" r=\"6\" fill=\"#1f5a70\"/><circle cx=\"145\" cy=\"50\" r=\"6\" fill=\"#1f5a70\"/><path d=\"M124 66H147M135 32V20\" stroke=\"#5a656c\" stroke-width=\"4\"/><circle cx=\"135\" cy=\"17\" r=\"5\" fill=\"#d9541a\"/>"
      }
    }
  ],
  "tools": [
  ],
  "phraseEn": { "linia": "line", "koralowiec": "coral", "kształt": "shape", "siły": "forces", "zamek": "castle", "rysunek": "drawing", "zdjęcia": "photos", "piksele": "pixels", "bohater": "hero", "miecz": "sword", "arkusz": "sheet", "animacje": "animations", "film": "film", "napisy": "titles", "biologia": "biology", "drzewo": "tree", "wzrost": "growth", "dąb": "oak", "las": "forest", "liście": "leaves", "kora": "bark", "genetyka": "genetics", "DNA": "DNA", "geny": "genes", "mieszańce": "hybrids", "wulkan": "volcano", "krajobraz": "landscape", "góry": "mountains", "lodowiec": "glacier", "kanion": "canyon", "jaskinie": "caves", "pogoda": "weather", "WebGPU": "WebGPU", "spacer": "walk", "łąka": "meadow", "domek": "cabin", "bodycam": "bodycam", "pszczoła": "bee", "owad": "insect", "człowiek": "human", "szkielet": "skeleton", "ruch": "motion", "animacja": "animation", "tkanina": "cloth", "twarz": "face", "mimika": "expressions", "oczy": "eyes", "pelikan": "pelican", "żołądź": "acorn", "pory roku": "seasons", "komórki": "cells", "mikroskop": "microscope", "podział komórki": "cell division", "tkanki": "tissues", "planeta": "planet", "chmury": "clouds", "Księżyc": "Moon", "robot": "robot", "kreskówka": "cartoon", "matematyka": "mathematics", "wzory": "formulas", "jaszczurka": "lizard", "złoty kąt": "golden angle", "automat komórkowy": "cellular automaton", "krew": "blood", "serce": "heart", "krwinki": "blood cells" }
}/*END*/;
