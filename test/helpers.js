import { readFileSync } from 'node:fs';

const file = (path) => readFileSync(new URL(path, import.meta.url));

/** The test recordings and the notes played in them. */
export const recordings = JSON.parse(file('./sounds/notes.json').toString()).map(({ file: name, notes }) => {
  const wav = file(`./sounds/${name}`); // 16-bit mono with a plain 44-byte header
  const samples = Float32Array.from({ length: (wav.length - 44) / 2 }, (_, i) => wav.readInt16LE(44 + 2 * i) / 32768);
  return { name, notes, samples, sampleRate: wav.readUInt32LE(24) };
});

export const [melody, chords] = recordings;

/** What the training code gives for the first frames of `chords`. */
export function referenceProbabilities(model) {
  const { buffer, byteOffset, byteLength } = file(`./reference/${model}.bin`);
  return new Float32Array(buffer.slice(byteOffset, byteOffset + byteLength));
}

/** Cuts samples in blocks whose sizes follow `sizes`, again and again. */
export function* blocks(samples, sizes) {
  for (let start = 0, i = 0; start < samples.length; start += sizes[i++ % sizes.length]) {
    yield samples.subarray(start, start + sizes[i % sizes.length]);
  }
}

export function largestDifference(a, b) {
  return a.reduce((largest, value, i) => Math.max(largest, Math.abs(value - b[i])), 0);
}

/** A repeatable noise: tests must not depend on chance. */
export function noise(length, level) {
  let seed = 1;
  return Float32Array.from({ length }, () => {
    seed = (seed * 16807) % 2147483647;
    return level * (2 * (seed / 2147483647) - 1);
  });
}
