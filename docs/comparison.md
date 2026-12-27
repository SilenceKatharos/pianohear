# How the comparison was made

The figures of the [README](../README.md#compared-with-other-detectors), with their ranges and the gaps on the same recordings, are in [comparison.json](comparison.json). They were measured in December 2026 with `standard` 2.1.0 and `small` 2.0.0, in exactly the same way as with the versions before; the answers of the three others are the same as then. We made the test and two of the five models: read it with that in mind.

## Detectors

Published weights, nothing trained again.

| | Version | File | Learned numbers | Source of what the table says |
|---|---|---|--:|---|
| [ByteDance](https://github.com/bytedance/piano_transcription) (Kong et al.) | checkpoint `CRNN_note_F1=0.9677_pedal_F1=0.9186.pth`, SHA-256 `c3fa9730…` | 171,966,578 bytes, pedal included | 20,230,756 for the notes (13,870,375 more for the pedal) | [piano_transcription_inference](https://github.com/qiuqiangkong/piano_transcription_inference): segments of 10 s, PyTorch |
| [Transkun](https://github.com/Yujia-Yan/Transkun) (Yan and Duan) | 2.0.1 on PyPI, `2.0.pt`, SHA-256 `50a80010…` | 56,408,978 bytes | 13,613,711 | its `2.0.conf`: segments of 16 s; PyTorch |
| [Basic Pitch](https://github.com/spotify/basic-pitch) (Spotify) | 0.4.0 on PyPI, `nmp.onnx`, SHA-256 `2c3c1d14…` | 230,444 bytes | 16,782 ([paper](https://doi.org/10.48550/arXiv.2203.09893)) | windows of 2 s; [basic-pitch-ts](https://github.com/spotify/basic-pitch-ts) for the browser and Node |
| pianohear `standard` | 2.1.0 | `weights.bin` 1,085,968 bytes; `model.onnx` 1,254,817 | 271,492 | this repository |
| pianohear `small` | 2.0.0 | `weights.bin` 125,968 bytes; `model.onnx` 294,210 | 31,492 | this repository |

**How sizes are counted.** The files do not contain the same things: some hold only what was learned, others also the program of the network or fixed filters. The README therefore counts only the learned numbers, at 4 bytes each, for every model: 1.09 MB, 0.13 MB, 81 MB (notes only), 54 MB and 0.07 MB. Complete files give the same order: in ONNX format, Basic Pitch takes 230,444 bytes and `small` 294,210.

## Sounds

- 92 excerpts of 20 seconds from 31 recordings of [MAPS](https://adasp.telecom-paris.fr/resources/2010-07-08-maps-database/), a Yamaha Disklavier upright recorded in two ways (`ENSTDkAm`, `ENSTDkCl`): 17,396 notes. The live test uses 21 of them, one per recording, 3,884 notes. They are listed in [comparison-excerpts.txt](comparison-excerpts.txt). MAPS is under a non-commercial license, so its sounds are not here.
- Each excerpt exists twice: as recorded, and through a simulated room, distance and microphone, with noise.
- We found no trace of MAPS in the training data of the other detectors, but cannot exclude it. pianohear never trained on it.
- We also measured 29 recordings of the MAESTRO test set, which the README leaves out because the other three learned from the training part of MAESTRO, in whole or in part. With them (31 excerpts and 5,977 notes live, 179 excerpts for whole recordings):

| F1, with MAESTRO | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Live | 91.7 | 89.4 | 89.4 | 85.0 | 75.6 |
| Live, simulated microphones | 89.4 | 86.4 | 79.3 | 83.3 | 62.5 |
| Whole recording | 93.4 | 90.8 | 92.1 | 96.0 | 77.6 |
| Whole, simulated microphones | 90.2 | 86.3 | 81.3 | 94.9 | 61.2 |

The live lead of `standard` over ByteDance is then 2.4 points [1.1; 3.7] instead of 4.2 [3.0; 5.4].

## Is `small` ahead or behind?

Points of F1 between `small` and each of the others, on the same recordings. When the range contains 0, the test does not tell them apart.

| `small` minus | pianohear `standard` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|
| Live | -2.3 [-3.5; -1.5] | +1.8 [-0.1; +3.6] | +5.9 [+3.9; +7.8] | +13.3 [+11.5; +15.2] |
| Live, simulated microphones | -2.6 [-3.7; -1.4] | +9.3 [+6.6; +12.1] | +4.9 [+2.5; +7.3] | +20.6 [+17.5; +24.1] |
| Live, with MAESTRO | -2.4 [-3.2; -1.6] | +0.0 [-1.6; +1.6] | +4.4 [+2.6; +6.2] | +13.8 [+11.8; +15.8] |
| Live, with MAESTRO, simulated microphones | -3.0 [-4.1; -1.9] | +7.1 [+4.9; +9.6] | +3.0 [+0.8; +5.4] | +23.9 [+20.6; +27.0] |
| Whole recording | -2.4 [-3.2; -1.7] | +2.0 [+0.6; +3.3] | -3.7 [-4.9; -2.5] | +11.7 [+10.0; +13.5] |
| Whole, simulated microphones | -3.4 [-4.3; -2.6] | +9.3 [+8.0; +10.5] | -6.0 [-8.0; -4.4] | +21.5 [+19.4; +23.6] |

## Scoring

- A note is found when the right key is reported within 50 ms of the attack. Each note counts once. How long notes last is ignored.
- Ranges come from drawing the recordings again 2,000 times. All these recordings come from a single piano, so another piano can differ by more than the ranges say.
- About 3% of the labels of MAPS are 50 to 150 ms away from the sound. At ± 100 ms, whole recordings give Transkun 96.3, `standard` 95.4, `small` 93.0, ByteDance 90.5, Basic Pitch 80.9.

## Live

- Every 50 ms, each of the others receives the sound up to that moment, and only its notes struck at least 0.25 s earlier are kept: 4.3 s of past for Transkun, 3 s for ByteDance, 2 s for Basic Pitch. pianohear reads the sound once, as it always does; its answer comes 0.14 s after the attack in the middle case for `standard`, 0.09 s for `small`, whose best setting answers sooner.
- Answers after other times:

| F1, live | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| 0.15 s | 90.2 | 88.0 | 85.5 | 81.4 | 75.3 |
| 0.25 s | 90.4 | 88.1 | 86.3 | 82.2 | 74.8 |
| 0.4 s | 90.4 | 88.1 | 86.2 | 82.0 | 75.1 |

- On these same 21 excerpts, given whole: Transkun 92.0, `standard` 90.4, `small` 88.1, ByteDance 86.9, Basic Pitch 76.6.

## Notes alone and chords

The live test again: same 21 excerpts, same answers after 0.25 s, same thresholds. Attacks that follow each other by less than 50 ms make one chord; half of the chords have all their notes within 3 ms. A note is alone when no other attack is that close. A chord is found when all its notes are, each within 50 ms. A note reported in addition does not cancel a chord: it is counted with the invented notes.

In % of those played, with the range that holds 95 times out of 100. Second line: the gap to the best of the row on the same recordings. When its range contains 0, the test does not tell them apart.

**As recorded**

| | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Notes alone (1,049) | 75.4 [52.3; 95.3]<br>-2.0 [-3.7; -0.7] | 72.8 [49.8; 94.5]<br>-4.6 [-9.3; -1.3] | **77.4** [54.1; 96.7] | 68.7 [48.8; 89.3]<br>-8.7 [-18.5; -1.9] | 60.2 [39.7; 82.6]<br>-17.2 [-27.5; -10.2] |
| Chords of 2 notes (405) | **84.4** [72.5; 94.4] | 81.7 [69.9; 91.6]<br>-2.7 [-6.7; 0.0] | 84.0 [72.6; 93.7]<br>-0.5 [-1.9; +1.0] | 64.0 [53.8; 73.3]<br>-20.5 [-26.1; -15.3] | 56.0 [45.9; 65.3]<br>-28.4 [-37.3; -21.0] |
| Chords of 3 notes (227) | **81.5** [66.2; 92.3] | 72.2 [56.7; 86.0]<br>-9.3 [-21.4; -1.6] | 75.3 [63.5; 86.7]<br>-6.2 [-17.7; +4.6] | 57.7 [44.8; 68.7]<br>-23.8 [-31.7; -16.7] | 39.2 [26.6; 52.3]<br>-42.3 [-55.6; -30.2] |
| Chords of 4 or more (300) | **75.3** [58.4; 88.9] | 69.3 [54.2; 82.1]<br>-6.0 [-10.3; -1.2] | 60.0 [49.1; 70.4]<br>-15.3 [-25.1; -5.2] | 49.0 [37.5; 60.3]<br>-26.3 [-42.3; -12.8] | 23.3 [15.9; 32.2]<br>-52.0 [-65.0; -38.2] |
| Invented notes per minute | **30.7** [19.0; 44.4] | 44.1 [29.3; 61.7]<br>+13.4 [+7.6; +19.9] | 68.7 [52.7; 91.0]<br>+38.0 [+25.6; +52.6] | 64.0 [47.9; 82.0]<br>+33.3 [+22.0; +45.3] | 82.4 [66.1; 99.7]<br>+51.7 [+38.1; +67.6] |

**Through simulated rooms and microphones**

| | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Notes alone (1,049) | **72.2** [48.9; 94.6] | 69.5 [46.7; 93.5]<br>-2.7 [-5.9; -0.4] | 63.0 [41.3; 86.6]<br>-9.2 [-17.0; -3.1] | 66.6 [46.3; 88.0]<br>-5.5 [-10.8; -1.3] | 45.9 [29.8; 65.1]<br>-26.2 [-35.7; -17.9] |
| Chords of 2 notes (405) | **82.2** [70.6; 92.2] | 77.5 [65.6; 88.0]<br>-4.7 [-9.4; -0.8] | 66.7 [55.6; 76.9]<br>-15.6 [-25.6; -5.9] | 61.7 [52.5; 70.4]<br>-20.5 [-26.7; -14.3] | 35.1 [22.6; 49.1]<br>-47.2 [-61.3; -34.2] |
| Chords of 3 notes (227) | **75.3** [61.6; 86.9] | 67.4 [52.1; 81.1]<br>-7.9 [-17.6; 0.0] | 50.2 [31.0; 67.5]<br>-25.1 [-35.8; -15.6] | 51.1 [37.3; 63.3]<br>-24.2 [-34.1; -14.7] | 23.8 [11.0; 36.3]<br>-51.5 [-60.0; -43.3] |
| Chords of 4 or more (300) | **66.7** [51.8; 77.8] | 58.7 [46.5; 69.7]<br>-8.0 [-14.5; -1.8] | 32.3 [19.5; 46.6]<br>-34.3 [-48.8; -21.2] | 44.0 [31.3; 54.5]<br>-22.7 [-34.5; -12.3] | 10.7 [4.5; 17.8]<br>-56.0 [-68.1; -42.5] |
| Invented notes per minute | **35.1** [22.6; 49.3] | 47.0 [32.4; 62.9]<br>+11.9 [+4.9; +19.4] | 88.6 [68.9; 111.9]<br>+53.4 [+33.3; +75.3] | 64.7 [51.4; 77.0]<br>+29.6 [+17.0; +41.9] | 53.1 [42.0; 65.1]<br>+18.0 [+2.4; +34.4] |

- **The settings matter as much as the detectors.** The thresholds give the best F1 on other recordings, not the same number of invented notes. Notes alone found (%) / chords of 4 or more found (%) / notes invented per minute:

| | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| As above, 0.25 s | 75 / 75 / 31 | 73 / 69 / 44 | 77 / 60 / 69 | 69 / 49 / 64 | 60 / 23 / 82 |
| Answers after 0.15 s | 75 / 68 / 25 | 72 / 61 / 35 | 78 / 69 / 90 | 68 / 38 / 59 | 61 / 22 / 76 |
| Answers after 0.4 s | 75 / 75 / 31 | 73 / 69 / 44 | 78 / 71 / 84 | 68 / 45 / 57 | 60 / 23 / 80 |
| Settings of the authors | 75 / 70 / 25 | 71 / 51 / 22 | 79 / 76 / 143 | 66 / 38 / 43 | 62 / 30 / 132 |
| Settings of the authors, simulated microphones | 70 / 53 / 22 | 64 / 30 / 18 | 70 / 55 / 222 | 63 / 32 / 42 | 52 / 13 / 86 |

  The lead of `standard` over ByteDance on big chords, as recorded, holds only with the threshold chosen for 0.25 s. At 0.15 s and 0.4 s, the threshold of ByteDance lets more notes through, and the two are level. With the settings of their authors, ByteDance finds more of these chords and invents more than five times as many notes as `standard`. Through simulated microphones, it then invents ten times as many, and its advantage on these chords could be chance. The lead of `small` on big chords depends on the settings in the same way: at 0.15 s and with the settings of their authors, ByteDance finds more of them.
- **The ranges are wide** because a few recordings hold most of the notes. `liz_et6`, a study by Liszt with 14 strikes per second, holds 245 of the 1,049 notes alone. `standard` finds 44 of them, `small` 39, ByteDance 47, Transkun 53, Basic Pitch 29; given the whole recording, Transkun still finds only 56. Without it, notes alone are found at 92.9, 90.2, 95.1, 83.1 and 75.0%.
- At ± 100 ms, `standard` and ByteDance find as many notes alone (80.4 and 80.5%). Grouping within 30 ms, or from the first note of the chord, changes no figure by more than 1.5 points.

## Thresholds

Each detector has a setting that trades missed notes against invented ones. We chose the one with the best F1 on other recordings (MAESTRO validation and SMD), then used it unchanged.

| F1 | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Settings of the authors, live | 90.2 | 87.7 | 82.4 | 81.4 | 73.2 |
| Settings of the authors, live, simulated microphones | 87.6 | 82.2 | 73.6 | 79.7 | 67.3 |
| Settings of the authors, whole recording | 92.2 | 89.2 | 86.1 | 93.8 | 71.3 |
| Settings of the authors, whole, simulated microphones | 89.3 | 83.2 | 75.2 | 92.8 | 62.3 |

The settings that pianohear ships with prefer to miss a note rather than invent one. Live, `small` then invents 22 notes per minute instead of 44, and finds 81% of the notes instead of 85%. It loses more by it through simulated microphones, 82.2 instead of 86.0.

## What makes it imperfect

- None of the three others was designed for live use. Detectors that were exist, and we have not measured them: [Mobile-AMT](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0000036.pdf), [Onsets and Velocities](https://doi.org/10.48550/arXiv.2303.04485), the [autoregressive models of Kwon, Jeong and Nam](https://doi.org/10.48550/arXiv.2404.06818) and the [low-latency model of Hu and colleagues](https://doi.org/10.48550/arXiv.2509.07586).
- The live test cuts the sound in a way the other detectors never met in training. A version trained for it could do better.
- The setting of Transkun was chosen on fewer excerpts than the others: 60 for whole recordings, 6 for the live test.
- The training data of pianohear contain six works that other pianists play in the recordings on which the settings were chosen, which may favour pianohear a little. None is in the test itself.
- The recordings of this test had already been used to measure earlier versions of pianohear. No setting was chosen on them.
- ByteDance receives sounds brought to the same peak level, without which the faint ones would harm it. Transkun does this by itself, pianohear needs the level as recorded. The effect on Basic Pitch was not measured.
- Basic Pitch transcribes every instrument; the piano is only one of its uses.
- Computing times: one core of an i7-12800HX in use by other programs, within about 20%. That of `standard` is the network and its spectra in the JavaScript library; the others run in Python. That of `small` was measured from the sound file to the notes: version 1.0.0 took the time of `standard` multiplied by 0.37, the middle ratio of five runs side by side, and version 2.0.0 takes 11% more than 1.0.0, the middle ratio of seven new runs. In these seven runs, Basic Pitch was always the fastest: 0.022 s in the middle case, against 0.033 s for `small` and 0.100 s for `standard`.
- No real phone or tablet, no pupil: these are pieces played for concerts, faster and denser than most exercises.
