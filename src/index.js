import { Detector } from './detector.js';

export { Detector };

/** @typedef {import('./detector.js').Note} Note */
/** @typedef {import('./detector.js').DetectorOptions} DetectorOptions */

/**
 * Creates a detector for live sound: a microphone, or blocks of samples as they come.
 * @param {DetectorOptions | 'standard' | 'small'} [options]  A model name is short for `{ model: name }`.
 * @returns {Promise<Detector>}
 */
export function createDetector(options) {
  return Detector.create(options);
}

/**
 * Finds every note in a complete recording.
 * @param {Float32Array} samples  Mono, between -1 and 1.
 * @param {number} sampleRate  In Hz.
 * @param {DetectorOptions | 'standard' | 'small'} [options]  A model name is short for `{ model: name }`.
 * @returns {Promise<Note[]>} In the order they were played.
 */
export async function detect(samples, sampleRate, options) {
  const detector = await createDetector(options);
  const notes = [...detector.push(samples, sampleRate), ...detector.stop()];
  return notes.sort((a, b) => a.time - b.time || a.midi - b.midi);
}
