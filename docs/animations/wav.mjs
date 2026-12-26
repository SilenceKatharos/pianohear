/** Reads the first channel of a 16-bit WAV file. */
export function readWav(file) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const chunks = {};
  for (let start = 12; start + 8 <= file.length;) {
    const size = view.getUint32(start + 4, true);
    chunks[file.toString('latin1', start, start + 4)] = { start: start + 8, size };
    start += 8 + size + (size % 2);
  }
  const channels = view.getUint16(chunks['fmt '].start + 2, true);
  const { start, size } = chunks.data;
  return {
    sampleRate: view.getUint32(chunks['fmt '].start + 4, true),
    samples: Float32Array.from(
      { length: Math.floor(size / 2 / channels) },
      (_, i) => view.getInt16(start + 2 * channels * i, true) / 32768,
    ),
  };
}
