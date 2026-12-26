// Browsers without WebAssembly SIMD get another build of the kernel. Each test file runs in its own process, so
// pretending that SIMD is missing does not affect the others.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chords, largestDifference, referenceProbabilities } from './helpers.js';

test('the build without SIMD gives the same probabilities', async () => {
  WebAssembly.validate = () => false;
  const { FrameStream, loadModel } = await import('../src/advanced.js');
  const stream = await FrameStream.create(await loadModel('standard'));
  const frames = stream.push(chords.samples, chords.sampleRate);
  const reference = referenceProbabilities('standard');
  const computed = frames.flatMap((frame) => [...frame.probabilities]).slice(0, reference.length);
  assert.ok(largestDifference(reference, computed) < 2e-5);
});
