// Wersje Tornado.io — jedno miejsce: wersja gry (strona główna, wspólne warstwy) i osobna wersja każdego laboratorium.
// Zmiany: CHANGELOG.md. x.y.z — y: nowa funkcja, z: poprawka. Wypełnia każdy znacznik data-lab-version.
(function () {
  "use strict";
  const V = {
    app: "0.155.24",
    labs: {
      "labs/oak.html": "0.1.1",
      "labs/oak-beauty.html": "0.1.3",
      "labs/animal-genetics.html": "0.1.0",
      "labs/forge.html": "0.3.0",
      "labs/terrarium.html": "0.4.0",
      "labs/hamster.html": "0.2.1",
      "labs/pigeon.html": "0.2.2",
      "labs/city-pigeon.html": "0.1.1",
      "labs/pigeon-beauty.html": "0.1.1",
      "labs/hen.html": "0.1.0",
      "labs/mallard.html": "0.1.1",
      "labs/squirrel.html": "0.1.0",
      "labs/chameleon.html": "0.1.0",
      "labs/rocket.html": "0.2.0",
      "labs/sounding-rocket.html": "0.1.0",
      "labs/orbital-rocket.html": "0.1.0",
      "labs/fireworks.html": "0.2.0",
      "labs/war.html": "0.1.0",
      "labs/engine.html": "0.4.0",
      "labs/randomness.html": "0.1.0",
      "labs/blackjack.html": "0.3.0",
      "labs/sand-lizard.html": "0.1.0",
      "labs/slow-worm.html": "0.1.0",
      "labs/common-frog.html": "0.1.0",
      "labs/tree-frog.html": "0.1.0",
    },
  };
  window.GameLabVersions = V;
  const fill = () => document.querySelectorAll("[data-lab-version]").forEach((e) => { const k = e.dataset.labVersion; e.textContent = "v" + (k === "app" ? V.app : V.labs[k] || "?"); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill); else fill();
})();
