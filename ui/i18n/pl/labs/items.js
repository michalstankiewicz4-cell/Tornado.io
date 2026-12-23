/* Polish for labs/items.html (ui/shell/i18n.js; shared words: ui/i18n/pl/common.js). JunkKit's own names are Polish. */
window.LabPL.add({
  "Deformation": "Deformacja", "variant": "wariant", "Board": "Deska", "Container": "Kontener", "One item: near and far model, collision shape, data": "Jeden przedmiot: model bliski i daleki, kształt zderzenia, dane",
  "Steel drums crushed under presses (sheet metal that stays bent)": "Stalowe beczki zgniatane pod prasami (blacha, która zostaje wygięta)", "An item from the junkyard": "Przedmiot ze złomowiska",
  "The item's variant": "Wariant przedmiotu", "Variant": "Wariant", "Deformation: the barrels on a board under five presses, or in a container under one": "Deformacja: beczki na desce pod pięcioma prasami albo w kontenerze pod jedną",
  "Set-up": "Układ", "Junk built from code at real scale and mass: the near model (LOD 0) and the far one (LOD 1), its collision shape and how hard it is to crush along each axis.":
    "Złom zbudowany z kodu w prawdziwej skali i masie: model bliski (LOD 0) i daleki (LOD 1), kształt zderzenia i to, jak trudno go zgnieść wzdłuż każdej osi.",
  "rubber": "guma", "steel": "stal", "aluminium": "aluminium", "paper": "papier", "cardboard": "karton", "Crush X · Y · Z": "Zgniecenie X · Y · Z", "Smallest X · Y · Z": "Najmniej X · Y · Z", "Collision": "Zderzenie",
  "ring": "pierścień", "parts": "części", "triangles": "trójkątów", "LOD 1 (right)": "LOD 1 (po prawej)", "Show": "Pokaż", "Far model (LOD 1)": "Model daleki (LOD 1)",
  "Collision shape (convex parts)": "Kształt zderzenia (części wypukłe)", "Near and far side by side": "Bliski i daleki obok siebie",
  "The collision shape is the one a physics engine gets: convex parts (a tyre — a ring with flat sides, a pot — an open cup). The crush resistance: the force from which the item starts to give way along the axis; the minimum scale — how far it can be crushed.":
    "Kształt zderzenia to ten, który dostaje silnik fizyki: części wypukłe (opona — pierścień z płaskimi bokami, garnek — otwarty kubek). Odporność na zgniecenie: siła, od której przedmiot zaczyna ustępować wzdłuż osi; najmniejsza skala — jak bardzo da się go zgnieść.",
  "Press": "Prasa", "stop": "stop", "Lift the presses": "Podnieś prasy", "Start over": "Od nowa", "Walls": "Ściany", "Colliders": "Zderzacze", "Barrels": "Beczki", "How it works": "Jak to liczy",
  "The barrel is the plain JunkKit model; DeformKit (js/behaviors/land/deform/) attaches to it. Every vertex of its sparse shell (from the item's data) is a particle. Edges keep their length (the sheet hardly stretches), pairs across an edge keep the bend (the sheet's stiffness); past the yield limit the new shape stays — the crush is permanent. The press, the supports and the ground push the particles with friction; the barrels in the container push each other. Each barrel runs in its own thread. A click grabs a barrel (up lifts it), the next lets go; W A S D move the camera.":
    "Beczka to zwykły model JunkKit; DeformKit (js/behaviors/land/deform/) podpina się do niego. Każdy wierzchołek jej rzadkiej powłoki (z danych przedmiotu) to cząstka. Krawędzie trzymają długość (blacha prawie się nie rozciąga), pary naprzeciw krawędzi trzymają zgięcie (sztywność blachy); po przekroczeniu granicy plastyczności nowy kształt zostaje — zgniecenie jest trwałe. Prasa, podpory i grunt odpychają cząstki z tarciem; beczki w kontenerze pchają się nawzajem. Każda beczka liczy się we własnym wątku. Kliknięcie chwyta beczkę (w górę podnosi), kolejne puszcza; W A S D przesuwa kamerę.",
  "How fast the presses come down (from zero — they stand)": "Jak szybko prasy zjeżdżają (od zera — stoją)", "The presses up, 20 cm/s (U)": "Prasy do góry, 20 cm/s (U)",
  "New barrels, the presses up (R)": "Nowe beczki, prasy do góry (R)", "How see-through the container's walls are": "Jak przezroczyste są ściany kontenera",
  "The collision boxes, the barrels' physics mesh with its particles, their bounding boxes and the grabbed particles": "Pudła zderzeń, siatka fizyczna beczek z cząstkami, ich obrysy i chwycone cząstki",
});
window.LabPL.add({ "variant": "wariant", "ring": "pierścień", "parts": "części", "triangles": "trójkątów" }, { frag: true });
window.LabPL.add({   // tryb Deformacja (z Tornado.io): opisy układów, beczki, stan pras
  "Barrels under a press": "Beczki pod prasą",
  "Steel 200 l drums (1 mm sheet, Ø 572 mm, 880 mm tall) under steel press blocks: upright, tilted 23°, 45° and 68° (in concrete cradles) and on its side (between wedges). The press speed sets how fast the blocks come down — from zero, when they stand.":
    "Stalowe beczki 200 l (blacha 1 mm, Ø 572 mm, wysokość 880 mm) pod stalowymi blokami pras: pionowo, pochylone o 23°, 45° i 68° (w betonowych kołyskach) i na boku (między klinami). Prędkość pras mówi, jak szybko bloki zjeżdżają — od zera, kiedy stoją.",
  "An open container (inside 2.2 × 1.3 m, walls 1.6 m) with seven drums in two layers: upright, lying across and along; the upper ones lie on the lower and tilt as they fell. One press for the whole container crushes the upper layer into the lower; Walls sets how see-through the container is.":
    "Otwarty kontener (w środku 2,2 × 1,3 m, ściany 1,6 m) z siedmioma beczkami w dwóch warstwach: pionowo, leżące w poprzek i wzdłuż; górne leżą na dolnych i są pochylone tak, jak upadły. Jedna prasa na cały kontener wgniata górną warstwę w dolną; Ściany ustawiają, jak przezroczysty jest kontener.",
  "Upright": "Pionowo", "On its side": "Na boku", "Upright 1": "Pionowo 1", "Upright 2": "Pionowo 2", "Upright 3": "Pionowo 3",
  "Lying across": "W poprzek", "Lying along": "Wzdłuż", "On the upright": "Na pionowych", "Tilted": "Pochylona",
  "Particles per barrel": "Cząstki na beczkę", "Constraints per barrel": "Więzy na beczkę", "Computing now": "Liczone teraz",
  "The barrel is stuck to the pointer — click to let go": "Beczka trzyma się wskaźnika — kliknij, żeby puścić", "Let go": "Puszczona",
  "The presses are going up": "Prasy jadą do góry", "The presses are down — “Lift the presses” or “Start over”": "Prasy są na dole — „Podnieś prasy” albo „Od nowa”",
  "The presses are coming down": "Prasy zjeżdżają", "The presses stand — set the press speed": "Prasy stoją — ustaw prędkość pras",
});
window.LabPL.add({ " · press ": " · prasa " }, { frag: true });
