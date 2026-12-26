import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TuningEstimator, measurePitch } from '../src/advanced.js';

const SAMPLE_RATE = 48000;

/** A string `cents` away from the key `midi`. */
function tone(midi, cents) {
  const frequency = 440 * 2 ** ((midi - 69 + cents / 100) / 12);
  return Float32Array.from({ length: 0.25 * SAMPLE_RATE }, (_, i) => {
    const angle = (2 * Math.PI * frequency * i) / SAMPLE_RATE;
    return 0.1 * Math.sin(angle) + 0.05 * Math.sin(2 * angle) + 0.03 * Math.sin(3 * angle);
  });
}

test('measurePitch finds how far a string is from its key', () => {
  for (const cents of [-40, 0, 24]) {
    const pitch = measurePitch(tone(60, cents), SAMPLE_RATE, 60);
    assert.ok(Math.abs(pitch.cents - cents) <= 6, `${pitch.cents} instead of ${cents}`);
    assert.ok(pitch.clarity > 1.6);
  }
});

test('measurePitch needs 90 ms of sound', () => {
  assert.equal(measurePitch(tone(60, 0).subarray(0, 4000), SAMPLE_RATE, 60), null);
});

test('TuningEstimator waits for notes that agree', () => {
  const tuning = new TuningEstimator();
  tuning.add(-22, 60);
  tuning.add(-26, 64);
  assert.equal(tuning.cents, null);
  tuning.add(-24, 67);
  assert.ok(Math.abs(tuning.cents + 24) < 1);
});

test('TuningEstimator is not misled by wrong keys a semitone away', () => {
  const tuning = new TuningEstimator();
  for (const [cents, midi] of [[-20, 60], [80, 63], [-20, 67], [-120, 66]]) tuning.add(cents, midi);
  assert.ok(Math.abs(tuning.cents + 20) < 1);
});

test('known notes tell a very sharp piano from a very flat one', () => {
  const tuning = new TuningEstimator();
  for (const midi of [60, 64, 67, 72]) tuning.add(45, midi - 1, midi); // heard as the key below, 55 cents flat
  assert.equal(tuning.cents, -50); // the farthest the network may be tuned
});

test('TuningEstimator comes back when the piano changes', () => {
  const tuning = new TuningEstimator();
  for (const midi of [60, 62, 64, 65, 67, 69]) tuning.add(-45, midi);
  assert.ok(Math.abs(tuning.cents + 45) < 1);
  // the next piano is in tune, but the network, still tuned low, takes each note for the key above
  for (const midi of [61, 63, 66]) tuning.add(-100, midi);
  assert.ok(Math.abs(tuning.cents) < 1);
});
