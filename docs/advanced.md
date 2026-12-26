# Advanced use

`createDetector` hides four steps. Each one can be used alone, from `pianohear/advanced`.

```
samples ─▶ FrameStream ─▶ probabilities ─▶ StrikePicker ─▶ strikes ─▶ Detector ─▶ notes
                               └─▶ your own decisions
```

```js
import { FrameStream, StrikePicker, loadModel } from 'pianohear/advanced';

const model = await loadModel('standard');
const stream = await FrameStream.create(model);
const picker = new StrikePicker(model.thresholds);

for (const frame of stream.push(samples, sampleRate)) {
  for (const strike of picker.pick(frame)) console.log(strike.midi, strike.time);
}
```

Everything runs where you call it. Nothing here touches the page, so it can all live in a worker: a frame costs one to a few milliseconds, every 20 ms.

## Frames

Every 20 ms the network gives four probabilities for each of the 88 keys, lowest key first:

| Index | Meaning |
|---|---|
| `4 * key + 0` | struck about 0.08 s ago, first look |
| `4 * key + 1` | struck about 0.14 s ago, surer |
| `4 * key + 2` | struck about 0.24 s ago, surest |
| `4 * key + 3` | still sounding (a hint, not calibrated) |

A strike appears in each of the three looks, spread over two or three frames. Its attack is at `(frame.index - LOOKS[look] + 0.5) * FRAME_SECONDS`.

`stream.reset()` starts a new stream. Do not call it between two exercises or two pieces: the network needs to know what is still ringing.

## Decisions

`picker.pick(frame, context)` returns each strike once, at the first look that is sure enough. The context is optional:

- `isExpected(time, midi)`: return true or false when you know what should be played, `undefined` otherwise. Expected keys need less evidence, unexpected ones more.
- `isIgnored(time, midi)`: return true to drop a strike, for instance while the application itself plays that note.
- `reconsider(strike, recent)`: called for unexpected strikes. Return another midi number to correct the key, `'wait'` to decide at the next look, `null` to keep it. Useful on a badly tuned piano, with `measurePitch`.

`StrikePicker` takes the `thresholds` of the model, or your own object of the same shape. Lists have one value per look:

| Name | Use |
|---|---|
| `free` | probability needed when listening freely |
| `sounding` | when listening freely, the key must also have been heard sounding, with this probability, since the first look |
| `expected` | probability needed for an expected key |
| `unexpected` | probability needed for the others when something is expected |
| `harmonic` | from 0 to 1, extra caution for an unexpected key that shares harmonics with one just struck |

## Tuning

A piano that has not been tuned for years can be half a semitone flat as a whole.

```js
import { TuningEstimator, measurePitch } from 'pianohear/advanced';

const tuning = new TuningEstimator();
const pitch = measurePitch(soundAfterAttack, sampleRate, midi);
if (pitch && pitch.clarity > 1.6) tuning.add(pitch.cents, midi);
if (tuning.cents !== null) stream.tune(tuning.cents);
```

Measure notes struck alone, on 0.1 to 0.4 s of sound taken 30 ms after the attack. Give every clear measure, even a semitone away: when three notes in a row contradict the estimate, it starts afresh, for instance because someone moved to another piano. For the same reason, do not keep the estimate from one session to the next: three notes are enough to find it again.

## Speed

```js
import { loadModel, measureSpeed } from 'pianohear/advanced';

const share = await measureSpeed(await loadModel('standard'));   // 0.1: a second of sound takes 0.1 s
const model = share < 0.5 ? 'standard' : 'small';
```

## Another model

A model is a folder with `model.json` (its shape, thresholds and version) and `weights.bin`. `parseModel(json, arrayBuffer)` builds one from any source, and `createDetector({ model })` accepts the result. This is also the way in for tools that neither copy the files nor follow `new URL(…, import.meta.url)`: load the two files yourself. With esbuild:

```sh
esbuild app.js --bundle --outdir=dist --external:node:* --loader:.json=file --loader:.bin=file
```

```js
import descriptionUrl from 'pianohear/models/standard/model.json';
import weightsUrl from 'pianohear/models/standard/weights.bin';
import { createDetector } from 'pianohear';
import { parseModel } from 'pianohear/advanced';

const [description, weights] = await Promise.all([
  fetch(descriptionUrl).then((response) => response.text()),
  fetch(weightsUrl).then((response) => response.arrayBuffer()),
]);
const detector = await createDetector({ model: parseModel(description, weights) });
```

Use `detector.push()` there. `listen()` also loads `microphone-worklet.js` next to the bundle, and esbuild does not move it: copy `pianohear/microphone-worklet.js` there yourself, or capture the sound your own way. (`--external:node:*` is needed because the library reads its files with Node when it runs in Node.)
