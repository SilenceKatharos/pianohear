export const SAMPLE_RATE: 24000;
/** Samples in one frame: 20 ms. */
export const FRAME: 480;
export const KEYS: 88;
/** Midi number of the lowest key. */
export const LOWEST_KEY: 21;
export function countFeatures(novelty: boolean): number;
/** Turns sound into what the network sees: for each key, the level of its harmonics in four short-time spectra. */
export class Spectrum {
    /** @param {{ novelty?: boolean }} [options]  novelty: adds what the strings already ringing do not explain. */
    constructor({ novelty }?: {
        novelty?: boolean;
    });
    windows: {
        size: number;
        values: Float64Array<ArrayBuffer>;
        transform: (signal: ArrayLike<number>, start: number, window: ArrayLike<number>, spectrum: import("./fft.js").ComplexSpectrum) => void;
        spectrum: import("./fft.js").ComplexSpectrum;
    }[];
    levels: Float32Array<ArrayBuffer>[];
    novelties: {
        view: number;
        novelty: Novelty;
        levels: Float32Array<ArrayBuffer>;
    }[];
    features: Float32Array<ArrayBuffer>;
    history: Float32Array<ArrayBuffer>;
    reference: number;
    bands: Band[][];
    /** @param {number} cents  How far the piano is from A = 440 Hz. */
    tune(cents: number): void;
    reset(): void;
    /**
     * @param {ArrayLike<number>} frame  FRAME samples at SAMPLE_RATE.
     * @returns {Float32Array} 88 keys x countFeatures(). Reused by the next call.
     */
    process(frame: ArrayLike<number>): Float32Array;
    /** Fills every `levels` with decibels and returns the loudest one, novelty left aside. */
    measureLevels(): number;
    /**
     * Decibels become 1 at the reference and 0 at the bottom of the range.
     * @param {Float32Array} levels
     */
    normalise(levels: Float32Array): void;
    /** @param {number} loudest */
    arrangeByKey(loudest: number): Float32Array<ArrayBuffer>;
}
export type ComplexSpectrum = import("./fft.js").ComplexSpectrum;
export type Band = {
    bin: number;
    weight: number;
}[];
import { Novelty } from './novelty.js';
