# How the comparison was made

The figures of the [README](../README.md#compared-with-other-detectors), with their ranges and the gaps on the same recordings, are in [comparison.json](comparison.json). They were measured in December 2026 with `standard` 2.0.0 and `small` 1.0.0, in exactly the same way. We made the test and two of the five models: read it with that in mind.

## Detectors

Published weights, nothing trained again.

| | Version | File | Learned numbers | Source of what the table says |
|---|---|---|--:|---|
| [ByteDance](https://github.com/bytedance/piano_transcription) (Kong et al.) | checkpoint `CRNN_note_F1=0.9677_pedal_F1=0.9186.pth`, SHA-256 `c3fa9730…` | 171,966,578 bytes, pedal included | 20,230,756 for the notes (13,870,375 more for the pedal) | [piano_transcription_inference](https://github.com/qiuqiangkong/piano_transcription_inference): segments of 10 s, PyTorch |
| [Transkun](https://github.com/Yujia-Yan/Transkun) (Yan and Duan) | 2.0.1 on PyPI, `2.0.pt`, SHA-256 `50a80010…` | 56,408,978 bytes | 13,613,711 | its `2.0.conf`: segments of 16 s; PyTorch |
| [Basic Pitch](https://github.com/spotify/basic-pitch) (Spotify) | 0.4.0 on PyPI, `nmp.onnx`, SHA-256 `2c3c1d14…` | 230,444 bytes | 16,782 ([paper](https://doi.org/10.48550/arXiv.2203.09893)) | windows of 2 s; [basic-pitch-ts](https://github.com/spotify/basic-pitch-ts) for the browser and Node |
| pianohear `standard` | 2.0.0 | `weights.bin` 1,085,968 bytes; `model.onnx` 1,254,817 | 271,492 | this repository |
| pianohear `small` | 1.0.0 | `weights.bin` 119,056 bytes; `model.onnx` 237,676 | 29,764 | this repository |

**How sizes are counted.** The files do not contain the same things: some hold only what was learned, others also the program of the network or fixed filters. The README therefore counts only the learned numbers, at 4 bytes each, for every model: 1.09 MB, 0.12 MB, 81 MB (notes only), 54 MB and 0.07 MB. Complete files give the same order: in ONNX format, Basic Pitch takes 230,444 bytes and `small` 237,676.

## Sounds

- 92 excerpts of 20 seconds from 31 recordings of [MAPS](https://adasp.telecom-paris.fr/resources/2010-07-08-maps-database/), a Yamaha Disklavier upright recorded in two ways (`ENSTDkAm`, `ENSTDkCl`): 17,396 notes. The live test uses 21 of them, one per recording, 3,884 notes. They are listed in [comparison-excerpts.txt](comparison-excerpts.txt). MAPS is under a non-commercial license, so its sounds are not here.
- Each excerpt exists twice: as recorded, and through a simulated room, distance and microphone, with noise.
- We found no trace of MAPS in the training data of the other detectors, but cannot exclude it. pianohear never trained on it.
- We also measured 29 recordings of the MAESTRO test set, which the README leaves out because the other three learned from the training part of MAESTRO, in whole or in part. With them (31 excerpts and 5,977 notes live, 179 excerpts for whole recordings):

| F1, with MAESTRO | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Live | 91.0 | 87.4 | 89.4 | 85.0 | 75.6 |
| Live, simulated microphones | 88.0 | 81.3 | 79.3 | 83.3 | 62.5 |
| Whole recording | 92.8 | 88.2 | 92.1 | 96.0 | 77.6 |
| Whole, simulated microphones | 88.8 | 81.2 | 81.3 | 94.9 | 61.2 |

The live lead of `standard` over ByteDance is then 1.7 points [0.5; 3.0] instead of 3.3 [2.0; 4.6].

## Is `small` ahead or behind?

Points of F1 between `small` and each of the others, on the same recordings. When the range contains 0, the test does not tell them apart.

| `small` minus | pianohear `standard` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|
| Live | -3.0 [-4.3; -1.8] | +0.3 [-1.5; +2.2] | +4.4 [+2.1; +6.5] | +11.8 [+9.9; +13.8] |
| Live, simulated microphones | -5.0 [-6.4; -3.5] | +5.6 [+3.1; +8.4] | +1.2 [-1.4; +3.7] | +17.0 [+13.9; +20.4] |
| Live, with MAESTRO | -3.6 [-4.8; -2.5] | -2.0 [-3.9; +0.1] | +2.4 [+0.0; +4.7] | +11.8 [+10.1; +13.6] |
| Live, with MAESTRO, simulated microphones | -6.7 [-8.6; -4.8] | +2.0 [-1.6; +5.5] | -2.0 [-5.5; +1.6] | +18.8 [+16.2; +21.5] |
| Whole recording | -3.9 [-5.0; -2.9] | -0.1 [-1.6; +1.3] | -5.8 [-7.3; -4.3] | +9.5 [+8.2; +11.0] |
| Whole, simulated microphones | -6.2 [-7.5; -4.9] | +5.2 [+3.9; +6.7] | -10.1 [-12.3; -8.0] | +17.4 [+15.8; +19.0] |

## Scoring

- A note is found when the right key is reported within 50 ms of the attack. Each note counts once. How long notes last is ignored.
- Ranges come from drawing the recordings again 2,000 times. All these recordings come from a single piano, so another piano can differ by more than the ranges say.
- About 3% of the labels of MAPS are 50 to 150 ms away from the sound. At ± 100 ms, whole recordings give Transkun 96.3, `standard` 94.9, `small` 91.0, ByteDance 90.5, Basic Pitch 80.9.

## Live

- Every 50 ms, each of the others receives the sound up to that moment, and only its notes struck at least 0.25 s earlier are kept: 4.3 s of past for Transkun, 3 s for ByteDance, 2 s for Basic Pitch. pianohear reads the sound once, as it always does; its answer comes 0.14 s after the attack in the middle case for `standard`, 0.08 s for `small`, whose best setting answers sooner.
- Answers after other times:

| F1, live | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| 0.15 s | 89.5 | 86.4 | 85.5 | 81.4 | 75.3 |
| 0.25 s | 89.5 | 86.6 | 86.3 | 82.2 | 74.8 |
| 0.4 s | 89.5 | 86.6 | 86.2 | 82.0 | 75.1 |

- On these same 21 excerpts, given whole: Transkun 92.0, `standard` 89.5, ByteDance 86.9, `small` 86.6, Basic Pitch 76.6.

## Notes alone and chords

The live test again: same 21 excerpts, same answers after 0.25 s, same thresholds. Attacks that follow each other by less than 50 ms make one chord; half of the chords have all their notes within 3 ms. A note is alone when no other attack is that close. A chord is found when all its notes are, each within 50 ms. A note reported in addition does not cancel a chord: it is counted with the invented notes.

In % of those played, with the range that holds 95 times out of 100. Second line: the gap to the best of the row on the same recordings. When its range contains 0, the test does not tell them apart.

**As recorded**

| | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Notes alone (1,049) | 75.1 [51.7; 95.2]<br>-2.3 [-3.3; -1.1] | 70.1 [46.8; 93.2]<br>-7.3 [-13.7; -2.9] | **77.4** [54.1; 96.7] | 68.7 [48.8; 89.3]<br>-8.7 [-18.5; -1.9] | 60.2 [39.7; 82.6]<br>-17.2 [-27.5; -10.2] |
| Chords of 2 notes (405) | 81.7 [70.2; 92.1]<br>-2.2 [-5.4; 0.0] | 77.3 [65.3; 87.6]<br>-6.7 [-12.2; -2.2] | **84.0** [72.6; 93.7] | 64.0 [53.8; 73.3]<br>-20.0 [-26.1; -14.4] | 56.0 [45.9; 65.3]<br>-27.9 [-37.1; -20.3] |
| Chords of 3 notes (227) | **79.3** [62.8; 90.9] | 69.6 [59.0; 80.0]<br>-9.7 [-19.7; +0.8] | 75.3 [63.5; 86.7]<br>-4.0 [-16.1; +8.2] | 57.7 [44.8; 68.7]<br>-21.6 [-30.6; -13.5] | 39.2 [26.6; 52.3]<br>-40.1 [-54.0; -27.0] |
| Chords of 4 or more (300) | **71.3** [54.9; 84.5] | 56.3 [42.8; 69.3]<br>-15.0 [-20.3; -8.9] | 60.0 [49.1; 70.4]<br>-11.3 [-19.9; -2.7] | 49.0 [37.5; 60.3]<br>-22.3 [-38.0; -9.5] | 23.3 [15.9; 32.2]<br>-48.0 [-60.3; -35.6] |
| Invented notes per minute | **36.0** [22.4; 52.9] | 43.0 [29.7; 58.1]<br>+7.0 [+1.0; +13.0] | 68.7 [52.7; 91.0]<br>+32.7 [+21.0; +45.1] | 64.0 [47.9; 82.0]<br>+28.0 [+17.4; +39.3] | 82.4 [66.1; 99.7]<br>+46.4 [+31.3; +63.3] |

**Through simulated rooms and microphones**

| | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Notes alone (1,049) | **71.5** [48.2; 94.0] | 64.9 [41.9; 89.8]<br>-6.6 [-11.7; -3.0] | 63.0 [41.3; 86.6]<br>-8.5 [-16.5; -2.6] | 66.6 [46.3; 88.0]<br>-4.9 [-10.8; -0.2] | 45.9 [29.8; 65.1]<br>-25.5 [-35.7; -16.8] |
| Chords of 2 notes (405) | **77.8** [65.8; 87.9] | 68.4 [57.2; 79.6]<br>-9.4 [-15.1; -3.8] | 66.7 [55.6; 76.9]<br>-11.1 [-20.3; -2.2] | 61.7 [52.5; 70.4]<br>-16.0 [-21.8; -10.7] | 35.1 [22.6; 49.1]<br>-42.7 [-56.1; -30.8] |
| Chords of 3 notes (227) | **73.1** [60.7; 83.3] | 56.4 [43.6; 67.0]<br>-16.7 [-27.5; -7.3] | 50.2 [31.0; 67.5]<br>-22.9 [-34.7; -12.6] | 51.1 [37.3; 63.3]<br>-22.0 [-31.5; -11.6] | 23.8 [11.0; 36.3]<br>-49.3 [-57.5; -41.9] |
| Chords of 4 or more (300) | **58.3** [43.5; 72.6] | 41.7 [31.9; 51.8]<br>-16.7 [-25.6; -7.8] | 32.3 [19.5; 46.6]<br>-26.0 [-41.9; -12.8] | 44.0 [31.3; 54.5]<br>-14.3 [-28.9; -2.8] | 10.7 [4.5; 17.8]<br>-47.7 [-61.7; -34.8] |
| Invented notes per minute | **38.0** [25.3; 52.7] | 48.0 [39.0; 57.4]<br>+10.0 [-0.9; +20.4] | 88.6 [68.9; 111.9]<br>+50.6 [+26.3; +76.9] | 64.7 [51.4; 77.0]<br>+26.7 [+14.3; +39.7] | 53.1 [42.0; 65.1]<br>+15.1 [-0.3; +30.3] |

- **The settings matter as much as the detectors.** The thresholds give the best F1 on other recordings, not the same number of invented notes. Notes alone found (%) / chords of 4 or more found (%) / notes invented per minute:

| | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| As above, 0.25 s | 75 / 71 / 36 | 70 / 56 / 43 | 77 / 60 / 69 | 69 / 49 / 64 | 60 / 23 / 82 |
| Answers after 0.15 s | 75 / 67 / 32 | 70 / 53 / 39 | 78 / 69 / 90 | 68 / 38 / 59 | 61 / 22 / 76 |
| Answers after 0.4 s | 75 / 71 / 36 | 70 / 56 / 43 | 78 / 71 / 84 | 68 / 45 / 57 | 60 / 23 / 80 |
| Settings of the authors | 76 / 68 / 25 | 68 / 32 / 21 | 79 / 76 / 143 | 66 / 38 / 43 | 62 / 30 / 132 |
| Settings of the authors, simulated microphones | 70 / 48 / 24 | 59 / 20 / 18 | 70 / 55 / 222 | 63 / 32 / 42 | 52 / 13 / 86 |

  The lead of `standard` over ByteDance on big chords, as recorded, holds only with the threshold chosen for 0.25 s. At 0.15 s and 0.4 s, the threshold of ByteDance lets more notes through, and the two are level. With the settings of their authors, ByteDance finds more of these chords and invents almost six times as many notes as `standard`. Through simulated microphones, it then invents nine times as many, and its advantage on these chords could be chance.
- **The ranges are wide** because a few recordings hold most of the notes. `liz_et6`, a study by Liszt with 14 strikes per second, holds 245 of the 1,049 notes alone. `standard` finds 41 of them, `small` 32, ByteDance 47, Transkun 53, Basic Pitch 29; given the whole recording, Transkun still finds only 56. Without it, notes alone are found at 92.9, 87.4, 95.1, 83.1 and 75.0%.
- At ± 100 ms, `standard` and ByteDance find as many notes alone (80.6 and 80.5%). Grouping within 30 ms, or from the first note of the chord, changes no figure by more than 1.5 points.

## Thresholds

Each detector has a setting that trades missed notes against invented ones. We chose the one with the best F1 on other recordings (MAESTRO validation and SMD), then used it unchanged.

| F1 | pianohear `standard` | pianohear `small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| Settings of the authors, live | 90.2 | 84.7 | 82.4 | 81.4 | 73.2 |
| Settings of the authors, live, simulated microphones | 86.5 | 78.3 | 73.6 | 79.7 | 67.3 |
| Settings of the authors, whole recording | 91.9 | 85.8 | 86.1 | 93.8 | 71.3 |
| Settings of the authors, whole, simulated microphones | 88.0 | 78.5 | 75.2 | 92.8 | 62.3 |

The settings that pianohear ships with prefer to miss a note rather than invent one. `small` loses more by it: live, it invents 21 notes per minute instead of 43, and finds 76% of the notes instead of 82%.

## What makes it imperfect

- None of the three others was designed for live use. Detectors that were exist, and we have not measured them: [Mobile-AMT](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0000036.pdf), [Onsets and Velocities](https://doi.org/10.48550/arXiv.2303.04485), the [autoregressive models of Kwon, Jeong and Nam](https://doi.org/10.48550/arXiv.2404.06818) and the [low-latency model of Hu and colleagues](https://doi.org/10.48550/arXiv.2509.07586).
- The live test cuts the sound in a way the other detectors never met in training. A version trained for it could do better.
- The setting of Transkun was chosen on fewer excerpts than the others: 60 for whole recordings, 6 for the live test.
- The training data of pianohear contain four pieces (from Piano Pedalling Techniques) that replay performances of SMD on another piano. Three of them are among the recordings on which the settings were chosen, which may favour pianohear a little. None is in the test itself.
- ByteDance receives sounds brought to the same peak level, without which the faint ones would harm it. Transkun does this by itself, pianohear needs the level as recorded. The effect on Basic Pitch was not measured.
- Basic Pitch transcribes every instrument; the piano is only one of its uses.
- Computing times: one core of an i7-12800HX in use by other programs, within about 20%. That of `standard` is the network and its spectra in the JavaScript library; the others run in Python. That of `small` is the time of `standard` multiplied by 0.37, the middle ratio of five runs side by side, from the sound file to the notes. In these same five runs, on a busier computer, Basic Pitch was always the fastest: 0.032 s in the middle case, against 0.058 s for `small`.
- No real phone or tablet, no pupil: these are pieces played for concerts, faster and denser than most exercises.
