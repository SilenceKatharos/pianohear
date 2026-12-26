import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAMPLE_RATE, scriptedDetector, sound } from './scripted.js';

const SURE = [0.99, 0.99, 0.99];

test('expect called by a listener applies to the notes that follow, whatever the size of the block', () => {
  const keys = [60, 64, 67];
  const detector = scriptedDetector(keys.map((midi, i) => ({ midi, frame: 30 + 50 * i, looks: [0.5, 0.5, 0.5], sounding: false })));
  const found = [];
  detector.on('note', ({ midi }) => {
    found.push(midi);
    detector.expect([keys[found.length] ?? keys[0]]);
  });
  detector.expect([keys[0]]);
  detector.push(sound(170), SAMPLE_RATE); // all in one block
  assert.deepEqual(found, keys);
});

test('stop() called by a listener ends the stream: no note comes after it', () => {
  const detector = scriptedDetector([60, 64, 67].map((midi, i) => ({ midi, frame: 30 + 50 * i, looks: SURE, sounding: true })));
  const events = [];
  detector.on('note', ({ midi }) => { events.push(midi); detector.stop(); });
  detector.on('stop', () => events.push('stop'));
  detector.push(sound(170), SAMPLE_RATE);
  assert.deepEqual(events, [60, 'stop']);
});

test('a long block is given to the network in small parts, so that memory does not grow with it', () => {
  const detector = scriptedDetector([]);
  detector.push(sound(50 * 600), SAMPLE_RATE); // ten minutes
  assert.ok(detector.frames.longest <= 0.5 * SAMPLE_RATE, `${detector.frames.longest} samples at once`);
});
