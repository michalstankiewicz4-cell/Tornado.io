/* Polish for tools/doctor.html (ui/shell/i18n.js; shared words: ui/i18n/pl/common.js). Model names stay; the checks,
   their descriptions and the doctor's windows are here. Findings are put together by the page ("hidden · 1 · …"). */
(() => {
  const checks = {
    "positions that are not numbers (broken maths)": "położenia, które nie są liczbami (zepsuta matematyka)",
    "closed shape built inside-out: its outside is culled": "zamknięty kształt zbudowany na lewą stronę: jego zewnętrze jest odrzucane",
    "open surface whose faces point inward: from outside you see through it": "otwarta powierzchnia ze ścianami do środka: z zewnątrz widać przez nią",
    "a hole: looking at the model from outside you see the inside of a one-sided surface": "dziura: patrząc na model z zewnątrz, widać wnętrze jednostronnej powierzchni",
    "gun line of fire hits the own ship inside the training arc": "linia strzału działa trafia własny okręt w zakresie obrotu",
    "faces of two pieces in one plane overlap and flicker": "ściany dwóch części w jednej płaszczyźnie nakładają się i migoczą",
    "piece touches nothing of the main body": "część nie dotyka niczego z głównej bryły",
    "slanted rod held at its upper end only: the lower end hangs in the air": "ukośny pręt trzymany tylko za górny koniec: dolny wisi w powietrzu",
    "piece above the hull reaches below the waterline": "część nad kadłubem sięga poniżej wodnicy",
    "fitting sticks out through the hull side": "wyposażenie wystaje przez burtę",
    "over the per-ship budget of the game": "ponad budżet gry na okręt",
    "a collider passes right through a thin one (things moving along it stop there)": "zderzacz przechodzi na wylot przez cienki (to, co się po nim porusza, tam staje)",
    "a piece of one model enters another model of the assembly": "część jednego modelu wchodzi w inny model zestawu",
    "piece entirely inside another, drawn for nothing": "część w całości wewnątrz innej, rysowana na darmo",
    "piece too small to ever be seen": "część za mała, żeby ją kiedykolwiek zobaczyć",
    "needle triangles that shade badly": "trójkąty-igły, które źle się cieniują",
  };
  const d = { ...checks };
  const names = { nan: "nan", inverted: "inverted", facing: "facing", seethrough: "seethrough", arc: "arc", zfight: "zfight", floating: "floating", dangling: "dangling",
    waterline: "waterline", poke: "poke", budget: "budget", pierce: "pierce", clash: "clash", hidden: "hidden", speck: "speck", sliver: "sliver" };
  // "name — description" in the list of checks
  const order = Object.keys(names), desc = Object.keys(checks);
  order.forEach((n, i) => { d[n + " — " + desc[i]] = n + " — " + checks[desc[i]]; });
  window.LabPL.add(Object.assign(d, {
    "Drag to orbit, right-drag to pan, wheel to zoom. Click a finding to light its pieces up; click it again to clear.": "Przeciąganie — obrót, prawym — przesuwanie, kółko — przybliżenie. Kliknij znalezisko, żeby podświetlić jego części; kliknij ponownie, żeby zgasić.",
    "Test bench": "Stanowisko testowe", "one mistake per check": "jeden błąd na sprawdzenie", "Test bench: the ground": "Stanowisko testowe: grunt", "undersides on the ground are not z-fighting": "spody na gruncie to nie migotanie",
    "Test bench: glass": "Stanowisko testowe: szkło", "glass drawn without depth: no z-fighting, hides nothing": "szkło rysowane bez głębi: bez migotania, niczego nie zasłania",
    "All": "Wszystkie", "Errors + warnings": "Błędy + ostrzeżenia", "Touch tolerance": "Tolerancja dotyku", "Fade the rest when a finding is selected": "Przygaś resztę po wybraniu znaleziska",
    "Show allow-listed pieces (userData.doctorOk)": "Pokaż dozwolone części (userData.doctorOk)", "Examine again": "Zbadaj ponownie", "Examine all": "Zbadaj wszystkie", "Copy JSON report": "Kopiuj raport JSON",
    "Budget (sea game, per ship)": "Budżet (gra morska, na okręt)",
    "Models are built unmerged (one mesh per piece) so every finding names a piece and the source line that added it. Allow-list what is meant with":
      "Modele buduje się bez scalania (jedna siatka na część), więc każde znalezisko wskazuje część i linię kodu, która ją dodała. Zamierzone rzeczy dopuść przez",
    "(or an array of checks) on the piece or its part.": "(albo tablicę sprawdzeń) na części albo jej fragmencie.", "Pieces examined": "Zbadane części", "Draw calls (merged)": "Wywołania rysowania (po scaleniu)",
    "Examined in": "Zbadano w", "findings": "znaleziska", "entirely inside": "w całości wewnątrz",
    "sea": "morze", "land": "ląd", "space": "kosmos", "water": "woda", "game model": "model z gry", "transformer": "przekształcenia", "Ship Lab": "laboratorium okrętów",
    "items": "przedmioty", "machines": "maszyny", "world": "otoczenie", "vehicle": "pojazd", "Destroyer": "Niszczyciel", "Cruiser": "Krążownik", "Battleship": "Pancernik", "Submarine": "Okręt podwodny",
    "Grapple loader": "Przeładowarka z chwytakiem",
  }));
  window.LabPL.add({ "models examined": "modeli zbadanych", "errors": "błędów", "warnings": "ostrzeżeń", "info": "informacji", "“Examine all” for the rest": "„Zbadaj wszystkie” dla reszty", "of": "z",
    "findings": "znaleziska", "examining": "badanie", "triangles are needles": "trójkątów to igły", "entirely inside": "w całości wewnątrz",
    "Norway spruce": "Świerk pospolity", "Scots pine": "Sosna zwyczajna", "Silver birch": "Brzoza brodawkowata", "Pedunculate oak": "Dąb szypułkowy", "Date palm": "Palma daktylowa",
    "Umbrella thorn acacia": "Akacja parasolowata", "Common juniper": "Jałowiec pospolity", "Desert saltbush": "Łoboda pustynna", "Common hazel": "Leszczyna pospolita", "Common hawthorn": "Głóg jednoszyjkowy",
    "Blackthorn": "Tarnina", "Bilberry": "Borówka czarna", "Common heather": "Wrzos zwyczajny", "Bracken": "Orlica pospolita", "Mountain pine": "Kosodrzewina", "Creosote bush": "Larrea trójząbkowa",
    "Desert thorn": "Kolcowój pustynny", "Spinifex": "Spinifeks", "Saguaro": "Saguaro", "Prickly pear": "Opuncja",
    "Granite": "Granitowy", "Limestone": "Wapienny", "Sandstone": "Piaskowcowy", "Basalt": "Bazaltowy", "boulder": "głaz", "block": "blok", "slab": "płyta", "spire": "iglica", "pebble": "otoczak" }, { frag: true });
})();
