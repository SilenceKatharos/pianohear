// Prints the notes played in a WAV file: node detect-file.js recording.wav
import { readFileSync } from 'node:fs';
import { detect } from 'pianohear';

const [path] = process.argv.slice(2);
if (!path) {
  console.error('Usage: node detect-file.js recording.wav');
  process.exit(1);
}
const { samples, sampleRate } = readWav(readFileSync(path));
for (const { time, name, confidence } of await detect(samples, sampleRate)) {
  console.log(`${time.toFixed(2)} s  ${name.padEnd(3)}  ${confidence.toFixed(2)}`);
}

/** Reads the first channel of a 16-bit WAV file. For other formats, use a decoder of your choice. */
function readWav(file) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const chunks = {};
  for (let start = 12; start + 8 <= file.length;) {
    const size = view.getUint32(start + 4, true);
    chunks[file.toString('latin1', start, start + 4)] = { start: start + 8, size };
    start += 8 + size + (size % 2);
  }
  const format = chunks['fmt '].start;
  const channels = view.getUint16(format + 2, true);
  if (view.getUint16(format + 14, true) !== 16) throw new Error('Only 16-bit WAV files are supported.');
  const { start, size } = chunks.data;
  return {
    sampleRate: view.getUint32(format + 4, true),
    samples: Float32Array.from(
      { length: Math.floor(size / 2 / channels) },
      (_, i) => view.getInt16(start + 2 * channels * i, true) / 32768,
    ),
  };
}
