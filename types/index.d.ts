/** @typedef {import('./detector.js').Note} Note */
/** @typedef {import('./detector.js').DetectorOptions} DetectorOptions */
/**
 * Creates a detector for live sound: a microphone, or blocks of samples as they come.
 * @param {DetectorOptions | 'standard' | 'small'} [options]  A model name is short for `{ model: name }`.
 * @returns {Promise<Detector>}
 */
export function createDetector(options?: DetectorOptions | "standard" | "small"): Promise<Detector>;
/**
 * Finds every note in a complete recording.
 * @param {Float32Array} samples  Mono, between -1 and 1.
 * @param {number} sampleRate  In Hz.
 * @param {DetectorOptions | 'standard' | 'small'} [options]  A model name is short for `{ model: name }`.
 * @returns {Promise<Note[]>} In the order they were played.
 */
export function detect(samples: Float32Array, sampleRate: number, options?: DetectorOptions | "standard" | "small"): Promise<Note[]>;
export { Detector };
export type Note = import("./detector.js").Note;
export type DetectorOptions = import("./detector.js").DetectorOptions;
import { Detector } from './detector.js';
