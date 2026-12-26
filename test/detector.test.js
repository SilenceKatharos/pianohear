import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDetector, detect } from '../src/index.js';
import { blocks, chords, melody, noise, recordings } from './helpers.js';

const ATTACK_TOLERANCE = 0.05; // seconds

/** Every note played is found once, at the right time, and nothing else is. */
function assertSameNotes(found, played, message) {
  const names = (notes) => notes.map((note) => note.midi).sort((a, b) => a - b);
  assert.deepEqual(names(found), names(played), message);
  for (const { midi, time } of played) {
    const note = found.find((other) => other.midi === midi && Math.abs(other.time - time) < ATTACK_TOLERANCE);
    assert.ok(note, `${message}: no note ${midi} at ${time} s`);
  }
}

for (const { name, notes, samples, sampleRate } of recordings) {
  test(`detect finds the notes of ${name}`, async () => {
    assertSameNotes(await detect(samples, sampleRate), notes, name);
  });
}

test('a note has a number, a name, a time and a confidence', async () => {
  const [note] = await detect(melody.samples, melody.sampleRate);
  assert.deepEqual(Object.keys(note), ['midi', 'name', 'time', 'confidence']);
  assert.equal(note.name, 'C4');
  assert.ok(note.confidence > 0 && note.confidence <= 1);
});

test('very short notes are heard too', async () => {
  const { samples, sampleRate, notes } = melody;
  const short = samples.slice();
  notes.forEach(({ time }, i) => { // lets each note sound for 0.1 s only
    const end = (time + 0.1) * sampleRate;
    const next = (notes[i + 1]?.time ?? 10) * sampleRate;
    for (let j = Math.round(end); j < Math.min(next - 200, short.length); j++) {
      short[j] *= Math.exp(-(j - end) / (0.01 * sampleRate));
    }
  });
  assertSameNotes(await detect(short, sampleRate), notes, 'short notes');
});

test('the size of the blocks does not matter', async () => {
  const whole = await detect(melody.samples, melody.sampleRate);
  const detector = await createDetector();
  const notes = [];
  detector.on('note', (note) => notes.push(note));
  for (const block of blocks(melody.samples, [1, 128, 4800, 37])) detector.push(block, melody.sampleRate);
  detector.stop();
  assert.deepEqual(notes, whole);
});

test('silence and noise contain no notes', async () => {
  assert.deepEqual(await detect(new Float32Array(48000), 48000), []);
  assert.deepEqual(await detect(noise(96000, 0.05), 48000), []);
});

test('after stop, time starts again at 0', async () => {
  const detector = await createDetector({ model: 'small' });
  let stops = 0;
  detector.on('stop', () => stops++);
  const play = () => [...detector.push(melody.samples, melody.sampleRate), ...detector.stop()];
  assert.deepEqual(play(), play());
  assert.equal(stops, 2);
});

test('expect tells which notes were expected', async () => {
  const detector = await createDetector();
  detector.expect([48, 64, 67]);
  const notes = [...detector.push(chords.samples, chords.sampleRate), ...detector.stop()];
  assert.ok(notes.some((note) => note.midi === 48 && note.expected));
  assert.ok(notes.some((note) => note.midi === 53 && note.expected === false));
});

test('expect(null) goes back to listening freely', async () => {
  const detector = await createDetector();
  detector.expect([60]);
  detector.push(new Float32Array(48000), 48000);
  detector.expect(null);
  detector.stop();
  const [note] = detector.push(melody.samples, melody.sampleRate);
  assert.equal('expected' in note, false);
});

test('expected notes can change after each note, as an exercise does', async () => {
  const detector = await createDetector();
  const exercise = melody.notes.map((note) => note.midi);
  const played = [];
  detector.on('note', (note) => {
    played.push(note);
    detector.expect([exercise[played.length] ?? exercise[0]]);
  });
  detector.expect([exercise[0]]);
  for (const block of blocks(melody.samples, [512])) detector.push(block, melody.sampleRate);
  assert.equal(played.length, exercise.length);
  assert.ok(played.every((note) => note.expected));
});

test('a listener may stop the detector', async () => {
  const detector = await createDetector({ model: 'small' });
  let stops = 0;
  detector.on('stop', () => stops++);
  detector.on('note', () => detector.stop());
  detector.push(melody.samples.subarray(0, 0.45 * melody.sampleRate), melody.sampleRate);
  detector.stop();
  assert.ok(stops >= 1 && stops <= 2);
});

test('a listener can be removed', async () => {
  const detector = await createDetector({ model: 'small' });
  const remove = detector.on('note', () => assert.fail('still called'));
  remove();
  detector.push(melody.samples, melody.sampleRate);
});

test('usual mistakes get a clear message', async () => {
  const detector = await createDetector({ model: 'small' });
  assert.throws(() => detector.push([0, 0], 48000), /Float32Array/);
  assert.throws(() => detector.push(new Float32Array([5000]), 48000), /Divide 16-bit integers/);
  assert.throws(() => detector.push(new Float32Array([NaN]), 48000), /between -1 and 1/);
  assert.throws(() => detector.push(new Float32Array(10), 48), /sample rate/);
  assert.throws(() => detector.expect([12]), /from 21 to 108/);
  assert.throws(() => detector.on('chord', () => {}), /Use "note" or "stop"/);
  await assert.rejects(createDetector({ model: 'huge' }), /Unknown model "huge"/);
  await assert.rejects(detector.listen(), /https/);
});

test('createDetector takes a model name, or says clearly what it cannot take', async () => {
  const small = await createDetector('small');
  const [standard, named] = [await createDetector(), await createDetector({ model: 'small' })];
  assert.equal(small.frames.network.channels, named.frames.network.channels);
  assert.notEqual(small.frames.network.channels, standard.frames.network.channels, 'it must be the small model');
  assert.deepEqual(await detect(melody.samples, melody.sampleRate, 'small'), await detect(melody.samples, melody.sampleRate, { model: 'small' }));
  for (const wrong of [null, 3, { model: null }, { model: 3 }]) {
    await assert.rejects(createDetector(wrong), /"standard", "small"|must be "standard"/, String(wrong));
  }
  await assert.rejects(createDetector('huge'), /Unknown model "huge"/);
});

test('a sample rate given as text is shown with its quotes', async () => {
  const detector = await createDetector({ model: 'small' });
  assert.throws(() => detector.push(new Float32Array(10), '48000'), /not "48000"/);
});

test('measureSpeed is not fooled by a clock that gives whole milliseconds', async () => {
  const { loadModel, measureSpeed } = await import('../src/advanced.js');
  const model = await loadModel('small');
  const real = performance;
  const original = Object.getOwnPropertyDescriptor(globalThis, 'performance');
  const coarse = { now: () => Math.floor(real.now() / 5) * 5 }; // like the clocks of some browsers
  Object.defineProperty(globalThis, 'performance', { value: coarse, configurable: true });
  try {
    assert.ok(await measureSpeed(model) > 0);
  } finally {
    Object.defineProperty(globalThis, 'performance', original);
  }
});
