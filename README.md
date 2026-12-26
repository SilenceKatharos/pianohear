<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/hero-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/hero-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.svg">
  <img src="docs/images/hero-light.svg" width="1000" alt="A sound wave enters pianohear. The notes C4, E4 and G4 come out, and the same keys light up on a piano.">
</picture></p>

# pianohear

**Hears which piano keys are being played.** Sound in, notes out, live, in the browser, Node or Python. The model weighs 1.1 MB and runs on the device: no server, and the sound goes nowhere.

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/highlights-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/highlights-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/highlights-dark.svg">
  <img src="docs/images/highlights-light.svg" width="1000" alt="Live F1 score: 89.5, ahead of ByteDance, Transkun and Basic Pitch. Usual delay on real piano music, in good recordings: 0.13 s. Size of the standard model: 1.1 MB, on your device, no server. Single notes found when listening freely: 99.5%.">
</picture></p>

*[Lire en français](README.fr.md)*

```js
import { createDetector } from 'pianohear';

const detector = await createDetector();
detector.on('note', (note) => console.log(note.name, note.time));

button.onclick = () => detector.listen(); // asks for the microphone
```

Play middle C and you get:

```js
{ midi: 60, name: 'C4', time: 1.43, confidence: 0.94 }
```

`time` is the moment of the attack, in seconds from the start of the sound.

## Two models

Both are in this repository and come with the library. The code is the same: only the name changes.

| | `standard` | `small` |
|---|--:|--:|
| Choose it for | the best accuracy | slow devices, or to save the battery |
| Weights | 1.1 MB | 0.12 MB |
| Work compared | 1 | about 0.25 |
| Live F1 score, [against others](#compared-with-other-detectors) | 89.5 | 86.6 |
| In JavaScript | `createDetector()` | `createDetector('small')` |
| In Python | `Detector()` | `Detector('small')` |

Unless it says otherwise, the rest of this page is about `standard`.

## What each model gets right

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/kinds-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/kinds-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/kinds-dark.svg">
  <img src="docs/images/kinds-light.svg" width="1000" alt="What each model gets right, in % of the times it was played. A chord counts only when every note is found. One note: listening freely, standard 99.5%, small 99.2%; score known, standard 99.8%, small 99.8%. Chord of 2 notes: listening freely, standard 99.4%, small 99.5%; score known, standard 100%, small 99.5%. Chord of 3 notes: listening freely, standard 97.1%, small 96.0%; score known, standard 98.8%, small 98.4%. Chord of 4 notes: listening freely, standard 64.1%, small 38.1%; score known, standard 83.8%, small 61.4%. Two hands: listening freely, standard 85.0%, small 77.9%; score known, standard 90.5%, small 86.7%. Wrong notes (noticed): listening freely, standard 98.3%, small 96.1%; score known, standard 95.9%, small 89.9%. False alarms (lowest is best): listening freely, standard 1.2%, small 1.2%; score known, standard 0.2%, small 0.2%.">
</picture></p>

**Single notes and chords of two or three notes are nearly always found. Chords of four notes are the hard part**, above all for `small`.

- *Score known*: the application says which notes should come. The model then finds more.
- *Two hands*: one note or a chord in the left hand, one note in the right.
- *Wrong notes noticed*: another key was struck, and the model heard it. *False alarms*: the right keys were struck, and the model also reported a note that nobody played.

<details>
<summary>The same figures as text, with the number of times each was played</summary>

| | Listening freely<br>`standard` | Listening freely<br>`small` | Score known<br>`standard` | Score known<br>`small` |
|---|--:|--:|--:|--:|
| One note | 99.5%<br>5,743 of 5,769 | 99.2%<br>1,897 of 1,913 | 99.8%<br>5,760 of 5,769 | 99.8%<br>1,909 of 1,913 |
| Chord of 2 notes | 99.4%<br>615 of 619 | 99.5%<br>212 of 213 | 100%<br>619 of 619 | 99.5%<br>212 of 213 |
| Chord of 3 notes | 97.1%<br>949 of 977 | 96.0%<br>309 of 322 | 98.8%<br>965 of 977 | 98.4%<br>317 of 322 |
| Chord of 4 notes | 64.1%<br>397 of 619 | 38.1%<br>80 of 210 | 83.8%<br>519 of 619 | 61.4%<br>129 of 210 |
| Two hands | 85.0%<br>1,010 of 1,188 | 77.9%<br>311 of 399 | 90.5%<br>1,075 of 1,188 | 86.7%<br>346 of 399 |
| All chords and two hands | 87.3%<br>2,971 of 3,403 | 79.7%<br>912 of 1,144 | 93.4%<br>3,178 of 3,403 | 87.8%<br>1,004 of 1,144 |
| Wrong notes, noticed | 98.3%<br>528 of 537 | 96.1%<br>172 of 179 | 95.9%<br>515 of 537 | 89.9%<br>161 of 179 |
| False alarms, lowest is best | 1.2%<br>108 of 9,172 | 1.2%<br>36 of 3,057 | 0.2%<br>21 of 9,172 | 0.2%<br>6 of 3,057 |

</details>

Measured on two pianos that the models never heard in training, through simulated rooms and microphones. `small` was measured on one scene in three; on those same scenes, `standard` finds 99.6% of single notes and 88.1% of chords and two hands.

## What it hears

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/bach-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/bach-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/bach-dark.svg">
  <img src="docs/images/bach-light.svg" width="1000" alt="The sound of a Bach prelude runs past a needle while the notes found by the model fall onto a keyboard, whose keys light up one after the other.">
</picture></p>

**One note after another.** The first bars of Bach's Prelude in C major: 64 notes played, 64 found, none invented. [Watch it with the sound](docs/images/bach.mp4).

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/chopin-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/chopin-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/chopin-dark.svg">
  <img src="docs/images/chopin-light.svg" width="1000" alt="Soft chords of a Chopin prelude fall onto the keyboard. Solid notes light up their keys; hollow notes, which the model missed, do not.">
</picture></p>

**Soft chords, held by the pedal.** The first bars of Chopin's Prelude in E minor: of the 106 notes in the score, 97 found, none invented. Hollow notes are in the score, but the model missed them. [Watch it with the sound](docs/images/chopin.mp4).

Both are the model's own output, at the times it gave, on recordings it was not trained on. You can [make them again](docs/animations) with your version of the model.

### How fast

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/delay-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/delay-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/delay-dark.svg">
  <img src="docs/images/delay-light.svg" width="1000" alt="One note slowed down: the sound enters pianohear and the key lights up 0.11 seconds after the attack.">
</picture></p>

One note of the Bach, slowed down twenty times. On real piano music (179 excerpts), the usual delay is 0.13 s in good recordings and 0.14 s through simulated microphones. It is 0.11 s in the Bach, one note at a time, and 0.17 s in the soft chords of the Chopin; in these two pieces it never reached 0.3 s. Your microphone and your device add their own delay.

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

### Notes alone and chords, live

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/comparison-chords-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/comparison-chords-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-chords-dark.svg">
  <img src="docs/images/comparison-chords-light.svg" width="1000" alt="Notes alone and whole chords found live, in % of those played. The best of each row is marked. As recorded. Notes alone: pianohear standard 75%, pianohear small 70%, ByteDance 77%, Transkun 69%, Basic Pitch 60%; best of the row: ByteDance. Chords of 2 notes: pianohear standard 82%, pianohear small 77%, ByteDance 84%, Transkun 64%, Basic Pitch 56%; best of the row: ByteDance. Chords of 3 notes: pianohear standard 79%, pianohear small 70%, ByteDance 75%, Transkun 58%, Basic Pitch 39%; best of the row: pianohear standard. Chords of 4 or more: pianohear standard 71%, pianohear small 56%, ByteDance 60%, Transkun 49%, Basic Pitch 23%; best of the row: pianohear standard. Invented notes (per minute, lowest is best): pianohear standard 36, pianohear small 43, ByteDance 69, Transkun 64, Basic Pitch 82; best of the row: pianohear standard. Through simulated rooms and mics. Notes alone: pianohear standard 71%, pianohear small 65%, ByteDance 63%, Transkun 67%, Basic Pitch 46%; best of the row: pianohear standard. Chords of 2 notes: pianohear standard 78%, pianohear small 68%, ByteDance 67%, Transkun 62%, Basic Pitch 35%; best of the row: pianohear standard. Chords of 3 notes: pianohear standard 73%, pianohear small 56%, ByteDance 50%, Transkun 51%, Basic Pitch 24%; best of the row: pianohear standard. Chords of 4 or more: pianohear standard 58%, pianohear small 42%, ByteDance 32%, Transkun 44%, Basic Pitch 11%; best of the row: pianohear standard. Invented notes (per minute, lowest is best): pianohear standard 38, pianohear small 48, ByteDance 89, Transkun 65, Basic Pitch 53; best of the row: pianohear standard.">
</picture></p>

The same live test, at the same settings. Notes struck less than 50 ms apart make one chord, which counts only when all its notes are found.

- **As recorded, `standard` and ByteDance are close.** ByteDance finds a few more notes alone. `standard` finds more of the big chords, but this depends on the settings: when ByteDance is allowed more wrong notes, it finds as many, or more. At the settings of the picture, it already invents almost twice as many notes as `standard`.
- **Through simulated rooms and microphones, `standard` is first in every row**, at these settings.
- **`small`** finds fewer notes alone than ByteDance on good recordings, and is level with it through simulated microphones. Everywhere, it finds more than Basic Pitch.
- **Why less than the 99.5% above?** These are concert pieces, up to 14 strikes per second, and a note counts only within 50 ms of its label. One very fast study by Liszt holds 245 of the 1,049 notes alone, and no detector finds more than 53 of them. Without it, `standard` finds 93% and ByteDance 95%.

<details>
<summary>The same table as text, with the number of times each was played</summary>

| | pianohear<br>`standard` | pianohear<br>`small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| **As recorded** | | | | | |
| Notes alone (1,049) | 75% | 70% | **77%** | 69% | 60% |
| Chords of 2 notes (405) | 82% ≈ | 77% | **84%** | 64% | 56% |
| Chords of 3 notes (227) | **79%** | 70% ≈ | 75% ≈ | 58% | 39% |
| Chords of 4 or more (300) | **71%** | 56% | 60% | 49% | 23% |
| Invented notes, per minute, lowest is best | **36** | 43 | 69 | 64 | 82 |
| **Through simulated rooms and mics** | | | | | |
| Notes alone (1,049) | **71%** | 65% | 63% | 67% | 46% |
| Chords of 2 notes (405) | **78%** | 68% | 67% | 62% | 35% |
| Chords of 3 notes (227) | **73%** | 56% | 50% | 51% | 24% |
| Chords of 4 or more (300) | **58%** | 42% | 32% | 44% | 11% |
| Invented notes, per minute, lowest is best | **38** | 48 ≈ | 89 | 65 | 53 ≈ |

≈ too close to the best to call. Ranges and other settings: [How the comparison was made](docs/comparison.md#notes-alone-and-chords).

</details>

### Accuracy, size and speed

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

## Install

```sh
# browser and Node, no dependencies
npm install github:SilenceKatharos/pianohear#v0.2.0

# Python 3.9 or later, with numpy and onnxruntime
pip install git+https://github.com/SilenceKatharos/pianohear@v0.2.0
```

Both commands need git, and bring the models with the code. pianohear is not on npm or PyPI: `npm install pianohear` and `pip install pianohear` do not work.

In a page without a build step, import it from a CDN:

```html
<script type="module">
  import { createDetector } from 'https://cdn.jsdelivr.net/gh/SilenceKatharos/pianohear@v0.2.0/src/index.js';
</script>
```

Keep the version in the address (`@v0.2.0`): without it, an update would change the code under your feet.

The package is made of ES modules only: use `import`, in a file ending in `.mjs` or in a project with `"type": "module"` in its `package.json`. With TypeScript, set `moduleResolution` to `bundler` or `nodenext`: the older `node` does not find the types.

## Use

### What goes in, what comes out

| You give | |
|---|---|
| `samples` | the sound, one channel only: a `Float32Array` in JavaScript, a numpy array of floats in Python. Values from -1 to 1, at the level they were recorded |
| `sampleRate` | in Hz, a whole number from 8,000 to 384,000. The conversion to the 24,000 Hz of the model is done for you |

With `listen()`, the microphone provides both. In return, you get one object for each key struck:

| You get | |
|---|---|
| `midi` | the key, from 21 (the lowest) to 108 (the highest); 60 is middle C |
| `name` | the same key as a name, such as `C4` or `F#3` |
| `time` | the moment of the attack, in seconds from the start of the sound |
| `confidence` | how sure the model is, from 0 to 1 |
| `expected` | `true` or `false`, only [when you gave the score](#when-you-know-the-score) |

A chord gives one object per note. How long a note is held and how loud it is are not reported. To run the network itself, without this library, its raw input and output are described in [The ONNX models](docs/onnx.md).

### From the microphone, in a browser

```js
const detector = await createDetector();
detector.on('note', ({ name }) => console.log(name));
await detector.listen();   // from a click or a tap, on https:// or localhost
detector.stop();
```

### From any stream of samples

```js
detector.push(samples, sampleRate);
```

`samples` is a `Float32Array` with one channel, in blocks of any length and at any usual sample rate. Notes go to your listeners, and `push` also returns those it has just recognised. Call `stop()` at the end to get the last ones.

### From a complete recording

```js
import { detect } from 'pianohear';

const notes = await detect(samples, sampleRate);
```

In a browser, to read a file that someone chose, in any format the browser can play:

```js
const sound = await new AudioContext().decodeAudioData(await file.arrayBuffer());
const notes = await detect(sound.getChannelData(0), sound.sampleRate);
```

### In Python

```python
from pianohear import Detector, detect

notes = detect(samples, sample_rate)   # a complete recording

detector = Detector()                  # or a stream
for note in detector.push(block, sample_rate):
    print(f"{note.name} {note.time:.2f}")
```

`samples` is a numpy array with one channel, from -1 to 1. `push` returns the notes, and so does `stop()` at the end.

### When you know the score

If your application knows what should come next, say so. The model finds more, 100 notes instead of 97 in the Chopin above, and every note tells whether it was expected.

```js
detector.expect([43, 59, 62, 67]);   // midi numbers
detector.expect(null);               // back to listening freely
```

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/expect-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/expect-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/expect-dark.svg">
  <img src="docs/images/expect-light.svg" width="1000" alt="Rings mark the expected notes of four chords. The notes heard light up in orange, except in the third chord: an F4 that was not expected lights up in blue, and the ring of G4 stays empty.">
</picture></p>

Rings are the notes given to `expect`, lit keys are what the model heard. In the third chord the player hits F4 instead of G4: F4 comes with `expected: false`, and G4 is not reported.

## Try it

```sh
git clone https://github.com/SilenceKatharos/pianohear && cd pianohear
python3 -m http.server
```

Open <http://localhost:8000/examples/browser/>, press Listen and play. [examples](examples) also has a script for WAV files in [Node](examples/node/detect-file.js), which works from this folder, and in [Python](examples/python/detect_file.py), once the library is installed (`pip install .` from this folder).

## How well it works

[What each model gets right](#what-each-model-gets-right) comes from two pianos played through simulated rooms and microphones, with voices, noises and knocks. There, when listening freely, `standard` finds 96.8% of all the keys struck, and nobody played 2.0% of the notes it reports, about 1 per minute. Concert pieces are harder: 88% of the notes in good recordings, 80% through simulated microphones, with 14 and 17 notes per minute that nobody played. The final test, on recordings kept apart from the start, comes next.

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

After chords of four notes, a piano out of tune is the hardest. Results by piano and by microphone are in the [model card](MODEL_CARD.md).

## Limits

- It has not been tried on a real phone or tablet yet, only with simulated microphones and rooms.
- It hears attacks. It does not tell how long a note is held, nor how loud it was.
- In a chord, the upper note of an octave is the one most often missed: the lower note already contains its sound.
- On a piano far from A = 440 Hz (more than about a third of a semitone), a key can be taken for its neighbour.
- Bells, clocks and other ringing objects are heard as notes: 159 false notes in 72 scenes of continuous noise, more than twice as many as with the previous version of the model (69). A knock close to the microphone sometimes is.
- If a recording begins while strings are ringing, their notes are reported at time 0.
- It is made for one piano. Other instruments playing along will be heard as notes.

## Good to know

- **Do not process the sound** before giving it: no normalisation, noise reduction or automatic gain. `listen()` already asks the browser for raw sound.
- **Browsers**: Chrome 92, Firefox 90, Safari 15.4, or later. Safari before 16.4 is slower: it lacks WebAssembly SIMD.
- **Bundlers**: Vite (build) and webpack 5 copy the model files by themselves. Vite's development server (tried with versions 6 and 7) needs `optimizeDeps: { exclude: ['pianohear'] }` in `vite.config.js`: without it, `createDetector()` fails with a message about JSON. esbuild does not copy them: see [Another model](docs/advanced.md#another-model), which also works for any other tool.
- **Security policy** (CSP): the page needs `'wasm-unsafe-eval'` in `script-src`, or `createDetector()` fails. From a CDN, its address must also be in `script-src` and `connect-src`. With a strict policy (`'self'`), Vite's build inlines small files, such as the worklet and `model.json`, as `data:` addresses, which the policy refuses: set `build.assetsInlineLimit: 0` (tried with Vite 6.4).
- **Firefox and `listen(stream)`**: Firefox refuses a stream whose sample rate is not the one of the sound card (it was tried with streams made in the page, at 44.1 and 16 kHz). The default microphone is not affected when it runs at that rate. Otherwise, feed `push(samples, sampleRate)`, which takes any rate.
- **Silence is not free.** The detector works as long as it listens, music or not (about 2 ms of computing every 20 ms for `standard` on a PC). When nobody is playing any more (page hidden, no note for a while), call `stop()`; `listen()` starts again.
- **Long recordings**: `detect()` works block by block and its memory does not grow with the length of the sound, but it holds the page while it works (about 10% of the duration of the sound, on a PC). In a page, run it in a worker, or give the sound to `push()` in parts.
- **Suspended audio**: if the browser suspends the audio (a phone call, a locked screen on iOS), the detector hears nothing and says nothing. Call `stop()` and `listen()` again when the page comes back.

Going further: [raw probabilities, your own decisions, tuning](docs/advanced.md) · [ONNX for iOS, Android and the rest](docs/onnx.md) · [how a new model is released](docs/new-model.md)

## Credits

The models learned from recordings shared by many people, all named in [CREDITS.md](CREDITS.md): keep that file with them.

The Bach is played by Kimiko Ishizaka, from the [Open Well-Tempered Clavier](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg) (CC0), and the Chopin by Jeannette Fang, for [Musopen](https://archive.org/details/musopen-chopin-complete-works-flac) (CC0). The chords are made from the notes of [Piano FB](https://freepats.zenvoid.org/), by FreePats (CC0). The lettering of the pictures is [GFS Didot](https://fonts.google.com/specimen/GFS+Didot) and [Jost](https://fonts.google.com/specimen/Jost) (SIL Open Font License).

## License

[MIT](LICENSE).

<!-- kraisler -->
Both models learned from many sources, among them [KRAISLER](https://doi.org/10.5281/zenodo.21082251): it is published under CC BY 4.0, but its notice adds that it may not be used for commercial purposes. For a commercial use of the models, ask its authors. The code is not concerned.
<!-- /kraisler -->

Made with the help of AI tools.
