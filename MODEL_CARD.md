# Model card

The two models of pianohear: `standard`, version 2.0.0, and `small`, version 1.0.0. Both hear which piano keys are being struck, live, from a single microphone. `standard` 1.0.0, quoted here for comparison, was never published.

| | `standard` | `small` |
|---|--:|--:|
| Parameters | 271,492 | 29,764 |
| Weights | 1.1 MB | 0.12 MB |
| Work compared | 1 | about 0.25 |
| Live F1 score, [against others](#compared-with-other-detectors) | 89.5 | 86.6 |

Highlights of `standard`:

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/highlights-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/highlights-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/highlights-dark.svg">
  <img src="docs/images/highlights-light.svg" width="1000" alt="Live F1 score: 89.5, ahead of ByteDance, Transkun and Basic Pitch. Usual delay on real piano music, in good recordings: 0.13 s. Size of the standard model: 1.1 MB, on your device, no server. Single notes found when listening freely: 99.5%.">
</picture></p>

## Compared with other detectors

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/comparison-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/comparison-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-dark.svg">
  <img src="docs/images/comparison-light.svg" width="1000" alt="F1 scores, on a scale from 0 to 100. Live, 0.25 seconds after each note: pianohear standard 89.5, pianohear small 86.6, ByteDance 86.3, Transkun 82.2, Basic Pitch 74.8. Whole recording: Transkun 93.7, pianohear standard 91.7, ByteDance 88.0, pianohear small 87.9, Basic Pitch 78.3.">
</picture></p>

The F1 score goes from 0 to 100. It drops with every note missed and with every note invented. The thin lines show the range that holds 95 times out of 100.

- **Live, `standard` is ahead of ByteDance, Transkun and Basic Pitch**: 3.3 points more than ByteDance [2.0; 4.6]. **`small` is level with ByteDance** (86.6 against 86.3, too close to call) and ahead of Transkun and Basic Pitch. The live test is small: 21 excerpts of 20 seconds, 3,884 notes. With concerts from MAESTRO added, `standard` leads by 1.7 points [0.5; 3.0], and `small` is 2.0 points behind ByteDance.
- **Through simulated rooms and microphones**, `standard` stays ahead. `small` loses more: it is ahead of ByteDance, but not clearly ahead of Transkun.
- **On a whole recording, Transkun is better**: 93.7 against 91.7 for `standard`; `small` (87.9) is level with ByteDance (88.0). Transkun uses what follows each note, which pianohear never waits for. To transcribe finished recordings, choose Transkun.
- **The three others are not made for live use.** Every 50 ms, we gave them only the sound already past. Their live scores are therefore a minimum, not what they could reach once adapted.
- **Detectors designed for live use exist, and we have not measured them**: [Mobile-AMT](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0000036.pdf), [Onsets and Velocities](https://doi.org/10.48550/arXiv.2303.04485), the [autoregressive models of Kwon, Jeong and Nam](https://doi.org/10.48550/arXiv.2404.06818) and the [low-latency model of Hu and colleagues](https://doi.org/10.48550/arXiv.2509.07586).

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/comparison-table-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/comparison-table-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-table-dark.svg">
  <img src="docs/images/comparison-table-light.svg" width="1000" alt="The best of each row is marked. Live (F1 score): pianohear standard 89.5, pianohear small 86.6, ByteDance 86.3, Transkun 82.2, Basic Pitch 74.8; best of the row: pianohear standard. Live (simulated rooms and mics): pianohear standard 87.3, pianohear small 82.3, ByteDance 76.7, Transkun 81.1, Basic Pitch 65.3; best of the row: pianohear standard. Whole recording (F1 score): pianohear standard 91.7, pianohear small 87.9, ByteDance 88.0, Transkun 93.7, Basic Pitch 78.3; best of the row: Transkun. Whole recording (simulated rooms and mics): pianohear standard 88.9, pianohear small 82.7, ByteDance 77.5, Transkun 92.8, Basic Pitch 65.3; best of the row: Transkun. Weights (in MB, smallest is best): pianohear standard 1.1, pianohear small 0.12, ByteDance 81, Transkun 54, Basic Pitch 0.07; best of the row: Basic Pitch. Computing time (seconds, for 1 s of sound): pianohear standard 0.10, pianohear small 0.04, ByteDance 0.8, Transkun 1.5, Basic Pitch 0.04; best of the row: Basic Pitch. Runs in a browser (as published): pianohear standard yes, pianohear small yes, ByteDance no, Transkun no, Basic Pitch yes; best of the row: pianohear standard and pianohear small and Basic Pitch.">
</picture></p>

<details>
<summary>The same table as text, with two more rows</summary>

| | pianohear<br>`standard` | pianohear<br>`small` | [ByteDance](https://github.com/bytedance/piano_transcription) | [Transkun](https://github.com/Yujia-Yan/Transkun) | [Basic Pitch](https://github.com/spotify/basic-pitch) |
|---|--:|--:|--:|--:|--:|
| Live | **89.5** | 86.6 | 86.3 | 82.2 | 74.8 |
| Live, simulated rooms and microphones | **87.3** | 82.3 | 76.7 | 81.1 | 65.3 |
| Whole recording | 91.7 | 87.9 | 88.0 | **93.7** | 78.3 |
| Whole, simulated rooms and microphones | 88.9 | 82.7 | 77.5 | **92.8** | 65.3 |
| Weights, in MB | 1.1 | 0.12 | 81 | 54 | **0.07** |
| Computing time in seconds, for 1 s of sound | 0.10 | 0.04 | 0.8 | 1.5 | **0.04** |
| Works on | the sound so far | the sound so far | 10 s at a time | 16 s at a time | 2 s at a time |
| Runs in | **browser, Node, Python** | **browser, Node, Python** | Python | Python | **browser, Node, Python** |
| Instruments | piano | piano | piano | piano | **any** |

</details>

We measured this ourselves, on one upright piano (the MAPS collection). The concert recordings of MAESTRO are left out: the three others learned from them, in whole or in part. The five thresholds were set in the same way, on other recordings; with the thresholds they ship with, which let fewer wrong notes through, `standard` scores 90.2 live and 91.9 on whole recordings, `small` 84.7 and 85.8. Weights are counted alone, 4 bytes for each number that was learned. Computing times are rounded: side by side, Basic Pitch is a little faster than `small`. [Method, list of excerpts and what makes the comparison imperfect](docs/comparison.md).

## What it is for

Learning applications, games, practice tools, visualisers: anything that must react to an acoustic or digital piano within a fraction of a second, on a phone, a tablet or a computer, without sending sound anywhere.

It is not a transcription tool for finished recordings: Transkun, which uses what follows each note, does better there, and larger models also give durations and dynamics. It is not made for other instruments, for several instruments together, or for judging a performance where a mistake of the model would matter.

## Input and output

| | Through the library | The network itself (`model.onnx`) |
|---|---|---|
| **In** | mono sound, floats from -1 to 1, not normalised, at any usual sample rate | the same at 24,000 Hz, in whole frames of 480 samples (20 ms), and `state`: zeros at first, then the last `next_state` |
| **Out** | one note for each key struck: `midi` (21 to 108), `name` (such as `C4`), `time` in seconds, `confidence` from 0 to 1, and `expected` when the score was given | `probabilities`, of shape `[frames, 88 keys, 4]`: the key was just struck (three looks, surer each time), the key is sounding; and `next_state` |

How long a note is held and how loud it is are not in the output. The rules that turn probabilities into notes are short and written down in [docs/onnx.md](docs/onnx.md#from-probabilities-to-notes).

## How it works

Every 20 ms, short-time spectra are read at the harmonics of each key. A small causal network treats the 88 keys with the same weights, compares neighbours, and keeps a memory for each key. `standard` also sees what the strings already ringing do not explain: from one frame to the next, a ringing string keeps its level and its phase turns steadily, and a key struck again breaks that. The network answers "was this key just struck?" three times, about 0.08, 0.14 and 0.24 s after the attack, surer each time. On real piano music (179 excerpts), the usual delay is 0.13 s in good recordings and 0.14 s through simulated microphones.

## Results

Measured with this library, on sounds the models never heard in training: an acoustic upright (BiVib) and a sampled grand sounding like a digital piano (one of the pianos of MAPS). Neither piano was used to set the thresholds. Notes, chords, scales, two hands, wrong notes, silence, knocks, voices and noises were passed through rooms and through microphones measured on real phones, with and without noise reduction and automatic gain. 2,653 scenes, 5.7 hours; for `small`, one scene in three.

| | `standard` | `small` |
|---|--:|--:|
| **Listening freely** | | |
| Strikes found | 96.8% (16,815 of 17,367) | 94.5% (4,930 of 5,218) |
| Reported notes that nobody played | 2.0% (341), 1.0 per minute | 2.7% (139), 1.4 per minute |
| Single notes found | 99.5% (5,743 of 5,769) | 99.1% (1,725 of 1,741) |
| Chords and two hands, every note found | 87.3% (2,971 of 3,403) | 79.8% (818 of 1,025) |
| **When the score is given to `expect`** | | |
| Single notes found | 99.8% (5,760 of 5,769) | 99.8% (1,737 of 1,741) |
| Chords and two hands, every note found | 93.4% (3,178 of 3,403) | 87.8% (900 of 1,025) |
| Wrong notes played that are noticed | 95.9% (515 of 537) | 89.5% (145 of 162) |
| Right steps with a wrong note reported | 0.2% (21 of 9,172) | 0.2% (6 of 2,766) |

A strike counts as found when the right key is reported within 0.08 s of the attack.

### Real music

Music played by pianists, listening freely: 179 excerpts of 20 seconds from 60 recordings, on concert grands (MAESTRO) and on an upright (MAPS). 33,982 strikes. Between brackets, the range that holds 95 times out of 100.

| `standard` | Strikes found | Reported but not played |
|---|--:|--:|
| Original sound | 88.3% [86.2; 90.3] | 2.8%, 14 per minute |
| Through simulated rooms and microphones | 79.5% [76.8; 82.0] | 3.5%, 17 per minute |

Version 1.0.0 found 83.6% and 71.6% of them. Soft notes are the hardest: 68% of those played with a force from 10 to 39, out of 127. About 3% of the labels of MAPS are a little early or late, and such a note counts as missed and as not played.

### Final test

On recordings kept apart from the very beginning.

<!-- exam:table -->
| | Final test of `standard 2.0.0`, score known |
|---|--:|
| **Main set** |  |
| Single notes found | 98.9% (10,288 of 10,398) |
| Chords and two hands, every note found | 94.4% (5,656 of 5,994) |
| Wrong notes played that are noticed | 91.5% (1,134 of 1,240) |
| Right steps with a wrong note reported | 0.26% (42 of 16,392) |
| Median delay | 0.12 s |
| **Devices (phones, tablets, poor microphones, out-of-tune pianos)** |  |
| Single notes found | 99.0% (of 14,846), worst family 98.3% |
| Chords and two hands, every note found | 91.9% (of 9,241), worst family 81.3% (poor microphone) |
| **Real videos of a digital piano** |  |
| Notes found | 588 of 590 |
| Chords found | 633 of 636 |

`standard`, on recordings kept apart from the start and never used to choose anything. The figures come through the decision logic of the application that first used the model. It computes the same as this library, and gives the same counts on 424 other scenes: only the half second of silence that this library adds before each sound moves some notes by 0.02 s.
<!-- /exam -->

### Where it is weaker

Complete chords and two hands, `standard`. These two tables cover the 2,062 chords of the scenes made to compare pianos and microphones; in the other scenes, 86.5% of the 1,341 chords are complete when listening freely, 92.2% with the score.

| Piano | Listening freely | Score known |
|---|--:|--:|
| Digital | 90.7% (1,002 of 1,105) | 96.5% (1,066 of 1,105) |
| Upright | 85.3% (499 of 585) | 92.3% (540 of 585) |
| Out of tune | 83.3% (310 of 372) | 90.3% (336 of 372) |

| Microphone | Listening freely | Score known |
|---|--:|--:|
| 44.1 kHz | 89.3% (316 of 354) | 94.9% (336 of 354) |
| Noise reduction | 88.2% (314 of 356) | 95.2% (339 of 356) |
| Tablet | 88.1% (280 of 318) | 94.0% (299 of 318) |
| Automatic gain | 87.4% (313 of 358) | 93.6% (335 of 358) |
| Android phones | 87.4% (298 of 341) | 93.0% (317 of 341) |
| Poor microphone | 86.6% (290 of 335) | 94.3% (316 of 335) |

- **Four-note chords** are the hardest: every note is found in 65% of them when listening freely (269 of 412) and in 83% with the score (344 of 412). The missing note is most often the top of an octave, hidden by the harmonics of the note below.
- **Poor microphones** are where chords suffer most in the final test, on other pianos than those of the tables above: 81.3% are complete with the score (997 of 1,227), against 87.7% with version 1.0.0. Version 2.0.0 notices more of the wrong notes played than 1.0.0 did, but also reports a wrong note more often when the player was right (0.26% of the steps instead of 0.09%).
- **Bells and other ringing objects** are heard as notes: 159 false notes in 72 scenes of continuous noise, mostly church bells and clocks, against 69 with version 1.0.0. A finger tapping the tablet gave only 4 false notes in 69 scenes, against 79.
- **Recordings that begin while strings are ringing** (205 concert excerpts cut in the middle of pieces, `standard`): 95.9% of strikes found (5,715 of 5,957). 605 other notes were reported.

## Limits

- Never tried on a real tablet or phone. Tablets, poor microphones and automatic gain are imitations written by hand; phone microphones are measured, but of a few models only.
- Only two pianos in the table above. Another piano can do better or worse than these averages.
- Pianos more than about 40 cents away from A = 440 Hz are taken for the neighbouring key unless the application corrects the tuning (see [docs/advanced.md](docs/advanced.md)).
- No duration, no loudness, no pedal.

## Training data

The sources are published under CC0, CC BY or Apache 2.0. They are listed with their authors in [CREDITS.md](CREDITS.md), which must stay with the models. Before using the models, know that:

<!-- kraisler -->
- **KRAISLER** ([page](https://doi.org/10.5281/zenodo.21082251)) is published under CC BY 4.0, but its notice adds: “It is provided primarily for research purposes and may not be used for commercial purposes.” `standard` and `small` both learned from it. For a commercial use of the models, ask its authors. The code is not concerned.
<!-- /kraisler -->
- **One Freesound sound** (number 264833, see [CREDITS.md](CREDITS.md)) was published as CC BY in FSDKaggle2018; its page now shows a non-commercial license. `small` learned with it. The last stages of the training of `standard` 2.0.0 leave it out, but they started from the weights of earlier versions, which had heard it.

The sources are:

- Real pianos played with their MIDI recording: KRAISLER, Vienna 4x22, Piano Pedalling Techniques (about 4 hours).
- Sampled pianos and keyboards: VCSL, Osiris, Salamander, Headroom, NSynth, and Meta Piano (`standard` only). They play generated scores and, for `standard`, 1,035 scores from PDMX, marked there as public domain or CC0 by those who shared them.
- Voices from LibriSpeech and Multilingual LibriSpeech, noises from FSDKaggle2018, rooms from OpenSLR 28, phone microphones from POLIPHONE.

`small` learned from the data of `standard` 1.0.0, without Meta Piano and PDMX, and from its answers.

Other recordings, some under non-commercial licenses, served to measure and to choose, never to train:

- the thresholds were set on two other pianos (Piano FB and YDP), on excerpts of SMD, and with noises from ESC-50;
- the versions were checked and compared during training on MAESTRO validation, SMD and other sampled pianos, one of them from MAPS;
- the results above use BiVib, another piano of MAPS and ESC-50 noises for the scenes, and MAESTRO and MAPS for real music.

## License

MIT.<!-- kraisler --> Before a commercial use of the models, read the notice of KRAISLER under [Training data](#training-data).<!-- /kraisler --> Each version and its figures: [CHANGELOG.md](CHANGELOG.md).

Made with the help of AI tools.
