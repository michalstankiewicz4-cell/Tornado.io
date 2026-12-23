/* Polish for labs/bodies.html (ui/shell/i18n.js; shared words: ui/i18n/pl/common.js). Body names (TERRA-1, JUPITER…)
   stay; the groups and the BodyKit parameters are here. */
(() => {
  const groups = { "LAVA WORLDS": "ŚWIATY LAWY", "EARTH-LIKE": "ZIEMIOPODOBNE", "ICE WORLDS": "ŚWIATY LODU", "DESERT WORLDS": "ŚWIATY PUSTYNNE",
    "CLOUD WORLDS": "ŚWIATY CHMUR", "MOONS": "KSIĘŻYCE", "AIRLESS": "BEZ ATMOSFERY", "GAS GIANTS": "GAZOWE OLBRZYMY", "RINGS": "PIERŚCIENIE",
    "PULSARS": "PULSARY", "SUNS": "SŁOŃCA", "COMETS": "KOMETY", "ROCKS": "SKAŁY", "BLACK HOLES": "CZARNE DZIURY", "SKY": "NIEBO", "COMET": "KOMETA" };
  const d = { ...groups };
  for (const [k, v] of Object.entries(groups)) d[k + " PARAMETERS"] = "PARAMETRY: " + v;
  window.LabPL.add(Object.assign(d, {
    "Group": "Grupa", "ORBIT": "ORBITA", "PHYSICAL": "FIZYCZNE", "COMMON": "WSPÓLNE", "Parameters": "Parametry", "Surface area": "Powierzchnia",
    "No bodies in this group yet — its shape, parameters and example bodies are still to be designed.": "W tej grupie nie ma jeszcze ciał — jej kształt, parametry i przykładowe ciała są jeszcze do zaprojektowania.",
    "Select a body to edit its parameters.": "Wybierz ciało, żeby zmienić jego parametry.",
    "ASH CLOUDS": "CHMURY POPIOŁU", "ATMOSPHERE": "ATMOSFERA", "NEW SEED": "NOWE ZIARNO", "RESET": "ZERUJ", "COPY VALUES": "KOPIUJ WARTOŚCI",
    "SKY FOR THE SCENE EDITOR": "NIEBO DLA EDYTORA SCENY", "SAVE AS A SKY": "ZAPISZ JAKO NIEBO", "Saved skies": "Zapisane nieba", "LOAD": "WCZYTAJ",
    "SHIP LIGHT": "ŚWIATŁO STATKU", "e.g. Violet drift": "np. Fioletowy dryf",
    "A saved sky is offered by the scene editor: surface Space, Environment → Sky.": "Zapisane niebo proponuje edytor sceny: powierzchnia Kosmos, Środowisko → Niebo.",
    "Build the body the way the game does: geometry detail × BodyKit.GAME_DETAIL_SCALE (the sky: as is)": "Budowa ciała jak w grze: szczegółowość geometrii × BodyKit.GAME_DETAIL_SCALE (niebo: bez zmian)",
    "Copies this body's entry for js/models/bodies/bodykit.js (values that differ from the defaults)": "Kopiuje wpis tego ciała do js/models/bodies/bodykit.js (wartości inne niż domyślne)",
    "Saves this sky under the name; the scene editor offers it in Environment → Sky (space)": "Zapisuje to niebo pod nazwą; edytor sceny proponuje je w Środowisko → Niebo (kosmos)",
    "A ship's glow light orbiting the body, as in the game when a ship bites it": "Światło statku krążące wokół ciała, jak w grze, gdy statek je gryzie",
    // BodyKit parameters
    "Activity (flares, boiling)": "Aktywność (rozbłyski, wrzenie)", "Airless, cratered": "Bez atmosfery, z kraterami", "Albedo (brightness)": "Albedo (jasność)",
    "Ash clouds": "Chmury popiołu", "Atmosphere": "Atmosfera", "Atmosphere hue": "Barwa atmosfery", "Axial tilt": "Nachylenie osi", "Band contrast": "Kontrast pasów",
    "Beam hue": "Barwa wiązki", "Beam length": "Długość wiązki", "Beam width": "Szerokość wiązki", "Brightness": "Jasność", "Climate (lush → arid)": "Klimat (bujny → suchy)",
    "Cloud deck (closed)": "Pokrywa chmur (zamknięta)", "Cloud drift": "Dryf chmur", "Color (grey → rusty)": "Barwa (szara → rdzawa)", "Colour (grey → rusty)": "Barwa (szara → rdzawa)",
    "Coma": "Koma", "Continent scale": "Skala kontynentów", "Corona": "Korona", "Craters": "Kratery", "Damage (game health)": "Uszkodzenia (zdrowie w grze)",
    "Dark dust": "Ciemny pył", "Density": "Gęstość", "Disk reach (radii)": "Zasięg dysku (promienie)", "Disk speed": "Prędkość dysku", "Disk temperature": "Temperatura dysku",
    "Doppler beaming": "Wzmocnienie Dopplera", "Dust tail": "Warkocz pyłowy", "Elongation": "Wydłużenie", "Field lines": "Linie pola", "Flattening": "Spłaszczenie",
    "Frozen seas": "Zamarznięte morza", "Frozen-sea level": "Poziom zamarzniętych mórz", "Golden tint": "Złoty odcień", "Granulation": "Granulacja",
    "Great storm": "Wielka burza", "Haze colour (white → ochre)": "Barwa mgiełki (biała → ochra)", "Ice & frost": "Lód i szron", "Ice & snow": "Lód i śnieg",
    "Ice caps (reach)": "Czapy lodowe (zasięg)", "Ice giant (methane blue)": "Lodowy olbrzym (metanowy błękit)", "Ice giant hue": "Barwa lodowego olbrzyma",
    "Ion tail hue": "Barwa warkocza jonowego", "Lava level": "Poziom lawy", "Lensing glow": "Poświata soczewkowania", "Lumpiness": "Nieregularność",
    "Magnetic tilt": "Nachylenie pola magnetycznego", "Maria (dark basalt plains)": "Morza (ciemne równiny bazaltowe)", "Metal veins": "Żyły metalu",
    "Milky Way": "Droga Mleczna", "Molten lowlands": "Stopione niziny", "Mountain height": "Wysokość gór", "Nebula brightness": "Jasność mgławicy",
    "Nebula color 1": "Barwa mgławicy 1", "Nebula color 2": "Barwa mgławicy 2", "Nebula coverage": "Zasięg mgławicy", "Nebula scale": "Skala mgławicy",
    "Polar caps": "Czapy polarne", "Polar haze": "Mgiełka polarna", "Polar haze (grey → blue)": "Mgiełka polarna (szara → niebieska)", "Polar hexagon": "Sześciokąt polarny",
    "Polish (sheen)": "Połysk", "Pulsars": "Pulsary", "Ray craters": "Kratery promieniste", "Real spin period (ms)": "Prawdziwy okres obrotu (ms)",
    "Relief height": "Wysokość rzeźby", "Ring style (broad / narrow)": "Rodzaj pierścieni (szerokie / wąskie)", "Rings": "Pierścienie", "Rotation speed": "Prędkość obrotu",
    "Rust (oxidised dust)": "Rdza (utleniony pył)", "Size (Earth radii)": "Rozmiar (promienie Ziemi)", "Size (Jupiter radii)": "Rozmiar (promienie Jowisza)",
    "Size (Sun radii)": "Rozmiar (promienie Słońca)", "Size (neutron star radii)": "Rozmiar (promienie gwiazdy neutronowej)", "Size (planet radii)": "Rozmiar (promienie planety)",
    "Size (×30 km horizon)": "Rozmiar (× 30 km horyzontu)", "Size (×5 km)": "Rozmiar (× 5 km)", "Star brightness": "Jasność gwiazd", "Stars": "Gwiazdy",
    "Storm latitude": "Szerokość burzy", "Sunspots": "Plamy słoneczne", "Surface temperature": "Temperatura powierzchni", "Sweep (turns/s, slowed)": "Obieg (obroty/s, zwolniony)",
    "Tail length (radii)": "Długość warkocza (promienie)", "Terrain roughness": "Szorstkość terenu", "Terrain scale": "Skala terenu", "Thin clouds": "Cienkie chmury",
    "Turbulence": "Turbulencja", "Twinkle": "Migotanie", "Water level": "Poziom wody", "White ovals": "Białe owale", "Wind speed": "Prędkość wiatru", "DEEP FIELD": "GŁĘBOKIE POLE",
    "CLOUDS": "CHMURY", "PARAMETERS": "PARAMETRY", "Generating the sky…": "Generowanie nieba…",
  }));
})();
