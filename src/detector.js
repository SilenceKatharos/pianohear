import { FRAME_SECONDS, FrameStream } from './frames.js';
import { openMicrophone } from './microphone.js';
import { loadModel } from './model.js';
import { KEYS, LOWEST_KEY } from './spectrum.js';
import { StrikePicker } from './strikes.js';

/**
 * @typedef {object} Note  A piano key that was struck.
 * @property {number} midi  21 (lowest key) to 108; 60 is middle C.
 * @property {string} name  Such as "C4" or "F#3".
 * @property {number} time  Moment of the attack, in seconds from the start of the sound.
 * @property {number} confidence  From 0 to 1.
 * @property {boolean} [expected]  Whether it was among the notes given to `expect`. Absent when listening freely.
 *
 * @typedef {object} DetectorOptions
 * @property {'standard' | 'small' | import('./model.js').Model} [model]
 *   "standard" (default) or "small": about a quarter of the work, less accurate with chords.
 *
 * @typedef {{ note: (note: Note) => void, stop: () => void }} Listeners
 */

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const HIGHEST_KEY = LOWEST_KEY + KEYS - 1;

/** Silence added at the end of a stream, so that the last strikes get their last look. */
const FINAL_SILENCE_SECONDS = 0.4;

/**
 * Applications change what they expect after hearing a note, which takes a moment. New expected notes therefore also
 * apply to strikes that came just before the call.
 */
const REACTION_SECONDS = 0.3;

/** Tells which piano keys are struck in a stream of sound. */
export class Detector {
  /**
   * @param {DetectorOptions | 'standard' | 'small'} [options]  A model name is short for `{ model: name }`.
   * @returns {Promise<Detector>}
   */
  static async create(options = {}) {
    const { model = 'standard' } = typeof options === 'string' ? { model: options } : checkOptions(options);
    const loaded = typeof model === 'string' ? await loadModel(model) : model;
    if (!loaded?.thresholds) throw new TypeError(`The model must be "standard", "small" or a parsed model, not ${model}.`);
    return new Detector(await FrameStream.create(loaded), new StrikePicker(loaded.thresholds));
  }

  /**
   * Use `createDetector` instead: it loads the model.
   * @param {FrameStream} frames
   * @param {StrikePicker} picker
   */
  constructor(frames, picker) {
    this.frames = frames;
    this.picker = picker;
    /** @type {{ [Event in keyof Listeners]: Set<Listeners[Event]> }} */
    this.listeners = { note: new Set(), stop: new Set() };
    /** @type {{ from: number, until: number, notes: Set<number> }[]} */
    this.expectations = [];
    /** @type {{ close: () => void } | null} */
    this.microphone = null;
    /** The last call to `listen`, finished or not. @type {Promise<void>} */
    this.opening = Promise.resolve();
    this.stopping = false;
    this.now = 0; // seconds of sound received
    this.stream = 0; // counts the streams, to notice that a listener stopped the one being pushed
  }

  /**
   * Calls `listener` for every note struck ("note"), or when listening ends ("stop").
   * @template {keyof Listeners} Event
   * @param {Event} event
   * @param {Listeners[Event]} listener
   * @returns {() => void} Call it to stop being notified.
   */
  on(event, listener) {
    const listeners = this.listeners[event];
    if (!listeners) throw new TypeError(`Unknown event "${event}". Use "note" or "stop".`);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  /**
   * Listens to the microphone. In a browser, call it from a click or a tap: sound cannot start otherwise.
   * Called again while the microphone is being opened, it waits for the same result.
   * @param {MediaStream} [stream]  Another source of sound than the default microphone.
   * @returns {Promise<void>}
   */
  listen(stream) {
    if (this.microphone) return this.opening;
    this.reset();
    const opening = { close: () => {} }; // so that a second call does not open it twice
    this.microphone = opening;
    this.opening = this.open(stream, opening);
    return this.opening;
  }

  /** @private @param {MediaStream | undefined} stream @param {{ close: () => void }} opening */
  async open(stream, opening) {
    try {
      const microphone = await openMicrophone({
        stream,
        onSamples: (samples, sampleRate) => this.push(samples, sampleRate),
        onEnd: () => this.stop(),
      });
      if (this.microphone === opening) this.microphone = microphone;
      else microphone.close(); // stop() was called in the meantime
    } catch (error) {
      if (this.microphone === opening) this.microphone = null;
      throw error;
    }
  }

  /**
   * Gives the next block of sound. Use it instead of `listen` when you already have the samples.
   * @param {Float32Array} samples  Mono, between -1 and 1, any length. Keep the recorded level: do not normalise.
   * @param {number} sampleRate  In Hz, the same for the whole stream.
   * @returns {Note[]} The notes recognised thanks to this block, also given to "note" listeners.
   */
  push(samples, sampleRate) {
    checkSound(samples, sampleRate);
    // One frame at a time: listeners hear each note before the next frame is judged, so that `expect` called by a
    // listener applies to what follows, and memory does not grow with the length of the block.
    const size = Math.ceil(sampleRate * FRAME_SECONDS);
    const notes = [];
    for (let start = 0; start < samples.length; start += size) {
      const stream = this.stream;
      notes.push(...this.pushPart(samples.subarray(start, start + size), sampleRate));
      if (this.stream !== stream) break; // a listener called stop(): the rest of the block is not part of the new stream
    }
    return notes;
  }

  /** @private @param {Float32Array} samples @param {number} sampleRate @returns {Note[]} */
  pushPart(samples, sampleRate) {
    const frames = this.frames.push(samples, sampleRate);
    this.now += samples.length / sampleRate;
    const notes = frames.flatMap((frame) => this.picker.pick(frame, {
      isExpected: (time, midi) => this.isExpected(time, midi),
    })).map(toNote);
    const stream = this.stream;
    for (const note of notes) {
      if (this.stream !== stream) break; // stop() was called: nothing is announced after it
      this.listeners.note.forEach((listener) => listener(note));
    }
    return notes;
  }

  /**
   * Says which notes should come next, for instance from a score: they are then recognised more reliably. Everything
   * else is still reported, with `expected: false`.
   * @param {Iterable<number> | null} notes  Midi numbers, or null to go back to listening freely.
   */
  expect(notes) {
    const expected = notes === null ? null : new Set(notes);
    expected?.forEach(checkKey);

    const current = this.expectations.at(-1);
    if (current) current.until = Math.min(current.until, this.now);
    this.expectations = this.expectations.filter(({ until }) => until > this.now - 2 * REACTION_SECONDS);
    if (expected) this.expectations.push({ from: this.now - REACTION_SECONDS, until: Infinity, notes: expected });
  }

  /**
   * Ends the stream: closes the microphone if it was open. The next sound starts again at time 0.
   * @returns {Note[]} Notes struck at the very end, also given to "note" listeners.
   */
  stop() {
    if (this.stopping) return []; // called by a listener, for one of the last notes
    this.stopping = true;
    this.microphone?.close();
    this.microphone = null;
    const { sampleRate } = this.frames;
    /** @type {Note[]} */
    let notes = [];
    try {
      if (sampleRate) notes = this.push(new Float32Array(Math.ceil(FINAL_SILENCE_SECONDS * sampleRate)), sampleRate);
    } finally { // even if a listener throws: otherwise the detector could never be stopped again
      this.reset();
      this.stopping = false;
    }
    this.listeners.stop.forEach((listener) => listener());
    return notes;
  }

  /** @private */
  reset() {
    this.stream++;
    this.frames.reset();
    this.picker.reset();
    this.now = 0;
    const current = this.expectations.at(-1);
    this.expectations = current?.until === Infinity ? [{ ...current, from: 0 }] : [];
  }

  /** @private @param {number} time  @param {number} midi */
  isExpected(time, midi) {
    const current = this.expectations.filter(({ from, until }) => time >= from && time < until);
    return current.length ? current.some(({ notes }) => notes.has(midi)) : undefined;
  }
}

/** @param {import('./strikes.js').Strike} strike @returns {Note} */
function toNote({ midi, time, confidence, expected }) {
  const note = { midi, name: noteName(midi), time, confidence };
  return expected === undefined ? note : { ...note, expected };
}

/** @param {number} midi */
function noteName(midi) {
  return NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
}

/** @param {number} midi */
function checkKey(midi) {
  if (!Number.isInteger(midi) || midi < LOWEST_KEY || midi > HIGHEST_KEY) {
    throw new RangeError(`expect() takes midi numbers from ${LOWEST_KEY} to ${HIGHEST_KEY}, not ${midi}.`);
  }
}

/**
 * Catches the usual mistakes, which would otherwise only show as missing notes.
 * @param {Float32Array} samples
 * @param {number} sampleRate
 */
function checkSound(samples, sampleRate) {
  if (!(samples instanceof Float32Array)) {
    throw new TypeError('Samples must be a Float32Array: one channel, values between -1 and 1.');
  }
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 384000) {
    throw new RangeError(`The sample rate must be a whole number of Hz from 8000 to 384000, not ${typeof sampleRate === 'string' ? JSON.stringify(sampleRate) : sampleRate}.`);
  }
  for (const sample of samples) {
    if (!(Math.abs(sample) <= 100)) {
      throw new RangeError(`Samples must be between -1 and 1, not ${sample}. Divide 16-bit integers by 32768.`);
    }
  }
}

/** @param {unknown} options */
function checkOptions(options) {
  if (options === null || typeof options !== 'object') {
    throw new TypeError(`The options must be "standard", "small" or an object such as { model: "small" }, not ${options}.`);
  }
  return /** @type {DetectorOptions} */ (options);
}
