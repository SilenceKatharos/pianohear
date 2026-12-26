import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FrameStream, loadModel } from '../src/advanced.js';
import { createFFT, createSpectrum } from '../src/fft.js';
import { Novelty } from '../src/novelty.js';
import { FRAME, KEYS, Spectrum, countFeatures } from '../src/spectrum.js';
import { chords } from './helpers.js';

const SIZE = 1024;
const WINDOW = Float64Array.from({ length: SIZE }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / SIZE) ** 2 * (4 / SIZE));

/** A string at 440 Hz that rings for ever; `phase` changes from the frame `struck` on, at the same level. */
function listen(struck, phase) {
  const transform = createFFT(SIZE);
  const spectrum = createSpectrum(SIZE);
  const novelty = new Novelty(SIZE);
  return Array.from({ length: 6 }, (_, frame) => {
    const shift = frame >= struck ? phase : 0;
    const sound = Float64Array.from({ length: SIZE }, (_, i) => Math.sin((2 * Math.PI * 440 * (frame * FRAME + i)) / 24000 + shift));
    transform(sound, 0, WINDOW, spectrum);
    return Math.max(...novelty.measure(spectrum)) / Math.max(...spectrum.magnitudes);
  });
}

test('a string that rings on is no novelty, once two frames of it have been heard', () => {
  const [first, , ...others] = listen(Infinity, 0);
  assert.ok(first > 0.99);
  assert.ok(Math.max(...others) < 1e-3, `${others}`);
});

test('a string struck again at the same level is one', () => {
  const novelty = listen(4, Math.PI / 2);
  assert.ok(novelty[3] < 1e-3);
  assert.ok(novelty[4] > 1, `${novelty}`);
});

test('novelty is added after the other features and leaves them as they were', () => {
  const without = new Spectrum();
  const withNovelty = new Spectrum({ novelty: true });
  const [few, many] = [countFeatures(false), countFeatures(true)];
  for (let start = 0; start + FRAME <= 40 * FRAME; start += FRAME) {
    const frame = chords.samples.subarray(start, start + FRAME);
    const a = without.process(frame);
    const b = withNovelty.process(frame);
    for (let key = 0; key < KEYS; key++) {
      assert.deepEqual(b.subarray(key * many, key * many + few), a.subarray(key * few, (key + 1) * few));
    }
  }
});

test('a spectrum forgets the phases when it is reset', () => {
  const spectrum = new Spectrum({ novelty: true });
  const frame = chords.samples.subarray(24000, 24000 + FRAME);
  const first = spectrum.process(frame).slice();
  spectrum.process(frame);
  spectrum.reset();
  assert.deepEqual(spectrum.process(frame), first);
});

test('a network that does not match its description is refused', async () => {
  const model = await loadModel('standard');
  const wrong = { ...model, architecture: { ...model.architecture, novelty: false } };
  await assert.rejects(FrameStream.create(wrong), /expects 169 numbers for each key, not 115/);
});
