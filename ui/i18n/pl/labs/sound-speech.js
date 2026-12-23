/* Polish for labs/sound-speech.html (ui/shell/i18n.js; shared words: ui/i18n/pl/common.js). The sample lines stay — they are
   what the voice says. */
window.LabPL.add({
  "Narrator (browser speech)": "Narrator (mowa przeglądarki)", "Station robot": "Robot ze stacji", "Villager (formant speech)": "Wieśniak (mowa formantowa)", "Child": "Dziecko", "Giant": "Olbrzym",
  "Radio operator": "Radiooperator", "Android": "Android", "Ghost whisper": "Szept ducha", "▶ Say": "▶ Powiedz", "A ready voice or one saved under a name": "Gotowy głos albo zapisany pod nazwą",
  "Say the text (Ctrl+Enter)": "Powiedz tekst (Ctrl+Enter)", "Stop speaking": "Przestań mówić",
  "Voices for game characters, made live — no recordings. The browser's speech synthesis reads the text aloud in a real language; the synthetic voice speaks it as a character's babble, from formants (the resonances of the throat), like the voices of many games; a whisper murmurs without words. The synthetic voices go through effects — radio, robot, echo, distance — and the engine's mixer (the speech bus).":
    "Głosy postaci gry, tworzone na żywo — bez nagrań. Synteza mowy przeglądarki czyta tekst w prawdziwym języku; głos syntetyczny wypowiada go jako bełkot postaci, z formantów (rezonansów gardła), jak głosy w wielu grach; szept mruczy bez słów. Głosy syntetyczne przechodzą przez efekty — radio, robot, echo, odległość — i mikser silnika (szyna mowy).",
  "For AI: VoiceApi in the console (API tab).": "Dla AI: VoiceApi w konsoli (zakładka API).", "Ctrl+Enter says the text. Commas and full stops make pauses; a question goes up at the end.": "Ctrl+Enter wypowiada tekst. Przecinki i kropki robią pauzy; pytanie idzie w górę na końcu.",
  "Browser speech (real words)": "Mowa przeglądarki (prawdziwe słowa)", "Synthetic voice (babble)": "Głos syntetyczny (bełkot)", "Whisper": "Szept", "Language": "Język",
  "(no voice for this language — the system default)": "(brak głosu dla tego języka — domyślny systemu)", "Rate": "Tempo",
  "The browser's voices depend on the system. This voice plays outside the audio graph: no effects and it is not in a recording — its loudness follows the speech bus.": "Głosy przeglądarki zależą od systemu. Ten głos gra poza grafem dźwięku: bez efektów i nie ma go w nagraniu — jego głośność idzie za szyną mowy.",
  "Voice pitch": "Wysokość głosu", "Throat size": "Wielkość gardła", "Intonation": "Intonacja", "Breath": "Oddech", "A saved voice is a named asset \"voice\".": "Zapisany głos to zasób z nazwą „voice”.", "Voice effects": "Efekty głosu",
  "Radio": "Radio", "Robot": "Robot", "Echo": "Echo", "Radio: a narrow band, a little distortion and hiss. Robot: ring modulation. For the synthetic voice and the whisper.": "Radio: wąskie pasmo, trochę zniekształceń i szumu. Robot: modulacja pierścieniowa. Dla głosu syntetycznego i szeptu.",
  "Record": "Nagranie", "● Record the next line": "● Nagraj następną kwestię", "A .webm file of what the synthetic voice says.": "Plik .webm z tym, co mówi głos syntetyczny.", "The voice as data.": "Głos jako dane.",
  "SAY SOMETHING": "POWIEDZ COŚ", "a voice made live, here, from code": "głos powstaje na żywo, tutaj, z kodu",
});
// tryb „Mowa (SpeechKit)” i okno Usta (z Tornado.io, 2026-12-19)
window.LabPL.add({
  "Speech (SpeechKit)": "Mowa (SpeechKit)", "Character voices": "Głosy postaci", "Real Polish speech from phonetic rules (SpeechKit)": "Prawdziwa polska mowa z reguł fonetyki (SpeechKit)",
  "Voices for game characters: browser speech, synthetic babble, whisper (VoiceKit)": "Głosy postaci w grach: mowa przeglądarki, bełkot syntetyczny, szept (VoiceKit)",
  "Say (Enter)": "Powiedz (Enter)", "Example sentences": "Przykładowe zdania", "Examples": "Przykłady", "Examples…": "Przykłady…", "Formant tracks F1–F3 on the spectrogram": "Tory formantów F1–F3 na spektrogramie",
  "Formants": "Formanty", "Save the speech as a WAV file": "Zapisz wypowiedź jako plik WAV", "Download WAV": "Pobierz WAV", "Stop": "Zatrzymaj",
  "Polish speech computed from scratch in the browser, without recordings: pronunciation from rules (palatalisation, nasal vowels that depend on the next sound, voicing assimilation, final devoicing, stress on the penultimate syllable with exceptions), the lengths and melody of the sentence (statement, question, comma), a formant synthesiser with an LF glottal source. On the spectrogram: formants, pitch, sounds and words. The mouth window shows a LifeKit head speaking from the same plan.":
    "Polska mowa liczona od zera w przeglądarce, bez nagrań: wymowa z reguł (zmiękczenia, samogłoski nosowe zależne od następnej głoski, upodobnienia dźwięczności, ubezdźwięcznienie wygłosu, akcent na przedostatniej sylabie z wyjątkami), długości i melodia zdania (oznajmienie, pytanie, przecinek), syntezator formantowy ze źródłem krtaniowym LF. Na spektrogramie: formanty, ton, głoski i wyrazy. Okno Usta pokazuje głowę LifeKit mówiącą z tego samego planu.",
  "For AI: SpeechApi { say, transcribe, set, play, stop, wav, state, frame }.": "Dla AI: SpeechApi { say, transcribe, set, play, stop, wav, state, frame }.",
  "Defaults": "Domyślne", "Pronunciation": "Wymowa", "Words": "Wyrazy", "ˈ — the stressed syllable, a dot — a syllable boundary, ‖ — a phrase boundary.": "ˈ — sylaba akcentowana, kropka — granica sylab, ‖ — granica frazy.",
  "Mouth": "Usta", "Loading the head…": "Ładowanie głowy…",
  "The mouth follows the same speech plan as the sound — the engine script “lip sync” (js/scripts/lipsync.js) on a LifeKit face.": "Usta idą za tym samym planem wypowiedzi co dźwięk — skrypt silnika „ruch ust” (js/scripts/lipsync.js) na twarzy LifeKit.",
  "Pitch": "Wysokość", "Tract length": "Długość traktu", "Pace": "Tempo", "Melody": "Melodia", "Pitch fall": "Opadanie tonu", "Voice (Rd)": "Głos (Rd)", "Pitch jitter": "Drżenie tonu",
  "Loudness shimmer": "Drżenie głośności", "Pitch drift": "Wahanie tonu", "Seed": "Ziarno", "Man": "Mężczyzna", "Woman": "Kobieta", "Old man": "Starszy pan", "Own": "Własny",
});
window.LabPL.add({ "tense": "napięty", "breathy": "zdyszany", "modal": "zwykły", "sounds": "głosek", "computed in": "policzone w", "no stress": "bez akcentu", "pitch": "ton", "words": "wyrazy", "The head did not load:": "Głowa się nie wczytała:" }, { frag: true });
window.LabPL.add({   // tryb Mowa (SpeechKit) i okno API głosów
  "Text to say": "Tekst do powiedzenia", "Type a sentence in Polish…": "Wpisz zdanie po polsku…", "{ text, voice } as JSON.": "{ text, voice } jako JSON.",
  "Say (VoiceApi.say)": "Powiedz (VoiceApi.say)",
});
