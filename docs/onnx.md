# The ONNX models

`models/standard/model.onnx` and `models/small/model.onnx` contain everything between sound and probabilities, spectra included. They run with ONNX Runtime on iOS, Android, desktop and servers (opset 17, CPU).

| Input | Shape | |
|---|---|---|
| `audio` | `[480 × n]` | mono sound at **24 000 Hz**, floats from -1 to 1, not normalised; `n` whole frames of 20 ms |
| `state` | `[size]` | what the network remembers: zeros at first, then the last `next_state` |

| Output | Shape | |
|---|---|---|
| `probabilities` | `[n, 88, 4]` | see [Frames](advanced.md#frames) |
| `next_state` | `[size]` | give it back with the next sound |

Before the first sound, run 25 frames of zeros and keep the state: otherwise a note struck at once is often missed. `n` can change from one call to the next without changing the result. One frame per call suits live sound; for files, stay under a few hundred.

```python
import numpy as np, onnxruntime

session = onnxruntime.InferenceSession("models/standard/model.onnx")
state = np.zeros(session.get_inputs()[1].shape, np.float32)
probabilities, state = session.run(None, {"audio": frame, "state": state})
```

## From probabilities to notes

The rules are short: [strikes.py](../python/pianohear/strikes.py) and [strikes.js](../src/strikes.js) are good starting points for a port. For each frame, for each of the three looks (4, 7 and 12 frames after the attack), and for each key:

1. The attack is at `(frame - look + 0.5) × 0.02` seconds.
2. The threshold comes from `thresholds` in `model.json`. When listening freely it is `free`, and the fourth probability must have reached `sounding` in one of the frames since the first look. When the application expects some notes, it is `expected` for them and `unexpected` for the others.
3. If the key is unexpected and 12, 19, 24, 28, 31 or 36 semitones away from a key struck within 4 frames, raise the threshold: `t + (1 - t) × harmonic`.
4. Above the threshold, it is a strike, unless the same key was struck less than 5 frames before.

## Resampling

Microphones usually give 44 100 or 48 000 Hz. Convert with a proper low-pass filter (AVAudioConverter on iOS, Oboe or a polyphase filter on Android) that keeps everything below 9 kHz. [resampler.py](../python/pianohear/resampler.py) is the reference.

The files are built from `model.json` and `weights.bin` by [tools/export_onnx.py](../tools/export_onnx.py).
