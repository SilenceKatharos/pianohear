What the training code computes for the first 1.2 s of `../sounds/chords.wav`: 60 frames x 88 keys x 4 probabilities, little-endian 32-bit floats. The sound is converted to 24 kHz by `src/resampler.js`, and the network hears half a second of silence before it.

The tests compare every implementation with these files.
