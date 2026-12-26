/**
 * What the strings already ringing do not explain.
 *
 * From one frame to the next, the partial of a ringing string keeps its level, and its phase turns by the same angle as
 * the time before. This prediction is compared with the sound received: what is left is new. A key struck again while
 * it rings breaks the phase of its partials, even when their level hardly rises.
 */
export class Novelty {
    /** @param {number} size  Window size. */
    constructor(size: number);
    last: import("./fft.js").ComplexSpectrum;
    beforeLast: import("./fft.js").ComplexSpectrum;
    values: Float64Array<ArrayBuffer>;
    reset(): void;
    /**
     * @param {ComplexSpectrum} now  Spectrum of the newest frame. Copied: it can be used again.
     * @returns {Float64Array} For each frequency, the size of what was not predicted. Reused by the next call.
     */
    measure(now: ComplexSpectrum): Float64Array;
}
export type ComplexSpectrum = import("./fft.js").ComplexSpectrum;
