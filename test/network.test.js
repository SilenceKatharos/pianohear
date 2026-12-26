import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FrameStream, loadModel } from '../src/advanced.js';
import { chords, largestDifference, referenceProbabilities } from './helpers.js';

/** Rounding of 32-bit floats; a real mistake shows up far above. */
const TOLERANCE = 2e-5;

async function probabilities(modelName) {
  const stream = await FrameStream.create(await loadModel(modelName));
  const frames = stream.push(chords.samples, chords.sampleRate);
  return Float32Array.from(frames.flatMap((frame) => [...frame.probabilities]));
}

for (const model of ['standard', 'small']) {
  test(`the ${model} model gives the same probabilities as the training code`, async () => {
    const reference = referenceProbabilities(model);
    const computed = (await probabilities(model)).subarray(0, reference.length);
    assert.ok(largestDifference(reference, computed) < TOLERANCE);
  });
}

test('a reset stream starts from scratch', async () => {
  const stream = await FrameStream.create(await loadModel('small'));
  const first = stream.push(chords.samples, chords.sampleRate);
  stream.reset();
  const second = stream.push(chords.samples, chords.sampleRate);
  assert.deepEqual(second, first);
});

test('a stream refuses a change of sample rate', async () => {
  const stream = await FrameStream.create(await loadModel('small'));
  stream.push(new Float32Array(480), 48000);
  assert.throws(() => stream.push(new Float32Array(480), 44100), /sample rate changed/);
});
