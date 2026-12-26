# How the comparison was made

The figures of the [README](../README.md#compared-with-other-detectors), with their ranges and the gaps on the same recordings, are in [comparison.json](comparison.json). They were measured in December 2026 with `standard` 2.0.0. We made both the test and one of the four detectors: read it with that in mind.

## Detectors

Published weights, nothing trained again.

| | Version | File | Source of what the table says |
|---|---|---|---|
| [ByteDance](https://github.com/bytedance/piano_transcription) (Kong et al.) | checkpoint `CRNN_note_F1=0.9677_pedal_F1=0.9186.pth`, SHA-256 `c3fa9730…` | 171,966,578 bytes, pedal included | [piano_transcription_inference](https://github.com/qiuqiangkong/piano_transcription_inference): segments of 10 s, PyTorch |
| [Transkun](https://github.com/Yujia-Yan/Transkun) (Yan and Duan) | 2.0.1 on PyPI, `2.0.pt`, SHA-256 `50a80010…` | 56,408,978 bytes | its `2.0.conf`: segments of 16 s; PyTorch |
| [Basic Pitch](https://github.com/spotify/basic-pitch) (Spotify) | 0.4.0 on PyPI, `nmp.onnx`, SHA-256 `2c3c1d14…` | 230,444 bytes | windows of 2 s; [basic-pitch-ts](https://github.com/spotify/basic-pitch-ts) for the browser and Node |
| pianohear | `standard` 2.0.0, `weights.bin` | 1.1 MB | this repository |

## Sounds

- 92 excerpts of 20 seconds from 31 recordings of [MAPS](https://adasp.telecom-paris.fr/resources/2010-07-08-maps-database/), a Yamaha Disklavier upright recorded in two ways (`ENSTDkAm`, `ENSTDkCl`): 17,396 notes. The live test uses 21 of them, one per recording, 3,884 notes. They are listed in [comparison-excerpts.txt](comparison-excerpts.txt). MAPS is under a non-commercial license, so its sounds are not here.
- Each excerpt exists twice: as recorded, and through a simulated room, distance and microphone, with noise.
- We found no trace of MAPS in the training data of the other detectors, but cannot exclude it. pianohear never trained on it.
- We also measured 29 recordings of the MAESTRO test set, which the README leaves out because the other three learned from the training part of MAESTRO, in whole or in part. With them (179 excerpts), whole recordings give Transkun 96.0, pianohear 92.8, ByteDance 92.1, Basic Pitch 77.6; through simulated microphones 94.9, 88.8, 81.3 and 61.2.

- The live test with MAESTRO (31 excerpts, 5,977 notes): pianohear 91.0, ByteDance 89.4, Transkun 85.0, Basic Pitch 75.6. The lead over ByteDance is then 1.7 points [0.5; 3.0] instead of 3.3 [2.0; 4.6]. Through simulated microphones: 88.0, 79.3, 83.3 and 62.5.

## Scoring

- A note is found when the right key is reported within 50 ms of the attack. Each note counts once. How long notes last is ignored.
- Ranges come from drawing the recordings again 2,000 times. All these recordings come from a single piano, so another piano can differ by more than the ranges say.
- About 3% of the labels of MAPS are 50 to 150 ms away from the sound. At ± 100 ms, whole recordings give Transkun 96.3, pianohear 94.9, ByteDance 90.5, Basic Pitch 80.9.

## Live

- Every 50 ms, each of the others receives the sound up to that moment, and only its notes struck at least 0.25 s earlier are kept: 4.3 s of past for Transkun, 3 s for ByteDance, 2 s for Basic Pitch. pianohear reads the sound once, as it always does; its answer comes 0.14 s after the attack in the middle case.
- With 0.15 s: pianohear 89.5, ByteDance 85.5, Transkun 81.4, Basic Pitch 75.3. With 0.4 s: 89.5, 86.2, 82.0 and 75.1.
- On these same 21 excerpts, given whole: Transkun 92.0, pianohear 89.5, ByteDance 86.9, Basic Pitch 76.6.

## Thresholds

Each detector has a setting that trades missed notes against invented ones. We chose the one with the best F1 on other recordings (MAESTRO validation and SMD), then used it unchanged.

| F1 | pianohear | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|
| Settings of the authors, live | 90.2 | 82.4 | 81.4 | 73.2 |
| Settings of the authors, live, simulated microphones | 86.5 | 73.6 | 79.7 | 67.3 |
| Settings of the authors, whole recording | 91.9 | 86.1 | 93.8 | 71.3 |
| Settings of the authors, whole, simulated microphones | 88.0 | 75.2 | 92.8 | 62.3 |

## What makes it imperfect

- None of the three others was designed for live use. Detectors that were exist, and we have not measured them: [Mobile-AMT](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0000036.pdf), [Onsets and Velocities](https://doi.org/10.48550/arXiv.2303.04485), the [autoregressive models of Kwon, Jeong and Nam](https://doi.org/10.48550/arXiv.2404.06818) and the [low-latency model of Hu and colleagues](https://doi.org/10.48550/arXiv.2509.07586).
- The live test cuts the sound in a way the other detectors never met in training. A version trained for it could do better.
- The setting of Transkun was chosen on fewer excerpts than the others: 60 for whole recordings, 6 for the live test.
- The training data of pianohear contain four pieces (from Piano Pedalling Techniques) that replay performances of SMD on another piano. Three of them are among the recordings on which the settings were chosen, which may favour pianohear a little. None is in the test itself.
- ByteDance receives sounds brought to the same peak level, without which the faint ones would harm it. Transkun does this by itself, pianohear needs the level as recorded. The effect on Basic Pitch was not measured.
- Basic Pitch transcribes every instrument; the piano is only one of its uses.
- Computing times: one core of an i7-12800HX in use by other programs, within about 20%. That of pianohear is the JavaScript library, the others run in Python.
- No real phone or tablet, no pupil: these are pieces played for concerts, faster and denser than most exercises.
