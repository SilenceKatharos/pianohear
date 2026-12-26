import { Network } from './network.js';
import { Resampler } from './resampler.js';
import { FRAME, SAMPLE_RATE, Spectrum } from './spectrum.js';

/**
 * @typedef {object} Frame  What the network says at the end of 20 ms of sound.
 * @property {number} index  0 for the first frame of the stream.
 * @property {number} time  End of the frame, in seconds from the start of the stream.
 * @property {Float32Array} probabilities  88 keys x 4, lowest key first: struck about 0.08 s ago, struck about
 *   0.14 s ago, struck about 0.24 s ago (surer each time), and still sounding.
 */

/** Length of a frame, in seconds. */
export const FRAME_SECONDS = FRAME / SAMPLE_RATE;

/** Half a second of silence, heard before every stream: without it, the network misses notes struck at once. */
const SILENT_FRAMES = 25;

/** Sound in, network frames out. Takes blocks of any length, at any one sample rate. */
export class FrameStream {
  /**
   * @param {import('./model.js').Model} model
   * @returns {Promise<FrameStream>}
   */
  static async create(model) {
    return new FrameStream(await Network.create(model));
  }

  /** @param {Network} network */
  constructor(network) {
    this.network = network;
    this.spectrum = new Spectrum({ novelty: network.novelty });
    this.sampleRate = 0;
    /** @type {Resampler | null} */
    this.resampler = null;
    this.waiting = new Float32Array(0); // sound at 24 kHz, less than a frame
    this.count = 0; // frames so far
  }

  /** Starts a new stream: time goes back to 0 and what was ringing is forgotten. */
  reset() {
    this.network.reset();
    this.spectrum.reset();
    this.sampleRate = 0;
    this.resampler = null;
    this.waiting = new Float32Array(0);
    this.count = 0;
  }

  /**
   * Tells the network how the piano is tuned. Takes effect with the next frame.
   * @param {number} cents  From -60 to 60, 0 being A = 440 Hz.
   */
  tune(cents) {
    this.spectrum.tune(Math.max(-60, Math.min(60, cents)));
  }

  /**
   * @param {Float32Array} samples  Mono, as recorded: do not normalise.
   * @param {number} sampleRate
   * @returns {Frame[]} The frames completed by this block, often none.
   */
  push(samples, sampleRate) {
    if (!this.resampler) {
      this.resampler = new Resampler(sampleRate);
      this.sampleRate = sampleRate;
      const silence = new Float32Array(FRAME);
      for (let i = 0; i < SILENT_FRAMES; i++) this.compute(silence);
    } else if (sampleRate !== this.sampleRate) {
      throw new Error(`The sample rate changed from ${this.sampleRate} to ${sampleRate} Hz in the middle of a stream.`);
    }
    const resampled = this.resampler.process(samples);
    const sound = new Float32Array(this.waiting.length + resampled.length);
    sound.set(this.waiting);
    sound.set(resampled, this.waiting.length);

    const frames = [];
    let start = 0;
    for (; start + FRAME <= sound.length; start += FRAME) {
      const probabilities = this.compute(sound.subarray(start, start + FRAME));
      frames.push({ index: this.count, time: (this.count + 1) * FRAME_SECONDS, probabilities });
      this.count++;
    }
    this.waiting = sound.slice(start);
    return frames;
  }

  /** @private @param {Float32Array} frame */
  compute(frame) {
    return this.network.process(this.spectrum.process(frame));
  }
}
