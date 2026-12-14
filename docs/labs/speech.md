# Laboratorium mowy (`labs/speech.html`)

Polska mowa liczona od zera w przeglądarce — bez nagrań, bez cudzych syntezatorów (eSpeak NG i podobne: nie
kopiujemy; wiedza z opisów fonetyki i publikacji, kod własny). SpeechKit: `js/audio/speech/`.

## Droga od tekstu do dźwięku

| Plik | Co robi |
|---|---|
| `g2p.js` | tekst → głoski: liczby (do miliardów) i skróty na słowa, skrótowce wielkimi literami literowane, dwuznaki i zmiękczenia, samogłoski nosowe, upodobnienia, sylaby, akcent |
| `prosody.js` | głoski w czasie (długości) i krzywa tonu (melodia zdania) |
| `synth.js` | syntezator formantowy: źródło LF, kaskada F1…F5 z nosowym biegunem i zerem, szum szczelinowych i plozji |
| `phones.js` | głoski (SAMPA → IPA), cechy, cele formantów, loci, widma szumu |
| `speechkit.js` | `speak(text, voice)` → próbki, IPA, SAMPA, głoski, wyrazy, ton, tory formantów, plan ust (LipsyncKit); `wav()`; rodzaje głosu |

## Reguły wymowy (g2p.js)

- **Zmiękczenia**: si, zi, ci, ni, dzi + samogłoska → ś, ź, ć, ń, dź (i nie jest sylabą); przed spółgłoską i w wygłosie
  — z samogłoską i („nic”, „dzień”). Wargowe przed i + samogłoska → miękkie + j („pies” pʲjɛs), k, g, ch → kʲ, ɡʲ, xʲ.
- **Dwuznaki**: ch, cz, sz, rz, dz, dż, dź; ó → u, ł → w, w → v, h → x; au, eu → aw, ew (bez przedrostków na-, za-, po-… i -eusz).
- **Samogłoski nosowe** (wg następnej głoski w wyrazie): przed p, b → em/om; przed t, d, c, dz, cz, dż → en/on; przed ć, dź → eń/oń;
  przed k, g → eŋ/oŋ; przed l, ł — bez nosowości („wziął”, „wzięli”); przed ś, ź → ej̃/oj̃; przed innymi szczelinowymi
  i samogłoskami → ew̃/ow̃; w wygłosie ę → e, ą → ow̃. Ponadto n przed k, g → ŋ („bank”).
- **Dźwięczność**: zbitka spółgłosek właściwych w wyrazie przyjmuje dźwięczność ostatniej; w i rz po bezdźwięcznej
  tracą dźwięczność i nie udźwięczniają poprzedniej („kwiat” kfʲat, „przy” pʂɨ, „swój” sfuj); wygłos bezdźwięczny
  („chleb” xlɛp, „krew” krɛf), chyba że następny wyraz zaczyna się dźwięczną spółgłoską właściwą — wtedy dźwięczny
  („jak dobrze” jaɡ dɔbʐɛ). Przyimki w, z łączą się z następnym wyrazem („w szkole” fʂkɔlɛ, „z wami” zvamʲi).
- **Akcent**: przedostatnia sylaba. Wyjątki: -yka/-ika w wyrazach co najmniej trzysylabowych („matematyka”,
  „fizyka”; bez rodzimych „papryka”, „motyka”), -liśmy/-łyśmy/-liście/-łyście („robiliśmy”), tryb przypuszczający
  — akcent jak w formie bez „by” („zrobiłbym”, „zrobilibyśmy”), skrótowce na ostatniej („PKP”). Jednosylabowe
  przyimki, spójniki i zaimki nieakcentowane (się, mi, go, że, i…); „nie” przed jednosylabowym i przyimek przed
  jednosylabowym zaimkiem biorą akcent („nie ma”, „do mnie”).
- Sylaby: spółgłoski między samogłoskami do następnej sylaby; j, ł, sonorant przed spółgłoską — do poprzedniej.

## Prozodia (prosody.js)

- Długości własne głosek (samogłoski 74–92 ms, szczelinowe 60–98 ms…), sylaba akcentowana ×1,2 (główny akcent frazy
  ×1,32), ostatnia sylaba frazy ×1,45, spółgłoski w zbitkach ×0,8, długie wyrazy ściśnięte, tempo.
- Ton: opadanie w frazie (Opadanie tonu), wzniesienie na sylabach akcentowanych wyrazów treściowych, zakończenie:
  oznajmienie — spadek o 22 %, pytanie rozstrzygnięcia — wzrost o 50 % (od akcentu głównego), pytanie z zaimkiem
  pytajnym (kto, co, gdzie…) — wysoko na zaimku, potem spadek, przecinek — lekkie wzniesienie, wykrzyknienie — szerzej.
  Suwak Melodia mnoży wszystkie ruchy tonu.
- Przerwy: przecinek 0,2 s, średnik i dwukropek 0,3 s, kropka, pytajnik, wykrzyknik 0,46 s.

## Syntezator (synth.js)

- Źródło: pochodna przepływu przez głośnię z modelu LF (Fant, Liljencrants, Lin 1985), kształt z jednego parametru
  Rd (Fant 1995: Ra, Rk, Rg z Rd; ε i α z warunków ciągłości i zerowego pola) — tablica na okres, w pamięci podręcznej.
  Rd: suwak Głos (0,3 napięty … 2,7 zdyszany); sylaba akcentowana napięta mocniej, koniec frazy łagodniej.
- Jitter (Drżenie tonu, % okresu), shimmer (Drżenie głośności), powolne wahanie tonu (proces Ornsteina-Uhlenbecka),
  szum oddechu bramkowany fazą otwarcia głośni (Oddech).
- Trakt: kaskada rezonatorów (wzory Klatta) F1, F2, F3 z głosek, F4 3,5 kHz, F5 4,5 kHz; biegun nosowy 270 Hz i zero
  nosowe (nosówki: m 1150, n 1650, ń 2200, ŋ 2700 Hz; w̃, j̃ niżej — samogłoski nosowe). Długość traktu skaluje formanty.
- Przejścia: na granicy głosek połowa drogi między celami (locus), samogłoska dochodzi do celu w ≤ 45 ms; tylnojęzykowe
  biorą locus z sąsiedniej samogłoski („ki” wyżej niż „ku”).
- Spółgłoski: zwarte — zwarcie (dźwięczne: pasek dźwięczności, dolnoprzepustowo), plozja 8–12 ms z widmem miejsca,
  przydech 18–30 ms (polskie bezdźwięczne mają krótki); zwarto-szczelinowe — zwarcie i szum; szczelinowe — szum
  przez dwa filtry pasmowe na szczyt (s ~7 kHz, ś ~4,3 kHz, sz ~2,8 kHz, f płasko i cicho, ch nisko); dźwięczne
  szczelinowe — szum modulowany głośnią; r — 1–2 uderzenia (spadki dźwięczności).
- 44,1 kHz, parametry co 64 próbki, filtr górnoprzepustowy 60 Hz, poziom do −1 dBFS. Deterministyczne (Ziarno).

## Laboratorium

- Pasek: tekst (Enter — mów), Mów, Stop, Przykłady, Formanty (tory F1–F3 na spektrogramie), Pobierz WAV.
- Widok: przebieg, spektrogram szerokopasmowy (okno ~6 ms, 0–8 kHz), ton (Hz), głoski (IPA; akcentowane złote), wyrazy.
- Okno Głos: rodzaj (Mężczyzna, Kobieta, Dziecko, Starszy pan) i suwaki; okno Wymowa: IPA, SAMPA, wyrazy z akcentem.
- Zapis: `tornado.speech.v1` (tekst, głos).
- Dla AI: `SpeechApi.say(text, voice?)`, `transcribe(text)`, `set(voice)`, `play()`, `stop()`, `wav()`, `state()`, `frame()`.

## Dalej

Mniej „robotyczny” głos (następny krok), potem głos w studiu filmowym zamiast VoiceKit babble (plan ust już zgodny
z LipsyncKit).

## Źródła wiedzy (nie kodu)

- W. Jassem — pomiary formantów polskich samogłosek; opisy fonetyki polskiej (zmiękczenia, nosówki, upodobnienia,
  akcent — podręczniki i normy wymowy).
- D. Klatt, *Software for a cascade/parallel formant synthesizer* (JASA 1980) — budowa kaskady i rezonatorów.
- G. Fant, J. Liljencrants, Q. Lin, *A four-parameter model of glottal flow* (1985); G. Fant, *The LF-model revisited* (1995) — Rd.
- Polska wersja SAMPA (J. C. Wells) — zapis głosek.
