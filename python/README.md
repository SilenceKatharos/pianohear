# pianohear

Hears which piano keys are being played. Sound in, notes out.

A small neural network (1.1 MB) follows a stream of samples and reports each key a fraction of a second after it is struck. It runs on the device, with numpy and onnxruntime only.

```sh
pip install git+https://github.com/SilenceKatharos/pianohear@v0.2.0
```

It needs git and Python 3.9 or later. The models come with it. pianohear is not on PyPI.

```python
from pianohear import Detector, detect

notes = detect(samples, sample_rate)   # a complete recording: numpy array, one channel, from -1 to 1
# [Note(midi=60, name='C4', time=1.43, confidence=0.94, expected=None), ...]

detector = Detector()                  # or a stream, in blocks of any length
for note in detector.push(block, sample_rate):
    print(f"{note.name} {note.time:.2f}")
detector.stop()                        # the last notes, then ready for another stream
```

If you know which notes should come next, `detector.expect([60, 64, 67])` makes them more reliable, and every note then tells whether it was expected. `Detector("small")` does a quarter to two fifths of the work, depending on the size of the blocks, for slow machines.

Do not normalise or filter the sound before giving it. The detector works as hard in silence as in music (about 3 ms of computing per 20 ms of sound with `standard`, given in blocks of that length): when nobody is playing any more, call `stop()` and stop pushing sound.

Demonstrations, results, limits, and the same library for the browser: [github.com/SilenceKatharos/pianohear](https://github.com/SilenceKatharos/pianohear).

<!-- kraisler -->
Both models learned from [KRAISLER](https://doi.org/10.5281/zenodo.21082251), published under CC BY 4.0 with a notice that adds that it may not be used for commercial purposes: for a commercial use of the models, ask its authors.
<!-- /kraisler -->

The authors of the recordings the model learned from are named in [CREDITS.md](https://github.com/SilenceKatharos/pianohear/blob/main/CREDITS.md).
