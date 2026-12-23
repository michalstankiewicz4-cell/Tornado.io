# Dźwięk (`js/audio/`)

Wszystko powstaje w Web Audio, bez plików dźwiękowych. Mikser, SfxKit i VoiceKit to kopie z GameLaboratory, SpeechKit powstał tutaj.

| Plik | Co robi |
|---|---|
| `mixer.js` | jeden kontekst audio, szyny (muzyka, otoczenie, efekty, mowa), głośności, dźwięk przestrzenny, nagrywanie |
| `sfx/sfxkit.js` | SfxKit: efekty, dźwięki ciągłe (np. piła `stonesaw`), tła miejsc |
| `voice/voicekit.js` | VoiceKit: głos z formantów, szept; `planBabble` daje jeden plan dla głosu i ust |
| `speech/` | SpeechKit: polska mowa z tekstu, z reguł fonetyki |

SpeechKit po kolei: `g2p.js` (tekst na głoski), `prosody.js` (długości i melodia), `phones.js` (cele akustyczne głosek), `synth.js` (syntezator
formantowy), `speechkit.js` (wejście, `speak`). Opis i źródła: [`../labs/speech.md`](../labs/speech.md). Kod jest własny: cudzych
syntezatorów nie kopiujemy.

## Kto tego używa

- Kuźnia, cięcie kamienia, silnik, rakiety i fajerwerki: SfxKit na żywo.
- Studio filmowe i player: `js/render/film/sound.js` liczy całą ścieżkę z góry (`OfflineAudioContext`), SfxKit przez `loopInto`, kwestie z SpeechKit
  albo VoiceKit.

Dodane u nas w kopiach (do przeniesienia z powrotem): `stonesaw` i `loopInto` w SfxKit, `planBabble` w VoiceKit.
