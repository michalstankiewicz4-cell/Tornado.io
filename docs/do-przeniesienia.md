# Do skopiowania do GameLaboratory

Plan kopiowania (decyzje właściciela, kolejność, dopasowanie, sprawdzenie) jest od 2026-12-18 w GameLaboratory:
`docs/guides/poligon.md` (repozytorium `michalstankiewicz4-cell/GameLaboratory`), bo tam się kopiuje i odhacza pozycje.
**Kopiujemy** (właściciel, 2026-12-18). Laboratoria, które były już w GameLaboratory, właściciel kazał skasować stąd 2026-12-26;
ostatni commit z nimi: `5ed4bbd`. Sprawdzone tego samego dnia: cały ich kod jest w GameLaboratory taki sam albo nowszy. Przed następnym kasowaniem
sprawdzić tak samo (GameLaboratory, `docs/guides/poligon.md`).

Co jest nowe na poligonie, co zmieniło się tylko tutaj, a co po obu stronach, pokazuje narzędzie GameLaboratory
(uruchamiane tam, z poligonem sklonowanym obok): `node tools/poligon.mjs ../tornado.io` (opis: `docs/tools/poligon.md`
w GameLaboratory). Stanu plików nie wypisujemy tu ręcznie, bo szybko się starzeje.

## Zasada przy kopiowaniu z GameLaboratory tutaj

Najpierw **commit samej kopii** (bez zmian, w opisie skąd: „Kopia z GameLaboratory <commit>”), dopiero potem zmiany.
Wtedy narzędzie znajduje wspólną wersję w historii obu repozytoriów i łączy pliki na dokładnej bazie. Kopia zmieniona
w tym samym commicie (tak było z VoiceKit i SfxKit 2026-12-14) daje tylko bazę zgadniętą.

Nowe pomysły do skopiowania: dopisać krótko do `docs/guides/poligon.md` w GameLaboratory albo powiedzieć właścicielowi.
