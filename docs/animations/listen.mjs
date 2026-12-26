// Lets the model listen to the sounds shown in the README and writes what it reports to heard.json, unchanged.
//   node docs/animations/listen.mjs
// The sound is given in blocks of 20 ms, as a microphone would: `reported` is when the note came out.
import { readFileSync, writeFileSync } from 'node:fs';
import { createDetector } from 'pianohear';
import { compare } from './compare.mjs';
import { PIECES } from './pieces.mjs';
import { readWav } from './wav.mjs';

const BLOCK_SECONDS = 0.02;
const TEST_SOUNDS = new URL('../test/sounds/', import.meta.resolve('pianohear'));

/** What the application expects for each chord of the test sound. In the third one, the player hits F4 instead of G4. */
const EXPECTED = [[48, 64, 67], [53, 60, 69], [43, 59, 62, 67], [48, 60, 64, 67]];

const heard = {};
for (const [name, { score }] of Object.entries(PIECES)) {
  const sound = new URL(`${name}.wav`, import.meta.url);
  const notes = await listen(sound);
  const { times, missed, invented, untimed } = compare(notes, score);
  heard[name] = { notes, missed };
  const told = compare(await listen(sound, score.map((chord, i) => ({ time: times[i], notes: chord })), 0.2), score);
  const delays = notes.map(({ time, reported }) => reported - time).sort((a, b) => a - b);
  console.log(`${name}: ${score.flat().length} notes in the score, ${notes.length - invented.length} found, ${missed.length} missed, ${invented.length} invented; `
    + `delay: median ${delays[delays.length >> 1].toFixed(2)} s, longest ${delays.at(-1).toFixed(2)} s`);
  console.log(`  with expect: ${score.flat().length - told.missed.length} found, ${told.invented.length} invented`);
  if (untimed) console.log(`  Careful: ${untimed} moments of the score were not heard at all. Their place is a guess: do not publish this count.`);
  if (invented.length) console.log('  Invented:', invented.map((note) => `${note.name} at ${note.time} s`).join(', '));
}

const chords = new URL('chords.wav', TEST_SOUNDS);
const played = JSON.parse(readFileSync(new URL('notes.json', TEST_SOUNDS))).find(({ file }) => file === 'chords.wav').notes;
const times = [...new Set(played.map(({ time }) => time))];
const score = EXPECTED.map((notes, i) => ({ time: times[i], notes }));
heard.chords = { score, played, notes: await listen(chords, score, 0.4) };
const found = played.filter((note) => heard.chords.notes.some((other) => other.midi === note.midi && Math.abs(other.time - note.time) < 0.1)).length;
console.log(`chords, with expect: ${played.length} notes played, ${found} found, ${heard.chords.notes.length - found} invented, ${heard.chords.notes.filter(({ expected }) => !expected).length} not expected`);

writeFileSync(new URL('heard.json', import.meta.url), `${JSON.stringify(heard, null, 1).replace(/\n {4,}/g, ' ').replace(/\n {3}\}/g, ' }')}\n`);

/** `score`, when given, is told to the detector one chord at a time, `ahead` seconds before it is played. */
async function listen(url, score = [], ahead = 0) {
  const { samples, sampleRate } = readWav(readFileSync(url));
  const detector = await createDetector();
  const coming = [...score];
  const size = Math.round(BLOCK_SECONDS * sampleRate);
  const notes = [];
  const keep = (reported) => (note) => notes.push({ ...note, time: round(note.time), confidence: round(note.confidence), reported: round(reported) });
  for (let start = 0; start < samples.length; start += size) {
    while (coming[0]?.time - ahead <= start / sampleRate) detector.expect(coming.shift().notes);
    const block = samples.subarray(start, start + size);
    detector.push(block, sampleRate).forEach(keep((start + block.length) / sampleRate));
  }
  detector.stop().forEach(keep(samples.length / sampleRate));
  return notes.sort((a, b) => a.time - b.time || a.midi - b.midi);
}

function round(value) {
  return Math.round(value * 1000) / 1000;
}
