/**
 * @typedef {object} Frame  What the network says at the end of 20 ms of sound.
 * @property {number} index  0 for the first frame of the stream.
 * @property {number} time  End of the frame, in seconds from the start of the stream.
 * @property {Float32Array} probabilities  88 keys x 4, lowest key first: struck about 0.08 s ago, struck about
 *   0.14 s ago, struck about 0.24 s ago (surer each time), and still sounding.
 */
/** Length of a frame, in seconds. */
export const FRAME_SECONDS: number;
/** Sound in, network frames out. Takes blocks of any length, at any one sample rate. */
export class FrameStream {
    /**
     * @param {import('./model.js').Model} model
     * @returns {Promise<FrameStream>}
     */
    static create(model: import("./model.js").Model): Promise<FrameStream>;
    /** @param {Network} network */
    constructor(network: Network);
    network: Network;
    spectrum: Spectrum;
    sampleRate: number;
    /** @type {Resampler | null} */
    resampler: Resampler | null;
    waiting: Float32Array<ArrayBuffer>;
    count: number;
    /** Starts a new stream: time goes back to 0 and what was ringing is forgotten. */
    reset(): void;
    /**
     * Tells the network how the piano is tuned. Takes effect with the next frame.
     * @param {number} cents  From -60 to 60, 0 being A = 440 Hz.
     */
    tune(cents: number): void;
    /**
     * @param {Float32Array} samples  Mono, as recorded: do not normalise.
     * @param {number} sampleRate
     * @returns {Frame[]} The frames completed by this block, often none.
     */
    push(samples: Float32Array, sampleRate: number): Frame[];
    /** @private @param {Float32Array} frame */
    private compute;
}
/**
 * What the network says at the end of 20 ms of sound.
 */
export type Frame = {
    /**
     * 0 for the first frame of the stream.
     */
    index: number;
    /**
     * End of the frame, in seconds from the start of the stream.
     */
    time: number;
    /**
     * 88 keys x 4, lowest key first: struck about 0.08 s ago, struck about
     * 0.14 s ago, struck about 0.24 s ago (surer each time), and still sounding.
     */
    probabilities: Float32Array;
};
import { Network } from './network.js';
import { Spectrum } from './spectrum.js';
import { Resampler } from './resampler.js';
