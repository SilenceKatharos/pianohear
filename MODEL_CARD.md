# Model card

The two models of pianohear: `standard`, version 2.1.0, and `small`, version 2.0.0. Both hear which piano keys are being struck, live, from a single microphone.

| | `standard` | `small` |
|---|--:|--:|
| Parameters | 271,492 | 31,492 |
| Weights | 1.1 MB | 0.13 MB |
| Work compared | 1 | about 0.25 |
| Live F1 score, [against others](#compared-with-other-detectors) | 90.4 | 88.1 |

Highlights of `standard`:

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/highlights-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/highlights-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/highlights-dark.svg">
  <img src="docs/images/highlights-light.svg" width="1000" alt="Live F1 score: 90.4, ahead of ByteDance, Transkun and Basic Pitch. Usual delay on real piano music, in good recordings: 0.09 s. Size of the standard model: 1.1 MB, on your device, no server. Single notes found when listening freely: 99.5%.">
</picture></p>

## What each model gets right

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/kinds-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/kinds-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/kinds-dark.svg">
  <img src="docs/images/kinds-light.svg" width="1000" alt="What each model gets right, in % of the times it was played. A chord counts only when every note is found. One note: listening freely, standard 99.5%, small 98.8%; score known, standard 99.8%, small 99.7%. Chord of 2 notes: listening freely, standard 99.4%, small 99.1%; score known, standard 100%, small 100%. Chord of 3 notes: listening freely, standard 97.2%, small 97.2%; score known, standard 99.0%, small 99.1%. Chord of 4 notes: listening freely, standard 64.5%, small 58.1%; score known, standard 85.3%, small 81.0%. Two hands: listening freely, standard 87.7%, small 77.2%; score known, standard 92.9%, small 86.5%. Wrong notes (noticed): listening freely, standard 98.1%, small 93.9%; score known, standard 93.1%, small 90.5%. False alarms (lowest is best): listening freely, standard 1.3%, small 2.6%; score known, standard 0.2%, small 0.2%.">
</picture></p>

**Single notes and chords of two or three notes are nearly always found. Chords of four notes are the hard part**, above all for `small`.

**What got worse since the versions before.** With the score known, `standard` notices fewer of the wrong notes played: 93.1% instead of 95.9%. When listening freely, `small` gives more false alarms, 2.6% instead of 1.2%, and hears fewer of the wrong notes, 93.9% instead of 96.1%. What got better is in the [list of versions](CHANGELOG.md#models).

- *Score known*: the application says which notes should come. The model then finds more.
- *Two hands*: one note or a chord in the left hand, one note in the right.
- *Wrong notes noticed*: another key was struck, and the model heard it. *False alarms*: the right keys were struck, and the model also reported a note that nobody played.

<details>
<summary>The same figures as text, with the number of times each was played</summary>

| | Listening freely<br>`standard` | Listening freely<br>`small` | Score known<br>`standard` | Score known<br>`small` |
|---|--:|--:|--:|--:|
| One note | 99.5%<br>5,739 of 5,769 | 98.8%<br>1,890 of 1,913 | 99.8%<br>5,760 of 5,769 | 99.7%<br>1,908 of 1,913 |
| Chord of 2 notes | 99.4%<br>615 of 619 | 99.1%<br>211 of 213 | 100%<br>619 of 619 | 100%<br>213 of 213 |
| Chord of 3 notes | 97.2%<br>950 of 977 | 97.2%<br>313 of 322 | 99.0%<br>967 of 977 | 99.1%<br>319 of 322 |
| Chord of 4 notes | 64.5%<br>399 of 619 | 58.1%<br>122 of 210 | 85.3%<br>528 of 619 | 81.0%<br>170 of 210 |
| Two hands | 87.7%<br>1,042 of 1,188 | 77.2%<br>308 of 399 | 92.9%<br>1,104 of 1,188 | 86.5%<br>345 of 399 |
| All chords and two hands | 88.3%<br>3,006 of 3,403 | 83.4%<br>954 of 1,144 | 94.6%<br>3,218 of 3,403 | 91.5%<br>1,047 of 1,144 |
| Wrong notes, noticed | 98.1%<br>527 of 537 | 93.9%<br>168 of 179 | 93.1%<br>500 of 537 | 90.5%<br>162 of 179 |
| False alarms, lowest is best | 1.3%<br>116 of 9,172 | 2.6%<br>80 of 3,057 | 0.2%<br>14 of 9,172 | 0.2%<br>7 of 3,057 |

</details>

Measured on two pianos that the models never heard in training, through simulated rooms and microphones. `small` was measured on one scene in three; on those same scenes, `standard` finds 99.4% of single notes and 89.2% of chords and two hands.

## Compared with other detectors

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/comparison-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/comparison-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-dark.svg">
  <img src="docs/images/comparison-light.svg" width="1000" alt="F1 scores, on a scale from 0 to 100. Live, 0.25 seconds after each note: pianohear standard 90.4, pianohear small 88.1, ByteDance 86.3, Transkun 82.2, Basic Pitch 74.8. Whole recording: Transkun 93.7, pianohear standard 92.4, pianohear small 90.0, ByteDance 88.0, Basic Pitch 78.3.">
</picture></p>

The F1 score goes from 0 to 100. It drops with every note missed and with every note invented. The thin lines show the range that holds 95 times out of 100.

- **Live, `standard` is ahead of ByteDance, Transkun and Basic Pitch**: 4.2 points more than ByteDance [3.0; 5.4]. **`small` comes next**: ahead of Transkun and Basic Pitch, but its 1.8 points more than ByteDance [-0.1; 3.6] are just too close to call. The live test is small: 21 excerpts of 20 seconds, 3,884 notes. With concerts from MAESTRO added, `standard` leads by 2.4 points [1.1; 3.7], and `small` is level with ByteDance.
- **Through simulated rooms and microphones**, `standard` and `small` are both ahead of the three others.
- **On a whole recording, Transkun is better**: 93.7 against 92.4 for `standard`; `small` (90.0) is ahead of ByteDance (88.0). Transkun uses what follows each note, which pianohear never waits for. To transcribe finished recordings, choose Transkun.
- **The three others are not made for live use.** Every 50 ms, we gave them only the sound already past. Their live scores are therefore a minimum, not what they could reach once adapted.
- **Detectors designed for live use exist, and we have not measured them**: [Mobile-AMT](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0000036.pdf), [Onsets and Velocities](https://doi.org/10.48550/arXiv.2303.04485), the [autoregressive models of Kwon, Jeong and Nam](https://doi.org/10.48550/arXiv.2404.06818) and the [low-latency model of Hu and colleagues](https://doi.org/10.48550/arXiv.2509.07586).

### Notes alone and chords, live

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/comparison-chords-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/comparison-chords-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-chords-dark.svg">
  <img src="docs/images/comparison-chords-light.svg" width="1000" alt="Notes alone and whole chords found live, in % of those played. The best of each row is marked. As recorded. Notes alone: pianohear standard 75%, pianohear small 73%, ByteDance 77%, Transkun 69%, Basic Pitch 60%; best of the row: ByteDance. Chords of 2 notes: pianohear standard 84%, pianohear small 82%, ByteDance 84%, Transkun 64%, Basic Pitch 56%; best of the row: pianohear standard. Chords of 3 notes: pianohear standard 81%, pianohear small 72%, ByteDance 75%, Transkun 58%, Basic Pitch 39%; best of the row: pianohear standard. Chords of 4 or more: pianohear standard 75%, pianohear small 69%, ByteDance 60%, Transkun 49%, Basic Pitch 23%; best of the row: pianohear standard. Invented notes (per minute, lowest is best): pianohear standard 31, pianohear small 44, ByteDance 69, Transkun 64, Basic Pitch 82; best of the row: pianohear standard. Through simulated rooms and mics. Notes alone: pianohear standard 72%, pianohear small 69%, ByteDance 63%, Transkun 67%, Basic Pitch 46%; best of the row: pianohear standard. Chords of 2 notes: pianohear standard 82%, pianohear small 78%, ByteDance 67%, Transkun 62%, Basic Pitch 35%; best of the row: pianohear standard. Chords of 3 notes: pianohear standard 75%, pianohear small 67%, ByteDance 50%, Transkun 51%, Basic Pitch 24%; best of the row: pianohear standard. Chords of 4 or more: pianohear standard 67%, pianohear small 59%, ByteDance 32%, Transkun 44%, Basic Pitch 11%; best of the row: pianohear standard. Invented notes (per minute, lowest is best): pianohear standard 35, pianohear small 47, ByteDance 89, Transkun 65, Basic Pitch 53; best of the row: pianohear standard.">
</picture></p>

The same live test, at the same settings. Notes struck less than 50 ms apart make one chord, which counts only when all its notes are found.

- **As recorded, `standard` and ByteDance are close.** ByteDance finds a few more notes alone. `standard` finds more of the big chords, but this depends on the settings: when ByteDance is allowed more wrong notes, it finds as many, or more. At the settings of the picture, it already invents more than twice as many notes as `standard`.
- **Through simulated rooms and microphones, `standard` is first in every row**, at these settings.
- **`small`** finds fewer notes alone than ByteDance on good recordings, about as many chords of two and three notes, and more of the big chords, which depends on the settings here too. Through simulated microphones, it finds more than ByteDance in every row. Everywhere, it finds more than Basic Pitch.
- **Why less than the 99.5% above?** These are concert pieces, up to 14 strikes per second, and a note counts only within 50 ms of its label. One very fast study by Liszt holds 245 of the 1,049 notes alone, and no detector finds more than 53 of them. Without it, `standard` finds 93% and ByteDance 95%.

<details>
<summary>The same table as text, with the number of times each was played</summary>

| | pianohear<br>`standard` | pianohear<br>`small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| **As recorded** | | | | | |
| Notes alone (1,049) | 75% | 73% | **77%** | 69% | 60% |
| Chords of 2 notes (405) | **84%** | 82% ≈ | 84% ≈ | 64% | 56% |
| Chords of 3 notes (227) | **81%** | 72% | 75% ≈ | 58% | 39% |
| Chords of 4 or more (300) | **75%** | 69% | 60% | 49% | 23% |
| Invented notes, per minute, lowest is best | **31** | 44 | 69 | 64 | 82 |
| **Through simulated rooms and mics** | | | | | |
| Notes alone (1,049) | **72%** | 69% | 63% | 67% | 46% |
| Chords of 2 notes (405) | **82%** | 78% | 67% | 62% | 35% |
| Chords of 3 notes (227) | **75%** | 67% ≈ | 50% | 51% | 24% |
| Chords of 4 or more (300) | **67%** | 59% | 32% | 44% | 11% |
| Invented notes, per minute, lowest is best | **35** | 47 | 89 | 65 | 53 |

≈ too close to the best to call. Ranges and other settings: [How the comparison was made](docs/comparison.md#notes-alone-and-chords).

</details>

### Accuracy, size and speed

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/comparison-table-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/comparison-table-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-table-dark.svg">
  <img src="docs/images/comparison-table-light.svg" width="1000" alt="The best of each row is marked. Live (F1 score): pianohear standard 90.4, pianohear small 88.1, ByteDance 86.3, Transkun 82.2, Basic Pitch 74.8; best of the row: pianohear standard. Live (simulated rooms and mics): pianohear standard 88.6, pianohear small 86.0, ByteDance 76.7, Transkun 81.1, Basic Pitch 65.3; best of the row: pianohear standard. Whole recording (F1 score): pianohear standard 92.4, pianohear small 90.0, ByteDance 88.0, Transkun 93.7, Basic Pitch 78.3; best of the row: Transkun. Whole recording (simulated rooms and mics): pianohear standard 90.2, pianohear small 86.8, ByteDance 77.5, Transkun 92.8, Basic Pitch 65.3; best of the row: Transkun. Weights (in MB, smallest is best): pianohear standard 1.1, pianohear small 0.13, ByteDance 81, Transkun 54, Basic Pitch 0.07; best of the row: Basic Pitch. Computing time (seconds, for 1 s of sound): pianohear standard 0.10, pianohear small 0.04, ByteDance 0.8, Transkun 1.5, Basic Pitch 0.04; best of the row: Basic Pitch. Runs in a browser (as published): pianohear standard yes, pianohear small yes, ByteDance no, Transkun no, Basic Pitch yes; best of the row: pianohear standard and pianohear small and Basic Pitch.">
</picture></p>

<details>
<summary>The same table as text, with two more rows</summary>

| | pianohear<br>`standard` | pianohear<br>`small` | [ByteDance](https://github.com/bytedance/piano_transcription) | [Transkun](https://github.com/Yujia-Yan/Transkun) | [Basic Pitch](https://github.com/spotify/basic-pitch) |
|---|--:|--:|--:|--:|--:|
| Live | **90.4** | 88.1 | 86.3 | 82.2 | 74.8 |
| Live, simulated rooms and microphones | **88.6** | 86.0 | 76.7 | 81.1 | 65.3 |
| Whole recording | 92.4 | 90.0 | 88.0 | **93.7** | 78.3 |
| Whole, simulated rooms and microphones | 90.2 | 86.8 | 77.5 | **92.8** | 65.3 |
| Weights, in MB | 1.1 | 0.13 | 81 | 54 | **0.07** |
| Computing time in seconds, for 1 s of sound | 0.10 | 0.04 | 0.8 | 1.5 | **0.04** |
| Works on | the sound so far | the sound so far | 10 s at a time | 16 s at a time | 2 s at a time |
| Runs in | **browser, Node, Python** | **browser, Node, Python** | Python | Python | **browser, Node, Python** |
| Instruments | piano | piano | piano | piano | **any** |

</details>

We measured this ourselves, on one upright piano (the MAPS collection). The concert recordings of MAESTRO are left out: the three others learned from them, in whole or in part. The five thresholds were set in the same way, on other recordings; with the thresholds they ship with, which let fewer wrong notes through, `standard` scores 90.2 live, the same as the version before, and 92.2 on whole recordings, `small` 87.7 and 89.2. Weights are counted alone, 4 bytes for each number that was learned. Computing times are rounded: side by side, Basic Pitch is a little faster than `small`. [Method, list of excerpts and what makes the comparison imperfect](docs/comparison.md).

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

Every 20 ms, short-time spectra are read at the harmonics of each key. A small causal network treats the 88 keys with the same weights, compares neighbours, and keeps a memory for each key. Both models also see what the strings already ringing do not explain: from one frame to the next, a ringing string keeps its level and its phase turns steadily, and a key struck again breaks that. The network answers "was this key just struck?" three times, about 0.08, 0.14 and 0.24 s after the attack, surer each time. On real piano music (179 excerpts), the usual delay of `standard` is 0.09 s, in good recordings and through simulated microphones alike.

## Results

Measured with this library, on sounds the models never heard in training: an acoustic upright (BiVib) and a sampled grand sounding like a digital piano (one of the pianos of MAPS). Neither piano was used to set the thresholds. These sounds had already served to measure earlier versions, never to choose one. Notes, chords, scales, two hands, wrong notes, silence, knocks, voices and noises were passed through rooms and through microphones measured on real phones, with and without noise reduction and automatic gain. 2,653 scenes, 5.7 hours; for `small`, one scene in three (885).

| | `standard` | `small` |
|---|--:|--:|
| **Listening freely** | | |
| Strikes found | 97.0% (16,854 of 17,367) | 95.4% (5,542 of 5,810) |
| Reported notes that nobody played | 1.2% (211), 0.6 per minute | 2.5% (144), 1.3 per minute |
| Single notes found | 99.5% (5,739 of 5,769) | 98.8% (1,890 of 1,913) |
| Chords and two hands, every note found | 88.3% (3,006 of 3,403) | 83.4% (954 of 1,144) |
| **When the score is given to `expect`** | | |
| Single notes found | 99.8% (5,760 of 5,769) | 99.7% (1,908 of 1,913) |
| Chords and two hands, every note found | 94.6% (3,218 of 3,403) | 91.5% (1,047 of 1,144) |
| Wrong notes played that are noticed | 93.1% (500 of 537) | 90.5% (162 of 179) |
| Right steps with a wrong note reported | 0.2% (14 of 9,172) | 0.2% (7 of 3,057) |

A strike counts as found when the right key is reported within 0.08 s of the attack.

### Real music

Music played by pianists, listening freely: 179 excerpts of 20 seconds from 60 recordings, on concert grands (MAESTRO) and on an upright (MAPS). 33,982 strikes. Between brackets, the range that holds 95 times out of 100.

| `standard` | Strikes found | Reported but not played |
|---|--:|--:|
| Original sound | 89.2% [86.9; 91.1] | 2.7%, 14 per minute |
| Through simulated rooms and microphones | 82.2% [79.4; 84.9] | 3.3%, 16 per minute |

Version 2.0.0 found 88.3% and 79.5% of them. `small` finds 82.6% [79.8; 85.4] and 69.8% [66.4; 73.2] of them, with 14 and 13 notes per minute that nobody played; its version 1.0.0 found 75.8% and 62.2%. Soft notes are the hardest: 69% of those played with a force from 10 to 39, out of 127. About 3% of the labels of MAPS are a little early or late, and such a note counts as missed and as not played.

### Final test

On recordings kept apart from the very beginning, `standard` only.

<!-- exam:table -->
| Final test, score known | `standard 2.1.0` | `standard 2.0.0` |
|---|--:|--:|
| **Main set** |  |  |
| Single notes found | 99.0% (10,299 of 10,398) | 98.9% (10,288 of 10,398) |
| Chords and two hands, every note found | 96.3% (5,772 of 5,994) | 94.4% (5,656 of 5,994) |
| Wrong notes played that are noticed | 87.7% (1,087 of 1,240) | 91.5% (1,134 of 1,240) |
| Right steps with a wrong note reported | 0.08% (13 of 16,392) | 0.26% (42 of 16,392) |
| Steps with a mistake taken as right | 0.63% (5 of 790) | 0.63% (5 of 790) |
| Median delay | 0.12 s | 0.12 s |
| **Devices (phones, tablets, poor microphones, out-of-tune pianos)** |  |  |
| Single notes found | 99.1% (of 14,846), worst family 98.2% | 99.0% (of 14,846), worst family 98.3% |
| Chords and two hands, every note found | 94.2% (of 9,241), worst family 88.9% (poor microphone) | 91.9% (of 9,241), worst family 81.3% (poor microphone) |
| Wrong notes played that are noticed | 85.1% (1,353 of 1,589) | 88.5% (1,406 of 1,589) |
| Right steps with a wrong note reported | 0.07% (18 of 24,087) | 0.30% (73 of 24,087) |
| Steps with a mistake taken as right | 0.93% (10 of 1,074) | 0.28% (3 of 1,074) |
| **Real videos of a digital piano** |  |  |
| Notes found | 590 of 590 | 588 of 590 |
| Chords found | 635 of 636 | 633 of 636 |

**Better than 2.0.0**: complete chords, and wrong notes reported when the player was right. **Worse**: the model notices fewer of the wrong notes played, 87.7% instead of 91.5% and 85.1% instead of 88.5% on devices, where it also takes a step with a mistake as right more often, 0.93% of them instead of 0.28%.

These recordings were kept apart from the start: no model learned from them, and no setting was chosen on them. But the results of 2.0.0 showed what to work on for the next version, so this test is no longer as blind as the first time. The figures come through the decision logic of the application that first used the model. It computes the same as this library and gives the same counts on 424 other scenes; the half second of silence that this library adds before each sound only moves some notes by 0.02 s, and changes one note in two of these scenes. `small` did not take this test.
<!-- /exam -->

### Where it is weaker

Complete chords and two hands, `standard`. These two tables cover the 2,062 chords of the scenes made to compare pianos and microphones; in the other scenes, 87.5% of the 1,341 chords are complete when listening freely, 93.3% with the score.

| Piano | Listening freely | Score known |
|---|--:|--:|
| Digital | 91.5% (1,011 of 1,105) | 97.5% (1,077 of 1,105) |
| Upright | 87.5% (512 of 585) | 93.7% (548 of 585) |
| Out of tune | 83.1% (309 of 372) | 91.9% (342 of 372) |

| Microphone | Listening freely | Score known |
|---|--:|--:|
| 44.1 kHz | 89.5% (317 of 354) | 95.5% (338 of 354) |
| Android phones | 89.1% (304 of 341) | 94.7% (323 of 341) |
| Automatic gain | 89.1% (319 of 358) | 94.7% (339 of 358) |
| Tablet | 89.0% (283 of 318) | 95.6% (304 of 318) |
| Poor microphone | 88.4% (296 of 335) | 96.7% (324 of 335) |
| Noise reduction | 87.9% (313 of 356) | 95.2% (339 of 356) |

- **Four-note chords** are the hardest: every note is found in 64% of them when listening freely (399 of 619) and in 85% with the score (528 of 619). The missing note is most often the top of an octave, hidden by the harmonics of the note below.
- **Wrong notes, when the score is known**, are noticed less often than with version 2.0.0: 87.7% instead of 91.5% in the final test, 93.1% instead of 95.9% in the scenes above, 2.8 points less [1.2; 4.5]. In return, a wrong note is reported less often when the player was right: 0.08% of the steps instead of 0.26%. When listening freely, 98.1% of the wrong notes are heard.
- **Poor microphones** are where chords suffer most in the final test, on other pianos than those of the tables above: 88.9% are complete with the score, instead of 81.3% with version 2.0.0.
- **Bells and other ringing objects** can be heard as notes: 31 false notes in 72 scenes of continuous noise, against 159 with version 2.0.0. A finger tapping the tablet gave 3 false notes in 69 scenes.
- **Recordings that begin while strings are ringing** (205 concert excerpts cut in the middle of pieces, `standard`): 96.4% of strikes found (5,744 of 5,957). 498 other notes were reported.

## Limits

- Never tried on a real tablet or phone. Tablets, poor microphones and automatic gain are imitations written by hand; phone microphones are measured, but of a few models only.
- Only two pianos in the table above. Another piano can do better or worse than these averages.
- Pianos more than about 40 cents away from A = 440 Hz are taken for the neighbouring key unless the application corrects the tuning (see [docs/advanced.md](docs/advanced.md)).
- No duration, no loudness, no pedal.

## Training data

The sources are published under CC0, CC BY or Apache 2.0, or are in the public domain. They are listed with their authors in [CREDITS.md](CREDITS.md), which must stay with the models. Both models learned from the same sources, starting from nothing:

- Real pianos, about 12 hours of playing:
  - with the notes recorded at the same time: Vienna 4x22, the exercises of Piano Pedalling Techniques, RUBATO (3.6 hours);
  - concert pieces shared by pianists, mostly by Bach and Chopin (8.7 hours). Their notes come from the score, laid along the sound with the help of `standard` 2.0.0.
- Sampled pianos and keyboards: VCSL, Osiris, Salamander, Headroom, NSynth and Meta Piano. They play generated scores, and 1,030 scores from PDMX, marked there as public domain or CC0 by those who shared them.
- Voices from LibriSpeech and Multilingual LibriSpeech, noises from FSDKaggle2018, bells, clocks and ringtones made by our own programs, rooms from OpenSLR 28, phone microphones from POLIPHONE.

`small` also learned from the answers of `standard` 2.1.0.

**What is no longer there.** Versions before `standard` 2.1.0 and `small` 2.0.0 had learned from KRAISLER, whose notice excludes commercial use, and from one Freesound sound whose page now shows a non-commercial license. The present models learned from neither. One trace remains: `standard` 2.0.0 helped to place the notes of the concert pieces in time. See [Earlier versions](CREDITS.md#earlier-versions).

Other recordings, some under non-commercial licenses, served to measure and to choose, never to train:

- the thresholds were set on music from MAESTRO validation and SMD, on two other pianos (Piano FB and YDP), on the scenes that served to check the versions, and with noises from ESC-50;
- the versions were checked and compared during training on MAESTRO validation, SMD and other sampled pianos, one of them from MAPS;
- the results above use BiVib, another piano of MAPS and ESC-50 noises for the scenes, and MAESTRO and MAPS for real music.

## License

MIT. The sources of the models have their own licenses: see [Training data](#training-data). Each version and its figures: [CHANGELOG.md](CHANGELOG.md).

Made with the help of AI tools.
