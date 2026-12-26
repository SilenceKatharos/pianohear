/**
 * Converts sound from any whole sample rate to 24 kHz, block by block. The filter is symmetrical, so it does not
 * shift the sound in time.
 */
export class Resampler {
    /** @param {number} sampleRate */
    constructor(sampleRate: number);
    up: number;
    down: number;
    reach: number;
    filters: Float64Array<ArrayBuffer>[];
    pending: Float32Array<ArrayBuffer>;
    position: number;
    /**
     * @param {Float32Array} samples
     * @returns {Float32Array} The samples at 24 kHz that can be computed so far.
     */
    process(samples: Float32Array): Float32Array;
}
