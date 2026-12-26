# Releasing a new model

The code and the models have separate versions. The code follows `package.json` and `pyproject.toml`; each model carries its own `version` in `models/<name>/model.json`. Users who update the library get the new weights without changing a line.

| Change | Model version | Library version |
|---|---|---|
| New weights, same shape or not (channels and units must be multiples of 8) | 1.0.0 → 1.1.0 | minor: 0.1.0 → 0.2.0 |
| Only the thresholds | 1.0.0 → 1.0.1 | patch |
| Something new computed from the sound, which older code cannot do | 1.0.0 → 2.0.0, and a new `format` | minor |
| The meaning of the probabilities | 1.0.0 → 2.0.0, and a new `format` | major |

`format` protects users who load model files themselves: an older library refuses a newer format with a clear message instead of giving wrong notes. This code reads two formats:

| Format | What `architecture` contains |
|---|---|
| 1 | `channels`, `units`, `blocks` |
| 2 | the same, and `novelty`: the network also sees what the strings already ringing do not explain ([novelty.js](../src/novelty.js)) |

## Steps

1. Replace `model.json` and `weights.bin` in `models/<name>`. The weights are little-endian 32-bit floats, one tensor after the other, in the order of `tensors`. Raise `version`.
2. Set the thresholds on recordings the model has never heard, and never on those used for the published results.
3. Rebuild the ONNX file: `python tools/export_onnx.py models/<name>`.
4. Replace `test/reference/<name>.bin`: what the training code itself computes for the sound described in [test/reference](../test/reference/README.md). It proves that the conversion is exact.
5. Run `npm test` and `python -m unittest discover test`. If `src` changed, run `npm run types` too: `types` is in the repository because people install from it.
6. Measure both listening modes on the same recordings as before, and add the figures to [CHANGELOG.md](../CHANGELOG.md), [MODEL_CARD.md](../MODEL_CARD.md) and [results-by-kind.json](results-by-kind.json). If something got worse, say so.
7. If the training data changed, update [CREDITS.md](../CREDITS.md).
8. Measure the new model against the others again, or say in the README which version the comparison is about ([comparison.md](comparison.md)).
9. Make the pictures of the README again ([docs/animations](animations/README.md)) and check the sentences next to them.
10. Write the new version of the library in the addresses of the install commands, tag the commit (`v0.2.0`), and rebuild the Hugging Face folder: `python tools/build_huggingface.py`.

Keep a model only if it is better where it matters: fewer wrong notes first, then fewer missed ones.
