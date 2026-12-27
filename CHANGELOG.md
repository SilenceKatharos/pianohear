# Changelog

The library and the models have separate versions: see [docs/new-model.md](docs/new-model.md).

## Library

### 0.3.0

New versions of both models. The code that detects notes has not changed, and nothing is to be changed in your programs. The models no longer learn from KRAISLER, whose notice excludes commercial use. The Hugging Face page gains a small file, `config.json`, that says where each model is.

### 0.2.0

First public version: browser, Node and Python; microphone, stream or file; two models; ONNX files for native applications.

Version 0.1.0 was never published. It came with `standard` 1.0.0, half the size of the present model and 1.8 times faster to compute.

## Models

Every version is measured on the same sounds (`small` on one scene in three), described in [MODEL_CARD.md](MODEL_CARD.md). The final test, in the last column, is detailed in the model card; its figures are in [docs/final-exam.json](docs/final-exam.json).

| Model | Strikes found, listening freely | Reported but not played | Chords found, score known | Final test |
|---|--:|--:|--:|--:|
| `standard` 2.1.0 | 97.0% (16,854 of 17,367) | 1.2% (211) | 94.6% (3,218 of 3,403) | <!-- exam:cell -->96.3% of chords, 99.0% of notes<!-- /exam --> |
| `standard` 2.0.0 | 96.8% (16,815 of 17,367) | 2.0% (341) | 93.4% (3,178 of 3,403) | 94.4% of chords, 98.9% of notes |
| `standard` 1.0.0, never published | 95.9% (16,656 of 17,367) | 2.1% (364) | 92.2% (3,139 of 3,403) | 94.0% of chords, 98.9% of notes |
| `small` 2.0.0 | 95.4% (5,542 of 5,810) | 2.5% (144) | 91.5% (1,047 of 1,144) | not run |
| `small` 1.0.0 | 94.6% (5,496 of 5,810) | 2.8% (159) | 87.8% (1,004 of 1,144) | not run |

### standard 2.1.0

Same shape, size and computing time as 2.0.0, trained again from the start on other data: recordings of concert pieces, mostly by Bach and Chopin, instead of KRAISLER, and more bells, clocks and ringtones.

Worse:

- **Wrong notes played, when the score is known, are noticed less often**: 87.7% instead of 91.5% in the final test, 85.1% instead of 88.5% on devices, 93.1% instead of 95.9% in the scenes of the model card.
- On devices, a step with a mistake is taken as right more often: 0.93% (10 of 1,074) instead of 0.28% (3).
- The soft chords of the Chopin in the README: 95 notes found of 106 instead of 97. With the score, 102 instead of 100; but in the Bach, two expected notes are then reported that were not played again, and none before.

Level:

- Live, with the thresholds it ships with and the sound as recorded: an F1 score of 90.2, as before.

Better:

- Live, with the thresholds that give the best F1: 90.4 instead of 89.5; 88.6 instead of 87.3 through simulated microphones. With the thresholds it ships with, 87.6 instead of 86.5 through simulated microphones.
- Real music, listening freely: 89.2% of strikes found instead of 88.3%, and 82.2% instead of 79.5% through simulated microphones, with about as many notes that nobody played.
- Quicker: the usual delay on real music is 0.09 s instead of 0.13 s.
- Final test, score known: complete chords 96.3% instead of 94.4%, on devices 94.2% instead of 91.9%, and with the poorest microphone 88.9% instead of 81.3%. Right steps with a wrong note reported: 0.08% instead of 0.26%.
- Continuous noises: 31 false notes in 72 scenes instead of 159.

### standard 2.0.0

The first `standard` to be published. Compared with 1.0.0, which was not: twice as many weights (271,492), a new view of the sound (`novelty`, model format 2; files of format 1 still work), and new training data: an upright piano, and 1,035 scores marked as public domain or CC0 next to the generated ones.

- Listening freely to real music: 88.3% of strikes found instead of 83.6%, and 79.5% instead of 71.6% through simulated microphones, with about as many notes reported that nobody played (14.4 per minute instead of 15.0, and 16.6 instead of 15.7).
- Four-note chords complete, in the scenes made only of them: 65% instead of 51% when listening freely, 83% instead of 76% with the score.
- Knocks close to the microphone are hardly heard as notes any more.
- Final test, score known: wrong notes played are noticed more often, 91.5% instead of 86.0% (88.5% instead of 83.1% on devices), and fewer notes are accepted that nobody played.
- Worse in the final test: right steps with a wrong note reported, 0.26% instead of 0.09% (0.30% instead of 0.07% on devices); complete chords on devices, 91.9% instead of 92.7%, and with the poorest microphone 81.3% instead of 87.7%.
- Worse: continuous noises, mostly church bells and clocks, give twice as many false notes when listening freely (159 instead of 69 in 72 scenes). The file is twice as large and the computing takes 1.8 times as long.

### small 2.0.0

Trained again from the start, on the same data as `standard` 2.1.0 and from its answers. It now has the same view of the sound as `standard` (`novelty`, model format 2, which library 0.2.0 already reads). The weights grow from 119 to 126 kB and the computing takes 10 to 15% longer.

Worse, when listening freely, in the scenes of the model card:

- **More false alarms**: a wrong note is reported in 2.6% of the right steps (80 of 3,057) instead of 1.2% (36).
- **Wrong notes played are heard less often**: 93.9% (168 of 179) instead of 96.1% (172).

Level: single notes (98.8% when listening freely instead of 99.2%, 99.7% with the score instead of 99.8%), two hands, and with the score known the wrong notes noticed (90.5% instead of 89.9%) and the false alarms (0.2%).

Better:

- Live, an F1 score of 88.1 instead of 86.6, and 86.0 instead of 82.3 through simulated microphones. With the thresholds it ships with, 87.7 instead of 84.7, and 82.2 instead of 78.3.
- Four-note chords complete: 58% instead of 38% when listening freely, 81% instead of 61% with the score.
- Real music, listening freely: 82.6% of strikes found instead of 75.8%, and 69.8% instead of 62.2% through simulated microphones, with about as many notes that nobody played. The usual delay is 0.08 s instead of 0.14 s.
- A finger tapping the tablet: 9 false notes in 24 scenes instead of 51.

The thresholds used when the score is known are those of 1.0.0, unchanged. The final test was not run: `small` 1.0.0 had not taken it either.

### small 1.0.0

The first `small`, a quarter of the work for slow devices.

Its figures on scenes were first published from 797 of its 885 scenes, by mistake. They now cover all of them; none moved by more than 0.4 points.

### standard 1.0.0

Never published. Its figures are kept above as a point of comparison.
