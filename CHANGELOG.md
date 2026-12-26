# Changelog

The library and the models have separate versions: see [docs/new-model.md](docs/new-model.md).

## Library

### 0.2.0

First public version: browser, Node and Python; microphone, stream or file; two models; ONNX files for native applications.

Version 0.1.0 was never published. It came with `standard` 1.0.0, half the size of the present model and 1.8 times faster to compute.

## Models

Every version is measured on the same sounds (`small` on one scene in three), described in [MODEL_CARD.md](MODEL_CARD.md). The final test, in the last column, is detailed in the model card; its figures are in [docs/final-exam.json](docs/final-exam.json).

| Model | Strikes found, listening freely | Reported but not played | Chords found, score known | Final test |
|---|--:|--:|--:|--:|
| `standard` 2.0.0 | 96.8% (16,815 of 17,367) | 2.0% (341) | 93.4% (3,178 of 3,403) | <!-- exam:cell -->94.4% of chords, 98.9% of notes<!-- /exam --> |
| `standard` 1.0.0, never published | 95.9% (16,656 of 17,367) | 2.1% (364) | 92.2% (3,139 of 3,403) | 94.0% of chords, 98.9% of notes |
| `small` 1.0.0 | 94.6% (5,496 of 5,810) | 2.8% (159) | 87.8% (1,004 of 1,144) | not run |

### standard 2.0.0

The first `standard` to be published. Compared with 1.0.0, which was not: twice as many weights (271,492), a new view of the sound (`novelty`, model format 2; files of format 1 still work), and new training data: an upright piano, and 1,035 scores marked as public domain or CC0 next to the generated ones.

- Listening freely to real music: 88.3% of strikes found instead of 83.6%, and 79.5% instead of 71.6% through simulated microphones, with about as many notes reported that nobody played (14.4 per minute instead of 15.0, and 16.6 instead of 15.7).
- Four-note chords complete, in the scenes made only of them: 65% instead of 51% when listening freely, 83% instead of 76% with the score.
- Knocks close to the microphone are hardly heard as notes any more.
- Final test, score known: wrong notes played are noticed more often, 91.5% instead of 86.0% (88.5% instead of 83.1% on devices), and fewer notes are accepted that nobody played.
- Worse in the final test: right steps with a wrong note reported, 0.26% instead of 0.09% (0.30% instead of 0.07% on devices); complete chords on devices, 91.9% instead of 92.7%, and with the poorest microphone 81.3% instead of 87.7%.
- Worse: continuous noises, mostly church bells and clocks, give twice as many false notes when listening freely (159 instead of 69 in 72 scenes). The file is twice as large and the computing takes 1.8 times as long.

### small 1.0.0

The first `small`, a quarter of the work for slow devices.

Its figures on scenes were first published from 797 of its 885 scenes, by mistake. They now cover all of them; none moved by more than 0.4 points.

### standard 1.0.0

Never published. Its figures are kept above as a point of comparison.
