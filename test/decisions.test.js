import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAMPLE_RATE, scriptedDetector, sound } from './scripted.js';

// These tests write down what the network says, so that each rule of decision is tested alone, and quickly.

const midis = (notes) => notes.map((note) => note.midi);

test('a listener that throws during stop() does not keep the microphone open for good', () => {
  const detector = scriptedDetector([{ midi: 60, frame: 30, looks: [0.1, 0.1, 0.99], sounding: true }]);
  detector.push(sound(40), SAMPLE_RATE);
  const remove = detector.on('note', () => { throw new Error('listener failed'); });
  assert.throws(() => detector.stop(), /listener failed/);
  remove();
  let closed = 0;
  detector.microphone = { close: () => closed++ };
  detector.stop();
  assert.equal(closed, 1);
});

test('stop() is not repeated when a listener calls it for the last notes', () => {
  const detector = scriptedDetector([{ midi: 60, frame: 30, looks: [0.1, 0.1, 0.99], sounding: true }]);
  let stops = 0;
  detector.on('stop', () => stops++);
  detector.on('note', () => detector.stop());
  detector.push(sound(36), SAMPLE_RATE);
  assert.equal(stops, 0);
  detector.stop();
  assert.equal(stops, 1);
});

test('the last strikes get their last look: silence is added at the end', () => {
  const detector = scriptedDetector([{ midi: 60, frame: 30, looks: [0.1, 0.1, 0.99], sounding: true }]);
  assert.deepEqual(detector.push(sound(36), SAMPLE_RATE), []); // the third look comes 12 frames after the attack
  assert.deepEqual(midis(detector.stop()), [60]);
});

test('notes expected a moment ago count: the application reacts to what it heard', () => {
  const detector = scriptedDetector([{ midi: 60, frame: 20, looks: [0.5, 0.1, 0.1], sounding: false }]);
  detector.push(sound(21), SAMPLE_RATE);
  detector.expect([60]); // 0.01 s after the attack, before its first look
  const notes = [...detector.push(sound(20), SAMPLE_RATE), ...detector.stop()];
  assert.deepEqual(notes.map(({ midi, expected }) => [midi, expected]), [[60, true]]);
});

test('a key never heard sounding is no note when listening freely, but is when expected', () => {
  const struck = { midi: 60, frame: 20, looks: [0.99, 0.1, 0.1] };
  const free = (sounding) => {
    const detector = scriptedDetector([{ ...struck, sounding }]);
    return midis([...detector.push(sound(40), SAMPLE_RATE), ...detector.stop()]);
  };
  assert.deepEqual(free(false), []);
  assert.deepEqual(free(true), [60]);
  const detector = scriptedDetector([{ ...struck, sounding: false }]);
  detector.expect([60]);
  assert.deepEqual(midis([...detector.push(sound(40), SAMPLE_RATE), ...detector.stop()]), [60]);
});

test('an unexpected key an octave above a note just struck needs more evidence', () => {
  const key = (midi, first) => ({ midi, frame: 20, looks: [first, 0.1, 0.1], sounding: true });
  const detector = scriptedDetector([key(60, 0.99), key(72, 0.85), key(74, 0.85)]);
  detector.expect([60]);
  const notes = [...detector.push(sound(40), SAMPLE_RATE), ...detector.stop()];
  assert.deepEqual(notes.map(({ midi, expected }) => [midi, expected]), [[60, true], [74, false]]);
});
