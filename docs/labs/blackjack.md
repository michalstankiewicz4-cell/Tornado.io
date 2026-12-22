# Blackjack — nauka liczenia kart

`labs/blackjack.html` — gra w blackjacka, która tłumaczy liczenie kart. Prośba właściciela (2026-12-22): „grę w blackjacka do nauki liczenia
kart, różne przygotowane tasowania kart, aby zrozumieć, przykłady, analogie, wzory, matma, aby jak najłatwiej wyjaśnić”. Gra na punkty,
bez pieniędzy.

| Co | Gdzie |
|---|---|
| Karty, tasowania, wartości Hi-Lo | `js/behaviors/cards/cards.js` |
| Szanse z dowolnego składu buta, plan gry, wpływ karty | `js/behaviors/cards/odds.js` |
| Stół: rozdanie, ruchy, wypłaty, liczba | `js/behaviors/cards/game.js` |
| Symulacja w wątkach | `js/behaviors/cards/cards-worker.js`, `js/core/pool.js` |
| Karty (własny rysunek), but, taca, żetony, stół | `js/models/cards/card-mesh.js` |
| Lekcje jako dane | `js/labs/blackjack/lessons.js` |
| Strona | `js/labs/blackjack/blackjack.js`, `ui/pages/blackjack.css` |

## Obsługa

- **Gra:** stawka − / +, **Rozdaj**, potem Dobierz, Stój, Podwój, Rozdziel albo ubezpieczenie. **Podpowiedź** podświetla ruch zalecany przy
  bieżącej liczbie. Klawisze: Spacja, H, S, D, P.
- **Odkrywanie kart:** karty idą po 1, 2, 3 albo 5 bez gry; **Samo** odkrywa dalej. Do ćwiczenia samego liczenia.
- **Wyjaśnienia** (włączone na starcie): pole nad stołem mówi w każdej chwili, co się dzieje: jaką masz sumę, ile jest szans na
  furę, co zrobić i dlaczego, czemu rozdanie jest wygrane lub przegrane, jak zmieniła się liczba. Podpisy na stole i na przyciskach.
  Teksty: `js/labs/blackjack/coach.js`. Krupier gra wtedy wolniej.
- **Podpowiedź** nie tylko podświetla ruch, ale go uzasadnia: powód w grze, porównanie z następnym ruchem na 100 rozdań i część „z
  liczenia” — co prawdziwa liczba zmienia w szansach (skład typowy dla tej liczby) i od jakiej liczby lepszy byłby inny ruch.
- **Dymki:** po najechaniu na przycisk, ustawienie, podkreślone słowo, wykres albo rzecz na stole (na telefonie po stuknięciu; przyciski
  mają opis pod nazwą). Teksty: `js/labs/blackjack/tiptext.js`, zestaw: `js/labs/shared/tips.js`.
- **Zasady:** okno dla początkujących — gra od zera i osobno liczenie kart od zera, ze ściągą i słowniczkiem.
- **Wartości** (+1, 0, −1), **Ukryj liczbę** i **Sprawdź mnie** — od liczenia z pomocą do liczenia z głowy.
- **Lekcje:** dziesięć, każda z analogią, przykładem albo wzorem i przyciskiem, który ustawia stół i tasowanie.
- **Liczenie:** bieżąca i prawdziwa liczba, talie w bucie, przewaga teraz, wykres, **Zajrzyj do buta** (cała kolejność jako pasek).
- **Matematyka:** średni wynik każdego ruchu w tym rozdaniu i symulacja: liczący obok gracza ze stałą stawką.

## Zasady stołu

Od 1 do 8 talii, krupier sprawdza blackjacka, podwojenie dowolnych dwóch kart i po rozdzieleniu, do czterech rąk, rozdzielone asy po jednej
karcie, bez poddania. Do wyboru: blackjack 3 do 2 albo 6 do 5, krupier stoi na miękkich 17 albo do nich dobiera, jaka część buta jest grana.

## Wzory

- Liczba Hi-Lo: 2–6 → +1, 7–9 → 0, 10–as → −1. Prawdziwa = bieżąca ÷ talie, których jeszcze nie widać.
- Stawka: 2 · (prawdziwa w dół do całości − 1), od 1 do 8. To prosta **zasada przyjęta tutaj**, nie najlepsza możliwa.
- Ubezpieczenie: 3p − 1, gdzie p to udział dziesiątek; na plus powyżej 1/3. Podpowiedź z liczbą bierze próg +3.
- Zysk n·e zrównuje się z wahaniem √n·s przy n = (s/e)².

## Jak liczone są szanse

`odds.js` nie ma tabel strategii: wynik krupiera i wartość każdego ruchu liczy z tego, ile kart każdej wartości zostało.
**Uproszczenie:** w trakcie jednego rozdania skład się nie zmienia, odjęte są tylko karty już leżące na stole. Przewaga „teraz” to średnia po
wszystkich układach dwóch kart gracza i karty krupiera przy najlepszej grze, bez ubezpieczenia. „Strategia z liczbą” używa składu typowego
dla danej prawdziwej liczby: o t/2 dużych więcej i t/2 małych mniej na 52 karty.

Podpowiedź „z kart w bucie” wie więcej niż człowiek, bo zna dokładny skład. Kolejności kart nie zna żadna podpowiedź.

## Sprawdzenie

Policzone 2026-12-22, sześć talii, 3 do 2, krupier stoi na miękkich 17, 75% buta:

| Co | Tutaj | Gdzie indziej |
|---|---|---|
| Przewaga kasyna, z rachunku | 0,40% | 0,44% (symulacja 800 mln rozdań, Scores and Stats) |
| Przewaga kasyna, 16 mln rozdań symulacji | 0,42 ± 0,03% | jak wyżej |
| Wypłata 6 do 5, 4 mln rozdań | 1,81 ± 0,06% | 1,77% |
| Dwie talie, 4 mln rozdań | 0,28 ± 0,06% | 0,26% |
| As i 7 na 9: stój / dobierz / podwój | −0,183 / −0,101 / −0,290 | −0,183 / −0,098 / −0,285 |
| Krupier z 2 przekracza 21 | 35,4% | 35,4% |

- Progi zmiany decyzji wychodzą z rachunku: 16 na 10 — stój od ok. 0, 15 na 10 od ok. +4, 12 na 3 od ok. +2, 12 na 2 od ok. +3.
- Zgodność wartości Hi-Lo z wpływem kart na przewagę: korelacja 0,96.
- Przewaga według prawdziwej liczby (16 mln rozdań): −2: −1,3%, 0: −0,3%, +2: +0,7%, +4: +1,4%, +5: +2,2%.
- Liczący przy sześciu taliach i stawkach 1–8 zyskuje 0,37 ± 0,06 stawki na 100 rozdań; jedno rozdanie waha się o 2,3 stawki, więc zysk
  zrównuje się ze szczęściem po ok. 380 tysiącach rozdań. Przy dwóch taliach 2,5 na 100 i ok. 17 tysięcy.
- Miękkie 13 na 5: tu wychodzi „dobierz”, w tablicach książkowych „podwój”. Różnica jest prawie zerowa i bierze się z uproszczenia.

## Tasowania

Losowe (Fisher–Yates), Małe najpierw i Duże najpierw (pierwsza trzecia buta przechylona, reszta uczciwie losowa), Parami, Fale, Asy na końcu,
Prosto z pudełka, 1, 3 i 7 przełożeń (model Gilberta–Shannona–Reedsa). **Fale** to pułapka: liczba zakłada, że reszta buta jest wymieszana, a tu
nie jest. Przełożenia działają na cały but, a wynik „siedem wystarcza” dotyczy jednej talii 52 kart.

## Źródła

- D. Bayer, P. Diaconis, „Trailing the dovetail shuffle to its lair” (1992), odległość od losu po 5, 6 i 7 przełożeniach: 0,924, 0,614, 0,334 —
  https://www.stat.berkeley.edu/~aldous/157/Papers/bayer_diaconis.pdf
- Przewaga kasyna z symulacji dla różnych zasad: https://www.scoresandstats.com/blog/blackjack-odds/
- Rozkład wyniku krupiera: https://www.squawka.com/us/online-casinos/blackjack/strategy-chart/
- Wartości ruchów dla asa i 7 na 9 (za Wizard of Odds): https://esports.gg/guides/betting/blackjack-calculator
- Prawdziwa liczba i wahania: https://arxiv.org/pdf/math/0006017
- Liczenie kart, wpływ usunięcia karty: https://en.wikipedia.org/wiki/Card_counting

## API

`BlackjackApi`: `set({ … })`, `deal()`, `act('hit' | 'stand' | 'double' | 'split' | 'insure' | 'skip')`, `advise()`, `simulate(N)`,
`lesson(id)`, `state()`, `advance(s)`, `frame()`, `pause(bool)`, `view(yaw, pitch, d)`.
